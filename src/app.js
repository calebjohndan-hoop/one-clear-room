import * as m from './model.js';
import { BUILDS, recommend, buildById } from './builds.js';
import { translator } from './i18n.js';
import { Scene, drawBuild } from './draw.js';

const $ = (id) => document.getElementById(id);
// Time is sped up so each change plays out in a few seconds: 2 to 12 minutes per second.
const speed = (rate) => Math.min(12, Math.max(2, 60 / rate / 3));

// The sample: a 12 x 12 ft bedroom, downtown Los Angeles daily average, 8-9 January 2025.
const SAMPLE = { pm: 101.7, w: 12, l: 12, h: 8, home: 800, leak: 'average', fan: true, filters: 0, budget: 60 };
const input = { ...SAMPLE };
const sim = { on: false, open: false, choked: false, t: 0, level: 0, past: [] };
let chosen = null;           // design picked by hand in the table, if any
let sampleShown = true;
let lang = read('lang') ?? ((navigator.language || 'en').startsWith('es') ? 'es' : 'en');
let t = translator(lang);
const scene = new Scene($('scene'));

function read(k) { try { return localStorage.getItem(k); } catch { return null; } }
function save(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } }

// ------------------------------------------------------------ the numbers
const roomFt3 = () => input.w * input.l * input.h;
const homeFt3 = () => Math.max(roomFt3(), input.home * input.h);
const share = () => m.LEAKINESS[input.leak];
const untreated = () => share() * input.pm;
const plan = () => recommend({ areaFt2: input.w * input.l, ceilingFt: input.h, budget: input.budget, ownFan: input.fan, ownFilters: input.filters });
let advice = plan();
const build = () => (chosen ? buildById(chosen) : advice.pick.build);
const spaceFor = (cadr, volume) => m.roomState({ outdoor: input.pm, indoorShare: share(), volumeFt3: volume, cadrCfm: cadr });
const liveCadr = () => (sim.on ? build().cadr * (sim.choked ? m.CHOKED_SHARE : 1) : 0);
const liveState = () => spaceFor(liveCadr(), sim.open ? homeFt3() : roomFt3());
const bestState = () => spaceFor(build().cadr, roomFt3());

const num = (x) => (x < 10 ? x.toFixed(1) : String(Math.round(x)));
const money = (x) => `$${Math.ceil(x - 0.005)}`; // round up, so nobody is a dollar short
function span(hours) {
  const min = Math.max(1, Math.round(hours * 60));
  return min < 60 ? t('minutes', { m: min }) : t('hours', { h: Math.floor(min / 60), m: min % 60 });
}
/** Filter check time, rounded down so the reminder comes early, not late. */
function checkHours() {
  const h = m.hoursToFilterCheck(untreated(), bestState(), build().cadr, build().filters);
  return Number.isFinite(h) ? Math.max(1, Math.floor(h)) : null;
}

// ------------------------------------------------------------ the page
function words() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('[data-ph]').forEach((el) => { el.placeholder = t(el.dataset.ph); });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  $('cityMsg').textContent = '';
}
function chip(el, pm) { const id = m.bandFor(pm); if (el.dataset.band !== id || el.dataset.l !== lang) { el.dataset.band = id; el.dataset.l = lang; el.textContent = t(id); } }
const list = (el, items) => { el.replaceChildren(...items.map((s) => Object.assign(document.createElement('li'), { textContent: s }))); };

function showInputs() {
  for (const k of ['w', 'l', 'h', 'home']) $(k).value = input[k];
  $('aqi').value = m.pmToAqi(input.pm); $('fan').checked = input.fan; $('filters').value = input.filters; $('budget').value = input.budget;
  document.querySelector(`[name=leak][value=${input.leak}]`).checked = true;
}

