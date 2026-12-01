// Stable hashing helpers shared by RNG derivation, save checksums and topology hashes.

/** FNV-1a 32-bit over a UTF-16 string, returns unsigned 32-bit integer. */
export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** 32-bit integer finalizer (murmur3 fmix) for better avalanche. */
export function fmix32(h) {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

export function hashString(str) {
  return fmix32(fnv1a(String(str)));
}

export function toHex32(n) {
  return (n >>> 0).toString(16).padStart(8, '0');
}

/** JSON stringify with sorted object keys so identical data always hashes identically. */
export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}';
}

export function hashObject(obj) {
  return toHex32(hashString(stableStringify(obj)));
}
