// Terrain, vegetation, roads and track baked into screen-aligned blocks of the isometric plane.
import { WORLD_W as W, WORLD_H as H, CITIES, FACILITIES, siteById, VIS, REGIONS } from '../data/registries.js';
import { terrain, T, regionAt } from '../world/terrain.js';
import { geo, at, adjacency, edgeElevProfile } from '../rail/graph.js';
import { ramp, flat, pack, mkCanvas, ZK, Model, render, fillPoly } from './raster.js';
import { layout } from './buildings.js';
import { smoothNoise, hashF, hashInt, clamp } from '../core/util.js';
export const BS = 128; // block size in art pixels
export const visZ = e => e * 0.0021 + 0.62 * (1 - Math.exp(-e / 150)); // metres -> visual tiles
const V = W + 1, C = h => ramp(h);
export const BIO = {
  C01: { g: [C('#7fa653'), C('#8db35a'), C('#6f9a4d')], soil: C('#a98a5c'), hill: C('#8fa45a'), rock: C('#9a9484'), bank: C('#c3ae7c'), farm: [C('#d8b85a'), C('#a9b84e'), C('#7fae52'), C('#c79a55'), C('#b8c566')], trees: ['oak', 'oak2', 'birch', 'bush'], sea: C('#3f86ad'), road: C('#c4b28c') },
  C02: { g: [C('#7bab69'), C('#8ab874'), C('#699d62')], soil: C('#b39c74'), hill: C('#93ac72'), rock: C('#a5a7a5'), bank: C('#e6d5a0'), farm: [C('#cfc06a'), C('#8fba62'), C('#a6c47a'), C('#c8a86a')], trees: ['pinec', 'oak2', 'birch', 'bush'], sea: C('#2f86b8'), road: C('#d0c4a4') },
  C03: { g: [C('#6c9158'), C('#7a9c62'), C('#5c8250')], soil: C('#8b7a5f'), hill: C('#85936a'), rock: C('#8e939c'), bank: C('#a8a58f'), farm: [C('#a8b05e'), C('#8aa65a')], trees: ['spruce', 'spruce2', 'spruce', 'rock'], sea: C('#3b7fa6'), road: C('#b3a68c'), snow: C('#e6edf4') },
  C04: { g: [C('#a5ae52'), C('#b5b85a'), C('#94a34b')], soil: C('#bd9050'), hill: C('#b3a75a'), rock: C('#a8967a'), bank: C('#d0b274'), farm: [C('#e6bd4c'), C('#d59f43'), C('#a5b550'), C('#c9823f'), C('#efd06a'), C('#8f7ab0')], trees: ['poplar', 'olive', 'oak2', 'vine'], sea: C('#4a90a8'), road: C('#d2b67e') },
  C05: { g: [C('#79a564'), C('#86b06d'), C('#6c985c')], soil: C('#9d9580'), hill: C('#8da473'), rock: C('#9b9ea2'), bank: C('#c4bfa4'), farm: [C('#a3bd68'), C('#c2bb74'), C('#8fb27a')], trees: ['plane', 'oak', 'birch', 'bush'], sea: C('#3a7ba6'), road: C('#a7aaae') },
  C06: { g: [C('#d3a566'), C('#dcb175'), C('#c79658')], soil: C('#c08850'), hill: C('#c98f57'), rock: C('#b5694a'), bank: C('#dfc28a'), farm: [C('#9fae58'), C('#c2b05a')], trees: ['cactus', 'acacia', 'rockr', 'agave'], sea: C('#2f95ad'), road: C('#e0c08c') },
};
const STREET = C('#6f747c'), PAVE = C('#bcb7a6'), BALL = C('#8d857c'), SLEEP = C('#6b4d38'), SLEEPC = C('#a7aba9'), RAILC = C('#c6d0d8'), CONC = C('#b9b8ae'), WALL = C('#958f86');
// ---------- vegetation sprites: clusters of shaded spheres
const tc = new Map(), TS = 1.32;
function blob(TW, parts, trunk) { // parts: [x, y, z, r, rampColour, leafiness] in tiles; own lighting for a soft clustered look
  const Z = ZK * TW, HX = TW / 2, HY = TW / 4; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const q = parts.map(([x, y, z, r, c, l, sq = 1]) => { const X = (x - y) * HX, Y = (x + y) * HY - z * Z, R = r * TW * 0.7; x0 = Math.min(x0, X - R); x1 = Math.max(x1, X + R); y0 = Math.min(y0, Y - R * sq); y1 = Math.max(y1, Y + R * sq); return { X, Y, R, c, l, sq }; });
  y1 = Math.max(y1, 3); const ox = Math.ceil(-x0) + 1, oy = Math.ceil(-y0) + 1, w = Math.ceil(x1) + ox + Math.ceil(TW * 0.1) + 2, h = Math.ceil(y1) + oy + 2, c = mkCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), px = new Uint32Array(im.data.buffer), S = pack(16, 28, 40, 74);
  const R0 = Math.max(...q.map(k => k.R)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x + 0.5 - ox - R0 * 0.55) / (R0 * 1.15), dy = (y + 0.5 - oy - R0 * 0.1) / (R0 * 0.5); if (dx * dx + dy * dy < 1) px[y * w + x] = S; }
  if (trunk) { const t = trunk[1], H1 = trunk[0] * Z, tw = Math.max(1, Math.round(TW * 0.03)); for (let y = Math.floor(oy - H1); y <= oy; y++) for (let k = 0; k < tw; k++) if (y >= 0) px[y * w + ox - (tw >> 1) + k] = t[k ? 2 : 4]; }
  for (const k of q) for (let y = Math.max(0, Math.floor(oy + k.Y - k.R * k.sq)); y < Math.min(h, oy + k.Y + k.R * k.sq + 1); y++) for (let x = Math.max(0, Math.floor(ox + k.X - k.R)); x < Math.min(w, ox + k.X + k.R + 1); x++) { const u = (x + 0.5 - ox - k.X) / k.R, v = (y + 0.5 - oy - k.Y) / (k.R * k.sq), d = u * u + v * v; if (d > 1) continue; const n = Math.sqrt(1 - d), li = -0.5 * u - 0.62 * v + 0.55 * n, tex = k.l ? (hashF(x >> (TW > 70 ? 1 : 0), y >> (TW > 70 ? 1 : 0), 9) - 0.5) * k.l : 0; px[y * w + x] = k.c[clamp(Math.round(2.2 + li * 3.6 + tex), 0, 6)]; }
  g.putImageData(im, 0, 0); return { c, ox, oy, w, h };
}
const G1 = C('#5f9444'), G2 = C('#79a84c'), G3 = C('#4d7f45'), SPR = C('#3e6b52'), SPR2 = C('#4d7a55'), BI = C('#a5bb55'), OL = C('#8f9f62'), TRK = C('#7b5a40'), BTR = C('#e4e0d4'), SN = C('#eef4f8');
export function treeSprite(kind, tw, v = 0) { const TW = tw * TS;
  const key = kind + TW + '_' + v; if (tc.has(key)) return tc.get(key); const j = (a, b) => (hashF(v * 13 + a, b, 77) - 0.5), s = 0.88 + hashF(v, 3, 5) * 0.3; let r;
  if (kind === 'spruce' || kind === 'spruce2') r = render((() => { const m = new Model(), c = kind === 'spruce' ? SPR : SPR2, k = s * (kind === 'spruce' ? 1 : 0.82); m.cyl(0, 0, 0, 0.09, 0.018, TRK, { n: 5 }); for (const [z, z1, rr] of [[0.06, 0.26, 0.13], [0.17, 0.37, 0.1], [0.28, 0.5, 0.068]]) m.cyl(0, 0, z * k, z1 * k, rr * k, c, { n: 9, r1: 0.003, t: (u, q, lu, lv) => (v % 3 === 0 && q / lv < 0.45 ? SN : (((u * 70) | 0) + ((q * 60) | 0)) % 3 === 0 ? -0.8 : 0) }); return m.shadow(-0.08, -0.08, 0.08, 0.08, 0.3); })(), TW, v, { edge: 0.5 });
  else if (kind === 'pinec') r = blob(TW, [[0, 0, 0.36 * s, 0.1, G3, 1.4, 0.55], [0.05, -0.03, 0.42 * s, 0.09, G3, 1.4, 0.55], [-0.04, 0.03, 0.29 * s, 0.075, G3, 1.4, 0.5]], [0.34 * s, TRK]);
  else if (kind === 'poplar') r = blob(TW, [[0, 0, 0.12, 0.055, G3, 1.2, 1.2], [0, 0, 0.24 * s, 0.062, G1, 1.2, 1.5], [0, 0, 0.38 * s, 0.045, G2, 1.2, 1.5]], [0.08, TRK]);
  else if (kind === 'birch') r = blob(TW, [[0.02, 0, 0.2, 0.07, BI, 1.3], [-0.02, 0.01, 0.29 * s, 0.07, BI, 1.3], [0.02, -0.01, 0.36 * s, 0.045, BI, 1.3]], [0.16, BTR]);
  else if (kind === 'olive') r = blob(TW, [[0.03, 0, 0.15, 0.068, OL, 1.5, 0.8], [-0.04, 0, 0.17, 0.07, OL, 1.5, 0.8]], [0.12, TRK]);
  else if (kind === 'vine') r = blob(TW, [[0, 0, 0.05, 0.05, G2, 1.2, 0.8]], null);
  else if (kind === 'bush') r = blob(TW, [[0.03, 0, 0.05, 0.055, G1, 1.4, 0.8], [-0.03, 0.02, 0.05, 0.05, G2, 1.4, 0.8]], null);
  else if (kind === 'plane') r = blob(TW, [[0, 0, 0.2, 0.1, G3, 1.2], [0.05, -0.05, 0.28 * s, 0.085, G1, 1.2], [-0.05, 0.03, 0.3 * s, 0.085, G2, 1.2]], [0.14, C('#a39a86')]);
  else if (kind === 'palm') r = render((() => { const m = new Model(), z = 0.34 * s; for (let i = 0; i < 5; i++) m.box(-0.012 + i * 0.006, -0.012, z * i / 5, 0.012 + i * 0.006, 0.012, z * (i + 1) / 5, C('#a88658')); for (let a = 0; a < 7; a++) { const t = a / 7 * 6.283 + v, X = Math.cos(t), Y = Math.sin(t); m.quad([0.03, 0, z], [X * 0.09, Y * 0.09, 0.03], [-Y * 0.035, X * 0.035, 0], G1); m.quad([0.03 + X * 0.09, Y * 0.09, z + 0.03], [X * 0.07, Y * 0.07, -0.06], [-Y * 0.03, X * 0.03, 0], G2); } return m.shadow(-0.03, -0.03, 0.1, 0.03, 0.3); })(), TW, 0, { edge: 0.6 });
  else if (kind === 'cactus') r = render((() => { const m = new Model(), c = C('#5f8f54'); m.cyl(0, 0, 0, 0.2 * s, 0.028, c, { n: 7 }); m.box(0.02, -0.012, 0.08, 0.07, 0.012, 0.1, c); m.cyl(0.07, 0, 0.08, 0.16 * s, 0.018, c, { n: 6 }); if (v % 2) { m.box(-0.06, -0.012, 0.11, 0, 0.012, 0.13, c); m.cyl(-0.06, 0, 0.11, 0.18 * s, 0.016, c, { n: 6 }); } return m.shadow(-0.03, -0.02, 0.06, 0.02, 0.16); })(), TW);
  else if (kind === 'agave') r = blob(TW, [[0, 0, 0.03, 0.045, C('#8ba86a'), 2.2, 0.7]], null);
  else if (kind === 'acacia') r = blob(TW, [[0.05, 0, 0.24 * s, 0.085, C('#8a9d4e'), 1.4, 0.42], [-0.06, 0.01, 0.25 * s, 0.09, C('#94a856'), 1.4, 0.42]], [0.22, TRK]);
  else if (kind === 'rock' || kind === 'rockr') { const c = kind === 'rock' ? C('#8f959e') : C('#b87552'); r = render((() => { const m = new Model(), a = 0.07 * s; m.cyl(0, 0, 0, 0.1 * s, a, c, { n: 6, r1: a * 0.5 }); m.cyl(0.07, 0.03, 0, 0.055, 0.045, c, { n: 5, r1: 0.022 }); return m.shadow(-a, -a, a, a, 0.08); })(), TW, v); }
  else r = blob(TW, kind === 'oak2' ? [[0, 0, 0.17, 0.095, G1, 1.2], [0.05, 0.02, 0.21, 0.075, G2, 1.2], [-0.04, -0.03, 0.26 * s, 0.075, G2, 1.2]] : [[0.02, 0.02, 0.16, 0.1, G3, 1.2], [-0.05, 0.01, 0.23, 0.08, G1, 1.2], [0.04, -0.04, 0.27 * s, 0.08, G1, 1.2], [0, 0, 0.31 * s, 0.05, G2, 1.2]], [0.11, TRK]);
  tc.set(key, r); return r;
}
// ---------- derived visual fields per seed
const fc = new Map();
export function fields(seed) {
  if (fc.has(seed)) return fc.get(seed); const t = terrain(seed), N = V * (H + 1), z = new Float32Array(N), wet = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N), deep = new Float32Array(N);
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const i = y * V + x; let k = 0, n = 0; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; n++; const q = t.type[Y * W + X]; if (q === T.SEA || q === T.RIVER) k++; } wet[i] = k / (n || 1); z[i] = visZ(t.elev[i]); }
  for (let it = 0; it < 2; it++) { const s = z.slice(); for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const i = y * V + x; if (wet[i] >= 1) continue; z[i] = (s[i] * 4 + (s[i - 1] + s[i + 1] + s[i - V] + s[i + V]) * 2 + s[i - V - 1] + s[i - V + 1] + s[i + V - 1] + s[i + V + 1]) / 16; } }
  for (const q of [...CITIES, ...FACILITIES]) { const R1 = q.role ? 5.2 : 4.6, R2 = R1 + 3.4, cz = z[Math.round(q.y) * V + Math.round(q.x)]; for (let y = Math.max(0, Math.floor(q.y - R2)); y <= Math.min(H, q.y + R2); y++) for (let x = Math.max(0, Math.floor(q.x - R2)); x <= Math.min(W, q.x + R2); x++) { const i = y * V + x, d = Math.hypot(x - q.x, y - q.y); if (d < R2 && wet[i] < 1) z[i] += (Math.max(cz, 0.03) - z[i]) * ease((R2 - d) / (R2 - R1)); } }
  deep.set(wet); for (let it = 0; it < 7; it++) { const s = deep.slice(); for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const i = y * V + x; deep[i] = (s[i] * 2 + s[i - 1] + s[i + 1] + s[i - V] + s[i + V]) / 6; } }
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const i = y * V + x, a = x ? i - 1 : i, b = x < W ? i + 1 : i, c = y ? i - V : i, d = y < H ? i + V : i; nx[i] = (z[a] - z[b]) / (b - a || 1); ny[i] = (z[c] - z[d]) / ((d - c) / V || 1); }
  // decorative country roads between neighbouring towns, sampled into a half-tile mask with sub-tile distance
  const roads = []; for (const r of REGIONS) { const cs = CITIES.filter(c => c.region === r.id), fs = FACILITIES.filter(f => f.region === r.id), link = new Set(); for (const a of [...cs, ...fs]) { const L = cs.filter(b => b !== a).map(b => [Math.hypot(a.x - b.x, a.y - b.y), b]).sort((p, q) => p[0] - q[0]).slice(0, a.role ? 2 : 1); for (const [, b] of L) { const k = [a.id, b.id].sort().join(); if (link.has(k)) continue; link.add(k); roads.push(bend(t, seed, a, b)); } } }
  const o = { t, z, wet, nx, ny, deep, roads, rg: roadGrid(roads) }; fc.set(seed, o); if (fc.size > 3) fc.delete(fc.keys().next().value); return o;
}
function bend(t, seed, a, b) { const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(L * 2), s = hashInt(seed, a.x | 0, b.y | 0) % 100, P = []; for (let i = 0; i <= n; i++) { const k = i / n, w = Math.sin(k * Math.PI), o = (smoothNoise(k * 3.2, s, 21) - 0.5) * L * 0.34 * w; P.push([a.x + (b.x - a.x) * k - (b.y - a.y) / L * o, a.y + (b.y - a.y) * k + (b.x - a.x) / L * o]); } return P; }
function roadGrid(rs) { const g = new Map(); for (const r of rs) for (let i = 1; i < r.length; i++) { const [ax, ay] = r[i - 1], [bx, by] = r[i]; for (let y = Math.floor(Math.min(ay, by) - 0.3); y <= Math.max(ay, by) + 0.3; y++) for (let x = Math.floor(Math.min(ax, bx) - 0.3); x <= Math.max(ax, bx) + 0.3; x++) { const k = y * W + x; if (!g.has(k)) g.set(k, []); g.get(k).push([ax, ay, bx, by]); } } return g; }
const bil = (a, i, fx, fy) => (a[i] * (1 - fx) + a[i + 1] * fx) * (1 - fy) + (a[i + V] * (1 - fx) + a[i + V + 1] * fx) * fy;
export function groundZ(seed, x, y) { const F = fields(seed), X = clamp(x, 0, W - 0.001), Y = clamp(y, 0, H - 0.001), xi = X | 0, yi = Y | 0; return bil(F.z, yi * V + xi, X - xi, Y - yi); }
export const iso = (x, y, z, TW) => [(x - y) * TW / 2, (x + y) * TW / 4 - z * ZK * TW];
// ---------- obstacle grid (quarter tiles): vegetation keeps clear of track, stations and buildings
const cg = new WeakMap();
export function clearGrid(S, lots) { let c = cg.get(S); if (c && c.rev === S.rev) return c; const m = new Set(), add = (x, y, r) => { const R = Math.ceil(r * 4), X = Math.floor(x * 4), Y = Math.floor(y * 4); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (a * a + b * b <= R * R) m.add((Y + a) * 1300 + X + b); };
  for (const id in S.edges) { const g = geo(S.edges[id]); for (let s = 0; s <= g.L; s += 0.25) { const p = at(g, s), r = S.edges[id].lanes > 1 ? 0.62 : 0.5; add(p.x, p.y, r); add(p.x + 0.32, p.y + 0.32, r); } } for (const id in S.nodes) { const n = S.nodes[id]; if (n.t === 'st') { const g = geo(n); for (let s = -0.6; s <= g.L + 0.6; s += 0.25) { const p = at(g, clamp(s, 0, g.L)); add(p.x + p.tx * (s < 0 ? s : s > g.L ? s - g.L : 0), p.y + p.ty * (s < 0 ? s : s > g.L ? s - g.L : 0), 1.25); } } else { add(n.x, n.y, 0.7); if (n.pts) { const g = geo(n); for (let s = 0; s <= g.L; s += 0.25) { const p = at(g, s); add(p.x, p.y, 0.62); add(p.x + 0.32, p.y + 0.32, 0.62); } } } } if (lots) for (const l of lots) add(l[0], l[1], l[2]); c = { rev: S.rev, m, add }; cg.set(S, c); return c; }
