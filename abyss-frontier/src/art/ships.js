// Five submarines as part lists in ship space (nose = +x). A single rasteriser draws them at any angle and scale,
// always lit from the top-left of the screen, so the drill, hull and propeller stay one connected machine in every direction.
import { Buf, ramp, tone, lit, inPoly, LRU, mix } from './px.js';

const M = {
  yellow: ramp('#7a3a1c', '#c46a1e', '#f0a42a', '#ffcf4a', '#fff0a0'), cream: ramp('#8a6a52', '#c9a67c', '#f0d9ae', '#fff6dc'), steel: ramp('#252c44', '#45526c', '#6f8296', '#a4b9c2', '#e2f0ee'),
  slate: ramp('#1f2438', '#363f58', '#55617a', '#7d8b9f', '#b4c2c9'), copper: ramp('#4e1f28', '#8c3d31', '#c66f42', '#ec9f62', '#ffd7a4'), green: ramp('#0d3a34', '#17614a', '#2b9459', '#62c868', '#c2f29a'), lime: ramp('#3f7a1a', '#86c42c', '#d3f25c'),
  red: ramp('#4d0f28', '#8f1c33', '#cf3438', '#f4694a', '#ffb588'), plate: ramp('#2b2130', '#4d3a47', '#7a5d62', '#b08c84', '#e3c6b0'), bronze: ramp('#3d2322', '#74462a', '#b07a38', '#dfb45c', '#fdeaa6'), navy: ramp('#10143a', '#1d2a62', '#31478c', '#5673b8', '#a3bfe6'),
  glass: ramp('#17466e', '#2882ad', '#5ac8dc', '#b2f4ee', '#ffffff'), visor: ramp('#7a2a12', '#d9691c', '#ffb53a', '#fff0a8'), cyan: ramp('#16708e', '#35c4d4', '#a2fbf0', '#ffffff'), dark: ramp('#0e1024', '#1c2038', '#2e3450'), rubber: ramp('#191a2c', '#2e3046', '#4a4e66', '#6f7488'),
  d1: ramp('#33394e', '#5d677c', '#8d9aaa', '#c0ced3', '#f4fbf6'), d2: ramp('#2c4a5e', '#4d8398', '#7dbcc4', '#b9ecdf', '#ffffff'), d3: ramp('#7a4416', '#c07e20', '#f0b838', '#ffe27a', '#fffbd8'), d4: ramp('#17407c', '#2b86c4', '#4fd4e8', '#b0fff2', '#ffffff'),
};
const E = (x, y, rx, ry, m, o) => ({ k: 'e', x, y, rx, ry, m, ...o });
const B = (x, y, hw, hh, r, m, o) => ({ k: 'b', x, y, hw, hh, r, m, ...o });
const P = (pts, m, o) => ({ k: 'p', pts, m, ...o });
const seam = (at, w = 0.8, dt = -0.28) => (u) => (at.some((a) => Math.abs(u - a) < w / 2) ? dt : 0);
const rivets = (sx, y0) => (u, v) => (Math.abs(((u % sx) + sx) % sx - sx / 2) < 0.6 && Math.abs(v - y0) < 0.6 ? 0.3 : 0);

/** Drill cone with a rotating spiral. `len`,`rad` in ship units; `twist` sets the groove pitch. */
const drill = (x, len, rad, m, twist, o = {}) => ({ k: 'd', x, y: o.y || 0, len, rad, m, twist, ...o });
const prop = (x, r, m, ph) => { const a = Math.cos(ph * 1.5708); return [B(x + 1.2, 0.8, 1.6, 1.4, 0.8, 'steel'), E(x, 0.8 - r * 0.5, 1.3, Math.max(0.9, r * 0.52 * Math.abs(a) + 0.8), m), E(x, 0.8 + r * 0.5, 1.3, Math.max(0.9, r * 0.52 * Math.abs(a) + 0.8), m, { b: -0.12 }), E(x + 0.2, 0.8, 1.3, 1.3, 'bronze')]; };

