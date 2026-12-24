// Application shell: clock, input, saving, dialogs, notices. The only way it changes the game is through cmd().
import { newGame, tick, cmd } from '../core/sim.js';
import { Scene } from '../art/scene.js';
import { Store } from '../save/store.js';
import { LANG, siteById, regById, regionOrigin, RW, RH } from '../data/registries.js';
import { patch, flat, h } from './dom.js';
import { _, news, err, money } from './i18n.js';
import { TUTORIAL } from '../modes/tutorial.js';
export const RATE = 12, SPEEDS = [0.25, 1, 2, 4];
export const A = {
  S: null, scene: null, store: null, screen: 'boot', boot: 0, sp: 1, sp0: 1, hold: {}, acc: 0, al: 1, lag: 0, stack: [], modal: null, toasts: [], sel: null, follow: null, tool: null, overlay: null, slot: 0, sv: { st: 'none' }, w: 0, hh: 0, dirty: true, focusEl: null, t: 0, playT: 0, saveT: 0, commit: 0, pop: null, goals: true, dragged: false,
  prof: { lang: null, q: null, reduced: false, ach: {}, med: {}, last: 0, tutDone: 0 }, defs: {}, view: null, draw: null, fps: [], simMs: [], frMs: [],
};
export const def = (name, d) => { A.defs[name] = d; };
const now = () => performance.now();
// ---------- layout facts used by several modules
export const layout = () => { const w = A.w, hh = A.hh; return { compact: w < 800 || hh < 380, tall: hh >= 560, big: w >= 1000 && hh >= 600, panelW: Math.round(Math.min(460, Math.max(256, w * (w < 800 ? 0.42 : w < 1100 ? 0.4 : 0.34)))) }; };
export const redraw = () => { A.dirty = true; };
export function top() { return A.stack[A.stack.length - 1] || null; }
export function open(name, arg, o = {}) { const cur = top(); if (o.root) { A.stack = []; if (A.tool && !o.tool) A.tool = null; } else if (cur && cur.name === name) A.stack.pop(); A.stack.push({ name, arg, st: {} }); if (A.stack.length > 8) A.stack.shift(); A.pop = null; syncSel(); redraw(); }
export function close() { const L = A.stack; A.stack = []; for (const p of L) if (A.defs[p.name].onClose) A.defs[p.name].onClose(p); A.sel = null; redraw(); }
export function back() { const p = A.stack.pop(); if (p && A.defs[p.name].onClose) A.defs[p.name].onClose(p); syncSel(); redraw(); return !!p; }
function syncSel() { const p = top(); A.sel = p && ['train', 'station', 'city', 'fac', 'route', 'edge', 'node'].includes(p.name) ? { k: p.name, id: p.arg } : null; }
// ---------- notices
const LIFE = 8000; let tid = 0;
export function toast(s, o = {}) { const key = o.key || s, old = A.toasts.find(q => q.key === key); if (old) { old.n = old.s === s ? old.n + 1 : 1; old.d = o.d; old.at = o.at; old.s = s; old.left = LIFE; redraw(); return; } A.toasts.push({ id: ++tid, key, s, d: o.d, i: o.i || 'info', ev: o.ev, c: o.c || 'info', at: o.at, n: 1, left: o.ms || LIFE }); while (A.toasts.length > 2) { const k = A.toasts.findIndex(q => q.c !== 'bad'); A.toasts.splice(k < 0 || k === A.toasts.length - 1 ? 0 : k, 1); } redraw(); }
export const fail = r => toast(err(r, A.S), { c: 'bad', i: 'warn', key: 'err' });
export function run(name, a, quiet) { const r = cmd(A.S, name, a); if (!r.ok) { if (!quiet) fail(r); } else { A.commit = A.commit || now(); } redraw(); return r; }
// ---------- modal dialogs pause the simulation; the chosen speed is kept and comes back on its own
export function modal(m) { A.focusEl = document.activeElement; A.modal = m; A.hold.modal = true; A.pop = null; redraw(); render(); setTimeout(() => { const e = document.querySelector('.modal [data-first]') || document.querySelector('.modal button'); if (e) e.focus(); }, 0); }
export function unmodal() { const m = A.modal; A.modal = null; delete A.hold.modal; redraw(); if (A.focusEl && A.focusEl.isConnected) A.focusEl.focus(); return m; }
export function confirm(o) { return new Promise(ok => modal({ ...o, x: () => { unmodal(); ok(false); }, act: [{ s: o.no || _('Vazgeç', 'Cancel'), f: () => { unmodal(); ok(false); } }, { s: o.yes, c: o.danger ? 'danger' : 'go', f: () => { unmodal(); ok(true); } }] })); }
export const info = o => modal({ ...o, x: () => unmodal(), act: [{ s: o.yes || _('Tamam', 'OK'), c: 'go', f: () => unmodal() }] });
// ---------- time
export const paused = () => !A.sp || Object.keys(A.hold).length > 0;
export function setSpeed(v) { if (v) A.sp0 = v; A.sp = v; A.pop = null; redraw(); }
export const togglePause = () => setSpeed(A.sp ? 0 : A.sp0 || 1);
// ---------- camera
export function shiftFor(z) { const p = top(); if (!p || (A.defs[p.name] || {}).full || A.screen !== 'game') return 0; const s = A.scene; return layout().panelW / 2 / (z * s.sb / s.dpr / 2) / 2; }
export function goto(x, y, z) { const s = A.scene, zz = s.snap(z || Math.max(32, s.zt || s.cam.z)), d = shiftFor(zz); A.follow = null; s.focus(x + d, y - d, zz); }
export function show(at) { // jump to anything a notice or list refers to
  if (!at) return; const S = A.S; if (at.k === 'train') { if (S.trains[at.id]) select(at, true); } else if (at.k === 'node') { if (S.nodes[at.id]) select(at, true); } else if (at.k === 'reg') { const r = regById[at.id], o = regionOrigin(r); goto(o[0] + RW / 2, o[1] + RH / 2, 16); } else if (at.k === 'route') { if (S.routes[at.id]) { open('route', at.id); frameRoute(S.routes[at.id]); } } else if (siteById[at.id]) select(at, true);
}
export const frameRoute = r => frame2(r.stops.map(n => A.S.nodes[n]).filter(Boolean), layout().panelW);
export function frame2(P, side, low = 0) { if (!P.length) return; const a = P.map(p => p.x - p.y), b = P.map(p => p.x + p.y), w = Math.max(...a) - Math.min(...a) + 6, hh = Math.max(...b) - Math.min(...b) + 6, s = A.scene, W = (A.w - side - 90) * s.dpr / s.sb, H = (A.hh - 90 - low) * s.dpr / s.sb, z = Math.min(W * 2 / w, H * 4 / hh); const L = s.levels().filter(q => q <= z); goto((Math.max(...a) + Math.min(...a) + Math.max(...b) + Math.min(...b)) / 4, (Math.max(...b) + Math.min(...b) - Math.max(...a) - Math.min(...a)) / 4, L.length ? L[L.length - 1] : 8); }
export function select(at, jump) {
  const S = A.S; if (at.k === 'train') { open('train', at.id); if (jump) { const t = S.trains[at.id], p = A.scene.trainPos(at.id, 1) || S.nodes[t.at]; if (p) goto(p.x, p.y, 64); } return; }
  if (at.k === 'node') { const n = S.nodes[at.id]; open(n.t === 'st' ? 'station' : 'node', at.id); if (jump) goto(n.x, n.y, 64); return; } if (at.k === 'edge') { open('edge', at.id); return; } if (at.k === 'city' || at.k === 'fac') { open(at.k, at.id); if (jump) { const s = siteById[at.id]; goto(s.x, s.y, 32); } }
}
// ---------- sessions
export function resetView() { A.stack = []; A.tool = null; A.sel = null; A.follow = null; A.overlay = null; A.modal = null; A.hold = {}; A.toasts = []; A.acc = 0; A.al = 1; A.pop = null; }
export function start(S, slot, cam) {
  resetView(); A.S = S; A.slot = slot; S.prof = { med: A.prof.med }; A.screen = 'game'; A.lastNews = S.news[S.news.length - 1] || null; A.playT = A.saveT = 0; A.commit = 0; A.sp = 0; A.sp0 = 1; A.scene.setState(S); const o = regionOrigin(regById[S.start]); if (cam) { A.scene.cam = { ...cam }; A.scene.zt = cam.z = A.scene.snap(cam.z); } else { const f = S.scn ? S.nodes : null, n = f && Object.values(f)[0]; A.scene.focus(n ? n.x : o[0] + 28, n ? n.y : o[1] + 26, 32, true); }
  A.scene.warm();
  A.sv = { st: 'none' }; A.shown = null; A.unread = 0; A.tutI = undefined; let add = 0; for (const id in S.ach) if (!A.prof.ach[id]) { A.prof.ach[id] = Date.now(); add = 1; } if (add) saveProfile(); redraw();
}
export async function saveNow(manual) {
  if (!A.S || A.screen !== 'game' || !A.slot) return false; const S = A.S, r = await A.store.save(A.slot, S, metaOf()); if (r.err === 'busy') { await new Promise(ok => setTimeout(ok, 150)); return A.S === S ? saveNow(manual) : false; }
  if (r.ok) { A.sv = { st: 'ok', at: r.savedAt, kind: r.kind }; A.commit = 0; A.saveT = 0; if (manual) toast(_('Kaydedildi ve doğrulandı', 'Saved and verified'), { c: 'good', i: 'save', key: 'save' }); } else { A.sv = { st: 'fail', err: r.err, at: A.sv.at }; if (manual) toast(saveErr(), { c: 'bad', i: 'warn', key: 'save' }); } redraw(); return r.ok;
}
export const saveErr = () => (A.sv.err === 'quota' ? _('Kayıt yapılamadı: cihazda boş alan yok.', 'Not saved: the device has no free space.') : A.sv.err === 'off' ? _('Kayıt yapılamıyor: tarayıcı depolaması kapalı.', 'Cannot save: browser storage is turned off.') : A.sv.err === 'future' ? _('Bu yuvada daha yeni sürümden bir kayıt var; üzerine yazılmadı.', 'This slot holds a save from a newer version; it was not overwritten.') : _('Kayıt yapılamadı.', 'Saving failed.'));
export function metaOf() { const S = A.S, c = S.cos.me; return { name: c.name, crest: c.crest, c1: c.c1, c2: c.c2, tick: S.tick, cash: c.cash, lic: c.lic, scn: S.scn ? S.scn.id : null, start: S.start, trains: S.tl.filter(t => t.co === 'me').length, cam: { ...A.scene.cam, z: A.scene.zt || A.scene.cam.z } }; }
export async function saveProfile() { const ok = await A.store.saveProfile(A.prof); if (!ok) A.profFail = true; return ok; }
export async function toMenu(save) { if (save && A.screen === 'game') { const ok = await saveNow(false); if (!ok) { const go = await confirm({ title: _('Kayıt yapılamadı', 'Not saved'), body: () => [h('p', {}, saveErr()), h('p', {}, _('Yine de çıkarsanız son kayıttan sonraki ilerleme kaybolur.', 'If you leave now, progress since the last save is lost.'))], yes: _('Kaydetmeden çık', 'Leave without saving'), danger: true }); if (!go) return; } } resetView(); A.slot = 0; A.screen = 'menu'; await refreshSlots(); if (A.demo) { A.S = A.demo; A.scene.setState(A.demo); A.demoCam(); } A.sp = 0.25; redraw(); }
export async function refreshSlots() { A.slots = []; for (const n of [1, 2, 3]) A.slots.push(await A.store.info(n)); redraw(); }
export async function loadSlot(n) {
  const r = await A.store.load(n); if (!r.ok) { info({ title: _('Kayıt açılamadı', 'Could not open the save'), body: () => h('p', {}, r.err === 'future' ? _('Bu kayıt oyunun daha yeni bir sürümüyle yapılmış. Kayda dokunulmadı.', 'This save was made with a newer version of the game. It has not been touched.') : _('Kaydın iki kopyası da hasarlı. Dosyaya dokunulmadı.', 'Both copies of this save are damaged. Nothing was changed.')) }); return false; }
  const inf = await A.store.info(n); start(r.S, n, inf.meta && inf.meta.cam); A.sv = { st: 'ok', at: r.savedAt, kind: A.store.kind }; A.prof.last = n; saveProfile();
  if (r.recovered) info({ title: _('Önceki kayıt geri yüklendi', 'Restored the previous save'), body: () => h('p', {}, _('En son kayıt hasarlıydı. Bir önceki sağlam kopya açıldı; arada geçen kısa süre eksik olabilir.', 'The latest save was damaged. The previous intact copy was opened, so a short stretch of play may be missing.')) });
  else if (r.migrated) info({ title: _('Kayıt güncellendi', 'Save updated'), body: () => h('p', {}, _('Eski sürüm kaydı yeni biçime çevrildi. Özgün hali ayrıca saklandı.', 'The save from an older version was converted. The original was kept as well.')) }); return true;
}
// ---------- frame loop
const HOT = { breakdown: 1, grounded: 1, noDepot: 1, event: 1, rescue: 1, dealEnd: 1, conDone: 1, conFail: 1, license: 1, ach: 1, medal: 1, cityStage: 1, jobDone: 1 };
function readNews() { const S = A.S, L = S.news, last = A.lastNews; if (!L.length || L[L.length - 1] === last) return; let i = L.length; while (i > 0 && L[i - 1] !== last) i--; for (const n of L.slice(i)) { A.unread = (A.unread || 0) + 1; if (n.k === 'ach') { if (!A.prof.ach[n.a.ach]) { A.prof.ach[n.a.ach] = Date.now(); saveProfile(); } } if (!HOT[n.k] || (n.co && n.co !== 'me')) continue; const v = news(S, n); toast(v.s, { ...v, key: n.k + (n.a.train || n.a.ach || n.a.con || n.a.site || n.a.ev || '') }); } A.lastNews = L[L.length - 1]; redraw(); }
function dialogs() {
  const S = A.S; if (A.modal) return; if (S.over && A.shown !== S.over) { A.shown = S.over; if (S.scn && S.scn.res && S.scn.res.medal > (A.prof.med[S.scn.id] || 0)) { A.prof.med[S.scn.id] = S.scn.res.medal; saveProfile(); } saveNow(false); A.defs.result.show(); return; } if (S.ask === 'rescue' && !A.asked) { A.asked = true; A.defs.rescue.show(); } if (!S.ask) A.asked = false; if (S.askDeal && A.dealShown !== S.askDeal + S.tick) { A.dealShown = S.askDeal + S.tick; A.defs.deal.show(); }
}
let last = 0, uiT = 0, stall = 0; export function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(0.25, Math.max(0, (ts - last) / 1000)); last = ts; const S = A.S, t0 = now(); if (!S || !A.scene.cv.width) { if (A.dirty) render(); return; } const run1 = !paused() && !S.over;
  if (run1) { A.acc += dt * RATE * A.sp; let n = 0; while (A.acc >= 1 && (n === 0 || now() - t0 < 11)) { A.scene.tickStart(); tick(S); A.acc -= 1; n++; if (S.over) break; } if (A.acc > 1) { stall += dt; A.acc = Math.min(A.acc, 1.9); } else stall = Math.max(0, stall - dt * 2); const lag = stall > 0.6; if (lag !== A.lag) { A.lag = lag; redraw(); } A.al = Math.min(1, A.acc); if (n) A.simMs.push((now() - t0) / n); }
  if (A.screen === 'game') {
    readNews(); dialogs(); if (run1) { A.playT += dt; A.saveT += dt; } if (!A.saving && (A.saveT > 60 || (A.commit && now() - A.commit > 6000)) && !A.store.busy) { A.saveT = 0; A.commit = 0; saveNow(false); }
    if (!A.modal && A.toasts.length) { const k = A.toasts.length; for (const q of A.toasts) q.left -= dt * 1000; A.toasts = A.toasts.filter(q => q.left > 0); if (A.toasts.length !== k) redraw(); }
  } else if (A.demoTick) A.demoTick(dt);
  if (A.scene.cv.offsetParent !== null || A.screen !== 'boot') { const f = A.follow && S.trains[A.follow] ? A.follow : null, p = top(), hide = p && A.defs[p.name].full; if (!hide || A.t % 8 === 0) { const t1 = now(); A.scene.frame(dt, A.al, { follow: f, shift: f ? shiftFor(A.scene.cam.z) : 0, overlay: null, draw: A.screen === 'game' ? A.draw : null }); A.frMs.push(now() - t1); } }
  A.fps.push(dt * 1000); for (const k of ['fps', 'simMs', 'frMs']) if (A[k].length > 1200) A[k].splice(0, 600); A.t++; uiT += dt; if (A.dirty || (uiT > 0.25 && (run1 || A.screen !== 'game'))) { uiT = 0; render(); }
}
export function render() { A.dirty = false; patch(document.getElementById('ui'), flat(A.view())); if (A.after) A.after(); }
// ---------- pointer input on the map
export function bindInput(cv) {
  const P = new Map(); let st = null, moved = 0; const pos = e => [e.clientX, e.clientY], live = () => A.screen === 'game' && !A.modal && !A.hold.portrait;
  const two = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  cv.addEventListener('pointerdown', e => { if (!live()) return; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); if (A.pop) { A.pop = null; redraw(); } try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointers */ } P.set(e.pointerId, pos(e)); if (P.size === 1) { st = { p: pos(e), tap: true, b: e.button }; moved = 0; } else if (P.size === 2) { st.tap = false; const q = two(); st.d0 = q.d; st.z0 = A.scene.cam.z; st.c = [q.x, q.y]; A.scene.pinch = true; A.scene.fly = null; } });
  cv.addEventListener('pointermove', e => { const s = A.scene; if (!P.has(e.pointerId)) { if (e.pointerType === 'mouse' && live()) { A.hover = pos(e); if (A.tool && A.tool.move) A.tool.move(e.clientX, e.clientY); } return; } const a = P.get(e.pointerId), b = pos(e); P.set(e.pointerId, b); if (!st) return; if (P.size >= 2) { const q = two(); s.pan(q.x - st.c[0], q.y - st.c[1]); st.c = [q.x, q.y]; s.zoomAt(st.z0 * q.d / st.d0, q.x, q.y); s.zt = s.cam.z; A.follow = null; return; } moved = Math.max(moved, Math.hypot(b[0] - st.p[0], b[1] - st.p[1])); if (moved > (e.pointerType === 'mouse' ? 4 : 9)) { if (st.tap) { st.tap = false; A.follow = null; redraw(); } s.pan(b[0] - a[0], b[1] - a[1]); } });
  const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); const s = A.scene; if (P.size === 1) { s.pinch = false; s.zt = s.snap(s.cam.z); s.za = [st.c[0], st.c[1]]; st.tap = false; return; } if (P.size === 0) { s.pinch = false; if (st && st.tap && e.type === 'pointerup' && live()) tap(e.clientX, e.clientY, st.b); st = null; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); if (!live()) return; const s = A.scene, t = now(); if (t - (A.whT || 0) < 90) return; A.whT = t; s.zt = s.zoomStep(e.deltaY < 0 ? 1 : -1); s.za = [e.clientX, e.clientY]; }, { passive: false });
}
export function zoom(d) { const s = A.scene; s.zt = s.zoomStep(d); s.za = [(A.w - (top() && !A.defs[top().name].full ? layout().panelW : 0)) / 2, A.hh / 2]; redraw(); }
function tap(x, y, b) { if (A.tool) { if (b === 2) { A.tool.cancel(); return; } A.tool.tap(x, y, A.scene.pick(x, y, A.al)); redraw(); return; } const p = top(); const q = A.scene.pick(x, y, A.al); if (p && A.defs[p.name].mapTap && A.defs[p.name].mapTap(q, p)) { redraw(); return; } if (q.k === 'ground') { if (p) close(); return; } select(q); if (p) A.stack = [top()]; }
export function onKey(e) {
  const el = document.activeElement, typing = el && /INPUT|TEXTAREA|SELECT/.test(el.tagName) && el.type !== 'range' && el.type !== 'checkbox'; if (e.key === 'Escape') { e.preventDefault(); if (typing) el.blur(); if (A.modal) { if (A.modal.x) A.modal.x(); } else if (A.pop) { A.pop = null; } else if (A.tool) A.tool.cancel(); else if (!back() && A.screen === 'game') togglePause(); redraw(); return; }
  if (A.modal && e.key === 'Tab') { const L = [...document.querySelectorAll('.modal button,.modal input,.modal select')].filter(q => !q.disabled); if (L.length) { const i = L.indexOf(el); if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } } return; }
  if (typing || A.modal || A.screen !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (e.key === ' ') { e.preventDefault(); if (el && el !== document.body) el.blur(); togglePause(); } else if (k === '1') setSpeed(1); else if (k === '2') setSpeed(2); else if (k === '3') setSpeed(4); else if (k === '0') setSpeed(0.25); else if (k === 'b') open('build', null, { root: 1 }); else if (k === 'r') open('routes', null, { root: 1 }); else if (k === 'v') open('fleet', null, { root: 1 }); else if (k === 'f') { const t = A.sel && A.sel.k === 'train' ? A.sel.id : (A.S.tl.find(q => q.co === 'me' && q.segs.length) || {}).id; if (t) { A.follow = A.follow === t ? null : t; if (A.follow) { if (!A.sel) open('train', t); A.scene.zt = Math.max(64, A.scene.zt || 0); A.scene.za = null; } } } else if (k === '+' || k === '=') zoom(1); else if (k === '-') zoom(-1); else if (e.key.startsWith('Arrow')) { const d = 70; A.scene.pan(e.key === 'ArrowLeft' ? d : e.key === 'ArrowRight' ? -d : 0, e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0); A.follow = null; } redraw();
}
export function resize() { const vv = window.visualViewport, w = Math.round(vv && vv.scale === 1 ? vv.width : innerWidth), hh = Math.round(vv && vv.scale === 1 && vv.height > innerHeight * 0.6 ? vv.height : innerHeight); A.w = w; A.hh = hh; const d = Math.min(A.scene.q === 'low' ? 1 : 2, window.devicePixelRatio || 1); A.scene.resize(w, hh, d); if (hh > w) A.hold.portrait = true; else delete A.hold.portrait; document.body.classList.toggle('compact', layout().compact); document.body.classList.toggle('big', layout().big); redraw(); }
export function applySettings() { LANG.cur = A.prof.lang || (/^tr/i.test(navigator.language || '') ? 'tr' : 'en'); document.documentElement.lang = LANG.cur; const q = A.prof.q || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && /Mobi|Android/i.test(navigator.userAgent) ? 'med' : 'high'); A.scene.q = q; const r = A.prof.reduced || (A.prof.reduced === null && matchMedia('(prefers-reduced-motion: reduce)').matches); A.scene.reduced = !!r; document.body.classList.toggle('reduced', !!r); resize(); }
export async function init(root) {
  root.innerHTML = '<canvas id="world"></canvas><div id="ui"></div>'; const cv = document.getElementById('world'); A.scene = new Scene(cv); A.store = await new Store().open(); const p = await A.store.profile(); if (p) Object.assign(A.prof, p); else if (matchMedia('(prefers-reduced-motion: reduce)').matches) A.prof.reduced = true; applySettings(); bindInput(cv); addEventListener('keydown', onKey); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 120)); if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  const hide = () => { A.hold.hidden = true; if (A.S && A.screen === 'game' && A.slot && !A.S.over) { if (A.store.kind !== 'none') { A.store.saveSync(A.slot, A.S, metaOf()); saveNow(false); } } }; document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); else { delete A.hold.hidden; last = now(); redraw(); } }); addEventListener('pagehide', hide); addEventListener('pageshow', () => { if (!document.hidden) delete A.hold.hidden; });
  requestAnimationFrame(frame);
}
export { newGame, TUTORIAL, money, cmd, tick };
