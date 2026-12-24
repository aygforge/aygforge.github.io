// Every tunable number of the game lives here or in the other data/ files.
export const VERSION = '1.4.0';
export const SCHEMA = 3; // 1.4.0: earlier saves are not opened, everyone starts over
export const TPS = 20;            // fixed simulation rate
export const MU = 1000;           // milli-units for HP/MP/ST and distance

export const HERO_BASE = { hp: 100, mp: 45, st: 70, pow: 10, aim: 10, arc: 10, def: 6, res: 4, crit: 5, critDmg: 1.5 };
export const HERO_GROW = { hp: 7, mp: 3, st: 2, pow: 1, aim: 1, arc: 1, def: 0.7, res: 0.5 };
// Wounds only close at a camp or in town (shares of the maximum per second); a fight and the road give back no HP.
// focus: a staff gathers mana as it always did, blades and bows only this share of it on the road. Stamina no longer outpaces what a fight costs.
export const REGEN = { mp: 1.6, st: 3, hpPct: 0, walkMp: 0.02, walkSt: 0.03, focus: 0.3, campHp: 0.03, campMp: 0.03, campSt: 0.06, townHp: 0.05, townMp: 0.05, townSt: 0.08 };
export const MP_SCALE = 0.03;     // spells and flat MP regeneration grow by this share per level, so mana stays a real budget
export const CAMP = { min: 3, goal: 95, mpGoal: 80, lowMp: 12, rest: 30, afterLoss: 90, call: 35, tired: 15, wake: 0.30 };
// Level gap = hero level - enemy level. Being above a place makes it comfortable, being below makes it deadly.
export const GAP = { out: 0.03, outMin: 0.55, outMax: 1.35, inn: 0.05, innMin: 0.35, innMax: 1.9, xpFrom: 3, xp: 0.10, xpMin: 0.12, xpUp: 0.04, xpMax: 1.2, safe: 6 };
export const gapOut = (g) => Math.min(GAP.outMax, Math.max(GAP.outMin, 1 + GAP.out * g));
export const gapIn = (g) => Math.min(GAP.innMax, Math.max(GAP.innMin, 1 - GAP.inn * g));
export const gapXp = (g) => (g >= 0 ? Math.max(GAP.xpMin, 1 - GAP.xp * Math.max(0, g - GAP.xpFrom)) : Math.min(GAP.xpMax, 1 - GAP.xpUp * g));
export const MAX_LEVEL = 80;
// GDD formula round(60 + 18L + 5L^1.7) times a data-driven pacing factor (see BALANCE_REPORT.md).
export const XP_PACE = [[1, 1.0], [4, 1.5], [8, 1.9], [12, 2.0], [20, 2.0], [30, 2.0], [40, 2.0], [50, 2.0], [60, 2.05], [70, 2.3], [80, 3.0]]; // [level, factor], linear in between
const paceAt = (L) => { let i = 1; while (i < XP_PACE.length - 1 && XP_PACE[i][0] < L) i++; const [a, x] = XP_PACE[i - 1], [b, y] = XP_PACE[i]; return x + (y - x) * Math.min(1, Math.max(0, (L - a) / (b - a))); };
export function xpToNext(L) {
  const gdd = 60 + 18 * L + 5 * Math.pow(L, 1.7);
  return Math.round(gdd * paceAt(L));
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
  n: { hp: [0, 2.45, 1.9, 2.0, 1.9, 1.7, 1.5, 1.3, 1.1], atk: [0, 1.7, 1.0, 0.9, 0.95, 0.7, 0.75, 0.62, 0.57] },
  e: [0, 2.9, 1.85, 1.65, 2.3, 1.75, 1.6, 2.5, 1.8],
  f: [0, 2.05, 1.3, 1.5, 1.35, 1.45, 1.6, 1.35, 1.4],
  atkPow: 0.6,
  edition: [0, 1, 0.8, 0.65, 0.5], // exponent on the tuning only; the GDD edition multipliers stay untouched
};

// The first stops, by level 1, 2, 3, 4: a level 1 hero cannot stand against the full strength of region I.
export const EARLY = { hp: [0.55, 0.65, 0.78, 0.85, 0.92, 0.97], atk: [0.46, 0.60, 0.72, 0.82, 0.92, 0.97] };
export const early = (l, lv) => (lv > l.length ? 1 : l[lv - 1]);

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
export const respecCost = (L) => 60 * L;
export const SP = { level: 2, boss: 2, base: -1 };  // knowledge points: 1 at level 1, two more with every level and every chapter boss
// Town prices. Quality raises the merchant price; the peddler alone sells rare and epic pieces.
export const SHOP = { qMul: [1, 2.4, 6.5, 17], courier: 1.25, pedTime: 2400, pedN: 5, pedQ: [0, 46, 42, 12] };
export const innRoom = (L) => 4 + 3 * L;
export const innMeal = (L) => 12 + 8 * L;
export const MEAL = { dur: 1200, fx: { hpPct: 10 } };

// Arrows: share found again after a win, when to warn, and the edge a special arrow needs before the automatic quiver spends it.
// cap: arrows of all kinds together. spectral: damage share of the mana arrows of an empty Arcane Quiver.
export const QUIVER = { cap: 500, spectral: 0.75, back: 30, low: 40, edge: 1.08, elem: 0.95 };
export const STARTER = { potion_hp_s: 5, potion_mp_s: 5, arrow_steel: 200 };
// rate: progress per second away, against a second of play. Everything slows alike: XP, gold, finds, potions and arrows used.
export const OFFLINE = { rate: 0.2, capH: 8, capIII: 12, capT2: 4, capT2Max: 16, capT4: 24 };
