export const CONTRACTS = [
  { id: 'standard', tips: .10, unlock: 0, fx: {} },
  { id: 'rush', tips: .35, unlock: 0, fx: { interval: .8 } },
  { id: 'dangerous', tips: .60, unlock: 6, fx: { budget: 1.15, elite: 1 } },
  { id: 'hazard', tips: .40, unlock: 2, fx: { hazard: .7 } },
  { id: 'careful', tips: .45, unlock: 3, fx: {}, maxHits: 6 },
];
export const contract = id => CONTRACTS.find(c => c.id === id);
export const contractOffers = (maxCleared, seed) => { const open = CONTRACTS.filter(c => c.unlock <= maxCleared), third = open.slice(2); return [open[0], open[1], third.length ? third[seed % third.length] : null].filter(Boolean); };
export const COMBO = [[0, 1], [4, 1.25], [8, 1.5], [16, 2], [24, 2.5], [32, 3]];
export const comboTier = n => { let t = 0; for (let i = 0; i < COMBO.length; i++) if (n >= COMBO[i][0]) t = i; return t; };
