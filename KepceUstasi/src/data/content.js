import { LM_EN } from '../lang.js';
import { V18 } from './v18/balance_v18.js';
// Kepçe Ustası — Alpha 0.2 içerik verisi.
// Temel tablolar GDD v1.0'dan; Alpha 0.2 yetenek/denge revizyonu "Alpha 0.2 Yetenek ve Denge GDD"den.
// Denge değişiklikleri BALANCE_REPORT_ALPHA02.md ve CHANGELOG_ALPHA02.md'de raporlanır.

// V1.8-A: damage values come from the central balance table (src/data/v18/balance_v18.js).
// Ammo (fired): normal / big / bomb / cold. Bonus objects (never fired): yellow_star / red_star / health_pickup / bell.
export const OILS = {
  normal: { id: 'normal', name: (LM_EN ? 'Normal Oil' : 'Normal Yağ'), load: 1, damage: V18.ammo.normal.damage, radius: 12 },
  big: { id: 'big', name: (LM_EN ? 'Large Oil' : 'Büyük Yağ'), load: 2, damage: V18.ammo.big.damage, radius: 16.5 },
  // V1.8-A: purple Explosive Oil — 2.5 to the target, 50 % of that to nearby enemies (no chain)
  bomb: { id: 'bomb', name: (LM_EN ? 'Explosive Oil' : 'Patlayıcı Yağ'), load: 1, damage: V18.ammo.bomb.damage, radius: 13 },
  // V1.8-A: Frost Oil is a natural pot ammo (no ability needed): 1 damage + freeze for one enemy action
  cold: { id: 'cold', name: (LM_EN ? 'Frost Oil' : 'Buzlu Yağ'), load: 1, damage: V18.ammo.cold.damage, radius: 12 },
  // V1.8-A physical bonus objects: caught by the ladle (1 load), counted / healed, never fired
  yellow_star: { id: 'yellow_star', name: (LM_EN ? 'Yellow Star' : 'Sarı Yıldız'), load: V18.bonus.yellow_star.load, damage: 0, radius: 12, item: true, bonus: true },
  red_star: { id: 'red_star', name: (LM_EN ? 'Red Star' : 'Kırmızı Yıldız'), load: V18.bonus.red_star.load, damage: 0, radius: 12, item: true, bonus: true },
  health_pickup: { id: 'health_pickup', name: (LM_EN ? 'Health Pack' : 'Can Paketi'), load: V18.bonus.health_pickup.load, damage: 0, radius: 12, item: true, bonus: true },
  // Seasonal event item (winter_golden_bell): a real physical ball, caught like oil, counted instead of fired
  bell: { id: 'bell', name: (LM_EN ? 'Golden Bell' : 'Altın Çan'), load: 1, damage: 0, radius: 12, item: true },
};
export const AMMO_TYPES = ['normal', 'big', 'bomb', 'cold'];
export const BONUS_TYPES = ['yellow_star', 'red_star', 'health_pickup'];

// Battle field is normalised: x,y ∈ [0,1].
export const FIELD = {
  chefX: 0.13,
  contactX: 0.2,
  spawnXMin: 0.86,
  spawnXMax: 0.93,
  spawnYMin: 0.2,
  spawnYMax: 0.8,
  step: 0.1,
  knockbackMaxX: 0.93, // Güçlü Püskürtme cannot push an enemy further right than this
  activeEnemyCap: 8,
};

