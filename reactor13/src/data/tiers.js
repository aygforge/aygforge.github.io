// GDD 4.3: career technology factor. Index 0 is tier 1.
export const TIER_FACTORS = Object.freeze([1, 3, 12, 60, 350, 2500, 20000, 150000]);
export const MAX_TIER = TIER_FACTORS.length;
export const tierFactor = (tier) => TIER_FACTORS[tier - 1];

// Every rule constant the solver and economy read. Tuning happens here and in contracts.js only.
export const RULES = Object.freeze({
  energyCap: 1e12,
  heatMax: 120,
  heatCritical: 100,
  heatAfterOverheat: 85,
  overheatBaseDamage: 8,
  baseHeat: 3,
  startHeat: 12,
  baseIntegrity: 100,
  reserveCap: 12,
  shieldCap: 8,
  lowIntegrity: 35,
  lowIntegrityMult: 0.75,
  holdCost: 2,
  trimCost: 3,
  boostCost: 4,
  boostAmp: 0.5,
  boostHeat: 2,
  ventHeat: 15,
  ventMult: 0.8,
  ventCooldown: 3,
  patchAmount: 15,
  patchMax: 2,
  patchCostShare: 0.12,
  tierCostBase: 40,
  tierCostGrowth: 1.6,
  fitCostBase: 12,
  fitCostGrowth: 1.5,
  fitCeiling: 3,
  permitDiscount: 0.1,
  // Chapter in which each manipulation tool becomes a base ability.
  toolChapter: Object.freeze({ vent: 1, patch: 1, hold: 2, boost: 2, fit: 2, trim: 3, fitX: 4 }),
});