const SHIPS = {
  reef: (f, L, dm) => [
    ...prop(-13.5, L.speed > 4 ? 6.5 : 5, 'copper', f), P([[-11, -1], [-15.5, -7.5], [-11.5, -7.5], [-6, -4]], 'yellow', { t: 0.42 }), P([[-11, 3], [-14.5, 9], [-10.5, 9], [-6, 6]], 'yellow', { t: 0.24 }),
    drill(8, 11 + L.long, 6, dm, 1.05), B(8.6, 0.8, 1.9, 6.4, 1.2, 'steel', { cyl: 1 }),
    E(-1.5, 1, 11, 9, 'yellow', { tex: (u, v) => (Math.abs(v - 3.6) < 0.5 ? -0.25 : 0) + (v > 3.6 ? -0.08 : 0) }), P([[-11, 4.8], [8.5, 4.8], [6, 8], [2, 10], [-5, 10], [-9, 7.8]], 'cream', { t: 0.5, clip: [-1.5, 1, 11, 9], g: [0, 1, -0.3] }),
    ...(L.hull > 4 ? [B(-3, 7.6, 6, 1.5, 0.8, 'steel', { cyl: 1, tex: rivets(3, 0) })] : []), ...(L.tank > 4 ? [B(-6, -5.6, 3.6, 2, 1.8, 'copper', { cyl: 1, tex: seam([-6]) })] : []),
    B(1, -6.4, 6.6, 1.4, 1, 'copper', { cyl: 1 }), { ...E(1, -7.5, 5.6, 5.4, 'glass'), cut: -6.6 }, E(-1.2, -9.6, 1.2, 1, 'cream', { b: 0.5, flat: 1 }), E(1.6, -7.6, 1.5, 1.7, 'copper', { b: 0.05, cut2: 1 }),
    E(-4.5, 1, 2.9, 2.9, 'steel'), E(-4.5, 1, 1.9, 1.9, 'glass'), E(2.6, 1.2, 2.3, 2.3, 'steel'), E(2.6, 1.2, 1.4, 1.4, 'glass'), E(6.4, 5.4, 1.7, 1.7, 'cream', { b: 0.3 }),
  ],
  rock: (f, L, dm) => [
    ...prop(-15, L.speed > 4 ? 6.5 : 5, 'steel', f), B(-9, -8.6, 1.5, 3.2, 0.8, 'copper', { cyl: 0 }), B(-5.4, -8.8, 1.5, 3.8, 0.8, 'copper', { cyl: 0 }), E(-9, -11.8, 1.9, 0.9, 'dark'), E(-5.4, -12.6, 1.9, 0.9, 'dark'),
    drill(9.5, 9 + L.long, 8.4, dm, 0.75, { stage: 1 }), B(8.6, 0.6, 2.8, 8.8, 1.6, 'copper', { cyl: 1, tex: rivets(99, 0) }),
    B(-3, 0.4, 11, 8, 2.6, 'slate', { bev: 3.4, tex: (u, v) => seam([-8.2, 1.8])(u) + (Math.abs(Math.abs(v - 0.4) - 5.8) < 0.6 && Math.abs(((u + 40) % 3.4) - 1.7) < 0.6 ? 0.35 : 0) }),
    B(-3.4, 8.6, 9.6, 2.6, 2.5, 'rubber', { cyl: 1, tex: (u, v) => (Math.abs((((u + f * 0.8) % 3.2) + 3.2) % 3.2 - 1.6) < 0.6 ? -0.25 : 0) }), ...[-9.6, -5.4, -1.2, 3].map((x) => E(x, 8.7, 1.5, 1.5, 'steel')),
    ...(L.hull > 4 ? [P([[-13, -6.4], [-9, -6.4], [-9, 5.6], [-13, 5.6]], 'copper', { t: 0.5, g: [0.6, 1, -0.2] })] : []), ...(L.tank > 4 ? [B(-3.2, 3.6, 3.6, 1.9, 1.8, 'copper', { cyl: 1, tex: seam([-3.2]) })] : []),
    P([[-1, -7.6], [6, -7.6], [7.4, -2], [-1, -2]], 'copper', { t: 0.55, g: [0, 1, -0.2] }), P([[0.6, -6.2], [5, -6.2], [6, -3.4], [0.6, -3.4]], 'glass', { t: 0.6, g: [0.8, 1, -0.3] }), E(6.6, 5, 1.8, 1.8, 'cream', { b: 0.3 }),
  ],
  toxic: (f, L, dm) => [
    ...prop(-15.5, L.speed > 4 ? 6.2 : 4.8, 'lime', f), P([[-13, 0], [-17, -7], [-12.5, -7.4], [-7, -4]], 'green', { t: 0.4 }), P([[-13, 2], [-16, 8.6], [-12, 8.8], [-7, 6]], 'green', { t: 0.2 }),
    B(-8, -7.6, 3.6, 2.6, 2.4, 'lime', { cyl: 1, tex: seam([-9.4, -6.6]) }), B(-0.6, -7.8, 3.6, 2.6, 2.4, 'lime', { cyl: 1, tex: seam([-2, 0.8]) }), ...(L.tank > 4 ? [B(-5, 8, 5.4, 2, 1.9, 'lime', { cyl: 1, tex: seam([-7, -3]) })] : []),
    drill(9.6, 12 + L.long, 4.6, dm, 1.35), B(9.2, 0.6, 2.1, 5.4, 1.2, 'rubber', { cyl: 1 }), B(-2.2, 0.6, 12.4, 7.2, 7, 'green', { cyl: 1, tex: seam([-9, -4.4]) }),
    ...[-9, -4.4].map((x) => B(x, 0.6, 1.1, 7.6, 0.9, L.hull > 4 ? 'bronze' : 'steel', { cyl: 1 })),
    E(1.2, -1.2, 3.9, 3.9, 'rubber'), E(1.2, -1.2, 2.8, 2.8, 'visor'), E(7.2, -1, 3.1, 3.4, 'rubber'), E(7.2, -1, 2.1, 2.4, 'visor'), B(4.4, 4.4, 2.6, 1.8, 0.8, 'rubber', { tex: (u) => (Math.abs((((u + 20) % 1.8)) - 0.9) < 0.4 ? 0.3 : 0) }),
  ],
  lava: (f, L, dm) => [
    P([[-15, -6.6], [-18.4 - (f % 2), -4.8], [-15, -3]], 'visor', { t: 0.7 }), P([[-15, 3.4], [-18.4 - ((f + 1) % 2), 5.2], [-15, 7]], 'visor', { t: 0.7 }), B(-12, -4.8, 3.6, 2.4, 1.2, 'plate', { cyl: 1 }), B(-12, 5.2, 3.6, 2.4, 1.2, 'plate', { cyl: 1, b: -0.1 }), ...(L.speed > 4 ? [B(-13.4, 0.2, 3, 1.8, 1, 'steel', { cyl: 1 })] : []),
    P([[-6, -5], [-14, -13], [-7.5, -12.4], [2.5, -6]], 'red', { t: 0.62, g: [0, 1, -0.2] }), P([[-6, 5], [-12.5, 11.4], [-6.5, 11.4], [1, 6]], 'red', { t: 0.22 }),
    drill(9, 10 + L.long, 5.4, dm, 0.9, { tri: 1 }), P([[-12, -5.6], [0, -7.6], [7.4, -5.4], [11, 0.4], [7.4, 6.2], [0, 8], [-12, 6.4]], 'red', { n: [0, 8], tex: (u, v) => (v > 2.4 && v < 3.3 ? -0.2 : 0) }),
    P([[2.2, -7.4], [7.6, -5.4], [11.2, 0.4], [7.6, 6.2], [2.2, 7.8], [5, 0.4]], 'plate', { n: [0, 8] }), P([[-2.4, -7.6], [1, -7.7], [3.8, 0.4], [1, 8], [-2.4, 7.8], [0.6, 0.4]], 'plate', { n: [0, 8], b: -0.1 }), ...(L.hull > 4 ? [P([[-6.6, -6.8], [-3.6, -7.2], [-0.8, 0.4], [-3.6, 7.6], [-6.6, 7.2], [-3.8, 0.4]], 'plate', { n: [0, 8], b: -0.16 })] : []),
    P([[-9.6, -5.8], [-3.2, -7], [-1.6, -3.4], [-9, -2.6]], 'visor', { t: 0.66, g: [1, 1, -0.3] }), ...(L.tank > 4 ? [B(-8, 3.6, 3, 1.6, 1.4, 'visor', { cyl: 1 })] : []), E(9.2, 0.4, 1.4, 2.6, 'visor', { b: 0.1 }),
  ],
  ancient: (f, L, dm) => [
    ...prop(-15, L.speed > 4 ? 6.4 : 5, 'bronze', f), P([[-10, -3], [-17, -10], [-13, -10.6], [-5, -6]], 'bronze', { t: 0.6, g: [0, 1, -0.2] }), P([[-10, 4], [-16, 10.6], [-12, 11], [-4, 7]], 'bronze', { t: 0.3 }), B(-4, -10.4, 0.8, 3, 0.6, 'bronze'), E(-4, -13.2, 1.9, 1.9, 'cyan', { b: 0.15 }),
    drill(9.4, 10.6 + L.long, 6.2, dm, 1.15, { crown: 1 }), E(-2, 0.6, 12, 7.8, 'navy', { tex: (u, v) => (Math.abs(v - 0.6 - Math.sin(u * 0.55) * 1.1) < 0.45 && u < 0 ? 0.4 : 0) }), P([[-13, 3.4], [10, 3.4], [7, 6.6], [0, 8.6], [-8, 7.4]], 'bronze', { t: 0.4, clip: [-2, 0.6, 12, 7.8], g: [0, 1, -0.25] }),
    { k: 'r', x: -1, y: 0.6, rx: 5.2, ry: 10.2, w: 0.2, m: 'bronze' }, ...(L.hull > 4 ? [{ k: 'r', x: -7, y: 0.6, rx: 3.2, ry: 8.2, w: 0.26, m: 'bronze' }] : []), E(5.2, -1.4, 4, 3.6, 'bronze'), E(5.6, -1.5, 2.9, 2.5, 'cyan'), B(9.6, 0.6, 1.7, 6.2, 1.2, 'bronze', { cyl: 1 }), ...(L.tank > 4 ? [E(-8.4, 0.4, 2.4, 2.4, 'bronze'), E(-8.4, 0.4, 1.4, 1.4, 'cyan')] : []),
    ...[-3.4, 0.2, 3.6].map((x) => E(x, 5.4, 0.8, 0.8, 'cyan', { b: 0.3, flat: 1 })),
  ],
};

