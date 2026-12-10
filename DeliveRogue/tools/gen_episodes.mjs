// tools/gen_episodes.mjs — deterministic data generator for Episodes 2–10 (Phases 06–08). Run: node tools/gen_episodes.mjs
// Inputs: reference/manifests/gdevelop_chapter_manifest.json (BRG / SUS source manifests from DR2(21).json),
// canonical rosters (src/data/enemies_ext.js), segment library (src/data/segments.js).
// Output: src/data/chapters_ext.js — explicit, reviewable chapter data (layouts written out, no runtime generation).
//
// Source mapping (stated in every chapter's `source` field):
//   BRG / SUS — title, chapterType and packageType, multi-drop delivery count, checkpoint presence and coin reward come
//               from the GDevelop manifest. STANDARD_ORDER manifest chapters receive the master-prompt package themes
//               (BRG XL / Fizzy, SUS VIP). The manifest timer is kept as `sourceTimer` only: GDevelop maps were wave
//               arenas of a different length, so the timer is recomputed from the real route length here.
//               Manifest enemy names (PattyPunk, RushRider, SushiScout, RiceRunner) are not canonical; the canonical
//               roster from DeliveRogue_Enemy_Listesi.json is used instead.
//   DON       — no source manifest exists: every DON chapter is NEW DESIGN (labelled `new_design`).
//   DES / PIZ / VEG (Phase 07), FSH / KUM / TAC (Phase 08) — no source manifest exists either: NEW DESIGN plans below (master-prompt chapter type
//               pattern §12 + package themes DES Frozen/Fragile, PIZ XL/Hot, VEG Lightweight/Premium,
//               FSH Frozen/VIP, KUM Heavy/Reinforced, TAC Premium/Mystery).
import fs from 'node:fs';
import { MapBuilder } from '../src/systems/MapBuilder.js';
import { ENEMY_EXT } from '../src/data/enemies_ext.js';
import { RNG, hashStr } from '../src/core/util.js';

const manifest = JSON.parse(fs.readFileSync(new URL('../reference/manifests/gdevelop_chapter_manifest.json', import.meta.url)));
const LADDER = [6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 30];
const EP_OFF = { BRG: 1, SUS: 2, DON: 3, DES: 4, PIZ: 5, VEG: 6, FSH: 7, KUM: 8, TAC: 9 }, EP_IDX = { BRG: 1, SUS: 2, DON: 3, DES: 4, PIZ: 5, VEG: 6, FSH: 7, KUM: 8, TAC: 9 };
const MIDS = [6, 7, 9, 9, 11, 11, 10, 10, 13, 12, 12, 13]; // mid segments per chapter (Coffee-like growth)
const DIFF = [1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];
const COF_STEAM = [[2.2, 0.8, 1.0], [2.2, 0.8, 1.0], [2.6, 0.8, 1.0], [2.0, 0.75, 1.1], [1.9, 0.7, 1.1], [1.8, 0.7, 1.1], [1.7, 0.7, 1.1], [1.7, 0.7, 1.1], [1.4, 0.7, 1.1], [1.6, 0.7, 1.1], [1.5, 0.7, 1.1], [1.4, 0.7, 1.15]];
const DISTRICT_SEGS = { BRG: ['FRYER_LINE', 'DRIVE_THRU', 'SAUCE_LANE', 'GRILL_HALL'], SUS: ['CONVEYOR', 'WET_FLOOR', 'KNIFE_RAIL', 'BAMBOO'], DON: ['SPIT_ROW', 'OIL_LANE', 'GRILL_PIT', 'BAZAAR'],
  DES: ['CAKE_COUNTER', 'CARAMEL_FLOW', 'DISPLAY_CASE', 'PROOF_ROOM'], PIZ: ['OVEN_ROW', 'CHEESE_LANE', 'DOUGH_TABLES', 'LOADING_BAY'], VEG: ['GREENHOUSE', 'MUD_BEDS', 'SPRINKLERS', 'COMPOST'],
  FSH: ['FISH_MARKET', 'DOCK_PLANKS', 'TANK_ROW', 'FRYER_DECK'], KUM: ['POTATO_BUNKER', 'BUTTER_LANE', 'TRENCH', 'MESS_HALL'], TAC: ['SALSA_RIVER', 'CANTINA', 'CACTUS_GARDEN', 'FOOD_TRUCKS'] };