const isClear = (c, x, y) => !c.m.has(Math.floor(y * 4) * 1300 + Math.floor(x * 4));
// ---------- block painter
const snowAt = (F, x, y, z) => z + (smoothNoise(x * 1.7, y * 1.7, 5) - 0.5) * 0.5;
export function paintBlock(S, bx, by, TW, o) { // -> {c, over, sparks}
  const seed = S.seed, F = fields(seed), t = F.t, c = mkCanvas(BS, BS), g = c.getContext('2d'), im = g.createImageData(BS, BS), px = new Uint32Array(im.data.buffer), X0 = bx * BS, Y0 = by * BS, HX = TW / 2, HY = TW / 4, Z = ZK * TW, sparks = [], step = TW >= 32 ? 0.5 : 1, detail = TW >= 32, seasonSnow = o && o.winter ? 1 : 0;
  const VOID = pack(20, 30, 48), VOID2 = pack(24, 36, 56), zmax = 2.4;
  for (let cx = 0; cx < BS; cx++) {
    const df = (X0 + cx + 0.5) / HX; let cur = BS; const s1 = (Y0 + BS + zmax * Z) / HY, s0 = (Y0 - 2) / HY; // front to back column march
    for (let s = Math.min(s1, W + H); s > s0 && cur > 0; s -= step / HY) {
      const x = (s + df) / 2, y = (s - df) / 2; let col, sy;
      if (x < 0 || y < 0 || x >= W || y >= H) { if (x >= W || y >= H) continue; sy = Math.ceil(s * HY - Y0); if (sy >= cur) continue; col = (cx + X0 >> 2) % 5 === 0 && (sy + Y0) % 9 === 0 ? VOID2 : VOID; for (let q = Math.max(0, sy); q < cur; q++) px[q * BS + cx] = col; cur = Math.max(0, sy); continue; }
      const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, i = yi * V + xi, z = bil(F.z, i, fx, fy); sy = Math.floor(s * HY - z * Z - Y0); if (sy >= cur) continue; if (sy < -40 && z < 0.01 && s * HY < Y0 - 40) break;
      const wv = bil(F.wet, i, fx, fy) + (hashSoft(x, y) - 0.5) * 0.34; let mat, sh = 4;
      const R = o.reg[yi * W + xi], B = BIO[REGIONS[R].id];
      if (wv > 0.56) { const d = bil(F.deep, i, fx, fy); mat = B.sea; const wave = smoothNoise(x * 3.1 + 4, y * 3.1, 3); sh = d > 0.93 ? 2.2 : d > 0.75 ? 2.9 : d > 0.5 ? 3.6 : 4.3; sh += (wave > 0.68 ? 0.5 : 0) - (wave < 0.26 ? 0.5 : 0); if (wv < 0.62) sh = 5.9; else if (detail && hashF(X0 + cx >> 1, (Y0 + sy), 8) > 0.9975) sparks.push([cx, Math.max(0, sy)]); }
      else {
        const jx = clamp(x + (smoothNoise(x * 1.9, y * 1.9, 61) - 0.5) * 0.95, 0, W - 0.01), jy = clamp(y + (smoothNoise(x * 1.9, y * 1.9, 67) - 0.5) * 0.95, 0, H - 0.01), ty = t.type[(jy | 0) * W + (jx | 0)], n1 = smoothNoise(x * 0.8, y * 0.8, 17), n2 = smoothNoise(x * 5, y * 5, 23), slope = bil(F.nx, i, fx, fy) * -0.62 + bil(F.ny, i, fx, fy) * 0.32; mat = n1 > 0.6 ? B.g[1] : n1 < 0.38 ? B.g[2] : B.g[0]; { const h = detail ? hashF((X0 + cx) >> 1, sy + Y0, 31) : 0.5; sh = 4 + (h > 0.965 ? 1 : h < 0.03 ? -1 : 0); }
        if (ty === T.FARM) { const fa = farm(x, y, R); if (fa.edge) { mat = B.g[2]; sh = 2.9; } else { mat = B.farm[fa.k % B.farm.length]; sh = 4 + fa.row * (TW >= 32 ? 1.25 : 0.4); } }
        else if (ty === T.FOREST) { mat = B.g[2]; sh = 3.1 + (n2 > 0.6 ? 0.5 : 0); if (TW < 16) { const h = hashF(X0 + cx, Y0 + sy, 4); mat = R === 2 ? SPR : G3; sh = 2.4 + h * 2; } }
        else if (ty === T.HILL) { mat = n1 > 0.5 ? B.hill : mat; if (n2 > 0.76) mat = B.rock; }
        else if (ty === T.MOUNT) { mat = n2 > 0.42 || Math.abs(slope) > 0.28 ? B.rock : B.hill; const band = Math.sin(z * 26 + n1 * 6); sh += R === 5 ? (band > 0.3 ? 0.7 : band < -0.5 ? -0.7 : 0) : (n2 > 0.72 ? 0.5 : 0); }
        
        if (wv > 0.36) { mat = B.bank; sh = 4 + (wv > 0.5 ? -0.8 : 0) + (n2 > 0.6 ? 0.4 : 0); }
        if (B.snow) { const q = snowAt(F, x, y, z); if (q > (seasonSnow ? 0.62 : 1.12) - Math.min(0.2, Math.abs(slope) * 0)) { mat = B.snow; sh = 4.4; } else if (ty === T.MOUNT && q > (seasonSnow ? 0.45 : 0.95) && n2 > 0.6) { mat = B.snow; sh = 4; } }
        const ct = o.city && o.city.get((yi >> 3) * 64 + (xi >> 3)); let st = 0; if (ct) for (const q of ct) { const a = q.ax ? y - q.y : x - q.x, p = q.ax ? x - q.x : y - q.y; if (Math.abs(a) < q.ea && Math.abs(p) < q.ep) { const ap = Math.abs(p), aa = Math.abs(a), w = 0.062; const r1 = Math.min(ap, Math.abs(ap - 0.72), q.ea - aa > 0 && aa > 0.6 ? Math.min(Math.abs(aa - 1.12), Math.abs(aa - 3.36)) : 9); if (r1 < w) { mat = STREET; sh = TW >= 32 && r1 < 0.009 ? 6.2 : 3.6; st = 1; } else if (r1 < w + 0.028) { mat = PAVE; sh = 4.6; st = 1; } else if (n1 > 0.35 && q.st > 2) { mat = PAVE; sh = 3.7; st = 1; } } }
        const rd = !st && F.rg.get(yi * W + xi); if (rd && ty !== T.MOUNT) { let m = 9; for (const [ax, ay, ex, ey] of rd) { const dx = ex - ax, dy = ey - ay, k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); m = Math.min(m, Math.hypot(x - ax - dx * k, y - ay - dy * k)); } const w = TW >= 32 ? 0.095 : 0.14; if (m < w) { mat = B.road; sh = m > w * 0.72 ? 3 : 4.3; } }
        sh += clamp(slope * 9, -2.6, 2.1);
      }
      col = mat[clamp(Math.round(sh), 0, 6)]; for (let q = Math.max(0, sy); q < cur; q++) px[q * BS + cx] = col; cur = Math.max(0, sy);
    }
  }
  const trk = o.tracks ? paintTracks(S, px, X0, Y0, TW, o) : null; g.putImageData(im, 0, 0);
  if (TW >= 16) trees(S, g, F, X0, Y0, TW, o); return { c, over: trk, sparks };
}
const hashSoft = (x, y) => smoothNoise(x * 2.4, y * 2.4, 91);
function farm(x, y, R) { const a = 0.16 * (R + 1), ca = Math.cos(a), sa = Math.sin(a), u = (x * ca - y * sa) / 2.3, v = (x * sa + y * ca) / 1.5, r = Math.floor(v), uu = u + (r & 1) * 0.43, q = Math.floor(uu), fu = uu - q, fv = v - r, k = hashInt(q, r, 5), dir = k & 8, row = dir ? Math.floor(fu * 2.3 * 8) & 1 : Math.floor(fv * 1.5 * 8) & 1; return { edge: fu < 0.035 || fv < 0.05, k: k >> 4 & 255, row: row ? 0.5 : -0.4 }; }
function trees(S, g, F, X0, Y0, TW, o) {
  const cl = clearGrid(S, o.lots), t = F.t, HX = TW / 2, HY = TW / 4, st = TW >= 32 ? 0.42 : 0.55, L = [], a0 = X0 / HX, a1 = (X0 + BS) / HX, b0 = (Y0 - 30) / HY, b1 = (Y0 + BS + 2.4 * ZK * TW + 30) / HY; const seen = new Set();
  for (let b = b0; b < b1; b += st * 0.5) for (let a = a0 - 1; a < a1 + 1; a += st * 0.5) { const gx = Math.floor((a + b) / 2 / st), gy = Math.floor((b - a) / 2 / st), k = gy * 2000 + gx; if (seen.has(k)) continue; seen.add(k); const h = hashInt(gx, gy, S.seed + 3), x = (gx + 0.15 + (h & 255) / 366) * st, y = (gy + 0.15 + (h >> 8 & 255) / 366) * st; if (x < 0.2 || y < 0.2 || x > W - 0.2 || y > H - 0.2) continue;
    const xi = x | 0, yi = y | 0, ty = t.type[yi * W + xi]; if (ty === T.SEA || ty === T.RIVER) continue; const i = yi * V + xi, wv = bil(F.wet, i, x - xi, y - yi); const r = (h >>> 16 & 1023) / 1023, R = o.reg[yi * W + xi]; const dens = ty === T.FOREST ? 0.86 : ty === T.HILL ? 0.12 : ty === T.MOUNT ? (R === 2 ? 0.3 : 0.05) : ty === T.FARM ? 0.02 : ty === T.URBAN ? 0.12 : R === 5 ? 0.045 : 0.055; if (r > dens || wv > 0.3 || !isClear(cl, x, y)) continue; const rd = F.rg.get(yi * W + xi); if (rd && ty !== T.FOREST) continue; if (rd) { let m = 9; for (const [ax, ay, ex, ey] of rd) { const dx = ex - ax, dy = ey - ay, q = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); m = Math.min(m, Math.hypot(x - ax - dx * q, y - ay - dy * q)); } if (m < 0.25) continue; }
    const z = bil(F.z, i, x - xi, y - yi), B = BIO[REGIONS[R].id]; if (R === 2 && z > 1.35) continue; let kind = B.trees[(h >>> 5) % B.trees.length]; if (ty === T.FOREST) kind = B.trees[(h >>> 5) % Math.max(2, B.trees.length - 1)]; if (R === 1 && wv > 0.05) kind = 'palm'; if (R === 5 && (wv > 0.02 || ty === T.FOREST)) kind = h & 32 ? 'palm' : 'acacia'; if (ty === T.MOUNT && kind !== 'spruce' && kind !== 'spruce2' && (h & 3)) kind = R === 5 ? 'rockr' : 'rock';
    const [sx, sy] = iso(x, y, z, TW), sp = treeSprite(kind, TW, h >>> 9 & 3), px = Math.round(sx) - X0, py = Math.round(sy) - Y0; if (px + sp.w < 0 || px - sp.ox > BS || py + sp.h < 0 || py - sp.oy > BS) continue; L.push([py, px, sp]); }
  L.sort((p, q) => p[0] - q[0]); for (const [y, x, s] of L) g.drawImage(s.c, x - s.ox, y - s.oy);
}
// ---------- track geometry shared by baking and train poses
export const LANE = 0.14;
export const ladder = (n, L) => Math.min(n.t === 'sd' ? 1.3 : 1.35 + layout(n.tr.map(q => q.k)).half * 1.5, L * 0.45); // length of the throat where tracks fan out
export const berthOff = (n, b) => (n.t === 'sd' ? (b ? LANE : -LANE) : layout(n.tr.map(q => q.k)).off[b]);
export const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const zc = new WeakMap();
export function edgeZ(S, e) { let z = zc.get(e.pts); if (!z) { const Z = edgeElevProfile(S, e), g = geo(e); z = new Float32Array(g.n); for (let i = 0; i < g.n; i++) { const gz = groundZ(S.seed, g.X[i], g.Y[i]), v = visZ(Math.max(0, Z[i])); z[i] = v * 0.45 + gz * 0.55; } for (let k = 0; k < 2; k++) { const q = z.slice(); for (let i = 1; i < g.n - 1; i++) z[i] = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4; } for (const [a, b, k] of e.spans) if (k !== 't') { let i0 = 0, i1 = g.n - 1; while (i0 < g.n - 1 && g.C[i0 + 1] < a) i0++; while (i1 > 0 && g.C[i1 - 1] > b) i1--; for (let i = i0; i <= i1; i++) { const t = (i - i0) / Math.max(1, i1 - i0); z[i] = Math.max(z[i], z[i0] + (z[i1] - z[i0]) * t) + (k === 'x' ? Math.min(1, Math.sin(t * Math.PI) * 1.6) * 0.3 : 0.05); } if (k === 'x') for (let q = 1; q < 8; q++) { const f = 0.3 * (1 - q / 8) * 0.4; if (i0 - q > 0) z[i0 - q] += f; if (i1 + q < g.n - 1) z[i1 + q] += f; } } for (const [k, i0, dir] of [[0, 0, 1], [g.L, g.n - 1, -1]]) { const tz = groundZ(S.seed, g.X[i0], g.Y[i0]), dz = tz - z[i0]; for (let i = i0; i >= 0 && i < g.n && Math.abs(g.C[i] - k) < 3; i += dir) z[i] += dz * (1 - ease(Math.abs(g.C[i] - k) / 3)); } zc.set(e.pts, z); } return z; }
export const zAt = (z, g, p, s) => { const i = p.i, a = g.C[i], b = g.C[Math.min(i + 1, g.n - 1)], k = b > a ? clamp((s - a) / (b - a), 0, 1) : 0; return z[i] + (z[Math.min(i + 1, g.n - 1)] - z[i]) * k; };
export const nodeZ = (S, n) => { const g = geo(n); return [groundZ(S.seed, g.X[0], g.Y[0]), groundZ(S.seed, g.X[g.n - 1], g.Y[g.n - 1])]; };
const nrm = p => [-p.ty, p.tx];
export function endLat(S, e, end, b) { // lateral offset (edge normal) that meets berth b of the node at this end
  const n = S.nodes[end ? e.b : e.a]; if (!n || (n.t !== 'st' && n.t !== 'sd')) return null; const g = geo(e), p = at(g, end ? g.L : 0), q = nrm(p), ng = geo(n), np = at(ng, ng.L / 2), m = nrm(np); return berthOff(n, b) * (q[0] * m[0] + q[1] * m[1] > 0 ? 1 : -1);
}
export function trackPaths(S, id) { // every physical track line of an edge: [{f: s -> lateral offset, s0, s1}]
  const e = S.edges[id], g = geo(e), out = [], L = g.L, lanes = e.lanes > 1 ? [LANE, -LANE] : [0], A = S.nodes[e.a], B = S.nodes[e.b], ta = isPl(A) ? ladder(A, L) : trim(S, e, 0), tb = isPl(B) ? ladder(B, L) : trim(S, e, 1); for (const l of lanes) out.push({ s0: ta, s1: L - tb, f: () => l });
  for (const [n, end] of [[A, 0], [B, 1]]) { if (!isPl(n)) continue; const la = ladder(n, L); for (let b = 0; b < n.tr.length; b++) { const o = endLat(S, e, end, b); const from = lanes.length > 1 ? lanes.reduce((p, q) => (Math.abs(p - o) < Math.abs(q - o) ? p : q)) : 0; const f = s => { const d = end ? L - s : s; return o + (from - o) * ease(d / la); }; out.push(end ? { s0: L - la, s1: L, f, lad: b } : { s0: 0, s1: la, f, lad: b }); } }
  return out;
}
export const isPl = n => n && (n.t === 'st' || n.t === 'sd');
export const JR = 1.25; // junction fillet radius along the legs
export const trim = (S, e, end) => { const n = S.nodes[end ? e.b : e.a]; return n && n.t === 'jn' ? Math.min(JR, geo(e).L * 0.4) : 0; };
export function legPoint(S, e, end, d, lat) { const g = geo(e), s = end ? g.L - d : d, p = at(g, s), q = nrm(p), z = zAt(edgeZ(S, e), g, p, s); return { x: p.x + q[0] * lat, y: p.y + q[1] * lat, z, dx: end ? p.tx : -p.tx, dy: end ? p.ty : -p.ty }; } // direction points towards the node
export function fillet(P, Q, t) { // cubic between two legs of a junction, both given with directions towards it
  const d = Math.hypot(P.x - Q.x, P.y - Q.y), k = Math.max(0.35, d * 0.42), a = 1 - t, c = [a * a * a, 3 * a * a * t, 3 * a * t * t, t * t * t]; const x = c[0] * P.x + c[1] * (P.x + P.dx * k) + c[2] * (Q.x + Q.dx * k) + c[3] * Q.x, y = c[0] * P.y + c[1] * (P.y + P.dy * k) + c[2] * (Q.y + Q.dy * k) + c[3] * Q.y; return { x, y, z: P.z + (Q.z - P.z) * t };
}
export function junctionLegs(S, id) { return (adjacency(S)[id] || []).map(l => ({ e: S.edges[l.e], end: l.end === undefined ? 0 : l.d ? 1 : 0 })); }
const kinds = n => (n.tr ? n.tr.map(q => q.k).join('') : n.t);
export function artSig(S, id) { const e = S.edges[id]; if (e) return [e.lanes, e.hs | 0, e.elec | 0, e.spans.length, e.pts.length, kinds(S.nodes[e.a]), kinds(S.nodes[e.b])].join(); const n = S.nodes[id]; return n.t === 'jn' ? 'j' + junctionLegs(S, id).map(l => l.e.id + l.end + l.e.lanes + (l.e.elec | 0) + (l.e.hs | 0) + l.e.pts.length).join() : kinds(n) + (n.pts ? n.pts.length : 0) + (n.t === 'sd' ? junctionLegs(S, id).map(l => l.e.elec | 0).join() : ''); }
const lc = new WeakMap();
export function lineSets(S, TW) { let c = lc.get(S); if (!c) lc.set(S, c = { m: new Map(), r: {} }); if (c.r[TW] && c.r[TW].rev === S.rev) return c.r[TW].list; const list = []; for (const src of [S.edges, S.nodes]) for (const id in src) { const k = id + '@' + TW, sg = artSig(S, id); let q = c.m.get(k); if (!q || q.sg !== sg || q.pts !== src[id].pts) { q = makeLines(S, id, TW); q.sg = sg; q.pts = src[id].pts; c.m.set(k, q); } if (q.lines.length) list.push(q); } if (c.m.size > 4000) c.m.clear(); c.r[TW] = { rev: S.rev, list }; return list; }
function makeLines(S, id, TW) {
  const HX = TW / 2, lines = [], spans = [], box = [1e9, -1e9, 1e9, -1e9]; const dense = (fn, s0, s1, tag) => { const st = 0.55 / HX, P = [], bb = [1e9, -1e9, 1e9, -1e9]; let l = null; for (let s = s0; s < s1 + st; s += st) { const p = fn(Math.min(s, s1)); p.s = s; if (l) { const d = Math.hypot(p.x - l.x, p.y - l.y) || 1e-6; p.nx = -(p.y - l.y) / d; p.ny = (p.x - l.x) / d; if (P.length === 1) { P[0].nx = p.nx; P[0].ny = p.ny; } } else { p.nx = 0; p.ny = 1; } P.push(p); l = p; const q = iso(p.x, p.y, p.z, TW); bb[0] = Math.min(bb[0], q[0]); bb[1] = Math.max(bb[1], q[0]); bb[2] = Math.min(bb[2], q[1]); bb[3] = Math.max(bb[3], q[1]); } box[0] = Math.min(box[0], bb[0]); box[1] = Math.max(box[1], bb[1]); box[2] = Math.min(box[2], bb[2]); box[3] = Math.max(box[3], bb[3]); lines.push({ P, box: bb, ...tag }); };
  const e = S.edges[id]; if (e) { const g = geo(e), z = edgeZ(S, e); for (const q of trackPaths(S, id)) dense(s => { const p = at(g, s), l = q.f(s), n = nrm(p); return { x: p.x + n[0] * l, y: p.y + n[1] * l, z: zAt(z, g, p, s) }; }, q.s0, q.s1, { e, tun: e.spans, lad: q.lad }); for (const sp of e.spans) spans.push([e, sp, g, z]); return { lines, spans, box }; }
  const n = S.nodes[id]; if (n.pts) { const g = geo(n), [za, zb] = nodeZ(S, n); for (let b = 0; b < n.tr.length; b++) { const l = berthOff(n, b); dense(s => { const p = at(g, s), q = nrm(p); return { x: p.x + q[0] * l, y: p.y + q[1] * l, z: za + (zb - za) * s / g.L }; }, 0, g.L, { node: n, e: n.t === 'sd' ? S.edges[((adjacency(S)[id] || [])[0] || {}).e] : null }); } }
  else if (n.t === 'jn') { const L = junctionLegs(S, id); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const la = L[i].e.lanes > 1 ? [LANE, -LANE] : [0], lb = L[j].e.lanes > 1 ? [LANE, -LANE] : [0], ti = trim(S, L[i].e, L[i].end), tj = trim(S, L[j].e, L[j].end), P0 = legPoint(S, L[i].e, L[i].end, ti, 0), Q0 = legPoint(S, L[j].e, L[j].end, tj, 0); if (P0.dx * Q0.dx + P0.dy * Q0.dy > 0.75) continue; for (let k = 0; k < Math.max(la.length, lb.length); k++) { const P = legPoint(S, L[i].e, L[i].end, ti, sgn(L[i], la[k % la.length])), Q = legPoint(S, L[j].e, L[j].end, tj, -sgn(L[j], lb[k % lb.length])), d = Math.hypot(P.x - Q.x, P.y - Q.y) * 1.15; dense(s => fillet(P, Q, clamp(s / d, 0, 1)), 0, d, { e: L[i].e }); } } }
  return { lines, spans, box };
}
function paintTracks(S, px, X0, Y0, TW, o) {
  const HX = TW / 2, HY = TW / 4, Z = ZK * TW, set = (x, y, v) => { if (x >= 0 && y >= 0 && x < BS && y < BS) px[y * BS + x] = v; }; let over = null, ov = null; const setO = (x, y, v) => { if (x < 0 || y < 0 || x >= BS || y >= BS) return; if (!ov) { ov = new Uint32Array(BS * BS); } ov[y * BS + x] = v; };
  const strip = (P, w, fn, lay) => { // P: [{x,y,z,nx,ny,s}] dense centre line
    for (const p of P) { const c = iso(p.x, p.y, p.z, TW); if (c[0] < X0 - 24 || c[0] > X0 + BS + 24 || c[1] < Y0 - 40 || c[1] > Y0 + BS + 40) continue; const dv = 0.45 / HX; for (let v = -w; v <= w + 1e-6; v += dv) { const q = iso(p.x + p.nx * v, p.y + p.ny * v, p.z, TW), X = Math.floor(q[0]) - X0, Y = Math.floor(q[1]) - Y0; if (X < 0 || Y < 0 || X >= BS || Y >= BS) continue; const r = fn(v, p.s, X, Y); if (r) (lay ? setO : set)(X, Y, r); } } };
  const lines = [], spans = [], near = b => b[1] > X0 - TW && b[0] < X0 + BS + TW && b[3] > Y0 - TW && b[2] < Y0 + BS + TW; for (const L of lineSets(S, TW)) if (near(L.box)) { for (const l of L.lines) if (near(l.box)) lines.push(l); for (const q of L.spans) spans.push(q); }
  if (!lines.length && !spans.length) return null; const inSp = (l, s, k) => l.tun && l.tun.some(q => q[2] === k && s > q[0] && s < q[1]);
  const B1 = 0.135, small = TW < 32;
  // decks and piers under bridges
  for (const [e, [a, b, k], g, z] of spans) { if (k === 't') continue; const w = e.lanes > 1 ? 0.31 : 0.17, P = []; for (let s = a; s <= b; s += 0.5 / HX) { const p = at(g, s); P.push({ x: p.x, y: p.y, z: zAt(z, g, p, s), nx: -p.ty, ny: p.tx, s }); } const lay = k === 'x', H0 = lay ? 0.05 : 0.08; for (let q = 0; q <= H0; q += 0.6 / Z) strip(P.map(p => ({ ...p, z: p.z - q })), w, v => (Math.abs(v) > w - 0.03 ? CONC[q > H0 - 0.02 ? 1 : 3] : 0), lay); strip(P, w, v => (Math.abs(v) > w - 0.028 ? CONC[5] : CONC[3]), lay); for (let s = a + 0.35; s < b - 0.1; s += 0.9) { if (lay && Math.abs(s - (a + b) / 2) < 0.3) continue; const p = at(g, s), zz = zAt(z, g, p, s) - H0, zg = groundZ(S.seed, p.x, p.y); for (let q = zz; q > zg - 0.03; q -= 0.6 / Z) for (let u = -w * 0.7; u <= w * 0.7; u += 0.4 / HX) { const m = iso(p.x - p.ty * u, p.y + p.tx * u, q, TW); (lay ? setO : set)(Math.floor(m[0]) - X0, Math.floor(m[1]) - Y0, WALL[u > w * 0.35 ? 2 : 3]); } } }
  for (const l of lines) strip(l.P, B1, (v, s, X, Y) => { if (inSp(l, s, 't') || inSp(l, s, 'b') || inSp(l, s, 'x')) return 0; const a = Math.abs(v), h = hashF(X + X0, Y + Y0, 6); return a > B1 - 0.022 ? (h > 0.5 ? BALL[2] : 0) : BALL[h > 0.78 ? 5 : h < 0.2 ? 3 : 4]; });
  if (!small) for (const l of lines) { const conc = l.e && l.e.hs, sp = 0.115; strip(l.P, 0.088, (v, s) => (inSp(l, s, 't') ? 0 : s % sp < 0.05 ? (conc ? SLEEPC : SLEEP)[v > 0 ? 3 : 4] : 0), false); }
  for (const l of lines) for (const r of small ? [0] : [-0.05, 0.05]) for (const p of l.P) { if (inSp(l, p.s, 't')) continue; const q = iso(p.x + p.nx * r, p.y + p.ny * r, p.z + 0.012, TW), X = Math.floor(q[0]) - X0, Y = Math.floor(q[1]) - Y0, x = inSp(l, p.s, 'x'); (x ? setO : set)(X, Y, small ? BALL[TW < 16 ? 1 : 0] : RAILC[l.lad !== undefined ? 3 : r < 0 ? 5 : 4]); }
  // overhead line
  if (TW >= 32) for (const l of lines) if (l.e && l.e.elec && !(l.lad > 0)) { let next = l.P[0].s + 0.4; for (const p of l.P) { if (inSp(l, p.s, 't')) continue; const q = iso(p.x, p.y, p.z + 0.385, TW); setO(Math.floor(q[0]) - X0, Math.floor(q[1]) - Y0, pack(58, 66, 82)); if (p.s >= next) { next += 1.05; const k = 0.17; for (let h = 0; h <= 0.42; h += 0.5 / Z) { const m = iso(p.x + p.nx * -k, p.y + p.ny * -k, p.z + h, TW); (h < 0.1 ? set : setO)(Math.floor(m[0]) - X0, Math.floor(m[1]) - Y0, h < 0.03 ? CONC[3] : pack(92, 104, 120)); } for (let u = -k; u <= 0.02; u += 0.4 / HX) { const m = iso(p.x + p.nx * u, p.y + p.ny * u, p.z + 0.4, TW); setO(Math.floor(m[0]) - X0, Math.floor(m[1]) - Y0, pack(92, 104, 120)); } } } }
  // tunnel portals
  for (const [e, [a, b, k], g, z] of spans) if (k === 't' && TW >= 16) for (const [s, d] of [[a, 1], [b, -1]]) { const p = at(g, s), zz = zAt(z, g, p, s), w = e.lanes > 1 ? 0.36 : 0.21; for (let i = 0; i < 0.09; i += 0.5 / HX) for (let v = -w; v <= w; v += 0.4 / HX) for (let h = 0; h < 0.42; h += 0.6 / Z) { const hole = Math.abs(v) < w - 0.07 && h < 0.29 + 0.05 * Math.cos(v / (w - 0.07) * 1.57), front = d > 0 ? i < 0.012 : i < 0.012, m = iso(p.x + p.tx * d * i - p.ty * v, p.y + p.ty * d * i + p.tx * v, zz + h, TW); set(Math.floor(m[0]) - X0, Math.floor(m[1]) - Y0, hole ? pack(26, 28, 38) : WALL[h > 0.38 ? 6 : front ? ((Math.floor(h * 16) + Math.floor(v * 9)) & 1 ? 4 : 3) : 2]); } }
  if (ov) { over = mkCanvas(BS, BS); const q = over.getContext('2d'), m = q.createImageData(BS, BS); new Uint32Array(m.data.buffer).set(ov); q.putImageData(m, 0, 0); } void o; void fillPoly; void Model; void siteById; void VIS; void flat; return over;
}
const sgn = (l, v) => (l.end ? v : -v);
export const sidingZ = nodeZ;
export { regionAt };
