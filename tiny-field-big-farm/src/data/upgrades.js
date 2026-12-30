// costs[r] = price to go from rank r to rank r+1. unlockPlots = plots that must be open.
export const UPGRADES = Object.freeze({
  tool:   Object.freeze({ id: 'tool',   unlockPlots: 1, costs: Object.freeze([12, 90, 650, 4500, 34000, 250000]) }),
  soil:   Object.freeze({ id: 'soil',   unlockPlots: 1, costs: Object.freeze([18, 65, 240, 850, 3000, 11000, 39000, 140000, 500000]) }),
  helper: Object.freeze({ id: 'helper', unlockPlots: 2, costs: Object.freeze([70, 220, 700, 2200, 7200, 23000, 75000, 245000]) }),
  market: Object.freeze({ id: 'market', unlockPlots: 3, costs: Object.freeze([200, 650, 2100, 6800, 22000, 71000, 230000, 740000, 2400000, 7800000]) }),
});
export const UPGRADE_IDS = Object.freeze(Object.keys(UPGRADES));
export const maxRank = (id) => UPGRADES[id].costs.length;
export const MARKET_STEP_PERCENT = 15;
export const HELPER_PERIOD_SECONDS = 2.2;
export const FINAL_GOAL_COINS = 8_000_000;
export const MAX_COINS = 1e12;
