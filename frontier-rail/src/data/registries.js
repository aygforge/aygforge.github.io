// GDD v1.0 tables as data. Stable IDs; never reorder or rename.
export const RW = 96, RH = 72, GAP = 12;
export const WORLD_W = RW * 3 + GAP * 2, WORLD_H = RH * 2 + GAP;
export const REGIONS = [
  { id: 'C01', tr: 'Merkez Ovası', en: 'Central Plain', col: 0, row: 0, biome: 'plain', adj: ['C02', 'C04'], dtr: 'Yeşil tepeler, çiftlikler ve nehir. Ray ucuz, tek hat çabuk sıkışır.', den: 'Green hills, farms and a river. Track is cheap, single lines fill up fast.' },
  { id: 'C02', tr: 'Kuzey Kıyısı', en: 'Northern Coast', col: 1, row: 0, biome: 'coast', adj: ['C01', 'C03', 'C05'], dtr: 'Koylar ve limanlar. Kıyı çizgisi köprü ister, turizm mevsimliktir.', den: 'Bays and harbours. The shoreline needs bridges, tourism is seasonal.' },
  { id: 'C03', tr: 'Dağ Geçidi', en: 'Mountain Pass', col: 2, row: 0, biome: 'mountain', adj: ['C02', 'C06'], dtr: 'Çam ormanı, kaya ve kar. Eğim ve tünel maliyeti belirleyici.', den: 'Pine forest, rock and snow. Grades and tunnel costs decide everything.' },
  { id: 'C04', tr: 'Güney Hasadı', en: 'Southern Harvest', col: 0, row: 1, biome: 'harvest', adj: ['C01', 'C05'], dtr: 'Altın tarlalar ve bağlar. Hasat yoğunluğu ve soğuk zincir.', den: 'Golden fields and vineyards. Harvest peaks and the cold chain.' },
  { id: 'C05', tr: 'Metropol Kuşağı', en: 'Metro Belt', col: 1, row: 1, biome: 'metro', adj: ['C04', 'C02', 'C06'], dtr: 'Yoğun kentler, pahalı arazi, pik saat baskısı.', den: 'Dense cities, expensive land and rush-hour pressure.' },
  { id: 'C06', tr: 'Güneş Koridoru', en: 'Sun Corridor', col: 2, row: 1, biome: 'desert', adj: ['C05', 'C03'], dtr: 'Kurak kanyonlar, güneş tarlaları, uzun bağlantılar.', den: 'Dry canyons, solar farms and long distances.' },
];
const C = (id, tr, en, role, x, y, pop, pax) => ({ id, region: id.slice(0, 3), tr, en, role, lx: x, ly: y, pop, pax });
export const CITIES = [
  C('C01A', 'Merkezova', 'Central Vale', 'P', 17, 25, 96, 820), C('C01B', 'Çınarlı', 'Plane Grove', 'U', 39, 24, 42, 420),
  C('C01C', 'Harman', 'Harveston', 'A', 19, 48, 25, 210), C('C01D', 'Demirkent', 'Ironborough', 'I', 49, 49, 58, 480),
  C('C01E', 'Gölbaşı', 'Lakehaven', 'T', 71, 18, 31, 300), C('C01F', 'Doğukapı', 'Eastgate', 'I', 78, 52, 47, 390),
  C('C02A', 'Kuzeyliman', 'Northport', 'H', 17, 52, 72, 560), C('C02B', 'Mavikıyı', 'Blue Coast', 'T', 36, 36, 38, 350),
  C('C02C', 'Rıhtımkent', 'Dock City', 'I', 44, 51, 57, 400), C('C02D', 'Fener', 'Beacon', 'T', 72, 47, 29, 270),
  C('C02E', 'Üniversite Körfezi', 'College Bay', 'U', 56, 12, 53, 540), C('C02F', 'Kıyımerkez', 'Coast Hub', 'P', 81, 20, 105, 950),
  C('C03A', 'Taşgeçit', 'Stonepass', 'I', 16, 56, 39, 310), C('C03B', 'Karçam', 'Snowpine', 'T', 35, 36, 24, 220),
  C('C03C', 'Madenpınar', 'Orefield', 'I', 48, 51, 49, 420), C('C03D', 'Yüksekova', 'Highvale', 'U', 64, 21, 40, 430),
  C('C03E', 'Çamlıbel', 'Pine Ridge', 'A', 73, 47, 31, 240), C('C03F', 'Zirvekent', 'Summit City', 'P', 83, 19, 85, 700),
  C('C04A', 'Güneyova', 'Southplain', 'A', 14, 20, 36, 270), C('C04B', 'Akbaşak', 'Whitewheat', 'A', 34, 22, 29, 200),
  C('C04C', 'Güneşkent', 'Suncity', 'P', 49, 42, 91, 760), C('C04D', 'İplikçi', 'Threadville', 'I', 66, 21, 42, 350),
  C('C04E', 'Bağyolu', 'Vineway', 'T', 20, 55, 26, 220), C('C04F', 'Yenişehir', 'New Town', 'U', 79, 53, 46, 460),
  C('C05A', 'Batıgar', 'West Central', 'P', 14, 22, 165, 1450), C('C05B', 'Bilimkent', 'Science City', 'U', 35, 18, 78, 820),
  C('C05C', 'Atölyekent', 'Workshop City', 'I', 33, 52, 95, 750), C('C05D', 'Yeni Sahil', 'New Shore', 'H', 64, 50, 105, 880),
  C('C05E', 'Yeşilyaka', 'Greenbank', 'T', 60, 21, 62, 590), C('C05F', 'Büyükmerkez', 'Grand Center', 'P', 82, 34, 210, 1900),
  C('C06A', 'Kızılvadi', 'Red Valley', 'I', 15, 19, 58, 460), C('C06B', 'Sarnıç', 'Cistern', 'A', 32, 43, 34, 240),
  C('C06C', 'Güneşliman', 'Sunport', 'H', 18, 60, 81, 630), C('C06D', 'Kanyon', 'Canyon Town', 'T', 59, 22, 32, 290),
  C('C06E', 'Rüzgârkent', 'Wind City', 'U', 71, 42, 52, 500), C('C06F', 'Ufuk', 'Horizon', 'P', 82, 18, 120, 1020),
];
const F = (id, tr, en, type, x, y) => ({ id, region: 'C' + id.slice(1, 3), tr, en, type, lx: x, ly: y });
export const FACILITIES = [
  F('F01A', 'Merkez Tahıl Silosu', 'Central Grain Silo', 'GRAIN', 24, 36), F('F01B', 'Harman Gıda Tesisi', 'Harveston Foods', 'FOOD', 36, 46),
  F('F01C', 'Doğu Taş Ocağı', 'Eastern Quarry', 'QUARRY', 63, 57), F('F01D', 'Merkez İnşaat Malzemesi', 'Central Building Materials', 'BUILD', 66, 34),
  F('F02A', 'Kuzey Konteyner Rıhtımı', 'North Container Quay', 'PORT', 12, 63), F('F02B', 'Rıhtım Dağıtım Merkezi', 'Dockside Distribution', 'LOGI', 54, 59),
  F('F02C', 'Kıyı Gıda Fabrikası', 'Coast Food Works', 'FOOD', 29, 43), F('F02D', 'Fener Soğuk Deposu', 'Beacon Cold Store', 'COLD', 67, 60),
  F('F03A', 'Demir Cevheri Ocağı', 'Iron Ore Mine', 'MINE', 24, 48), F('F03B', 'Taşgeçit Çelikhanesi', 'Stonepass Steelworks', 'STEEL', 27, 61),
  F('F03C', 'Karçam Kereste Sahası', 'Snowpine Timber Yard', 'TIMBER', 40, 20), F('F03D', 'Zirve Yapı Malzemesi', 'Summit Building Supply', 'BUILD', 77, 30),
  F('F04A', 'Güney Tahıl Silosu', 'Southern Grain Silo', 'GRAIN', 20, 33), F('F04B', 'Akbaşak Tekstil', 'Whitewheat Textiles', 'TEXTILE', 47, 19),
  F('F04C', 'Bağyolu Paketleme', 'Vineway Packing', 'FOOD', 32, 59), F('F04D', 'Güney Soğuk Depo', 'Southern Cold Store', 'COLD', 55, 58),
  F('F05A', 'Batı Kargo Merkezi', 'Western Cargo Hub', 'LOGI', 22, 41), F('F05B', 'Atölye Otomotiv', 'Workshop Automotive', 'AUTO', 44, 58),
  F('F05C', 'Sahil Konteyner Limanı', 'Shore Container Port', 'PORT', 72, 61), F('F05D', 'Bilimkent Elektronik', 'Science City Electronics', 'ELEC', 46, 29),
  F('F06A', 'Kızılvadi Maden', 'Red Valley Mine', 'MINE', 25, 29), F('F06B', 'Sarnıç Taş Ocağı', 'Cistern Quarry', 'QUARRY', 44, 51),
  F('F06C', 'Güneşliman Rıhtımı', 'Sunport Quay', 'PORT', 27, 63), F('F06D', 'Ufuk Enerji Ekipmanı', 'Horizon Energy Equipment', 'ENERGY', 72, 29),
];
for (const o of [...CITIES, ...FACILITIES]) { const r = REGIONS.find(r => r.id === o.region); o.x = r.col * (RW + GAP) + o.lx; o.y = r.row * (RH + GAP) + o.ly; }
export const regionOrigin = r => [r.col * (RW + GAP), r.row * (RH + GAP)];
// Border portals: world coordinates of both ends of each 12 km corridor.
export const CORRIDORS = [['C01', 'C02'], ['C02', 'C03'], ['C04', 'C05'], ['C05', 'C06'], ['C01', 'C04'], ['C02', 'C05'], ['C03', 'C06']].map(([a, b]) => {
  const A = REGIONS.find(r => r.id === a), B = REGIONS.find(r => r.id === b), [ax, ay] = regionOrigin(A), [bx, by] = regionOrigin(B);
  return A.row === B.row ? { id: 'X' + a + b, a, b, ax: ax + RW, ay: ay + 36, bx, by: by + 36 } : { id: 'X' + a + b, a, b, ax: ax + 48, ay: ay + RH, bx: bx + 48, by };
});
export const ROLES = {
  P: { tr: 'Metropol', en: 'Metropolis', attr: 1.5 }, I: { tr: 'Sanayi kenti', en: 'Industrial city', attr: 0.9 }, U: { tr: 'Üniversite kenti', en: 'University city', attr: 1.1 },
  T: { tr: 'Turizm kenti', en: 'Tourist town', attr: 1.2 }, H: { tr: 'Liman kenti', en: 'Harbour city', attr: 1.0 }, A: { tr: 'Tarım kenti', en: 'Farm town', attr: 0.7 },
};
export const CARGO = {
  GR: { tr: 'Tahıl', en: 'Grain', w: 'HOP', rate: 24 }, FD: { tr: 'Paketli gıda', en: 'Packaged food', w: 'BOX', rate: 38 },
  OR: { tr: 'Cevher', en: 'Ore', w: 'HOP', rate: 22 }, ST: { tr: 'Çelik', en: 'Steel', w: 'FLAT', rate: 32 },
  WD: { tr: 'Kereste', en: 'Timber', w: 'FLAT', rate: 27 }, AG: { tr: 'Agrega', en: 'Aggregate', w: 'HOP', rate: 19 },
  CE: { tr: 'Yapı malzemesi', en: 'Construction materials', w: 'BOX', rate: 29 }, TX: { tr: 'Tekstil', en: 'Textiles', w: 'BOX', rate: 41 },
  CT: { tr: 'Konteyner', en: 'Containers', w: 'INT', rate: 44 }, CG: { tr: 'Tüketim ürünü', en: 'Consumer goods', w: 'BOX', rate: 48 },
  RF: { tr: 'Soğuk ürün', en: 'Refrigerated goods', w: 'REF', rate: 55 }, AU: { tr: 'Otomobil', en: 'Automobiles', w: 'AUTO', rate: 51 },
  EL: { tr: 'Elektronik', en: 'Electronics', w: 'BOX', rate: 68 }, EN: { tr: 'Enerji ekipmanı', en: 'Energy equipment', w: 'HEAVY', rate: 54 },
  FU: { tr: 'Sıvı yakıt', en: 'Liquid fuel', w: 'TANK', rate: 34 }, ML: { tr: 'Posta', en: 'Mail parcels', w: 'BOX', rate: 58 },
}; // rate = cents per t-km
export const WAGONS = {
  HOP: { tr: 'Açık bunker', en: 'Open hopper', cargo: ['GR', 'OR', 'AG'], len: 14, cap: 42, cost: 18, km: 40, lic: 1 },
  BOX: { tr: 'Kapalı vagon', en: 'Boxcar', cargo: ['FD', 'CE', 'TX', 'CG', 'EL', 'ML'], len: 16, cap: 32, cost: 22, km: 33, lic: 1 },
  FLAT: { tr: 'Düz platform', en: 'Flatcar', cargo: ['ST', 'WD'], len: 17, cap: 45, cost: 24, km: 38, lic: 1 },
  INT: { tr: 'Konteyner vagonu', en: 'Container car', cargo: ['CT'], len: 19, cap: 36, cost: 32, km: 40, lic: 2 },
  REF: { tr: 'Soğutuculu', en: 'Reefer', cargo: ['RF'], len: 18, cap: 28, cost: 39, km: 68, lic: 2 },
  AUTO: { tr: 'Otomobil taşıyıcı', en: 'Autorack', cargo: ['AU'], len: 21, cap: 24, cost: 41, km: 42, lic: 3 },
  HEAVY: { tr: 'Ağır platform', en: 'Heavy flatcar', cargo: ['EN'], len: 19, cap: 52, cost: 45, km: 55, lic: 3 },
  TANK: { tr: 'Tanker', en: 'Tank car', cargo: ['FU'], len: 16, cap: 38, cost: 28, km: 48, lic: 2 },
};
const M = (id, tr, en, lic, pw, svc, v, cap, len, price, km, cars) => ({ id, tr, en, lic, pw, svc, v, cap, len, price, km, cars, fr: svc === 'freight' });
export const TRAINS = {}; // cap: seats or haul tonnes; len: metres (pax) or max wagons (freight); km: cents
for (const m of [
  M('P01', 'R1 Ova Mekiği', 'R1 Vale Shuttle', 1, 'D', 'regional', 90, 88, 72, 180, 440, 2), M('P02', 'C1 Şehir Hattı', 'C1 City Link', 1, 'D', 'commuter', 80, 126, 90, 220, 490, 3),
  M('P03', 'R2 Akın', 'R2 Arrow', 2, 'D', 'regional', 120, 152, 120, 320, 600, 4), M('P04', 'C2 Volt', 'C2 Volt Commuter', 2, 'E', 'commuter', 120, 200, 140, 410, 430, 4),
  M('P05', 'R3 Kıyı', 'R3 Coastal', 3, 'B', 'regional', 150, 180, 155, 590, 550, 4), M('P06', 'C3 Metroline', 'C3 Metroline', 3, 'E', 'commuter', 140, 300, 180, 670, 590, 5),
  M('P07', 'R4 Frontier Express', 'R4 Frontier Express', 4, 'E', 'regional', 160, 240, 200, 850, 680, 5), M('P08', 'H1 Horizon', 'H1 Horizon', 5, 'E', 'highspeed', 250, 280, 210, 1450, 1000, 6),
  M('P09', 'H2 Imperial Arrow', 'H2 Imperial Arrow', 6, 'E', 'highspeed', 300, 420, 300, 2200, 1400, 6),
  M('F01', 'D1 Yard Hauler', 'D1 Yard Hauler', 1, 'D', 'freight', 75, 160, 6, 150, 420, 1), M('F02', 'D2 Fieldrunner', 'D2 Fieldrunner', 1, 'D', 'freight', 90, 250, 8, 235, 560, 1),
  M('F03', 'D3 Iron Mule', 'D3 Iron Mule', 2, 'D', 'freight', 95, 360, 10, 360, 730, 1), M('F04', 'E1 Green Freight', 'E1 Green Freight', 2, 'E', 'freight', 105, 300, 10, 395, 540, 1),
  M('F05', 'D4 Ridge Climber', 'D4 Ridge Climber', 3, 'D', 'freight', 90, 460, 12, 550, 880, 1), M('F06', 'B1 Flex Cargo', 'B1 Flex Cargo', 4, 'B', 'freight', 125, 400, 12, 700, 720, 1),
  M('F07', 'E2 Heavy Current', 'E2 Heavy Current', 4, 'E', 'freight', 110, 650, 14, 850, 830, 1), M('F08', 'E3 Intermodal Jet', 'E3 Intermodal Jet', 5, 'E', 'freight', 160, 500, 14, 1100, 940, 1),
  M('F09', 'E4 Titan', 'E4 Titan', 6, 'E', 'freight', 125, 850, 16, 1550, 1150, 1),
]) TRAINS[m.id] = m;
export const LOCO_LEN = 20;
export const RECIPES = { // tonnes per day. ext: hinterland source, exp: export demand (sinks)
  GRAIN: { tr: 'Tahıl silosu', en: 'Grain silo', in: {}, out: { GR: 120 } }, FOOD: { tr: 'Gıda fabrikası', en: 'Food plant', in: { GR: 80 }, out: { FD: 60 } },
  QUARRY: { tr: 'Taş ocağı', en: 'Quarry', in: {}, out: { AG: 150 } }, BUILD: { tr: 'Yapı malzemesi', en: 'Building materials', in: { AG: 100, WD: 20 }, out: { CE: 100 } },
  PORT: { tr: 'Liman', en: 'Port', in: {}, out: { CT: 75, FU: 40 }, exp: { AU: 30, ST: 30, EN: 30, FD: 30, CT: 30 } }, LOGI: { tr: 'Dağıtım merkezi', en: 'Distribution hub', in: { CT: 80 }, out: { CG: 60, ML: 8 } },
  COLD: { tr: 'Soğuk depo', en: 'Cold store', in: { FD: 70 }, out: { RF: 50 } }, MINE: { tr: 'Maden', en: 'Mine', in: {}, out: { OR: 140 } },
  STEEL: { tr: 'Çelikhane', en: 'Steelworks', in: { OR: 100, FU: 15 }, out: { ST: 70 } }, TIMBER: { tr: 'Kereste sahası', en: 'Timber yard', in: {}, out: { WD: 90 } },
  TEXTILE: { tr: 'Tekstil', en: 'Textile mill', in: { FU: 10 }, out: { TX: 55 } }, AUTO: { tr: 'Otomotiv', en: 'Car plant', in: { ST: 70, EL: 12 }, out: { AU: 48 } },
  ELEC: { tr: 'Elektronik', en: 'Electronics', in: { CG: 40, FU: 8 }, out: { EL: 30 } }, ENERGY: { tr: 'Enerji ekipmanı', en: 'Energy equipment', in: { ST: 50, EL: 15 }, out: { EN: 48 } },
};
export const CITY_USE = { FD: 60, CG: 50, RF: 15, TX: 12, ML: 5, CE: 20, EN: 5, EL: 5 }; // t/day per 100k
export const ROLE_USE = { I: { ST: 30, FU: 25 }, H: { CT: 70, AU: 20, EN: 15 }, U: { EL: 8, ML: 4 }, T: { RF: 10 }, A: { AG: 15 }, P: {} };
export const VIS = 0.022; // tiles of visible track per metre of train/platform
export const STATIONS = { // tracks, metres, per-minute rate, storage, price (R$)
  P: [null, { p: 1, f: 0, m: 120, pr: 12, fr: 0, cap: 220, dep: 0, cost: 55000 }, { p: 2, f: 0, m: 180, pr: 24, fr: 0, cap: 550, dep: 0, cost: 135000 }, { p: 3, f: 0, m: 240, pr: 45, fr: 0, cap: 1200, dep: 0, cost: 310000 }, { p: 5, f: 0, m: 320, pr: 72, fr: 0, cap: 2500, dep: 0, cost: 690000 }],
  F: [null, { p: 0, f: 1, m: 140, pr: 0, fr: 6, cap: 0, dep: 150, cost: 70000 }, { p: 0, f: 2, m: 200, pr: 0, fr: 12, cap: 0, dep: 450, cost: 165000 }, { p: 0, f: 3, m: 260, pr: 0, fr: 20, cap: 0, dep: 1000, cost: 370000 }, { p: 0, f: 5, m: 360, pr: 0, fr: 35, cap: 0, dep: 2500, cost: 810000 }],
  M: [null, { p: 1, f: 1, m: 140, pr: 10, fr: 5, cap: 187, dep: 127, cost: 110000 }, { p: 2, f: 1, m: 200, pr: 20, fr: 10, cap: 467, dep: 382, cost: 260000 }, { p: 3, f: 2, m: 260, pr: 40, fr: 18, cap: 1020, dep: 850, cost: 600000 }, { p: 4, f: 4, m: 360, pr: 65, fr: 30, cap: 2125, dep: 2125, cost: 1250000 }],
};
export const ST_FAM = { P: { tr: 'Yolcu istasyonu', en: 'Passenger station', mr: 15 }, F: { tr: 'Yük terminali', en: 'Freight terminal', mr: 17 }, M: { tr: 'Kombine istasyon', en: 'Combined station', mr: 15 } }; // mr: maintenance per-ten-thousand of price per day
export const ST_LVL = { tr: ['', 'Yerel', 'Bölgesel', 'Merkez', 'Büyük Gar'], en: ['', 'Local', 'Regional', 'Hub', 'Grand'] };
export const DEPOTS = [null, { cost: 55000, slots: 1, heavy: false, lic: 1 }, { cost: 140000, slots: 2, heavy: true, lic: 2 }, { cost: 310000, slots: 4, heavy: true, lic: 4 }];
export const INFRA = { // R$ per km (or item) and daily upkeep
  track: 12000, dbl: 9000, hs: 16000, elec: 6000, bridge: 18000, tunnel: 24000, siding: 65000, sidingL: 105000, junction: 12000,
  mTrack: 12, mDbl: 10, mHs: 15, mElec: 5, mBridge: 8, mTunnel: 10, mSiding: 100, mSidingL: 160, mJunction: 25,
  v1: 120, v2: 160, vHs: 300, vBridge: 90, vTunnel: 100, sidingM: 150, sidingLM: 360,
};
export const SERVICES = {
  commuter: { tr: 'Banliyö', en: 'Commuter', base: 200, km: 18, min: 80, max: 135, stops: 8, dmin: 5, dmax: 80 },
  regional: { tr: 'Bölgesel', en: 'Regional', base: 300, km: 24, min: 75, max: 150, stops: 10, dmin: 10, dmax: 220 },
  highspeed: { tr: 'Hızlı', en: 'High-speed', base: 500, km: 35, min: 80, max: 160, stops: 6, dmin: 25, dmax: 9999 },
  freight: { tr: 'Yük', en: 'Freight', base: 0, km: 0, min: 80, max: 125, stops: 10, dmin: 5, dmax: 9999 },
};
export const HEADWAYS = [30, 60, 90, 120, 180, 240];
export const LICENSES = [null,
  { tr: 'Yerel Operatör', en: 'Local Operator', cost: 0 },
  { tr: 'Bölgesel Ağ', en: 'Regional Network', cost: 45000, pax: 500, t: 150, routes: 2 },
  { tr: 'Lojistik Ortağı', en: 'Logistics Partner', cost: 85000, pax: 2500, t: 1200, contracts: 2, good7: 1 },
  { tr: 'Entegre Taşıyıcı', en: 'Integrated Carrier', cost: 150000, pax: 7500, t: 4000, cities: 6, ot7: 75 },
  { tr: 'Ulusal Koridor', en: 'National Corridor', cost: 240000, pax: 20000, t: 10000, contracts: 5, cities: 12, profit30: 1 },
  { tr: 'Frontier Ağı', en: 'Frontier Network', cost: 400000, pax: 45000, t: 25000, contracts: 10, cities: 20, ot30: 85 },
];
export const maxStationLevel = lic => (lic >= 5 ? 4 : lic >= 4 ? 3 : lic >= 2 ? 2 : 1);
const R = (id, tr, en, lic, cost, dtr, den) => ({ id, br: id[0], n: +id[1], tr, en, lic, cost: cost * 1000, dtr, den });
export const RESEARCH = [
  R('I1', 'Etüt', 'Survey', 1, 15, 'Yeni ray maliyeti -%3', 'New track cost -3%'), R('I2', 'Modüler İnşaat', 'Modular Build', 2, 28, 'İstasyon maliyeti -%5', 'Station cost -5%'),
  R('I3', 'Hat İzleme', 'Track Monitoring', 3, 45, 'Ray bakımı -%6', 'Track upkeep -6%'), R('I4', 'Köprü Tasarımı', 'Bridge Design', 3, 62, 'Köprü ve tünel ek bedeli -%6', 'Bridge and tunnel surcharge -6%'),
  R('I5', 'Akıllı Sinyal', 'Smart Dispatch', 4, 85, 'Sevk yeniden değerlendirme aralığı 2 dk yerine 1 dk', 'Dispatch re-evaluates every 1 min instead of 2'), R('I6', 'Ulusal Standart', 'National Standard', 6, 130, 'Altyapı bakımı ek -%8', 'Infrastructure upkeep a further -8%'),
  R('P1', 'Yolcu Etüdü', 'Passenger Survey', 1, 18, 'Talep tahmini kesin değer ve güven aralığı gösterir', 'Demand forecasts show exact values and a confidence range'), R('P2', 'Hızlı Biniş', 'Quick Boarding', 2, 32, 'Yolcu biniş hızı +%8', 'Boarding rate +8%'),
  R('P3', 'Aktarma Planı', 'Integrated Timetable', 3, 45, 'Aktarma süresi -4 dk (en az 2)', 'Transfer time -4 min (minimum 2)'), R('P4', 'Hizmet Güvencesi', 'Service Assurance', 4, 65, 'Yolcunun algıladığı maliyet -1,0', 'Perceived trip cost -1.0'),
  R('P5', 'Temassız Bilet', 'Smart Ticket', 5, 88, 'Yolcu biniş hızı +%10', 'Boarding rate +10%'), R('P6', 'Hat Optimizasyonu', 'Network Quality', 6, 125, 'Yolcu treni km gideri -%8', 'Passenger train cost per km -8%'),
  R('F1', 'Yük Planı', 'Freight Planner', 1, 16, 'Karşılanmayan yük talebini alıcı bazında gösterir', 'Shows unserved freight need by receiver'), R('F2', 'Standart Palet', 'Standard Pallet', 2, 30, 'Kapalı vagon yükleme hızı +%8', 'Boxcar loading rate +8%'),
  R('F3', 'Terminal Ekipmanı', 'Terminal Gear', 3, 48, 'Yük terminali hızı +%8', 'Freight terminal rate +8%'), R('F4', 'Konteyner Ağı', 'Intermodal Hub', 4, 70, 'Aktarma elleçleme gideri -%10', 'Transfer handling cost -10%'),
  R('F5', 'Soğuk Zincir', 'Cold Chain', 5, 90, 'Soğuk ürün dayanımı 12 saatten 15 saate', 'Refrigerated goods last 15 h instead of 12 h'), R('F6', 'Akıllı Lojistik', 'Logistics Control', 6, 135, 'Yük treni km gideri -%8', 'Freight train cost per km -8%'),
  R('M1', 'Bakım Takvimi', 'Workshop Calendar', 1, 17, 'Tren aşınması -%5', 'Train wear -5%'), R('M2', 'Enerji Verimi', 'Efficient Operation', 2, 33, 'Hareket enerji gideri -%4', 'Running energy cost -4%'),
  R('M3', 'Yedek Parça', 'Spare Inventory', 3, 48, 'Bakım gideri -%6', 'Maintenance expense -6%'), R('M4', 'Depo Verimi', 'Workshop Flow', 4, 70, 'Servis süresi -%10', 'Service duration -10%'),
  R('M5', 'Yenileme', 'Renewal Program', 5, 100, 'Yenileme bedeli -%7', 'Overhaul price -7%'), R('M6', 'Yeşil Filo', 'Green Fleet', 6, 140, 'Elektrikli hareket gideri -%8', 'Electric running cost -8%'),
];
export const BRANCHES = { I: { tr: 'Altyapı', en: 'Infrastructure' }, P: { tr: 'Yolcu', en: 'Passenger' }, F: { tr: 'Yük', en: 'Freight' }, M: { tr: 'Filo ve bakım', en: 'Fleet and upkeep' } };
const K = (id, tr, en, kind, target, days, bonus, dep, ot, x = {}) => ({ id, tr, en, kind, target, days, bonus: bonus * 1000, dep: dep * 1000, ot, ...x });
export const CONTRACTS = [
  K('K01', 'İlk bağlantı', 'First connection', 'pax', 250, 7, 22, 2, 0), K('K02', 'İşe gidiş hattı', 'Commuter line', 'pax', 600, 14, 45, 5, 75, { svc: 'commuter' }),
  K('K03', 'Kampüs ağı', 'Campus network', 'pax', 400, 14, 35, 5, 0, { role: 'U', origins: 2 }), K('K04', 'Tatil servisi', 'Holiday service', 'pax', 500, 14, 45, 6, 80, { role: 'T' }),
  K('K05', 'Hasat taşımacılığı', 'Harvest haulage', 'fr', 300, 7, 24, 3, 0, { cargo: ['GR'], to: 'FOOD' }), K('K06', 'Gıda yardımı', 'Food supply', 'fr', 400, 14, 39, 5, 0, { cargo: ['FD'], to: 'city' }),
  K('K07', 'Çelik lojistiği', 'Steel logistics', 'fr', 600, 21, 70, 10, 0, { cargo: ['ST'], to: 'AUTO' }), K('K08', 'Liman transferi', 'Port transfer', 'fr', 700, 21, 76, 10, 0, { cargo: ['CT'], to: 'LOGI' }),
  K('K09', 'Soğuk zincir', 'Cold chain', 'fr', 300, 14, 65, 8, 0, { cargo: ['RF'], to: 'city', intact: 1 }), K('K10', 'Araç ihracatı', 'Vehicle export', 'fr', 450, 21, 80, 12, 0, { cargo: ['AU'], to: 'H' }),
  K('K11', 'Yeşil koridor', 'Green corridor', 'pax', 1200, 30, 110, 18, 0, { green: 70 }), K('K12', 'Ulusal ikmal', 'National supply', 'fr', 1200, 30, 140, 20, 0, { cargo: ['EN', 'EL', 'CE'], to: 'any', cross: 1 }),
];
const Ev = (id, tr, en, days, dtr, den, x) => ({ id, tr, en, days, dtr, den, ...x });
export const EVENTS = [
  Ev('E01', 'Hasat haftası', 'Harvest week', 7, 'Tahıl üretimi +%30, gıda talebi +%10. Yük kapasitesi ekleyin.', 'Grain output +30%, food demand +10%. Add freight capacity.', { season: 'autumn', out: { GR: 1.3 }, need: { FD: 1.1 } }),
  Ev('E02', 'Üniversite açılışı', 'University term start', 5, 'Üniversite kentlerinde yolcu +%35. Pik sefer ekleyin.', 'University city passengers +35%. Add peak trains.', { pax: { U: 1.35 }, months: [1, 8, 9] }),
  Ev('E03', 'Kıyı festivali', 'Coast festival', 4, 'Turizm yolcusu +%45. Ek kapasite gerekir.', 'Tourist passengers +45%. Extra capacity needed.', { pax: { T: 1.45 }, season: 'summer', regions: ['C02', 'C05', 'C06'] }),
  Ev('E04', 'Kış turizmi', 'Winter tourism', 6, 'Dağ bölgesinde turizm yolcusu +%40.', 'Tourist passengers +40% in the mountains.', { pax: { T: 1.4 }, season: 'winter', regions: ['C03'] }),
  Ev('E05', 'Liman yoğunluğu', 'Busy port', 5, 'Konteyner ithalatı +%30, terminal bekleme süresi +%15.', 'Container imports +30%, terminal dwell +15%.', { out: { CT: 1.3 }, dwell: 1.15, need1: 'PORT' }),
  Ev('E06', 'Enerji fiyatı artışı', 'Energy price rise', 7, 'Hareket gideri %20 artar.', 'Running costs rise by 20%.', { energy: 1.2, global: 1 }),
  Ev('E07', 'Enerji indirimi', 'Energy discount', 7, 'Hareket gideri %12 düşer.', 'Running costs fall by 12%.', { energy: 0.88, global: 1 }),
  Ev('E08', 'Yoğun yağmur', 'Heavy rain', 2, 'Açık hatlarda azami hız -%15.', 'Top speed on open track -15%.', { v: 0.85, wx: 'rain', not: ['C06'] }),
  Ev('E09', 'Dağ karı', 'Mountain snow', 3, 'Dağ hatlarında hız -%25, aşınma +%25. Tüneller etkilenmez.', 'Mountain track speed -25%, wear +25%. Tunnels are unaffected.', { v: 0.75, wear: 1.25, wx: 'snow', season: 'winter', regions: ['C03'] }),
  Ev('E10', 'Sıcak hava', 'Heat wave', 3, 'Güneş Koridoru: aşınma +%20.', 'Sun Corridor: wear +20%.', { wear: 1.2, wx: 'heat', regions: ['C06'], season: 'summer' }),
  Ev('E11', 'İnşaat yatırımı', 'Construction boom', 10, 'Yapı malzemesi ve agrega talebi +%35.', 'Construction material and aggregate demand +35%.', { need: { CE: 1.35, AG: 1.35 } }),
  Ev('E12', 'Otomotiv siparişi', 'Automotive orders', 8, 'Otomobil talebi +%25.', 'Automobile demand +25%.', { need: { AU: 1.25 } }),
  Ev('E13', 'Elektronik fuarı', 'Electronics fair', 4, 'Elektronik talebi +%30, üniversite yolcusu +%10.', 'Electronics demand +30%, university passengers +10%.', { need: { EL: 1.3 }, pax: { U: 1.1 } }),
  Ev('E14', 'Bakım hibesi', 'Maintenance grant', 7, 'İlk depo servisinde %15 indirim.', 'First depot service is 15% cheaper.', { grant: 1, global: 1 }),
  Ev('E15', 'Hafta sonu gezisi', 'Weekend trips', 2, 'Turizm yolcusu +%25.', 'Tourist passengers +25%.', { pax: { T: 1.25 }, weekend: 1 }),
  Ev('E16', 'Ekonomik yavaşlama', 'Economic slowdown', 10, 'Tüketim ürünü ve otomobil talebi -%20.', 'Consumer goods and automobile demand -20%.', { need: { CG: 0.8, AU: 0.8 }, global: 1 }),
];
export const RIVALS = [
  { id: 'atlas', name: 'Atlas Regional', c1: '#24407c', c2: '#e8b93c', crest: 1, tr: 'Düşük fiyatlı, sık bölgesel hatlar', en: 'Low-price, frequent regional lines', kind: 'regional', price: 88 },
  { id: 'verdant', name: 'Verdant Cargo', c1: '#2f7a48', c2: '#efe3c2', crest: 2, tr: 'Üretim zinciri ve düşük maliyet', en: 'Production chains at low cost', kind: 'freight', price: 92 },
  { id: 'meridian', name: 'Meridian Express', c1: '#a92f38', c2: '#c9d2da', crest: 3, tr: 'Yüksek kaliteli yolcu hizmeti', en: 'Premium passenger service', kind: 'premium', price: 112 },
  { id: 'harbor', name: 'HarborLink', c1: '#1f8f95', c2: '#26323d', crest: 4, tr: 'Liman ve intermodal taşımacılık', en: 'Port and intermodal traffic', kind: 'port', price: 100 },
];
export const LIVERIES = [['#c4472f', '#f1e4c8'], ['#2b5fa8', '#f3f0e6'], ['#2c8a5b', '#f2d36b'], ['#e09a2b', '#2b3442'], ['#6b3f8f', '#e8dff0'], ['#1f7f8c', '#f4c95d'], ['#a3283f', '#d7dde3'], ['#3a4656', '#f08a3c'], ['#d9d4c3', '#b8352b'], ['#4b7a2e', '#f5efdc'], ['#24407c', '#f07f7f'], ['#59463a', '#e6b860']];
export const DIFF = {
  easy: { tr: 'Kolay', en: 'Easy', cash: 3000000, infra: 0.85, rev: 1.1, fix: 0.9 }, normal: { tr: 'Normal', en: 'Normal', cash: 2400000, infra: 1, rev: 1, fix: 1 },
  hard: { tr: 'Zor', en: 'Hard', cash: 1850000, infra: 1.1, rev: 0.95, fix: 1.15 },
};
export const LOANS = [
  { id: 'L1', tr: 'İşletme kredisi', en: 'Operating loan', sum: 250000, months: 12, rate: 7, lic: 1 }, { id: 'L2', tr: 'Büyüme kredisi', en: 'Growth loan', sum: 750000, months: 24, rate: 9, lic: 3 },
  { id: 'L3', tr: 'Altyapı kredisi', en: 'Infrastructure loan', sum: 1500000, months: 36, rate: 10, lic: 4 }, { id: 'LR', tr: 'Kurtarma kredisi', en: 'Rescue loan', sum: 200000, months: 18, rate: 14, lic: 1, rescue: 1 },
];
const A = (id, tr, en, dtr, den, goal) => ({ id, tr, en, dtr, den, goal });
export const ACHIEVEMENTS = [
  A('A01', 'İlk Ray', 'First Rail', '10 km ray inşa et', 'Build 10 km of track', 10), A('A02', 'İlk Yolculuk', 'First Journey', '100 yolcu ulaştır', 'Deliver 100 passengers', 100),
  A('A03', 'İlk Sevkiyat', 'First Freight', '100 ton yük teslim et', 'Deliver 100 tonnes', 100), A('A04', 'Şirket Kuruldu', 'Incorporated', '7 günde kârlı 3 aktif hat', '3 active routes profitable over 7 days', 3),
  A('A05', 'Geçiş Noktası', 'Passing Point', 'İki karşıt tren bir geçiş cebinde geçsin', 'Two opposing trains pass at a siding', 1), A('A06', 'Çift Hat', 'Double Track', '20 km çift hat', '20 km of double track', 20),
  A('A07', 'Elektrik Çağı', 'Electrified', '30 km elektrikli hat ve bir elektrikli teslimat', '30 km of wire and an electric delivery', 30), A('A08', 'Köprücü', 'Bridgemaker', 'Gelir getiren tren köprüden geçsin', 'A revenue train crosses a bridge', 1),
  A('A09', 'Dağların Altında', 'Beneath the Mountains', 'Tünelden 100 ton taşı', 'Carry 100 tonnes through a tunnel', 100), A('A10', 'Hızlı Koridor', 'Fast Corridor', '1.000 hızlı tren yolcusu', '1,000 high-speed passengers', 1000),
  A('A11', 'Banliyö Ustası', 'Commuter Master', '5.000 banliyö yolcusu', '5,000 commuter passengers', 5000), A('A12', 'Bölgesel Ağ', 'Regional Network', '10.000 bölgesel yolcu', '10,000 regional passengers', 10000),
  A('A13', 'Büyük Talep', 'Big Demand', '50.000 yolcu', '50,000 passengers', 50000), A('A14', 'Yük Gücü', 'Freight Power', '10.000 ton yük', '10,000 tonnes of freight', 10000),
  A('A15', 'Hasat', 'Harvest', '2.000 ton tahıl', '2,000 tonnes of grain', 2000), A('A16', 'Çelik Zincir', 'Steel Chain', '2.000 ton çelik', '2,000 tonnes of steel', 2000),
  A('A17', 'Liman Bağlantısı', 'Port Link', '2.500 ton konteyner', '2,500 tonnes of containers', 2500), A('A18', 'Soğuk Zincir', 'Cold Chain', '1.000 ton bozulmamış soğuk ürün', '1,000 tonnes of intact refrigerated goods', 1000),
  A('A19', 'Tekerlekler', 'Wheels', '1.000 ton otomobil', '1,000 tonnes of automobiles', 1000), A('A20', 'Her Tür', 'Every Cargo', '16 yükün her birinden 100 ton', '100 tonnes of each of the 16 cargoes', 16),
  A('A21', 'Büyüyen Kasaba', 'Growing Town', 'Hizmet verdiğin bir şehir 3. aşamaya ulaşsın', 'A city you serve reaches stage 3', 3), A('A22', 'Metropol', 'Metropolis', 'Hizmet verdiğin bir şehir 5. aşamaya ulaşsın', 'A city you serve reaches stage 5', 5),
  A('A23', 'Dakik', 'Punctual', 'Son 30 günde en az 100 seferde %90 dakiklik', '90% on time over at least 100 trips in 30 days', 90), A('A24', 'Güvenilir', 'Reliable', '10 sözleşme tamamla', 'Complete 10 contracts', 10),
  A('A25', 'Belediye Ortağı', 'Municipal Partner', '5 yolcu sözleşmesi tamamla', 'Complete 5 passenger contracts', 5), A('A26', 'Sanayi Ortağı', 'Industry Partner', '5 yük sözleşmesi tamamla', 'Complete 5 freight contracts', 5),
  A('A27', 'Yeşil Enerji', 'Green Energy', '10.000 elektrikli yolcu-km', '10,000 electric passenger-km', 10000), A('A28', 'Filo', 'Fleet', '12 aktif tren, hiçbirinin durumu 45 altında değil', '12 active trains, none below condition 45', 12),
  A('A29', 'Bakım Ustası', 'Maintainer', '20 ağır bakım veya yenileme', '20 heavy services or overhauls', 20), A('A30', 'Kâr Ayı', 'Profitable Month', '30 günlük faaliyet kârı pozitif', 'Positive operating profit over 30 days', 1),
  A('A31', 'Borçsuz', 'Debt Free', 'En az 250.000 R$ anapara öde ve borçsuz kal', 'Repay at least R$250,000 principal and hold no debt', 250000), A('A32', 'Modernizasyon', 'Modernized', '12 uzmanlık düğümü', '12 research nodes', 12),
  A('A33', 'Şirket Standartları', 'Excellence', '24 uzmanlık düğümünün tamamı', 'All 24 research nodes', 24), A('A34', 'Kıyı Lisansı', 'Coast License', 'İkinci bölgeyi aç', 'Unlock a second region', 2),
  A('A35', 'Ülke Hattı', 'Countrywide', 'L6 lisansına ulaş', 'Reach license L6', 6), A('A36', 'Şehirleri Birleştir', 'All Cities', '36 şehrin tamamına hizmet ver', 'Serve all 36 cities', 36),
  A('A37', 'Senaryo Uzmanı', 'Scenario Expert', '6 senaryoda bronz', 'Bronze in 6 scenarios', 6), A('A38', 'Altın Hat', 'Gold Rail', '6 senaryoda altın', 'Gold in 6 scenarios', 6),
  A('A39', 'Tam Koleksiyon', 'Completionist', '12 senaryoda altın', 'Gold in all 12 scenarios', 12), A('A40', 'Frontier Rail', 'Frontier Rail', 'L6, 36 şehir, 24 saha, 300+ seferde %90 dakiklik ve kârlı 30 gün', 'L6, 36 cities, 24 sites, 90% on time over 300+ trips and a profitable 30 days', 5),
];
export const cityById = Object.fromEntries(CITIES.map(c => [c.id, c]));
export const facById = Object.fromEntries(FACILITIES.map(c => [c.id, c]));
export const siteById = { ...cityById, ...facById };
export const regById = Object.fromEntries(REGIONS.map(c => [c.id, c]));
export const resById = Object.fromEntries(RESEARCH.map(c => [c.id, c]));
export const conById = Object.fromEntries(CONTRACTS.map(c => [c.id, c]));
export const evById = Object.fromEntries(EVENTS.map(c => [c.id, c]));
export const LANG = { cur: 'tr' };
export const nm = o => (o ? o[LANG.cur] || o.name || '' : '');
export const ds = o => (o ? o['d' + LANG.cur] || '' : '');
export const cargoOfWagon = c => CARGO[c].w;
// Balance overrides on top of the GDD start values. Reasons and measurements: docs/BALANCE_REPORT.md
export const BAL = { pax: 2.4, run: 0.7, freight: 2.4, handling: 350, localRoad: 0.75, svcKm: 10000, vol: 2.5, grow: 2 };
for (const t of [CITY_USE, ...Object.values(ROLE_USE), ...Object.values(RECIPES).flatMap(r => [r.in, r.out, r.exp || {}])]) for (const g in t) t[g] *= BAL.vol; // GDD tonnage per day times the volume scale
