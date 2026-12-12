import { LM_EN } from '../lang.js';
// V1.5 Phase 04 — koşu içi yetenek kataloğu: 6 dal × (8 temel + 2 evrim) = 60 kart.
// Temel kartlar Lv1–3 (Normal / Sıra Dışı / Epik), evrimler tek seviye ve Efsanevi.
// Eski 24 yeteneğin kimlikleri aynen korunur (kayıtlar ve eski anlık görüntüler bozulmaz); yalnızca dalları
// ve seviye tavanları güncellendi (hepsi Lv3). Kart metni ve mekanik aynı değer tablosunu (ABILITY_VALUES) okur.

const pct = (x) => (LM_EN ? `${Math.round(x * 100)}%` : `%${Math.round(x * 100)}`);
const T = (tr, en) => (LM_EN ? en : tr);

// Dallar: kart rengi + mevcut küçük ikonlar (yeni asset yok).
export const BRANCHES = [
  { id: 'savas', name: T('Savaş', 'Combat'), icon: 'cat_attack', color: 0xe8582f },
  { id: 'kepce', name: T('Kepçe', 'Ladle'), icon: 'cat_catch', color: 0x3a7de0 },
  { id: 'demir', name: T('Demir Şef', 'Iron Chef'), icon: 'cat_defense', color: 0x4caf3a },
  { id: 'element', name: T('Element', 'Element'), icon: 'cat_control', color: 0x7fd8f0 },
  { id: 'kaos', name: T('Kaos', 'Chaos'), icon: 'cat_pan', color: 0xf2b11c },
  { id: 'simya', name: T('Simyacı', 'Alchemist'), icon: 'heart', color: 0xc86bd8 },
];
export const BRANCH_BY_ID = Object.fromEntries(BRANCHES.map((b) => [b.id, b]));

export const RARITY = {
  normal: { id: 'normal', name: T('Normal', 'Normal'), color: 0xd8d0c0, weight: 60 },
  rare: { id: 'rare', name: T('Nadir', 'Rare'), color: 0x4aa3ff, weight: 30 },
  epic: { id: 'epic', name: T('Epik', 'Epic'), color: 0xb76bff, weight: 10 },
  legendary: { id: 'legendary', name: T('Efsanevi', 'Legendary'), color: 0xffb21f, weight: 0 }, // never random
};

// Savaş sınırları (plan §3.11): hasar/tetik/iyileşme/zincir derinliği.
export const LIMITS = {
  shotDamageMax: 30, // a single shot never deals more than this
  secondaryPerTurn: 40, // = SECONDARY_EVENT_CAP
  chainDepth: 3, // Yıldırım Zinciri / patlama zinciri derinliği
  healPerBattle: 12, // ability heals per battle (İlk Yardım, Lezzetli Lokma, Şifa Yağı, ... ); Yaşam İksiri +4
  statusTickMax: 3, // burn / poison damage per tick
  saltChargesMax: 4,
};