const SHARED_COMBAT = ['HALL', 'ZIG', 'ZIG2', 'NARROW', 'STORAGE', 'REGISTER', 'BAR', 'GRATES', 'CARTS', 'SPILL', 'STEAM1', 'STEAM2', 'TUNNEL', 'TUNNEL2', 'MUGS', 'PIPES'];
const HAZARD_SEGS = { BRG: ['FRYER_LINE', 'SAUCE_LANE', 'STEAM2', 'GRATES'], SUS: ['WET_FLOOR', 'KNIFE_RAIL', 'SPILL_WIDE', 'TUNNEL'], DON: ['SPIT_ROW', 'OIL_LANE', 'GRILL_PIT', 'STEAM1'],
  DES: ['CARAMEL_FLOW', 'PROOF_ROOM', 'SPILL', 'STEAM2'], PIZ: ['OVEN_ROW', 'CHEESE_LANE', 'GRATES', 'STEAM1'], VEG: ['MUD_BEDS', 'SPRINKLERS', 'COMPOST', 'SPILL_WIDE'],
  FSH: ['FISH_MARKET', 'FRYER_DECK', 'SPILL', 'STEAM2'], KUM: ['BUTTER_LANE', 'TRENCH', 'GRATES', 'STEAM1'], TAC: ['SALSA_RIVER', 'FOOD_TRUCKS', 'SPILL_WIDE', 'STEAM2'] };
