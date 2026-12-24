// Region materials: tileable 128 px ground textures, per-pixel tunnel edges, decor sprites and backdrop silhouettes.
import { Buf, ramp, tone, mix, vnoise, cells, h2, LRU, mk } from './px.js';
import { oreTile, oilTile, scrapTile, oreColors } from './ores.js';
import { ORES, OILS } from '../data/catalog.js';
import { T, isOpen, isOre, isOil } from '../sim/mapgen.js';

export const TP = 32; // art pixels per tile
export const THEME = {
  reef: { g: ramp('#6b4a52', '#96695a', '#bd8b66', '#dcb07c', '#f4d59b'), w: ramp('#1f3f5e', '#2a5472', '#376b85', '#4a8597'), top: ramp('#2f8f7d', '#57c08a', '#a8e59a'), rim: '#fff0c0', deep: ['#5fd3d6', '#2a9cb8', '#17638f', '#103f6b'], dark: [8, 26, 58], maxDark: 0.42, sky: ['#7fd4f2', '#c9f2f0', '#ffe9b8'], sil: '#2f86a3', acc: [130, 250, 230] },
  rock: { g: ramp('#2c2c49', '#434468', '#5e6087', '#8184a6', '#adb3c9'), w: ramp('#171a36', '#20264a', '#2b345e', '#3a4674'), top: ramp('#4a4f86', '#7f86c8', '#c2c9f5'), rim: '#d9defa', deep: ['#7fa3cf', '#4a6aa3', '#2c4178', '#1b274f'], dark: [10, 12, 38], maxDark: 0.55, sky: ['#8ea6cf', '#c8d3e6', '#f0e2d2'], sil: '#34497f', acc: [140, 180, 255] },
  toxic: { g: ramp('#1f2b2e', '#30443d', '#46614a', '#67835a', '#97ab72'), w: ramp('#0f231f', '#16332b', '#1e4637', '#2b5c42'), top: ramp('#3f8f3a', '#86c93f', '#d8f56a'), rim: '#d9f58a', deep: ['#8fc77c', '#4d8f63', '#275a4c', '#143733'], dark: [4, 20, 20], maxDark: 0.6, sky: ['#5f9a86', '#b7cf8e', '#f0e49a'], sil: '#2b6450', acc: [170, 255, 100] },
  lava: { g: ramp('#17111f', '#291d30', '#402d40', '#5e4350', '#876263'), w: ramp('#160c18', '#251424', '#381d2c', '#4e2a34'), top: ramp('#7a2a22', '#d95a24', '#ffb347'), rim: '#ff9a52', deep: ['#d98a6a', '#94484f', '#542740', '#2b1430'], dark: [22, 6, 16], maxDark: 0.6, sky: ['#6b3a5e', '#d8705a', '#ffc37a'], sil: '#6a2f45', acc: [255, 150, 60] },
  ancient: { g: ramp('#151a3d', '#232c5c', '#36447c', '#5167a0', '#7f9cc8'), w: ramp('#0a0f2a', '#10183d', '#182453', '#23346d'), top: ramp('#1f7f94', '#46d3d3', '#c8fff2'), rim: '#8fe9ec', deep: ['#4c6fb0', '#2b4585', '#182a5c', '#0c1538'], dark: [2, 5, 24], maxDark: 0.7, sky: ['#151b4a', '#33407f', '#7a6fa8'], sil: '#22387a', acc: [100, 235, 245] },
  scrap: { g: ramp('#33303f', '#4c4652', '#6b6062', '#8c7c72', '#b39f88'), w: ramp('#1b2232', '#263044', '#334158', '#44546c'), top: ramp('#7a5a3c', '#b98a4c', '#ecc777'), rim: '#f0d9a8', deep: ['#9fb6bf', '#64808f', '#3b5266', '#263648'], dark: [10, 14, 28], maxDark: 0.3, sky: ['#93b6c6', '#d5dccb', '#f7e0b0'], sil: '#4b6577', acc: [255, 220, 140] },
};

