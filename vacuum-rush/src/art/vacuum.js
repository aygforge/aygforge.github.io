// Vacuum machines are modelled as small height fields (local units, +x = intake) and projected at a
// 3/4 angle for any heading, so turning is smooth and light always falls from the same side.
import { rgb, ramp, pack } from './pix.js';
import { ART } from './sprites.js';
import { TAU, clamp } from '../core/util.js';

const EXT = 24, RES = 0.4, N = (EXT * 2) / RES, OBL = 0.72;
export const HEADINGS = 32;
export const MATS = ['', 'shell', 'shell2', 'trim', 'dark', 'metal', 'glass', 'accent', 'wheel', 'tread', 'mouth', 'glow', 'cap', 'swirl'];
const MI = Object.fromEntries(MATS.map((m, i) => [m, i]));

class Field {
  constructor(frame) { this.h = new Float32Array(N * N); this.m = new Uint8Array(N * N); this.f = frame; }
  /** sdf(x,y) < 0 inside; top(x,y) height; bev rounds the rim; mat name or fn(x,y). */
  put(x0, y0, x1, y1, sdf, z, bev, mat) {
    const a = Math.max(0, Math.floor((x0 + EXT) / RES)), b = Math.min(N - 1, Math.ceil((x1 + EXT) / RES)), c = Math.max(0, Math.floor((y0 + EXT) / RES)), d = Math.min(N - 1, Math.ceil((y1 + EXT) / RES));
    const mf = typeof mat === 'function' ? mat : null, mi = mf ? 0 : MI[mat], zf = typeof z === 'function' ? z : null;
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
      const x = i * RES - EXT, y = j * RES - EXT, s = -sdf(x, y); if (s <= 0) continue;
      let q = zf ? zf(x, y) : z; if (s < bev) { const t = 1 - s / bev; q -= bev * (1 - Math.sqrt(1 - t * t)); }
      const k = j * N + i; if (q >= this.h[k]) { this.h[k] = q; this.m[k] = mf ? MI[mf(x, y)] : mi; }
    }
    return this;
  }
  cyl(x, y, r, z, bev, mat) { return this.put(x - r, y - r, x + r, y + r, (a, b) => Math.hypot(a - x, b - y) - r, z, bev, mat); }
  dome(x, y, rx, ry, z0, z1, mat) { const q = (a, b) => Math.hypot((a - x) / rx, (b - y) / ry); return this.put(x - rx, y - ry, x + rx, y + ry, (a, b) => q(a, b) - 1, (a, b) => z0 + (z1 - z0) * Math.sqrt(Math.max(0, 1 - q(a, b) ** 2)), 0, mat); }
  box(x0, y0, x1, y1, r, z, bev, mat) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 - r, hy = (y1 - y0) / 2 - r; return this.put(x0, y0, x1, y1, (a, b) => { const p = Math.abs(a - cx) - hx, q = Math.abs(b - cy) - hy; return Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - r; }, z, bev, mat); }
  poly(p, r, z, bev, mat) {
    const n = p.length / 2, X = p.filter((_, i) => !(i & 1)), Y = p.filter((_, i) => i & 1);
    const sd = (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = X[j] - X[i], ey = Y[j] - Y[i], wx = x - X[i], wy = y - Y[i], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); const c1 = y >= Y[i], c2 = y < Y[j], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * Math.sqrt(d) - r; };
    return this.put(Math.min(...X) - r, Math.min(...Y) - r, Math.max(...X) + r, Math.max(...Y) + r, sd, z, bev, mat);
  }
  tube(p, w, z, mat) { for (let i = 0; i + 5 < p.length; i += 3) { const [ax, ay, az, bx, by, bz] = p.slice(i, i + 6), ex = bx - ax, ey = by - ay, L = ex * ex + ey * ey || 1, T = (x, y) => clamp(((x - ax) * ex + (y - ay) * ey) / L, 0, 1), D = (x, y) => { const t = T(x, y); return Math.hypot(x - ax - ex * t, y - ay - ey * t); }; this.put(Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w, (x, y) => D(x, y) - w, (x, y) => z + az + (bz - az) * T(x, y) + Math.sqrt(Math.max(0, w * w - D(x, y) ** 2)), 0, mat); } return this; }
  /** Recolour the visible top without changing its height (dz lifts or engraves it). */
  ink(x0, y0, x1, y1, test, mat, dz = 0) { for (let y = y0; y <= y1; y += RES) for (let x = x0; x <= x1; x += RES) { const i = Math.round((x + EXT) / RES), j = Math.round((y + EXT) / RES), k = j * N + i; if (i < 0 || j < 0 || i >= N || j >= N || !this.h[k] || !test(i * RES - EXT, j * RES - EXT)) continue; this.m[k] = MI[mat]; if (dz) { this.h[k] += dz; } } return this; }
  wheel(x, y, r, w) { const f = this.f; this.put(x - r, y - w, x + r, y + w, (a, b) => Math.max(Math.abs(a - x) - r, Math.abs(b - y) - w), (a) => r + Math.sqrt(Math.max(0, r * r - (a - x) ** 2)) * 0.98, 0.6, (a) => ((((a * 0.62 + f * 0.5) % 1) + 1) % 1 < 0.4 ? 'tread' : 'wheel')); return this; }
  nozzle(x0, x1, w, h = 4.2, mat = 'trim') { this.box(x0, -w, x1, w, 1.8, h, 1.2, mat); this.box(x1 - 2.4, -w + 1, x1 + 0.9, w - 1, 0.8, h - 1.2, 0.3, 'mouth'); return this.box(x1 - 4.6, -w + 1.4, x1 - 3, w - 1.4, 0.5, h + 0.5, 0.4, 'dark'); }
}
const ring = (cx, cy, r, w) => (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r) < w;