export const ABILITY_VALUES = {
  // --- Savaş ---
  power_shot: [{ every: 4, bonus: 1 }, { every: 3, bonus: 1 }, { every: 3, bonus: 2 }],
  first_bite: [1, 2, 3],
  last_drop: [2, 3, 4],
  heavy_oil: [1, 2, 3],
  critical_fry: [0.15, 0.25, 0.35], // crit chance, crit = 2x damage
  double_shot: [2, 1, 1], // a bonus oil after every Nth real normal shot (Lv3: large oil too)
  armor_breaker: [1, 2, 3], // +dmg on a target with shield / shell / guard
  fury: [{ hp: 0.5, bonus: 1 }, { hp: 0.5, bonus: 2 }, { hp: 0.6, bonus: 2 }], // real shots while HP <= share
  // --- Kepçe ---
  wide_ladle: [0.12, 0.24, 0.36],
  deep_ladle: [1, 2, 3],
  slow_swing: [0.12, 0.2256, 0.3],
  stable_rim: [0.1, 0.2, 0.28],
  pot_shuffle: [1, 2, 3], // stirs per wave
  golden_oil: [0.03, 0.06, 0.09], // large-oil share of new pot balls (cap raised by the same amount)
  perfect_catch: [{ fill: 0.85, bonus: 1 }, { fill: 0.75, bonus: 1 }, { fill: 0.65, bonus: 2 }],
  extra_portion: [{ every: 3, bonus: 1 }, { every: 2, bonus: 1 }, { every: 2, bonus: 2 }],
  // --- Demir Şef ---
  thick_apron: [1, 2, 3],
  first_aid: [2, 3, 4],
  salt_shield: [1, 2, 3],
  steady_stance: [4, 3, 2], // every Nth contact hit taken is reduced by 1
  spiked_apron: [2, 3, 4], // reflect damage on contact
  last_stand: [{ hp: 2, uses: 1 }, { hp: 2, uses: 2 }, { hp: 3, uses: 3 }], // HP <= hp: contact -1, uses per wave
  counter_attack: [1, 1, 2], // after losing HP: bonus oils next volley
  counter_attack_dmg: [0, 1, 1], // ...and those oils deal +N
  second_chance: [1, 2, 3], // once per battle: lethal hit leaves this much HP
  // --- Element ---
  cold_oil: [0.07, 0.1, 0.13],
  fire_oil: [4, 3, 2], // every Nth real hit sets burn (2 turns)
  electric_oil: [{ every: 4, n: 1 }, { every: 3, n: 1 }, { every: 3, n: 2 }],
  poison_spice: [{ every: 3, max: 2 }, { every: 3, max: 3 }, { every: 2, max: 3 }],
  flame_wave: [1, 2, 3], // wave start: front enemies set on fire
  deep_freeze: [1, 2, 2], // real shots on a frozen enemy +N
  deep_freeze_rate: [0.02, 0.03, 0.05], // extra cold-ball share
  lightning_chain: [1, 2, 3], // kill by a real shot: 1 dmg jumps this many times
  element_power: [{ dmg: 1, turns: 0 }, { dmg: 1, turns: 1 }, { dmg: 2, turns: 1 }],
  // --- Kaos ---
  pan_burst: [1, 2, 3],
  pan_burst_every: 2,
  tomato_splash: [1, 2, 3],
  pan_echo: [1, 2, 3], // echoes per wave
  piercing_oil: [4, 3, 2],
  explosive_oil: [4, 3, 2],
  chain_cooking: [{ min: 2, n: 1 }, { min: 2, n: 2 }, { min: 1, n: 2 }],
  chain_min_kills: 2,
  oil_knockback: [5, 4, 3],
  chaos_shot: [{ every: 3, dmg: 1 }, { every: 3, dmg: 2 }, { every: 2, dmg: 2 }],
  // --- Simyacı ---
  tasty_heal: [10, 8, 6],
  healing_oil: [1, 2, 3], // heal on wave clear
  life_steal: [6, 5, 4], // every N kills: heal 1
  energetic_chef: [1, 2, 3], // extra free rerolls this battle
  chef_breath: [1, 2, 3], // wave start: shield up to this cap
  bountiful: [2, 3, 4], // extra pot balls at the start of every wave
  healing_recipe: [5, 4, 3], // every N counted recipe ingredients: heal 1
  master_prep: [1, 2, 3], // first volley of a wave: bonus oils
};
const V = ABILITY_VALUES;

const b = (id, branch, rarity, name, desc, extra = {}) => ({ id, branch, rarity, name, max: 3, desc, ...extra });
const evo = (id, branch, name, needs, desc) => ({ id, branch, rarity: 'legendary', name, max: 1, evolution: true, needs, desc });