const TS = 128;
/** Tone field per region; returns [t, special] where special marks glints/embers/runes. */
const MAT = {
  reef: (x, y) => { const w = vnoise(x / 16, y / 32, 3, 8) * 9, s = ((y + w) % 16) / 16, c = cells(x / 16, y / 16, 5, 8); return [0.42 + (vnoise(x / 8, y / 8, 1, 16) - 0.5) * 0.34 + (s < 0.1 ? -0.2 : s < 0.2 ? 0.12 : 0) + (c.d1 < 0.17 ? (c.dy > 0 ? 0.3 : -0.12) : 0), 0]; },
  rock: (x, y) => { const c = cells(x / 21.333, y / 42.667, 9, 3 * 2, 1), e = c.d2 - c.d1; return [0.3 + c.id * 0.3 + (e < 0.09 ? -0.26 : e < 0.2 && c.dx > 0 ? 0.16 : 0) + (vnoise(x / 8, y / 8, 2, 16) - 0.5) * 0.18, 0]; },
  toxic: (x, y) => { const c = cells(x / 16, y / 16, 4, 8), e = c.d2 - c.d1; return [0.36 + (0.5 - c.d1) * 0.5 + (c.dx + c.dy) * 0.28 + (e < 0.1 ? -0.22 : 0) + (vnoise(x / 4, y / 4, 6, 32) - 0.5) * 0.2, c.id > 0.9 && c.d1 < 0.16 ? 1 : 0]; },
  lava: (x, y) => { const c = cells(x / 21.333, y / 21.333, 12, 6), e = c.d2 - c.d1; return [0.3 + c.id * 0.26 + (e < 0.14 && c.dx + c.dy > 0 ? 0.26 : 0) - (e < 0.06 ? 0.25 : 0) + (c.dx - c.dy) * 0.12, e < 0.055 && vnoise(x / 16, y / 16, 21, 8) > 0.6 ? 1 : 0]; },
  ancient: (x, y) => { const r = Math.floor(y / 16), ox = (r % 2) * 16, bx = (x + ox) % 32, by = y % 16, id = h2(Math.floor((x + ox) / 32) % 4, r, 5), gl = id > 0.8; let sp = 0; if (gl && by > 3 && by < 13 && bx > 9 && bx < 23) { const u = bx - 9, v = by - 3; if ((v === 2 && u > 2 && u < 11) || (u === 6 && v < 8) || (v === 7 && u > 3 && u < 10) || (u === 10 && v > 2 && v < 7)) sp = 1; } return [0.32 + id * 0.2 + (by < 1 || bx < 1 ? -0.28 : by < 3 || bx < 2 ? 0.2 : by > 14 ? -0.12 : 0) + (vnoise(x / 4, y / 4, 8, 32) - 0.5) * 0.22, sp]; },
  scrap: (x, y) => { const c = cells(x / 10.667, y / 10.667, 14, 12); return [0.36 + c.id * 0.3 + (c.d2 - c.d1 < 0.12 ? -0.2 : 0) + (vnoise(x / 6.4, y / 6.4, 2, 20) - 0.5) * 0.24, 0]; },
};
const SPECIAL = { toxic: ['#c8ff5a'], lava: ['#ff7a2a'], ancient: ['#49dfe2'], reef: ['#fff'], rock: ['#fff'], scrap: ['#fff'] };
const texCache = {};
function textures(id) {
  if (texCache[id]) return texCache[id]; const th = THEME[id], t = new Float32Array(TS * TS), s = new Uint8Array(TS * TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const [a, b] = MAT[id](x, y); t[y * TS + x] = Math.max(0.02, Math.min(0.98, a)); s[y * TS + x] = b; }
  const h = SPECIAL[id][0]; return (texCache[id] = { t, s, sp: h.length === 7 ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : [255, 255, 255], th, rim: ramp(th.rim)[0] });
}

