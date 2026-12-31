// Pixel rasteriser. Shapes are described with path strings and end up as whole palette pixels:
// no anti-aliasing, no blended edges, the same result in every browser and in node.
import { INK, U32, tone, snap, blend, EDGE, BAYER, RAMP_OF, RAMP } from './pal.js';

// ---------- path strings -> polylines ----------
let pc = new Map(), pold = new Map();
export function parse(d) { // cached in two generations, so one-off shapes fall out again
  let p = pc.get(d); if (p) return p; p = pold.get(d) || flatten(d); if (pc.size >= 3000) { pold = pc; pc = new Map(); } pc.set(d, p); return p;
}
const NUM = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi, CMD = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;
function arcNums(s) { // flags of an arc may be written without separators
  const o = []; let i = 0, k = 0; const re = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/iy; while (i < s.length) { if (/[\s,]/.test(s[i])) { i++; continue; } if (k % 7 === 3 || k % 7 === 4) { o.push(+s[i]); i++; k++; continue; } re.lastIndex = i; const m = re.exec(s); if (!m) break; o.push(+m[0]); i = re.lastIndex; k++; } return o;
}
function flatten(d) {
  const out = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, last = ''; const pt = (a, b) => { x = a; y = b; cur.p.push(a, b); };
  const cubic = (x1, y1, x2, y2, x3, y3) => { const x0 = x, y0 = y, n = Math.max(3, Math.min(14, Math.ceil((Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2)) / 5))); for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t; pt(a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3); } };
  const arc = (rx, ry, rot, la, sw, x2, y2) => { const x1 = x, y1 = y; if (!rx || !ry || (x1 === x2 && y1 === y2)) { pt(x2, y2); return; } const f = rot * Math.PI / 180, cs = Math.cos(f), sn = Math.sin(f), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = cs * dx + sn * dy, yp = -sn * dx + cs * dy; rx = Math.abs(rx); ry = Math.abs(ry); const lm = xp * xp / (rx * rx) + yp * yp / (ry * ry); if (lm > 1) { rx *= Math.sqrt(lm); ry *= Math.sqrt(lm); } const q = Math.max(0, (rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp) / (rx * rx * yp * yp + ry * ry * xp * xp)), k = (la === sw ? -1 : 1) * Math.sqrt(q), cxp = k * rx * yp / ry, cyp = -k * ry * xp / rx, cx = cs * cxp - sn * cyp + (x1 + x2) / 2, cy = sn * cxp + cs * cyp + (y1 + y2) / 2; const a1 = Math.atan2((yp - cyp) / ry, (xp - cxp) / rx); let da = Math.atan2((-yp - cyp) / ry, (-xp - cxp) / rx) - a1; if (sw && da < 0) da += Math.PI * 2; if (!sw && da > 0) da -= Math.PI * 2; const n = Math.max(3, Math.min(28, Math.ceil(Math.abs(da) * Math.max(3, Math.sqrt(Math.max(rx, ry)) * 1.7)))); for (let i = 1; i <= n; i++) { const a = a1 + da * i / n, ca = Math.cos(a) * rx, sa = Math.sin(a) * ry; pt(cs * ca - sn * sa + cx, sn * ca + cs * sa + cy); } };
  for (const [, c, s] of d.matchAll(CMD)) {
    const r = c >= 'a', C = c.toUpperCase(), v = C === 'A' ? arcNums(s) : (s.match(NUM) || []).map(Number); let i = 0;
    if (C === 'Z') { if (cur) { cur.z = true; x = sx; y = sy; cur = null; } last = 'Z'; continue; }
    if (C === 'M') { x = (r ? x : 0) + v[0]; y = (r ? y : 0) + v[1]; sx = x; sy = y; cur = { p: [x, y], z: false }; out.push(cur); i = 2; }
    if (!cur) { cur = { p: [x, y], z: false }; out.push(cur); sx = x; sy = y; }
    while (i < v.length) {
      const ox = r ? x : 0, oy = r ? y : 0;
      switch (C) {
        case 'M': case 'L': pt(ox + v[i], oy + v[i + 1]); i += 2; break; case 'H': pt(ox + v[i++], y); break; case 'V': pt(x, oy + v[i++]); break;
        case 'C': { const a = [ox + v[i], oy + v[i + 1], ox + v[i + 2], oy + v[i + 3], ox + v[i + 4], oy + v[i + 5]]; px = a[2]; py = a[3]; cubic(...a); i += 6; break; }
        case 'S': { const a1 = 'CS'.includes(last) && last ? 2 * x - px : x, b1 = 'CS'.includes(last) && last ? 2 * y - py : y, a = [ox + v[i], oy + v[i + 1], ox + v[i + 2], oy + v[i + 3]]; px = a[0]; py = a[1]; cubic(a1, b1, ...a); i += 4; break; }
        case 'Q': case 'T': { let qx, qy; if (C === 'Q') { qx = ox + v[i]; qy = oy + v[i + 1]; i += 2; } else { qx = 'QT'.includes(last) && last ? 2 * x - px : x; qy = 'QT'.includes(last) && last ? 2 * y - py : y; } const ex = ox + v[i], ey = oy + v[i + 1]; i += 2; px = qx; py = qy; cubic(x + (qx - x) * 2 / 3, y + (qy - y) * 2 / 3, ex + (qx - ex) * 2 / 3, ey + (qy - ey) * 2 / 3, ex, ey); break; }
        case 'A': arc(v[i], v[i + 1], v[i + 2], v[i + 3], v[i + 4], ox + v[i + 5], oy + v[i + 6]); i += 7; break;
      }
      last = C;
    }
  }
  return out;
}

