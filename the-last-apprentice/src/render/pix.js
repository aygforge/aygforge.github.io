// Pixel rasteriser. Every sprite, icon and backdrop is built from these primitives at its native resolution.
// Shapes are lit per pixel from the upper left and quantised to a short hue-shifted ramp, so forms read as soft pixel clusters.
const LX = -0.46, LY = -0.68, LZ = 0.57;
export const hex = (h) => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const rgb = (c) => [c & 255, c >> 8 & 255, c >> 16 & 255];
const pack = (r, g, b) => (255 << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0;
export function mix(a, b, t) { const A = rgb(a), B = rgb(b); return pack(Math.round(A[0] + (B[0] - A[0]) * t), Math.round(A[1] + (B[1] - A[1]) * t), Math.round(A[2] + (B[2] - A[2]) * t)); }
const SHADOW = hex('#1b1433'), GLOWL = hex('#fff0c4');
const cache = new Map();
// ramp('#base') -> 6 shades, dark to light, shadows drift to indigo and lights to warm cream.
export function ramp(base, o) {
  if (Array.isArray(base) || base instanceof Uint32Array) return base;
  const key = base + (o ? JSON.stringify(o) : ''); let r = cache.get(key); if (r) return r;
  const b = hex(base), sh = o && o.sh ? hex(o.sh) : SHADOW, hi = o && o.hi ? hex(o.hi) : GLOWL, k = (o && o.k) || 1;
  r = new Uint32Array([mix(b, sh, 0.70 * k), mix(b, sh, 0.46 * k), mix(b, sh, 0.22 * k), b, mix(b, hi, 0.24 * k), mix(b, hi, 0.52 * k)]);
  if (cache.size > 900) cache.clear(); cache.set(key, r); return r;
}
export const flat = (c) => { const h = hex(c); return new Uint32Array([h, h, h, h, h, h]); };

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Uint32Array(w * h); this.a = 1; this.b = 0; this.cc = 0; this.d = 1; this.e = 0; this.f = 0; this.st = []; this.lights = []; this.mk = new Uint8Array(w * h); this.wrap = 0; }
  // affine transform stack
  push(x, y, rot, sx, sy) {
    this.st.push([this.a, this.b, this.cc, this.d, this.e, this.f]); sx = sx == null ? 1 : sx; sy = sy == null ? sx : sy; rot = rot || 0;
    const c = Math.cos(rot), s = Math.sin(rot), A = c * sx, B = s * sx, C = -s * sy, D = c * sy, { a, b, cc, d, e, f } = this;
    this.a = a * A + cc * B; this.b = b * A + d * B; this.cc = a * C + cc * D; this.d = b * C + d * D; this.e = a * x + cc * y + e; this.f = b * x + d * y + f; return this;
  }
  pop() { [this.a, this.b, this.cc, this.d, this.e, this.f] = this.st.pop(); return this; }
  X(x, y) { return this.a * x + this.cc * y + this.e; }
  Y(x, y) { return this.b * x + this.d * y + this.f; }
  sc() { return Math.sqrt(Math.abs(this.a * this.d - this.b * this.cc)); }
  raw(x, y, c) { x |= 0; y |= 0; if (this.wrap) x = ((x % this.w) + this.w) % this.w; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y * this.w + x] = c; }
  get(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.c[y * this.w + x] : 0; }
  px(x, y, c) { this.raw(Math.floor(this.X(x, y)), Math.floor(this.Y(x, y)), typeof c === 'string' ? hex(c) : c); return this; }
  // generic painter: fn(px,py) -> light value -1..1 or null
  paint(x0, y0, x1, y1, R, o, fn) {
    const W = this.w, n = R.length - 1, bias = (o && o.b) || 0, wr = this.wrap, list = [];
    x0 = Math.floor(x0); y0 = Math.max(0, Math.floor(y0)); x1 = Math.ceil(x1); y1 = Math.min(this.h - 1, Math.ceil(y1)); if (!wr) { x0 = Math.max(0, x0); x1 = Math.min(W - 1, x1); }
    const lo = o && o.lo != null ? o.lo : 0, hi = o && o.hi != null ? o.hi : n, tex = o && o.tex, clip = o && o.clip, k = (o && o.k) || 1;
    const bw = x1 - x0 + 1; if (bw <= 0 || y1 < y0) return; const mask = new Uint8Array((bw + 2) * (y1 - y0 + 3)), mw = bw + 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = fn(x + 0.5, y + 0.5); if (v === null) continue;
      const xi = wr ? ((x % W) + W) % W : x, p = y * W + xi; if (clip && !this.c[p]) continue;
      let i = (v * k * 0.60 + 0.44) * n + bias; if (tex) i += tex(x, y); i = Math.round(i); i = i < lo ? lo : i > hi ? hi : i;
      mask[(y - y0 + 1) * mw + x - x0 + 1] = 1; list.push(p, i, (y - y0 + 1) * mw + x - x0 + 1);
    }
    const edge = !(o && o.noedge), C = this.c;
    for (let q = 0; q < list.length; q += 3) {
      const p = list[q], m = list[q + 2]; let i = list[q + 1];
      if (edge && i > lo && ((!mask[m + 1] && C[p + 1]) || (!mask[m + mw] && p + W < C.length && C[p + W]))) list[q + 1] = Math.max(lo, i - 1);
    }
    for (let q = 0; q < list.length; q += 3) C[list[q]] = R[list[q + 1]];
  }
  ell(cx, cy, rx, ry, col, o) {
    const R = ramp(col), s = this.sc(), X = this.X(cx, cy), Y = this.Y(cx, cy), rot = Math.atan2(this.b, this.a) + ((o && o.a) || 0) * (this.a * this.d - this.b * this.cc < 0 ? -1 : 1);
    rx = Math.max(0.5, rx * s); ry = Math.max(0.5, ry * s); const c = Math.cos(rot), q = Math.sin(rot), m = Math.max(rx, ry) + 1;
    this.paint(X - m, Y - m, X + m, Y + m, R, o, (x, y) => {
      const dx = x - X, dy = y - Y, u = (dx * c + dy * q) / rx, v = (-dx * q + dy * c) / ry, r = u * u + v * v; if (r > 1) return null;
      const nx = u * c - v * q, ny = u * q + v * c, z = Math.sqrt(1 - r); return nx * LX + ny * LY + z * LZ;
    }); return this;
  }
  // tapered capsule
  cap(x1, y1, r1, x2, y2, r2, col, o) {
    const R = ramp(col), s = this.sc(), ax = this.X(x1, y1), ay = this.Y(x1, y1), bx = this.X(x2, y2), by = this.Y(x2, y2); r1 *= s; r2 *= s;
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-6, m = Math.max(r1, r2) + 1;
    this.paint(Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.max(ax, bx) + m, Math.max(ay, by) + m, R, o, (x, y) => {
      let t = ((x - ax) * dx + (y - ay) * dy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const r = r1 + (r2 - r1) * t, ex = x - ax - dx * t, ey = y - ay - dy * t, d = ex * ex + ey * ey; if (d > r * r) return null;
      const u = ex / r, v = ey / r; return u * LX + v * LY + Math.sqrt(Math.max(0, 1 - u * u - v * v)) * LZ;
    }); return this;
  }
  // polygon with bevel lighting; o.bev = bevel width, o.g = [gx,gy] extra gradient across the bounding box
  poly(pts, col, o) {
    const R = ramp(col), n = pts.length, P = new Array(n), s = this.sc(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, area = 0;
    for (let i = 0; i < n; i++) { const x = this.X(pts[i][0], pts[i][1]), y = this.Y(pts[i][0], pts[i][1]); P[i] = [x, y]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; } const sg = area > 0 ? 1 : -1;
    const E = P.map((a, i) => { const b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6; return [a[0], a[1], b[0], b[1], dx, dy, l * l, dy / l * sg, -dx / l * sg]; });
    const bev = ((o && o.bev) != null ? o.bev : 2.2) * s, g = o && o.g, w = x1 - x0 || 1, h = y1 - y0 || 1, z0 = (o && o.z) != null ? o.z : 0;
    this.paint(x0, y0, x1, y1, R, o, (x, y) => {
      let ins = false, best = 1e9, nx = 0, ny = 0;
      for (const e of E) {
        if ((e[1] > y) !== (e[3] > y) && x < (e[2] - e[0]) * (y - e[1]) / (e[3] - e[1]) + e[0]) ins = !ins;
        let t = ((x - e[0]) * e[4] + (y - e[1]) * e[5]) / e[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - e[0] - e[4] * t, ey = y - e[1] - e[5] * t, d = ex * ex + ey * ey; if (d < best) { best = d; nx = e[7]; ny = e[8]; }
      }
      if (!ins) return null; const d = Math.sqrt(best); let k = bev > 0 ? 1 - d / bev : 0; k = k < 0 ? 0 : k * 0.85;
      let v = nx * k * LX + ny * k * LY + Math.sqrt(1 - k * k) * LZ * 0.62 + z0; if (g) v += g[0] * ((x - x0) / w - 0.5) + g[1] * ((y - y0) / h - 0.5); return v;
    }); return this;
  }
  rect(x, y, w, h, col, o) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, o); }
  line(x1, y1, x2, y2, c, w) {
    c = typeof c === 'string' ? hex(c) : c; let ax = Math.floor(this.X(x1, y1)), ay = Math.floor(this.Y(x1, y1)); const bx = Math.floor(this.X(x2, y2)), by = Math.floor(this.Y(x2, y2));
    const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1; let e = dx + dy, g = 0;
    while (g++ < 2000) { this.raw(ax, ay, c); if (w > 1) { if (dx > -dy) this.raw(ax, ay + 1, c); else this.raw(ax + 1, ay, c); } if (ax === bx && ay === by) break; const q = 2 * e; if (q >= dy) { e += dy; ax += sx; } if (q <= dx) { e += dx; ay += sy; } } return this;
  }
  path(pts, c, w) { for (let i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, w); return this; }
  // smooth tube through points (tails, tentacles, scarves)
  tube(pts, r0, r1, col, o) {
    const S = spline(pts, (o && o.seg) || 5), n = S.length - 1; for (let i = 0; i < n; i++) { const a = r0 + (r1 - r0) * i / n, b = r0 + (r1 - r0) * (i + 1) / n; this.cap(S[i][0], S[i][1], a, S[i + 1][0], S[i + 1][1], b, col, Object.assign({ noedge: i < n - 1 }, o)); } return this;
  }
  // hand-placed pixel matrix; '.' is transparent
  mat(x, y, rows, pal, fx) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const k = rows[j][i]; if (k !== '.' && k !== ' ') this.px(x + (fx ? rows[j].length - 1 - i : i), y + j, pal[k]); } return this; }
  light(x, y, r, c, k) { this.lights.push([this.X(x, y), this.Y(x, y), r * this.sc(), c, k || 1]); return this; }
  // recolours existing pixels inside a shape region by shifting toward a colour
  tint(fn, c, t) { c = typeof c === 'string' ? hex(c) : c; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const p = y * this.w + x; if (this.c[p]) { const k = fn(x, y); if (k) this.c[p] = mix(this.c[p], c, t * k); } } return this; }
  // coloured soft contour plus optional rim light
  finish(o) {
    o = o || {}; const { w, h, c } = this, ed = o.ink ? hex(o.ink) : hex('#140f26'), src = c.slice(), rim = o.rim ? hex(o.rim) : 0, rk = o.rk || 0.35;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (!src[p]) { if (o.noline) continue; const n = (y + 1 < h && src[p + w]) || (x + 1 < w && src[p + 1]) || (x > 0 && src[p - 1]) || (y > 0 && src[p - w]); if (n) c[p] = mix(n, ed, 0.66); }
      else if (rim && x + 1 < w && y > 0 && (!src[p + 1] || !src[p - w + 1])) c[p] = mix(src[p], rim, rk);
    } return this;
  }
  erase(fn) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (fn(x, y)) this.c[y * this.w + x] = 0; return this; }
  blit(src, dx, dy) { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const v = src.c[y * src.w + x]; if (v) this.raw(x + dx, y + dy, v); } return this; }
}
export function spline(P, seg) {
  if (P.length < 3) return P; const o = [];
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < seg; k++) { const t = k / seg, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } }
  o.push(P[P.length - 1]); return o;
}
// two-bone inverse kinematics; bend = +1/-1 picks the elbow side
export function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6; const m = l1 + l2 - 0.05; if (d > m) { bx = ax + dx / d * m; by = ay + dy / d * m; dx = bx - ax; dy = by - ay; d = m; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); return { jx: ax + dx * a / d - dy * h / d * bend, jy: ay + dy * a / d + dx * h / d * bend, x: bx, y: by };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
export const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
export const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeIn = (t) => Math.pow(clamp01(t), 2.4);
// keyframe track: [[t,v],...]
export function key(t, K) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; }
// stable value noise used as cluster texture
export function noise(seed, sx, sy) { return (x, y) => { let h = Math.imul(Math.floor(x / sx) * 374761393 + Math.floor(y / (sy || sx)) * 668265263 + seed * 1274126177 | 0, 1103515245); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 - 0.5; }; }
