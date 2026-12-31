// Drawing on the small running canvases: whole pixels, palette colours, no smoothing.
// Everything here takes canvas pixels. World units are halved by the callers (q = units -> pixels).
import { Pix } from './pix.js';
import { COL, snap, tone, BAYER, INK, WHITE } from './pal.js';
import { glyphPic } from './glyphs.js';
import { mk } from './gfx.js';
export const q = v => Math.round(v / 2);
const hexs = new Map();
export const hex = (c, d = 0) => { const k = d ? c + '|' + d : c; let v = hexs.get(k); if (!v) { v = COL[tone(snap(c), d)]; if (hexs.size > 2000) hexs.clear(); hexs.set(k, v); } return v; };
export { INK, WHITE };
export const inkHex = COL[INK];
// ---------- small canvas that is blown up in whole steps ----------
export class Low {
  constructor() { this.c = mk(1, 1); this.g = this.c.getContext('2d'); this.m = null; this.w = this.h = 1; }
  size(w, h) { this.w = w = Math.max(1, Math.ceil(w)); this.h = h = Math.max(1, Math.ceil(h)); if (this.c.width < w || this.c.height < h || this.c.width > w + 160 || this.c.height > h + 160) { this.c.width = w + 31 & ~31; this.c.height = h + 31 & ~31; } this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.globalAlpha = 1; this.g.globalCompositeOperation = 'source-over'; this.g.imageSmoothingEnabled = false; return this.g; }
  // draws the picture at x,y with v device pixels per pixel. Odd factors go through a sharp intermediate picture
  blit(g, x, y, v) {
    const { w, h } = this, k = Math.round(v); if (Math.abs(v - k) < 0.004 || v > 5.5) { g.imageSmoothingEnabled = false; g.drawImage(this.c, 0, 0, w, h, Math.round(x), Math.round(y), Math.round(w * v), Math.round(h * v)); return; }
    const n = Math.ceil(v), M = this.m || (this.m = mk(1, 1)), W = (w + 31 & ~31) * n, H = (h + 31 & ~31) * n; if (M.width !== W || M.height !== H) { M.width = W; M.height = H; } const mg = M.getContext('2d'); mg.imageSmoothingEnabled = false; mg.globalCompositeOperation = 'copy'; mg.drawImage(this.c, 0, 0, w, h, 0, 0, w * n, h * n); g.imageSmoothingEnabled = true; g.drawImage(M, 0, 0, w * n, h * n, x, y, w * v, h * v); g.imageSmoothingEnabled = false;
  }
}
// device pixels per art pixel: a whole number when that costs less than the given share of the size
export function snapScale(v, up = 1.035, down = 0.86) { const c = Math.ceil(v - 1e-6), f = Math.floor(v + 1e-6); if (c / v <= up) return c; if (f >= 1 && f / v >= down) return f; return v; }
// ---------- cached sprites ----------
const sprs = new Map();
export function spr(key, w, h, ox, oy, fn) { let s = sprs.get(key); if (!s) { const g = new Pix(w, h); fn(g); s = { c: g.canvas(), ox, oy, w, h }; sprs.set(key, s); if (sprs.size > 900) sprs.delete(sprs.keys().next().value); } return s; }
export const clearSprites = () => sprs.clear();
export const put = (g, s, x, y) => g.drawImage(s.c, x - s.ox, y - s.oy);
export function icon(g, name, x, y, c, o) { const p = glyphPic(name, c, o); g.drawImage(p.c, x - (p.w >> 1), y - (p.h >> 1)); } // centred glyph
// ---------- dither patterns ----------
const pats = new Map();
export function dith(g, c, lvl) { // lvl 0..1 share of filled pixels
  const n = Math.max(0, Math.min(16, Math.round(lvl * 16))); if (!n) return null; const k = hex(c) + n; let p = pats.get(k); if (!p) { const t = mk(4, 4), tg = t.getContext('2d'); tg.fillStyle = hex(c); for (let i = 0; i < 16; i++) if (BAYER[i] < n / 16) tg.fillRect(i & 3, i >> 2, 1, 1); p = g.createPattern(t, 'repeat'); pats.set(k, p); if (pats.size > 500) pats.delete(pats.keys().next().value); } return p;
}
const hatches = new Map();
export function hatch(g, c, phase) { // moving diagonal stripes: only used for places where it is about to hurt
  const k = hex(c) + (phase & 7); let p = hatches.get(k); if (!p) { const t = mk(8, 8), tg = t.getContext('2d'); tg.fillStyle = hex(c); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (((x + y + (phase & 7)) & 7) < 3) tg.fillRect(x, y, 1, 1); p = g.createPattern(t, 'repeat'); hatches.set(k, p); } return p;
}
// ---------- shapes ----------
const half = (r, ry, j) => { const t = 1 - (j / ry) * (j / ry); return t <= 0 ? -1 : r * Math.sqrt(t); };
export function disc(g, x, y, rx, ry, style) { // filled ellipse by rows
  if (!style || rx < 0.5) return; g.fillStyle = style; const H = Math.max(1, Math.round(ry)); for (let j = -H; j <= H; j++) { const w = Math.round(half(rx, ry + 0.5, j)); if (w >= 0) g.fillRect(x - w, y + j, w * 2 + 1, 1); }
}
export function ring(g, x, y, rx, ry, w, style) { // ellipse outline, w pixels wide
  if (rx < 1) { g.fillStyle = style; g.fillRect(x, y, 1, 1); return; } g.fillStyle = style; const H = Math.max(1, Math.round(ry)), ix = rx - w, iy = ry - Math.max(1, w * Math.max(0.55, ry / rx)); let prev = -1;
  for (let j = -H; j <= H; j++) { const o = Math.round(half(rx, ry + 0.5, j)); if (o < 0) continue; let i = iy > 0 && ix > 0 ? Math.round(half(ix, iy + 0.5, j)) : -1; const nxt = j < 0 ? prev : Math.round(half(rx, ry + 0.5, j + 1)); if (nxt < o && i >= 0) i = Math.min(i, Math.max(-1, nxt)); if (j < 0) prev = o; if (i < 0) g.fillRect(x - o, y + j, o * 2 + 1, 1); else { g.fillRect(x - o, y + j, o - i, 1); g.fillRect(x + i + 1, y + j, o - i, 1); } }
}
export function pline(g, x1, y1, x2, y2, style, w = 1, dash = 0) { // stepped line
  x1 = Math.round(x1); y1 = Math.round(y1); x2 = Math.round(x2); y2 = Math.round(y2); g.fillStyle = style; const dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1), sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1, o = w >> 1; let e = dx - dy, n = 0; for (;;) { if (!dash || n % (dash * 2) < dash) g.fillRect(x1 - o, y1 - o, w, w); if (x1 === x2 && y1 === y2) break; const d = e * 2; if (d > -dy) { e -= dy; x1 += sx; } if (d < dx) { e += dx; y1 += sy; } if (++n > 4000) break; }
}
export function bolt(g, x1, y1, x2, y2, c, w, seed) { // lightning in straight, broken strokes
  const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 9)); let px = x1, py = y1, s = seed * 9301 + 7; const P = [[x1, y1]]; const L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L, ny = (x2 - x1) / L; for (let i = 1; i <= n; i++) { s = (s * 9301 + 49297) % 233280; const k = i / n, j = i === n ? 0 : (s / 233280 - 0.5) * 11; P.push([x1 + (x2 - x1) * k + nx * j, y1 + (y2 - y1) * k + ny * j]); } for (const [st, ww] of [[hex(c, -1), w + 2], [hex(c, 1), w], [COL[WHITE], Math.max(1, w - 1)]]) { px = P[0][0]; py = P[0][1]; for (const [a, b] of P.slice(1)) { pline(g, px, py, a, b, st, ww); px = a; py = b; } }
}
// light that stays in flat steps; three rings of rising strength with a dithered rim
export function glowSpr(c, r) { r = Math.max(2, Math.round(r)); const k = 'glow' + hex(c) + r; let s = sprs.get(k); if (s) return s; const n = r * 2 + 1, C = mk(n, n), g = C.getContext('2d'), h = hex(c); g.fillStyle = h; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - r, y - r) / r, v = d + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 0.22; const a = v < 0.34 ? 0.5 : v < 0.62 ? 0.28 : v < 0.95 ? 0.13 : 0; if (a) { g.globalAlpha = a; g.fillRect(x, y, 1, 1); } } s = { c: C, ox: r, oy: r, w: n, h: n }; sprs.set(k, s); return s; }
export function light(g, c, x, y, r) { g.globalCompositeOperation = 'lighter'; put(g, glowSpr(c, r), x, y); g.globalCompositeOperation = 'source-over'; }
// smoke and dust: dithered puff
export const puff = (c, r, lvl) => spr(`puff${hex(c)}${r}|${lvl}`, r * 2 + 1, r * 2 + 1, r, r, g => { const i = snap(c); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y) / (r + 0.4); if (d < 1 && BAYER[(y + 64 & 3) * 4 + (x + 64 & 3)] < lvl / 5 * (1.5 - d)) g.set(x + r, y + r, tone(i, x + y < -r * 0.5 ? 1 : 0)); } });
export function shadow(g, x, y, rx) { const ry = Math.max(2, Math.round(rx * 0.27)); g.globalAlpha *= 0.42; disc(g, x, y + 1, rx, ry, inkHex); g.globalAlpha = 1; }
