// Deterministic RNG. Each gameplay domain owns its own stream so that rendering or
// UI randomness can never perturb simulation results.
export function hash(...parts) {
  let h = 2166136261 >>> 0;
  for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return h >>> 0;
}
export class Rng {
  constructor(seed) { this.s = seed >>> 0; }
  next() { // mulberry32
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.next() * n); }
  range(a, b) { return a + (b - a) * this.next(); }
  chance(p) { return this.next() < p; }
  pick(a) { return a[this.int(a.length)]; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  weighted(items, wf) {
    let sum = 0; for (const it of items) sum += wf(it);
    if (!(sum > 0)) return items[0];
    let r = this.next() * sum;
    for (const it of items) { r -= wf(it); if (r < 0) return it; }
    return items[items.length - 1];
  }
}
export function streams(seed) {
  return { map: new Rng(hash(seed, 'map')), spawn: new Rng(hash(seed, 'spawn')), skill: new Rng(hash(seed, 'skill')), loot: new Rng(hash(seed, 'loot')), fight: new Rng(hash(seed, 'fight')) };
}
