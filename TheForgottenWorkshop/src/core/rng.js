// Deterministic, serializable RNG (sfc32). Math.random is forbidden for gameplay.
import { hashString, fmix32 } from './hash.js';

/** Derive a 32-bit seed from a root seed and any number of labels (stream separation). */
export function deriveSeed(root, ...parts) {
  let h = hashString(String(root));
  for (const p of parts) {
    h = fmix32(h ^ hashString(String(p)) ^ Math.imul(h, 0x27d4eb2d));
  }
  return h >>> 0;
}

export class Rng {
  /** @param {number|string|number[]} seedOrState */
  constructor(seedOrState = 1) {
    if (Array.isArray(seedOrState)) {
      if (seedOrState.length !== 4) throw new Error('RNG state must have 4 words');
      this.s = seedOrState.map((v) => v >>> 0);
    } else {
      const seed = typeof seedOrState === 'number' ? seedOrState >>> 0 : hashString(seedOrState);
      this.s = [0x9e3779b9, 0x243f6a88, 0xb7e15162, seed >>> 0];
      for (let i = 0; i < 15; i++) this.nextU32();
    }
  }
  static fromState(state) { return new Rng(state); }
  getState() { return this.s.slice(); }

  nextU32() {
    let [a, b, c, d] = this.s;
    const t = (((a + b) >>> 0) + d) >>> 0;
    d = (d + 1) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) >>> 0;
    this.s[0] = a >>> 0; this.s[1] = b >>> 0; this.s[2] = c >>> 0; this.s[3] = d;
    return t >>> 0;
  }
  /** float in [0,1) */
  next() { return this.nextU32() / 4294967296; }
  /** integer in [min,max] inclusive */
  int(min, max) {
    if (max < min) throw new Error(`Rng.int invalid range ${min}..${max}`);
    return min + Math.floor(this.next() * (max - min + 1));
  }
  range(min, max) { return min + this.next() * (max - min); }
  chance(p) { return this.next() < p; }
  pick(arr) {
    if (!arr.length) throw new Error('Rng.pick on empty array');
    return arr[Math.floor(this.next() * arr.length)];
  }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  /** items: array, weightOf: fn(item)->number */
  weighted(items, weightOf = (i) => i.weight) {
    let total = 0;
    for (const it of items) total += Math.max(0, weightOf(it));
    if (total <= 0) throw new Error('Rng.weighted: no positive weights');
    let r = this.next() * total;
    for (const it of items) {
      r -= Math.max(0, weightOf(it));
      if (r < 0) return it;
    }
    return items[items.length - 1];
  }
}

/** Human-friendly seed string (uses a provided entropy source; never gameplay RNG). */
export function makeSeedString(entropy32) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let n = entropy32 >>> 0;
  let s = '';
  for (let i = 0; i < 6; i++) { s += alphabet[n % alphabet.length]; n = Math.floor(n / alphabet.length) ^ fmix32(n + i); n >>>= 0; }
  return s;
}
