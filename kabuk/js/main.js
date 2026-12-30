// KABUK: oyun akışı. açılış → hazırlık → akıntı seçimi → yürüyüş → savaş → ganimet → hazırlık…
import { Gfx, T, U, Kit, meshOf } from './gfx.js';
import { World, ground, STOP_LEN } from './world.js';
import { Crab } from './crab.js';
import { makeFoe } from './foes.js';
import { Fx } from './fx.js';
import { Battle, STEP } from './sim.js';
import { itemGeometry, shellGeometry, makeItemMesh } from './items3d.js';
import * as A from './audio.js';
import { newRun, computeBuild, scoreBuild, autoArrange, routesFor, rollLoot, rollItem, eliteLoadout, rng32, fits, blockers, findSpot, combineKind, combine, polish, polishCost, sellValue, overflow, itemName, defOf, bumpUid, BAG_MAX } from './build.js';
import { ITEMS, SHELLS, STOPS, FOES, RARITY, TRAITS, LEGENDS, hasCell } from './data.js';
import { $, el, IC, tileHTML, cardHTML, topHTML, lineHTML, traitsHTML, statsHTML, routeCard, shellCard, lootCard, bookHTML, traitChip, fmt } from './ui.js';

const Q = new URLSearchParams(location.search), LS = 'kabuk.v1', ui = $('#ui'), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-r * dt)), smooth = t => t * t * (3 - 2 * t);
const load = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
const V = new T.Vector3(), V2 = new T.Vector3(), M4 = new T.Matrix4(), RAY = new T.Raycaster(), ND = new T.Vector2();