const FILLERS = ['SAFE', 'SERP', 'SERP2', 'KITCHEN', 'QUEUE', 'HALL_EASY'];
const THEME_PKG = { BRG: { 4: 'XL_ORDER', 7: 'FIZZY_ORDER', 10: 'XL_ORDER' }, SUS: { 4: 'VIP_ORDER', 7: 'VIP_ORDER', 10: 'VIP_ORDER' } };
const DON_PLAN = [
  ['İlk Dürüm', 'STANDARD', 'STANDARD_ORDER'], ['Közde Yol', 'STANDARD', 'STANDARD_ORDER'], ['Ayran Akşamı', 'RUSH_DELIVERY', 'HOT_ORDER'], ['Lahmacun Yağmuru', 'FRAGILE_RUN', 'FRAGILE_ORDER'],
  ['Soğan Sisi', 'HAZARD_CORRIDOR', 'HEAVY_PACKAGE'], ['Şiş Hattı', 'STANDARD', 'HOT_ORDER'], ['Usta Geliyor', 'MULTI_DROP_ROUTE', 'STANDARD_ORDER'], ['Sarımsak Gecesi', 'RUSH_DELIVERY', 'HEAVY_PACKAGE'],
  ['Acı Pul Biber', 'HAZARD_CORRIDOR', 'HOT_ORDER'], ['Baharat Vergisi', 'FRAGILE_RUN', 'FRAGILE_ORDER'], ['Gece Siparişi', 'MULTI_DROP_ROUTE', 'HEAVY_PACKAGE'], ['Döner Hortumu', 'FINAL_RUSH', 'STANDARD_ORDER'],
];
const DON_COINS = [190, 205, 220, 235, 250, 265, 280, 295, 310, 325, 340, 370];
// Phase 07 plans (NEW DESIGN): [title, chapterType, packageType] — type pattern C1–2 STANDARD, C3 RUSH, C4 FRAGILE,
// C5 HAZARD, C6 STANDARD, C7 MULTI, C8 RUSH, C9 HAZARD, C10 FRAGILE, C11 MULTI, C12 FINAL_RUSH (finals: no Hot/Frozen/Fizzy/Mystery/VIP).
const NEW_PLANS = {
  DES: [['İlk Kurabiye', 'STANDARD', 'STANDARD_ORDER'], ['Pudra Şekeri', 'STANDARD', 'FROZEN_ORDER'], ['Dondurma Koşusu', 'RUSH_DELIVERY', 'FROZEN_ORDER'], ['Kat Kat Pasta', 'FRAGILE_RUN', 'FRAGILE_ORDER'],
    ['Karamel Bataklığı', 'HAZARD_CORRIDOR', 'STANDARD_ORDER'], ['Vitrin Gecesi', 'STANDARD', 'FRAGILE_ORDER'], ['Doğum Günü Turu', 'MULTI_DROP_ROUTE', 'FROZEN_ORDER'], ['Erime Noktası', 'RUSH_DELIVERY', 'FROZEN_ORDER'],
    ['Şeker Fırtınası', 'HAZARD_CORRIDOR', 'FRAGILE_ORDER'], ['Düğün Pastası', 'FRAGILE_RUN', 'FRAGILE_ORDER'], ['Tatlı Kervanı', 'MULTI_DROP_ROUTE', 'FRAGILE_ORDER'], ['Kraliçenin Sofrası', 'FINAL_RUSH', 'FRAGILE_ORDER']],
  PIZ: [['İlk Dilim', 'STANDARD', 'STANDARD_ORDER'], ['Taş Fırın', 'STANDARD', 'HOT_ORDER'], ['Sıcak Sıcak', 'RUSH_DELIVERY', 'HOT_ORDER'], ['Aile Boyu', 'FRAGILE_RUN', 'XL_ORDER'],
    ['Erimiş Peynir', 'HAZARD_CORRIDOR', 'HOT_ORDER'], ['Hamur Atölyesi', 'STANDARD', 'XL_ORDER'], ['Maç Gecesi', 'MULTI_DROP_ROUTE', 'HOT_ORDER'], ['Otuz Dakika', 'RUSH_DELIVERY', 'HOT_ORDER'],
    ['Fırın Ağzı', 'HAZARD_CORRIDOR', 'XL_ORDER'], ['Parti Kutusu', 'FRAGILE_RUN', 'XL_ORDER'], ['Gece Vardiyası', 'MULTI_DROP_ROUTE', 'HOT_ORDER'], ['Yanardağ Pizzası', 'FINAL_RUSH', 'XL_ORDER']],
  VEG: [['İlk Filiz', 'STANDARD', 'STANDARD_ORDER'], ['Taze Yeşillik', 'STANDARD', 'LIGHTWEIGHT_ORDER'], ['Detoks Koşusu', 'RUSH_DELIVERY', 'LIGHTWEIGHT_ORDER'], ['Cam Kavanoz', 'FRAGILE_RUN', 'PREMIUM_ORDER'],
    ['Çamurlu Tarla', 'HAZARD_CORRIDOR', 'LIGHTWEIGHT_ORDER'], ['Organik Pazar', 'STANDARD', 'PREMIUM_ORDER'], ['Bahçe Turu', 'MULTI_DROP_ROUTE', 'LIGHTWEIGHT_ORDER'], ['Yeşil Dalga', 'RUSH_DELIVERY', 'PREMIUM_ORDER'],
    ['Sera Sisi', 'HAZARD_CORRIDOR', 'PREMIUM_ORDER'], ['Kombucha Şişesi', 'FRAGILE_RUN', 'PREMIUM_ORDER'], ['Hasat Günü', 'MULTI_DROP_ROUTE', 'LIGHTWEIGHT_ORDER'], ['Hidra Serası', 'FINAL_RUSH', 'PREMIUM_ORDER']],
  // Phase 08 plans (NEW DESIGN)
  // FSH C11: VIP (not Frozen) — 3-drop route too long for the melt timer (same fix as DES C11)
  FSH: [['İlk Ağ', 'STANDARD', 'STANDARD_ORDER'], ['Buzlu Tezgâh', 'STANDARD', 'FROZEN_ORDER'], ['Taze Balık Koşusu', 'RUSH_DELIVERY', 'FROZEN_ORDER'], ['Kaptan Masası', 'FRAGILE_RUN', 'VIP_ORDER'],
    ['Buz Pisti', 'HAZARD_CORRIDOR', 'FROZEN_ORDER'], ['Liman Akşamı', 'STANDARD', 'VIP_ORDER'], ['Balıkçı Turu', 'MULTI_DROP_ROUTE', 'FROZEN_ORDER'], ['Fırtına Öncesi', 'RUSH_DELIVERY', 'VIP_ORDER'],
    ['Kaynar Kazan', 'HAZARD_CORRIDOR', 'FROZEN_ORDER'], ['Amiral Sofrası', 'FRAGILE_RUN', 'VIP_ORDER'], ['Gece Avı', 'MULTI_DROP_ROUTE', 'VIP_ORDER'], ['Leviathan\'ın İni', 'FINAL_RUSH', 'STANDARD_ORDER']],
  KUM: [['Talim Günü', 'STANDARD', 'STANDARD_ORDER'], ['Patates Çuvalı', 'STANDARD', 'HEAVY_PACKAGE'], ['Seferberlik', 'RUSH_DELIVERY', 'REINFORCED_ORDER'], ['Hassas Kargo', 'FRAGILE_RUN', 'REINFORCED_ORDER'],
    ['Tereyağı Cephesi', 'HAZARD_CORRIDOR', 'HEAVY_PACKAGE'], ['Karargâh', 'STANDARD', 'REINFORCED_ORDER'], ['İkmal Hattı', 'MULTI_DROP_ROUTE', 'HEAVY_PACKAGE'], ['Hücum Emri', 'RUSH_DELIVERY', 'REINFORCED_ORDER'],
    ['Siper Hattı', 'HAZARD_CORRIDOR', 'HEAVY_PACKAGE'], ['Zırhlı Konvoy', 'FRAGILE_RUN', 'REINFORCED_ORDER'], ['Takviye Birlikleri', 'MULTI_DROP_ROUTE', 'HEAVY_PACKAGE'], ['Generalin Kalesi', 'FINAL_RUSH', 'REINFORCED_ORDER']],
  TAC: [['İlk Taco', 'STANDARD', 'STANDARD_ORDER'], ['Sürpriz Paket', 'STANDARD', 'MYSTERY_ORDER'], ['Acı Sos Koşusu', 'RUSH_DELIVERY', 'PREMIUM_ORDER'], ['Nachos Kulesi', 'FRAGILE_RUN', 'PREMIUM_ORDER'],
    ['Salsa Nehri', 'HAZARD_CORRIDOR', 'MYSTERY_ORDER'], ['Kantina Gecesi', 'STANDARD', 'PREMIUM_ORDER'], ['Fiesta Turu', 'MULTI_DROP_ROUTE', 'MYSTERY_ORDER'], ['Jalapeno Ekspres', 'RUSH_DELIVERY', 'PREMIUM_ORDER'],
    ['Kaktüs Çölü', 'HAZARD_CORRIDOR', 'MYSTERY_ORDER'], ['Piñata Teslimatı', 'FRAGILE_RUN', 'PREMIUM_ORDER'], ['Gece Pazarı', 'MULTI_DROP_ROUTE', 'MYSTERY_ORDER'], ['Tornado\'nun Gözü', 'FINAL_RUSH', 'PREMIUM_ORDER']],
};
const NEW_COINS = { DES: 400, PIZ: 450, VEG: 500, FSH: 550, KUM: 600, TAC: 650 }; // base coin of C01; +15 per chapter, final +30 (continues the DON ladder)
const BOSS_OF = { BRG: 'BRG_B_MegaboyburgerTitan', SUS: 'SUS_B_AsabiOniRoll', DON: 'DON_B_DonerTornadoTitan', DES: 'DES_B_GateauQueen', PIZ: 'PIZ_B_StardoughVolcano', VEG: 'VEG_B_GreenhouseHydra', FSH: 'FSH_B_LeviathanFishFryer', KUM: 'KUM_B_KumpirGeneralIronSpud', TAC: 'TAC_B_TornadoOverlord' };

