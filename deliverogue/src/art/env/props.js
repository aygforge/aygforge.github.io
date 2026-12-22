/* Cached access to every furniture sprite. kind: counter|item|m1|m2|table|box|plant */
import { Pix, cache } from "./kit.js";
import { KA } from "./props_a.js";
import { KB } from "./props_b.js";
export const KITS = { ...KA, ...KB };
export const DYN = new WeakSet();
export function prop(ep, kind, v = 0, f = 0) {
  const L = KITS[ep][kind], fn = L[v % L.length], a = fn.length > 1, k = a ? f & 3 : 0;
  return cache.get(`pr:${ep}:${kind}:${v % L.length}:${k}`, () => { const wide = kind === "m2"; const p = new Pix(wide ? 60 : 46, 70, wide ? 30 : 23, 62); fn(p, k); const s = p.sprite(); s.dyn = a; return s; });
}
export const propAnimated = (ep, kind, v) => { const L = KITS[ep][kind]; return L[v % L.length].length > 1; };
export const kitSize = (ep, kind) => KITS[ep][kind].length;
export function counter(ep, n, open = true) {
  return cache.get(`ct:${ep}:${n}:${open ? 1 : 0}`, () => { const K = KITS[ep], w = n * 24, p = new Pix(w + 6, 44, (w + 6) >> 1, 38); p.box(0, open ? -22 : -17, w, open ? 24 : 34, K.top, { r: 2, bv: 1.4, t: 0.2 }); if (open) p.box(0, -5, w, 11, K.front, { r: 1.4, bv: 1.4, t: -0.2 }); K.style(p, w, open); return p.sprite(); });
}
