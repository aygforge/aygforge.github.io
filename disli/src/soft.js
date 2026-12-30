// Yumuşak gövde dünyası: altı yüzlü (hexahedron) hücrelerden oluşan kafesler.
// Hücreler düğüm paylaşır; gerilince bükülür (plastik), yırtılınca düğümler ikiye ayrılır.
// Her şey tek bir typed-array havuzunda yaşar; kare başına ayırma (allocation) yok denecek kadar az.

export const HW = 2.0;            // hazne yarı genişliği
export const A = 0.66;            // silindir ekseninin z uzaklığı
export const RT = 0.80, RG = 0.50, RB = 0.44; // diş ucu, diş dibi, ara halka yarıçapı
export const K = 5;               // disk başına diş
export const BANDS = 14, BW = (HW * 2) / BANDS;
export const BELTY = -2.15, SCANZ = 5.0, ENDZ = 5.5;
// canlı ayar düğmeleri
export const TUNE = { bite: 1.8, shatter: 0.8, grip: 0.85, press: 0 };
export const TAU = Math.PI * 2;
export const discPhase = b => b * 0.43;

export const M = { WOOD: 0, METAL: 1, PLASTIC: 2, GLASS: 3, RUBBER: 4, FABRIC: 5, COPPER: 6, EWASTE: 7, GOLD: 8, FOAM: 9, STEEL: 10, FOOD: 11, GOO: 12 };
//                 k    yield plast break tough  çatlak  kütle
export const MAT = [
  /* WOOD    */ [0.80, 9.00, 0.00, 0.24, 0.55, 0.30, 1.0],
  /* METAL   */ [0.50, 0.05, 0.80, 2.00, 1.00, 0.00, 1.3],
  /* PLASTIC */ [0.42, 0.14, 0.45, 1.10, 0.55, 0.10, 0.8],
  /* GLASS   */ [0.95, 9.00, 0.00, 0.10, 0.18, 0.80, 1.0],
  /* RUBBER  */ [0.30, 9.00, 0.00, 1.30, 0.90, 0.00, 1.1],
  /* FABRIC  */ [0.22, 0.60, 0.10, 1.20, 0.45, 0.00, 0.6],
  /* COPPER  */ [0.45, 0.05, 0.75, 1.60, 0.70, 0.00, 1.4],
  /* EWASTE  */ [0.80, 9.00, 0.00, 0.22, 0.45, 0.35, 0.9],
  /* GOLD    */ [0.50, 0.05, 0.75, 1.60, 0.90, 0.00, 1.8],
  /* FOAM    */ [0.18, 0.30, 0.20, 0.70, 0.18, 0.05, 0.4],
  /* STEEL   */ [0.70, 0.08, 0.60, 1.50, 2.60, 0.00, 1.8],
  /* FOOD    */ [0.35, 0.30, 0.30, 0.50, 0.15, 0.20, 0.8],
  /* GOO     */ [0.20, 0.40, 0.40, 0.90, 0.40, 0.00, 0.8],
];

const EA = new Uint8Array([0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3, 0, 1, 2, 3, 0, 3, 1, 2, 1, 4]);
const EB = new Uint8Array([1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7, 7, 6, 5, 4, 6, 5, 4, 7, 2, 7]);
// kısıt -> yırtılma ekseni çifti (yüzler)
const EX = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 5, 5, 6, 6];
export const FV = new Uint8Array([0, 4, 6, 2, 1, 3, 7, 5, 0, 1, 5, 4, 2, 6, 7, 3, 0, 2, 3, 1, 4, 5, 7, 6]);
const PER = 12; // düğüm başına en çok hücre

export const MAXN = 12000, MAXC = 2600, MAXS = 1600;

