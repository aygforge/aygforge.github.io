'use strict';
/* =====================================================================
   Başak Kasabası — DÜNYA ÇİZİMLERİ
   Binalar tek tek önbelleğe alınır (G = 296 kaldırım çizgisi); arka plan üç paralaks katmandır.
   Akşam/gece: sahne tonu koyulaşır, pencereler (lit dikdörtgenleri) koyulaşmadan yeniden çizilir, kişiler en son ve daha aydınlık çizilir.
   ===================================================================== */
const FarmArt = (() => {
  const W = Waterfront, H = 300, G0 = 296, { box, beam, panel, roof, facade, door, pane, canopy, sign } = W;
  const ink = '#3e2830', oak = '#754233', wood = '#a45a38', honey = '#d68b50', cream = '#fff0c6', gold = '#ffca65';
  const PAL = { sky: ['#62b8e4', '#b4e2f0', '#fff0d0'], sea: ['#4ab0b4', '#24788c', '#123f56'], land: '#8aaa4a', land2: '#6a8a3a', rock: '#a89878' };
  const R = (p, x, y, w, h, c) => p.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h), c), E = (p, x, y, a, b, c, f) => p.ellipse(x, y, a, b, c, f), Q = (p, pts, c) => p.poly(pts, c), L = (p, a, b, c, d, k) => p.line(a, b, c, d, k);
  const GLASS = '#ffdc95';
  /* yanan pencere: lit listesine yazılır */
  const win = (p, x, y, w, h, c, glass) => { pane(p, x, y, w, h, c, glass || GLASS); (p.lit = p.lit || []).push([x + 4, y + 4, w - 8, h - 9]); };
  const dr = (p, cx, y, w, c) => { door(p, cx, y, w, c); (p.lit = p.lit || []).push([cx - w / 2 + 5, y + 6, w - 10, G0 - y - 34]); };
  const put = (p, name, x, y) => p.blit(iconPB(name), Math.round(x), Math.round(y));
  /* ürün kasası */
  function crate(p, x, y, w, icon, n) { for (let i = 0; i < n; i++) put(p, icon, x + 1 + i * ((w - 18) / Math.max(1, n - 1)), y - 11); beam(p, x, y, w, 9, honey); beam(p, x, y + 8, w, 9, wood); }
  function barrel(p, x, c) { box(p, x, 270, 20, 26, c || wood); for (const y of [274, 288]) R(p, x, y, 20, 2, '#5a626e'); R(p, x + 4, 271, 2, 24, light(c || wood, .3)); }
  function hay(p, x, y, w, h) { box(p, x, y, w, h, '#e0ae3e', '#8a5a1e'); for (let i = 0; i < w * h / 14; i++) R(p, x + 2 + ihash(i, x, 1) * (w - 6), y + 2 + ihash(i, x, 2) * (h - 4), 3, 1, i % 3 ? '#f6d068' : '#b87e24'); for (const k of [.3, .7]) R(p, x + w * k, y, 2, h, '#9a4a2a'); }
  function flowers(p, x, w, cols) { box(p, x, 286, w, 10, '#b05a38'); R(p, x + 1, 287, w - 2, 1, '#e08a5a'); for (let i = 3; i < w - 2; i += 4) { E(p, x + i, 283, 3, 3, i % 8 ? '#3f7a3a' : '#5aa04a'); E(p, x + i, 280 - (i % 3), 2, 2, cols[(i / 4 | 0) % cols.length]); } }
  function lampPost(p, x) { R(p, x - 1, 222, 3, 74, ink); R(p, x - 4, 292, 9, 4, ink); box(p, x - 6, 208, 13, 15, '#ffdf8a', ink, 2); Q(p, [[x - 8, 208], [x, 201], [x + 9, 208]], '#355a4a'); }
  const plaque = (p, cx, y, w, key, c) => sign(p, cx, y, w, 'farm.pt.' + key, c);

  /* ================= binalar ================= */
  const B = {
    road(p) {                                                            // durak ve köy minibüsü
      for (const x of [8, 70]) beam(p, x, 212, 6, 84, wood); Q(p, [[0, 214], [10, 198], [74, 198], [84, 214]], '#b8482e'); R(p, 1, 213, 82, 3, ink); R(p, 12, 200, 60, 1, '#e8805a');
      R(p, 14, 216, 56, 54, '#e8d4a4'); for (let x = 20; x < 70; x += 8) R(p, x, 216, 1, 54, '#c8ac74'); beam(p, 14, 272, 56, 6, honey); R(p, 18, 278, 4, 18, oak); R(p, 62, 278, 4, 18, oak);
      plaque(p, 42, 222, 82, 'road', '#276067');
      const x = 94; box(p, x, 234, 86, 46, '#f0b03e', ink, 2); R(p, x + 2, 236, 82, 3, '#ffe49a'); R(p, x + 2, 262, 82, 5, '#fff6e0'); for (const a of [6, 26, 46]) box(p, x + a, 242, 17, 15, '#a8dcf0', ink); box(p, x + 66, 242, 16, 32, '#c8e8f4', ink); R(p, x + 80, 266, 5, 6, '#fff2a0');
      R(p, x + 6, 226, 64, 6, '#8a5a34'); for (const a of [10, 26, 44]) E(p, x + a, 224, 7, 6, a === 26 ? '#e08030' : '#d8a83a'); for (const a of [18, 68]) { E(p, x + a, 284, 11, 11, ink); E(p, x + a, 284, 5, 5, '#c8d0d8'); }
    },
    greengrocer(p) {
      facade(p, '#e8d8a8', 172, '#4a7a3a'); roof(p, 138, 34, '#4f8a44', 20); plaque(p, p.w / 2, 158, 142, 'greengrocer', '#2f5a34'); dr(p, 122, 218, 30, '#3f7a44'); win(p, 14, 204, 86, 50, '#4a7a3a'); canopy(p, 6, 192, 100, 8, '#4f9a4a');
      put(p, 'ing_corn', 26, 222); put(p, 'ing_pumpkin', 50, 224); put(p, 'ing_eggplant', 74, 222);
      crate(p, 8, 279, 30, 'ing_tomato', 2); crate(p, 40, 279, 30, 'ing_apple', 2); crate(p, 72, 279, 30, 'ing_carrot', 2); put(p, 'ing_pumpkin', 142, 281);
    },
    dairy(p) {
      facade(p, '#dceaf2', 176, '#3a6a9a'); Q(p, [[0, 178], [24, 134], [80, 112], [136, 134], [160, 178]], '#3a6a9a'); Q(p, [[8, 174], [28, 138], [80, 118], [132, 138], [152, 174]], '#dceaf2'); for (let x = 14; x < 150; x += 7) R(p, x, 150, 1, 26, '#b8ccdc'); beam(p, 0, 175, 160, 6, '#5a90c0');
      E(p, 80, 138, 14, 13, ink); E(p, 80, 138, 12, 11, '#a8dcf0'); put(p, 'farm_cow', 72, 130); plaque(p, 80, 158, 138, 'dairy', '#28507a'); dr(p, 80, 218, 32, '#3a6a9a'); win(p, 14, 208, 44, 52, '#3a6a9a'); win(p, 102, 208, 44, 52, '#3a6a9a');
      put(p, 'ing_milk', 20, 226); put(p, 'ing_yogurt', 36, 228); put(p, 'ing_cheese', 108, 228); put(p, 'ing_butter', 126, 228); for (const x of [14, 32]) { box(p, x, 270, 14, 26, '#c8d4de'); R(p, x + 2, 272, 3, 22, '#f0f6fa'); R(p, x + 3, 265, 8, 6, '#8a9aa8'); } hay(p, 116, 274, 36, 22);
    },
    cafe(p) {
      facade(p, '#b86a4a', 168, '#4a2e28'); for (let y = 172; y < 284; y += 8) for (let x = 8 + (y / 8 % 2) * 6; x < p.w - 14; x += 14) R(p, x, y, 6, 1, '#d88a64'); roof(p, 132, 36, '#5a4a5a', 16); beam(p, 128, 108, 16, 30, '#8a4a38');
      plaque(p, 85, 154, 120, 'cafe', '#4a2e28'); E(p, 85, 138, 13, 12, ink); E(p, 85, 138, 11, 10, cream); put(p, 'farm_coffee', 77, 130); dr(p, 36, 218, 32, '#6a4434'); win(p, 64, 204, 92, 58, '#4a2e28'); canopy(p, 58, 192, 104, 8, '#c84a3a');
      put(p, 'drink_muffin', 74, 238); put(p, 'drink_cheesecake', 98, 238); put(p, 'drink_lemonade', 124, 238); for (const x of [96, 140]) { R(p, x - 9, 274, 20, 3, '#f8f0e0'); R(p, x, 277, 2, 19, ink); } put(p, 'drink_coffee', 88, 260); put(p, 'drink_tea', 134, 260); flowers(p, 62, 22, ['#e8485a', '#ffffff']);
    },
    home(p) {
      facade(p, '#d8b070', 172, '#7a3a2e'); roof(p, 134, 38, '#a8483a', 22); beam(p, 20, 104, 18, 36, '#8a94a0'); R(p, 17, 100, 24, 6, ink); plaque(p, p.w / 2, 158, 146, 'home', '#6a2e2a'); dr(p, 84, 218, 34, '#8a4434'); win(p, 12, 204, 50, 64, '#7a3a2e'); win(p, 106, 204, 50, 64, '#7a3a2e');
      const o = iconPB('farm_oven'), s = iconPB('farm_stove'); for (const [q, x] of [[s, 21], [o, 115]]) for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const v = q.get(i >> 1, j >> 1); if (v >>> 24) p.set(x + i, 226 + j, v); }
      barrel(p, 8, '#a86a3a'); put(p, 'farm_pans', 140, 279); beam(p, 124, 284, 14, 12, honey);
    },
    wear(p) {
      facade(p, '#5aa4a0', 172, '#8a4a2a'); roof(p, 136, 36, '#c87a3a', 26); plaque(p, 78, 158, 134, 'wear', '#7a3a22'); dr(p, 78, 218, 32, '#a85a34'); win(p, 12, 204, 44, 70, '#8a4a2a', '#ffe8b8'); win(p, 100, 204, 44, 70, '#8a4a2a', '#ffe8b8'); canopy(p, 6, 194, 144, 12, '#f2c23a', '#d8623a');
      for (const [x, c, d] of [[34, '#4a7ab8', '#e8f0f4'], [122, '#d84a6a', '#f2c8d0']]) { E(p, x, 226, 4, 4, '#d8b088'); Q(p, [[x - 8, 233], [x + 8, 233], [x + 6, 252], [x - 6, 252]], c); for (let y = 236; y < 251; y += 4) R(p, x - 6, y, 12, 1, d); R(p, x - 1, 252, 2, 12, oak); R(p, x - 9, 222, 18, 2, '#a8693a'); R(p, x - 5, 218, 10, 5, '#a8693a'); }
    },
    flowers(p) {
      const w = p.w; Q(p, [[4, 214], [w / 2, 156], [w - 4, 214]], '#4a8a7a'); Q(p, [[14, 212], [w / 2, 164], [w - 14, 212]], '#c8f0e4'); box(p, 6, 212, w - 12, 84, '#c0ecdc', '#3a7264', 3); for (let x = 6; x < w - 8; x += 22) R(p, x, 196, 3, 100, '#4a8a7a'); L(p, w / 2, 160, w / 2, 212, '#4a8a7a'); beam(p, 4, 209, w - 8, 6, '#5aa08c'); (p.lit = []).push([12, 218, w - 24, 62]);
      for (let i = 0; i < 26; i++) { const x = 14 + ihash(i, 3, 1) * (w - 30), y = 232 + ihash(i, 4, 2) * 34; E(p, x, y + 5, 5, 5, i % 2 ? '#3f8a4a' : '#5fae52'); E(p, x, y, 3, 3, ['#f2708a', '#f6d03a', '#ffffff', '#a878e0', '#f28a3a'][i % 5]); }
      dr(p, w / 2, 226, 28, '#4a8a7a'); flowers(p, 8, 40, ['#e8485a', '#f6d03a', '#ffffff']); flowers(p, w - 48, 40, ['#a878e0', '#f28ab0', '#f6d03a']); plaque(p, w / 2, 186, 124, 'flowers', '#2e6a5a');
    },
    books(p) {
      facade(p, '#8a6a9a', 156, '#4a3454'); roof(p, 108, 48, '#4a5a7a', 34); win(p, 46, 122, 32, 30, '#4a3454'); plaque(p, 62, 160, 114, 'books', '#3a2a4a'); dr(p, 34, 218, 30, '#5a4464'); win(p, 58, 200, 54, 66, '#4a3454');
      for (const y of [216, 232, 248]) { R(p, 62, y + 12, 46, 2, oak); for (let i = 0; i < 11; i++) { const h = 8 + ihash(i, y, 1) * 4 | 0; R(p, 63 + i * 4, y + 12 - h, 3, h, ['#c8423a', '#4f86c6', '#e8b83a', '#4a9a5a', '#9a5ac0'][ihash(i, y, 2) * 5 | 0]); } } barrel(p, 98, '#7a5a8a'); put(p, 'farm_cookbook', 100, 256);
    },
    mill(p) {                                                            // kanatlar sahnede döner
      for (let y = 96; y < 296; y++) { const w = 27 + (y - 96) * .13; for (let x = -w; x < w; x++) { const k = (x + w) / (2 * w); p.set(90 + x, y, x < -w + 2 || x > w - 2 ? ink : k < .2 ? '#fff8e8' : k > .8 ? '#c8b48e' : ihash(x >> 2, y >> 2, 4) < .1 ? '#dccba6' : '#f0e4c8'); } }
      Q(p, [[58, 98], [90, 58], [122, 98]], '#a8442e'); for (let i = 0; i < 6; i++) L(p, 90, 60, 62 + i * 11, 96, '#7e2e22'); beam(p, 58, 95, 64, 6, wood); win(p, 78, 136, 24, 26, wood); dr(p, 90, 224, 30, '#8a5a34'); plaque(p, 90, 186, 120, 'mill', '#7a4a22');
      for (const [x, y] of [[14, 278], [32, 278], [23, 262], [138, 278], [156, 278]]) { Q(p, [[x, y + 4], [x + 3, y], [x + 14, y], [x + 17, y + 4], [x + 18, y + 18], [x - 1, y + 18]], '#e8dcc0'); R(p, x + 2, y + 5, 13, 1, '#b8a47e'); R(p, x + 5, y + 9, 7, 4, '#d89a2a'); }
    },
    board(p) { for (const x of [16, 84]) beam(p, x, 214, 7, 82, wood); beam(p, 6, 206, 95, 8, '#a8483a'); Q(p, [[2, 208], [53, 184], [105, 208]], '#a8483a'); box(p, 12, 214, 83, 48, '#c89058', ink, 2); for (const [x, y, w, h, c] of [[18, 222, 26, 30, '#fff4d8'], [48, 220, 20, 20, '#ffe08a'], [72, 224, 18, 26, '#e0f0f4'], [50, 244, 18, 13, '#ffd0c0']]) { box(p, x, y, w, h, c, '#8a6a4a'); for (let j = 5; j < h - 3; j += 4) R(p, x + 3, y + j, w - 8, 1, '#a89a84'); R(p, x + w / 2 - 1, y, 3, 2, '#d8423a'); } plaque(p, 53, 190, 100, 'board', '#6a3a2a'); hay(p, 34, 276, 38, 20); },
    fair(p) {
      const w = p.w; for (let x = 10; x < w - 10; x++) { const s = Math.floor((x - 10) / 15) % 2; R(p, x, 196, 1, 100, s ? '#d8423a' : '#fff4e0'); } for (let y = 136; y < 196; y++) { const k = (y - 136) / 60, a = w / 2 * (.08 + .92 * k * k * .5 + .42 * k); for (let x = w / 2 - a; x < w / 2 + a; x++) p.set(x, y, Math.floor((x - w / 2 + a) / (2 * a) * 12) % 2 ? '#d8423a' : '#fff4e0'); }
      R(p, w / 2, 112, 2, 26, ink); Q(p, [[w / 2 + 2, 112], [w / 2 + 22, 118], [w / 2 + 2, 124]], '#f2c23a'); for (let x = 4; x < w - 4; x += 10) E(p, x + 5, 197, 5, 5, '#f2c23a'); box(p, 22, 214, w - 44, 66, '#4a2434', ink, 2); (p.lit = []).push([26, 218, w - 52, 12]); for (let x = 30; x < w - 28; x += 12) E(p, x, 222, 2.4, 2.4, '#ffe890');
      const t = iconPB('farm_tins'); for (const x of [34, 74, 114]) p.blit(t, x, 244); beam(p, 18, 260, w - 36, 9, honey); R(p, 22, 269, w - 44, 26, '#3f7ab0'); for (let x = 28; x < w - 28; x += 16) E(p, x + 6, 282, 5, 5, '#f2c23a'); plaque(p, w / 2, 176, 136, 'fair', '#7a2a3a'); put(p, 'decor_farm_duck', w - 52, 230);
    },
    garden(p) { for (let x = 0; x < p.w; x += 14) { R(p, x + 2, 254, 5, 24, '#e8d8b8'); R(p, x + 2, 254, 1, 24, '#fff6e0'); Q(p, [[x + 2, 254], [x + 4, 250], [x + 7, 254]], '#e8d8b8'); } R(p, 0, 260, p.w, 3, '#d0bc94'); R(p, 0, 270, p.w, 3, '#d0bc94'); plaque(p, p.w / 2, 226, 116, 'garden', '#3f6a34'); for (const x of [p.w / 2 - 48, p.w / 2 + 44]) R(p, x, 246, 4, 14, oak); },
    orchard(p) {
      for (const [x, r] of [[46, 36], [110, 42], [178, 36]]) { Harbour.tree(p, x, 296, r, 'summer'); for (let i = 0; i < 13; i++) { const a = i * 2.4, d = Math.sqrt(i / 13) * r * .9; const X = x + Math.cos(a) * d, Y = 296 - r * 1.85 + Math.sin(a) * d * .66; E(p, X, Y, 3.4, 3.4, '#8e1f22'); E(p, X - .5, Y - .5, 2.4, 2.4, '#e2443a'); p.set(X - 1, Y - 1, '#ffb0a0'); } }
      for (let i = 0; i < 9; i++) R(p, 130, 222 + i * 8, 14, 2, '#b87a3a'); L(p, 130, 294, 132, 216, oak); L(p, 144, 294, 142, 216, oak); crate(p, 64, 279, 30, 'farm_apple', 2); plaque(p, 112, 236, 120, 'orchard', '#7a2a2a'); for (const x of [58, 164]) R(p, x, 256, 3, 40, oak);
    },
    barn(p) {
      const w = p.w, m = w / 2; Q(p, [[4, 180], [30, 132], [m, 104], [w - 30, 132], [w - 4, 180]], '#6a2a2a'); Q(p, [[14, 180], [36, 138], [m, 112], [w - 36, 138], [w - 14, 180]], '#c23e30'); box(p, 14, 178, w - 28, 118, '#c23e30', ink, 2); for (let x = 20; x < w - 18; x += 9) { R(p, x, 180, 1, 114, '#94281f'); R(p, x + 1, 180, 1, 114, '#dc6650'); } beam(p, 8, 176, w - 16, 7, cream);
      win(p, m - 17, 130, 34, 34, cream); box(p, m - 34, 212, 68, 84, '#5a2420', cream, 3); Q(p, [[m - 31, 293], [m - 31, 268], [m + 31, 268], [m + 31, 293]], '#d8a83a'); (p.lit = p.lit || []).push([m - 30, 216, 60, 40]); for (const d of [-1, 1]) { const x = m + d * 51 - 16; box(p, x, 212, 32, 84, '#a83428', cream, 3); L(p, x + 3, 215, x + 28, 292, cream); L(p, x + 28, 215, x + 3, 292, cream); }
      const c = m; E(p, c, 262, 19, 13, '#fbf6ec'); E(p, c - 8, 258, 7, 6, '#3a3034'); E(p, c + 9, 265, 6, 5, '#3a3034'); for (const x of [-14, -8, 8, 14]) R(p, c + x, 272, 4, 22, '#e8dfd0'); R(p, c - 30, 246, 15, 17, '#fbf6ec'); R(p, c - 30, 246, 6, 9, '#3a3034'); R(p, c - 32, 257, 13, 8, '#f2a8a8'); p.set(c - 22, 252, '#1a1426'); R(p, c - 14, 246, 4, 3, '#3a3034'); E(p, c + 6, 274, 5, 3, '#f2a8a8');
      plaque(p, m, 188, 130, 'barn', '#6a2222'); hay(p, 4, 270, 34, 26); hay(p, w - 38, 272, 34, 24);
    },
    coop(p) {
      const w = p.w; for (const x of [28, w - 34]) R(p, x, 270, 6, 26, oak); box(p, 18, 210, w - 36, 64, '#e8c074', ink, 2); for (let y = 218; y < 272; y += 8) R(p, 20, y, w - 40, 1, '#b88a44'); Q(p, [[6, 214], [w / 2, 168], [w - 6, 214]], '#8a4a3a'); for (let y = 176; y < 212; y += 6) L(p, w / 2 - (y - 168) * 1.3, y, w / 2 + (y - 168) * 1.3, y, '#a8644e');
      win(p, w - 60, 224, 30, 30, wood); box(p, 32, 230, 28, 44, '#3a2420', wood, 2); Q(p, [[34, 274], [58, 274], [26, 296], [6, 296]], honey); for (let i = 0; i < 5; i++) L(p, 32 - i * 5, 276 + i * 4, 55 - i * 5, 276 + i * 4, oak); plaque(p, w / 2, 194, 108, 'coop', '#6a3a2a');
      for (let i = 0; i < 3; i++) { E(p, 76 + i * 9, 292, 4, 3, i === 1 ? '#fff8ea' : '#e8c8a0'); } R(p, 70, 293, 32, 3, '#d8a83a');
    },
    field(p) {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 8 + i * 17 + r * 5, y = 268 + r * 12; E(p, x, y, 9, 3.4, r % 2 ? '#7a4a2c' : '#8a5634'); if ((i + r) % 4 !== 2) { L(p, x, y - 1, x - 3, y - 8, '#4a9a3a'); L(p, x, y - 1, x, y - 10, '#6aba4a'); L(p, x, y - 1, x + 3, y - 8, '#3a7a2a'); R(p, x - 1, y - 2, 3, 2, '#e67a26'); } else { E(p, x, y - 1, 7, 3, '#4a2a1c'); if (r === 1) { E(p, x, y - 6, 4.4, 5, '#5a4a52'); R(p, x - 1, y - 6, 2, 2, '#f2808a'); p.set(x - 2, y - 8, '#fff'); p.set(x + 2, y - 8, '#fff'); } } }
      const s = iconPB('decor_farm_scarecrow'); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const v = s.get(i >> 1, j >> 1); if (v >>> 24) p.set(48 + i, 200 + j, v); } plaque(p, 80, 176, 120, 'field', '#5a3a22'); for (const x of [26, 130]) R(p, x, 196, 4, 70, oak);
    },
    tractor(p) {
      facade(p, '#9aa0a4', 182, '#5a4a3a'); roof(p, 156, 26, '#6a7a5a', 14); plaque(p, p.w / 2, 164, 134, 'tractor', '#3f4a34'); box(p, 20, 200, p.w - 40, 96, '#4a3a34', ink, 2); (p.lit = []).push([24, 204, p.w - 48, 20]); R(p, 24, 204, p.w - 48, 20, '#d8a85a');
      const s = iconPB('farm_tractor'); for (let j = 0; j < 80; j++) for (let i = 0; i < 80; i++) { const v = s.get(i / 5 | 0, j / 5 | 0); if (v >>> 24) p.set(40 + i, 217 + j, v); } barrel(p, 128, '#c8423a');
    },
    lake(p) {
      for (const x of [6, 46, 86, 126]) { R(p, x, 270, 6, 30, '#5a3424'); R(p, x, 270, 2, 30, '#8a5a3a'); } beam(p, 0, 288, 140, 8, honey); for (let x = 6; x < 138; x += 12) R(p, x, 289, 1, 6, oak); for (const x of [10, 124]) beam(p, x, 262, 5, 28, wood); R(p, 10, 268, 116, 2, '#c89a68');
      for (const x of [50, 86]) R(p, x, 232, 4, 36, oak); plaque(p, 70, 222, 118, 'lake', '#20566a'); const r = p; for (let i = 0; i < 9; i++) { const x = 142 + i * 5; L(r, x, 298, x + 2, 262 + (i * 7) % 16, '#5a8a3a'); if (i % 2) R(r, x + 1, 256 + (i * 7) % 16, 3, 9, '#7a4a22'); }
    }
  };
  const BW = { road: 184, greengrocer: 160, dairy: 160, cafe: 170, home: 168, wear: 156, flowers: 150, books: 124, mill: 180, board: 107, fair: 170, garden: 196, orchard: 224, barn: 220, coop: 150, field: 160, tractor: 160, lake: 190 };
  const building = id => { const key = 'farm:b:' + id + ':' + I18N.lang; const c = Atlas.get(key, () => { const p = new PB(BW[id], H); B[id](p); const cv = p.canvas(); cv.lit = p.lit || []; return cv; }); return c; };

  /* ================= arka plan ve zemin ================= */
  const far = () => Atlas.get('farm:far', () => {                        // paralaks .15
    const w = 1300, p = new PB(w, 190);
    for (let x = 0; x < w; x++) { const h = 62 + Math.sin(x * .011) * 22 + fbm(x * .02, 7, 3) * 34; const y = 190 - h | 0; R(p, x, y, 1, 190 - y, '#9cc4ae'); R(p, x, y, 1, 3, '#bcdcbc'); }
    for (let x = 0; x < w; x++) { const h = 30 + Math.sin(x * .017 + 2) * 14 + fbm(x * .03, 19, 3) * 26; const y = 190 - h | 0, f = Math.floor((x + Math.sin(y) * 4) / 70) % 3; R(p, x, y, 1, 190 - y, ['#8cb468', '#d0b85a', '#a4c06a'][f]); R(p, x, y, 1, 2, ['#b4d488', '#f0dc88', '#c8dc90'][f]); }
    for (let i = 0; i < 60; i++) { const x = ihash(i, 1, 1) * w | 0, y = 152 + ihash(i, 2, 1) * 26; E(p, x, y, 5, 5, '#5a8a4e'); E(p, x - 1, y - 2, 3, 3, '#7aaa5e'); }
    return p;
  });
  const mid = () => Atlas.get('farm:mid', () => {                        // paralaks .45: buğday tarlaları, çitler, uzak evler
    const w = 2400, p = new PB(w, 110);
    for (let x = 0; x < w; x++) { const y = 34 + Math.sin(x * .009) * 12 + Math.sin(x * .023) * 5 | 0, f = Math.floor(x / 210) % 4; const c = ['#e0b23e', '#8cb04a', '#ecc95a', '#a8bc52'][f]; for (let j = y; j < 110; j++) p.set(x, j, (x + (j - y) * 2) % 9 < 2 ? dark(c, .14) : (x * 3 + j) % 11 === 0 ? light(c, .28) : c); R(p, x, y, 1, 2, light(c, .4)); if (x % 210 < 3) R(p, x, y - 6, 1, 116, '#5a8a44'); }
    for (const x of [150, 760, 1330, 1980]) { R(p, x, 22, 34, 24, '#f2e4c4'); Q(p, [[x - 5, 24], [x + 17, 6], [x + 39, 24]], '#b8482e'); R(p, x + 6, 30, 6, 7, '#8ab8d0'); R(p, x + 20, 32, 7, 14, '#7a4a2a'); Harbour.leaves(p, x + 54, 28, 14, 'summer', x); R(p, x + 52, 38, 4, 12, '#6a4428'); }
    for (let i = 0; i < 24; i++) { const x = i * 100 + ihash(i, 5, 5) * 50; if (i % 3 === 0) { E(p, x, 66, 11, 9, '#a8741e'); E(p, x, 65, 9.6, 7.8, '#f0c24e'); E(p, x, 65, 5, 4, '#d09a30'); E(p, x, 65, 2, 1.6, '#f6d67a'); } }
    return p;
  });
  const ground = () => Atlas.get('farm:ground', () => {                  // 640 px yinelenen şerit; y=0 kaldırım çizgisinin 8 px üstü
    const p = new PB(640, 90);
    for (let x = 0; x < 640; x++) { const a = 2 + (ihash(x >> 1, 1, 1) * 4 | 0); R(p, x, a, 1, 10, '#6fa044'); R(p, x, a, 1, 2, '#9ccc5c'); }
    R(p, 0, 8, 640, 82, '#d8b27a'); R(p, 0, 8, 640, 2, '#f0d6a0'); R(p, 0, 30, 640, 60, '#c89e68');
    for (let i = 0; i < 260; i++) { const x = ihash(i, 1, 9) * 640 | 0, y = 11 + ihash(i, 2, 9) * 60 | 0; R(p, x, y, 2 + ihash(i, 3, 9) * 6, 1, i % 3 ? '#b88c58' : '#f0d8a8'); }
    for (let i = 0; i < 26; i++) { const x = ihash(i, 6, 9) * 630 | 0, y = 14 + ihash(i, 7, 9) * 40 | 0; E(p, x, y, 3, 2, '#a89a88'); E(p, x - .5, y - .5, 2, 1.2, '#d8ccb8'); }
    for (let x = 0; x < 640; x++) { const a = 40 + (ihash(x >> 1, 4, 1) * 5 | 0); R(p, x, a, 1, 50, '#5f9440'); R(p, x, a, 1, 2, '#8cc054'); } for (let i = 0; i < 70; i++) { const x = ihash(i, 8, 9) * 636 | 0, y = 50 + ihash(i, 9, 9) * 32 | 0; R(p, x, y, 1, 3, '#86ba50'); if (i % 4 === 0) R(p, x, y - 1, 2, 2, ['#fff', '#f6d03a', '#f28ab0'][i % 3]); }
    return p;
  });
  const lampSprite = () => Atlas.get('farm:lamp', () => { const p = new PB(19, H); lampPost(p, 9); return p; });
  const treeSprite = i => Atlas.get('farm:tree' + i, () => { const p = new PB(96, H); Harbour.tree(p, 48, 296, 27 + i * 4, 'summer'); return p; });
  const fence = () => Atlas.get('farm:fence', () => { const p = new PB(64, 40); for (let x = 2; x < 64; x += 21) { beam(p, x, 6, 6, 34, wood); } beam(p, 0, 12, 64, 6, honey); beam(p, 0, 26, 64, 6, honey); return p; });
  /* tavuk: 2 kare */
  const hen = (f, c) => Atlas.get('farm:hen' + f + c, () => { const p = new PB(18, 16), k = c ? '#c8743a' : '#fbf6ec'; E(p, 8, 8, 6, 4.4, k); Q(p, [[1, 3], [5, 6], [3, 9]], dark(k, .15)); const y = f ? 6 : 2; E(p, 13, y + 2, 2.6, 3, k); R(p, 12, y - 2, 3, 2, '#d8302a'); R(p, 15, y + 2, 2, 1, '#f2b020'); p.set(14, y + 1, '#1a1426'); R(p, 6, 12, 1, 3, '#e09a20'); R(p, 10, 12, 1, 3, '#e09a20'); p.outline(null, .5); return p; });
  /* bahçe: bir tarla karesi; k = büyüme 0…1 */
  const plot = (crop, k, wet) => { const s = !crop ? 0 : k >= 1 ? 3 : k > .5 ? 2 : 1; return Atlas.get('farm:plot:' + crop + s + (wet ? 'w' : ''), () => {
    const p = new PB(34, 34); E(p, 17, 28, 16, 5, '#5a3420'); E(p, 17, 27, 15, 4.2, wet ? '#6a4028' : '#94603a'); for (let i = 0; i < 4; i++) R(p, 5 + i * 7, 26 + i % 2 * 2, 5, 1, wet ? '#4e2c1c' : '#b88454');
    if (s) for (const x of [9, 17, 25]) { const h = [0, 4, 10, 15][s]; L(p, x, 27, x, 27 - h, '#4a8a3a'); for (let j = 2; j < h; j += 4) { Q(p, [[x, 26 - j], [x - 5, 23 - j], [x - 3, 27 - j]], '#5aa844'); Q(p, [[x, 25 - j], [x + 5, 22 - j], [x + 3, 26 - j]], '#7cc85a'); } if (s === 1) { p.set(x - 1, 22, '#8ad860'); p.set(x + 1, 22, '#8ad860'); } }
    if (s === 3) { const q = iconPB('ing_' + crop); p.blit(q, 1, 12); p.blit(q, 17, 12); }
    p.outline(null, .5); return p; }); };
  /* yel değirmeni kanatları */
  function blades(g, x, y, t) {
    g.save(); g.translate(Math.round(x), Math.round(y)); const a = SETTINGS.reduced ? .4 : t * .5;
    for (let i = 0; i < 4; i++) { const c = Math.cos(a + i * Math.PI / 2), s = Math.sin(a + i * Math.PI / 2); for (let r = 4; r < 62; r += 2) { g.fillStyle = '#6a4028'; g.fillRect(Math.round(c * r) - 1, Math.round(s * r) - 1, 3, 3); if (r > 14) for (let k = 3; k < 14; k += 2) { g.fillStyle = r % 12 < 2 || k > 11 ? '#a87a4a' : '#fff6e0'; g.fillRect(Math.round(c * r - s * k), Math.round(s * r + c * k), 2, 2); } } }
    g.fillStyle = ink; g.fillRect(-4, -4, 9, 9); g.fillStyle = gold; g.fillRect(-2, -2, 5, 5); g.restore();
  }

  /* ================= akşam / gece ================= */
  const TINT = { evening: '#ffd2b4', night: '#7e88c6' }, PEOPLE = { evening: '#ffe6d2', night: '#d0d4f0' }, SHORE = { evening: '#ffd8bc', night: '#7480ba' };
  function multiply(g, col) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
  const shade = (g, dp) => { if (dp !== 'day') multiply(g, TINT[dp]); };
  const toned = new Map();
  function tone(sp, dp, col) { if (dp === 'day') return sp; const key = dp + (col || ''); let m = toned.get(key); if (!m) toned.set(key, m = new WeakMap()); let c = m.get(sp); if (!c) { const [o, x] = mkCanvas(sp.width, sp.height); x.drawImage(sp, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; x.globalCompositeOperation = 'multiply'; x.fillStyle = (col === 'shore' ? SHORE : PEOPLE)[dp]; x.fillRect(0, 0, sp.width, sp.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(sp, 0, 0); m.set(sp, c = o); } return c; }
  function person(g, look, pose, x, footY, flip, dp) { const sp = tone(personSprite(look, pose, flip), dp || 'day'); g.fillStyle = 'rgba(48,28,30,.28)'; g.fillRect(Math.round(x) - 7, footY - 1, 14, 2); g.drawImage(sp, Math.round(x - CH_W / 2), Math.round(footY - 30)); }
  const glow = (r, col) => Atlas.get('farm:glow' + r + col, () => { const [c, x] = mkCanvas(r * 2, r * 2); x.fillStyle = col; for (let k = 12; k >= 1; k--) { x.globalAlpha = .04; const q = r * k / 12; for (let y = -q; y < q; y += 2) { const w = Math.floor(Math.sqrt(q * q - y * y) / 2) * 2; x.fillRect(r - w, Math.round(r + y), w * 2, 2); } } return c; });

  /* ================= göl ================= */
  const SURF = 236;
  const lakeFar = () => Atlas.get('farm:lakefar', () => {
    const w = 900, p = new PB(w, 130);
    for (let x = 0; x < w; x++) { const y = 130 - (58 + Math.sin(x * .013) * 20 + fbm(x * .02, 31, 3) * 34) | 0; R(p, x, y, 1, 130 - y, '#8cb8a0'); R(p, x, y, 1, 3, '#b0d4b4'); }
    for (let x = 0; x < w; x++) { const y = 130 - (22 + Math.sin(x * .021 + 1) * 8 + fbm(x * .04, 11, 3) * 14) | 0; R(p, x, y, 1, 130 - y, '#6a9a4e'); R(p, x, y, 1, 2, '#98c468'); }
    for (let i = 0; i < 46; i++) { const x = i * 20 + ihash(i, 1, 4) * 12; Harbour.leaves(p, x, 112 - ihash(i, 2, 4) * 6, 8 + ihash(i, 3, 4) * 7, 'summer', i); } R(p, 0, 122, w, 8, '#d8c284'); R(p, 0, 122, w, 1, '#f4e4ac');
    for (const x of [400, 770]) { R(p, x, 96, 30, 24, '#c84a3a'); Q(p, [[x - 4, 98], [x + 15, 82], [x + 34, 98]], '#6a3030'); R(p, x + 11, 106, 8, 14, '#fff0d0'); }
    return p;
  });
  /* kıyı parçaları: 0 sazlık kıyısı, 1 ahşap iskele, 2 sandal */
  const shore = i => Atlas.get('farm:shore' + i, () => {
    const top = SURF - 14, p = new PB(300, 360 - top + 140), y0 = 140;
    if (i === 0) { for (let x = 0; x < 300; x++) { const k = x > 186 ? (x - 186) / 114 : 0, y = y0 + (k * k * 150 + Math.sin(x * .3) * k * 3) | 0; if (k) { R(p, x, y, 1, 200, '#8a6238'); R(p, x, y, 1, 2, x < 214 ? '#6aa044' : '#a08048'); continue; } R(p, x, y, 1, 200, '#8a6238'); R(p, x, y, 1, 5, '#6aa044'); R(p, x, y, 1, 2, '#9ccc5c'); R(p, x, y + 5, 1, 2, '#6a4628'); } for (let j = 0; j < 60; j++) R(p, ihash(j, 1, 3) * 190, y0 + 12 + ihash(j, 2, 3) * 110, 4, 2, j % 2 ? '#a87c4c' : '#6a4628'); for (let j = 0; j < 16; j++) { const x = 206 + j * 4, h = 30 + (j * 11) % 26; L(p, x, y0 + 40, x + 3, y0 + 14 - h, '#5a8a3a'); if (j % 2) R(p, x + 2, y0 + 8 - h, 3, 10, '#7a4a22'); } Harbour.tree(p, 60, y0 + 1, 34, 'summer'); }
    if (i === 1) { for (const x of [16, 76, 136, 206]) { R(p, x, y0, 9, 190, '#5a3424'); R(p, x, y0, 3, 190, '#8a5a3a'); } beam(p, 0, y0, 236, 9, honey); for (let x = 8; x < 234; x += 14) R(p, x, y0 + 1, 1, 7, oak); for (const x of [8, 104]) beam(p, x, y0 - 24, 6, 25, wood); R(p, 10, y0 - 20, 98, 3, '#c89a68'); box(p, 126, y0 - 14, 26, 14, '#c89050'); put(p, 'fishI', 131, y0 - 22); R(p, 226, y0 - 34, 4, 34, wood); box(p, 220, y0 - 46, 16, 14, '#ffe08a', ink, 2); }
    if (i === 2) { Q(p, [[96, y0 - 3], [262, y0 - 3], [246, y0 + 26], [116, y0 + 26]], '#8a4a2e'); Q(p, [[100, y0], [258, y0], [250, y0 + 14], [108, y0 + 14]], '#d8784a'); R(p, 94, y0 - 5, 170, 5, '#f0c890'); R(p, 94, y0, 170, 1, ink); R(p, 118, y0 + 18, 126, 3, '#fff0d0'); for (const x of [128, 226]) R(p, x, y0 - 8, 22, 4, honey); L(p, 110, y0 - 8, 74, y0 + 34, wood); L(p, 111, y0 - 8, 75, y0 + 34, honey); }
    return p;
  });
  return { PAL, SURF, H, G0, BW, building, far, mid, ground, lampSprite, treeSprite, fence, hen, plot, blades, shade, tone, person, glow, multiply, lakeFar, shore, box, beam };
})();
window.FarmArt = FarmArt;