const MODELS = [
  { c: { shell: 'ee5548', shell2: 'fff1dc', trim: 'f7c65a', accent: '4fc2c4', cap: 'fff1dc' }, f(g) { // Mini: friendly round drum
    g.wheel(-5, -10.4, 3.4, 1.7).wheel(-5, 10.4, 3.4, 1.7).nozzle(6, 17, 7.4); g.box(4, -3, 12, 3, 2, 6.5, 2, 'shell');
    g.cyl(-2, 0, 11.4, 10.5, 3.6, 'shell').ink(-14, -12, 10, 12, ring(-2, 0, 9.7, 0.62), 'shell2').cyl(-2, 0, 6.6, 12.4, 1.8, 'cap').cyl(-2, 0, 2.5, 13.6, 1, 'accent');
    g.box(-15.5, -4, -11.4, 4, 1.4, 9, 1, 'trim'); g.ink(5, -3, 8, 3, (x, y) => Math.abs(y) < 2.6 && x > 5.4 && x < 7.4, 'dark'); } },
  { c: { shell: '3f86d8', shell2: 'eaf4fb', trim: 'f2f6fa', accent: 'ffb648', cap: 'eaf4fb' }, f(g) { // Home Pro: canister with hose
    g.wheel(-8, -10.6, 4.6, 1.9).wheel(-8, 10.6, 4.6, 1.9).nozzle(9, 18, 8.6); g.box(-14, -9, 8.5, 9, 4.5, 9.4, 3, 'shell'); g.box(-12, -6, -1.5, 6, 2.4, 11, 1.4, 'cap'); g.box(-10.4, -3.8, -3.4, 3.8, 1.8, 11.7, 0.9, 'glass');
    g.cyl(3.6, 0, 4, 11.4, 1.4, 'dark').tube([3.6, 0, 11, 8, 2.6, 9, 12.4, 0.6, 5], 2, 0, (x) => ((x * 0.8) % 1 + 1) % 1 < 0.5 ? 'metal' : 'dark').box(-16.6, -3.4, -13, 3.4, 1.2, 7.4, 1, 'accent').ink(0, -9, 1.6, 9, () => true, 'shell2'); } },
  { c: { shell: 'ffc928', shell2: '35384c', trim: '35384c', accent: 'f0523e', cap: '35384c' }, f(g) { // Turbo: twin vent sport body
    g.wheel(-9, -10.6, 4.4, 2.2).wheel(-9, 10.6, 4.4, 2.2).wheel(5, -8.6, 3, 1.5).wheel(5, 8.6, 3, 1.5).nozzle(9, 18, 7.6, 3.8);
    g.poly([-13, -7, -4, -8.4, 9, -4.6, 13, -2, 13, 2, 9, 4.6, -4, 8.4, -13, 7], 1.6, (x) => 9.2 - Math.max(0, x) * 0.34, 2.4, 'shell'); g.ink(-15, -2, 14, 2, (x, y) => Math.abs(y) < 1.7, 'shell2');
    for (const s of [-1, 1]) { g.box(-8, s * 5 - 2, -1, s * 5 + 2, 1.4, 11, 0.9, 'dark'); g.ink(-8, s * 5 - 2, -1, s * 5 + 2, (x, y) => ((x * 0.55) % 1 + 1) % 1 < 0.45 && Math.abs(y - s * 5) < 1.5, 'metal'); g.tube([-10, s * 4, 6, -17, s * 4, 5], 2, 0, 'metal'); g.cyl(-17.6, s * 4, 1.3, 6.6, 0.1, 'accent'); }
    g.box(-14.4, -10, -11, 10, 1, 13, 0.8, 'accent').dome(3.4, 0, 4, 3, 7, 10.6, 'glass'); } },
  { c: { shell: '2fb3a2', shell2: 'f6f3e6', trim: 'f6f3e6', accent: 'ff8a5c', cap: '2fb3a2' }, f(g) { // Cyclone: clear swirl chamber
    const f = g.f; g.wheel(-7, -10.4, 3.8, 1.8).wheel(-7, 10.4, 3.8, 1.8).nozzle(8, 17.6, 8.8); g.poly([-13, -6, -7, -9.6, 5, -8, 10, -3.6, 10, 3.6, 5, 8, -7, 9.6, -13, 6], 1, 7.4, 2.4, 'shell'); g.box(5, -2.6, 11, 2.6, 1.4, 9, 1.4, 'trim');
    g.cyl(-3, 0, 8.4, 9, 1, 'trim').cyl(-3, 0, 7.4, 15, 1.6, (x, y) => { const r = Math.hypot(x + 3, y), a = Math.atan2(y, x + 3) / TAU; return ((a * 2 + r * 0.14 + f * 0.25) % 1 + 1) % 1 < 0.42 ? 'swirl' : 'glass'; }).cyl(-3, 0, 3, 17, 1.2, 'accent').box(-16, -3, -12, 3, 1.2, 8.6, 1, 'accent'); } },
  { c: { shell: 'b9c4cf', shell2: 'ffc12e', trim: 'ffc12e', accent: 'e2503c', cap: '55617a' }, f(g) { // Industrial: steel drum, dual wheels
    for (const s of [-1, 1]) g.wheel(-10, s * 10.6, 4.6, 1.6).wheel(-10, s * 13.6, 4.6, 1.2).wheel(5, s * 10.8, 3.4, 1.6); g.nozzle(9, 18, 9.4, 5); g.box(6, -3.4, 12, 3.4, 1.4, 8, 1.4, 'metal');
    g.cyl(-2.5, 0, 12, 11, 1.8, 'shell').ink(-15, -13, 10, 13, ring(-2.5, 0, 10.4, 0.55), 'metal', -0.6).cyl(-2.5, 0, 8.4, 14.4, 2, 'shell2').cyl(-2.5, 0, 4.8, 16.6, 1.4, 'cap').ink(-8, -5, 3, 5, (x, y) => ((Math.atan2(y, x + 2.5) / TAU * 10 % 1) + 1) % 1 < 0.45 && Math.hypot(x + 2.5, y) > 2 && Math.hypot(x + 2.5, y) < 4.2, 'metal');
    for (const s of [-1, 1]) g.box(-5, s * 11 - 1.2, 0, s * 11 + 1.2, 0.5, 13, 0.6, 'accent'); } },
  { c: { shell: 'f5822e', shell2: 'fdf0dc', trim: '3d4860', accent: 'ffd23c', cap: 'fdf0dc' }, f(g) { // Road Master: utility wedge
    for (const s of [-1, 1]) g.wheel(-9, s * 10.8, 4.4, 2.1).wheel(4, s * 10.8, 3.6, 1.9); g.nozzle(10, 18.4, 11.4, 4.4);
    g.box(-15, -9.4, 13, 9.4, 2.4, (x) => clamp(10.6 - (x + 2) * 0.55, 3.6, 10.6), 1.8, 'shell'); g.box(-14, -7, -4, 7, 1.6, 13.6, 1.4, 'cap'); g.box(-6, -6, -3.4, 6, 0.8, 13, 0.5, 'glass'); g.ink(6, -9, 9.4, 9, (x, y) => (((x + y) * 0.26) % 1 + 1) % 1 < 0.5, 'trim'); g.ink(6, -9, 9.4, 9, (x, y) => (((x + y) * 0.26) % 1 + 1) % 1 >= 0.5, 'accent');
    g.dome(-10, 0, 2.6, 2.6, 13, 17, 'glow'); for (const s of [-1, 1]) g.box(-13, s * 5 - 1, -6, s * 5 + 1, 0.6, 14.4, 0.6, 'trim'); } },
  { c: { shell: '54688f', shell2: 'c9d3e2', trim: 'c9d3e2', accent: 'f04a4a', cap: '3d4a6c' }, f(g) { // Titan: armoured, very wide mouth
    for (const s of [-1, 1]) g.box(-14, s * 11 - 3, 6, s * 11 + 3, 2, 7.4, 1.6, (x) => ((x * 0.5 + g.f * 0.5) % 1 + 1) % 1 < 0.45 ? 'tread' : 'wheel'); g.nozzle(8, 18.6, 15, 6); g.poly([5, -9, 13, -12.6, 13, 12.6, 5, 9], 0.8, 8, 1.4, 'shell');
    g.poly([-14, -6, -9, -9.4, 5, -9.4, 9, -5, 9, 5, 5, 9.4, -9, 9.4, -14, 6], 0.8, 11, 1.6, 'shell').poly([-11, -4, -7, -6.4, 2, -6.4, 5, -3, 5, 3, 2, 6.4, -7, 6.4, -11, 4], 0.6, 13.6, 1.2, 'cap'); g.box(-7, -3, 1, 3, 1.4, 15.2, 1, 'accent').ink(-6, -2, 0, 2, (x) => ((x * 0.5) % 1 + 1) % 1 < 0.4, 'dark');
    for (const s of [-1, 1]) for (const x of [-8.4, -2.2, 3.4]) g.cyl(x, s * 8, 0.95, 12, 0.5, 'metal'); g.ink(9.4, -12, 11, 12, (x, y) => ((y * 0.24) % 1 + 1) % 1 < 0.5, 'accent'); } },
  { c: { shell: '8a58d8', shell2: 'e8dcff', trim: '3f2f6e', accent: 'ff7ac0', cap: 'e8dcff' }, f(g) { // Vortex: twin cyclones up front
    const f = g.f; for (const s of [-1, 1]) g.wheel(-9.4, s * 9.6, 4, 1.8); g.nozzle(10, 18.6, 10.6, 4.4); g.poly([-15, 0, -10, -8, 4, -10, 11, -6, 11, 6, 4, 10, -10, 8], 1.4, 8.4, 2.6, 'shell');
    for (const s of [-1, 1]) { g.cyl(3, s * 6.2, 6, 10, 0.9, 'trim'); g.cyl(3, s * 6.2, 5, 15, 1.4, (x, y) => { const r = Math.hypot(x - 3, y - s * 6.2), a = Math.atan2(y - s * 6.2, x - 3) / TAU * s; return ((a * 2 + r * 0.2 + f * 0.25) % 1 + 1) % 1 < 0.45 ? 'glow' : 'glass'; }); g.cyl(3, s * 6.2, 1.9, 16.4, 0.8, 'cap'); }
    g.poly([-13, 0, -8, -3.8, -3, -2.6, -3, 2.6, -8, 3.8], 0.8, 12, 1.6, 'cap').ink(-12, -1, -4, 1, (x, y) => Math.abs(y) < 0.9, 'accent'); } },
  { c: { shell: 'f2f7fd', shell2: '7ec4f4', trim: '7ec4f4', accent: '3f8fe8', cap: 'f2f7fd' }, f(g) { // Gravity: smooth saucer
    g.cyl(-1, 0, 11, 3, 1, 'dark').nozzle(9, 17.8, 8, 4, 'shell2'); g.cyl(-1, 0, 13.4, 7, 2, 'shell2').cyl(-1, 0, 12.4, 7.8, 0.6, 'glow'); g.dome(-1, 0, 11.4, 11.4, 6.6, 13, 'shell'); g.ink(-14, -13, 13, 13, ring(-1, 0, 7.2, 0.6), 'accent');
    g.dome(-1, 0, 4.6, 4.6, 11.6, 15.4, 'glass'); g.ink(-6, -5, 4, 5, ring(-1, 0, 2.2, 0.55), 'glow'); for (const a of [2.2, -2.2, 3.14]) g.dome(-1 + Math.cos(a) * 12.6, Math.sin(a) * 12.6, 2.6, 2.6, 4, 8.6, 'accent'); } },
  { c: { shell: '34304a', shell2: 'f4c04a', trim: 'f4c04a', accent: 'f4c04a', cap: '4a4568' }, f(g) { // Nova: black and gold space tech
    for (const s of [-1, 1]) g.wheel(-7, s * 10.6, 3.8, 1.8); g.nozzle(9, 18.4, 9.6, 4.6, 'shell').ink(9, -9, 11, 9, () => true, 'trim'); const hex = (r) => [0, 1, 2, 3, 4, 5].flatMap((i) => [-2 + Math.cos(i * TAU / 6) * r, Math.sin(i * TAU / 6) * r]);
    g.poly(hex(11.2), 1, 5.6, 1.2, 'trim').poly(hex(10.8), 0.8, 10, 1.6, 'shell').poly(hex(6.6), 0.6, 13, 1.4, 'cap'); g.ink(-14, -12, 10, 12, (x, y) => { const r = Math.hypot(x + 2, y); return r > 7.4 && r < 10 && ((Math.atan2(y, x + 2) / TAU * 12 % 1) + 1) % 1 < 0.2; }, 'accent');
    for (const s of [-1, 1]) { g.poly([-15, s * 8, -6, s * 7, -3, s * 11, -12, s * 13.4], 0.5, 9.6, 0.8, 'shell').ink(-16, -14, -11, 14, (x, y) => Math.abs(y) > 7, 'accent'); g.box(6, s * 4 - 1.1, 11, s * 4 + 1.1, 0.7, 9.4, 0.7, 'accent'); } g.dome(-2, 0, 3.6, 3.6, 12.4, 16.6, 'glow'); } },
];
const BASE = { dark: '3c4056', metal: 'aab6c6', glass: 'a8e0ee', wheel: '3a3c50', tread: '5c6078', mouth: '241f33', glow: '7ff0ff', swirl: 'ffffff' };