export class Soft {
  constructor() {
    const f = n => new Float32Array(n), i = n => new Int32Array(n), u = n => new Uint8Array(n);
    this.px = f(MAXN); this.py = f(MAXN); this.pz = f(MAXN);
    this.ox = f(MAXN); this.oy = f(MAXN); this.oz = f(MAXN);
    this.vx = f(MAXN); this.vy = f(MAXN); this.vz = f(MAXN);
    this.nst = u(MAXN); this.nct = u(MAXN); this.ncs = i(MAXN * PER);
    this.ncl = i(MAXN); this.nob = i(MAXN); this.touch = f(MAXN); this.nten = f(MAXN); this.nland = u(MAXN); this.ngh = u(MAXN);
    this.cst = u(MAXC); this.cm = u(MAXC); this.cobj = i(MAXC); this.cn = i(MAXC * 8); this.cb = i(MAXC * 6);
    this.cr = f(MAXC * 22); this.c0 = f(MAXC); this.cdmg = f(MAXC); this.cheat = f(MAXC); this.ccl = i(MAXC);
    this.cage = f(MAXC); this.cflag = u(MAXC); this.cland = f(MAXC); this.cuv = f(MAXC * 48); this.cvis = u(MAXC * 6 * 2);
    this.cside = i(MAXC); this.cown = u(MAXC); this.cloose = f(MAXC); this.chard = f(MAXC);
    this.sa = i(MAXS); this.sb = i(MAXS); this.sr = f(MAXS); this.sk = f(MAXS); this.sn = 0;
    this.nfree = i(MAXN); this.nfreeN = 0; this.cfree = i(MAXC); this.cfreeN = 0;
    for (let k = MAXN - 1; k >= 0; k--) this.nfree[this.nfreeN++] = k;
    for (let k = MAXC - 1; k >= 0; k--) this.cfree[this.cfreeN++] = k;
    this.aN = i(MAXN); this.aNn = 0; this.aC = i(MAXC); this.aCn = 0; this.fC = i(MAXC); this.fCn = 0; this.fN = i(MAXN); this.fNn = 0;
    this.brk = i(4096); this.brkN = 0;
    this.stack = i(MAXC * 4);
    this.events = []; this.scanned = [];
    this.dirty = true; this.nClusters = 0;
    this.clMax = f(MAXC); this.clLand = f(MAXC); this.clCnt = i(MAXC); this.clPrev = i(MAXC); this.clBottom = f(MAXC);
    // silindir durumu (dışarıdan yönetilir)
    this.ang = 0; this.omega = 0; this.power = 1; this.press = 0; this.load = 0; this.contact = 0;
    this.beltV = 1.7; this.grab = null; this.g = 11;
    // bant üzerindeki yığın yüksekliği (halka tampon)
    this.HX = 14; this.HZ = 96; this.hz0 = -1.8; this.hdz = 0.1; this.H = f(this.HX * this.HZ); this.beltOff = 0; this.hRow = 0;
    this.hashN = 4096; this.hh = i(this.hashN + 1); this.hi = i(MAXN);
    this.simCells = 0;
  }

  get freeCells() { return this.cfreeN; }

  spawn(proto, x, y, z, R, obj, vy = 0, hard = 1) {
    const nN = proto.np.length / 3, nC = proto.cn.length / 8;
    if (this.nfreeN < nN * 2 + 200 || this.cfreeN < nC) return false;
    const map = new Int32Array(nN);
    for (let i = 0; i < nN; i++) {
      const n = this.nfree[--this.nfreeN]; map[i] = n;
      const a = proto.np[i * 3], b = proto.np[i * 3 + 1], c = proto.np[i * 3 + 2];
      this.px[n] = this.ox[n] = x + R[0] * a + R[1] * b + R[2] * c;
      this.py[n] = this.oy[n] = y + R[3] * a + R[4] * b + R[5] * c;
      this.pz[n] = this.oz[n] = z + R[6] * a + R[7] * b + R[8] * c;
      this.vx[n] = 0; this.vy[n] = vy; this.vz[n] = 0;
      this.nst[n] = 1; this.nct[n] = 0; this.nob[n] = obj; this.ngh[n] = 0; this.touch[n] = 0; this.ncl[n] = -1; this.nland[n] = 0;
    }
    const cmap = new Int32Array(nC);
    for (let c = 0; c < nC; c++) cmap[c] = this.cfree[--this.cfreeN];
    for (let c = 0; c < nC; c++) {
      const id = cmap[c];
      this.cst[id] = 1; this.cm[id] = proto.cm[c]; this.cobj[id] = obj; this.c0[id] = proto.c0[c];
      this.cdmg[id] = 0; this.cloose[id] = 0; this.chard[id] = hard; this.cheat[id] = 0; this.cage[id] = 0; this.cflag[id] = 0; this.cland[id] = 0; this.cside[id] = proto.cside ? proto.cside[c] : 0;
      this.cown[id] = proto.cown ? proto.cown[c] : 0;
      for (let k = 0; k < 8; k++) {
        const n = map[proto.cn[c * 8 + k]]; this.cn[id * 8 + k] = n;
        if (this.nct[n] < PER) this.ncs[n * PER + this.nct[n]++] = id;
        this.nten[n] = MAT[proto.cm[c]][4];
      }
      for (let k = 0; k < 6; k++) { const b = proto.cb[c * 6 + k]; this.cb[id * 6 + k] = b < 0 ? -1 : cmap[b]; }
      for (let k = 0; k < 22; k++) this.cr[id * 22 + k] = proto.cr[c * 22 + k];
      for (let k = 0; k < 48; k++) this.cuv[id * 48 + k] = proto.cuv[c * 48 + k];
      for (let k = 0; k < 12; k++) this.cvis[id * 12 + k] = proto.cvis[c * 12 + k];
    }
    for (let s = 0; s < proto.st.length; s += 3) {
      if (this.sn >= MAXS) break;
      this.sa[this.sn] = map[proto.st[s]]; this.sb[this.sn] = map[proto.st[s + 1]]; this.sr[this.sn] = proto.st[s + 2]; this.sk[this.sn++] = proto.stBreak || 0.6;
    }
    this.dirty = true;
    return true;
  }

