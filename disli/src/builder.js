// Hurda nesneleri için kafes kurucu + yordamsal doku atlası
import { M, EDGES_A as EA, EDGES_B as EB, FV } from './soft.js';

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// dış yüzey görünümü: [metalness, roughness] 0..255
export const VIS = { paint: [70, 105], metal: [225, 90], chrome: [255, 40], plastic: [0, 95], matte: [0, 200], wood: [0, 170], varnish: [20, 70], glass: [120, 18], rubber: [0, 185], fabric: [0, 245], copper: [235, 80], gold: [250, 50], goo: [30, 30] };
// iç (yırtık) yüzey görünümü: malzeme -> [atlas karosu, metal, pürüz]
export const INNER = [];

export class Atlas {
  constructor(size = 2048) {
    this.size = size; this.c = document.createElement('canvas'); this.c.width = this.c.height = size; this.g = this.c.getContext('2d', { willReadFrequently: false });
    this.x = 4; this.y = 4; this.rowH = 0; this.r = new Map(); this.g.fillStyle = '#777'; this.g.fillRect(0, 0, size, size);
  }
  add(name, w, h, draw) {
    if (this.r.has(name)) return this.r.get(name);
    const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round'; draw(g, w, h);
    if (this.x + w + 8 > this.size) { this.x = 4; this.y += this.rowH + 8; this.rowH = 0; }
    if (this.y + h + 4 > this.size) { console.warn('atlas dolu', name); this.y = 4; this.x = 4; }
    const x = this.x, y = this.y; this.x += w + 8; this.rowH = Math.max(this.rowH, h);
    this.g.drawImage(t, x - 4, y - 4, w + 8, h + 8); this.g.drawImage(t, x, y);
    const s = this.size, R = { x: (x + 0.5) / s, y: 1 - (y + 0.5) / s, w: (w - 1) / s, h: (h - 1) / s, px: x, py: y, pw: w, ph: h };
    this.r.set(name, R); return R;
  }
}

