// The one dialog of the game: pause, settings, achievements, save tools and the finale.
import { ACHIEVEMENTS } from '../data/achievements.js';
import { PLOTS } from '../data/plots.js';
import { UPGRADE_IDS } from '../data/upgrades.js';
import { TICKS_PER_SECOND } from '../core/state.js';
import { parseSave } from '../core/saveSchema.js';
import { LANGUAGES, LANGUAGE_NAMES, fullNumber, getLanguage, t } from '../i18n/index.js';
import { iconElement, makeCanvas } from '../render/assetCache.js';
import { cpuContext } from '../platform/device.js';
import { paintCrop } from '../render/crops.js';
import { groundOf } from '../render/effects.js';
import { paintMillSails, MILL_HUB, MILL_POS } from '../render/buildings.js';
import { FARM_POS } from '../render/camera.js';
import { paintScenery } from '../render/scenery.js';
import { $, h } from './dom.js';

const button = (label, onclick, cls = '') => h('button', { type: 'button', className: `btn ${cls}`, onclick }, label);
export class Dialogs {
  /** app: { state(), settings, setSetting(k,v), exportText(), importSave(save), resetFarm(), restoreFarm(), canRestore(), saveNow(), toast(), onOpen(), onClose(), click() } */
  constructor(app) {
    this.app = app; this.el = $('dialog'); this.view = null; this.returnTo = null;
    this.el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.back(); } });
    this.el.addEventListener('cancel', (e) => { e.preventDefault(); this.back(); });
    this.el.addEventListener('close', () => { if (this.open) this.close(); }); // browser forced it shut
    this.el.addEventListener('click', (e) => { if (e.target.closest('button')) app.click(); });
  }
  get open() { return this.view !== null; }
  show(view) {
    const first = !this.open; if (first) this.returnTo = document.activeElement;
    this.view = view; const body = this[view](); this.el.className = view; this.el.setAttribute('aria-labelledby', 'dialogTitle'); this.el.replaceChildren(h('div', { className: 'sheet' }, body));
    if (first) { this.app.onOpen(); this.el.showModal(); }
    (this.el.querySelector('[data-first]') ?? this.el.querySelector('button'))?.focus();
  }
  rerender() { if (this.open) { const id = document.activeElement?.id; this.show(this.view); if (id) document.getElementById(id)?.focus(); } }
  close() { if (!this.open) return; this.view = null; if (this.el.open) this.el.close(); this.el.replaceChildren(); const r = this.returnTo; (r?.isConnected && r !== document.body ? r : $('field')).focus({ preventScroll: true }); this.app.onClose(); }
  back() { if (['exportSave', 'importSave', 'resetFarm', 'restoreFarm'].includes(this.view)) this.show('settings'); else this.close(); }
  #head(key, icon) { return h('header', {}, icon && iconElement(icon, 46), h('h2', { id: 'dialogTitle' }, t(key)), h('button', { type: 'button', className: 'round small', 'aria-label': t('common.close'), title: t('common.close'), onclick: () => this.back() }, iconElement('close', 22))); }

  pause() { return [this.#head('pause.title', 'pause'), h('p', {}, t('pause.text')), h('footer', {}, button(t('settings.title'), () => this.show('settings')), h('button', { type: 'button', className: 'btn main', 'data-first': true, onclick: () => this.close() }, t('hud.resume')))]; }
  settings() {
    const s = this.app.settings, set = (k, v) => this.app.setSetting(k, v);
    const slider = (key, k, min, max, to, from) => { const out = h('output', {}, `${from(s[k])}%`), id = `set-${k}`; const i = h('input', { type: 'range', id, min, max, step: 5, value: from(s[k]) }); i.addEventListener('input', () => { out.textContent = `${i.value}%`; if (k !== 'uiScale') set(k, to(+i.value)); }); if (k === 'uiScale') i.addEventListener('change', () => set(k, to(+i.value))); return h('div', { className: 'field' }, h('label', { htmlFor: id }, t(key)), i, out); };
    const sw = (key, k, val, onflip) => { const b = h('button', { type: 'button', id: `set-${k}`, role: 'switch', className: 'switch', 'aria-checked': String(val), 'aria-label': t(key) }, h('i'), h('span', {}, t(val ? 'settings.on' : 'settings.off'))); b.addEventListener('click', () => onflip(!val)); return h('div', { className: 'field' }, h('span', {}, t(key)), b); };
    const full = !!document.fullscreenElement;
    return [this.#head('settings.title', 'gear'),
      h('div', { className: 'cols' },
        h('section', {}, h('div', { className: 'field' }, h('span', {}, t('settings.language')), h('div', { className: 'seg', role: 'group', 'aria-label': t('settings.language') }, Object.keys(LANGUAGES).map((l) => h('button', { type: 'button', id: `lang-${l}`, lang: l, 'aria-pressed': String(l === getLanguage()), onclick: () => set('language', l) }, LANGUAGE_NAMES[l])))),
          slider('settings.master', 'masterVolume', 0, 100, (v) => v / 100, (v) => Math.round(v * 100)), slider('settings.sfx', 'sfxVolume', 0, 100, (v) => v / 100, (v) => Math.round(v * 100)), sw('settings.mute', 'muted', s.muted, (v) => set('muted', v)),
          slider('settings.scale', 'uiScale', 85, 135, (v) => v, (v) => v), sw('settings.motion', 'reducedMotion', this.app.reducedMotion(), (v) => set('reducedMotion', v)),
          h('div', { className: 'field' }, h('span', {}, t('settings.fullscreen')), h('button', { type: 'button', className: 'btn', id: 'set-full', onclick: () => this.app.toggleFullscreen() }, t(full ? 'settings.on.fullscreen' : 'settings.off.fullscreen')))),
        h('section', { className: 'saves' }, h('h3', {}, t('settings.save')), h('p', {}, t('settings.saveNote')), button(t('settings.saveNow'), () => this.app.saveNow()), button(t('settings.export'), () => this.show('exportSave')), button(t('settings.import'), () => this.show('importSave')), this.app.canRestore() && button(t('settings.restore'), () => this.show('restoreFarm')), button(t('settings.reset'), () => this.show('resetFarm'), 'warn')))];
  }
  exportSave() {
    const text = this.app.exportText(), area = h('textarea', { id: 'exportText', readOnly: true, value: text, rows: 6, 'aria-label': t('import.area'), onfocus: () => area.select() });
    const copy = async () => { try { await navigator.clipboard.writeText(text); this.app.toast(t('toast.copied')); } catch { area.focus(); area.select(); this.app.toast(t('error.copy'), 'bad'); } };
    const file = () => { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: 'tiny-field-big-farm-save.json' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); this.app.toast(t('toast.exported')); };
    return [this.#head('export.title'), h('p', {}, t('export.text')), area, h('footer', {}, button(t('common.back'), () => this.back()), button(t('export.download'), file), button(t('export.copy'), copy, 'main'))];
  }
  importSave() {
    const err = h('p', { className: 'error', role: 'alert' }), area = h('textarea', { id: 'importText', rows: 6, spellcheck: false, 'aria-label': t('import.area'), 'data-first': true });
    const go = () => { try { this.app.importSave(parseSave(area.value.trim())); } catch (e) { err.textContent = t(`error.${['future', 'unsupported', 'invalid'].includes(e.code) ? e.code : 'corrupt'}`); } };
    const pick = h('input', { type: 'file', id: 'importFile', accept: '.json,application/json,text/plain', className: 'sr', onchange: async () => { const f = pick.files[0]; if (!f) return; if (f.size > 1e6) { err.textContent = t('error.corrupt'); return; } area.value = await f.text(); err.textContent = ''; } });
    return [this.#head('import.title'), h('p', {}, t('import.text')), area, err, pick, h('footer', {}, button(t('common.back'), () => this.back()), button(t('import.file'), () => pick.click()), button(t('import.go'), go, 'main'))];
  }
  #confirm(k, go, cls) { return [this.#head(`${k}.title`), h('p', {}, t(`${k}.text`)), h('footer', {}, h('button', { type: 'button', className: 'btn', 'data-first': true, onclick: () => this.back() }, t('common.cancel')), button(t(`${k}.go`), go, cls))]; }
  resetFarm() { return this.#confirm('reset', () => this.app.resetFarm(), 'warn'); }
  restoreFarm() { return this.#confirm('restore', () => this.app.restoreFarm(), 'main'); }
  #stats() {
    const s = this.app.state(), sec = Math.floor(s.activeElapsedTicks / TICKS_PER_SECOND), hrs = Math.floor(sec / 3600), rows = [['stats.harvests', fullNumber(s.harvestCount)], ['stats.byHelpers', fullNumber(s.helperHarvestCount)], ['stats.lifetime', fullNumber(s.lifetimeCoins)], ['stats.upgrades', fullNumber(UPGRADE_IDS.reduce((n, u) => n + s.ranks[u], 0))], ['stats.time', hrs ? t('stats.timeValue', { h: hrs, m: Math.floor(sec / 60) % 60 }) : t('stats.timeShort', { m: Math.floor(sec / 60), s: sec % 60 })]];
    return h('dl', {}, rows.map(([k, v]) => h('div', {}, h('dt', {}, t(k)), h('dd', {}, v))));
  }
  achievements() {
    const got = new Set(this.app.state().achievements);
    return [this.#head('hud.achievements', 'trophy'), h('p', {}, t('ach.count', { n: got.size, total: ACHIEVEMENTS.length })), h('ul', { className: 'ach' }, ACHIEVEMENTS.map(({ id }) => h('li', { className: got.has(id) ? 'got' : '' }, iconElement(got.has(id) ? 'trophy' : 'lock', 34), h('div', {}, h('strong', {}, t(`ach.${id}`)), h('span', {}, t(`ach.${id}.d`)), !got.has(id) && h('span', { className: 'sr' }, t('ach.locked')))))), h('h3', {}, t('stats.title')), this.#stats()];
  }
  finale() {
    const cv = makeCanvas(1520, 600), c = cpuContext(cv); cv.className = 'scene'; cv.setAttribute('aria-hidden', 'true');
    const k = 1.42, x0 = -190, y0 = -205; c.scale(k, k); c.translate(-x0, -y0); paintScenery(c, 6, { x0, y0, x1: x0 + 1520 / k, y1: y0 + 600 / k });
    for (const p of PLOTS.slice(0, 3)) for (let i = 0; i < p.cells; i++) { const g = groundOf(p.index, i); c.save(); c.translate(g.x, g.y); paintCrop(c, p.cropId, 3, i % 3); c.restore(); }
    c.translate(FARM_POS.x + MILL_POS.x + MILL_HUB.x, FARM_POS.y + MILL_POS.y + MILL_HUB.y); paintMillSails(c, 0.4);
    return [cv, h('div', { className: 'crops', 'aria-hidden': 'true' }, PLOTS.map((p) => iconElement(`plot${p.index}`, 52))), h('h2', { id: 'dialogTitle' }, t('final.title')), h('p', {}, t('final.text')), this.#stats(), h('footer', {}, h('button', { type: 'button', className: 'btn main big', 'data-first': true, onclick: () => this.close() }, t('final.continue')))];
  }
}
