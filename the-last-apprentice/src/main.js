// Boot, clock, persistence and the glue between simulation, stage, sound and interface.
import { TPS, MU } from './data/balance.js';
import { NODE } from './data/world.js';
import { ENEMY } from './data/enemies.js';
import { SKILL } from './data/skills.js';
import { GEARS } from './data/gear.js';
import { advance, idleRegen } from './sim/engine.js';
import { newProfile, syncMain, retreat, startChallenge } from './sim/state.js';
import { checkAch } from './sim/progress.js';
import { offlineEligible, offlineSpan, offlineJob, offlineStep } from './sim/offline.js';
import { toCanvas, sceneOf, iconCanvas, heroFrame } from './render/cache.js';
import { UI_ICONS } from './render/icons.js';
import { drawEmblem } from './render/book.js';
import { createStage, lookOf } from './render/stage.js';
import { openStore, loadSettings, newerSettings, saveSettings, loadSlot, saveSlot, mirrorSlot, deleteSlot, flushSaves, claimLock, takeLock, dropLock, stillMine, onLockLost, SLOT_COUNT } from './platform/save.js';
import { unlockAudio, setVolumes, audioVisible, sfx, playMusic, playAmbience } from './audio/audio.js';
import { t, h, ic, n0, setLang, dur, btn } from './ui/dom.js';
import { app, buildShell, go, hud, refresh, tickLive, feed, log, toast, keys, act, togglePause, badges, live, modal, setText } from './ui/shell.js';
import { resultPanel, reportPanel, tutCheck, letters } from './ui/home.js';
import { hub, mountTown } from './ui/town.js';
import { map, openNode } from './ui/map.js';
import { items, supply, inbox, itemName } from './ui/gear.js';
import { pages, tree, skills, mast, pagePanel } from './ui/grim.js';
import { quests, best, coll, ach, edition } from './ui/journal.js';
import { title, closeFront, frontOpen, settings, help, ending, takeover, working } from './ui/front.js';

Object.assign(app.screens, { hub, map, 'gear.items': items, 'gear.supply': supply, 'gear.inbox': inbox, 'grim.pages': pages, 'grim.tree': tree, 'grim.skills': skills, 'grim.mast': mast, 'jour.quests': quests, 'jour.best': best, 'jour.coll': coll, 'jour.ach': ach, 'jour.edition': edition });
Object.assign(app, { settings, help, openNode, letters });
let last = 0, acc = 0, slowMo = 0, tHud = 0, tPan = 0, tLive = 0, lastSave = 0, frozen = true, job = null, dirty = false, loot = fresh(), queue = [], waitRes = 0;
function fresh() { return { xp: 0, gold: 0, items: [], chal: null }; }

// ---------- persistence
const stamp = () => { const S = app.S; S.txn++; S.updated = S.seen = Date.now(); };
app.commit = () => { if (!app.S || app.lost) return Promise.resolve(false); stamp(); lastSave = performance.now(); dirty = false; app.saveP = saveSlot(app.slot, app.S); return app.saveP; };
app.flush = async () => { const r = await app.saveP; await flushSaves(); return r !== false; };
app.saveSet = () => saveSettings(app.set);
app.erase = async (i) => { if (app.slot === i) { app.S = null; dropLock(); app.slot = -1; } await deleteSlot(i); app.slotsInfo[i] = { S: null, broken: false }; if (app.set.last === i) { app.set.last = -1; app.saveSet(); } };
const words = () => ({ crit: t('w.crit'), weak: t('w.weak'), block: t('w.block'), miss: t('w.miss'), dodge: t('w.dodge'), broken: t('w.broken'), delayed: t('w.delayed'), stagger: t('w.stagger'), unbroken: t('w.unbroken'), level: t('w.level'), mastery: t('w.mastery') });
let W = null;
app.applySet = () => { const o = app.set; document.documentElement.classList.toggle('calm', o.reduce); setVolumes(o); if (app.stage) { app.stage.quality(o.quality); app.stage.reduce = o.reduce; app.stage.showNum = o.numbers; } };
app.relang = () => { if (app.S) { const kept = app.modals; buildShell(document.getElementById('root')); app.modals = kept; for (const m of kept) app.el.layer.append(m.el); mountStage(); W = words(); app.sig = null; refresh(true); hud(true); } else title(); };
function mountStage() { app.stage = createStage(app.el.canvas); app.stage.onThunder = () => sfx('thunder'); app.applySet(); app.stage.resize(); if (window.ResizeObserver) { if (app.ro) app.ro.disconnect(); const st = app.stage; app.ro = new ResizeObserver(() => st.resize()); app.ro.observe(app.el.canvas); } app.syncScene(); app.syncLook(); }
app.syncLook = () => { if (app.S && app.stage) app.stage.setLook(lookOf(app.S)); };
app.syncScene = () => { const S = app.S, R = S && S.run, id = R ? R.node : 'town'; if (!app.stage) return; if (app.stage.sid !== id) app.stage.clear(); app.stage.setScene(id); if (!R) mountTown(); const boss = R && R.kind !== 'farm' && R.phase !== 'done'; playMusic(boss ? (NODE[R.node].r === 8 && NODE[R.node].kind === 'main' ? 'final' : 'boss') : R ? 'r' + NODE[R.node].r : 'hub'); playAmbience(R ? 'r' + NODE[R.node].r : 'hub'); };
app.fire = (ev) => { if (!ev.length) return; app.stage.events(app.S, ev, W); app.onEvents(ev); };
app.challenge = (id, d) => { const r = act(() => startChallenge(app.S, id, d), 'boss'); if (r.ok) { app.stage.clear(); app.syncScene(); go('map'); } };

