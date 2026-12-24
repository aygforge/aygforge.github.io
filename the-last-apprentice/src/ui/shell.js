// Application frame: stage, HUD, dock, navigation, panels with change signatures, modals and notices.
import { h, t, ic, n0, n1, dur, btn, bar } from './dom.js';
import { sfx } from '../audio/audio.js';
import { MU, TPS, GAP, FLOW, QUIVER, CAMP, xpToNext, MAX_LEVEL } from '../data/balance.js';
import { ENEMY, editionOf } from '../data/enemies.js';
import { NODE } from '../data/world.js';
import { SKILL } from '../data/skills.js';
import { HP_POTS, MP_POTS, ARROWS } from '../data/gear.js';
import { derive } from '../sim/stats.js';
import { needFor, questProgress, questOpen } from '../sim/progress.js';
import { enemyLv, pickArrow, arrowsLeft } from '../sim/engine.js';
import { spFree, retreat, setPaused, startRun, stockVer, quaff, camp } from '../sim/state.js';
import { QUESTS } from '../data/meta.js';
export const app = { S: null, slot: -1, set: null, stage: null, tab: 'hub', subs: { gear: 'items', grim: 'pages', jour: 'quests' }, screens: {}, live: [], modals: [], down: false, stale: false, sigs: {}, memo: {}, commit() {}, onEvents() {}, el: {} };
export const roman = (n) => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || String(n);
export const TABS = [['hub', 'u:hub'], ['map', 'u:map'], ['gear', 'u:bag'], ['grim', 'u:grim'], ['jour', 'u:quests']];
const $ = app.el;
// ---------- live values: small functions that refresh one node, dropped when their panel is rebuilt
export function live(node, fn) { app.live.push([node, fn]); fn(node); return node; }
export const setText = (n, s) => { if (n.__s !== s) { n.__s = s; n.textContent = s; } };
const setVar = (n, k, v) => { v = Math.round(v * 1000) / 1000; if (n['__' + k] !== v) { n['__' + k] = v; n.style.setProperty(k, v); } };
const show = (n, on) => { if (n.hidden === on) n.hidden = !on; };

