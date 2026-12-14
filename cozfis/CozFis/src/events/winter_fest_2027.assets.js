'use strict';
/* =====================================================================
   Winter Fest 2027 — PLACEHOLDER görsel kayıt defteri (WF27_ASSETS)
   Bütün etkinlik görselleri mevcut PB (piksel tamponu) mimarisiyle, küçük ve ayrı prosedürel fonksiyonlarla çizilir.
   Nihai görseller (Astra 6.3) geldiğinde: aynı Asset ID ile PNG eklenir ve ilgili "draw" fonksiyonu PNG'yi döndürecek
   şekilde değiştirilir — oyun mantığı, etkileşim alanları ve kimlikler değişmez. Liste: assets/events/winter_fest_2027/asset_manifest.json
   Kayıt alanları: id · category · screens · size [w,h] · draw (PB döndüren fonksiyon) · status ('placeholder')
   ===================================================================== */
const WF27_ASSETS = (() => {
  const REG = {};
  const C = {   // ortak etkinlik paleti
    night: '#14213d', night2: '#22345c', snow: '#eef6ff', snow2: '#c9dcef', ice: '#9fd8f2', ice2: '#5fa8d0', red: '#c8323a', red2: '#8e1f28',
    green: '#2f8a4a', green2: '#1d5c33', gold: '#f2c230', gold2: '#b8861c', wood: '#7a4a2a', wood2: '#5a3a1e', white: '#ffffff', aur: '#5ef0b8', aur2: '#8a7af0'
  };
  /* kayıt: fonksiyonlar her biri ayrı; Atlas önbelleği "wf27:<id>" anahtarıyla tutulur */
  function reg(id, category, screens, size, draw) { REG[id] = { id, category, screens, size, draw, status: 'placeholder' }; return REG[id]; }
  const get = id => Atlas.get('wf27:' + id, () => REG[id].draw());
  const url = (id, sc) => Atlas.url('wf27:' + id, () => REG[id].draw(), sc || 2);

  /* ================= simgeler (16×16, mevcut ic() sistemi) ================= */
  const ICON_FN = {
    wf27_snowflake: p => { const c = C.ice, w = C.snow; p.line(8, 1, 8, 15, c); p.line(1, 8, 15, 8, c); p.line(3, 3, 13, 13, c); p.line(13, 3, 3, 13, c); for (const [x, y] of [[8, 3], [8, 13], [3, 8], [13, 8]]) p.set(x, y, w); p.rect(7, 7, 3, 3, w); },
    wf27_gate: p => { p.rect(2, 4, 2, 12, C.wood); p.rect(12, 4, 2, 12, C.wood); p.rect(1, 3, 14, 3, C.red); p.rect(1, 3, 14, 1, C.snow); p.ellipse(8, 10, 2, 2, C.gold); },
    wf27_board: p => { p.rect(2, 2, 12, 10, C.wood); p.rect(3, 3, 10, 8, '#f6eed8'); p.rect(4, 5, 6, 1, C.red); p.rect(4, 7, 7, 1, '#7a6a5a'); p.rect(4, 9, 5, 1, '#7a6a5a'); p.rect(4, 12, 2, 4, C.wood2); p.rect(10, 12, 2, 4, C.wood2); p.rect(2, 1, 12, 1, C.snow); },
    wf27_shop: p => { p.rect(2, 6, 12, 9, '#e8d8b8'); p.poly([[1, 7], [8, 1], [15, 7]], C.red); p.rect(1, 6, 14, 1, C.snow); p.rect(6, 10, 4, 5, C.wood); p.rect(3, 8, 2, 2, C.gold); p.rect(11, 8, 2, 2, C.gold); },
    wf27_tree: p => { p.poly([[8, 1], [2, 7], [14, 7]], C.green); p.poly([[8, 4], [1, 12], [15, 12]], C.green2); p.rect(7, 12, 2, 3, C.wood); p.set(8, 1, C.gold); p.set(5, 9, C.red); p.set(10, 6, C.ice); p.set(11, 10, C.gold); },
    wf27_trophy: p => { p.rect(4, 2, 8, 5, C.gold); p.ellipse(8, 7, 4, 3, C.gold); p.rect(7, 9, 2, 3, C.gold2); p.rect(5, 12, 6, 2, C.wood); p.rect(2, 3, 2, 3, C.gold2); p.rect(12, 3, 2, 3, C.gold2); p.set(6, 3, C.white); p.set(8, 4, C.ice); },
    wf27_gift: p => { p.rect(2, 6, 12, 9, C.red); p.rect(1, 4, 14, 3, C.red2); p.rect(7, 4, 2, 11, C.gold); p.rect(1, 5, 14, 1, C.gold); p.poly([[8, 4], [4, 1], [5, 4]], C.gold); p.poly([[8, 4], [12, 1], [11, 4]], C.gold); },
    wf27_bay: p => { p.rect(1, 9, 14, 6, C.ice2); p.rect(1, 9, 14, 1, C.snow); p.rect(3, 6, 6, 3, C.wood); p.rect(4, 3, 1, 3, C.wood2); p.poly([[11, 3], [13, 7], [9, 7]], C.snow); p.set(12, 12, C.white); p.set(5, 13, C.white); },
    wf27_ornament: p => { p.ellipse(8, 9, 5, 5, C.red); p.rect(7, 2, 2, 3, C.gold2); p.set(6, 7, C.white); p.set(6, 8, '#ff9aa0'); p.rect(4, 10, 9, 1, C.gold); },
    wf27_star: p => { p.poly([[8, 1], [10, 6], [15, 6], [11, 9], [13, 15], [8, 11], [3, 15], [5, 9], [1, 6], [6, 6]], C.gold); p.set(8, 5, C.white); },
    wf27_quest: p => { p.rect(3, 1, 10, 14, '#f6eed8'); p.rect(3, 1, 10, 2, C.red); for (let i = 0; i < 4; i++) { p.rect(5, 5 + i * 2.5, 2, 2, i < 2 ? C.green : '#b8a888'); p.rect(8, 5 + i * 2.5, 4, 1, '#7a6a5a'); } },
    wf27_collection: p => { p.rect(2, 2, 12, 12, C.night2); p.rect(3, 3, 10, 10, C.ice2); p.poly([[4, 8], [7, 6], [11, 6], [12, 8], [11, 10], [7, 10]], C.snow); p.poly([[12, 8], [14, 6], [14, 10]], C.snow); p.set(6, 7, C.night); },
    wf27_hub: p => { p.ellipse(8, 9, 6, 6, C.night2); p.poly([[8, 2], [9, 7], [14, 8], [9, 9], [8, 15], [7, 9], [2, 8], [7, 7]], C.gold); p.set(8, 8, C.white); },
    wf27_lock: p => { p.rect(4, 7, 8, 7, C.gold2); p.rect(5, 3, 1, 4, '#9aa4b4'); p.rect(10, 3, 1, 4, '#9aa4b4'); p.rect(5, 2, 6, 1, '#9aa4b4'); p.rect(7, 9, 2, 3, C.wood2); },
    wf27_rod_candy: p => { for (let i = 0; i < 13; i++) p.rect(2 + i, 14 - i, 2, 2, Math.floor(i / 2) % 2 ? C.red : C.snow); p.rect(1, 13, 3, 3, C.green); p.set(15, 1, C.gold); },
    wf27_scarf: p => { p.rect(2, 4, 12, 4, C.red); for (let x = 2; x < 14; x += 3) p.rect(x, 4, 1, 4, C.snow); p.rect(9, 8, 4, 7, C.red2); p.rect(9, 14, 4, 1, C.snow); }
  };
  for (const k in ICON_FN) { ic(k, ICON_FN[k]); reg(k, 'icon', ['ui'], [16, 16], () => iconPB(k)); }

  /* ================= dekor simgeleri (ev; 16×16 → evde 32×32 çizilir) ================= */
  const DECOR_FN = {
    wf27_wall_wreath: p => { p.ellipse(8, 8, 7, 7, C.green); p.ellipse(8, 8, 3.5, 3.5, null); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x - 7.5, dy = y - 7.5; if (dx * dx + dy * dy < 11) p.d[y * 16 + x] = 0; } for (const [x, y] of [[3, 5], [12, 6], [5, 12], [11, 11], [8, 2]]) p.set(x, y, C.red); p.poly([[8, 12], [5, 15], [7, 13], [9, 13], [11, 15]], C.red); },
    wf27_snowman: p => { p.ellipse(8, 11, 5, 4, C.snow); p.ellipse(8, 5, 3.5, 3.5, C.snow); p.rect(5, 1, 6, 1, '#2a2226'); p.rect(6, -1, 4, 2, '#2a2226'); p.set(7, 4, '#2a2226'); p.set(9, 4, '#2a2226'); p.set(10, 5, '#f08a2a'); p.rect(5, 8, 6, 1, C.red); p.set(8, 10, '#2a2226'); p.set(8, 12, '#2a2226'); },
    wf27_holiday_lantern: p => { p.rect(5, 3, 6, 10, '#3a3a42'); p.rect(6, 4, 4, 8, '#ffd870'); p.rect(7, 6, 2, 4, C.white); p.rect(4, 13, 8, 2, '#3a3a42'); p.rect(7, 1, 2, 2, '#3a3a42'); p.rect(4, 3, 8, 1, C.red); },
    wf27_winter_rug: p => { p.ellipse(8, 11, 7.5, 3.5, C.red); p.ellipse(8, 11, 5.5, 2.3, C.snow); p.ellipse(8, 11, 3, 1.2, C.green); for (let x = 2; x < 15; x += 3) p.set(x, 11, C.gold); },
    wf27_snow_globe: p => { p.ellipse(8, 7, 6, 6, '#bfe6fa'); p.ellipse(8, 9, 2.5, 2.5, C.snow); p.ellipse(8, 6, 1.6, 1.6, C.snow); p.rect(3, 12, 10, 3, C.wood); p.rect(3, 12, 10, 1, C.gold); for (const [x, y] of [[5, 4], [11, 5], [9, 3], [5, 8]]) p.set(x, y, C.white); },
    wf27_ice_lantern_figurine: p => { p.poly([[8, 1], [12, 5], [12, 12], [4, 12], [4, 5]], C.ice); p.rect(6, 5, 4, 6, '#e8f8ff'); p.rect(7, 7, 2, 3, '#ffe890'); p.rect(3, 12, 10, 3, C.ice2); },
    winter_2027_tournament_trophy: p => { p.rect(4, 1, 8, 6, C.gold); p.ellipse(8, 7, 4, 3, C.gold); p.rect(7, 9, 2, 3, C.gold2); p.rect(4, 12, 8, 3, C.night2); p.rect(5, 13, 6, 1, C.ice); p.rect(1, 2, 3, 1, C.gold2); p.rect(1, 2, 1, 4, C.gold2); p.rect(12, 2, 3, 1, C.gold2); p.rect(14, 2, 1, 4, C.gold2); p.set(8, 3, C.snow); p.set(7, 4, C.ice); p.set(9, 4, C.ice); },
    winter_2027_tree_memento: p => { p.poly([[8, 1], [4, 6], [12, 6]], C.green); p.poly([[8, 4], [3, 10], [13, 10]], C.green2); p.rect(7, 10, 2, 2, C.wood); p.rect(4, 12, 8, 3, '#e8d8b8'); p.set(8, 1, C.gold); p.set(6, 8, C.red); p.set(10, 7, C.ice); p.set(9, 9, C.gold); },
    winter_2027_golden_gift_decoration: p => { p.rect(2, 6, 12, 9, C.gold); p.rect(1, 4, 14, 3, C.gold2); p.rect(7, 4, 2, 11, C.red); p.rect(1, 5, 14, 1, C.red); p.poly([[8, 4], [4, 1], [5, 4]], C.red); p.poly([[8, 4], [12, 1], [11, 4]], C.red); p.set(4, 9, C.white); p.set(11, 12, C.white); }
  };
  for (const k in DECOR_FN) { ic('decor_' + k, DECOR_FN[k]); reg('decor_' + k, 'decor', ['home', 'shop', 'collection'], [16, 16], () => iconPB('decor_' + k)); }

  /* ================= şapkalar: karakter (16 px kafa alanı) ve portre (40 px) ================= */
  const HAT_FN = {
    wf27_santa_hat: (P) => { for (let y = 0; y <= 3; y++) for (let x = 5 + (3 - y); x <= 11; x++) P(x, y, y === 0 && x < 10 ? null : C.red); P(12, 1, C.red2); P(13, 2, C.snow); for (let x = 4; x <= 12; x++) P(x, 4, C.snow); },
    wf27_reindeer_antlers: (P) => { const b = '#8a5a2a'; for (const s of [-1, 1]) { const cx = 8 + s * 3; P(cx, 3, b); P(cx, 2, b); P(cx + s, 1, b); P(cx + s * 2, 0, b); P(cx, 0, b); } for (let x = 5; x <= 11; x++) P(x, 4, '#5a3a1e'); },
    wf27_snowflake_beanie: (P) => { for (let y = 1; y <= 4; y++) for (let x = 4; x <= 12; x++) { if (y === 1 && (x < 6 || x > 10)) continue; P(x, y, y === 4 ? '#3a78a8' : ((x + y) % 3 ? '#9fd8f2' : '#eef6ff')); } P(8, 0, C.snow); }
  };
  const HAT_PORTRAIT_FN = {
    wf27_santa_hat: pb => { pb.poly([[8, 10], [20, 0], [32, 10]], C.red); pb.poly([[20, 0], [33, 4], [30, 8]], C.red2); pb.ellipse(34, 5, 2.5, 2.5, C.snow); pb.rect(6, 9, 28, 4, C.snow); },
    wf27_reindeer_antlers: pb => { const b = '#8a5a2a'; for (const s of [-1, 1]) { const x = 20 + s * 9; pb.line(x, 11, x + s * 2, 2, b); pb.line(x + s * 2, 2, x + s * 6, 0, b); pb.line(x + s, 6, x - s * 3, 2, b); } pb.rect(8, 10, 24, 2, '#5a3a1e'); },
    wf27_snowflake_beanie: pb => { pb.ellipse(20, 8, 12, 7, '#9fd8f2', (x, y) => (x + y) % 4 ? '#9fd8f2' : '#eef6ff'); pb.rect(8, 9, 24, 3, '#3a78a8'); pb.ellipse(20, 1.5, 3, 2, C.snow); }
  };
  for (const k in HAT_FN) reg('hat_' + k, 'cosmetic_hat', ['character', 'wardrobe', 'shop'], [16, 6], () => { const p = new PB(16, 6); HAT_FN[k]((x, y, c) => p.set(x, y + 1, c)); return p; });

  /* ================= balıklar: mevcut veri odaklı balık çizici (FISH_ART) için özellikler ================= */
  const FISH_SPEC = {
    winter_snowflake_fish: { L: 22, D: .26, mx: .4, nose: .7, ped: .3, tailH: 1.2, dorsal: [[.35, .6, .34, 'tri']], anal: [[.62, .8, .2, 'tri']], back: '#7fb8e0', side: '#cfe8f8', belly: '#ffffff', fin: '#e8f6ff', eye: { u: .12, v: .3, big: 1.3 }, pat: [{ t: 'dotsrow', n: 4, u0: .25, u1: .75, v: -.1, r: .8, c: '#ffffff' }] },
    winter_candy_cane_fish: { L: 26, D: .2, mx: .38, nose: .8, ped: .3, tailH: 1.2, dorsal: [[.32, .7, .26, 'low']], anal: [[.62, .82, .16, 'low']], back: '#d8323a', side: '#f4eeee', belly: '#ffffff', fin: '#e85a5a', pat: [{ t: 'vbars', n: 6, u0: .2, u1: .85, w: 2, c: '#d8323a', v0: -1, v1: 1 }] },
    winter_ice_crystal_fish: { L: 32, D: .3, mx: .42, nose: .6, ped: .24, tailH: 1.3, dorsal: [[.26, .72, .36, 'spiny']], anal: [[.6, .82, .24, 'tri']], back: '#4aa8d8', side: '#a8e4f8', belly: '#eefaff', fin: '#d8f4ff', eye: { u: .12, v: .32 }, pat: [{ t: 'oblique', slope: .6, per: 4, w: 1, u0: .2, u1: .85, v0: -.8, v1: .4, c: '#e8faff' }] },
    winter_lantern_fish: { L: 34, D: .3, mx: .36, nose: .55, ped: .26, tailH: 1.2, dorsal: [[.3, .7, .26, 'tri']], anal: [[.62, .8, .2, 'tri']], back: '#2a3a6a', side: '#4a5a8a', belly: '#c8d0e8', fin: '#f2c230', eye: { u: .1, v: .3, big: 1.4 }, pat: [{ t: 'dots', c: '#ffe070', d: .1, v0: -.6, v1: .6, u0: .2, u1: .9, seed: 7 }] },
    winter_aurora_fish: { L: 44, D: .24, mx: .36, nose: .8, ped: .22, tail: 'lunate', tailH: 1.6, dorsal: [[.3, .58, .5, 'tri']], anal: [[.62, .76, .26, 'tri']], back: '#2a5a8a', side: '#5ef0b8', belly: '#e8f8ff', fin: '#8a7af0', eye: { u: .08, v: .26 }, pat: [{ t: 'hs', v: -.3, w: 2, c: '#8a7af0', u0: .15, u1: .95 }, { t: 'hs', v: .1, w: 1, c: '#c8fff0', u0: .2, u1: .9 }] },
    winter_dragon_fish: { L: 60, D: .18, mx: .3, nose: .9, ped: .3, tailH: 1.5, dorsal: [[.2, .85, .4, 'spiny', '#f2c230']], anal: [[.6, .86, .26, 'tri']], back: '#8e1f28', side: '#d8504a', belly: '#f6d8a8', fin: '#f2c230', eye: { u: .07, v: .26, big: 1.2 }, barbels: true, mouthLen: .14, pat: [{ t: 'scutes', c: '#5a1218', c2: '#f2a040', u0: .2, u1: .95, fn: () => -.2 }] },
    winter_secret_santa_fish: { L: 34, D: .4, mx: .42, nose: .5, ped: .24, tailH: 1.2, dorsal: [[.3, .6, .3, 'tri', '#ffffff']], anal: [[.62, .8, .2, 'tri']], back: '#c8323a', side: '#e85a5a', belly: '#ffffff', fin: '#ffffff', tailC: '#ffffff', eye: { u: .14, v: .34, big: 1.3 }, pat: [{ t: 'hs', v: .25, w: 2, c: '#ffffff', u0: .1, u1: .7 }, { t: 'blotch', u: .5, v: -.2, ru: 2, rv: 2, c: '#2a2226' }] }
  };
  for (const k in FISH_SPEC) reg('fish_' + k, 'fish', ['fishing', 'catch', 'collection', 'inventory'], null, () => fishPB(k));
  /* kayıp hediye: balık değil — av animasyonu ve bildirimler için kutu çizimi */
  function giftPB() { const p = new PB(18, 16); p.rect(2, 6, 14, 9, C.red); p.rect(1, 4, 16, 3, C.red2); p.rect(8, 4, 2, 11, C.gold); p.rect(1, 5, 16, 1, C.gold); p.poly([[9, 4], [4, 0], [6, 4]], C.gold); p.poly([[9, 4], [14, 0], [12, 4]], C.gold); p.rect(3, 13, 12, 1, '#6aa8c8'); p.outline(null, 0.55); return p; }
  reg('wf27_lost_gift', 'gift', ['fishing', 'office'], [18, 16], giftPB);

  /* ================= Yılbaşı Ağacı: 5 aşama (0/25/50/75/100) ================= */
  function treeBase(p) { p.rect(30, 86, 8, 12, C.wood); for (let i = 0; i < 4; i++) { const y = 8 + i * 20, hw = 10 + i * 7; p.poly([[34, y - 6], [34 - hw, y + 18], [34 + hw, y + 18]], i % 2 ? C.green2 : C.green); } p.rect(18, 98, 32, 4, '#e8f0f8'); }
  function treeOrnaments(p, n) { const R = mulberry(2027); for (let i = 0; i < n; i++) { const y = 14 + R() * 72, hw = 6 + (y - 8) * 0.34; const x = 34 + (R() * 2 - 1) * hw * 0.8; p.ellipse(x, y, 1.6, 1.6, [C.red, C.gold, C.ice, '#f08ac0'][i % 4]); } }
  function treeLights(p, rows) { for (let r = 0; r < rows; r++) { const y = 22 + r * 18; for (let x = 18 + r * -3; x <= 50 + r * 3; x += 4) p.set(x, y + Math.round(Math.sin(x) * 1.5), r % 2 ? '#ffe070' : '#ff8a8a'); } }
  function treeStar(p) { p.poly([[34, 0], [36, 5], [41, 5], [37, 8], [39, 13], [34, 10], [29, 13], [31, 8], [27, 5], [32, 5]], C.gold); p.set(34, 5, C.white); }
  const TREE_STAGE = [p => { treeBase(p); }, p => { treeBase(p); treeOrnaments(p, 8); }, p => { treeBase(p); treeOrnaments(p, 16); treeLights(p, 2); }, p => { treeBase(p); treeOrnaments(p, 24); treeLights(p, 4); }, p => { treeBase(p); treeOrnaments(p, 30); treeLights(p, 4); treeStar(p); for (let i = 0; i < 3; i++) { p.rect(8 + i * 18, 92, 10, 8, [C.red, C.ice2, C.gold][i]); p.rect(12 + i * 18, 92, 2, 8, C.snow); } }];
  TREE_STAGE.forEach((fn, i) => reg('wf27_tree_s' + i, 'tree', ['winter_town', 'tree_panel'], [68, 104], () => { const p = new PB(68, 104); fn(p); p.outline(null, 0.5); return p; }));

  /* ================= Yılbaşı Kasabası: bina ve dekor placeholder'ları ================= */
  function house(w, h, wall, roof, label) { return () => { const p = new PB(w, h); p.rect(4, 18, w - 8, h - 18, wall); p.poly([[0, 20], [w / 2, 0], [w, 20]], roof); p.rect(0, 17, w, 3, C.snow); p.poly([[w / 2 - 10, 3], [w / 2, -2], [w / 2 + 10, 3]], C.snow); p.rect(w / 2 - 7, h - 22, 14, 22, C.wood); p.rect(w / 2 - 5, h - 20, 10, 18, C.wood2); p.rect(10, 28, 12, 10, '#ffe890'); p.rect(w - 22, 28, 12, 10, '#ffe890'); for (let x = 4; x < w - 4; x += 6) p.set(x, 21, [C.red, C.gold, C.ice, C.green][(x / 6) % 4 | 0]); if (label) p.rect(w / 2 - 12, 22, 24, 4, label); p.outline(null, 0.5); return p; }; }
  reg('wf27_bld_gate', 'town_building', ['winter_town'], [64, 70], () => { const p = new PB(64, 70); p.rect(6, 12, 6, 58, C.wood); p.rect(52, 12, 6, 58, C.wood); p.rect(0, 6, 64, 10, C.red); p.rect(0, 5, 64, 2, C.snow); for (let x = 4; x < 60; x += 5) p.set(x, 11, C.gold); p.rect(24, 18, 16, 10, '#f6eed8'); p.poly([[28, 21], [32, 25], [36, 21]], C.ice2); p.outline(null, 0.5); return p; });
  reg('wf27_bld_board', 'town_building', ['winter_town'], [48, 60], () => { const p = new PB(48, 60); p.rect(6, 30, 4, 30, C.wood2); p.rect(38, 30, 4, 30, C.wood2); p.rect(0, 4, 48, 30, C.wood); p.rect(3, 7, 42, 24, '#f6eed8'); for (let i = 0; i < 5; i++) { p.rect(6 + (i % 3) * 13, 10 + Math.floor(i / 3) * 10, 10, 8, ['#fffaf0', '#e8f4ff', '#fff0f0'][i % 3]); p.set(11 + (i % 3) * 13, 10 + Math.floor(i / 3) * 10, C.red); } p.rect(0, 2, 48, 3, C.snow); p.outline(null, 0.5); return p; });
  reg('wf27_bld_shop', 'town_building', ['winter_town'], [96, 90], house(96, 90, '#e8d0a8', C.red, C.gold));
  reg('wf27_bld_tournament', 'town_building', ['winter_town'], [60, 72], () => { const p = new PB(60, 72); p.rect(8, 36, 4, 36, C.wood2); p.rect(48, 36, 4, 36, C.wood2); p.rect(0, 4, 60, 36, C.night2); p.rect(3, 7, 54, 30, '#22345c'); p.rect(24, 10, 12, 10, C.gold); p.ellipse(30, 20, 6, 4, C.gold); p.rect(28, 24, 4, 4, C.gold2); p.rect(22, 28, 16, 3, C.wood); for (let i = 0; i < 4; i++) p.rect(6, 10 + i * 6, 12 - i * 2, 3, C.ice); p.rect(0, 2, 60, 3, C.snow); p.outline(null, 0.5); return p; });
  reg('wf27_bld_office', 'town_building', ['winter_town'], [96, 90], house(96, 90, '#a8c4e0', C.green2, C.red));
  reg('wf27_bld_dock', 'town_building', ['winter_town'], [120, 50], () => { const p = new PB(120, 50); p.rect(0, 30, 120, 20, C.ice2); p.rect(0, 30, 120, 2, C.snow); p.rect(10, 22, 80, 6, C.wood); p.rect(10, 22, 80, 1, C.snow); for (let x = 14; x < 90; x += 18) p.rect(x, 28, 3, 14, C.wood2); p.rect(96, 8, 3, 22, C.wood2); p.rect(90, 4, 16, 8, '#f6eed8'); p.poly([[94, 7], [98, 10], [102, 7]], C.ice2); p.outline(null, 0.5); return p; });
  reg('wf27_lamp', 'town_decor', ['winter_town'], [10, 40], () => { const p = new PB(10, 40); p.rect(4, 8, 2, 32, '#3a3a42'); p.rect(1, 2, 8, 8, '#3a3a42'); p.rect(2, 3, 6, 6, '#ffe070'); p.rect(0, 1, 10, 1, C.snow); return p; });
  reg('wf27_snowman_big', 'town_decor', ['winter_town'], [24, 34], () => { const p = new PB(24, 34); p.ellipse(12, 26, 9, 7, C.snow); p.ellipse(12, 13, 6, 6, C.snow); p.rect(7, 2, 10, 2, '#2a2226'); p.rect(9, -2, 6, 5, '#2a2226'); p.set(10, 11, '#2a2226'); p.set(14, 11, '#2a2226'); p.rect(15, 13, 3, 1, '#f08a2a'); p.rect(6, 18, 12, 2, C.red); p.outline(null, 0.5); return p; });
  reg('wf27_signpost', 'town_decor', ['town'], [44, 60], () => { const p = new PB(44, 60); p.rect(20, 14, 4, 46, C.wood2); p.rect(2, 6, 40, 14, C.night2); p.rect(4, 8, 36, 10, '#2c4a80'); p.poly([[42, 6], [44, 13], [42, 20]], C.night2); p.rect(2, 5, 40, 2, C.snow); for (const [x, y] of [[8, 12], [16, 11], [24, 13], [32, 11]]) { p.set(x, y, C.snow); p.set(x - 1, y, C.ice); p.set(x + 1, y, C.ice); p.set(x, y - 1, C.ice); p.set(x, y + 1, C.ice); } p.rect(14, 24, 16, 10, C.red); p.rect(21, 24, 2, 10, C.gold); p.outline(null, 0.5); return p; });
  /* arka plan: gece göğü, uzak karlı tepeler, kuzey ışığı */
  reg('wf27_town_far', 'background', ['winter_town'], [800, 200], () => { const p = new PB(800, 200); for (let x = 0; x < 800; x++) { const h = 60 + Math.sin(x / 70) * 22 + Math.sin(x / 23) * 8; p.rect(x, 200 - h, 1, h, x % 7 ? '#2c4470' : '#30497a'); const s = 200 - h; p.rect(x, s, 1, 3, '#c9dcef'); } return p; });
  reg('wf27_bay_far', 'background', ['winter_bay'], [640, 120], () => { const p = new PB(640, 120); for (let x = 0; x < 640; x++) { const h = 40 + Math.sin(x / 50) * 16 + Math.sin(x / 17) * 6; p.rect(x, 120 - h, 1, h, '#2a4068'); p.rect(x, 120 - h, 1, 2, C.snow2); } for (let i = 0; i < 6; i++) { const x = 40 + i * 110; p.poly([[x, 120], [x + 12, 70 + (i % 3) * 8], [x + 24, 120]], '#1d3054'); } return p; });
  /* Kar Tanesi Koyu ön planları (3 nokta) */
  const SPOT_FG = [
    p => { p.rect(0, 0, 330, 14, C.wood); p.rect(0, 0, 330, 2, C.snow); for (let x = 10; x < 330; x += 40) p.rect(x, 14, 6, 60, C.wood2); for (let x = 20; x < 330; x += 60) { p.rect(x, -6, 3, 6, '#3a3a42'); } },
    p => { p.poly([[0, 0], [300, 6], [340, 70], [0, 70]], '#e8f0f8'); p.poly([[0, 10], [300, 16], [330, 70], [0, 70]], '#c9dcef'); for (let x = 30; x < 300; x += 70) { p.rect(x, -22, 2, 22, '#3a3a42'); p.rect(x - 3, -30, 8, 8, '#ffe070'); } },
    p => { p.poly([[0, 8], [60, -10], [160, -4], [250, 4], [300, 70], [0, 70]], '#4a5a78'); p.poly([[0, 8], [60, -10], [160, -4], [250, 4], [250, 8], [0, 14]], C.snow); p.ellipse(120, 30, 30, 10, '#3a4a68'); }
  ];
  SPOT_FG.forEach((fn, i) => reg('wf27_bay_spot' + i, 'fishing_spot', ['winter_bay'], [340, 100], () => { const p = new PB(340, 100); const q = new PB(340, 100); fn({ rect: (x, y, w, h, c) => q.rect(x, y + 30, w, h, c), poly: (pts, c) => q.poly(pts.map(([x, y]) => [x, y + 30]), c), ellipse: (x, y, a, b, c) => q.ellipse(x, y + 30, a, b, c), set: (x, y, c) => q.set(x, y + 30, c) }); p.blit(q, 0, 0); p.outline(null, 0.4); return p; }));

  /* ================= kozmetik önizleme simgeleri ve tekne boyaları ================= */
  const BOAT_SKINS = { wf27_holiday_boat: ['#c8323a', '#8e1f28', '#f4f0f0'], wf27_aurora_boat_paint: ['#2a5a8a', '#1d3054', '#5ef0b8'] };
  for (const k in BOAT_SKINS) { const c = BOAT_SKINS[k]; ic('bc_' + k, p => { p.poly([[1, 6], [15, 5], [13, 12], [3, 12]], c[0]); p.rect(2, 5, 13, 1, '#7a5228'); p.rect(3, 11, 10, 1, c[1]); p.rect(3, 7, 10, 1, c[2]); }); reg('bc_' + k, 'boat_skin', ['boatyard', 'shop'], [16, 16], () => iconPB('bc_' + k)); }
  const ROD_SKINS = { wf27_candy_cane_rod: ['#f4f0f0', '#c8323a', '#2f8a4a', '#ffffff', 4] };

  /* ================= çizim yardımcıları (sahne) ================= */
  function nightSky(g, w, h, t) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1430'); gr.addColorStop(0.6, '#1d3060'); gr.addColorStop(1, '#3a5a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = (i * 97) % w, y = (i * 53) % (h * 0.7); g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i)); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); }
    g.globalAlpha = 1;
  }
  function aurora(g, w, y0, t) { for (let x = 0; x < w; x += 2) { const y = y0 + Math.sin(x / 60 + t * 0.4) * 10 + Math.sin(x / 23 + t) * 4; g.globalAlpha = 0.18 + 0.1 * Math.sin(x / 40 + t); g.fillStyle = x % 6 ? C.aur : C.aur2; g.fillRect(x, y, 2, 26); } g.globalAlpha = 1; }
  function snowfall(g, w, h, t) { g.fillStyle = '#ffffff'; for (let i = 0; i < 60; i++) { const sp = 10 + (i % 5) * 5; const x = ((i * 89 + Math.sin(t + i) * 12) % w + w) % w, y = (i * 41 + t * sp) % h; g.globalAlpha = 0.5 + (i % 3) * 0.2; g.fillRect(Math.round(x), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 1 : 2); } g.globalAlpha = 1; }
  function iceWater(g, w, surf, h, t) { const gr = g.createLinearGradient(0, surf, 0, h); gr.addColorStop(0, '#5fa8d0'); gr.addColorStop(1, '#1d3a64'); g.fillStyle = gr; g.fillRect(0, surf, w, h - surf); g.fillStyle = '#e8f8ff'; for (let x = 0; x < w; x += 8) { const y = surf + Math.round(Math.sin(x / 20 + t * 1.5) * 1.2); g.fillRect(x, y, 5, 1); } g.globalAlpha = 0.5; for (let i = 0; i < 6; i++) { const x = (i * 131 + t * 6) % w; g.fillStyle = C.snow; g.fillRect(Math.round(x), surf + 6 + i * 3, 14, 2); } g.globalAlpha = 1; }

  return { REG, C, get, url, reg, ICON_FN, DECOR_FN, HAT_FN, HAT_PORTRAIT_FN, FISH_SPEC, BOAT_SKINS, ROD_SKINS, giftPB, nightSky, aurora, snowfall, iceWater };
})();
window.WF27_ASSETS = WF27_ASSETS;
