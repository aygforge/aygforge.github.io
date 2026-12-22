/* Map -> art. Turns tile rows into one baked ground image, y-sorted overhangs, animated furniture and lights. */
import { hash, sin, cos, abs, min, max, floor, PI, TAU } from "./kit.js";
import { tint, hexRGB, pack, bayer, putPixels, clamp, strSeed } from "../engine.js";
import { FLOORS, OUTSIDE, CAPS, FACES, RUGS, LIGHT } from "./ground.js";
import { deco, yard, vent } from "./decor.js";
import { prop, counter, propAnimated, kitSize } from "./props.js";
export const T = 24, COLS = 15, TT = { FLOOR: 0, WALL: 1, COUNTER: 2, MACHINE: 3, TABLE: 4, BOX: 5, PLANT: 6, VENT: 7, SPILL: 8, SAFE: 9, GRATE: 10, DROP: 11 };
export const EPS = ["COF", "BRG", "SUS", "DON", "DES", "PIZ", "VEG", "FSH", "KUM", "TAC"];
const m = (v, n) => ((v % n) + n) % n, H_FACE = 20, H_NORTH = 6, STEP = 0.02, HALF = 24;

/* colour table: every base colour owns a 49-step lightness ramp */
const idx = new Map(), ramps = [], rgbs = [];
const ci = (hex) => { let i = idx.get(hex); if (i === undefined) { i = ramps.length; idx.set(hex, i); const a = new Uint8Array(49 * 3); for (let k = 0; k < 49; k++) { const c = hexRGB(tint(hex, (k - HALF) * STEP)); a[k * 3] = c[0]; a[k * 3 + 1] = c[1]; a[k * 3 + 2] = c[2]; } ramps.push(a); } return i; };

const BLOCK = 288, blocks = new Map();
function* blockSteps(ep, st) { const k = ep + st; let b = blocks.get(k); if (!b) { const c = new Uint16Array(BLOCK * BLOCK), d = new Float32Array(BLOCK * BLOCK), f = FLOORS[ep][st]; for (let y = 0; y < BLOCK; y++) { if (y % 16 === 15) yield; for (let x = 0; x < BLOCK; x++) { const q = f(x, y), i = y * BLOCK + x; c[i] = ci(q[0]); d[i] = q[1]; } } if (blocks.size > 5) blocks.delete(blocks.keys().next().value); blocks.set(k, (b = { c, d })); } return b; }
const drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
export const floorBlock = (ep, st) => drain(blockSteps(ep, st));

/** Flat floor sample with the same colour ramps as the baked ground (asset viewer, legend pictures). */
export function floorSwatch(ep, st, w = 120, h = 96) { const b = floorBlock(ep, st), o = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y % BLOCK) * BLOCK + (x % BLOCK), P = ramps[b.c[i]], k = clamp(Math.round(b.d[i] / STEP) + HALF, 0, 48) * 3; o[y * w + x] = pack(P[k], P[k + 1], P[k + 2]); } return putPixels(o, w, h); }