export const BASE_ABILITIES = [
  // ---------------- Savaş ----------------
  b('power_shot', 'savas', 'normal', T('Güçlü Atış', 'Power Shot'), (l) => T(`Her ${V.power_shot[l - 1].every}. normal atış +${V.power_shot[l - 1].bonus} hasar.`, `Every ${V.power_shot[l - 1].every} normal shots deals +${V.power_shot[l - 1].bonus} damage.`), { old: T('Kızgın Yağ Ustalığı', 'Hot Oil Mastery') }),
  b('first_bite', 'savas', 'normal', T('İlk Darbe', 'First Strike'), (l) => T(`Salvodaki ilk gerçek isabet +${V.first_bite[l - 1]} hasar.`, `First real hit in the volley deals +${V.first_bite[l - 1]} damage.`), { old: T('İlk Lokma', 'First Bite') }),
  b('last_drop', 'savas', 'normal', T('İnfaz', 'Execution'), (l) => T(`Salvodaki son gerçek normal yağ +${V.last_drop[l - 1]} hasar.`, `Last real normal oil in the volley deals +${V.last_drop[l - 1]} damage.`), { old: T('Son Damla', 'Last Drop') }),
  b('heavy_oil', 'savas', 'normal', T('Ölümcül Darbe', 'Mortal Blow'), (l) => T(`Büyük yağ hasarı +${V.heavy_oil[l - 1]} (toplam ${3 + V.heavy_oil[l - 1]}).`, `Large oil damage +${V.heavy_oil[l - 1]} (total ${3 + V.heavy_oil[l - 1]}).`), { old: T('Büyük Lokma', 'Big Bite') }),
  b('critical_fry', 'savas', 'rare', T('Keskin Nişancı', 'Sharpshooter'), (l) => T(`Gerçek atışlar ${pct(V.critical_fry[l - 1])} şansla KRİTİK: 2x hasar.`, `Real shots have a ${pct(V.critical_fry[l - 1])} chance to CRIT for 2x damage.`), { old: T('Kritik Kızartma', 'Critical Fry') }),
  b('double_shot', 'savas', 'rare', T('Çifte Atış', 'Double Shot'), (l) => (l >= 3 ? T('Her gerçek atıştan sonra (büyük yağ dahil) +1 bonus yağ.', '+1 bonus oil after every real shot (large oil too).') : V.double_shot[l - 1] === 1 ? T('Her gerçek normal atıştan sonra +1 bonus yağ.', '+1 bonus oil after each real normal shot.') : T(`Her ${V.double_shot[l - 1]}. gerçek normal atıştan sonra +1 bonus yağ.`, `+1 bonus oil after every ${V.double_shot[l - 1]} real normal shots.`)), { old: T('Çifte Yağ Atışı', 'Double Oil Shot') }),
  b('armor_breaker', 'savas', 'rare', T('Zırh Kıran', 'Armor Breaker'), (l) => T(`Kalkanlı, kabuklu ya da savunmadaki hedefe gerçek atış +${V.armor_breaker[l - 1]} hasar.`, `Real shots at a shielded, shelled or guarding target deal +${V.armor_breaker[l - 1]} damage.`)),
  b('fury', 'savas', 'epic', T('Hiddet', 'Fury'), (l) => T(`Canın ${pct(V.fury[l - 1].hp)} veya altındayken gerçek atışlar +${V.fury[l - 1].bonus} hasar.`, `While your HP is at or below ${pct(V.fury[l - 1].hp)}, real shots deal +${V.fury[l - 1].bonus} damage.`)),
  // ---------------- Kepçe ----------------
  b('wide_ladle', 'kepce', 'normal', T('Geniş Kepçe', 'Wide Ladle'), (l) => T(`Kepçe ağzı fiziksel olarak ${pct(V.wide_ladle[l - 1])} geniş.`, `Ladle mouth is ${pct(V.wide_ladle[l - 1])} wider.`)),
  b('deep_ladle', 'kepce', 'normal', T('Derin Kepçe', 'Deep Ladle'), (l) => T(`Taşıma kapasitesi +${V.deep_ladle[l - 1]} yük.`, `Capacity +${V.deep_ladle[l - 1]} units.`)),
  b('slow_swing', 'kepce', 'normal', T('Ağırbaşlı Kepçe', 'Steady Ladle'), (l) => T(`Salınım ${pct(V.slow_swing[l - 1])} yavaş.`, `Swing ${pct(V.slow_swing[l - 1])} slower.`)),
  b('stable_rim', 'kepce', 'normal', T('Sağlam Kenar', 'Sturdy Rim'), (l) => T(`Kepçe kenarı ${pct(V.stable_rim[l - 1])} yüksek: çıkışta daha az dökülür.`, `Ladle rim ${pct(V.stable_rim[l - 1])} higher: less spillage when lifting.`)),
  b('pot_shuffle', 'kepce', 'rare', T('Tencereyi Karıştır', 'Stir the Pot'), (l) => T(`Salınım sırasında KARIŞTIR: dalga başına ${V.pot_shuffle[l - 1]} kez topçukları orta havuza savurur.`, `STIR while swinging: ${V.pot_shuffle[l - 1]}x per wave, throws balls into the center.`)),
  b('golden_oil', 'kepce', 'rare', T('Altın Yağ', 'Golden Oil'), (l) => T(`Tencereye gelen büyük yağ oranı +${Math.round(V.golden_oil[l - 1] * 100)} puan (tavan da yükselir).`, `Large oil share of new pot balls +${Math.round(V.golden_oil[l - 1] * 100)} points (cap rises too).`)),
  b('perfect_catch', 'kepce', 'rare', T('Kusursuz Yakalama', 'Perfect Catch'), (l) => T(`Kepçeyi en az ${pct(V.perfect_catch[l - 1].fill)} doldurursan o salvoya +${V.perfect_catch[l - 1].bonus} bonus yağ.`, `Fill the ladle at least ${pct(V.perfect_catch[l - 1].fill)}: +${V.perfect_catch[l - 1].bonus} bonus oil that volley.`)),
  b('extra_portion', 'kepce', 'epic', T('Ekstra Porsiyon', 'Extra Portion'), (l) => T(`Her ${V.extra_portion[l - 1].every}. gerçek yağlı salvoya +${V.extra_portion[l - 1].bonus} bonus yağ.`, `Every ${V.extra_portion[l - 1].every} volleys with real oil: +${V.extra_portion[l - 1].bonus} bonus oil.`)),
  // ---------------- Demir Şef ----------------
  b('thick_apron', 'demir', 'normal', T('Çelik Önlük', 'Steel Apron'), () => T('Maksimum can +1 ve mevcut can +1.', 'Max HP +1 and current HP +1.'), { old: T('Kalın Önlük', 'Thick Apron') }),
  b('first_aid', 'demir', 'normal', T('İlk Yardım', 'First Aid'), (l) => T(`${V.first_aid[l - 1]} can iyileştirir (maksimumu aşmaz).`, `Heal ${V.first_aid[l - 1]} HP (up to max).`), { requires: 'injured' }),
  b('salt_shield', 'demir', 'normal', T('Koruyucu Kalkan', 'Guard Shield'), () => T('Sıradaki isabetin (temas, atış, dalış, hücum) hasarını 1 azaltan +1 kalkan yükü.', '+1 shield charge, reducing the next hit (contact, shot, dive, charge) by 1.'), { old: T('Tuz Kalkanı', 'Salt Shield') }),
  b('steady_stance', 'demir', 'normal', T('Sağlam Duruş', 'Firm Stance'), (l) => T(`Aldığın her ${V.steady_stance[l - 1]}. isabet (temas, atış, dalış, hücum) 1 azalır.`, `Every ${V.steady_stance[l - 1]} hits you take (contact, shot, dive, charge) deal 1 less.`)),
  b('spiked_apron', 'demir', 'rare', T('Dikenli Önlük', 'Spiked Apron'), (l) => T(`Sana çarpan, dalan veya hücum eden düşmana (boss dahil) ${V.spiked_apron[l - 1]} karşılık hasarı. Menzilli atışlara işlemez.`, `Deal ${V.spiked_apron[l - 1]} retaliation damage to enemies that hit, dive or charge into you, including bosses. Does not work on ranged shots.`)),
  b('last_stand', 'demir', 'rare', T('Son Direniş', 'Last Stand'), (l) => T(`Canın ${V.last_stand[l - 1].hp} veya altındayken aldığın isabet hasarı 1 azalır (dalga başına ${V.last_stand[l - 1].uses} kez).`, `While at ${V.last_stand[l - 1].hp} HP or less, hit damage -1 (${V.last_stand[l - 1].uses}x per wave).`)),
  b('counter_attack', 'demir', 'rare', T('Karşı Saldırı', 'Counterattack'), (l) => T(`Can kaybettiğin turdan (temas, atış, dalış veya hücum) sonraki salvoya +${V.counter_attack[l - 1]} bonus yağ${V.counter_attack_dmg[l - 1] ? ` (+${V.counter_attack_dmg[l - 1]} hasar)` : ''}.`, `After losing HP (contact, shot, dive or charge): +${V.counter_attack[l - 1]} bonus oil next volley${V.counter_attack_dmg[l - 1] ? ` (+${V.counter_attack_dmg[l - 1]} damage)` : ''}.`)),
  b('second_chance', 'demir', 'epic', T('İkinci Şans', 'Second Chance'), (l) => T(`Savaşta 1 kez: ölümcül darbede ${V.second_chance[l - 1]} canla ayakta kalırsın.`, `Once per battle: survive a lethal hit with ${V.second_chance[l - 1]} HP.`)),
  // ---------------- Element ----------------
  b('cold_oil', 'element', 'normal', T('Buzlu Yağ', 'Icy Oil'), (l) => T(`Tencereye ${pct(V.cold_oil[l - 1])} oranla soğuk sos küresi gelir: vurduğu düşman sonraki hareketini atlar (boss en fazla 3 eylemde 1).`, `Cold sauce balls spawn at ${pct(V.cold_oil[l - 1])} rate: target skips next move (bosses at most once per 3 actions).`), { old: T('Soğuk Sos', 'Cold Sauce') }),
  b('fire_oil', 'element', 'normal', T('Alevli Yağ', 'Flaming Oil'), (l) => T(`Her ${V.fire_oil[l - 1]}. gerçek isabet hedefi yakar: 2 tur boyunca düşman turunda 1 hasar.`, `Every ${V.fire_oil[l - 1]} real hits sets the target on fire: 1 damage on each of the next 2 enemy turns.`)),
  b('electric_oil', 'element', 'normal', T('Elektrikli Yağ', 'Electric Oil'), (l) => T(`Her ${V.electric_oil[l - 1].every}. gerçek isabette elektrik yakındaki ${V.electric_oil[l - 1].n} düşmana 1 hasar sıçrar.`, `Every ${V.electric_oil[l - 1].every} real hits, electricity jumps 1 damage to ${V.electric_oil[l - 1].n} nearby enemies.`)),
  b('poison_spice', 'element', 'normal', T('Zehirli Baharat', 'Poison Spice'), (l) => T(`Her ${V.poison_spice[l - 1].every}. gerçek isabet 1 zehir yükü ekler (en fazla ${V.poison_spice[l - 1].max}); düşman turunda yük kadar hasar, sonra 1 yük azalır.`, `Every ${V.poison_spice[l - 1].every} real hits adds 1 poison stack (max ${V.poison_spice[l - 1].max}); deals its stacks each enemy turn, then loses 1.`)),
  b('flame_wave', 'element', 'rare', T('Alev Dalgası', 'Flame Wave'), (l) => T(`Her dalga başında öndeki ${V.flame_wave[l - 1]} düşman 2 tur yanar.`, `At each wave start the ${V.flame_wave[l - 1]} front enemies burn for 2 turns.`)),
  b('deep_freeze', 'element', 'rare', T('Derin Dondurma', 'Deep Freeze'), (l) => T(`Donmuş düşmana gerçek atış +${V.deep_freeze[l - 1]} hasar; soğuk küre oranı +${Math.round(V.deep_freeze_rate[l - 1] * 100)} puan.`, `Real shots at a frozen enemy deal +${V.deep_freeze[l - 1]}; cold ball share +${Math.round(V.deep_freeze_rate[l - 1] * 100)} points.`)),
  b('lightning_chain', 'element', 'rare', T('Yıldırım Zinciri', 'Lightning Chain'), (l) => T(`Gerçek atışla öldürünce yıldırım ${V.lightning_chain[l - 1]} kez sıçrar (her biri 1 hasar).`, `A kill by a real shot makes lightning jump ${V.lightning_chain[l - 1]} times (1 damage each).`)),
  b('element_power', 'element', 'epic', T('Element Gücü', 'Element Power'), (l) => T(`Yanma ve zehir hasarı +${V.element_power[l - 1].dmg}${V.element_power[l - 1].turns ? `, yanma +${V.element_power[l - 1].turns} tur` : ''}. (Bir element kartı gerekir.)`, `Burn and poison damage +${V.element_power[l - 1].dmg}${V.element_power[l - 1].turns ? `, burn +${V.element_power[l - 1].turns} turn` : ''}. (Needs an element card.)`), { requires: 'element' }),
  // ---------------- Kaos ----------------
  b('pan_burst', 'kaos', 'normal', T('Patlayan Tava', 'Pan Burst'), (l) => T(`Bir turda her ${V.pan_burst_every}. öldürmede yakına ${V.pan_burst[l - 1]} alan hasarı.`, `Every ${V.pan_burst_every} kills in a turn deals ${V.pan_burst[l - 1]} area damage nearby.`), { old: T('Tava Patlaması', 'Pan Burst') }),
  b('tomato_splash', 'kaos', 'normal', T('Sıçrayan Yağ', 'Splashing Sauce'), (l) => T(`Pişen domates yakındaki ${V.tomato_splash[l - 1]} canlıya 1 hasar verir.`, `Cooked tomatoes deal 1 damage to ${V.tomato_splash[l - 1]} nearby enemies.`), { eligibleTags: ['tomato'], old: T('Sos Sıçraması', 'Sauce Splash') }),
  b('pan_echo', 'kaos', 'normal', T('Parçalanma', 'Shatter'), (l) => T(`Dalganın ilk ${V.pan_echo[l - 1]} öldürmesi yakındaki bir canlıya 1 hasar verir.`, `The first ${V.pan_echo[l - 1]} kills of each wave deal 1 damage to a nearby enemy.`), { old: T('Tava Yankısı', 'Pan Echo') }),
  b('piercing_oil', 'kaos', 'normal', T('Delici Yağ', 'Piercing Oil'), (l) => T(`Her ${V.piercing_oil[l - 1]}. gerçek atış arkadaki düşmana 1 hasar; arkada kimse yoksa hedefe +1.`, `Every ${V.piercing_oil[l - 1]} real shots deals 1 damage to the enemy behind; if none, +1 to the target.`)),
  b('explosive_oil', 'kaos', 'rare', T('Patlayan Yağ', 'Explosive Oil'), (l) => T(`Her ${V.explosive_oil[l - 1]}. gerçek isabet patlar: yakındaki en fazla 2 düşmana 1 hasar.`, `Every ${V.explosive_oil[l - 1]} real hits explodes: 1 damage to up to 2 nearby enemies.`)),
  b('chain_cooking', 'kaos', 'rare', T('Zincirleme Patlama', 'Chain Reaction'), (l) => T(`Bir turda ${V.chain_cooking[l - 1].min}+ öldürme: sonraki salvoya ${V.chain_cooking[l - 1].n} bonus yağ.`, `${V.chain_cooking[l - 1].min}+ kills in a turn: ${V.chain_cooking[l - 1].n} bonus oil next volley.`), { old: T('Zincir Pişirme', 'Chain Cooking') }),
  b('oil_knockback', 'kaos', 'rare', T('Şok Dalgası', 'Shockwave'), (l) => T(`Her ${V.oil_knockback[l - 1]}. gerçek isabet düşmanı 1 adım geri iter. Boss itilmez: +1 hasar alır.`, `Every ${V.oil_knockback[l - 1]} real hits pushes an enemy back 1 step. Bosses take +1 damage instead.`), { old: T('Güçlü Püskürtme', 'Powerful Knockback') }),
  b('chaos_shot', 'kaos', 'epic', T('Kaos Atışı', 'Chaos Shot'), (l) => T(`Her ${V.chaos_shot[l - 1].every}. gerçek atışta rastgele bir düşmana ${V.chaos_shot[l - 1].dmg} ek hasar.`, `Every ${V.chaos_shot[l - 1].every} real shots, a random enemy takes ${V.chaos_shot[l - 1].dmg} extra damage.`)),
  // ---------------- Simyacı ----------------
  b('tasty_heal', 'simya', 'normal', T('Lezzetli Lokma', 'Tasty Bite'), (l) => T(`Her ${V.tasty_heal[l - 1]} gerçek can hasarında +1 can (salvo başına en fazla 1).`, `Heal 1 HP per ${V.tasty_heal[l - 1]} real HP damage (max 1 per volley).`)),
  b('healing_oil', 'simya', 'normal', T('Şifa Yağı', 'Healing Oil'), (l) => T(`Her dalgayı temizleyince +${V.healing_oil[l - 1]} can.`, `+${V.healing_oil[l - 1]} HP whenever you clear a wave.`)),
  b('life_steal', 'simya', 'normal', T('Can Çalma', 'Life Steal'), (l) => T(`Her ${V.life_steal[l - 1]} öldürmede +1 can.`, `+1 HP every ${V.life_steal[l - 1]} kills.`)),
  b('energetic_chef', 'simya', 'normal', T('Enerjik Şef', 'Energetic Chef'), (l) => T(`Bu savaşta +${V.energetic_chef[l - 1]} ücretsiz kart yenileme.`, `+${V.energetic_chef[l - 1]} free card rerolls this battle.`)),
  b('chef_breath', 'simya', 'rare', T('Şefin Nefesi', "Chef's Breath"), (l) => T(`Her dalga başında kalkan ${V.chef_breath[l - 1]} olana kadar +1.`, `At each wave start: +1 shield, up to ${V.chef_breath[l - 1]}.`)),
  b('bountiful', 'simya', 'rare', T('Bereketli Servis', 'Bountiful Service'), (l) => T(`Her dalga başında tencereye +${V.bountiful[l - 1]} ek yağ topçuğu.`, `+${V.bountiful[l - 1]} extra oil balls in the pot at each wave start.`)),
  b('healing_recipe', 'simya', 'rare', T('Şifalı Tarif', 'Healing Recipe'), (l) => T(`Tarife sayılan her ${V.healing_recipe[l - 1]} malzemede +1 can.`, `+1 HP for every ${V.healing_recipe[l - 1]} ingredients counted in the recipe.`)),
  b('master_prep', 'simya', 'epic', T('Usta Hazırlık', 'Master Prep'), (l) => T(`Her dalganın ilk salvosuna +${V.master_prep[l - 1]} bonus yağ.`, `+${V.master_prep[l - 1]} bonus oil in the first volley of each wave.`)),
];

