// Static game data. Every number here is the GDD v1.0 baseline unless a comment says BALANCE.
// BALANCE (measured with tests/bot.mjs, see QA_REPORT.md): with the GDD upgrade multipliers [1,1.3,1.6,2,2.5] one dive paid
// for a whole ship from region 2 on, so permanent upgrades use `up` and ship prices were raised. `cost` still drives
// repair and item prices exactly as in the GDD. Oil density is ~55% of the GDD figure so fuel stays a real decision.
export const OIL_RATE = { common: 0.010, dense: 0.003 };
export const TILE_M = 5;
export const COLS = 30;

export const MAPS = [
  { id: 'reef', tr: 'Sığ Resifler', en: 'Shallow Reefs', ship: 'Starter Sub', depth: 220, dps: 18, tank: 100, hp: 100, speed: 4.0, cargo: 30, price: 0, up: 2.5, fuel: 2, burn: 0.58, cost: 1, oreHp: 1, orePrice: 1, ground: 8,
    ores: ['stone', 'coal', 'copper', 'iron', 'alu', 'hard_iron', 'silver', 'gold'],
    hazTr: 'Akıntı, basınç cebi', hazEn: 'Currents, pressure pockets', tagTr: 'Mercanların altında ilk maden damarları.', tagEn: 'First veins beneath the coral.' },
  { id: 'rock', tr: 'Taş Koridorları', en: 'Stone Corridors', ship: 'Rock Breaker', depth: 280, dps: 26, tank: 110, hp: 125, speed: 4.1, cargo: 36, price: 3500, up: 4, fuel: 3, burn: 0.63, cost: 1.3, oreHp: 1.14, orePrice: 1.12, ground: 14,
    ores: ['iron', 'alu', 'hard_iron', 'silver', 'gold', 'blue_crystal', 'pressure_stone', 'cobalt'],
    hazTr: 'Çatlak tavan, düşen kaya', hazEn: 'Cracked roof, falling rock', tagTr: 'Kristal damarlı bazalt galerileri.', tagEn: 'Basalt galleries laced with crystal.' },
  { id: 'toxic', tr: 'Zehirli Çukurlar', en: 'Toxic Pits', ship: 'Toxic Driller', depth: 350, dps: 38, tank: 120, hp: 150, speed: 4.2, cargo: 42, price: 12000, up: 6, fuel: 4, burn: 0.70, cost: 1.6, oreHp: 1.28, orePrice: 1.24, ground: 22,
    ores: ['gold', 'blue_crystal', 'pressure_stone', 'cobalt', 'toxic_crystal', 'magnetic_stone', 'bright_iron', 'emerald'],
    hazTr: 'Zehirli gaz cepleri', hazEn: 'Toxic gas pockets', tagTr: 'Işıldayan mantarlar, yakıcı sis.', tagEn: 'Glowing fungus, burning mist.' },
  { id: 'lava', tr: 'Lav Fayları', en: 'Lava Fissures', ship: 'Heat Runner', depth: 410, dps: 54, tank: 130, hp: 180, speed: 4.6, cargo: 48, price: 28000, up: 11, fuel: 5, burn: 0.76, cost: 2, oreHp: 1.45, orePrice: 1.36, ground: 30,
    ores: ['bright_iron', 'emerald', 'gold', 'lava_stone', 'thermal_crystal', 'gold_coral', 'obsidian', 'ruby'],
    hazTr: 'Lav yarıkları, termal darbe', hazEn: 'Lava vents, thermal pulses', tagTr: 'Obsidyenin altında atan kor.', tagEn: 'Embers beating under obsidian.' },
  { id: 'ancient', tr: 'Antik Derinlik', en: 'Ancient Depths', ship: 'Relic Hunter', depth: 480, dps: 74, tank: 140, hp: 215, speed: 4.4, cargo: 54, price: 65000, up: 11, fuel: 6, burn: 0.82, cost: 2.5, oreHp: 1.65, orePrice: 1.48, ground: 42,
    ores: ['thermal_crystal', 'obsidian', 'ruby', 'ancient_rock', 'void_crystal', 'time_stone', 'pearl_ore', 'relic_core'],
    hazTr: 'Antik baskı halkaları', hazEn: 'Ancient pressure rings', tagTr: 'Işıklı sütunlar, unutulmuş çekirdekler.', tagEn: 'Lit pillars, forgotten cores.' },
];
export const MAP_IDS = MAPS.map((m) => m.id);
export const mapOf = (id) => MAPS[MAP_IDS.indexOf(id)];
export const mapIndex = (id) => MAP_IDS.indexOf(id);

