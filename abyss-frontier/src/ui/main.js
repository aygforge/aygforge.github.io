// App shell: routing, input, the dive loop, tutorial, lifecycle and saving. All rules live in src/sim.
import * as E from '../sim/economy.js';
import { DT, step, openRuntime, returnGuide, returnFuel, surfaceNow, abortDive, useItem, dropCheapest, cheapestCargo, valueOf, depthOf } from '../sim/dive.js';
import { isOre, isOil, isOpen, T } from '../sim/mapgen.js';
import { liveQuests } from '../sim/live.js';
import { createStore } from '../sim/save.js';
import { createStepper } from '../sim/stepper.js';
import { oreOf, ORES, mapOf, itemOf, ACHIEVEMENTS, questOf } from '../data/catalog.js';
import { DiveView } from './view.js';
import { SCREENS, SHEETS, REASON, setLang, _, nm, f1, fmt, pct } from './screens.js';
import { installFrames, drawBay, portrait, ic, signImg } from '../art/uiart.js';
import { oreColors } from '../art/ores.js';
import { THEME } from '../art/terrain.js';
import { HZ } from '../art/hazards.js';
import { createAdBridge } from './ads.js';

const VER = document.querySelector('meta[name=af-version]').content, $ = (s) => document.querySelector(s), ui = $('#ui'), sheetEl = $('#sheet'), coachEl = $('#coach');
let storage = null; try { storage = window.localStorage; storage.setItem('af_probe', '1'); storage.removeItem('af_probe'); } catch { storage = null; }
const store = createStore(storage), ads = createAdBridge(); void ads;
let S = store.load(), scr = 'menu', sheet = null, rt = null, run = null, paused = false, guide = false, dropAsk = 0, menuDive = null, dirtyHud = 0, saveT = 0, warned = 0, lastGuide = null;
const st = { ver: VER, has: !!S, inGame: false, fuelT: 0, hpT: 0, slot: null };
if (!S) { S = E.newProfile((Math.random() * 2 ** 31) | 0); if (!/^tr/i.test(navigator.language || 'tr')) S.opts.lang = 'en'; }
const view = new DiveView($('#world')), stepper = createStepper(5);
installFrames(); setLang(S.opts.lang);