function hit(p, u, v, f) {
  // returns [t-shape normal nx, ny] or null
  if (p.clip) { const [x, y, a, b] = p.clip, e = ((u - x) / a) ** 2 + ((v - y) / b) ** 2; if (e > 1) return null; }
  if (p.k === 'e') { if (p.cut !== undefined && v > p.cut) return null; const a = (u - p.x) / p.rx, b = (v - p.y) / p.ry; return a * a + b * b > 1 ? null : [a, b]; }
  if (p.k === 'r') { const a = (u - p.x) / p.rx, b = (v - p.y) / p.ry, e = a * a + b * b; if (e > 1 || e < (1 - p.w * 1.6) ** 2 || (a < 0 && Math.abs(b) < 0.72)) return null; return [a * 0.6, b * 0.8]; }
  if (p.k === 'b') { const a = u - p.x, b = v - p.y, qx = Math.abs(a) - p.hw + p.r, qy = Math.abs(b) - p.hh + p.r, sd = Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - p.r; if (sd > 0) return null; const bv = p.bev || 2, e = Math.max(0, 1 + sd / bv); return [qx > qy || p.r > 3 ? Math.sign(a) * e * 0.75 * (Math.abs(a) > p.hw - bv * 1.4 ? 1 : 0) : 0, p.cyl ? (b / p.hh) * 0.92 : p.cyl === 0 ? 0 : Math.sign(b) * e * 0.8 * (Math.abs(b) > p.hh - bv ? 1 : 0)]; }
  if (p.k === 'p') return inPoly(p.pts, u, v) ? (p.n ? [0.05, ((v - 0.4) / p.n[1]) * 0.9] : [0, 0]) : null;
  if (p.k === 'd') { const a = (u - p.x) / p.len; if (a < 0 || a > 1) return null; let r = p.rad * (p.stage ? (a < 0.45 ? 1 - a * 0.35 : 0.62 * (1 - (a - 0.45) / 0.55) + 0.06) : p.crown ? (1 - a) ** 0.72 : 1 - a * 0.97); if (p.tri) r = p.rad * (1 - a) * (1 + 0.16 * Math.sin((a * 3 + f / 4) * 6.283)); const b = (v - p.y - 0.6) / Math.max(0.7, r); return Math.abs(b) > 1 ? null : [0.28, b * 0.92]; }
  return null;
}
export const drillTier = (lv) => (lv >= 10 ? 'd4' : lv >= 7 ? 'd3' : lv >= 4 ? 'd2' : 'd1');
const INKC = [18, 18, 40];

