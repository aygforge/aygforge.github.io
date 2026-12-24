// Application controller: one state machine, one active attempt, one animation frame loop.
import { Sim, equipment, ST } from './game/sim.js';
import { Bot } from './game/bot.js';
import { View, QUALITY, STREAK_WINDOW, streakTier } from './game/view.js';
import { Input } from './game/input.js';
import { Atlas } from './art/atlas.js';
import { buildLevel, buildDaily, buildEndless } from './content/levels.js';
import { PHY } from './content/economy.js';
import * as P from './meta/profile.js';
import { Store } from './save/store.js';
import { setLocale, t, name, num, locale } from './ui/i18n.js';
import { WORLDS } from './content/worlds.js';
import { VACUUMS, SKINS } from './content/vacuums.js';
import { installArt, icon, stickArt } from './ui/icons.js';
import { worldThumb } from './ui/art.js';
import * as S from './ui/screens.js';

const AUTOSAVE = 20;
export class App {
  constructor(root, env = {}) {
    this.root = root; this.now = env.now || (() => Date.now()); this.store = env.store || new Store(safeLS(), typeof indexedDB === 'undefined' ? null : indexedDB);
    root.innerHTML = `<div id="stage"><canvas id="cv"></canvas><div id="ui"></div><div id="stick" aria-label="Joystick"><i class="base"></i><i class="knob"></i></div><div id="over"></div><div class="toasts" id="toasts"></div></div><div id="gate" role="alert">${icon('phone', 96)}<div id="gt"></div></div>`;
    this.$ = (q) => root.querySelector(q); this.stage = this.$('#stage'); this.ui = this.$('#ui'); this.over = this.$('#over'); installArt(document.documentElement);
    this.atlas = new Atlas(); this.view = new View(this.$('#cv'), this.atlas); const [sb, sk] = stickArt(); this.stick = this.$('#stick'); this.$('.base').style.backgroundImage = `url(${sb})`; this.$('.knob').style.backgroundImage = `url(${sk})`; this.input = new Input(this.$('#cv'), this.stick); this.input.view = this.view;
    this.mode = 'boot'; this.screen = ''; this.back = 'home'; this.att = null; this.sim = null; this.demo = null; this.acc = 0; this.last = 0; this.paused = false; this.queue = []; this.colW = 1; this.colSel = null; this.mtab = 'machines'; this.stats = { frames: [], steps: 0, dropped: 0 };
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || this.gated) return; this.act(b.dataset.a, b.dataset.v); });
    for (const [o, e, f] of [[window, 'resize', () => this.layout()], [window, 'orientationchange', () => this.layout()], [document, 'visibilitychange', () => document.hidden && this.background()], [window, 'pagehide', () => this.background()], [window, 'blur', () => this.input.clear()], [document, 'gesturestart', (v) => v.preventDefault()], [window, 'keydown', (v) => { if (v.code === 'Escape' || v.code === 'KeyP') { if (this.mode === 'play' && !this.paused) this.act('pause'); else if (this.mode === 'play' && this.modal === 'pause') this.act('resume'); } }]]) o.addEventListener(e, f);
    window.visualViewport?.addEventListener('resize', () => this.layout());
  }
  async boot() {
    setLocale((navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en'); const r = await this.store.load(); let note = null;
    if (r.best) { this.p = r.best.state.profile; this.att = r.best.state.attempt || null; if (r.damaged) note = 'recovered'; } else { this.p = P.newProfile(locale()); if (r.damaged) note = 'damaged'; }
    setLocale(this.p.settings.locale); this.applySettings(); this.store.onconflict = () => this.conflict(); this.store.onstatus = () => this.saveLabel(); this.layout(); this.startDemo();
    if (r.newer) { this.show('home'); this.setOver(S.confirm(t('newer'), t('newerSub'), t('close'), 'noop', t('settings'), 'noop').replace(/<button class="btn fr f-teal[\s\S]*?<\/button>/, ''), 'newer'); }
    else if (!this.p.settings.chosen) this.setUI(S.language(), 'language'); else { this.show('home'); const l = this.p.lastResult; if (l && !l.seen) this.showResult(l); }
    if (note) this.toast(t(note), 'warn'); requestAnimationFrame((ts) => this.frame(ts)); return this;
  }
  // ---- layout and frame loop
  layout() {
    const W = window.innerWidth, H = window.innerHeight, hand = matchMedia('(pointer: coarse)').matches && Math.min(W, H) < 600, gate = hand && W > H; if (!W || !H) return;
    const w = W / H > 0.8 ? Math.round(H * 0.6) : W, st = this.stage.style; if (!gate) { st.width = w + 'px'; st.height = H + 'px'; st.left = Math.round((W - w) / 2) + 'px'; st.top = '0'; this.root.classList.toggle('wide', w < W); const u = Math.min(1.75, Math.max(0.8, Math.min(w / 360, H / 610))); document.documentElement.style.setProperty('--u', u.toFixed(4) + 'px'); this.u = u; this.view.dpr = Math.min(2, window.devicePixelRatio || 1); this.view.resize(w, H, this.view.dpr); this.safeArea(); }
    if (gate !== !!this.gated) { this.gated = gate; const g = this.$('#gate'); g.classList.toggle('on', gate); this.$('#gt').innerHTML = `${t('rotate')}<br>${t('rotateSub')}`; this.input.clear(); if (gate && this.mode === 'play' && !this.paused && !this.done) this.act('pause'); }
  }
  safeArea() { const cs = getComputedStyle(this.stage), px = (k) => parseFloat(cs.getPropertyValue(k)) || 0; const pr = document.createElement('div'); pr.style.cssText = 'position:absolute;visibility:hidden;padding-top:var(--st);padding-bottom:var(--sb)'; this.stage.append(pr); const q = getComputedStyle(pr), a = parseFloat(q.paddingTop) || 0, b = parseFloat(q.paddingBottom) || 0; pr.remove(); void px; this.view.safe = this.mode === 'play' ? { top: a + 64 * this.u, bottom: b + (this.input.mode === 'stick' ? 138 : this.finishOn ? 76 : 14) * this.u } : { top: a + 150 * this.u, bottom: b + 250 * this.u }; }
  frame(ts) {
    requestAnimationFrame((q) => this.frame(q)); const raw = this.last ? (ts - this.last) / 1000 : 0; this.last = ts; if (document.hidden || this.gated) return; const dt = Math.min(0.1, raw), t0 = performance.now();
    if (this.queue.length) { const f = this.queue.shift(); f(); }
    if (this.mode === 'play' && this.sim) { if (!this.paused) this.advance(dt); else if (!this.dirty) return; this.view.draw(this.paused ? 1 : this.acc / PHY.dt, this.paused ? 0 : dt, { hint: this.sim.percent >= 90 && this.sim.captured < this.sim.total }); this.dirty = false; }
    else if (this.mode === 'result') this.view.draw(1, dt); else if (this.demo && (this.screen === 'home' || this.screen === 'language')) { this.acc = Math.min(this.acc + dt, 0.08); while (this.acc >= PHY.dt) { this.demo.step(this.bot.command()); this.acc -= PHY.dt; } this.view.feedback(this.demo.events); this.demo.events.length = 0; if (this.demo.captured >= this.demo.total) this.startDemo(); this.view.draw(this.acc / PHY.dt, dt); }
    const f = this.stats.frames; f.push([raw * 1000, performance.now() - t0]); if (f.length > 1200) f.shift();
  }
  advance(dt) {
    if (this.slow > 0) { this.slow -= dt; dt *= 0.3; } this.acc += dt; let n = 0; const s = this.sim; while (this.acc >= PHY.dt && n < 5) { s.step(this.done ? null : this.input.command(s)); this.acc -= PHY.dt; n++; if (!this.done) this.meta.secs += PHY.dt; } if (this.acc > PHY.dt) { this.stats.dropped++; this.acc = 0; } this.stats.steps += n;
    if (s.events.length) { const c = s.events.filter((e) => e.k === 'capture'); this.view.feedback(s.events); s.events.length = 0; if (c.length) this.onCapture(c); }
    if (this.combo && s.tick - this.comboAt > STREAK_WINDOW * 60) { this.combo = 0; this.h.combo.classList.remove('on'); }
    this.saveT += dt; if (this.saveT >= AUTOSAVE && !this.done) this.commit();
    if (this.done) { this.doneT -= dt; if (this.doneT <= 0 && !this.modal) this.finish(); }
  }
  // ---- play
  makeLevel(mode, ref) { return mode === 'level' ? buildLevel(ref) : mode === 'daily' ? buildDaily(ref.slice(0, 10), this.dailyWorld(ref)) : buildEndless(ref); }
  dailyWorld() { return this.meta?.maxWorld || P.maxWorld(this.p); }
  startDemo() { this.view.coinTarget = null; this.view.demoMode = true; this.view.coinFactor = 1; const id = P.highestLevel(this.p), lv = buildLevel(Math.min(200, Math.max(id, 2))); this.demo = new Sim(lv, equipment({ power: 40, range: 30, speed: 0 }, this.p.model)); this.bot = new Bot(this.demo, 'slow'); this.view.maxParts = 40; this.view.load(this.demo, this.p.skin); }
  request(mode, ref) { if (this.att && this.att.snap.e.some((e) => e.length === 1)) { this.pendingStart = [mode, ref]; const s = this.restoreSim(this.att, true); this.setOver(S.confirm(t('runWarn'), t('runWarnSub', num(P.rewards(this.p, this.att.meta, s).base)), t('goBack'), 'continue', t('startNew'), 'startpending'), 'warn'); return; } this.start(mode, ref); }
  start(mode, ref) { const at = P.newAttempt(this.p, mode, ref, this.now()); at.maxWorld = P.maxWorld(this.p); this.meta = at; const sim = new Sim(this.makeLevel(mode, ref), equipment(at.stats, at.model)); this.enter(at, sim, null); this.commit(); }
  restoreSim(a) { const keep = this.meta; this.meta = a.meta; const lv = this.makeLevel(a.meta.mode, a.meta.ref); this.meta = keep; return Sim.restore(lv, equipment(a.meta.stats, a.meta.model), a.snap); }
  resumeSaved() { const a = this.att; try { const sim = this.restoreSim(a); this.meta = a.meta; this.enter(a.meta, sim, a.clean); } catch { this.att = null; this.commit(); this.toast(t('damaged'), 'warn'); this.show('home'); } }
  enter(at, sim, clean) {
    this.closeOver(); this.demo = null; this.meta = at; this.sim = sim; this.mode = 'play'; this.paused = false; this.done = false; this.acc = 0; this.saveT = 0; this.combo = 0; this.finishOn = false; this.marks = sim.stars; this.applySettings(); this.setUI(S.hud(sim, at), 'play'); this.h = Object.fromEntries([...this.ui.querySelectorAll('[data-h]')].map((e) => [e.dataset.h, e]));
    const pr = this.h.pend.getBoundingClientRect(), sr = this.stage.getBoundingClientRect(); this.view.coinTarget = [pr.left - sr.left + pr.width / 2, pr.top - sr.top + pr.height / 2]; this.safeArea(); this.view.demoMode = false; this.view.load(sim, at.skin, clean); this.view.coinFactor = P.rewards(this.p, at, sim).factor || 1; this.slow = 0; this.prep = this.view.prepare(); this.input.clear(); this.input.enabled = true; this.input.used = 0; const run = () => { if (this.prep && !this.prep.next().done) this.queue.push(run); }; run();
    this.updateHud(true); this.tut = !this.p.tutorial && at.mode === 'level' && at.ref === 1; if (this.tut) this.h.msg.innerHTML = S.ribbon(this.input.mode === 'stick' ? t('useStick') : matchMedia('(pointer: coarse)').matches ? t('drag') : t('dragKeys'), 'hand', 'teal', 'hand'); this.stick.classList.toggle('teach', this.tut);
    if (sim.captured >= sim.total) { this.done = true; this.doneT = 0.2; }
  }
  onCapture(c) {
    const s = this.sim; this.combo += c.length; this.comboAt = s.tick; if (this.combo >= 5 && !this.done) { const n = this.combo, k = streakTier(n) - 1, C = this.h.combo, e = C.firstElementChild; e.textContent = `${t('praise' + (k + 1))}! ${num(n)}`; C.className = `ribbon fr f-${['teal', 'gold', 'coral', 'grape'][k]} combo on${k !== this.comboK ? ' tierup' : ''}`; if (k !== this.comboK) { this.comboK = k; void C.offsetWidth; } }
    if (this.p.settings.haptics && navigator.vibrate && performance.now() - (this.vib || 0) > 80) { this.vib = performance.now(); navigator.vibrate(c.some((e) => e.e.def.group > 1) ? 14 : 7); }
    if (this.tut && s.captured >= 3) { this.tut = false; this.p.tutorial = true; this.h.msg.innerHTML = ''; this.stick.classList.remove('teach'); }
    this.updateHud(); const st = s.stars; if (st > this.marks) { this.marks = st; if (st === 1) this.flash(t('hint80'), 'star', 'gold'); if (st === 2 && this.meta.mode === 'level' && this.p.best[this.meta.ref - 1] < 2) this.flash(t('hint90'), 'star', 'green'); if (st < 3) this.view.milestone(); if (st >= 1 && st < 3) this.commit(); }
    if (s.captured >= s.total && !this.done) { this.done = true; this.doneT = this.p.settings.reduced ? 0.7 : 1.9; this.slow = this.p.settings.reduced ? 0 : 0.55; this.h.bot.innerHTML = ''; this.h.combo.classList.remove('on'); this.h.msg.innerHTML = S.ribbon(t('perfect'), 'star', 'gold'); this.view.celebrate(); }
  }
  flash(text, ic, color) { const m = this.h.msg; m.innerHTML = S.ribbon(text, ic, color); const el = m.firstElementChild; setTimeout(() => { if (el.isConnected) el.remove(); this.updateHud(); }, 2200); }
  updateHud() {
    if (!this.sim || this.screen !== 'play') return; const s = this.sim, f = s.captured / s.total, h = this.h, r = P.rewards(this.p, this.meta, s); h.count.textContent = `${s.captured}/${s.total}`; h.bar.style.width = (f * 100).toFixed(2) + '%'; const c = num(s.captured ? r.base : 0); if (h.coins.textContent !== c) { h.coins.textContent = c; const n = performance.now(); if (n - (this.bumpAt || 0) > 220) { this.bumpAt = n; h.pend.classList.remove('bump'); h.bar.classList.remove('hot'); h.count.classList.remove('hot'); void h.pend.offsetWidth; h.pend.classList.add('bump'); h.bar.classList.add('hot'); h.count.classList.add('hot'); } }
    for (const n of this.ui.querySelectorAll('.notch')) if (s.captured * 100 >= +n.dataset.n * s.total && !n.classList.contains('on')) { n.classList.add('on'); n.firstElementChild.style.backgroundImage = 'var(--i-star)'; }
    if (s.stars >= 1 && !this.finishOn && !this.done) { this.finishOn = true; h.bot.innerHTML = S.btn('green', 'askfinish', t('finish'), { icon: 'finish', h: 13 }); this.safeArea(); }
    const left = s.total - s.captured; if (s.percent >= 90 && left && !h.msg.childElementCount && !this.done) { h.msg.innerHTML = S.ribbon(t('lastOnes', left), 'vac'); h.left = h.msg.querySelector('span'); } else if (h.left?.isConnected && left) h.left.textContent = t('lastOnes', left);
  }
  finish() {
    if (this.mode !== 'play' || !this.sim) return; const r = P.settle(this.p, this.meta, this.sim); if (!r) return; if (this.p.settings.chosen && this.meta.ref === 1) this.p.tutorial = true;
    this.att = null; this.meta = null; this.mode = 'result'; this.input.enabled = false; this.paused = false; this.saveState(); this.setUI('', 'result'); this.showResult(r);
  }
  showResult(r) {
    this.res = r; this.after = []; if (r.champion) this.after.push(() => this.setOver(S.champion(this.p), 'unlock')); for (const m of r.models) this.after.push(() => this.setOver(S.unlock(m, this.p), 'unlock')); this.setOver(S.result(r, this.p), 'result');
    const c = this.over.querySelector('[data-count]'), a = performance.now(); if (c && !this.p.settings.reduced) { const tick = () => { if (!c.isConnected) return; const f = Math.min(1, (performance.now() - a) / 900); c.textContent = '+' + num(r.total * f); if (f < 1) requestAnimationFrame(tick); }; tick(); }
    if (this.after.length) setTimeout(() => { if (this.modal === 'result') this.nextNews(); }, 1200);
  }
  nextNews() { const f = this.after?.shift(); if (f) f(); else if (this.res) { this.setOver(S.result(this.res, this.p), 'result'); this.over.querySelectorAll('.hit').forEach((e) => { e.style.animation = 'none'; }); } }
  seen() { if (this.res && !this.res.seen) { this.res.seen = true; this.saveState(); } this.res = null; this.after = null; }
  // ---- save
  snapshot() { if (this.mode === 'play' && this.sim && this.meta && !(this.done && !this.sim.captured)) this.att = { meta: this.meta, snap: this.sim.snapshot(), clean: this.view.cleanString(), mode: this.meta.mode, ref: this.meta.ref }; }
  saveState() { const ok = this.store.save({ profile: this.p, attempt: this.att }, this.now()); this.saveLabel(); return ok; }
  commit() { this.snapshot(); this.saveT = 0; return this.saveState(); }
  background() { this.input.clear(); if (!this.p) return; if (this.mode === 'play' && !this.paused && !this.done) this.act('pause'); this.commit(); }
  saveText() { const s = this.store.status; return s === 'fail' ? t('saveFail') : s === 'conflict' || s === 'newer' ? t('saveLocked') : s === 'busy' ? t('saveBusy') : t('saved', new Date(this.store.at || this.now()).toLocaleTimeString(locale() === 'tr' ? 'tr-TR' : 'en-GB', { hour: '2-digit', minute: '2-digit' })); }
  saveLabel() { for (const e of this.root.querySelectorAll('[data-save]')) e.textContent = this.saveText(); if (this.store.status === 'fail' && !this.warned) { this.warned = true; this.toast(t('saveFail'), 'warn'); } }
  conflict() { this.paused = true; this.input.enabled = false; this.setOver(S.confirm(t('otherTab'), t('otherTabSub'), t('useHere'), 'reload', '', 'noop').replace(/<button class="btn fr f-teal[\s\S]*?<\/button>/, ''), 'conflict'); }
  // ---- screens
  setUI(html, id) { this.ui.innerHTML = html; this.screen = id; this.root.classList.toggle('playing', id === 'play'); this.thumbs(); }
  setOver(html, id) { const had = !!this.over.firstElementChild; this.over.innerHTML = html; if (had && this.over.firstElementChild) this.over.firstElementChild.style.animation = 'none'; this.modal = id; this.thumbs(); }
  closeOver() { this.over.innerHTML = ''; this.modal = null; }
  thumbs() { for (const e of this.root.querySelectorAll('img[data-thumb]:not([src])')) { const w = +e.dataset.thumb; this.queue.push(() => { if (e.isConnected) e.src = worldThumb(w); }); } }
  toast(text, ic, color = 'dark') { const T = this.$('#toasts'); if (T.childElementCount > 1) T.firstElementChild.remove(); const d = document.createElement('div'); d.className = `toast row fr f-${color}`; d.innerHTML = `${ic ? icon(ic, 24) : ''}<span>${text}</span>`; T.append(d); setTimeout(() => d.remove(), 2400); }
  applySettings() { const s = this.p.settings; setLocale(s.locale); document.documentElement.lang = locale(); this.view.maxParts = QUALITY[s.quality] || QUALITY.high; this.view.shakeOn = !!s.shake; this.view.reduced = !!s.reduced || s.quality === 'low'; const lite = s.quality === 'low'; if (lite !== !!this.view.lite) { this.view.lite = lite; if (this.view.cssW) this.view.resize(this.view.cssW, this.view.cssH, this.view.dpr || 1); this.dirty = true; } if (this.input.mode !== s.control) { this.input.clear(); this.input.mode = s.control; } this.root.classList.toggle('stickmode', s.control === 'stick'); this.root.classList.toggle('calm', !!s.reduced); }
  show(id, arg) {
    const p = this.p; if (id === 'home') { if (this.mode !== 'menu' || !this.demo) { this.mode = 'menu'; this.sim = null; this.input.enabled = false; this.safeArea(); if (!this.demo) this.startDemo(); this.safeArea(); } this.closeOver(); this.setUI(S.home(p, this.att, P.utcDay(this.now())), id); return; }
    if (this.mode === 'result') { this.mode = 'menu'; this.sim = null; this.input.enabled = false; }
    const same = this.screen === id, scr = same ? this.ui.querySelector('.body')?.scrollTop : 0, tabs = same ? this.ui.querySelector('.wtabs')?.scrollLeft : null;
    const html = { worlds: () => S.worlds(p), world: () => S.world(p, arg), upgrade: () => S.upgrade(p, this.att, this.back), machines: () => S.machines(p, this.mtab), collection: () => S.collection(p, this.colW, this.colSel), daily: () => S.daily(p, P.utcDay(this.now()), this.zone()), endless: () => S.endless(p, buildEndless(p.endless.depth)), settings: () => S.settings(p, { from: this.back, haptics: 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches, fullscreen: !!document.documentElement.requestFullscreen }, this.saveText()) }[id]();
    this.closeOver(); this.setUI(html, id); if (same) { const s = this.ui.querySelector('.screen'); s.style.animation = 'none'; const b = this.ui.querySelector('.body'); if (b) b.scrollTop = scr; const w = this.ui.querySelector('.wtabs'); if (w && tabs !== null) w.scrollLeft = tabs; } else if (id === 'worlds') { const c = this.ui.querySelectorAll('.world')[P.maxWorld(p) - 1]; if (c) this.ui.querySelector('.body').scrollTop = c.offsetTop - 90; } else if (id === 'collection') this.ui.querySelector('.wtabs').scrollLeft = (this.colW - 2) * 51 * this.u;
  }
  zone() { return new Date(P.utcDay(this.now()) + 'T00:00:00Z').toLocaleTimeString(locale() === 'tr' ? 'tr-TR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }); }
  act(a, v) {
    const p = this.p; if (!p) return; if (this.store.status === 'conflict' && a !== 'reload') return; if (this.store.status === 'newer') return; const n = +v;
    switch (a) {
      case 'lang': p.settings.locale = v; p.settings.chosen = true; this.applySettings(); this.saveState(); this.show('home'); break;
      case 'home': if (this.res) this.seen(); this.show('home'); break;
      case 'continue': if (this.res) this.seen(); if (this.att) this.resumeSaved(); else this.start('level', P.highestLevel(p)); break;
      case 'startpending': { const q = this.pendingStart; this.att = null; if (q) this.start(...q); break; }
      case 'worlds': this.show('worlds'); break; case 'world': this.show('world', n); break; case 'level': if (P.isUnlocked(p, n)) this.request('level', n); break;
      case 'worldlock': this.toast(t('worldLock', (n - 1) * 10), 'lock'); break; case 'levellock': this.toast(t('levelLock', n - 1), 'lock'); break;
      case 'pause': if (this.mode === 'play' && !this.paused && !this.done) { this.paused = true; this.dirty = true; this.input.clear(); this.input.enabled = false; this.commit(); this.setOver(S.pause(this.sim, this.meta, 0, this.saveText()), 'pause'); } break;
      case 'resume': this.closeOver(); if (this.screen !== 'play') { this.resumeSaved(); break; } this.paused = false; this.acc = 0; this.input.clear(); this.input.enabled = true; break;
      case 'askrestart': this.setOver(S.confirm(t('restartAsk'), t('discard', num(P.rewards(p, this.meta, this.sim).base * (this.sim.captured ? 1 : 0))), t('restart'), 'restart', t('cancel'), 'repause'), 'ask'); break;
      case 'askleave': this.setOver(S.confirm(t('leaveAsk'), t('discard', num(P.rewards(p, this.meta, this.sim).base * (this.sim.captured ? 1 : 0))), t('leave'), 'leave', t('cancel'), 'repause'), 'ask'); break;
      case 'repause': this.setOver(S.pause(this.sim, this.meta, 0, this.saveText()), 'pause'); break;
      case 'restart': { const m = this.meta; this.att = null; this.start(m.mode, m.ref); break; }
      case 'leave': this.att = null; this.meta = null; this.sim = null; this.mode = 'menu'; this.demo = null; this.saveState(); this.show('home'); break;
      case 'saveexit': this.commit(); this.sim = null; this.meta = null; this.mode = 'menu'; this.demo = null; this.show('home'); break;
      case 'askfinish': if (this.mode === 'play' && !this.done && !this.paused) { this.paused = true; this.dirty = true; this.input.clear(); this.input.enabled = false; const left = this.sim.total - this.sim.captured; this.setOver(S.confirm(t('finishAsk'), t('finishAskSub', left) + (this.sim.stars < 2 && this.meta.mode === 'level' ? ' ' + t('next90') : ''), t('keep'), 'resume', t('finish'), 'finish'), 'ask'); } break;
      case 'finish': if (this.sim && this.sim.stars >= 1) { this.closeOver(); this.finish(); } break;
      case 'nextlevel': { const r = this.res; if (!r) break; this.seen(); this.start(r.mode, r.mode === 'level' ? r.ref + 1 : p.endless.depth); break; }
      case 'replay': { const r = this.res; if (!r) break; this.seen(); this.start(r.mode, r.mode === 'daily' ? P.utcDay(this.now()) : r.ref); break; }
      case 'resultmap': { const r = this.res; this.seen(); this.demo = null; this.show('world', r ? Math.ceil(r.ref / 10) : P.maxWorld(p)); break; }
      case 'closemodal': this.nextNews(); break;
      case 'upgrade': if (this.res) { this.seen(); this.demo = null; } this.back = 'home'; this.show('upgrade'); break;
      case 'buy': { const [s, c] = v.split(':'), cost = P.bulkCost(p, s, +c); if (P.buyStat(p, s, +c)) { this.saveState(); this.show('upgrade'); this.ui.querySelectorAll('.up')[['power', 'range', 'speed'].indexOf(s)]?.classList.add('bought'); this.toast(t('bought', t(s)), s); } else if (cost) this.toast(t('short', num(cost - p.coins)), 'coin'); break; }
      case 'machines': this.show('machines'); break; case 'mtab': this.mtab = v; this.screen = ''; this.show('machines'); break;
      case 'machine': if (P.modelOpen(p, n)) { p.model = n; this.demo = null; this.saveState(); this.show('machines'); } break; case 'skin': if (P.skinOpen(p, n)) { p.skin = n; this.demo = null; this.saveState(); this.show('machines'); } break; case 'auto': p.autoModel = !p.autoModel; this.saveState(); this.show('machines'); break;
      case 'machlock': this.toast(t('unlockAt', VACUUMS[n].unlock), 'lock'); break; case 'skinlock': this.toast(`${name(SKINS[n])}: ${t('unlockStars', SKINS[n].stars)}`, 'lock'); break;
      case 'collection': this.colW = P.maxWorld(p); this.colSel = null; this.show('collection'); break; case 'ctab': this.colW = n; this.colSel = null; this.show('collection'); break; case 'cell': this.colSel = this.colSel === n ? null : n; this.show('collection'); break;
      case 'daily': if (P.dailyOpen(p)) this.show('daily'); else this.toast(t('dailyLock'), 'lock'); break; case 'startdaily': this.request('daily', P.utcDay(this.now())); break;
      case 'endless': if (P.endlessOpen(p)) this.show('endless'); else this.toast(t('endlessLock'), 'lock'); break; case 'startendless': this.request('endless', p.endless.depth); break;
      case 'settings': this.back = this.mode === 'play' ? 'resume2' : 'home'; this.show('settings'); break;
      case 'resume2': this.setUI(S.hud(this.sim, this.meta), 'play'); this.h = Object.fromEntries([...this.ui.querySelectorAll('[data-h]')].map((e) => [e.dataset.h, e])); this.finishOn = false; this.updateHud(); this.safeArea(); this.dirty = true; this.act('repause'); break;
      case 'set': { const [k, x] = v.split(':'); p.settings[k] = x === 'true' ? true : x === 'false' ? false : x; this.applySettings(); this.saveState(); this.show('settings'); break; }
      case 'fullscreen': if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); break;
      case 'savenow': if (this.mode === 'play') this.commit(); else this.saveState(); this.store.pending?.then(() => this.toast(this.saveText(), 'check')); break;
      case 'reset1': this.setOver(S.confirm(t('resetAsk'), t('resetSub'), t('erase'), 'reset2', t('cancel'), 'closeask'), 'ask'); break; case 'reset2': this.setOver(S.confirm(t('resetAsk2'), t('resetSub2'), t('cancel'), 'closeask', t('erase'), 'reset3', 'teal'), 'ask'); break;
      case 'reset3': { const s = p.settings; this.store.wipe().then(() => { this.p = P.newProfile(s.locale); this.p.settings = { ...s }; this.att = null; this.meta = null; this.sim = null; this.demo = null; this.mode = 'menu'; this.saveState(); this.show('home'); }); break; }
      case 'closeask': this.closeOver(); break; case 'reload': location.reload(); break; default: break;
    }
  }
}
function safeLS() { try { const s = window.localStorage; s.getItem('x'); return s; } catch { return null; } }
export { ST, WORLDS };
