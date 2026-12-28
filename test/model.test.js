import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/model.js';
import { BUILDS, buildById, costToYou, recommend } from '../src/builds.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} got ${a}, wanted ${b} +/- ${tol}`);

// ---------- Checks against published values ----------

test('EPA chamber: 4-filter box takes smoke from 80 to 10 ug/m3 in about 6 minutes', () => {
  // Holder et al. 2022: 29.3 m3 chamber, natural decay 0.012 per minute, 400.9 cfm.
  // The chamber is fed clean air, so there is no outdoor source and the level falls to zero.
  const volumeFt3 = 29.3 / m.FT3_TO_M3;
  const rate = 0.012 * 60 + m.airChanges(400.9, volumeFt3);
  const minutes = m.hoursToReach(80, { settlesAt: 0, rate }, 10) * 60;
  assert.ok(minutes > 4.5 && minutes < 6.5, `predicted ${minutes.toFixed(2)} min`);
});

test('EPA chamber: turning the decay rate back into airflow returns 400.9 cfm', () => {
  const volumeFt3 = 29.3 / m.FT3_TO_M3;
  const on = 0.72 + m.airChanges(400.9, volumeFt3);
  near(((on - 0.72) * 29.3) / m.CFM_TO_M3H, 400.9, 0.5);
});

test('AQI: every edge of the 2024 EPA table', () => {
  for (const [pm, aqi] of [[0, 0], [9.0, 50], [9.1, 51], [35.4, 100], [35.5, 101], [55.4, 150],
    [55.5, 151], [125.4, 200], [125.5, 201], [225.4, 300], [225.5, 301], [325.4, 500]]) {
    assert.equal(m.pmToAqi(pm), aqi, `${pm} ug/m3`);
  }
});

test('AQI: Los Angeles monitors on 8-9 January 2025 land in the bands reported', () => {
  assert.equal(m.pmToAqi(101.7), 183); // downtown LA, reported "Unhealthy"
  assert.equal(m.bandFor(101.7), 'unhealthy');
  assert.equal(m.pmToAqi(52.3), 142);  // Compton, reported "Unhealthy for Sensitive Groups"
  assert.equal(m.bandFor(52.3), 'sensitive');
});

test('EPA sizing: two thirds of the floor area, which is 5 air changes an hour', () => {
  near(m.minimumCadr(120), 80, 1e-9);
  near(m.minimumCadr(300), 200, 1e-9);
  near(m.airChanges(m.minimumCadr(217), 217 * 8), 5, 1e-9);
});

test('Design table matches the percentages stated in the EPA paper', () => {
  const base = buildById('basic').cadr;
  near(buildById('ring').cadr / base - 1, 0.40, 0.01, 'cardboard ring +40%');
  near(buildById('thick').cadr / base - 1, 1.23, 0.01, '4 inch filter +123%');
  near(buildById('wedge').cadr / base - 1, 1.37, 0.01, 'wedge +137%');
  near(buildById('box').cadr / base - 1, 2.61, 0.01, 'box +261%');
  near(buildById('box').price / buildById('box').cadr, 0.18, 0.005, 'box $0.18 per cfm');
  near(buildById('wedge').price / buildById('wedge').cadr, 0.21, 0.005, 'wedge $0.21 per cfm');
  near(buildById('thick').price / buildById('thick').cadr, 0.29, 0.005, 'thick $0.29 per cfm');
});

test('Filter price derived from the wedge also explains the 4-filter box', () => {
  near(45.38 + 3 * 9.4, buildById('box').price, 0.02);
});

// ---------- Checks that the model behaves ----------

const bedroom = { outdoor: 101.7, indoorShare: 0.42, volumeFt3: 12 * 12 * 8 };

test('With no cleaner the room settles at the measured indoor share', () => {
  near(m.roomState({ ...bedroom, cadrCfm: 0 }).settlesAt, 0.42 * 101.7, 1e-9);
});

test('Exact solution agrees with stepping the equation by hand', () => {
  const s = m.roomState({ ...bedroom, cadrCfm: 156.1 });
  let c = 42.7;
  const dt = 1 / 36000;
  for (let i = 0; i < 18000; i++) c += dt * (s.natural * 0.42 * 101.7 - s.rate * c);
  near(m.levelAfter(42.7, s, 0.5), c, 0.01);
});