// move pattern: function of the enemy's own move-opportunity index (1-based) -> steps to the LEFT.
export const ENEMIES = {
  tomato: { id: 'tomato', name: (LM_EN ? "Tomato" : 'Domates'), hp: 4, shield: 0, move: 'one', recipe: 'tomato', speed: 1, contactDamage: 1 },
  pepper: { id: 'pepper', name: (LM_EN ? "Green Pepper" : 'Yeşil Biber'), hp: 3, shield: 0, move: 'pepper', recipe: 'pepper', speed: 2, contactDamage: 1 },
  egg: { id: 'egg', name: (LM_EN ? "Egg" : 'Yumurta'), hp: 2, shield: 0, move: 'one', recipe: 'egg', speed: 1, contactDamage: 1 },
  potato: { id: 'potato', name: (LM_EN ? "Potato" : 'Patates'), hp: 3, shield: 0, move: 'one', recipe: 'potato', speed: 1, contactDamage: 1 },
  armored_potato: { id: 'armored_potato', name: (LM_EN ? "Armored Potato" : 'Zırhlı Patates'), hp: 7, shield: 2, move: 'odd', recipe: 'potato', speed: 0.5, contactDamage: 1 },
  salt: { id: 'salt', name: (LM_EN ? "Salt" : 'Tuz'), hp: 2, shield: 0, move: 'one', recipe: 'salt', speed: 1, contactDamage: 1 },
  tomato_minion: { id: 'tomato_minion', name: (LM_EN ? "Little Tomato" : 'Küçük Domates'), hp: 2, shield: 0, move: 'one', recipe: 'tomato', speed: 1, contactDamage: 1, sprite: 'tomato', scale: 0.8 },
  giant_tomato: {
    id: 'giant_tomato', name: (LM_EN ? "Giant Tomato" : 'Dev Domates'), hp: 24, shield: 0, move: 'one', recipe: null, speed: 1, boss: true,
    contactDamage: 1, retreatX: 0.55,
    summonAt: 0.6, summonCount: 2, guardEvery: 3,
  },
  potato_king: {
    id: 'potato_king', name: (LM_EN ? "Potato King" : 'Patates Kral'), hp: 36, shield: 4, move: 'odd', recipe: null, speed: 0.5, boss: true,
    contactDamage: 2, retreatX: 0.6,
    hasteAt: 0.5,
  },
  // Alpha 0.5A — Mantarlı Omlet (L21–30). Numbers come from data/alpha05/alpha05a_level_21_30.json (enemyRules).
  mushroom: { id: 'mushroom', name: (LM_EN ? "Mushroom" : 'Mantar'), hp: 7, shield: 0, move: 'one', recipe: 'mushroom', speed: 1, contactDamage: 1 },
  // Koruyucu: on its own 3rd/6th action gives +2 shield (cap 3) to the nearest non-guard ally within x 0.26
  mushroom_guard: { id: 'mushroom_guard', name: (LM_EN ? "Guardian Mushroom" : 'Koruyucu Mantar'), hp: 9, shield: 0, move: 'one', recipe: 'mushroom', speed: 1, contactDamage: 1, guardPulse: true },
  // Kabuklu Soğan: 2 shell (not scaled); external shield -> shell -> HP; after the shell breaks it moves 1,2,1,2…
  onion: { id: 'onion', name: (LM_EN ? "Shelled Onion" : 'Kabuklu Soğan'), hp: 8, shield: 0, shell: 2, crackSpeed: true, move: 'one', recipe: 'onion', speed: 1, contactDamage: 1 },
  giant_mushroom: {
    id: 'giant_mushroom', name: (LM_EN ? "Giant Mushroom" : 'Koca Mantar'), hp: 72, shield: 4, move: 'one', recipe: 'mushroom', speed: 1, boss: true,
    contactDamage: 2, retreatX: 0.6, chapterBoss: true,
    phaseAt: 0.5, summonCount: 2, summonHp: 6, pulseEvery: 3, maxPulses: 2,
  },
};