let warnedStore = false;
function save() { if (!store.save(S) && !warnedStore) { warnedStore = true; toast(_('Tarayıcı kaydı kapalı: ilerleme bu oturumla sınırlı', 'Browser storage is off: progress lasts this session only')); } }
let toastT = 0; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2300); }
const buzz = (p) => { if (S.opts.vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch { /* not allowed */ } };
function announce(before) { for (const a of ACHIEVEMENTS) if (S.ach[a.id] && !before.ach[a.id]) toast(`${_('Başarı', 'Badge')}: ${nm(a)}`); const nq = Object.keys(S.ledger).filter((q) => !before.ledger[q]); if (nq.length) toast(`${_('Görev tamam', 'Quest complete')}: ${nq.map((q) => nm(questOf(q))).join(', ')}  +${nq.reduce((s, q) => s + S.ledger[q], 0)}`); }
/** Runs a rule, saves only if it succeeded, and reports quests or badges it completed. */
function act(fn, okMsg) { const before = { ach: { ...S.ach }, ledger: { ...S.ledger } }, r = fn(); if (r.ok) { save(); if (okMsg) toast(okMsg); announce(before); buzz(12); } else toast((REASON[r.reason] || (() => _('Şu an olmuyor', 'Not possible right now')))()); render(); return r; }

// ---- routing ------------------------------------------------------------------------------------
function go(s) { scr = s; sheet = null; st.slot = null; render(); }
function open(s) { sheet = s; st.askAbort = st.askWipe = false; if (s === 'fuel') { const id = S.active, cap = E.tankCap(S, id), cur = S.ships[id].fuel; const step25 = [0.25, 0.5, 0.75, 1].map((p) => p * cap).find((l) => l > cur + 0.05) ?? cap; st.fuelT = S.tutorial < 99 && cur < 0.05 ? 25 : step25; const aff = cur + S.coin / mapOf(id).fuel; if (st.fuelT > aff) st.fuelT = Math.max(cur, Math.floor(aff * 10) / 10); } if (s === 'repair') st.hpT = E.maxHp(S, S.active); render(); }
function render() {
  if (S.finale === 1 && scr === 'garage') scr = 'finale';
  st.inGame = scr !== 'menu'; const inDive = scr === 'dive'; const keep = ui.querySelector('.body')?.scrollTop, same = ui.dataset.s === scr;
  if (!inDive) { ui.innerHTML = SCREENS[scr](S, st); ui.dataset.s = scr; if (same && keep) { const b = ui.querySelector('.body'); if (b) b.scrollTop = keep; } sizeBay(); }
  sheetEl.innerHTML = sheet ? SHEETS[sheet](S, st) : ''; if (sheet && st.sheetWas !== sheet) st.sheetWas = sheet; else if (sheet) { const p = sheetEl.querySelector('.p'); if (p) p.style.animation = 'none'; } if (!sheet) st.sheetWas = null;
  if (scr === 'menu' || scr === 'finale') ensureMenuDive(); $('#rotmsg').textContent = _('Telefonunu dik tut', 'Hold your phone upright'); coach();
}
function sizeBay() { const b = $('#bay'); if (!b) return; const r = b.getBoundingClientRect(), k = Math.max(1, Math.min(3, Math.round(r.height / 88))); b.width = Math.max(40, Math.round(r.width / k)); b.height = Math.max(30, Math.round(r.height / k)); }
function ensureMenuDive() { if (menuDive) return; const P = E.newProfile(5), id = S.active; P.ships[id].owned = true; P.active = id; P.ships[id].fuel = 50; P.ships[id].lv = { ...S.ships[id].lv }; P.ships[id].hp = E.maxHp(P, id); E.startDive(P, 1001); menuDive = P.dive; menuDive.heading = 'r'; const r = openRuntime(menuDive); view.pad = { top: Math.round($('#app').clientHeight * 0.42), bottom: 10 }; view.open(menuDive, r); }

// ---- dive ---------------------------------------------------------------------------------------
function enterDive(d, isNew) {
  run = d; rt = openRuntime(d); menuDive = null; scr = 'dive'; sheet = null; paused = !isNew; guide = false; dropAsk = 0; warned = 0; lastGuide = null; clearInput(); stepper.reset(); ui.dataset.s = 'dive';
  const it = (i) => { const a = d.active[i]; return `<button class="b n" data-a="item" data-v="${i}" id="it${i}">${a ? ic(a.id) : ''}<span></span></button>`; };
  ui.innerHTML = `<div class="hud ht"><div class="p row" style="gap:6px"><div class="gauge sp">${d.scrap ? '' : ic('hull') + '<div class="bar" id="hhp"><i></i><b></b></div>'}${ic('fuel')}<div class="bar f" id="hfu"><i></i><u></u><b></b></div></div><div class="tc" style="min-width:56px">${ic('cargo')}<div class="num sm" id="hca"></div></div><button class="b sq" data-a="pause" aria-label="${_('Duraklat', 'Pause')}">${ic('pause')}</button></div><div class="info"><div class="chips"><div class="chip num" id="hde"></div><div class="chip num" id="hre"></div><div id="hq" class="chips" style="max-width:100%"></div></div><canvas class="radar" id="radar" width="60" height="68" style="width:${d.scrap ? 0 : 75}px;height:${d.scrap ? 0 : 85}px"></canvas></div></div>
  <div class="alert" id="al"></div><div class="hud hb"><div class="side">${d.scrap ? '' : it(0) + it(1)}</div><div class="pad" id="pad"><span class="u" data-d="u">${ic('arrow')}</span><span class="l" data-d="l">${ic('arrow')}</span><span class="r" data-d="r">${ic('arrow')}</span><span class="d" data-d="d">${ic('arrow')}</span><em></em></div><div class="side">${d.scrap ? '' : `<button class="b" data-a="guide" id="gd">${ic('home')}<span>${_('Rota', 'Route')}</span></button>`}<button class="b a" data-a="surface" id="sf" style="visibility:hidden">${ic('check')}<span>${d.scrap ? _('Bitir', 'Finish') : _('Çık', 'Exit')}</span></button></div></div>`;
  layout(); view.open(d, rt); bindPad(); if (paused) open('pause'); else render(); hud();
}
function layout() { const a = $('#app'), w = a.clientWidth, h = a.clientHeight; if (!w || !h) return; view.pad = scr === 'dive' ? { top: 100, bottom: h < 600 ? 178 : 200 } : { top: Math.round(h * 0.42), bottom: 10 }; view.shakeOn = S.opts.shake; view.resize(w, h, window.devicePixelRatio || 1, S.opts.gfx === 'low'); if (view.d) view.snapCam(view.d); }
const LOOK = { ore: (o) => (o === 'scrap' ? _('+ Hurda', '+ Scrap') : '+ ' + nm(oreOf(o))), get full() { return _('Tank dolu', 'Tank full'); } };
const ev = [];
function tick() {
  if (run.status !== 'active') return; view.beforeStep(); ev.length = 0; step(run, rt, input(), ev); view.onEvents(ev, LOOK);
  for (const e of ev) { if (e.e === 'ore') buzz(14); else if (e.e === 'hurt' && e.n > 5) buzz(60); else if (e.e === 'full') toast(_('Kargo dolu! Yüzeye dön', 'Cargo full! Head back up')); }
  if (S.tutorial < 99) tutorTick();
}
function finish() {
  const before = { ach: { ...S.ach }, ledger: { ...S.ledger } }, scrap = run.scrap, r = scrap ? E.settleScrap(S) : E.settleDive(S); run = null; rt = null; guide = false; save(); if (S.tutorial > 0 && S.tutorial < 99 && !scrap) { S.tutorial = r.ok && r.result.success ? 6 : 1; save(); }
  if (!r.ok) return go('garage'); buzz(r.result.success ? [20, 40, 20] : 120); go('result'); if (scrap) announce(before);
}
const dangerText = () => ({ current: _('Akıntı: yavaşlarsın', 'Current: you slow down'), pressure: _('Basınç cebi! Çık', 'Pressure pocket! Get out'), crack: _('Çatlak alan! Çık', 'Cracking ground! Get out'), quake: _('Kaya düşüyor! Kaç', 'Falling rock! Move'), gas: _('Zehirli gaz! Çık', 'Toxic gas! Get out'), vent: _('Yarık patlıyor! Kaç', 'Vent erupting! Move'), pulse: _('Termal darbe! Kaç', 'Thermal pulse! Move'), ring: _('Baskı halkası! Çık', 'Pressure ring! Get out') });
const setT = (el, t) => { if (el && el.textContent !== t) el.textContent = t; }, setH = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
function hud() {
  const d = run; if (!d || scr !== 'dive') return; const g = d.scrap ? null : returnGuide(d, rt); lastGuide = g; const need = g ? returnFuel(d, g) : 0, fr = d.fuel / d.fuelCap;
  if (!d.scrap) { const h = $('#hhp'); h.style.setProperty('--v', d.hp / d.hpMax); h.classList.toggle('low', d.hp / d.hpMax < 0.25); setT(h.lastChild, `${Math.ceil(d.hp)}/${d.hpMax}`); }
  const f = $('#hfu'); f.style.setProperty('--v', fr); f.classList.toggle('low', fr < 0.15 || (d.y > 0 && d.fuel < need)); f.children[1].style.left = `calc(${Math.min(99, (100 * need) / d.fuelCap)}% )`; f.children[1].style.display = d.scrap || !g || !g.len ? 'none' : ''; setT(f.lastChild, `${f1(d.fuel)} L`);
  setT($('#hca'), `${d.cargo.length}/${d.cargoCap}`); $('#hca').className = 'num sm ' + (d.cargo.length >= d.cargoCap ? 're' : '');
  setT($('#hde'), d.scrap ? `${_('Borç', 'Loan')} ${S.loan ? S.loan.left : 0} · ${_('hurda', 'scrap')} ${d.cargo.length * valueOf(d, 'scrap')}` : `${Math.round(depthOf(d))} m`); const re = $('#hre'); if (d.scrap) re.style.display = 'none'; else { setT(re, g ? `${_('Dönüş', 'Return')} ~${f1(need)} L${g.risky ? ' !' : ''}` : _('Açık rota yok: yukarı kaz', 'No open route: dig up')); re.classList.toggle('bad', false); re.style.color = d.fuel < need * 1.15 && d.y > 0 ? 'var(--red)' : ''; }
  setH($('#hq'), d.scrap ? '' : liveQuests(S, d).filter((q) => !q.port).map((q) => `<div class="chip ${q.ok ? 'ok' : q.bad ? 'bad' : ''}">${nm(q.q)} <span class="num">${q.bad ? '' : q.low ? `${q.cur}→${q.max}%` : `${q.cur}/${q.max}${q.unit === 'm' ? ' m' : ''}`}</span></div>`).join(''));
  for (const i of [0, 1]) { const b = $('#it' + i); if (!b) continue; const a = d.active[i]; b.disabled = !a || !!a.used; b.style.visibility = a ? '' : 'hidden'; setT(b.lastChild, a ? (a.used ? _('Bitti', 'Used') : nm(itemOf(a.id)).split(' ')[0]) : _('Boş', 'Empty')); b.classList.toggle('n', !a); }
  const sf = $('#sf'); sf.style.visibility = d.scrap || (d.y === 0 && !d.mv && d.stats.maxDepth > 0) ? 'visible' : 'hidden'; if ($('#gd')) $('#gd').classList.toggle('on', guide);
  // alerts, most urgent first
  let h = ''; const w = d.warn, inz = d.scrap ? null : zoneHere(d); if (w) h = `<div class="w">${signImg(w.type)}${dangerText()[w.type]}</div>`; else if (inz && inz.hot) h = `<div class="w">${signImg(inz.type)}${dangerText()[inz.type]}</div>`; else if (inz && inz.type === 'current') h = `<div class="w soft">${signImg('current')}${dangerText().current}</div>`;
  if (d.blocked === 'full' || dropAsk) { const i = cheapestCargo(d), o = d.cargo[i] && d.cargo[i].o; if (d.cargo.length < d.cargoCap) dropAsk = 0; else h += `<div class="w soft">${_('Kargo dolu', 'Cargo full')}</div><div class="row"><button class="b g" data-a="guideon">${ic('home', 's')}${_('Geri dön', 'Go back')}</button><button class="b ${dropAsk > 1 ? 'r' : 'n'}" data-a="drop">${dropAsk > 1 ? _('Emin misin? 1 ', 'Sure? Drop 1 ') + (o === 'scrap' ? _('hurda', 'scrap') : nm(oreOf(o))) + _(' at', '') : _('En ucuzu bırak', 'Drop cheapest')}</button></div>`; if (!dropAsk) dropAsk = 1; if (d.mode === 'move' && dropAsk) dropAsk = 0; }
  else if (!h && d.y > 0 && !d.scrap && (fr < 0.05 || d.fuel < need)) h = `<div class="w">${ic('fuel', 's')}${d.fuel < need ? _('Dönüş yakıtı yetmeyebilir', 'Return fuel may not last') : _('Yakıt kritik', 'Fuel critical')}</div>`; else if (!h && fr < 0.15 && d.y > 0) h = `<div class="w soft">${ic('fuel', 's')}${_('Yakıt %15 altında', 'Fuel below 15%')}</div>`;
  setH($('#al'), h); if (!d.scrap) radar(d); if (fr < 0.15 && warned < 1) { warned = 1; buzz(80); }
}
function zoneHere(d) { const x = d.x, y = d.y; for (const z of rt.g.zones) if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) { const s = d.zt[z.id]; return { type: z.type, hot: !!s && s.in > 0.75 && z.type !== 'vent' }; } return null; }
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
function radar(d) {
  const c = $('#radar'); if (!c) return; const g = rt.g, x = c.getContext('2d'), Y0 = Math.max(0, Math.min(g.h - 17, d.y - 7)), X0 = Math.max(0, Math.min(g.w - 15, d.x - 7)), th = THEME[d.mapId]; x.fillStyle = '#070b20'; x.fillRect(0, 0, 60, 68);
  for (let j = 0; j < 17; j++) for (let i = 0; i < 15; i++) { const yy = Y0 + j, xx = X0 + i; if (yy >= g.h) continue; const t = g.t[yy * g.w + xx]; x.fillStyle = isOpen(t) ? css(th.w[3]) : isOre(t) ? css(oreColors(ORES[t - T.ORE].id)[3]) : isOil(t) ? '#ff9ad0' : css(th.g[0]); x.fillRect(i * 4, j * 4, 4, 4); if (isOil(t)) { x.fillStyle = '#1a0a20'; x.fillRect(i * 4 + 1, j * 4 + 1, 2, 2); } }
  for (const z of g.zones) { x.strokeStyle = HZ[z.type]; x.lineWidth = 1; x.strokeRect((z.x - X0) * 4 + 0.5, (z.y - Y0) * 4 + 0.5, z.w * 4 - 1, z.h * 4 - 1); }
  x.fillStyle = '#fff'; x.fillRect((d.x - X0) * 4 - 1, (d.y - Y0) * 4 - 1, 6, 6); x.fillStyle = '#ff9a2a'; x.fillRect((d.x - X0) * 4, (d.y - Y0) * 4, 4, 4);
}

