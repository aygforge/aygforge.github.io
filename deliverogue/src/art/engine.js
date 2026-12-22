/*
 * DeliveRogue Art Engine – PixelRenderer / PaletteManager / MaterialLibrary / SpriteAtlasCache
 * ------------------------------------------------------------------------------------------
 * Every visual in the game is sculpted here, at run time, one pixel at a time.
 * No image file, no web font, no external service. A sprite is described as a list of
 * shapes; the rasteriser stores (part id, tone, material) per pixel and a resolve pass
 * turns that into hand-placed looking pixel art:
 *   - palette ramps with hue shifting (cool shadows, warm lights)
 *   - contact shadows and coloured inner lines where one part overlaps another
 *   - 1px tinted outer outline, bounce light on the shaded rim
 *   - material behaviour: matte, cloth, gloss, metal, wood, bread, jelly, sugar, glow...
 */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, round = Math.round, floor = Math.floor;
export const ease = {
  out: (t) => 1 - (1 - t) * (1 - t),
  in: (t) => t * t,
  io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
  back: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2),
  bump: (t) => Math.sin(Math.PI * clamp(t, 0, 1)),
};
/** Stable hash noise. Purely visual: never touches the gameplay RNG streams. */
export function hash(x, y = 0, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647 ^ 0x5bd1e995)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Visual-only seeded RNG (mulberry32). */
export function vrng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const strSeed = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/* ------------------------------ PaletteManager ------------------------------ */
export function hexRGB(h) {
  if (h.length === 4) h = "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  const n = parseInt(h.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const s2l = (c) => ((c /= 255), c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const l2s = (c) => clamp(round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)), 0, 255);
export function rgbLab(r, g, b) {
  r = s2l(r); g = s2l(g); b = s2l(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function labRGB(L, a, b) {
  const l = Math.pow(max(0, L + 0.3963377774 * a + 0.2158037573 * b), 3), m = Math.pow(max(0, L - 0.1055613458 * a - 0.0638541728 * b), 3), s = Math.pow(max(0, L - 0.0894841775 * a - 1.291485548 * b), 3);
  return [l2s(max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)), l2s(max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)), l2s(max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s))];
}
export const pack = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
export const packHex = (h, a = 255) => { const c = hexRGB(h); return pack(c[0], c[1], c[2], a); };
export const rgbHex = (r, g, b) => "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
/** 7 tones: 0 outline, 1 deep shadow, 2 shadow, 3 half shadow, 4 base, 5 light, 6 highlight. */
export function ramp(hex, k = 1) {
  const [r, g, b] = hexRGB(hex), [L, A, B] = rgbLab(r, g, b), out = [];
  const D = [0, -0.27, -0.175, -0.085, 0, 0.07, 0.14];
  for (let t = 0; t < 7; t++) {
    let d = D[t] * k * (0.62 + 0.55 * L), l, a, bb;
    if (t === 0) { l = clamp(0.13 + L * 0.13, 0.13, 0.27); a = A * 0.55 + 0.012; bb = B * 0.5 - 0.022; }
    else if (d <= 0) { const q = -d / 0.27; l = max(0.14, L + d); const c = 1 + 0.12 * q; a = A * c + 0.02 * q; bb = B * c - 0.05 * q; }
    else { const q = d / 0.14; l = min(0.99, L + d); a = A * (1 - 0.22 * q) + 0.004 * q; bb = B * (1 - 0.18 * q) + 0.03 * q * (1 - l * 0.4); }
    const c = labRGB(l, a, bb);
    out.push(pack(c[0], c[1], c[2]));
  }
  return out;
}
export function mix(h1, h2, t) { const a = hexRGB(h1), b = hexRGB(h2); return rgbHex(round(lerp(a[0], b[0], t)), round(lerp(a[1], b[1], t)), round(lerp(a[2], b[2], t))); }
/** Hue-shift/lighten helper working in OKLab. */
export function tint(h, dl = 0, sat = 1) { const c = hexRGB(h), l = rgbLab(...c), o = labRGB(clamp(l[0] + dl, 0, 1), l[1] * sat, l[2] * sat); return rgbHex(...o); }

