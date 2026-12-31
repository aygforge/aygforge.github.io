// In-run controller: aiming, casting, placement, battle playback. All rule changes go through sim/run.js actions.
import { CFG } from '../core/config.js';
import { FixedClock } from '../core/clock.js';
import { ui, t, num, pct, unitName, roleName, elName, enemyName, orbName } from '../core/i18n.js';
import * as R from '../sim/run.js';
import { stepCast, launchXs, buildBoard, previewPath, estimate, PORTAL_W } from '../sim/physics.js';
import { stepBattle, SLOT_POS } from '../sim/combat.js';
import { summarize, waveKind } from '../sim/waves.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { ELEMENTS, EL } from '../data/elements.js';
import { ORB_BY_ID } from '../data/orbs.js';
import { FORGE_BY_ID } from '../data/forges.js';
import { drawBoard, slotAt, themeGlow } from '../render/board.js';
import { drawSlotRing, starColor } from '../render/battle.js';
import { warmUnit, warmEnemy } from '../render/sprites.js';
import { Fx, elC } from '../render/fx.js';
import { TOK } from '../render/gfx.js';
import { Low, snapScale, icon as mark, q as half } from '../render/live.js';
import { drawText } from '../render/font.js';
import { wallPattern } from '../render/board.js';
import { h, fill, $, $$, icon, glyphI } from './dom.js';
import { btn, price, stars, unitCard, bondRows, bondIcon, bondName } from './bits.js';
import { drawer, modalFor, mergePanel, pausePanel } from './panels.js';
import { coach } from './tutorial.js';
const B0 = CFG.board, HOUSE = 16;
export class Play {
  constructor(app, run) {
    this.app = app; this.run = run; this.aim = Math.floor(launchXs(this.envOf(run, 'free')).length / 2); this.item = 'free'; this.sel = null; this.panel = null; this.modal = null; this.placing = null; this.cast = null; this.battle = null; this.castClock = new FixedClock(B0.dt, 10); this.batClock = new FixedClock(CFG.battle.dt, 5);
    this.bfx = new Fx(app.quality()); this.lit = new Map(); this.modLit = new Array(8).fill(0); this.portalLit = new Array(6).fill(0); this.trails = new Map(); this.kLay = 0; this.lay = null; this.drag = null; this.fresh = new Set(); this.speed = app.profile.settings.speed || 1; this.paused = false; this.pegN = 0; this.undoMove = null; this.lastCast = null; this.warm = []; this.resT = 0; this.goldShown = run.gold; this.arkShown = run.arkana;
    this.el = {}; for (const k of ['top', 'tray', 'arena', 'strip', 'side', 'boss', 'squad', 'coach', 'ban']) { this.el[k] = h('div', null); app.hudEl.appendChild(this.el[k]); }
    app.view.attach(null); app.view.setBiome(run.biome);
  }
  dispose() { this.app.view.attach(null); this.dead = true; }
  envOf(run, item) { return R.castEnv(run, item); }
  enter(fresh) { this.app.audio.music(this.run.biome, 0); this.dirty(); this.render(); if (fresh && this.tutDone()) this.banner(this.waveTitle()); }
  waveTitle() { const k = waveKind(this.run.wave); return ui('waveN', { n: this.run.wave }) + (k === 'boss' ? ' · ' + t('wk.boss') : k === 'elite' ? ' · ' + t('wk.elite') : ''); }
  // ---------- layout ----------
  relayout() {
    const L = this.app.L, c = L.compact, r = L.rem, q = L.grid, top = L.top, Hb = L.H - top - L.safe.b, sl = L.safe.l, d = this.app.dpr; let bs, panelW, trayBox, stripH; const snap = v => snapScale(2 * v * d, 1, 0.84) / (2 * d), at = v => Math.round(v * d) / d; // whole device pixels per art pixel
    if (c) { stripH = q(Math.max(58, r * 4.25)); bs = snap(Math.min((Hb - 6) / 452, (L.W * 0.36) / 312)); const bw = 312 * bs, tw = 58; panelW = Math.round(sl + bw + tw + 12); this.boardR = { x: at(sl + 4), y: at(top + (Hb - 452 * bs) / 2), s: bs }; trayBox = { x: sl + bw + 8, y: top + 5, w: tw, h: Hb - 10 }; }
    else { stripH = q(r * 6.25); panelW = q(Math.min(L.W * 0.34, r * 25.625)); const th = r * 9.875; bs = snap(Math.min((Hb - th - r * 0.75) / 452, (panelW - r) / 312)); const bw = 312 * bs; this.boardR = { x: at((panelW - bw) / 2 + sl / 2), y: at(top + r * 0.375), s: bs }; const y = top + r * 0.375 + 452 * bs + r * 0.375; trayBox = { x: sl + q(r * 0.625), y, w: panelW - q(r * 1.25) - sl, h: L.H - L.safe.b - y - r * 0.25 }; }
    this.prepR = { x: panelW, y: top, w: L.W - panelW, h: L.H - top - stripH - L.safe.b }; this.prepFit = this.app.fit(this.prepR); this.panelW = panelW; this.stripH = stripH + L.safe.b; this.trayBox = trayBox;
    const set = (e, b) => { e.style.left = b.x + 'px'; e.style.top = b.y + 'px'; e.style.width = b.w + 'px'; e.style.height = b.h + 'px'; }; this.el.tray.className = 'tray'; set(this.el.tray, trayBox); this.el.arena.className = 'arena'; set(this.el.arena, this.prepR); this.el.strip.className = 'strip'; set(this.el.strip, { x: panelW, y: L.H - this.stripH, w: L.W - panelW, h: this.stripH }); this.render();
  }
  fitNow() { const a = this.prepFit, b = this.app.L.battle, k = this.kLay, e = k * k * (3 - 2 * k), m = (x, y) => x + (y - x) * e; return { x: m(a.x, b.x), y: m(a.y, b.y), w: m(a.w, b.w), h: m(a.h, b.h), s: m(a.s, b.s), ox: m(a.ox, b.ox), oy: m(a.oy, b.oy) }; }
  // ---------- state ----------
  aiming() { return this.run.phase === 'PREP' && !this.modal && !this.paused && !this.panel; }
  busy() { return !!(this.cast || this.battle); }
  dirty() { this.envC = null; this.pathC = null; this.odds = null; this.oddsT = 0; this.oddsN = 0; }
  view() { // cached board environment for the current item
    if (!this.envC) { const it = this.item === 'free' ? null : this.run.orbInv.find(o => o.oid === this.item); if (!it) this.item = this.run.freeToken || this.run.sandbox || !this.run.orbInv.length ? 'free' : this.run.orbInv[0].oid; const i2 = this.item === 'free' ? null : this.run.orbInv.find(o => o.oid === this.item); this.envC = { env: R.castEnv(this.run, this.item), orb: i2 ? i2.orb : 'ORB01', chaos: i2 ? i2.chaos : undefined }; this.envC.board = buildBoard(this.envC.env); const n = launchXs(this.envC.env).length; this.aim = Math.max(0, Math.min(n - 1, this.aim)); }
    if (!this.pathC) this.pathC = previewPath(this.envC.env, this.envC.orb, this.aim, this.envC.board, this.envC.chaos).flat(); return this.envC;
  }
  setAim(i) { const n = launchXs(this.view().env).length; i = Math.max(0, Math.min(n - 1, i)); if (i === this.aim) return; this.aim = i; this.pathC = null; this.odds = null; this.oddsT = 0; this.oddsN = 0; this.app.audio.play('tick'); this.renderOdds(); }
  setItem(id) { this.item = id; this.dirty(); this.render(); }
  // every rule call passes here: error text, sound, events, save, redraw
  do(res, sound) { if (!res || !res.ok) { if (res) this.app.err(res.err); return false; } if (sound) this.app.audio.play(sound); this.after(); return true; }
  after() { this.app.flush(this.run); this.auto(); this.app.saveRun(this.run); this.dirty(); this.render(); }
  auto() { const p = this.app.profile.settings.autoMerge; if (p === 'off' || this.run.phase !== 'PREP' || this.run.tutorial && !this.tutDone()) return; const L = R.autoMerge(this.run, p === 'reserve' ? 'reserve' : 'all'); if (L.length) { for (const u of L) this.fresh.add(u.iid); this.app.audio.play('merge', { n: L[L.length - 1].star }); this.app.flush(this.run); } }
  tutDone() { return !this.run.tutorial || !!this.run.tutEnd; }
  // ---------- casting ----------
  launch() {
    if (this.cast) { this.skip(); return true; } if (this.run.phase !== 'PREP') return false; this.view(); const r = R.beginCast(this.run, this.item, this.aim); if (!r.ok) { if (r.err === 'noFree') { this.app.toast(ui('noOrbs'), { err: true }); this.app.audio.play('deny'); this.openShop('orb'); } else this.app.err(r.err); return true; }
    this.cast = r.cast; this.castClock.reset(); this.trails.clear(); this.lit.clear(); this.pegN = 0; this.crysN = 0; this.portN = 0; this.panel = null; this.sel = null; this.undoMove = null; this.app.audio.play('drop'); this.render(); return true;
  }
  skip() { const c = this.cast; if (!c) return; let g = 0; while (!c.done && g++ < 2000) stepCast(c); c.ev = c.ev.filter(e => e.k === 'portal'); }
  castEvents() {
    const c = this.cast, f = this.bfx, A = this.app.audio, L = c.ev; c.ev = []; const pan = x => (x - 140) / 400 - 0.35;
    for (const e of L) switch (e.k) {
      case 'peg': f.ring(e.x, e.y, 13, '#FFF1C8', 0.25, 2, 1); if (e.s > 120) A.play('peg', { n: this.pegN++, pan: pan(e.x), gain: Math.min(1, 0.45 + e.s / 700) }); break;
      case 'crystal': f.burst(e.x, e.y, elC(e.el), 12, 110, 6); f.ring(e.x, e.y, 26, elC(e.el), 0.4, 3, 1); A.play('crystal', { n: this.crysN++, pan: pan(e.x) }); for (const b of c.board.circles) if (b.kind === 'crystal' && Math.hypot(b.x - e.x, b.y - e.y) < 3) this.lit.set(b.i, 1); break;
      case 'mod': this.modLit[e.slot] = 1; f.ring(e.x, e.y, 24, themeGlow(this.run.forge), 0.4, 3, 1); A.play('mod', { n: this.pegN, pan: pan(e.x) }); break;
      case 'E': if (e.why !== 'orb' && e.why !== 'level' && e.why !== 'crystal') f.text(e.x, e.y - 8, '+' + num(e.n, e.n % 1 ? 1 : 0), '#BFFFF8', 10, { up: 16, life: 0.7, j: 6 }); break;
      case 'G': f.text(e.x, e.y - 6, '+' + e.n, '#F2C96B', 12, { icon: 'coin', up: 24, life: 1 }); A.play('buy', { pan: pan(e.x) }); break; case 'A': f.text(e.x, e.y - 6, '+' + e.n, '#C9B2FF', 12, { icon: 'arkana', up: 24, life: 1 }); break;
      case 'split': f.burst(e.x, e.y, '#9FE8FF', 12, 120, 6); f.ring(e.x, e.y, 22, '#9FE8FF', 0.35, 3, 1); A.play('split', { pan: pan(e.x) }); break; case 'return': f.burst(e.x, e.y, '#D9A8FF', 8, 90, 6); A.play('back', { pan: pan(e.x) }); break;
      case 'break': f.burst(e.x, e.y, '#B9C6D2', 12, 130, 6, 2, 420, 0.6); A.play('stone', { pan: pan(e.x) }); break; case 'rescue': f.ring(e.x, e.y, 20, '#39D5D1', 0.4, 2, 1); break;
      case 'portal': { const i = Math.floor(e.x / PORTAL_W), c2 = elC(e.el); this.portalLit[i] = 1; f.burst(e.x, e.y, c2, 20, 150, 8); f.ring(e.x, e.y + 8, 40, c2, 0.5, 4, 0.5); f.text(e.x, e.y - 26, ui('energy') + ' ' + num(e.E), '#FFFFFF', 12, { life: 1.3, up: 22, keep: true, j: 0 }); A.play('portal', { n: this.portN, pan: pan(e.x) }); A.play('spawn', { n: Math.min(3, e.units[0].star), pan: pan(e.x) }); this.portN++; break; }
    }
  }
  endCast() {
    const c = this.cast, from = c.results.map(r => [r.portal, r.units.reduce((a, u) => a + u.n, 0)]); const r = R.commitCast(this.run, c); this.cast = null; this.trails.clear(); if (!r.ok) { this.run.phase = 'PREP'; this.app.err(r.err); this.render(); return; }
    this.lastCast = { results: c.results, orb: c.orbDef.id, t: c.t, col: c.collisions, returns: c.returns, gold: c.gold, ark: c.arkana }; this.panel = { t: 'cast' }; const now = performance.now(); this.castShown = now; for (const u of r.units) this.fresh.add(u.iid); if (!this.run.freeToken && this.item === 'free' && this.run.orbInv.length) this.item = this.run.orbInv[0].oid; else if (this.item !== 'free' && !this.run.orbInv.some(o => o.oid === this.item)) this.item = this.run.freeToken || !this.run.orbInv.length ? 'free' : this.run.orbInv[0].oid;
    this.after(); let k = 0; const units = r.units.slice(); for (const [p, n] of from) for (let i = 0; i < n; i++) { const u = units.shift(); if (u && this.run.units.some(q => q.iid === u.iid)) this.flyUnit(u, this.boardPt((p + 0.5) * PORTAL_W, B0.portalY), k++ * 70); }
  }
  boardPt(x, y) { const b = this.boardR; return [b.x + (x + HOUSE) * b.s, b.y + (y + HOUSE) * b.s]; }
  slotPt(i) { const f = this.fitNow(), p = SLOT_POS[i]; return [f.ox + (p.x - 30 + 30) * f.s, f.oy + (p.y - 34) * f.s]; }
  posOf(iid) { const u = this.run.units.find(q => q.iid === iid); if (u && u.loc === 'field') return this.slotPt(u.slot); const e = this.el.strip.querySelector(`[data-iid="${iid}"]`); if (e) { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; } return null; }
  fly(node, a, b, ms, o = {}) { // DOM token between two screen points
    if (this.app.reduced() || !a || !b || !node.animate) { if (o.end) o.end(); return; } node.style.position = 'absolute'; node.style.left = '0'; node.style.top = '0'; this.app.flyEl.appendChild(node); const w = node.offsetWidth / 2, H = node.offsetHeight / 2, up = o.up === undefined ? 60 : o.up; const T = (p, s) => `translate(${p[0] - w}px,${p[1] - H}px) scale(${s})`;
    const an = node.animate([{ transform: T(a, o.s0 || 0.5), opacity: 0.3 }, { transform: T([(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - up], 1.15), opacity: 1, offset: 0.5 }, { transform: T(b, o.s1 || 0.8), opacity: o.fade ? 0 : 1 }], { duration: ms, delay: o.delay || 0, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'backwards' }); an.onfinish = () => { node.remove(); if (o.end) o.end(); }; setTimeout(() => node.remove(), ms + (o.delay || 0) + 400);
  }
  flyUnit(u, a, delay) { const b = this.posOf(u.iid); if (!b) return; this.fly(icon('unit', u.key, 3.6, u.star), a, b, 520, { delay }); }
  // ---------- units ----------
  units() { return this.run.units; }
  unit(iid) { return this.run.units.find(u => u.iid === iid) || null; }
  select(iid) { if (this.run.phase !== 'PREP') return; this.placing = null; if (this.sel === iid) { this.sel = null; if (this.panel && this.panel.t === 'unit') this.panel = null; } else { this.sel = iid; this.panel = { t: 'unit' }; } this.render(); }
  move(iid, loc, slot) { const u = this.unit(iid); if (!u) return; const other = loc === 'field' ? R.field(this.run).find(q => q.slot === slot) : null, was = { iid, loc: u.loc, slot: u.slot, o: other ? other.iid : null, wave: this.run.wave }; const r = R.actMove(this.run, iid, loc, slot); if (r.ok) { this.undoMove = was.loc === 'inbox' ? null : was; this.run.tutMoved = true; this.sel = null; if (this.panel && this.panel.t === 'unit') this.panel = null; } this.do(r, 'place'); }
  undo() { const w = this.undoMove; if (!w) return; this.undoMove = null; const r = R.actMove(this.run, w.iid, w.loc, w.slot); this.do(r, 'place'); this.undoMove = null; this.render(); }
  mergeIds(ids, target) {
    const us = ids.map(i => this.unit(i)), pts = ids.map(i => this.posOf(i)), r = R.actMerge(this.run, ids, target); if (!r.ok) { this.app.err(r.err); return false; } this.sel = null; this.undoMove = null; if (this.panel && this.panel.t === 'unit') this.panel = null; const n = r.unit; this.fresh.add(n.iid); this.app.audio.play('merge', { n: n.star }); if (r.got.g || r.got.a || r.got.core) this.app.toast(h('span', { class: 'row' }, r.got.g ? price(r.got.g) : null, r.got.a ? price(null, r.got.a) : null, r.got.core ? ui('coreHeal', { n: r.got.core }) : null)); this.after(); const to = this.posOf(n.iid);
    us.forEach((u, i) => u && this.fly(icon('unit', u.key, 3.4, u.star), pts[i], to, 380, { up: 40, fade: true, s0: 1 })); if (to) this.fly(h('div', { class: 'col ctr', style: 'align-items:center' }, stars(n.star, 1.8), icon('unit', n.key, 6, n.star)), to, [to[0], to[1] - 60], 900, { delay: 330, up: 70, fade: true, s0: 0.4, s1: 1.2 }); if (this.app.view && n.loc === 'field') { const p = SLOT_POS[n.slot]; this.app.view.fx.ring(p.x, p.y, 60, starColor(n.star), 0.6, 6); this.app.view.fx.burst(p.x, p.y - 30, starColor(n.star), 22, 170, 9); } return true;
  }
  groups() { return R.mergeGroups(this.run, 'all'); }
  trio(g, keep) { const rank = u => u.iid === keep ? -1 : u.loc === 'field' ? 0 : u.loc === 'reserve' ? 1 : 2, L = g.slice().sort((a, b) => rank(a) - rank(b)); const t0 = L[0], rest = L.slice(1).sort((a, b) => rank(b) - rank(a)); return [t0, rest[0], rest[1]].map(u => u.iid); }
  mergeBtn() { const g = this.groups(); if (!g.length) { this.app.err('three'); return; } if (g.length === 1 && g[0].length === 3) { const ids = this.trio(g[0], this.sel); this.mergeIds(ids, ids[0]); } else { this.panel = { t: 'merge' }; this.render(); } }
  mergeAll() { if (this.run.phase !== 'PREP') return; const L = R.autoMerge(this.run, 'all'); if (!L.length) { this.app.err('three'); return; } this.sel = null; this.panel = null; this.undoMove = null; for (const u of L) this.fresh.add(u.iid); this.app.audio.play('merge', { n: L[L.length - 1].star }); this.after(); for (const u of L.slice(-4)) { const p = this.unit(u.iid) && this.posOf(u.iid); if (p) this.fly(h('div', { class: 'col ctr', style: 'align-items:center' }, stars(u.star, 1.6), icon('unit', u.key, 5, u.star)), p, [p[0], p[1] - 50], 800, { up: 60, fade: true }); } }
  sell(iid) { const u = this.unit(iid); if (!u) return; const go = () => { const r = R.actSell(this.run, iid); if (r.ok) { this.sel = null; this.panel = null; this.undoMove = null; } this.do(r, 'sell'); }; if (u.star >= 3) this.app.confirm(ui('sellFor', { n: R.sellPrice(this.run, u) }) + ' · ' + unitName(u.key) + ' ' + '★'.repeat(u.star), go, { danger: true, yes: ui('sell') }); else go(); }
  openShop(tab) { this.panel = { t: 'shop', tab: tab || (this.panel && this.panel.t === 'shop' && this.panel.tab) || this.shopTab || 'orb' }; this.shopTab = this.panel.tab; this.sel = null; this.run.shopSeen = true; this.app.audio.play('open'); this.render(); }
  closePanel() { this.panel = null; this.sel = null; this.placing = null; this.render(); }
  placeTo(i) { const p = this.placing; if (!p) return; const r = R.placeModule(this.run, p, { w: 'slot', i }); if (r.ok) this.placing = null; this.do(r, 'place'); }
  // ---------- battle ----------
  start() {
    if (this.cast || this.run.phase !== 'PREP') return true; const go = () => { const r = R.beginBattle(this.run); if (!r.ok) { this.app.err(r.err); return; } this.app.flush(this.run); const B = r.battle; this.battle = B; this.app.flyEl.replaceChildren(); /* a unit still on its way to the bench must not hang over the fight */ this.batClock.reset(); this.sel = null; this.panel = null; this.placing = null; this.undoMove = null; this.endT = 0; this.lastCast = null; this.app.view.attach(B); this.app.view.onArrive = e => this.banner(e.tier === 'boss' ? enemyName(e.id) : ui('eliteIn') + ' · ' + enemyName(e.id)); this.app.view.onPhase = () => this.banner(ui('phaseUp')); this.app.audio.play('battle'); this.app.audio.music(this.run.biome, B.kind === 'boss' ? 2 : 1); if (B.kind === 'normal') this.banner(ui('waveN', { n: B.w })); this.render(); };
    const c = R.canBattle(this.run); if (!c.ok) { this.app.err(c.err); return true; } go(); return true;
  }
  endBattle() { const B = this.battle; this.battle = null; const r = R.finishBattle(this.run, B); if (!r.ok) { this.app.err(r.err); return; } this.app.flush(this.run); this.app.saveRun(this.run); const A = this.app.audio; A.play(r.result.win ? 'win' : r.result.lost ? 'lose' : 'warn'); A.music(this.run.biome, 0); this.app.view.attach(null); this.dirty(); this.render(); }
  next() { // leave the wave report
    const r = R.advance(this.run); if (!r.ok) { this.app.err(r.err); return; } this.phaseDone(); }
  phaseDone() { const run = this.run; this.app.flush(run); this.app.saveRun(run); this.app.view.setBiome(run.biome); this.dirty(); if (run.phase === 'PREP') { this.item = 'free'; this.sel = null; this.panel = null; this.app.audio.music(run.biome, 0); if (this.kLay > 0.5 || true) this.banner(this.waveTitle()); } if (run.phase === 'RUN_RESULT') this.app.audio.play(run.outcome.win ? 'victory' : 'lose'); this.render(); }
  pickPassive(id) { const r = R.choosePassive(this.run, id, this.run.pending && this.run.pending.id); if (!r.ok) { this.app.err(r.err); return; } this.app.audio.play('choose'); this.phaseDone(); }
  pickChapter(i) { const r = R.chooseChapter(this.run, i, this.run.pending && this.run.pending.id); if (!r.ok) { this.app.err(r.err); return; } this.app.audio.play('choose'); this.phaseDone(); }
  quit() { this.app.confirm(ui('quitAsk'), () => { this.battle = null; this.cast = null; this.paused = false; this.app.view.attach(null); R.endRun(this.run, false, 'quit'); this.phaseDone(); }, { danger: true, yes: ui('quitRun') }); }
  leave(clear) { if (clear) this.app.clearRun(); else this.app.saveRun(this.run); this.app.home(); }
  setSpeed(n) { this.speed = n; this.app.profile.settings.speed = n; this.app.saveProfile(); this.renderTop(); }
  setPaused(p) { if (p && this.run.phase === 'RUN_RESULT') return; this.paused = p; this.app.last = 0; this.renderModal(); }
  suspend() { if ((this.battle || this.cast) && !this.paused) this.setPaused(true); if (this.drag) this.endDrag(); }
  back() { if (this.paused) { this.setPaused(false); return true; } if (this.drag) { this.endDrag(); return true; } if (this.placing) { this.placing = null; this.render(); return true; } if (this.panel) { this.closePanel(); return true; } this.setPaused(true); return true; }
  action(a) {
    if (a === 'pause') { this.back(); return true; } if (this.paused) return false; const run = this.run;
    if (this.battle || run.phase === 'BATTLE') { if (/^s[123]$/.test(a)) { this.setSpeed(+a[1]); return true; } if (a === 'faster' || a === 'slower') { this.setSpeed(Math.max(1, Math.min(3, this.speed + (a === 'faster' ? 1 : -1)))); return true; } return false; }
    if (this.cast) { if (a === 'cast') this.skip(); return true; } if (run.phase === 'WAVE_RESULT') { if (a === 'cast' || a === 'battle') { this.next(); return true; } return false; } if (run.phase !== 'PREP') return false;
    switch (a) { case 'cast': if (this.panel && this.panel.t !== 'cast') { return false; } return this.launch(); case 'battle': return this.start(); case 'left': this.setAim(this.aim - 1); return true; case 'right': this.setAim(this.aim + 1); return true; case 'shop': if (this.panel && this.panel.t === 'shop') this.closePanel(); else this.openShop(); return true; case 'merge': this.mergeAll(); return true; } return false;
  }
  // ---------- loop ----------
  tick(dt) {
    if (this.coachPlace) this.coachPlace();
    const v = this.app.view, want = this.battle || this.run.phase === 'WAVE_RESULT' ? 1 : 0; if (this.kLay !== want) { this.kLay = this.app.reduced() ? want : want > this.kLay ? Math.min(1, this.kLay + dt * 2.6) : Math.max(0, this.kLay - dt * 2.8); }
    if (this.paused) return; this.bfx.update(dt); for (const [k, x] of this.lit) { const n = x - dt * 2.2; if (n <= 0) this.lit.delete(k); else this.lit.set(k, n); } for (const A of [this.modLit, this.portalLit]) for (let i = 0; i < A.length; i++) A[i] = Math.max(0, A[i] - dt * 2);
    if (this.cast) { const c = this.cast, n = c.done ? 0 : this.castClock.advance(dt, 1); for (let i = 0; i < n && !c.done; i++) stepCast(c); this.castEvents(); for (const o of c.orbs) { if (o.state !== 'live' && o.state !== 'rescue') continue; let q = this.trails.get(o.id); if (!q) this.trails.set(o.id, q = { c: ORB_BY_ID[c.orbDef.id].c, p: [] }); let b = 0, bi = -1; o.el.forEach((x, i) => { if (x > b) { b = x; bi = i; } }); if (bi >= 0) q.c = EL[ELEMENTS[bi]].c; q.p.push([o.x, o.y]); if (q.p.length > 14) q.p.shift(); } for (const [id, q] of this.trails) if (!c.orbs.some(o => o.id === id && (o.state === 'live' || o.state === 'rescue'))) { q.p.shift(); if (!q.p.length) this.trails.delete(id); } if (c.done) { this.doneT = (this.doneT || 0) + dt; if (this.doneT > 0.45) { this.doneT = 0; this.endCast(); } } }
    if (this.battle) { const B = this.battle; if (!B.result) { const n = this.batClock.advance(dt, this.speed); for (let i = 0; i < n && !B.result; i++) stepBattle(B); } v.events(); this.hudBattle(); if (B.result) { this.endT += dt; if (this.endT > (B.result.win ? 0.9 : 1.3)) this.endBattle(); } }
    v.update(dt); if (this.run.phase === 'PREP' && !this.cast) { this.oddsStep(dt); this.prewarm(); if (this.panel && this.panel.t === 'cast' && this.tutDone() && performance.now() - this.castShown > 6500) this.closePanel(); }
    this.countRes(dt);
  }
  oddsStep(dt) { // honest estimate: 60 independent trial throws, spread over a few frames
    this.oddsT += dt; if (this.oddsT < 0.09 || this.oddsN >= 4) return; const v = this.view(), e = estimate(v.env, v.orb, this.aim, 15, this.oddsN + 3, v.board, v.chaos), o = this.odds; this.oddsN++; if (!o) this.odds = { ...e, k: 1 }; else { const k = o.k; for (const r in e.roles) o.roles[r] = (o.roles[r] * k + e.roles[r]) / (k + 1); for (const r of ELEMENTS) { const x = ((o.els[r] || 0) * k + (e.els[r] || 0)) / (k + 1); if (x) o.els[r] = x; } o.E = (o.E * k + e.E) / (k + 1); o.min = Math.min(o.min, e.min); o.max = Math.max(o.max, e.max); o.orbs = (o.orbs * k + e.orbs) / (k + 1); o.k++; } if (this.oddsN === 4) this.renderOdds();
  }
  prewarm() { // paint the frames of the coming fight before they are needed, a few milliseconds at a time
    const key = this.run.wave + this.run.biome + R.field(this.run).map(u => u.key + u.star).join(); if (this.warmK !== key) { this.warmK = key; const p = R.currentPlan(this.run); this.warm = [...R.field(this.run).flatMap(u => warmUnit(u.key, u.star)), ...[...new Set(p.list.map(e => e.id))].flatMap(id => warmEnemy(id, 1)), ...(p.boss ? [...warmEnemy(p.boss, 1), ...warmEnemy(p.boss, 2)] : [])]; } const t0 = performance.now(); while (this.warm.length && performance.now() - t0 < 4) this.warm.shift()();
  }
  countRes(dt) { const run = this.run, st = (a, b) => { const d = b - a; if (!d) return b; const s = Math.max(1, Math.abs(d) * dt * 7); return Math.abs(d) <= s ? b : a + Math.sign(d) * s; }; const g = st(this.goldShown, run.gold), a = st(this.arkShown, run.arkana); if (Math.round(g) !== Math.round(this.goldShown) && this.gEl) this.gEl.textContent = num(g); if (Math.round(a) !== Math.round(this.arkShown) && this.aEl) this.aEl.textContent = num(a); this.goldShown = g; this.arkShown = a; }
  hudBattle() {
    const B = this.battle, c = Math.max(0, Math.round(B.core.hp)); if (c !== this.coreS) { this.coreS = c; this.renderCore(c); } this.hbN = (this.hbN || 0) + 1; const b = B.ents.find(e => e.tier === 'boss' && !e.dead), d = this.el.boss; if (b && !d.dataset.on) { d.dataset.on = '1'; d.className = 'bossbar'; fill(d, h('span', null, enemyName(b.eid)), h('div', { class: 'bar' }, this.bossI = h('i', null), h('u', null))); } if (b && this.bossI) this.bossI.style.transform = `scaleX(${Math.max(0, b.hp / b.maxHp).toFixed(3)})`; if (!b && d.dataset.on) { delete d.dataset.on; fill(d); d.className = ''; }
    if (this.sq && this.hbN % 8 === 0) for (const e of B.ents) if (e.iid && this.sq[e.iid]) { const q = this.sq[e.iid], k = e.dead ? 0 : e.hp / e.maxHp; q.u.style.transform = `scaleX(${k.toFixed(2)})`; q.u.style.setProperty('--c', k > 0.35 ? '#6DA745' : '#CE993F'); q.b.textContent = num(B.stats[e.iid].dealt); if (e.dead) q.el.classList.add('dead'); }
  }
  banner(s) { const e = h('div', { class: 'banner' }, h('div', null, s)); fill(this.el.ban, e); clearTimeout(this.banT); this.banT = setTimeout(() => fill(this.el.ban), 1750); }
  // ---------- drawing ----------
  draw(g, d) {
    const L = this.app.L, v = this.app.view, f = this.fitNow(), run = this.run, prep = run.phase === 'PREP' || run.phase === 'ORB_RESOLVE', core = this.battle ? this.battle.core.hp / this.battle.core.max : run.core / R.coreMax(run); g.fillStyle = '#0B0E17'; g.fillRect(0, 0, g.canvas.width, Math.round(L.top * d));
    if (!this.battle && this.kLay < 0.999) this.drawBoardPanel(g, d, f.x - this.panelW);
    this.app.stage(g, f, d, q => v.draw(q, this.paused ? 1 : this.batClock.alpha, { core, textK: this.textK(f), idle: this.battle ? null : this.idleList(), slots: prep && !this.battle ? z => this.drawSlots(z) : null })); if (this.kLay < 0.98) { const p = Math.max(1, Math.round(L.p * d)), x = Math.round(f.x * d), y = Math.round(f.y * d); g.fillStyle = '#0B0E17'; g.fillRect(x - p * 4, y, p * 4, g.canvas.height); g.fillStyle = '#EAC35E'; g.fillRect(x - p * 3, y, p, g.canvas.height); g.fillStyle = '#A66E2C'; g.fillRect(x - p * 2, y, p, g.canvas.height); }
  }
  textK(f) { return Math.max(0.9, Math.min(1.6, (this.app.L.compact ? 0.95 : 1.02) / f.s)); } // numbers grow when the stage is small on screen
  idleList() { return R.field(this.run).filter(u => !(this.drag && this.drag.on && this.drag.iid === u.iid)).map(u => { const p = SLOT_POS[u.slot]; return { id: +u.iid.slice(1), key: u.key, star: u.star, x: p.x - 30 + 30, y: p.y, ready: this.triSet && this.triSet.has(u.iid), flash: 0 }; }); }
  drawSlots(g) { const n = R.openSlots(this.run), F = R.field(this.run), hot = this.sel || (this.drag && this.drag.on), tm = this.app.t; for (let i = 0; i < n; i++) { const p = SLOT_POS[i], u = F.find(q => q.slot === i), on = (this.drag && this.drag.slot === i) || (u && u.iid === this.sel); if (u && !hot && !on) continue; drawSlotRing(g, p.x, p.y, on ? '#FBE698' : hot ? '#3FD6C6' : '#7B91A7', on, tm); if (!u && hot) mark(g, 'plus', half(p.x), half(p.y) + 1, '#86F2DE', { small: 1, ink: 1 }); } }
  drawBoardPanel(g, d, dx) { // the whole left column: workshop wall and board on one pixel grid
    const L = this.app.L, b = this.boardR, v = this.cast ? { env: this.cast.env, board: this.cast.board, orb: null } : this.view(), k = 2 * b.s, ph = this.run.phase === 'PREP', bx = Math.floor((0 - b.x - HOUSE * b.s) / k), by = Math.floor((L.top - b.y - HOUSE * b.s) / k), w = Math.ceil(this.panelW / k) + 2, h = Math.ceil((L.H - L.top) / k) + 2, low = this.low || (this.low = new Low()), q = low.size(w, h);
    q.setTransform(1, 0, 0, 1, -bx, -by); q.fillStyle = wallPattern(q); q.fillRect(bx, by, w, h); q.globalAlpha = 0.5; q.fillStyle = '#0B0E17'; q.fillRect(-6, -4, B0.w / 2 + 18, B0.h / 2 + 16); q.globalAlpha = 1;
    drawBoard(q, { env: v.env, board: v.board, cast: this.cast, alpha: this.castClock.alpha, t: this.app.t, aim: this.aim, orb: ph && this.hasOrb() ? v.orb : null, path: ph && this.hasOrb() ? this.pathC : null, slotSel: this.placing ? (this.placing.w === 'slot' ? this.placing.i : -1) : null, lit: this.lit, modLit: this.modLit, portalLit: this.portalLit, trails: this.trails, parts: this.bfx, reduced: this.app.reduced(), over: z => { this.oddsOn(z); this.bfx.drawText(z, 1); } }); q.setTransform(1, 0, 0, 1, 0, 0);
    g.save(); g.beginPath(); g.rect(0, Math.round(L.top * d), Math.max(0, Math.round((this.panelW + dx) * d)), g.canvas.height); g.clip(); low.blit(g, (b.x + HOUSE * b.s + bx * k + dx) * d, (b.y + HOUSE * b.s + by * k) * d, k * d); g.restore();
  }
  hasOrb() { return this.item !== 'free' || this.run.freeToken || this.run.sandbox; }
  oddsOn(g) { // chance per portal, written on the board itself
    if (this.cast || this.run.phase !== 'PREP' || !this.odds || !this.hasOrb()) return; const P = FORGE_BY_ID[this.run.forge].portals, best = Math.max(...P.map(r => this.odds.roles[r]));
    P.forEach((r, i) => { const p = this.odds.roles[r]; if (p >= 0.015) drawText(g, pct(p), half((i + 0.5) * PORTAL_W), B0.h / 2 - 20, p === best ? '#FBE698' : '#D2E0E7'); });
  }
  // ---------- pointer ----------
  toBoard(e) { const b = this.boardR; return [(e.clientX - b.x) / b.s - HOUSE, (e.clientY - b.y) / b.s - HOUSE]; }
  slotUnder(x, y) { const f = this.fitNow(), sx = (x - f.ox) / f.s, sy = (y - f.oy) / f.s, n = R.openSlots(this.run); let b = -1, bd = 48; if (x < f.x || y < f.y || y > f.y + f.h) return -1; for (let i = 0; i < n; i++) { const p = SLOT_POS[i], dy = sy < p.y - 20 ? Math.max(0, Math.abs(p.y - 34 - sy) - 26) : Math.abs(p.y - sy), dd = Math.hypot(p.x - sx, dy); if (dd < bd) { bd = dd; b = i; } } return b; }
  pointer(k, e) {
    if (this.paused || this.modal || this.app.stack.length) { if (this.drag) this.endDrag(); return; } const run = this.run, prep = run.phase === 'PREP';
    if (k === 'down') {
      if (!prep) return; const [x, y] = this.toBoard(e); if (x > -HOUSE && x < B0.w + HOUSE && y > -HOUSE && y < B0.h + HOUSE) { const s = slotAt(this.view().env, x, y); if (this.placing) { if (s >= 0) { if (s < run.slotsOpen) this.placeTo(s); else this.app.err('locked'); } return; } this.aimP = { id: e.pointerId, x0: e.clientX, y0: e.clientY, s, moved: false }; if (s < 0 || y < 40) this.aimTo(x); return; }
      const s = this.slotUnder(e.clientX, e.clientY); if (s >= 0) { const u = R.field(run).find(q => q.slot === s); if (this.sel && (!u || u.iid !== this.sel)) { this.move(this.sel, 'field', s); return; } if (u) this.beginDrag(u.iid, e); else if (!this.sel) { this.app.toast(ui('pickSlot')); } } else if (this.panel || this.sel) { this.closePanel(); } return;
    }
    if (this.aimP && e.pointerId === this.aimP.id) { if (k === 'move') { if (!this.aimP.moved && Math.hypot(e.clientX - this.aimP.x0, e.clientY - this.aimP.y0) > 6) this.aimP.moved = true; if (this.aimP.moved && prep) this.aimTo(this.toBoard(e)[0]); } else { const a = this.aimP; this.aimP = null; if (k === 'up' && !a.moved && a.s >= 0 && prep) this.tapSlot(a.s); } return; }
    if (this.drag && e.pointerId === this.drag.id) { if (k === 'move') this.dragMove(e); else if (k === 'up') this.dragEnd(e); else this.endDrag(); }
  }
  aimTo(x) { const xs = launchXs(this.view().env); let b = 0; xs.forEach((q, i) => { if (Math.abs(q - x) < Math.abs(xs[b] - x)) b = i; }); this.setAim(b); }
  tapSlot(i) { const run = this.run; if (i >= run.slotsOpen) { this.openShop('up'); return; } if (run.mods[i]) { this.panel = { t: 'mod', w: 'slot', i }; this.sel = null; this.render(); } else if (run.bag.length) { this.openShop('up'); } else this.openShop('mod'); }
  beginDrag(iid, e) { this.drag = { iid, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, slot: -1 }; }
  dragMove(e) { const D = this.drag, dx = e.clientX - D.x0, dy = e.clientY - D.y0; if (!D.on) { if (Math.hypot(dx, dy) < 9) return; const u = this.unit(D.iid); if (!u) { this.drag = null; return; } D.on = true; D.el = h('div', { style: 'position:absolute;left:0;top:0' }, icon('unit', u.key, 5.2, u.star)); this.app.flyEl.appendChild(D.el); this.sel = null; if (this.panel) { this.panel = null; this.render(); } } D.slot = this.slotUnder(e.clientX, e.clientY); const p = this.app.L.rem * 2.6; D.el.style.transform = `translate(${e.clientX - p}px,${e.clientY - p * 1.5}px)`; e.preventDefault && e.cancelable && e.preventDefault(); }
  dragEnd(e) { const D = this.drag, u = this.unit(D.iid); if (!D.on) { this.drag = null; this.select(D.iid); return; } const s = D.slot, r = this.el.strip.getBoundingClientRect(); this.endDrag(); if (!u) return; if (s >= 0) { if (!(u.loc === 'field' && u.slot === s)) this.move(u.iid, 'field', s); } else if (e.clientY > r.top && e.clientX > r.left && u.loc === 'field') this.move(u.iid, 'reserve'); }
  endDrag() { if (this.drag && this.drag.el) this.drag.el.remove(); this.drag = null; }
  // ---------- DOM ----------
  render() {
    if (this.dead || !this.app.L || !this.prepR) return; const f = document.activeElement, fk = f && f.dataset && f.dataset.k, keep = {}; for (const e of $$('[data-s]', this.app.hudEl)) keep[e.dataset.s] = [e.scrollLeft, e.scrollTop]; const run = this.run, L = this.app.L; this.triSet = new Set(run.phase === 'PREP' ? this.groups().flat().map(u => u.iid) : []);
    const prep = run.phase === 'PREP' || run.phase === 'ORB_RESOLVE', vis = (prep || run.phase === 'UPGRADE_CHOICE' || run.phase === 'CHAPTER_CHOICE') && !this.battle; for (const k of ['tray', 'arena', 'strip', 'side']) this.el[k].style.display = vis ? '' : 'none'; this.renderTop(); if (vis) { this.renderTray(); this.renderArena(); this.renderStrip(); this.renderSide(); } else { fill(this.el.side); this.sideK = null; } this.renderSquad(); this.renderModal(); coach(this, this.el.coach); this.fresh.clear(); for (const e of $$('[data-s]', this.app.hudEl)) if (keep[e.dataset.s]) { [e.scrollLeft, e.scrollTop] = keep[e.dataset.s]; } if (fk && this.app.input.kb) { const e = $(`[data-k="${fk}"]`, this.app.hudEl) || $(`[data-k="${fk}"]`, this.app.modalEl); if (e) e.focus({ preventScroll: true }); } void L;
  }
  renderCore(c) { const m = this.battle ? this.battle.core.max : R.coreMax(this.run), k = c / m; if (!this.coreEl) return; this.coreEl.classList.toggle('low', k < 0.35); this.coreEl.firstChild.style.width = Math.max(0, Math.min(100, k * 100)) + '%'; this.coreTx.textContent = num(c) + ' / ' + num(m); }
  renderTop() {
    const run = this.run, L = this.app.L, c = L.compact, bat = !!this.battle, last = run.endless ? null : run.lastWave, off = run.phase !== 'PREP'; this.el.top.className = 'top';
    this.coreEl = h('div', { class: 'corebar', role: 'img', 'aria-label': ui('core') + ' ' + num(run.core), title: ui('core') }, h('i', null), h('b', null, glyphI('heart', 1.05, '#FFFFFF'), this.coreTx = h('span', { class: 'num' }, ''))); this.gEl = h('span', null, num(this.goldShown)); this.aEl = h('span', null, num(this.arkShown)); const scen = run.scenario ? R.goalState(run) : null;
    fill(this.el.top, btn('', () => this.setPaused(true), { cls: 'ico', icon: 'pause', k: 'pause', aria: ui('pause') }), this.app.fsButton(), h('div', { class: 'wv' }, glyphI({ boss: 'skull', elite: 'crown', normal: 'wave' }[waveKind(run.wave)], 1.4, waveKind(run.wave) === 'normal' ? '#A9BACA' : '#FFB45A'), h('span', null, last ? ui('waveOf', { n: run.wave, m: last }) : ui('waveN', { n: run.wave })), c ? null : h('small', null, t('b.' + run.biome + '.n'))), this.coreEl,
      h('div', { class: 'res gold', title: ui('gold'), 'aria-label': ui('gold') }, icon('gold', 'g', 1.6), this.gEl), h('div', { class: 'res ark', title: ui('arkana'), 'aria-label': ui('arkana') }, icon('arkana', 'a', 1.6), this.aEl), h('div', { class: 'grow' }), scen ? h('span', { class: 'chip', title: t('s.' + run.scenario + '.d') }, glyphI('target', 1.2, scen.done ? '#7FE3A0' : '#FFE9A6'), h('span', { class: 'num' + (scen.done ? ' ok' : '') }, `${num(scen.v)}/${num(scen.n)}`)) : null,
      bat ? h('div', { class: 'seg', role: 'group', 'aria-label': ui('speedTip'), title: ui('speedTip') }, [1, 2, 3].map(n => btn(n + '×', () => this.setSpeed(n), { k: 's' + n, on: this.speed === n, aria: ui('speed', { n }), style: 'min-width:var(--tap)' }))) : run.sandbox ? btn(c ? '' : ui('sandbox'), () => { this.panel = { t: 'sandbox' }; this.sel = null; this.render(); }, { icon: 'gear', k: 'sb', off: off && 'phase', aria: ui('sandbox') }) : null,
      bat || run.phase !== 'PREP' ? null : btn(ui('shop'), () => { if (this.panel && this.panel.t === 'shop') this.closePanel(); else this.openShop(); }, { icon: 'cart', k: 'shop', cls: 'gd' })); this.coreS = Math.round(bat ? this.battle.core.hp : run.core); this.renderCore(this.coreS);
  }
  renderTray() {
    const run = this.run, L = this.app.L, c = L.compact, inv = run.orbInv, orb = (id, item, n, free) => h('button', { class: `orb tapc ${this.item === item ? 'on' : ''} ${free ? 'free' : ''}`, 'data-k': 'o' + item, title: orbName(id), 'aria-label': orbName(id) + (free ? ' · ' + ui('free') : ''), 'aria-pressed': String(this.item === item), onclick: () => this.setItem(item) }, icon('orb', id, 2.1), free && !c ? h('span', { class: 'gold b' }, ui('free')) : null);
    const items = []; if (run.freeToken || run.sandbox) items.push(orb('ORB01', 'free', 1, true)); for (const o of inv) items.push(orb(o.orb, o.oid)); const add1 = h('button', { class: 'orb tapc', 'data-k': 'oadd', title: ui('tabOrb'), 'aria-label': ui('shop') + ' · ' + ui('tabOrb'), onclick: () => this.openShop('orb') }, glyphI('plus', 1.5, '#A9BACA')); const can = R.castable(run, this.item), busy = !!this.cast;
    const go = btn(c ? '' : busy ? ui('skipCast') : ui('launch'), () => this.launch(), { cls: busy ? 'big' : 'go big', k: 'launch', icon: busy ? 'right' : 'drop', is: c ? 1.9 : 1.6, off: busy || can.ok ? null : can.err, aria: busy ? ui('skipCast') : ui('launch') }); this.oddsEl = h('div', { class: 'odds' });
    if (c) { this.el.tray.style.gap = '.25rem'; fill(this.el.tray, h('div', { class: 'orbs', 'data-s': 'orbs', style: 'flex-direction:column;flex:1 1 0;min-height:0;overflow-y:auto;overflow-x:hidden;align-items:center' }, items, add1), h('div', { style: 'display:grid' }, go)); go.style.cssText = 'width:100%;min-height:58px;padding:0'; }
    else fill(this.el.tray, h('div', { class: 'row', style: 'gap:.375rem' }, h('div', { class: 'orbs grow', 'data-s': 'orbs' }, items, add1), h('span', { class: 'dim num', title: ui('orbsLeft', { n: run.paidCasts, m: R.paidCap(run) }), style: 'white-space:nowrap;' }, `${num(run.paidCasts + inv.length)}/${num(R.paidCap(run))}`)), this.oddsEl, h('div', { class: 'row', style: 'gap:.375rem' }, btn('', () => this.setAim(this.aim - 1), { cls: 'ico', icon: 'left', k: 'aimL', aria: t('ui.k.left') }), h('div', { class: 'grow', style: 'display:grid' }, go), btn('', () => this.setAim(this.aim + 1), { cls: 'ico', icon: 'right', k: 'aimR', aria: t('ui.k.right') }))); this.renderOdds();
  }
  renderOdds() {
    const e = this.oddsEl, o = this.odds; if (!e || this.app.L.compact) return; if (this.cast) { fill(e); return; } const v = this.view(); if (!this.hasOrb()) { fill(e, h('span', { class: 'gold' }, ui('noOrbs'))); return; }
    if (!o || this.oddsN < 4) { fill(e, h('span', null, v.chaos ? ui(v.chaos === 'surge' ? 'chaosSurge' : 'chaosHeavy') : ui('aimHint'))); return; } const L = Object.entries(o.els).sort((a, b) => b[1] - a[1]).slice(0, 3); fill(e, h('span', { class: 'num b', style: 'color:#E8EEF2' }, ui('energyRange', { a: Math.round(o.min), b: Math.round(o.max) })), L.map(([el, p]) => h('span', { class: 'row num', style: 'gap:.125rem', title: elName(el) }, icon('el', el, 1.35), pct(p))), btn('', () => { this.panel = { t: 'odds' }; this.sel = null; this.render(); }, { cls: 'ico', icon: 'info', is: 1.1, aria: ui('oddsTitle'), k: 'oddsi', style: 'min-height:1.875rem;min-width:1.875rem;border-width:.375rem;margin-left:auto' }));
  }
  renderArena() {
    const run = this.run, L = this.app.L, c = L.compact, plan = R.currentPlan(run), S = summarize(plan), flank = this.run.wave >= 8, F = R.field(run), rows = bondRows(F), open = (p) => { const same = this.panel && this.panel.t === p.t && this.panel.id === p.id; this.panel = same ? null : p; this.sel = null; this.placing = null; this.render(); };
    const foes = h('div', { class: 'foes', 'aria-label': ui('enemiesTitle') }, S.slice(0, c ? 5 : 8).map(e => h('button', { class: 'foe tapc ' + (e.tier === 'normal' ? '' : e.tier), 'data-k': 'f' + e.id, title: enemyName(e.id), 'aria-label': `${enemyName(e.id)} × ${e.n}`, onclick: () => open({ t: 'foe', id: e.id }) }, icon('enemy', e.id, e.tier === 'boss' ? 3.5 : c ? 2.5 : 3), e.tier === 'boss' ? (c ? null : h('span', null, enemyName(e.id))) : h('span', { class: 'num' }, '×' + num(e.n)))));
    const chip = (b, full) => h('button', { class: 'bond tapc' + (b.act.length ? '' : ' off'), 'data-k': 'b' + b.id, title: bondName(b), 'aria-label': `${bondName(b)} ${b.n}/${b.next || b.max}`, onclick: () => open({ t: 'bonds' }) }, bondIcon(b), full ? h('span', { class: 't' }, bondName(b)) : null, h('span', { class: 'num' + (b.act.length ? ' gold' : '') }, `${b.n}/${b.next || b.max}`));
    const shown = rows.filter(b => b.act.length || b.n >= 1).slice(0, c ? Math.max(1, Math.floor((this.prepR.w / this.app.L.rem - Math.min(5, S.length) * 5 - 7.5) / 5)) : 6), named = shown.length > 4 ? 8 - shown.length : 4, /* five rows fit above the core: the plan, bonds with their names, the rest in pairs without */ bonds = h('div', { class: 'bonds' }, h('button', { class: 'bond tapc', 'data-k': 'plan', 'aria-label': ui('doctrine'), title: ui('doctrine'), onclick: () => open({ t: 'plan' }) }, icon('el', run.affinity, 1.6), icon('role', run.focusRole, 1.6), glyphI({ balanced: 'target', tank: 'guard', ranged: 'archer' }[run.doctrine], 1.3), c ? null : h('span', { class: 't' }, t('doc.' + run.doctrine))),
      c ? shown.map(b => chip(b, true)) : [shown.slice(0, named).map(b => chip(b, true)), h('div', { class: 'bpair' }, shown.slice(named).map(b => chip(b, false)))]);
    const hint = this.placing ? h('div', { class: 'hint' }, ui('placeMod'), btn('', () => { this.placing = null; this.render(); }, { cls: 'ico', icon: 'close', aria: ui('cancel') })) : this.sel && !this.panel ? h('div', { class: 'hint' }, ui('pickSlot')) : this.undoMove ? h('div', { style: 'position:absolute;left:50%;transform:translateX(-50%);bottom:.5rem' }, btn(ui('undo'), () => this.undo(), { icon: 'loop', k: 'undo' })) : null;
    fill(this.el.arena, this.panel && c && r0(this) ? null : bonds, this.panel ? null : h('div', { class: 'wavebox' }, foes, flank && !c ? h('span', { class: 'chip', style: '--bc:#FB9A4B' }, glyphI('swap', 1.1, '#FFB45A'), ui('flankWarn')) : null), hint);
  }
  renderStrip() {
    const run = this.run, L = this.app.L, c = L.compact, ord = (a, b) => b.star - a.star || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0), res = R.reserve(run).slice().sort(ord), inb = R.inbox(run).slice().sort(ord), cap = R.reserveCap(run), g = this.groups(), can = R.canBattle(run), size = c ? 2.7 : 3.7;
    const card = (u, x) => { const e = unitCard(u, { on: this.sel === u.iid, tri: this.triSet.has(u.iid), inb: x, fresh: this.fresh.has(u.iid), size }); e.dataset.mute = '1'; e.addEventListener('pointerdown', ev => { if (this.run.phase === 'PREP') { this.drag = null; this.cardDrag(u.iid, ev, e); } }); e.addEventListener('click', ev => { if (ev.detail === 0 || !this.skipClick) { this.app.audio.play('tap'); this.select(u.iid); } this.skipClick = false; }); return e; };
    const empty = Math.max(0, Math.min(c ? 1 : 8, cap - res.length)), rack = h('div', { class: 'rack', 'data-s': 'rack', role: 'group', 'aria-label': ui('reserve', { n: res.length, m: cap }) }, inb.map(u => card(u, true)), res.map(u => card(u)), Array.from({ length: empty }, () => h('div', { class: 'unit ghost', 'aria-hidden': 'true' })));
    const label = h('div', { class: 'col', style: 'gap:.125rem;justify-content:center;flex:none;text-align:left', 'aria-label': ui('field', { n: R.field(run).length, m: R.fieldCap(run) }) + ', ' + ui('reserve', { n: res.length, m: cap }) }, c ? [h('span', { class: 'num row', style: 'gap:.25rem' }, glyphI('flag', 1.1), `${R.field(run).length}/${R.fieldCap(run)}`), h('span', { class: 'num dim row', style: 'gap:.25rem' }, glyphI('bag', 1.1, '#A9BACA'), `${res.length}/${cap}`)] : [h('span', { class: 'num' }, ui('field', { n: R.field(run).length, m: R.fieldCap(run) })), h('span', { class: 'num dim' }, ui('reserve', { n: res.length, m: cap }))], inb.length && !c ? h('span', { class: 'bad num' }, ui('inbox') + ' ' + inb.length) : null);
    fill(this.el.strip, label, rack, h('div', { class: 'actcol' }, btn(c ? (g.length ? num(g.length) : '') : ui('merge') + (g.length ? ' ' + num(g.length) : ''), () => this.mergeBtn(), { cls: g.length ? 'gd big' : 'big', icon: 'merge', k: 'merge', off: g.length ? null : 'three', aria: ui('merge') + (g.length ? ' · ' + ui('mergeReady', { n: g.length }) : '') }), btn(ui('battle'), () => this.start(), { cls: 'go big', icon: c ? null : 'flag', k: 'battle', off: can.ok ? null : can.err, style: c ? 'max-width:9.5rem;padding:0 .25rem' : 'white-space:nowrap;padding:0 .75rem' })));
  }
  cardDrag(iid, e, el) { const id = e.pointerId, x0 = e.clientX, y0 = e.clientY; if (e.button) return; const mv = v => { if (v.pointerId !== id) return; const dx = v.clientX - x0, dy = v.clientY - y0; if (!this.drag && (dy < -9 && Math.abs(dy) > Math.abs(dx) * 0.7 || (e.pointerType === 'mouse' && Math.hypot(dx, dy) > 9))) { this.skipClick = true; this.beginDrag(iid, e); this.dragMove(v); off(); } }, off = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', off); window.removeEventListener('pointercancel', off); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', off); window.addEventListener('pointercancel', off); void el; this.skipClick = false; }
  renderSide() {
    const p = this.panel, s = this.el.side, L = this.app.L, r = this.prepR; if (!p) { fill(s); s.className = ''; s.style.display = 'none'; this.sideK = null; return; } s.style.display = ''; const key = p.t; if (this.sideK !== key || !s.className) { s.className = 'drawer panel'; s.style.animation = this.sideK ? 'none' : ''; } this.sideK = key; const wide = p.t === 'shop' || p.t === 'merge' || p.t === 'sandbox', w = L.compact && wide ? r.w - 6 : wide ? Math.min(r.w - 12, L.rem * 50) : Math.min(r.w - 12, L.rem * 26);
    if (this.el.ban.firstChild) fill(this.el.ban); s.style.right = 4 + 'px'; s.style.left = 'auto'; s.style.top = r.y + 4 + 'px'; s.style.width = w + 'px'; s.style.maxHeight = r.h - 8 + 'px'; s.style.height = wide ? r.h - 8 + 'px' : 'auto'; fill(s, drawer(this, p));
  }
  renderSquad() {
    const e = this.el.squad; if (!this.battle || this.app.L.compact) { fill(e); this.sq = null; e.className = ''; return; } if (this.sq && this.sqB === this.battle) return; this.sqB = this.battle; this.sq = {}; e.className = 'squad'; fill(e, R.field(this.run).map(u => { const q = {}; q.el = h('div', { class: 'sq', title: unitName(u.key) }, icon('unit', u.key, 1.9, u.star), q.b = h('b', null, '0'), h('i', null, q.u = h('u', null))); this.sq[u.iid] = q; return q.el; }));
  }
  renderModal() {
    const M = this.app.modalEl; for (const e of $$('.pm', M)) e.remove(); let el = null; if (this.paused) el = pausePanel(this); else if (!this.battle && ['WAVE_RESULT', 'UPGRADE_CHOICE', 'CHAPTER_CHOICE', 'RUN_RESULT'].includes(this.run.phase)) el = modalFor(this); this.modal = el; if (el) { el.classList.add('pm'); M.insertBefore(el, M.firstChild); if (this.app.input.kb) { const a = $('[autofocus]', el) || $('.btn.go', el); if (a) a.focus(); } }
  }
}
const r0 = P => ['shop', 'merge', 'sandbox'].includes(P.panel.t);
export { mergePanel, roleName, TOK };