// ---- input --------------------------------------------------------------------------------------
const held = [], KEYS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r', W: 'u', S: 'd', A: 'l', D: 'r' }; let padDir = null, dragDir = null, drag = null;
const input = () => padDir || dragDir || held[held.length - 1] || null;
function clearInput() { held.length = 0; padDir = dragDir = drag = null; document.querySelectorAll('.pad .on').forEach((e) => e.classList.remove('on')); }
function bindPad() {
  const p = $('#pad'), set = (e) => { const r = p.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) < 13) return; const n = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'r' : 'l') : y > 0 ? 'd' : 'u'; if (n !== padDir) { padDir = n; p.querySelectorAll('span').forEach((s) => s.classList.toggle('on', s.dataset.d === n)); } };
  const end = () => { padDir = null; p.querySelectorAll('.on').forEach((s) => s.classList.remove('on')); };
  p.addEventListener('touchstart', noLongPress, { passive: false }); p.addEventListener('pointerdown', (e) => { e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } p._id = e.pointerId; set(e); }); p.addEventListener('pointermove', (e) => { if (p._id === e.pointerId && padDir) set(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(t, (e) => { if (p._id === e.pointerId) end(); });
}
const world = $('#world'), noLongPress = (e) => { if (scr === 'dive' && !paused && e.cancelable) e.preventDefault(); }; // pointer events still arrive; the system long press does not
world.addEventListener('touchstart', noLongPress, { passive: false });
world.addEventListener('pointerdown', (e) => { if (scr !== 'dive' || paused) return; e.preventDefault(); try { world.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } const r = world.getBoundingClientRect(), [sx, sy] = view.screenOf(run.x, run.y), x = e.clientX - r.left - sx, y = e.clientY - r.top - sy; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (Math.hypot(x, y) > 14) dragDir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'r' : 'l') : y > 0 ? 'd' : 'u'; });
world.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const x = e.clientX - drag.x, y = e.clientY - drag.y; if (Math.hypot(x, y) < 18) return; dragDir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'r' : 'l') : y > 0 ? 'd' : 'u'; if (Math.hypot(x, y) > 54) { drag.x += x * 0.3; drag.y += y * 0.3; } });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) world.addEventListener(t, (e) => { if (drag && drag.id === e.pointerId) { drag = null; dragDir = null; } });
addEventListener('keydown', (e) => {
  if (scr === 'dive') { const k = KEYS[e.key]; if (k && !paused) { e.preventDefault(); if (!held.includes(k)) held.push(k); return; } if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); return paused ? A.resume() : A.pause(); } if (!paused && !e.repeat) { if (e.key === '1') A.item('0'); if (e.key === '2') A.item('1'); if (e.key === 'r' || e.key === 'R') A.guide(); if (e.key === ' ') { e.preventDefault(); A.surface(); } } }
  else if (e.key === 'Escape') { if (sheet) A.close(); else if (scr !== 'menu' && scr !== 'garage' && scr !== 'finale') A.back(); }
});
addEventListener('keyup', (e) => { const k = KEYS[e.key], i = held.indexOf(k); if (i >= 0) held.splice(i, 1); });
addEventListener('blur', clearInput); document.addEventListener('contextmenu', (e) => e.preventDefault());

