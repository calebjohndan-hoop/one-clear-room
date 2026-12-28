// All the physics and rules behind the plan. Pure functions, no page access,
// so every number on screen can be tested. Sources are listed in SOURCES.md.

export const CFM_TO_M3H = 1.699;      // 1 cubic foot per minute in m3 per hour
export const FT3_TO_M3 = 0.0283168;
export const GOOD_LIMIT = 9.0;        // ug/m3, top of EPA's "Good" band (2024 breakpoints)

// How fast fine particles settle on surfaces, per hour.
// PTEAM study of homes in Riverside, California (Ozkaynak et al. 1996).
export const SETTLING = 0.39;

// Smoke caught by EPA's lab filter by the time it had stopped working, in mg
// (Holder et al. 2022, section 3.6).
export const CHOKED_MASS_MG = 10.0;

// Share of its cleaning power a smoke-choked filter keeps: 4.31 of 111.2 cfm.
export const CHOKED_SHARE = 4.31 / 111.2;

// Share of outdoor PM2.5 found indoors with no plan in place.
export const LEAKINESS = {
  tight: 0.29,    // median of Los Angeles homes during the January 2025 fires (Lu et al. 2025)
  average: 0.42,  // mean of the same homes
  leaky: 0.76,    // top of the range seen in homes on wildfire hours (Xiang et al. 2021, cited there)
};

// EPA's 2024 PM2.5 breakpoints: [AQI low, AQI high, ug/m3 low, ug/m3 high]
export const AQI_BANDS = [
  { id: 'good', aqi: [0, 50], pm: [0.0, 9.0] },
  { id: 'moderate', aqi: [51, 100], pm: [9.1, 35.4] },
  { id: 'sensitive', aqi: [101, 150], pm: [35.5, 55.4] },
  { id: 'unhealthy', aqi: [151, 200], pm: [55.5, 125.4] },
  { id: 'very', aqi: [201, 300], pm: [125.5, 225.4] },
  { id: 'hazardous', aqi: [301, 500], pm: [225.5, 325.4] },
];

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** PM2.5 in ug/m3 to AQI. EPA truncates the concentration to one decimal first. */
export function pmToAqi(pm) {
  const c = Math.floor(Math.max(0, pm) * 10 + 1e-9) / 10;
  const band = AQI_BANDS.find((b) => c <= b.pm[1]);
  if (!band) return 500;
  const [iLo, iHi] = band.aqi;
  const [cLo, cHi] = band.pm;
  return Math.round(((iHi - iLo) / (cHi - cLo)) * (c - cLo) + iLo);
}

/** AQI to PM2.5, the same table read backwards. */
export function aqiToPm(aqi) {
  const i = clamp(Math.round(aqi), 0, 500);
  const band = AQI_BANDS.find((b) => i <= b.aqi[1]);
  const [iLo, iHi] = band.aqi;
  const [cLo, cHi] = band.pm;
  return cLo + ((i - iLo) * (cHi - cLo)) / (iHi - iLo);
}

export function bandFor(pm) {
  const c = Math.floor(Math.max(0, pm) * 10 + 1e-9) / 10;
  return (AQI_BANDS.find((b) => c <= b.pm[1]) ?? AQI_BANDS.at(-1)).id;
}

/** EPA: clean air delivery (cfm) of at least two thirds of the floor area (sq ft).
 *  EPA's rule assumes 8 ft ceilings. Scaling by height is our extension of it. */
export function minimumCadr(areaFt2, ceilingFt = 8) {
  return (2 / 3) * areaFt2 * (ceilingFt / 8);
}

/** Largest floor area a cleaner covers under the same rule. */
export function areaCovered(cadrCfm, ceilingFt = 8) {
  return (cadrCfm * 1.5 * 8) / ceilingFt;
}

/** How many times an hour the cleaner replaces the air in a space. */
export function airChanges(cadrCfm, volumeFt3) {
  return (cadrCfm * 60) / volumeFt3;
}

/** Natural loss rate per hour (leakage plus settling) that matches a measured
 *  indoor share F, taking full penetration: F = a / (a + k)  =>  a + k = k / (1 - F). */
export function naturalLoss(indoorShare) {
  return SETTLING / (1 - indoorShare);
}

/** One well-mixed space: smoke leaks in, settles, and is filtered out.
 *  Returns where the level ends up and how fast it gets there. */
export function roomState({ outdoor, indoorShare, volumeFt3, cadrCfm }) {
  const natural = naturalLoss(indoorShare);
  const cleaned = airChanges(cadrCfm, volumeFt3);
  const rate = natural + cleaned;
  return { settlesAt: (indoorShare * natural * outdoor) / rate, rate, natural, cleaned };
}

/** Level after some hours, starting from `start`. Exact solution, no stepping error. */
export function levelAfter(start, state, hours) {
  return state.settlesAt + (start - state.settlesAt) * Math.exp(-state.rate * hours);
}

/** Hours until the level reaches `target`, or Infinity if it never will. */
export function hoursToReach(start, state, target) {
  if (start <= target) return 0;
  if (state.settlesAt >= target) return Infinity;
  return Math.log((start - state.settlesAt) / (target - state.settlesAt)) / state.rate;
}

/** Opening the door mixes the room with the rest of the home at once. */
export function mixWithHome(roomLevel, roomFt3, homeLevel, homeFt3) {
  const home = Math.max(roomFt3, homeFt3);
  return (roomLevel * roomFt3 + homeLevel * (home - roomFt3)) / home;
}

/** Smoke caught by the filters after some hours, in mg. */
export function smokeCaughtMg(start, state, cadrCfm, hours) {
  const flow = cadrCfm * CFM_TO_M3H; // m3 per hour
  const dose = state.settlesAt * hours
    + ((start - state.settlesAt) * (1 - Math.exp(-state.rate * hours))) / state.rate;
  return (flow * dose) / 1000;
}

/** Hours until each filter has caught as much smoke as EPA's failed lab filter.
 *  A prompt to look at the filter, not a prediction that it has failed. */
export function hoursToFilterCheck(start, state, cadrCfm, filters) {
  const limit = CHOKED_MASS_MG * filters;
  if (cadrCfm <= 0 || state.settlesAt <= 0) return Infinity;
  let lo = 0;
  let hi = 1;
  while (smokeCaughtMg(start, state, cadrCfm, hi) < limit) {
    hi *= 2;
    if (hi > 24 * 365) return Infinity;
  }
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (smokeCaughtMg(start, state, cadrCfm, mid) < limit) lo = mid; else hi = mid;
  }
  return hi;
}