const o = (id, tr, en, hp, coin, min) => ({ id, tr, en, hp, coin, min });
export const ORES = [
  o('stone', 'Taş', 'Stone', 12, 6, 0),
  o('coal', 'Kömür', 'Coal', 18, 11, 0),
  o('copper', 'Bakır', 'Copper', 26, 18, 0.03),
  o('iron', 'Demir', 'Iron', 38, 28, 0.12),
  o('alu', 'Alüminyum', 'Aluminum', 48, 40, 0.20),
  o('hard_iron', 'Sert Demir', 'Hard Iron', 66, 56, 0.22),
  o('silver', 'Gümüş', 'Silver', 76, 72, 0.35),
  o('gold', 'Altın', 'Gold', 95, 95, 0.45),
  o('blue_crystal', 'Mavi Kristal', 'Blue Crystal', 110, 112, 0.18),
  o('pressure_stone', 'Basınç Taşı', 'Pressure Stone', 130, 128, 0.25),
  o('cobalt', 'Kobalt', 'Cobalt', 144, 145, 0.36),
  o('toxic_crystal', 'Zehir Kristali', 'Toxic Crystal', 155, 165, 0.15),
  o('magnetic_stone', 'Manyetik Taş', 'Magnetic Stone', 175, 180, 0.24),
  o('bright_iron', 'Parlak Demir', 'Luminous Iron', 195, 210, 0.32),
  o('emerald', 'Zümrüt', 'Emerald', 220, 245, 0.45),
  o('lava_stone', 'Lav Taşı', 'Lava Stone', 240, 280, 0.16),
  o('thermal_crystal', 'Termal Kristal', 'Thermal Crystal', 265, 315, 0.23),
  o('gold_coral', 'Altın Mercan', 'Golden Coral', 285, 350, 0.31),
  o('obsidian', 'Obsidyen', 'Obsidian', 310, 390, 0.40),
  o('ruby', 'Yakut', 'Ruby', 340, 440, 0.48),
  o('ancient_rock', 'Antik Kaya', 'Ancient Rock', 365, 490, 0.16),
  o('void_crystal', 'Boşluk Kristali', 'Void Crystal', 400, 550, 0.25),
  o('time_stone', 'Zaman Taşı', 'Time Stone', 440, 625, 0.32),
  o('pearl_ore', 'Karanlık İnci Cevheri', 'Dark Pearl Ore', 490, 720, 0.43),
  o('relic_core', 'Antik Çekirdek', 'Relic Core', 570, 900, 0.65),
];
export const ORE_IDX = Object.fromEntries(ORES.map((x, i) => [x.id, i]));
export const oreOf = (id) => ORES[ORE_IDX[id]];
export const ORE_WEIGHTS = [26, 22, 17, 13, 10, 7, 4, 1];
// "Shared" minerals (found in more than one region) scale with the region; region-exclusive ones keep the table value.
const shared = Object.fromEntries(ORES.map((x) => [x.id, MAPS.filter((m) => m.ores.includes(x.id)).length > 1]));
export const orePrice = (mapId, id) => Math.round(oreOf(id).coin * (shared[id] ? mapOf(mapId).orePrice : 1));
export const oreHp = (mapId, id) => Math.round(oreOf(id).hp * (shared[id] ? mapOf(mapId).oreHp : 1));

export const OILS = [
  { id: 'common_oil', tr: 'Petrol', en: 'Oil', add: 0.10 },
  { id: 'dense_oil', tr: 'Yoğun Petrol', en: 'Dense Oil', add: 0.20 },
  { id: 'antique_oil', tr: 'Antik Petrol', en: 'Antique Oil', add: 0.20 },
];