// ---- intents ------------------------------------------------------------------------------------
const pauseGame = () => { if (scr === 'dive' && run && !paused) { paused = true; clearInput(); save(); open('pause'); } };
const A = {
  continue() { if (S.dive || S.scrapDive) return resumeSaved(); go('garage'); }, new() { st.has = true; if (!S.tutorial) S.tutorial = 1; save(); go('garage'); }, newask: () => open('newask'), settings: () => open('settings'), credits: () => open('credits'), close() { sheet = null; if (scr === 'dive' && paused) sheet = 'pause'; render(); }, veil() { if (sheet !== 'pause' && sheet !== 'perks') A.close(); },
  back() { go('garage'); }, port() { if (S.tutorial === 6) { S.tutorial = 7; save(); } go('garage'); }, again() { A.port(); if (E.startCheck(S).ok) open('prep'); }, mainmenu() { save(); menuDive = null; go('menu'); layout(); },
  maps: () => go('maps'), upgrade() { if (S.tutorial >= 6 && S.tutorial < 99) { S.tutorial = 99; save(); } go('upgrade'); }, shop: () => go('shop'), quests() { st.qmap = S.active; go('quests'); }, log: () => go('log'), yard: () => go('yard'), qmap(v) { st.qmap = v; render(); }, ltab(v) { st.ltab = v; render(); }, ore(v) { st.ore = st.ore === v ? null : v; render(); ui.querySelector('.body').scrollTop = 0; },
  fuel: () => open('fuel'), repair: () => open('repair'), prep: () => open('prep'), perks: () => open('perks'),
  ft(v) { st.fuelT = +v; render(); }, ftd(v) { const cap = E.tankCap(S, S.active), cur = S.ships[S.active].fuel; st.fuelT = Math.max(cur, Math.min(cap, st.fuelT + +v)); render(); }, buyfuel() { const r = act(() => E.buyFuel(S, S.active, st.fuelT)); if (r.ok) { if (S.tutorial === 1) S.tutorial = 2; sheet = null; save(); render(); } }, pt(v) { act(() => E.togglePerk(S, v)); },
  ht(v) { st.hpT = +v; render(); }, dorepair() { const r = act(() => E.repair(S, S.active, st.hpT - S.ships[S.active].hp)); if (r.ok) A.close(); }, patch() { if (act(() => E.freePatch(S, S.active)).ok) A.close(); }, perkrep() { if (act(() => E.perkRepair(S, S.active)).ok) A.close(); },
  up(v) { act(() => E.upgrade(S, S.active, v)); }, buy(v) { act(() => E.buyItem(S, S.active, v)); }, select(v) { act(() => E.selectShip(S, v)); }, buyship(v) { st.ship = v; open('buyship'); }, buyship2(v) { sheet = null; const r = act(() => E.buyShip(S, v)); if (r.ok) { go('garage'); toast(`${mapOf(v).ship} ${_('artık senin!', 'is yours!')}`); } },
  slot(v) { const [k, i] = v.split(','); st.slot = st.slot && st.slot.k === k && st.slot.i === +i ? null : { k, i: +i }; render(); }, equip(v) { const p = st.slot; if (!p) return; st.slot = null; act(() => E.equip(S, S.active, p.k, p.i, v || null)); }, perk(v) { const r = act(() => E.choosePerk(S, v)); if (r.ok && !S.pendingPerks) A.close(); },
  dive() { const r = E.startDive(S); if (!r.ok) return toast(REASON[r.reason]()); if (S.tutorial > 0 && S.tutorial < 6) S.tutorial = 3; save(); enterDive(S.dive, true); }, scrap() { const r = E.startScrap(S); if (!r.ok) { go('garage'); return; } save(); enterDive(S.scrapDive, true); },
  pause: pauseGame, resume() { paused = false; sheet = null; clearInput(); stepper.reset(); render(); hud(); }, exitmenu() { save(); run = null; rt = null; menuDive = null; paused = false; go('menu'); layout(); }, askabort() { st.askAbort = true; render(); }, noabort() { st.askAbort = false; render(); }, abort() { if (run.scrap) surfaceNow(run); else abortDive(run); paused = false; finish(); },
  surface() { if (run && surfaceNow(run)) finish(); }, guide() { guide = !guide; view.guide = guide; if (guide && !lastGuide) toast(_('Açık rota yok. Yukarı kazarak tünel aç', 'No open route. Dig upward to make one')); hud(); }, guideon() { guide = view.guide = true; dropAsk = 0; hud(); }, item(v) { const e2 = [], r = useItem(run, rt, +v, e2); if (r.ok) { view.onEvents(e2, LOOK); save(); buzz(30); if (run.status !== 'active') return finish(); } else if (r.reason !== 'none') toast(REASON[r.reason]()); hud(); }, drop() { if (dropAsk < 2) dropAsk = 2; else { const c = dropCheapest(run); dropAsk = 0; if (c) { save(); toast(`${c.o === 'scrap' ? _('Hurda', 'Scrap') : nm(oreOf(c.o))} ${_('bırakıldı', 'dropped')}`); } } hud(); },
  lang(v) { S.opts.lang = v; setLang(v); if (st.has) save(); render(); }, gfx(v) { S.opts.gfx = v; if (st.has) save(); layout(); render(); }, opt(v) { S.opts[v] = !S.opts[v]; view.shakeOn = S.opts.shake; if (st.has) save(); render(); }, full() { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch { /* unsupported */ } A.close(); },
  askwipe() { st.askWipe = true; render(); }, nowipe() { st.askWipe = false; render(); }, wipe(v) { const o = S.opts; store.wipe(); S = E.newProfile((Math.random() * 2 ** 31) | 0); S.opts = o; st.has = false; run = null; rt = null; menuDive = null; paused = false; if (v === 'play') return A.new(); go('menu'); layout(); }, tutor() { S.tutorial = S.ships[S.active].fuel > 1 ? 2 : 1; save(); go('garage'); layout(); }, skip() { S.tutorial = 99; save(); render(); }, finale() { S.finale = 2; save(); menuDive = null; go('garage'); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a === 'veil' && e.target !== b) return; const f = A[b.dataset.a]; if (f) f(b.dataset.v); });
