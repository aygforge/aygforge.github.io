import { execute } from '../core/commands.js';
import { newState, createRun, TUTORIAL_SEED, defaultSettings } from '../core/state.js';
import { parseSeed } from '../core/prng.js';
import { parseSave, serializeSave } from '../core/saveSchema.js';
import { contractOf } from '../core/contractView.js';
import { highestUnlocked, chapterCleared } from '../core/progression.js';
import { CONTRACTS } from '../data/contracts.js';
import { forecast } from '../core/incidents.js';
import { t, setLang, num, signed } from '../i18n/index.js';
import { BARKS } from '../i18n/narrative.js';
import { ReactorStage } from '../render/reactor.js';
import { drawMap } from '../render/districtMap.js';
import { paintEnding } from '../render/backdrops.js';
import { panelTexture } from '../render/materials.js';
import { createAudio } from '../platform/audio.js';
import { createSaveStore, localStorageOrNull } from '../platform/browserSave.js';
import { createDesktopStore } from '../platform/desktopBridge.js';
import { steam } from '../platform/steamAdapter.js';
import { render, html } from './html.js';
import { btn } from './components.js';
import { reactorScreen } from './screens/reactor.js';
import * as hub from './screens/hub.js';
import * as over from './screens/overlays.js';
import { tutorialStep } from './tutorial.js';
import { drawGauge, drawChart, fit } from './canvasViews.js';
import { bindInput } from './input.js';

const SCREENS = { title: hub.titleScreen, map: hub.mapScreen, brief: hub.briefingScreen, blueprints: hub.blueprintScreen, archive: hub.archiveScreen, glossary: hub.glossaryScreen, records: hub.recordsScreen, mastery: hub.masteryScreen, reactor: reactorScreen, result: over.resultScreen, ending: over.endingScreen };
const SPEED = { normal: 1, fast: 0.42, instant: 0 };
const $ = (id) => document.getElementById(id);

