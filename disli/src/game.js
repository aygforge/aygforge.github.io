// Oyun durumu ve ekonomi (DOM'dan bağımsız, node ile test edilebilir)
import { ITEMS, RECIPES, SCRAPS, SCRAP_IDS, MK, UPG, RES, BLD, ANKA, CUSTOMERS, QUESTS, CHUNK_COST } from './data.js';
import { Factory } from './factory.js';
export const SAVE_V = 1;
export class Game {
  constructor(save) {
    this.L = {}; this.rand = Math.random;
    Object.assign(this, { money: 40, inv: {}, up: {}, res: {}, mk: 1, st: { mk: 1 }, q: 0, orders: [], ordT: 0, ordN: 0, anka: 0, frac: {}, crane: null, craneOn: true, seen: {}, set: { snd: 0.8, mus: 0.5, vib: 1, q: 0 }, t: 0, started: Date.now(), last: Date.now(), rate: 0 });
    this.f = new Factory(this);
    if (save) this.load(save);
    while (this.orders.length < 2) this.newOrder();
  }
  on(e, f) { (this.L[e] = this.L[e] || []).push(f); return this; }
  emit(e, ...a) { for (const f of this.L[e] || []) f(...a); }
  stat(k, n = 1) { this.st[k] = (this.st[k] || 0) + n; this.dirtyQ = true; }
  // --- türetilmiş değerler
  lv(u) { return this.up[u] || 0; }
  get cap() { return Math.round(200 * Math.pow(1.4, this.lv('depo')) / 10) * 10; }
  get sellMul() { return (1 + 0.03 * this.lv('pazarlik')) * (this.anka >= 1 ? 1.1 : 1) * (this.anka >= 4 ? 1.25 : 1); }
  get yieldMul() { return (1 + 0.05 * this.lv('verim')) * (this.anka >= 2 ? 1.15 : 1); }
  get power() { return (0.62 + 0.38 * this.mk) * (1 + 0.12 * this.lv('dis')); }
  get rpm() { return (2.55 + 0.12 * this.mk) * (1 + 0.06 * this.lv('devir')); }
  get torque() { return (0.62 + 0.3 * this.mk) * (1 + 0.07 * this.lv('dis')); }
  get press() { return 6 + 1.2 * this.mk + 2.6 * this.lv('baski'); }
  get craftSpeed() { return Math.pow(1.15, this.lv('tezgah')); }
  get facSpeed() { return (this.res.yag ? 1.3 : 1) * (this.res.yag2 ? 1.5 : 1) * (this.anka >= 3 ? 1.2 : 1); }
  get beltSpeed() { return 1.25 * (this.res.bant3 ? 2.6 : this.res.bant2 ? 1.6 : 1); }
  price(k) { return ITEMS[k].v * this.sellMul; }
  count(k) { return this.inv[k] || 0; }
  has(i, n = 1) { for (const k in i) if (this.count(k) < i[k] * n) return false; return true; }
  can(c, i) { return this.money >= (c || 0) && (!i || this.has(i)); }
  pay(c, i) { if (!this.can(c, i)) return false; this.money -= c || 0; if (i) for (const k in i) this.inv[k] -= i[k]; this.emit('money'); this.emit('inv'); return true; }
  earn(v) { this.money += v; this.stat('earned', v); this.emit('money', v); }
  // depoya ekle; taşan yarı fiyatına hurdacıya gider
  add(k, n, quiet) { const c = this.count(k), room = Math.max(0, this.cap - c), a = Math.min(room, n); this.inv[k] = c + a; const over = n - a; if (over > 0) { const v = over * this.price(k) * 0.5; this.earn(v); this.stat('over', over); if (!quiet) this.emit('over', k, over, v); } if (a > 0) { this.seen[k] = 1; } this.emit('inv', k, a); return a; }
  // --- hurda
  scrapOpen(id) { return SCRAPS[id].lv <= this.mk; }
  buyScrap(id) { const s = SCRAPS[id]; if (!this.scrapOpen(id) || this.money < s.c) return false; this.money -= s.c; this.stat('spent', s.c); this.emit('money', -s.c); return true; }
  // hücre başına kesirli ganimet: tam sayıya ulaşınca depoya düşer
  gain(k, amt) { const f = (this.frac[k] || 0) + amt; const n = Math.floor(f + 1e-6); this.frac[k] = f - n; if (n > 0) this.add(k, n, true); return n; }
  scrapDone(id, auto) { this.stat('sh_' + id); this.stat('shred'); if (auto) this.stat('autoShred'); this.emit('scrapDone', id, auto); }
  // --- satış
  sell(k, n) { n = Math.min(n, this.count(k)); if (n <= 0) return 0; const v = n * this.price(k); this.inv[k] -= n; this.earn(v); this.stat('sales'); this.stat('sold', v); this.emit('inv', k); return v; }
  // --- tezgâh
  recOpen(id) { return RECIPES[id].u <= this.mk; }
  craft(id, by = 'el') { const r = RECIPES[id]; if (!this.has(r.i)) return false; for (const k in r.i) this.inv[k] -= r.i[k]; this.add(id, r.q, true); this.stat('cr_' + id, r.q); this.stat('crafted', r.q); this.emit('crafted', id, r.q); return true; }
  // --- yükseltme / araştırma
  upCost(u) { const d = UPG[u]; return Math.round(d.b * Math.pow(d.g, this.lv(u))); }
  buyUp(u) { const d = UPG[u]; if (this.lv(u) >= d.m || !this.pay(this.upCost(u))) return false; this.up[u] = this.lv(u) + 1; this.stat('upg'); this.emit('up', u); return true; }
  buyMk() { const d = MK[this.mk]; if (!d || !this.pay(d.c, d.i)) return false; this.mk++; this.st.mk = this.mk; this.dirtyQ = true; this.emit('mk', this.mk); return true; }
  resOpen(k) { const r = RES[k]; return (!r.r || this.res[r.r]) && (!r.lv || this.mk >= r.lv); }
  buyRes(k) { const r = RES[k]; if (this.res[k] || !this.resOpen(k) || !this.pay(r.c, r.i)) return false; this.res[k] = 1; this.stat('re_' + k); if (k === 'fabrika') this.f.starter(); if (k === 'vinc' && !this.crane) this.crane = 'palet'; this.emit('res', k); return true; }
  // --- siparişler
  orderPool() { return Object.keys(RECIPES).filter(k => this.recOpen(k) && ITEMS[k].t === 2 && (RECIPES[k].m !== 'fabrikator' || this.res.fabrikator)); }
  newOrder() {
    const pool = this.orderPool(), k = this.ordN < 1 ? 'kusevi' : pool[(this.rand() * pool.length) | 0]; const v = ITEMS[k].v, big = this.res.montaj ? 2.2 : 1; const n = this.ordN < 1 ? 1 : Math.max(1, Math.round((1 + this.rand() * 3) * big * Math.max(0.35, Math.min(1.5, 160 / v)))); const c = CUSTOMERS[(this.rand() * CUSTOMERS.length) | 0];
    const o = { id: ++this.ordN, k, n, pay: Math.round(v * n * (1.5 + this.rand() * 0.6) / 5) * 5, who: c[0], say: c[1], f: (this.rand() * 1000) | 0 }; this.orders.push(o); this.emit('orders'); return o;
  }
  deliver(id) { const o = this.orders.find(o => o.id === id); if (!o || this.count(o.k) < o.n) return 0; this.inv[o.k] -= o.n; const v = Math.round(o.pay * this.sellMul); this.earn(v); this.stat('orders'); this.orders = this.orders.filter(x => x !== o); this.ordT = Math.min(this.ordT, 6); this.emit('inv', o.k); this.emit('orders'); return v; }
  dropOrder(id) { this.orders = this.orders.filter(o => o.id !== id); this.ordT = 20; this.emit('orders'); }
  // --- görev
  quest() { return QUESTS[this.q]; }
  qProg() { const q = this.quest(); if (!q) return 1; return Math.min(1, (this.st[q.k] || 0) / q.n); }
  claim() { const q = this.quest(); if (!q || this.qProg() < 1) return false; this.q++; this.earn(q.r); this.dirtyQ = true; this.emit('quest', q); return true; }
  // --- anka
  buyAnka() { const a = ANKA[this.anka]; if (!a || !this.pay(a.c, a.i)) return false; this.anka++; this.st.anka = this.anka; this.dirtyQ = true; this.emit('anka', this.anka); return true; }
  chunkCost() { return CHUNK_COST[Math.min(CHUNK_COST.length - 1, this.f.owned() - 1)]; }
  buyChunk(i) { if (this.f.chunks[i] || !this.f.chunkAdj(i) || !this.pay(this.chunkCost())) return false; this.f.chunks[i] = 1; this.f.ver++; this.emit('chunk', i); return true; }
  // --- zaman
  tick(dt) { this.t += dt; this.ordT -= dt; if (this.ordT <= 0 && this.orders.length < 3) { this.newOrder(); this.ordT = 45; } if (this.res.fabrika) this.f.tick(dt); if (this.dirtyQ) { this.dirtyQ = false; this.emit('q'); } }
  save() { const { money, inv, up, res, mk, st, q, orders, ordT, ordN, anka, frac, crane, craneOn, seen, set, t, started } = this; return { v: SAVE_V, money, inv, up, res, mk, st, q, orders, ordT, ordN, anka, frac, crane, craneOn, seen, set, t, started, last: Date.now(), rate: this.f.rate(), f: this.f.save() }; }
  load(s) { if (!s || s.v !== SAVE_V) return; for (const k of ['money', 'inv', 'up', 'res', 'mk', 'st', 'q', 'orders', 'ordT', 'ordN', 'anka', 'frac', 'crane', 'craneOn', 'seen', 't', 'started', 'last', 'rate']) if (s[k] !== undefined) this[k] = s[k]; if (s.set) Object.assign(this.set, s.set); if (!(this.money >= 0)) this.money = 0; for (const k of Object.keys(this.inv)) if (!ITEMS[k] || !(this.inv[k] >= 0)) delete this.inv[k]; this.orders = this.orders.filter(o => ITEMS[o.k]); if (this.crane && !SCRAPS[this.crane]) this.crane = null; if (s.f) this.f.load(s.f); }
  // çevrimdışı kazanç: fabrikanın dakikalık net geliri, en çok 8 saat, %50 verim
  offline(now = Date.now()) { const s = Math.min(8 * 3600, Math.max(0, (now - this.last) / 1000)); this.last = now; if (s < 120 || !(this.rate > 0)) return null; const v = Math.round(this.rate * s / 60 * 0.5); if (v < 1) return null; return { s, v }; }
}
export { SCRAP_IDS };