export const SPILLS = { COF: ["#6b3a1c", "liquid"], BRG: ["#d8a03c", "liquid"], SUS: ["#7ac0e4", "liquid"], DON: ["#c08a28", "liquid"], DES: ["#b06428", "sticky"], PIZ: ["#f0a838", "hot"], VEG: ["#6e5028", "mud"], FSH: ["#c8ebfa", "ice"], KUM: ["#ffd66e", "liquid"], TAC: ["#c8321e", "hot"] };
const DECALS = {
  COF: [[["##.", "#.#", ".##"], { "#": "#6b3a1c" }], [[".####.", "#....#", "#....#", ".####."], { "#": "#a87c54" }], [["#..#", ".#..", "...#"], { "#": "#5a3018" }]],
  BRG: [[["#...", ".#.#", "..#."], { "#": "#f0c040" }], [["####", "#ww#", "####"], { "#": "#f8f0e4", w: "#d8d0c8" }], [[".##.", "####"], { "#": "#7ab84a" }]],
  SUS: [[["#.#", "...", ".#."], { "#": "#f8f4e8" }], [[".#.", "###", ".#."], { "#": "#f0a0b0" }], [["##", "##"], { "#": "#2f4a3a" }]],
  DON: [[["#.#.", ".##.", "#..#"], { "#": "#b83a24" }], [["###", "#.#"], { "#": "#6fa04a" }], [[".##.", "#..#", ".##."], { "#": "#f0e0e8" }]],
  DES: [[["#..a", "..b.", "c..#"], { "#": "#f7508a", a: "#ffd84a", b: "#5fc8a8", c: "#8a7af0" }], [[".##.", "####", ".##."], { "#": "#fffaf4" }], [["a.#", ".c."], { "#": "#5fc8a8", a: "#f7508a", c: "#ffd84a" }]],
  PIZ: [[["#.##.", ".####", "##.#."], { "#": "#f4e8d4" }], [[".#.", "###", ".#."], { "#": "#4f9a3a" }], [["##", "##"], { "#": "#d8402a" }]],
  VEG: [[["..#", ".##", "##."], { "#": "#5a9a3a" }], [["#.#", ".#."], { "#": "#6b4a2c" }], [[".#.", "#y#", ".#."], { "#": "#f8f4f0", y: "#ffd84a" }]],
  FSH: [[[".####..", "######.", ".#####."], { "#": "#a8d0e0" }], [["#.#.#", "#####", "#.#.#"], { "#": "#f4f0e4" }], [[".#.", "###"], { "#": "#ff9a6a" }]],
  KUM: [[["##..", ".##.", "..##"], { "#": "#a87c48" }], [["#..#", ".##.", "#..#"], { "#": "#8a8468" }], [["###", ".#."], { "#": "#6b7a4a" }]],
  TAC: [[["#.a", ".b.", "a.#"], { "#": "#e0407a", a: "#1f9aa8", b: "#ffc83a" }], [["###", ".##", "..#"], { "#": "#f8c850" }], [[".#", "##"], { "#": "#5a9a3a" }]],
};
/* boss arena medallions: (dx,dy,distance,angle) -> colour | null */
const st = (a, n, r0, r1) => r0 + (r1 - r0) * abs(m(a * n / PI, 2) - 1);
const star = (a, n, R, r) => { const k = PI / n, f = abs(m(a, 2 * k) - k), g = k - f; return (R * r * sin(k)) / (r * sin(g) + R * sin(k - g)); };
export const ARENAS = {
  COF: (x, y, d, a) => { if (d > 82) return null; if (d > 77) return ["#6b3a24", d > 81 ? -0.08 : 0]; if (d > 74) return ["#fff0d8", 0]; const w = abs(x), q = m(y + w * 0.9 + 60, 15); return abs(x) < 1.6 && y > -40 ? ["#fff0d8", 0] : w < 56 - abs(y) * 0.5 && q < 6 ? ["#fff0d8", q < 1 ? 0 : -0.03] : ["#a8683c", -d * 0.0007]; },
  BRG: (x, y, d) => (d > 82 ? null : d > 76 ? ["#e8a850", d > 81 ? -0.12 : 0] : d > 70 ? ["#7ec24a", m(d * 3 + x, 7) < 2 ? -0.08 : 0] : d > 62 ? ["#d8382c", 0] : d > 54 ? ["#ffc53a", 0] : d > 20 ? ["#7a4028", hash(x, y, 2) * 0.05 - 0.03 + (m(x + y, 14) < 2 ? -0.08 : 0)] : d > 17 ? ["#ffc53a", 0] : ["#e8a850", (hash(x >> 1, y >> 1, 3) > 0.9 ? 0.12 : 0)]),
  SUS: (x, y, d, a) => { if (d > 82) return null; if (d > 78) return ["#22343a", 0]; if (d > 58) { const r = floor((y + 90) / 9), X = m(x + (r & 1) * 9, 18) - 9, Y = m(y + 90, 9), q = Math.hypot(X, Y - 9); return [q > 9 ? "#24506a" : m(q, 4) < 1.4 ? "#e8f0e4" : "#2f6a8a", 0]; } if (d > 55) return ["#e8c060", 0]; if (d < st(a, 5, 22, 46)) return ["#c8302a", d < 12 ? 0.05 : 0]; return ["#f4eedc", d < 24 ? -0.02 : 0]; },
  DON: (x, y, d, a) => { if (d > 82) return null; if (d > 78) return ["#8a3a24", 0]; const s1 = st(a, 8, 60, 77), s2 = st(a, 8, 34, 52), s3 = st(a, 4, 12, 30); return d > s1 ? ["#24808c", 0] : d > s1 - 3 ? ["#f4e8cc", 0] : d > s2 ? ["#c8502e", m(a * 16 / PI, 1) < 0.2 ? -0.06 : 0] : d > s2 - 3 ? ["#f0c860", 0] : d > s3 ? ["#1f5a7a", 0] : d > s3 - 2.4 ? ["#f4e8cc", 0] : ["#f0c860", 0]; },
  DES: (x, y, d, a) => { if (d > 82) return null; if (d > 76) return ["#fffaf4", m(a * 16 / PI, 1) < 0.5 ? 0 : -0.05]; const k = floor(m(a / TAU * 8 + d * 0.022, 8)); return [["#ff8ab4", "#fff4ee", "#8fe0c8", "#fff4ee"][k & 3], m(a / TAU * 8 + d * 0.022, 1) < 0.06 ? -0.08 : 0]; },
  PIZ: (x, y, d, a) => { if (d > 82) return null; const e = 74 + sin(a * 9) * 1.4; if (d > e) return ["#c8843c", hash(x >> 1, y >> 1, 2) * 0.08 - 0.05]; if (d > e - 5) return ["#d8442a", 0]; if (m(a * 4 / PI, 1) < 1.4 / max(d, 2)) return ["#c88a34", 0]; for (let i = 0; i < 12; i++) { const X = x - cos(i * 2.4) * (18 + i * 4), Y = y - sin(i * 2.4) * (18 + i * 4), q = Math.hypot(X, Y); if (q < 7.4) return i % 4 === 3 ? (q < 5 ? ["#4f9a3a", X > 0 ? -0.05 : 0.03] : ["#ffd05a", 0]) : ["#c8382a", q > 6.2 ? -0.09 : hash(X, Y, 3) > 0.85 ? 0.12 : 0]; } return ["#ffd05a", hash(x >> 2, y >> 2, 5) * 0.08 - 0.04]; },
  VEG: (x, y, d, a) => { if (d > 82) return null; if (d > 78) return ["#6b4a2c", 0]; const p = m(a * 6 / PI, 2) - 1, L = 76 - abs(p) * 56; if (d < 14) return ["#ffd84a", d > 12 ? -0.1 : 0]; if (d < L) return [abs(p) < 0.05 ? "#d8f0a0" : "#6fb84a", abs(p) * -0.07]; const p2 = m(a * 6 / PI + 1, 2) - 1; return d < 68 - abs(p2) * 40 ? ["#4a8a3c", abs(p2) < 0.05 ? 0.08 : 0] : ["#c8d8a0", 0]; },
  FSH: (x, y, d, a) => { if (d > 82) return null; if (d > 78) return ["#e4d2a4", m(a * 24 / PI, 1) < 0.4 ? -0.08 : 0]; if (d > 74) return ["#1c4a70", 0]; if (d > 70) return [m(a * 16 / PI, 2) < 1 ? "#f4f8f8" : "#c8402a", 0]; const s = st(a, 4, 14, 68), s2 = st(a + PI / 4, 4, 10, 44); if (d < s) { const k = m(a * 4 / PI, 2) < 1; return [k ? "#f0f4f4" : "#c8402a", 0]; } return d < s2 ? ["#e8b84a", m(a * 4 / PI, 2) < 1 ? 0 : -0.1] : ["#2f78a4", m(y + sin(x * 0.2) * 3, 12) < 2 ? 0.05 : 0]; },
  KUM: (x, y, d, a) => { if (d > 82) return null; if (d > 74) return [m(a * 12 / PI, 2) < 1 ? "#e8b832" : "#2c2c30", 0]; if (d > 71) return ["#e8dcc0", 0]; const A = a + PI / 2, s = star(A, 5, 60, 25); if (d < s) return ["#e8b832", m(A * 5 / PI, 2) < 1 ? 0 : -0.08]; if (d < s + 3) return ["#2c3424", 0]; return ["#66744a", hash(x, y, 3) * 0.05 - 0.02 + (sin(x * 0.12) + sin(y * 0.14 + 2) > 0.8 ? -0.06 : 0)]; },
  TAC: (x, y, d, a) => { if (d > 82) return null; if (d > 78) return ["#6b2c1c", 0]; if (d > 70) return [["#1f8a98", "#e0502a", "#ffce3a", "#d8407a"][floor(m(a * 12 / PI, 4))], m(a * 12 / PI, 1) < 0.12 ? -0.12 : 0]; const s = st(a, 8, 34, 68), s2 = st(a + PI / 8, 8, 30, 54); if (d < 26) { if (d > 23) return ["#8a3a1c", 0]; if (abs(abs(x) - 9) < 3 && abs(y + 5) < 2.4) return ["#6b2c1c", 0]; if (abs(y - 9) < 2 && abs(x) < 9) return ["#6b2c1c", 0]; return ["#ffb43a", d > 19 ? -0.06 : 0]; } return d < s2 ? ["#ffce3a", 0] : d < s ? ["#e0602a", 0] : ["#f0dcb0", 0]; },
};

