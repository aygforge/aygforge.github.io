// Tiny software rasteriser for procedural pixel art: material ramps, selective ordered dither, soft light, selective outlines.
export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const ramp = (...c) => c.map(hex);
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
export const bayer = (x, y) => B4[((y & 3) << 2) | (x & 3)];
/** Ramp lookup: flat clusters with a narrow dithered seam between neighbouring tones. */
export function tone(r, t, x, y, dith = 0.35) { const n = r.length, f = t * n + bayer(x, y) * dith; return r[f < 0 ? 0 : f >= n ? n - 1 : f | 0]; }
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const LIGHT = (() => { const v = [-0.45, -0.72, 0.53], l = Math.hypot(...v); return v.map((c) => c / l); })();
export const lit = (nx, ny) => { const q = nx * nx + ny * ny, nz = Math.sqrt(Math.max(0, 1 - q)); return 0.42 + 0.58 * (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]); };
export const INK = [16, 18, 38];

export class Buf {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  set(x, y, c, a = 255) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, d = this.d; if (a >= 255) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; } const k = a / 255, b = d[i + 3] / 255, o = k + b * (1 - k); if (o <= 0) return; for (let j = 0; j < 3; j++) d[i + j] = (c[j] * k + d[i + j] * b * (1 - k)) / o; d[i + 3] = o * 255; }
  a(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]; }
  get(x, y) { const i = (y * this.w + x) * 4; return [this.d[i], this.d[i + 1], this.d[i + 2]]; }
  each(x0, y0, x1, y1, fn) { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(this.w - 1, Math.ceil(x1)); y1 = Math.min(this.h - 1, Math.ceil(y1)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y); return this; }
  ball(cx, cy, rx, ry, r, o = {}) { return this.each(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, e = u * u + v * v; if (e > 1) return; this.set(x, y, tone(r, lit(u, v) + (o.b || 0), x, y, o.dith), o.a); }); }
  /** Convex or concave polygon with a flat tone plus an optional linear gradient `g:[gx,gy,amount]`. */
  poly(p, r, t = 0.5, o = {}) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const g = o.g, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = Math.max(1, Math.max(x1 - x0, y1 - y0) / 2);
    return this.each(x0, y0, x1, y1, (x, y) => { if (!inPoly(p, x + 0.5, y + 0.5)) return; let k = t; if (g) k += (((x - cx) / s) * g[0] + ((y - cy) / s) * g[1]) * g[2]; this.set(x, y, tone(r, k, x, y, o.dith), o.a); });
  }
  rect(x, y, w, h, r, t = 0.5, o) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r, t, o); }
  rrect(cx, cy, hw, hh, rad, r, o = {}) { return this.each(cx - hw, cy - hh, cx + hw, cy + hh, (x, y) => { const u = x + 0.5 - cx, v = y + 0.5 - cy, qx = Math.abs(u) - hw + rad, qy = Math.abs(v) - hh + rad, sd = Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - rad; if (sd > 0) return; const e = Math.max(0, 1 + sd / (o.bev || 3)); const nx = (Math.abs(u) / hw > 0.6 ? Math.sign(u) : 0) * e * 0.8, ny = o.cyl ? (v / hh) * 0.9 : Math.sign(v) * (Math.abs(v) > hh - (o.bev || 3) ? e : 0) * 0.8; this.set(x, y, tone(r, lit(nx, ny) + (o.b || 0), x, y, o.dith), o.a); }); }
  line(x0, y0, x1, y1, w, r, t = 0.5, o = {}) { const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, h = w / 2, l = Math.sqrt(l2), px = -dy / l, py = dx / l; return this.each(Math.min(x0, x1) - h, Math.min(y0, y1) - h, Math.max(x0, x1) + h, Math.max(y0, y1) + h, (x, y) => { const u = x + 0.5 - x0, v = y + 0.5 - y0, k = Math.max(0, Math.min(1, (u * dx + v * dy) / l2)), ex = u - dx * k, ey = v - dy * k, e = Math.hypot(ex, ey); const hh = h * (o.taper ? 1 - k * o.taper : 1); if (e > hh) return; const s = (ex * px + ey * py) / Math.max(0.5, hh); this.set(x, y, tone(r, o.flat ? t : lit(px * s, py * s) + t - 0.5, x, y, o.dith), o.a); }); }
  px(list, c, a) { for (const [x, y] of list) this.set(x, y, c, a); return this; }
  glow(cx, cy, rad, c, a = 120) { return this.each(cx - rad, cy - rad, cx + rad, cy + rad, (x, y) => { const e = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rad; if (e < 1) { const k = (1 - e) * (1 - e) * a; if (k > 3) this.set(x, y, c, k); } }); }
  draw(b, ox, oy, a = 255) { ox |= 0; oy |= 0; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const q = b.d[(y * b.w + x) * 4 + 3]; if (q) this.set(x + ox, y + oy, b.get(x, y), (q * a) / 255); } return this; }
  /** Draws `fn` on its own layer, outlines it, then merges. Outline is a darkened neighbour colour so it stays soft. */
  layer(fn, k = 0.72, base = INK) { const l = new Buf(this.w, this.h); fn(l); if (k) l.outline(k, base); return this.draw(l, 0, 0); }
  outline(k = 0.72, base = INK) {
    const add = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { if (this.a(x, y) > 90) continue; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (this.a(x + dx, y + dy) > 200) { add.push([x, y, mix(this.get(x + dx, y + dy), base, k)]); break; } }
    for (const [x, y, c] of add) this.set(x, y, c); return this;
  }
  canvas() { const c = mk(this.w, this.h); c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
}
export function inPoly(p, x, y) { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r; } return r; }
export function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function scaled(c, k) { const o = mk(c.width * k, c.height * k), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return o; }

/** Small LRU for sprite canvases. */
export class LRU { constructor(n) { this.n = n; this.m = new Map(); } get(k, make) { let v = this.m.get(k); if (v !== undefined) { this.m.delete(k); this.m.set(k, v); return v; } v = make(); this.m.set(k, v); if (this.m.size > this.n) this.m.delete(this.m.keys().next().value); return v; } clear() { this.m.clear(); } }

/** Smooth tileable value noise and cellular noise, used for terrain only (never by the sim). */
export function h2(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y, s, per = 1 << 20) { const m = (v) => ((v % per) + per) % per, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = h2(m(xi), m(yi), s), b = h2(m(xi + 1), m(yi), s), c = h2(m(xi), m(yi + 1), s), d = h2(m(xi + 1), m(yi + 1), s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function cells(x, y, s, per, sq = 0) { const xi = Math.floor(x), yi = Math.floor(y), m = (v) => ((v % per) + per) % per; let d1 = 9, d2 = 9, id = 0, cx = 0, cy = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = xi + i, gy = yi + j, a = h2(m(gx), m(gy), s), b = h2(m(gx), m(gy), s + 7), px = gx + 0.15 + a * 0.7, py = gy + 0.15 + b * 0.7, dx = px - x, dy = py - y, d = sq ? Math.max(Math.abs(dx), Math.abs(dy)) * 0.8 + 0.2 * Math.hypot(dx, dy) : Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; id = h2(m(gx), m(gy), s + 13); cx = dx; cy = dy; } else if (d < d2) d2 = d; } return { d1, d2, id, dx: cx, dy: cy }; }