  freeCell(c) {
    if (!this.cst[c]) return;
    this.cst[c] = 0;
    for (let f = 0; f < 6; f++) { const b = this.cb[c * 6 + f]; if (b >= 0) for (let g = 0; g < 6; g++) if (this.cb[b * 6 + g] === c) this.cb[b * 6 + g] = -1; }
    for (let k = 0; k < 8; k++) {
      const n = this.cn[c * 8 + k]; let m = this.nct[n];
      for (let q = 0; q < m; q++) if (this.ncs[n * PER + q] === c) { this.ncs[n * PER + q] = this.ncs[n * PER + m - 1]; m--; break; }
      this.nct[n] = m;
      if (m === 0 && this.nst[n]) { this.nst[n] = 0; this.nfree[this.nfreeN++] = n; }
    }
    this.cfree[this.cfreeN++] = c; this.dirty = true;
  }

  clear() { for (let c = 0; c < MAXC; c++) if (this.cst[c]) this.freeCell(c); this.sn = 0; this.H.fill(0); this.grab = null; }

  cut(c, f) {
    const b = this.cb[c * 6 + f]; if (b < 0) return false;
    this.cb[c * 6 + f] = -1;
    for (let g = 0; g < 6; g++) if (this.cb[b * 6 + g] === c) { this.cb[b * 6 + g] = -1; break; }
    for (let k = 0; k < 4; k++) this.split(this.cn[c * 8 + FV[f * 4 + k]]);
    this.dirty = true;
    return true;
  }

  split(n) {
    const m = this.nct[n]; if (m < 2) return;
    const base = n * PER, cs = this.ncs, cb = this.cb;
    // bileşen etiketleme
    const lab = _lab; for (let q = 0; q < m; q++) lab[q] = -1;
    let comps = 0;
    for (let q = 0; q < m; q++) {
      if (lab[q] >= 0) continue;
      lab[q] = comps; let sp = 0; _st[sp++] = q;
      while (sp) {
        const a = _st[--sp], ca = cs[base + a];
        for (let f = 0; f < 6; f++) {
          const b = cb[ca * 6 + f]; if (b < 0) continue;
          for (let r = 0; r < m; r++) if (lab[r] < 0 && cs[base + r] === b) { lab[r] = comps; _st[sp++] = r; }
        }
      }
      comps++;
    }
    if (comps < 2) return;
    for (let k = 1; k < comps; k++) {
      if (this.nfreeN < 1) return;
      const nn = this.nfree[--this.nfreeN];
      this.px[nn] = this.px[n]; this.py[nn] = this.py[n]; this.pz[nn] = this.pz[n];
      this.ox[nn] = this.ox[n]; this.oy[nn] = this.oy[n]; this.oz[nn] = this.oz[n];
      this.vx[nn] = this.vx[n]; this.vy[nn] = this.vy[n]; this.vz[nn] = this.vz[n];
      this.nst[nn] = this.nst[n]; this.nob[nn] = this.nob[n]; this.ngh[nn] = this.ngh[n]; this.touch[nn] = this.touch[n]; this.nten[nn] = this.nten[n]; this.ncl[nn] = this.ncl[n]; this.nland[nn] = this.nland[n];
      let cnt = 0;
      for (let q = 0; q < m; q++) if (lab[q] === k) {
        const c = cs[base + q]; cs[nn * PER + cnt++] = c;
        for (let e = 0; e < 8; e++) if (this.cn[c * 8 + e] === n) this.cn[c * 8 + e] = nn;
      }
      this.nct[nn] = cnt;
      if (this.nst[nn] === 1 && this.aNn < MAXN) this.aN[this.aNn++] = nn;
    }
    let w = 0;
    for (let q = 0; q < m; q++) if (lab[q] === 0) cs[base + w++] = cs[base + q];
    this.nct[n] = w;
  }

  center(c, o) {
    let x = 0, y = 0, z = 0; const cn = this.cn, b = c * 8;
    for (let k = 0; k < 8; k++) { const n = cn[b + k]; x += this.px[n]; y += this.py[n]; z += this.pz[n]; }
    o[0] = x / 8; o[1] = y / 8; o[2] = z / 8; return o;
  }
  cellVel(c, o) {
    let x = 0, y = 0, z = 0; const cn = this.cn, b = c * 8;
    for (let k = 0; k < 8; k++) { const n = cn[b + k]; x += this.vx[n]; y += this.vy[n]; z += this.vz[n]; }
    o[0] = x / 8; o[1] = y / 8; o[2] = z / 8; return o;
  }