export const CHAPTERS = [
  {
    id: 'menemen', index: 1, name: 'Menemen', customer: (LM_EN ? "First Customer" : 'İlk müşteri'), tags: ['tomato', 'pepper', 'egg'],
    recipe: { tomato: 3, pepper: 2, egg: 1 },
    boss: 'giant_tomato', baseTip: 60, firstClearBonus: 30,
    bigOilRate: 0.05,
    // Alpha 0.2 balance (simulation-tuned, see BALANCE_REPORT_ALPHA02.md). Base HP stays in ENEMIES;
    // spawned HP = round(base * hpScale). Boss HP is set explicitly. spawnX = where a wave appears.
    balance: { hpScale: 1.7, bossHp: 42, spawnXMin: 0.58, spawnXMax: 0.64, bossX: 0.7 },
    waves: [
      { tomato: 2 },
      { tomato: 1, pepper: 1 },
      { tomato: 2, pepper: 1 },
      { tomato: 1, pepper: 2 },
      { tomato: 1, pepper: 2, egg: 1 },
      { tomato: 1, pepper: 1, egg: 2 },
    ],
  },
  {
    id: 'fries', index: 2, name: (LM_EN ? "French Fries" : 'Patates Kızartması'), customer: (LM_EN ? "Hungry Student" : 'Acıkmış öğrenci'), tags: ['potato', 'armored_potato', 'salt'],
    recipe: { potato: 6, salt: 2 },
    boss: 'potato_king', baseTip: 80, firstClearBonus: 35,
    bigOilRate: 0.12,
    // Alpha 0.3: per-type HP instead of the blanket x2.8 (less "HP sponge"), quick salt (moves like a pepper),
    // waves a little closer. Alpha 0.2: hpScale 2.8, boss 62, spawn 0.56-0.62, boss x 0.70.
    balance: { hp: { potato: 6, armored_potato: 14, salt: 4 }, move: { salt: 'pepper' }, bossHp: 54, spawnXMin: 0.52, spawnXMax: 0.58, bossX: 0.64 },
    waves: [
      { potato: 2 },
      { potato: 2, salt: 1 },
      { potato: 1, armored_potato: 1, salt: 1 },
      { potato: 2, armored_potato: 1, salt: 1 },
      { potato: 2, armored_potato: 1, salt: 1 },
      { potato: 2, armored_potato: 1, salt: 2 },
    ],
  },
];

export const RECIPE_LABELS = { tomato: (LM_EN ? "Tomato" : 'Domates'), pepper: (LM_EN ? "Pepper" : 'Biber'), egg: (LM_EN ? "Egg" : 'Yumurta'), potato: (LM_EN ? "Potato" : 'Patates'), salt: (LM_EN ? "Salt" : 'Tuz'), mushroom: (LM_EN ? "Mushroom" : 'Mantar'), onion: (LM_EN ? "Onion" : 'Soğan') };

export const SKILL_WAVES = [1, 2, 3, 4, 5, 6]; // Alpha 0.2: every normal wave, none after the boss
export const NORMAL_WAVES = 6;

export const POT = {
  // Alpha 0.3 (ALPHA03_FEEL_REPORT.md): 30/24/36/6 -> 24/20/30/5. Fewer balls than the ladle can hold, so only a
  // well-timed drop into a cluster fills the ladle (Alpha 0.2: almost any central drop gave 6+/7).
  startCount: 24,
  minTarget: 20,
  maxCount: 30,
  minAdd: 5,
};

export const LADLE = {
  capacity: 7,
  radius: 42, // physical mouth radius at 100 % width (px). Alpha 0.2: 44
  swingPeriod: 1.7, // seconds for a full left-right-left swing. Alpha 0.2: 2.0
  swingWidthRatio: 0.8, // of the reachable pot width
  openAngleDeg: 72,
  rimBase: 0.3, // rim lip height as fraction of radius (sin of the lip angle)
  rimPerStack: 0.1, // stable_rim +10 %
  dropSteps: 30, // fixed steps @60 Hz -> 0.50 s
  closeSteps: 22, // 0.37 s
  liftSteps: 36, // 0.60 s
  holdSteps: 8, // 0.13 s
  // total drop+close+lift+hold = 96 steps = 1.6 s (GDD 1.2–1.6 s)
  returnSteps: 24,
};