class Game {
  constructor() {
    const s = load(); this.meta = { seen: [], rec: [], best: 0, wins: 0, runs: 0, tips: {}, sfx: 1, mus: 1, speed: 1, ...(s.meta || {}) }; this.saved = s.run || null;
    const coarse = matchMedia('(pointer:coarse)').matches; this.q = Q.has('q') ? +Q.get('q') : this.meta.q ?? (coarse ? 1 : 2);
    this.gfx = new Gfx($('#gl'), this.q); this.world = new World(this.gfx, this.q); this.fx = new Fx(this.gfx, $('#ov'), this.q); this.crab = new Crab('oyuncu', ground); this.gfx.scene.add(this.crab.root);
    this.icons = {}; this.t = 0; this.state = 'title'; this.tw = []; this.drops = []; this.foes = new Map(); this.dying = []; this.view = null; this.pulse = 0; this.slow = 1; this.frames = []; this.keys = new Set();
    A.setVol(this.meta.sfx, this.meta.mus); this.resize(); addEventListener('resize', () => this.resize()); visualViewport?.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => { A.suspend(document.hidden); this.last = 0; }); addEventListener('pointerdown', () => A.unlock(), true); addEventListener('keydown', e => { A.unlock(); this.key(e); });
    this.bind(); this.title(); requestAnimationFrame(t => this.loop(t));
  }
  save() { try { localStorage.setItem(LS, JSON.stringify({ meta: this.meta, run: this.saved })); } catch { /* depolama kapalı */ } }
  resize() { const w = innerWidth, h = innerHeight, cap = [1, 1.5, 2][this.q]; this.w = w; this.h = h; this.port = (w <= 760 && h > w) || w <= 600; this.gfx.cam.fov = w / h < 0.85 ? 46 : 32; this.gfx.size(w, h, Math.min(devicePixelRatio || 1, cap)); document.documentElement.style.setProperty('--ph', Math.round(clamp(h * 0.4, 290, 380)) + 'px'); if (this.state === 'prep' && this.run) this.drawPrep(); }

  setQ(q) { // sayfayı yenilemeden: çözünürlük, kenar yumuşatma, gölge
    this.q = this.meta.q = q; this.save(); const g = this.gfx, m = g.main; g.scale = 1; g.r.shadowMap.enabled = this.world.sun.castShadow = q > 0; m.samples = [0, 2, 4][q]; m.dispose(); this.resize();
  }

  /* ---------- simgeler ---------- */
  icon(id) {
    if (this.icons[id]) return this.icons[id]; const g = new T.Group(); let w = 1, h = 1, pad = 1.02;
    if (ITEMS[id]) { const d = ITEMS[id], m = meshOf(itemGeometry(id)); g.add(m); w = d.w; h = d.h; if (d.h === 1 && d.w > 1) { m.rotation.z = d.w === 3 ? 0.72 : 0.5; w = h = d.w * (d.w === 3 ? 0.82 : 0.95); } else if (d.w === 1 && d.h > 1) { w = h = 1.98; } }
    else if (SHELLS[id]) { const m = meshOf(shellGeometry(id)), s = SHELLS[id]; m.position.y = -s.H / 2 - 0.2; m.rotation.y = -0.35; g.add(m); w = h = Math.max(s.W, s.H) * 1.42; }
    else { const [s, x, y] = { hamsi: [1.25, 0, 0], yavru: [1.3, 0.1, 0], medus: [2.5, 0, 0.45], balon: [1.9, -0.1, 0], kestane: [1.9, 0, 0], muren: [3.4, 0.25, -0.35], kilicb: [3.9, 0.3, 0], haydut: [5.6, -0.4, -1.9], baron: [6.6, 0, -2.4], fener: [7.4, -0.5, 0] }[id], f = makeFoe(id, () => 0, []); if (f.crab) { f.crab.x = 0; f.crab.reset(); for (let i = 0; i < 9; i++) { f.crab.look.set(-9, 2, 6); f.crab.update(0.03); } } else if (id === 'muren') f.b.position.y = 0; f.g.position.set(x, y, 0); g.add(f.g); w = h = s; }
    g.updateMatrixWorld(true); const url = this.gfx.icon(g, w, h, SHELLS[id] ? 256 : 144, pad).toDataURL(); g.traverse(o => o.material?.dispose()); return (this.icons[id] = url);
  }

  /* ---------- kamera ---------- */
  frame(r, snap) { this.want = r; if (snap || !this.view) this.view = null; }
  insets(k) {
    const p = this.port, h = this.h, w = this.w, ph = clamp(h * 0.4, 290, 380), short = h < 560;
    if (k === 'title') return p ? { l: 0, r: 0, t: 20, b: h * 0.44 } : { l: w * 0.36, r: 10, t: 16, b: 16 };
    if (k === 'prep') return p ? { l: 6, r: 6, t: 92, b: ph + 106 } : { l: short ? 60 : clamp(w * 0.1, 60, 150), r: clamp(w * (short ? 0.37 : 0.31), short ? 290 : 330, short ? 360 : 430) + 24, t: short ? 50 : 78, b: short ? 56 : 84 };
    if (k === 'loot') return p ? { l: 0, r: 0, t: 70, b: h * 0.45 } : { l: 0, r: 0, t: 60, b: h * 0.47 };
    return p ? { l: 0, r: 0, t: h * 0.3, b: 150 } : { l: 0, r: 0, t: 66, b: short ? 90 : 128 };
  }
  camera(dt) {
    const s = this.crab.sh, sw = s.W * s.sc, sh = s.H * s.sc, S = this.state, p = this.port; let r;
    if (S === 'title') r = { x: 0.9, y: 4.1, w: p ? 9.4 : 10.5, h: 9.6, yaw: 0.12 + Math.sin(this.t * 0.16) * 0.09, pit: -0.02, k: 'title' };
    else if (S === 'prep' || S === 'shell') r = { x: 0.55, y: sh / 2 + 0.95, w: sw + 4.1, h: sh + 2.6, yaw: 0.1 + (this.mx || 0) * 0.05, pit: 0.04, k: 'prep' };
    else if (S === 'loot' || S === 'win') r = { x: 2.3, y: 2.6, w: p ? 11 : 15, h: 6.4, yaw: 0.05, pit: 0.09, k: 'loot' };
    else if (S === 'travel') r = { x: 1.6, y: 2.9, w: p ? 9 : 13, h: 7.6, yaw: -0.16, pit: 0.05, k: 'battle' };
    else r = { x: p ? 3.35 : 4.1, y: 3.05, w: p ? 11.8 : 17.6, h: 8, yaw: -0.04 + Math.sin(this.t * 0.2) * 0.02, pit: 0.075, k: 'battle' };
    const I = this.insets(r.k), c = this.gfx.cam, W = this.w, H = this.h, rw = W - I.l - I.r, rh = H - I.t - I.b, ppu = Math.min(rw / r.w, rh / r.h), dist = H / ppu / (2 * Math.tan(c.fov * Math.PI / 360)), t = { x: r.x, y: r.y, d: dist, yaw: r.yaw, pit: r.pit, ox: I.l + rw / 2 - W / 2, oy: I.t + rh / 2 - H / 2 };
    if (!this.view) this.view = t; else for (const k in t) this.view[k] = damp(this.view[k], t[k], S === 'battle' ? 2.2 : 3.4, dt); const v = this.view, fx = this.fx, q = fx.shake * fx.shake * 1.6;
    const tx = this.crab.x + v.x + (Math.random() - 0.5) * q, ty = ground(this.crab.x, 0) + v.y + (Math.random() - 0.5) * q; c.position.set(tx + Math.sin(v.yaw) * Math.cos(v.pit) * v.d, ty + Math.sin(v.pit) * v.d, Math.cos(v.yaw) * Math.cos(v.pit) * v.d); c.lookAt(tx, ty, 0); c.setViewOffset(W, H, -v.ox, -v.oy, W, H); c.updateMatrixWorld(); this.ppu = H / (2 * Math.tan(c.fov * Math.PI / 360) * v.d); U.uFogS.value = v.d - 7;
  }

  /* ---------- döngü ---------- */
  loop(ts) {
    requestAnimationFrame(t => this.loop(t)); const raw = this.last ? (ts - this.last) / 1000 : 0.016; this.last = ts; if (this.hold) return; this.update(Math.min(0.05, raw)); this.render(Math.min(0.05, raw));
    if (this.state !== 'title' && raw < 0.25 && !Q.has('q')) { this.frames.push(raw); if (this.frames.length > 80) { const a = this.frames.sort((x, y) => x - y)[50]; this.frames = []; if (a > 0.0235 && this.gfx.scale > 0.55) { this.gfx.scale -= 0.15; this.gfx.size(this.w, this.h, this.gfx.dpr); } } }
  }
  advance(sec) { for (let i = 0; i < sec * 30; i++) { this.update(1 / 30); for (const t of this.fx.txt) t.t += 1 / 30; } } // testler için
  after(d, f) { this.tw.push({ t: 0, d, f }); }
  tween(d, step, done) { this.tw.push({ t: 0, d, step, f: done }); }
  update(dt) {
    this.t += dt; U.uTime.value = this.t; const c = this.crab; for (const w of [...this.tw]) { w.t += dt; w.step?.(Math.min(1, w.t / w.d)); if (w.t >= w.d) { this.tw.splice(this.tw.indexOf(w), 1); w.f?.(); } }
    if (this.state === 'battle') this.battleStep(dt * this.slow * this.meta.speed);
    if (this.state === 'title') c.vx = 1.15;
    c.update(dt * (this.state === 'battle' ? Math.min(1.6, this.meta.speed) : 1)); this.moveDrops(dt); this.X = c.x; this.Y = ground(c.x, 0); this.camera(dt); this.world.update(dt, this.t, c.x, this.gfx.cam); this.world.lamp.position.set(c.x + 1.8, this.Y + 3.6, 3.4); if (this.state === 'title') this.world.ferryX = c.x + 4;
    this.pulse = Math.max(0, this.pulse - dt * 2); const f = this.gfx.mFinal.uniforms; f.uPulse.value = Math.min(0.55, this.pulse) + (this.state === 'battle' && this.bt && this.bt.hp < this.bt.hpMax * 0.3 ? 0.22 + 0.1 * Math.sin(this.t * 7) : 0);
    c.flash(Math.max(0, c.hurt - 0.45) * 0.9);
    for (const d of [...this.dying]) { d.t += dt; const k = d.t / d.d; d.o.g.position.y += dt * (d.boss ? -0.5 : 1.2); d.o.g.rotation.z += dt * (d.boss ? 0.35 : 5); if (!d.o.crab) d.o.g.scale.setScalar(Math.max(0.01, (d.s || 1) * (1 - k * (d.boss ? 0.5 : 1)))); else { d.o.crab.duck = 1; d.o.crab.update(dt); } if (k >= 1) { this.gfx.scene.remove(d.o.g); d.o.g.traverse(o => o.material?.dispose()); this.dying.splice(this.dying.indexOf(d), 1); } }
    this.fx.update(dt, this.X, this.Y);
  }
  render(dt) { this.gfx.render(); this.fx.begin(); if (this.state === 'battle' && this.bt) this.bars(); this.fx.drawText(dt, clamp(this.ppu / 46, 0.72, 1.25)); }

  /* ---------- açılış ---------- */
  clearUI() { this.closeModal(); ui.innerHTML = ''; this.pop = null; }
  title() {
    this.state = 'title'; this.view = null; this.clearUI(); this.clearCells(); this.clearFight(); this.world.setDepth(6); const c = this.crab; c.x = 0; c.duck = 0; c.cheer = 0; c.lean = 0; c.setShell('kule', { W: 5, H: 6, sc: 0.66 }, shellGeometry('kule'));
    const show = [['semaver', 4, 3, 0, 0], ['nazar', 3, 1, 2, 1], ['simit', 1, 1, 2, 0], ['top', 1, 2, 3, 0], ['capa', 2, 1, 0, 2.6], ['ampul', 3, 1, 3, 1], ['darbuka', 2, 1, 4, 1], ['gramofon', 3, 1, 1.52, 4.5]]; c.setItems(show.map(([id, rar, lvl, cc, r], i) => ({ uid: -i - 1, id, rar, lvl: 1, aff: [], c: cc, r }))); c.snap = 1; c.look.set(8, 4, 12);
    A.setMode('calm', 0); const has = !!this.saved; const b = el('#title', `<span class="demo">Demo</span><h1>KABUK</h1><div class="s">Boğaz’ın Dibinde</div><p>Vapurdan ne düşerse sırtına tak. Yengeç kendi dövüşür, sen evini kurarsın.</p><div class="row">${has ? `<button class="btn go" data-ui="cont">Devam et</button><button class="btn och" data-ui="new">Yeni dalış</button>` : '<button class="btn go" data-ui="new">DAL</button>'}<button class="btn lite" data-ui="book">Defter</button><button class="btn lite" data-ui="menu" aria-label="Ayarlar">${IC.gear}</button></div>`); ui.append(b); $('#boot')?.classList.add('off'); setTimeout(() => $('#boot')?.remove(), 700);
  }
  start(cont) {
    A.play('merge'); const c = this.crab; if (cont && this.saved) { this.run = JSON.parse(JSON.stringify(this.saved)); bumpUid(Math.max(0, ...[...this.run.placed, ...this.run.bag].map(i => i.uid))); this.arrive(); this.prep(); return; }
    this.run = newRun(Q.has('seed') ? +Q.get('seed') : (Math.random() * 1e9) | 0); this.meta.runs++; const first = this.run.bag; this.run.bag = []; this.arrive(); this.clearUI(); this.state = 'loot'; this.view = null; this.top();
    this.banner('Evini kaybettin!', 'Elinde bir konserve kutusu kaldı.', 2.6); c.hop(6); this.fx.bubbles(c.x, 2, 1, 26, 2.4); this.lootShow({ items: first, pearls: 0, heart: 0 }, 'Vapurdan bir şeyler düşüyor…', () => this.prep(), 1.5);
  }
  arrive() { const r = this.run, c = this.crab; c.x = (r.stop - 1) * STOP_LEN; c.vx = 0; c.duck = 0; c.setShell(r.shell); c.setItems(r.placed); this.world.setDepth(this.depth()); this.world.ferryX = 8; }
  depth() { return this.run.stop > 1 ? STOPS[this.run.stop - 2].m : 4; }

  /* ---------- hazırlık ---------- */
  see(id) { if (!this.meta.seen.includes(id)) this.meta.seen.push(id); }
  prep() {
    const r = this.run; this.state = 'prep'; r.phase = 'prep'; this.sel = null; this.clearUI(); this.makeCells(); A.setMode('calm', r.stop / 10); this.crab.cheer = 0; this.crab.duck = 0; this.crab.look.set(this.crab.x + 5, 3, 14); for (const i of [...r.bag, ...r.placed]) this.see(i.id);
    this.saved = JSON.parse(JSON.stringify(r)); this.meta.best = Math.max(this.meta.best, r.stop); this.save();
    ui.append(el('#top'), el('#line'), el('#traits'), el('sign', '', 'section'), el('sign')); ui.children[3].id = 'prep'; ui.children[4].id = 'stats'; this.drawPrep();
  }
  top() { let t = $('#top'); if (!t) { t = el('#top'); ui.append(t); } const S = STOPS[Math.min(9, this.run.stop - 1)]; t.innerHTML = topHTML(this.run, S.n, S.m); }
  drawPrep() {
    const r = this.run, p = $('#prep'); if (!p) return; this.top(); $('#line').innerHTML = lineHTML(r); const b = this.b = computeBuild(r); this.crab.lean = b.lean; this.crab.setItems(r.placed); $('#traits').innerHTML = traitsHTML(b); $('#stats').innerHTML = statsHTML(b);
    const over = new Set(overflow(r)), n = r.bag.length, cols = this.port ? (n > 21 ? 8 : n > 12 ? 7 : 6) : n > 20 ? 6 : 5, slots = Math.max(cols * 2, Math.ceil(n / cols) * cols), S = this.sel, net = 5 + r.net * 2;
    p.innerHTML = `<div class="head"><h3>Çanta</h3><span class="${n > BAG_MAX ? 'warn' : ''}">${n}/${BAG_MAX}${n > BAG_MAX ? `, fazla ${n - BAG_MAX} eşya dalınca satılır` : ''}</span></div><div class="bag" style="--cols:${cols}">${r.bag.map(i => { const k = S && S !== i ? combineKind(S, i) : null; return `<div class="tile r${i.rar} ${S === i ? 'sel' : ''} ${k === 'merge' ? 'pair' : k ? 'fuse' : ''}" data-uid="${i.uid}" role="button" tabindex="0" aria-label="${itemName(i)}, ${RARITY[i.rar].n}">${tileHTML(i, this.icon(i.id), (i.isNew ? '<span class="nw"></span>' : '') + (over.has(i) ? '<span class="tag">satılır</span>' : ''))}</div>`; }).join('')}${'<div class="tile empty"></div>'.repeat(Math.max(0, slots - n))}</div><p class="hint">Dokun: notunu oku. Sürükle: tak ya da birleştir. Çift dokun: hemen tak.</p><div id="insp">${S ? cardHTML(S, r, this.icon(S.id)) : this.idle()}</div><div class="foot" id="foot"><button class="btn lite" data-ui="net" ${r.pearls < net ? 'disabled' : ''}>Ağ at <small>${net} <i class="pr"></i></small></button><button class="btn lite" data-ui="auto">Diz <small>otomatik</small></button><button class="btn go" data-ui="go" ${r.placed.length ? '' : 'disabled'}>Yola çık</button></div>`;
    this.markPairs(); this.showPop(); this.tips();
  }
  idle() { const m = this.pairs(); return `<div class="card"><h3>Eşya seç, notunu oku</h3><ul><li>Eşyayı yengecin sırtına sürükle. Dizilim güçtür: komşu eşyalar birbirini etkiler.</li><li>Aynı eşyadan iki tane varsa üst üste bırak, <b>birleşir</b>.</li><li>Bazı farklı eşyalar da <b>kaynaşır</b>. Pembe parlayanı dene.</li><li>Sağa yığarsan hücum, sola yığarsan siper, ortada denge.</li></ul>${m ? `<div class="acts"><button class="btn och" data-ui="merge">Aynıları birleştir (${m})</button></div>` : ''}</div>`; }
  pairs() { const a = [...this.run.placed, ...this.run.bag]; let n = 0; const u = new Set(); for (const x of a) for (const y of a) if (!u.has(x) && !u.has(y) && combineKind(x, y) === 'merge') { u.add(x); u.add(y); n++; } return n; }
  markPairs() { for (const s of this.crab.slots.values()) { const k = this.sel && this.sel !== s.it ? combineKind(this.sel, s.it) : null; s.hi = this.sel === s.it ? 0.12 : 0; s.lift = this.sel === s.it ? 0.25 : k ? 0.2 : 0; if (this.sel === s.it) s.hi = 0.1; s.pk = k; } }
  showPop() { const small = this.port || this.h < 560; $('#pop')?.remove(); if (this.sel && small && !this.drag) { const p = el('sign', cardHTML(this.sel, this.run, this.icon(this.sel.id))); p.id = 'pop'; ui.append(p); } }
  tips() { $('#tip')?.remove(); const r = this.run, T0 = this.meta.tips; let s = ''; if (r.stop <= 2 && !this.sel) { if (!r.placed.length) s = 'Çantadan bir eşyayı tut, yengecin sırtına bırak.'; else if (r.stop === 1 && r.bag.length > 1) s = 'Güzel. Yer varken gerisini de tak.'; else if (r.stop === 1) s = 'Hazırsın. Yola çık, gerisini yengeç halleder.'; else if (this.pairs() && !T0.m) s = 'Aynı iki eşya buldun. Birini ötekinin üstüne bırak, birleşsinler.'; } if (s) ui.append(el('#tip', s)); }
  select(it) { this.sel = this.sel === it ? null : it; if (it) delete it.isNew; A.play('click'); this.drawPrep(); }
  find(uid) { return [...this.run.placed, ...this.run.bag].find(i => i.uid === uid); }
  take(it) { const r = this.run; r.placed = r.placed.filter(i => i !== it); r.bag = r.bag.filter(i => i !== it); }
  toBag(it) { this.take(it); delete it.c; delete it.r; this.run.bag.push(it); }
  equip(it) { const s = findSpot(this.run, defOf(it)); if (!s) { A.play('bad'); this.toast('Sırtında bu eşyaya uygun boş yer yok. Bir şeyin üstüne sürükleyip değiştirebilirsin.'); return false; } this.put(it, s.c, s.r); return true; }
  put(it, c, r) {
    const R = this.run, d = defOf(it), bl = blockers(R, d, c, r, it), old = it.c !== undefined ? { c: it.c, r: it.r } : null;
    if (bl.length === 1 && combineKind(it, bl[0])) return this.merge(it, bl[0]);
    this.take(it); for (const b of bl) { const bd = defOf(b); R.placed = R.placed.filter(i => i !== b); it.c = c; it.r = r; if (old && bl.length === 1 && fits(SHELLS[R.shell], bd, old.c, old.r) && !blockers({ ...R, placed: [...R.placed, it] }, bd, old.c, old.r).length) { b.c = old.c; b.r = old.r; R.placed.push(b); } else { delete b.c; delete b.r; R.bag.push(b); } }
    it.c = c; it.r = r; R.placed.push(it); delete it.isNew; A.play('place'); this.sel = null; this.drawPrep(); this.after(0.12, () => { this.crab.slotWorld(it.uid, V); this.fx.burst(3, V.x, V.y, V.z, 6, 2.4, 0.08, 0.4, RARITY[it.rar].c, { g: 4 }); this.crab.punch(it.uid, 0.6); this.crab.leanV += 0.25 * Math.sign(this.b.lean || 1); });
  }
  merge(a, b) {
    const R = this.run, kind = combineKind(a, b), rnd = rng32(a.uid * 91 + b.uid * 7 + R.seed), n = combine(rnd, a, b), spot = b.c !== undefined ? b : a.c !== undefined ? a : null, pos = spot && { c: spot.c, r: spot.r }; this.take(a); this.take(b); this.see(n.id); let where = null;
    if (pos) { const d = defOf(n), S = SHELLS[R.shell]; for (const [dc, dr] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (fits(S, d, pos.c + dc, pos.r + dr) && !blockers(R, d, pos.c + dc, pos.r + dr).length) { where = [pos.c + dc, pos.r + dr]; break; } if (!where) { const f = findSpot(R, d); if (f) where = [f.c, f.r]; } }
    if (where) { n.c = where[0]; n.r = where[1]; R.placed.push(n); } else { n.isNew = 1; R.bag.push(n); } this.sel = null; this.meta.tips.m = 1;
    if (kind === 'fuse') { R.fuses++; if (!this.meta.rec.includes(n.id)) this.meta.rec.push(n.id); A.play('fuse'); this.banner(defOf(n).n, 'Kaynaşma! ' + defOf(n).q, 2.4); this.crab.wide = 1.6; } else { A.play('merge'); this.toast(`${itemName(n)} ${'★'.repeat(n.lvl)} oldu`); }
    this.drawPrep(); this.after(0.05, () => { if (where) this.crab.slotWorld(n.uid, V); else V.set(this.crab.x, 3, 1.5); this.fx.burst(0, V.x, V.y, V.z + 0.6, kind === 'fuse' ? 50 : 24, 5, 0.5, 0.7, kind === 'fuse' ? ['#ff6ad5', '#ffd24a', '#8fe6ff'] : ['#7dffa8', '#fff']); this.fx.ring(V.x, V.y, 0.3, kind === 'fuse' ? 3.4 : 1.9, 0.5, kind === 'fuse' ? '#ff6ad5' : '#7dffa8', 0.12, 1.6); this.crab.punch(n.uid, 1.6); this.crab.hop(kind === 'fuse' ? 5 : 2.6); });
  }
  mergeAll() { let g = 0; for (;;) { const a = [...this.run.placed, ...this.run.bag]; let hit = null; for (const x of a) { for (const y of a) if (combineKind(y, x) === 'merge') { hit = [y, x]; break; } if (hit) break; } if (!hit || g++ > 30) break; this.merge(...hit); } }
  sell(it) { const v = sellValue(it); this.take(it); this.run.pearls += v; this.sel = null; A.play('pearl'); this.toast(`Satıldı: +${v} inci`); this.drawPrep(); }
  act(a) { const it = this.sel; if (!it) return; if (a === 'on') this.equip(it); else if (a === 'off') { this.toBag(it); this.sel = null; A.play('pick'); this.drawPrep(); } else if (a === 'sell') this.sell(it); else if (a === 'polish') { const c = polishCost(it); if (this.run.pearls < c) return; this.run.pearls -= c; polish(rng32(it.uid * 17 + it.rar + this.run.seed), it); A.loot(it.rar); this.toast(`${itemName(it)} artık ${RARITY[it.rar].n}`); this.drawPrep(); this.crab.punch(it.uid, 1.2); } }
  net() { const r = this.run, c = 5 + r.net * 2; if (r.pearls < c) return; r.pearls -= c; r.net++; const it = rollItem(rng32(r.seed + r.net * 101 + r.stop * 7919 + r.looted * 3), { stop: r.stop, luck: 0.15 }); it.isNew = 1; r.looted++; this.see(it.id); r.bag.push(it); A.play('net'); this.after(0.25, () => A.loot(it.rar)); this.sel = it; this.fx.bubbles(this.crab.x + 2, 4, 1, 20, 2); if (it.rar > 2) this.crab.wide = 1.4; this.drawPrep(); }

  /* ızgara hücreleri */
  clearCells() { if (this.cells) { this.cells.g.parent?.remove(this.cells.g); this.cells = null; } }
  makeCells() {
    this.clearCells(); const s = SHELLS[this.run.shell], g = new T.Group(), sh = new T.Shape(), a = 0.44, r = 0.12; sh.moveTo(-a + r, -a); sh.lineTo(a - r, -a); sh.quadraticCurveTo(a, -a, a, -a + r); sh.lineTo(a, a - r); sh.quadraticCurveTo(a, a, a - r, a); sh.lineTo(-a + r, a); sh.quadraticCurveTo(-a, a, -a, a - r); sh.lineTo(-a, -a + r); sh.quadraticCurveTo(-a, -a, -a + r, -a); const G = new T.ShapeGeometry(sh), m = {};
    for (let c = 0; c < s.W; c++) for (let q = 0; q < s.H; q++) if (hasCell(s, c, q)) { const x = new T.Mesh(G, new T.MeshBasicMaterial({ color: '#0b2c3a', transparent: true, opacity: 0.5, depthWrite: false })); x.position.set(c - s.W / 2 + 0.5, q + 0.5, this.crab.zp - 0.02); x.renderOrder = 3; g.add(x); m[c + ',' + q] = x; } this.crab.shellG.add(g); this.cells = { g, m }; this.paint();
  }
  paint(h) { if (!this.cells) return; const occ = {}; for (const i of this.run.placed) { const d = defOf(i); for (let x = 0; x < d.w; x++) for (let y = 0; y < d.h; y++) occ[(i.c + x) + ',' + (i.r + y)] = 1; } for (const k in this.cells.m) { const c = this.cells.m[k]; c.material.color.set('#0b2c3a'); c.material.opacity = occ[k] ? 0 : this.drag ? 0.62 : 0.42; c.position.z = this.crab.zp - 0.02; } if (h) for (let x = 0; x < h.d.w; x++) for (let y = 0; y < h.d.h; y++) { const c = this.cells.m[(h.c + x) + ',' + (h.r + y)]; if (c) { c.material.color.set(h.col); c.material.opacity = 0.85; c.position.z = this.crab.zp + 0.55; } } }
  gridAt(px, py) { ND.set(px / this.w * 2 - 1, -(py / this.h) * 2 + 1); const cam = this.gfx.cam; RAY.setFromCamera(ND, cam); const g = this.crab.shellG; g.updateWorldMatrix(true, false); M4.copy(g.matrixWorld).invert(); const o = RAY.ray.origin.clone().applyMatrix4(M4), d = RAY.ray.direction.clone().transformDirection(M4), t = (this.crab.zp + 0.1 - o.z) / d.z; return { x: o.x + d.x * t + SHELLS[this.run.shell].W / 2, y: o.y + d.y * t }; }
  hoverCell(px, py, it) { const p = this.gridAt(px, py), d = defOf(it), s = SHELLS[this.run.shell], c = Math.round(p.x - d.w / 2), r = Math.round(p.y - d.h / 2); if (p.x < -0.7 || p.x > s.W + 0.7 || p.y < -0.7 || p.y > s.H + 0.7) return null; const cc = clamp(c, 0, s.W - d.w), rr = clamp(r, 0, s.H - d.h); const cand = [[cc, rr], [cc + 1, rr], [cc - 1, rr], [cc, rr + 1], [cc, rr - 1]].find(([a, b]) => fits(s, d, a, b)); if (!cand) return null; const bl = blockers(this.run, d, cand[0], cand[1], it), k = bl.length === 1 ? combineKind(it, bl[0]) : null; return { c: cand[0], r: cand[1], d, bl, k, col: k === 'merge' ? '#3fcf6e' : k ? '#ff6ad5' : bl.length ? '#ffb52e' : '#8ff0ff' }; }

  /* ---------- girdi ---------- */
  bind() {
    const gl = $('#gl'); ui.addEventListener('click', e => this.click(e)); gl.addEventListener('pointermove', e => { this.mx = e.clientX / this.w * 2 - 1; }); addEventListener('contextmenu', e => { if (this.state !== 'title') e.preventDefault(); });
    const down = (e, it) => { this.drag = null; this.cand = { it, x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType !== 'mouse' }; };
    ui.addEventListener('pointerdown', e => { const t = e.target.closest('.bag .tile[data-uid]'); if (t && this.state === 'prep') { e.preventDefault(); down(e, this.find(+t.dataset.uid)); } });
    gl.addEventListener('pointerdown', e => { if (this.state === 'loot') { this.rush = 1; return; } if (this.state !== 'prep' || this.modal) return; const p = this.gridAt(e.clientX, e.clientY), it = this.run.placed.find(i => { const d = defOf(i); return p.x >= i.c && p.x < i.c + d.w && p.y >= i.r && p.y < i.r + d.h; }); if (it) down(e, it); else if (this.sel) this.select(this.sel); });
    addEventListener('pointermove', e => { const c = this.cand; if (!c || e.pointerId !== c.id) return; if (!this.drag && Math.hypot(e.clientX - c.x, e.clientY - c.y) > 7) this.dragStart(c); if (this.drag) this.dragMove(e.clientX, e.clientY); }, { passive: true });
    const end = e => { const c = this.cand; if (!c || e.pointerId !== c.id) return; this.cand = null; if (this.drag) this.dragEnd(e.type === 'pointercancel'); else if (e.type === 'pointerup') { const n = performance.now(); if (this.tapIt === c.it && n - this.tapT < 330) { this.sel = null; if (c.it.c === undefined) this.equip(c.it); else { this.toBag(c.it); A.play('pick'); } this.drawPrep(); } else this.select(c.it); this.tapIt = c.it; this.tapT = n; } }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  dragStart(c) { this.drag = c; this.sel = c.it; delete c.it.isNew; A.play('pick'); this.ghost = el('#ghost', `<img src="${this.icon(c.it.id)}" alt="">`); document.body.append(this.ghost); $('#tip')?.remove(); $('#pop')?.remove(); const f = $('#foot'); if (f) f.innerHTML = '<div class="sellzone" id="sz"><span>Satmak için buraya bırak: +' + sellValue(c.it) + '</span></div>'; for (const t of document.querySelectorAll('.bag .tile[data-uid]')) { const i = this.find(+t.dataset.uid), k = i !== c.it && combineKind(c.it, i); t.classList.toggle('drag', i === c.it); t.classList.toggle('pair', k === 'merge'); t.classList.toggle('fuse', k === 'fuse'); } this.markPairs(); const s = this.crab.slots.get(c.it.uid); if (s) s.m.visible = false; }
  dragMove(x, y) { const d = this.drag, oy = d.touch ? 46 : 0; d.px = x; d.py = y - oy; const over = document.elementFromPoint(x, y), sz = $('#sz'), ov2 = over?.closest?.('#sz'); d.sell = !!ov2; sz?.classList.toggle('on', d.sell); d.tile = over?.closest?.('.bag .tile[data-uid]'); d.bag = !!over?.closest?.('#prep'); const h = d.h = d.bag ? null : this.hoverCell(d.px, d.py, d.it); if (h && (!d.lh || d.lh.c !== h.c || d.lh.r !== h.r)) A.play('click', 30); d.lh = h; this.ghost.style.transform = `translate(${x - 39}px,${y - oy - 39}px) scale(${h ? 0.86 : 1.06}) rotate(-5deg)`; this.paint(h); }
  dragEnd(cancel) { const d = this.drag, it = d.it; this.drag = null; this.ghost.remove(); this.paint(); const s = this.crab.slots.get(it.uid); if (s) s.m.visible = true; this.sel = null; if (cancel) return this.drawPrep(); if (d.sell) return this.sell(it); if (d.h) { this.put(it, d.h.c, d.h.r); this.paint(); return; } if (d.tile) { const o = this.find(+d.tile.dataset.uid); if (o && o !== it && combineKind(it, o)) return this.merge(it, o); } if (d.bag && it.c !== undefined) { this.toBag(it); A.play('place'); } this.drawPrep(); this.paint(); }
  click(e) {
    const b = e.target.closest('[data-ui],[data-act],[data-trait],[data-route],[data-shell],[data-pick],[data-bk],[data-spd]'); if (!b || b.disabled) { if (e.target.classList?.contains('veil') && this.modal?.soft) this.closeModal(); return; } const D = b.dataset;
    if (D.act) return this.act(D.act); if (D.bk) { const i = ITEMS[D.bk], s = this.meta.seen.includes(i.id); $('#bn').textContent = s ? `${i.n}: ${i.q}` : 'Bunu daha bulmadın.'; return; } if (D.trait) { const t = TRAITS[D.trait]; return this.toast(`<b>${t.n}</b> 2 eşya: ${t.d[0]}. 4 eşya: ${t.d[1]}.`, 4.5); }
    if (D.route) return this.travel(this.routes[+D.route]); if (D.shell) return this.takeShell(D.shell); if (D.pick) return this.pickCb(+D.pick); if (D.spd) { this.meta.speed = +D.spd; this.save(); for (const x of document.querySelectorAll('[data-spd]')) x.setAttribute('aria-pressed', x.dataset.spd === D.spd); return A.play('click'); }
    ({ new: () => (this.saved && this.state === 'title' ? this.ask('Yeni dalış başlasın mı?', 'Yarım kalan dalışın silinir.', 'Yeni dalış', () => this.start()) : this.start()), cont: () => this.start(1), book: () => this.openModal('box sign', bookHTML(this.meta, i => this.icon(i)) + this.xb()), menu: () => this.menu(), close: () => this.closeModal(), net: () => this.net(), auto: () => { autoArrange(this.run, 140, this.run.seed + this.run.placed.length); this.sel = null; for (const i of this.run.placed) delete i.isNew; A.play('merge'); this.drawPrep(); this.paint(); }, merge: () => this.mergeAll(), go: () => this.go(), collect: () => this.collect(), retry: () => { this.closeModal(); this.prep(); }, home: () => this.title(), yes: () => { const f = this.yes; this.closeModal(); f(); }, quit: () => this.title() }[D.ui] || (() => {}))(); if (!['new', 'cont', 'auto', 'net', 'merge'].includes(D.ui)) A.play('click');
  }
  key(e) { if (e.repeat || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(), f = document.activeElement; if (k === 'escape') { if (this.modal?.soft) this.closeModal(); else if (this.sel) this.select(this.sel); return; } if (k === 'enter' || k === ' ') { if (f?.dataset?.uid) { e.preventDefault(); return this.select(this.find(+f.dataset.uid)); } if (f?.tagName === 'BUTTON') return; const g = $('.veil .btn.go') || $('.btn.go'); if (g && !g.disabled) { e.preventDefault(); g.click(); } } if (this.state === 'battle' && '123'.includes(k)) $(`[data-spd="${k}"]`)?.click(); if (this.state === 'prep' && !this.modal) { if (this.sel && k === 'e') this.act(this.sel.c === undefined ? 'on' : 'off'); else if (this.sel && k === 's') this.act('sell'); else if (k === 'r') $('[data-ui=auto]')?.click(); } }

  /* ---------- pencereler ---------- */
  xb() { return `<button class="btn lite x" data-ui="close" aria-label="Kapat">Kapat</button>`; }
  openModal(cls, html, soft = 1, vc = '') { this.closeModal(); const v = el('veil ' + vc), b = cls ? el(cls, html) : null; if (b) v.append(b); else v.innerHTML = html; ui.append(v); this.modal = { v, soft }; return v; }
  closeModal() { const m = this.modal; m?.v.remove(); this.modal = null; if (m && this.state === 'win' && m.v !== this.endV) this.endModal(); }
  ask(h, p, y, f) { this.yes = f; this.openModal('box sign', `<h2>${h}</h2><p style="margin:10px 0 18px">${p}</p><div class="seg"><button class="btn go" data-ui="yes">${y}</button><button class="btn lite" data-ui="close">Vazgeç</button></div>`); }
  menu() {
    const v = this.openModal('box sign', `<h2>Ayarlar</h2><div class="set"><label>Efekt sesi <input type="range" id="vs" min="0" max="1" step=".05" value="${this.meta.sfx}"></label><label>Müzik <input type="range" id="vm" min="0" max="1" step=".05" value="${this.meta.mus}"></label><div><b>Görüntü kalitesi</b><div class="seg" style="margin-top:6px">${['Düşük', 'Orta', 'Yüksek'].map((n, i) => `<button class="btn lite" data-q="${i}" aria-pressed="${this.q === i}">${n}</button>`).join('')}</div></div>${this.state !== 'title' ? '<div><button class="btn lite" data-ui="quit">Ana ekrana dön</button></div>' : ''}<p class="kb">Klavye: E tak/çıkar, S sat, R otomatik diz, Enter devam, 1-2-3 savaş hızı.</p></div>` + this.xb());
    const f = () => { this.meta.sfx = +$('#vs').value; this.meta.mus = +$('#vm').value; A.setVol(this.meta.sfx, this.meta.mus); this.save(); }; v.addEventListener('input', f); v.addEventListener('click', e => { const q = e.target.closest('[data-q]'); if (q && +q.dataset.q !== this.q) { this.setQ(+q.dataset.q); for (const b of v.querySelectorAll('[data-q]')) b.setAttribute('aria-pressed', b === q); } });
  }
  toast(h, d = 2.2) { $('#toast')?.remove(); const t = el('#tip', h); t.id = 'tip'; $('#tip')?.remove(); t.style.animation = 'none'; ui.append(t); const id = this.toastId = (this.toastId || 0) + 1; this.after(d, () => { if (id === this.toastId) t.remove(); }); }
  banner(h, s = '', d = 1.6) { $('#ban')?.remove(); const b = el('#ban', `${h}${s ? `<small>${s}</small>` : ''}`); ui.append(b); this.after(d, () => b.remove()); }

  /* ---------- yola çıkış ---------- */
  go() {
    const r = this.run; if (!r.placed.length) return; this.sel = null; this.routes = routesFor(r); for (const x of this.routes) if (x.elite) x.pack = eliteLoadout(r);
    if (this.routes.length === 1) return this.travel(this.routes[0]); this.openModal('', `<h2>Hangi akıntı?</h2><div class="cards">${this.routes.map((x, i) => routeCard(x, i, id => this.icon(id), r.stop > 5)).join('')}</div><button class="btn lite" data-ui="close">Geri</button>`);
  }
  travel(route) {
    const r = this.run, c = this.crab; this.closeModal(); let sold = 0; for (const o of overflow(r)) { sold += sellValue(o); this.take(o); } r.pearls += sold; for (const i of r.bag) delete i.isNew; this.route = route; this.build = computeBuild(r); this.clearCells(); this.clearUI(); this.top(); if (sold) this.toast(`Fazla eşyalar satıldı: +${sold} inci`); this.state = 'travel'; for (const s of c.slots.values()) { s.lift = 0; s.hi = 0; }
    const x0 = c.x, x1 = (r.stop) * STOP_LEN, m0 = this.depth(), m1 = STOPS[r.stop - 1].m, D = 2.9; c.look.set(x1 + 10, 2, 2); this.banner(STOPS[r.stop - 1].n, `−${m1} m · ${route.n}`, 2.3); const v = (x1 - x0) / D;
    this.tween(D, k => { const e = k < 0.15 ? k / 0.15 : k > 0.85 ? (1 - k) / 0.15 : 1; c.vx = v * e * 1.18; c.look.set(c.x + 9, 2, 4); this.world.setDepth(lerp(m0, m1, smooth(k))); this.world.ferryX = 8 - k * 10; }, () => { c.vx = 0; c.x = x1; this.fight(); });
  }

  /* ---------- savaş ---------- */
  fight() {
    const r = this.run, R = this.route, b = this.build; this.state = 'battle'; this.slow = 1; this.acc = 0; this.lagHp = 1; this.bt = new Battle(b, R, r.stop, r.seed * 3 + r.stop * 11 + r.hearts); this.ended = 0; this.sacks = 0; A.setMode(R.boss ? 'boss' : 'battle', r.stop / 10); this.X = this.crab.x; this.Y = ground(this.X, 0);
    const h = el('#hud', `<div class="hp"><i class="lag"></i><i class="h"></i><i class="ar"></i><b></b></div><div class="spd">${[1, 2, 3].map(s => `<button data-spd="${s}" aria-pressed="${this.meta.speed === s}" aria-label="${s} kat hız">${s}×</button>`).join('')}</div><div class="cds">${this.bt.its.map(x => `<div class="cd r${x.it.rar} ${x.def.cd ? '' : 'ps'}"><img src="${this.icon(x.def.id)}" alt="${x.def.n}"></div>`).join('')}</div>`); h.classList.add('sign'); ui.append(h); this.hud = { h: $('.h', h), lag: $('.lag', h), ar: $('.ar', h), t: $('.hp b', h), cd: [...h.querySelectorAll('.cd')] };
  }
  battleStep(dt) {
    const B = this.bt; if (!B) return; this.acc += dt; let g = 0; while (this.acc >= STEP && g++ < 12) { this.acc -= STEP; for (const f of B.foes) { f.ox = f.x; f.oy = f.y; } for (const s of B.shots) { s.ox = s.x; s.oy = s.y; } B.step(); for (const e of B.ev.splice(0)) this.onEv(e); if (!this.bt) return; }
    const k = clamp(this.acc / STEP, 0, 1); for (const f of B.foes) { f.rx = lerp(f.ox ?? f.x, f.x, k); f.ry = lerp(f.oy ?? f.y, f.y, k); this.foes.get(f)?.update(f, dt, this.X, this.Y); } for (const s of B.shots) { s.rx = lerp(s.ox ?? s.x, s.x, k); s.ry = lerp(s.oy ?? s.y, s.y, k); } this.fx.syncShots(B.shots, this.X, this.Y, dt);
    const n = B.nearest(1)[0]; if (n) this.crab.look.lerp(V.set(this.X + n.x, this.Y + n.y, 2.5), 0.1); const H = this.hud, h = B.hp / B.hpMax; this.lagHp = damp(this.lagHp, h, 3, dt); H.h.style.transform = `scaleX(${h})`; H.lag.style.transform = `scaleX(${this.lagHp})`; H.ar.style.transform = `scaleX(${Math.min(1, B.armor / B.hpMax)})`; const tx = Math.ceil(B.hp) + ' / ' + B.hpMax + (B.armor >= 1 ? ` +${Math.ceil(B.armor)}` : ''); if (H.tx !== tx) H.t.textContent = H.tx = tx;
    B.its.forEach((x, i) => { if (x.def.cd) H.cd[i].style.setProperty('--k', clamp(1 - x.cd / x.def.cd, 0, 1).toFixed(2)); const off = x.off > 0; if (off !== x.wo) { x.wo = off; H.cd[i].classList.toggle('off', off); const s = this.crab.slots.get(x.it.uid); if (s) s.off = off; } });
    const bs = B.foes.find(f => f.F.boss); if (bs) { let e = $('#boss'); if (!e) { e = el('#boss', `${bs.F.n}<div class="hp"><i class="lag"></i><i class="h"></i></div>`); ui.append(e); } bs.lg = damp(bs.lg ?? 1, bs.hp / bs.max, 3, dt); $('.h', e).style.transform = `scaleX(${bs.hp / bs.max})`; $('.lag', e).style.transform = `scaleX(${bs.lg})`; } else $('#boss')?.remove();
  }
  bars() { for (const f of this.bt.foes) { if (f.F.boss || f.hp >= f.max || f.st === 'hole') continue; const [x, y] = this.fx.proj(this.X + (f.rx ?? f.x), this.Y + (f.ry ?? f.y) + (f.F.mv === 'crab' ? 2.6 : f.r + 0.35), 0.5, V), w = clamp(f.r * 2.1 * this.ppu, 22, 90); this.fx.bar(x, y, w, 5, f.hp / f.max, f.poison > f.burn && f.poison > 1 ? '#7ed348' : f.burn > 1 ? '#ff8a3a' : '#f2604f'); } }
  onEv(e) {
    const X = this.X, Y = this.Y, fx = this.fx, c = this.crab, pos = x => (x.it ? c.slotWorld(x.it.uid, V) : V.set(X + x.px, Y + x.py, 1));
    switch (e.t) {
      case 'spawn': { const o = makeFoe(e.f.id, ground, this.route.pack); if (e.f.id === 'baron') o.crab.setItems([['top', 1, 0, 0, 2], ['fici', 2, 2, 2, 2], ['cakar', 1, 3, 3, 3], ['kafatasi', 4, 1, 1, 3], ['can', 2, 2, 0, 3], ['fici', 1, 3, 1, 1]].map(([id, rar, , cc, rr], i) => ({ uid: -50 - i, id, rar, lvl: 1, aff: [], c: cc, r: rr }))); this.gfx.scene.add(o.g); this.foes.set(e.f, o); o.update(e.f, 0.016, X, Y); if (e.f.F.boss) { this.banner(e.f.F.n, this.route.d, 1.8); A.play('roar'); } if (e.f.id === 'fener') this.fx.kick(0.4); break; }
      case 'fire': { c.punch(e.x.it.uid, e.k); const k = e.x.def.fx?.[0]?.k, id = e.x.def.id; pos(e.x); if (id === 'saz') A.play('music', 160); else if (id === 'can') A.play('bell', 200); else if (id === 'kiyamet') A.play('doom', 200); else if (id === 'gramofon' || id === 'plak') A.play('music', 200); else if (['bolt', 'pierce', 'bomb', 'slam'].includes(k)) { A.play('shoot'); fx.burst(0, V.x + 0.4, V.y, V.z + 0.3, 3, 2, 0.4, 0.2, '#ffe0a0'); } if (id === 'top' || id === 'cakar') fx.burst(2, V.x + 0.7, V.y, V.z + 0.2, 4, 1.4, 0.5, 0.5, '#d8d2c8', { vx: 1.5, a: 0.7 }); break; }
      case 'hit': { const f = e.f, d = Math.round(e.d); if (d >= 1) { const col = { zap: '#a6ecff', steam: '#ffc39a', beam: '#fff3a0', boom: '#ffd07a' }[e.kind] || '#fff'; fx.tally(f, X + f.x, Y + f.y + f.r + 0.3, e.d, e.crit ? '#ffd23f' : col, clamp(14 + Math.log2(d + 1) * 2.1, 15, 34) * (e.crit ? 1.3 : 1), { crit: e.crit }); } A.play(e.crit ? 'crit' : 'hit', 55); if (e.kind !== 'zap') fx.burst(0, X + f.x - f.r * 0.6, Y + f.y, 1.1, e.crit ? 7 : 3, 3.4, 0.3, 0.25, e.crit ? '#ffd23f' : '#fff'); break; }
      case 'dot': if (e.d >= 1) fx.tally(e.f.uid + (e.burn ? 'b' : 'p'), X + e.f.x + (e.burn ? -0.5 : 0.5), Y + e.f.y - e.f.r * 0.4, e.d, e.burn ? '#ff9a4a' : '#a4f06a', 14, { vy: -1.2, life: 0.7, pop: 0.3 }); fx.add(e.burn ? 0 : 1, X + e.f.x, Y + e.f.y, 1, 0, 1.2, 0, 0.3, 0.5, e.burn ? '#ff7a2a' : '#8fe04a', 0.8); break;
      case 'kill': { const o = this.foes.get(e.f), f = e.f; this.foes.delete(f); if (o) this.dying.push({ o, t: 0, d: f.F.boss ? 1.8 : f.F.elite ? 1.2 : 0.42, boss: f.F.boss || f.F.elite, s: o.s }); fx.burst(0, X + f.x, Y + f.y, 1, 9, 4, 0.5, 0.4, ['#fff', '#bff6ff']); fx.bubbles(X + f.x, Y + f.y, 1, f.F.boss ? 40 : 7, 1.8); A.play(f.F.pop ? 'boom' : 'die', 60); if (f.F.boss) { fx.kick(0.6); fx.boom(X + f.x, Y + f.y, 3); A.play('boom'); this.slow = 0.3; this.after(0.7, () => { if (!this.ended) this.slow = 1; }); } this.run.kills++; if (e.drop) { this.addDrop(null, X + f.x, Y + f.y, 0.6, 0); } break; }
      case 'pearl': fx.text(X + e.f.x, Y + e.f.y + 0.8, '+1 inci', '#ffe0f0', 17); A.play('pearl'); break;
      case 'hurt': { const d = Math.round(e.d); if (e.blocked > 0.5 && d < 1) { A.play('armor', 70); fx.text(X + 0.4, Y + 3.2, 'blok', '#cfeefc', 15); } else if (d >= 1) { c.hurt = Math.min(1, 0.35 + d / this.bt.hpMax * 5); this.pulse = Math.min(0.6, this.pulse + 0.1 + d / this.bt.hpMax * 1.6); A.play('hurt', 70); fx.tally('me', X + 1.2, Y + 2.6, e.d, '#ff8a7a', clamp(16 + d * 0.25, 17, 32), { pre: '−' }); fx.kick(clamp(d / this.bt.hpMax * 1.6, 0.04, 0.4)); } break; }
      case 'bite': { const o = this.foes.get(e.f); if (o && e.f.F.mv === 'swarm') e.f.vx -= 2; break; }
      case 'heal': fx.tally('heal', X - 0.6, Y + 3.4, Math.max(1, e.v), '#8dffb0', 17, { pre: '+' }); if (e.v > 2) { A.play('heal', 260); fx.burst(0, X, Y + 2, 1.5, 5, 1.6, 0.34, 0.6, '#7dffa8', { vy: 1.6 }); } break;
      case 'armor': fx.text(X - 1, Y + 3, '+' + Math.round(e.v) + ' zırh', '#cfeefc', 16); A.play('armor', 150); break;
      case 'chain': fx.bolt(e.pts.map(p => ({ x: X + p.x, y: Y + p.y })), e.foe ? '#ff9ad8' : '#8fe6ff', e.big); A.play('zap', 60); break;
      case 'boom': fx.boom(X + e.x, Y + e.y, e.r, e.vis); A.play('boom', 70); break;
      case 'steam': { pos(e.x); const a = V.clone(); for (const g of e.gs) for (let i = 0; i < 6; i++) { const t = i / 6; fx.add(2, lerp(a.x + 0.4, X + g.x, t), lerp(a.y, Y + g.y, t), 1.2, (X + g.x - a.x) * 0.5, (Y + g.y - a.y) * 0.5 + 0.5, 0.2, 0.6 + t * 0.5, 0.55 + Math.random() * 0.3, e.green ? '#c8f0a8' : '#fff', 0.55); } A.play('steam', 110); break; }
      case 'thrust': { pos(e.x); const a = V.clone(); for (const g of e.gs) fx.ribbon([[a.x, a.y], [lerp(a.x, X + g.x, 0.6), lerp(a.y, Y + g.y, 0.6)], [X + g.x + 0.7, Y + g.y]], 0.17, 0.2, e.x.def.id === 'vatoz' ? '#c9a2ff' : '#e6f6ff', { taper: 1, k: 1.6 }); A.play('cut', 60); break; }
      case 'wave': { pos(e.x); const col = { murekkep: '#7a6ae0', can: '#ffd23f', kiyamet: '#ff7a2a' }[e.id] || '#fff'; fx.ring(V.x, V.y, 0.4, 13, 0.6, col, 0.32, 1.2); if (e.id === 'kiyamet') { fx.ring(V.x, V.y, 0.2, 9, 0.75, '#ffd24a', 0.2, 1.2); fx.kick(0.3); } if (e.id === 'murekkep') for (let i = 0; i < 22; i++) fx.add(2, V.x + Math.random() * 9 + 1, V.y + (Math.random() - 0.5) * 4, 1, 1.5, 0, 0, 1.2, 0.9, '#33275e', 0.55); break; }
      case 'beam': { const L = 20; pos({ px: e.x, py: e.y }); const ax = X + e.x, ay = Y + e.y; for (const [w, col, k] of [[0.42, '#ffb52e', 1.2], [0.16, '#fff8d8', 3]]) fx.ribbon([[ax, ay], [ax + Math.cos(e.a) * L, ay + Math.sin(e.a) * L]], w, 0.34, col, { k }); A.play('zap'); fx.kick(0.08); break; }
      case 'dice': pos(e.x); fx.text(V.x, V.y + 0.7, `${e.a} + ${e.b}`, '#fff', 17, { life: 0.6, key: e.x }); A.play('dice', 100); if (e.a === 6 && e.b === 6) { this.banner('DÜŞEŞ!', '', 1.1); A.play('dus'); fx.kick(0.4); fx.ring(V.x, V.y, 0.4, 14, 0.7, '#ffd24a', 0.4, 1.2); } break;
      case 'horn': A.play('horn'); fx.ring(X, Y + 4, 0.5, 15, 0.9, '#fff3c0', 0.3, 1.2); fx.burst(2, X, Y + 5.2, 0, 14, 1.6, 1, 1.4, '#f2efe6', { vy: 1.8 }); fx.kick(0.12); break;
      case 'haste': { pos(e.a); const a = V.clone(); pos(e.b); fx.ribbon([[a.x, a.y], [V.x, V.y]], 0.09, 0.3, '#ffd24a', { z: 1.9 }); const s = c.slots.get(e.b.it.uid); if (s) s.glow = 1; break; }
      case 'mirror': c.punch(e.x.it.uid, 0.8); break;
      case 'save': A.play('save'); this.banner('Nazar çatladı!', 'Bir kez ölümden döndün.', 1.6); fx.burst(3, X, Y + 2.5, 1.6, 40, 7, 0.17, 0.9, ['#1746b0', '#53b9ee', '#fff'], { g: 7 }); this.slow = 0.35; this.after(0.7, () => { if (!this.ended) this.slow = 1; }); break;
      case 'storm': A.play('storm'); this.banner('Lodos bastırıyor!', 'Akıntı herkesi hırpalıyor, çabuk bitir.', 2); break;
      case 'claw': c.arms[0].jab = 1; fx.burst(3, X + e.f.x, Y + e.f.y, 1, 4, 3, 0.1, 0.3, '#fff'); break;
      case 'burst': fx.burst(2, X + e.f.x, Y + 0.3, 0.6, 12, 3, 0.8, 0.7, '#d8bf8e', { vy: 2 }); break;
      case 'dash': A.play('cut'); fx.bubbles(X + e.f.x, Y + e.f.y, 0.5, 8, 1.5); break;
      case 'spread': fx.ribbon([[X + e.a.x, Y + e.a.y], [X + e.b.x, Y + e.b.y]], 0.12, 0.3, '#8fe04a'); break;
      case 'foefire': { const o = this.foes.get(e.f); if (o?.crab) { const s = [...o.crab.slots.values()]; if (s.length) o.crab.punch(s[e.f.n % s.length].it.uid); o.crab.arms[0].jab = 0.6; } A.play(e.hv ? 'boom' : 'shoot', 90); break; }
      case 'call': this.banner('Hamsiler, yetişin!', '', 1.2); A.play('horn'); break;
      case 'lure': A.play('lure'); this.banner('Işığa bakma!', 'Birkaç eşyan büyülendi.', 1.3); fx.ring(X + e.f.x - 3.2, Y + e.f.y + 2.6, 0.3, 12, 1, '#8dffdc', 0.3, 1); break;
      case 'roar': A.play('roar'); fx.kick(0.2); break;
      case 'end': this.finish(e.win); break;
    }
  }
  finish(win) {
    if (this.ended) return; this.ended = 1; const c = this.crab, B = this.bt, r = this.run; r.time += B.t; this.slow = this.route.boss && win ? 0.3 : 0.5; for (const s of c.slots.values()) s.off = 0;
    if (win) { this.after(0.5, () => { c.cheer = 1; c.hop(5); A.play('win'); A.setMode('calm', r.stop / 10); this.banner(this.route.boss ? `${this.route.n} yenildi!` : 'Kazandın!', '', 1.5); }); this.after(this.route.boss ? 2.2 : 1.5, () => this.reward(true)); } else { c.duck = 1; A.play('lose'); A.setMode('calm', 1); this.banner('Kabuğuna çekildin', '', 1.7); this.after(2, () => this.reward(false)); }
  }
  clearFight() { this.fx.clear(); for (const [, o] of this.foes) { this.gfx.scene.remove(o.g); o.g.traverse(m => m.material?.dispose()); } this.foes.clear(); for (const d of this.dying) this.gfx.scene.remove(d.o.g); this.dying = []; for (const d of this.drops) this.gfx.scene.remove(d.g); this.drops = []; this.bt = null; }

  /* ---------- ganimet ---------- */
  addDrop(it, x, y, z, delay) {
    const g = it ? makeItemMesh(it) : meshOf(itemGeometry('kese')); g.position.set(x, y, z); g.scale.setScalar(it ? 0.86 : 0.7); g.rotation.set(Math.random() * 2, Math.random() * 6, Math.random() * 2); this.gfx.scene.add(g); const d = { it, g, x, z, y, vy: 0, t: -delay, s: Math.random() * 6 }; g.visible = delay <= 0; this.drops.push(d); return d;
  }
  beam(d) {
    const r = d.it.rar, h = [0, 0, 3.4, 6.5, 15][r]; if (!h) return; if (!this.bG) { this.bG = new T.PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0); } const m = new T.Mesh(this.bG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color(RARITY[r].c) }, uTime: U.uTime, a: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float uTime,a;void main(){float e=1.-abs(v.x-.5)*2.;float f=pow(e,2.)*pow(1.-v.y,1.3);f*=.8+.2*sin(v.y*22.-uTime*6.);gl_FragColor=vec4(c*f*2.4*a+vec3(1.)*pow(e,9.)*(1.-v.y)*.9*a,1.);}' })); m.scale.set(r === 4 ? 1.9 : 1.2, h, 1); d.bm = m; m.position.set(d.x, d.gy - 0.1, d.z - 0.25); this.gfx.scene.add(m);
  }
  moveDrops(dt) {
    for (const d of [...this.drops]) {
      d.t += dt * (this.rush && !d.fly ? 3 : 1); if (d.t < 0) continue; const g = d.g; if (!g.visible) { g.visible = true; this.fx.bubbles(d.x, d.y, d.z, 5, 1); } if (d.fly) { d.k = Math.min(1, (d.k || 0) + dt * 2.8); const e = d.k * d.k, tx = this.crab.x - 0.3, ty = this.Y + 2.6; g.position.set(lerp(d.fx, tx, e), lerp(d.fy, ty, e) + Math.sin(d.k * Math.PI) * 1.8, lerp(d.z, 1.6, e)); g.rotation.z += dt * 9; g.scale.setScalar(0.86 * (1 - e * 0.7)); if (d.bm) d.bm.material.uniforms.a.value = 1 - d.k; if (d.k >= 1) { this.gfx.scene.remove(g); g.traverse(o => o.material?.dispose()); if (d.bm) this.gfx.scene.remove(d.bm); this.drops.splice(this.drops.indexOf(d), 1); A.play('place', 30); this.crab.hop(1.6); this.fx.burst(0, tx, ty, 1.8, 5, 2.4, 0.4, 0.3, d.it ? RARITY[d.it.rar].c : '#ffd24a'); } continue; }
      if (!d.on) { d.vy = damp(d.vy, this.rush ? -14 : -6.4, 3, dt); d.y += d.vy * dt; d.gy = ground(d.x, d.z); g.position.set(d.x + Math.sin(d.t * 3 + d.s) * 0.28, d.y, d.z); g.rotation.z = Math.sin(d.t * 2.6 + d.s) * 0.5; g.rotation.x = Math.sin(d.t * 2 + d.s) * 0.4; g.rotation.y = Math.sin(d.t * 1.6 + d.s) * 0.7; if (Math.random() < dt * 14) this.fx.add(1, g.position.x, d.y + 0.4, d.z, 0, 1, 0, 0.16, 1, '#e6fff8', 0.8); const top = d.gy + (d.it ? defOf(d.it).h * 0.43 + 0.05 : 0.3); if (d.y <= top) { d.on = 1; d.y = top; d.land = 0; this.fx.burst(2, d.x, d.gy + 0.1, d.z, 7, 2.2, 0.6, 0.6, '#e2cc9c', { vy: 0.7, a: 0.7 }); if (d.it) { const r = d.it.rar; this.fx.burst(0, d.x, d.y, d.z + 0.5, 6 + r * 9, 2.5 + r, 0.4 + r * 0.06, 0.5 + r * 0.12, [RARITY[r].c, '#fff']); this.beam(d); A.loot(r); if (r >= 3) { this.crab.wide = 1.8; this.fx.kick(r === 4 ? 0.35 : 0.12); this.fx.ring(d.x, d.y, 0.3, r === 4 ? 6 : 3, 0.6, RARITY[r].c, 0.16, d.z + 0.6); } this.crab.look.set(d.x, d.y, d.z); d.cb?.(); } else A.play('place'); } }
      else { d.land = Math.min(1, d.land + dt * 4); g.position.set(d.x, d.y + Math.abs(Math.sin(d.land * Math.PI)) * 0.25, d.z); g.rotation.x = damp(g.rotation.x, d.it ? -0.16 : 0, 9, dt); g.rotation.y = damp(g.rotation.y, 0, 9, dt); g.rotation.z = damp(g.rotation.z, 0, 9, dt); if (d.bm) d.bm.material.uniforms.a.value = Math.min(1, d.land) * (0.8 + 0.2 * Math.sin(this.t * 3 + d.s)); }
    }
  }
  reward(win) {
    const r = this.run, B = this.bt, L = rollLoot(r, this.build, this.route, B.drops, win); L.pearls += B.pearls + (win ? this.build.g.endPearl : 0); const top = [...B.stat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([i, d]) => [B.its[i].it, d]); this.report = top; for (const d of this.drops) { this.fx.burst(0, d.x, d.y, d.z, 14, 3, 0.4, 0.5, '#ffd24a'); this.gfx.scene.remove(d.g); } this.drops = []; const st = STOPS[r.stop - 1]; this.fx.clear(); for (const [, o] of this.foes) this.gfx.scene.remove(o.g); this.foes.clear(); this.bt = null;
    if (!win) { r.hearts--; r.bag.push(...L.items.map(i => ({ ...i, isNew: 1 }))); r.pearls += L.pearls; r.looted += 2; r.net = 0; for (const i of L.items) this.see(i.id); if (r.hearts <= 0) return this.over(false); this.crab.duck = 0.4; this.clearUI(); this.state = 'loot'; this.top(); this.openModal('box sign', `<h2>Bir can simidi gitti</h2><p style="margin:8px 0">Kalan: ${r.hearts}. Akıntı teselli olarak ${L.pearls} inci ve şunları bıraktı. Sırtını yeniden diz, aynı durağı bir daha dene.</p><div class="lootrow" style="margin:12px 0 16px">${L.items.map(i => lootCard(i, this.icon(i.id)).outerHTML).join('')}</div><button class="btn go" data-ui="retry">Yeniden hazırlan</button>`, 0); return; }
    const next = () => { if (st.shell && r.stop < 10) this.chooseShell(st.shell); else if (r.stop >= 10) this.over(true); else this.nextStop(); };
    const rain = () => { this.clearUI(); this.state = 'loot'; this.top(); this.lootShow(L, this.route.boss ? 'Ganimetin büyüğü!' : 'Ganimet!', next, 0.1); };
    if (this.route.elite) { this.clearUI(); this.state = 'loot'; this.top(); this.pickCb = i => { L.items.push(this.route.pack[i]); this.closeModal(); rain(); }; this.openModal('', `<h2>Haydut’un sırtından birini seç</h2><div class="lootrow">${this.route.pack.map((i, n) => { const e = lootCard(i, this.icon(i.id), 'button'); e.dataset.pick = n; return e.outerHTML; }).join('')}</div>`, 0); } else rain();
  }
  lootShow(L, head, done, wait = 0) {
    this.rush = 0; const r = this.run, n = L.items.length, v = this.openModal('', `<h2>${head}</h2>${this.report?.length ? `<div class="rep">${this.report.map(([i, d]) => `<div><img src="${this.icon(i.id)}" alt=""><i style="width:${Math.max(5, d / this.report[0][1] * 100)}%"></i><span>${fmt(d)} hasar</span></div>`).join('')}</div>` : ''}<div class="lootrow"></div><div class="lb" style="min-height:58px"></div>`, 0, 'low'); v.style.pointerEvents = 'none'; const row = $('.lootrow', v); this.lootDone = done; this.lootL = L; let landed = 0; const W = this.port ? 4 : 5.9;
    L.items.forEach((it, i) => { const x = this.crab.x + 2.9 + (n > 1 ? (i % 2 ? i : i) / (n - 1) * W : W / 2) + (Math.random() - 0.5) * 0.3, z = i % 2 ? 2.3 : 0.3, d = this.addDrop(it, x, 9.5 + Math.random() * 2, z, wait + i * 0.3 + (it.rar === 4 ? 0.5 : 0)); d.cb = () => { row.append(lootCard(it, this.icon(it.id))); if (++landed === n) this.after(0.25, () => { const b = $('.lb', v); if (b) { b.innerHTML = `<button class="btn go" data-ui="collect" style="pointer-events:auto">Topla${L.pearls ? ` <small>+${L.pearls} <i class="pr"></i></small>` : ''}${L.heart ? ' <small>+1 can simidi</small>' : ''}</button>`; } }); }; });
  }
  collect() { const L = this.lootL; if (!L) return; this.lootL = null; const r = this.run; this.report = null; for (const i of L.items) { i.isNew = 1; r.bag.push(i); this.see(i.id); r.looted++; } r.pearls += L.pearls; r.hearts = Math.min(3, r.hearts + L.heart); this.closeModal(); let k = 0; for (const d of this.drops) { d.fly = 1; d.fx = d.g.position.x; d.fy = d.g.position.y; d.t = -k++ * 0.06; } if (L.pearls) A.play('pearl'); this.top(); this.after(0.55 + k * 0.06, () => this.lootDone()); }
  chooseShell(ids) { this.state = 'loot'; this.crab.cheer = 0; this.openModal('', `<h2>Yeni bir ev buldun</h2><p>Büyük kabuk, daha çok eşya. Seçtiğinin huyu sonuna kadar seninle.</p><div class="cards">${ids.map(i => shellCard(i, this.icon(i))).join('')}</div>`, 0); }
  takeShell(id) { const r = this.run, c = this.crab; this.closeModal(); r.shell = id; for (const i of r.placed) { delete i.c; delete i.r; r.bag.push(i); } r.placed = []; this.state = 'shell'; A.play('fuse'); this.tween(0.45, k => c.shellG.scale.setScalar(Math.max(0.02, SHELLS[id].sc * (1 - k))), () => { c.setShell(id); c.setItems([]); this.fx.burst(2, c.x, 2.4, 1, 26, 4, 1.2, 0.8, '#f2efe6'); this.fx.burst(0, c.x, 2.6, 1.6, 40, 6, 0.5, 0.8, ['#ffd24a', '#fff']); this.fx.kick(0.3); A.play('boom'); c.hop(6); c.wide = 1.5; const s = SHELLS[id].sc; this.tween(0.5, k => c.shellG.scale.setScalar(s * (k < 0.6 ? k / 0.6 * 1.18 : 1.18 - (k - 0.6) / 0.4 * 0.18))); this.banner(SHELLS[id].n, SHELLS[id].d, 2.2); this.after(1.2, () => { autoArrange(r, 140, r.seed); this.nextStop(); }); }); }
  endModal() { this.endV = null; const v = this.openModal('box sign', this.endHTML, 0); this.endV = v; }
  nextStop() { this.run.stop++; this.run.net = 0; this.prep(); }
  over(win) {
    const r = this.run; this.saved = null; if (win) this.meta.wins++; this.meta.best = Math.max(this.meta.best, r.stop); this.save(); this.clearUI(); this.state = 'win'; if (win) { this.crab.cheer = 1; A.play('win'); }
    this.endV = null; this.endHTML = `<h2>${win ? 'Kandilli’nin dibine indin!' : 'Dalış burada bitti'}</h2><p style="margin-top:8px">${win ? 'Demonun sonu. Bir konserve kutusuyla başladın, sırtında koca bir ev var.' : `${STOPS[r.stop - 1].n}, −${STOPS[r.stop - 1].m} metre. Kabuğun kaldı, kendin kaçtın.`}</p><div class="nums"><div><b>${win ? 110 : STOPS[r.stop - 1].m} m</b>derinlik</div><div><b>${r.looted}</b>ganimet</div><div><b>${r.kills}</b>düşman</div><div><b>${r.fuses}</b>kaynaşma</div><div><b>${this.meta.seen.length}/${Object.keys(ITEMS).length}</b>defter</div></div><div class="seg" style="flex-wrap:wrap"><button class="btn go" data-ui="new">Yeniden dal</button><button class="btn lite" data-ui="book">Defter</button><button class="btn lite" data-ui="home">Ana ekran</button></div>`; this.endModal();
  }
}
document.fonts?.load('20px "Paytone One"').catch(() => {});
window.KABUK = new Game();