export function buildShell(root) {
  const S = $; root.replaceChildren(); S.canvas = h('canvas.stage-cv', { role: 'img', 'aria-label': t('a.stage') });
  S.hname = h('b.nm'); S.hlv = h('span.lv'); S.hp = hbar('hp'); S.mp = hbar('mp'); S.st = hbar('st'); S.hsts = h('div.sts'); S.hward = h('i.wardv'); S.hp.append(S.hward);
  S.ename = h('b.nm'); S.elv = h('span.lv'); S.ehp = hbar('ehp'); S.eward = h('i.wardv'); S.ehp.append(S.eward); S.ests = h('div.sts'); S.cast = h('div.castb', h('i'), h('b')); S.einfo = h('div.einfo'); S.emut = h('span.mut');
  S.hero = h('div.card.herocard', h('div.cl', S.hname, S.hlv), S.hp, h('div.two', S.mp, S.st), S.hsts); S.foe = h('div.card.foecard', h('div.cl', S.elv, S.ename), S.ehp, h('div.fr', S.cast, S.einfo, S.ests));
  S.feed = h('div.feed', { 'aria-live': 'off' }); S.where = h('div.where'); S.banner = h('div.banner', { role: 'status' }); S.xp = h('div.xpline', h('i')); S.plates = h('div.plates', { hidden: true }); S.canvas.addEventListener('click', (e) => { if (app.stage && app.stage.sid === 'town') app.stage.walkTo(app.stage.worldAt(e.offsetX)); });
  S.stage = h('section.stage', { 'aria-label': t('a.battle') }, S.canvas, h('div.hud', S.hero, S.foe), S.plates, S.where, S.feed, S.banner, S.xp);
  S.slots = h('div.slots'); S.belt = h('div.belt'); S.bCamp = h('button.btn.sq.campb', { onclick: toggleCamp, 'data-k': 'camp' }); S.bPause = h('button.btn.sq', { onclick: togglePause, 'data-k': 'pause' }); S.bSpeed = h('button.btn.sq', { onclick: toggleSpeed, 'data-k': 'speed' }); S.bLeave = h('button.btn.sq', { onclick: leave, 'data-k': 'leave' });
  S.dock = h('section.dock', { 'aria-label': t('a.dock') }, S.slots, S.belt, h('div.ctl', S.bCamp, S.bPause, S.bSpeed, S.bLeave)); S.log = h('div.log', { 'aria-label': t('a.log') }); S.under = h('section.under', S.log);
  S.sub = h('div.subnav', { role: 'tablist' }); S.gold = h('span.cur'); S.dust = h('span.cur'); S.body = h('div.pbody', { tabindex: '-1' }); S.title = h('h2');
  S.panel = h('main.panel', h('header.phead', S.title, h('div.curs', S.gold, S.dust)), S.sub, S.body);
  S.navb = {}; S.nav = h('nav.nav', { 'aria-label': t('a.nav') }, TABS.map(([id, i]) => (S.navb[id] = h('button.navb', { onclick: () => { sfx('tab'); go(id); }, 'data-k': 'nav-' + id }, ic(i, 1), h('span', t('nav.' + id)), h('em.badge', { hidden: true })))));
  S.app = h('div.app', S.stage, S.dock, S.under, S.panel, S.nav); S.toasts = h('div.toasts', { role: 'status', 'aria-live': 'polite' }); S.layer = h('div.layer'); root.append(S.app, S.layer, S.toasts);
}
function hbar(c) { return h('div.hbar.' + c, h('i'), h('b')); }
export const paused = () => { const R = app.S && app.S.run; return !!R && R.paused; };
export function togglePause() { const S = app.S; if (!S || !S.run) return; const p = !S.run.paused; setPaused(S, p); sfx('ui'); app.commit(); hud(true); }
export function toggleSpeed() { app.set.speed = app.set.speed === 2 ? 1 : 2; sfx('ui'); app.saveSet(); hud(true); }
// Camp is a toggle; a flask can be drunk by hand at any moment of a run. Both report through the same events as the engine.
const own = (r, ev) => { if (!r.ok) { toast(t('why.' + r.why), r.why === 'full' || r.why === 'cd' ? '' : 'bad'); sfx('no'); return; } app.fire(ev); app.commit(); hud(true); };
export function toggleCamp() { const S = app.S; if (!S || !S.run) return; const ev = []; own(camp(S, ev), ev); }
// The arrow the next shot will use; without a foe, the player's choice.
export function nowArrow(S) { const f = S.run && S.run.f; return (f && f.st && ENEMY[f.id] ? pickArrow(S, ENEMY[f.id], f.st, 1, f.e.res) : S.quiver !== 'auto' && S.items[S.quiver] ? S.quiver : ARROWS.find(id => S.items[id] > 0)) || 'arrow_steel'; }
export function drinkNow(k) { const S = app.S; if (!S) return; const ev = []; own(quaff(S, k, ev), ev); }
export const stockNew = (S, id) => (id === 'peddler' ? !!(S.ped && S.ped.nw) : ['alch', 'smith', 'tailor'].includes(id) ? (S.seenShop[id] || 2) !== stockVer(S) : false);
export function leave(then) { const S = app.S, R = S && S.run; if (!R) return; const stop = () => { retreat(S); app.stage.clear(); sfx('tab'); app.commit(); app.syncScene(); if (app.tab === 'map') go('hub'); refresh(true); hud(true); if (typeof then === 'function') then(); }; if (R.kind !== 'farm' && (R.phase === 'fight' || R.phase === 'walk')) confirm(t('leave.boss.t'), t('leave.boss.d'), t('leave.go'), stop); else stop(); }
// ---------- navigation and panel rebuild
export function go(tab, sub) { app.tab = tab; if (sub) app.subs[tab] = sub; app.S && (app.S.tut[tab] = app.S.tut[tab] || 1); refresh(true, true); $.body.scrollTop = 0; app.stage && app.stage.resize(); }
const SUBS = { gear: ['items', 'supply', 'inbox'], grim: ['pages', 'tree', 'skills', 'mast'], jour: ['quests', 'best', 'coll', 'ach', 'edition'] };
export const curScreen = () => app.screens[app.tab + (SUBS[app.tab] ? '.' + app.subs[app.tab] : '')];
export function refresh(force, nav) {
  if (!app.S) return; const sc = curScreen(), sig = app.tab + '|' + app.subs[app.tab] + '|' + sc.sig(app.S); if (!force && (sig === app.sig)) { return; } if (!force && app.down) { app.stale = true; return; } app.sig = sig; app.stale = false;
  const top = $.body.scrollTop, act = document.activeElement, key = act && act.dataset && act.dataset.k, inside = act && $.body.contains(act), inner = {}; $.body.querySelectorAll('[data-scroll]').forEach(e => { inner[e.dataset.scroll] = [e.scrollLeft, e.scrollTop]; });
  app.live = app.live.filter(l => l[0].__modal); $.app.dataset.tab = app.tab; setText($.title, t('nav.' + app.tab)); const subs = SUBS[app.tab]; $.sub.hidden = !subs;
  if (subs) $.sub.replaceChildren(...subs.filter(s => s !== 'inbox' || app.S.inbox.length + app.S.pending.length || app.subs.gear === 'inbox').map(s => h('button.subb', { role: 'tab', 'aria-selected': String(s === app.subs[app.tab]), onclick: () => { sfx('tab'); go(app.tab, s); }, 'data-k': 'sub-' + s }, t('sub.' + s), subBadge(app.tab + '.' + s))));
  for (const [id] of TABS) $.navb[id].setAttribute('aria-current', id === app.tab ? 'page' : 'false');
  $.body.replaceChildren(...[].concat(sc.build(app.S)).flat(3).filter(Boolean)); if (!nav) { $.body.scrollTop = top; $.body.querySelectorAll('[data-scroll]').forEach(e => { const q = inner[e.dataset.scroll]; if (q) { e.scrollLeft = q[0]; e.scrollTop = q[1]; } }); } if (sc.after) sc.after(nav);
  if (inside && key) { const f = $.body.querySelector('[data-k="' + CSS.escape(key) + '"]'); if (f) f.focus({ preventScroll: true }); }
  for (const m of app.modals) if (m.rebuild) m.rebuild(); badges();
}
export const claimable = (S) => QUESTS.filter(q => (S.quests[q.id] || q.main) && !(S.quests[q.id] && S.quests[q.id].c) && (S.quests[q.id] || questOpen(S, q)) && questProgress(S, q).done).length;
const openSide = (S) => QUESTS.filter(q => !q.main && !S.quests[q.id] && questOpen(S, q)).length;
function counts(S) { return { 'hub': (S.report ? 1 : 0) + ['alch', 'smith', 'tailor', 'peddler'].filter(x => stockNew(S, x)).length, 'map': 0, 'gear.items': S.bag.filter(i => i.nw).length, 'gear.inbox': S.inbox.length + S.pending.length, 'grim.pages': S.newPages.length, 'grim.tree': spFree(S), 'jour.quests': claimable(S) + (app.memo.sideSeen === openSide(S) ? 0 : openSide(S)), 'jour.edition': S.fin && !app.memo.finSeen ? 1 : 0 }; }
export const markSide = () => { app.memo.sideSeen = openSide(app.S); };
function subBadge(k) { const n = counts(app.S)[k]; return n ? h('em.badge', n > 99 ? '99+' : n) : null; }
export function badges() { if (!app.S) return; const c = counts(app.S); for (const [id] of TABS) { let n = 0; for (const k in c) if (k === id || k.startsWith(id + '.')) n += c[k]; const b = $.navb[id].lastChild; show(b, n > 0); setText(b, n > 99 ? '99+' : String(n)); } }

