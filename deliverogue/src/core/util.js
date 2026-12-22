export const TILE = 24;
export const COLS = 15;
export const VIEW_W = 360;
export const clamp = (e, a, s) => (e < a ? a : e > s ? s : e);
export const lerp = (e, a, s) => e + (a - e) * s;
export const dist2 = (e, a, s, i) => {
    const o = e - s,
      d = a - i;
    return o * o + d * d;
  };
export const dist = (e, a, s, i) => Math.sqrt(dist2(e, a, s, i));
export const TAU = Math.PI * 2;
const Oi = (e) => {
    e = Math.max(0, e);
    const a = Math.floor(e / 60),
      s = Math.floor(e % 60);
    return a + ":" + (s < 10 ? "0" : "") + s;
  };
export const Ei = (e) => {
    e = Math.max(0, e);
    const a = Math.floor(e / 60),
      s = e % 60;
    return a + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
  };
export function ct(e) {
  let a = 2166136261;
  for (let s = 0; s < e.length; s++) ((a ^= e.charCodeAt(s)), (a = Math.imul(a, 16777619)));
  return a >>> 0;
}
export function Ga(e) {
  let a = e >>> 0;
  const s = () => {
    ((a |= 0), (a = (a + 1831565813) | 0));
    let i = Math.imul(a ^ (a >>> 15), 1 | a);
    return ((i = (i + Math.imul(i ^ (i >>> 7), 61 | i)) ^ i), ((i ^ (i >>> 14)) >>> 0) / 4294967296);
  };
  return {
    next: s,
    range: (i, o) => i + (o - i) * s(),
    int: (i, o) => i + Math.floor(s() * (o - i + 1)),
    pick: (i) => i[Math.floor(s() * i.length)],
    shuffle(i) {
      for (let o = i.length - 1; o > 0; o--) {
        const d = Math.floor(s() * (o + 1));
        [i[o], i[d]] = [i[d], i[o]];
      }
      return i;
    },
  };
}