/* ------------------------------ MaterialLibrary ------------------------------ */
const KIND = {
  m: { gain: 1 }, c: { gain: 0.85, soft: 1 }, g: { gain: 1.12, spec: 0.95 }, x: { gain: 1.75, spec: 0.93, metal: 1, k: 1.12 },
  j: { gain: 0.9, spec: 0.94, jelly: 1 }, b: { gain: 1, tex: "crumb" }, w: { gain: 1, tex: "wood" }, s: { gain: 0.8, tex: "sugar", spec: 0.97 },
  f: { gain: 1.05, tex: "leaf" }, r: { gain: 1, tex: "rough" }, e: { gain: 0.25, glow: 1 }, k: { gain: 0.9, tex: "knit" }, h: { gain: 1.1, tex: "hair" }, l: { gain: 1.05, spec: 0.975 },
};
const MATS = [null], MATIDX = new Map();
/** Material from "#rrggbb/kind". Cached. */
export function mat(spec) {
  if (typeof spec === "number") return spec;
  let i = MATIDX.get(spec);
  if (i) return i;
  const [h, k = "m"] = spec.split("/"), K = KIND[k] || KIND.m;
  MATS.push({ hex: h, kind: k, ramp: ramp(h, K.k || 1), gain: K.gain, spec: K.spec || 0, metal: !!K.metal, jelly: !!K.jelly, glow: !!K.glow, tex: K.tex || null, sp: packHex(mix(h, "#ffffff", 0.78)) });
  i = MATS.length - 1;
  MATIDX.set(spec, i);
  return i;
}
export const material = (i) => MATS[i];
function texture(kind, x, y, t) {
  const ix = floor(x), iy = floor(y);
  switch (kind) {
    case "crumb": { const n = hash(ix, iy, 3); return n < 0.09 ? -1 : n > 0.93 ? 0.9 : 0; }
    case "wood": { const g = hash(iy, floor((ix + hash(iy, 1, 7) * 14) / 9), 5); return g < 0.22 ? -0.8 : g > 0.85 ? 0.6 : 0; }
    case "sugar": { const n = hash(ix, iy, 9); return n > 0.88 ? 0.9 : n < 0.08 ? -0.6 : 0; }
    case "leaf": { const n = hash(ix >> 1, iy >> 1, 11); return n > 0.78 ? 0.8 : n < 0.2 ? -0.7 : 0; }
    case "rough": { const n = hash(ix, iy, 13), m = hash(ix >> 1, iy >> 1, 14); return (n < 0.12 ? -0.8 : n > 0.92 ? 0.7 : 0) + (m < 0.15 ? -0.5 : 0); }
    case "knit": return ((ix + iy) & 1) && (iy & 1) ? -0.55 : 0;
    case "hair": { const n = hash(ix, iy >> 2, 17); return n < 0.25 ? -0.8 : n > 0.82 ? 0.7 : 0; }
  }
  return 0;
}