export class Builder {
  constructor(atlas) { this.atlas = atlas; this.n = []; this.key = new Map(); this.cells = []; this.stitches = []; this.parts = []; this.part = 0; this.stBreak = 0.6; this.rand = rng(7); }
  node(x, y, z) {
    const k = this.part + '|' + Math.round(x * 800) + ',' + Math.round(y * 800) + ',' + Math.round(z * 800);
    let i = this.key.get(k); if (i === undefined) { i = this.n.length; this.n.push([x, y, z]); this.key.set(k, i); this.parts[this.part] = this.parts[this.part] || []; this.parts[this.part].push(i); } return i;
  }
  newPart() { return ++this.part; }
  // xs/ys/zs: koordinat dizileri. fill(i,j,k) -> malzeme (veya -1)
  // o: {warp(x,y,z), tex:{f,b,l,r,t,d,s,all}, vis, own, mir}
  lattice(xs, ys, zs, fill, o = {}) {
    const warp = o.warp || ((x, y, z) => [x, y, z]), nx = xs.length - 1, ny = ys.length - 1, nz = zs.length - 1;
    const X0 = xs[0], X1 = xs[nx], Y0 = ys[0], Y1 = ys[ny], Z0 = zs[0], Z1 = zs[nz], T = o.tex || {};
    const names = [T.l || T.s || T.all, T.r || T.s || T.all, T.d || T.t || T.all, T.t || T.all, T.b || T.s || T.all, T.f || T.all];
    const vis = VIS[o.vis || 'paint'];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const m = typeof fill === 'function' ? fill(i, j, k, nx, ny, nz) : fill; if (m === undefined || m === null || m < 0 || m === false) continue;
      const P = [], id = [];
      for (let q = 0; q < 8; q++) { const x = xs[i + (q & 1)], y = ys[j + ((q >> 1) & 1)], z = zs[k + (q >> 2)]; P.push([(x - X0) / (X1 - X0), (y - Y0) / (Y1 - Y0), (z - Z0) / (Z1 - Z0)]); const w = warp(x, y, z); id.push(this.node(w[0], w[1], w[2])); }
      if (new Set(id).size < 8) { /* çökük hücre: yine de kullanılabilir ama kısıtları sıfıra yakın */ }
      const uv = new Float32Array(48), hs = [0, 1, 2, 3, 4, 5];
      for (let f = 0; f < 6; f++) {
        const nm = o.texFn ? (o.texFn(f, i, j, k, nx, ny, nz) || names[f]) : names[f], R = typeof nm === 'string' ? this.atlas.r.get(nm) : null; hs[f] = !!R;
        if (!R) { if (nm) throw new Error('doku yok: ' + nm); continue; }
        for (let v = 0; v < 4; v++) {
          const p = P[FV[f * 4 + v]]; let a, b;
          if (f === 0) { a = p[2]; b = p[1]; } else if (f === 1) { a = 1 - p[2]; b = p[1]; } else if (f === 2) { a = p[0]; b = p[2]; } else if (f === 3) { a = p[0]; b = 1 - p[2]; } else if (f === 4) { a = 1 - p[0]; b = p[1]; } else { a = p[0]; b = p[1]; }
          if (o.rep) { a = Math.min(1, (a * o.rep[0]) % 1.0001); b = Math.min(1, (b * o.rep[1]) % 1.0001); }
          uv[f * 8 + v * 2] = R.x + a * R.w; uv[f * 8 + v * 2 + 1] = R.y - (1 - b) * R.h;
        }
      }
      const cell = { id, m, uv, hs, vis: o.visFn ? VIS[o.visFn(i, j, k)] : vis, side: o.side || 0, own: o.own || 0 };
      // yönelim: hacim negatifse aynala
      const A = this.n[id[0]], B = this.n[id[7]]; const e = (a, b) => { const p = this.n[id[a]], q = this.n[id[b]]; return [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; };
      const u = e(0, 1), v = e(0, 2), w = e(0, 4), u2 = e(6, 7), v2 = e(5, 7), w2 = e(3, 7);
      const det = (u[0] + u2[0]) * ((v[1] + v2[1]) * (w[2] + w2[2]) - (v[2] + v2[2]) * (w[1] + w2[1])) - (u[1] + u2[1]) * ((v[0] + v2[0]) * (w[2] + w2[2]) - (v[2] + v2[2]) * (w[0] + w2[0])) + (u[2] + u2[2]) * ((v[0] + v2[0]) * (w[1] + w2[1]) - (v[1] + v2[1]) * (w[0] + w2[0]));
      if (det < 0) this.mirror(cell);
      this.cells.push(cell);
    }
    return this;
  }
  mirror(c) {
    // x eksenini çevir: köşe q <-> q^1; yüz 0<->1; uv'ler köşeyi takip etsin
    const old = c.id.slice(), ouv = c.uv.slice(), ohs = c.hs.slice();
    for (let q = 0; q < 8; q++) c.id[q] = old[q ^ 1];
    const mapF = [1, 0, 2, 3, 4, 5];
    for (let f = 0; f < 6; f++) {
      const g = mapF[f]; c.hs[f] = ohs[g];
      for (let v = 0; v < 4; v++) { const corner = FV[f * 4 + v] ^ 1; for (let w = 0; w < 4; w++) if (FV[g * 4 + w] === corner) { c.uv[f * 8 + v * 2] = ouv[g * 8 + w * 2]; c.uv[f * 8 + v * 2 + 1] = ouv[g * 8 + w * 2 + 1]; } }
    }
  }
  // kutu: merkez + boyut + bölüntü
  box(cx, cy, cz, w, h, d, nx, ny, nz, m, o = {}) {
    const s = (c, l, n) => Array.from({ length: n + 1 }, (_, i) => c - l / 2 + l * i / n);
    const hol = o.hollow ? (i, j, k) => (i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1) && !(o.open && o.open(i, j, k)) ? (typeof m === 'function' ? m(i, j, k) : m) : -1 : m;
    let warp = o.warp;
    if (o.rot) { const [rx, ry, rz] = o.rot, R = eul(rx, ry, rz), w0 = warp; warp = (x, y, z) => { if (w0) [x, y, z] = w0(x, y, z); x -= cx; y -= cy; z -= cz; return [cx + R[0] * x + R[1] * y + R[2] * z, cy + R[3] * x + R[4] * y + R[5] * z, cz + R[6] * x + R[7] * y + R[8] * z]; }; }
    return this.lattice(s(cx, w, nx), s(cy, h, ny), s(cz, d, nz), hol, { ...o, warp });
  }
  // halka/silindir kabuğu: eksen 'x','y','z'. r(t) uzunluk boyunca yarıçap çarpanı
  ring(cx, cy, cz, r0, r1, len, seg, nr, nl, m, o = {}) {
    const ax = o.axis || 'y', prof = o.prof || (() => 1), xs = Array.from({ length: seg + 1 }, (_, i) => i / seg), ys = Array.from({ length: nr + 1 }, (_, i) => r0 + (r1 - r0) * i / nr), zs = Array.from({ length: nl + 1 }, (_, i) => i / nl), ph = o.phase || 0;
    return this.lattice(xs, ys, zs, m, { ...o, warp: (t, r, l) => { const a = (t + ph) * Math.PI * 2, q = r * prof(l, r), c = Math.cos(a) * q, s = Math.sin(a) * q, y = (l - 0.5) * len; let p = ax === 'y' ? [cx + c, cy + y, cz + s] : ax === 'z' ? [cx + c, cy + s, cz + y] : [cx + y, cy + c, cz + s]; return o.post ? o.post(...p) : p; } });
  }
  // dolu silindir/küre: kareyi daireye eşler
  blob(cx, cy, cz, rx, ry, rz, n, m, o = {}) {
    const s = Array.from({ length: n + 1 }, (_, i) => -1 + 2 * i / n), cyl = o.cyl;
    const ny = o.ny || n, sy = Array.from({ length: ny + 1 }, (_, i) => -1 + 2 * i / ny), prof = o.prof || (() => 1);
    const fill = o.hollow ? (i, j, k) => (i === 0 || k === 0 || i === n - 1 || k === n - 1 || ((j === 0 || j === ny - 1) && !o.openTop) || (o.openTop && j === 0)) ? (typeof m === 'function' ? m(i, j, k) : m) : -1 : m;
    return this.lattice(s, sy, s, fill, { ...o, warp: (x, y, z) => {
      let X, Y = y, Z;
      if (cyl) { X = x * Math.sqrt(1 - z * z / 2); Z = z * Math.sqrt(1 - x * x / 2); const p = prof((y + 1) / 2); X *= p; Z *= p; }
      else { X = x * Math.sqrt(1 - y * y / 2 - z * z / 2 + y * y * z * z / 3); Y = y * Math.sqrt(1 - x * x / 2 - z * z / 2 + x * x * z * z / 3); Z = z * Math.sqrt(1 - x * x / 2 - y * y / 2 + x * x * y * y / 3); }
      let p = [X * rx, Y * ry, Z * rz]; if (o.ax === 'z') p = [p[0], p[2], -p[1]]; else if (o.ax === 'x') p = [p[1], -p[0], p[2]];
      p = [p[0] + cx, p[1] + cy, p[2] + cz]; return o.post ? o.post(...p) : p;
    } });
  }
  // iki nokta arasında çubuk
  bar(a, b, t, n, m, o = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = d.map(v => v / L); let up = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let s = [u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]]; const sl = Math.hypot(...s); s = s.map(v => v / sl); const w = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]], t2 = o.t2 || t;
    return this.lattice(Array.from({ length: n + 1 }, (_, i) => i / n), [-0.5, 0.5], [-0.5, 0.5], m, { ...o, warp: (x, y, z) => [0, 1, 2].map(q => a[q] + d[q] * x + w[q] * y * t + s[q] * z * t2) });
  }
  // iki parçayı yakın düğümlerden dik
  stitch(pa, pb, maxD, per = 2) {
    const A = this.parts[pa] || [], B = this.parts[pb] || [];
    for (const b of B) {
      const c = []; for (const a of A) { const d = Math.hypot(this.n[a][0] - this.n[b][0], this.n[a][1] - this.n[b][1], this.n[a][2] - this.n[b][2]); if (d < maxD) c.push([d, a]); }
      c.sort((x, y) => x[0] - y[0]); for (let q = 0; q < Math.min(per, c.length); q++) this.stitches.push(c[q][1], b, Math.max(0.01, c[q][0]));
    }
    return this;
  }
  finish(o = {}) {
    // merkeze al
    let mn = [9, 9, 9], mx = [-9, -9, -9]; for (const p of this.n) for (let q = 0; q < 3; q++) { mn[q] = Math.min(mn[q], p[q]); mx[q] = Math.max(mx[q], p[q]); }
    const cen = mn.map((v, q) => (v + mx[q]) / 2), sc = o.scale || 1, nC = this.cells.length;
    const np = new Float32Array(this.n.length * 3); this.n.forEach((p, i) => { for (let q = 0; q < 3; q++) np[i * 3 + q] = (p[q] - cen[q]) * sc; });
    const cn = new Int32Array(nC * 8), cb = new Int32Array(nC * 6).fill(-1), cm = new Uint8Array(nC), cr = new Float32Array(nC * 22), c0 = new Float32Array(nC), cuv = new Float32Array(nC * 48), cvis = new Uint8Array(nC * 12), cside = new Int32Array(nC), cown = new Uint8Array(nC);
    const faces = new Map(), rand = this.rand;
    this.cells.forEach((c, i) => {
      cm[i] = c.m; cside[i] = c.side; cown[i] = c.own; for (let q = 0; q < 8; q++) cn[i * 8 + q] = c.id[q];
      let avg = 0;
      for (let e = 0; e < 22; e++) { const a = c.id[EA[e]] * 3, b = c.id[EB[e]] * 3, l = Math.max(0.02, Math.hypot(np[a] - np[b], np[a + 1] - np[b + 1], np[a + 2] - np[b + 2])); cr[i * 22 + e] = l; if (e < 12) avg += l / 12; }
      c0[i] = Math.max(0.1, avg);
      for (let f = 0; f < 6; f++) {
        const k = [0, 1, 2, 3].map(v => c.id[FV[f * 4 + v]]).sort((a, b) => a - b).join(','); const o2 = faces.get(k);
        if (o2) { cb[i * 6 + f] = o2[0]; cb[o2[0] * 6 + o2[1]] = i; faces.delete(k); } else faces.set(k, [i, f]);
      }
    });
    this.cells.forEach((c, i) => {
      for (let f = 0; f < 6; f++) {
        const outer = cb[i * 6 + f] < 0 && c.hs[f];
        if (outer) { for (let v = 0; v < 8; v++) cuv[i * 48 + f * 8 + v] = c.uv[f * 8 + v]; cvis[i * 12 + f * 2] = c.vis[0]; cvis[i * 12 + f * 2 + 1] = c.vis[1]; }
        else {
          const I = INNER[c.m], R = I.r, s = 0.24, u = rand() * (1 - s), v = rand() * (1 - s), q = [[0, 0], [1, 0], [1, 1], [0, 1]];
          for (let w = 0; w < 4; w++) { cuv[i * 48 + f * 8 + w * 2] = R.x + (u + q[w][0] * s) * R.w; cuv[i * 48 + f * 8 + w * 2 + 1] = R.y - (v + q[w][1] * s) * R.h; }
          cvis[i * 12 + f * 2] = I.me; cvis[i * 12 + f * 2 + 1] = I.ro;
        }
      }
    });
    const cnt = {}; for (const m of cm) cnt[m] = (cnt[m] || 0) + 1;
    const size = mx.map((v, q) => (v - mn[q]) * sc), st = Float32Array.from(this.stitches); for (let i = 2; i < st.length; i += 3) st[i] *= sc;
    return { np, cn, cb, cm, cr, c0, cuv, cvis, cside, cown, st, stBreak: this.stBreak, cnt, size, cells: nC, nodes: this.n.length };
  }
}
export function eul(rx, ry, rz) {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
}
