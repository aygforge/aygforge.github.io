// Zaman sabitleri, deterministik hash/RNG ve küçük yardımcılar.
export const TPS = 20;            // sabit simülasyon adımı (Hz)
export const TILE = 16;           // dünya pikseli / karo
export const TPM = 10;            // tick / oyun dakikası (1 sn = 2 dk)
export const DAY_START_MIN = 480; // 08:00
export const CLOSE_TICK = 840 * TPM; // 22:00 (08:00'den itibaren tick)
export const DAYS_PER_SEASON = 14;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const sum = (a, f = (x) => x) => a.reduce((s, x) => s + f(x), 0);
export const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export function hash32(...parts) {
  let h = 2166136261 >>> 0;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return h >>> 0;
}
export const hash01 = (...p) => hash32(...p) / 4294967296;

// Akış tabanlı RNG: durum GameState.rng içinde tutulur, kayıtla birlikte yaşar.
export function mulberry(state) {
  let a = (state + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [a >>> 0, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}
export function rnd(S, stream) {
  const [n, v] = mulberry(S.rng[stream]);
  S.rng[stream] = n;
  return v;
}
export const rndInt = (S, stream, a, b) => a + Math.floor(rnd(S, stream) * (b - a + 1));
export function pickWeighted(list, weight, r) {
  const tot = sum(list, weight);
  if (!(tot > 0)) return null;
  let x = r * tot;
  for (const it of list) { x -= weight(it); if (x < 0) return it; }
  return list[list.length - 1];
}
// Sanat/görsel amaçlı yerel üreteç (sim RNG'sinden bağımsız).
export function localRng(seed) {
  let s = seed >>> 0;
  return () => { const [n, v] = mulberry(s); s = n; return v; };
}
export const seasonIndex = (day) => Math.floor(((day - 1) % 56) / 14);
export const seasonOf = (day) => SEASONS[seasonIndex(day)];
export const dayOfSeason = (day) => ((day - 1) % 14) + 1;
export const yearOf = (day) => Math.floor((day - 1) / 56) + 1;
export const minuteOf = (clock) => DAY_START_MIN + Math.floor(clock / TPM);
export function fmtClock(clock) {
  const m = minuteOf(clock);
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
export const addTo = (o, k, n) => { const v = (o[k] || 0) + n; if (v) o[k] = v; else delete o[k]; return v; };
export const clone = (o) => JSON.parse(JSON.stringify(o));
