// Deterministic terrain: authored geography (sea, rivers, ridges, valleys) + seeded variation.
import { WORLD_W as W, WORLD_H as H, REGIONS, RW, RH, GAP, CITIES, FACILITIES, CORRIDORS, regionOrigin } from '../data/registries.js';
import { hyp, clamp, smoothNoise, hashF } from '../core/util.js';
export const T = { PLAIN: 0, FOREST: 1, HILL: 2, MOUNT: 3, URBAN: 4, RIVER: 5, SEA: 6, FARM: 7, DESERT: 8 };
export const TMUL = [1, 1.15, 1.25, 1.65, 1.6, 1, 1, 1, 1];
// Region-local authored features. Polygons may extend beyond the region into the gaps.
const GEO = {
  C01: { rivers: [[[52, -4], [57, 14], [54, 30], [58, 44], [56, 60], [60, 76]]], lakes: [[78, 9, 5, 4]], hill: 0.5, mount: 0, forest: 0.6, farm: 0.42 },
  C02: { sea: [[[13, -8], [50, -8], [47, 6], [41, 17], [32, 30], [25, 41], [17, 44], [12, 38], [14, 20]], [[60, -8], [104, -8], [104, 8], [88, 11], [74, 7], [66, 4]], [[-14, 70], [-3, 62], [5, 60], [7, 68], [4, 76], [-14, 86]], [[80, 58], [92, 53], [104, 58], [110, 74], [104, 84], [90, 74], [80, 68]]], rivers: [[[60, 36], [64, 26], [70, 14], [72, 6]]], hill: 0.6, mount: 0, forest: 0.55, farm: 0.25 },
  C03: { rivers: [[[54, -4], [52, 12], [50, 30], [58, 42], [62, 58], [60, 66], [64, 76]]], lakes: [[88, 60, 4, 3]], hill: 0.8, mount: 1, forest: 1.1, farm: 0.05,
    valleys: [[[16, 56], [24, 48], [36, 50], [48, 51], [60, 50], [73, 47]], [[24, 48], [30, 41], [35, 36]], [[16, 56], [27, 61], [38, 57], [48, 51]], [[35, 36], [38, 28], [40, 20], [52, 20], [64, 21], [74, 21], [83, 19]], [[83, 19], [77, 30], [76, 38], [73, 47]], [[-6, 36], [16, 37], [35, 36]], [[48, 78], [48, 51]], [[73, 47], [84, 44], [96, 40]]] },
  C04: { rivers: [[[40, -4], [42, 12], [40, 28], [38, 44], [44, 60], [42, 76]]], lakes: [[88, 12, 4, 3]], hill: 0.55, mount: 0, forest: 0.4, farm: 0.62 },
  C05: { sea: [[[54, 80], [60, 68], [67, 66.5], [78, 67], [84, 60], [96, 56], [112, 60], [112, 82]]], rivers: [[[26, -4], [25, 14], [28, 30], [40, 38], [54, 40], [70, 42], [76, 52], [79, 64]]], hill: 0.35, mount: 0, forest: 0.45, farm: 0.12 },
  C06: { sea: [[[-14, 80], [-14, 68], [8, 67.5], [16, 68], [25, 69.5], [36, 67], [46, 74], [46, 82]]], rivers: [[[62, -4], [50, 10], [49, 26], [56, 36], [58, 52], [54, 64], [56, 76]]], hill: 0.7, mount: 0.24, forest: 0.12, farm: 0.05, canyon: 1,
    valleys: [[[15, 19], [25, 29], [40, 24], [59, 22], [72, 29], [82, 18]], [[25, 29], [32, 43], [44, 51], [58, 46], [71, 42], [72, 29]], [[18, 60], [27, 63], [36, 58], [44, 51]], [[-6, 36], [12, 38], [32, 43]], [[48, -6], [44, 10], [40, 24]], [[18, 60], [20, 48], [32, 43]], [[59, 22], [71, 42]]] },
};
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const box = (p, m) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a - m, b - m, c + m, d + m]; }, inBox = (b, x, y) => x >= b[0] && y >= b[1] && x <= b[2] && y <= b[3];
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return hyp(px - ax - dx * t, py - ay - dy * t); };
const lineD = (l, x, y) => { let d = 1e9; for (let i = 1; i < l.length; i++) d = Math.min(d, segD(x, y, l[i - 1][0], l[i - 1][1], l[i][0], l[i][1])); return d; };
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const SITES = [...CITIES, ...FACILITIES];