/** Renders ship `id`. o: {scale, ang (radians), mir, frame 0-3, lv, heat 0-1, w, h} */
export function renderShip(id, o = {}) {
  const k = o.scale || 1, w = o.w || Math.ceil(46 * k), h = o.h || Math.ceil(46 * k), L = { long: 0, drill: 1, tank: 1, hull: 1, speed: 1, ...(o.lv || {}) }, f = o.frame || 0; L.long = L.drill >= 7 ? 1.5 : L.drill >= 4 ? 0.7 : 0;
  const parts = SHIPS[id](f, L, drillTier(L.drill)), b = new Buf(w, h), ca = Math.cos(o.ang || 0), sa = Math.sin(o.ang || 0), mir = o.mir ? -1 : 1, cx = w / 2, cy = h / 2, ids = new Int8Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = (x + 0.5 - cx) / k, Y = (y + 0.5 - cy) / k; const u = (X * ca + Y * sa) * mir - 1 * 0, v = -X * sa + Y * ca;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i], n = hit(p, u, v, f); if (!n) continue; const r = M[p.m]; let t;
      if (p.t !== undefined) { t = p.t; if (p.g) t += ((u - p.pts[0][0]) * 0.08 * p.g[0] + (v - p.pts[0][1]) * 0.09 * p.g[1]) * p.g[2] * 2; } else if (p.flat) t = 0.6; else { const nx = n[0] * mir, ny = n[1]; t = lit(nx * ca - ny * sa, nx * sa + ny * ca); }
      t += (p.b || 0) + (p.tex ? p.tex(u, v) : 0); let c;
      if (p.k === 'd') { const g = (((u - p.x) * p.twist * 0.32 + (v / p.rad) * 0.42 - f / 4) % 1 + 1) % 1; t += g < 0.3 ? -0.34 : g > 0.82 ? 0.16 : 0; c = tone(r, t, x, y, 0.2); if (o.heat) c = mix(c, [255, 96, 40], Math.max(0, ((u - p.x) / p.len) * 1.2 - 0.1) * o.heat * 0.75); } else c = tone(r, t, x, y, k > 1.5 ? 0.45 : 0.25);
      b.set(x, y, c); ids[y * w + x] = p.k === 'd' ? 60 : i; break;
    }
  }
  // soft contact lines between overlapping parts, then a silhouette outline
  const dk = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const q = ids[y * w + x]; if (q < 0) continue; const r = ids[y * w + x + 1], d = ids[(y + 1) * w + x]; if ((r >= 0 && r !== q && r > q) || (d >= 0 && d !== q && d > q)) dk.push([x, y]); else if ((ids[y * w + x - 1] > q) || (ids[(y - 1) * w + x] > q)) dk.push([x, y]); }
  for (const [x, y] of dk) b.set(x, y, mix(b.get(x, y), INKC, 0.38));
  return b.outline(0.8, INKC);
}
const cache = new LRU(160);
export function shipSprite(id, o) { const lv = o.lv || {}, tier = [lv.drill >= 10 ? 3 : lv.drill >= 7 ? 2 : lv.drill >= 4 ? 1 : 0, lv.tank > 4, lv.hull > 4, lv.speed > 4].join(), key = [id, o.scale || 1, Math.round((o.ang || 0) * 100), o.mir ? 1 : 0, o.frame || 0, tier, Math.round((o.heat || 0) * 3)].join('|'); return cache.get(key, () => renderShip(id, { ...o, heat: Math.round((o.heat || 0) * 3) / 3 }).canvas()); }

/** The yard's borrowed scrap crawler (not one of the five player ships). */
SHIPS.scrap = (f, L, dm) => [
  B(-3, 7.6, 10, 2.8, 2.7, 'rubber', { cyl: 1, tex: (u) => (Math.abs((((u + f * 0.8) % 3.2) + 3.2) % 3.2 - 1.6) < 0.6 ? -0.25 : 0) }), ...[-9.6, -5, -0.6, 3.6].map((x) => E(x, 7.7, 1.5, 1.5, 'steel')), drill(6, 11, 5.6, 'd1', 0.9), B(6, 0.6, 1.8, 5.8, 1, 'rubber', { cyl: 1 }),
  B(-3.4, 0.4, 9, 5.6, 1.6, 'copper', { bev: 2.6, tex: seam([-8, 1.4]) }), P([[-6, -5], [3, -5], [3, -11], [-4.6, -11]], 'steel', { t: 0.5, g: [0.6, 1, -0.2] }), P([[-3.6, -6], [1.8, -6], [1.8, -9.8], [-2.8, -9.8]], 'glass', { t: 0.62, g: [0.8, 1, -0.3] }), E(-0.4, 1, 2, 2, 'steel'),
];