/* ------------------------------ PixelRenderer ------------------------------ */
const LX = -0.44, LY = -0.62, LZ = 0.65;
const PI = Math.PI;
export class Pix {
  constructor(w, h, ax = w >> 1, ay = h) {
    this.w = w; this.h = h; this.ax = ax; this.ay = ay;
    const n = w * h;
    this.I = new Uint16Array(n); this.T = new Float32Array(n); this.M = new Uint16Array(n); this.C = new Uint32Array(n);
    this.OC = null; this.OA = null;
    this.n = 0; this.nl = [0]; this.m = [1, 0, 0, 1, ax, ay]; this.st = []; this.glows = []; this.noOutline = false; this.ambient = 0;
  }
  push() { this.st.push(this.m.slice()); return this; }
  pop() { this.m = this.st.pop(); return this; }
  tr(x, y) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; return this; }
  rot(a) { const c = cos(a), s = sin(a), [p, q, r, t] = this.m; this.m[0] = p * c + r * s; this.m[1] = q * c + t * s; this.m[2] = r * c - p * s; this.m[3] = t * c - q * s; return this; }
  sc(x, y = x) { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; return this; }
  /** Local coordinates -> buffer coordinates. */
  at(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  get flip() { return this.m[0] * this.m[3] - this.m[1] * this.m[2] < 0 ? -1 : 1; }
  begin(o) { if (o && o.id) return o.id; const id = ++this.n; this.nl[id] = o && o.nl ? 1 : 0; return id; }
  /** Scan a local bounding box; fn(lx,ly) returns false when outside, else sets NX,NY (local normal). */
  scan(x0, y0, x1, y1, matSpec, o, fn) {
    o = o || {};
    const m = this.m, det = m[0] * m[3] - m[1] * m[2];
    if (abs(det) < 1e-6) return 0;
    const ia = m[3] / det, ib = -m[1] / det, ic = -m[2] / det, id = m[0] / det;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (let k = 0; k < 4; k++) {
      const x = k & 1 ? x1 : x0, y = k & 2 ? y1 : y0, X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5];
      if (X < bx0) bx0 = X; if (X > bx1) bx1 = X; if (Y < by0) by0 = Y; if (Y > by1) by1 = Y;
    }
    bx0 = max(0, floor(bx0)); by0 = max(0, floor(by0)); bx1 = min(this.w - 1, Math.ceil(bx1)); by1 = min(this.h - 1, Math.ceil(by1));
    const part = o.on != null ? 0 : this.begin(o), mi = mat(matSpec), mm = MATS[mi], W = this.w, on = o.on, onA = Array.isArray(on), dt = o.t || 0, gr = o.g || 0, keep = o.sh !== 0, hsz = max(1, y1 - y0);
    const sx = Math.hypot(m[0], m[1]) || 1;
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const dx = x + 0.5 - m[4], dy = y + 0.5 - m[5], lx = ia * dx + ic * dy, ly = ib * dx + id * dy;
      N.x = 0; N.y = 0; N.t = 0;
      if (!fn(lx, ly)) continue;
      const i = y * W + x;
      if (on != null) {
        const c = this.I[i];
        if (onA ? !on.includes(c) : c !== on) continue;
        if (keep && !mm.glow) { this.T[i] = this.T[i] + dt + (mm.tex ? texture(mm.tex, lx * sx, ly * sx, 0) : 0); this.M[i] = mi; this.C[i] = 0; continue; }
      }
      let nx = 0, ny = 0;
      const len = Math.hypot(N.x, N.y);
      if (len > 1e-4) { const gx = m[0] * N.x + m[2] * N.y, gy = m[1] * N.x + m[3] * N.y, gl = Math.hypot(gx, gy) || 1, q = min(1, len) / gl; nx = gx * q; ny = gy * q; }
      const nz = Math.sqrt(max(0, 1 - nx * nx - ny * ny));
      let l = nx * LX + ny * LY + nz * LZ, t = 4 + (l - 0.62) * 3.7 * mm.gain;
      if (mm.metal) { if (l > 0.28 && l < 0.46) t -= 0.9; if (l < 0.02) t += 1.3; }
      if (mm.jelly) t += max(0, ny) * 2.1 - 0.15;
      if (mm.tex) t += texture(mm.tex, lx * sx, ly * sx, t);
      if (mm.spec && l > mm.spec) t = 7;
      t += dt + N.t + gr * ((ly - y0) / hsz - 0.5);
      if (o.dith) t += (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * o.dith;
      if (o.a != null && o.a < 1) {
        if (!this.OC) { this.OC = new Uint32Array(W * this.h); this.OA = new Float32Array(W * this.h); }
        this.OC[i] = t >= 6.8 ? mm.sp : mm.ramp[clamp(round(t), 1, 6)]; this.OA[i] = t >= 6.8 ? min(1, o.a + 0.4) : o.a;
        continue;
      }
      this.T[i] = t; this.M[i] = mi; this.C[i] = 0;
      if (this.OA) this.OA[i] = 0;
      if (part) this.I[i] = part;
    }
    return part || (onA ? on[0] : on);
  }
  /** Ellipse / super-ellipse, dome shaded. o.n exponent (2 round .. 5 squarish), o.f flatness 0..1 */
  ell(x, y, rx, ry, ms, o) {
    if (rx <= 0 || ry <= 0) return 0;
    const n = (o && o.n) || 2, f = o && o.f != null ? 1 - o.f : 1, a0 = o && o.top;
    return this.scan(x - rx, y - ry, x + rx, y + ry, ms, o, (lx, ly) => {
      const u = (lx - x) / rx, v = (ly - y) / ry, d = n === 2 ? u * u + v * v : Math.pow(abs(u), n) + Math.pow(abs(v), n);
      if (d > 1) return false;
      if (a0 != null && ly > a0) return false;
      N.x = u * f; N.y = v * f; return true;
    });
  }
  /** Rounded box, centre based. o.r radius, o.bv bevel width, o.cyl 'x'|'y' cylinder shading */
  box(x, y, w, h, ms, o) {
    o = o || {};
    const hw = w / 2, hh = h / 2, r = min(o.r == null ? 1 : o.r, hw, hh), bv = o.bv == null ? 1.6 : o.bv, cyl = o.cyl;
    return this.scan(x - hw, y - hh, x + hw, y + hh, ms, o, (lx, ly) => {
      const ux = lx - x, uy = ly - y, qx = abs(ux) - (hw - r), qy = abs(uy) - (hh - r), d = Math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r;
      if (d > 0) return false;
      if (cyl === "x") { N.x = clamp(ux / hw, -1, 1) * 0.98; if (bv && -d < bv && abs(uy) / hh > abs(ux) / hw) N.y = Math.sign(uy) * 0.4; }
      else if (cyl === "y") { N.y = clamp(uy / hh, -1, 1) * 0.98; }
      else if (bv && -d < bv) {
        const k = (1 + d / bv) * 0.8;
        if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; N.x = Math.sign(ux) * (qx / l) * k; N.y = Math.sign(uy) * (qy / l) * k; }
        else if (qx > qy) N.x = Math.sign(ux) * k; else N.y = Math.sign(uy) * k;
      }
      return true;
    });
  }
  /** Tapered capsule. */
  limb(x0, y0, x1, y1, r0, r1, ms, o) {
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-6, R = max(r0, r1);
    return this.scan(min(x0, x1) - R, min(y0, y1) - R, max(x0, x1) + R, max(y0, y1) + R, ms, o, (lx, ly) => {
      const t = clamp(((lx - x0) * dx + (ly - y0) * dy) / L2, 0, 1), px = lx - x0 - dx * t, py = ly - y0 - dy * t, r = r0 + (r1 - r0) * t, d = Math.hypot(px, py);
      if (d > r) return false;
      N.x = px / r; N.y = py / r; return true;
    });
  }
  /** Quadratic curve tube; r may taper. */
  curve(x0, y0, cx, cy, x1, y1, r0, r1, ms, o) {
    const n = (o && o.seg) || 9, P = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; P.push(a * x0 + b * cx + c * x1, a * y0 + b * cy + c * y1); }
    return this.tube(P, r0, r1, ms, o);
  }
  /** Poly-line tube through points [x,y,...]; radius function optional (o.rf). */
  tube(P, r0, r1, ms, o) {
    const n = P.length / 2 - 1; let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9; const rf = o && o.rf, R = max(r0, r1) * (rf ? 1.6 : 1);
    for (let i = 0; i <= n; i++) { X0 = min(X0, P[i * 2]); X1 = max(X1, P[i * 2]); Y0 = min(Y0, P[i * 2 + 1]); Y1 = max(Y1, P[i * 2 + 1]); }
    return this.scan(X0 - R, Y0 - R, X1 + R, Y1 + R, ms, o, (lx, ly) => {
      let bd = 1e9, bx = 0, by = 0, br = 1, bt = 0;
      for (let i = 0; i < n; i++) {
        const ax = P[i * 2], ay = P[i * 2 + 1], dx = P[i * 2 + 2] - ax, dy = P[i * 2 + 3] - ay, t = clamp(((lx - ax) * dx + (ly - ay) * dy) / (dx * dx + dy * dy || 1e-6), 0, 1);
        const g = (i + t) / n; let r = r0 + (r1 - r0) * g; if (rf) r *= rf(g);
        const px = lx - ax - dx * t, py = ly - ay - dy * t, d = Math.hypot(px, py) / (r || 0.01);
        if (d < bd) { bd = d; bx = px; by = py; br = r; bt = g; }
      }
      if (bd > 1) return false;
      N.x = bx / br; N.y = by / br;
      if (o && o.band) N.t = (bt * o.band) % 1 < 0.3 ? -1 : 0;
      return true;
    });
  }
  /** Polygon. o.puff = inflated width, o.sm = smooth closed spline, o.bv = bevel */
  poly(P, ms, o) {
    o = o || {};
    if (o.sm) P = spline(P, o.sm === true ? 4 : o.sm);
    const n = P.length / 2; let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
    for (let i = 0; i < n; i++) { X0 = min(X0, P[i * 2]); X1 = max(X1, P[i * 2]); Y0 = min(Y0, P[i * 2 + 1]); Y1 = max(Y1, P[i * 2 + 1]); }
    const W = o.puff || o.bv || 0, K = o.puff ? 1 : 0.8;
    return this.scan(X0, Y0, X1, Y1, ms, o, (lx, ly) => {
      let inside = false, bd = 1e9, bx = 0, by = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ax = P[i * 2], ay = P[i * 2 + 1], cx = P[j * 2], cy = P[j * 2 + 1];
        if (ay > ly !== cy > ly && lx < ((cx - ax) * (ly - ay)) / (cy - ay) + ax) inside = !inside;
        if (W) { const dx = cx - ax, dy = cy - ay, t = clamp(((lx - ax) * dx + (ly - ay) * dy) / (dx * dx + dy * dy || 1e-6), 0, 1), px = ax + dx * t - lx, py = ay + dy * t - ly, d = px * px + py * py; if (d < bd) { bd = d; bx = px; by = py; } }
      }
      if (!inside) return false;
      if (W) { const d = Math.sqrt(bd); if (d < W) { const k = ((1 - d / W) * K) / (d || 1); N.x = bx * k; N.y = by * k; } }
      return true;
    });
  }
  /** Ring segment (arc band). */
  arc(x, y, r, th, a0, a1, ms, o) {
    const R = r + th / 2, span = ((a1 - a0) % TAU + TAU) % TAU || TAU;
    return this.scan(x - R, y - R, x + R, y + R, ms, o, (lx, ly) => {
      const dx = lx - x, dy = ly - y, d = Math.hypot(dx, dy), q = (d - r) / (th / 2);
      if (abs(q) > 1) return false;
      if (span < TAU - 1e-3) { const a = ((Math.atan2(dy, dx) - a0) % TAU + TAU) % TAU; if (a > span) return false; }
      N.x = (dx / d) * q * 0.9; N.y = (dy / d) * q * 0.9; return true;
    });
  }
  /** Single buffer pixel (direct colour or material tone), local coordinate. dx/dy are buffer offsets, dx mirrored on flip. */
  px(x, y, col, dx = 0, dy = 0) {
    const [X, Y] = this.at(x, y), ix = floor(X) + dx * this.flip, iy = floor(Y) + dy;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const i = iy * this.w + ix;
    if (!this.I[i]) { this.I[i] = this.n || 1; this.M[i] = mat("#222222"); this.T[i] = 4; }
    this.C[i] = typeof col === "string" ? packHex(col) : col;
    if (this.OA) this.OA[i] = 0;
  }
  /** Pixel matrix stamp centred on local (x,y). '.' transparent; pal maps chars to colours. */
  map(x, y, rows, pal, o) {
    const [X, Y] = this.at(x, y), f = this.flip * (o && o.fx ? -1 : 1), w = rows[0].length, ox = round(X - w / 2), oy = round(Y - rows.length / 2);
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < w; c++) {
      const ch = rows[r][f < 0 ? w - 1 - c : c];
      if (ch === "." || ch === " ") continue;
      const px = ox + c, py = oy + r;
      if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue;
      const i = py * this.w + px;
      if (o && o.in && !this.I[i]) continue;
      if (!this.I[i]) { this.I[i] = this.n || 1; this.M[i] = mat("#222222"); this.T[i] = 4; }
      const c0 = pal[ch]; this.C[i] = typeof c0 === "string" ? packHex(c0) : c0;
      if (this.OA) this.OA[i] = 0;
    }
  }
  /** Pixel-perfect 1px line. */
  line(x0, y0, x1, y1, col, o) {
    const a = this.at(x0, y0), b = this.at(x1, y1); let X = floor(a[0]), Y = floor(a[1]); const X1 = floor(b[0]), Y1 = floor(b[1]), dx = abs(X1 - X), dy = -abs(Y1 - Y), sx = X < X1 ? 1 : -1, sy = Y < Y1 ? 1 : -1; let e = dx + dy;
    const c = typeof col === "string" ? packHex(col) : col, id = this.begin(o);
    for (let g = 0; g < 400; g++) {
      if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) { const i = Y * this.w + X; if (!(o && o.on != null && this.I[i] !== o.on)) { if (!this.I[i]) { this.I[i] = id; this.M[i] = mat("#222222"); this.T[i] = 4; } this.C[i] = c; if (this.OA) this.OA[i] = 0; } }
      if (X === X1 && Y === Y1) break;
      const e2 = 2 * e; if (e2 >= dy) { e += dy; X += sx; } if (e2 <= dx) { e += dx; Y += sy; }
    }
  }
  /** Register an additive light that the LightingSystem draws with this sprite. */
  glow(x, y, r, col, s = 0.5) { const a = this.at(x, y); this.glows.push([a[0] - this.ax, a[1] - this.ay, r, col, s]); return this; }
  erase(fn) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (fn(x - this.ax, y - this.ay)) { const i = y * this.w + x; this.I[i] = 0; this.C[i] = 0; if (this.OA) this.OA[i] = 0; } }

  /** Resolve buffers to RGBA pixels. */
  pixels() {
    const { w, h, I, T, M, C, nl } = this, out = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, a = I[i]; let c = 0;
      if (a) {
        if (C[i]) c = C[i];
        else {
          const m = MATS[M[i]]; let t = T[i];
          const up = y > 0 ? I[i - w] : 0, lf = x > 0 ? I[i - 1] : 0, rt = x < w - 1 ? I[i + 1] : 0, dn = y < h - 1 ? I[i + w] : 0;
          if (m.glow) c = t >= 5.2 ? m.sp : m.ramp[clamp(round(t), 3, 6)];
          else {
            let ln = 0;
            if (up > a && !nl[up]) ln = 1.9; else if (lf > a && !nl[lf]) ln = 1.7; else if (rt > a && !nl[rt]) ln = 1.4; else if (dn > a && !nl[dn]) ln = 1.2;
            if (ln) t = min(t, 5) - ln;
            else if (y > 1 && I[i - 2 * w] > a && !nl[I[i - 2 * w]]) t -= 0.9;
            else if (!rt && t < 3.2 && t > 0) t += 0.7;
            t += this.ambient;
            c = t >= 6.8 ? m.sp : m.ramp[clamp(round(t), 1, 6)];
          }
        }
      } else if (!this.noOutline) {
        let j = -1;
        if (y < h - 1 && I[i + w]) j = i + w; else if (x < w - 1 && I[i + 1]) j = i + 1; else if (x > 0 && I[i - 1]) j = i - 1; else if (y > 0 && I[i - w]) j = i - w;
        if (j >= 0) { const m = MATS[M[j]]; c = m.glow ? m.ramp[2] : m.ramp[0]; }
      }
      const oa = this.OA ? this.OA[i] : 0;
      if (oa > 0) {
        const o = this.OC[i];
        if (c) c = pack(round(lerp(c & 255, o & 255, oa)), round(lerp((c >> 8) & 255, (o >> 8) & 255, oa)), round(lerp((c >> 16) & 255, (o >> 16) & 255, oa)));
        else c = pack(o & 255, (o >> 8) & 255, (o >> 16) & 255, round(oa * 255));
      }
      out[i] = c;
    }
    return out;
  }
  /** Finish: optional post effect on raw pixels, trim, upload to a canvas. */
  sprite(post) { let px = this.pixels(); if (post) px = post(px, this.w, this.h, this) || px; return makeSprite(px, this.w, this.h, this.ax, this.ay, this.glows); }
}
const N = { x: 0, y: 0, t: 0 };
/** Lets custom scan callbacks publish their normal. */
export const setN = (x, y, t = 0) => { N.x = x; N.y = y; N.t = t; return true; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export function spline(P, seg = 4) {
  const n = P.length / 2, o = [];
  for (let i = 0; i < n; i++) {
    const g = (k) => [P[((i + k + n) % n) * 2], P[((i + k + n) % n) * 2 + 1]], a = g(-1), b = g(0), c = g(1), d = g(2);
    for (let s = 0; s < seg; s++) { const t = s / seg, t2 = t * t, t3 = t2 * t; for (let q = 0; q < 2; q++) o.push(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)); }
  }
  return o;
}
export function canvas(w, h) { const c = document.createElement("canvas"); c.width = max(1, w); c.height = max(1, h); return c; }
export function putPixels(px, w, h) { const c = canvas(w, h), g = c.getContext("2d"), d = g.createImageData(w, h); new Uint32Array(d.data.buffer).set(px); g.putImageData(d, 0, 0); return c; }
export function makeSprite(px, w, h, ax, ay, glows) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[y * w + x] >>> 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const headless = typeof document === "undefined";
  if (x1 < 0) { if (headless) return { raw: new Uint32Array(1), w: 1, h: 1, ax: 0, ay: 0, glows: [] }; const e = canvas(1, 1); return { img: e, flash: e, tinted: () => e, w: 1, h: 1, ax: 0, ay: 0, glows: [], px: 1 }; }
  const W = x1 - x0 + 1, H = y1 - y0 + 1, o = new Uint32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o[y * W + x] = px[(y + y0) * w + x + x0];
  if (headless) return { raw: o, w: W, h: H, ax: ax - x0, ay: ay - y0, glows: glows || [] };
  return new Sprite(o, W, H, ax - x0, ay - y0, glows || []);
}
export class Sprite {
  constructor(px, w, h, ax, ay, glows) { this.img = putPixels(px, w, h); this.w = w; this.h = h; this.ax = ax; this.ay = ay; this.glows = glows; this._f = null; this._s = null; }
  /** Hit-flash version: bright, but keeps the drawing readable. */
  get flash() { return this._f || (this._f = tintCanvas(this.img, "#ffffff", 0.72)); }
  tinted(col, a) { const k = col + a; if (!this._t) this._t = {}; return this._t[k] || (this._t[k] = tintCanvas(this.img, col, a)); }
  get px() { return this.w * this.h * (this._f ? 2 : 1); }
}
export function tintCanvas(img, col, a) { const c = canvas(img.width, img.height), g = c.getContext("2d"); g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }

/* ------------------------------ SpriteAtlasCache ------------------------------ */
export class SpriteCache {
  constructor(limitPx = 9e6) { this.m = new Map(); this.px = 0; this.limit = limitPx; this.made = 0; this.ms = 0; }
  get(key, gen) {
    let e = this.m.get(key);
    if (e) { e.t = ++this.clock; return e.s; }
    const t0 = performance.now(), s = gen(); this.ms += performance.now() - t0; this.made++;
    this.m.set(key, { s, t: ++this.clock }); this.px += s.w * s.h;
    if (this.px > this.limit) this.trim(this.limit * 0.7);
    return s;
  }
  has(k) { return this.m.has(k); }
  peek(k) { const e = this.m.get(k); if (!e) return null; e.t = ++this.clock; return e.s; }
  put(key, s) { if (this.m.has(key)) return; this.m.set(key, { s, t: ++this.clock }); this.px += s.w * s.h; this.made++; if (this.px > this.limit) this.trim(this.limit * 0.7); }
  trim(target = 0, keep) {
    const L = [...this.m.entries()].sort((a, b) => a[1].t - b[1].t);
    for (const [k, e] of L) { if (this.px <= target) break; if (keep && keep(k)) continue; this.m.delete(k); this.px -= e.s.w * e.s.h; }
  }
  report() { return { sprites: this.m.size, made: this.made, px: this.px, mb: +((this.px * 4) / 1048576).toFixed(2), ms: +this.ms.toFixed(1) }; }
}
SpriteCache.prototype.clock = 0;
/** Main cache for all in-game sprites, separate one for UI art. */
export const cache = new SpriteCache(10e6);
export const uiCache = new SpriteCache(6e6);
/** Integer-scaled copy of a sprite as a data URL for DOM use. */
const URLS = new Map();
export function spriteURL(s, scale = 1, key) {
  if (key && URLS.has(key)) return URLS.get(key);
  let c = s.img;
  if (scale !== 1) { c = canvas(s.w * scale, s.h * scale); const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(s.img, 0, 0, c.width, c.height); }
  const u = c.toDataURL("image/png"); if (key) URLS.set(key, u); return u;
}
/** Draw sprite with its anchor at x,y (already mirrored variants are separate sprites). */
export function blit(ctx, s, x, y, flash) { ctx.drawImage(flash ? s.flash : s.img, round(x) - s.ax, round(y) - s.ay); }
