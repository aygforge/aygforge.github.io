// Uygulama kabuğu: ekran durumu, sabit adımlı döngü, girdiden komuta köprü, otomatik kayıt.
import { h, pic, btn, t, injectFrames, src } from './dom.js';
import { Modals, confirmBox } from './modal.js';
import { Hud, custName } from './hud.js';
import { actionsFor, pickTarget, hitTarget } from './actions.js';
import { minimap } from './minimap.js';
import { toCanvas } from '../render/sprites.js';
import { logo } from '../art/ui.js';
import * as P1 from './panels/stock.js';
import * as P2 from './panels/trade.js';
import * as P3 from './panels/kitchen.js';
import * as P4 from './panels/build.js';
import * as P5 from './panels/book.js';
import * as P6 from './panels/story.js';
import * as P7 from './panels/system.js';
import { Game, TUT } from '../domain/game.js';
import { newState, furnDef, furnSize, cellOf } from '../domain/state.js';
import { navGrid, walkable } from '../domain/nav.js';
import { allSeats, freeSeats, seatOwner, canOpen, guestsInside } from '../domain/service.js';
import { checkPlace, editBlocked, surfaceSpots } from '../domain/placement.js';
import { startShift } from '../domain/staff.js';
import { chapterReady, pendingStory, ambience } from '../domain/progress.js';
import { getMap } from '../world/maps.js';
import { FURNITURE, STAFF, ITEMS, REGULARS, CROPS } from '../content/data.js';
import { Renderer, isNight } from '../render/renderer.js';
import { Input } from '../platform/input.js';
import { Store } from '../platform/store.js';
import { Audio } from '../audio/audio.js';
import { setLang, getLang } from '../i18n/index.js';
import { seasonOf, minuteOf, clamp, hash32, CLOSE_TICK } from '../core/util.js';

const PANELS = { bag: P1.bag, pantry: P1.pantry, crate: P1.crate, shelf: P1.shelf, seeds: P1.seeds, mail: P2.mail, shop: P2.shop, station: P3.station, bar: P3.bar, customer: P3.customer, craft: P4.craft, book: P5.book, story: P6.story, sleep: P6.sleep, report: P6.report, rankup: P6.rankup, chapter: P6.chapter, finale: P6.finale, settings: P7.settings, pause: P7.pause, help: P7.help, credits: P7.credits, slots: P7.slots, rename: P7.rename, newgame: P7.newgame };
const STEP = 50, DEFAULTS = { lang: null, master: 80, fx: 80, amb: 60, music: 35, mute: false, joystick: 'float', clickMove: true, uiScale: 1, quality: 'high', reduced: false };
const FLOOR = { f: 'wood', c: 'wood', v: 'wood', k: 'wood', b: 'wood', t: 'tile', r: 'dirt', d: 'dirt', s: 'tile', a: 'sand', g: 'grass', m: 'grass' };