function chapter(ep, n) {
  const key = `${ep}_C${String(n).padStart(2, '0')}`, m = manifest[key], rng = RNG(hashStr('gen:' + key));
  const pick = arr => arr[Math.floor(rng.next() * arr.length)];
  let name, type, pkg, coins, source, sourceTimer = null, sourceDeliveries = null, cp, drops;
  if (m) {
    name = m.title; type = m.type; pkg = m.pkg; coins = m.coin; source = 'gdevelop_manifest'; sourceTimer = m.timer; sourceDeliveries = m.deliveries;
    if (pkg === 'STANDARD_ORDER' && THEME_PKG[ep] && THEME_PKG[ep][n]) pkg = THEME_PKG[ep][n];
    cp = n >= 4 && m.checkpoints >= 2; drops = type === 'MULTI_DROP_ROUTE' ? Math.min(3, Math.max(2, m.deliveries - 1)) : 1;
  } else {
    if (ep === 'DON') { [name, type, pkg] = DON_PLAN[n - 1]; coins = DON_COINS[n - 1]; }
    else { [name, type, pkg] = NEW_PLANS[ep][n - 1]; coins = NEW_COINS[ep] + 15 * (n - 1) + (n === 12 ? 30 : 0); }
    source = 'new_design'; cp = n >= 4; drops = type === 'MULTI_DROP_ROUTE' ? (n >= 11 ? 3 : 2) : 1;
  }
  const total = LADDER[n - 1] + EP_OFF[ep];
  const roster = ENEMY_EXT.filter(e => e.id.startsWith(ep + '_'));
  const avail = roster.filter(e => e.intro <= n), intro = roster.filter(e => e.intro === n).map(e => e.short);
  const normals = avail.filter(e => e.role === 'Normal'), elites = avail.filter(e => e.role === 'Elite');
  const nElite = n >= 12 ? 2 : n >= 10 ? Math.min(2, elites.length) : n >= 7 ? 1 : 0;
  // enemy list: intro enemies first (≥2 normals / 1 elite), then weighted toward recent introductions
  const list = [];
  intro.forEach(sh => { const e = roster.find(x => x.short === sh); if (e.role === 'Elite') { if (list.filter(x => x.role === 'Elite').length < nElite) list.push(e); } else list.push(e, e); });
  while (list.filter(x => x.role === 'Elite').length < nElite) list.push(elites[list.filter(x => x.role === 'Elite').length % elites.length]);
  while (list.length < total) { const w = normals.map(e => 1 + e.intro / 3); let t = rng.next() * w.reduce((a, b) => a + b, 0); let k = 0; for (; k < w.length - 1; k++) { t -= w[k]; if (t <= 0) break; } list.push(normals[k]); }
  list.length = total;
  // segments
  const mids = MIDS[n - 1] + EP_IDX[ep] % 2, hazardHeavy = type === 'HAZARD_CORRIDOR';
  const combatCount = Math.max(3, Math.round(total / 3.3)), fillerCount = Math.max(1, mids - combatCount);
  const combatPool = [...DISTRICT_SEGS[ep], ...DISTRICT_SEGS[ep], ...(hazardHeavy ? HAZARD_SEGS[ep] : []), ...SHARED_COMBAT];
  const combat = [];
  const eliteSegs = ['ARENA', 'JUGGER', 'GRILL_HALL'];
  for (let i = 0; i < combatCount; i++) combat.push(pick(combatPool));
  if (hazardHeavy && NEW_PLANS[ep] && !combat.includes(HAZARD_SEGS[ep][0])) combat[0] = HAZARD_SEGS[ep][0]; // Phase 07: hazard chapters always show the district's own floor hazard
  if (nElite) { combat[Math.floor(combatCount * 0.45)] = pick(eliteSegs); if (nElite > 1) combat[combatCount - 1] = 'ARENA'; }
  if (n >= 8 && n % 3 !== 0) combat[Math.floor(combatCount / 2)] = pick(['SPLIT_A', 'SPLIT_B']);
  if (hazardHeavy && ['FSH', 'KUM', 'TAC'].includes(ep) && !combat.includes(HAZARD_SEGS[ep][0])) { // Phase 08: keep the own hazard after elite / split overrides
    const i = combat.findIndex(k => !['ARENA', 'JUGGER', 'GRILL_HALL', 'SPLIT_A', 'SPLIT_B'].includes(k)); combat[i] = HAZARD_SEGS[ep][0];
  }
  // distribute enemies: elites into E-slot segments, normals round robin weighted by slot count
  const segE = combat.map(() => []);
  const eliteIdx = combat.map((s, i) => eliteSegs.includes(s) ? i : -1).filter(i => i >= 0);
  list.filter(e => e.role === 'Elite').forEach((e, i) => segE[eliteIdx[i % Math.max(1, eliteIdx.length)] ?? i % combat.length].push(e.short));
  list.filter(e => e.role !== 'Elite').forEach((e, i) => segE[i % combat.length].push(e.short));
  // build top -> bottom
  const body = [];
  for (let i = 0; i < combat.length; i++) { body.push([combat[i], segE[i].join(' ')]); if (i < fillerCount) body.push([FILLERS[(i + n) % FILLERS.length], '']); }
  if (n >= 5 && n % 2 === 1) body.splice(Math.floor(body.length * 0.6), 0, ['SAFE_HEAL', '']);
  if (cp) body.splice(Math.floor(body.length * 0.5), 0, ['CHECK', '']);
  for (let d = 1; d < drops; d++) body.splice(Math.floor(body.length * d / drops), 0, ['CUSTOMER', '']);
  const top = n === 12 ? [['END_FINAL', ''], ['BOSS_ARENA', ''], ['BOSS_PREP', '']] : [[n % 2 ? 'END_DROP' : 'END_NARROW', '']];
  const layout = [...top, ...body, ['START', '']];
  // steam cadence: Coffee curve, slightly faster in later restaurants
  const [idle, warn, active] = COF_STEAM[n - 1]; const steam = { idle: +(idle * (1 - 0.04 * EP_IDX[ep])).toFixed(2), warn, active };
  const ch = { n: EP_IDX[ep] * 12 + n, local: n, ep, id: key, name, pkg, type, timer: 0, enemies: total, picks: n <= 3 ? 1 : 2, cp, coins, diff: DIFF[n - 1], intro, steam, tut: [], layout, source, sourceTimer, sourceDeliveries };
  if (n === 12) ch.boss = BOSS_OF[ep];
  // timer from the real route (canonical layout): delivery path + combat allowance; rush chapters tighter
  const w = MapBuilder.build(Object.assign({}, ch, { mastery: [] }));
  const v = MapBuilder.validateWorld(w); if (!v.ok) throw new Error(key + ' invalid: ' + v.errors.join(','));
  const k = type === 'RUSH_DELIVERY' ? 0.38 : 0.46;
  ch.timer = Math.max(60, Math.round((w.pathLen * k + combatCount * 2.5 + 20) / 5) * 5);
  // mastery: three chapter-specific goals compatible with its content
  const ms = [{ k: 'kills', n: Math.round(total * 0.45) }];
  if (nElite) ms.push({ k: 'elite', n: nElite }); else ms.push({ k: 'fullHp' });
  if (layout.some(([s]) => s.startsWith('SPLIT'))) ms.push({ k: 'risky' });
  else if (hazardHeavy || w.jets.length + w.grates.length > 4) ms.push({ k: 'noSteam' });
  else if (type === 'FRAGILE_RUN') ms.push({ k: 'noImpact' });
  else if (w.heals.length) ms.push({ k: 'noHeal' });
  else ms.push({ k: 'pkg90' });
  if (ms.length < 3) ms.push({ k: 'fast', f: 0.6 });
  ch.mastery = ms.slice(0, 3);
  return ch;
}

