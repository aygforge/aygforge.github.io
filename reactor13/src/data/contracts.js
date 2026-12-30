// GDD 5.3 + 7.2. Original GDD targets are kept in `gddTarget`; any difference in `target` is explained in DESIGN_DECISIONS.md.
const parse = (s) => s.split(/,\s*/).map((e) => {
  const [at, code] = e.split(':');
  const stage = code.length > 1 ? Number(code[1]) : undefined;
  return Object.freeze(stage === undefined ? { at: Number(at), code } : { at: Number(at), code: code[0], stage });
});
const c = (id, min, max, gddTarget, tiers, objectives, incidents, tune = {}) => Object.freeze({
  id, chapter: Number(id[1]), slot: 'ABC'.indexOf(id[2]), minPulses: min, maxPulses: max, gddTarget, target: gddTarget,
  startTier: tiers[0], maxTier: tiers[1], objectives: Object.freeze(objectives.map(Object.freeze)), incidents: Object.freeze(parse(incidents)),
  heat: 0, envMult: 1, startEnergy: 0, startHeat: 12, startReserve: 0, startShield: 0, reward: Number(id[1]) + 1, ...tune,
});
const o = (type, value) => ({ type, value });
export const CONTRACTS = Object.freeze([
  c('C1A', 8, 24, 100, [1, 2], [], '8:H, 14:G', { heat: 0, target: 350 }),
  c('C1B', 10, 28, 180, [1, 2], [o('telemetry', 2)], '7:H, 12:G, 20:L', { heat: 1, target: 750 }),
  c('C1C', 14, 32, 350, [1, 2], [o('integrity', 35)], '6:H, 10:G, 16:H, 23:G', { heat: 2, target: 1200 }),
  c('C2A', 10, 30, 240, [1, 3], [o('coolantRoutes', 2)], '5:C, 10:H, 17:G, 24:L', { heat: 2, target: 1900 }),
  c('C2B', 12, 34, 500, [1, 3], [o('reserve', 4)], '6:D, 12:G, 18:C, 25:D', { heat: 3, target: 3200 }),
  c('C2C', 16, 36, 900, [1, 3], [o('integrity', 40)], '5:H, 11:F, 18:L, 26:C, 32:G', { heat: 3, target: 4000 }),
  c('C3A', 12, 32, 1800, [2, 4], [o('moduleRanks', 3)], '5:L, 10:H, 15:F, 22:H, 28:C', { heat: 3, target: 15000 }),
  c('C3B', 14, 36, 3300, [2, 4], [o('resonances', 3)], '6:G, 11:H, 17:D, 24:F, 30:L', { heat: 4, target: 18500 }),
  c('C3C', 16, 40, 5600, [2, 4], [o('integrity', 30)], '5:H, 10:F, 16:C, 22:H, 30:F, 36:L', { heat: 4, target: 25000 }),
  c('C4A', 12, 34, 7000, [3, 5], [o('telemetry', 6)], '5:I, 10:N, 16:G, 22:I, 29:H', { heat: 4, target: 72000 }),
  c('C4B', 14, 38, 14000, [3, 5], [o('trims', 1)], '6:N, 11:I, 16:X, 22:F, 29:D, 34:N', { heat: 4, target: 130000 }),
  c('C4C', 16, 42, 27000, [3, 5], [o('resonances', 4)], '5:X, 11:N, 17:F, 23:I, 30:X, 37:H', { heat: 5, target: 165000 }),
  c('C5A', 14, 36, 42000, [4, 6], [o('shield', 2)], '5:G, 11:F, 17:L, 23:H, 30:F', { heat: 4, target: 800000 }),
  c('C5B', 16, 40, 80000, [4, 6], [o('integrity', 45)], '5:D, 10:H, 15:F, 21:L, 28:C, 35:F', { heat: 5, target: 1050000 }),
  c('C5C', 18, 44, 150000, [4, 6], [o('telemetry', 8)], '5:F, 11:I, 17:H, 23:F, 30:L, 37:D, 41:G', { heat: 5, target: 1150000 }),
  c('C6A', 16, 38, 300000, [5, 8], [o('moduleRanks', 5)], '5:X, 11:H, 17:G, 22:N, 28:F, 34:L', { heat: 5, target: 44000000 }),
  c('C6B', 18, 44, 700000, [5, 8], [o('resonances', 5)], '5:I, 10:N, 16:X, 22:F, 28:D, 35:H, 40:L', { heat: 5, target: 62000000 }),
  c('C6C', 20, 48, 1500000, [5, 8], [o('integrity', 35), o('telemetry', 10)], '5:H, 10:N, 15:X, 20:F, 26:I, 31:H, 36:G, 37:Y0, 38:Y1, 39:Y2, 45:G', { heat: 6, target: 62000000 }),
]);
// Optional 100-dispatch stress test (GDD 7.3). Pressure ramps are pure functions of the dispatch index.
export const STRESS = Object.freeze({
  id: 'STRESS', chapter: 6, slot: 0, minPulses: 100, maxPulses: 100, gddTarget: 0, target: 0, startTier: 1, maxTier: 8,
  objectives: Object.freeze([]), envMult: 1, heat: 0, startEnergy: 0, startHeat: 12, startReserve: 0, startShield: 0, reward: 0, stress: true,
  heatRampEvery: 20,
  incidents: Object.freeze(Array.from({ length: 20 }, (_, k) => Object.freeze({ at: (k + 1) * 5, code: 'GHFC'[k % 4] }))),
});
export const CONTRACT_BY_ID = Object.freeze(Object.fromEntries([...CONTRACTS, STRESS].map((x) => [x.id, x])));
export const CONTRACT_IDS = Object.freeze(CONTRACTS.map((x) => x.id));
export const contractOrder = (id) => (id === 'STRESS' ? CONTRACTS.length - 1 : CONTRACT_IDS.indexOf(id));
export const OBJECTIVE_TYPES = Object.freeze(['telemetry', 'integrity', 'coolantRoutes', 'reserve', 'shield', 'moduleRanks', 'resonances', 'trims']);
