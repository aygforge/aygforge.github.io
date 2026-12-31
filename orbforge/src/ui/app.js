// Shell: profile, saves, canvas loop, layout, screens, toasts. Game rules live in sim/, in-run interface in play.js.
import { VERSION } from '../core/config.js';
import { setLang, detectLang, ui, t, lang, LANGS, achText } from '../core/i18n.js';
import { ACHIEVEMENTS, achLvl } from '../data/achievements.js';
import { AudioEngine } from '../audio/audio.js';
import { BattleView } from '../render/battle.js';
import { Low, snapScale, dith } from '../render/live.js';
import { installFont } from '../render/font.js';
import { PAL, skyTop } from '../render/scene.js';
import { newProfile, defaultSettings, applyEvents, validateProfile, sweep, poolOf } from '../sim/meta.js';
import { takeEvents, endRun, newRun } from '../sim/run.js';
import { Entitlement, DEMO_RULES } from '../platform/entitlement.js';
import { hashStr } from '../core/rng.js';
import { FORGES } from '../data/forges.js';
import { ELEMENTS, ROLES, EL, REACTIONS, REACT_PAIR } from '../data/elements.js';
import { read, write, remove, persistent, pack, unpack } from '../platform/storage.js';
import { CSS } from './style.js';
import { installSkin } from './skin.js';
import { h, fill, $, setRem, remPx, icon, glyphI, pumpIcons, focusables } from './dom.js';
import { btn } from './bits.js';
import { Input } from './input.js';
import { Play } from './play.js';
import { menuScreen, SCREENS } from './menus.js';
const SAFE = ['PREP', 'WAVE_RESULT', 'UPGRADE_CHOICE', 'CHAPTER_CHOICE', 'RUN_RESULT'];
export class App {
  constructor(o = {}) {
    this.channel = o.channel || 'qa'; this.ent = new Entitlement({ channel: this.channel, adapter: o.adapter || null }); this.audio = new AudioEngine(); this.play = null; this.stack = []; this.t = 0; this.last = 0; this.frames = []; this.slow = 0; this.auto = 'high'; this.errors = []; this.achQ = []; this.achT = 0; this.version = VERSION;
  }
  boot() {
    document.head.appendChild(h('style', null, CSS)); document.head.appendChild(h('meta', { name: 'theme-color', content: '#0B0E17' })); this.low = new Low(); installFont().then(() => this.L && this.stackToasts());
    this.cv = h('canvas', { id: 'stage' }); this.g = this.cv.getContext('2d', { alpha: false }); this.uiEl = h('div', { id: 'ui' }); this.hudEl = h('div', { id: 'hud' }); this.modalEl = h('div', { id: 'modal' }); this.flyEl = h('div', { id: 'fly', 'aria-hidden': 'true' }); this.toastEl = h('div', { id: 'toasts', role: 'status', 'aria-live': 'polite' }); this.probe = h('div', { style: 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' });
    this.rot = h('div', { class: 'rot' }); document.body.append(this.cv, this.hudEl, this.uiEl, this.modalEl, this.flyEl, this.toastEl, this.rot, this.probe); this.loadProfile(); this.applySettings(true); this.savedRun = this.loadRun();
    this.view = new BattleView({ biome: (this.savedRun && this.savedRun.biome) || 'garden', quality: this.quality(), label: k => k.startsWith('r.') ? t(k) : ui(k), set: this.profile.settings, reduced: this.reduced(), sfx: (n, x) => this.audio.play(n, { pan: (x - 435) / 560 }) });
    this.input = new Input({ keys: () => this.profile.settings.keys, action: a => this.action(a), back: () => this.back(), root: () => this.focusRoot(), aiming: () => !!(this.play && !this.stack.length && this.play.aiming()) });
    const wake = () => { this.audio.init(); }; for (const e of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(e, wake, { passive: true });
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.dataset.mute) this.audio.play(b.getAttribute('aria-disabled') === 'true' ? 'deny' : 'tap'); }, true);
    document.addEventListener('visibilitychange', () => { const hid = document.hidden; this.audio.hide(hid); this.last = 0; if (hid) this.suspend(); }); window.addEventListener('blur', () => this.suspend()); window.addEventListener('pagehide', () => this.suspend());
    this.cv.addEventListener('pointerdown', e => this.play && this.play.pointer('down', e)); window.addEventListener('pointermove', e => this.play && this.play.pointer('move', e)); window.addEventListener('pointerup', e => this.play && this.play.pointer('up', e)); window.addEventListener('pointercancel', e => this.play && this.play.pointer('cancel', e));
    document.addEventListener('contextmenu', e => { if (!(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); }); window.addEventListener('resize', () => this.resize()); for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => this.fsChanged()); if (window.visualViewport) visualViewport.addEventListener('resize', () => this.resize()); try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.applySettings()); } catch (e) { /* old engines */ }
    this.resize(); this.ent.init(); this.push(menuScreen); this.audio.music('menu'); if (this.notice) this.toast(ui(this.notice), { err: true, ms: 6000 }); else if (!persistent()) this.toast(ui('saveOff'), { err: true, ms: 7000 }); requestAnimationFrame(n => this.frame(n)); return this;
  }
  // ---------- saves ----------
  loadProfile() {
    const r = read('profile'); try { this.profile = r.data ? validateProfile(r.data) : newProfile(); } catch (e) { this.profile = newProfile(); this.notice = 'saveLost'; } if (r.data && r.damaged) this.notice = 'saveFixed'; else if (!r.data && r.damaged) this.notice = 'saveLost'; if (!this.profile.created) this.profile.created = Date.now(); sweep(this.profile, Date.now());
  }
  saveProfile() { write('profile', this.profile); }
  loadRun() { const r = read('run').data; if (!r || r.v !== 1 || !SAFE.includes(r.phase) || !Array.isArray(r.units) || !r.rng) { if (r) remove('run'); return null; } r._ev = []; return r; }
  saveRun(run) { if (run && SAFE.includes(run.phase)) { write('run', run); this.savedRun = run; } }
  clearRun() { remove('run'); this.savedRun = null; }
  flush(run) { // simulation events -> profile, once
    const ev = takeEvents(run); if (!ev.length) return null; if (run.demo) for (const e of ev) if (e.type === 'end') e.demo = true; const r = applyEvents(this.profile, run, ev, Date.now()); run.got = run.got || { u: [], a: [], xp: 0 }; run.got.u.push(...r.unlocks); run.got.a.push(...r.ach); run.got.xp += r.xp || 0; this.saveProfile();
    if (!run.tutorial || run.tutEnd) this.achQ.push(...r.ach); return r;
  }
  achPump(dt) { // one at a time, and never on top of an open window
    this.achT -= dt; if (this.achT > 0 || !this.achQ.length) return; const P = this.play; if (P ? P.modal || P.panel || P.cast || P.battle || this.stack.length : this.stack.length > 1) return; if (this.modalEl.firstChild) return; const id = this.achQ.shift(); if (this.achQ.length > 5) this.achQ.length = 5; this.achT = 2.9; this.achToast(id);
  }
  achToast(id) { const n = +id.slice(3); this.toast(h('div', { class: 'row' }, icon('ach', ACHIEVEMENTS[n - 1].stat, 2.2, achLvl(n - 1) + 16), h('span', null, h('span', { class: 'gold b' }, ui('newAch1')), h('br'), this.achName(id))), { ms: 2700, node: true }); this.audio.play('ach'); }
  // ---------- settings ----------
  reduced() { const m = this.profile.settings.motion; if (m === 'on') return true; if (m === 'off') return false; try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  quality() { const q = this.profile.settings.quality; return q === 'auto' ? this.auto : q; }
  applySettings(first) {
    const s = this.profile.settings; setLang(s.lang || detectLang(navigator.languages || [navigator.language])); document.documentElement.lang = LANGS.find(l => l.id === lang()).tag; const c = document.documentElement.classList; c.toggle('hc', !!s.contrast); c.toggle('calm', this.reduced()); this.audio.apply({ sfx: s.sfx, music: s.music, mute: s.mute });
    fill(this.rot, first ? null : glyphI('refresh', 3, '#3FD6C6'), ui('rotate'), this.fsButton({ text: true, k: 'fsr' })); if (this.view) { this.view.set = s; this.view.setReduced(this.reduced()); this.view.fx.setQuality(this.quality()); this.resize(); }
  }
  setSetting(k, v) { this.profile.settings[k] = v; this.applySettings(); this.saveProfile(); }
  // Full screen: a button on touch devices only. Android also locks the screen to landscape; an app opened from the home screen needs none of it.
  fsOn() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  fsButton(o = {}) { let ok = false; try { ok = (matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0) && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone; } catch (e) { /* old engines */ } if (!ok) return null; const on = this.fsOn(), l = ui(on ? 'fsOff' : 'fsOn'), b = btn(o.text ? l : '', () => this.fsToggle(), { cls: o.text ? 'go' : 'ico', icon: on ? 'fsOff' : 'fsOn', aria: l, k: o.k || 'fs' }); b.fsOpt = o; b.classList.add('fsb'); return b; }
  async fsToggle() {
    const d = document, e = d.documentElement; try { if (this.fsOn()) { await (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; } const f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f) throw 0; await f.call(e, { navigationUI: 'hide' }); } catch (x) { this.toast(ui('fsNo'), { ms: 6000 }); return; }
    try { await screen.orientation.lock('landscape'); } catch (x) { /* only some phones can lock the direction */ }
  }
  fsChanged() { for (const b of document.querySelectorAll('.fsb')) { const n = this.fsButton(b.fsOpt); if (n) b.replaceWith(n); } this.resize(); }
  saveFile(s) { const a = h('a', { href: URL.createObjectURL(new Blob([s], { type: 'application/json' })), download: 'orbforge-save.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); this.toast(ui('exportDone')); }
  transfer(out) { // text box for saves: works where the browser blocks downloads or file pickers
    const txt = out ? pack({ kind: 'profile', profile: this.profile }) : '', area = h('textarea', { rows: 5, spellcheck: 'false', autocomplete: 'off', readonly: out ? 'readonly' : null, 'aria-label': ui(out ? 'export' : 'import'), 'data-k': 'savetext' }); area.value = txt;
    const close = () => { this.dialog = null; box.remove(); }, take = x => { let p; try { p = this.importText(x); } catch (e) { this.toast(ui('importBad'), { err: true }); return; } close(); this.confirm(ui('importAsk'), () => this.applyImport(p), { danger: true }); };
    const file = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 1048576) { this.toast(ui('importBad'), { err: true }); return; } f.text().then(take, () => this.toast(ui('importBad'), { err: true })); } });
    const copy = () => { const done = () => this.toast(ui('copied')), old = () => { area.focus(); area.select(); try { if (document.execCommand('copy')) done(); } catch (e) { /* the text stays selected for a manual copy */ } }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, old); else old(); };
    const b = (k, label, f, c) => h('button', { class: 'btn ' + (c || ''), 'data-k': k, onclick: f }, ui(label));
    const box = h('div', { class: 'scrim', style: 'z-index:80' }, h('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true', style: 'width:32rem' }, h('h2', null, ui(out ? 'export' : 'import')), h('p', { class: 'dim', style: 'margin:.25rem 0 .625rem' }, ui(out ? 'saveTextTip' : 'loadTextTip')), area, file, h('div', { class: 'row wrap end', style: 'margin-top:.75rem' }, b('tclose', 'close', close), out ? b('tcopy', 'copy', copy) : b('tfile', 'pickFile', () => file.click()), out ? b('tsave', 'saveFile', () => this.saveFile(txt), 'go') : b('tload', 'import', () => take(area.value.trim()), 'go')))); this.dialog = close; this.modalEl.appendChild(box);
  }
  importText(txt) { const d = unpack(txt); if (!d || d.kind !== 'profile') throw new Error('kind'); return validateProfile(d.profile); }
  applyImport(p) { this.profile = p; this.clearRun(); this.saveProfile(); this.applySettings(); this.home(); this.toast(ui('importDone')); }
  resetAll() { const s = this.profile.settings; this.profile = newProfile(); this.profile.created = Date.now(); this.profile.settings = { ...defaultSettings(), lang: s.lang }; this.clearRun(); this.saveProfile(); this.applySettings(); this.home(); }
  // ---------- screens ----------
  push(build, args) { const prev = this.stack[this.stack.length - 1]; if (prev) { prev.focus = document.activeElement; prev.el.style.display = 'none'; } const s = { build, args: args || {} }; s.el = build(this, s.args, () => this.pop(s)); this.stack.push(s); this.uiEl.appendChild(s.el); return s; }
  open(name, args) { return this.push(SCREENS[name], args); }
  pop(s) { const top = this.stack[this.stack.length - 1]; if (s && s !== top) return; if (!top) return; this.stack.pop(); top.el.remove(); if (top.onClose) top.onClose(); const p = this.stack[this.stack.length - 1]; if (p) { if (p.args && p.args.stale) this.rebuild(p); p.el.style.display = ''; } else if (this.play) this.play.render(); }
  rebuild(s) { delete s.args.stale; const n = s.build(this, s.args, () => this.pop(s)); n.classList.remove('fade'); s.el.replaceWith(n); s.el = n; }
  refresh() { const s = this.stack[this.stack.length - 1]; if (s) { const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null, sc = $('.scroll', s.el), y = sc ? sc.scrollTop : 0; this.rebuild(s); const n = $('.scroll', s.el); if (n) n.scrollTop = y; if (f) { const e = s.el.querySelector(`[data-k="${f}"]`); if (e) e.focus({ preventScroll: true }); } } }
  home() { if (this.play) { this.play.dispose(); this.play = null; } while (this.stack.length) { const s = this.stack.pop(); s.el.remove(); } fill(this.modalEl); fill(this.hudEl); this.savedRun = this.loadRun(); this.push(menuScreen); this.audio.music('menu'); this.resize(); }
  startRun(run, fresh) {
    while (this.stack.length) this.stack.pop().el.remove(); if (this.play) this.play.dispose(); fill(this.modalEl); fill(this.hudEl); this.play = new Play(this, run); this.resize(); this.play.enter(fresh); if (fresh) { this.flush(run); this.saveRun(run); }
  }
  // ---------- runs ----------
  dailySetup(day) { const n = hashStr('orbforge-daily-' + day); return { seed: n, forge: FORGES[n % 8].id, affinity: ELEMENTS[(n >>> 4) % 8], focusRole: ROLES[(n >>> 9) % 6] }; }
  newRun(c) {
    if (!this.ent.full && (!DEMO_RULES.modes.includes(c.mode) || !DEMO_RULES.forges.includes(c.forge))) { this.toast(ui('demoGate'), { err: true }); return null; }
    let seed = c.seed >>> 0; if (!seed) { try { seed = crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { seed = (Date.now() * 2654435761) >>> 0; } } const run = newRun({ seed: seed || 1, stamp: Date.now(), mode: c.mode, scenario: c.scenario || null, difficulty: c.difficulty || 'normal', forge: c.forge, affinity: c.affinity, focusRole: c.focusRole, tutorial: !!c.tutorial, demo: !this.ent.full, pool: c.mode === 'daily' ? {} : !this.ent.full ? { ...poolOf(this.profile), biomes: DEMO_RULES.biomes } : poolOf(this.profile) });
    if (c.mode === 'daily') run.day = c.day; this.startRun(run, true); return run;
  }
  askRun(c) { const go = () => { if (this.savedRun) this.settle(this.savedRun); this.newRun(c); }; if (this.savedRun && this.savedRun.phase !== 'RUN_RESULT') this.confirm(ui('overwrite'), go, { danger: true, yes: ui('start') }); else go(); }
  beginSetup(S, D, day) { const s = S.seed.trim(), seed = !s ? 0 : /^\d{1,10}$/.test(s) ? Number(s) >>> 0 : hashStr(s), daily = S.mode === 'daily'; this.askRun({ mode: S.mode, difficulty: daily ? 'normal' : S.difficulty, forge: daily ? D.forge : S.forge, affinity: daily ? D.affinity : S.affinity, focusRole: daily ? D.focusRole : S.focusRole, seed: daily ? D.seed : seed, day, tutorial: S.mode === 'campaign' && S.tut }); }
  newSandbox() { const r = this.play.run; this.clearRun(); this.newRun({ mode: 'sandbox', difficulty: r.difficulty, forge: r.forge, affinity: r.affinity, focusRole: r.focusRole }); }
  defaultKeys() { return defaultSettings().keys; }
  storeMsg(r) { if (r.ok) { this.toast(ui('fullGame')); this.home(); } else this.toast(ui({ noStore: 'noStore', pending: 'storePending', cancelled: 'storeCancelled', nothing: 'storeNothing' }[r.err] || 'storeError'), { err: true }); }
  async buyFull() { this.storeMsg(await this.ent.purchase()); }
  async restore() { this.storeMsg(await this.ent.restore()); }
  reactionRows() { return REACTIONS.map(r => { const [a, b] = REACT_PAIR[r], of = s => ELEMENTS.find(e => EL[e].status === s); return { a: of(a), b: of(b), n: t('r.' + r), d: t('rd.' + r) }; }); }
  settle(run) { endRun(run, false, 'quit'); this.flush(run); this.clearRun(); }
  focusRoot() { const m = [...this.modalEl.children].filter(e => e.style.display !== 'none').pop(); if (m) return m; const s = this.stack[this.stack.length - 1]; if (s) return s.el; return this.hudEl; }
  back() { if (this.dialog) { this.dialog(); return true; } if (this.stack.length) { const s = this.stack[this.stack.length - 1]; if (this.stack.length > 1 || this.play) { this.pop(s); return true; } return false; } return this.play ? this.play.back() : false; }
  action(a) { if (this.dialog || this.stack.length || !this.play) return false; return this.play.action(a); }
  suspend() { if (this.play) this.play.suspend(); if (this.play && this.play.run && SAFE.includes(this.play.run.phase)) this.saveRun(this.play.run); }
  confirm(text, yes, o = {}) {
    const close = () => { this.dialog = null; box.remove(); }; const ok = h('button', { class: 'btn ' + (o.danger ? 'bd' : 'go'), onclick: () => { close(); yes(); } }, o.yes || ui('confirm'));
    const box = h('div', { class: 'scrim', style: 'z-index:80' }, h('div', { class: 'panel', role: 'alertdialog', 'aria-modal': 'true', style: 'width:27rem' }, h('p', { class: 'b', style: 'padding:.25rem 0 1rem' }, text), h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: close }, ui('cancel')), ok))); this.dialog = close; this.modalEl.appendChild(box); if (this.input.kb) ok.focus();
  }
  toast(m, o = {}) { const e = h('div', { class: 'toast' + (o.err ? ' err' : '') }, m); while (this.toastEl.children.length > 2) this.toastEl.firstChild.remove(); this.toastEl.appendChild(e); this.stackToasts(); setTimeout(() => { e.remove(); this.stackToasts(); }, o.ms || 2400); }
  stackToasts() { let y = (this.play ? this.L.top : 0) + 10; for (const e of this.toastEl.children) { e.style.top = y + 'px'; y += e.offsetHeight + 8; } }
  err(k) { this.toast(t('err.' + k), { err: true }); this.audio.play('deny'); }
  achName(id) { return achText(ACHIEVEMENTS.find(a => a.id === id)); }
  // ---------- layout ----------
  resize() {
    const W = Math.max(320, window.innerWidth), H = Math.max(240, window.innerHeight), D = window.devicePixelRatio || 1, root = document.documentElement; let coarse = false; try { coarse = matchMedia('(pointer: coarse)').matches; } catch (e) { /* fine pointer assumed */ }
    const compact = H < 500 || (H < 600 && D < 1.5), rem = this.remFor(W, H, D, compact), p = rem / 8, grid = v => Math.round(v / p) * p; const cs = getComputedStyle(this.probe), px = v => parseFloat(v) || 0, safe = { t: px(cs.paddingTop), r: px(cs.paddingRight), b: px(cs.paddingBottom), l: px(cs.paddingLeft) };
    const old = remPx(); setRem(rem); installSkin(root, p * D); root.style.fontSize = rem + 'px'; root.classList.toggle('compact', compact); root.classList.toggle('portrait', H > W * 1.02 && W < 820); const top = compact ? Math.max(Math.ceil(40 / p) * p, rem * 3.25) : rem * 3.5, S = root.style; S.setProperty('--tap', compact || coarse ? '44px' : '2.625rem'); S.setProperty('--sl', safe.l + 'px'); S.setProperty('--sr', safe.r + 'px'); S.setProperty('--st', safe.t + 'px'); S.setProperty('--sb', safe.b + 'px'); S.setProperty('--top', top + safe.t + 'px');
    const q = this.quality(), k = Math.max(Math.ceil(D / 3), q === 'low' ? (D >= 2 ? 2 : 1) : q === 'mid' ? (D > 2 ? 2 : 1) : 1), dpr = D / k; this.dpr = dpr; this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); this.L = { W, H, compact, rem, p, grid, top: top + safe.t, safe, coarse, D };
    this.L.battle = this.fit({ x: 0, y: this.L.top, w: W, h: H - this.L.top }); this.L.menu = this.fit({ x: 0, y: 0, w: W, h: H }); if (this.play) this.play.relayout(); for (const s of this.stack) if (Math.abs(old - rem) > 0.01) this.rebuild(s); if (this.stack.length > 1) for (const s of this.stack.slice(0, -1)) s.el.style.display = 'none'; this.stackToasts();
  }
  // One interface pixel (an eighth of a rem) covers a whole number of device pixels wherever the window allows it, so letters, frames and icons stay even
  remFor(W, H, D, compact) {
    const low = Math.ceil(1.5 * D - 0.01), fits = Math.floor(compact ? H * D / 208 : Math.min(H * D / 304, W * D / 512, 3.8 * D)), u = Math.max(low, fits), rem = u * 8 / D; if (compact && H < 24 * rem) return Math.max(12.4, Math.min(16, H / 27)); return compact ? Math.min(rem, Math.max(12, Math.floor(2 * D) * 8 / D)) : rem;
  }
  fit(r) { // stage units -> screen: the whole lane stays visible, sky is the part that gets cropped. One art pixel is two units
    const d = this.dpr, need = 388; let s = r.w / 870; if (r.h / s < need) s = r.h / need; else if (r.x > 0) s = Math.min(r.w / 640, Math.max(s, r.h / 560)); /* beside the board the empty right end may go */ s = snapScale(2 * s * d) / (2 * d); const vis = r.h / s, y0 = vis >= 566 ? 566 - vis : Math.max(0, Math.min(566 - vis, 512 - vis)), spare = r.w - 870 * s; return { ...r, s, ox: Math.round((r.x + (spare < 0 ? Math.max(spare, -14 * s) : spare / 2)) * d) / d, oy: Math.round((r.y - y0 * s) * d) / d };
  }
  // ---------- loop ----------
  frame(now) {
    requestAnimationFrame(n => this.frame(n)); if (document.hidden) { this.last = 0; return; } const raw = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now; const dt = Math.min(0.1, raw); this.t += dt; this.input.poll(dt);
    try { if (this.play) this.play.tick(dt); this.achPump(dt); const cov = !!this.modalEl.firstChild; if (this.hudEl.inert !== cov) this.hudEl.inert = cov; this.draw(dt); } catch (e) { this.fault(e); } this.watch(raw * 1000); pumpIcons(this.play && this.play.busy() ? 2 : 7);
  }
  fault(e) { if (this.errors.length < 20) { this.errors.push(String(e && e.stack || e)); console.error(e); } }
  watch(ms) { // automatic quality: only steps down after sustained slow frames
    this.frames.push(ms); if (this.frames.length > 600) this.frames.shift(); if (this.profile.settings.quality !== 'auto' || this.t < 6) return; this.slow = ms > 27 && ms < 400 ? this.slow + 1 : Math.max(0, this.slow - 0.5); if (this.slow > 110 && this.auto !== 'low') { this.auto = this.auto === 'high' ? 'mid' : 'low'; this.slow = -240; this.view.fx.setQuality(this.auto); this.resize(); }
  }
  frameStats() { const a = this.frames.slice().sort((x, y) => x - y); return { n: a.length, avg: a.reduce((x, y) => x + y, 0) / (a.length || 1), p95: a[Math.floor(a.length * 0.95)] || 0 }; }
  draw(dt) {
    const g = this.g, d = this.dpr, L = this.L, cover = this.stack.length && this.stack[this.stack.length - 1].build !== menuScreen; if (cover) { this.view.t += dt; return; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (this.play) { this.play.draw(g, d); return; } const r = L.menu, v = this.view; v.update(dt); this.stage(g, r, d, q => { v.draw(q, 1, { core: null, idle: this.heroes() }); this.menuShade(q, r); });
  }
  menuShade(g, r) { // the left side sinks into the dark in dithered steps, so the buttons stay readable
    const x0 = Math.floor((r.x - r.ox) / (2 * r.s)) - 1, w = Math.ceil(r.w / (2 * r.s)) + 2, L = this.L, a = Math.ceil(((L.compact ? 23 : 28) * L.rem + L.safe.l) / (2 * r.s)) + 1, n = Math.max(4, Math.round(w * 0.028)); g.globalAlpha = 0.86; g.fillStyle = '#0B0E17'; g.fillRect(x0, -200, a, 700); g.globalAlpha = 1; for (let i = 0; i < 8; i++) { g.globalAlpha = 0.86; g.fillStyle = dith(g, '#0B0E17', 0.88 - i * 0.11); g.fillRect(x0 + a + i * n, -200, n, 700); } g.globalAlpha = 1;
  }
  // The stage is painted on a small canvas, one canvas pixel per art pixel, and blown up in one step
  stage(g, r, d, fn) {
    const k = 2 * r.s, bx = Math.floor((r.x - r.ox) / k), by = Math.floor((r.y - r.oy) / k), w = Math.ceil(r.w / k) + 2, h = Math.ceil(r.h / k) + 2, q = this.low.size(w, h); q.fillStyle = PAL[this.view.biome].edge; q.fillRect(0, 0, w, h); if (by < 0) { q.fillStyle = skyTop(this.view.biome); q.fillRect(0, 0, w, -by); } q.setTransform(1, 0, 0, 1, -bx, -by); fn(q); q.setTransform(1, 0, 0, 1, 0, 0);
    g.save(); g.beginPath(); g.rect(Math.round(r.x * d), Math.round(r.y * d), Math.round(r.w * d), Math.round(r.h * d)); g.clip(); this.low.blit(g, (r.ox + bx * k) * d, (r.oy + by * k) * d, k * d); g.restore();
  }
  heroes() { // the player's most evolved discoveries stand on the menu stage
    if (this.heroC && this.heroN === Object.keys(this.profile.units).length) return this.heroC; const u = Object.entries(this.profile.units).sort((a, b) => b[1] - a[1]).slice(0, 5), base = [['guard:light', 5], ['mage:volt', 4], ['archer:nature', 4], ['warrior:fire', 5], ['support:water', 4]]; const L = u.length >= 5 ? u : base; this.heroN = Object.keys(this.profile.units).length;
    const P = [[610, 424], [530, 330], [700, 330], [700, 446], [796, 392]]; return (this.heroC = L.map(([key, star], i) => ({ id: i + 1, key, star, x: P[i][0], y: P[i][1], face: -1, bar: false })));
  }
}
export { focusables };