// ---------- scratch for one mask ----------
const SUB = 5; let acc = new Float32Array(0), M = { x: 0, y: 0, w: 0, h: 0, n: 0, a: new Uint8Array(0) }; // the last mask: a=1 inside
const xs = [], ds = [];
function room(n) { if (acc.length < n) { acc = new Float32Array(n * 2); M.a = new Uint8Array(n * 2); } }

export class Pix {
  constructor(w, h) { this.w = Math.max(1, Math.ceil(w)); this.h = Math.max(1, Math.ceil(h)); this.p = new Uint8Array(this.w * this.h); this.keep = new Uint8Array(this.w * this.h); this.m = [1, 0, 0, 1, 0, 0]; this.ga = 1; this.st = []; this.cp = null; this.quiet = 0; }
  save() { this.st.push([this.m, this.ga, this.cp]); this.m = this.m.slice(); return this; }
  restore() { const s = this.st.pop(); if (s) [this.m, this.ga, this.cp] = s; return this; }
  translate(x, y) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; return this; }
  rotate(r) { const [a, b, c, d] = this.m, s = Math.sin(r), k = Math.cos(r), m = this.m; m[0] = a * k + c * s; m[1] = b * k + d * s; m[2] = c * k - a * s; m[3] = d * k - b * s; return this; }
  scale(x, y = x) { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; return this; }
  get globalAlpha() { return this.ga; } set globalAlpha(v) { this.ga = v; }
  get k() { const m = this.m; return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); } // pixels per unit
  at(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.p[y * this.w + x]; }
  set(x, y, c, keep) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (this.cp && !this.cp[i]) return; this.p[i] = c; if (keep) this.keep[i] = 1; }
  keepAt(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.keep[y * this.w + x]; }
  // shape -> mask. Returns the number of pixels inside
  mask(d, o = {}) { return this.scan(this.place(parse(d)), o.eo, o.thr); }
  place(S) { const [a, b, c, e, tx, ty] = this.m, L = []; for (const s of S) { const p = s.p, q = new Float32Array(p.length); for (let i = 0; i < p.length; i += 2) { q[i] = a * p[i] + c * p[i + 1] + tx; q[i + 1] = b * p[i] + e * p[i + 1] + ty; } L.push(q); } return L; }
  scan(L, eo, thr = 0.5) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of L) for (let i = 0; i < q.length; i += 2) { if (q[i] < x0) x0 = q[i]; if (q[i] > x1) x1 = q[i]; if (q[i + 1] < y0) y0 = q[i + 1]; if (q[i + 1] > y1) y1 = q[i + 1]; }
    M.n = 0; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(this.w, Math.ceil(x1)); y1 = Math.min(this.h, Math.ceil(y1)); const w = x1 - x0, h = y1 - y0; M.x = x0; M.y = y0; M.w = Math.max(0, w); M.h = Math.max(0, h); if (w <= 0 || h <= 0) { M.w = M.h = 0; return 0; }
    room(w * h); acc.fill(0, 0, w * h);
    for (let sy = 0; sy < h * SUB; sy++) {
      const Y = y0 + (sy + 0.5) / SUB; let n = 0;
      for (const q of L) { const N = q.length; let ax = q[N - 2], ay = q[N - 1]; for (let i = 0; i < N; i += 2) { const bx = q[i], by = q[i + 1]; if ((ay <= Y) !== (by <= Y)) { const X = ax + (Y - ay) / (by - ay) * (bx - ax), dir = by > ay ? 1 : -1; let j = n++; while (j > 0 && xs[j - 1] > X) { xs[j] = xs[j - 1]; ds[j] = ds[j - 1]; j--; } xs[j] = X; ds[j] = dir; } ax = bx; ay = by; } }
      let wn = 0; const row = (sy / SUB | 0) * w; for (let i = 0; i < n - 1; i++) { wn += eo ? 1 : ds[i]; if (eo ? !(wn & 1) : !wn) continue; let a = Math.max(0, xs[i] - x0), b = Math.min(w, xs[i + 1] - x0); if (b <= a) continue; const ia = a | 0, ib = b | 0; if (ia === ib) acc[row + ia] += b - a; else { acc[row + ia] += ia + 1 - a; for (let k = ia + 1; k < ib; k++) acc[row + k] += 1; if (ib < w) acc[row + ib] += b - ib; } }
    }
    const t = thr * SUB, A = M.a, W = this.w; let c = 0; for (let i = 0, y = y0; y < y1; y++) for (let x = x0; x < x1; x++, i++) { const on = acc[i] >= t && (!this.cp || this.cp[y * W + x]) ? 1 : 0; A[i] = on; c += on; }
    if (!c && !this.cp) { const x = Math.floor(cx), y = Math.floor(cy); if (x >= x0 && y >= y0 && x < x1 && y < y1) { A[(y - y0) * w + x - x0] = 1; c = 1; } } // a detail never vanishes
    return (M.n = c);
  }
  // stroke -> mask: thin strokes become clean one-pixel lines, thick ones real shapes
  strokeMask(d, w, cap = 'round') {
    const S = parse(d), W = w * this.k, L = this.place(S); if (W < 1.35) return this.hair(L, S);
    const r = W / 2, T = []; L.forEach((q, si) => { const n = q.length / 2, z = S[si].z, seg = z ? n : n - 1; for (let i = 0; i < seg; i++) { const j = (i + 1) % n, ax = q[i * 2], ay = q[i * 2 + 1], bx = q[j * 2], by = q[j * 2 + 1], l = Math.hypot(bx - ax, by - ay); if (l < 1e-4) continue; const nx = -(by - ay) / l * r, ny = (bx - ax) / l * r; T.push(new Float32Array([ax + nx, ay + ny, bx + nx, by + ny, bx - nx, by - ny, ax - nx, ay - ny])); } for (let i = 0; i < n; i++) { if (!z && cap === 'butt' && (i === 0 || i === n - 1)) continue; const c = new Float32Array(16); for (let k = 0; k < 8; k++) { c[k * 2] = q[i * 2] + Math.cos(-k * 0.7854) * r; c[k * 2 + 1] = q[i * 2 + 1] + Math.sin(-k * 0.7854) * r; } T.push(c); } });
    return this.union(T);
  }
  union(T) { // same winding for every piece
    for (const q of T) { let s = 0; const N = q.length; for (let i = 0; i < N; i += 2) { const j = (i + 2) % N; s += q[i] * q[j + 1] - q[j] * q[i + 1]; } if (s < 0) for (let i = 0, j = N - 2; i < j; i += 2, j -= 2) { let t = q[i]; q[i] = q[j]; q[j] = t; t = q[i + 1]; q[i + 1] = q[j + 1]; q[j + 1] = t; } } return this.scan(T, false, 0.5);
  }
  hair(L, S) {
    const P = []; L.forEach((q, si) => { const n = q.length / 2, seg = S[si].z ? n : n - 1; let px = null, py = 0; if (n === 1) P.push([Math.floor(q[0]), Math.floor(q[1])]); for (let i = 0; i < seg; i++) { const j = (i + 1) % n; let x = Math.floor(q[i * 2]), y = Math.floor(q[i * 2 + 1]); const X = Math.floor(q[j * 2]), Y = Math.floor(q[j * 2 + 1]), dx = Math.abs(X - x), dy = -Math.abs(Y - y), a = x < X ? 1 : -1, b = y < Y ? 1 : -1; let e = dx + dy; for (let g = 0; g < 4000; g++) { if (px !== x || py !== y || px === null) { P.push([x, y]); px = x; py = y; } if (x === X && y === Y) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x += a; } if (e2 <= dx) { e += dx; y += b; } } } });
    for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1]; if (Math.abs(a[0] - c[0]) === 1 && Math.abs(a[1] - c[1]) === 1 && (b[0] === a[0] || b[1] === a[1]) && (b[0] === c[0] || b[1] === c[1])) { P.splice(i, 1); i--; } } // no stair corners
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(this.w - 1, x1); y1 = Math.min(this.h - 1, y1); M.x = x0; M.y = y0; M.w = Math.max(0, x1 - x0 + 1); M.h = Math.max(0, y1 - y0 + 1); M.n = 0; if (!M.w || !M.h) { M.w = M.h = 0; return 0; } room(M.w * M.h); M.a.fill(0, 0, M.w * M.h); for (const [x, y] of P) { if (x < x0 || y < y0 || x > x1 || y > y1) continue; if (this.cp && !this.cp[y * this.w + x]) continue; const i = (y - y0) * M.w + x - x0; if (!M.a[i]) { M.a[i] = 1; M.n++; } } return M.n;
  }
  each(fn) { const { x, y, w, h, a } = M, W = this.w; for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i++) if (a[i]) fn(x + k, y + j, (y + j) * W + x + k, i); }
  put(i, x, y, c, a = this.ga) { const o = this.p[i]; if (a >= 0.999) { this.p[i] = c; return; } if (o) this.p[i] = blend(o, c, a); else if (a > BAYER[(y & 3) * 4 + (x & 3)]) this.p[i] = c; }
  paint(c, a) { c = snap(c); this.each((x, y, i) => this.put(i, x, y, c, a)); return this; }
  // shaded material: three flat tones along the light axis, one-pixel light edge towards the light, dark edge away from it
  shade(c, ax, o = {}) {
    const b = snap(c), [x0, y0, x1, y1] = ax, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, { x: X, y: Y, w, h, a } = M, inn = (k, j) => k >= 0 && j >= 0 && k < w && j < h && a[j * w + k], small = M.n < 14 || w < 3 || h < 3, hi = o.hi === undefined ? 0.3 : o.hi, lo = o.lo === undefined ? 0.68 : o.lo, rim = o.rim !== 0;
    const round = o.round !== 0 && w > 7 && h > 7, lx = x0 + (x1 - x0) * 0.22, ly = y0 + (y1 - y0) * 0.12, rx = (x1 - x0) * 0.98 || 1, ry = (y1 - y0) * 1.02 || 1, soft = round && M.n > 420 ? 0.09 : 0;
    for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i++) if (a[i]) {
      const px = X + k, py = Y + j; let u = round ? Math.hypot((px + 0.5 - lx) / rx, (py + 0.5 - ly) / ry) : ((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / L2; if (soft) u += (BAYER[(py & 3) * 4 + (px & 3)] - 0.5) * soft; let t = small ? 0 : u < hi ? 1 : u > lo ? -1 : 0; if (u > (o.deep || 1.02)) t = -2; const tl = !inn(k, j - 1) || !inn(k - 1, j), br = !inn(k, j + 1) || !inn(k + 1, j);
      if (rim) { if (tl && !br) t++; else if (br && !tl) t--; } this.put(py * this.w + px, px, py, tone(b, (o.t || 0) + (t > 2 ? 2 : t < -2 ? -2 : t)));
    }
  }
  contour(c, side = 3) { // dark seam around the last mask, only where something is already painted. side 1: away from the light, 2: towards it
    const { x: X, y: Y, w, h, a } = M, W = this.w, p = this.p, inn = (k, j) => k >= 0 && j >= 0 && k < w && j < h && a[j * w + k]; const col = c === undefined ? -1 : c;
    for (let j = -1; j <= h; j++) for (let k = -1; k <= w; k++) { if (inn(k, j)) continue; const px = X + k, py = Y + j; if (px < 0 || py < 0 || px >= W || py >= this.h) continue; const i = py * W + px; if (!p[i] || this.keep[i] || (this.cp && !this.cp[i])) continue; const away = inn(k - 1, j) || inn(k, j - 1), to = inn(k + 1, j) || inn(k, j + 1); if ((side & 1 && away) || (side & 2 && to)) p[i] = col >= 0 ? col : EDGE[p[i]]; }
  }
  clip(d) { this.mask(d); const c = new Uint8Array(this.w * this.h), o = this.cp; this.each((x, y, i) => { if (!o || o[i]) c[i] = 1; }); this.cp = c; }
  rect(x, y, w, h, c, a) { const m = this.m, X = Math.round(m[0] * x + m[4]), Y = Math.round(m[3] * y + m[5]), X2 = Math.round(m[0] * (x + w) + m[4]), Y2 = Math.round(m[3] * (y + h) + m[5]); c = snap(c); for (let j = Math.max(0, Math.min(Y, Y2)); j < Math.min(this.h, Math.max(Y, Y2)); j++) for (let i = Math.max(0, Math.min(X, X2)); i < Math.min(this.w, Math.max(X, X2)); i++) { const q = j * this.w + i; if (!this.cp || this.cp[q]) this.put(q, i, j, c, a === undefined ? this.ga : a); } }
  // stamp a finished picture; where it lies over something its edge gets a dark seam
  stamp(s, x, y, seam) {
    const W = this.w, H = this.h, p = this.p, q = s.p; if (seam) for (let j = -1; j <= s.h; j++) for (let k = -1; k <= s.w; k++) { const X = x + k, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const i = Y * W + X; if (!p[i]) continue; if (k >= 0 && j >= 0 && k < s.w && j < s.h && q[j * s.w + k]) continue; if (s.get(k - 1, j) || s.get(k + 1, j) || s.get(k, j - 1) || s.get(k, j + 1)) { p[i] = EDGE[p[i]]; this.keep[i] = 0; } }
    for (let j = 0; j < s.h; j++) { const Y = y + j; if (Y < 0 || Y >= H) continue; for (let k = 0; k < s.w; k++) { const v = q[j * s.w + k], X = x + k; if (v && X >= 0 && X < W) { p[Y * W + X] = v; this.keep[Y * W + X] = s.keep[j * s.w + k]; } } }
  }
  clean() { // single stray pixels join their surroundings
    const { w, h, p, keep } = this, o = p.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, c = o[i]; if (!c || keep[i]) continue; let same = 0; const cnt = new Map(); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const X = x + a, Y = y + b, v = X < 0 || Y < 0 || X >= w || Y >= h ? 0 : o[Y * w + X]; if (v === c) same++; if (v) cnt.set(v, (cnt.get(v) || 0) + (a && b ? 1 : 2)); } if (same) continue; let bv = 0, bn = 0; for (const [v, n] of cnt) if (n > bn) { bn = n; bv = v; } if (!bv) p[i] = 0; else if (bn >= 4) p[i] = bv; } return this;
  }
  outline(c) { // one dark pixel around the whole figure, tinted by what it surrounds
    const { w, h, p } = this, o = p.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (o[i]) continue; const v = (y + 1 < h && o[i + w]) || (x + 1 < w && o[i + 1]) || (x && o[i - 1]) || (y && o[i - w]); if (v) p[i] = c || (RAMP_OF[v][0] === 'slate' ? INK : RAMP[RAMP_OF[v][0]][0]); } return this;
  }
  bounds() { const { w, h, p } = this; let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (p[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1]; }
  crop(b) { const [x0, y0, x1, y1] = b, s = new Pix(x1 - x0, y1 - y0); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const X = x + x0, Y = y + y0; if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) { s.p[y * s.w + x] = this.p[Y * this.w + X]; s.keep[y * s.w + x] = this.keep[Y * this.w + X]; } } return s; }
  flip() { const s = new Pix(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { s.p[y * this.w + x] = this.p[y * this.w + this.w - 1 - x]; s.keep[y * this.w + x] = this.keep[y * this.w + this.w - 1 - x]; } return s; }
  map(f) { const s = new Pix(this.w, this.h); for (let i = 0; i < this.p.length; i++) if (this.p[i]) s.p[i] = f(this.p[i], i % this.w, i / this.w | 0); s.keep.set(this.keep); return s; }
  rgba(z = 1) { const W = this.w * z, H = this.h * z, a = new Uint32Array(W * H); for (let y = 0; y < H; y++) { const r = (y / z | 0) * this.w; for (let x = 0; x < W; x++) { const v = this.p[r + (x / z | 0)]; if (v) a[y * W + x] = U32[v]; } } return new Uint8ClampedArray(a.buffer); }
  canvas(z = 1) { const c = document.createElement('canvas'); c.width = this.w * z; c.height = this.h * z; const g = c.getContext('2d'); g.putImageData(new ImageData(this.rgba(z), c.width, c.height), 0, 0); return c; }
}
export const lastMask = () => M;