  emit(t, c, amt) {
    if (this.events.length > 160 && t !== 'scan') return;
    this.center(c, _c); this.cellVel(c, _v);
    this.events.push({ t, m: this.cm[c], obj: this.cobj[c], x: _c[0], y: _c[1], z: _c[2], vx: _v[0], vy: _v[1], vz: _v[2], a: amt, s: this.c0[c], c, side: this.cside[c], own: this.cown[c] });
  }

  // hücreyi koparır; bazı bağları şansa bırakır ki parçalar farklı boylarda olsun
  shatter(c, p, kind) {
    let any = false;
    for (let f = 0; f < 6; f++) if (this.cb[c * 6 + f] >= 0 && Math.random() < p) any = this.cut(c, f) || any;
    if (any) { this.cheat[c] = 1; this.emit(kind || 'bite', c, 1); }
    return any;
  }

  label() {
    const { cn, ncs, nct, ccl, cst, stack, ncl } = this; let id = 0;
    for (let q = 0; q < this.aCn; q++) ccl[this.aC[q]] = -1;
    for (let q = 0; q < this.aCn; q++) {
      const s = this.aC[q]; if (cst[s] !== 1 || ccl[s] >= 0) continue;
      let sp = 0; stack[sp++] = s; ccl[s] = id;
      while (sp) {
        const c = stack[--sp];
        for (let k = 0; k < 8; k++) {
          const n = cn[c * 8 + k]; ncl[n] = id;
          for (let r = 0; r < nct[n]; r++) { const b = ncs[n * PER + r]; if (ccl[b] < 0 && cst[b] === 1) { ccl[b] = id; stack[sp++] = b; } }
        }
      }
      id++;
    }
    this.nClusters = id; this.dirty = false;
    const cp = this.clPrev; for (let k = 0; k < id; k++) cp[k] = 0;
    for (let q = 0; q < this.aCn; q++) { const l = ccl[this.aC[q]]; if (l >= 0) cp[l]++; }
  }

  buildLists() {
    let a = 0, b = 0, x = 0, y = 0;
    for (let c = 0; c < MAXC; c++) { const s = this.cst[c]; if (s === 1) this.aC[a++] = c; else if (s === 2) this.fC[b++] = c; }
    for (let n = 0; n < MAXN; n++) { const s = this.nst[n]; if (s === 1) this.aN[x++] = n; else if (s === 2) this.fN[y++] = n; }
    this.aCn = a; this.fCn = b; this.aNn = x; this.fNn = y; this.simCells = a;
  }