export const CHEF = { baseHp: 5 };

// V1.8-A: the V1.5 run-ability catalog (48 abilities, 12 evolutions, 6 branches, sets) was removed.
// The V1.8 catalog lives in src/data/v18/abilities_v18.js, the star economy in src/systems/SkillsV18.js.

export const SECONDARY_EVENT_CAP = 40; // Alpha 0.2: raised from 12; overflow is counted and reported (capReached)
export const AREA_RADIUS = 0.22; // normalised distance for "yakın"

// Permanent upgrades (GDD §12). values[level-1]
export const UPGRADES = [
  {
    id: 'capacity', name: (LM_EN ? "Ladle Capacity" : 'Kepçe Kapasitesi'), costs: [55, 90, 150, 230, 340],
    values: [7, 8, 9, 10, 11, 12], fmt: (v) => (LM_EN ? `${v} units` : `${v} birim`),
  },
  {
    id: 'width', name: (LM_EN ? "Ladle Width" : 'Kepçe Genişliği'), costs: [60, 100, 165, 250, 370],
    values: [1.0, 1.05, 1.1, 1.15, 1.2, 1.25], fmt: (v) => (LM_EN ? `${Math.round(v * 100)}% width` : `%${Math.round(v * 100)} ağız`),
  },
  {
    id: 'toughness', name: (LM_EN ? "Chef Stamina" : 'Şef Dayanıklılığı'), costs: [45, 80, 130, 200, 300],
    values: [{ hp: 5, shield: 0 }, { hp: 6, shield: 0 }, { hp: 6, shield: 1 }, { hp: 7, shield: 1 }, { hp: 7, shield: 2 }, { hp: 8, shield: 2 }],
    fmt: (v) => (LM_EN ? `${v.hp} HP${v.shield ? (LM_EN ? ` + ${v.shield} shield` : ` + ${v.shield} kalkan`) : ''}` : `${v.hp} can${v.shield ? (LM_EN ? ` + ${v.shield} shield` : ` + ${v.shield} kalkan`) : ''}`),
  },
  {
    id: 'mastery', name: (LM_EN ? "Shot Mastery" : 'Atış Ustalığı'), costs: [60, 105, 175, 270, 400],
    values: [null, { every: 5, bonus: 1 }, { every: 4, bonus: 1 }, { every: 3, bonus: 1 }, { every: 3, bonus: 2 }, { every: 2, bonus: 2 }],
    fmt: (v) => (v ? (LM_EN ? `every ${v.every} normal shots +${v.bonus}` : `her ${v.every}. normal atış +${v.bonus}`) : (LM_EN ? "no bonus" : 'bonus yok')),
  },
  {
    id: 'pan', name: (LM_EN ? "Pan Mastery" : 'Tava Ustalığı'), costs: [70, 115, 190, 300, 450],
    values: [null, 8, 7, 6, 5, 4],
    fmt: (v) => (v ? (LM_EN ? `+1 oil per ${v} kills` : `her ${v} öldürmede +1 yağ`) : (LM_EN ? "no bonus" : 'bonus yok')),
  },
  {
    id: 'spice', name: (LM_EN ? "Spice Knowledge" : 'Baharat Bilgisi'), costs: [90, 145, 230, 345, 500],
    values: [0, 0.01, 0.02, 0.03, 0.04, 0.05],
    fmt: (v) => (v ? (LM_EN ? `large oil +${Math.round(v * 100)} points` : `büyük yağ +${Math.round(v * 100)} puan`) : (LM_EN ? "chapter base rate" : 'chapter taban oranı')),
  },
];
export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
export const MAX_UPGRADE_LEVEL = 6;
export const BIG_OIL_RATE_CAP = 0.18;

export const ECONOMY = {
  star2Bonus: 0.15,
  star3Bonus: 0.3,
  failFactor: 0.7,
};
