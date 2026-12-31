// Px tamponlarını canvas'a çevirip kimliğiyle önbelleğe alır. Çizim döngüsünde yeniden üretim olmaz.
import { Px } from '../art/px.js';
import { charFrame, lookFor } from '../art/chars.js';

export function toCanvas(p) {
  const c = document.createElement('canvas'); c.width = p.w; c.height = p.h;
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.d.buffer, p.d.byteOffset, p.d.length * 4), p.w, p.h), 0, 0);
  return c;
}
const cache = new Map();
export function spr(key, gen) {
  let s = cache.get(key);
  if (!s) { const p = gen(); s = { c: toCanvas(p), w: p.w, h: p.h, ax: p.ax || 0, ay: p.ay === undefined ? p.h : p.ay, footY: p.footY || 0 }; cache.set(key, s); }
  return s;
}
export const spriteStats = () => ({ sprites: cache.size, chars: chars.size });
// Karakter kareleri: en son kullanılanı koruyan sınırlı önbellek
const chars = new Map(), CHAR_MAX = 1800;
export function charSpr(kind, v, anim, dir, f) {
  const k = kind + v + anim + dir + f;
  let s = chars.get(k);
  if (s) return s;
  s = toCanvas(charFrame(lookFor(kind, v), anim, dir, f));
  if (chars.size >= CHAR_MAX) { let n = 300; for (const q of chars.keys()) { chars.delete(q); if (!--n) break; } }
  chars.set(k, s); return s;
}
const urls = new Map();
export function dataUrl(key, gen, scale = 1) {
  const k = key + '@' + scale; let u = urls.get(k);
  if (!u) { const p = gen(); u = toCanvas(scale > 1 ? p.scale(scale) : p).toDataURL('image/png'); urls.set(k, u); }
  return u;
}
export function shadowSpr(w) { return spr('shadow' + w, () => { const h = Math.max(5, Math.round(w * 0.32)), p = new Px(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = ((x + 0.5 - w / 2) / (w / 2)) ** 2 + ((y + 0.5 - h / 2) / (h / 2)) ** 2; if (d < 1) p.d[y * w + x] = (((d < 0.55 ? 74 : 40) << 24) | 0x2e1c22) >>> 0; } return p; }); }