export const buildChunk = (world, r0, r1) => drain(chunkSteps(world, r0, r1));
/** Same bake as a generator: it yields every fraction of a millisecond so the renderer can spread one chunk over many frames. */
export function* chunkSteps(world, r0, r1) {
  const ep = world.ch.ep, W = COLS * T, H = (r1 - r0) * T, Y0 = r0 * T, seed = strSeed(world.ch.id || ep) & 1023, R = world.rows;
  const q = (c, r) => (c < 0 || c >= COLS || r < 0 || r >= R ? 1 : world.tile[r * COLS + c]), wall = (c, r) => { const t = q(c, r); return t === 1 || t === 7; }, solid = (c, r) => { const t = q(c, r); return t >= 1 && t <= 7; };
  const C = new Uint16Array(W * H), D = new Float32Array(W * H), G = new Uint8Array(W * H); // colour, lightness, kind (1 floor, 2 wall/outside)
  const put = (x, y, v, k) => { if (x < 0 || x >= W || y < 0 || y >= H) return; const i = y * W + x; C[i] = ci(v[0]); D[i] = v[1]; if (k) G[i] = k; };
  const lights = [], strips = [], dyn = [], glows = [], amb = [];
  const under = new Map();
  /* A. floors, thresholds, decals */
  for (let r = r0; r < r1; r++) { yield; const b = yield* blockSteps(ep, world.rowStyle[r] % 3); for (let y = 0; y < T; y++) { const o = ((r - r0) * T + y) * W, s = m(r * T + y, BLOCK) * BLOCK; for (let x = 0; x < W; x++) { C[o + x] = b.c[s + (x % BLOCK)]; D[o + x] = b.d[s + (x % BLOCK)]; G[o + x] = 1; } } if (r > 0 && world.rowSeg[r] !== world.rowSeg[r - 1] && world.rowStyle[r] !== world.rowStyle[r - 1]) { const g = RUGS[ep]; for (let x = 0; x < W; x++) for (let y = -2; y < 3; y++) put(x, (r - r0) * T + y, [y === -2 || y === 2 ? g[0] : g[1], y === -2 || y === 2 ? -0.16 : (m(x, 12) < 1 ? -0.16 : 0) - 0.02 - y * 0.03]); } }
  const A = world.arena; if (A) { const cx = A.cx, cy = (A.top + A.bottom) / 2, f = ARENAS[ep]; for (let y = max(Y0, floor(cy - 84)); y < min(Y0 + H, cy + 84); y++) for (let x = floor(cx - 84); x < cx + 84; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, v = f(dx | 0, dy | 0, Math.hypot(dx, dy), Math.atan2(dy, dx)); if (v) { const i = (y - Y0) * W + x; under.set(i, [C[i], D[i]]); C[i] = ci(v[0]); D[i] = v[1] - 0.01 + (hash(x >> 1, y >> 1, 78) - 0.5) * 0.03 - (hash(x, y, 77) > 0.96 ? 0.05 : 0); } } }
  for (let r = r0; r < r1; r++) for (let c = 2; c < COLS - 2; c++) { const t = q(c, r); if (t !== 0 || hash(c, r, seed) > 0.07) continue; const [rows, pal] = DECALS[ep][floor(hash(c, r, seed + 1) * 3)], x0 = c * T + 4 + floor(hash(c, r, seed + 2) * 12), y0 = (r - r0) * T + 4 + floor(hash(c, r, seed + 3) * 12); rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) if (pal[s[i]]) put(x0 + i, y0 + j, [pal[s[i]], 0]); }); }
  /* B. flat gameplay tiles */
  const same = (c, r, t) => q(c, r) === t, edge = (c, r, t, px, py) => { let d = 99; if (!same(c - 1, r, t)) d = min(d, px); if (!same(c + 1, r, t)) d = min(d, T - 1 - px); if (!same(c, r - 1, t)) d = min(d, py); if (!same(c, r + 1, t)) d = min(d, T - 1 - py); return d; };
  const [sc, mode] = SPILLS[ep], rug = RUGS[ep];
  for (let r = r0; r < r1; r++) for (let c = 0; c < COLS; c++) { if (c % 5 === 0) yield;
    const t = q(c, r), X = c * T, Y = (r - r0) * T;
    if (t === 9) for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) { const d = edge(c, r, 9, px, py), ax = abs(px - 11.5), ay = abs(py - 11.5), k = ax + ay, wv = ((px + py) & 1) * 0.02 + (hash(px, py, c * 31 + r) - 0.5) * 0.025; put(X + px, Y + py, d < 1 ? [rug[0], -0.2] : d < 3 ? [rug[1], wv - (d > 1 ? 0.05 : 0)] : d < 4 ? [rug[0], -0.09] : d < 7 ? [m(px + py, 6) < 3 ? rug[2] : rug[1], wv] : d < 8 ? [rug[0], -0.09] : k < 3.5 ? [rug[1], wv] : k < 7.5 ? [rug[2], wv] : k < 9 ? [rug[1], wv - 0.04] : [rug[0], wv]); }
    else if (t === 11) for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) { const d = edge(c, r, 11, px, py), s = m(X + px + r * T + py, 16) < 8, wv = (hash(px, py, c + r) - 0.5) * 0.03; put(X + px, Y + py, d < 1 ? ["#14302c", 0] : d < 3 ? ["#ffd166", d > 1 ? -0.09 : 0] : d < 4 ? ["#1c4a40", 0] : d < 6 ? [m(px + py, 8) < 4 ? "#ffd166" : "#22584c", -0.02] : [s ? "#2f7f6c" : "#38907a", wv]); }
    else if (t === 10) { const hot = { BRG: "#ff8a2a", DON: "#ff6a1e", PIZ: "#ff7a1e", TAC: "#ff6a2a", COF: "#e8a86a", DES: "#ff9ac8", SUS: "#7ae0f0", VEG: "#9ae06a", FSH: "#8ae0ff", KUM: "#ffc24a" }[ep]; for (let py = 1; py < 23; py++) for (let px = 1; px < 23; px++) { const e = min(px - 1, 22 - px, py - 1, 22 - py), sl = m(py - 4, 4); put(X + px, Y + py, e < 1 ? ["#1c1a28", 0] : e < 3 ? ["#7a8496", (px < 4 || py < 4 ? 0.09 : -0.06)] : sl < 2 ? ["#6a7486", sl ? -0.05 : 0.09] : sl === 2 ? ["#14121e", 0] : [hot, -0.26]); } for (const [px, py] of [[3, 3], [20, 3], [3, 20], [20, 20]]) put(X + px, Y + py, ["#c8d0dc", 0.05]); }
    else if (t === 8) for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
      const n = (sin((X + px) * 0.42 + r) + sin((Y + Y0 + py) * 0.37 + c)) * 0.9, L = same(c - 1, r, 8), Q = same(c + 1, r, 8), U = same(c, r - 1, 8), B = same(c, r + 1, 8); let d = 99; if (!L) d = min(d, px); if (!Q) d = min(d, 23 - px); if (!U) d = min(d, py); if (!B) d = min(d, 23 - py); const cr = (a, b, u, v) => { if (!a && !b && u < 9 && v < 9) d = min(d, 9 - Math.hypot(9 - u, 9 - v)); }; cr(L, U, px, py); cr(Q, U, 23 - px, py); cr(L, B, px, 23 - py); cr(Q, B, 23 - px, 23 - py); d -= 2 + n; if (d < 0) continue;
      const x = X + px, y = Y + Y0 + py; let v;
      if (mode === "ice") { const k = m(x * 2 + y + floor(hash(x >> 3, y >> 3, 3) * 9), 23); v = d < 1.2 ? ["#5f9ab8", 0] : d < 2.6 ? ["#f4fcff", 0] : k < 1 ? ["#f8feff", 0] : [sc, -0.03 + (hash(x >> 2, y >> 2, 6) - 0.5) * 0.05 - (k > 18 ? 0.05 : 0)]; }
      else { const w = sin(x * 0.23 + sin(y * 0.19) * 2) + sin(y * 0.31 + x * 0.07); v = d < 1.2 ? [sc, -0.2] : d < 2.4 ? [sc, -0.09] : d < 4 && (px + py) % 3 ? [sc, 0.08] : w > 1.35 ? [sc, mode === "mud" ? 0.09 : 0.2] : w > 1.05 ? [sc, 0.09] : w < -1.3 ? [sc, -0.07] : [sc, 0]; const bx = m(x, 24) - 14, by = m(y, 24) - 9, bd = Math.hypot(bx, by); if (hash(c, r, 5) > 0.45) { if (mode === "hot" && bd < 3.4) v = bd < 1.6 ? ["#ffe88a", 0] : [sc, 0.14]; else if (mode === "mud" && bd < 3) v = [sc, bd < 1.6 ? -0.12 : 0.07]; else if (mode === "sticky" && bd < 4) v = [sc, by < 0 ? 0.24 : -0.05]; else if (mode === "liquid" && abs(bx) < 4 && abs(by) < 1.2) v = [sc, 0.3]; } }
      put(X + px, Y + py, v);
    }
  }
  if (world.start) { const sx = world.start.x, sy = world.start.y - Y0; for (let y = -17; y < 18; y++) for (let x = -17; x < 18; x++) { const d = Math.hypot(x, y), a = m(Math.atan2(y, x) * 8 / PI, 2); if (d > 12.4 && d < 15.6 && a < 1.4) put(sx + x, sy + y, ["#fff4dc", -0.02]); else if (y > -7 && y < 6 && abs(x) < y + 7 && abs(x) > y + 2 - (y > 2 ? 99 : 0) && y < 4) put(sx + x, sy + y, ["#ffd166", -0.03]); } }
  /* C. walls and the world behind them */
  const rects = (c, r) => { const L = []; for (let dr = -1; dr <= 2; dr++) for (let dc = -1; dc <= 1; dc++) { const a = c + dc, b = r + dr; if (a < 0 || a >= COLS || b < 0 || b >= R || wall(a, b)) continue; L.push([a * T, (a + 1) * T, b * T - (wall(a, b - 1) ? H_FACE : 0), (b + 1) * T - (wall(a, b + 1) ? H_NORTH : 0)]); } return L; };
  for (let r = max(0, r0); r <= min(R - 1, r1); r++) for (let c = 0; c < COLS; c++) { if (c % 2 === 0) yield;
    if (!wall(c, r)) continue; const L = rects(c, r), face = !wall(c, r + 1), ov = !wall(c, r - 1);
    for (let y = r * T - (ov ? H_NORTH : 0); y < (r + 1) * T; y++) { const Y = y - Y0; if (Y < 0 || Y >= H) continue; for (let x = c * T; x < (c + 1) * T; x++) {
      if (face && y >= (r + 1) * T - H_FACE) { put(x, Y, FACES[ep](x, y - (r + 1) * T + H_FACE), 2); continue; }
      let b = 99, s = 0; for (const k of L) { const dx = x < k[0] ? k[0] - 1 - x : x >= k[1] ? x - k[1] : -1, dy = y < k[2] ? k[2] - 1 - y : y >= k[3] ? y - k[3] : -1, d = dx >= 0 && dy >= 0 ? Math.hypot(dx, dy) : max(dx, dy); if (d < b) { b = d; s = dx > dy ? y : x; } } if (b < 0) continue;
      let v = CAPS[ep](b, s, x, y); if (!v) { v = OUTSIDE[ep](x, y).slice(); v[1] -= 0.09 + (b < 15 ? 0.1 : b < 18 ? 0.05 : 0); } put(x, Y, v, 2);
    } }
  }
  /* D. contact shadows */
  const shade = (x, y, k) => { if (x >= 0 && x < W && y >= 0 && y < H) { const i = y * W + x; if (G[i] === 1) D[i] -= k; } };
  for (let r = r0; r < r1; r++) for (let c = 0; c < COLS; c++) {
    if (wall(c, r)) continue; const X = c * T, Y = (r - r0) * T, t = q(c, r), big = (a, b) => { const k = q(a, b); return wall(a, b) ? 2 : k === 2 || k === 3 || k === 5 ? 1 : 0; }, u = big(c, r - 1), l = big(c - 1, r), rr = big(c + 1, r), ul = big(c - 1, r - 1);
    if (u) for (let y = 0; y < (u > 1 ? 7 : 5); y++) for (let x = 0; x < T; x++) shade(X + x, Y + y, y < 3 ? 0.13 : 0.07);
    if (l) for (let x = 0; x < (l > 1 ? 6 : 4); x++) for (let y = 0; y < T; y++) shade(X + x, Y + y, x < 2 ? 0.11 : 0.06); else if (ul && !u) for (let y = 0; y < 5; y++) for (let x = 0; x < 5 - y; x++) shade(X + x, Y + y, 0.06);
    if (rr) for (let y = 0; y < T; y++) { shade(X + 23, Y + y, 0.1); shade(X + 22, Y + y, 0.05); }
    if (t === 4 || t === 6 || t === 5) for (let y = -8; y < 8; y++) for (let x = -14; x < 16; x++) { const e = (x / 14) ** 2 + (y / 6) ** 2; if (e < 1) shade(X + 14 + x, Y + 22 + y, e < 0.55 ? 0.13 : 0.07); }
  }
  /* E. wall decor + light pools */
  const later = [];
  for (let r = max(0, r0 - 3); r < min(R, r1 + 3); r++) for (let c = 0; c < COLS; c++) { if (!wall(c, r) || wall(c, r + 1) || q(c, r) === 7) continue; const below = q(c, r + 1); if (below >= 2 && below <= 6) continue; const h = hash(c, r, seed + 9), i = m(c + r, 3) === 0 ? 2 : h < 0.3 ? 0 : h < 0.55 ? 1 : h < 0.8 ? 3 : -1; if (i < 0) continue; if (i === 2) lights.push([c * T + 12, (r + 1) * T + 4, 58, 1]); later.push([deco(ep, i), c * T + 12, (r + 1) * T]); }
  for (let k = floor((r0 - 5) / 7); k <= (r1 + 5) / 7; k++) lights.push([k & 1 ? 118 : 242, (k * 7 + 3) * T, 96, 0.8]);
  const [lc, la] = LIGHT[ep], LC = hexRGB(lc), out = new Uint32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (x === 0 && (y & 3) === 0) yield;
    const i = y * W + x, k = G[i]; let li = 0; if (k === 1 || k === 2) for (const l of lights) { const dx = x - l[0], dy = (y + Y0 - l[1]) * 1.25, e = 1 - (dx * dx + dy * dy) / (l[2] * l[2]); if (e > 0) li += e * l[3]; } li = min(1.15, li); const z = floor(li * 5 + bayer(x, y) * 0.9) / 5, dq = clamp(Math.round((D[i] + z * 0.05 - 0.035) / STEP) + HALF, 0, 48) * 3, a = z * la * (k === 2 ? 0.5 : 1), P = ramps[C[i]];
    let R0 = P[dq], G0 = P[dq + 1], B0 = P[dq + 2]; if (under.size) { const u = under.get(i); if (u) { const Q = ramps[u[0]], e = clamp(Math.round((u[1] + z * 0.05 - 0.035) / STEP) + HALF, 0, 48) * 3; R0 += (Q[e] - R0) * 0.34; G0 += (Q[e + 1] - G0) * 0.34; B0 += (Q[e + 2] - B0) * 0.34; } }
    out[i] = pack(R0 + (LC[0] - R0) * a, G0 + (LC[1] - G0) * a, B0 + (LC[2] - B0) * a);
  }
  const base = putPixels(out, W, H), g = base.getContext("2d"); g.imageSmoothingEnabled = false;
  /* F. sprites */
  const draw = (s, x, y) => g.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - Y0 - s.ay), glowOf = (s, x, y) => { for (const l of s.glows || []) glows.push({ x: x + l[0], y: y + l[1], r: l[2], c: l[3], s: l[4] }); };
  for (const s of [0, 1]) { g.save(); g.beginPath(); g.rect(s ? 326 : 0, 0, 34, H); g.clip(); for (let r = max(1, r0 - 1); r < min(R, r1 + 3); r++) { if (hash(r, s, seed + 40) > 0.3 || (r > 0 && hash(r - 1, s, seed + 40) <= 0.3) || r < 2) continue; const z = yard(ep, floor(hash(r, s, seed + 41) * 3)), x = (s ? 343 : 17) + floor((hash(r, s, seed + 42) - 0.5) * 6), y = r * T + 14; draw(z, x, y); if (r >= r0 && r < r1) glowOf(z, x, y); } g.restore(); }
  for (const [s, x, y] of later) { yield; draw(s, x, y); if (y > Y0 && y <= Y0 + H) glowOf(s, x, y); }
  for (let r = r0; r < r1; r++) for (let c = 0; c < COLS; c++) if (q(c, r) === 7) { const s = vent(ep), d = world.ventDir[r * COLS + c] || 1, x = d > 0 ? (c + 1) * T - 7 : c * T + 7, y = r * T + 12; g.save(); g.translate(x, y - Y0); g.scale(d, 1); g.drawImage(s.img, -s.ax, -s.ay); g.restore(); }
  for (let r = r0 + 1; r <= min(R - 1, r1); r++) for (let c = 0; c < COLS; c++) { if (!wall(c, r) || wall(c, r - 1)) continue; let e = c; while (e + 1 < COLS && wall(e + 1, r) && !wall(e + 1, r - 1)) e++; strips.push({ key: r * T + 6, img: base, sx: c * T, sy: r * T - H_NORTH - Y0, w: (e - c + 1) * T, h: H_NORTH, x: c * T, y: r * T - H_NORTH }); c = e; }
  const place = (kind, v, x, r, cnt) => { const y = (r + 1) * T; if (!cnt && propAnimated(ep, kind, v)) { if (r >= r0 && r < r1) dyn.push({ ep, kind, v, x, y, key: r * T + 12, ph: floor(hash(x, r, 8) * 4) }); return; } const s = cnt ? counter(ep, cnt, v) : prop(ep, kind, v); draw(s, x, y); if (r >= r0 && r < r1) { const h = s.ay - T; if (h > 0) strips.push({ key: r * T + 12, img: s.img, sx: 0, sy: 0, w: s.w, h: min(h, s.h), x: Math.round(x) - s.ax, y: y - s.ay }); glowOf(s, x, y); } };
  for (let r = max(0, r0); r < min(R, r1 + 2); r++) {
    for (let c = 0; c < COLS; c++) { const t = q(c, r); if (t !== 2 && t !== 3) continue; yield; const op = (k) => { const b = q(k, r + 1); return b !== 2 && b !== 3; }, o = op(c); let e = c; while (e + 1 < COLS && (q(e + 1, r) === 2 || q(e + 1, r) === 3) && op(e + 1) === o) e++; place("counter", o, ((c + e + 1) * T) / 2, r, e - c + 1); c = e; }
    let last = -1; for (let c = 0; c < COLS; c++) { const t = q(c, r); if (t > 1 && t < 7) yield; const h = hash(c, r, seed + 20), h2 = hash(c, r, seed + 21), x = c * T + 12;
      if (t === 3) { if (q(c + 1, r) === 3 && h < 0.55 && last !== -2) { place("m2", 0, x + 12, r); if (hash(c, r, 3) > 0.3) amb.push({ k: "steam", x: x + 12, y: (r + 1) * T - 44 }); c++; last = -2; } else { let v = floor(h2 * 4); if (v === last) v = (v + 1) % 4; last = v; place("m1", v, x, r); if (h2 > 0.6) amb.push({ k: "steam", x, y: (r + 1) * T - 38 }); } }
      else if (t === 2) { if (h < 0.42) place("item", floor(h2 * 3), x, r); last = -1; }
      else if (t === 4) place("table", floor(h * 2), x, r); else if (t === 5) { let v = floor(h2 * 3); if (v === last) v = (v + 1) % 3; last = v; place("box", v, x, r); } else if (t === 6) place("plant", floor(h2 * 2), x, r); else last = -1; }
  }
  return { r0, r1, y: Y0, h: H, base, strips, dyn, glows, amb };
}