function showPlan() {
  advice = plan();
  const b = build();
  const cost = advice.options.find((o) => o.build.id === b.id).cost;
  const end = bestState();
  const start = untreated();
  $('aqiOut').textContent = m.pmToAqi(input.pm); chip($('aqiBand'), input.pm);
  $('pmOut').textContent = t('pm', { pm: num(input.pm) });
  $('budgetOut').textContent = money(input.budget);
  $('sample').hidden = !sampleShown;

  $('pick').textContent = t(`n_${b.id}`);
  const need = Math.round(advice.need), cadr = Math.round(b.cadr);
  let why = t('ok', { need, cadr });
  if (b.cadr < advice.need) {
    const biggest = Math.max(...BUILDS.map((x) => x.cadr));
    if (biggest < advice.need) why = t('big', { size: Math.round(input.w * input.l), area: Math.floor(m.areaCovered(biggest, input.h)) });
    else {
      const next = advice.options.filter((o) => o.enough).sort((x, y) => x.cost - y.cost)[0];
      why = t('small', { need, cadr, area: Math.floor(m.areaCovered(b.cadr, input.h)), more: money(next.cost), next: t(`n_${next.build.id}`).toLowerCase() });
    }
  } else if (cost > input.budget) why += ' ' + t('over', { gap: money(cost - input.budget) });
  $('why').textContent = why;

  const reach = m.hoursToReach(start, end, m.GOOD_LIMIT);
  const facts = [
    [t('cost'), money(cost), cost < b.price - 1 ? t('costNote', { full: money(b.price) }) : ''],
    [t('reach'), start <= m.GOOD_LIMIT ? t('already') : Number.isFinite(reach) ? span(reach) : t('never'), ''],
    [t('after'), `${num(end.settlesAt)} µg/m³`, ''],
    [t('noise'), t('dba', { n: b.noise }), ''],
  ];
  $('facts').replaceChildren(...facts.map(([k, v, s]) => {
    const d = document.createElement('div'); d.append(Object.assign(document.createElement('dt'), { textContent: k }));
    const dd = Object.assign(document.createElement('dd'), { textContent: v });
    if (s) dd.append(Object.assign(document.createElement('small'), { textContent: s })); d.append(dd); return d;
  }));

  const parts = !b.diy ? [[t('p_store')]] : [
    [t('p_fan'), input.fan],
    b.thick === 4 ? [t('p_thick')] : [t('p_filter', { n: b.filters }), input.filters >= b.filters],
    ...(b.id === 'ring' || b.id === 'wedge' || b.id === 'box' ? [[t('p_card')]] : []), [t('p_tape')]];
  $('parts').replaceChildren(...parts.map(([s, have]) => {
    const li = document.createElement('li'); li.append(Object.assign(document.createElement('span'), { textContent: s }));
    if (have) li.append(Object.assign(document.createElement('b'), { textContent: t('haveIt') })); return li;
  }));
  if (b.diy) { const li = document.createElement('li'); li.append(t('merv')); $('parts').append(li); }
  list($('steps'), t(`b_${b.id}`)); list($('rules'), t('rules')); list($('safety'), t('safety'));

  const h = checkHours();
  document.querySelector('.filter').hidden = !h;
  if (h) $('filterH').textContent = t('filter', { h: h === 1 ? t('oneHour') : t('nHours', { h }) });

  $('rows').replaceChildren(...advice.options.map((o) => {
    const tr = document.createElement('tr'); tr.setAttribute('aria-current', o.build.id === b.id);
    for (const s of [t(`n_${o.build.id}`), Math.round(o.build.cadr), money(o.cost), t('dba', { n: o.build.noise }), o.enough ? t('yes') : t('no')]) tr.append(Object.assign(document.createElement('td'), { textContent: s }));
    const btn = Object.assign(document.createElement('button'), { type: 'button', textContent: t('pickThis') });
    btn.setAttribute('aria-label', `${t('pickThis')}: ${t(`n_${o.build.id}`)}`);
    btn.onclick = () => { chosen = o.build.id; showPlan(); showSwitches(); $('plan').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    const td = document.createElement('td'); td.append(btn); tr.append(td); return tr;
  }));

  const lower = start > 0 ? Math.round((1 - end.settlesAt / start) * 100) : 0;
  $('bars').replaceChildren(...[[t('e1'), lower], [t('e2'), 61.5], [t('e3'), 15]].map(([s, p]) => {
    const d = document.createElement('div'); d.className = 'bar';
    d.append(`${s}: `, Object.assign(document.createElement('b'), { textContent: t('lower', { p }) }));
    const i = document.createElement('i'); i.style.width = `${p}%`; d.append(i); return d;
  }));

  const pc = $('pic'), g = pc.getContext('2d'); g.clearRect(0, 0, 560, 440);
  g.fillStyle = 'rgba(29,59,64,.12)'; g.beginPath(); g.ellipse(290, 398, 210, 24, 0, 0, 7); g.fill();
  drawBuild(g, b.id, b.id === 'box' || b.id === 'wedge' ? 185 : 235, 402, b.id === 'box' ? 205 : b.id === 'wedge' ? 230 : 290, { spin: 0.3 });
  pc.setAttribute('aria-label', t(`n_${b.id}`));
}

function showSwitches() {
  const set = (id, on, a, b2) => { $(id).textContent = t(on ? b2 : a); };
  set('bFan', sim.on, 'fanOn', 'fanOff'); $('bFan').classList.toggle('main', !sim.on);
  set('bDoor', sim.open, 'doorOpen', 'doorClose'); $('bDoor').setAttribute('aria-pressed', sim.open);
  set('bFilter', sim.choked, 'choke', 'fresh'); $('bFilter').setAttribute('aria-pressed', sim.choked);
  const s = liveState(), c = num(s.settlesAt);
  const key = !sim.on ? 's_off' : sim.open && sim.choked ? 's_both' : sim.open ? 's_door' : sim.choked ? 's_choke' : s.settlesAt < m.GOOD_LIMIT ? 's_ok' : 's_never';
  const reach = m.hoursToReach(untreated(), s, m.GOOD_LIMIT);
  $('say').textContent = t(key, { c: key === 's_off' ? num(untreated()) : c, t: Number.isFinite(reach) ? span(reach) : '' });
  $('scene').setAttribute('aria-label', $('say').textContent);
}

function restart(on = false) {
  Object.assign(sim, { on, open: false, choked: false, t: 0, level: untreated(), past: [[0, untreated()]] });
  showSwitches();
}
function changed() { sampleShown = false; chosen = null; const on = sim.on; showPlan(); restart(on); }

// ------------------------------------------------------------ chart
function chart() {
  const from = Math.max(0, sim.t - 80), to = from + 120, top = Math.max(16, untreated() * 1.22, sim.level * 1.15);
  const X = (min) => ((min - from) / 120) * 800, Y = (c) => 204 - (c / top) * 196;
  const line = (pts) => pts.map(([a, c], i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(c).toFixed(1)}`).join('');
  const s = liveState(), next = [];
  for (let k = sim.t; k <= to; k += 2) next.push([k, m.levelAfter(sim.level, s, (k - sim.t) / 60)]);
  const past = [...sim.past, [sim.t, sim.level]];
  $('chart').innerHTML = `<rect x="0" y="${Y(9)}" width="800" height="${210 - Y(9)}" fill="#d9eee2"/>
    <path d="M0 ${Y(untreated())}H800" stroke="#a5451b" stroke-width="2" stroke-dasharray="3 7" fill="none" vector-effect="non-scaling-stroke"/>
    <path d="${line(past)}L${X(sim.t)} 210L${X(past[0][0])} 210Z" fill="#a5451b" opacity=".12"/>
    <path d="${line(next)}" stroke="#1c5f63" stroke-width="2.5" stroke-dasharray="2 6" stroke-linecap="round" fill="none" vector-effect="non-scaling-stroke"/>
    <path d="${line(past)}" stroke="#1c5f63" stroke-width="4" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>`;
  const pc = (y) => (y / 210) * 100;
  const end = next.at(-1)?.[1] ?? sim.level;
  $('chartText').innerHTML = `<span style="right:.5rem;top:calc(${pc(Y(untreated()))}% - 1.35rem);color:#a5451b">${t('cNo')}: ${num(untreated())}</span>
    <span style="left:.5rem;bottom:.15rem;color:#17603c;background:none">${t('cGood')}</span>
    ${Math.abs(end - untreated()) > top * 0.16 ? `<span style="right:.5rem;top:calc(${pc(Math.min(Y(end), 176))}% - 1.5rem);color:#1c5f63">${t('cNext', { t: span(to / 60) })}: ${num(end)}</span>` : ''}`;
  $('clock').textContent = t('since', { t: sim.t < 1 ? t('minutes', { m: 0 }) : span(sim.t / 60) });
}

// ------------------------------------------------------------ running it
let last = null, lastChart = 0;
function frame(now) {
  const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000); last = now;
  if (sim.on || Math.abs(sim.level - untreated()) > 0.05) {
    const min = dt * speed(liveState().rate);
    sim.level = m.levelAfter(sim.level, liveState(), min / 60); sim.t += min;
    if (sim.t - sim.past.at(-1)[0] > 0.7) sim.past.push([sim.t, sim.level]);
    while (sim.past.length > 2 && sim.past[1][0] < sim.t - 82) sim.past.shift();
  }
  const view = { on: sim.on, open: sim.open, choked: sim.choked, build: build().id, effective: liveCadr(), level: sim.level, homeLevel: sim.open ? sim.level : untreated(), outdoor: input.pm };
  scene.step(dt, view); scene.draw(view);
  $('level').textContent = num(sim.level); chip($('band'), sim.level);
  if (now - lastChart > 60) { chart(); lastChart = now; }
  requestAnimationFrame(frame);
}

$('bFan').onclick = () => { sim.on = !sim.on; showSwitches(); };
$('bDoor').onclick = () => {
  sim.open = !sim.open;
  if (sim.open) { sim.past.push([sim.t, sim.level]); sim.level = m.mixWithHome(sim.level, roomFt3(), untreated(), homeFt3()); sim.past.push([sim.t, sim.level]); }
  showSwitches();
};
$('bFilter').onclick = () => { sim.choked = !sim.choked; showSwitches(); };
$('bReset').onclick = () => restart(false);
document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { lang = b.dataset.lang; save('lang', lang); t = translator(lang); words(); showPlan(); showSwitches(); }; });

$('form').addEventListener('submit', (e) => e.preventDefault());
$('aqi').oninput = (e) => { input.pm = m.aqiToPm(+e.target.value); changed(); };
$('budget').oninput = (e) => { input.budget = +e.target.value; changed(); };
$('fan').onchange = (e) => { input.fan = e.target.checked; changed(); };
$('filters').onchange = (e) => { input.filters = +e.target.value; changed(); };
document.querySelectorAll('[name=leak]').forEach((r) => { r.onchange = () => { input.leak = r.value; changed(); }; });
for (const k of ['w', 'l', 'h', 'home']) {
  $(k).oninput = (e) => { const v = +e.target.value, { min, max } = e.target; if (v >= +min && v <= +max) { input[k] = v; changed(); } };
  $(k).onblur = (e) => { const v = +e.target.value || input[k]; input[k] = Math.min(+e.target.max, Math.max(+e.target.min, v)); e.target.value = input[k]; changed(); };
}

async function lookUp() {
  const name = $('city').value.trim(); if (!name) { $('city').focus(); return; }
  const say = (k, v) => { $('cityMsg').textContent = t(k, v); };
  say('cityWait');
  try {
    const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=${lang}&name=${encodeURIComponent(name)}`)).json();
    const place = g.results?.[0]; if (!place) { say('cityNone'); return; }
    const q = `latitude=${place.latitude.toFixed(2)}&longitude=${place.longitude.toFixed(2)}&current=pm2_5`;
    const a = await (await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}`)).json();
    const pm = a.current?.pm2_5; if (typeof pm !== 'number') throw new Error('no reading');
    input.pm = Math.min(325.4, pm); $('aqi').value = m.pmToAqi(pm); changed();
    say('cityOk', { place: [place.name, place.admin1].filter(Boolean).join(', '), aqi: m.pmToAqi(pm) });
  } catch { say('cityFail'); }
}
$('cityBtn').onclick = lookUp;
$('city').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); lookUp(); } };

$('cal').onclick = () => {
  const h = checkHours(); if (!h) return;
  const z = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const at = new Date(Date.now() + h * 3600e3);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//One Clear Room//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@one-clear-room`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(at)}`, `DTEND:${z(new Date(+at + 9e5))}`,
    `RRULE:FREQ=HOURLY;INTERVAL=${h};COUNT=10`, `SUMMARY:${t('calTitle')}`, `DESCRIPTION:${t('calBody').replace(/,/g, '\\,')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t('calTitle')}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'filter-checks.ics' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('print').onclick = () => window.print();
addEventListener('resize', () => scene.resize());

words(); showInputs(); showPlan(); restart(false); requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') {
  const first = !navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    if (!first) return; const o = $('offline'); o.textContent = t('offline'); o.hidden = false; setTimeout(() => { o.hidden = true; }, 3000);
  }).catch(() => {});
}