document.addEventListener('input', (e) => { if (e.target.id === 'fr') { const cap = E.tankCap(S, S.active), cur = S.ships[S.active].fuel; st.fuelT = cur + ((cap - cur) * e.target.value) / 1000; live('fr'); } if (e.target.id === 'hr') { const mx = E.maxHp(S, S.active), h = S.ships[S.active].hp; st.hpT = h + ((mx - h) * e.target.value) / 1000; live('hr'); } });
/** Re-renders a sheet around a slider without replacing the slider that is being dragged. */
function live(id) { const old = sheetEl.querySelector('#' + id), tmp = document.createElement('div'); tmp.innerHTML = SHEETS[sheet](S, st); const a = [...sheetEl.querySelector('.p').children], b = [...tmp.querySelector('.p').children]; b.forEach((n, i) => { if (a[i] && !a[i].contains(old) && a[i].outerHTML !== n.outerHTML) a[i].replaceWith(n); }); }
function resumeSaved() { const d = S.dive || S.scrapDive; if (d.status !== 'active') { run = d; return finish(); } enterDive(d, false); }

// ---- tutorial -----------------------------------------------------------------------------------
function tutorTick() { const d = run, t = S.tutorial; if (d.scrap || t < 3) return; if (t === 3 && d.cargo.length >= 1) S.tutorial = 4; else if (t === 4 && d.cargo.length >= 4) S.tutorial = 5; if (S.tutorial !== t) { coach(); if (S.tutorial === 5) { guide = view.guide = true; } } }
function coach() {
  document.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl')); const t = S.tutorial; let m = '', hl = '';
  if (t > 0 && t < 99 && !(sheet && !['fuel', 'prep'].includes(sheet))) {
    if (t === 1 && scr === 'garage') { m = sheet === 'fuel' ? _('Hedefi sen seçersin. 25 L ilk dalışa yeter.', 'You choose the target. 25 L is enough for the first dive.') : _('Tank boş, evlat. Önce 25 litre yakıt alalım.', "Tank's empty, kid. Let's buy 25 liters first."); hl = sheet === 'fuel' ? '[data-a=buyfuel]' : '[data-a=fuel]'; }
    else if (t === 2 && scr === 'garage') { m = _('Güzel. Şimdi dalışa geç.', 'Good. Now go for a dive.'); hl = sheet === 'prep' ? '[data-a=dive]' : '[data-a=prep]'; }
    else if (scr === 'dive' && !paused) { if (t === 3) { m = _('Aşağı oku basılı tut, uç kendi kazar. İşaretli madenlere yönel.', 'Hold the down arrow and the drill digs by itself. Aim for the marked ore.'); hl = '.pad'; } else if (t === 4) { m = _('Maden kargoya girdi. Üstte kargo sayısını gör, birkaç tane daha topla.', 'Ore is in the cargo. See the count up top and collect a few more.'); hl = '#hca'; } else if (t === 5) { m = _('Yeşil oklar yüzeye götürür. Satış ancak güvenle çıkınca olur.', 'Green arrows lead to the surface. You only get paid once you surface.'); hl = '#gd'; } }
    else if (t >= 6 && scr === 'garage' && !sheet) { m = _('Kazandığınla ilk yükseltmeni al. Uç güçlenince her blok hızlanır.', 'Spend it on your first upgrade. A stronger drill speeds up every block.'); hl = '[data-a=upgrade]'; }
  }
  if (!m) { coachEl.innerHTML = ''; return; } if (scr === 'dive') { coachEl.style.top = 'auto'; coachEl.style.bottom = `calc(${innerHeight < 600 ? 180 : 202}px + var(--sab))`; } else { coachEl.style.top = `calc(${sheet ? 10 : 62}px + var(--sat))`; coachEl.style.bottom = 'auto'; }
  coachEl.innerHTML = `<div class="p"><canvas class="po" id="cpo" width="56" height="56"></canvas><div class="sm">${m}<br><button data-a="skip">${_('Eğitimi geç', 'Skip tutorial')}</button></div></div>`; const h = document.querySelector((sheet ? '#sheet ' : '#ui ') + hl); if (h) h.classList.add('hl');
}

