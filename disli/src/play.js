// Parçalama oynanışı: ganimet, kombo, çılgın mod, gaz, eşyaya özel sürprizler.
import { M } from './soft.js';
import { SCRAPS, SCRAP_IDS, ITEMS } from './data.js';
import { BELTY, SCANZ } from './soft.js';
const C = [0, 0, 0], R = Math.random, pickR = a => a[(R() * a.length) | 0];
const RESM = { [M.WOOD]: 'wood', [M.METAL]: 'metal', [M.STEEL]: 'metal', [M.PLASTIC]: 'plastic', [M.GLASS]: 'glass', [M.RUBBER]: 'rubber', [M.FABRIC]: 'fabric', [M.COPPER]: 'copper', [M.EWASTE]: 'ewaste', [M.GOLD]: 'gold' };
// malzeme başına parça renkleri
const COL = { [M.WOOD]: ['#d9a765', '#b57f43', '#f0cf98'], [M.METAL]: ['#cfd6dc', '#9aa3ab'], [M.STEEL]: ['#aeb8c0', '#77818a'], [M.PLASTIC]: ['#fff1d2', '#ff7a5c', '#5cc8d0'], [M.GLASS]: ['#d8fbff', '#a5e8f2', '#ffffff'], [M.RUBBER]: ['#26242b', '#3a3742'], [M.FABRIC]: ['#ffd9e2', '#e86a8a', '#fff1d2'], [M.COPPER]: ['#ff9a5a', '#d06a30'], [M.EWASTE]: ['#3fc46a', '#ffd34a', '#1f7a3f'], [M.GOLD]: ['#ffe27a', '#ffc31e', '#fff6c8'], [M.FOAM]: ['#fffdf2', '#fff1b8'], [M.FOOD]: ['#ff4a4a', '#4fc34a', '#ffd9d9'], [M.GOO]: ['#7dff5a', '#3fe07a'] };
const PCOL = { [M.WOOD]: '#ffd9a0', [M.METAL]: '#f1f5f8', [M.STEEL]: '#dfe9f0', [M.PLASTIC]: '#ffe9c2', [M.GLASS]: '#c8f8ff', [M.RUBBER]: '#ffd0b8', [M.FABRIC]: '#ffc2d2', [M.COPPER]: '#ffb27a', [M.EWASTE]: '#a8ffb8', [M.GOLD]: '#ffe066', [M.FOAM]: '#fffbe0', [M.FOOD]: '#ff9a9a', [M.GOO]: '#a8ff8a' };
const PAINT = ['#e0402f', '#ff5a48', '#ffbe2e', '#c22f22'], SODA = ['#e0402f', '#2bb6ff', '#ffbe2e', '#3fc46a', '#b45cff'], KEYS = 'QWERTYUIOPĞÜASDFGHJKLŞİ';