// ---------- HUD
const cdState = {}; let stSig = { h: '', e: '' };
function statuses(box, k, T, t0, side) { const l = []; if (T) { for (const s in T.sts) if (T.sts[s].until > t0) l.push([s, T.sts[s].n]); if (side === 'h') { if (T.wardT > t0 && T.ward > 0) l.push(['ward', 0]); if (T.evT > t0) l.push(['evade', 0]); if (T.flowT > t0) l.push(['haste', 0]); } else { if (T.guardT > t0) l.push(['guard', 0]); if (T.refT > t0) l.push(['reflect', 0]); if (T.ward > 0) l.push(['ward', 0]); } } const sig = l.map(x => x.join()).join('|'); if (sig === stSig[k]) return; stSig[k] = sig; box.replaceChildren(...l.map(([s, n]) => h('span.stq', { title: t('st.' + s), 'aria-label': t('st.' + s) + (n > 1 ? ' ×' + n : '') }, ic('st:' + s, 1), n > 1 ? h('b', n) : null))); }
export function hud(full) {
  const S = app.S; if (!S) return; const R = S.run, f = R && R.f, D = (R && R.D) || (app.D && !full && performance.now() - app.D.t < 1000 ? app.D.d : (app.D = { t: performance.now(), d: derive(S) }).d), v = S.vit, T0 = S.tick;
  setText($.hname, S.name); setText($.hlv, t('u.lv') + ' ' + S.lv); const b = (e, c, m) => { setVar(e.firstChild, '--v', m ? Math.min(1, c / (m * MU)) : 0); setText(e.children[1], n0(Math.max(0, Math.ceil(c / MU))) + '/' + n0(m)); }; b($.hp, v.hp, D.hp); b($.mp, v.mp, D.mp); b($.st, v.st, D.st);
  const hw = f && f.h.wardT > T0 ? f.h.ward : 0; setVar($.hward, '--v', Math.min(1, hw / (D.hp * MU))); $.hp.classList.toggle('low', v.hp < D.hp * MU * 0.3); setVar($.xp.firstChild, '--v', S.lv >= MAX_LEVEL ? 1 : S.xp / xpToNext(S.lv));
  const id = f ? f.id : R && R.phase === 'walk' && R.next ? R.next.id : null, o = f ? f.o : R && R.next; show($.foe, !!id && R.phase !== 'win');
  if (id) { const e = ENEMY[id], lvE = enemyLv({ node: R.node, chal: o.chal, diff: o.diff }), sig = id + (o.mut || '') + (o.elite ? 1 : 0) + lvE + ':' + S.lv + document.documentElement.lang; if ($.foe.__id !== sig) { $.foe.__id = sig; $.ename.textContent = t('enemy.' + id); $.elv.replaceChildren(...[h('em.elv.' + gapCls(S.lv - lvE), { title: t('u.lv') + ' ' + lvE }, t('u.lv') + ' ' + lvE), o.elite ? h('em.elite', t('u.elite')) : null, o.mut ? h('em.mutn', t('mut.' + o.mut)) : null, e.kind !== 'normal' ? h('em.bossk', { title: t(e.kind === 'mini' ? 'u.mini' : 'u.boss'), role: 'img', 'aria-label': t(e.kind === 'mini' ? 'u.mini' : 'u.boss') }, ic(e.kind === 'mini' ? 'u:mini' : 'u:boss', 0.75)) : null].filter(Boolean)); $.einfo.replaceChildren(...e.weak.map(w => h('span.wk', { title: t('u.weak') + ': ' + t('el.' + w), 'aria-label': t('u.weak') + ': ' + t('el.' + w) }, ic(EL_IC[w], 1), '+')), ...e.res.map(w => h('span.wk.rs', { title: t('u.resist') + ': ' + t('el.' + w), 'aria-label': t('u.resist') + ': ' + t('el.' + w) }, ic(EL_IC[w], 1), '−'))); $.foe.classList.toggle('isboss', e.kind !== 'normal'); }
    if (f) { setVar($.ehp.firstChild, '--v', Math.max(0, f.e.hp / f.e.max)); setText($.ehp.children[1], n0(Math.max(0, Math.ceil(f.e.hp / MU))) + '/' + n0(f.e.max / MU)); setVar($.eward, '--v', Math.min(1, f.e.ward / f.e.max)); const a = f.e.act, c = a && a.sp && a.k < a.hits.length; show($.cast, !!c); if (c) { setVar($.cast.firstChild, '--v', Math.min(1, (T0 - a.t0) / Math.max(1, a.hits[0] - a.t0))); setText($.cast.children[1], t('sp.' + a.sp.t)); } } else { setVar($.ehp.firstChild, '--v', 1); setText($.ehp.children[1], ''); setVar($.eward, '--v', 0); show($.cast, false); } }
  statuses($.hsts, 'h', f && f.h, T0, 'h'); statuses($.ests, 'e', f && f.e, T0, 'e');
  const n = R && NODE[R.node]; setText($.where, !R ? t('nav.hub') : R.kind === 'chal' ? t('chal.' + R.chal) + ' · ' + t('chal.d' + R.diff) : t('node.' + R.node) + (n.kind === 'normal' ? ' · ' + Math.min(S.nodes[R.node] ? S.nodes[R.node].k : 0, 99999) + (S.nodes[R.node] && S.nodes[R.node].c ? ' ✓' : '/' + needFor(S, R.node)) : ''));
  // dock
  const slots = editionOf(S.ed).slots, sg = S.bar.slice(0, slots).join() + slots + (D.style || ''); if ($.slots.__s !== sg) { $.slots.__s = sg; $.slots.replaceChildren(...S.bar.slice(0, slots).map((id, i) => (cdState[i] = h('button.slot', { onclick: () => { sfx('ui'); go('grim', 'skills'); }, 'aria-label': id ? t('skill.' + id) : t('u.emptySlot'), title: id ? t('skill.' + id) : t('u.emptySlot') }, id ? ic('s:' + id, 1) : h('span.plus', '+'), h('i.cd'), h('b'))))); }
  for (let i = 0; i < slots; i++) { const e = cdState[i], id = S.bar[i]; if (!e || !id) continue; const sk = SKILL[id], left = f ? Math.max(0, f.h.cds[i] - T0) : 0; setVar(e.children[1], '--v', Math.min(1, left / (sk.cd * TPS))); setText(e.children[2], left > 0 ? String(Math.ceil(left / TPS)) : ''); e.classList.toggle('off', sk.style !== 'any' && sk.style !== D.style); }
  const hpn = HP_POTS.reduce((a, k) => a + (S.items[k] || 0), 0), mpn = MP_POTS.reduce((a, k) => a + (S.items[k] || 0), 0), arr = D.style === 'bow' ? nowArrow(S) : null, ar = arr ? S.items[arr] || 0 : 0, bs = [hpn, mpn, arr, ar].join() + document.documentElement.lang;
  if ($.belt.__s !== bs) { $.belt.__s = bs; const q = (i, n, l, k) => h(k ? 'button.bq.drink' : 'span.bq', { cls: n === 0 ? 'zero' : '', title: k ? l + ' · ' + t('u.drink') : l, 'aria-label': l + ': ' + n + (k ? '. ' + t('u.drink') : ''), 'data-k': k ? 'dr-' + k : null, onclick: k ? () => drinkNow(k) : null }, ic(i, 1), k ? h('i.cd') : null, h('b', n > 999 ? n1(Math.floor(n / 100) / 10) + 'K' : n0(n))); $.belt.replaceChildren(q('c:potion_hp_s', hpn, t('u.hpPots'), 'hp'), q('c:potion_mp_s', mpn, t('u.mpPots'), 'mp'), ...(arr ? [h('button.bq.quiv', { cls: arrowsLeft(S) === 0 ? 'none' : arrowsLeft(S) <= QUIVER.low ? 'low' : '', title: t('qv.t'), 'aria-label': t('qv.t') + ': ' + t('item.' + arr) + ' ' + ar, 'data-k': 'quiver', onclick: () => app.quiver() }, ic('c:' + arr, 1), h('b', ar > 999 ? n1(Math.floor(ar / 100) / 10) + 'K' : n0(ar)))] : [])); }
  const pcd = R && S.potT > T0 ? (S.potT - T0) / (FLOW.potionCd * TPS) : 0; for (const e of $.belt.querySelectorAll('.cd')) setVar(e, '--v', Math.min(1, pcd));
  const cp = !!(R && R.phase === 'camp'), live2 = !!R && R.phase !== 'stop' && R.phase !== 'done'; $.app.classList.toggle('intown', !live2); show($.plates, !R);
  const spent = live2 && D.style !== 'staff' && S.vit.st < D.st * MU * CAMP.tired / 100, want = live2 && !cp && !R.paused && R.phase !== 'dead' && !(R.kind !== 'farm' && R.phase === 'fight') && (spent || S.vit.hp < D.hp * MU * CAMP.call / 100); if ($.bCamp.__w !== want) { $.bCamp.__w = want; $.bCamp.classList.toggle('want', want); const hk = spent ? '_tired' : '_camp'; if (want && !S.tut[hk]) { S.tut[hk] = 1; toast(t(spent ? 'camp.tired' : 'camp.hint'), 'big', 'u:camp'); } }
 
  const ps = !!(R && R.paused), key = cp + '' + live2 + ps + '|' + app.set.speed + '|' + !!R + document.documentElement.lang; if ($.dock.__s !== key) { $.dock.__s = key; $.bPause.replaceChildren(h('span.gl.' + (ps ? 'play' : 'pause'))); $.bPause.setAttribute('aria-label', t(ps ? 'u.resume' : 'u.pause')); $.bPause.title = t(ps ? 'u.resume' : 'u.pause'); $.bSpeed.textContent = app.set.speed + '×'; $.bSpeed.setAttribute('aria-label', t('u.speed') + ' ' + app.set.speed + '×'); $.bSpeed.title = t('u.speed'); $.bLeave.replaceChildren(h('span.gl.leave')); $.bLeave.setAttribute('aria-label', t('u.leave')); $.bLeave.title = t('u.leave'); $.bPause.disabled = $.bLeave.disabled = !R; $.bCamp.disabled = !live2; $.bCamp.replaceChildren(ic('u:camp', 1)); $.bCamp.setAttribute('aria-pressed', String(cp)); $.bCamp.title = t(cp ? 'camp.up' : 'camp.make'); $.bCamp.setAttribute('aria-label', $.bCamp.title); }
  bannerFor(S, R); setText($.gold, n0(S.gold)); setText($.dust, n0(S.dust)); show($.dust, S.dust > 0 || S.ed > 1);
}
export const gapCls = (g) => (g >= GAP.safe ? 'g0' : g >= -1 ? 'g1' : g >= -4 ? 'g2' : 'g3');
export const EL_IC = { phys: 'st:rage', fire: 'st:burn', frost: 'st:slow', shock: 'st:shock', venom: 'st:poison', arcane: 'st:arc' };
function bannerFor(S, R) {
  let k = '', l = ''; const left = R ? Math.max(0, Math.ceil((R.until - S.tick) / TPS)) : 0;
  if (R && R.paused) { k = 'paused'; } else if (R && R.phase === 'dead') { k = 'dead'; l = left; } else if (R && R.phase === 'stop') k = 'stop' + R.stop; else if (R && R.phase === 'camp') { k = 'rest'; l = left; }
  const sig = k + document.documentElement.lang; if ($.banner.__s !== sig) { $.banner.__s = sig; $.banner.replaceChildren(); show($.banner, !!k); $.banner.classList.toggle('camp', k === 'rest'); if (k) { $.bannerN = h('span.bn'); $.banner.append(h('b', t(k === 'paused' ? 'ban.paused' : k === 'dead' ? 'ban.dead' : k === 'rest' ? 'ban.rest' : 'ban.' + R.stop)), $.bannerN); if (k === 'paused') $.banner.append(btn(t('u.resume'), togglePause, { cls: 'gold' })); if (k === 'rest') $.banner.append(btn(t('camp.up'), toggleCamp, { cls: 'gold', 'data-k': 'up' })); if (k.startsWith('stop')) $.banner.append(btn(t('ban.again'), () => { const r = startRun(S, R.node, { exp: R.exp }); if (!r.ok) { toast(t('why.' + r.why), 'bad'); if (r.why === 'bag') go('gear', 'items'); return; } app.commit(); app.syncScene(); refresh(true); }, { cls: 'gold' }), btn(t('town.back'), () => leave(), { 'data-k': 'stopback' })); } }
  if (k === 'dead' || k === 'rest') setText($.bannerN, dur(l)); else if ($.bannerN && k) setText($.bannerN, '');
}
export function tickLive() { for (const [n, f] of app.live) if (n.isConnected) f(n); }

