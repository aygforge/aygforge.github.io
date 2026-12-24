// Software mini-3D -> pixel sprite rasteriser. Parallelogram and triangle faces, z-buffer, material ramps, selective outline.
// World units are tiles. Screen: X = (x - y) * TW / 2, Y = (x + y) * TW / 4 - z * ZK * TW.
export const ZK = 0.6124;
const SUN = [-0.62, 0.32, 0.72];
export const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const pack = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(v => Math.max(0, Math.min(255, Math.round(v))));
export const mixHex = (a, b, t) => '#' + mix(hex(a), hex(b), t).map(v => v.toString(16).padStart(2, '0')).join('');
const rc = new Map();
export function ramp(h) { // 7 steps, cool shadows and warm highlights around the base (step 4)
  if (rc.has(h)) return rc.get(h); const c = hex(h), D = [22, 26, 54], L = [255, 244, 214];
  const r = [mix(c, D, 0.72), mix(c, D, 0.54), mix(c, D, 0.36), mix(c, D, 0.17), c, mix(c, L, 0.2), mix(c, L, 0.42)].map(q => pack(...q)); r.hex = h; rc.set(h, r); return r;
}
export const glow = (r, k = 1) => { const q = r.slice(); q.glow = k; q.hex = r.hex; return q; }; // same colours, but part of the night light layer
export const flat = h => { const k = 'f' + h; if (!rc.has(k)) { const p = pack(...hex(h)), r = [p, p, p, p, p, p, p]; r.hex = h; rc.set(k, r); } return rc.get(k); };
export function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export class Model {
  constructor() { this.f = []; this.sh = []; }
  // face: origin p, edge vectors u, v (3D); tex(a, b, ua, vb) may return a ramp, a shade offset (number) or -1 to skip the pixel
  quad(p, u, v, mat, tex, tri, bias = 0) { this.f.push({ p, u, v, mat, tex, tri, bias }); return this; }
  box(x0, y0, z0, x1, y1, z1, mat, o = {}) { // o: top/xp/yp/xn/yn material or {m, t}
    const g = (k, d) => { const q = o[k]; if (q === null) return null; if (!q) return [d, o.t]; return Array.isArray(q) ? (q.length === 7 ? [q, o.t] : q) : [d, q]; };
    const L = x1 - x0, W = y1 - y0, H = z1 - z0; let q;
    if ((q = g('top', mat))) this.quad([x0, y0, z1], [L, 0, 0], [0, W, 0], q[0], q[1]); if ((q = g('yp', mat))) this.quad([x0, y1, z1], [L, 0, 0], [0, 0, -H], q[0], q[1]); if ((q = g(o.yn === undefined && o.yp ? 'yp' : 'yn', mat))) this.quad([x1, y0, z1], [-L, 0, 0], [0, 0, -H], q[0], q[1]);
    if ((q = g('xp', mat))) this.quad([x1, y1, z1], [0, -W, 0], [0, 0, -H], q[0], q[1]); if ((q = g('xn', mat))) this.quad([x0, y0, z1], [0, W, 0], [0, 0, -H], q[0], q[1]); return this;
  }
  gable(x0, y0, z0, x1, y1, h, roof, wall, along = 'x', ov = 0.02, tex) { // ridge along x or y
    if (along === 'x') { const m = (y0 + y1) / 2, a = y0 - ov, b = y1 + ov, X0 = x0 - ov, X1 = x1 + ov, d = h * ov / (m - y0); this.quad([X0, m, z0 + h], [X1 - X0, 0, 0], [0, b - m, -h - d], roof, tex); this.quad([X1, m, z0 + h], [X0 - X1, 0, 0], [0, a - m, -h - d], roof, tex); this.tri([x1, y1, z0], [x1, y0, z0], [x1, m, z0 + h], wall); this.tri([x0, y0, z0], [x0, y1, z0], [x0, m, z0 + h], wall); }
    else { const m = (x0 + x1) / 2, a = x0 - ov, b = x1 + ov, Y0 = y0 - ov, Y1 = y1 + ov, d = h * ov / (m - x0); this.quad([m, Y1, z0 + h], [0, Y0 - Y1, 0], [b - m, 0, -h - d], roof, tex); this.quad([m, Y0, z0 + h], [0, Y1 - Y0, 0], [a - m, 0, -h - d], roof, tex); this.tri([x0, y1, z0], [x1, y1, z0], [m, y1, z0 + h], wall); this.tri([x1, y0, z0], [x0, y0, z0], [m, y0, z0 + h], wall); } return this;
  }
  hip(x0, y0, z0, x1, y1, h, roof, ov = 0.02) { x0 -= ov; y0 -= ov; x1 += ov; y1 += ov; const L = x1 - x0, W = y1 - y0, k = Math.min(L, W) / 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, a = L >= W ? [x0 + k, my, z0 + h] : [mx, y0 + k, z0 + h], b = L >= W ? [x1 - k, my, z0 + h] : [mx, y1 - k, z0 + h], A = [x0, y0, z0], B = [x1, y0, z0], C = [x1, y1, z0], D = [x0, y1, z0]; const F = (...P) => { for (let i = 2; i < P.length; i++) this.tri(P[0], P[i - 1], P[i], roof); }; if (L >= W) { F(D, C, b, a); F(B, A, a, b); F(C, B, b); F(A, D, a); } else { F(C, B, a, b); F(A, D, b, a); F(D, C, b); F(B, A, a); } return this; }
  tri(a, b, c, mat, tex) { return this.quad(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]], mat, tex, true); }
  cyl(x, y, z0, z1, r, mat, o = {}) { const n = o.n || 10, top = o.top || mat, r1 = o.r1 === undefined ? r : o.r1; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); const p = [x + cb * r1, y + sb * r1, z1], q = [x + ca * r1, y + sa * r1, z1]; if (Math.abs(r1 - r) < 1e-6) this.quad(p, [q[0] - p[0], q[1] - p[1], 0], [0, 0, z0 - z1], mat, o.t); else { const P = [x + cb * r, y + sb * r, z0], Q = [x + ca * r, y + sa * r, z0], L = Math.hypot(...[0, 1, 2].map(k => P[k] - p[k])), t = o.t && ((a, b, lu, lv) => o.t(a, b, lu, L)); if (r1 > 1e-3) this.tri(p, q, P, mat, t); this.tri(Q, P, q, mat, t && ((a, b, lu, lv) => o.t(a, L - b, lu, L))); } if (r1 > 0.004 && !o.open) this.tri([x, y, z1], q, p, top); } return this; }
  dome(x, y, z, r, mat, k = 1) { let p = [r, 0]; for (let i = 1; i <= 4; i++) { const a = i / 4 * 1.5708, q = [Math.cos(a) * r, Math.sin(a) * r * k]; this.cyl(x, y, z + p[1], z + q[1], p[0], mat, { r1: q[0], open: i < 4 }); p = q; } return this; }
  tube(x0, x1, y, z, r, mat, o = {}) { const n = o.n || 10; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; this.quad([x0, y + Math.cos(b) * r, z + Math.sin(b) * r], [x1 - x0, 0, 0], [0, (Math.cos(a) - Math.cos(b)) * r, (Math.sin(a) - Math.sin(b)) * r], mat, o.t); this.tri([x1, y, z], [x1, y + Math.cos(a) * r, z + Math.sin(a) * r], [x1, y + Math.cos(b) * r, z + Math.sin(b) * r], o.cap || mat); this.tri([x0, y, z], [x0, y + Math.cos(b) * r, z + Math.sin(b) * r], [x0, y + Math.cos(a) * r, z + Math.sin(a) * r], o.cap || mat); } return this; }
  shadow(x0, y0, x1, y1, h, z = 0) { this.sh.push([x0, y0, x1, y1, h, z]); return this; }
  add(m, dx = 0, dy = 0, dz = 0) { for (const f of m.f) this.f.push({ ...f, p: [f.p[0] + dx, f.p[1] + dy, f.p[2] + dz] }); for (const s of m.sh) this.sh.push([s[0] + dx, s[1] + dy, s[2] + dx, s[3] + dy, s[4], s[5] + dz]); return this; }
}
const ONE = [1, 1, 1];
export function render(m, TW, yaw = 0, o = {}) { // -> {c, ox, oy, w, h}; (ox, oy) is the pixel of the model origin
  const cs = Math.cos(yaw), sn = Math.sin(yaw), H = TW / 2, V = TW / 4, Z = ZK * TW, R = o.swap ? p => [p[1], p[0], p[2]] : p => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs, p[2]], sc = o.scale || ONE;
  const F = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const pr = q => [(q[0] - q[1]) * H, (q[0] + q[1]) * V - q[2] * Z];
  const ext = q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); };
  for (const f of m.f) {
    const s3 = q => [q[0] * sc[0], q[1] * sc[1], q[2] * sc[2]], p = R(s3(f.p)), u = R(s3(f.u)), v = R(s3(f.v)); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(k => k / l);
    const vis = n[0] + n[1] + n[2] * 0.8165; if (Math.abs(vis) < 1e-4) continue; if (vis < 0) n = n.map(k => -k); // winding is free, the z-buffer hides far faces
    const P = pr(p), U = pr(u), W = pr(v), det = U[0] * W[1] - U[1] * W[0]; if (Math.abs(det) < 1e-6) continue; const li = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]);
    F.push({ P, U, W, det, p, u, v, n, lit: 1.55 + 3.6 * li, f }); ext(P); ext([P[0] + U[0], P[1] + U[1]]); ext([P[0] + W[0], P[1] + W[1]]); if (!f.tri) ext([P[0] + U[0] + W[0], P[1] + U[1] + W[1]]);
  }
  const SH = []; if (!o.noShadow) for (const [a, b, c, d, h, z] of m.sh) { const k = Math.min(h, 0.9) * 0.62, off = [0.75 * k * sc[2], -0.3 * k * sc[2]], q = [[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => R([x * sc[0], y * sc[1], z * sc[2]])); for (const e of [q, q.map(w => [w[0] + off[0], w[1] + off[1], w[2]])]) SH.push(e.map(pr)); SH.push(hull([...q.map(pr), ...q.map(w => pr([w[0] + off[0], w[1] + off[1], w[2]]))])); }
  for (const s of SH) s.forEach(ext);
  if (x0 > x1) { x0 = y0 = 0; x1 = y1 = 1; }
  const ox = Math.ceil(-x0) + 2, oy = Math.ceil(-y0) + 2, w = Math.ceil(x1) + ox + 3, h = Math.ceil(y1) + oy + 3, c = mkCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), px = new Uint32Array(im.data.buffer), zb = new Float32Array(w * h).fill(-1e9), idb = new Int16Array(w * h).fill(-1), gb = new Uint8Array(w * h); let lit = 0;
  F.forEach((q, fi) => {
    const { P, U, W, det, p, u, v, f } = q, bx0 = Math.max(0, Math.floor(ox + P[0] + Math.min(0, U[0], W[0], f.tri ? 0 : U[0] + W[0]) - 0.5)), bx1 = Math.min(w - 1, Math.ceil(ox + P[0] + Math.max(0, U[0], W[0], f.tri ? 0 : U[0] + W[0]))), by0 = Math.max(0, Math.floor(oy + P[1] + Math.min(0, U[1], W[1], f.tri ? 0 : U[1] + W[1]) - 0.5)), by1 = Math.min(h - 1, Math.ceil(oy + P[1] + Math.max(0, U[1], W[1], f.tri ? 0 : U[1] + W[1])));
    const dz0 = p[0] + p[1] + p[2] * 0.8165, dzu = u[0] + u[1] + u[2] * 0.8165, dzv = v[0] + v[1] + v[2] * 0.8165, lu = Math.hypot(f.u[0], f.u[1], f.u[2]), lv = Math.hypot(f.v[0], f.v[1], f.v[2]), tx = typeof f.tex === 'function' ? f.tex : null, e = 1e-4;
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const X = x + 0.5 - ox - P[0], Y = y + 0.5 - oy - P[1], a = (X * W[1] - Y * W[0]) / det, b = (U[0] * Y - U[1] * X) / det; if (a < -e || b < -e || (f.tri ? a + b > 1 + e : a > 1 + e || b > 1 + e)) continue;
      const d = dz0 + dzu * a + dzv * b + f.bias, i = y * w + x; if (d <= zb[i]) continue; let mat = f.mat, s = q.lit; if (tx) { const r = tx(a * lu, b * lv, lu, lv); if (r === -1) continue; if (typeof r === 'number') s += r; else if (r) mat = r; } if (!mat) continue;
      zb[i] = d; idb[i] = fi; px[i] = mat[Math.max(0, Math.min(6, Math.round(s)))]; gb[i] = mat.glow || 0;
    }
  });
  if (!o.noLine) { // darker rim where the silhouette or a depth step falls away from the sun
    const src = px.slice(), dk = (c, k) => pack((c & 255) * k | 0, (c >> 8 & 255) * k | 0, (c >> 16 & 255) * k | 0); const D = o.edge || 0.16;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (idb[i] < 0) continue; const r = x < w - 1 ? i + 1 : i, b = y < h - 1 ? i + w : i, l = x ? i - 1 : i, t = y ? i - w : i; if (idb[r] < 0 || idb[b] < 0) px[i] = dk(src[i], 0.62); else if (zb[t] > zb[i] + D || zb[l] > zb[i] + D || zb[r] > zb[i] + D) px[i] = dk(src[i], 0.74); else if (idb[l] < 0 || idb[t] < 0) px[i] = dk(src[i], 0.86); }
  }
  if (SH.length) { const s = new Uint8Array(w * h); for (const poly of SH) fillPoly(s, w, h, poly.map(([x, y]) => [x + ox, y + oy])); const col = pack(18, 26, 48, 84); for (let i = 0; i < s.length; i++) if (s[i] && !px[i]) px[i] = col; }
  g.putImageData(im, 0, 0); let glow = null; for (let i = 0; i < gb.length; i++) if (gb[i]) lit++; if (lit && o.glow) { glow = mkCanvas(w, h); const q = glow.getContext('2d'), m2 = q.createImageData(w, h), a = new Uint32Array(m2.data.buffer); for (let i = 0; i < gb.length; i++) if (gb[i]) a[i] = gb[i] === 2 ? pack(255, 236, 170, 255) : gb[i] === 3 ? pack(255, 96, 72, 255) : hash2(i % w, i / w | 0) ? pack(255, 205, 110, 235) : pack(120, 150, 190, 90); q.putImageData(m2, 0, 0); } return { c, ox, oy, w, h, glow };
}
const hash2 = (x, y) => ((x >> 1) * 73 ^ (y >> 1) * 151) % 5 < 3;
function hull(P) { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = []; for (const D of [P, P.slice().reverse()]) { const s = h.length; for (const p of D) { while (h.length >= s + 2 && X(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); } return h; }
export function fillPoly(s, w, h, P) { let a = 1e9, b = -1e9; for (const p of P) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } for (let y = Math.max(0, Math.floor(a)); y <= Math.min(h - 1, b); y++) { const X = [], Y = y + 0.5; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const p = P[i], q = P[j]; if (p[1] > Y !== q[1] > Y) X.push(p[0] + (Y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } X.sort((m, n) => m - n); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.max(0, Math.round(X[k])); x < Math.min(w, Math.round(X[k + 1])); x++) s[y * w + x] = 1; } }