// ---------- profile lifecycle
app.create = (i, name, style) => { const S = newProfile(i, name, style); enter(i, S); app.commit(); };
app.load = async (i) => { if (!(await claimLock(i))) { takeover(() => { takeLock(i); app.load(i); }, () => {}); return; } const r = await loadSlot(i); if (!r.S) { toast(t('slot.broken'), 'bad'); return; } if (r.broken) toast(t('slot.recovered'), 'big'); enter(i, r.S); };
function enter(i, S) {
  app.S = S; app.slot = i; S.slot = i; app.lost = false; app.memo = {}; app.sigs = {}; app.live = []; app.D = null; app.modals.slice().forEach(m => m.close(true)); takeLock(i); app.set.last = i; app.saveSet(); closeFront(); buildShell(document.getElementById('root')); app.tab = 'hub'; loot = fresh(); queue = []; W = words(); mountStage(); syncMain(S); hud(true); refresh(true, true); last = 0; acc = 0; frozen = true; comeBack(true); if (S.mig) { S.mig = 0; modal({ title: t('mig.t'), build: () => t('mig.d').split('|').map(x => h('p', x)), foot: (m) => [btn(t('u.continue'), () => m.close(), { cls: 'gold', 'data-k': 'migok' })] }); }
}
app.toTitle = async (gone) => { if (!gone && app.S) { pauseBoss(); app.commit(); await app.flush(); } if (job) job = null; dropLock(); app.modals.slice().forEach(m => m.close(true)); app.S = null; app.slot = -1; app.stage = null; document.getElementById('root').replaceChildren(app.el.layer, app.el.toasts); await readSlots(); title(); };
async function readSlots() { app.slotsInfo = []; for (let i = 0; i < SLOT_COUNT; i++) app.slotsInfo.push(await loadSlot(i)); }
const pauseBoss = () => { const R = app.S && app.S.run; if (R && R.kind !== 'farm' && (R.phase === 'fight' || R.phase === 'walk')) R.paused = true; };

