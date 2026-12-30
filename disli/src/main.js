// DİŞLİ — açılış, döngü ve sahneler arası bağ
import { createStage } from './stage.js';
import { Atlas } from './builder.js';
import { innerTiles } from './textures.js';
import { BUILD } from './scraps.js';
import { ShredView } from './shredview.js';
import { FactoryView } from './factoryview.js';
import { Game } from './game.js';
import { Play } from './play.js';
import { UI, num } from './ui.js';
import { Audio } from './audio.js';
import { ITEMS, SCRAPS, SCRAP_IDS, BLD, MK, ANKA } from './data.js';
import { isProc } from './factory.js';
import { itemGeo, protoGeo, renderIcons } from './items3d.js';
import { BM } from './bldmodels.js';
import { box, merge, finMat } from './geo.js';
const KEY = 'disli.v1', wait = () => new Promise(r => setTimeout(r, 0));
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } }, del() { try { localStorage.removeItem(KEY); } catch (e) { } } };

class App {
  constructor(save) { this.G = new Game(save); this.audio = new Audio(); this.audio.setVol(this.G.set.snd, this.G.set.mus); this.tab = 'shred'; this.started = false; this.icons = {}; this.protos = {}; this.fl = null; this.saveT = 0; this.last = 0; }
  async boot() {
    const lt = document.getElementById('lt'), say = t => { if (lt) lt.textContent = t; return wait(); };
    try { await Promise.all(['400 20px "Disli Tabela"', '500 20px Rubik', '700 20px Rubik'].map(f => document.fonts.load(f, 'DİŞLİ ğüşöç'))); } catch (e) { }
    const st = this.st = createStage(document.getElementById('c')); await say('Hurdalar yığılıyor...'); const at = this.at = new Atlas(2048); innerTiles(at); let i = 0; for (const k of Object.keys(BUILD)) { this.protos[k] = BUILD[k](at); if (++i % 6 === 0) await say(['Paletler çakılıyor...', 'Piyano akort ediliyor...', 'UFO saklanıyor...'][(i / 6 | 0) % 3]); }
    await say('Dişliler takılıyor...'); this.play = new Play(this); const v = this.v = new ShredView(st, at, { events: (e, d, w) => this.play.events(e, d, w), jam: () => { if (!this.play.demo) this.audio.fx('jam'); } }); if (this.G.mk > 1) v.buildMachine(this.G.mk);
    await say('Boyalar kuruyor...'); this.mkIcons(); this.ui = new UI(this); this.resize = this.resize.bind(this); st.onResize = () => this.resize(); st.resize(); this.quality(); addEventListener('resize', () => st.resize()); addEventListener('orientationchange', () => setTimeout(() => st.resize(), 250));
    this.wire(); if (this.G.res.fabrika) this.mkFactory(); this.play.demo = true; this.title(); const L = document.getElementById('load'); L.style.opacity = 0; setTimeout(() => L.remove(), 420); this.last = performance.now(); requestAnimationFrame(t => this.loop(t)); window.ready = true;
  }
  mkIcons() {
    const v = this.v, L = [], sg = this.sg = {}; for (const k in ITEMS) L.push({ k, geo: itemGeo(k), mat: v.mat, el: 0.45, az: 0.55 }); for (const k of SCRAP_IDS) { const g = protoGeo(this.protos[k], SCRAPS[k].rot); g.computeBoundingBox(); const b = g.boundingBox; sg[k] = { geo: g, size: [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z] }; L.push({ k: 'b:' + k, geo: g, mat: v.sm.mat, el: 0.32, az: 0.5, fit: 0.9 }); }
    for (const t in BM) { if (t === 'kopru') continue; const M = BM[t], q = M.s().slice(); for (const p of M.p) for (const g of p.g().flat(9)) q.push(g.clone().translate(...p.at)); L.push({ k: 'B:' + t, geo: merge(q), mat: v.mat, el: 0.5, az: 0.65 }); }
    L.push({ k: 'B:band', geo: merge([box(1.6, 0.2, 0.1, 0, 0.11, 0.46, '#3a4a4f', 'paint'), box(1.6, 0.2, 0.1, 0, 0.11, -0.46, '#3a4a4f', 'paint'), box(1.6, 0.06, 0.11, 0, 0.24, 0.46, '#ffbe2e', 'paint'), box(1.6, 0.06, 0.11, 0, 0.24, -0.46, '#ffbe2e', 'paint'), box(1.6, 0.12, 0.84, 0, 0.1, 0, '#4a4752', 'matte'), ...[-0.5, 0, 0.5].flatMap(x => [box(0.32, 0.02, 0.09, x, 0.17, 0.12, '#fff1d2', 'matte', [0, 0.75, 0]), box(0.32, 0.02, 0.09, x, 0.17, -0.09, '#fff1d2', 'matte', [0, -0.75, 0])])]), mat: v.mat, el: 0.75, az: 0.6 });
    Object.assign(this.icons, renderIcons(this.st, L, 128)); this.icons['B:del'] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 6l22 22-22 30L10 28z" fill="#e0402f" stroke="#1f1b24" stroke-width="4" stroke-linejoin="round"/><path d="M23 23l18 18M41 23L23 41" stroke="#fff1d2" stroke-width="7" stroke-linecap="round"/></svg>');
  }
  async mkBadges() { // fabrikadaki uçan simge rozetleri
    const c = this.badges; const g = c.getContext('2d'), keys = Object.keys(this.bi); await Promise.all(keys.map(async k => { const i = this.bi[k], x = (i % 8) * 64, y = ((i / 8) | 0) * 64; const S = { '!': ['#ffbe2e', '#1f1b24', '!'], '$': ['#e0402f', '#fff', '₺'], '#': ['#ff8a2a', '#1f1b24', '■'], z: ['#1f1b24', '#ffe14a', 'ϟ'] }[k]; const im = S ? null : new Image(); if (im) { im.src = this.icons[k]; try { await im.decode(); } catch (e) { return; } } g.fillStyle = '#1f1b24'; g.beginPath(); g.arc(x + 32, y + 32, 30, 0, 7); g.fill(); g.fillStyle = S ? S[0] : '#fff1d2'; g.beginPath(); g.arc(x + 32, y + 32, 26, 0, 7); g.fill(); if (S) { g.fillStyle = S[1]; g.textAlign = 'center'; g.textBaseline = 'middle'; if (k === 'z') { g.beginPath(); g.moveTo(x + 36, y + 11); g.lineTo(x + 18, y + 36); g.lineTo(x + 30, y + 36); g.lineTo(x + 26, y + 53); g.lineTo(x + 46, y + 27); g.lineTo(x + 34, y + 27); g.fill(); } else if (k === '#') { g.fillRect(x + 20, y + 20, 24, 24); } else if (k === '$') { g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(x + 32, y + 32, 14, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 16, y + 48); g.lineTo(x + 48, y + 16); g.stroke(); } else { g.font = '400 46px "Disli Tabela"'; g.fillText(S[2], x + 32, y + 35); } } else g.drawImage(im, x + 7, y + 7, 50, 50); })); if (this.f) this.f.badge.material.uniforms.t.value.needsUpdate = true; }
  mkFactory() {
    if (this.f) return; this.badges = document.createElement('canvas'); this.badges.width = this.badges.height = 512; this.bi = {}; let i = 0; for (const k in ITEMS) this.bi[k] = i++; for (const k of SCRAP_IDS) this.bi['b:' + k] = i++; for (const k of ['!', '$', '#', 'z']) this.bi[k] = i++;
    const sm = this.v.sm.mat, A = this.audio, ui = this.ui; this.f = new FactoryView(this.st, this.G, { badges: this.badges, bi: this.bi, proto: k => this.sg[k], softMat: sm }, { belt: () => A.fx('belt'), placed: () => { A.fx('place'); this.buzz(10); }, no: m => ui.no(m), select: e => { if (e) { A.fx('open'); ui.inspect(e); } }, anka: () => { A.fx('open'); ui.ankaDlg(); }, chunk: c => { A.fx('open'); ui.chunk(c); }, deleted: () => { A.fx('place'); this.buzz(8); } }); this.f.resize(this.st.w, this.st.h); this.mkBadges();
  }
  wire() {
    const G = this.G, c = this.st.r.domElement; G.on('res', k => { if (k === 'fabrika') this.mkFactory(); this.ui.shelf(); this.ui.palette(); this.save(); }).on('mk', () => { this.ui.shelf(); }).on('built', () => { }).on('crafted', () => { }).on('chunk', () => this.save());
    c.addEventListener('pointerdown', e => { this.audio.init(); if (!this.started) return; try { c.setPointerCapture(e.pointerId); } catch (x) { } if (this.tab === 'factory') this.f.down(e.pointerId, e.clientX, e.clientY); else if (this.tab === 'shred' && !this.gp) { if (this.v.pointerDown(e.clientX, e.clientY)) { this.gp = e.pointerId; this.audio.fx('pick', 1); } } });
    c.addEventListener('pointermove', e => { if (this.tab === 'factory') this.f.move(e.pointerId, e.clientX, e.clientY); else if (this.gp === e.pointerId) this.v.pointerMove(e.clientX, e.clientY); });
    const up = (e, x) => { if (this.f && this.f.ptr.has(e.pointerId)) this.f.up(e.pointerId, x); if (this.gp === e.pointerId) { this.gp = null; this.v.pointerUp(); } }; c.addEventListener('pointerup', e => up(e, false)); c.addEventListener('pointercancel', e => up(e, true)); c.addEventListener('contextmenu', e => e.preventDefault()); c.addEventListener('wheel', e => { if (this.tab === 'factory') { e.preventDefault(); this.f.zoomAt(e.clientX, e.clientY, Math.exp(e.deltaY * 0.0012)); } }, { passive: false });
    addEventListener('keydown', e => { if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return; if (e.code === 'Space' && this.tab === 'shred' && this.started) { e.preventDefault(); this.gas(true); } if (e.code === 'Escape' && !this.ui.lockM) { this.ui.close(); this.fmode(null); } if (e.code === 'KeyR' && this.f && this.f.mode && this.f.mode.r !== undefined) this.f.mode.r = (this.f.mode.r + 1) % 4; }); addEventListener('keyup', e => { if (e.code === 'Space') this.gas(false); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.save(); this.audio.suspend(); this.hid = Date.now(); this.gas(false); } else { this.audio.resume(); this.last = performance.now(); if (this.hid && this.started) { const s = (Date.now() - this.hid) / 1000; this.hid = 0; if (s >= 120) { const G = this.G; G.rate = G.f.rate(); const o = G.offline(); if (o) this.ui.offline(o); } else if (G.res.fabrika) this.catchUp = Math.min(60, s); } } }); addEventListener('pagehide', () => this.save());
    for (const n of ['touchstart', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (n !== 'touchstart' || (e.touches.length > 1 && e.target === c)) e.preventDefault(); }, { passive: false });
  }
  title() { const e = document.createElement('div'); e.id = 'title'; const back = this.G.t > 5; e.innerHTML = `<div><h1>DİŞLİ</h1><p>Hurdadan Fabrikaya</p></div><div><button class="btn">${back ? 'DEVAM ET' : 'BAŞLA'}</button><small>Sesi aç, daha güzel.</small></div>`; this.ui.u.append(e); for (const s of ['#hud', '#quest', '#raws', '#nav', '#shred']) document.querySelector(s).style.visibility = 'hidden'; e.querySelector('button').onclick = () => { this.audio.init(); this.start(e); }; }
  start(e) {
    e.style.pointerEvents = 'none'; e.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.15)' }], { duration: 380, fill: 'forwards' }).onfinish = () => e.remove(); for (const s of ['#hud', '#quest', '#raws', '#nav', '#shred']) document.querySelector(s).style.visibility = ''; this.play.flush(); this.play.demo = false; this.play.crT = 1; this.started = true; this.audio.fx('big'); this.v.shake = 0.15; this.ui.go('shred'); this.resize(); const o = this.G.offline(); if (o) setTimeout(() => this.ui.offline(o), 500); else if (this.G.q === 0 && this.G.t < 5) setTimeout(() => this.ui.talk(), 450); this.save();
  }
  resize() { const { w, h } = this.st, n = this.started ? [0.2, (64 + 112 + 24) / h] : [0.27, 0.2]; const s = this.ui.u.querySelector('#shelf'); if (this.started && s && s.offsetHeight) { const r = s.getBoundingClientRect(); n[1] = (h - r.top - 12) / h; const q = document.getElementById('raws').getBoundingClientRect(); n[0] = h > 620 ? (q.bottom + 2) / h : 0.12; if (!q.height) n[0] = h < 480 ? 0.03 : Math.min(0.24, 118 / h); } this.v.resize(w, h, n[0], n[1]); if (this.f) this.f.resize(w, h); this.ui.hint(); }
  view(t) { if (t === this.tab) return; if (this.tab === 'shred' && this.started && !this.play.demo) this.play.flush(); this.tab = t; if (t === 'factory') this.mkFactory(); if (t === 'shred') this.resize(); }
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); if (document.hidden) return; const ms = Math.min(1000, now - this.last); this.last = now; const dt = Math.min(0.1, ms / 1000); this.st.tick(ms); this.frame(dt);
  }
  frame(dt, draw = true) {
    const G = this.G, shred = this.tab === 'shred';
    if (this.started) { let t = dt; if (this.catchUp > 0) { const c = Math.min(this.catchUp, 1); this.catchUp -= c; t += c; } while (t > 1e-6) { const s = Math.min(0.034, t); G.tick(s); t -= s; } this.saveT += dt; if (this.saveT > 6) { this.saveT = 0; this.save(); } }
    this.play.tick(dt, shred); if (shred) { this.v.update(dt); if (draw) this.v.render(); } else if (this.tab === 'factory') { this.f.update(dt); if (draw) this.f.render(); const E = this.f.evOut; for (const e of E) if (e.t === 'shred' && Math.random() < 0.5) this.audio.crunch([0, 1, 2][(Math.random() * 3) | 0], 0.35, 0); else if (e.t === 'made' && Math.random() < 0.3) this.audio.fx('belt'); }
    if (this.started) { this.audio.tickMusic(shred ? (this.play.fz > 0 ? 1 : this.play.combo / 125) : this.tab === 'factory' ? 0.45 : 0.15); this.ui.tick(dt); }
  }
  // --- arayüzün çağırdıkları
  gas(b) { this.play.gas = b; } buzz(ms, soft) { if (this.G.set.vib && navigator.vibrate && this.started) try { navigator.vibrate(ms | 0); } catch (e) { } } busy() { return this.v.objs.size > 0; }
  tossScrap(k) { this.audio.init(); if (this.play.toss(k)) { this.buzz(8); this.ui.hint(); } } holdScrap(k, x, y) { const r = this.play.hold(k, x, y - 40); if (r) this.ui.hint(); return r; } dropScrap() { this.v.pointerUp(); }
  unselect() { if (this.f) this.f.sel = null; }
  fmode(m) { if (!this.f) return; if (m && m.t !== 'band' && m.t !== 'del' && !m.mv) m.r = this.lr || 0; this.f.setMode(m); this.ui.modeUI(m); }
  fmove(e) { const m = { t: e.t, r: e.r, x: e.x, y: e.y, mv: e.id, ign: e.id }; this.f.setMode(m); this.ui.modeUI(m); }
  fplace() {
    const m = this.f.mode, F = this.G.f; if (!m) return; const B = BLD[m.t]; if (!F.canPlace(m.t, m.x, m.y, m.ign)) { this.ui.no('Buraya sığmıyor'); return; } this.lr = m.r;
    if (m.mv) { const e = F.ents.get(m.mv); if (e) { const c = F.cfg(e); F.remove(e.id, true); const n = F.place(m.t, m.x, m.y, m.r, c); if (n) n._in = 0; } this.audio.fx('place'); this.fmode(null); return; }
    if (!this.G.can(B.c, B.i)) { this.ui.no(this.G.money < B.c ? 'Para yetmiyor' : 'Malzeme eksik. Tezgâhta üret.'); return; } const e = F.buy(m.t, m.x, m.y, m.r); if (!e) return; e._in = 0; this.audio.fx('place'); this.buzz(20); this.f.fx.burst(e.x + e.w / 2, 0.3, e.y + e.h / 2, 14, ['#fff1d2', '#d8cbb0', '#ffbe2e'], 4, 0.12); for (let i = 0; i < 8; i++) this.f.fx.puff(e.x + e.w / 2 + Math.cos(i * 0.785) * e.w * 0.6, 0.2, e.y + e.h / 2 + Math.sin(i * 0.785) * e.h * 0.6, 0.4, '#fff3dc', 0.55, 0.7, 0.4, 1.4);
    this.fmode(null); if (isProc(e.t) || ['rampa', 'depocik', 'suzgec'].includes(e.t)) setTimeout(() => { if (F.ents.has(e.id)) { this.f.sel = e.id; this.ui.inspect(e); } }, 380);
  }
  newMk() { const mk = this.G.mk; for (const k of SCRAP_IDS) if (SCRAPS[k].lv === mk) this.ui.newS.add(k); this.ui.go('shred'); const nw = document.querySelector('.sc.new'); if (nw) nw.parentNode.scrollLeft = nw.offsetLeft - 20; this.v.buildMachine(mk); this.audio.fx('big'); this.v.shake = 0.4; this.v.zoomTo = 1; setTimeout(() => { this.v.zoomTo = 0; }, 1400); this.buzz(70); for (let i = 0; i < 5; i++) this.v.fx.sparks((i - 2) * 0.8, 0.8, 0, 16, 8, [1, 0.8, 0.3], 0.9); this.ui.pop('Mk' + mk + '!', this.st.w / 2, this.st.h * 0.4, '#ffd34a', 92, 1700); setTimeout(() => this.ui.toast('Yeni hurdalar: ' + SCRAP_IDS.filter(k => SCRAPS[k].lv === mk).map(k => SCRAPS[k].n).join(', '), 3600), 1300); this.save(); }
  seeAnka() { if (!this.f) return; this.f.focus(this.f.AX, this.f.AZ, 34, 0.42, 3.4); this.f.follow = this.G.anka >= 5; }
  ankaUp() {
    const n = this.G.anka, a = ANKA[n - 1]; this.audio.fx('big'); this.buzz(100); if (!this.G.res.fabrika) this.ui.lab(true); else { this.mkFactory(); this.ui.go('factory'); this.seeAnka(); const f = this.f.fx, x = this.f.AX, z = this.f.AZ; for (let i = 0; i < 6; i++) setTimeout(() => { f.sparks(x + (Math.random() - 0.5) * 4, 1 + Math.random() * 4, z + 1, 26, 8, [1, 0.8, 0.3], 1.1); f.burst(x, 3, z + 1, 14, ['#e0402f', '#ffbe2e', '#0f8f8c', '#fff1d2'], 8, 0.2, { life: 2.5 }); }, 500 + i * 220); }
    this.ui.toast(`${a.n} tamam! ${a.b}.`, 4000); this.save(); if (n >= 5) setTimeout(() => this.finale(), 6500);
  }
  finale() { const G = this.G, h = Math.floor(G.t / 3600), m = Math.floor(G.t % 3600 / 60); this.audio.fx('quest'); this.ui.modal(`<div style="text-align:center"><h2 style="font-size:38px">ANKA UÇTU!</h2><p>Bir paletle başladın. ${num(G.st.shred || 0)} hurda, ${num(G.st.crafted || 0)} el işi, ${num(G.st.auto || 0)} fabrika parçası sonra gökyüzünde kendi kuşun var.</p><p>Süre: ${h ? h + ' saat ' : ''}${m} dakika. Fabrika senin, oyun sürüyor.</p></div><div class="acts"><button class="btn y" id="gb">Göğe bak</button></div>`, 1); document.getElementById('gb').onclick = () => { this.ui.close(); if (!G.res.fabrika) return; this.mkFactory(); this.ui.go('factory'); this.seeAnka(); }; }
  vol() { this.audio.setVol(this.G.set.snd, this.G.set.mus); }
  quality() { const q = this.G.set.q, s = this.st; s.auto = q === 0; if (q === 1) { s.q = 0.55; s.r.shadowMap.enabled = false; } else { s.q = 1; if (!s.r.shadowMap.enabled) s.r.shadowMap.enabled = true; } s.resize(); for (const x of [this.v, this.f]) if (x) x.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  save() { if (!this.started || this.dead) return; store.set(this.G.save()); }
  exportSave() { return 'DISLI1.' + btoa(unescape(encodeURIComponent(JSON.stringify(this.G.save())))); }
  importSave(t) { try { t = t.trim(); if (!t.startsWith('DISLI1.')) return false; const s = JSON.parse(decodeURIComponent(escape(atob(t.slice(7))))); if (s.v !== 1 || !s.inv) return false; new Game(s); this.dead = true; store.set(s); this.swap(s); return true; } catch (e) { return false; } }
  reset() { this.dead = true; store.del(); this.swap(null); }
  swap(s) { this.audio.suspend(); location.reload(); }
}
function go(snap) { const app = window.DISLI = new App(snap || store.get()); app.boot().catch(e => { const l = document.getElementById('lt'); if (l) l.textContent = 'Bu tarayıcı oyunu açamadı. WebGL 2 destekli bir tarayıcı dene.'; console.error(e); }); try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => app.G.save()); } catch (e) { } }
try { const h = window.claude && window.claude.hot; if (h && h.ready) h.ready(go); else go(); } catch (e) { go(); }
