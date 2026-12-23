// Every tunable number of the game lives here or in the other data/ files.
export const VERSION = '1.0.0';
export const SCHEMA = 1;
export const TPS = 20;            // fixed simulation rate
export const MU = 1000;           // milli-units for HP/MP/ST and distance

export const HERO_BASE = { hp: 100, mp: 45, st: 70, pow: 10, aim: 10, arc: 10, def: 6, res: 4, crit: 5, critDmg: 1.5 };
export const HERO_GROW = { hp: 7, mp: 3, st: 2, pow: 1, aim: 1, arc: 1, def: 0.7, res: 0.5 };
export const REGEN = { mp: 2.0, st: 5, hpPct: 0.003, oocHp: 0.03, oocMp: 0.05, oocSt: 0.10 };
export const MAX_LEVEL = 80;
// GDD formula round(60 + 18L + 5L^1.7) times a data-driven pacing factor (see BALANCE_REPORT.md).
export const XP_PACE = { base: 1.0, perLevel: 0.066, from: 5 };
export function xpToNext(L) {
  const gdd = 60 + 18 * L + 5 * Math.pow(L, 1.7);
  return Math.round(gdd * (XP_PACE.base + XP_PACE.perLevel * Math.max(0, L - XP_PACE.from)));
}
export function masteryToNext(M) { return 12 + 4 * M + Math.round(0.4 * M * M); }

export const CAPS = { mitigation: 0.75, crit: 65, haste: 50, evade: 30, block: 50, mastery: 20, echo: 20, hunterDrop: 10 };

export const STYLES = {
  blade: { id: 'blade', charge: 1.25, reach: 1.2, cost: { st: 8 }, attr: 'pow', tired: 0.60, el: 'phys' },
  bow:   { id: 'bow',   charge: 1.55, reach: 6.0, cost: { st: 6, ar: 1 }, attr: 'aim', tired: 0.60, el: 'phys' },
  staff: { id: 'staff', charge: 1.40, reach: 5.0, cost: { mp: 5 }, attr: 'arc', tired: 0.45, el: 'arcane' },
};
export const STYLE_IDS = ['blade', 'bow', 'staff'];

export const MOVE = { hero: 3, retreat: 2, retreatCd: 2, retreatDur: 0.9, start: 6, min: 0.8, max: 8, back: -3, arrow: 16, bolt: 13 };
export const FLOW = { walk: 3.2, victory: 0.9, recovery: 15, recoveryFast: 8, maxLoss: 3, potionCd: 8, wardDur: 10, scrollCd: 60, foregroundGap: 2 };

export const STATUS = {
  bleed:  { pct: 0.20, dur: 4, cap: 3, dot: true },
  burn:   { pct: 0.15, dur: 5, cap: 3, dot: true },
  poison: { pct: 0.10, dur: 6, cap: 4, dot: true },
  slow:   { pct: 0.20, dur: 5 },
  shock:  { pct: 0.15, hits: 2, dur: 12 },
  curse:  { pct: 0.15, dur: 6 },
  bossDot: 0.65, bossSlow: 0.5, bossStagger: 0.35, staggerImmune: 8, stun: 1,
};

// Region enemy base table: HP ATK DEF RES XP GOLD. Values follow GDD 7.1 with the tuning noted in BALANCE_REPORT.md.
export const REGION_BASE = [null,
  { hp: 65,   atk: 9,   def: 5,  res: 3,  xp: 12,  gold: 6 },
  { hp: 160,  atk: 20,  def: 14, res: 10, xp: 27,  gold: 13 },
  { hp: 320,  atk: 33,  def: 24, res: 20, xp: 50,  gold: 24 },
  { hp: 540,  atk: 50,  def: 36, res: 28, xp: 83,  gold: 38 },
  { hp: 840,  atk: 70,  def: 48, res: 42, xp: 120, gold: 57 },
  { hp: 1200, atk: 95,  def: 60, res: 55, xp: 170, gold: 80 },
  { hp: 1680, atk: 125, def: 75, res: 70, xp: 230, gold: 110 },
  { hp: 2250, atk: 158, def: 92, res: 85, xp: 310, gold: 145 },
];
export const TYPE_MUL = {
  hp: [0.65, 0.85, 1.0, 1.25, 1.45], dmg: [0.8, 0.9, 1.0, 1.05, 1.15],
  int: [1.1, 1.35, 1.6, 1.8, 2.0], xp: [0.8, 0.9, 1.0, 1.15, 1.3],
};
export const BOSS_MUL = { mini: { hp: 4, atk: 1.4, xp: 6, int: 2.2 }, main: { hp: 8, atk: 1.65, xp: 12, int: 2.5 } };

// Calibrated on top of the GDD table (tools/calibrate.mjs): index = region. n = normal, e = mini boss, f = chapter boss.
export const TUNE = {
  n: { hp: [0, 1, 1, 1.05, 1.05, 1.1, 1.1, 1.15, 1.15], atk: [0, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.25, 1.3] },
  e: [0, 2.6, 1.85, 1.75, 2.4, 2.1, 2.3, 2.45, 2.4],
  f: [0, 1.75, 1.3, 1.6, 1.55, 1.9, 2.1, 1.72, 2.15],
  atkPow: 0.6,
  edition: [0, 1, 0.8, 0.65, 0.5], // exponent on the tuning only; the GDD edition multipliers stay untouched
};

export const DROPS = {
  material: 0.35, potion: 0.12, gear: 0.06, target: 0.02, bossGear: 0.20, bossPity: 10,
  pitySteps: [[99, 1], [75, 0.10], [50, 0.05], [30, 0.03], [0, 0.02]],
  rarity: [60, 25, 10, 4, 1], imprintChance: [0, 0, 0.4, 0.7, 1.0], eliteGear: 0.06,
};
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const RARITY_MUL = [1.0, 1.12, 1.28, 1.48, 1.72];

export const BAG = { size: 60, inbox: 30, stack: 9999, buyback: 10 };
export const UPGRADE = { max: 5, per: 0.06 };
export const upgradeGold = (T, rank) => Math.round(40 * Math.pow(T, 1.45) * Math.pow(rank + 1, 1.5));
export const upgradeMats = (T, rank) => (rank >= 2 ? 1 + rank : 0);
export const sellPrice = (T, rarity, rank) => Math.round(14 * Math.pow(T, 1.35) * RARITY_MUL[rarity] * (1 + 0.1 * rank));
export const merchantPrice = (T) => Math.round(100 * Math.pow(T, 1.4));
export const respecCost = (L) => 200 * L;

export const STARTER = { potion_hp_s: 5, potion_mp_s: 5, arrow_steel: 60 };
export const OFFLINE = { capH: 8, capIII: 12, capT2: 4, capT2Max: 16, capT4: 24 };