// 12 evolutions: both bases at Lv2+ → a guaranteed offer (uses a normal pick). Each adds a NEW effect; the
// base cards keep working and are never doubled (an evolution never re-applies a base value).
export const EVOLUTIONS = [
  evo('deadly_recipe', 'savas', T('Ölümcül Tarif', 'Deadly Recipe'), ['power_shot', 'critical_fry'], () => T('Kritikler 3x hasar verir ve kritik şansı +%5.', 'Crits deal 3x damage and crit chance +5%.')),
  evo('chef_wrath', 'savas', T('Şefin Gazabı', "Chef's Wrath"), ['first_bite', 'fury'], () => T('Hiddet her canda çalışır; ilk isabet ayrıca +2 hasar.', 'Fury works at any HP; the first hit also deals +2.')),
  evo('masters_ladle', 'kepce', T('Ustaların Kepçesi', "Masters' Ladle"), ['wide_ladle', 'deep_ladle'], () => T('Kapasite +2 ve kepçe ağzı ayrıca %10 geniş.', 'Capacity +2 and the ladle mouth is another 10% wider.')),
  evo('perfect_service', 'kepce', T('Kusursuz Servis', 'Perfect Service'), ['perfect_catch', 'extra_portion'], () => T('Kusursuz Yakalama ve Ekstra Porsiyon yağları +1 hasar verir.', 'Perfect Catch and Extra Portion oils deal +1 damage.')),
  evo('iron_emperor', 'demir', T('Demir İmparator', 'Iron Emperor'), ['thick_apron', 'salt_shield'], () => T(`Her dalga başında +1 kalkan yükü (en fazla ${LIMITS.saltChargesMax}).`, `+1 shield charge at each wave start (max ${LIMITS.saltChargesMax}).`)),
  evo('unbreakable_chef', 'demir', T('Yıkılmaz Şef', 'Unbreakable Chef'), ['steady_stance', 'spiked_apron'], () => T('Tek isabet (temas, atış, dalış, hücum) en fazla 2 hasar verir; Dikenli Önlük +1.', 'A single hit (contact, shot, dive, charge) deals at most 2; Spiked Apron +1.')),
  evo('element_storm', 'element', T('Element Fırtınası', 'Element Storm'), ['electric_oil', 'cold_oil'], () => T('Elektrik sıçraması vurduğu normal düşmanı dondurur.', 'Electric jumps freeze the normal enemies they hit.')),
  evo('volcanic_kitchen', 'element', T('Volkanik Mutfak', 'Volcanic Kitchen'), ['fire_oil', 'flame_wave'], () => T('Yanan düşman ölünce patlar: yakındaki 2 düşmana 1 hasar (zincir yapmaz).', 'A burning enemy explodes on death: 1 damage to 2 nearby (no chaining).')),
  evo('big_bang', 'kaos', T('Büyük Patlama', 'Big Bang'), ['explosive_oil', 'pan_burst'], () => T('Patlayan Yağ 3 düşmana 2 hasar verir.', 'Explosive Oil hits 3 enemies for 2 damage.')),
  evo('kitchen_apocalypse', 'kaos', T('Mutfak Kıyameti', 'Kitchen Apocalypse'), ['chaos_shot', 'piercing_oil'], () => T('Kaos Atışı ayrıca arkasındaki düşmanı da 1 hasarla deler.', 'Chaos Shot also pierces the enemy behind for 1.')),
  evo('elixir_of_life', 'simya', T('Yaşam İksiri', 'Elixir of Life'), ['healing_oil', 'healing_recipe'], () => T('Maksimum can +2, hemen 2 can; savaş iyileşme sınırı +4.', 'Max HP +2, heal 2 now; battle heal limit +4.')),
  evo('endless_service', 'simya', T('Bitmeyen Servis', 'Endless Service'), ['master_prep', 'bountiful'], () => T('Usta Hazırlık dalganın ilk 2 salvosunda çalışır.', 'Master Prep works in the first 2 volleys of each wave.')),
];