  // kümeler arası itişme (uzamsal karma)
  collide() {
    const { px, py, pz, ncl, nob, aN, aNn, hh, hi } = this, H = this.hashN, mask = H - 1, cs = 0.3, inv = 1 / cs, R = 0.2, R2 = R * R;
    if (this.nClusters < 2) return;
    hh.fill(0);
    const key = _key; let cnt = 0;
    for (let q = 0; q < aNn; q++) {
      const n = aN[q]; if (py[n] < 0.55) continue;
      const k = ((Math.floor(px[n] * inv) * 73856093) ^ (Math.floor(py[n] * inv) * 19349663) ^ (Math.floor(pz[n] * inv) * 83492791)) & mask;
      key[n] = k; hh[k]++; cnt++;
    }
    if (!cnt) return;
    let s = 0; for (let k = 0; k <= mask; k++) { s += hh[k]; hh[k] = s; } hh[H] = s;
    for (let q = 0; q < aNn; q++) { const n = aN[q]; if (py[n] < 0.55) continue; hi[--hh[key[n]]] = n; }
    for (let q = 0; q < aNn; q++) {
      const n = aN[q]; if (py[n] < 0.55) continue;
      const cx = Math.floor(px[n] * inv), cy = Math.floor(py[n] * inv), cz = Math.floor(pz[n] * inv), cl = ncl[n];
      for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) for (let iz = -1; iz <= 1; iz++) {
        const k = (((cx + ix) * 73856093) ^ ((cy + iy) * 19349663) ^ ((cz + iz) * 83492791)) & mask;
        for (let r = hh[k], e = hh[k + 1]; r < e; r++) {
          const m = hi[r]; if (m <= n || ncl[m] === cl) continue;
          const dx = px[m] - px[n], dy = py[m] - py[n], dz = pz[m] - pz[n], d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > R2 || d2 < 1e-8) continue;
          const Rq = nob[m] === nob[n] ? 0.085 : R; if (d2 > Rq * Rq) continue; // aynı nesnenin iç parçaları birbirini az iter
          const d = Math.sqrt(d2), w = (Rq - d) / d * 0.22;
          px[n] -= dx * w; py[n] -= dy * w; pz[n] -= dz * w; px[m] += dx * w; py[m] += dy * w; pz[m] += dz * w;
          const o = this;
          o.ox[n] -= dx * w * 0.8; o.oy[n] -= dy * w * 0.8; o.oz[n] -= dz * w * 0.8; o.ox[m] += dx * w * 0.8; o.oy[m] += dy * w * 0.8; o.oz[m] += dz * w * 0.8;
        }
      }
    }
  }

  substep(h) {
    const { px, py, pz, ox, oy, oz, vx, vy, vz, cn, cr, cm, aN, aC, touch, nten, nland } = this;
    const g = this.g * h, damp = 1 - 0.25 * h;
    const nN = this.aNn;
    for (let q = 0; q < nN; q++) {
      const n = aN[q]; if (this.nst[n] !== 1) continue;
      let v = vy[n] - g; if (py[n] > 0.35) v -= this.press * h;
      vy[n] = v * damp; vx[n] *= damp; vz[n] *= damp;
      ox[n] = px[n]; oy[n] = py[n]; oz[n] = pz[n];
      px[n] += vx[n] * h; py[n] += vy[n] * h; pz[n] += vz[n] * h;
    }
    // --- kafes kısıtları
    const nC = this.aCn, idx = _idx;
    for (let q = 0; q < nC; q++) {
      const c = aC[q]; if (this.cst[c] !== 1) continue;
      const mp = MAT[cm[c]], k = mp[0] * 0.5, yl = mp[1], pl = mp[2], br = mp[3], rb = c * 22, cb = c * 8, c0 = this.c0[c];
      for (let e = 0; e < 8; e++) idx[e] = cn[cb + e];
      let worst = br, we = -1;
      for (let e = 0; e < 22; e++) {
        const a = idx[EA[e]], b = idx[EB[e]];
        const dx = px[b] - px[a], dy = py[b] - py[a], dz = pz[b] - pz[a];
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, r = cr[rb + e], d = l - r, s = d / r;
        if (s > worst) { worst = s; we = e; }
        if (s > yl || s < -yl) { let nr = r + d * pl; const lo = c0 * 0.22, hi = c0 * 3; nr = nr < lo ? lo : nr > hi ? hi : nr; cr[rb + e] = nr; }
        const w = d / l * k, wx = dx * w, wy = dy * w, wz = dz * w;
        px[a] += wx; py[a] += wy; pz[a] += wz; px[b] -= wx; py[b] -= wy; pz[b] -= wz;
      }
      if (we >= 0 && this.brkN < 4000) { this.brk[this.brkN++] = c; this.brk[this.brkN++] = we; }
    }
    // --- dikişler (parçaları birbirine bağlayan bağlar)
    for (let s = 0; s < this.sn; s++) {
      const a = this.sa[s], b = this.sb[s], dx = px[b] - px[a], dy = py[b] - py[a], dz = pz[b] - pz[a];
      const l = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, d = l - this.sr[s];
      if (d > this.sk[s] * 0.5 || py[a] < -0.1 || py[b] < -0.1) { this.sn--; this.sa[s] = this.sa[this.sn]; this.sb[s] = this.sb[this.sn]; this.sr[s] = this.sr[this.sn]; this.sk[s] = this.sk[this.sn]; s--; continue; }
      const w = d / l * 0.45; px[a] += dx * w; py[a] += dy * w; pz[a] += dz * w; px[b] -= dx * w; py[b] -= dy * w; pz[b] -= dz * w;
    }
    // --- parmak
    const G = this.grab;
    if (G) for (let k = 0; k < G.n.length; k++) {
      const n = G.n[k]; if (this.nst[n] !== 1) continue; const w = G.w[k];
      px[n] += (G.x + G.dx[k] - px[n]) * w; py[n] += (G.y + G.dy[k] - py[n]) * w; pz[n] += (G.z + G.dz[k] - pz[n]) * w;
    }
    // --- çarpışmalar
    const om = this.omega, pitch = TAU / K, zone = A + RT + 0.05;
    const vmax = 16 * h;
    for (let q = 0; q < this.aNn; q++) {
      const n = aN[q]; if (this.nst[n] !== 1) continue;
      let x = px[n], y = py[n], z = pz[n];
      let ddx = x - ox[n], ddy = y - oy[n], ddz = z - oz[n]; const dl = ddx * ddx + ddy * ddy + ddz * ddz;
      if (dl > vmax * vmax) { const s = vmax / Math.sqrt(dl); x = ox[n] + ddx * s; y = oy[n] + ddy * s; z = oz[n] + ddz * s; }
      if (!(x === x)) { x = 0; y = -1.5; z = 0; ox[n] = x; oy[n] = y; oz[n] = z; }
      if (y < RT + 0.04 && y > -RT - 0.04 && z < zone && z > -zone && !this.ngh[n]) {
        let xb = (x + HW) / BW; xb = xb < 0 ? 0 : xb > BANDS - 0.001 ? BANDS - 0.001 : xb;
        const band = xb | 0;
        for (let s = 1; s >= -1; s -= 2) {
          const mz = s * z - A, r2 = mz * mz + y * y; if (r2 > (RT + 0.04) * (RT + 0.04)) continue;
          const own = (band & 1) === (s > 0 ? 0 : 1), r = Math.sqrt(r2) + 1e-6;
          let R = RB, gr = 0.18, t = 0;
          if (own) {
            const al = Math.atan2(y, mz); let u = ((al - this.ang - discPhase(band)) / pitch) % 1; if (u < 0) u += 1;
            R = RG + (RT - RG) * Math.pow(u, 1.25);
            if (r < RT) {
              if (u < 0.22) { gr = TUNE.grip; t = 1; R = Math.min(R, r); }        // dişin önü: kavrar, süpürür
              else if (r < R + 0.05) { gr = 0.55; t = 0.45; }
              else gr = 0;
            } else gr = 0.1;
          } else if (r > RB + 0.03) gr = 0;
          if (r < R) { const p = (R - r) * 0.55; y += y / r * p; const nmz = mz + mz / r * p; z = s * (nmz + A); }
          if (gr > 0) {
            const svy = om * mz, svz = -om * y * s;
            const cy = (y - oy[n]) / h, cz = (z - oz[n]) / h;
            const rel = ((svy - cy) * svy + (svz - cz) * svz) / (Math.abs(om) * r + 0.2);
            if (rel > 0) this.load += rel * gr * nten[n];
            const gg = gr;
            oy[n] = y - h * (cy + (svy - cy) * gg); oz[n] = z - h * (cz + (svz - cz) * gg); ox[n] = x - (x - ox[n]) * (1 - gg * 0.7);
            if (t > 0) { touch[n] += t; this.contact++; }
          }
        }
      }
      // hazne
      if (y > -0.6) {
        const lx = HW - 0.03 + (y > 1.25 ? (y - 1.25) * 0.4 : 0);
        if (x > lx) { x = lx; ox[n] += (x - ox[n]) * 0.2; } else if (x < -lx) { x = -lx; ox[n] += (x - ox[n]) * 0.2; }
        if (y > 0.1) {
          const lz = A + RT - 0.06 + (y > 0.7 ? (y - 0.7) * 0.5 : 0);
          if (z > lz) { z = lz; y -= 0.0; } else if (z < -lz) { z = -lz; }
        }
      } else {
        const lx = HW - 0.12; if (x > lx) x = lx; else if (x < -lx) x = -lx;
        if (z < -1.05) z = -1.05; else if (y > -1.5 && z > 1.25) z = 1.25;
        const gy = this.ground(x, z);
        if (y < gy) {
          y = gy; nland[n] = 1; const f = 0.35;
          ox[n] = x - (x - ox[n]) * (1 - f); oz[n] = z - ((z - oz[n]) * (1 - f) + this.beltV * h * f); oy[n] = y + (y - oy[n]) * 0.0;
        }
      }
      px[n] = x; py[n] = y; pz[n] = z;
      const ih = 1 / h; vx[n] = (x - ox[n]) * ih; vy[n] = (y - oy[n]) * ih; vz[n] = (z - oz[n]) * ih;
    }
    if (this.brkN) this.doBreaks();
  }

  doBreaks() {
    const list = this.brk, m = Math.min(this.brkN, 160);
    for (let q = 0; q < m; q += 2) {
      const c = list[q], ax = EX[list[q + 1]]; if (this.cst[c] !== 1) continue;
      let f0, f1;
      if (ax < 3) { f0 = ax * 2; f1 = f0 + 1; }
      else { const a = ax === 3 ? (Math.random() * 3) | 0 : ax === 4 ? 1 + ((Math.random() * 2) | 0) : ax === 5 ? ((Math.random() * 2) | 0) * 2 : (Math.random() * 2) | 0; f0 = a * 2; f1 = f0 + 1; }
      if (Math.random() < 0.5) { const t = f0; f0 = f1; f1 = t; }
      let did = this.cut(c, f0); if (!did || Math.random() < 0.35) did = this.cut(c, f1) || did;
      if (!did) { // yalnız kalan hücre: bağ yoksa plastikleş, sonsuz gerilimi boşalt
        for (let e = 0; e < 22; e++) { const a = this.cn[c * 8 + EA[e]], b = this.cn[c * 8 + EB[e]]; const l = Math.hypot(this.px[a] - this.px[b], this.py[a] - this.py[b], this.pz[a] - this.pz[b]); this.cr[c * 22 + e] = Math.min(this.c0[c] * 2.4, Math.max(this.c0[c] * 0.25, l)); }
        continue;
      }
      this.cheat[c] = Math.max(this.cheat[c], 0.8);
      this.emit('tear', c, 1);
      const crack = MAT[this.cm[c]][5];
      if (crack > 0) for (let f = 0; f < 6; f++) { const b = this.cb[c * 6 + f]; if (b >= 0 && Math.random() < crack * 0.5) this.shatter(b, crack * 0.6, 'tear'); }
    }
    this.brkN = 0;
  }

  ground(x, z) {
    const ix = ((x + 1.9) / 3.8 * this.HX) | 0, iz = Math.floor((z - this.hz0) / this.hdz);
    if (ix < 0 || ix >= this.HX || iz < 0 || iz >= this.HZ) return BELTY;
    return BELTY + this.H[((iz - this.hRow + this.HZ * 4) % this.HZ) * this.HX + ix];
  }
  pile(x, z, a) {
    const ix = ((x + 1.9) / 3.8 * this.HX) | 0, iz = Math.floor((z - this.hz0) / this.hdz);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const X = ix + i, Z = iz + j; if (X < 0 || X >= this.HX || Z < 0 || Z >= this.HZ) continue;
      const k = ((Z - this.hRow + this.HZ * 4) % this.HZ) * this.HX + X; this.H[k] = Math.min(1.0, this.H[k] + a * (i || j ? 0.4 : 1));
    }
  }

  frame(dt, sub = 6) {
    this.events.length = 0; this.scanned.length = 0; this.load = 0; this.contact = 0;
    this.buildLists();
    if (this.dirty) this.label();
    this.beltOff += this.beltV * dt;
    while (this.beltOff >= this.hdz) { this.beltOff -= this.hdz; this.hRow = (this.hRow + 1) % this.HZ; const r = ((0 - this.hRow + this.HZ * 4) % this.HZ) * this.HX; for (let i = 0; i < this.HX; i++) this.H[r + i] = 0; }
    if (this.aNn) {
      for (let q = 0; q < this.aNn; q++) { const n = this.aN[q]; this.touch[n] = 0; this.nland[n] = 0; }
      const h = dt / sub;
      for (let s = 0; s < sub; s++) {
        this.ang += this.omega * h;
        this.substep(h);
        if (s % 3 === 1) { this.collide(); }
      }
      this.load /= sub;
      this.after(dt, sub);
    } else this.ang += this.omega * dt;
    this.moveFrozen(dt);
  }

  after(dt, sub) {
    const { cn, touch, nland } = this, dir = this.omega >= 0 ? 1 : 0.25;
    if (this.dirty) { this.buildLists(); this.label(); }
    const { clMax, clLand, clCnt } = this;
    for (let k = 0; k < this.nClusters; k++) { clMax[k] = -99; clLand[k] = 0; clCnt[k] = 0; }
    const nC = this.aCn;
    for (let q = 0; q < nC; q++) {
      const c = this.aC[q]; if (this.cst[c] !== 1) continue;
      this.cage[c] += dt; if (this.cheat[c] > 0) this.cheat[c] = Math.max(0, this.cheat[c] - dt * 0.9);
      let t = 0, my = -99, ld = 0, sy = 0, sz = 0, sx = 0;
      for (let k = 0; k < 8; k++) { const n = cn[c * 8 + k], y = this.py[n]; t += touch[n]; if (y > my) my = y; sy += y; sz += this.pz[n]; sx += this.px[n]; ld += nland[n]; }
      const cl = this.ccl[c]; if (cl >= 0) { if (my > clMax[cl]) clMax[cl] = my; clCnt[cl]++; }
      if (ld) { this.cland[c] += dt; if (cl >= 0 && this.cland[c] > clLand[cl]) clLand[cl] = this.cland[c]; }
      sx /= 8; sy /= 8; sz /= 8;
      if (Math.abs(sx) > 7 || sy < -4 || sy > 14 || Math.abs(sz) > 9) { this.scanned.push(c); continue; }
      const mt = MAT[this.cm[c]];
      if (t > 0) {
        this.cdmg[c] += t / sub * dt * this.power * dir * TUNE.bite / (mt[4] * this.chard[c]);
        if (this.cdmg[c] > 1) { this.cdmg[c] = 0.35; if (!this.shatter(c, TUNE.shatter, 'bite') && Math.random() < 0.5) this.emit('grind', c, 0.5); }
      }
      if (!this.cflag[c] && sy < 0.08 && sz < 0.55 && sz > -0.55) { // makas: silindirlerin arasından geçerken kesilir
        this.cflag[c] = 1; const bd = Math.floor((sx + HW) / BW); let did = false;
        for (let f = 0; f < 6; f++) {
          const b = this.cb[c * 6 + f]; if (b < 0) continue;
          this.center(b, _c); const bb = Math.floor((_c[0] + HW) / BW), vert = Math.abs(_c[1] - sy) > Math.abs(_c[2] - sz);
          if (bb !== bd ? Math.random() < 0.82 : Math.random() < (vert ? 0.42 : 0.2)) did = this.cut(c, f) || did;
        }
        this.cheat[c] = 1; this.emit('pass', c, did ? 1 : 0.5);
      }
      // başıboş kırıntılar: silindirlerin üstünde dolanmasın, araya düşsün
      if (cl >= 0 && this.clPrev[cl] > 0 && this.clPrev[cl] <= 4 && sy > -0.75 && sy < 1.6) {
        this.cloose[c] += dt; const w = this.cloose[c];
        if (w > 0.5) { const q = (sz > 0 ? -1 : 1) * Math.min(26, 10 * w) * dt; for (let k = 0; k < 8; k++) { const n = cn[c * 8 + k]; this.vz[n] += q; this.vy[n] -= 8 * dt; if (w > 2.0) this.ngh[n] = 1; } }
      } else this.cloose[c] = 0;
      // sıkışma emniyeti
      if (sy < 0.25 && sy > -0.7 && this.cflag[c]) for (let k = 0; k < 8; k++) this.vy[cn[c * 8 + k]] -= 9 * dt;
    }
    for (let q = 0; q < nC; q++) {
      const c = this.aC[q]; if (this.cst[c] !== 1) continue; const cl = this.ccl[c]; if (cl < 0) continue;
      if (clMax[cl] < -0.95 && clLand[cl] > 0.16) {
        this.cst[c] = 2; let y = 9;
        for (let k = 0; k < 8; k++) { const n = cn[c * 8 + k]; this.nst[n] = 2; if (this.py[n] < y) y = this.py[n]; }
        this.center(c, _c); this.pile(_c[0], _c[2], Math.min(0.12, this.c0[c] * 0.28)); this.emit('land', c, 1);
      }
    }
    for (const c of this.scanned) { this.emit('scan', c, 1); this.freeCell(c); }
  }

  moveFrozen(dt) {
    const d = this.beltV * dt, { pz, py } = this;
    for (let q = 0; q < this.fNn; q++) { const n = this.fN[q]; if (this.nst[n] === 2) pz[n] += d; }
    for (let q = 0; q < this.fCn; q++) {
      const c = this.fC[q]; if (this.cst[c] !== 2) continue; if (this.cheat[c] > 0) this.cheat[c] = Math.max(0, this.cheat[c] - dt * 0.6);
      const z = pz[this.cn[c * 8]];
      if (z > SCANZ && !(this.cflag[c] & 2)) { this.cflag[c] |= 2; this.emit('scan', c, 1); }
      if (z > ENDZ) this.freeCell(c);
    }
  }

  // ışına en yakın düğüm
  pick(ro, rd, maxD) {
    let best = maxD, bn = -1, bt = 0;
    for (let q = 0; q < this.aNn; q++) {
      const n = this.aN[q]; if (this.nst[n] !== 1 || this.py[n] < 0.3) continue;
      const x = this.px[n] - ro.x, y = this.py[n] - ro.y, z = this.pz[n] - ro.z, t = x * rd.x + y * rd.y + z * rd.z;
      const d = Math.hypot(x - rd.x * t, y - rd.y * t, z - rd.z * t) + t * 0.01; if (d < best) { best = d; bn = n; bt = t; }
    }
    return bn < 0 ? null : { n: bn, t: bt };
  }
  // patlama: yarıçap içindeki düğümleri dışa savurur
  blast(x, y, z, rad, v) { for (let q = 0; q < this.aNn; q++) { const n = this.aN[q], dx = this.px[n] - x, dy = this.py[n] - y, dz = this.pz[n] - z, d = Math.hypot(dx, dy, dz); if (d > rad) continue; const k = v * (1 - d / rad) / (d + 0.15); this.vx[n] += dx * k; this.vy[n] += dy * k + v * 0.35 * (1 - d / rad); this.vz[n] += dz * k * 0.6; } }
  // dişlilerin üstündeki yığının tepesi ve düğüm sayısı
  top() { let t = 0, c = 0; for (let q = 0; q < this.aNn; q++) { const n = this.aN[q]; if (this.py[n] > 0.75) { c++; if (this.py[n] > t) t = this.py[n]; } } this.topN = c; return t; }
  startGrab(n, rad = 0.75) {
    const g = { n: [], w: [], dx: [], dy: [], dz: [], x: this.px[n], y: this.py[n], z: this.pz[n] }, cl = this.ncl[n];
    for (let q = 0; q < this.aNn; q++) {
      const m = this.aN[q]; if (this.ncl[m] !== cl) continue;
      const dx = this.px[m] - g.x, dy = this.py[m] - g.y, dz = this.pz[m] - g.z, d = Math.hypot(dx, dy, dz);
      if (d < rad) { g.n.push(m); g.w.push(0.16 * (1 - d / rad) + 0.01); g.dx.push(dx); g.dy.push(dy); g.dz.push(dz); }
    }
    this.grab = g; return g;
  }
}
const _lab = new Int32Array(PER), _st = new Int32Array(64), _c = [0, 0, 0], _v = [0, 0, 0], _idx = new Int32Array(8), _key = new Int32Array(MAXN);
export const EDGES_A = EA, EDGES_B = EB;
