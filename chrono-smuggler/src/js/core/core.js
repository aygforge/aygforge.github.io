/* Chrono Smuggler — core namespace, utilities, seeded RNG.
 * (c) AygForge Studios. Pure logic: no DOM access here. */
(function (G) {
  'use strict';
  const CS = G.CS = G.CS || {};
  CS.VERSION = '1.0.0';
  CS.SCHEMA = 3;

  const U = CS.U = {};
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.sum = (arr, f) => arr.reduce((s, x) => s + (f ? f(x) : x), 0);
  U.clone = (o) => JSON.parse(JSON.stringify(o));
  U.isNum = (n) => typeof n === 'number' && isFinite(n);
  U.safeInt = (n) => (U.isNum(n) ? Math.max(0, Math.round(n)) : 0);
  U.hashStr = function (s) {
    s = String(s);
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return h >>> 0;
  };
  U.fmt = (n) => {
    n = Math.round(n || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };
  U.pct = (x) => (x >= 0 ? '+' : '') + Math.round(x * 100) + '%';

  /* mulberry32 — small, fast and serialisable */
  class RNG {
    constructor(seed) { this.s = (seed >>> 0) || 1; }
    next() {
      let t = (this.s = (this.s + 0x6D2B79F5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    chance(p) { return this.next() < p; }
    shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    weighted(arr, wf) {
      let tot = 0; const ws = arr.map((x) => { const w = Math.max(0, wf(x)); tot += w; return w; });
      if (tot <= 0) return arr.length ? arr[Math.floor(this.next() * arr.length)] : undefined;
      let r = this.next() * tot;
      for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r < 0) return arr[i]; }
      return arr[arr.length - 1];
    }
  }
  CS.RNG = RNG;
  /* Every random decision derives a fresh stream from the career seed plus a
   * semantic key (day, visit index, rift…). Reloading never re-rolls. */
  CS.rngFor = (seed, ...keys) => new RNG(U.hashStr(seed + '|' + keys.join('|')));

  /* simple event bus */
  const subs = {};
  CS.on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
  CS.emit = (ev, data) => { (subs[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } }); };

  CS.ERAS = ['ww', 'rome', 'viking', 'egypt', 'japan', 'future'];
  CS.RARITIES = ['C', 'U', 'R', 'A', 'E'];
  CS.RARITY_NAME = { C: 'common', U: 'uncommon', R: 'rare', A: 'artifact', E: 'egg' };
})(typeof window !== 'undefined' ? window : globalThis);