export const ABILITIES = [...BASE_ABILITIES, ...EVOLUTIONS];
export const ABILITY_BY_ID = Object.fromEntries(ABILITIES.map((a) => [a.id, a]));
export const EVOLUTION_BY_ID = Object.fromEntries(EVOLUTIONS.map((a) => [a.id, a]));
export const ELEMENT_CARDS = BASE_ABILITIES.filter((a) => a.branch === 'element' && a.id !== 'element_power').map((a) => a.id);

// The 24 pre-Phase-04 ability ids (all kept with a real function in the 48 bases).
export const LEGACY_IDS = [
  'wide_ladle', 'deep_ladle', 'slow_swing', 'stable_rim', 'pot_shuffle', 'double_shot', 'heavy_oil', 'power_shot',
  'last_drop', 'first_bite', 'critical_fry', 'piercing_oil', 'thick_apron', 'first_aid', 'salt_shield', 'spiked_apron',
  'tasty_heal', 'pan_burst', 'tomato_splash', 'chain_cooking', 'pan_echo', 'explosive_oil', 'oil_knockback', 'cold_oil',
];

// 6 sets × 2 steps = 12 bonuses. Active automatically at 2 and 4 DISTINCT base cards of a branch
// (evolutions do not count, so a set and an evolution never pay the same bonus twice).
export const SET_BONUSES = {
  savas2: { branch: 'savas', need: 2, text: T('Her 4. gerçek atış +1 hasar.', 'Every 4th real shot +1 damage.') },
  savas4: { branch: 'savas', need: 4, text: T('Taban kritik şansı +%10.', 'Base crit chance +10%.') },
  kepce2: { branch: 'kepce', need: 2, text: T('Kepçe kapasitesi +1.', 'Ladle capacity +1.') },
  kepce4: { branch: 'kepce', need: 4, text: T('Tam dolu kepçe +1 bonus yağ.', 'A full ladle gives +1 bonus oil.') },
  demir2: { branch: 'demir', need: 2, text: T('Hemen +1 kalkan yükü.', '+1 shield charge now.') },
  demir4: { branch: 'demir', need: 4, text: T('Dalga başında kalkan +1 (en fazla 2).', 'Wave start shield +1 (up to 2).') },
  element2: { branch: 'element', need: 2, text: T('Yanma ve zehir 1 tur uzun sürer.', 'Burn and poison last 1 turn longer.') },
  element4: { branch: 'element', need: 4, text: T('Yanma ve zehir hasarı +1.', 'Burn and poison damage +1.') },
  kaos2: { branch: 'kaos', need: 2, text: T('Her 6. gerçek isabet yakındaki 2 düşmana 1 hasar.', 'Every 6th real hit deals 1 to 2 nearby enemies.') },
  kaos4: { branch: 'kaos', need: 4, text: T('Kaos alan hasarları +1.', 'Chaos area damage +1.') },
  simya2: { branch: 'simya', need: 2, text: T('Maksimum can +1 ve hemen +1 can.', 'Max HP +1 and +1 HP now.') },
  simya4: { branch: 'simya', need: 4, text: T('Her temizlenen dalgada +1 can.', '+1 HP on every cleared wave.') },
};
export const SET_IDS = Object.keys(SET_BONUSES);

// legacy cat labels kept for old callers; the card UI now shows the branch.
export const ABILITY_CATS = Object.fromEntries(BRANCHES.map((x) => [x.id, x.name]));
// branches whose cards directly add combat damage (an early offer always shows one of them)
export const COMBAT_CARD_CATS = ['savas', 'kaos'];
for (const a of ABILITIES) a.cat = a.branch; // compat: old code reads .cat
