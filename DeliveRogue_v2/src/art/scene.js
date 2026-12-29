// Exterior and scene art: street apron around the arena, scooter, skyline, storefronts, logo lettering.
import { tone } from './raster.js';
import { PAT } from './tiles.js';
import { drawIcon } from './icons.js';
export const THEME = { // awning A, awning B, sidewalk, roof, sky top, sky bottom, light
  r01: ['#d8433c', '#fbf0d8', '#8a7a8c', '#7a3f3a', '#2b2450', '#c4586a', '#ffd76a'], r02: ['#3f8a4d', '#fbf0d8', '#94806e', '#8a4a34', '#3a2450', '#e0785a', '#ffb13d'], r03: ['#2f7a72', '#f0dcb8', '#6f7f90', '#4a3a34', '#1f3a58', '#7ab0b8', '#ffe0a0'], r04: ['#2a4a7a', '#f5efe2', '#7a8494', '#2b3a5a', '#1b2448', '#8a6aa8', '#ff8a9a'], r05: ['#9c3f2c', '#f2c050', '#a08468', '#6a3a2c', '#40203c', '#e88a4a', '#ffa04a'],
  r06: ['#f59ab8', '#e4f8ff', '#8ab0c8', '#4a8ab0', '#2a4a88', '#a8dcf0', '#c8f4ff'], r07: ['#c98a4a', '#fff4dc', '#a89888', '#8a6248', '#4a4a80', '#f0c0a0', '#ffe8b0'], r08: ['#e0702c', '#3fae9a', '#b0906a', '#9a4a34', '#4a2458', '#f08a5a', '#ffd23f'], r09: ['#b8303c', '#f0c050', '#6a6478', '#5a2434', '#1c1c40', '#6a3a78', '#ff6a5a'], r10: ['#3a3f68', '#ff4fa0', '#5a5f78', '#2a2d48', '#101428', '#3a3470', '#5ef0e0'],
};
const h = (x, y) => { let q = Math.imul(x + 1, 374761393) ^ Math.imul(y + 7, 668265263); q = Math.imul(q ^ q >>> 13, 1274126177); return ((q ^ q >>> 16) >>> 0) / 4294967296; };
// Full-height strip behind the arena: roof above, awning + pavement + road below.
export function paintApron(rid, W, H, ay) {
  const [a, b, side, roof] = THEME[rid], out = new Uint32Array(W * H), bot = ay + 528;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let m, v;
    if (y < bot) { const r = y >> 3, u = (x + (r & 1) * 8) & 15; m = roof; v = .3 + (y & 7) / 7 * .16 - (u === 0 ? .14 : 0) + (h((x + (r & 1) * 8) >> 4, r) - .5) * .1; if (ay - y < 5) { m = b; v = ay - y < 2 ? .3 : .56; } }
    else { const d = y - bot, s = (x / 18 | 0) & 1; const sc = 25 + Math.round(Math.sqrt(Math.max(0, 81 - ((x % 18) - 8.5) ** 2)) * .8);
      if (d < 4) { m = '#3a3044'; v = d < 1 ? .6 : .34; } else if (d < sc) { m = s ? a : b; v = .74 - d / sc * .3; if (d > sc - 2) v -= .16; } else if (d < 104) { const r = (d / 13) | 0, u = (x + (r & 1) * 15) % 30; m = side; v = .47 + (h((x + (r & 1) * 15) / 30 | 0, r) - .5) * .12 - (u === 0 || d % 13 === 0 ? .16 : u === 1 || d % 13 === 1 ? -.08 : 0); if (d < sc + 8) v -= .16 * (1 - (d - sc) / 8); }
      else if (d < 110) { m = '#c8c0b8'; v = d < 106 ? .72 : .42; } else { m = '#3a3a4c'; v = .4 + (h(x, y) - .5) * .1; if (d > 148 && d < 152 && x % 44 < 24) { m = '#e8dcb8'; v = .66; } } }
    out[y * W + x] = tone(m, v, x, y);
  }
  return out;
}
// Parked or driving scooter, facing right, origin at ground centre.
export function drawScooter(p, col, t = 0, o = {}) {
  const w = q => { p.ell(q, -6, 6, 6, '#23202e'); p.ell(q, -6, 3, 3, '#aeb8c4'); p.save().at(q, -6).rot(t * 6.28); p.line(-3, 0, 3, 0, 1, '#5a6272', { on: 1 }); p.line(0, -3, 0, 3, 1, '#5a6272', { on: 1 }); p.restore(); };
  p.cap(15, -8, 18, -26, 1.6, 1.4, '#6a7284'); w(-14); w(17); p.poly([[-22, -10], [-20, -19], [-4, -20], [0, -11], [9, -11], [13, -22], [18, -22], [15, -7], [-4, -6]], col, { t: .6 }); p.box(-19, -23, 17, 4, 2, '#3a2a34', { t: .5 }); p.cap(13, -28, 20, -29, 1.3, 1.3, '#3a3f4c'); p.ell(19, -21, 2.8, 2.8, '#ffe9a0'); p.px(-14, -15, '#ffffff', .85, 9, 1); if (!o.nobox) { p.box(-26, -39, 18, 16, 2, o.bag || '#d8433c', { t: .6 }); p.box(-26, -39, 18, 4, 2, o.bag || '#d8433c', { t: .74 }); p.px(-19, -32, '#fbf0d8', .8, 5, 5); } if (o.lamp) p.px(20, -22, '#ffffff', .95, 2, 3);
}
// Storefront for the garage and episode map: 128x112, origin bottom centre.
export function drawStore(p, rid, t = 0) {
  const [a, b, , roof, , , light] = THEME[rid]; p.box(-54, -78, 108, 78, 1, roof, { t: .46 }); p.box(-58, -84, 116, 8, 2, roof, { t: .64 }); for (let y = -70; y < -4; y += 8) for (let x = -50; x < 50; x += 14) p.px(x + ((y / 8) & 1) * 7, y, roof, .38, 9, 1);
  p.box(-46, -40, 50, 32, 2, '#2a2234', { t: .3 }); p.box(-43, -37, 44, 26, 1, light, { t: .6, g: .3 }); p.px(-22, -37, '#2a2234', .3, 2, 26); for (const [x, y] of [[-38, -20], [-30, -18], [-14, -20], [-6, -18]]) p.ell(x, y, 3.4, 4, a, { v: -.12 }); p.box(-46, -9, 50, 5, 1, b, { t: .6 });
  p.box(14, -44, 30, 44, 2, '#2a2234', { t: .3 }); p.box(17, -41, 24, 41, 1, a, { t: .5 }); p.box(20, -37, 18, 18, 1, light, { t: .64 }); p.ell(37, -16, 1.6, 1.6, '#ffe9a0');
  for (let i = 0; i < 9; i++) { const x = -54 + i * 12; p.box(x, -58, 12.2, 15, 0, i & 1 ? b : a, { t: .68, g: .3 }); p.ell(x + 6, -43, 6, 4, i & 1 ? b : a, { v: -.1 }); }
  p.box(-24, -110, 48, 34, 6, '#2a2234', { t: .36 }); p.box(-21, -107, 42, 28, 5, b, { t: .66 }); for (let i = 0; i < 10; i++) p.ell(-20 + i * 4.5, -109, 1.3, 1.3, (i + Math.floor(t * 4)) & 1 ? light : '#6a5a4a'); p.save().at(0, -92).scale(.78); drawIcon(p, 'emblem:' + rid); p.restore();
}
// Skyline: dithered sky gradient, stars, two building layers with lit windows; w x h buffer.
export function paintSky(rid, W, H, seed = 3, hz = Math.floor(H * .74)) {
  const [, , side, roof, s0, s1, light] = THEME[rid], out = new Uint32Array(W * H), B1 = [], B2 = []; for (let x = 0, i = 0; x < W; i++) { const w = 20 + h(i, seed) * 26 | 0; B1.push([x, w, 26 + h(i, seed + 1) * H * .3]); x += w; } for (let x = -8, i = 0; x < W; i++) { const w = 26 + h(i, seed + 5) * 34 | 0; B2.push([x, w, 12 + h(i, seed + 6) * H * .2]); x += w; }
  const hit = (L, x, y) => { for (const [X, w, q] of L) if (x >= X && x < X + w) return y > hz - q ? [x - X, y - (hz - q), w, X] : null; return null; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y / hz; let m = q < .5 + (((x ^ y) & 1) ? .06 : -.06) ? s0 : s1, v = q < .5 ? .3 + q * .7 : .3 + (q - .5) * .8; if (q < .45 && h(x, y) > .9965) { m = light; v = .8; }
    const f = hit(B2, x, y), g = f || hit(B1, x, y); if (g) { const [u, d, w, X] = g; m = f ? roof : s0; v = f ? .24 : .42; if (d < 2) v += .16; if (u < 1) v += .08; const cx = u % 8, cy = d % 10; if (d > 6 && u > 3 && u < w - 4 && cx > 2 && cx < 6 && cy > 2 && cy < 7) { if (h(X + (u >> 3), (d / 10 | 0) + (f ? 40 : 0)) > .56) { m = light; v = f ? .66 : .5; } else v -= .1; } }
    if (y >= hz) { m = side; const r = (y - hz) / 10 | 0, z = (x + (r & 1) * 14) % 28; v = .44 + (h((x + (r & 1) * 14) / 28 | 0, r) - .5) * .1 - (z === 0 || (y - hz) % 10 === 0 ? .14 : 0); if (y - hz < 2) v = .7; } out[y * W + x] = tone(m, v, x, y); }
  return out;
}
// Original lettering, 5x7 cells, drawn as bevelled blocks.
const L = { D: ['1111.', '11.11', '11.11', '11.11', '11.11', '11.11', '1111.'], E: ['11111', '11...', '11...', '1111.', '11...', '11...', '11111'], L: ['11...', '11...', '11...', '11...', '11...', '11...', '11111'], I: ['1111', '.11.', '.11.', '.11.', '.11.', '.11.', '1111'], V: ['11.11', '11.11', '11.11', '11.11', '11.11', '.111.', '..1..'], R: ['1111.', '11.11', '11.11', '1111.', '111..', '11.1.', '11.11'], O: ['.111.', '11.11', '11.11', '11.11', '11.11', '11.11', '.111.'], G: ['.1111', '11...', '11...', '11.11', '11.11', '11.11', '.1111'], U: ['11.11', '11.11', '11.11', '11.11', '11.11', '11.11', '.111.'] };
const word = (p, s, x, y, c, m, m2) => { for (const ch of s) { const g = L[ch]; g.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') p.box(x + i * c, y + j * c + c * .9, c, c, 0, m2, { t: .4, bev: 0, g: 0 }); }); g.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') p.box(x + i * c, y + j * c, c + .01, c + .01, 0, m, { t: .82 - j * .055, bev: 0, g: 0 }); }); x += (g[0].length + 1) * c; } };
export function drawLogo(p) { // 178x74, origin top-left
  word(p, 'DELIVE', 47, 5, 4, '#fbf0d8', '#8a5a6c'); word(p, 'ROGUE', 53, 39, 4.4, '#f6b93b', '#a8412c'); p.save().at(23, 60); p.rot(-.12); drawScooter(p, '#e5484d', 0, {}); p.restore(); for (const [x, y, w] of [[2, 30, 12], [0, 38, 8], [4, 46, 6]]) p.box(x - 1, y - 14, w, 2.4, 1, '#4cc2a0', { t: .7 });
}
export { PAT };
