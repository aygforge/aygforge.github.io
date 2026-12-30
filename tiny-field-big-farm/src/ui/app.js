import '../platform/compat.js';
import * as device from '../platform/device.js';
import './fonts.css';
import './style.css';
import { dispatch } from '../core/actions.js';
import { FixedClock } from '../core/clock.js';
import { createState } from '../core/state.js';
import { cleanSettings } from '../core/saveSchema.js';
import { isReady } from '../core/state.js';
import { PLOTS } from '../data/plots.js';
import { cellCenter } from '../render/gridGeometry.js';
import { FieldView } from '../render/field.js';
import { groundOf } from '../render/effects.js';
import { Audio } from '../platform/audio.js';
import { createBrowserStore } from '../platform/browserSave.js';
import { createElectronStore } from '../platform/electronBridge.js';
import { SaveManager } from '../platform/saveManager.js';
import { detectLanguage, fullNumber, getLanguage, setLanguage, shortNumber, t } from '../i18n/index.js';
import { iconElement } from '../render/assetCache.js';
import { announce, describeCell, prefersReducedMotion } from './accessibility.js';
import { $, h, setText } from './dom.js';
import { FieldInput } from './input.js';
import { Panels } from './panels.js';
import { Dialogs } from './settings.js';
import { Tutorial } from './tutorial.js';

const saves = new SaveManager(createElectronStore() ?? createBrowserStore());
const loaded = saves.load();
let state = loaded.save?.state ?? createState();
let settings = loaded.save?.settings ?? cleanSettings(null);
const newProfile = () => `farm-${Date.now().toString(36)}`;
saves.begin(loaded.save ?? { profileId: newProfile(), createdAt: Date.now() });

const canvas = $('field'), field = new FieldView(canvas), audio = new Audio(), clock = new FixedClock();
let tutorial = new Tutorial(), playedMs = 0, lastFrame = null, saveWarned = false, unripeSince = 0;
const reducedMotion = () => settings.reducedMotion ?? prefersReducedMotion();
const running = () => !dialogs.open && !document.hidden;

function toast(text, kind = '', icon = null, title = null) {
  const e = h('div', { className: `toast ${kind}` }, icon && iconElement(icon, 34), h('div', {}, title && h('small', {}, title), h('span', {}, text)));
  const box = dialogs.open ? dialogs.el.querySelector('.sheet') : $('toasts'); if (box !== $('toasts')) { box.querySelector('.toast')?.remove(); box.append(e); } else { while (box.childElementCount > 2) box.firstChild.remove(); box.append(e); }
  setTimeout(() => e.classList.add('out'), 3300); setTimeout(() => e.remove(), 3700);
}
function save(manual = false) {
  const ok = saves.save(state, settings);
  if (!ok && (!saveWarned || manual)) { saveWarned = true; toast(t('error.saveFailed'), 'bad'); } else if (ok) { saveWarned = false; if (manual) toast(t('toast.saved')); }
  return ok;
}

const dialogs = new Dialogs({
  state: () => state, get settings() { return settings; }, reducedMotion, toast, click: () => audio.click(),
  onOpen() { input.cancel(); clock.reset(); document.body.classList.add('modal'); save(); },
  onClose() { clock.reset(); document.body.classList.remove('modal'); },
  setSetting(k, v) { settings = cleanSettings({ ...settings, [k]: v }); applySettings(k); save(); if (['language', 'reducedMotion', 'muted', 'uiScale'].includes(k)) dialogs.rerender(); if (k === 'sfxVolume' || k === 'masterVolume') audio.click(); },
  exportText: () => saves.text(state, settings), saveNow: () => save(true), canRestore: () => saves.previous() !== null,
  importSave(s) { if (!keepOld()) return; adopt(s); toast(t('toast.imported')); },
  resetFarm() { if (!keepOld()) return; adopt({ state: createState(), settings, profileId: newProfile(), createdAt: Date.now() }); toast(t('toast.newFarm')); },
  restoreFarm() { const old = saves.previous(); if (!old || !keepOld()) return; adopt(old); toast(t('toast.restored')); },
  async toggleFullscreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { toast(t('error.fullscreen'), 'bad'); } },
});
/** No destructive step without a verified copy of the current farm. */
function keepOld() { if (saves.keepPrevious(state, settings)) return true; toast(t('error.saveFailed'), 'bad'); return false; }
function adopt(s) {
  state = s.state; settings = cleanSettings({ ...s.settings, language: getLanguage() }); saves.begin(s); tutorial = new Tutorial(); playedMs = 0; field.fx.clear(); field.pops.clear(); field.ripeAt.clear(); field.workers.list.length = 0; input.focus = { plot: 0, col: 0, row: 0 };
  dialogs.close(); applySettings(); save();
}
const panels = new Panels({ buy, settings: () => dialogs.show('settings'), pause: () => dialogs.show('pause'), achievements: () => dialogs.show('achievements') });
const input = new FieldInput(canvas, field.camera, { active: running, openPlots: () => state.unlockedPlotCount, onPress() { audio.unlock(); }, onFocusCell: (f) => announce(describeCell(state, f)) });