export class App {
  constructor(version) {
    this.version = version; this.state = newState(); this.desktop = window.reactorDesktop ?? null; this.store = this.desktop ? createDesktopStore(this.desktop) : createSaveStore(localStorageOrNull());
    this.ui = { screen: 'title', modal: null, district: 1, contract: 'C1A', node: 'A1', log: null, hover: -1, revealed: true, trim: null, popover: null, fit: { ring: 0, index: null, glyph: null }, toasts: [], bark: null, delta: false, shopFilter: null, binding: null, ending: null, mContract: 'C1A', mMod: null };
    this.audio = createAudio(() => this.state.settings); this.toastId = 0; this.saving = Promise.resolve(); this.pending = null; this.returnFocus = null;
  }
  async boot() {
    document.documentElement.style.setProperty('--tex', `url(${panelTexture()})`);
    this.stage = new ReactorStage($('bg'), $('fx')); this.stage.onHeat = (h) => { const c = $('gauge'); if (c) drawGauge(c, h); };
    const r = await this.store.load().catch(() => ({ status: 'unavailable' }));
    if (r.state) this.state = r.state; else this.state.settings.lang = (navigator.language ?? 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
    this.applySettings(); this.ui.district = CONTRACTS[highestUnlocked(this.state.career)].chapter;
    if (r.status === 'recovered') this.toast(t('save.recovered'), 'warn'); if (r.status === 'corrupt') this.toast(t(`save.${r.error}`), 'warn', 12000); if (r.status === 'unavailable') this.toast(t('save.unavailable'), 'warn', 12000); if (r.runDropped) this.toast(t('save.runDropped'), 'warn');
    bindInput(this);
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => this.applySettings());
    let pend; window.addEventListener('resize', () => { cancelAnimationFrame(pend); pend = requestAnimationFrame(() => this.layout()); });
    if (document.fonts?.ready) { await Promise.race([Promise.all(['600 16px "Barlow Condensed"', '400 16px Barlow'].map((f) => document.fonts.load(f, 'Aağ'))), new Promise((res) => { setTimeout(res, 1500); })]).catch(() => {}); }
    this.go('title'); document.body.classList.add('ready'); requestAnimationFrame((n) => this.tick(n));
  }
  /* ---------- state ---------- */
  save() { const snap = this.state; this.saving = this.saving.then(() => this.store.save(snap)).then((r) => { if (!r.ok && !this.saveWarned) { this.saveWarned = true; this.toast(t(`save.${r.error}`), 'warn', 12000); } if (r.ok) this.saveWarned = false; }); return this.saving; }
  send(cmd, { quiet } = {}) {
    const before = this.state; const r = execute(before, before.run ? { rev: before.run.rev, ...cmd } : cmd);
    if (!r.ok) { if (!quiet) { this.audio.play('deny'); this.toast(t(`err.${r.error}`, r.params), 'warn'); } return r; }
    this.state = r.state; this.save(); this.present(r.events, before); return r;
  }
  get motion() { return SPEED[this.state.settings.animSpeed]; }
  get reduced() { return this.state.settings.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  present(events, before) {
    const { stage, audio, ui } = this; const { run } = this.state; const m = this.motion; let barks = []; ui.hover = -1;
    for (const e of events) {
      switch (e.type) {
        case 'runStart': ui.revealed = true; ui.trim = null; ui.popover = null; ui.delta = false; stage.skip(); stage.tiles = null; barks.push(`start${contractOf(run).chapter}`); break;
        case 'scan': {
          ui.revealed = false; ui.popover = null; ui.delta = false; const from = before.run.rings.map((x) => x.offset); let last = 0;
          stage.playScan(from, e.steps, (this.reduced ? 260 : 1050) * m, (i) => { const n = performance.now(); if (n - last > 34) { last = n; audio.play('step', i); } }).then(() => { ui.revealed = true; audio.play('lock'); this.render(); }); break;
        }
        case 'trim': stage.playTrim(e.ring, before.run.rings[e.ring].offset, e.dir, ui.trim ? 0 : (this.reduced ? 0 : 260) * m); audio.play('lock'); ui.trim = null; ui.popover = null; break;
        case 'dispatch': {
          const o = e.outcome; ui.delta = true; stage.sync(run); stage.playDispatch(e.gate, o, 760 * m); audio.play('discharge', Math.log10(o.generated + 1)); if (o.resonance) audio.play('resonance'); if (o.triple.includes('C')) audio.play('coolant'); if (o.reserveGain) audio.play('buffer'); if (o.shock) audio.play(o.shockDamage ? 'shock' : 'shield'); if (o.thermalDamage) audio.play('shock');
          this.tweenEnergy(before.run.energy, run.energy, 620 * m);
          if (o.telemetryGain && run.telemetry === o.telemetryGain) barks.push('telemetry'); if (o.resonance) barks.push('resonance'); if (o.absorbed && !o.shockDamage) barks.push('shield'); if (run.heat >= 70) barks.push('hot'); if (o.shockDamage) barks.push('shock'); if (run.integrity < 35 && before.run.integrity >= 35) barks.push('weak'); if (o.thermalDamage) barks.push('overheat');
          if (!barks.length && run.turn % 4 === 0) barks.push('idle'); if (forecast(run)[0]?.inPulses === 1 && run.phase === 'PREP') setTimeout(() => audio.play('warning'), 500 * m);
          this.announce(`${signed(o.generated)} ${t('res.energy')}. ${t('res.heat')} ${run.heat}. ${t('res.integrity')} ${run.integrity}.`); break;
        }
        case 'objectivesMet': barks = ['met']; this.toast(t('hud.met'), 'good'); break;
        case 'tier': stage.sync(run); stage.playTier(700 * m); audio.play('tier'); barks.push('tier'); break;
        case 'module': case 'fit': audio.play('install'); break;
        case 'vent': stage.playVent(700 * m); audio.play('vent'); barks.push('vent'); break;
        case 'patch': stage.playPatch(700 * m); audio.play('install'); break;
        case 'boost': audio.play('buffer'); break;
        case 'hold': case 'unhold': audio.play('lock'); break;
        case 'blueprint': audio.play('install'); break;
        case 'achievement': this.toast('', 'ach', 5200, e.id); steam.unlockAchievement(e.id); break;
        case 'ending': ui.ending = e.ending; audio.play('restore'); this.go('ending'); return;
        case 'result': { const wait = events.some((x) => x.type === 'dispatch') ? 1050 * m : 0; this.pending = setTimeout(() => { this.pending = null; if (this.state.run?.phase === 'RESULT' && ui.screen === 'reactor') this.go('result'); }, wait); break; }
        default:
      }
    }
    if (barks.length) { const k = barks.at(-1); ui.bark = `bark.${k}.${(run?.turn ?? 0) % BARKS[k].length}`; }
    this.render();
  }
  tweenEnergy(a, b, dur) { this.tween = dur > 0 && !this.reduced ? { a, b, dur, t0: performance.now() } : null; }
  /* ---------- navigation ---------- */
  go(screen) {
    const { ui } = this; if (screen === 'reactor' && !this.state.run) screen = 'map'; if (screen === 'reactor' && this.state.run.phase === 'RESULT' && !this.pending) screen = 'result';
    const from = ui.screen; ui.screen = screen; ui.modal = null; ui.popover = null; ui.trim = null; this.hideTip(); this.enter = performance.now();
    if (screen === 'result') { const r = this.state.run.result; this.audio.play(r.success ? 'restore' : 'fail'); }
    if (screen === 'map' && from !== 'map' && from !== 'brief') ui.district = CONTRACTS[highestUnlocked(this.state.career)].chapter;
    if (screen === 'blueprints' || screen === 'archive') this.audio.play('page');
    this.tween = null; this.render(); this.layout();
    if (screen === 'archive') { const l = this.state.career.logs; const id = l.includes(ui.log) ? ui.log : l[0]; if (id && !this.state.career.logsRead.includes(id)) this.send({ type: 'READ_LOG', id }, { quiet: true }); }
    if (from !== screen) ($('ui').querySelector('.primary, [aria-current], h1') ?? document.body).focus?.({ preventScroll: true });
  }
  open(modal) { if (!this.ui.modal) this.returnFocus = document.activeElement; this.ui.modal = modal; this.ui.binding = null; this.audio.play('click'); this.render(); $('modalBox')?.focus({ preventScroll: true }); }
  close() { const was = this.ui.modal; this.ui.modal = null; this.ui.binding = null; this.audio.play('click'); this.render(); if (was) this.returnFocus?.focus?.({ preventScroll: true }); }
  toast(text, kind = '', ms = 3400, ach = null) { const id = (this.toastId += 1); this.ui.toasts = [...this.ui.toasts.slice(-3), { id, text, kind, ach }]; setTimeout(() => { this.ui.toasts = this.ui.toasts.filter((x) => x.id !== id); this.renderOverlay(); }, ms); if (this.stage) this.renderOverlay(); }
  announce(text) { $('live').textContent = text; }
  applySettings() {
    const s = this.state.settings; setLang(s.lang); document.documentElement.lang = s.lang; document.title = 'REACTOR 13'; document.body.classList.toggle('contrast', s.highContrast); document.body.classList.toggle('reduced', this.reduced); document.body.classList.toggle('breakdown', s.showBreakdown);
    this.stage.opts = { reduced: this.reduced, low: s.fx === 'low' }; this.audio.applyVolumes(); this.stage.dirty = true;
  }
  setSetting(k, v) { const r = this.send({ type: 'SET_SETTINGS', patch: { [k]: v } }); if (r.ok) { this.applySettings(); this.render(); if (k === 'uiScale' || k === 'showBreakdown') this.layout(); } }
  newSeed() { return crypto.getRandomValues(new Uint32Array(1))[0]; }
  readSeed() { return parseSeed($('seedInput')?.value) ?? this.newSeed(); }
  startContract(id) {
    const tutorial = id === 'C1A' && !this.state.career.tutorialDone; const typed = parseSeed($('seedInput')?.value);
    if (this.send({ type: 'NEW_RUN', contractId: id, seed: typed ?? (tutorial ? TUTORIAL_SEED : this.newSeed()), tutorial: tutorial && typed === null, rev: undefined }).ok) this.go('reactor');
  }
  exportSave() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([serializeSave(this.state)], { type: 'application/json' })); a.download = `reactor13-save-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); this.toast(t('save.exported'), 'good'); }
  importSave() { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = async () => { if (f.files[0]) this.importText(await f.files[0].text()); }; f.click(); }
  /** A bad file never touches the current save. */
  importText(text) { const r = parseSave(text); if (!r.ok) { this.audio.play('deny'); this.toast(t(`save.${r.error}`), 'warn', 7000); return false; } this.importing = r.state; this.open('confirm:import'); return true; }
  /* ---------- drawing ---------- */
  render() {
    const { ui } = this; const r = this.state.run;
    // A command can end or replace the run while its old screen is still up.
    if (ui.screen === 'result' && r?.phase !== 'RESULT') ui.screen = r ? 'reactor' : 'map'; if (ui.screen === 'reactor' && !r) ui.screen = 'map';
    const stageOn = ui.screen === 'title' || ui.screen === 'reactor'; document.body.dataset.screen = ui.screen;
    render($('ui'), SCREENS[ui.screen](this)); this.renderOverlay(); $('ui').inert = Boolean(ui.modal);
    if (stageOn) {
      if (ui.screen === 'reactor') this.stage.sync(this.state.run, { chapter: contractOf(this.state.run).chapter });
      else { this.demo ??= { ...createRun({ contractId: 'C6C', seed: 13 }), tier: 7, heat: 46 }; this.stage.sync(this.demo, { chapter: 6 }); }
      if (ui.trim && this.state.run?.phase === 'SELECT' && !this.stage.busy('trim')) this.stage.pos[ui.trim.ring] += ui.trim.dir; // preview only
      this.stage.hover = ui.hover; this.stage.start(); this.stage.onHeat(this.stage.shownHeat);
    } else this.stage.stop();
    this.audio.ambience(stageOn, this.state.run?.heat ?? 0);
    if (ui.screen === 'result') drawChart($('chart'), this.state.run);
  }
  renderOverlay() { render($('overlay'), html`${over.modalLayer(this)}${this.coach()}${over.toasts(this)}`); this.placeCoach(); }
  coach() { const step = this.ui.screen === 'reactor' && !this.ui.modal && !this.ui.popover ? tutorialStep(this.state.run, this.ui.revealed) : null; this.step = step; return step ? html`<div class="coach side-${step.side}" id="coach" data-key="co-${step.id}" role="note"><strong>${t(`tut.${step.id}`)}</strong><p>${t(`tut.${step.id}.d`)}</p>${btn('skipTutorial', t('tut.skip'), { cls: 'flat small' })}</div>` : ''; }
  placeCoach() {
    const el = $('coach'); const a = this.step && $('ui').querySelector(`[data-anchor="${this.step.anchor}"]`); document.querySelectorAll('.coached').forEach((x) => { if (x !== a) x.classList.remove('coached'); }); if (!el || !a) return; a.classList.add('coached');
    const r = a.getBoundingClientRect(); const b = el.getBoundingClientRect(); const gap = 14; let x; let y;
    if (this.step.side === 'top') { const tail = this.step.anchor === 'pulse' ? 0.86 : 0.5; x = r.left + r.width / 2 - b.width * tail; y = r.top - b.height - gap; el.style.setProperty('--tail', `${tail * 100}%`); } else { y = r.top + Math.min(20, r.height / 2); x = this.step.side === 'left' ? r.left - b.width - gap : r.right + gap; }
    el.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, x))}px`; el.style.top = `${Math.max(8, Math.min(innerHeight - b.height - 8, y))}px`;
  }
  layout() {
    const s = this.state.settings; document.documentElement.style.fontSize = `${Math.max(11.5, Math.min(innerWidth / 1600, innerHeight / 900) * 16) * (s.uiScale / 100)}px`;
    if (this.ui.screen === 'reactor') {
      const slot = $('stageSlot').getBoundingClientRect(); const tray = $('ui').querySelector('.tray').getBoundingClientRect(); const e = $('energyNum').getBoundingClientRect(); const scale = Math.max(0.3, Math.min(slot.height / 602, slot.width / 800));
      this.stage.dim = 0; this.stage.anchors = { cards: [2, 0, 1].map((_, gi) => { const pos = [1, 2, 0][gi]; return { x: tray.left + (tray.width * (pos + 0.5)) / 3, y: tray.top }; }), meter: { x: e.right - 30, y: e.top + e.height / 2 } };
      this.stage.resize({ w: innerWidth, h: innerHeight, cx: slot.left + slot.width / 2, cy: slot.top + slot.height * 0.488, scale }); this.stage.paintBackground();
    } else if (this.ui.screen === 'title') { this.stage.anchors = { cards: [], meter: null }; this.stage.dim = 0.12; const k = Math.min(innerWidth / 1600, innerHeight / 900); this.stage.resize({ w: innerWidth, h: innerHeight, cx: innerWidth - 560 * k, cy: innerHeight * 0.49, scale: 1.18 * k }); this.stage.paintBackground(); }
    if (this.ui.screen === 'map') { const c = $('mapCanvas'); const [, w, h] = fit(c); if (this.mapSize?.w !== w || this.mapSize?.h !== h) { this.mapSize = { w, h }; this.render(); } }
    if (this.ui.screen === 'ending') { const [g, w, h] = fit($('endingCanvas')); paintEnding(g, this.ui.ending, w, h); }
    if (this.ui.screen === 'result') drawChart($('chart'), this.state.run);
    this.placeCoach();
  }
  levels() { return [1, 2, 3, 4, 5, 6].map((n) => (chapterCleared(this.state.career, n) ? 1 : 'AB'.split('').filter((s) => this.state.career.contracts[`C${n}${s}`]).length / 3)); }
  tick(now) {
    requestAnimationFrame((n) => this.tick(n)); if (document.hidden) return; const { ui } = this; const e = $('energyNum');
    if (this.tween && e) { const k = Math.min(1, (now - this.tween.t0) / this.tween.dur); e.textContent = num(Math.round(this.tween.a + (this.tween.b - this.tween.a) * (1 - (1 - k) ** 3))); if (k >= 1) this.tween = null; }
    if ((ui.screen === 'map' || ui.screen === 'result') && now - (this.mapAt ?? 0) > 33) {
      const c = $(ui.screen === 'map' ? 'mapCanvas' : 'resultMap'); if (!c) return; const still = this.reduced; const key = `${ui.screen}|${ui.district}|${c.clientWidth}|${c.clientHeight}|${this.state.career.bpEarned}`; const age = now - this.enter; if (still && key === this.mapKey) return; this.mapAt = now; this.mapKey = key;
      const levels = this.levels(); const ch = ui.screen === 'result' ? contractOf(this.state.run).chapter : ui.district; if (ui.screen === 'result' && this.state.run.result.district && !still) levels[ch - 1] = 0.66 + 0.34 * Math.min(1, age / 2600);
      const [g, w, h] = fit(c); drawMap(g, w, h, { levels, selected: ui.screen === 'map' ? ch : 0, time: still ? 0 : now });
    }
  }
  hideTip() { $('tip').hidden = true; }
  showTip(el) {
    const tip = $('tip'); if (this.tipEl === el && !tip.hidden) return; this.tipEl = el; tip.textContent = el.dataset.tip; tip.hidden = false; const r = el.getBoundingClientRect(); const b = tip.getBoundingClientRect();
    // Side columns hold stacked readings: open towards the stage so the tip never covers the neighbouring value.
    const mid = r.left + r.width / 2; const side = this.ui.screen === 'reactor' && !this.ui.modal && r.top > 60 && r.bottom < innerHeight * 0.88 ? (mid < innerWidth * 0.24 ? 'right' : mid > innerWidth * 0.76 ? 'left' : null) : null;
    const x = side === 'right' ? r.right + 12 : side === 'left' ? r.left - b.width - 12 : mid - b.width / 2; const y = side ? r.top + r.height / 2 - b.height / 2 : r.top - b.height - 9 > 4 ? r.top - b.height - 9 : r.bottom + 9;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, x))}px`; tip.style.top = `${Math.max(4, Math.min(innerHeight - b.height - 6, y))}px`;
  }
  setHover(i) { if (this.ui.hover === i) return; this.ui.hover = i; this.render(); }

  /* ---------- actions from buttons and keys ---------- */
  act(name, d = {}) {
    const { ui } = this; const run = this.state.run; const live = ui.screen === 'reactor' && run;
    switch (name) {
      case 'go': this.audio.play('click'); this.go(d.screen); break;
      case 'open': this.open(d.modal); break;
      case 'close': this.close(); break;
      case 'continue': this.go(run && (run.phase !== 'RESULT' || run.result.endingPending) ? 'reactor' : 'map'); break;
      case 'newCareer': if (Object.keys(this.state.career.contracts).length || run) this.open('confirm:career'); else { ui.contract = 'C1A'; ui.district = 1; this.go('brief'); } break;
      case 'quit': this.saving.then(() => this.desktop.quit()); break;
      case 'district': ui.district = Number(d.n); this.audio.play('click'); this.render(); break;
      case 'brief': ui.contract = d.id; this.audio.play('page'); this.go('brief'); break;
      case 'start': if (run && run.phase !== 'RESULT') { this.pendingStart = { id: d.id, seed: $('seedInput')?.value }; this.open('confirm:replace'); } else this.startContract(d.id); break;
      case 'node': ui.node = d.id; this.audio.play('click'); this.render(); break;
      case 'unlock': this.send({ type: 'UNLOCK_BLUEPRINT', id: d.id }); break;
      case 'log': ui.log = d.id; this.audio.play('page'); this.send({ type: 'READ_LOG', id: d.id }, { quiet: true }); this.render(); break;
      case 'mContract': ui.mContract = d.id; ui.mMod = null; this.render(); break;
      case 'mMod': ui.mMod = d.id; this.render(); break;
      case 'startMastery': case 'startStress': { const cmd = name === 'startStress' ? { type: 'START_MASTERY', stress: true, seed: this.readSeed() } : { type: 'START_MASTERY', contractId: ui.mContract, modifier: ui.mMod, seed: this.readSeed() }; if (this.send(cmd).ok) this.go('reactor'); break; }
      case 'scan': if (!live) break; if (this.stage.busy('scan')) { this.stage.skip(); break; } if (run.phase !== 'PREP') { if (run.phase === 'SELECT') this.toast(t('why.choose')); break; } this.stage.skip(); this.tween = null; this.send({ type: 'SCAN' }); break;
      case 'commit': if (!live || run.phase !== 'SELECT') break; if (!ui.revealed) { this.stage.skip(); break; } if (ui.trim) { this.toast(t('why.trimPreview')); break; } this.stage.skip(); this.send({ type: 'COMMIT_GATE', gate: Number(d.gate) }); break;
      case 'buy': this.send({ type: 'BUY_MODULE', id: d.id }); break;
      case 'tier': this.send({ type: 'BUY_TIER' }); break;
      case 'filter': ui.shopFilter = d.branch || null; this.render(); break;
      case 'vent': this.send({ type: 'VENT' }); break;
      case 'boost': this.send({ type: 'BOOST' }); break;
      case 'patch': this.send({ type: 'PATCH' }); break;
      case 'hold': if (run.held) this.send({ type: 'UNHOLD' }); else { ui.popover = ui.popover === 'hold' ? null : 'hold'; this.render(); $('ui').querySelector('.pop .btn')?.focus(); } break;
      case 'holdRing': ui.popover = null; this.send({ type: 'HOLD', ring: Number(d.ring) }); break;
      case 'trim': ui.popover = ui.popover === 'trim' ? null : 'trim'; ui.trim = null; this.render(); $('ui').querySelector('.pop .btn')?.focus(); break;
      case 'trimSel': ui.trim = { ring: Number(d.ring), dir: Number(d.dir) }; this.audio.play('step', ui.trim.ring); this.render(); break;
      case 'trimApply': this.send({ type: 'TRIM', ...ui.trim }); break;
      case 'closePop': ui.popover = null; ui.trim = null; this.render(); break;
      case 'workshop': ui.fit = { ring: 0, index: null, glyph: null }; this.open('workshop'); break;
      case 'fitTile': ui.fit = { ...ui.fit, ring: Number(d.ring), index: Number(d.index) }; this.audio.play('click'); this.render(); break;
      case 'fitGlyph': ui.fit = { ...ui.fit, glyph: d.glyph }; this.audio.play('click'); this.render(); break;
      case 'fitApply': if (this.send({ type: 'FIT_GLYPH', ring: ui.fit.ring, index: ui.fit.index, glyph: ui.fit.glyph }).ok) { ui.fit.index = null; this.render(); } break;
      case 'finish': this.send({ type: 'FINISH' }); break;
      case 'restart': if (this.send({ type: 'RESTART', seed: d.seed === 'new' ? this.newSeed() : undefined }).ok) this.go('reactor'); break;
      case 'leave': this.go('map'); break;
      case 'confirm': this.open(`confirm:${d.what}`); break;
      case 'yes': this.confirmed(d.what); break;
      case 'ending': this.send({ type: 'CHOOSE_ENDING', ending: d.id }); break;
      case 'skipTutorial': this.send({ type: 'END_TUTORIAL' }); break;
      case 'replayTutorial': if (this.send({ type: 'REPLAY_TUTORIAL' }).ok) { ui.contract = 'C1A'; this.close(); this.go('brief'); } break;
      case 'set': this.audio.play('click'); this.setSetting(d.k, d.v); break;
      case 'bind': ui.binding = d.k; this.render(); break;
      case 'resetKeys': this.setSetting('keys', defaultSettings().keys); break;
      case 'fullscreen': (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => this.toast(t('err.fullscreen'), 'warn')); break;
      case 'export': this.exportSave(); break;
      case 'import': this.importSave(); break;
      default: throw new Error(`Unknown action ${name}`);
    }
  }
  confirmed(what) {
    const { ui } = this;
    if (what === 'career') { this.close(); this.send({ type: 'NEW_CAREER' }); ui.contract = 'C1A'; ui.district = 1; this.go('brief'); } else if (what === 'restart') { this.close(); this.act('restart', { seed: 'new' }); } else if (what === 'abandon') { this.close(); this.send({ type: 'ABANDON' }); this.go('map'); } else if (what === 'replace') { this.close(); const p = this.pendingStart; const i = $('seedInput'); if (i) i.value = p.seed ?? ''; this.startContract(p.id); } else if (what === 'import') { this.state = this.importing; this.importing = null; this.applySettings(); this.save(); this.go('title'); this.toast(t('save.imported'), 'good'); }
  }
  bindKey(code) { const { binding } = this.ui; if (!binding) return false; this.ui.binding = null; if (code === 'Escape') { this.render(); return true; } if (!/^[A-Za-z0-9]{1,20}$/.test(code) || code === 'Tab' || code === 'Enter') return true; const keys = { ...this.state.settings.keys }; const clash = Object.keys(keys).find((k) => keys[k] === code); if (clash) keys[clash] = keys[binding]; keys[binding] = code; this.setSetting('keys', keys); return true; }
}
