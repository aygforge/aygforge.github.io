// mulberry32. State is one unsigned 32-bit integer, so a save stores it as a plain number.
// A seed of 0 is remapped to ZERO_SEED so "0" and an empty seed never share a stream with a real 0 state;
// a running state may legitimately pass through 0 and is accepted.
const ZERO_SEED = 0x9e3779b9;

export function isRngState(value) {
  return Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
}
export function seedToState(seed) {
  if (!isRngState(seed)) throw new RangeError(`Invalid PRNG seed: ${seed}`);
  return seed === 0 ? ZERO_SEED : seed;
}
/** Returns [uint32 value, next state]. Pure. */
export function nextU32(state) {
  if (!isRngState(state)) throw new RangeError(`Invalid PRNG state: ${state}`);
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [(t ^ (t >>> 14)) >>> 0, next];
}
/** Uniform integer in [0, n). Returns [value, next state]. */
export function nextInt(state, n) {
  const [v, next] = nextU32(state);
  return [Math.floor((v / 4294967296) * n), next];
}
/** Parses player seed text: a uint32 is used as is, anything else is hashed (FNV-1a). Returns null for empty text. */
export function parseSeed(text) {
  const s = String(text ?? '').trim();
  if (!s) return null;
  if (/^\d{1,10}$/.test(s) && Number(s) <= 0xffffffff) return Number(s);
  let h = 0x811c9dc5;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0;
  return h >>> 0;
}