export class Play {
  constructor(app) {
    this.a = app; this.G = app.G; this.combo = 0; this.grace = 0; this.fz = 0; this.heat = 0; this.over = 0; this.gas = false; this.demo = false; this.batch = {}; this.bt = 0; this.popT = 0; this.vibT = 0; this.crT = 1; this.bgT = 0; this.pickN = 0; this.pickT = 0; this.defs = {}; this.int = 0; this.noteT = 0; this.sayT = 0;
  }
  // hurda tanımı: hücre malzemesine göre ganimet tablosu
  def(id) {
    if (this.defs[id]) return this.defs[id]; const s = SCRAPS[id], p = this.a.protos[id], n = {}; for (let c = 0; c < p.cells; c++) { const r = RESM[p.cm[c]]; if (r && s.y[r]) n[r] = (n[r] || 0) + 1; }
    const all = {}, per = {}; for (const r in s.y) if (n[r]) per[r] = s.y[r] / n[r]; else all[r] = s.y[r] / p.cells; return this.defs[id] = { id, rot: s.rot, hard: s.hard, per, all, cw: (13 + 5 * s.lv + Math.min(20, p.cells / 20)) / p.cells };
  }
  get mult() { return this.fz > 0 ? 2.5 : 1 + this.combo / 100; }
  objs() { return this.a.v.objs; }
  // --- atma
  room(id) { const v = this.a.v, p = this.a.protos[id], S = v.soft; if (S.cfreeN < p.cells * 1.15 + 60 || S.nfreeN < p.nodes * 2.2 + 300) return -1; const t = S.top(); if (t > 4.4 || S.topN > 900) return -1; return Math.max(3.7, t + 0.35); }
  pay(id) { const G = this.G; if (G.money >= SCRAPS[id].c) return G.buyScrap(id); if (id === 'palet' && !this.objs().size) { let v = G.money; for (const k in G.inv) v += G.count(k) * G.price(k); if (v < 12) { this.a.ui.toast('Rıfat Usta: “Bu palet benden, evlat.”', 2400); return true; } } return false; }
  toss(id, x, quiet) {
    const v = this.a.v, y = this.room(id); if (y < 0) { if (!quiet) this.a.ui.no('Hazne dolu, dişlilere zaman ver'); return 0; } if (!this.demo && !this.pay(id)) { if (!quiet) this.a.ui.no('Para yetmiyor. Pazarda parça sat.'); return 0; }
    const o = v.spawn(this.def(id), this.a.protos[id], x ?? (R() - 0.5) * 1.1, (R() - 0.5) * 0.5, y); if (o) this.a.audio.fx('drop'); return o;
  }
  hold(id, sx, sy) {
    const v = this.a.v; if (this.room(id) < 0) { this.a.ui.no('Hazne dolu, dişlilere zaman ver'); return false; } if (!this.pay(id)) { this.a.ui.no('Para yetmiyor. Pazarda parça sat.'); return false; }
    const r = v.ray(sx, sy), x = Math.max(-1.2, Math.min(1.2, r.origin.x + r.direction.x * (r.origin.z / -r.direction.z))), o = v.spawn(this.def(id), this.a.protos[id], x, 0, 3.0); if (!o) return false; this.a.audio.fx('pick', 2); v.grabObj(o); return true;
  }
  // --- olaylar
  events(ev, dt, v) {
    const G = this.G, au = this.a.audio, fx = v.fx, demo = this.demo; let hits = 0, grind = 0, big = null, bw = -1; const fz = this.fz > 0;
    for (const e of ev) {
      const o = v.objs.get(e.obj), id = o && o.def.id;
      if (e.t === 'scan') { if (o) this.scan(e, o, v); continue; } if (e.t === 'grind') { grind++; if (R() < 0.5) au.crunch(e.m, 0.25, e.x); if (R() < 0.3) this.bits(e, fx, 1, 0.6); continue; }
      if (e.t === 'land') { if (R() < 0.35) { au.crunch(e.m, 0.15, e.x); fx.puff(e.x, e.y, e.z, 0.16, '#d8cbb0', 0.22, 0.5, 0.3, 0.8); } continue; }
      if (e.t !== 'bite' && e.t !== 'tear' && e.t !== 'pass') continue;
      hits++; const w = (e.t === 'tear' ? 1.3 : e.t === 'pass' ? 0.55 : 1) * Math.min(2, 0.4 + e.s * 3); au.crunch(e.m, w * (fz ? 1.2 : 0.8), e.x); this.bits(e, fx, fz ? 4 : e.t === 'pass' ? 1 : 3, 1);
      if (o) { o.bit++; o.t = v.t; if (o.cu === undefined) o.cu = 0; if (o.cu < 1.5 && !fz) { const g = o.def.cw * (this.turbo ? 1.5 : 1) * 0.8; o.cu += g / (o.def.cw * o.total); this.combo = Math.min(100, this.combo + g); this.grace = 1.0 + 0.25 * G.lv('kombo'); } if (o.bit === 3) this.first(id, e, v, o); if (id === 'varil' && !o.boom && o.bit > o.total * 0.16) this.boom(e, v, o); this.own(e, id, v, o); if (w > bw) { bw = w; big = e; big.id = id; } }
    }
    this.int += hits; this.popT -= dt; this.int *= Math.pow(0.02, dt); v.shake = Math.max(v.shake, Math.min(fz ? 0.09 : 0.045, hits * 0.006));
    if (big && this.popT <= 0 && this.int > 2) { this.popT = (fz ? 0.2 : 0.42) + R() * 0.25; const [x, y] = v.toScreen(big.x, big.y + 0.7, big.z), k = Math.min(1, this.int / 16); if (!demo || R() < 0.4) this.a.ui.pop(pickR(SCRAPS[big.id].pop), x + (R() - 0.5) * 130, y - 20 - R() * 70, PCOL[big.m] || '#fff', 26 + k * 26 + (fz ? 8 : 0), 620); }
    if (hits > 1) { this.vibT -= dt; if (this.vibT <= 0) { this.vibT = 0.09; this.a.buzz(Math.min(16, 4 + hits * 1.5), 1); } }
    this.ct = (this.ct || 0) + ((hits > 0 || grind > 0 ? 1 : 0) - (this.ct || 0)) * Math.min(1, dt * 7);
  }
  bits(e, fx, n, k) {
    const m = e.m, x = e.x, y = Math.max(e.y, -0.2), z = e.z;
    if (m === M.METAL || m === M.STEEL) { fx.sparks(x, y, z, n + 1, 5.5 * k, [1, 0.72, 0.3], 0.4); if (R() < 0.35) fx.burst(x, y, z, 1, COL[m], 3.2, 0.06); } else if (m === M.COPPER) { fx.sparks(x, y, z, n, 5 * k, [1, 0.5, 0.2], 0.45); fx.burst(x, y, z, 1, COL[m], 3.2, 0.05, { th: 0.2 }); }
    else if (m === M.GLASS) fx.burst(x, y, z, n + 1, COL[m], 4.4 * k, 0.07, { life: 1.2 }); else if (m === M.EWASTE) { fx.burst(x, y, z, n, COL[m], 3.6 * k, 0.055); if (R() < 0.3) fx.sparks(x, y, z, 3, 6, [0.4, 0.8, 1], 0.25); } else if (m === M.GOLD) { fx.sparks(x, y, z, n + 1, 4 * k, [1, 0.9, 0.35], 0.6); fx.burst(x, y, z, n, COL[m], 3.6, 0.06); }
    else if (m === M.FABRIC || m === M.FOAM) { fx.burst(x, y, z, n, COL[m], 2.4 * k, 0.09, { life: 2 }); if (R() < 0.25) fx.puff(x, y, z, 0.3, '#fff3e0', 0.3, 0.9, 0.7, 1); } else if (m === M.RUBBER) { fx.burst(x, y, z, 1, COL[m], 3 * k, 0.08); if (R() < 0.14) fx.puff(x, y, z, 0.25, '#55505c', 0.3, 0.8, 0.8, 1.1); }
    else if (m === M.WOOD) { fx.burst(x, y, z, n, COL[m], 3.6 * k, 0.085, { th: 0.25 }); if (R() < 0.14) fx.puff(x, y, z, 0.24, '#e8c99a', 0.28, 0.8, 0.5, 1); } else fx.burst(x, y, z, n, COL[m], 3.6 * k, 0.075);
  }
  // eşyanın ilk ısırığı
  first(id, e, v, o) {
    const au = this.a.audio, fx = v.fx, say = (t, c, s = 44) => { const [x, y] = v.toScreen(e.x, 1.6, e.z); this.a.ui.pop(t, x, y - 40, c, s, 1100); };
    switch (id) {
      case 'ordek': au.fx('quack'); say('VAAAK!', '#ffe14a'); break; case 'bisiklet': au.fx('bell'); say('ZIRRR!', '#e8f4ff'); break; case 'araba': au.fx('horn'); say('DÜÜÜÜT!', '#ffd34a', 54); v.slow = 0.35; break; case 'atari': au.fx('chip'); say('GAME OVER', '#7dff9a', 48); break;
      case 'tv': au.fx('zap'); au.crunch(M.GLASS, 2, 0); v.slow = 0.5; v.shake = 0.22; fx.sparks(0, 1.2, 0, 26, 8, [0.6, 0.85, 1], 0.5); fx.burst(0, 1.2, 0.3, 26, ['#d8fbff', '#9fe0ee'], 5, 0.08); break;
      case 'buzdolabi': au.fx('cold'); for (let i = 0; i < 16; i++) fx.puff((R() - 0.5) * 2, 0.8 + R(), R() - 0.3, 0.5, '#e8fbff', 0.45, 1.8, 0.2, 1.4); break; case 'jet': au.fx('jet'); v.shake = 0.25; say('VUUUUU!', '#cfe8ff', 56); break; case 'uydu': au.fx('beep'); say('BİP... BİP...', '#a8ffb8'); break; case 'ufo': au.fx('ufo'); v.slow = 0.5; say('VIUUUV!', '#8aff6a', 56); break; case 'lastik': say('FIŞŞŞŞ!', '#ffd0b8'); au.hiss(0.9, 0.2, 3000); break; case 'kasa': say('KLANK!', '#e8f0f6', 52); v.shake = 0.18; break; case 'koltuk': for (let i = 0; i < 5; i++) fx.puff((R() - 0.5) * 1.6, 1.2, 0.2, 0.4, '#f0e2c8', 0.4, 1.2, 0.5, 1.2); break; case 'piyano': say('DAN DUN!', '#fff1d2', 50); for (const n of [0, 2, 4, 7]) au.key(n, 0.4); break;
    }
  }
  boom(e, v, o) { o.boom = 1; const fx = v.fx; this.a.audio.fx('boom'); v.slow = 0.75; v.shake = 0.6; v.fire.intensity = 60; v.soft.blast(e.x, 0.5, e.z, 2.6, 7); fx.sparks(e.x, 0.8, e.z, 60, 10, [1, 0.6, 0.15], 0.8); for (let i = 0; i < 22; i++) fx.puff(e.x + (R() - 0.5) * 1.4, 0.6 + R() * 1.4, e.z + (R() - 0.5), 0.5 + R() * 0.4, i % 3 ? '#ff8a2a' : '#4a4048', 0.7, 0.9 + R() * 0.8, 1.8, 1.8); const [x, y] = v.toScreen(e.x, 1.5, e.z); this.a.ui.pop('BOOOOM!', x, y, '#ffbe2e', 70, 1300); this.a.buzz(120); this.combo = Math.min(100, this.combo + 15); }
  own(e, id, v, o) {
    const w = e.own; if (!w) return; const au = this.a.audio, fx = v.fx, n = v.t;
    if (w === 2) { if (n - this.noteT > 0.045) { this.noteT = n; if (id === 'gitar') au.string(e.side, 0.4); else au.key(e.side, 0.34); if (R() < 0.3) { const [x, y] = v.toScreen(e.x, 1.2, e.z); this.a.ui.pop('♪', x + (R() - 0.5) * 90, y - 40, pickR(['#ffd34a', '#8fe0dc', '#ff9a9a']), 34, 800); } } }
    else if (w === 1) { fx.burst(e.x, Math.max(0.3, e.y), e.z, 9, PAINT, 5.2, 0.12, { life: 1.7 }); if (n - this.sayT > 0.5) { this.sayT = n; au.fx('splash'); this.a.ui.splat('#e0402f'); } }
    else if (w === 3) { if (o.bit % 2 === 0) { const c = SODA[e.side % 5]; for (let i = 0; i < 5; i++) fx.puff(e.x, 0.4, e.z, 0.2, c, 0.6, 0.7, 2.4, 1.1, 1.4); fx.burst(e.x, 0.4, e.z, 5, [c, '#fff'], 5, 0.05); if (n - this.sayT > 0.16) { this.sayT = n; au.fx('fizz'); } } }
    else if (w === 4) { fx.burst(e.x, 0.5, e.z, 6, ['#8fd98a', '#5ab86a', '#d8f0c8'], 4, 0.13, { life: 2.2, th: 0.06 }); if (!this.demo) { const c = Math.max(1, Math.round(SCRAPS[id].c * 0.01)); this.cash = (this.cash || 0) + c; } }
    else if (w === 5) { fx.puff(e.x, 0.6, e.z, 0.4, '#3a343c', 0.5, 1.3, 1.2, 1.5); fx.sparks(e.x, 0.5, e.z, 5, 7, [1, 0.55, 0.15], 0.5); if (id !== 'varil') v.fire.intensity = Math.max(v.fire.intensity, 18); }
    else if (w === 6) { fx.burst(e.x, 0.5, e.z, 9, COL[M.GOO], 5, 0.12, { life: 1.8 }); if (n - this.sayT > 0.4) { this.sayT = n; au.fx('ufo'); this.a.ui.splat('#6fef4a'); } } else if (w === 7) { fx.burst(e.x, 0.5, e.z, 4, COL[M.FOAM], 2.6, 0.12, { life: 2.4 }); }
    else if (w === 8) { fx.burst(e.x, 0.5, e.z, 8, COL[M.FOOD], 4.6, 0.09); if (n - this.sayT > 0.35) { this.sayT = n; au.fx('splash'); this.a.ui.pop('ŞLAP!', v.toScreen(e.x, 1, e.z)[0], v.toScreen(e.x, 1.4, e.z)[1], '#ff8a8a', 34, 600); } }
    else if (w === 10) { if (n - this.noteT > 0.07) { this.noteT = n; const [x, y] = v.toScreen(e.x, 1, e.z); this.a.ui.pop(KEYS[(R() * KEYS.length) | 0], x + (R() - 0.5) * 120, y - 30 - R() * 60, '#fff1d2', 30, 600); au.crunch(M.PLASTIC, 0.5, e.x); } }
    else if (w === 11) { fx.sparks(e.x, 0.5, e.z, 6, 5, [1, 0.9, 0.4], 0.8); if (n - this.sayT > 0.12) { this.sayT = n; au.fx('gold'); } if (!o.gd) { o.gd = 1; v.slow = 0.45; const [x, y] = v.toScreen(e.x, 1.4, e.z); this.a.ui.pop('ALTIN!', x, y, '#ffe066', 60, 1200); } }
  }
  // tartıdan geçen her hücre depoya ganimet yazar
  scan(e, o, v) {
    o.ls = v.t; o.left--; if (!this.demo) { const d = o.def, r = RESM[e.m], k = this.G.yieldMul * this.mult; if (r && d.per[r]) this.put(r, d.per[r] * k); for (const q in d.all) this.put(q, d.all[q] * k); } if (o.left <= 0) this.done(e, o, v);
  }
  put(k, a) { const n = this.G.gain(k, a); if (n > 0) this.batch[k] = (this.batch[k] || 0) + n; }
  done(e, o, v) {
    v.objs.delete(e.obj); if (this.demo) return; const G = this.G, id = o.def.id, s = SCRAPS[id]; G.scrapDone(id); const [x, y] = v.toScreen(0, BELTY + 1.9, SCANZ); const bonus = Math.max(1, Math.round((s.c * 0.12 + (this.cash || 0)) * this.mult)); this.cash = 0; G.earn(bonus); this.a.audio.fx('coin', Math.min(12, this.combo / 9)); this.a.ui.pop('+' + bonus, x + (R() - 0.5) * 60, y - 8, '#ffd34a', 30, 900);
    const l = G.lv('sans'); if (l && R() < 0.04 * l) { const n = Math.max(1, Math.round(s.c / 350)); G.add('gold', n, true); this.batch.gold = (this.batch.gold || 0) + n; v.fx.sparks(0, BELTY + 1.2, SCANZ - 0.4, 30, 6, [1, 0.9, 0.35], 0.9); this.a.audio.fx('gold'); this.a.ui.pop('HAZİNE!', x, y - 60, '#ffe066', 46, 1300); }
  }
  // inatçı son kırıntılar: silindir üstünde gezen parça hesaba geçer, sıkışan gövde ortaya itilir
  sweep(v) {
    const S = v.soft, t = v.t; for (const [id, o] of v.objs) { if (v.drag) { o.t = t; continue; } if (o.born === undefined) o.born = o.t = t; const lt = Math.max(o.ls || 0, o.t || 0, o.born);
      if (o.left <= Math.max(3, o.total * 0.12) && t - lt > 2.6) { for (let c = 0; c < S.cst.length; c++) if (S.cst[c] && S.cobj[c] === id) { S.center(c, C); v.fx.puff(C[0], C[1], C[2], 0.2, '#fff1d2', 0.5, 0.5, 0.6, 1); const e = { obj: id, m: S.cm[c] }; S.freeCell(c); S.dirty = true; this.scan(e, o, v); if (!v.objs.has(id)) break; } if (v.objs.has(id)) { o.left = 0; this.done({ obj: id }, o, v); } }
      else if (t - lt > 7) { o.t = t - 5.5; for (let q = 0; q < S.aNn; q++) { const n = S.aN[q]; if (S.nob[n] === id) { S.vz[n] -= Math.sign(S.pz[n]) * 2.2; S.vx[n] -= Math.sign(S.px[n]) * 1.2; S.vy[n] += 1.6; } } } }
  }
  // atölyeden çıkınca yolda kalanlar hesaba geçer
  flush() { const v = this.a.v; if (!this.demo) for (const [, o] of v.objs) { const f = o.left / o.total * this.G.yieldMul; const s = SCRAPS[o.def.id]; for (const k in s.y) this.G.gain(k, s.y[k] * f); this.G.scrapDone(o.def.id); } v.objs.clear(); v.soft.clear(); v.pointerUp(); this.batch = {}; this.combo = 0; this.fz = 0; this.gas = false; this.heat = 0; this.over = 0; }
  get turbo() { return (this.gas && this.over <= 0) || this.fz > 0; }
  tick(dt, seen) {
    const G = this.G, v = this.a.v, ui = this.a.ui, au = this.a.audio;
    if (seen) {
      // kombo
      if (this.fz > 0) { this.fz -= dt; this.combo = Math.max(0, this.fz / 8 * 100); if (this.fz <= 0) { this.fz = 0; this.combo = 20; v.zoomTo = 0; } if (R() < dt * 14) v.fx.sparks((R() - 0.5) * 3.6, 0.2, (R() - 0.5) * 2, 3, 8, [1, 0.6, 0.15], 0.7); v.fire.intensity = Math.max(v.fire.intensity, 20 + 8 * Math.sin(v.t * 20)); }
      else { this.grace -= dt; if (this.grace <= 0) this.combo = Math.max(0, this.combo - (9 - 0.45 * G.lv('kombo')) * dt); if (this.combo >= 100 && !this.demo) { this.fz = 8; G.stat('frenzy'); au.fx('frenzy'); v.shake = 0.3; v.zoomTo = 1; v.slow = 0.4; this.heat = 0; this.over = 0; ui.pop('ÇILGIN MOD!', innerWidth / 2, innerHeight * 0.34, '#ff8a2a', 62, 1500); this.a.buzz(80); } }
      // gaz ve ısı
      if (this.over > 0) { this.over -= dt; this.heat = Math.max(0, this.over / 2.6 * 100); if (R() < dt * 26) v.fx.puff((R() < 0.5 ? -1 : 1) * 2.3, 0.6, R() - 0.5, 0.35, '#ffffff', 0.5, 1.1, 2.4, 1.5); } else if (this.gas && this.fz <= 0) { this.heat += dt * 30 * Math.pow(0.9, G.lv('sogutma')); if (this.heat >= 100) { this.over = 2.6; au.fx('steam'); v.shake = 0.2; this.combo *= 0.5; ui.pop('MOTOR ISINDI!', innerWidth / 2, innerHeight * 0.4, '#ffb09e', 40, 1200); this.a.buzz(60); } } else this.heat = Math.max(0, this.heat - dt * 24);
      const S = v.stats, f = this.fz > 0; S.rpm = G.rpm; S.power = G.power * (f ? 1.7 : 1) * (this.over > 0 ? 0.7 : 1); S.torque = G.torque * (f ? 2 : 1); S.press = G.press + (f ? 8 : 0) + (this.gas ? 3 : 0); v.turbo = this.turbo;
      au.motor(v.soft.omega, Math.min(1, (v.loadS || 0) / (170 * S.torque)), this.ct || 0, !this.demo);
      this.swT = (this.swT || 0) - dt; if (this.swT <= 0) { this.swT = 0.5; this.sweep(v); }
      // uçan ganimet
      this.bt -= dt; if (this.bt <= 0) { this.bt = 0.2; let i = 0; for (const k in this.batch) { if (i++ > 2) break; const n = this.batch[k]; delete this.batch[k]; const [x, y] = v.toScreen((R() - 0.5) * 2.6, BELTY + 1.1, SCANZ); ui.flyItem(k, n, x, y); this.pickN = this.pickT > 0 ? Math.min(10, this.pickN + 1) : 0; this.pickT = 0.6; au.fx('pick', this.pickN); } } this.pickT -= dt;
      if (this.demo) { this.crT -= dt; if (this.crT <= 0 && v.objs.size < 2) { this.crT = 1.6; this.toss(pickR(['ordek', 'gitar', 'palet', 'tv', 'mono', 'koltuk', 'kova', 'klavye', 'camasir', 'lastik']), undefined, true); } }
      ui.shredHud(this.combo, this.mult, this.fz > 0, this.heat, this.over > 0);
    } else au.motor(0, 0, 0, false);
    // vinç: atölyedeyken gerçekten atar, değilken arka planda aynı işi yapar
    if (!this.demo && G.res.vinc && G.craneOn && G.crane && SCRAPS[G.crane] && G.scrapOpen(G.crane)) {
      const s = SCRAPS[G.crane], tw = G.res.cift ? 2 : 1; if (seen) { this.crT -= dt; if (this.crT <= 0) { this.crT = 0.5; v.soft.top(); let up = 0; if (v.soft.topN < (tw > 1 ? 260 : 90) && G.money >= s.c * 2) up = this.toss(G.crane, undefined, true); if (up) this.crT = tw > 1 ? 1 : 1.6; } } else { this.bgT += dt * tw; const T = 4.5 + s.lv * 1.8; if (this.bgT >= T) { this.bgT = Math.min(T, this.bgT - T); if (G.money >= s.c * 2 && G.buyScrap(G.crane)) { for (const k in s.y) G.gain(k, s.y[k] * G.yieldMul); G.scrapDone(G.crane); } } }
    }
  }
}
export { ITEMS, SCRAP_IDS };