function buy(id) {
  audio.unlock(); if (!running()) return;
  if (id === 'plot' && state.unlockedPlotCount >= PLOTS.length) return;
  const r = dispatch(state, id === 'plot' ? { type: 'buyPlot' } : { type: 'buyUpgrade', id });
  if (!r.ok) { audio.deny(); panels.shake(id); return; }
  handle(r.events); panels.celebrate(id); save();
}
function handle(events) {
  let ownHarvest = 0;
  for (const e of events) {
    switch (e.type) {
      case 'harvest': { const p = input.keyboard ? cellCenter(input.focus.plot, input.focus.row * PLOTS[input.focus.plot].cols + input.focus.col) : input.pointer; field.fx.harvest(e.cells, e.total, state.ranks.tool, { x: p.x, y: p.y }, (x, y) => field.camera.toScreen(x, y)); ownHarvest += e.cells.length; saves.dirty = true; if (reducedMotion()) panels.bump(); break; }
      case 'helperHarvest': field.workers.worked(e); field.fx.helper(e.plot, e.cell); audio.helper(); saves.dirty = true; break;
      case 'ripened': field.onRipe(e.cells); break;
      case 'plotOpened': { const name = t(`plot.${PLOTS[e.plot].id}`); panels.update(state); layout(true); field.popPlot(e.plot); field.fx.openPlot(e.plot); audio.open(); banner(t('banner.plot', { name }), t('banner.plotSub')); break; }
      case 'upgraded': audio.buy(e.rank); if (e.id === 'tool') audio.tool(); announce(panels.cards[e.id].root.getAttribute('aria-label')); break;
      case 'achievement': toast(t(`ach.${e.id}`), 'award', 'trophy', t('toast.achievement')); audio.achievement(); saves.dirty = true; break;
      case 'grandHarvest': save(); audio.finale(); field.fx.confetti(innerWidth, innerHeight); setTimeout(() => { if (!dialogs.open) { dialogs.show('finale'); } }, reducedMotion() ? 200 : 1500); break;
    }
  }
  if (ownHarvest) audio.harvest(ownHarvest, state.ranks.tool);
}
let bannerTimer = 0;
function banner(a, b) { const e = $('banner'); e.replaceChildren(h('strong', {}, a), h('span', {}, b)); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => e.classList.remove('on'), 2800); }

