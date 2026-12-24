// Deterministic helpers. Nothing in here may read the wall clock or Math.random.
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const hyp = (x, y) => Math.sqrt(x * x + y * y);

export function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}
export function hashInt(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 1000003);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return h >>> 0;
}
export const hashF = (a, b, c) => hashInt(a, b, c) / 4294967296;

// Seeded stream stored as a plain integer inside state: rnd(S.rng, 'eco')
export function rnd(streams, name) {
  let t = (streams[name] = (streams[name] + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rndInt = (st, n, k) => Math.floor(rnd(st, n) * k);
// Render-only RNG, never touches game state.
export function localRng(seed) { const s = { r: seed | 0 }; return () => rnd(s, 'r'); }

export class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v, top = v[0]; this.topKey = k[0];
    const key = k.pop(), val = v.pop(), n = k.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= key) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = key; v[i] = val; }
    return top;
  }
}
export function smoothNoise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hashF(xi, yi, seed), hashF(xi + 1, yi, seed), fx), lerp(hashF(xi, yi + 1, seed), hashF(xi + 1, yi + 1, seed), fx), fy);
}
export const keys = Object.keys;
export const vals = Object.values;
export const DAY = 1440;
export const hourOf = t => Math.floor((t % DAY) / 60);
export const dayOf = t => Math.floor(t / DAY);
export const monthOf = t => Math.floor(dayOf(t) / 30) % 12;   // 0 = January
export const seasonOf = t => { const m = monthOf(t); return m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; };
export const START_TICK = 360; // 2026-01-01 06:00
export function dateOf(t) { const d = dayOf(t); return { y: 2026 + Math.floor(d / 360), m: Math.floor(d / 30) % 12 + 1, d: d % 30 + 1, h: hourOf(t), min: t % 60 }; }