// ---- main loop + lifecycle ----------------------------------------------------------------------
let last = 0, time = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.25, (now - last) / 1000 || 0); last = now; time += Math.min(dt, 0.1); if (document.hidden) return;
  if (scr === 'dive' && run) {
    if (!paused) { stepper.advance(dt, tick); saveT += dt; dirtyHud += dt; if (saveT > 4) { saveT = 0; save(); } }
    view.guide = guide; view.draw(paused ? 1 : stepper.alpha, Math.min(dt, 0.05), { guide: lastGuide, marks: run.first && run.mapId === 'reef' && S.tutorial < 99 ? marks() : null }); if (dirtyHud > 0.08) { dirtyHud = 0; hud(); } if (run && run.status !== 'active') finish();
  } else if ((scr === 'menu' || scr === 'finale') && menuDive) { menuDive.tick++; view.guide = false; view.draw(1, Math.min(dt, 0.05)); }
  const b = $('#bay'); if (b) drawBay(b, S.active, S.ships[S.active].lv, time, S.ships[S.active].hp / E.maxHp(S, S.active)); const cp = $('#cpo'); if (cp) cp.getContext('2d').drawImage(portrait('seller', Math.floor(time * 6) % 2 && time % 5 < 3 ? 1 : time % 3.7 < 0.14 ? 2 : 0), 0, 0);
}
let markC = null; function marks() { if (markC && markC.d === run && markC.n === run.dug.length) return markC.l; const l = [], g = rt.g; for (let y = 1; y < 9; y++) for (let x = 0; x < g.w; x++) if (isOre(g.t[y * g.w + x])) l.push([x, y, Math.abs(x - run.x) + Math.abs(y - run.y)]); l.sort((a, b) => a[2] - b[2]); markC = { d: run, n: run.dug.length, l: l.slice(0, 5) }; return markC.l; }
document.addEventListener('visibilitychange', () => { clearInput(); if (document.hidden) { if (scr === 'dive' && run) pauseGame(); else if (st.has) save(); } else { stepper.reset(); last = performance.now(); } });
addEventListener('pagehide', () => { if (st.has) save(); }); let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (getComputedStyle($('#rotate')).display !== 'none') pauseGame(); layout(); if (scr !== 'dive') { sizeBay(); } }); });
layout(); render(); requestAnimationFrame(frame);
if (globalThis.__AF_DEV__) globalThis.__af = { get S() { return S; }, set S(v) { S = v; }, get run() { return run; }, get rt() { return rt; }, get scr() { return scr; }, get paused() { return paused; }, A, E, view, go, open, render, save, store, hud, step, DT, fmt, pct, held };
