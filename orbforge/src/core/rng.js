// Seeded RNG (mulberry32). Every gameplay system owns a separate stream so that
// visuals can never disturb simulation results.
export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}
export class Rng {
  constructor(seed) { this.s = (seed >>> 0) || 1; }
  next() {
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.next() * n); }
  range(a, b) { return a + (b - a) * this.next(); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[this.int(arr.length)]; }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  weighted(items, weightOf) {
    let sum = 0; for (const it of items) sum += Math.max(0, weightOf(it));
    if (sum <= 0) return items[0];
    let r = this.next() * sum;
    for (const it of items) { r -= Math.max(0, weightOf(it)); if (r < 0) return it; }
    return items[items.length - 1];
  }
}
export const STREAMS = ['board', 'shop', 'wave', 'upgrade', 'combat', 'visual'];
export function makeStreams(seed) {
  const o = {};
  for (const s of STREAMS) o[s] = hashStr(seed + ':' + s) || 1;
  return o;
}
// Run a function with one named stream of a run and persist the advanced state.
export function withStream(run, name, fn) {
  const r = new Rng(run.rng[name]);
  const out = fn(r);
  run.rng[name] = r.s;
  return out;
}
export function subRng(...parts) { return new Rng(hashStr(parts.join('|'))); }
