import { LM_EN } from '../lang.js';
// Kepçe Ustası — Alpha 0.2 içerik verisi.
// Temel tablolar GDD v1.0'dan; Alpha 0.2 yetenek/denge revizyonu "Alpha 0.2 Yetenek ve Denge GDD"den.
// Denge değişiklikleri BALANCE_REPORT_ALPHA02.md ve CHANGELOG_ALPHA02.md'de raporlanır.

export const OILS = {
  normal: { id: 'normal', name: (LM_EN ? "Normal Oil Ball" : 'Normal yağ topçuğu'), load: 1, damage: 1, radius: 12 },
  big: { id: 'big', name: (LM_EN ? "Large Oil Ball" : 'Büyük yağ küresi'), load: 2, damage: 3, radius: 16.5 },
  // Alpha 0.2: Soğuk Sos yeteneğiyle tencereye giren gerçek fiziksel topçuk (1 yük, 1 hasar, dondurur)
  cold: { id: 'cold', name: (LM_EN ? "Cold Sauce Ball" : 'Soğuk sos küresi'), load: 1, damage: 1, radius: 12, special: true },
  // Seasonal event item (winter_golden_bell): a real physical ball, caught like oil, counted instead of fired
  bell: { id: 'bell', name: (LM_EN ? 'Golden Bell' : 'Altın Çan'), load: 1, damage: 0, radius: 12, item: true },
};
export const COLD_OIL_RATE = 0.07; // share of NEW pot balls once Soğuk Sos is owned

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

