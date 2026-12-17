/* Scene art at the 480x270 logical raster: six shop tiers, street through the
 * window (with paradox overlays), six lab tiers, six era rifts, menu exterior.
 * Static layers are painted once into cached canvases; only small animated
 * parts are drawn per frame. */
(function (G) {
  'use strict';
  const CS = G.CS, Art = CS.Art;
  const Sc = Art.Scenes = {};
  const W = 480, H = 270;
  Sc.W = W; Sc.H = H;
  const cache = {};
  const memo = (k, f) => cache[k] || (cache[k] = f());
  Sc.clear = () => { for (const k in cache) delete cache[k]; };

  /* ---------- shop tiers ---------- */
  const SHOP = [
    { wall: '#6a5444', wall2: '#5d4a3c', trim: '#4a3628', counter: '#7a5434', top: '#9a6c44', floor: '#5a4030', shelf: '#7d5a3a', accent: '#b08850', glass: 0 },
    { wall: '#7d5f4a', wall2: '#6f5242', trim: '#4f3a2a', counter: '#80542f', top: '#a8723f', floor: '#61442f', shelf: '#8a6038', accent: '#c89a5a', glass: 0 },
    { wall: '#3f6a6a', wall2: '#365c5c', trim: '#5a3a24', counter: '#6a3c22', top: '#9a5c32', floor: '#5a3a26', shelf: '#7a4a2a', accent: '#d0a860', glass: 0 },
    { wall: '#3d5c44', wall2: '#33503b', trim: '#4a2e1c', counter: '#5a3420', top: '#8a5030', floor: '#4a3020', shelf: '#6a3e22', accent: '#e0b858', glass: 1 },
    { wall: '#6a2a34', wall2: '#5a222c', trim: '#3a1c18', counter: '#4a2418', top: '#7a3a24', floor: '#3e2418', shelf: '#5a2e1c', accent: '#ecc45a', glass: 1 },
    { wall: '#1e2a4a', wall2: '#18223e', trim: '#0e1428', counter: '#d8d2c4', top: '#ece8dc', floor: '#2a2438', shelf: '#3a3050', accent: '#e8b838', glass: 1 },
  ];
  Sc.SHOP = SHOP;
  Sc.WIN = { x: 26, y: 38, w: 104, h: 80 };
  /* shelf slots for inventory display: [x, y(bottom)] 24px icons */
  Sc.SLOTS = (() => {
    const s = [];
    for (let i = 0; i < 4; i++) s.push([24 + i * 28, 172]);
    [72, 120, 168].forEach((y) => { for (let i = 0; i < 5; i++) s.push([336 + i * 26, y]); });
    return s;
  })();

  function wallPattern(p, lv, T) {
    const r = p.rng;
    if (lv === 0) {
      p.vgrad(0, 0, W, 182, [Art.mix(T.wall, '#000', 0.25), T.wall, Art.mix(T.wall, '#000', 0.12)]);
      for (let i = 0; i < 26; i++) { const x = r.int(0, W), y = r.int(0, 170); p.dither(x, y, r.int(6, 26), r.int(4, 14), T.wall, T.wall2, 0.5); }
      // cracks
      [[150, 20], [300, 90], [420, 30], [60, 150]].forEach(([x, y]) => { let cx = x, cy = y; for (let k = 0; k < 22; k++) { p.px(cx, cy, Art.mix(T.wall, '#000', 0.4)); cx += r.int(-1, 1); cy += 1; } });
      p.rect(0, 176, W, 6, T.trim);
    } else if (lv === 1) {
      p.vgrad(0, 0, W, 182, [Art.mix(T.wall, '#000', 0.2), T.wall]);
      for (let x = 0; x < W; x += 12) p.dither(x, 0, 4, 176, T.wall, T.wall2, 0.75);
      for (let x = 6; x < W; x += 12) for (let y = 8; y < 176; y += 16) p.px(x, y, T.accent, 0.5);
      p.rect(0, 0, W, 4, T.trim); p.rect(0, 174, W, 8, T.trim); p.rect(0, 174, W, 1, Art.mix(T.trim, '#fff', 0.2));
    } else if (lv === 2) {
      p.vgrad(0, 0, W, 120, [Art.mix(T.wall, '#000', 0.25), T.wall]);
      for (let y = 6; y < 118; y += 12) for (let x = (y / 12 % 2) * 8; x < W; x += 16) { p.px(x, y, T.accent, 0.6); p.px(x - 1, y + 1, T.wall2); p.px(x + 1, y + 1, T.wall2); p.px(x, y + 2, T.accent, 0.4); }
      p.planks(0, 120, W, 62, T.trim, 62, 3);
      for (let x = 4; x < W; x += 40) p.box(x, 128, 34, 44, Art.mix(T.trim, '#fff', 0.06), Art.mix(T.trim, '#fff', 0.2), Art.mix(T.trim, '#000', 0.35));
      p.rect(0, 118, W, 3, T.accent);
    } else if (lv === 3) {
      p.vgrad(0, 0, W, 182, [Art.mix(T.wall, '#000', 0.3), T.wall, Art.mix(T.wall, '#000', 0.1)]);
      for (let y = 4; y < 170; y += 14) for (let x = (y / 14 % 2) * 10; x < W; x += 20) {
        p.poly([x, y - 4, x + 4, y, x, y + 4, x - 4, y], T.wall2); p.px(x, y, T.accent, 0.5);
      }
      p.rect(0, 0, W, 6, T.trim); p.rect(0, 6, W, 1, T.accent);
      p.planks(0, 150, W, 32, T.trim, 32, 5); p.rect(0, 150, W, 2, T.accent);
    } else if (lv === 4) {
      p.vgrad(0, 0, W, 182, [Art.mix(T.wall, '#000', 0.35), T.wall, Art.mix(T.wall, '#000', 0.15)]);
      for (let x = 0; x < W; x += 30) { p.rect(x, 0, 1, 150, Art.mix(T.wall, T.accent, 0.25)); }
      for (let x = 15; x < W; x += 30) for (let y = 10; y < 150; y += 20) { p.circle(x, y, 2, T.wall2); p.px(x, y, T.accent, 0.6); }
      p.rect(0, 0, W, 5, T.trim); p.rect(0, 5, W, 2, T.accent); p.rect(0, 148, W, 2, T.accent);
      p.planks(0, 150, W, 32, T.trim, 32, 9);
    } else {
      p.vgrad(0, 0, W, 182, ['#0e1428', T.wall, '#141c34']);
      // brass gear motifs
      [[60, 40], [140, 120], [420, 60], [320, 140], [470, 150], [10, 110]].forEach(([x, y], i) => {
        const r0 = 10 + (i % 3) * 4; p.ring(x, y, r0, 2, Art.mix(T.wall, T.accent, 0.35));
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; p.rect(Math.round(x + Math.cos(a) * (r0 + 1)) - 1, Math.round(y + Math.sin(a) * (r0 + 1)) - 1, 3, 3, Art.mix(T.wall, T.accent, 0.35)); }
        p.circle(x, y, 2, Art.mix(T.wall, T.accent, 0.3));
      });
      for (let x = 0; x < W; x += 24) p.rect(x, 0, 1, 176, Art.mix(T.wall, '#6a8ad0', 0.12));
      p.rect(0, 0, W, 4, T.accent); p.rect(0, 172, W, 10, '#2e2a40'); p.rect(0, 172, W, 2, T.accent);
    }
  }

  function windowFrame(p, lv, T) {
    const { x, y, w, h } = Sc.WIN;
    const fr = lv >= 4 ? T.accent : Art.mix(T.trim, '#fff', 0.1);
    // clear glass area (transparent) so the street shows through
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = ((y + j) * W + (x + i)) * 4; p.d[k + 3] = 0; }
    p.rect(x - 5, y - 5, w + 10, 5, fr).rect(x - 5, y + h, w + 10, 7, fr).rect(x - 5, y, 5, h, fr).rect(x + w, y, 5, h, fr);
    p.rect(x - 7, y + h + 4, w + 14, 4, Art.mix(fr, '#000', 0.25));
    p.rect(x + w / 2 - 1, y, 3, h, fr).rect(x, y + h / 2 - 1, w, 2, fr);
    p.rect(x - 5, y - 5, w + 10, 1, Art.mix(fr, '#fff', 0.3));
    if (lv >= 4) { // velvet curtains
      const cc = lv === 5 ? '#3a4aa0' : '#8a1e2a';
      for (let j = 0; j < h + 14; j++) { const sw = Math.max(4, 14 - Math.floor(j / 9)); p.rect(x - 12, y - 10 + j, sw, 1, Art.mix(cc, '#000', (j % 6 < 3) ? 0.1 : 0.3)); p.rect(x + w + 12 - sw, y - 10 + j, sw, 1, Art.mix(cc, '#000', (j % 6 < 3) ? 0.1 : 0.3)); }
      p.rect(x - 14, y - 12, w + 28, 4, T.accent);
    }
    // glass reflections (semi transparent streaks)
    for (let k = 0; k < 2; k++) for (let j = 0; j < 30; j++) { const xx = x + 10 + k * 52 + j, yy = y + 4 + j; if (xx < x + w) { const i = (yy * W + xx) * 4; p.d[i] = 255; p.d[i + 1] = 255; p.d[i + 2] = 255; p.d[i + 3] = 34; } }
  }

  function shelves(p, lv, T) {
    const sh = T.shelf, dk = Art.mix(sh, '#000', 0.4), lt = Art.mix(sh, '#fff', 0.2);
    // left low shelf under window
    if (lv === 0) { // crates
      p.planks(16, 150, 124, 26, sh, 9, 11); p.rect(16, 150, 124, 1, lt); p.rect(16, 175, 124, 1, dk);
      p.rect(76, 150, 2, 26, dk);
    } else { p.box(16, 172, 124, 5, sh, lt, dk); p.rect(20, 177, 4, 4, dk); p.rect(132, 177, 4, 4, dk); }
    // right unit
    const x0 = 328, x1 = 468;
    p.rect(x0, 20, x1 - x0, 158, Art.mix(sh, '#000', 0.55));
    p.box(x0 - 4, 16, 6, 162, sh, lt, dk); p.box(x1 - 2, 16, 6, 162, sh, lt, dk);
    p.box(x0 - 6, 12, x1 - x0 + 14, 6, sh, lt, dk);
    [72, 120, 168].forEach((y) => p.box(x0, y, x1 - x0, 6, sh, lt, dk));
    if (lv >= 3) { [72, 120, 168].forEach((y) => p.rect(x0, y, x1 - x0, 1, T.accent)); }
    if (lv >= 5) { // glass doors hint
      for (let j = 20; j < 168; j += 2) p.px(x0 + 70, j, '#9ab4d8', 0.25);
    }
  }

  function centerPiece(p, lv, T) {
    const cx = 240;
    if (lv === 0) { // hand-painted plank sign with hourglass doodle
      p.planks(196, 20, 88, 26, '#8a6a44', 13, 21); p.rect(196, 20, 88, 1, '#b09060'); p.rect(196, 45, 88, 1, '#3a2a1a');
      p.line(204, 26, 204, 40, '#2a1a10'); p.line(276, 26, 276, 40, '#2a1a10');
      p.poly([226, 25, 254, 25, 240, 33], '#e8d8b0'); p.poly([240, 33, 226, 41, 254, 41], '#e8d8b0'); p.rect(238, 30, 4, 6, '#c89a5a');
      p.line(240, 6, 200, 20, '#3a2a1a'); p.line(240, 6, 280, 20, '#3a2a1a');
      return;
    }
    // clock: size grows with level
    const r = [0, 14, 18, 20, 24, 34][lv], cy = lv === 5 ? 46 : 34;
    const rim = lv >= 3 ? T.accent : '#a07a4a';
    if (lv >= 2) { p.rect(cx - 4, cy + r, 8, lv >= 4 ? 40 : 26, Art.mix(T.trim, '#000', 0.1)); p.circle(cx, cy + r + (lv >= 4 ? 40 : 26), 5, rim); }
    p.circle(cx, cy, r + 3, Art.mix(rim, '#000', 0.35)); p.circle(cx, cy, r + 1, rim); p.circle(cx, cy, r - 2, '#efe6cf');
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; p.px(Math.round(cx + Math.cos(a) * (r - 5)), Math.round(cy + Math.sin(a) * (r - 5)), '#3a2a22'); if (r > 20) p.px(Math.round(cx + Math.cos(a) * (r - 6)), Math.round(cy + Math.sin(a) * (r - 6)), '#3a2a22'); }
    if (lv === 5) { // gears around the grand clock
      [[cx - 46, 30, 9], [cx + 46, 30, 9], [cx - 38, 66, 6], [cx + 38, 66, 6]].forEach(([x, y, rr]) => { p.ring(x, y, rr, 3, T.accent); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; p.rect(Math.round(x + Math.cos(a) * rr) - 1, Math.round(y + Math.sin(a) * rr) - 1, 3, 3, T.accent); } });
    }
    if (lv >= 3 && lv < 5) { // framed paintings flanking
      [[170, 40], [290, 40]].forEach(([x, y]) => {
        p.box(x - 16, y - 18, 32, 30, T.accent, Art.mix(T.accent, '#fff', 0.3), Art.mix(T.accent, '#000', 0.4));
        p.vgrad(x - 13, y - 15, 26, 24, lv === 3 ? ['#7aa0c8', '#d8c8a0', '#6a8a50'] : ['#2a1a30', '#a05040', '#e0a060'], 4);
        p.circle(x + (lv === 3 ? 5 : -4), y - 7, 3, lv === 3 ? '#f8f0c0' : '#f0d070');
      });
    }
  }

  function lights(p, lv, T) {
    const x = 160;
    if (lv === 0) { p.line(x, 0, x, 22, '#2a2020'); p.rect(x - 2, 22, 5, 4, '#5a5048'); p.circle(x, 29, 3, '#fff0b0'); }
    else if (lv < 3) { p.line(x, 0, x, 18, '#2a2020'); p.poly([x - 10, 26, x + 10, 26, x + 5, 18, x - 5, 18], '#3a5a3a'); p.rect(x - 2, 26, 5, 3, '#fff0b0'); }
    else { // chandelier
      p.line(x, 0, x, 14, T.accent); p.rect(x - 16, 18, 33, 2, T.accent); p.rect(x - 1, 14, 3, 6, T.accent);
      [-16, -8, 0, 8, 16].forEach((o) => { p.rect(x + o - 1, 14, 3, 4, '#f4e8c8'); p.px(x + o, 12, '#ffe060'); p.px(x + o, 11, '#fff4c0'); });
      if (lv >= 4) for (let k = -14; k <= 14; k += 4) p.px(x + k, 22, '#c8e8ff');
    }
  }

  function floor(p, lv, T) {
    p.vgrad(0, 182, W, 20, [Art.mix(T.floor, '#000', 0.35), T.floor]);
    for (let x = -40; x < W + 40; x += 22) p.line(x, 202, 240 + (x - 240) * 0.8, 182, Art.mix(T.floor, '#000', 0.25));
    if (lv >= 2) { const rc = ['#7a2a2a', '#7a2a2a', '#6a2430', '#3a2a5a', '#2a4a6a'][lv - 2] || '#6a2430'; p.rect(150, 186, 180, 14, rc); p.rect(150, 186, 180, 1, T.accent); for (let x = 156; x < 326; x += 8) p.px(x, 192, T.accent); }
  }

  function counterLayer(lv) {
    const T = SHOP[lv], p = new Art.Paint(W, H, 100 + lv);
    const top = T.top, ct = T.counter;
    // counter top surface
    p.rect(0, 196, W, 10, top); p.rect(0, 196, W, 1, Art.mix(top, '#fff', 0.35)); p.rect(0, 205, W, 1, Art.mix(top, '#000', 0.3));
    if (lv === 5) { for (let x = 0; x < W; x += 3) for (let y = 197; y < 205; y++) if ((x * 7 + y * 13) % 23 === 0) p.px(x, y, '#b8b0a0'); p.rect(0, 205, W, 2, T.accent); }
    // front panel
    if (lv === 0) p.planks(0, 206, W, 64, ct, 12, 31);
    else if (lv < 3) { p.vgrad(0, 206, W, 64, [Art.mix(ct, '#000', 0.1), Art.mix(ct, '#000', 0.4)]); for (let x = 10; x < W; x += 70) p.box(x, 214, 58, 48, Art.mix(ct, '#fff', 0.05), Art.mix(ct, '#fff', 0.2), Art.mix(ct, '#000', 0.45)); }
    else if (lv < 5) {
      p.vgrad(0, 206, W, 64, [ct, Art.mix(ct, '#000', 0.45)]);
      // glass display case in the middle
      p.rect(150, 210, 180, 50, '#1a2430'); p.rect(150, 210, 180, 2, T.accent); p.rect(150, 258, 180, 2, T.accent); p.rect(150, 210, 2, 50, T.accent); p.rect(328, 210, 2, 50, T.accent);
      for (let k = 0; k < 6; k++) { const x = 162 + k * 28; p.circle(x + 8, 236, 6, ['#c8a040', '#9ab4c8', '#c86040', '#50a070', '#b088d0', '#e0d0a0'][k]); p.rect(x, 246, 18, 3, '#3a3a4a'); }
      for (let j = 0; j < 40; j++) p.px(160 + j, 212 + j, '#ffffff', 0.18);
      [[10, 140], [340, 130]].forEach(([x, w]) => { for (let k = 0; k < Math.floor(w / 46); k++) p.box(x + k * 46, 216, 40, 44, Art.mix(ct, '#fff', 0.05), Art.mix(ct, '#fff', 0.2), Art.mix(ct, '#000', 0.5)); });
      p.rect(0, 206, W, 2, T.accent);
    } else {
      p.vgrad(0, 206, W, 64, ['#cfc8b8', '#8a8478']);
      for (let x = 0; x < W; x += 60) { p.rect(x, 206, 3, 64, T.accent); }
      for (let x = 30; x < W; x += 60) { p.ring(x, 238, 10, 2, T.accent); p.circle(x, 238, 3, '#38e0f0'); }
      p.rect(0, 206, W, 3, T.accent); p.rect(0, 266, W, 4, T.accent);
    }
    // props on counter (left and right ends)
    if (lv === 0) { p.box(28, 182, 34, 14, '#6a5038', '#8a6a48', '#3a2a1a'); p.rect(32, 186, 26, 1, '#3a2a1a'); } // cash box
    if (lv >= 1) { // ledger book
      p.box(400, 188, 40, 8, '#6a2a2a', '#9a4a3a', '#3a1414'); p.rect(402, 186, 36, 3, '#f0e6c8'); p.rect(419, 186, 2, 3, '#8a7a5a');
    }
    if (lv >= 2) { // cash register
      const x = 30; p.box(x, 166, 56, 30, lv >= 4 ? T.accent : '#8a7a5a', '#e8d8a0', '#4a3a20');
      p.rect(x + 6, 158, 44, 10, '#2a2a2a'); p.rect(x + 8, 160, 40, 6, '#7cd08a');
      for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) p.box(x + 6 + k * 12, 172 + j * 9, 9, 7, '#efe6cf', '#fff', '#8a7a5a');
    } else if (lv === 1) { p.box(30, 180, 30, 16, '#7a6040', '#a08860', '#3a2a1a'); }
    if (lv >= 3) { // brass scale / lamp on the right
      const x = 448; p.rect(x - 1, 160, 3, 36, T.accent); p.rect(x - 14, 160, 29, 2, T.accent);
      p.poly([x - 18, 168, x - 8, 168, x - 13, 162], T.accent); p.poly([x + 8, 168, x + 18, 168, x + 13, 162], T.accent);
      p.rect(x - 8, 194, 17, 3, T.accent);
    } else { p.rect(452, 176, 3, 20, '#4a3a2a'); p.poly([444, 176, 462, 176, 458, 166, 448, 166], '#d8b060'); }
    if (lv === 5) { // chrono-exchange terminal
      p.box(96, 164, 40, 32, '#2a3050', '#4a5a8a', '#101428'); p.rect(100, 168, 32, 18, '#38e0f0'); for (let k = 0; k < 4; k++) p.rect(102, 170 + k * 4, 10 + (k * 7) % 18, 1, '#0e3a4a');
    }
    return p.canvas();
  }

  Sc.shopBack = (lv) => memo('shopB' + lv, () => {
    const T = SHOP[lv], p = new Art.Paint(W, H, 50 + lv);
    wallPattern(p, lv, T);
    floor(p, lv, T);
    shelves(p, lv, T);
    centerPiece(p, lv, T);
    lights(p, lv, T);
    windowFrame(p, lv, T);
    // warm light pool & vignette
    for (let y = 0; y < 200; y++) for (let x = 0; x < W; x++) {
      const dx = (x - 160) / 220, dy = (y - 30) / 170, d = dx * dx + dy * dy;
      if (d < 1 && Art.BAYER[(y & 3) * 4 + (x & 3)] > d) p.px(x, y, '#ffd890', 0.05 + (lv === 5 ? -0.02 : 0));
    }
    return p.canvas();
  });
  Sc.shopFront = (lv) => memo('shopF' + lv, () => counterLayer(lv));

  /* animated pieces of the shop drawn per frame */
  Sc.drawShopAnim = function (g, lv, t) {
    if (lv >= 1) { // clock hands
      const r = [0, 14, 18, 20, 24, 34][lv], cx = 240, cy = lv === 5 ? 46 : 34;
      const hm = t * 0.02, mm = t * 0.25;
      g.fillStyle = '#2a1e1a';
      for (let k = 0; k < r * 0.5; k++) g.fillRect(Math.round(cx + Math.cos(hm - 1.57) * k), Math.round(cy + Math.sin(hm - 1.57) * k), 1, 1);
      for (let k = 0; k < r * 0.75; k++) g.fillRect(Math.round(cx + Math.cos(mm - 1.57) * k), Math.round(cy + Math.sin(mm - 1.57) * k), 1, 1);
      g.fillStyle = '#c8282a'; g.fillRect(cx - 1, cy - 1, 2, 2);
      if (lv >= 2) { // pendulum
        const L = lv >= 4 ? 40 : 26, a = Math.sin(t * 2.2) * 0.25, bx = cx + Math.sin(a) * (L - 6), by = cy + r + Math.cos(a) * (L - 6);
        g.fillStyle = SHOP[lv].accent; g.fillRect(Math.round(bx) - 3, Math.round(by) - 3, 6, 6);
      }
      if (lv === 5) { // rotating gear teeth
        g.fillStyle = '#ffe080';
        [[194, 30, 9, 1], [286, 30, 9, -1], [202, 66, 6, -1.4], [278, 66, 6, 1.4]].forEach(([x, y, rr, s]) => { const a = t * s; g.fillRect(Math.round(x + Math.cos(a) * rr) - 1, Math.round(y + Math.sin(a) * rr) - 1, 2, 2); });
      }
    }
    // dust motes in the light
    g.fillStyle = 'rgba(255,240,200,0.55)';
    for (let i = 0; i < 10; i++) { const x = (160 + Math.sin(t * 0.13 + i * 2.1) * 90 + i * 7) | 0, y = (40 + ((t * 4 + i * 23) % 140)) | 0; g.fillRect(x, y, 1, 1); }
  };

  /* ---------- street through the window ---------- */
  const STREET_W = 104, STREET_H = 80;
  Sc.streetBase = () => memo('street', () => {
    const p = new Art.Paint(STREET_W, STREET_H, 77);
    // far rooftops (transparent sky above)
    const far = '#4a4a6a';
    [[0, 30, 20], [18, 22, 16], [32, 28, 22], [52, 18, 14], [64, 26, 20], [82, 20, 22]].forEach(([x, y, w]) => p.rect(x, y, w, 40, far));
    p.rect(54, 10, 4, 10, far); p.poly([52, 18, 60, 18, 56, 12], far);
    // opposite storefronts
    const bricks = ['#8a4a3a', '#6a5a7a', '#7a6a4a'];
    [[0, 38, 36], [36, 34, 34], [70, 40, 34]].forEach(([x, y, w], i) => {
      p.rect(x, y, w, 60, bricks[i]);
      for (let yy = y + 2; yy < 66; yy += 4) for (let xx = x + ((yy / 4) % 2) * 3; xx < x + w; xx += 6) p.rect(xx, yy, 5, 3, Art.mix(bricks[i], '#000', 0.12));
      p.rect(x, y, w, 2, Art.mix(bricks[i], '#fff', 0.2));
      p.rect(x + 4, y + 6, 8, 9, '#2a3048'); p.rect(x + w - 12, y + 6, 8, 9, '#2a3048');
      p.rect(x + 3, 52, w - 6, 3, ['#c83a3a', '#3a8ac8', '#3ac87a'][i]);
      for (let k = 0; k < w - 6; k += 4) p.rect(x + 3 + k, 55, 2, 2, '#f0e8d8');
      p.rect(x + 6, 58, w - 12, 8, '#3a3a50');
    });
    // sidewalk & road
    p.rect(0, 66, STREET_W, 4, '#9a9488'); p.rect(0, 70, STREET_W, 10, '#5a5650');
    for (let x = 0; x < STREET_W; x += 6) p.rect(x, 74 + (x / 6 % 2), 3, 1, '#4a4640');
    // lamp post
    p.rect(88, 40, 2, 26, '#2a2a30'); p.rect(85, 38, 8, 3, '#2a2a30'); p.rect(86, 41, 6, 3, '#ffe9a0');
    return p.canvas();
  });

  /* sky colour for day progress 0..1 (morning -> dusk) */
  function skyStops(dp) {
    const morning = ['#7ab8e8', '#cfe6f0'], noon = ['#5aa0e0', '#bfe0f4'], dusk = ['#5a4a8a', '#f0a070'];
    if (dp < 0.5) return [Art.mix(morning[0], noon[0], dp * 2), Art.mix(morning[1], noon[1], dp * 2)];
    return [Art.mix(noon[0], dusk[0], (dp - 0.5) * 2), Art.mix(noon[1], dusk[1], (dp - 0.5) * 2)];
  }
  Sc.drawStreet = function (g, t, dp, vis, fxOn) {
    const { x, y } = Sc.WIN; const w = STREET_W, h = STREET_H;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const [s0, s1] = skyStops(dp);
    for (let j = 0; j < 44; j++) { const c = Art.mix(s0, s1, j / 43); g.fillStyle = Art.rgbStr(c); g.fillRect(x, y + j, w, 1); }
    // clouds
    g.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 3; i++) { const cx = x + ((t * 3 + i * 47) % (w + 30)) - 15, cy = y + 6 + i * 7; g.fillRect(cx | 0, cy, 14, 3); g.fillRect((cx + 3) | 0, cy - 2, 7, 2); }
    // sun / moon
    g.fillStyle = dp > 0.75 ? '#ffb070' : '#fff4c0'; g.fillRect(x + 12 + (dp * 60 | 0), y + 4 + Math.round(Math.abs(dp - 0.5) * 20), 6, 6);
    vis = vis || [];
    const has = (k) => vis.includes(k);
    if (has('pyramid')) { g.fillStyle = '#d8b070'; for (let k = 0; k < 14; k++) g.fillRect(x + 40 - k, y + 24 + k, 2 * k + 1, 1); }
    if (has('column')) { g.fillStyle = '#e8e2d4'; g.fillRect(x + 20, y + 16, 40, 4); for (let k = 0; k < 5; k++) g.fillRect(x + 22 + k * 8, y + 20, 4, 18); }
    if (has('comet')) { g.fillStyle = '#ffffff'; const cx = x + ((t * 9) % w); g.fillRect(cx | 0, y + 8, 2, 2); g.fillStyle = 'rgba(160,220,255,0.6)'; g.fillRect((cx - 8) | 0, y + 8, 8, 1); }
    if (has('holo')) { g.fillStyle = 'rgba(80,230,255,' + (0.35 + 0.15 * Math.sin(t * 6)) + ')'; g.fillRect(x + 60, y + 4, 22, 26); g.fillStyle = 'rgba(20,40,60,0.5)'; g.fillRect(x + 66, y + 10, 3, 3); g.fillRect(x + 74, y + 10, 3, 3); g.fillRect(x + 67, y + 20, 9, 2); }
    if (has('clocktower')) { g.fillStyle = '#6a5a4a'; g.fillRect(x + 6, y + 8, 12, 30); g.fillStyle = '#f0e6cf'; g.fillRect(x + 8, y + 11, 8, 8); g.fillStyle = '#2a1e1a'; g.fillRect(x + 11, y + 12, 1, 4); }
    g.drawImage(Sc.streetBase(), x, y);
    // passers-by
    const walkers = has('samurai') ? 2 : has('crowd') ? 5 : 2;
    for (let i = 0; i < walkers; i++) {
      const sp = 7 + i * 3, px = x + (((t * sp) + i * 53) % (w + 20)) - 10, py = y + 56;
      const coat = has('samurai') && i === 0 ? '#2a2a3a' : ['#3a4a7a', '#7a3a3a', '#4a6a3a', '#6a5a2a', '#5a3a6a'][i % 5];
      g.fillStyle = '#e8c8a0'; g.fillRect(px | 0, py, 3, 3);
      g.fillStyle = coat; g.fillRect((px | 0) - 1, py + 3, 5, 6);
      g.fillStyle = '#222'; g.fillRect(px | 0, py + 9, 1, 3 - ((t * 6 | 0) % 2)); g.fillRect((px | 0) + 2, py + 9, 1, 2 + ((t * 6 | 0) % 2));
      if (has('samurai') && i === 0) { g.fillStyle = '#c8c8d0'; g.fillRect((px | 0) + 4, py + 2, 1, 8); }
      if (has('laurel')) { g.fillStyle = '#4a9a3a'; g.fillRect((px | 0) - 1, py - 1, 5, 1); }
    }
    if (has('carriage')) { const cx = x + w - ((t * 14) % (w + 50)); g.fillStyle = '#6a4a2a'; g.fillRect(cx | 0, y + 60, 22, 9); g.fillStyle = '#2a1a10'; g.fillRect((cx + 3) | 0, y + 68, 5, 5); g.fillRect((cx + 15) | 0, y + 68, 5, 5); g.fillStyle = '#8a6a4a'; g.fillRect((cx - 12) | 0, y + 60, 10, 6); g.fillRect((cx - 13) | 0, y + 57, 3, 4); }
    if (has('banner')) { ['#c83a3a', '#3a6ac8', '#e8c840'].forEach((c, k) => { g.fillStyle = c; g.fillRect(x + 6 + k * 34, y + 30 + Math.round(Math.sin(t * 3 + k)), 6, 8); }); }
    if (has('neon')) { g.fillStyle = 'rgba(255,80,200,' + (0.6 + 0.4 * Math.sin(t * 9)) + ')'; g.fillRect(x + 40, y + 41, 26, 2); g.fillStyle = 'rgba(60,240,255,0.8)'; g.fillRect(x + 6, y + 47, 2, 8); }
    if (has('gears')) { g.fillStyle = '#c8a040'; const a = t * 2; for (let k = 0; k < 6; k++) g.fillRect((x + 90 + Math.cos(a + k) * 6) | 0, (y + 16 + Math.sin(a + k) * 6) | 0, 2, 2); }
    if (has('balloon')) { ['#e84a4a', '#4ac0e8', '#e8d04a'].forEach((c, k) => { g.fillStyle = c; const by = y + 30 - ((t * 5 + k * 20) % 40); g.fillRect(x + 20 + k * 30, by | 0, 5, 6); g.fillStyle = '#ddd'; g.fillRect(x + 22 + k * 30, (by + 6) | 0, 1, 5); }); }
    if (has('crow')) { g.fillStyle = '#1a1a22'; for (let k = 0; k < 3; k++) { const cx = x + ((t * 12 + k * 30) % (w + 10)), cy = y + 12 + k * 5 + Math.sin(t * 5 + k) * 2; g.fillRect(cx | 0, cy | 0, 3, 1); g.fillRect((cx + 1) | 0, (cy - 1) | 0, 1, 1); } }
    if (has('cards')) { for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#f0f0f0' : '#f8e8e8'; const cx = x + ((t * 10 + k * 26) % w), cy = y + ((t * 8 + k * 17) % 60); g.fillRect(cx | 0, cy | 0, 3, 4); g.fillStyle = '#c82828'; g.fillRect((cx + 1) | 0, (cy + 1) | 0, 1, 1); } }
    const particles = (n, c, vy, vx, sz) => { g.fillStyle = c; for (let k = 0; k < n; k++) { const px = x + ((k * 37 + t * vx) % w + w) % w, py = y + ((k * 23 + t * vy) % h + h) % h; g.fillRect(px | 0, py | 0, sz, sz); } };
    if (fxOn !== false) {
      if (has('snow')) { particles(26, '#ffffff', 10, 2, 1); g.fillStyle = '#f4f8ff'; g.fillRect(x, y + 30, 104, 2); g.fillRect(x, y + 36, 70, 2); }
      if (has('rain')) particles(30, 'rgba(160,200,255,0.8)', -40, 0, 1);
      if (has('sakura')) particles(18, '#f8b0c8', 9, 6, 1);
      if (has('sand')) particles(30, 'rgba(230,200,140,0.8)', 3, 30, 1);
      if (has('fog')) { g.fillStyle = 'rgba(220,225,235,0.35)'; g.fillRect(x, y + 40, w, 40); g.fillRect(x + ((t * 4) % 40), y + 30, 60, 10); }
    }
    g.restore();
  };

  /* ---------- lab (night prep) ---------- */
  const CLAW_COL = ['#9a5a34', '#c79c3e', '#9aa8b8', '#b9c5d5', '#ebbb32', '#b888ff'];
  Sc.CLAW_COL = CLAW_COL;
  Sc.lab = (lv) => memo('lab' + lv, () => {
    const p = new Art.Paint(W, H, 300 + lv);
    p.vgrad(0, 0, W, 210, ['#0c1020', '#1a2234', '#141a2a']);
    // wall panels with rivets
    for (let x = 0; x < W; x += 48) { p.rect(x, 0, 1, 210, '#0a0c18'); p.rect(x + 1, 0, 1, 210, '#26304a'); for (let y = 10; y < 210; y += 40) { p.px(x + 6, y, '#5a6a8a'); p.px(x + 41, y, '#5a6a8a'); } }
    // pipes
    p.rect(0, 30, W, 6, '#3a4458'); p.rect(0, 30, W, 1, '#6a7898'); p.rect(0, 35, W, 1, '#1a2030');
    p.rect(0, 190, W, 5, '#4a3a2a'); p.rect(0, 190, W, 1, '#8a6a4a');
    for (let x = 20; x < W; x += 90) p.box(x, 27, 10, 12, '#5a6478', '#8a98b8', '#2a3040');
    // floor grating
    p.vgrad(0, 210, W, 60, ['#2a3040', '#141822']);
    for (let x = 0; x < W; x += 8) p.rect(x, 212, 1, 58, '#0e121a');
    for (let y = 216; y < H; y += 8) p.rect(0, y, W, 1, '#0e121a');
    p.rect(0, 210, W, 2, '#4a5468');
    // rift chamber ring
    const cx = 240, cy = 122, R = 92;
    p.circle(cx, cy, R + 10, '#20283a'); p.ring(cx, cy, R + 8, 4, '#4a5468'); p.ring(cx, cy, R + 3, 3, CLAW_COL[Math.min(5, lv)]);
    p.circle(cx, cy, R, '#080a14');
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; p.rect(Math.round(cx + Math.cos(a) * (R + 6)) - 1, Math.round(cy + Math.sin(a) * (R + 6)) - 1, 3, 3, k % 2 ? '#5a6a8a' : '#2a3448'); }
    // base pedestal
    p.poly([cx - 70, 214, cx + 70, 214, cx + 50, 200, cx - 50, 200], '#3a4458'); p.rect(cx - 50, 200, 100, 1, '#6a7898');
    // left console
    p.box(14, 120, 96, 72, '#2a3448', '#4a5a78', '#101420');
    p.rect(22, 128, 80, 34, '#061a1a');
    for (let k = 0; k < 5; k++) p.rect(26, 132 + k * 6, 20 + (k * 13) % 50, 2, '#2ac0a0');
    for (let k = 0; k < 6; k++) p.box(22 + k * 13, 170, 10, 8, ['#c83a3a', '#e8b838', '#3ac870'][k % 3], '#fff', '#000');
    p.rect(22, 182, 80, 4, '#1a2030');
    // right shelf with jars & crystals
    p.box(372, 92, 94, 100, '#2a2230', '#4a3a50', '#100c14');
    [120, 156, 188].forEach((y) => p.rect(372, y, 94, 3, '#5a4a60'));
    for (let k = 0; k < 4; k++) { const x = 380 + k * 22; p.rect(x, 100, 12, 20, '#20304a'); p.rect(x + 1, 106, 10, 13, ['#38e0f0', '#7cff5a', '#e040c0', '#ffb040'][k]); p.rect(x - 1, 98, 14, 3, '#8a98b8'); }
    for (let k = 0; k < 5; k++) { const x = 380 + k * 17; p.poly([x, 154, x + 5, 140, x + 10, 154], '#7ad8ff'); p.px(x + 4, 145, '#ffffff'); }
    for (let k = 0; k < 3; k++) p.box(380 + k * 28, 166, 22, 22, '#5a4632', '#8a6a4a', '#2a1e14');
    // level extras
    if (lv >= 2) { // tesla coils
      [[150, 196], [330, 196]].forEach(([x, y]) => { p.rect(x - 3, y - 30, 7, 30, '#4a5468'); for (let k = 0; k < 6; k++) p.rect(x - 4, y - 28 + k * 5, 9, 2, '#c8803a'); p.circle(x, y - 34, 5, '#9aa8b8'); });
    }
    if (lv >= 3) { for (let k = 0; k < 8; k++) p.rect(30 + k * 54, 6, 6, 3, '#e8b838'); }
    if (lv >= 4) { p.ring(cx, cy, R + 14, 1, '#7cd8ff'); }
    if (lv >= 5) { [[60, 70], [420, 60]].forEach(([x, y]) => { p.ring(x, y, 16, 3, '#b888ff'); p.circle(x, y, 5, '#e8d0ff'); }); }
    // claw rail
    p.rect(120, 4, 240, 6, '#3a4458'); p.rect(120, 4, 240, 1, '#8a98b8');
    p.vignette(1.2);
    return p.canvas();
  });

  /* draw the claw: mount at (mx,my), head at (hx,hy), open 0..1 */
  Sc.drawClaw = function (g, lv, mx, my, hx, hy, open, t) {
    const c = CLAW_COL[Math.min(5, Math.max(0, lv - 1))];
    const dark = Art.shade(c, 0.55), lite = Art.shade(c, 1.35);
    // carriage
    g.fillStyle = '#2a3040'; g.fillRect(mx - 10, my - 4, 20, 8); g.fillStyle = dark; g.fillRect(mx - 8, my - 2, 16, 4);
    // cable (segmented)
    const dx = hx - mx, dy = hy - my, n = Math.max(1, Math.floor(Math.hypot(dx, dy) / 3));
    for (let i = 0; i <= n; i++) { g.fillStyle = i % 2 ? '#1a1e28' : '#5a6478'; g.fillRect(Math.round(mx + dx * i / n) - 1, Math.round(my + dy * i / n), 2, 2); }
    // head
    const a = Math.atan2(dy, dx) - Math.PI / 2;
    g.save(); g.translate(Math.round(hx), Math.round(hy)); g.rotate(a);
    g.fillStyle = '#1a1e28'; g.fillRect(-7, -6, 14, 8);
    g.fillStyle = c; g.fillRect(-6, -5, 12, 6); g.fillStyle = lite; g.fillRect(-6, -5, 12, 1);
    g.fillStyle = lv >= 6 ? 'rgba(220,180,255,' + (0.6 + 0.4 * Math.sin(t * 8)) + ')' : '#e83a3a'; g.fillRect(-1, -3, 2, 2);
    const spread = 3 + open * 6;
    [[-1, 1], [1, 1]].forEach(([s]) => {
      g.fillStyle = dark; g.fillRect(s * spread - 1 - (s < 0 ? 1 : 0), 1, 3, 7);
      g.fillStyle = c; g.fillRect(s * spread - (s < 0 ? 1 : 0), 1, 2, 6);
      g.fillStyle = lite; g.fillRect(s * (spread - 2) - (s < 0 ? 1 : 0), 7, 3, 2);
    });
    if (lv >= 4) { g.fillStyle = dark; g.fillRect(-1, 1, 2, 8 - open * 3); }
    g.restore();
  };

  /* ---------- era rifts ---------- */
  function riftFrame(p, tint) {
    // swirling temporal edges
    const cx = W / 2, cy = H / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - cx) / (W * 0.52), dy = (y - cy) / (H * 0.56), d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.82) {
        const ang = Math.atan2(dy, dx), sw = Math.sin(ang * 7 + d * 18) * 0.5 + 0.5;
        const k = Math.min(1, (d - 0.82) * 3.2);
        if (Art.BAYER[(y & 3) * 4 + (x & 3)] < k * (0.6 + sw * 0.4)) p.px(x, y, sw > 0.6 ? tint : '#120a20', 0.85);
      }
    }
  }
  const ERA_ART = {
    ww(p) {
      p.vgrad(0, 0, W, 170, ['#3a2a5a', '#c8603a', '#f0b060', '#f8e0a0'], 8);
      p.circle(330, 120, 22, '#fff0b0'); p.circle(330, 120, 18, '#fff8d8');
      [[0, 120, 110, 160], [90, 132, 80, 160], [330, 110, 150, 160], [380, 126, 100, 160]].forEach(([x, y, w], i) => { p.poly([x, 172, x + 10, y, x + w - 10, y, x + w, 172], i % 2 ? '#7a3a2a' : '#8a4a30'); p.rect(x + 10, y, w - 20, 2, '#b06a40'); });
      p.vgrad(0, 168, W, 102, ['#c89050', '#a86a38', '#6a3e22'], 6);
      for (let k = 0; k < 60; k++) p.rect(p.rng.int(0, W), p.rng.int(176, 268), p.rng.int(2, 6), 1, '#8a5a30');
      [[60, 200], [420, 190], [200, 230]].forEach(([x, y]) => { p.rect(x, y - 26, 6, 26, '#3a6a3a'); p.rect(x - 8, y - 18, 6, 4, '#3a6a3a'); p.rect(x - 8, y - 24, 3, 8, '#3a6a3a'); p.rect(x + 8, y - 14, 6, 4, '#3a6a3a'); p.rect(x + 11, y - 22, 3, 10, '#3a6a3a'); p.rect(x + 1, y - 26, 1, 26, '#5a9a4a'); });
      // saloon facade far left
      p.rect(10, 140, 60, 32, '#5a3a22'); p.rect(6, 132, 68, 10, '#6a4a2a'); p.rect(30, 152, 18, 20, '#2a1a10'); p.rect(14, 146, 10, 8, '#f0c060'); p.rect(56, 146, 10, 8, '#f0c060');
    },
    rome(p) {
      p.vgrad(0, 0, W, 180, ['#3a6ab0', '#7ab0e0', '#d8ecf4'], 8);
      p.poly([0, 160, 80, 128, 170, 150, 260, 124, 360, 146, 480, 130, 480, 170, 0, 170], '#8aa07a');
      // temple
      p.poly([160, 96, 320, 96, 240, 66], '#efe8da'); p.rect(160, 96, 160, 6, '#d8d0c0');
      for (let k = 0; k < 8; k++) { p.rect(166 + k * 20, 102, 10, 56, '#f2ede2'); p.rect(166 + k * 20, 102, 2, 56, '#ffffff'); p.rect(174 + k * 20, 102, 2, 56, '#c8c0b0'); }
      p.rect(156, 158, 168, 6, '#d8d0c0'); p.rect(150, 164, 180, 6, '#c8c0b0');
      // marble floor checker
      for (let y = 170; y < H; y += 10) for (let x = 0; x < W; x += 20) p.rect(x + ((y / 10) % 2) * 10, y, 10, 10, (x / 20 + y / 10) % 2 ? '#e8e2d6' : '#c8bfb0');
      p.vgrad(0, 170, W, 6, ['#a89f90', '#e8e2d6']);
      // side columns
      [[14, 40], [440, 40]].forEach(([x]) => { p.rect(x, 20, 26, 250, '#ece6da'); p.rect(x, 20, 4, 250, '#ffffff'); p.rect(x + 20, 20, 6, 250, '#c0b8a8'); p.rect(x - 4, 14, 34, 8, '#d8d0c0'); for (let k = 6; k < 22; k += 5) p.rect(x + k, 24, 1, 246, '#d0c8b8'); });
      p.circle(90, 50, 10, '#fff8e0');
    },
    viking(p) {
      p.vgrad(0, 0, W, 170, ['#06081a', '#101a3a', '#1a3050'], 8);
      for (let k = 0; k < 80; k++) p.px(p.rng.int(0, W), p.rng.int(0, 120), '#ffffff', p.rng.range(0.4, 1));
      // aurora
      for (let x = 0; x < W; x++) { const y = 50 + Math.sin(x * 0.02) * 16 + Math.sin(x * 0.05) * 6; for (let j = 0; j < 26; j++) if (Art.BAYER[((y + j) & 3) * 4 + (x & 3)] < 0.5 - j / 60) p.px(x, y + j, j < 6 ? '#8affb0' : '#3ad08a', 0.7); }
      p.poly([0, 170, 70, 96, 130, 140, 200, 90, 280, 150, 350, 100, 420, 140, 480, 110, 480, 170], '#2a3a5a');
      [[70, 96], [200, 90], [350, 100]].forEach(([x, y]) => p.poly([x - 16, y + 18, x, y, x + 16, y + 18], '#e8f0ff'));
      p.vgrad(0, 168, W, 40, ['#14304a', '#0a1a2a'], 6);
      for (let k = 0; k < 40; k++) p.rect(p.rng.int(0, W), p.rng.int(172, 204), p.rng.int(4, 12), 1, '#3a6a8a');
      // longship
      p.poly([170, 182, 310, 182, 296, 194, 184, 194], '#5a3a22'); p.rect(238, 140, 3, 42, '#4a2e1a'); p.poly([214, 146, 266, 146, 262, 176, 218, 176], '#c83a3a'); for (let k = 0; k < 4; k++) p.rect(222 + k * 12, 146, 5, 30, '#e8e0d0');
      p.poly([170, 182, 160, 170, 166, 168, 176, 182], '#5a3a22'); p.poly([310, 182, 320, 168, 314, 166, 304, 182], '#5a3a22');
      p.vgrad(0, 204, W, 66, ['#dfe8f4', '#b8c8dc'], 4);
    },
    egypt(p) {
      p.vgrad(0, 0, W, 170, ['#4a7ac0', '#a8c8e0', '#f4dca0'], 8);
      p.circle(380, 60, 20, '#fff4c8');
      [[150, 168, 90], [260, 168, 64], [60, 168, 50]].forEach(([x, y, s]) => { p.poly([x - s, y, x, y - s * 0.9, x + s, y], '#e0b870'); p.poly([x, y - s * 0.9, x + s, y, x + s * 0.2, y], '#b88a48'); for (let k = 1; k < 8; k++) p.rect(x - s + k * s / 8 * 0.95, y - k * s / 8 * 0.9, 2 * s - k * s / 8 * 1.9, 1, '#c89a58'); });
      p.vgrad(0, 168, W, 102, ['#e8c888', '#d0a860', '#a87a40'], 6);
      for (let x = 0; x < W; x++) { const y = 200 + Math.sin(x * 0.03) * 8; p.rect(x, y, 1, 2, '#f0d8a0'); }
      p.rect(430, 100, 12, 70, '#d8b878'); p.poly([430, 100, 436, 90, 442, 100], '#e8c888'); for (let k = 0; k < 5; k++) p.rect(433, 110 + k * 10, 6, 2, '#a87a40');
      [[30, 150], [470, 160]].forEach(([x, y]) => { p.rect(x, y - 30, 3, 30, '#6a4a2a'); for (let k = 0; k < 5; k++) p.line(x + 1, y - 30, x + 1 + Math.cos(k * 1.2 + 0.3) * 14, y - 30 + Math.sin(k * 1.2 + 0.3) * 8 - 3, '#3a8a3a'); });
    },
    japan(p) {
      p.vgrad(0, 0, W, 170, ['#2a1e4a', '#8a4a7a', '#f0a088', '#f8d0a0'], 8);
      p.circle(240, 110, 34, '#f86a4a'); p.circle(240, 110, 30, '#ff8060');
      p.poly([120, 170, 240, 66, 360, 170], '#4a4a7a'); p.poly([214, 90, 240, 66, 266, 90, 254, 86, 240, 94, 226, 86], '#f4f0f8');
      // pagoda right
      const px = 400; for (let k = 0; k < 4; k++) { const y = 160 - k * 22, w = 50 - k * 9; p.rect(px - w / 2 + 6, y - 14, w - 12, 14, '#5a2028'); p.poly([px - w / 2 - 4, y - 14, px + w / 2 + 4, y - 14, px + w / 2 - 4, y - 20, px - w / 2 + 4, y - 20], '#2a1a24'); }
      p.rect(px - 1, 62, 2, 14, '#2a1a24');
      // gate left
      p.rect(48, 110, 6, 60, '#c83a2a'); p.rect(96, 110, 6, 60, '#c83a2a'); p.rect(38, 104, 74, 6, '#2a1a1a'); p.rect(44, 116, 62, 4, '#c83a2a');
      p.vgrad(0, 168, W, 102, ['#3a5a8a', '#22385a'], 4);
      for (let y = 176; y < H; y += 10) for (let x = (y / 10 % 2) * 12; x < W; x += 24) { p.rect(x, y, 10, 1, '#8ab0d8'); p.rect(x + 2, y - 1, 6, 1, '#c8e0f8'); }
      // cherry tree
      p.rect(140, 120, 5, 50, '#3a2028'); [[132, 112], [150, 108], [142, 100], [160, 118], [124, 120]].forEach(([x, y]) => p.circle(x, y, 9, '#f4a8c0'));
    },
    future(p) {
      p.vgrad(0, 0, W, 170, ['#05050f', '#141040', '#3a1a5a'], 8);
      for (let k = 0; k < 14; k++) { const x = k * 36 + p.rng.int(-6, 6), h = p.rng.int(50, 130), w = p.rng.int(18, 30); p.rect(x, 170 - h, w, h, '#0e1028'); for (let y = 170 - h + 4; y < 168; y += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) if (p.rng.chance(0.5)) p.rect(xx, y, 2, 2, p.rng.chance(0.7) ? '#38e0f0' : '#e040c0'); }
      p.vgrad(0, 168, W, 102, ['#1a0a30', '#05050f'], 6);
      for (let k = 0; k < 14; k++) { const y = 170 + k * k * 0.55; p.rect(0, Math.round(y), W, 1, '#e040c0', 0.6); }
      for (let k = -12; k <= 12; k++) p.line(240, 170, 240 + k * 46, 270, '#38e0f0', 0.5);
      p.ring(240, 60, 26, 2, '#38e0f0'); p.ring(240, 60, 18, 1, '#e040c0');
    },
  };
  const ERA_TINT = { ww: '#ff9a50', rome: '#c8a8ff', viking: '#70ffc0', egypt: '#ffd070', japan: '#ff90c0', future: '#50f0ff' };
  Sc.ERA_TINT = ERA_TINT;
  Sc.rift = (era) => memo('rift' + era, () => {
    const p = new Art.Paint(W, H, 900 + CS.ERAS.indexOf(era));
    ERA_ART[era](p);
    riftFrame(p, ERA_TINT[era]);
    // claw rail
    p.rect(150, 0, 180, 6, '#2a3040'); p.rect(150, 5, 180, 1, '#5a6478');
    return p.canvas();
  });
  /* per-frame era particles */
  Sc.drawRiftFx = function (g, era, t, n) {
    n = n || 40;
    const P = (c, vx, vy, sz, a) => { g.fillStyle = c; for (let k = 0; k < n; k++) { const x = ((k * 53.7 + t * vx * (0.6 + (k % 5) * 0.1)) % W + W) % W, y = ((k * 31.3 + t * vy * (0.6 + (k % 3) * 0.2)) % H + H) % H; g.globalAlpha = a; g.fillRect(x | 0, y | 0, sz, sz); } g.globalAlpha = 1; };
    if (era === 'ww') P('#f0c890', 26, 2, 1, 0.7);
    if (era === 'rome') P('#fff4d0', 3, -6, 1, 0.5);
    if (era === 'viking') P('#ffffff', 6, 14, 1, 0.9);
    if (era === 'egypt') P('#f8d898', 34, 1, 1, 0.7);
    if (era === 'japan') P('#ffb8d0', 10, 9, 2, 0.8);
    if (era === 'future') { P('#38e0f0', 0, -20, 1, 0.6); if ((t * 3 | 0) % 7 === 0) { g.fillStyle = 'rgba(224,64,192,0.3)'; g.fillRect(0, (t * 97 % H) | 0, W, 2); } }
    // swirl sparkles at the rim
    g.fillStyle = ERA_TINT[era];
    for (let k = 0; k < 16; k++) { const a = t * 0.6 + k * 0.39, rx = W * 0.47, ry = H * 0.5; g.globalAlpha = 0.5; g.fillRect((W / 2 + Math.cos(a) * rx) | 0, (H / 2 + Math.sin(a) * ry) | 0, 2, 2); }
    g.globalAlpha = 1;
  };

  /* ---------- menu exterior ---------- */
  Sc.menu = () => memo('menu', () => {
    const p = new Art.Paint(W, H, 4242);
    p.vgrad(0, 0, W, 200, ['#070818', '#141a3a', '#2a2050'], 8);
    for (let k = 0; k < 120; k++) p.px(p.rng.int(0, W), p.rng.int(0, 150), '#ffffff', p.rng.range(0.3, 1));
    p.circle(400, 40, 12, '#f4f0d8'); p.circle(405, 37, 11, '#141a3a');
    // neighbouring buildings
    p.rect(0, 70, 110, 140, '#1a1a30'); p.rect(370, 60, 110, 150, '#1c1a32');
    for (let y = 84; y < 190; y += 22) for (let x = 12; x < 100; x += 24) p.rect(x, y, 10, 12, p.rng.chance(0.4) ? '#e8c060' : '#2a2a48');
    for (let y = 76; y < 190; y += 22) for (let x = 382; x < 470; x += 24) p.rect(x, y, 10, 12, p.rng.chance(0.35) ? '#e8c060' : '#2a2a48');
    // the shop
    p.rect(120, 60, 240, 150, '#3a2a3a'); for (let y = 62; y < 210; y += 5) for (let x = 120 + ((y / 5) % 2) * 4; x < 360; x += 9) p.rect(x, y, 8, 4, '#463242');
    p.poly([110, 62, 370, 62, 350, 40, 130, 40], '#2a1e2a'); p.rect(110, 60, 260, 4, '#5a4250');
    // sign board
    p.box(160, 70, 160, 30, '#5a3a22', '#8a6a44', '#2a1a10'); p.rect(166, 76, 148, 18, '#3a2414');
    // shop windows (warm + rift glow)
    [[136, 112], [284, 112]].forEach(([x, y]) => { p.box(x - 4, y - 4, 68, 64, '#6a4a2a', '#9a7a4a', '#2a1a10'); p.vgrad(x, y, 60, 56, ['#f0c070', '#c07acc', '#6a3aa0'], 6); p.rect(x + 29, y, 2, 56, '#6a4a2a'); p.rect(x, y + 27, 60, 2, '#6a4a2a'); });
    // door
    p.box(214, 112, 52, 98, '#4a2e1a', '#7a5030', '#1a1008'); p.rect(222, 120, 36, 40, '#e8b060'); p.rect(239, 120, 2, 40, '#4a2e1a'); p.circle(256, 168, 2, '#e8c040');
    // street
    p.vgrad(0, 210, W, 60, ['#3a3448', '#1a1824'], 4);
    for (let y = 214; y < H; y += 6) for (let x = ((y / 6) % 2) * 6; x < W; x += 12) p.rect(x, y, 10, 4, '#2a2638');
    // lamps
    [[90, 210], [396, 210]].forEach(([x, y]) => { p.rect(x, y - 70, 3, 70, '#14141e'); p.rect(x - 5, y - 76, 13, 7, '#14141e'); p.rect(x - 3, y - 74, 9, 4, '#ffe9a0'); });
    // light pools
    for (let y = 200; y < H; y++) for (let x = 0; x < W; x++) {
      const d1 = Math.hypot((x - 240) / 120, (y - 212) / 30), d2 = Math.min(Math.hypot((x - 92) / 50, (y - 214) / 16), Math.hypot((x - 398) / 50, (y - 214) / 16));
      if (d1 < 1 && Art.BAYER[(y & 3) * 4 + (x & 3)] > d1) p.px(x, y, '#b080ff', 0.12);
      if (d2 < 1 && Art.BAYER[(y & 3) * 4 + (x & 3)] > d2) p.px(x, y, '#ffe0a0', 0.15);
    }
    p.vignette(1.4);
    return p.canvas();
  });

  /* item icon canvases at native sizes, cached */
  const icoCache = {};
  Sc.icon = function (itemId, size) {
    const k = itemId + '@' + size;
    if (icoCache[k]) return icoCache[k];
    if (itemId === 'crystal') return (icoCache[k] = Sc.crystalIcon(size));
    const it = CS.Items.get(itemId); const r = Art.drawItem(it, size);
    return (icoCache[k] = Art.toCanvas(r.rgba, size));
  };
  Sc.crystalIcon = function (size) {
    const d = new Art.PB(size);
    d.P([16, 3, 25, 12, 16, 29, 7, 12], 1).P([16, 3, 25, 12, 16, 14], 2).P([7, 12, 16, 14, 16, 29], 2).R(15, 6, 2, 6, Art.CODE.WHITE);
    return Art.toCanvas(Art.render(d, Art.makePal(['#7ad8ff', '#b8f0ff'], '#e8fcff')), size);
  };
  Sc.iconURL = function (itemId, size) {
    const k = 'u' + itemId + '@' + size;
    if (icoCache[k]) return icoCache[k];
    return (icoCache[k] = Sc.icon(itemId, size).toDataURL());
  };
})(typeof window !== 'undefined' ? window : globalThis);