// ---- decor ----------------------------------------------------------------------------------
const C = { pink: ramp('#7a2350', '#c43f72', '#f5789a', '#ffc2cb'), orange: ramp('#8a3524', '#d9662e', '#ffa24d', '#ffe0a0'), grass: ramp('#17584f', '#2c8a62', '#6cc96f', '#c4f29a'), violet: ramp('#3b2368', '#6a43a8', '#a37de0', '#dcc7ff'), stem: ramp('#4a5a48', '#7f8c62', '#bcc08a', '#eaeabd'), cap: ramp('#1f6b52', '#2fae5e', '#8cea5c', '#ecffa0'), cap2: ramp('#5b2a7a', '#9a45b8', '#e07ae0', '#ffd0f5'), black: ramp('#120d1c', '#251a30', '#46324a', '#7a5a68'), ember: ramp('#a32616', '#ef5a1c', '#ffab36', '#fff0a0'), stone: ramp('#1d2650', '#334480', '#5c76b0', '#a5c0e0'), bronze: ramp('#4a2c22', '#8a5a30', '#cf9a48', '#ffe39a'), cyan: ramp('#156a86', '#38c8d6', '#b4fff4'), blue: ramp('#1f3f94', '#3f74dc', '#86bcff', '#e2f4ff') };
const limb = (l, pts, w, r) => { for (let i = 1; i < pts.length; i++) l.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w, r, 0.52); const e = pts[pts.length - 1]; l.ball(e[0], e[1], w * 0.62, w * 0.62, r, { b: 0.1 }); };
const DECOR = {
  reef: [(l) => { limb(l, [[16, 32], [16, 22], [10, 14]], 4.4, C.pink); limb(l, [[16, 24], [22, 16], [22, 9]], 4, C.pink); limb(l, [[12, 18], [6, 17]], 3, C.pink); limb(l, [[16, 20], [15, 7]], 3.4, C.pink); }, (l) => { for (let i = -4; i <= 4; i++) l.line(16, 32, 16 + i * 3.1, 13 + Math.abs(i) * 1.5, 1.7, C.orange, 0.5 + (i % 2) * 0.12); for (const q of [6, 11, 15]) for (let i = -4; i < 4; i++) l.line(16 + i * q * 0.2, 32 - q, 16 + (i + 1) * q * 0.2, 32 - q + 0.4, 1, C.orange, 0.4); }, (l) => { for (const [x, h, b] of [[8, 14, -2], [12, 21, 2], [17, 17, -3], [21, 23, 2], [25, 12, 3]]) l.line(x, 32, x + b, 32 - h, 3, C.grass, 0.5, { taper: 0.7 }); }, (l) => { l.ball(16, 30, 9, 8, C.violet); for (let i = 0; i < 5; i++) l.line(9 + i * 3, 27 - Math.sin(i) * 2, 11 + i * 3, 24, 1, C.violet, 0.1, { flat: 1 }); }, (l) => { for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.2566; l.line(16, 28, 16 + Math.cos(a) * 6, 28 + Math.sin(a) * 4.5, 3, C.orange, 0.6, { taper: 0.5 }); } }],
  rock: [(l) => { l.poly([[9, 32], [12, 14], [15, 32]], C.blue, 0.72); l.poly([[12, 14], [15, 32], [17, 32]], C.blue, 0.25); l.poly([[17, 32], [21, 20], [24, 32]], C.blue, 0.55); }, (l) => { l.poly([[7, 32], [14, 9], [20, 32]], THEME.rock.g, 0.6, { g: [1, 0, -0.4] }); l.poly([[18, 32], [23, 19], [27, 32]], THEME.rock.g, 0.5, { g: [1, 0, -0.4] }); }, (l) => { l.ball(11, 28, 6, 5, THEME.rock.g); l.ball(20, 29, 5, 4, THEME.rock.g, { b: 0.08 }); }, (l) => { l.rrect(11, 24, 3.6, 9, 1, THEME.rock.g); l.rrect(18, 27, 3.6, 6, 1, THEME.rock.g, { b: 0.06 }); l.rrect(24, 29, 3, 4, 1, THEME.rock.g, { b: -0.05 }); }],
  toxic: [(l) => { l.line(14, 32, 15, 18, 4, C.stem, 0.5); l.ball(15, 16, 10, 7, C.cap); l.rect(4, 17, 22, 6, [[0, 0, 0]], 0, { a: 0 }); l.ball(11, 13, 1.8, 1.4, C.cap, { b: 0.6 }); l.ball(18, 14, 1.4, 1.1, C.cap, { b: 0.6 }); }, (l) => { l.line(10, 32, 9, 24, 3, C.stem); l.ball(9, 22, 6, 4.4, C.cap2); l.line(21, 32, 22, 19, 3, C.stem); l.ball(22, 17, 7, 5, C.cap2); l.ball(20, 15, 1.4, 1.1, C.cap2, { b: 0.6 }); }, (l) => { for (const [x, y, r] of [[8, 29, 4], [15, 27, 5.4], [23, 29, 4.4]]) { l.ball(x, y, r, r, C.cap); l.ball(x - 1, y - 1, r * 0.3, r * 0.3, C.cap, { b: 0.5 }); } }, (l) => { limb(l, [[15, 32], [13, 24], [17, 16], [14, 8]], 2.6, C.grass); limb(l, [[15, 24], [22, 20]], 2, C.grass); limb(l, [[16, 17], [9, 14]], 2, C.grass); }],
  lava: [(l) => { l.poly([[6, 32], [12, 15], [15, 32]], C.black, 0.72, { g: [1, 0, -0.4] }); l.poly([[13, 32], [20, 8], [24, 32]], C.black, 0.62, { g: [1, 0, -0.5] }); }, (l) => { l.poly([[4, 32], [11, 20], [21, 20], [28, 32]], C.black, 0.6, { g: [1, 0.4, -0.4] }); l.ball(16, 20.5, 5, 1.8, C.ember, { b: 0.1 }); l.line(13, 21, 11, 29, 1.6, C.ember, 0.6, { flat: 1 }); }, (l) => { l.ball(11, 28, 6, 5, C.black); l.line(8, 27, 13, 29, 1.2, C.ember, 0.6, { flat: 1 }); l.ball(21, 29, 5, 4, C.black, { b: 0.08 }); }],
  ancient: [(l) => { l.rrect(16, 30, 9, 2.6, 0.6, C.stone); l.rect(10, 8, 12, 20, C.stone, 0.56, { g: [1, 0, -0.4] }); for (const x of [13, 16, 19]) l.line(x, 9, x, 27, 1, C.stone, 0.2, { flat: 1 }); l.rrect(16, 7, 9, 2.4, 0.6, C.stone, { b: 0.1 }); }, (l) => { l.poly([[9, 32], [10, 12], [16, 8], [22, 12], [23, 32]], C.stone, 0.5, { g: [1, 0.3, -0.35] }); l.line(16, 13, 16, 26, 1.4, C.cyan, 0.6, { flat: 1 }); l.line(12.5, 17, 19.5, 17, 1.4, C.cyan, 0.6, { flat: 1 }); l.line(13, 23, 19, 23, 1.4, C.cyan, 0.6, { flat: 1 }); }, (l) => { l.ball(16, 25, 6, 7, C.bronze); l.rrect(16, 18, 3.6, 1.8, 0.6, C.bronze); l.line(10.6, 24, 21.4, 24, 1.4, C.cyan, 0.5, { flat: 1 }); }, (l) => { l.line(16, 32, 16, 17, 2, C.bronze); l.ball(16, 14, 5, 5, C.bronze); l.ball(16, 14, 3.2, 3.2, C.cyan, { b: 0.2 }); }],
  scrap: [(l) => { l.ball(12, 28, 7, 6, ramp('#1a1a28', '#30303f', '#51515f', '#83838c')); l.ball(12, 28, 3, 2.6, ramp('#11111c', '#1b1b28')); }, (l) => { l.line(8, 32, 14, 14, 3, C.bronze); l.line(14, 14, 24, 18, 2.6, C.bronze); }],
};
const HANG = {
  reef: (l) => { for (const [x, h] of [[9, 12], [15, 18], [22, 10]]) l.line(x, 0, x + 1, h, 2.6, C.grass, 0.45, { taper: 0.6 }); }, rock: (l) => { l.poly([[6, 0], [12, 17], [17, 0]], THEME.rock.g, 0.5, { g: [1, 0, -0.4] }); l.poly([[17, 0], [21, 10], [25, 0]], THEME.rock.g, 0.42, { g: [1, 0, -0.4] }); }, toxic: (l) => { for (const [x, h] of [[8, 9], [14, 17], [21, 12]]) { l.line(x, 0, x, h, 2.4, C.cap, 0.3); l.ball(x, h, 2.2, 2.8, C.cap, { b: 0.1 }); } },
  lava: (l) => { l.poly([[7, 0], [12, 15], [17, 0]], C.black, 0.55, { g: [1, 0, -0.4] }); l.poly([[18, 0], [21, 9], [25, 0]], C.black, 0.5); l.ball(12, 14, 1.4, 2, C.ember, { b: 0.2 }); }, ancient: (l) => { for (let i = 0; i < 5; i++) l.ball(16, 2 + i * 3.4, 1.6, 2, C.bronze); l.ball(16, 20, 3.4, 3.8, C.bronze); l.ball(16, 20.4, 2, 2.2, C.cyan, { b: 0.2 }); }, scrap: (l) => { l.line(15, 0, 15, 12, 1.6, C.bronze); l.line(15, 12, 18, 15, 2, C.bronze); },
};
const dc = new LRU(64);
const decor = (id, i) => dc.get(id + i, () => { const b = new Buf(32, 32), f = i < 0 ? HANG[id] : DECOR[id][i % DECOR[id].length]; return b.layer(f, 0.7); });
export function decorCanvas(id, i) { return dc.get('c' + id + i, () => decor(id, i).canvas()); }

