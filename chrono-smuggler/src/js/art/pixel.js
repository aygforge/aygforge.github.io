/* Native procedural pixel-art engine.
 * Shapes are authored in a 32-unit design space and rasterised analytically
 * (pixel-centre sampling, no anti-aliasing) at any native size (32 / 64 / …).
 * A post pass adds palette-ramp bevel shading, dithering and selective outlines. */
(function (G) {
  'use strict';
  const CS = G.CS;
  const Art = CS.Art = CS.Art || {};

  Art.MAT = {
    rust: '#9a5a34', iron: '#6f7682', steel: '#9aa8b8', brass: '#c79c3e', gold: '#ebbb32', silver: '#c9d1da',
    copper: '#c6713a', bronze: '#a8743a', wood: '#a46c3e', dkwood: '#5e3b24', leather: '#8c5632', bone: '#e2d4b2',
    parchment: '#e6d3a3', gglass: '#4f9a5a', bglass: '#72b8da', red: '#cc3c32', crimson: '#9e2030', navy: '#2d3f7a',
    green: '#4f9c48', turq: '#3fc0b0', purple: '#8248ba', white: '#eef0ec', ink: '#2c2433', stone: '#8e8b80',
    marble: '#e8e4da', sand: '#dab87a', clay: '#c2693c', ivory: '#f0e6c8', jade: '#4fb27c', amber: '#ea9e2c',
    ruby: '#d22848', emerald: '#28aa60', sapphire: '#3068d2', lacquer: '#aa2626', pink: '#f2a2c2', neon: '#7cff5a',
    cyan: '#38e0f0', magenta: '#e040c0', chrome: '#b9c5d5', fur: '#aa8c6a', ice: '#aadff0', straw: '#dabb62',
  };
  Art.SHINY = new Set(['brass', 'gold', 'silver', 'copper', 'bronze', 'steel', 'chrome', 'gglass', 'bglass', 'ice', 'jade', 'ruby',
    'emerald', 'sapphire', 'lacquer', 'neon', 'cyan', 'magenta', 'marble', 'turq']);

  /* ---------- colour helpers ---------- */
  function hex2rgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  function shiftHue(h, target, amt) { let d = ((target - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), amt); }
  Art.hex2rgb = hex2rgb;
  Art.rgbStr = (c, a) => (a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
  /* 5-step ramp: 0 outline, 1 shadow, 2 mid, 3 light, 4 highlight (hue-shifted like hand-made ramps) */
  const rampCache = {};
  Art.ramp = function (hex) {
    if (rampCache[hex]) return rampCache[hex];
    const [h, s, l] = rgb2hsl(...hex2rgb(hex));
    const r = [
      hsl2rgb(shiftHue(h, 255, 22), s * 0.85 + 0.05, l * 0.32),
      hsl2rgb(shiftHue(h, 250, 11), s * 0.95, l * 0.66),
      hex2rgb(hex),
      hsl2rgb(shiftHue(h, 50, 8), s * 0.95, l + (1 - l) * 0.33),
      hsl2rgb(shiftHue(h, 55, 12), s * 0.6, l + (1 - l) * 0.68),
    ];
    rampCache[hex] = r; return r;
  };
  Art.darkHex = (hex, f) => '#' + hex2rgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join('');
  Art.shade = function (hex, f) { const c = hex2rgb(hex); return Art.rgbStr(c.map((v) => Math.max(0, Math.min(255, Math.round(v * f))))); };

  /* ---------- material-index buffer ---------- */
  const INK = 4, WHITE = 5, GLOW = 6;
  class PB {
    constructor(S, design) { this.S = S; this.k = S / (design || 32); this.m = new Uint8Array(S * S); }
    _fill(test, x0, y0, x1, y1, mat) {
      const k = this.k, S = this.S;
      const a = Math.max(0, Math.floor(x0 * k) - 1), b = Math.min(S - 1, Math.ceil(x1 * k) + 1);
      const c = Math.max(0, Math.floor(y0 * k) - 1), d = Math.min(S - 1, Math.ceil(y1 * k) + 1);
      for (let py = c; py <= d; py++) for (let px = a; px <= b; px++) {
        if (test((px + 0.5) / k, (py + 0.5) / k)) this.m[py * S + px] = mat;
      }
      return this;
    }
    R(x, y, w, h, m) { return this._fill((X, Y) => X >= x && X < x + w && Y >= y && Y < y + h, x, y, x + w, y + h, m); }
    O(cx, cy, rx, ry, m) { return this._fill((X, Y) => { const dx = (X - cx) / rx, dy = (Y - cy) / ry; return dx * dx + dy * dy <= 1; }, cx - rx, cy - ry, cx + rx, cy + ry, m); }
    OR(cx, cy, rx, ry, rot, m) {
      const c = Math.cos(rot), s = Math.sin(rot), r = Math.max(rx, ry);
      return this._fill((X, Y) => { const x = X - cx, y = Y - cy; const u = (x * c + y * s) / rx, v = (-x * s + y * c) / ry; return u * u + v * v <= 1; }, cx - r, cy - r, cx + r, cy + r, m);
    }
    ER(cx, cy, rx, ry, t, m) {
      return this._fill((X, Y) => {
        const dx = (X - cx) / rx, dy = (Y - cy) / ry; if (dx * dx + dy * dy > 1) return false;
        const ix = (X - cx) / Math.max(0.1, rx - t), iy = (Y - cy) / Math.max(0.1, ry - t); return ix * ix + iy * iy > 1;
      }, cx - rx, cy - ry, cx + rx, cy + ry, m);
    }
    /* ring segment; angles in degrees, 0 = right, 90 = down */
    A(cx, cy, ro, ri, a0, a1, m, sy) {
      sy = sy || 1;
      return this._fill((X, Y) => {
        const x = X - cx, y = (Y - cy) / sy; const d = Math.sqrt(x * x + y * y); if (d > ro || d < ri) return false;
        let a = Math.atan2(y, x) * 180 / Math.PI; if (a < 0) a += 360;
        return a0 <= a1 ? a >= a0 && a <= a1 : a >= a0 || a <= a1;
      }, cx - ro, cy - ro * sy, cx + ro, cy + ro * sy, m);
    }
    L(x0, y0, x1, y1, t, m) {
      const r = t / 2, dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1e-6;
      return this._fill((X, Y) => {
        let u = ((X - x0) * dx + (Y - y0) * dy) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const ex = x0 + u * dx - X, ey = y0 + u * dy - Y; return ex * ex + ey * ey <= r * r;
      }, Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, m);
    }
    P(pts, m) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const n = pts.length / 2;
      for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
      return this._fill((X, Y) => {
        let inside = false;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
          if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
      }, x0, y0, x1, y1, m);
    }
    /* tube along a polyline with radius interpolated r0 -> r1 */
    T(pts, r0, r1, m) {
      const segs = pts.length - 1;
      for (let i = 0; i < segs; i++) {
        const steps = 6;
        for (let s = 0; s <= steps; s++) {
          const t = (i + s / steps) / segs, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * s / steps, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * s / steps;
          const r = r0 + (r1 - r0) * t; this.O(x, y, r, r, m);
        }
      }
      return this;
    }
    star(cx, cy, ro, ri, n, rot, m) {
      const p = [];
      for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? ri : ro; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      return this.P(p, m);
    }
    D(x, y, m) { return this.R(x, y, 1, 1, m); }
    heart(cx, cy, s, m) { this.O(cx - s * 0.5, cy - s * 0.2, s * 0.55, s * 0.55, m); this.O(cx + s * 0.5, cy - s * 0.2, s * 0.55, s * 0.55, m); return this.P([cx - s * 1.02, cy, cx + s * 1.02, cy, cx, cy + s * 1.1], m); }
    get(x, y) { return x < 0 || y < 0 || x >= this.S || y >= this.S ? 0 : this.m[y * this.S + x]; }
  }
  Art.PB = PB;
  Art.CODE = { INK, WHITE, GLOW };

  /* palette for a buffer: mats -> ramps; flat codes: 11-13 dark, 21-23 light, 4 ink, 5 white, 6 glow */
  Art.makePal = function (mats, glowHex) {
    const m = mats.map((n) => Art.MAT[n] || n);
    while (m.length < 3) m.push(m.length === 1 ? Art.darkHex(m[0], 0.72) : m[1]);
    while (m.length < 6) m.push(m[m.length - 1]);
    return {
      ramps: m.map((h) => Art.ramp(h)), shiny: mats.map((n) => Art.SHINY.has(n)).concat([false, false, false, false, false, false]),
      ink: hex2rgb('#2a2130'), white: hex2rgb('#fbfaf2'), glow: hex2rgb(glowHex || '#ffe27a'),
    };
  };

  /* code helpers: shaded material idx 0-5 use codes 1,2,3,7,8,9; +10 dark flat, +20 light flat, +30 darkest flat */
  const SH = [1, 2, 3, 7, 8, 9];
  Art.SH = SH;
  const midx = (v) => (v <= 3 ? v - 1 : v - 4);
  const isSh = (v) => (v >= 1 && v <= 3) || (v >= 7 && v <= 9);

  /* finalize: bevel shading + dithering + selective outline into RGBA */
  Art.render = function (pb, pal, opts) {
    opts = opts || {};
    const S = pb.S, k = pb.k, M = pb.m, out = new Uint8ClampedArray(S * S * 4);
    const outside = (x, y, m) => { const n = pb.get(x, y); return n === 0 || (isSh(n) && n !== m); };
    let by0 = S, by1 = 0;
    for (let i = 0; i < M.length; i++) if (M[i]) { const y = (i / S) | 0; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    const bh = Math.max(1, by1 - by0), soft = opts.soft;
    const put = (i, c) => { out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255; };
    const flat = (v) => { const b = v % 10, t = (v - b) / 10; if (!isSh(b)) return null; const r = pal.ramps[midx(b)]; return t === 1 ? r[1] : t === 2 ? r[3] : t === 3 ? r[0] : null; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, v = M[i]; if (!v) continue;
      if (isSh(v)) {
        const r = pal.ramps[midx(v)], sh = pal.shiny[midx(v)];
        const TL = outside(x - 1, y, v) || outside(x, y - 1, v), BR = outside(x + 1, y, v) || outside(x, y + 1, v);
        let lv = 2;
        if (BR) lv = 1;
        else if (k >= 2 && (outside(x + 2, y, v) || outside(x, y + 2, v)) && ((x + y) & 1)) lv = 1;
        if (TL && !BR) lv = sh && (outside(x - 1, y - 1, v)) ? 4 : 3;
        else if (TL && BR) lv = 2;
        else if (sh && k >= 2 && (outside(x - 2, y, v) || outside(x, y - 2, v))) lv = 3;
        if (!soft) {
          if (lv === 2 && (y - by0) / bh > 0.76 && ((x + y) & 1)) lv = 1;
          if (lv === 2 && (y - by0) / bh > 0.93) lv = 1;
        }
        put(i, r[lv]);
      } else if (v === INK) put(i, pal.ink);
      else if (v === WHITE) put(i, pal.white);
      else if (v === GLOW) put(i, pal.glow);
      else { const c = flat(v); if (c) put(i, c); }
    }
    if (opts.outline !== false) {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = y * S + x; if (M[i]) continue;
        let n = 0;
        const t = [pb.get(x - 1, y), pb.get(x + 1, y), pb.get(x, y - 1), pb.get(x, y + 1)];
        for (const q of t) if (q) { n = q; break; }
        if (!n) continue;
        let c = pal.ink;
        const b = n % 10;
        if (isSh(b) && n !== GLOW && n !== WHITE && n !== INK) c = pal.ramps[midx(b)][0];
        else if (n === GLOW) c = pal.ramps[2][1];
        put(i, c);
      }
    }
    return out;
  };

  /* canvas helpers (browser only) */
  Art.canvas = function (w, h) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  };
  Art.toCanvas = function (rgba, S) {
    const c = Art.canvas(S, S); const g = c.getContext('2d');
    const id = g.createImageData(S, S); id.data.set(rgba); g.putImageData(id, 0, 0); return c;
  };
  Art.ctx = function (c) { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return g; };
})(typeof window !== 'undefined' ? window : globalThis);
