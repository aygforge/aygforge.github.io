// Fabrika benzetimi: ızgara, bantlar, makineler, enerji. Saf mantık, çizim yok.
import { BLD, RECIPES, SCRAPS, ITEMS, GRID, CH, BASEKW } from './data.js';
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], GAP = 0.34;
const PROC = { firin: 1, pres: 1, torna: 1, montaj: 1, fabrikator: 1 };
export const RESERVE = 4; // rampa, oyuncunun cebini boşaltmasın diye fiyatın bu katı kadar para ister
export const isProc = t => !!PROC[t];
export const crate = id => 'b:' + id;
const okItem = k => ITEMS[k] || (k.startsWith('b:') && SCRAPS[k.slice(2)]);

export class Factory {
  constructor(game) { this.G = game; this.ents = new Map(); this.grid = new Int32Array(GRID * GRID); this.chunks = new Uint8Array(9); this.chunks[4] = 1; this.nid = 1; this.ver = 0; this.t = 0; this.pw = { sup: BASEKW, dem: 0, r: 1 }; this.fl = new Float32Array(30); this.fb = 0; this.ft = 0; this.fn = 0; this.ev = []; }
  owned() { let n = 0; for (const c of this.chunks) n += c; return n; }
  chunkAt(x, y) { return x < 0 || y < 0 || x >= GRID || y >= GRID ? -1 : ((y / CH) | 0) * 3 + ((x / CH) | 0); }
  chunkAdj(i) { const x = i % 3, y = (i / 3) | 0; for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (a >= 0 && b >= 0 && a < 3 && b < 3 && this.chunks[b * 3 + a]) return true; } return false; }
  land(x, y) { const c = this.chunkAt(x, y); return c >= 0 && !!this.chunks[c]; }
  at(x, y) { return x < 0 || y < 0 || x >= GRID || y >= GRID ? null : this.ents.get(this.grid[y * GRID + x]) || null; }
  canPlace(t, x, y, ign) { const b = BLD[t]; for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { if (!this.land(x + i, y + j)) return false; const e = this.at(x + i, y + j); if (e && e.id !== ign && !(e.t === 'band' && (t === 'ayirici' || t === 'suzgec'))) return false; } return true; }
  place(t, x, y, r = 0, cfg = {}) {
    if (!this.canPlace(t, x, y)) return null; const b = BLD[t];
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const o = this.at(x + i, y + j); if (o) { r = o.r; this.remove(o.id, true); } }
    const e = { id: this.nid++, t, x, y, r, w: b.w, h: b.h, s: 0 };
    if (t === 'band') e.it = []; else if (t === 'kopru') { e.it = []; e.pair = 0; e.end = 0; } else if (t === 'ayirici') { e.buf = null; e.rr = 0; } else if (t === 'suzgec') { e.buf = null; e.f = null; e.rr = 0; }
    else if (t === 'rampa') { e.sc = null; e.out = 0; e.p = 0; } else if (t === 'oparc') { e.q = []; e.cur = null; e.p = 0; e.o = []; } else if (PROC[t]) { e.rec = null; e.inp = {}; e.out = 0; e.p = 0; }
    else if (t === 'depocik') { e.k = null; e.cd = 0; } else if (t === 'jen') { e.fuel = 0; e.burn = 0; }
    Object.assign(e, cfg); this.ents.set(e.id, e); for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) this.grid[(y + j) * GRID + x + i] = e.id; this.ver++; return e;
  }
  remove(id, quiet) {
    const e = this.ents.get(id); if (!e) return; const G = this.G; const back = k => { if (ITEMS[k]) G.add(k, 1, true); else if (k && k.startsWith('b:')) G.money += SCRAPS[k.slice(2)].c; };
    for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) this.grid[(e.y + j) * GRID + e.x + i] = 0; this.ents.delete(id); this.ver++;
    for (const a of e.it || []) back(a.k); if (e.buf) back(e.buf.k); for (const k of e.o || []) back(k); for (const k of e.q || []) back(crate(k)); if (e.cur) back(crate(e.cur)); if (e.inp) for (const k in e.inp) for (let i = 0; i < e.inp[k]; i++) back(k); if (e.rec) for (let i = 0; i < e.out; i++) back(e.rec); if (e.t === 'rampa' && e.out && e.sc) back(crate(e.sc)); if (e.fuel) G.add('wood', e.fuel, true);
    if (e.t === 'kopru' && e.pair && this.ents.has(e.pair)) this.remove(e.pair, quiet);
  }
  setRecipe(e, rec) { if (e.rec === rec) return; const G = this.G; for (const k in e.inp) G.add(k, e.inp[k], true); if (e.rec && e.out) G.add(e.rec, e.out, true); e.rec = rec; e.inp = {}; e.out = 0; e.p = 0; }
  // çıkış ağzının baktığı karo
  port(e) {
    if (e.w === 1) return [e.x + DX[e.r], e.y + DY[e.r]];
    let a = e.w / 2 + 0.5, b = e.w % 2 ? 0 : -0.5; for (let i = 0; i < e.r; i++) { const t = a; a = -b; b = t; }
    return [Math.floor(e.x + e.w / 2 + a), Math.floor(e.y + e.h / 2 + b)];
  }
  hasOut(e) { return e.t === 'rampa' || e.t === 'oparc' || e.t === 'depocik' || e.t === 'band' || !!PROC[e.t] || e.t === 'suzgec' || (e.t === 'kopru' && e.end); }
  give(x, y, d, k) { const e = this.at(x, y); return e ? this.accept(e, k, d) : false; }
  accept(e, k, d) {
    switch (e.t) {
      case 'band': {
        if ((d + 2) % 4 === e.r) return false; const it = e.it, L = it[it.length - 1]; const w = e.wt || (e.wt = [-9, -9, -9, -9]);
        if (L && L.p < GAP) { w[d] = this.t; return false; }
        if (e.ld === d) for (let q = 0; q < 4; q++) if (q !== d && this.t - w[q] < 0.2) { e.ld = q; w[q] = -9; return false; } // adil birleşme
        it.push({ k, p: 0, e: d }); e.ld = d; w[d] = -9; return true;
      }
      case 'kopru': { if (e.end || d !== e.r) return false; const L = e.it[e.it.length - 1], D = this.dist(e); if (L && L.p * D < GAP) return false; e.it.push({ k, p: 0 }); return true; }
      case 'ayirici': case 'suzgec': if (e.buf || (e.t === 'suzgec' && (d + 2) % 4 === e.r)) return false; e.buf = { k, e: d, p: 0 }; return true;
      case 'oparc': { if (!k.startsWith('b:') || e.q.length > 1) return false; const s = SCRAPS[k.slice(2)]; if (s.lv > this.G.mk) return false; e.q.push(s.id); return true; }
      case 'jen': if (k !== 'wood' || e.fuel >= 12) return false; e.fuel++; return true;
      case 'depogir': { if (k.startsWith('b:')) return false; this.G.add(k, 1, true); this.G.stat('auto'); this.ev.push({ t: 'dep', e, k }); return true; }
      case 'satis': { if (k.startsWith('b:')) return false; const v = this.G.price(k) * 1.1; this.G.earn(v); this.flow(v); this.G.stat('autoSold', v); e.acc = (e.acc || 0) + v; return true; }
      default: if (PROC[e.t]) { if (!e.rec) return false; const n = RECIPES[e.rec].i[k]; if (!n || (e.inp[k] || 0) >= n * 2 + 1) return false; e.inp[k] = (e.inp[k] || 0) + 1; return true; } return false;
    }
  }
  dist(e) { const p = this.ents.get(e.pair); return p ? Math.max(1, Math.abs(p.x - e.x) + Math.abs(p.y - e.y)) : 1; }
  flow(v) { this.fl[this.fb] += v; }
  // çıkışa ürün ver; yalnızca saniyelerce hiç kıpırdamazsa "tıkalı" de (dolu ama akan bant sorun değildir)
  push(e, k, dt, lim) { const [x, y] = this.port(e); if (this.give(x, y, e.r, k)) { e.bt = 0; return true; } e.bt = (e.bt || 0) + dt; if (e.bt > lim) e.s = 3; return false; }
  rate() { let s = 0; const n = Math.max(1, Math.min(30, this.fn)); for (let i = 0; i < 30; i++) s += this.fl[i]; return Math.max(0, s / (n * 10) * 60); }
  tick(dt) {
    const G = this.G; this.t += dt; this.ft += dt; if (this.ft >= 10) { this.ft -= 10; this.fb = (this.fb + 1) % 30; this.fl[this.fb] = 0; this.fn = Math.min(30, this.fn + 1); }
    let dem = 0, sup = BASEKW; const v = G.beltSpeed * dt, r = this.pw.r, ms = G.facSpeed * r * dt;
    for (const e of this.ents.values()) switch (e.t) {
      case 'band': { const it = e.it; for (let i = 0; i < it.length; i++) { const a = it[i], lim = i ? it[i - 1].p - GAP : 1; if (a.p < lim) a.p = Math.min(lim, a.p + v); } if (it.length && it[0].p >= 1 && this.give(e.x + DX[e.r], e.y + DY[e.r], e.r, it[0].k)) it.shift(); break; }
      case 'kopru': { if (e.end) break; const it = e.it, D = this.dist(e), g = GAP / D; for (let i = 0; i < it.length; i++) { const a = it[i], lim = i ? it[i - 1].p - g : 1; if (a.p < lim) a.p = Math.min(lim, a.p + v / D); } const p = this.ents.get(e.pair); if (p && it.length && it[0].p >= 1 && this.give(p.x + DX[p.r], p.y + DY[p.r], p.r, it[0].k)) it.shift(); break; }
      case 'ayirici': case 'suzgec': {
        const b = e.buf; if (!b) break; b.p = Math.min(1, b.p + v); if (b.p < 1) break; let dirs;
        if (e.t === 'ayirici') { const back = (b.e + 2) % 4; dirs = [0, 1, 2].map(i => (e.rr + i) % 4).concat([(e.rr + 3) % 4]).filter(d => d !== back); }
        else { const L = (e.r + 3) % 4, R = (e.r + 1) % 4; dirs = e.f && b.k === e.f ? (e.rr++ & 1 ? [L, R] : [R, L]) : [e.r]; if (e.f && b.k === e.f && !this.leads(e, L) && !this.leads(e, R)) dirs = [e.r]; }
        for (const d of dirs) { const n = this.at(e.x + DX[d], e.y + DY[d]); if (!n || (e.t === 'ayirici' && n.t === 'band' && (d + 2) % 4 === n.r)) continue; if (this.accept(n, b.k, d)) { e.buf = null; if (e.t === 'ayirici') e.rr = (d + 1) % 4; break; } }
        break;
      }
      case 'rampa': {
        e.s = 0; if (!e.sc) { e.s = 1; break; } const s = SCRAPS[e.sc]; if (!e.out) { if (G.money < s.c * RESERVE) { e.s = 5; break; } dem += 2; e.p += ms / (1.2 + s.lv * 0.35); if (e.p >= 1) { e.p = 0; G.money -= s.c; G.stat('spent', s.c); this.flow(-s.c); e.out = 1; } }
        if (e.out && this.push(e, crate(e.sc), dt, 20)) e.out = 0; break;
      }
      case 'oparc': {
        e.s = 0; if (!e.cur && e.q.length && e.o.length < 40) { e.cur = e.q.shift(); e.p = 0; }
        if (e.cur) { dem += 15; const s = SCRAPS[e.cur]; e.p += ms / (2.4 + 1.1 * (s.lv - 1)); if (e.p >= 1) { const id = e.cur; e.cur = null; const L = []; for (const k in s.y) { const f = s.y[k] * G.yieldMul, n = Math.floor(f) + (Math.random() < f % 1 ? 1 : 0); for (let i = 0; i < n; i++) L.push(k); } for (let i = L.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; } e.o.push(...L); G.scrapDone(id, true); this.ev.push({ t: 'shred', e, k: id }); } } else if (!e.o.length) e.s = 2;
        // büyük hurdalarda çıkış sıkışmasın: bant hızında, gerekirse demet demet
        if (e.o.length) { if (this.push(e, e.o[0], dt, 3)) e.o.shift(); if (e.o.length > 60) { const k = e.o.pop(); G.add(k, 1, true); } } break;
      }
      case 'depocik': { e.s = 0; if (!e.k) { e.s = 1; break; } if (G.count(e.k) < 1) { e.s = 2; break; } const [x, y] = this.port(e); if (this.give(x, y, e.r, e.k)) G.inv[e.k]--; break; }
      case 'jen': if (e.burn <= 0 && e.fuel > 0) { e.fuel--; e.burn = 5; } if (e.burn > 0) { e.burn -= dt; sup += BLD.jen.gen; e.s = 0; } else e.s = 2; break;
      case 'gunes': case 'ruzgar': sup += BLD[e.t].gen; break;
      default: if (PROC[e.t]) {
        e.s = 0; if (!e.rec) { e.s = 1; break; } const R = RECIPES[e.rec];
        if (e.p > 0 || this.ready(e, R)) { if (e.out < R.q * 2 + 2) { if (e.p <= 0) for (const k in R.i) e.inp[k] -= R.i[k]; dem += BLD[e.t].kw; e.p += Math.max(1e-6, ms / R.s); if (e.p >= 1) { e.p = 0; e.out += R.q; G.stat('cr_' + e.rec, R.q); G.stat('au_' + e.rec, R.q); G.stat('auto', R.q); this.ev.push({ t: 'made', e, k: e.rec }); } } } else e.s = 2;
        if (e.out > 0 && this.push(e, e.rec, dt, 3)) e.out--;
      }
    }
    this.pw.dem = dem; this.pw.sup = sup; const t = dem > sup ? Math.max(0.1, sup / dem) : 1; this.pw.r += (t - this.pw.r) * Math.min(1, dt * 2); if (this.ev.length > 60) this.ev.splice(0, this.ev.length - 60);
  }
  leads(e, d) { const n = this.at(e.x + DX[d], e.y + DY[d]); return !!n && !(n.t === 'band' && (d + 2) % 4 === n.r) && n.t !== 'gunes' && n.t !== 'ruzgar'; }
  ready(e, R) { for (const k in R.i) if ((e.inp[k] || 0) < R.i[k]) return false; return true; }

  // --- akıllı bant döşeme: başlangıçtan hedefe en kısa yol, engelin altından köprüyle geçer
  route(ax, ay, bx, by) {
    const s = this.at(ax, ay), g = this.at(bx, by); let sx = ax, sy = ay, sd = -1, reuse = null;
    if (s && s === g && s.t !== 'band') return null;
    if (s && s.t !== 'band') { if (!this.hasOut(s)) return null; [sx, sy] = this.port(s); sd = s.r; const o = this.at(sx, sy); if (o) { if (o === g && o !== s) return { path: [], ok: true, cost: 0, done: true }; if (o.t !== 'band') return null; reuse = o; sd = -1; } } else if (s) reuse = s;
    if (!this.land(sx, sy)) return null; const goalE = g && !(bx === sx && by === sy) ? g : null; if (!goalE && !this.land(bx, by)) return null;
    const N = GRID, key = (x, y, d, m) => ((y * N + x) * 4 + d) * 2 + m, best = new Map(), open = [], from = new Map();
    const push = (x, y, d, m, c, p, how) => { const k = key(x, y, d, m); if (best.has(k) && best.get(k) <= c) return; best.set(k, c); from.set(k, { p, how, x, y, d, m }); const h = goalE ? Math.max(0, Math.abs(x - bx) + Math.abs(y - by) - 2) : Math.abs(x - bx) + Math.abs(y - by); open.push([c + h, c, x, y, d, m, k]); };
    if (sd >= 0) push(sx, sy, sd, 0, 0, null, 's'); else for (let d = 0; d < 4; d++) push(sx, sy, d, 0, 0, null, 's');
    const free = (x, y) => this.land(x, y) && !this.at(x, y); let end = null, it = 0;
    while (open.length && it++ < 9000) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, c, x, y, d, m, k] = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (best.get(k) < c) continue;
      if (!goalE && x === bx && y === by) { end = [k, d]; break; }
      if (goalE) { let ok = false; for (let e = 0; e < 4; e++) { if (m && e !== d) continue; if (from.get(k).how !== 's' && e === (d + 2) % 4) continue; if (this.at(x + DX[e], y + DY[e]) === goalE && (goalE.t !== 'band' || (x + DX[e] === bx && y + DY[e] === by && (e + 2) % 4 !== goalE.r)) && !(goalE.t === 'suzgec' && (e + 2) % 4 === goalE.r) && !(this.hasOut(goalE) && goalE.t !== 'band' && this.port(goalE)[0] === x && this.port(goalE)[1] === y) && goalE !== reuse) { end = [k, e]; ok = true; break; } } if (ok) break; }
      const start = from.get(k).how === 's';
      for (let e = 0; e < 4; e++) { if (e === (d + 2) % 4 && !(start && sd < 0)) continue; if (m && e !== d) continue; const nx = x + DX[e], ny = y + DY[e]; if (free(nx, ny)) push(nx, ny, e, 0, c + 1 + (e !== d && !start ? 0.35 : 0), k, 'b'); }
      if (!m && !(start && reuse)) for (let L = 2; L <= 6; L++) { const nx = x + DX[d] * L, ny = y + DY[d] * L; if (!free(nx, ny)) continue; let blk = false; for (let q = 1; q < L; q++) if (!free(x + DX[d] * q, y + DY[d] * q)) blk = true; if (blk) push(nx, ny, d, 1, c + L + 4, k, 'j'); }
    }
    if (!end) return null; const seq = []; let k = end[0]; while (k !== null) { const f = from.get(k); seq.push(f); k = f.p; } seq.reverse();
    const path = []; let cost = 0;
    for (let i = 0; i < seq.length; i++) { const a = seq[i], n = seq[i + 1]; const out = n ? n.d : end[1]; const t = n && n.how === 'j' ? 'in' : a.how === 'j' ? 'out' : 'band'; const r = t === 'band' ? out : a.d; const step = { x: a.x, y: a.y, r, t }; if (i === 0 && reuse) step.reuse = reuse.id; path.push(step); cost += t === 'band' ? (step.reuse ? 0 : BLD.band.c) : BLD.kopru.c; }
    if (path.length === 1 && reuse && !goalE) return null;
    return { path, cost, ok: this.G.money >= cost };
  }
  lay(rt) {
    if (!rt || !rt.path.length || this.G.money < rt.cost) return false; const G = this.G; G.money -= rt.cost; G.emit('money'); let last = null, n = 0;
    for (const s of rt.path) {
      if (s.reuse) { const e = this.ents.get(s.reuse); if (!e) continue; if (e.r !== s.r) { const f = this.at(e.x + DX[e.r], e.y + DY[e.r]); if (f && G.res.lojistik && G.can(BLD.ayirici.c, BLD.ayirici.i) && this.accept !== null && f.id !== e.id && this.feeds(e, f)) { G.pay(BLD.ayirici.c, BLD.ayirici.i); this.remove(e.id); this.place('ayirici', s.x, s.y); G.stat('b_ayirici'); } else { e.r = s.r; this.ver++; } } continue; }
      if (s.t === 'band') { this.place('band', s.x, s.y, s.r); n++; last = null; } else if (s.t === 'in') { last = this.place('kopru', s.x, s.y, s.r); } else { const e = this.place('kopru', s.x, s.y, s.r, { end: 1 }); if (last && e) { last.pair = e.id; e.pair = last.id; } }
    }
    G.stat('b_band', n); G.emit('built', 'band'); return true;
  }
  feeds(e, f) { return f.t !== 'band' || (e.r + 2) % 4 !== f.r; }
  buy(t, x, y, r, cfg) { const b = BLD[t], G = this.G; if (!this.canPlace(t, x, y) || !G.pay(b.c, b.i)) return null; const e = this.place(t, x, y, r, cfg); G.stat('b_' + t); G.emit('built', t, e); return e; }
  sellEnt(id) { const e = this.ents.get(id); if (!e) return; const b = BLD[e.t], n = e.t === 'kopru' ? 2 : 1; this.remove(id); this.G.money += b.c * n; for (const k in b.i) this.G.inv[k] = this.G.count(k) + b.i[k]; this.G.emit('money'); this.G.emit('inv'); this.G.emit('built', null); }
  starter() { this.place('rampa', 10, 13, 0, { sc: 'palet' }); this.place('oparc', 14, 13, 0); this.place('depogir', 19, 13, 0); }
  cfg(e) { const c = {}; for (const k of ['rec', 'sc', 'k', 'f']) if (e[k]) c[k] = e[k]; return c; }
  save() {
    const L = [], ix = new Map(); let i = 0; for (const e of this.ents.values()) ix.set(e.id, i++);
    for (const e of this.ents.values()) { const o = { t: e.t, x: e.x, y: e.y, r: e.r }; for (const k of ['rec', 'sc', 'k', 'f', 'out', 'p', 'cur', 'fuel', 'end']) if (e[k]) o[k] = typeof e[k] === 'number' ? Math.round(e[k] * 1000) / 1000 : e[k]; if (e.it && e.it.length) o.it = e.it.map(a => [a.k, Math.round(a.p * 100) / 100, a.e]); if (e.q && e.q.length) o.q = e.q; if (e.o && e.o.length) o.o = e.o; if (e.inp && Object.keys(e.inp).length) o.inp = e.inp; if (e.pair) o.pair = ix.get(e.pair); L.push(o); }
    return { c: [...this.chunks], e: L };
  }
  load(s) {
    if (!s) return; this.ents.clear(); this.grid.fill(0); if (Array.isArray(s.c)) this.chunks = Uint8Array.from(s.c.slice(0, 9)); this.chunks[4] = 1; const made = [];
    for (const o of s.e || []) { if (!BLD[o.t]) { made.push(null); continue; } const c = {}; for (const k of ['rec', 'sc', 'k', 'f', 'out', 'p', 'cur', 'fuel', 'end']) if (o[k] !== undefined) c[k] = o[k]; if (c.rec && !RECIPES[c.rec]) delete c.rec; if (c.sc && !SCRAPS[c.sc]) delete c.sc; if (c.cur && !SCRAPS[c.cur]) delete c.cur; if (o.it) c.it = o.it.filter(a => okItem(a[0])).map(a => ({ k: a[0], p: a[1], e: a[2] })); if (o.q) c.q = o.q.filter(k => SCRAPS[k]); if (o.o) c.o = o.o.filter(k => ITEMS[k]); if (o.inp) c.inp = o.inp; made.push(this.place(o.t, o.x, o.y, o.r, c)); }
    (s.e || []).forEach((o, i) => { if (o.pair !== undefined && made[i] && made[o.pair]) made[i].pair = made[o.pair].id; }); for (const e of made) if (e && e.t === 'kopru' && !e.pair) this.remove(e.id, true); this.ver++;
  }
}