// ---- chunk painter --------------------------------------------------------------------------
/** Paints tiles [x0..x1]x[y0..y1] of grid g into a fresh ImageData. Natural caves stay translucent so the backdrop shows. */
export function paintTiles(g, theme, x0, y0, nx, ny) {
  const tx = textures(theme), th = tx.th, W = nx * TP, H = ny * TP, img = new ImageData(W, H), d = img.data, buf = new Buf(1, 1); buf.w = W; buf.h = H; buf.d = d;
  const code = (x, y) => (y < 0 ? 0 : x < 0 || x >= g.w || y >= g.h ? 1 : g.t[y * g.w + x]), op = (x, y) => isOpen(code(x, y));
  const wob = (a, s) => vnoise(a / 5.3, s, 77) * 3.4 + vnoise(a / 2.1, s, 78) * 1.2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const X = x0 + i, Y = y0 + j, me = op(X, Y), L = op(X - 1, Y), R = op(X + 1, Y), U = op(X, Y - 1), D = op(X, Y + 1), LU = op(X - 1, Y - 1), RU = op(X + 1, Y - 1), LD = op(X - 1, Y + 1), RD = op(X + 1, Y + 1);
    const natural = code(X, Y) === T.OPEN, bed = Y >= g.h - 1, nat2 = [U, D, L, R].some((v, k) => v && code(X + [0, 0, -1, 1][k], Y + [-1, 1, 0, 0][k]) === T.OPEN);
    for (let py = 0; py < TP; py++) for (let px = 0; px < TP; px++) {
      const wx = X * TP + px, wy = Y * TP + py, k = ((wy & 127) << 7) | (wx & 127), o = ((j * TP + py) * W + i * TP + px) * 4; let c, a = 255, edge = 99, up = 0;
      if (!me) {
        const dl = L ? px + 0.5 : 99, dr = R ? TP - px - 0.5 : 99, du = U ? py + 0.5 : 99, dd = D ? TP - py - 0.5 : 99, RAD = 9;
        const e1 = Math.min(dl, dr), e2 = Math.min(du, dd); edge = Math.min(e1, e2); if (e1 < RAD && e2 < RAD) edge = RAD - Math.hypot(RAD - e1, RAD - e2); up = du <= Math.min(e1, dd) ? 1 : 0;
        if (!L && !U && LU) edge = Math.min(edge, Math.hypot(px, py) + 1); if (!R && !U && RU) edge = Math.min(edge, Math.hypot(TP - px, py) + 1); if (!L && !D && LD) edge = Math.min(edge, Math.hypot(px, TP - py) + 1); if (!R && !D && RD) edge = Math.min(edge, Math.hypot(TP - px, TP - py) + 1);
        if (edge < 12) edge -= wob(e2 < e1 ? wx : wy + 500, up ? Y : X + 40);
      } else edge = -1;
      if (edge > 0) {
        let t = tx.t[k]; if (edge < 1.4) c = mix(th.g[0], [10, 12, 30], 0.45); else {
          if (up && edge < 5.2) { c = tone(th.top, edge < 2.6 ? 0.86 : 0.5 - (edge - 2.6) * 0.12, wx, wy, 0.5); if (edge > 4.2 && ((wx * 7) & 3) > 1) c = tone(th.g, t + 0.2, wx, wy); } else { t += edge < 3.2 ? 0.2 : edge < 7 ? 0.08 : edge > 15 ? -0.08 : 0; c = tx.s[k] && edge > 3 ? tx.sp : tone(th.g, t, wx, wy); }
        }
      } else {
        const sh = me ? Math.min(U ? 99 : py, L ? 99 : px + 5, R ? 99 : TP - px + 6, D ? 99 : TP - py + 9) : 0, nt = me ? natural : nat2;
        c = tone(th.w, tx.t[k] * 0.62 + (sh < 4 ? -0.24 : sh < 9 ? -0.1 : 0.08), wx, wy); if (nt) { a = Y === 0 ? 0 : sh < 4 ? 150 : sh < 9 ? 95 : 48; }
      }
      if (bed && !me && py > 20) c = mix(c, [8, 10, 24], Math.min(1, (py - 20) / 12));
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = a;
    }
  }
  // veins between neighbouring blocks of the same ore, then clusters, then decor
  for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) {
    const X = x0 + i, Y = y0 + j, c = code(X, Y), ox = i * TP, oy = j * TP; if (X < 0 || Y < 0 || X >= g.w || Y >= g.h) continue;
    if (isOre(c)) { const id = ORES[c - T.ORE].id, r = oreColors(id); for (const [dx, dy] of [[1, 0], [0, 1]]) if (code(X + dx, Y + dy) === c) for (let q = 0; q < 3; q++) { const s = h2(X * 3 + q, Y * 5 + dx, 9) * 14 - 7, e = h2(X * 7 + q, Y * 3 + dy, 10) * 14 - 7; buf.line(ox + 16 + (dy ? s : 6), oy + 16 + (dx ? s : 6), ox + 16 + dx * TP + (dy ? e : -6), oy + 16 + dy * TP + (dx ? e : -6), 1.7 + (q === 1 ? 1.3 : 0), r, 0.46 + q * 0.12); } }
  }
  for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) {
    const X = x0 + i, Y = y0 + j, c = code(X, Y), ox = i * TP, oy = j * TP; if (X < 0 || Y < 0 || X >= g.w || Y >= g.h) continue; const v = h2(X, Y, 3);
    if (isOre(c)) buf.draw(oreTile(ORES[c - T.ORE].id, (v * 4) | 0), ox, oy); else if (isOil(c)) buf.draw(oilTile(OILS[c - T.OIL].id), ox, oy); else if (c === T.SCRAP) buf.draw(scrapTile((v * 3) | 0), ox, oy);
    else if (c === T.OPEN) { if (!op(X, Y + 1) && v < (Y === 0 ? 0.62 : 0.4) && !(Y === 0 && Math.abs(X - 15) < 3)) buf.draw(decor(theme, (v * 97) | 0), ox, oy + 3); else if (Y > 0 && !op(X, Y - 1) && v > 0.66) buf.draw(decor(theme, -1), ox, oy - 2); }
  }
  return img;
}
/** Far silhouettes for the parallax backdrop, one repeating strip per region. */
export function silhouette(id) { return dc.get('sil' + id, () => { const c = mk(256, 256), g = c.getContext('2d'); g.fillStyle = THEME[id].sil; for (let i = 0; i < 14; i++) { const x = h2(i, 1, 5) * 256, y = h2(i, 2, 5) * 256, s = 18 + h2(i, 3, 5) * 30; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); if (id === 'ancient') { g.rect(x + ox, y + oy, s * 0.4, s * 2.4); g.rect(x + ox - 4, y + oy, s * 0.4 + 8, 6); } else if (id === 'rock') g.rect(x + ox, y + oy, s * 0.8, s * 1.8); else if (id === 'lava') { g.moveTo(x + ox, y + oy + s * 2); g.lineTo(x + ox + s * 0.5, y + oy); g.lineTo(x + ox + s, y + oy + s * 2); } else g.ellipse(x + ox, y + oy, s, s * (id === 'toxic' ? 1.1 : 0.55), 0, 0, 7); g.fill(); } } return c; }); }