const out = [];
for (const ep of ['BRG', 'SUS', 'DON', 'DES', 'PIZ', 'VEG', 'FSH', 'KUM', 'TAC']) for (let n = 1; n <= 12; n++) out.push(chapter(ep, n));
const header = `// data/chapters_ext.js — GENERATED by tools/gen_episodes.mjs (do not hand-edit; re-run the generator).
// Episodes 2–7: MegaBoyBurger (BRG), Asabi Sushi (SUS), Dönerse Senindir (DON) — Phase 06; Çok Şeker Patisserie (DES),
// Ekşimaya (PIZ), Fazla Yeşil (VEG) — Phase 07; Dümen Restoran (FSH), Kumpir Komutanlığı (KUM), Taco Tornado (TAC) — Phase 08.
// 108 chapters.
// source: 'gdevelop_manifest' = title / type / package / drops / checkpoint / coins from the GDevelop manifest (BRG, SUS);
//         'new_design'        = no source manifest existed (all DON / DES / PIZ / VEG / FSH / KUM / TAC chapters). sourceTimer / sourceDeliveries keep the
//                               original manifest values for traceability (timers are recomputed from the real route).
`;
const text = header + 'export const CHAPTERS_EXT = ' + JSON.stringify(out, null, 1).replace(/\n\s+(?=[\]"\d-])/g, ' ').replace(/\[ /g, '[') + ';\n';
const target = new URL('../src/data/chapters_ext.js', import.meta.url);
if (process.argv.includes('--check')) { const same = fs.readFileSync(target, 'utf8') === text; console.log(same ? 'chapters_ext.js is up to date (deterministic)' : 'chapters_ext.js differs from generator output'); process.exit(same ? 0 : 1); }
fs.writeFileSync(target, text);
console.log(out.map(c => `${c.id} ${c.name.padEnd(20)} ${c.type.padEnd(17)} ${c.pkg.padEnd(16)} t=${c.timer}(src ${c.sourceTimer}) e=${c.enemies} cp=${c.cp} segs=${c.layout.length} ${c.source}`).join('\n'));
