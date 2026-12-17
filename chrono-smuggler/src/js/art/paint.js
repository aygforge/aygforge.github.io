/* Raster painter for 480x270 scene art: works on an RGBA buffer
 * (ordered dithering, gradients, shapes), then becomes a cached canvas. */
(function (G) {
  'use strict';
  const CS = G.CS, Art = CS.Art;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const cache = {};
  const col = (c) => (typeof c === 'string' ? (cache[c] || (cache[c] = Art.hex2rgb(c))) : c);
  Art.mix = (a, b, t) => { a = col(a); b = col(b); return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; };
  Art.col = col;

  class Paint {
    constructor(w, h, seed) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.rng = new CS.RNG(seed || 1); }
    px(x, y, c, a) {
      x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      c = col(c); const i = (y * this.w + x) * 4;
      if (a === undefined || a >= 1) { this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255; }
      else { const d = this.d; d[i] = d[i] + (c[0] - d[i]) * a; d[i + 1] = d[i + 1] + (c[1] - d[i + 1]) * a; d[i + 2] = d[i + 2] + (c[2] - d[i + 2]) * a; d[i + 3] = Math.max(d[i + 3], 255 * a); }
    }
    rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a); return this; }
    /* vertical gradient through color stops with ordered dither */
    vgrad(x, y, w, h, stops, steps) {
      steps = steps || 6;
      for (let j = 0; j < h; j++) {
        const t = h > 1 ? j / (h - 1) : 0;
        const seg = Math.min(stops.length - 2, Math.floor(t * (stops.length - 1)));
        const lt = t * (stops.length - 1) - seg;
        for (let i = 0; i < w; i++) {
          const q = lt * steps, base = Math.floor(q), fr = q - base;
          const th = BAYER[((y + j) & 3) * 4 + ((x + i) & 3)];
          const k = Math.min(steps, base + (fr > th ? 1 : 0)) / steps;
          this.px(x + i, y + j, Art.mix(stops[seg], stops[seg + 1], k));
        }
      }
      return this;
    }
    /* dithered blend of two colors at a fixed ratio */
    dither(x, y, w, h, c1, c2, t) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] < t ? c2 : c1);
      return this;
    }
    circle(cx, cy, r, c, a) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.px(cx + x, cy + y, c, a); return this; }
    ellipse(cx, cy, rx, ry, c, a) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1.02) this.px(cx + x, cy + y, c, a); return this; }
    ring(cx, cy, r, t, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.sqrt(x * x + y * y); if (d <= r + 0.3 && d >= r - t) this.px(cx + x, cy + y, c); } return this; }
    line(x0, y0, x1, y1, c, a) {
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), n = Math.max(dx, dy, 1);
      for (let i = 0; i <= n; i++) this.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c, a);
      return this;
    }
    poly(pts, c, a) {
      let y0 = 1e9, y1 = -1e9; for (let i = 1; i < pts.length; i += 2) { y0 = Math.min(y0, pts[i]); y1 = Math.max(y1, pts[i]); }
      const n = pts.length / 2;
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
        const xs = [];
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
          if ((yi > y + 0.5) !== (yj > y + 0.5)) xs.push(xi + (y + 0.5 - yi) * (xj - xi) / (yj - yi));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.px(x, y, c, a);
      }
      return this;
    }
    /* bevelled box: light top/left, dark bottom/right */
    box(x, y, w, h, c, light, dark) {
      this.rect(x, y, w, h, c);
      this.rect(x, y, w, 1, light); this.rect(x, y, 1, h, light);
      this.rect(x, y + h - 1, w, 1, dark); this.rect(x + w - 1, y, 1, h, dark);
      return this;
    }
    /* wood planks horizontal */
    planks(x, y, w, h, base, ph, seed) {
      const r = new CS.RNG(seed || 7), dark = Art.mix(base, '#1a1018', 0.35), lite = Art.mix(base, '#fff0d0', 0.12);
      this.rect(x, y, w, h, base);
      for (let j = 0; j < h; j += ph) {
        this.rect(x, y + j, w, 1, dark);
        let px = x + r.int(0, 40);
        while (px < x + w) { this.rect(px, y + j + 1, 1, Math.min(ph - 1, h - j - 1), dark); px += r.int(30, 70); }
        for (let k = 0; k < w / 9; k++) { const gx = x + r.int(0, w - 6), gy = y + j + r.int(2, Math.max(2, ph - 2)); this.rect(gx, gy, r.int(3, 8), 1, r.chance(0.5) ? lite : Art.mix(base, dark, 0.5)); }
      }
      return this;
    }
    noise(x, y, w, h, c, density, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.rng.next() < density) this.px(x + i, y + j, c, a); return this; }
    vignette(strength) {
      const cx = this.w / 2, cy = this.h / 2;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const dx = (x - cx) / cx, dy = (y - cy) / cy, d = Math.sqrt(dx * dx * 0.8 + dy * dy);
        const t = Math.max(0, d - 0.55) * strength;
        if (t > BAYER[(y & 3) * 4 + (x & 3)] * 0.5) this.px(x, y, '#0c0812', Math.min(0.6, t));
      }
      return this;
    }
    canvas() {
      const c = Art.canvas(this.w, this.h); if (!c) return null;
      const g = c.getContext('2d'); const id = g.createImageData(this.w, this.h); id.data.set(this.d); g.putImageData(id, 0, 0); return c;
    }
  }
  Art.Paint = Paint;
  Art.BAYER = BAYER;
})(typeof window !== 'undefined' ? window : globalThis);