export function genTerrain(seed) {
  const type = new Uint8Array(W * H), elev = new Float32Array((W + 1) * (H + 1)), region = new Uint8Array(W * H), wdist = new Float32Array((W + 1) * (H + 1)).fill(99);
  const n = (x, y, l, s) => smoothNoise(x / l, y / l, seed * 7 + s) * 2 - 1;
  const seas = [], rivers = [], valleys = [], canyons = [];
  for (const r of REGIONS) {
    const [ox, oy] = regionOrigin(r), g = GEO[r.id], sh = p => p.map(([x, y]) => [x + ox, y + oy]);
    (g.sea || []).forEach(p => seas.push(sh(p)));
    (g.lakes || []).forEach(([x, y, a, b]) => seas.push([...Array(14)].map((_, i) => { const k = 1 + 0.18 * n(i * 3, x, 4, 77); return [x + ox + Math.cos(i / 14 * 6.283) * a * k, y + oy + Math.sin(i / 14 * 6.283) * b * k]; })));
    (g.rivers || []).forEach((p, k) => {
      let l = sh(p), out = [];
      for (let i = 1; i < l.length; i++) for (let s = 0; s < 6; s++) { const t = s / 6; out.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]); }
      out.push(l[l.length - 1]);
      out = out.map(([x, y]) => [x + 2.2 * n(x, y, 9, 31 + k), y + 0.8 * n(y, x, 9, 41 + k)]);
      for (const q of out) for (const s of SITES) { const d = hyp(q[0] - s.x, q[1] - s.y); if (d < 7.6) { const f = 7.6 / (d || 1); q[0] = s.x + (q[0] - s.x) * f; q[1] = s.y + (q[1] - s.y) * f; } }
      for (let it = 0; it < 2; it++) out = out.map((q, i) => (i && i < out.length - 1 ? [(out[i - 1][0] + 2 * q[0] + out[i + 1][0]) / 4, (out[i - 1][1] + 2 * q[1] + out[i + 1][1]) / 4] : q));
      rivers.push(out); if (g.canyon) canyons.push(out);
    });
    (g.valleys || []).forEach(v => valleys.push({ r: r.id, l: sh(v) }));
  }
  const regAt = (x, y) => { const c = clamp(Math.floor((x + GAP / 2) / (RW + GAP)), 0, 2), r = clamp(Math.floor((y + GAP / 2) / (RH + GAP)), 0, 1); return r * 3 + c; };
  // Water first (tiles), with sites and portals protected.
  const prot = [...SITES.map(s => [s.x, s.y, 6.3]), ...CORRIDORS.flatMap(c => [[c.ax, c.ay, 4], [c.bx, c.by, 4], [(c.ax + c.bx) / 2, (c.ay + c.by) / 2, 5]])];
  const seaB = seas.map(p => [p, box(p, 1)]), rivB = rivers.map(p => [p, box(p, 5)]); // boxes only skip work, the result is the same
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, cx = x + 0.5, cy = y + 0.5; region[i] = regAt(cx, cy);
    let w = 0;
    let jx, jy;
    for (const [p, b] of seaB) if (inBox(b, cx, cy)) { if (jx === undefined) { jx = cx + 0.9 * n(cx, cy, 4, 5); jy = cy + 0.9 * n(cy, cx, 4, 6); } if (inPoly(p, jx, jy)) { w = T.SEA; break; } }
    if (!w) for (const [r, b] of rivB) { if (!inBox(b, cx, cy)) continue; let near = false; for (const q of r) if (Math.abs(q[0] - cx) < 5 && Math.abs(q[1] - cy) < 5) { near = true; break; } if (near && lineD(r, cx, cy) < 0.95) { w = T.RIVER; break; } }
    if (w) for (const p of prot) if (hyp(p[0] - cx, p[1] - cy) < p[2]) { w = 0; break; }
    type[i] = w;
  }
  // Distance to water at vertices (two-pass chamfer).
  const V = W + 1, wd = wdist;
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { let wet = false; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && type[Y * W + X]) wet = true; } if (wet) wd[y * V + x] = 0; }
  const rel = (i, j, c) => { if (wd[j] + c < wd[i]) wd[i] = wd[j] + c; };
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const i = y * V + x; if (x) rel(i, i - 1, 1); if (y) rel(i, i - V, 1); if (x && y) rel(i, i - V - 1, 1.41); if (x < W && y) rel(i, i - V + 1, 1.41); }
  for (let y = H; y >= 0; y--) for (let x = W; x >= 0; x--) { const i = y * V + x; if (x < W) rel(i, i + 1, 1); if (y < H) rel(i, i + V, 1); if (x < W && y < H) rel(i, i + V + 1, 1.41); if (x && y < H) rel(i, i + V - 1, 1.41); }
  const mt = new Float32Array(V * (H + 1));
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const i = y * V + x, r = REGIONS[regAt(x, y)], g = GEO[r.id];
    let e = 55 + 26 * n(x, y, 26, 1) + 9 * n(x, y, 11, 2);
    const hm = smooth(0.05, 0.6, n(x, y, 19, 3)) * g.hill; e += hm * (60 + 34 * n(x, y, 10, 4));
    let vd = 99; if (g.valleys) for (const v of valleys) if (Math.abs(v.l[0][0] - x) < 120) vd = Math.min(vd, lineD(v.l, x, y));
    if (g.mount) {
      let m = smooth(2.2, 9, vd); // C03 / C06 massif away from the authored valleys
      if (r.id === 'C03') { const edge = Math.min(1, (x - 210) / 12); m *= clamp(edge, 0, 1); }
      const ridge = 1 - Math.abs(n(x, y, 13, 8)); const h = m * g.mount * (260 + 420 * ridge * ridge + 90 * n(x, y, 5, 9)); e += h; mt[i] = h;
    }
    const bank = g.canyon ? smooth(0, 2.2 + 3.5 * (1 - smooth(1, 6, vd)), wd[i]) : smooth(0, 6, wd[i]);
    elev[i] = (g.canyon ? e + 70 * smooth(3, 9, vd) : e) * bank;
  }
  // Level ground for sites and portals.
  for (const [px, py, pr] of prot) {
    const R1 = pr, R2 = pr + 5; let s = 0, k = 0;
    for (let y = Math.max(0, Math.ceil(py - R1)); y <= Math.min(H, py + R1); y++) for (let x = Math.max(0, Math.ceil(px - R1)); x <= Math.min(W, px + R1); x++) if (hyp(x - px, y - py) <= R1) { s += Math.min(140, elev[y * V + x]); k++; }
    const m = Math.max(14, s / (k || 1));
    for (let y = Math.max(0, Math.ceil(py - R2)); y <= Math.min(H, py + R2); y++) for (let x = Math.max(0, Math.ceil(px - R2)); x <= Math.min(W, px + R2); x++) { const i = y * V + x, d = hyp(x - px, y - py); if (d > R2) continue; const t = smooth(R1 - 1, R2, d); elev[i] = wd[i] > 0 ? m + (elev[i] - m) * t : elev[i]; mt[i] *= t; }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (type[i]) continue;
    const cx = x + 0.5, cy = y + 0.5, r = REGIONS[region[i]], g = GEO[r.id], a = y * V + x;
    const e = (elev[a] + elev[a + 1] + elev[a + V] + elev[a + V + 1]) / 4, sl = Math.max(Math.abs(elev[a] - elev[a + V + 1]), Math.abs(elev[a + 1] - elev[a + V])) / 1.41;
    let t = r.biome === 'desert' ? T.DESERT : T.PLAIN;
    if (mt[a] > 170 || sl > 40) t = T.MOUNT; else if (mt[a] > 70 || sl > 14 || e > 118) t = T.HILL;
    if (t < T.MOUNT && n(cx, cy, 8, 11) * 0.6 + n(cx, cy, 3, 12) * 0.4 > 0.62 - 0.55 * g.forest) t = T.FOREST;
    if (t === T.PLAIN || t === T.DESERT) if (n(cx, cy, 10, 13) * 0.7 + n(cx, cy, 4, 14) * 0.3 > 0.7 - g.farm * 1.3) t = T.FARM;
    for (const c of CITIES) if (Math.abs(c.x - cx) < 6 && Math.abs(c.y - cy) < 6 && hyp(c.x - cx, c.y - cy) < 2.4 + Math.sqrt(c.pop) * 0.17) t = T.URBAN;
    for (const c of FACILITIES) if (hyp(c.x - cx, c.y - cy) < 3) t = r.biome === 'desert' ? T.DESERT : T.PLAIN;
    type[i] = t;
  }
  const obst = new Uint8Array(W * H); // 1 = building footprint
  for (const s of SITES) { const R = 1.75; for (let y = Math.floor(s.y - R); y <= s.y + R; y++) for (let x = Math.floor(s.x - R); x <= s.x + R; x++) if (hyp(x + 0.5 - s.x, y + 0.5 - s.y) < R) obst[y * W + x] = 1; }
  const zone = new Uint8Array(W * H); // station ground around each site, kept free by the surveyor
  SITES.forEach((s, k) => { for (let y = Math.max(0, Math.floor(s.y - 5.5)); y < Math.min(H, s.y + 5.5); y++) for (let x = Math.max(0, Math.floor(s.x - 5.5)); x < Math.min(W, s.x + 5.5); x++) if (Math.abs(x + 0.5 - s.x) < 5.2 && Math.abs(y + 0.5 - s.y) < 5.2) zone[y * W + x] = k + 1; });
  return { seed, type, elev, region, obst, wdist, zone };
}
const cache = new Map();
export function terrain(seed) { let t = cache.get(seed); if (!t) { t = genTerrain(seed); if (cache.size > 3) cache.delete(cache.keys().next().value); cache.set(seed, t); } return t; }
export function elevAt(t, x, y) {
  x = clamp(x, 0, W - 0.001); y = clamp(y, 0, H - 0.001); const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, V = W + 1, i = yi * V + xi, e = t.elev;
  return (e[i] * (1 - fx) + e[i + 1] * fx) * (1 - fy) + (e[i + V] * (1 - fx) + e[i + V + 1] * fx) * fy;
}
export const typeAt = (t, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? T.SEA : t.type[(y | 0) * W + (x | 0)]);
export const regionAt = (x, y) => { const c = clamp(Math.floor((x + GAP / 2) / (RW + GAP)), 0, 2), r = clamp(Math.floor((y + GAP / 2) / (RH + GAP)), 0, 1); return REGIONS[r * 3 + c].id; };
export { hashF };