// ---------- time away: one path for reloads, hidden tabs and sleeping machines
function comeBack(first) {
  const S = app.S; if (!S || app.lost) return; const now = Date.now(), sp = offlineSpan(S, now);
  if (first) pauseBoss();
  if (sp.clock === 'back' || sp.clock === 'bad') toast(t('clock.back'), 'big');
  if (!offlineEligible(S)) { if (sp.used > 0) idleRegen(S, Math.min(sp.used, 3600) * TPS); app.commit(); thaw(); resumeResult(); return; }
  if (sp.used < 2) { thaw(); return; }
  const small = sp.used < 60, j = offlineJob(S, now); job = j; frozen = true; const panel = small ? null : working(() => { job = null; panel.close(true); app.lost = true; app.toTitle(true); });
  const step = () => { if (job !== j) return; const done = offlineStep(j, small ? 40 : 14); if (panel) panel.set(j.total ? 1 - j.left / j.total : 1); if (!done) { setTimeout(step, 0); return; }
    if (!stillMine()) { job = null; if (panel) panel.close(true); lostLock(); return; } const old = S.report, N = j.S; job = null; if (small) N.report = old; else if (old && old !== N.report) N.report = merge(old, N.report); app.S = N; app.D = null; app.commit(); if (panel) panel.close(true); app.stage.clear(); app.syncScene(); app.syncLook(); thaw(); refresh(true); hud(true); if (!small) reportPanel(); if (N.newPages.length) badges(); };
  step();
}
function merge(a, b) { const add = (x, y) => { const o = Object.assign({}, x); for (const k in y) o[k] = (o[k] || 0) + y[k]; return o; }; return Object.assign({}, b, { elapsed: a.elapsed + b.elapsed, used: a.used + b.used, ran: a.ran + b.ran, wins: a.wins + b.wins, losses: a.losses + b.losses, xp: a.xp + b.xp, gold: a.gold + b.gold, mats: add(a.mats, b.mats), spent: add(a.spent, b.spent), kills: add(a.kills, b.kills), gear: a.gear.concat(b.gear).slice(-120), sold: a.sold + b.sold, soldGold: a.soldGold + b.soldGold, ach: a.ach.concat(b.ach), lv0: a.lv0, m0: a.m0 }); }
function thaw() { last = 0; acc = 0; frozen = false; }
function resumeResult() { const R = app.S.run; if (R && R.phase === 'done') { showResult(R); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { audioVisible(false); if (app.S && !app.lost && !job) { frozen = true; pauseBoss(); app.commit(); mirrorSlot(app.slot, app.S); } } else { audioVisible(true); if (app.S && !job && !app.lost) comeBack(); } });
window.addEventListener('pagehide', () => { if (app.S && !app.lost && !job) { pauseBoss(); stamp(); mirrorSlot(app.slot, app.S); } dropLock(); });
window.addEventListener('pageshow', (e) => { if (e.persisted && app.S && !app.lost) { takeLock(app.slot); comeBack(); } });
function lostLock() { if (app.lost) return; app.lost = true; frozen = true; takeover(async () => { app.lost = false; const i = app.slot; takeLock(i); app.S = null; await app.load(i); }, () => app.toTitle(true)); }