test('Time to target is the inverse of the level curve, and honest when unreachable', () => {
  const s = m.roomState({ ...bedroom, cadrCfm: 156.1 });
  near(m.levelAfter(42.7, s, m.hoursToReach(42.7, s, 9)), 9, 1e-9);
  const choked = m.roomState({ ...bedroom, cadrCfm: 156.1 * m.CHOKED_SHARE });
  assert.equal(m.hoursToReach(42.7, choked, 9), Infinity);
  assert.equal(m.hoursToReach(5, s, 9), 0);
});

test('A choked filter or an open door always leaves more smoke than the working plan', () => {
  for (const b of BUILDS) {
    const ok = m.roomState({ ...bedroom, cadrCfm: b.cadr }).settlesAt;
    assert.ok(m.roomState({ ...bedroom, cadrCfm: b.cadr * m.CHOKED_SHARE }).settlesAt > ok);
    assert.ok(m.roomState({ ...bedroom, volumeFt3: 6400, cadrCfm: b.cadr }).settlesAt > ok);
  }
});

test('Mixing with the home conserves smoke', () => {
  near(m.mixWithHome(5, 1000, 45, 5000) * 5000, 5 * 1000 + 45 * 4000, 1e-9);
  assert.equal(m.mixWithHome(5, 1000, 45, 500), 5);
});

test('Smoke caught plus smoke settled equals smoke that leaked in', () => {
  const s = m.roomState({ ...bedroom, cadrCfm: 263.1 });
  const v = bedroom.volumeFt3 * m.FT3_TO_M3;
  const hours = 7;
  const end = m.levelAfter(42.7, s, hours);
  const caught = m.smokeCaughtMg(42.7, s, 263.1, hours);
  const dose = (caught * 1000) / (263.1 * m.CFM_TO_M3H);
  const leakedIn = s.natural * 0.42 * 101.7 * hours * v;
  const lostNaturally = s.natural * dose * v;
  near((42.7 - end) * v + leakedIn, lostNaturally + caught * 1000, 1, 'ug balance');
});

test('Filter check: at the returned hour each filter holds 10 mg', () => {
  const s = m.roomState({ ...bedroom, cadrCfm: 400.9 });
  const h = m.hoursToFilterCheck(42.7, s, 400.9, 4);
  near(m.smokeCaughtMg(42.7, s, 400.9, h), 40, 1e-6);
  assert.equal(m.hoursToFilterCheck(0, m.roomState({ ...bedroom, outdoor: 0, cadrCfm: 100 }), 100, 1), Infinity);
});

test('AQI to PM2.5 and back returns the same AQI at every value', () => {
  for (let a = 0; a <= 500; a++) near(m.pmToAqi(m.aqiToPm(a) + 0.05), a, 2, `AQI ${a}`);
});

// ---------- Checks on the recommendation ----------

test('Recommends the cheapest design that is big enough', () => {
  const r = recommend({ areaFt2: 144 });
  assert.equal(r.status, 'ok');
  assert.equal(r.pick.build.id, 'ring'); // same price as basic, 40% stronger
  assert.equal(recommend({ areaFt2: 300 }).pick.build.id, 'wedge');
  assert.equal(recommend({ areaFt2: 500 }).pick.build.id, 'box');
});

test('Owning parts lowers the cost and never goes below zero', () => {
  near(costToYou(buildById('ring'), { ownFan: true, ownFilters: 1 }), 5.98, 0.001);
  for (const b of BUILDS) for (const ownFilters of [0, 1, 2, 4, 9]) {
    assert.ok(costToYou(b, { ownFan: true, ownFilters }) >= 0);
  }
});

test('Says so when the budget or the design cannot cover the room', () => {
  assert.equal(recommend({ areaFt2: 500, budget: 60 }).status, 'budget-too-small');
  assert.equal(recommend({ areaFt2: 900 }).status, 'room-too-big');
  assert.equal(recommend({ areaFt2: 144, budget: 5 }).status, 'over-budget');
});

test('Never calls a design enough when it misses the EPA minimum', () => {
  for (let area = 40; area <= 1000; area += 20) for (let budget = 0; budget <= 130; budget += 10) {
    const r = recommend({ areaFt2: area, budget });
    if (r.status === 'ok') assert.ok(r.pick.build.cadr >= m.minimumCadr(area) && r.pick.cost <= budget + 0.01);
  }
});
