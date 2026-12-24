// Central tuning. Every number that affects balance lives here.
export const ECO = {
  startCoins: 80,
  maxStat: 200,
  power: (l) => 1 + 0.038 * l + 0.00032 * l * l,
  range: (l) => 44 + 0.33 * l + 14 * (1 - Math.exp(-l / 50)),
  speed: (l) => 100 + 0.65 * l + 16 * (1 - Math.exp(-l / 65)),
  rangeCap: 140,
  speedCap: 280,
  cost: {
    power: (l) => Math.ceil(14 * Math.pow(1 + l / 8, 1.55)),
    range: (l) => Math.ceil(17 * Math.pow(1 + l / 8, 1.6)),
    speed: (l) => Math.ceil(16 * Math.pow(1 + l / 8, 1.6)),
  },
  worldCoin: (w) => 1 + 0.1 * (w - 1),
  worldMass: (w) => 1 + 0.24 * (w - 1) + 0.022 * (w - 1) ** 2, // the squared term keeps late rooms from ending too fast
  goldFactor: 3,
  replay: 0.65,
  goldenBonus: 0.3,
  megaBonus: 0.45,
  advanceBonus: (w, l) => Math.round(15 + 5 * w + 2 * l),
  perfectBonus: (w) => Math.round(20 + 4 * w),
  dailyFactor: 1.4,
  dailyBonus: (w) => Math.round(30 + 5 * w),
  endlessFactor: 1.05,
  star: [0.8, 0.9, 1],
};
export const STATS = ['power', 'range', 'speed'];
/** Coins for one captured object before mode multipliers. */
export const objectCoins = (def, world, gold) => Math.max(1, Math.round(def.value * ECO.worldCoin(world) * (gold ? ECO.goldFactor : 1)));

/** Physics tuning, see docs/BALANCE_REPORT.md for measurements. */
export const PHY = {
  dt: 1 / 60,
  vacR: 13,
  accBase: 520, accMax: 2600, accExp: 0.75, accFloor: 0.22,
  drag: 5, maxPull: 500,
  swirlNear: 130, swirlFar: 40,
  dwellBase: 0.1, dwellK: 0.42, dwellExp: 0.85, dwellMin: 0.12, dwellMax: 5,
  grab: 5,                // extra reach of the intake beyond body + object radius
  vacAccel: 9, vacStop: 0.12,
};
export const dwellTime = (mass, power) => Math.min(PHY.dwellMax, Math.max(PHY.dwellMin, PHY.dwellBase + PHY.dwellK * Math.pow(mass / power, PHY.dwellExp)));
export const pullAccel = (mass, power, t) => Math.min(PHY.accMax, PHY.accBase * Math.pow(power / mass, PHY.accExp) * (PHY.accFloor + (1 - PHY.accFloor) * t));