// Liveries: replacement paint plus a decal test in local units. Returns 0 paint, 1 second colour, 2 third colour.
const m1 = (v) => ((v % 1) + 1) % 1;
const SKINS = [
  ['7fd8b8', 'fff6e2', 'f6fff8', (x, y) => (Math.abs(y) < 2.2 ? 1 : 0)],
  ['f4b08a', 'ffe6d2', 'fff3e6', (x, y) => (Math.abs(Math.abs(y) - 3.4) < 0.7 ? 1 : 0)],
  ['2c3f80', 'dfe7f4', 'c4cfe4', (x, y) => (Math.hypot(x + 2, y - 5) < 4.2 && Math.hypot(x + 0.2, y - 3.6) > 3.7 ? 1 : 0)],
  ['ffbe2e', '3a3340', '3a3340', (x, y) => (m1((x + Math.abs(y)) * 0.15) < 0.42 ? 1 : 0)],
  ['1f9fb4', 'c8f2f0', 'eafcfa', (x, y) => { const v = m1((x + Math.sin(y * 0.9) * 1.5) * 0.16); return v < 0.24 ? 1 : v < 0.36 ? 2 : 0; }],
  ['a86a3c', 'fff0d6', 'f3d9ac', (x, y) => ((Math.floor(x / 2.6) + Math.floor(y / 2.6)) & 1 && Math.abs(y) < 5.3 ? 1 : 0)],
  ['f2647e', '4fb56a', '3a2f3c', (x, y) => (y > 3 ? 1 : Math.hypot(m1(x * 0.24) - 0.5, m1(y * 0.24) - 0.5) < 0.17 ? 2 : 0)],
  ['f2ead8', 'e58a86', '7fb4d6', (x, y) => { const b = Math.floor((y + 9) / 2.6); return b % 3 === 1 ? 1 : b % 3 === 2 ? 2 : 0; }],
  ['d2dae4', 'ffffff', '8b98ab', (x, y) => { const v = m1((x - y) * 0.09); return v < 0.16 ? 1 : v > 0.72 && v < 0.84 ? 2 : 0; }],
  ['c8283f', '58b45a', 'ffd8dc', (x, y) => { const a = Math.abs(Math.abs(y) - 4); return a < 1.9 - Math.abs(x + 2) * 0.42 ? 1 : 0; }],
  ['4a4e5c', 'ffcf33', 'f2f2ee', (x, y) => (Math.abs(y) < 1.1 && m1(x * 0.16) < 0.6 ? 1 : Math.abs(Math.abs(y) - 6.6) < 0.6 ? 2 : 0)],
  ['c87642', '5fae98', 'f0c39a', (x, y) => { const n = Math.sin(x * 0.9 + 2) + Math.sin(y * 1.1) + Math.sin((x + y) * 0.7); return n > 1.25 ? 1 : Math.hypot(m1(x * 0.22) - 0.5, m1(y * 0.22) - 0.5) < 0.13 ? 2 : 0; }],
  ['a9e4f4', 'ffffff', '62b8dc', (x, y) => { const v = m1((x + Math.abs(y) * 0.9) * 0.14); return v < 0.2 ? 1 : v < 0.34 ? 2 : 0; }],
  ['dcb272', '9c6636', 'f6e2b8', (x, y) => { const v = m1(x * 0.13); return v < 0.12 ? 1 : v > 0.55 && Math.abs(y) < 5 ? 2 : 0; }],
  ['f6ecd0', '4cbab4', 'e2604f', (x, y) => { const r = Math.hypot(x + 2, y); return Math.abs(r - 8.8) < 0.8 ? 1 : r < 8.8 && r > 7 && m1((Math.atan2(y, x + 2) / TAU) * 12) < 0.3 ? 2 : 0; }],
  ['6f8a4a', 'b9cf86', '43603a', (x, y) => { const u = m1(x * 0.17) - 0.5, v = m1(y * 0.17 + Math.floor(x * 0.17) * 0.5) - 0.5; return Math.abs(v) < 0.26 - Math.abs(u) * 0.6 ? (Math.abs(v) < 0.05 ? 2 : 1) : 0; }],
  ['4a2f86', 'fff0b8', 'c07ae8', (x, y) => { const i = Math.floor(x / 2.4), j = Math.floor(y / 2.4), h = ((i * 73 + j * 151) % 11 + 11) % 11; return h === 3 && m1(x / 2.4) < 0.42 && m1(y / 2.4) < 0.42 ? 1 : Math.sin(x * 0.4 + Math.sin(y * 0.5) * 1.6) > 0.86 ? 2 : 0; }],
  ['f7f3f4', 'cdb8ec', 'ffe4ee', (x, y) => { const r = Math.hypot(x + 2, y); return r > 9.4 ? 1 : m1((x + y) * 0.07) < 0.2 ? 2 : 0; }],
  ['f8f6f0', 'c0813c', 'e6b070', (x, y) => { const r = Math.hypot(x + 1, y), a = m1((Math.atan2(y, x + 1) / TAU) * 14); return r > 6 && r < 9.4 && x < 6 && Math.abs(a - 0.5) < 0.42 - Math.abs(r - 7.7) * 0.2 ? 1 : 0; }],
  ['2b2636', 'f6c445', 'fff0b0', (x, y) => { const r = Math.hypot(x + 2, y), a = m1((Math.atan2(y, x + 2) / TAU) * 16); return r > 6 && r < 11 && Math.abs(a - 0.5) < 0.32 - (r - 6) * 0.05 ? 1 : 0; }],
];
export const skinColours = (i) => SKINS[i].slice(0, 3);