function applySettings(only) {
  setLanguage(settings.language ?? detectLanguage(navigator.languages)); document.documentElement.lang = getLanguage(); canvas.setAttribute('aria-label', t('field.label'));
  audio.configure(settings); field.reduced = reducedMotion(); field.fx.low = reducedMotion(); document.body.classList.toggle('calm', reducedMotion()); panels.relabel(); panels.update(state);
  if (!only || only === 'uiScale' || only === 'language') layout(false);
}
/** Rem size follows the window; camera uses exactly the area header and panel leave free. */
function layout(glide) {
  const w = innerWidth, ht = innerHeight; if (!w || !ht) return; field.drawnModal = false;
  const tall = w / ht < 0.9; document.body.classList.toggle('tall', tall);
  const base = Math.min(24, Math.max(ht < 480 ? 11.5 : 13.6, 16 * Math.min(w / 1600, ht / 900))) * (settings.uiScale / 100); document.documentElement.style.fontSize = `${base.toFixed(2)}px`;
  const panel = $('panel'); panel.classList.remove('tight'); if (!tall && panel.scrollHeight > panel.clientHeight + 1) panel.classList.add('tight'); // keep all five cards on screen
  const p = panel.getBoundingClientRect(), hud = $('hud').getBoundingClientRect(), free = tall ? { x: 4, y: hud.bottom, w: w - 8, h: p.top - hud.bottom - 4 } : { x: 6, y: hud.bottom - 6, w: p.left - 12, h: ht - hud.bottom };
  field.layout(w, ht, free, devicePixelRatio, state.unlockedPlotCount, performance.now(), glide);
  document.documentElement.style.setProperty('--farmW', `${tall ? w : p.left}px`); document.documentElement.style.setProperty('--dock', `${tall ? ht - p.top : 0}px`);
  const b = $('basket').getBoundingClientRect(); field.basket = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
}
function cropTip(now) {
  const el = $('cropTip'), p = input.pointer, c = p.inside && !p.held && !input.keyboard ? input.center() : null, next = PLOTS[state.unlockedPlotCount]; let text = null;
  if (c) { if (!isReady(state.plots[c.plot].cells[c.row * PLOTS[c.plot].cols + c.col])) { unripeSince ||= now; if (now - unripeSince > 260) text = t('field.growingTip'); } else unripeSince = 0; }
  else { unripeSince = 0; if (p.inside && !p.held && next && p.x > next.x && p.x < next.x + next.w && p.y > next.y - 10 && p.y < next.y + next.h + 50) text = `${t(`plot.${next.id}`)}: ${t('coins.exact', { n: fullNumber(next.price) })}`; }
  el.classList.toggle('on', !!text); if (text) { setText(el, text); el.style.transform = `translate(${Math.round(Math.min(p.sx + 22, innerWidth - 220))}px,${Math.round(Math.max(4, p.sy - 54))}px)`; }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = lastFrame === null ? 0 : Math.min(0.1, (now - lastFrame) / 1000); lastFrame = now;
  const live = running();
  if (live) {
    input.refresh();
    for (let n = clock.advance(now); n > 0; n--) handle(dispatch(state, { type: 'tick', centers: input.sweep.drain(state.unlockedPlotCount) }).events);
    playedMs += dt * 1000;
  }
  if (saves.due()) save();
  panels.update(state);
  const hint = tutorial.hint(state, playedMs), el = $('hint'); el.classList.toggle('on', !!hint && live); if (hint) setText(el, t(hint)); panels.nudge('tool', hint === 'hint.buyTool');
  if (dialogs.open && field.drawnModal) return; // the still farm behind a dialog needs no redraw
  field.drawnModal = dialogs.open;
  const p = input.pointer; cropTip(now);
  field.draw(state, { dt: live ? dt : 0, now, alpha: live ? clock.alpha : 0, format: shortNumber, demo: hint === 'hint.sweep' && !input.held, focusCell: input.keyboard ? input.focus : null, pointer: { x: p.x, y: p.y, inside: p.inside && !dialogs.open, held: p.held, center: input.keyboard ? null : input.center() } });
}

field.fx.onToken = () => panels.bump();
let resizeTimer = 0; addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (document.body.classList.contains('ready')) layout(false); }, 90); });
document.addEventListener('fullscreenchange', () => { if (dialogs.view === 'settings') dialogs.rerender(); });
document.addEventListener('visibilitychange', () => { input.cancel(); clock.reset(); lastFrame = null; if (document.hidden) { save(); audio.suspend(); } else audio.resume(); });
addEventListener('pagehide', () => save());
addEventListener('blur', () => { if (saves.dirty) save(); });
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || dialogs.open) return; e.preventDefault(); if (input.held) input.cancel(); else dialogs.show('pause'); });
globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => applySettings('reducedMotion'));

/** Start in small steps, each one painted first, so a slow or weak device shows where it is. */
const painted = () => new Promise((r) => { const t = setTimeout(r, 400); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); })); });
async function step(name, n) { device.step(name); setText($('bootStep'), `${n}/3`); await painted(); }
async function start() {
  // Two crashes in a row: wait for a tap instead of flashing through a third.
  if (device.crashes) setText($('bootError'), t('boot.crashed', { step: device.crashStep }));
  if (device.crashes > 1) { const b = h('button', { type: 'button', className: 'btn main' }, t('boot.retry')); $('boot').append(b); await new Promise((r) => b.addEventListener('click', r, { once: true })); b.remove(); }
  await step('fonts', 1); await Promise.race([document.fonts?.load('600 24px Fredoka') ?? null, new Promise((r) => setTimeout(r, 600))]).catch(() => {});
  await step('ground', 2); layout(false);
  await step('farm', 3); requestAnimationFrame(frame); document.body.classList.add('ready');
  setTimeout(device.settled, 4000);
  if (loaded.notice) toast(t(loaded.notice), 'bad'); saveWarned = true; if (!save()) toast(t('error.storageOff'), 'bad');
}
applySettings('start');
start();

// Read-only window for automated tests (index.html#qa). It exposes copies and positions, never commands.
if (location.hash === '#qa') globalThis.qa = Object.freeze({ snapshot: () => structuredClone(state), settings: () => ({ ...settings }), point: (plot, id) => { const g = cellCenter(plot, id); return field.camera.toScreen(g.x, g.y); }, ground: (plot, id) => { const g = groundOf(plot, id); return field.camera.toScreen(g.x, g.y); }, camera: () => ({ scale: field.camera.scale, moving: !!field.camera.anim }), fx: () => field.fx.items.length, held: () => input.held, sprites: () => field.cache.map.size, view: () => dialogs.view });