export const STATS = {
  drill: { tr: 'Kazıcı Uç', en: 'Drill', mult: [1, 1.12, 1.25, 1.42, 1.6, 1.8, 2, 2.25, 2.5, 2.8], cost: [80, 140, 220, 320, 460, 650, 900, 1200, 1600] },
  tank: { tr: 'Yakıt Tankı', en: 'Fuel Tank', add: 10, cost: [100, 180, 260, 360, 500, 700, 950, 1250, 1650] },
  speed: { tr: 'Motor', en: 'Engine', mult: [1, 1.03, 1.06, 1.09, 1.12, 1.15, 1.18, 1.205, 1.23, 1.25], cost: [70, 120, 180, 260, 360, 500, 700, 950, 1200] },
  hull: { tr: 'Gövde', en: 'Hull', mult: [1, 1.25, 1.55, 1.90, 2.30, 2.75, 3.25, 3.80, 4.40, 5.05], cost: [90, 160, 240, 340, 480, 650, 900, 1200, 1550] },
};
export const STAT_IDS = ['drill', 'tank', 'speed', 'hull'];
export const MAX_LEVEL = 10;

export const ITEMS = [
  { id: 'aux_tank', slot: 'prep', tr: 'Ek Tank', en: 'Auxiliary Tank', price: 55, dTr: 'Bir dalış: tank kapasitesi +%20 ve 10 L yakıt.', dEn: 'One dive: +20% tank capacity and 10 L of fuel.' },
  { id: 'cargo_rack', slot: 'prep', tr: 'Kargo Rafı', en: 'Cargo Rack', price: 70, dTr: 'Bir dalış: +6 kargo yuvası.', dEn: 'One dive: +6 cargo slots.' },
  { id: 'sharp_tip', slot: 'prep', tr: 'Keskin Uç', en: 'Sharp Tip', price: 60, dTr: 'Bir dalış: kazı gücü +%15.', dEn: 'One dive: +15% drill power.' },
  { id: 'coating', slot: 'prep', tr: 'Zırh Kaplama', en: 'Hull Coating', price: 85, dTr: 'Bir dalış: çevre hasarı -%20.', dEn: 'One dive: -20% environment damage.' },
  { id: 'repair_kit', slot: 'active', tr: 'Tamir Kiti', en: 'Repair Kit', price: 60, dTr: 'Dalışta +%30 azami HP. Dalış başına 1.', dEn: 'Restores 30% max HP mid-dive. 1 per dive.' },
  { id: 'turbo', slot: 'active', tr: 'Turbo', en: 'Turbo', price: 45, dTr: '5 sn hız ×1,45; yakıt ×1,25.', dEn: '5 s of ×1.45 speed; ×1.25 fuel use.' },
  { id: 'drill_burst', slot: 'active', tr: 'Kazı Darbesi', en: 'Drill Burst', price: 75, dTr: 'Önündeki bloğa tek seferde güçlü kazı.', dEn: 'One heavy hit on the block ahead.' },
  { id: 'tow', slot: 'active', tr: 'Emniyet Çekişi', en: 'Safety Tow', price: 140, dTr: 'Hemen yüzeye çeker; satışın %75\'i. Görev sayılmaz.', dEn: 'Pulls you up now; 75% of sale. No quest credit.' },
];
export const itemOf = (id) => ITEMS.find((x) => x.id === id);
export const ITEM_CAP = 5;
// BALANCE: GDD reads "+1.5x base DPS equivalent"; a single 1.5 s hit (27 HP on reef) is not worth 75 coins,
// so the hit is worth 1.5x base DPS over 5 seconds.
export const BURST_SECONDS = 5;

