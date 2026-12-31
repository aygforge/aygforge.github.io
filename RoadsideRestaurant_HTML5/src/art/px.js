// Piksel tamponu ve çizim ilkelleri. Saf JS: Node'da da çalışır (test/PNG ihracı), tarayıcıda canvas'a aktarılır.
import { hash32, localRng } from '../core/util.js';

export function hex(h) { if (typeof h === 'number') return h; if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const n = parseInt(h.slice(1), 16); return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; }
export const rgb = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
export const R = (c) => c & 255, Gc = (c) => (c >> 8) & 255, B = (c) => (c >> 16) & 255, A = (c) => c >>> 24;
const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
export function mix(a, b, t) { a = hex(a); b = hex(b); return rgb(cl(R(a) + (R(b) - R(a)) * t), cl(Gc(a) + (Gc(b) - Gc(a)) * t), cl(B(a) + (B(b) - B(a)) * t), A(a)); }
export const withA = (c, a) => ((hex(c) & 0xffffff) | (a << 24)) >>> 0;
// Sıcak gölge / amber ışık kayması: tek renkten 5 tonlu rampa
const SHADOW = hex('#2b2338'), LIGHT = hex('#fff0c4');
export const ramp = (c) => [mix(c, SHADOW, 0.62), mix(c, SHADOW, 0.3), hex(c), mix(c, LIGHT, 0.26), mix(c, LIGHT, 0.55)];
export const dk = (c, t = 0.3) => mix(c, SHADOW, t);
export const lt = (c, t = 0.28) => mix(c, LIGHT, t);

