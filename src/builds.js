// Cleaner designs measured by EPA researchers in a room-sized smoke chamber.
// Holder, Halliday & Virtaranta (2022), Indoor Air, Table 2. Public domain in the USA.
// cadr in cfm, noise in dBA at 2 ft, price in US dollars (April 2022, fan included).
import { minimumCadr } from './model.js';

export const FAN_PRICE = 30;      // "~$30" for fan A, section 3.5
export const FILTER_PRICE = 9.4;  // wedge minus single filter: 54.78 - 45.38

export const BUILDS = [
  { id: 'basic', cadr: 111.2, sd: 1.3, filters: 1, thick: 1, price: 45.38, noise: 55, diy: true },
  { id: 'ring', cadr: 156.1, sd: 3.6, filters: 1, thick: 1, price: 45.38, noise: 62, diy: true },
  { id: 'thick', cadr: 247.9, sd: 14.6, filters: 1, thick: 4, price: 72.81, noise: 63, diy: true },
  { id: 'wedge', cadr: 263.1, sd: 21.8, filters: 2, thick: 1, price: 54.78, noise: 61, diy: true },
  { id: 'box', cadr: 400.9, sd: 30.7, filters: 4, thick: 1, price: 73.59, noise: 55, diy: true },
  { id: 'store', cadr: 118.9, sd: 0.7, filters: 1, thick: 0, price: 123.05, noise: 51, diy: false },
];

export const buildById = (id) => BUILDS.find((b) => b.id === id);

/** What is left to buy once you subtract what is already at home. */
export function costToYou(build, { ownFan = false, ownFilters = 0 } = {}) {
  if (!build.diy) return build.price;
  let cost = build.price;
  if (ownFan) cost -= FAN_PRICE;
  if (build.thick === 1) cost -= FILTER_PRICE * Math.min(ownFilters, build.filters);
  return Math.max(0, cost);
}

/** Cheapest design that is big enough for the room and fits the budget.
 *  If none does, the strongest one that is affordable, marked as too small. */
export function recommend({ areaFt2, ceilingFt = 8, budget = Infinity, ownFan = false, ownFilters = 0 }) {
  const need = minimumCadr(areaFt2, ceilingFt);
  const options = BUILDS.map((build) => {
    const cost = costToYou(build, { ownFan, ownFilters });
    return { build, cost, enough: build.cadr >= need, affordable: cost <= budget + 0.005 };
  });
  const reachable = options.filter((o) => o.affordable);
  const enough = reachable.filter((o) => o.enough)
    .sort((a, b) => a.cost - b.cost || b.build.cadr - a.build.cadr);
  if (enough.length) return { need, pick: enough[0], status: 'ok', options };
  if (reachable.length) {
    const strongest = [...reachable].sort((a, b) => b.build.cadr - a.build.cadr)[0];
    const roomTooBig = !options.some((o) => o.enough);
    return { need, pick: strongest, status: roomTooBig ? 'room-too-big' : 'budget-too-small', options };
  }
  const cheapest = [...options].sort((a, b) => a.cost - b.cost || b.build.cadr - a.build.cadr)[0];
  return { need, pick: cheapest, status: 'over-budget', options };
}