// ---- 75 fixed quests -------------------------------------------------------------------------
const run = (id, coin, c, tr, en) => ({ id, coin, type: 'run', c, tr, en });
const dives = (id, coin, n, c, tr, en) => ({ id, coin, type: 'dives', n, c, tr, en });
const sell = (id, coin, ore, n, tr, en) => ({ id, coin, type: 'sell', ore, n, tr, en });
const lvl = (id, coin, lv, tr, en) => ({ id, coin, type: 'level', lv, n: Object.keys(lv).length, tr, en });
export const QUESTS = {
  reef: [
    dives('R01', 20, 2, { fuelMax: 27 }, 'Küçük Başlangıç', 'Small Start'),
    run('R02', 25, { depth: 80 }, 'İlk Karanlık', 'First Dark'),
    sell('R03', 25, 'copper', 20, 'Bakır Hattı', 'Copper Line'),
    { id: 'R04', coin: 25, type: 'repair', n: 5, tr: 'Usta Eli', en: "Mechanic's Touch" },
    sell('R05', 30, 'hard_iron', 10, 'Sert Lokma', 'Hard Bite'),
    lvl('R06', 30, { drill: 4 }, 'Daha Keskin', 'Sharper'),
    run('R07', 30, { sold: { hard_iron: 6 } }, 'Tek Seferde Altı', 'Six at Once'),
    run('R08', 30, { gross: 100 }, 'Dolgun Kasa', 'Good Haul'),
    run('R09', 35, { fuelMax: 52, depth: 150 }, 'Yarım Depo', 'Half a Tank'),
    run('R10', 30, { oil: 1 }, 'Kara Damla', 'Black Drop'),
    run('R11', 35, { fuelMax: 27, gross: 60 }, 'Tutumlu Dalgıç', 'Thrifty Diver'),
    run('R12', 35, { full: 1, minHp: 40 }, 'Tıka Basa', 'Packed Tight'),
    run('R13', 35, { exitMax: 20 }, 'Kıl Payı', 'By a Thread'),
    lvl('R14', 40, { drill: 10, tank: 4, hull: 3, speed: 2 }, 'Resif Ustalığı', 'Reef Mastery'),
    run('R15', 40, { depth: 200, count: 10 }, 'Resifin Dibi', 'Reef Floor'),
  ],
  rock: [
    dives('S01', 35, 1, {}, 'Taşla Tanışma', 'Meet the Stone'),
    sell('S02', 40, 'hard_iron', 20, 'Demir İnadı', 'Iron Will'),
    dives('S03', 40, 2, { fuelMax: 52 }, 'Hafif Yük', 'Travel Light'),
    run('S04', 45, { depth: 150 }, 'Bazalt Boğazı', 'Basalt Throat'),
    sell('S05', 45, 'blue_crystal', 15, 'Mavi Damar', 'Blue Vein'),
    run('S06', 45, { gross: 200 }, 'Ağır Fatura', 'Heavy Invoice'),
    lvl('S07', 50, { drill: 5 }, 'Kırıcı Uç', 'Breaker Bit'),
    { id: 'S08', coin: 45, type: 'oil', n: 2, tr: 'Yeraltı Pompası', en: 'Deep Pump' },
    run('S09', 50, { full: 1, minHp: 50 }, 'Sağlam Teslimat', 'Solid Delivery'),
    run('S10', 50, { depth: 200, count: 8 }, 'Derin Vardiya', 'Deep Shift'),
    run('S11', 50, { hazard: 1 }, 'Tavan Çatırdıyor', 'The Roof Cracks'),
    sell('S12', 55, 'pressure_stone', 20, 'Basınç Altında', 'Under Pressure'),
    run('S13', 55, { fuelMax: 27, gross: 110 }, 'Çeyrek Mucize', 'Quarter Miracle'),
    lvl('S14', 60, { drill: 10, tank: 5, hull: 4, speed: 3 }, 'Koridor Ustalığı', 'Corridor Mastery'),
    run('S15', 60, { depth: 250, minHp: 25 }, 'Son Koridor', 'Last Corridor'),
  ],
  toxic: [
    dives('T01', 60, 1, {}, 'Maskeni Tak', 'Mask On'),
    run('T02', 65, { hazard: 1 }, 'Yeşil Nefes', 'Green Breath'),
    sell('T03', 65, 'toxic_crystal', 15, 'Zehir Hasadı', 'Toxic Harvest'),
    run('T04', 70, { depth: 200, count: 5 }, 'Sis Altı', 'Below the Mist'),
    lvl('T05', 70, { hull: 4 }, 'Kalın Deri', 'Thick Skin'),
    dives('T06', 70, 2, { fuelMax: 52 }, 'Kısa Soluk', 'Short Breath'),
    run('T07', 75, { sold: { magnetic_stone: 6 } }, 'Mıknatıs Yükü', 'Magnet Load'),
    sell('T08', 75, 'magnetic_stone', 20, 'Kutup Çekimi', 'Polar Pull'),
    run('T09', 75, { gross: 350 }, 'Değerli Sis', 'Precious Mist'),
    run('T10', 80, { oil: 1, depth: 260 }, 'Yolda Dolum', 'Refuel En Route'),
    run('T11', 80, { full: 1, minHp: 40 }, 'Mühürlü Kargo', 'Sealed Cargo'),
    run('T12', 80, { exitMax: 20 }, 'Son Nefes', 'Last Breath'),
    sell('T13', 85, 'bright_iron', 20, 'Parlak Hat', 'Luminous Line'),
    lvl('T14', 90, { drill: 10, tank: 6, hull: 5, speed: 3 }, 'Çukur Ustalığı', 'Pit Mastery'),
    run('T15', 90, { depth: 320, sold: { toxic_crystal: 2 } }, 'Çukurun Kalbi', 'Heart of the Pit'),
  ],
  lava: [
    dives('L01', 90, 1, {}, 'Isı Testi', 'Heat Test'),
    run('L02', 100, { hazard: 1 }, 'Ateşle Oyun', 'Playing with Fire'),
    run('L03', 100, { depth: 220 }, 'Kor Eşiği', 'Ember Threshold'),
    sell('L04', 110, 'lava_stone', 12, 'Lav Avcısı', 'Lava Hunter'),
    run('L05', 110, { sold: { lava_stone: 6 } }, 'Sıcak Yük', 'Hot Load'),
    sell('L06', 115, 'thermal_crystal', 15, 'Termal Ağ', 'Thermal Network'),
    run('L07', 120, { gross: 600 }, 'Altın Kor', 'Golden Ember'),
    run('L08', 120, { fuelMax: 52, depth: 280 }, 'Yarım Alev', 'Half Flame'),
    run('L09', 120, { fuelMax: 27, gross: 200 }, 'Kıvılcım', 'Spark'),
    run('L10', 125, { oil: 1, depth: 320 }, 'Yanıcı Yol', 'Burning Road'),
    run('L11', 130, { full: 1, minHp: 30 }, 'Fırın Vardiyası', 'Furnace Shift'),
    run('L12', 135, { low: 'thermal_crystal' }, 'Eriyen Kaplama', 'Melting Plates'),
    { id: 'L13', coin: 140, type: 'streak', n: 2, tr: 'Tamirsiz İki', en: 'Two Unrepaired' },
    lvl('L14', 150, { drill: 10, tank: 7, hull: 6, speed: 4 }, 'Fay Ustalığı', 'Fissure Mastery'),
    run('L15', 150, { depth: 380, sold: { thermal_crystal: 1 } }, 'Ateşin Altı', 'Beneath the Fire'),
  ],
  ancient: [
    dives('A01', 140, 1, {}, 'Eski Kapı', 'The Old Gate'),
    run('A02', 150, { hazard: 1 }, 'Halkanın İçi', 'Inside the Ring'),
    run('A03', 150, { depth: 300 }, 'Sessiz Sütunlar', 'Silent Pillars'),
    sell('A04', 160, 'ancient_rock', 15, 'Eski Taşlar', 'Old Stones'),
    run('A05', 160, { sold: { ancient_rock: 8 } }, 'Sekiz Yazıt', 'Eight Glyphs'),
    sell('A06', 170, 'void_crystal', 15, 'Boşluğun Rengi', 'Color of the Void'),
    run('A07', 175, { gross: 950 }, 'Kayıp Hazine', 'Lost Treasure'),
    run('A08', 175, { fuelMax: 52, depth: 350 }, 'Yarım Efsane', 'Half a Legend'),
    run('A09', 180, { fuelMax: 27, gross: 300 }, 'Sönük Lamba', 'Dim Lamp'),
    run('A10', 190, { oilAnt: 1, depth: 400 }, 'Antik Yakıt', 'Antique Fuel'),
    run('A11', 190, { full: 1, minHp: 35 }, 'Müze Kargosu', 'Museum Cargo'),
    run('A12', 200, { low: 'void_crystal' }, 'Boşluğa Karşı', 'Against the Void'),
    { id: 'A13', coin: 205, type: 'streak', n: 3, tr: 'Üç Sağlam Dönüş', en: 'Three True Returns' },
    lvl('A14', 220, { drill: 10, tank: 10, hull: 8, speed: 5 }, 'Derinlik Ustalığı', 'Depth Mastery'),
    run('A15', 220, { depth: 450, sold: { relic_core: 1 } }, 'Çekirdek', 'The Core'),
  ],
};
for (const m of MAP_IDS) for (const q of QUESTS[m]) { q.map = m; if (q.type === 'run') q.n = 1; }
export const ALL_QUESTS = MAP_IDS.flatMap((m) => QUESTS[m]);
export const questOf = (id) => ALL_QUESTS.find((q) => q.id === id);
export const PERKS = ['fuel', 'repair', 'drill'];