export class App {
  constructor(root, { dev = false } = {}) {
    this.root = root; this.dev = dev; this.store = new Store(); this.audio = new Audio(); this.screen = 'boot'; this.game = null; this.slot = 0; this.name = '';
    this.settings = { ...DEFAULTS }; const s = this.store.settings(); if (s && typeof s === 'object') for (const k of Object.keys(DEFAULTS)) if (typeof s[k] === typeof DEFAULTS[k] || (k === 'lang' && typeof s[k] === 'string')) this.settings[k] = s[k];
    if (!this.settings.lang) this.settings.lang = /^tr/i.test(navigator.language || 'tr') ? 'tr' : 'en';
    if (!s && matchMedia('(prefers-reduced-motion: reduce)').matches) this.settings.reduced = true;
    setLang(this.settings.lang); document.documentElement.lang = getLang(); injectFrames();
    this.canvas = h('canvas', { id: 'world', 'aria-label': 'Roadside Restaurant' }); this.joy = h('div', { id: 'joy', 'aria-hidden': 'true' }, h('i', {}));
    this.stage = h('div', { id: 'stage' }, this.canvas, this.joy); this.hudEl = h('div', { id: 'hud' }); this.titleEl = h('div', { id: 'title' }); this.modalEl = h('div', { id: 'modals' }); this.fade = h('div', { id: 'fade', class: 'on' }); this.rot = h('div', { id: 'rotate', hidden: true });
    root.append(this.stage, this.hudEl, this.titleEl, this.modalEl, this.rot, this.fade);
    this.r = new Renderer(this.canvas); this.modals = new Modals(this.modalEl, this); this.input = new Input(this, this.stage, this.joy); this.cart = { items: {}, furn: {} }; this.thumbs = new Map();
    this.mode = null; this.target = null; this.pending = null; this.queue = []; this.acc = 0; this.last = 0; this.loading = null; this.hidden = document.hidden; this.saveAt = 0; this.dirtyAt = 0; this.uiAt = 0; this.stats = { ticks: 0, frames: 0, slow: 0, worst: 0, ms: [] };
    this.applySettings(); this.layout();
    addEventListener('resize', () => this.layout()); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', () => this.layout());
    document.addEventListener('visibilitychange', () => this.onHide(document.hidden)); addEventListener('pagehide', () => { this.saveNow(); if (this.slot) this.store.release(this.slot); });
    addEventListener('blur', () => { this.blurred = true; }); addEventListener('focus', () => { this.blurred = false; this.last = 0; });
    const wake = () => this.audio.unlock(); addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
    root.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (b && !b.classList.contains('act') && !b.classList.contains('sec')) this.sfx('click'); });
  }
  start() { this.toTitle(true); requestAnimationFrame((n) => this.frame(n)); }
  // ---- Ekranlar ----
  get playing() { return this.screen === 'game' && !this.modals.open && !this.loading && !this.portrait; }
  toTitle(first) {
    if (this.screen === 'game') { this.saveNow(); this.store.release(this.slot); }
    this.modals.force(); if (this.modals.open) this.modals.dispose(); this.game = null; this.slot = 0; this.mode = null; this.queue = []; this.pending = null; this.screen = 'title'; this.root.dataset.screen = 'title'; this.hudEl.replaceChildren(); this.hud = null; this.r.fx.clear(); this.audio.duck(false);
    const S = newState(2024, ''); Object.assign(S, { exp: 2, rank: 3, day: 19, clock: 6900, open: true, weather: 'sunny' }); this.demo = S; this.r.snap(); this.titleRender(); this.load(first ? null : 260);
    this.audio.setScene({ map: 'homestead', weather: 'sunny', night: true, fire: false, cooking: false });
  }
  titleRender() {
    const slots = [1, 2, 3].map((n) => ({ n, l: this.store.load(n) })).filter((x) => x.l.status === 'ok').sort((a, b) => b.l.rec.savedAt - a.l.rec.savedAt), last = slots[0];
    const B = (k, ic, on, o = {}) => btn(t(k), { icon: ic, on, key: k, cls: 'wide', size: 24, ...o });
    this.titleEl.replaceChildren(h('div', { class: 'tcard' }, pic('logo:' + getLang(), this.logoSize(), 'logo', t('title.name')), h('nav', { class: 'tmenu', 'aria-label': t('title.menu') }, B('title.continue', 'ui:play', () => this.loadSlot(last.n), { disabled: !last, tone: last ? 'green' : '' }), last ? h('p', { class: 'tlast' }, t('title.last', last.l.rec.name || t('slots.default'), last.l.state.day, last.l.state.gold)) : null, B('title.new', 'ui:plus', () => this.open('slots', 'new'), { tone: last ? '' : 'green' }), h('div', { class: 'trow' }, B('title.saves', 'ui:save', () => this.open('slots')), B('title.settings', 'ui:settings', () => this.open('settings'))), h('div', { class: 'trow' }, B('title.help', 'ui:info', () => this.open('help')), B('title.credits', 'ui:hearts', () => this.open('credits'))))), h('p', { class: 'tfoot' }, 'AygForge · ' + t('title.offline')));
  }
  logoSize() { const k = innerHeight < 480 ? 1 : innerHeight < 700 ? 1.5 : 2; return [260 * k, 112 * k]; }
  newGame(slot, name, pace) {
    const seed = hash32(Date.now(), Math.floor(performance.now() * 1000), slot); const S = newState(seed, name); S.pace = pace; this.store.erase(slot); this.enter(slot, S, name);
    this.saveNow(true);
  }
  loadSlot(n, force = false) {
    const l = this.store.load(n); if (l.status !== 'ok') { this.open('slots'); return; }
    if (!force && !this.store.lease(n)) { confirmBox(this, { title: t('slots.busyTitle'), text: t('save.otherTab'), yes: t('slots.takeOver'), tone: 'red', on: () => { this.store.del('lease' + n); this.loadSlot(n, true); } }); return; }
    this.enter(n, l.state, l.rec.name); if (l.recovered) this.toast(t('slots.recoveredMsg'), 'ui:restore', 'gold');
  }
  enter(slot, S, name) {
    this.modals.force(); if (this.modals.open) this.modals.dispose(); this.store.lease(slot); this.slot = slot; this.name = name; this.game = new Game(S, { dev: this.dev }); this.bind(this.game); this.cart = { items: {}, furn: {} }; this.queue = []; this.mode = null; this.pending = null;
    this.titleEl.replaceChildren(); this.hudEl.replaceChildren(); this.hud = new Hud(this.hudEl, this); this.screen = 'game'; this.root.dataset.screen = 'game'; this.r.fx.clear(); this.r.prev.clear(); this.r.snap(); this.acc = 0; this.thumbs.clear(); this.dirtyAt = 0; this.lostLease = false; this.input.reset();
    this.load(320); this.scene(); this.hud.update();
  }
  load(ms) { this.loading = { until: performance.now() + (ms || 0), t0: performance.now() }; this.fade.classList.add('on'); }
  open(id, arg, extra) {
    if (!PANELS[id]) return null; if (this.mode) this.setMode(null); this.input.reset(); if (this.game) this.game.cmd('stop'); this.pending = null;
    return this.modals.show(PANELS[id](this, arg, extra));
  }
  onModal(on) { if (!on) this.root.classList.remove('over'); this.input.reset(); this.audio.duck(on); if (!on) { this.last = 0; if (this.hud) { this.hud.update(); this.uiAt = 0; } if (this.screen === 'title') this.titleRender(); } }
  back() { if (this.modals.open) { this.modals.close(); return; } if (this.screen !== 'game') return; if (this.mode) { this.modeCancel(); return; } this.open('pause'); }
  // ---- Ayarlar ----
  setSetting(k, v) { this.settings[k] = v; this.store.saveSettings(this.settings); this.applySettings(k); }
  applySettings(k) {
    const s = this.settings; this.audio.setVol({ master: s.master, fx: s.fx, amb: s.amb, music: s.music }, s.mute); this.r.reduced = s.reduced; this.root.classList.toggle('reduced', s.reduced); document.documentElement.style.setProperty('--ui', String(s.uiScale));
    if (this.r.quality !== s.quality) { this.r.setQuality(s.quality); this.layout(); }
    if (k === 'lang' || !k) { setLang(s.lang); document.documentElement.lang = getLang(); document.title = t('title.name'); this.r.lang = getLang(); if (k) { if (this.hud) this.hud.relabel(); if (this.screen === 'title') this.titleRender(); this.rotText(); } }
    if (this.input) this.input.hideJoy();
  }
  layout() { const w = innerWidth, hh = innerHeight; this.portrait = hh > w * 1.05 && w < 900; this.rot.hidden = !this.portrait; this.rotText(); if (this.portrait) this.input.reset(); this.r.resize(w, hh, devicePixelRatio || 1); this.root.classList.toggle('compact', hh < 560); this.input.hideJoy(); if (this.screen === 'title' && !this.modals.open) this.titleRender(); }
  rotText() { if (this.portrait) this.rot.replaceChildren(h('div', {}, pic('ui:rotate', 72), h('h2', {}, t('rotate.title')), h('p', {}, t('rotate.text')), this.screen === 'game' ? h('div', { class: 'row wrap' }, btn(t('pause.settings'), { icon: 'ui:settings', on: () => { this.root.classList.add('over'); this.open('settings'); } }), btn(t('pause.quit'), { icon: 'ui:exit', on: () => this.toTitle() })) : null)); }
  onTouch() { this.root.classList.add('touch'); this.input.hideJoy(); }
  onHide(on) { this.hidden = on; this.audio.hide(on); this.input.reset(); if (on) this.saveNow(); else { this.last = 0; if (this.slot && this.screen === 'game') this.checkLease(); } }
  // ---- Kayıt ----
  dirty() { if (!this.dirtyAt) this.dirtyAt = performance.now(); }
  saveNow(loud) {
    if (this.screen !== 'game' || !this.game || !this.slot || this.lostLease) return false; this.dirtyAt = 0; this.saveAt = performance.now();
    const r = this.store.save(this.slot, this.game.S, this.name); if (!r.ok) { this.toast(t(r.err), 'ui:warn', 'bad'); if (r.err === 'save.otherTab') this.kick(); return false; } if (loud && !r.persistent) this.toast(t('save.memory'), 'ui:warn', 'bad'); return true;
  }
  checkLease() { if (this.lostLease || this.screen !== 'game') return; if (!this.store.lease(this.slot) || this.store.latestRevision(this.slot) > (this.store.seen[this.slot] || 0)) this.kick(); }
  kick() { if (this.lostLease) return; this.lostLease = true; this.modals.force(); this.screen = 'lost'; this.toTitle(); confirmBox(this, { title: t('slots.busyTitle'), text: t('save.kicked'), yes: t('ui.ok'), no: t('ui.close'), on: () => {} }); }
  exportSlot(n) { if (this.slot === n) this.saveNow(); const s = this.store.exportText(n); if (!s) return; const u = URL.createObjectURL(new Blob([s], { type: 'application/json' })), a = h('a', { href: u, download: `roadside-restaurant-${n}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  // ---- Komutlar ----
  cmd(name, args = {}, after) {
    const r = this.game.cmd(name, args); if (!r.ok) { this.fail(r); return r; }
    if (['water', 'till', 'plant', 'harvest'].includes(name)) this.pending = null; if (after) after(r); return r;
  }
  fail(r) { const p = r.p || {}; this.toast(t(r.err, p.n !== undefined ? p.n : p.r), 'ui:warn', 'bad'); this.sfx('error'); }
  toast(txt, ic, tone, act) { if (this.hud) this.hud.toast(txt, ic, tone, act); }
  sfx(id, o) { this.audio.play(id, o); }
  toggleOpen() {
    const S = this.game.S; if (!S.open) { const e = canOpen(S); if (e) { this.fail({ err: e }); return; } }
    this.cmd('setOpen', { open: !S.open });
  }
  goSleep() { const r = this.cmd('sleep'); if (!r.ok) return; this.modals.dispose(); this.onModal(false); this.sfx('sleep'); this.r.snap(); this.load(900); this.thumbs.clear(); this.saveNow(); this.queue.unshift({ id: 'report', arg: r.report }); }
  // ---- Olaylar → geri bildirim ----
  bind(G) {
    const S = () => G.S, at = (id) => { const c = G.S.customers.find((x) => x.id === id); return c ? [c.map, c.x, c.y - 34] : null; }, P = () => G.S.player, lab = (txt, tone, ic, y = 40) => this.r.fx.label(P().map, P().x, P().y - y, txt, tone, ic), later = (fn) => { this.later = this.later || []; this.later.push(fn); };
    const on = (k, f) => G.on(k, f), fx = this.r.fx, save = () => this.dirty();
    on('gold', ({ cat, amount }) => { if (!['sales', 'tips'].includes(cat)) { lab((amount > 0 ? '+' : '−') + Math.abs(amount) + ' G', amount > 0 ? '#ffe9a0' : '#ffc2a8', 'gold'); this.sfx('coin'); } });
    on('paid', ({ id, total, tip }) => { const p = at(id); if (p) { fx.label(p[0], p[1], p[2], '+' + (total + tip) + ' G', '#ffe9a0', 'gold'); fx.burst('coin', p[0], p[1], p[2] + 16, 5, 26, { g: 60 }); } this.sfx('coin'); save(); });
    on('spawn', () => {}); on('arrived', ({ id }) => { this.sfx('bell'); const c = S().customers.find((x) => x.id === id); if (c && P().map !== 'inn' && !this.modals.open) this.toast(t('msg.arrived', custName(c)), 'ui:seat'); });
    on('sat', () => this.sfx('place')); on('ordered_meal', () => this.sfx('plate')); on('served', ({ id }) => { const p = at(id); if (p) fx.burst('sparkle', p[0], p[1], p[2] + 18, 4, 14); this.sfx('plate'); });
    on('bill', ({ id }) => { const c = S().customers.find((x) => x.id === id); if (c && P().map !== c.map) this.toast(t('msg.bill', custName(c)), 'ui:pay'); }); on('reminder', ({ id }) => { const c = S().customers.find((x) => x.id === id); if (c) this.toast(t('msg.reminder', custName(c)), 'ui:patience'); });
    on('noMenu', () => this.toast(t('msg.noMenu'), 'ui:menu', 'bad'));
    on('trayUp', () => this.sfx('plate')); on('trayBack', () => this.sfx('stow')); on('barFill', ({ n }) => { this.sfx('place'); lab('+' + n, '#d8f0a8', 'menu'); });
    on('cookStart', () => { this.sfx('sizzle'); save(); }); on('cookDone', ({ recipeId }) => { this.sfx('done'); this.toast(t('msg.cookDone', t('recipe.' + recipeId)), 'dish:' + recipeId, 'good'); }); on('fuel', ({ n }) => { this.sfx('stow'); lab('+' + n, '#ffd9a0', 'fuel'); }); on('batchTake', () => this.sfx('stow'));
    on('stored', () => this.sfx('stow')); on('pickup', ({ left }) => { this.sfx('stow'); if (left) this.toast(t('msg.left', left), 'ui:crate'); save(); }); on('ordered', ({ total }) => { this.sfx('quest'); this.toast(t('msg.ordered', S().day + 1), 'ui:mail', 'good'); save(); }); on('shopped', save); on('relief', () => this.toast(t('relief.done'), 'ui:basket', 'good'));
    on('opened', () => { this.sfx('door'); this.toast(t('msg.opened'), 'ui:open', 'good'); later(() => this.autoStaff()); save(); }); on('closed', ({ auto }) => { this.sfx('door'); this.toast(t(auto ? 'msg.autoClosed' : 'msg.closed'), 'ui:closed'); save(); }); on('nightfall', () => { if (!S().open) this.toast(t('msg.night'), 'ui:sleep'); });
    on('gain', ({ id, n }) => { lab('+' + n, '#e4f5b8', null); this.toast(`+${n} ${t('item.' + id)}`, 'item:' + id, 'good'); this.sfx('harvest'); save(); }); on('chopHit', ({ id }) => { this.sfx('chop'); const r = G.targetRect(id); if (r) fx.burst('chips', P().map, r[0] + 8, r[1] + 4, 5, 30, { g: 90 }); }); on('treeFall', ({ id }) => { this.sfx('fall'); const r = G.targetRect(id); if (r) fx.burst('leaf', P().map, r[0] + 8, r[1] - 20, 10, 26, { life: 1, loop: 6 }); });
    on('act', ({ kind }) => { if (kind === 'till') this.sfx('till'); else if (kind === 'water') this.sfx('water'); else if (kind === 'plant') this.sfx('plant'); }); on('tilled', ({ i }) => this.dust(i)); on('watered', ({ i }) => { const r = G.targetRect('garden:' + i); if (r) fx.burst('splash', 'homestead', r[0] + 8, r[1] + 6, 5, 16, { g: 70 }); save(); }); on('planted', save);
    on('cast', () => this.sfx('splash')); on('bite', () => { this.sfx('bite'); }); on('fishMiss', ({ early }) => { this.sfx('splash'); this.toast(t(early ? 'msg.reeled' : 'msg.fishMiss'), 'ui:rod'); }); on('caught', ({ id, n }) => { this.sfx('reel'); this.toast(t('msg.caught', t('item.' + id), n), 'item:' + id, 'good'); fx.burst('splash', P().map, P().x, P().y - 30, 4, 20); save(); });
    on('placed', ({ fid }) => { this.sfx('place'); save(); }); on('storedFurn', () => { this.sfx('stow'); save(); }); on('undone', () => this.sfx('stow')); on('craftStart', () => this.sfx('chop')); on('crafted', ({ fid }) => { this.sfx('done'); this.toast(t('msg.crafted', t('furn.' + fid)), 'furn:' + fid, 'good'); });
    on('building', ({ id }) => { this.sfx('quest'); this.toast(t('msg.building', t('upg.' + id)), 'ui:hammer', 'good'); save(); }); on('upgraded', ({ id }) => { this.sfx('quest'); this.toast(t('msg.upgraded', t('upg.' + id)), 'ui:upgrades', 'gold'); this.thumbs.clear(); save(); });
    on('hired', ({ id }) => { this.sfx('quest'); this.toast(t('msg.hired', t('staff.' + id)), 'ui:staff', 'good'); save(); }); on('shift', ({ id, on: o }) => { if (o) this.toast(t('msg.shift', t('staff.' + id)), 'ui:staff', 'good'); });
    on('eventDone', ({ id, gold }) => { this.sfx('fest'); this.toast(t('msg.event', t('event.' + id), gold), 'ui:event_' + id, 'gold'); save(); }); on('festDone', ({ id, gold }) => { this.sfx('fest'); this.toast(t('msg.fest', t('fest.' + id), gold), 'ui:cup_' + id, 'gold'); if (P().map === 'inn' || P().map === 'homestead') fx.burst('sparkle', P().map, P().x, P().y - 20, 14, 40, { life: 0.9 }); save(); });
    on('questReady', ({ id }) => { this.sfx('quest'); this.toast(t('msg.quest', t('quest.' + id)), 'ui:quests', 'gold', () => this.open('book', 'quests')); }); on('questDone', () => { this.sfx('fest'); save(); }); on('questExpired', ({ id }) => this.toast(t('msg.expired', t('quest.' + id)), 'ui:quests'));
    on('storyReady', ({ id }) => { const act = () => { if (pendingStory(S(), id)) this.open('story', id); }; this.toast(t('msg.story', t('regular.' + id)), 'portrait:' + id, 'gold', act); }); on('storyDone', () => { this.sfx('quest'); save(); });
    on('chapterDone', (d) => { this.sfx('fest'); this.queue.push({ id: 'chapter', arg: d }); if (d.final) this.queue.push({ id: 'finale' }); save(); }); on('badge', ({ id }) => { this.toast(t('msg.badge', t('ach.' + id)), 'ui:ach_' + id, 'gold'); save(); }); on('rankUp', ({ rank }) => { this.sfx('fest'); this.queue.push({ id: 'rankup', arg: rank }); save(); }); on('recipeUnlock', ({ id }) => { this.sfx('quest'); this.toast(t('msg.recipe', t('recipe.' + id)), 'dish:' + id, 'gold'); });
    on('mapChange', () => { this.sfx('door'); this.pending = null; this.r.snap(); this.r.prev.clear(); this.load(140); this.scene(); save(); }); on('portalLocked', ({ to, rank }) => { this.toast(t('msg.locked', t('map.' + to), rank), 'ui:lock', 'bad'); this.sfx('error'); });
    on('tutorial', ({ done }) => { if (done) { this.toast(t('tut.done'), 'ui:check', 'gold'); this.sfx('quest'); } }); on('newDay', () => { this.thumbs.clear(); }); on('diag', (d) => { if (this.dev) console.error('diag', d); });
  }
  dust(i) { const r = this.game.targetRect('garden:' + i); if (r) this.r.fx.burst('puff', 'homestead', r[0] + 8, r[1] + 10, 4, 14); }
  autoStaff() { const G = this.game, S = G.S; for (const id of Object.keys(STAFF)) { const w = S.staff[id]; if (w && w.auto && !w.on) { if (S.gold < STAFF[id].wage && w.paidDay !== S.day) this.toast(t('msg.noWage', t('staff.' + id)), 'ui:staff', 'bad'); else G.cmd('shift', { id, on: true }); } } }
  // ---- Etkileşim ----
  key(a) {
    if (!this.playing) return; const m = this.mode;
    if (m) { if (a === 'action') this.modeConfirm(); else if (a === 'rotate') this.modeRotate(); else if (a === 'back') this.modeCancel(); return; }
    if (a === 'action' || a === 'second') { const g = this.target, x = g && g.acts[a === 'action' ? 0 : 1]; if (x) { this.pending = null; x.run(); this.uiAt = 0; } return; }
    if (a === 'tray') this.open('bar'); else if (a === 'bag') this.open('bag'); else if (a === 'back') this.open('pause'); else if (a === 'map') this.open('book', 'map'); else if (a === 'book') this.open('book');
  }
  tap(x, y, touch) {
    const [wx, wy] = this.r.toWorld(x, y); if (this.mode) { this.modeTap(wx, wy); return; }
    const S = this.game.S; if (S.fishing.cast) { this.cmd('reel'); return; } if (S.player.act) return;
    const id = hitTarget(this, wx, wy); if (id) { this.goTarget(id); return; }
    if (!touch && !this.settings.clickMove) return; this.walkCell(Math.floor(wx / 16), Math.floor(wy / 16), wx, wy);
  }
  walkCell(cx, cy, wx, wy) {
    const S = this.game.S, g = navGrid(S, S.player.map), c = []; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (walkable(g, cx + i, cy + j)) c.push([cx + i, cy + j, Math.hypot(i, j)]);
    c.sort((a, b) => a[2] - b[2]); this.pending = null; for (const q of c.slice(0, 6)) if (this.game.cmd('walkTo', { cells: [[q[0], q[1]]] }).ok) { this.r.fx.add('puff', S.player.map, q[0] * 16 + 8, q[1] * 16 + 12, { life: 0.35 }); return; }
  }
  reach(id) { const S = this.game.S, c = S.customers.find((q) => q.id === id && q.state === 'WAIT_ENTRANCE'); return c || /^f[rh]\d$/.test(id) ? 24 : 14; }
  goTarget(id, k = 0) {
    const G = this.game; if (!this.playing || this.mode) return; const acts = actionsFor(this, id);
    if (G.targetRect(id) && G.near(id, this.reach(id))) { G.cmd('stop'); this.pending = null; if (acts[k]) { this.face(id); acts[k].run(); this.uiAt = 0; } return; }
    if (!G.targetRect(id)) { this.walkMap(id); return; }
    const cells = G.approach(id); if (!cells.length || !G.cmd('walkTo', { cells }).ok) { this.fail({ err: 'err.noPath' }); return; } this.pending = { id, k, tries: 0 };
  }
  face(id) { const r = this.game.targetRect(id), P = this.game.S.player; if (!r) return; const dx = r[0] + r[2] / 2 - P.x, dy = r[1] + r[3] / 2 - P.y + 3; P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'; }
  stepPending() {
    const p = this.pending, G = this.game; if (!p) return; const P = G.S.player; if (P.input[0] || P.input[1]) { this.pending = null; return; }
    if (!G.targetRect(p.id)) { if (p.map === undefined) this.pending = null; return; }
    if (G.near(p.id, this.reach(p.id)) && !(P.path && P.path.length > 1)) { this.pending = null; G.cmd('stop'); const a = actionsFor(this, p.id)[p.k]; this.face(p.id); if (a) { a.run(); this.uiAt = 0; } return; }
    if (!P.path) { if (++p.tries > 4) { this.pending = null; return; } const c = G.approach(p.id); if (!c.length || !G.cmd('walkTo', { cells: c }).ok) this.pending = null; }
  }
  mapOf(id) { const S = this.game.S, c = S.customers.find((q) => q.id === id); if (c) return c.map; for (const k of ['inn', 'homestead', 'village']) { const m = getMap(k, S); if (m.props.some((p) => p.t === id) || m.points.some((p) => p.id === id)) return k; } return S.furn.some((f) => f.uid === id) ? 'inn' : 'homestead'; }
  portalTo(map) { const S = this.game.S, m = getMap(S.player.map, S), p = m.portals.find((q) => q.to === map) || m.portals.find((q) => q.to === (S.player.map === 'inn' ? 'homestead' : ['riverbank', 'harbor'].includes(S.player.map) ? 'village' : 'homestead')); return p || null; }
  walkMap(id) { const p = this.portalTo(this.mapOf(id)); if (p) { this.game.cmd('walkTo', { cells: p.cells }); this.after = id; } }
  orderTap(cid) { const S = this.game.S, c = S.customers.find((q) => q.id === cid); if (!c) return; if (c.state === 'BILL_READY' || S.player.tray.some((q) => q.customerId === cid)) this.goTarget(cid); else if (c.state === 'WAIT_FOOD' && !S.player.batch && S.player.tray.length < S.trayCap) this.goTarget('bar'); else this.open('customer', cid); }
  // ---- Öğretici/hedef yönlendirme ----
  guideId() {
    const S = this.game.S; if (S.tut.done) return null; const st = TUT[Math.min(S.tut.step, TUT.length - 1)], pot = S.furn.find((f) => f.fid === 'pot') || {}, c = (f) => { const x = S.customers.find(f); return x ? x.id : null; };
    switch (st) {
      case 'crate': return 'delivery_crate'; case 'fuel': case 'cook': return pot.uid; case 'take': return pot.uid; case 'bar': return 'bar'; case 'open': return 'door_sign'; case 'seat': return c((x) => x.state === 'WAIT_ENTRANCE'); case 'tray': return c((x) => x.order) ? 'bar' : null; case 'serve': return S.player.tray.length ? S.player.tray[0].customerId : 'bar'; case 'pay': return c((x) => x.state === 'BILL_READY'); case 'order': return 'mailbox';
    }
    return null;
  }
  guide() { const id = this.guideId(); if (!id) return null; const G = this.game, r = G.targetRect(id); if (r) { const c = G.S.customers.some((q) => q.id === id); return { id, rect: r, lift: c ? 66 : id === 'bar' ? 34 : id.startsWith('pot') ? 40 : 28 }; } const p = this.portalTo(this.mapOf(id)); if (!p) return null; const xs = p.cells.map((q) => q[0]), ys = p.cells.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys); return { id, rect: [x * 16, y * 16, (Math.max(...xs) - x + 1) * 16, (Math.max(...ys) - y + 1) * 16], lift: 18 }; }
  guideTap() { const S = this.game.S; if (!this.playing || this.mode) return; if (S.tut.done) { this.open('book', 'goals'); return; } const id = this.guideId(); if (!id) return; const f = S.furn.find((q) => q.uid === id); if (this.game.targetRect(id)) this.goTarget(id, f && f.job && !f.job.done ? 9 : 0); else this.walkMap(id); }
  bookDot() { return ['goals', 'quests', 'collection'].some((k) => this.tabDot(k)); }
  tabDot(k) { const S = this.game.S; if (k === 'goals') return chapterReady(S); if (k === 'quests') return S.quests.some((q) => q.done) || (S.offers.length > 0 && !S.quests.length); if (k === 'collection') return Object.keys(REGULARS).some((r) => pendingStory(S, r)); return false; }
  // ---- Dünya modları: oturtma ve mobilya ----
  setMode(m) { this.mode = m; this.input.reset(); if (this.game) { this.game.cmd('stop'); this.pending = null; } this.modeUi(); }
  modeUi() {
    if (!this.hud) return; const m = this.mode; if (!m) { this.hud.mode(null); this.hud.update(); return; } const S = this.game.S, B = (k, ic, on, o = {}) => btn(t(k), { icon: ic, on, key: k, ...o });
    if (m.type === 'seat') { const c = S.customers.find((q) => q.id === m.cid); this.hud.mode([h('span', { class: 'mtext' }, t('mode.seat', c ? custName(c) : '', freeSeats(S).length)), B('mode.seatHere', 'ui:check', () => this.modeConfirm(), { tone: 'green' }), B('ui.cancel', 'ui:close', () => this.modeCancel())]); } else if (m.type === 'edit') {
      const f = m.sel && S.furn.find((q) => q.uid === m.sel); this.hud.mode([h('span', { class: 'mtext' }, f ? t('furn.' + f.fid) : t('mode.edit'), h('small', {}, t('mode.amb', ambience(S)))), f && f.fid !== 'pot' ? B('mode.move', 'ui:expand', () => this.moveSel(), { tone: 'green' }) : null, f && f.fid !== 'pot' ? B('mode.store', 'ui:crate', () => { const r = this.cmd('storeFurn', { uid: f.uid }); if (r.ok) m.sel = null; this.modeUi(); }) : null, B('furn.depot', 'ui:furniture', () => { this.setMode(null); this.open('book', 'furniture'); }), B('mode.undo', 'ui:undo', () => { this.cmd('undoPlace'); m.sel = null; this.modeUi(); }, { disabled: !S.undo }), B('mode.done', 'ui:check', () => this.modeCancel(), { tone: 'green' })].filter(Boolean)); } else {
      const d = furnDef(m.fid); this.hud.mode([h('span', { class: 'mtext' }, t('furn.' + m.fid), h('small', { class: m.err ? 'bad' : 'good' }, m.err ? t(m.err) : t('mode.ok'))), FURNITURE[m.fid].rotations > 1 && d.kind !== 'seat' ? B('mode.rotate', 'ui:rotate', () => this.modeRotate()) : null, B('mode.place', 'ui:check', () => this.modeConfirm(), { tone: 'green', disabled: !!m.err }), B('ui.cancel', 'ui:close', () => this.modeCancel())].filter(Boolean)); }
  }
  startSeat(cid) { const S = this.game.S, f = freeSeats(S); if (!f.length) { this.fail({ err: 'err.noSeatFree' }); return; } const s = this.game.S.furn.find((q) => q.uid === f[0].uid); this.setMode({ type: 'seat', cid, pick: f[0].uid, focus: [s.x * 16, s.y * 16 - 10] }); }
  startEdit() { const e = editBlocked(this.game.S); if (e) { this.fail({ err: e }); return; } const P = this.game.S.player; this.setMode({ type: 'edit', sel: null, focus: [P.x, P.y] }); }
  startPlace(fid) {
    const S = this.game.S, d = furnDef(fid); const e = editBlocked(S); if (e) { this.fail({ err: e }); return; }
    const [px0, py0] = cellOf(S.player); let best = null; const m = getMap('inn', S);
    if (d.mount === 'surface') { for (const s of surfaceSpots(S)) if (!checkPlace(S, fid, s.x, s.y, 0)) { best = [s.x, s.y]; break; } } else { let bd = 1e9; for (let y = 1; y < m.h; y++) for (let x = 1; x < m.w; x++) { const dd = Math.hypot(x - px0, y - py0 - 1); if (dd >= bd || dd > 26) continue; if (!checkPlace(S, fid, x, y, 0)) { bd = dd; best = [x, y]; } } }
    best = best || [px0, py0 + 1]; this.setMode({ type: 'place', fid, uid: null, x: best[0], y: best[1], rot: 0, err: null, focus: [best[0] * 16, best[1] * 16] }); this.ghost();
  }
  moveSel() { const f = this.game.S.furn.find((q) => q.uid === this.mode.sel); if (!f) return; this.setMode({ type: 'place', fid: f.fid, uid: f.uid, x: f.x, y: f.y, rot: f.rot, err: null, focus: [f.x * 16, f.y * 16] }); this.ghost(); }
  ghost() { const m = this.mode; m.err = checkPlace(this.game.S, m.fid, m.x, m.y, m.rot, m.uid); this.modeUi(); }
  modeRotate() { const m = this.mode; if (!m || m.type !== 'place') return; const n = FURNITURE[m.fid].rotations; if (n < 2) return; m.rot = (m.rot + 1) % n; this.ghost(); this.sfx('click'); }
  modeConfirm() {
    const m = this.mode; if (!m) return;
    if (m.type === 'seat') { const r = this.cmd('seat', { customerId: m.cid, seatUid: m.pick }); if (r.ok) this.setMode(null); return; }
    if (m.type === 'edit') { if (m.sel) this.moveSel(); return; }
    if (m.err) { this.fail({ err: m.err }); return; } const again = !m.uid && this.game.S.depot[m.fid] > 1, r = m.uid ? this.cmd('moveFurn', { uid: m.uid, x: m.x, y: m.y, rot: m.rot }) : this.cmd('place', { fid: m.fid, x: m.x, y: m.y, rot: m.rot });
    if (!r.ok) return; const X = m.x * 16 + 8, Y = m.y * 16 + 12; this.r.fx.burst('puff', 'inn', X, Y, 6, 18); if (again) this.startPlace(m.fid); else this.setMode({ type: 'edit', sel: null, focus: m.focus });
  }
  modeCancel() { const m = this.mode; if (m && m.type === 'place') this.setMode({ type: 'edit', sel: null, focus: m.focus }); else this.setMode(null); }
  modeTap(wx, wy) {
    const m = this.mode, S = this.game.S, cx = Math.floor(wx / 16), cy = Math.floor(wy / 16);
    if (m.type === 'seat') { let b = null, bd = 20; for (const s of allSeats(S)) { if (!s.active || seatOwner(S, s.uid)) continue; const d = Math.hypot(wx - s.x * 16 - 8, wy - s.y * 16 - 4); if (d < bd) { bd = d; b = s; } } if (b) { m.pick = b.uid; this.modeConfirm(); } return; }
    if (m.type === 'edit') { const l = S.furn.filter((f) => { const [w, hh] = furnSize(f); return cx >= f.x && cx < f.x + w && cy >= f.y && cy < f.y + hh; }).sort((a, b) => ['surface', 'wall', 'floor', 'rug'].indexOf(furnDef(a.fid).mount) - ['surface', 'wall', 'floor', 'rug'].indexOf(furnDef(b.fid).mount)); m.sel = l[0] ? l[0].uid : null; this.sfx('click'); this.modeUi(); return; }
    const [w, hh] = furnSize(m); m.x = cx - ((w - 1) >> 1); m.y = cy - ((hh - 1) >> 1); this.ghost();
  }
  hover(x, y, down) {
    const m = this.mode; if (!m) { if (!down) return; return; }
    if (down) { if (this.drag) { const k = this.r.dpr / this.r.zoom, i = this.r.info(getMap('inn', this.game.S)); m.focus = [clamp(m.focus[0] - (x - this.drag[0]) * k, i.x0, i.x1), clamp(m.focus[1] - (y - this.drag[1]) * k, i.y0, i.y1)]; } this.drag = [x, y]; } else { this.drag = null; if (m.type === 'seat') { const [wx, wy] = this.r.toWorld(x, y); for (const s of freeSeats(this.game.S)) if (Math.hypot(wx - s.x * 16 - 8, wy - s.y * 16 - 4) < 14) m.pick = s.uid; } }
  }
  nudge(v) { // yön tuşları mod içinde seçimi/hayaleti taşır
    const m = this.mode; if (!m) return false; const S = this.game.S;
    if (m.type === 'place') { m.x = clamp(m.x + v[0], 0, getMap('inn', S).w - 1); m.y = clamp(m.y + v[1], 0, getMap('inn', S).h - 1); m.focus = [m.x * 16, m.y * 16]; this.ghost(); } else {
      const l = m.type === 'seat' ? freeSeats(S).map((s) => [s.uid, s.x, s.y]) : S.furn.map((f) => [f.uid, f.x, f.y]), key = m.type === 'seat' ? 'pick' : 'sel', c = l.find((q) => q[0] === m[key]) || [null, ...cellOf(S.player)]; let b = null, bd = 1e9; for (const q of l) { if (q[0] === m[key]) continue; const dx = q[1] - c[1], dy = q[2] - c[2], a = dx * v[0] + dy * v[1]; if (a <= 0) continue; const d = a + Math.abs(dx * v[1] + dy * v[0]) * 2.2; if (d < bd) { bd = d; b = q; } } if (b) { m[key] = b[0]; m.focus = [b[1] * 16, b[2] * 16]; this.modeUi(); }
    }
    return true;
  }
  navFocus(v, e) {
    const root = this.modals.open ? this.modals.top.el : this.screen === 'title' ? this.titleEl : null; if (!root || (e.target && e.target.type === 'range')) return; const l = [...root.querySelectorAll('button:not(:disabled), input, select, summary')].filter((q) => q.offsetParent), a = document.activeElement; e.preventDefault(); if (!l.includes(a)) { if (l[0]) l[0].focus(); return; }
    const c = a.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2; let b = null, bd = 1e9; for (const q of l) { if (q === a) continue; const r = q.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, k = dx * v[0] + dy * v[1]; if (k < 4) continue; const d = k + Math.abs(dx * v[1] + dy * v[0]) * 2; if (d < bd) { bd = d; b = q; } } if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); }
  }
  // ---- Görüntüler ----
  mapThumb(id) { const S = this.game.S, k = id + S.exp + seasonOf(S.day) + S.garden.size; if (!this.thumbs.has(k)) this.thumbs.set(k, minimap(id, S)); return cloneCanvas(this.thumbs.get(k), t('map.' + id)); }
  snapshot() { const c = document.createElement('canvas'), r = new Renderer(c), S = this.game.S; r.chunks = this.r.chunks; r.lang = getLang(); r.quality = 'high'; r.reduced = true; r.resize(1440, 720, 1); r.capture(S); r.draw(S, 1, 0, { map: 'homestead', focus: [22 * 16 + 30, 190], hidePlayer: true, frozen: true, clockAdd: Math.max(0, 1150 - minuteOf(S.clock)) }); c.className = 'px snap'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('fin.title')); return c; }
  // Tanıtım görseli: oyunun gerçek sahnesi ve logosu (yalnız geliştirme derlemesi çağırır)
  keyArt(lang = 'tr') {
    const c = document.createElement('canvas'), r = new Renderer(c), S = newState(2024, ''); Object.assign(S, { exp: 3, rank: 5, day: 30, clock: 6750, open: true, weather: 'sunny' }); r.lang = lang; r.reduced = true; r.quality = 'high'; r.resize(1280, 720, 1); r.capture(S);
    const X = [['ada', 20.3, 18.9, 'r'], ['cem', 16.4, 20.2, 'r'], ['iris', 24.1, 19.6, 'l'], ['nuri', 31.4, 18.3, 'l'], ['sela', 26.7, 16.1, 'd'], ['musician', 17.2, 16.1, 'd'], ['sailor', 33.2, 19.3, 'l'], ['miray', 13.4, 18.4, 'd'], ['vera', 27.9, 20.4, 'l']].map(([look, x, y, dir], i) => ({ id: 'k' + i, look, v: 0, x: x * 16, y: y * 16, dir, anim: i % 3 === 1 ? 'walk' : 'idle', ph: i * 0.4 }));
    X.push({ id: 'kp', look: 'player', v: 0, x: 22 * 16 + 4, y: 18 * 16, dir: 'd', anim: 'carry', ph: 0, held: { tray: [{ recipeId: 'hearth_feast' }, { recipeId: 'tomato_soup' }] } });
    for (let i = 0; i < 60; i++) r.draw(S, 1, 0.05, { map: 'homestead', focus: [320, 200], hidePlayer: true, extras: X });
    const im = document.createElement('canvas'); im.width = 1280; im.height = 720; const g = im.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, 1280, 720); const lg = toCanvas(logo(lang)); g.drawImage(lg, 6, 2, lg.width * 2, lg.height * 2); return im.toDataURL('image/png');
  }
  scene() { const S = this.game ? this.game.S : null; if (!S) return; const cooking = S.player.map === 'inn' && S.furn.some((f) => f.job && !f.job.done); this.audio.setScene({ map: S.player.map, weather: S.weather, night: isNight(minuteOf(S.clock), seasonOf(S.day)), fire: S.player.map === 'inn' && (cooking || (S.hearthOn && S.furn.some((f) => f.fid === 'hearth'))), cooking }); }
  // ---- Döngü ----
  frame(now) {
    requestAnimationFrame((n) => this.frame(n)); if (this.hidden) return; const t0 = performance.now(); let dt = this.last ? now - this.last : 16; this.last = now; if (dt > 250) dt = 250; const sec = dt / 1000;
    if (this.portrait) return;
    if (this.screen === 'title') { this.titleFrame(sec); this.finishLoad(getMap('homestead', this.demo), seasonOf(this.demo.day)); this.audio.pump(1120, true); return; }
    if (this.screen !== 'game') return; const G = this.game, S = G.S, live = this.playing && !this.blurred && !(this.mode && this.mode.type !== 'seat');
    if (live) {
      this.acc = Math.min(this.acc + dt, STEP * 6); if (!this.mode) { const v = this.input.vec, i = S.player.input; if (v[0] !== i[0] || v[1] !== i[1]) { if (v[0] || v[1]) { this.pending = null; this.after = null; G.cmd('move', { dx: v[0], dy: v[1] }); } else if (i[0] || i[1]) G.cmd('stop'); } }
      while (this.acc >= STEP) { this.r.capture(S); G.tick(); this.stats.ticks++; this.acc -= STEP; this.stepPending(); this.steps(S); if (this.later) { const l = this.later; this.later = null; for (const f of l) f(); } if (!this.playing) break; }
      if (this.after && !this.loading && this.game.targetRect(this.after)) { const id = this.after; this.after = null; if (id !== 'c') this.goTarget(id); }
      if (this.mode && this.mode.type === 'seat') { const c = S.customers.find((q) => q.id === this.mode.cid); if (!c || c.state !== 'WAIT_ENTRANCE') this.setMode(null); else if (!freeSeats(S).some((s) => s.uid === this.mode.pick)) { const f = freeSeats(S)[0]; if (f) this.mode.pick = f.uid; else this.setMode(null); } }
    }
    const m = getMap(S.player.map, S), ready = this.finishLoad(m, seasonOf(S.day));
    if (this.queue.length && this.playing && !this.mode && !S.player.act && !S.fishing.cast) { const q = this.queue.shift(); this.open(q.id, q.arg); }
    if (now - this.uiAt > 180) { this.uiAt = now; this.target = this.playing && !this.mode ? pickTarget(this) : null; this.hud.update(); if (this.mode && this.mode.type === 'seat') this.modeUiSoft(); this.scene(); if (this.playing) this.r.prepare(m, seasonOf(S.day), 3); }
    const md = this.mode, ui = { frozen: !live, target: this.target, guide: this.playing && !md ? this.guide() : null, seatPick: md && md.type === 'seat' ? md.pick : null, place: md && md.type === 'place' ? md : null, focus: md ? md.focus : null };
    if (md && md.type === 'edit' && md.sel) { const f = S.furn.find((q) => q.uid === md.sel); if (f) { const [w, hh] = furnSize(f); ui.target = { rect: [f.x * 16, f.y * 16, w * 16, hh * 16] }; } }
    if (ready || !this.fade.classList.contains('on')) this.r.draw(S, live ? this.acc / STEP : 1, sec, ui);
    this.audio.pump(minuteOf(S.clock), !this.modals.open);
    if (this.screen === 'game') { if (this.dirtyAt && now - this.dirtyAt > 1500 && now - this.saveAt > 4000) this.saveNow(); else if (now - this.saveAt > 30000 && live) this.saveNow(); if (!this.leaseAt || now - this.leaseAt > 2500) { this.leaseAt = now; this.checkLease(); } }
    const ms = performance.now() - t0; this.stats.frames++; if (this.stats.ms.length < 4000) this.stats.ms.push(ms); this.stats.worst = Math.max(this.stats.worst, ms);
  }
  modeUiSoft() { const n = freeSeats(this.game.S).length; if (this.mode.n !== n) { this.mode.n = n; this.modeUi(); } }
  steps(S) { const P = S.player; if (!P.moving) { this.stepD = 0; return; } this.stepD = (this.stepD || 0) + 1; if (this.stepD % 5 === 1) { const m = getMap(P.map, S), [cx, cy] = cellOf(P); let on = FLOOR[(m.ground[cy] || '')[cx]] || 'wood'; if (on === 'grass' && S.weather === 'snow') on = 'snow'; this.sfx('step', { on }); if (on === 'dirt' && this.stepD % 10 === 1) this.r.fx.add('puff', P.map, P.x, P.y, { life: 0.4, vy: -4 }); } }
  finishLoad(m, sea) { const ready = this.r.prepare(m, sea, this.loading ? 30 : 4); if (this.loading && ready && performance.now() >= this.loading.until) { this.loading = null; this.last = 0; this.acc = 0; this.fade.classList.remove('on'); this.uiAt = 0; } return ready; }
  titleFrame(dt) {
    const S = this.demo; this.demoT = (this.demoT || 0) + dt; if (!this.modals.open) S.tick += dt * 20; const T = this.demoT, L = [['ada', 'l', 0, 13.5, 0], ['traveler', 'r', 13, 14.5, 3], ['musician', 'l', 26, 13.5, 1], ['courier', 'r', 34, 14.6, 5]];
    const ex = L.map(([look, dir, off, row, v], i) => { const span = 54 * 16, x = ((off * 16 + (dir === 'r' ? 1 : -1) * T * (22 + i * 3)) % span + span) % span; return { id: 'x' + i, look, v, dir, x, y: (row + 2) * 16, ph: i * 0.4 }; });
    this.r.draw(S, 0, dt, { map: 'homestead', hidePlayer: true, focus: [22 * 16 + (this.settings.reduced ? 0 : Math.sin(T * 0.12) * 26), 205], extras: ex });
  }
}
function cloneCanvas(c, label) { const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; e.getContext('2d').drawImage(c, 0, 0); e.className = 'px'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', label); return e; }
export { ITEMS, CROPS, CLOSE_TICK, guestsInside, src };