const fields = new Map();
function field(model, frame) {
  const k = model * 4 + frame; let g = fields.get(k); if (g) return g;
  g = new Field(frame); MODELS[model].f(g);
  // Smoothed copy for side normals.
  const b = new Float32Array(N * N), R = 3; for (let y = R; y < N - R; y++) for (let x = R; x < N - R; x++) { let s = 0; for (let j = -R; j <= R; j += 1) for (let i = -R; i <= R; i += 1) s += g.h[(y + j) * N + x + i]; b[y * N + x] = s / 49; }
  g.s = b; fields.set(k, g); return g;
}
export const VAC_SIZE = 84;
/** Render one heading. Returns { w, h, b } with b = RGBA words; anchor is the centre of the footprint. */
export function drawVacuum(model, skin, dir, frame = 0, zoom = 1, headings = HEADINGS) {
  const g = field(model, frame), W = Math.round(VAC_SIZE * zoom), out = new Uint32Array(W * W), depth = new Float32Array(W * W).fill(-1), S = ART * zoom, a = (dir / headings) * TAU, ca = Math.cos(a), sa = Math.sin(a), c0 = W / 2, cy0 = W / 2 + 4 * zoom;
  const base = MODELS[model].c, sk = skin >= 0 ? SKINS[skin] : null, cols = MATS.map((m) => ramp((m && ((sk && (m === 'shell' ? sk[0] : m === 'shell2' || m === 'trim' ? sk[1] : m === 'cap' ? sk[2] : null)) || base[m] || BASE[m])) || 'ffffff'));
  const extra = sk ? [ramp(sk[1]), ramp(sk[2])] : null, H = g.h, M = g.m, B = g.s, step = 0.34;
  const at = (x, y) => { const i = Math.round((x + EXT) / RES), j = Math.round((y + EXT) / RES); return i > 1 && j > 1 && i < N - 2 && j < N - 2 ? j * N + i : -1; };
  for (let py = 0; py < W; py++) for (let px = 0; px < W; px++) {
    const wx = (px + 0.5 - c0) / S, sy = (py + 0.5 - cy0) / S; if (wx * wx > 24 * 24) continue;
    for (let z = 18; z > 0; z -= step) {
      const wy = sy + z * OBL, lx = wx * ca + wy * sa, ly = -wx * sa + wy * ca, k = at(lx, ly); if (k < 0 || H[k] < z) continue;
      const top = H[k] - z < 0.9, mat = M[k]; let gx, gy, nz;
      if (top) { const q = (n) => { const d = H[n] - H[k]; return Math.abs(d) > 1.1 ? 0 : d; }; gx = (q(k + 1) - q(k - 1)) / (2 * RES); gy = (q(k + N) - q(k - N)) / (2 * RES); nz = 1; }
      else { gx = (B[k + 1] - B[k - 1]) / RES; gy = (B[k + N] - B[k - N]) / RES; const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l; nz = 0.25; }
      const nx = -(gx * ca - gy * sa), ny = -(gx * sa + gy * ca), l = Math.hypot(nx, ny, nz), li = (nx * -0.46 + ny * -0.5 + nz * 0.735) / l;
      let t = li > 0.93 ? 5 : li > 0.8 ? 4 : li > 0.58 ? 3 : li > 0.28 ? 2 : 1, R = cols[mat];
      if (!top) t = Math.min(t, z < 1.6 ? 1 : 3); if (top && li > 0.66 && li < 0.8 && nz === 1 && !gx && !gy) t = 4;
      if (mat === 1 && extra) { const p = SKINS[skin][3](lx, ly); if (p) R = extra[p - 1]; }
      if (mat === MI.mouth) t = top ? 2 : 1; if (mat === MI.glow) t = Math.max(3, Math.min(6, t + 1)); if (mat === MI.glass && top) { const v = m1((wx + wy) * 0.12); t = v < 0.2 ? 6 : Math.max(2, t - 1); }
      out[py * W + px] = R[t]; depth[py * W + px] = z + wy * 0.72; break;
    }
  }
  // Crisp contour and inner creases.
  const o = new Uint32Array(out), E = cols[1][0]; for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
    const k = y * W + x; if (!out[k]) { if (out[k - 1] || out[k + 1] || out[k - W] || out[k + W]) o[k] = (E & 0xffffff) | 0xff000000; continue; }
    if (depth[k - W] > 0 && depth[k] - depth[k - W] > 3.4 && depth[k + W] > 0) { /* keep lit rim */ } else if (depth[k - W] > 0 && depth[k - W] - depth[k] > 3.4) { const v = out[k]; o[k] = pack((v & 255) * 0.72, ((v >> 8) & 255) * 0.7, ((v >> 16) & 255) * 0.78); }
  }
  for (let i = 0; i < o.length; i++) o[i] >>>= 0;
  return { w: W, h: W, b: o, ox: c0, oy: cy0 };
}
export const MODEL_COLOURS = MODELS.map((m) => m.c);