const a = (id, tr, en, dTr, dEn) => ({ id, tr, en, dTr, dEn });
export const ACHIEVEMENTS = [
  a('first_dive', 'İlk Dalış', 'First Dive', 'İlk normal dönüşünü yap.', 'Make your first normal return.'),
  a('copper_20', 'Bakır Eller', 'Copper Hands', 'Toplam 20 Bakır sat.', 'Sell 20 Copper in total.'),
  a('iron_50', 'Demir Bilek', 'Iron Wrist', 'Toplam 50 Demir / Sert Demir sat.', 'Sell 50 Iron / Hard Iron in total.'),
  a('fuel_saver', 'Damlaya Damlaya', 'Every Drop', 'En çok %27 yakıtla kârlı dön.', 'Return in profit on 27% fuel or less.'),
  a('oil_10', 'Petrol Burnu', 'Oil Nose', '10 kez petrolle yakıt kazan.', 'Gain fuel from oil 10 times.'),
  a('safe_return_10', 'Güvenli Liman', 'Safe Harbor', '10 güvenli dönüş yap.', 'Make 10 safe returns.'),
  a('full_cargo_5', 'Dolu Dolu', 'Full House', '5 kez dolu kargoyla dön.', 'Return with full cargo 5 times.'),
  a('close_call', 'Son Perçin', 'Last Rivet', '%10 HP veya altında güvenli dön.', 'Return safely at 10% HP or less.'),
  a('stone_100', 'Taş Ocağı', 'Quarry', 'Toplam 100 Taş sat.', 'Sell 100 Stone in total.'),
  a('drill_master', 'Uç Ustası', 'Drill Master', 'Bir kazıcı ucu 10. seviyeye çıkar.', 'Bring any drill to level 10.'),
  a('tank_master', 'Tank Ustası', 'Tank Master', 'Bir tankı 10. seviyeye çıkar.', 'Bring any tank to level 10.'),
  a('reef_master', 'Resif Ustası', 'Reef Master', 'Sığ Resifler: 15 görevin tamamı.', 'Shallow Reefs: all 15 quests.'),
  a('rock_master', 'Taş Ustası', 'Stone Master', 'Taş Koridorları: 15 görevin tamamı.', 'Stone Corridors: all 15 quests.'),
  a('toxic_master', 'Zehir Ustası', 'Toxic Master', 'Zehirli Çukurlar: 15 görevin tamamı.', 'Toxic Pits: all 15 quests.'),
  a('lava_master', 'Lav Ustası', 'Lava Master', 'Lav Fayları: 15 görevin tamamı.', 'Lava Fissures: all 15 quests.'),
  a('ancient_master', 'Antik Usta', 'Ancient Master', 'Antik Derinlik: 15 görevin tamamı.', 'Ancient Depths: all 15 quests.'),
  a('salvage_recovery', 'Hurdadan Doğuş', 'Back from Scrap', 'Yakıt borcunu tamamen öde.', 'Pay off a fuel loan in full.'),
  a('collector_25', 'Koleksiyoncu', 'Collector', '25 madenin hepsini sat.', 'Sell all 25 minerals.'),
  a('full_fleet', 'Tam Filo', 'Full Fleet', '5 denizaltının hepsine sahip ol.', 'Own all 5 submarines.'),
  a('ocean_master', 'Okyanus Ustası', 'Ocean Master', '75 görevi tamamla.', 'Complete all 75 quests.'),
];

export const SCRAP = { w: 12, rows: 9, count: 24, liters: 20, perScrap: 3, burn: 0.5, dps: 32, speed: 4, ground: 6, hp: 12 };