// 24 run abilities (Alpha 0.1's 16 ids kept + 8 new). desc(level) = what that level gives (shown on the card).
// eligibleTags: chapter must contain ALL of these enemy tags. requires: extra predicate id.
// tier values used by the combat code live in ABILITY_VALUES so the card text and the mechanics share one source.
export const ABILITY_VALUES = {
  wide_ladle: [0.12, 0.24, 0.36],
  deep_ladle: [1, 2, 3],
  slow_swing: [0.12, 0.2256],
  stable_rim: [0.1, 0.2],
  double_shot: [2, 1], // a bonus oil after every Nth real normal shot
  heavy_oil: [1, 2],
  power_shot: [{ every: 4, bonus: 1 }, { every: 3, bonus: 1 }, { every: 3, bonus: 2 }],
  last_drop: [2],
  first_bite: [1, 2],
  thick_apron: [1, 2],
  first_aid: [2],
  salt_shield: [1, 2],
  pan_burst: [1, 2],
  pan_burst_every: 2, // Alpha 0.3: every 2nd kill in a turn (0.2: every 3rd -> 92 % of picks never triggered)
  tomato_splash: [1, 2],
  chain_cooking: [1],
  chain_min_kills: 2, // Alpha 0.3: 2+ kills in a turn (0.2: 3+ -> 86 % never triggered)
  pan_echo: [1],
  critical_fry: [0.15, 0.25], // crit chance, crit = 2x damage
  explosive_oil: [4, 3], // every Nth real hit: 1 damage to up to 2 nearby enemies
  oil_knockback: [5, 4], // every Nth real hit: push a normal enemy 1 step right / +1 damage on a boss
  tasty_heal: [10, 8], // +1 HP per N real HP damage, max 1 heal per volley
  spiked_apron: [2, 3], // reflect damage on contact
  cold_oil: [0.07],
  pot_shuffle: [1],
  piercing_oil: [4, 3], // every Nth real shot also hits 1 enemy behind the target for 1
};
const V = ABILITY_VALUES;
const pct = (x) => (LM_EN ? `${Math.round(x * 100)}%` : `%${Math.round(x * 100)}`);
export const ABILITIES = [
  { id: 'wide_ladle', name: (LM_EN ? "Wide Ladle" : 'Geniş Kepçe'), cat: 'catch', max: 3, desc: (l) => (LM_EN ? `Ladle mouth is ${pct(V.wide_ladle[l - 1])} wider.` : `Kepçe ağzı fiziksel olarak ${pct(V.wide_ladle[l - 1])} geniş.`) },
  { id: 'deep_ladle', name: (LM_EN ? "Deep Ladle" : 'Derin Kepçe'), cat: 'catch', max: 3, desc: (l) => (LM_EN ? `Capacity +${V.deep_ladle[l - 1]} units.` : `Taşıma kapasitesi +${V.deep_ladle[l - 1]} yük.`) },
  { id: 'slow_swing', name: (LM_EN ? "Steady Ladle" : 'Ağırbaşlı Kepçe'), cat: 'catch', max: 2, desc: (l) => (LM_EN ? `Swing ${pct(V.slow_swing[l - 1])} slower.` : `Salınım ${pct(V.slow_swing[l - 1])} yavaş.`) },
  { id: 'stable_rim', name: (LM_EN ? "Sturdy Rim" : 'Sağlam Kenar'), cat: 'catch', max: 2, desc: (l) => (LM_EN ? `Ladle rim ${pct(V.stable_rim[l - 1])} higher: less spillage when lifting.` : `Kepçe kenarı ${pct(V.stable_rim[l - 1])} yüksek: çıkışta daha az dökülür.`) },
  { id: 'pot_shuffle', name: (LM_EN ? "Stir the Pot" : 'Tencereyi Karıştır'), cat: 'catch', max: 1, desc: () => (LM_EN ? "STIR while swinging: scatter balls into the center once per wave." : 'Salınım sırasında KARIŞTIR: dalga başına 1 kez topçukları savurup orta havuza toplar.') },
  { id: 'double_shot', name: (LM_EN ? "Double Oil Shot" : 'Çifte Yağ Atışı'), cat: 'attack', max: 2, desc: (l) => (V.double_shot[l - 1] === 1 ? (LM_EN ? "+1 bonus oil after each real normal shot." : 'Her gerçek normal atıştan sonra +1 bonus yağ.') : (LM_EN ? `+1 bonus oil after every ${V.double_shot[l - 1]} normal shots.` : `Her ${V.double_shot[l - 1]}. gerçek normal atıştan sonra +1 bonus yağ.`)) },
  { id: 'heavy_oil', name: (LM_EN ? "Big Bite" : 'Büyük Lokma'), cat: 'attack', max: 2, desc: (l) => (LM_EN ? `Large oil damage +${V.heavy_oil[l - 1]} (total ${3 + V.heavy_oil[l - 1]}).` : `Büyük yağ hasarı +${V.heavy_oil[l - 1]} (toplam ${3 + V.heavy_oil[l - 1]}).`) },
  { id: 'power_shot', name: (LM_EN ? "Hot Oil Mastery" : 'Kızgın Yağ Ustalığı'), cat: 'attack', max: 3, desc: (l) => (LM_EN ? `Every ${V.power_shot[l - 1].every} normal shots deals +${V.power_shot[l - 1].bonus} damage.` : `Her ${V.power_shot[l - 1].every}. normal atış +${V.power_shot[l - 1].bonus} hasar.`) },
  { id: 'last_drop', name: (LM_EN ? "Last Drop" : 'Son Damla'), cat: 'attack', max: 1, desc: () => (LM_EN ? "Last real normal shot in the volley deals +2 damage." : 'Salvodaki son gerçek normal yağ +2 hasar.') },
  { id: 'first_bite', name: (LM_EN ? "First Bite" : 'İlk Lokma'), cat: 'attack', max: 2, desc: (l) => (LM_EN ? `First real hit in the volley deals +${V.first_bite[l - 1]} damage.` : `Salvodaki ilk gerçek isabet +${V.first_bite[l - 1]} hasar.`) },
  { id: 'critical_fry', name: (LM_EN ? "Critical Fry" : 'Kritik Kızartma'), cat: 'attack', max: 2, desc: (l) => (LM_EN ? `Real shots have a ${pct(V.critical_fry[l - 1])} chance to CRIT for 2x damage.` : `Gerçek atışlar ${pct(V.critical_fry[l - 1])} şansla KRİTİK: 2x hasar.`) },
  { id: 'piercing_oil', name: (LM_EN ? "Piercing Oil" : 'Delici Yağ'), cat: 'attack', max: 2, desc: (l) => (LM_EN ? `Every ${V.piercing_oil[l - 1]} real shots deals 1 damage to the enemy behind; if none, +1 to the target.` : `Her ${V.piercing_oil[l - 1]}. gerçek atış arkadaki düşmana 1 hasar; arkada kimse yoksa (boss) hedefe +1.`) },
  { id: 'thick_apron', name: (LM_EN ? "Thick Apron" : 'Kalın Önlük'), cat: 'defense', max: 2, desc: () => (LM_EN ? "Max HP +1 and current HP +1." : 'Maksimum can +1 ve mevcut can +1.') },
  { id: 'first_aid', name: (LM_EN ? "First Aid" : 'İlk Yardım'), cat: 'defense', max: 1, requires: 'injured', desc: () => (LM_EN ? "Heal 2 HP (up to max)." : '2 can iyileştirir (maksimumu aşmaz).') },
  { id: 'salt_shield', name: (LM_EN ? "Salt Shield" : 'Tuz Kalkanı'), cat: 'defense', max: 2, desc: () => (LM_EN ? "+1 shield charge, reducing next contact damage by 1." : 'Sıradaki temas hasarını 1 azaltan +1 kalkan yükü.') },
  { id: 'spiked_apron', name: (LM_EN ? "Spiked Apron" : 'Dikenli Önlük'), cat: 'defense', max: 2, desc: (l) => (LM_EN ? `Deal ${V.spiked_apron[l - 1]} retaliation damage to enemies that hit you, including bosses.` : `Sana çarpan düşmana (boss dahil) ${V.spiked_apron[l - 1]} karşılık hasarı.`) },
  { id: 'tasty_heal', name: (LM_EN ? "Tasty Bite" : 'Lezzetli Lokma'), cat: 'defense', max: 2, desc: (l) => (LM_EN ? `Heal 1 HP per ${V.tasty_heal[l - 1]} real HP damage (max 1 per volley).` : `Her ${V.tasty_heal[l - 1]} gerçek can hasarında +1 can (salvo başına en fazla 1).`) },
  { id: 'pan_burst', name: (LM_EN ? "Pan Burst" : 'Tava Patlaması'), cat: 'pan', max: 2, desc: (l) => (LM_EN ? `Every ${V.pan_burst_every} kills in a turn deals ${V.pan_burst[l - 1]} area damage nearby.` : `Bir turda her ${V.pan_burst_every}. öldürmede yakına ${V.pan_burst[l - 1]} alan hasarı.`) },
  { id: 'tomato_splash', name: (LM_EN ? "Sauce Splash" : 'Sos Sıçraması'), cat: 'pan', max: 2, eligibleTags: ['tomato'], desc: (l) => (LM_EN ? `Cooked tomatoes deal 1 damage to ${V.tomato_splash[l - 1]} nearby enemies.` : `Pişen domates yakındaki ${V.tomato_splash[l - 1]} canlıya 1 hasar verir.`) },
  { id: 'chain_cooking', name: (LM_EN ? "Chain Cooking" : 'Zincir Pişirme'), cat: 'pan', max: 1, desc: () => (LM_EN ? `${V.chain_min_kills}+ kills in a turn: 1 bonus normal oil next volley.` : `Bir turda ${V.chain_min_kills}+ öldürme: sonraki salvoya 1 bonus normal yağ.`) },
  { id: 'pan_echo', name: (LM_EN ? "Pan Echo" : 'Tava Yankısı'), cat: 'pan', max: 1, desc: () => (LM_EN ? "First kill of each wave deals 1 damage to a nearby enemy." : 'Dalganın ilk öldürmesi yakındaki bir canlıya 1 hasar verir.') },
  { id: 'explosive_oil', name: (LM_EN ? "Explosive Oil" : 'Patlayan Yağ'), cat: 'pan', max: 2, desc: (l) => (LM_EN ? `Every ${V.explosive_oil[l - 1]} real hits explodes: 1 damage to up to 2 nearby enemies.` : `Her ${V.explosive_oil[l - 1]}. gerçek isabet patlar: yakındaki en fazla 2 düşmana 1 hasar.`) },
  { id: 'oil_knockback', name: (LM_EN ? "Powerful Knockback" : 'Güçlü Püskürtme'), cat: 'control', max: 2, desc: (l) => (LM_EN ? `Every ${V.oil_knockback[l - 1]} real hits pushes an enemy back 1 step. Bosses take +1 damage instead.` : `Her ${V.oil_knockback[l - 1]}. gerçek isabet düşmanı 1 adım geri iter. Boss itilmez: +1 hasar alır.`) },
  { id: 'cold_oil', name: (LM_EN ? "Cold Sauce" : 'Soğuk Sos'), cat: 'control', max: 1, desc: () => (LM_EN ? `Cold sauce balls spawn at ${pct(V.cold_oil[0])} rate: target skips next move (bosses at most once per 3 actions).` : `Tencereye ${pct(V.cold_oil[0])} oranla soğuk sos küresi gelir: vurduğu düşman sonraki hareketini atlar (boss en fazla 3 eylemde 1).`) },
];
export const ABILITY_BY_ID = Object.fromEntries(ABILITIES.map((a) => [a.id, a]));
export const ABILITY_CATS = { catch: (LM_EN ? "Catching" : 'Yakalama'), attack: (LM_EN ? "Attack" : 'Saldırı'), defense: (LM_EN ? "Defense" : 'Savunma'), pan: (LM_EN ? "Pan/Area" : 'Tava/Alan'), control: (LM_EN ? "Control" : 'Kontrol') };
// cards that directly add combat damage (used to guarantee a combat card in the first two offers)
export const COMBAT_CARD_CATS = ['attack', 'pan'];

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