// ---------- feed, log, toasts
export function feed(txt, cls, icon) { if (!txt) return; const e = h('div.fd', { cls }, icon ? ic(icon, 0.5) : null, h('span', txt)); $.feed.append(e); while ($.feed.children.length > 4) $.feed.firstChild.remove(); setTimeout(() => e.remove(), 2800); log(txt, cls); }
export function log(txt, cls) { const e = h('div.lg', { cls }, txt); $.log.append(e); while ($.log.children.length > 60) $.log.firstChild.remove(); $.log.scrollTop = 1e6; }
export function toast(txt, cls, icon) { for (const x of $.toasts.children) if (x.__t === txt) x.remove(); const e = h('div.toast', { cls }, icon ? ic(icon, 1) : null, h('span', txt)); e.__t = txt; $.toasts.append(e); while ($.toasts.children.length > 3) $.toasts.firstChild.remove(); setTimeout(() => e.remove(), cls === 'big' ? 5000 : 3200); }

// ---------- modals
export function modal(o) {
  const prev = document.activeElement, m = { o }; m.body = h('div.mbody'); m.foot = h('div.mfoot'); const id = 'm' + (modal.n = (modal.n || 0) + 1);
  m.box = h('div.modal', { cls: o.cls, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id, tabindex: '-1' }, h('header.mhead', h('h2', { id }, o.title || ''), o.sticky ? null : h('button.btn.sq.x', { onclick: () => m.close(), 'aria-label': t('u.close'), 'data-k': 'mx' }, h('span.gl.close'))), m.body, m.foot); m.el = h('div.back', { onpointerdown: (e) => { if (e.target === m.el && !o.sticky) m.close(); } }, m.box);
  m.rebuild = () => { const top = m.body.scrollTop, a = document.activeElement, k = a && a.dataset && m.box.contains(a) && a.dataset.k; app.live = app.live.filter(l => l[0].__modal !== m); const n0_ = app.live.length, b = o.build(m); if (b === null) { m.close(); return; } m.body.replaceChildren(...[].concat(b).flat(3).filter(Boolean)); const f = o.foot ? [].concat(o.foot(m)).filter(Boolean) : []; m.foot.replaceChildren(...f); m.foot.hidden = !f.length; for (let i = n0_; i < app.live.length; i++) app.live[i][0].__modal = m; m.body.scrollTop = top; if (o.titleOf) m.box.querySelector('h2').textContent = o.titleOf(); if (k) { const q = m.box.querySelector('[data-k="' + CSS.escape(k) + '"]'); if (q) q.focus({ preventScroll: true }); } };
  m.close = (silent) => { if (m.dead) return; m.dead = true; app.live = app.live.filter(l => l[0].__modal !== m); m.el.remove(); app.modals = app.modals.filter(x => x !== m); if (prev && prev.isConnected) prev.focus({ preventScroll: true }); if (!silent && o.onclose) o.onclose(); };
  app.modals.push(m); m.rebuild(); $.layer.append(m.el); const fb = o.focus && m.box.querySelector(o.focus); (fb || m.box).focus({ preventScroll: true }); return m;
}
export function confirm(title, text, yes, fn, cls) { return modal({ title, cls: 'small', build: () => [].concat(text).map(x => (x instanceof Node ? x : h('p', x))), foot: (m) => [btn(t('u.cancel'), () => m.close()), btn(yes, () => { m.close(true); fn(); }, { cls: cls || 'gold', 'data-k': 'yes' })] }); }
export function keys(e) {
  const m = app.modals[app.modals.length - 1]; if (e.key === 'Escape') { if (m) { if (!m.o.sticky) { e.preventDefault(); m.close(); } } else if (app.S) { e.preventDefault(); if (app.tab !== 'hub') go('hub'); else togglePause(); } return; }
  if (m && e.key === 'Tab') { const f = [...m.box.querySelectorAll('button,input,select,[tabindex="0"]')].filter(x => !x.disabled && x.offsetParent); if (!f.length) { e.preventDefault(); return; } const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  if (!m && app.S && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) { const i = '12345'.indexOf(e.key); if (i >= 0 && e.key) { go(TABS[i][0]); } else if (e.key === 'p' || e.key === 'P') togglePause(); else if (e.key === 'c' || e.key === 'C') toggleCamp(); else if (e.key === 'h' || e.key === 'H') drinkNow('hp'); else if (e.key === 'm' || e.key === 'M') drinkNow('mp'); }
}
export function act(fn, snd) { const ev = [], r = fn(ev) || { ok: true }; if (!r.ok) { toast(t('why.' + r.why), 'bad'); sfx('no'); return r; } sfx(snd || 'ui'); if (ev.length) app.onEvents(ev); app.commit(); app.syncLook(); refresh(true); hud(true); return r; }