export class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) { x |= 0; y |= 0; if (c !== null && x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = hex(c); return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  blend(x, y, c, a) { const o = this.get(x, y); if (A(o)) this.set(x, y, mix(o, c, a)); return this; }
  rect(x, y, w, h, c) { c = hex(c); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); return this; }
  hl(x, y, w, c) { return this.rect(x, y, w, 1, c); }
  vl(x, y, h, c) { return this.rect(x, y, 1, h, c); }
  box(x, y, w, h, c) { this.hl(x, y, w, c); this.hl(x, y + h - 1, w, c); this.vl(x, y, h, c); return this.vl(x + w - 1, y, h, c); }
  pts(c, list) { for (let i = 0; i < list.length; i += 2) this.set(list[i], list[i + 1], c); return this; }
  line(x0, y0, x1, y1, c) { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } } return this; }
  ell(cx, cy, rx, ry, c) { c = hex(c); for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.set(x, y, c); return this; }
  // Işık sol üstten: elips yüzeyi rampa ile tonlanır
  ball(cx, cy, rx, ry, base, o = {}) {
    const r = Array.isArray(base) ? base : ramp(base), dith = o.dither !== false;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (q > 1) continue;
      let l = 0.62 - u * 0.42 - v * 0.52 - q * 0.28; if (dith) l += ((x + y) & 1 ? 0.045 : -0.045);
      this.set(x, y, r[l > 0.98 ? 4 : l > 0.72 ? 3 : l > 0.32 ? 2 : l > 0.02 ? 1 : 0]);
    }
    return this;
  }
  poly(pts, c) { c = hex(c); let y0 = 1e9, y1 = -1e9; for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } for (let y = Math.floor(y0); y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) xs.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.set(x, y, c); } return this; }
  // ASCII şablon damgası: satır dizisi + harf→renk
  stamp(x, y, rows, map, flip = false) { for (let j = 0; j < rows.length; j++) { const r = rows[j]; for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c !== undefined && c !== null) this.set(x + (flip ? r.length - 1 - i : i), y + j, c); } } return this; }
  draw(src, x, y, flip = false) { for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) { const c = src.d[j * src.w + (flip ? src.w - 1 - i : i)]; const a = A(c); if (a === 255) this.set(x + i, y + j, c); else if (a) { const o = this.get(x + i, y + j); this.set(x + i, y + j, A(o) ? withA(mix(o, c, a / 255), 255) : c); } } return this; }
  // Dış kontur: komşusu dolu boş pikseller, malzemenin koyu tonuyla
  outline(c = null, k = 0.68, diag = false) {
    const s = this.d.slice(), at = (x, y) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? s[y * this.w + x] : 0);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!A(at(x, y))) {
      let n = 0; for (const [a, b] of diag ? D8 : D4) { const q = at(x + a, y + b); if (A(q) > 200) { n = q; break; } }
      if (n) this.set(x, y, c === null ? mix(n, OUT, k) : c);
    }
    return this;
  }
  // Yarı saydam zemin gölgesi (sprite altına)
  shade(fn) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = this.d[y * this.w + x]; if (A(c)) { const n = fn(x, y, c); if (n !== undefined) this.d[y * this.w + x] = n; } } return this; }
  noise(seed, amt = 0.08, dens = 0.35) { const r = localRng(hash32(seed)); return this.shade((x, y, c) => { const v = r(); if (v < dens) return mix(c, v < dens / 2 ? SHADOW : LIGHT, amt); }); }
  replace(a, b) { a = hex(a); b = hex(b); return this.shade((x, y, c) => (c === a ? b : undefined)); }
  crop(x, y, w, h) { const p = new Px(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.d[j * w + i] = this.get(x + i, y + j); return p; }
  flipX() { const p = new Px(this.w, this.h); return p.draw(this, 0, 0, true); }
  scale(k) { const p = new Px(this.w * k, this.h * k); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.d[y * p.w + x] = this.d[Math.floor(y / k) * this.w + Math.floor(x / k)]; return p; }
  tint(c, t) { return this.shade((x, y, o) => withA(mix(o, c, t), A(o))); }
  count() { let n = 0; for (const c of this.d) if (A(c)) n++; return n; }
  bbox() { let a = 1e9, b = 1e9, c = -1, d = -1; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (A(this.d[y * this.w + x])) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return c < 0 ? null : [a, b, c - a + 1, d - b + 1]; }
  hash() { let h = 2166136261; for (const c of this.d) { h ^= c; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + ':' + this.w + 'x' + this.h; }
}
const OUT = hex('#231c2b');
const D4 = [[0, 1], [0, -1], [1, 0], [-1, 0]], D8 = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function sheet(list, cols, pad = 2, bg = null) { const w = Math.max(...list.map((p) => p.w)) + pad, h = Math.max(...list.map((p) => p.h)) + pad, p = new Px(cols * w + pad, Math.ceil(list.length / cols) * h + pad); if (bg) p.rect(0, 0, p.w, p.h, bg); list.forEach((s, i) => p.draw(s, pad + (i % cols) * w + ((w - pad - s.w) >> 1), pad + Math.floor(i / cols) * h + (h - pad - s.h))); return p; }

// Amber Road paleti
export const PAL = {
  ink: '#292c32', chestnut: '#77503a', wood: '#b78150', amber: '#e5ab55', cream: '#f4dfb4', moss: '#69815a', water: '#537f94', night: '#273549', plum: '#806477',
  brick: '#b0604a', terracotta: '#c4754a', roof: '#a8563f', plaster: '#ead3a6', stone: '#9a958c', stoneD: '#6f6d6e', iron: '#4b4c58', steel: '#8f97a3', brass: '#d29b44',
  leaf: '#6f9a52', leafD: '#4d7547', leafL: '#9cc067', red: '#c6503f', tomato: '#d1493a', orange: '#df8436', carrot: '#e5873b', yellow: '#ecc452', pink: '#dc8f95', white: '#fbf3e0',
  bread: '#d59a55', crust: '#a9683a', milk: '#f7ecd6', cocoa: '#6b4331', meat: '#a4553f', linen: '#e8d8b7', skin1: '#f0c39c', skin2: '#d29b6f', skin3: '#97623f', blue: '#5b83ab', teal: '#4f8f88', violet: '#7c6a9c',
};
export const SEASON_PAL = {
  spring: { grass: '#8aa860', grass2: '#7a9a56', dry: '#a9bd74', leaf: '#7fa858', leaf2: '#e3a2ad', dirt: '#b89268', flower: ['#f1c6cf', '#fbf3e0', '#ecc452', '#b69bd0'] },
  summer: { grass: '#8fa552', grass2: '#7f974a', dry: '#c2b765', leaf: '#6a9148', leaf2: '#86a94f', dirt: '#c09a69', flower: ['#ecc452', '#df8436', '#fbf3e0', '#d1605a'] },
  autumn: { grass: '#a39a54', grass2: '#91884c', dry: '#c79a53', leaf: '#cf8036', leaf2: '#b8553a', dirt: '#ab835d', flower: ['#df8436', '#c6503f', '#ecc452', '#8d5a72'] },
  winter: { grass: '#dfe5e6', grass2: '#c9d5dc', dry: '#b9b9a6', leaf: '#5f7f68', leaf2: '#7e97a0', dirt: '#b5a898', flower: ['#c6503f', '#fbf3e0', '#9fb9c9', '#c6503f'] },
};
