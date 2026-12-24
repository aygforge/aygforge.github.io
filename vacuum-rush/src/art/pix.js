// Pixel raster engine. Every sprite in the game is evaluated here from signed-distance
// primitives, shaded with a palette ramp and outlined. No bitmap input of any kind.
const LX = -0.55, LY = -0.835; // screen-space light: top-left

const hexCache = new Map();
export function rgb(c) {
  let v = hexCache.get(c);
  if (v) return v;
  const s = c.length === 3 ? c[0] + c[0] + c[1] + c[1] + c[2] + c[2] : c;
  v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  hexCache.set(c, v);
  return v;
}
function toHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, Math.min(1, s), l];
}
function fromHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const q = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(q[0] + m) * 255, (q[1] + m) * 255, (q[2] + m) * 255];
}
export const pack = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const hueTo = (h, target, t) => { let d = ((target - h + 540) % 360) - 180; return (h + d * t + 360) % 360; };

const rampCache = new Map();
/** Seven tone ramp: 0 outline, 1-2 shade, 3 base, 4-5 light, 6 specular. Shadows cool, lights warm. */
export function ramp(c) {
  let r = rampCache.get(c);
  if (r) return r;
  const [h, s, l] = toHsl(...rgb(c));
  const mk = (hh, ss, ll) => pack(...fromHsl(hh, Math.min(1, Math.max(0, ss)), Math.min(1, Math.max(0, ll))).map(Math.round));
  const gs = s < 0.02 ? 0.12 : s, gh = s < 0.02 ? 250 : h;
  r = [
    mk(hueTo(gh, 262, 0.22), Math.max(0.22, s * 0.8), Math.min(0.26, l * 0.36 + 0.02)),
    mk(hueTo(gh, 262, 0.13), gs * 1.0, l * 0.62),
    mk(hueTo(gh, 262, 0.06), s < 0.02 ? 0.06 : s * 1.02, l * 0.82),
    pack(...rgb(c)),
    mk(hueTo(h, 52, 0.07), s, l + (1 - l) * 0.26 + 0.015),
    mk(hueTo(h, 52, 0.12), s * 0.96, l + (1 - l) * 0.52 + 0.02),
    mk(hueTo(h, 52, 0.12), s * 0.9, l + (1 - l) * 0.82 + 0.02),
  ];
  rampCache.set(c, r);
  return r;
}
const blend = (dst, src, a) => {
  const da = dst >>> 24;
  if (!da) return ((src & 0xffffff) | (Math.round(a * 255) << 24)) >>> 0;
  const m = (sh) => Math.round(((dst >> sh) & 255) * (1 - a) + ((src >> sh) & 255) * a);
  return pack(m(0), m(8), m(16), Math.max(da, Math.round(a * 255)));
};

// 3x5 lettering for tiny labels painted on objects.
const F35 = { A: '757 55', B: '656 56', C: '744 47', D: '655 56', E: '746 47', F: '746 44', G: '745 57', H: '557 55', I: '722 27', K: '556 55', L: '444 47', M: '577 55', N: '655 55', O: '755 57', P: '757 44', R: '756 55', S: '747 17', T: '722 22', U: '555 57', V: '555 52', W: '557 75', X: '552 55', Y: '557 22', Z: '712 47', 0: '755 57', 1: '262 27', 2: '717 47', 3: '717 17', 4: '557 11', 5: '747 17', 6: '747 57', 7: '711 11', 8: '757 57', 9: '757 17', '%': '512 45', '+': '027 20', '-': '007 00', '!': '222 02', '?': '712 02', '=': '070 70', '/': '112 44', '*': '527 25', '$': '363 63', '.': '000 02' };

