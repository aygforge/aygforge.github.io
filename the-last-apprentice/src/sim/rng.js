// mulberry32 streams stored as plain uint32 inside the save so every roll survives reloads.
export function rngNext(o, k) {
  let a = o[k] = (o[k] + 0x6D2B79F5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rngInt = (o, k, n) => Math.floor(rngNext(o, k) * n);
export function rngWeighted(o, k, weights) {
  let sum = 0; for (const w of weights) sum += w;
  let r = rngNext(o, k) * sum;
  for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
  return weights.length - 1;
}
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
export function seedStreams(seed) { return { c: hashStr('c' + seed), l: hashStr('l' + seed), e: hashStr('e' + seed) }; }
// Visual-only generator. Never touches gameplay streams.
export function visRng(seed) { const o = { s: typeof seed === 'string' ? hashStr(seed) : seed >>> 0 }; return () => rngNext(o, 's'); }