// ---------- simulation events to words, sounds and queued panels
app.onEvents = (ev) => {
  const S = app.S; for (const e of ev) switch (e.k) {
    case 'start': log(t('log.meet', { x: t('enemy.' + e.id) }), 'dimt'); if (ENEMY[e.id].kind !== 'normal') { sfx('boss'); toast('“' + t('say.' + e.id + '.pre').replace(/[“”"]/g, '') + '”', 'say'); } break;
    case 'hit': if (e.side === 'e') sfx(e.crit ? 'crit' : { fire: 'fire', frost: 'frost', shock: 'shock', venom: 'venom', arcane: 'arcane' }[e.el] || 'hit', e.crit ? 1 : 0.7); else { sfx(e.blocked ? 'block' : 'hurt'); if (e.d > 0 && e.sp && e.sp !== 'basic') log(t('log.took', { x: t('sp.' + e.sp), d: n0(e.d) }), 'dn'); } if (e.side === 'e' && e.sk) log(t('log.hit', { x: t('skill.' + e.sk), d: n0(e.d) }) + (e.crit ? ' ' + t('w.crit') : '')); break;
    case 'camp': sfx('ui'); log(t('log.camp'), 'up'); break; case 'campend': log(t('log.campend'), 'dimt'); break;
    case 'swing': if (e.side === 'h') sfx(e.style === 'bow' ? 'arrow' : e.style === 'staff' ? 'arcane' : 'swing', 0.5); break;
    case 'cast': if (e.side === 'h') feed(t('skill.' + e.sk), 'sk', 's:' + e.sk); break;
    case 'miss': sfx('miss'); break; case 'ward': if (e.side === 'h') sfx('ward'); break; case 'wardbreak': sfx('wardbreak'); break; case 'heal': if (e.side === 'h') { sfx('heal'); } break;
    case 'potion': sfx('potion'); log(t('log.potion', { x: t('item.' + e.id) }), 'up'); break; case 'unbroken': log(t('w.unbroken'), 'up'); break; case 'interrupt': case 'delay': sfx('no', 0.4); break;
    case 'arrows': toast(t(e.n ? 'qv.low' : 'qv.none', { n: e.n }), 'bad', 'c:arrow_steel'); break; case 'arrback': feed('+' + e.n + ' ' + t('item.' + e.id), 'mt', 'c:' + e.id); break;
    case 'phase': toast(t('phase', { n: e.n + 1 }), 'say'); sfx('phase'); break;
    case 'reward': sfx('coin', 0.7); loot.xp += e.xp; loot.gold += e.gold; feed('+' + n0(e.xp) + ' XP · +' + n0(e.gold) + ' ' + t('u.gold').toLowerCase(), 'gd'); dirty = true; break;
    case 'mat': feed('+' + e.n + ' ' + t('item.' + e.id), 'mt', 'c:' + e.id); loot.items.push({ k: 'mat', id: e.id, n: e.n }); break;
    case 'gear': loot.items.push({ k: 'gear', it: e.it }); if (e.where !== 'sold') { sfx('loot', e.it.q); feed(itemName(e.it), 'tq' + e.it.q, 'g:' + e.it.b); if (e.it.q >= 2 || e.first) toast(t(e.first ? 'got.first' : 'got.item', { x: itemName(e.it), q: t('q.' + e.it.q) }), 'q' + e.it.q, 'g:' + e.it.b); if (e.where === 'inbox') toast(t('got.inbox'), 'bad'); if (e.where === 'pending') toast(t('got.pending'), 'bad'); } break;
    case 'level': sfx('level'); toast(t('got.level', { n: e.lv || S.lv }), 'big', 'u:sp'); dirty = true; break; case 'mastery': toast(t('got.mastery', { x: t('mast.' + e.m), n: e.lv }), '', 'u:mastery'); break;
    case 'research': toast(t('got.research', { x: t('enemy.' + e.id), n: e.m }), '', 'u:bestiary'); break;
    case 'clear': if (NODE[e.node].kind === 'normal') { sfx('unlock'); toast(t('got.clear', { x: t('node.' + e.node) }), 'big', 'u:check'); } app.sig = null; break;
    case 'page': queue.push(['page', e.id]); break; case 'final': queue.push(['final', e.ed]); break; case 'chal': loot.chal = e; break;
    case 'ach': sfx('ach'); toast(t('got.ach', { x: t('ach.' + e.id) }), 'big', 'a:' + e.id); break;
    case 'defeat': sfx('defeat'); { const L = S.run && S.run.last; log(t('log.lost', { x: t('enemy.' + e.id) }), 'dn'); if (S.run && S.run.kind === 'farm' && L) toast(t('log.lostT', { x: t('enemy.' + e.id), p: L.left }), 'bad'); } break;
    case 'kill': if (ENEMY[e.id].kind !== 'normal') sfx('victory'); break;
  }
  if (tutCheck(S)) { dirty = true; app.sig = null; }
};
function showResult(R) { if (waitRes === R) return; waitRes = R; const L = loot; loot = fresh(); if (R.wins > 0 && R.kind === 'boss') sfx('victory'); resultPanel(R, L); }
app.afterResult = () => { waitRes = 0; const q = queue.shift(), S = app.S; if (!q) { const pg = S && S.newPages[0]; if (pg) { pagePanel(pg, app.afterResult); return; } if (S && S.fin && !S.story['fin' + S.ed]) { S.story['fin' + S.ed] = 1; ending(S); return; } refresh(true); return; } if (q[0] === 'page') { sfx('page'); pagePanel(q[1], app.afterResult); } else { S.story['fin' + S.ed] = 1; app.commit(); ending(S); } };
app.el.root = null;

// ---------- frame loop
function loop(now) {
  requestAnimationFrame(loop); if (!app.S || !app.stage) { if (tPan < now) { tPan = now + 120; tickLive(); } return; } if (frozen || job || document.hidden) { last = now; return; }
  if (!last) { last = now; return; } let dt = (now - last) / 1000; last = now; if (dt > 2.5) { app.S.seen = Date.now() - dt * 1000; frozen = true; comeBack(); return; } dt = Math.min(dt, 0.25);
  const S = app.S, R = S.run, stop = paused(R) || frontOpen(), sp = app.set.speed; let n = 0; if (frontOpen()) return; if (!stop) { acc += dt * TPS * (R ? sp : 1); n = Math.floor(acc); acc -= n; }
  if (n > 0) { const ev = [], ph = R && R.phase; if (!R) idleRegen(S, n); else advance(S, n, ev); if (R && R.kind === 'farm' && R.phase !== ph && R.phase === 'fight') app.memo.farm = R.node; if (ev.length) { app.stage.events(S, ev, W); app.onEvents(ev); } if (R && R.phase === 'done' && ph !== 'done') { app.commit(); showResult(R); } if (R && R.phase === 'stop' && ph !== 'stop') { app.commit(); sfx('no'); hud(true); } }
  app.stage.draw(S, { dt, dts: stop ? 0 : dt * sp, frac: stop ? 0 : acc, freeze: stop });
  if (now > tHud) { tHud = now + 60; hud(); } if (now > tLive) { tLive = now + 200; tickLive(); } if (now > tPan) { tPan = now + 500; refresh(); badges(); }
  if (dirty && now - lastSave > 1500 || now - lastSave > 10000) app.commit();
}
const paused = (R) => !!(R && R.paused);

// ---------- start
// Real work behind the bar: saves first, then the pictures the first screens need.
async function load(root) {
  const f = h('i'), l = h('p.sm'), box = h('div.front.boot', { role: 'status' }, h('div.ftc', h('div.studio', 'AygForge Studios'), h('h1', 'The Last Apprentice'), h('div.bar.gold.big', f), l)); root.append(box);
  const look = { style: 'blade', main: 1, off: null, head: 0, body: 1, legs: 1, boots: 1, charm: 0, ring: 0 }, steps = [['boot.store', async () => { await openStore(); const o = await newerSettings(app.set); if (o) { app.set = o; if (o.lang) setLang(o.lang); app.applySet(); } }], ['boot.store', readSlots], ['boot.art', () => sceneOf('hub')], ['boot.art', () => { for (const k of UI_ICONS) iconCanvas('u:' + k); }], ['boot.art', () => { for (let i = 0; i < 8; i++) heroFrame(look, 'idle', i / 8); }]];
  try { for (let i = 0; i < steps.length; i++) { setText(l, t(steps[i][0])); f.style.setProperty('--v', i / steps.length); await new Promise(ok => setTimeout(ok, 0)); await steps[i][1](); } f.style.setProperty('--v', 1); box.remove(); return true; } catch (e) {
    box.replaceChildren(h('div.ftc', h('h1', 'The Last Apprentice'), h('p', t('boot.fail')), h('p.sm', t('boot.failD')), btn(t('boot.retry'), () => { box.remove(); boot(); }, { cls: 'gold huge', 'data-k': 'retry' }))); return false;
  }
}
async function boot() {
  app.set = loadSettings(); setLang(app.set.lang || ((navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en')); const root = document.getElementById('root'); app.el.layer = h('div.layer'); app.el.toasts = h('div.toasts', { role: 'status', 'aria-live': 'polite' }); root.replaceChildren(app.el.layer, app.el.toasts); setVolumes(app.set); app.applySet();
  if (!(await load(root))) return; title(); onLockLost(lostLock);
  document.addEventListener('keydown', keys); const un = () => unlockAudio(); document.addEventListener('pointerdown', un, { capture: true }); document.addEventListener('keydown', un, { capture: true });
  document.addEventListener('pointerdown', () => { app.down = true; }, true); for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, () => { app.down = false; if (app.stale) setTimeout(() => { if (!app.down) refresh(); }, 60); }, true);
  let rt = 0; const rs = () => { clearTimeout(rt); rt = setTimeout(() => app.stage && app.stage.resize(), 60); }; window.addEventListener('resize', rs); window.addEventListener('orientationchange', rs); 
  requestAnimationFrame(loop); const fav = document.querySelector('link[rel=icon]'); if (fav) fav.href = toCanvas(drawEmblem()).toDataURL(); /*dev*/ window.__tla = app; /*end*/
}
boot();