export class Pix {
  /** w,h in pixels; ox,oy pixel origin; s pixels per local unit; rot radians. */
  constructor(w, h, ox = w / 2, oy = h / 2, s = 1, rot = 0) {
    this.w = w; this.h = h; this.b = new Uint32Array(w * h);
    const c = Math.cos(rot) * s, n = Math.sin(rot) * s;
    this.m = [c, n, -n, c, ox, oy]; // a b c d e f
    this.al = 1; this._inv();
  }
  _inv() {
    const [a, b, c, d, e, f] = this.m, k = a * d - b * c;
    this.i = [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k];
    this.u = 1 / Math.sqrt(Math.abs(k)); // one pixel in local units
  }
  /** Draw fn in a nested frame. */
  at(x, y, deg, s, fn) {
    const o = this.m, sx = Array.isArray(s) ? s[0] : s, sy = Array.isArray(s) ? s[1] : s;
    const r = (deg * Math.PI) / 180, c = Math.cos(r), n = Math.sin(r);
    const a = c * sx, b = n * sx, cc = -n * sy, d = c * sy;
    this.m = [o[0] * a + o[2] * b, o[1] * a + o[3] * b, o[0] * cc + o[2] * d, o[1] * cc + o[3] * d, o[0] * x + o[2] * y + o[4], o[1] * x + o[3] * y + o[5]];
    this._inv(); fn(this); this.m = o; this._inv();
    return this;
  }
  /** Core fill. fn(x,y,out) writes out[0]=signed distance, out[1..2]=outward normal, out[3]=tone bias. */
  fill(x0, y0, x1, y1, fn, c, mode, rad) {
    const m = this.m, iv = this.i, u = this.u, w = this.w, h = this.h, b = this.b, rp = ramp(c), al = this.al;
    let X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9;
    for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
      const X = m[0] * px + m[2] * py + m[4], Y = m[1] * px + m[3] * py + m[5];
      if (X < X0) X0 = X; if (X > X1) X1 = X; if (Y < Y0) Y0 = Y; if (Y > Y1) Y1 = Y;
    }
    X0 = Math.max(0, Math.floor(X0 - 1)); Y0 = Math.max(0, Math.floor(Y0 - 1));
    X1 = Math.min(w - 1, Math.ceil(X1 + 1)); Y1 = Math.min(h - 1, Math.ceil(Y1 + 1));
    const o = [0, 0, 0, 0], bw = 2.6 * u, flat = mode === 'f';
    for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
      const lx = iv[0] * (X + 0.5) + iv[2] * (Y + 0.5) + iv[4], ly = iv[1] * (X + 0.5) + iv[3] * (Y + 0.5) + iv[5];
      o[3] = 0; fn(lx, ly, o);
      if (o[0] > 0) continue;
      const k = Y * w + X;
      let t = o[3];
      if (!flat) {
        const dep = -o[0];
        const sx = (m[0] * o[1] + m[2] * o[2]) * u, sy = (m[1] * o[1] + m[3] * o[2]) * u;
        const dot = sx * LX + sy * LY;
        if (mode === 'b') { if (dep < bw) t += dot * 1.55 * (1 - dep / bw); }
        else if (mode === 'o' || mode === 's') { const p = Math.max(0, 1 - dep / rad); t += dot * 2.3 * p + 0.15; if (mode === 's' && dot > 0.72 && p > 0.42 && p < 0.72) t = 3; }
        if (dep < u * 1.02 && dot < -0.05 && b[k] >>> 24 === 255 && al === 1) t = Math.min(t, -2);
      }
      let q = Math.round(3 + t); q = q < 1 ? 1 : q > 6 ? 6 : q;
      b[k] = al === 1 ? rp[q] : blend(b[k], rp[q], al);
    }
    return this;
  }
  E(x, y, rx, ry, c, m = 'o') {
    const mn = Math.min(rx, ry);
    return this.fill(x - rx, y - ry, x + rx, y + ry, (a, b, o) => {
      const p = (a - x) / rx, q = (b - y) / ry, l = Math.hypot(p, q) || 1e-6;
      o[0] = (l - 1) * mn; const gx = p / rx, gy = q / ry, g = Math.hypot(gx, gy) || 1; o[1] = gx / g; o[2] = gy / g;
    }, c, m, mn);
  }
  /** Rounded rectangle by corners. m: b bevel, f flat, o puffy, c upright cylinder, h lying cylinder, g gradient. */
  B(x0, y0, x1, y1, r, c, m = 'b') {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2; r = Math.min(r, hw, hh);
    const cyl = m === 'c' || m === 'h', gr = m === 'g';
    return this.fill(x0, y0, x1, y1, (a, b, o) => {
      const dx = a - cx, dy = b - cy, qx = Math.abs(dx) - hw + r, qy = Math.abs(dy) - hh + r;
      const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; o[0] = l - r; o[1] = (sx * qx) / l; o[2] = (sy * qy) / l; }
      else if (qx > qy) { o[0] = qx - r; o[1] = sx; o[2] = 0; } else { o[0] = qy - r; o[1] = 0; o[2] = sy; }
      if (cyl) { const v = m === 'c' ? dx / hw : dy / hh; o[3] = 1.7 - Math.abs(v + 0.42) * 2.6; if (v < -0.8) o[3] = 0.2; }
      else if (gr) o[3] = -1.3 * (dy / hh);
    }, c, cyl || gr ? 'g' : m, Math.min(hw, hh));
  }
  /** Polygon from flat point list; r inflates with round corners. */
  P(p, c, m = 'b', r = 0) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const n = p.length / 2;
    for (let i = 0; i < n; i++) { x0 = Math.min(x0, p[2 * i]); x1 = Math.max(x1, p[2 * i]); y0 = Math.min(y0, p[2 * i + 1]); y1 = Math.max(y1, p[2 * i + 1]); }
    return this.fill(x0 - r, y0 - r, x1 + r, y1 + r, (a, b, o) => {
      let best = 1e9, bx = 0, by = 0, ins = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = p[2 * i], yi = p[2 * i + 1], xj = p[2 * j], yj = p[2 * j + 1];
        if (yi > b !== yj > b && a < ((xj - xi) * (b - yi)) / (yj - yi) + xi) ins = !ins;
        const ex = xj - xi, ey = yj - yi, t = Math.max(0, Math.min(1, ((a - xi) * ex + (b - yi) * ey) / (ex * ex + ey * ey || 1)));
        const dx = a - xi - ex * t, dy = b - yi - ey * t, d = dx * dx + dy * dy;
        if (d < best) { best = d; bx = dx; by = dy; }
      }
      const d = Math.sqrt(best), s = ins ? -1 : 1, l = d || 1;
      o[0] = s * d - r; o[1] = (s * bx) / l; o[2] = (s * by) / l;
    }, c, m, Math.min(x1 - x0, y1 - y0) / 2.4 + r);
  }
  /** Round-capped polyline of width w. */
  L(p, w, c, m = 'o') {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const n = p.length / 2, r = Math.max(w / 2, this.u * 0.55);
    for (let i = 0; i < n; i++) { x0 = Math.min(x0, p[2 * i]); x1 = Math.max(x1, p[2 * i]); y0 = Math.min(y0, p[2 * i + 1]); y1 = Math.max(y1, p[2 * i + 1]); }
    return this.fill(x0 - r, y0 - r, x1 + r, y1 + r, (a, b, o) => {
      let best = 1e9, bx = 0, by = 0;
      for (let i = 0; i < Math.max(1, n - 1); i++) {
        const xi = p[2 * i], yi = p[2 * i + 1], k = n > 1 ? i + 1 : i, ex = p[2 * k] - xi, ey = p[2 * k + 1] - yi;
        const t = Math.max(0, Math.min(1, ((a - xi) * ex + (b - yi) * ey) / (ex * ex + ey * ey || 1)));
        const dx = a - xi - ex * t, dy = b - yi - ey * t, d = dx * dx + dy * dy;
        if (d < best) { best = d; bx = dx; by = dy; }
      }
      const d = Math.sqrt(best), l = d || 1; o[0] = d - r; o[1] = bx / l; o[2] = by / l;
    }, c, m, r);
  }
  /** Smooth (Catmull-Rom) stroke. */
  S(p, w, c, m) {
    const n = p.length / 2, q = [], g = (i) => { i = Math.max(0, Math.min(n - 1, i)); return [p[2 * i], p[2 * i + 1]]; };
    for (let i = 0; i < n - 1; i++) {
      const a = g(i - 1), b = g(i), c2 = g(i + 1), d = g(i + 2);
      for (let k = 0; k < 6; k++) {
        const t = k / 6, f = (j) => 0.5 * (2 * b[j] + (c2[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c2[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c2[j] + d[j]) * t * t * t);
        q.push(f(0), f(1));
      }
    }
    q.push(p[2 * n - 2], p[2 * n - 1]);
    return this.L(q, w, c, m);
  }
  /** Elliptic arc band, degrees clockwise from +x. */
  A(x, y, rx, ry, w, a0, a1, c, m = 'o') {
    const p = [], n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 15));
    for (let i = 0; i <= n; i++) { const t = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; p.push(x + Math.cos(t) * rx, y + Math.sin(t) * ry); }
    return this.L(p, w, c, m);
  }
  /** 3/4 box: front face plus receding top of depth d. */
  X(x0, y0, x1, y1, d, c, r = 0.6, ct = c) {
    const i = Math.min(d * 0.35, (x1 - x0) * 0.12);
    this.B(x0, y0 - 0.5, x1, y1, r, c, 'b');
    this.P([x0, y0, x0 + i, y0 - d, x1 - i, y0 - d, x1, y0], ct, 'f');
    this.tone([x0, y0, x0 + i, y0 - d, x1 - i, y0 - d, x1, y0], ct, 1.05);
    return this.L([x0 + 0.4, y0, x1 - 0.4, y0], this.u, ct, 'f').shade([x0 + 0.4, y0, x1 - 0.4, y0], ct, 2.4);
  }
  /** Flat polygon at a tone offset. */
  tone(p, c, t) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const n = p.length / 2;
    for (let i = 0; i < n; i++) { x0 = Math.min(x0, p[2 * i]); x1 = Math.max(x1, p[2 * i]); y0 = Math.min(y0, p[2 * i + 1]); y1 = Math.max(y1, p[2 * i + 1]); }
    return this.fill(x0, y0, x1, y1, (a, b, o) => {
      let ins = false;
      for (let i = 0, j = n - 1; i < n; j = i++) { const yi = p[2 * i + 1], yj = p[2 * j + 1]; if (yi > b !== yj > b && a < ((p[2 * j] - p[2 * i]) * (b - yi)) / (yj - yi) + p[2 * i]) ins = !ins; }
      o[0] = ins ? -1 : 1; o[3] = t;
    }, c, 'f');
  }
  /** One-pixel line at a tone offset (t<0 darker, >0 lighter). */
  shade(p, c, t, w = 0) {
    const r = Math.max(w / 2, this.u * 0.5);
    for (let i = 0; i + 3 < p.length; i += 2) {
      const xi = p[i], yi = p[i + 1], ex = p[i + 2] - xi, ey = p[i + 3] - yi;
      this.fill(Math.min(xi, xi + ex) - r, Math.min(yi, yi + ey) - r, Math.max(xi, xi + ex) + r, Math.max(yi, yi + ey) + r, (a, b, o) => {
        const k = Math.max(0, Math.min(1, ((a - xi) * ex + (b - yi) * ey) / (ex * ex + ey * ey || 1)));
        o[0] = Math.hypot(a - xi - ex * k, b - yi - ey * k) - r; o[3] = t;
      }, c, 'f');
    }
    return this;
  }
  /** Upright cylinder: axis x, from y0 (rim) to y1 (base), radii rx,ry; ct = rim/top colour. */
  Y(x, y0, y1, rx, ry, c, ct, r1 = rx) {
    this.fill(x - Math.max(rx, r1), y0, x + Math.max(rx, r1), y1 + ry, (a, b, o) => {
      const k = Math.max(0, Math.min(1, (b - y0) / (y1 - y0 || 1))), R = rx + (r1 - rx) * k, v = (a - x) / R;
      const base = Math.abs(v) < 1 ? y1 + ry * (r1 / rx) * Math.sqrt(1 - v * v) : -1e9;
      o[0] = Math.abs(v) > 1 || b > base ? 1 : -Math.min((1 - Math.abs(v)) * R, base - b); o[1] = v; o[2] = b > y1 ? 0.8 : 0;
      o[3] = 1.6 - Math.abs(v + 0.42) * 2.5; if (v < -0.82) o[3] = 0;
    }, c, 'g');
    if (ct) { this.E(x, y0, rx, ry, c, 'f'); this.fill(x - rx, y0 - ry, x + rx, y0 + ry, (a, b, o) => { o[0] = Math.hypot((a - x) / rx, (b - y0) / ry) - 1; o[3] = 1.8; }, c, 'f'); this.E(x, y0 + this.u * 0.2, Math.max(0.5, rx - this.u * 1.3), Math.max(0.4, ry - this.u * 1.1), ct, 'f'); }
    return this;
  }
  /** Tiny label text, centred at x; y top; h letter height. */
  T(s, x, y, h, c) {
    const k = h / 5, W = s.length * 4 * k - k; let cx = x - W / 2;
    for (const ch of s) {
      const g = (F35[ch] || '000 00').replace(' ', '');
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if ((+g[j] >> (2 - i)) & 1) this.B(cx + i * k, y + j * k, cx + i * k + k * 1.02, y + j * k + k * 1.02, 0, c, 'f');
      cx += 4 * k;
    }
    return this;
  }
  /** Specular glint line. */
  W(x0, y0, x1, y1, w = 0, a = 0.75) { const o = this.al; this.al = a; this.L([x0, y0, x1, y1], w, 'ffffff', 'f'); this.al = o; return this; }
  /** Punch an elliptic hole. */
  Z(x, y, rx, ry = rx) {
    const m = this.m, iv = this.i, R = Math.max(rx, ry) / this.u + 2, cx = m[0] * x + m[2] * y + m[4], cy = m[1] * x + m[3] * y + m[5];
    for (let Y = Math.max(0, Math.floor(cy - R)); Y < Math.min(this.h, cy + R); Y++) for (let X = Math.max(0, Math.floor(cx - R)); X < Math.min(this.w, cx + R); X++) {
      const lx = iv[0] * (X + 0.5) + iv[2] * (Y + 0.5) + iv[4] - x, ly = iv[1] * (X + 0.5) + iv[3] * (Y + 0.5) + iv[5] - y;
      if ((lx / rx) ** 2 + (ly / ry) ** 2 < 1) this.b[Y * this.w + X] = 0;
    }
    return this;
  }
  /** Run fn with reduced alpha (glass, film). */
  G(a, fn) { const o = this.al; this.al = a; fn(this); this.al = o; return this; }
  /** Selective outline: dark hue-shifted tone of the touching colour. */
  outline(k = 0.4) {
    const { w, h, b } = this, src = b.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (src[i] >>> 24 > 90) continue;
      const n = (y < h - 1 && src[i + w] >>> 24 > 90 && src[i + w]) || (x < w - 1 && src[i + 1] >>> 24 > 90 && src[i + 1]) || (x > 0 && src[i - 1] >>> 24 > 90 && src[i - 1]) || (y > 0 && src[i - w] >>> 24 > 90 && src[i - w]);
      if (n) b[i] = pack(Math.round((n & 255) * k * 0.86 + 14), Math.round(((n >> 8) & 255) * k * 0.78 + 8), Math.round(((n >> 16) & 255) * k + 26));
    }
    return this;
  }
  /** Gilded variant: remap luminance onto a gold ramp, add a reflective band. */
  gild() {
    const { w, h, b } = this, G = [[92, 48, 20], [150, 86, 22], [206, 134, 28], [244, 182, 44], [255, 216, 92], [255, 240, 164], [255, 252, 226]];
    let lo = 255, hi = 0;
    const lum = (p) => (p & 255) * 0.3 + ((p >> 8) & 255) * 0.59 + ((p >> 16) & 255) * 0.11;
    for (const p of b) if (p >>> 24) { const l = lum(p); if (l < lo) lo = l; if (l > hi) hi = l; }
    for (let i = 0; i < b.length; i++) {
      const p = b[i]; if (!(p >>> 24)) continue;
      let t = ((lum(p) - lo) / (hi - lo || 1)) * 5.2 + 0.5; const x = i % w, y = (i / w) | 0, s = (x + y * 0.7) / (w + h * 0.7);
      if ((s > 0.4 && s < 0.47) || (s > 0.5 && s < 0.52)) t += 1.2;
      const g = G[Math.max(0, Math.min(6, Math.round(t)))]; b[i] = pack(g[0], g[1], g[2], p >>> 24);
    }
    return this;
  }
  bounds() {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.b[y * this.w + x] >>> 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  }
  toCanvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    const x = c.getContext('2d'), d = x.createImageData(this.w, this.h);
    new Uint32Array(d.data.buffer).set(this.b); x.putImageData(d, 0, 0);
    return c;
  }
}
