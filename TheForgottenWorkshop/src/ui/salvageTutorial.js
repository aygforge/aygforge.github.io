// Interactive Salvage Onboarding (Phase 05 · A). A non-blocking coach plate shown in the first
// normal combat: 1) hit the body, 2) hit a part, 3) dismantle a part. Steps advance only from the
// combat's own committed events (pure reducer below), so the tutorial never feeds input into
// combat and combat input never reaches the tutorial: the plate has pointer-events only on its
// own Skip/Got it buttons. Completion lives in profile.tutorials.salvage.
import { h, onTap } from './dom.js';
import { t } from '../localization/i18n.js';

export const TUTORIAL_ID = 'salvage';
export const TUTORIAL_STEPS = ['body', 'part', 'dismantle'];

/** Should the salvage tutorial start for this combat? (first normal fight, never seen/skipped) */
export function shouldStartTutorial(profile, combat, { force = false } = {}) {
  if (!combat || combat.context !== 'normal') return false;
  if (force) return true;
  return !profile?.tutorials?.[TUTORIAL_ID];
}

/** Pure reducer: committed combat events -> next step index (TUTORIAL_STEPS.length = done). */
export function advanceTutorial(step, events) {
  let s = step;
  for (const ev of events) {
    if (s >= TUTORIAL_STEPS.length) break;
    const k = TUTORIAL_STEPS[s];
    if (k === 'body' && ev.type === 'damage' && ev.source === 'player' && ev.target !== 'player' && !ev.helper) s++;
    else if (k === 'part' && (ev.type === 'part:damaged' || ev.type === 'part:broken')) s++;
    else if (k === 'dismantle' && (ev.type === 'part:dismantled' || ev.type === 'part:removed')) s++;
  }
  return s;
}

export class SalvageCoach {
  /** @param {{layer:HTMLElement, onFinish:(state:'completed'|'skipped'|'seen')=>void, audio?:any}} o */
  constructor({ layer, onFinish, audio }) {
    this.layer = layer; this.onFinish = onFinish; this.audio = audio;
    this.step = 0; this.el = null; this.finished = false;
  }
  start() {
    this.step = 0;
    this.finished = false;
    this.#render();
  }
  onEvents(events) {
    if (this.finished || !this.el) return;
    const before = this.step;
    this.step = advanceTutorial(this.step, events);
    if (events.some((e) => e.type === 'combat:victory' || e.type === 'combat:defeat')) { this.#finish(this.step >= TUTORIAL_STEPS.length ? 'completed' : 'seen'); return; }
    if (this.step !== before) { this.audio?.play('objective_chime'); this.#render(); }
  }
  #render() {
    const done = this.step >= TUTORIAL_STEPS.length;
    const steps = TUTORIAL_STEPS.map((k, i) => h('li', { class: i < this.step ? 'done' : i === this.step ? 'now' : '', 'data-testid': `tut-step-${k}`, 'data-state': i < this.step ? 'done' : i === this.step ? 'now' : 'todo' }, h('b', {}, `${i < this.step ? '✓' : i + 1}. ${t(`tut.salvage.${k}.title`)}`), i === this.step ? h('small', {}, t(`tut.salvage.${k}.text`)) : null));
    const btn = (label, test, fn, cls = '') => onTap(h('button', { class: `btn ${cls}`, type: 'button', 'data-testid': test }, label), (e) => { e?.stopPropagation?.(); fn(); });
    const body = h('div', { class: 'plate coach', 'data-testid': 'salvage-tutorial', 'data-step': String(this.step) },
      h('div', { class: 'coach-h' }, t('tut.salvage.title')),
      h('p', { class: 'coach-main' }, t('tut.salvage.main')),
      h('ol', {}, ...steps),
      h('div', { class: 'coach-btns' }, done ? btn(t('tut.done'), 'btn-tut-done', () => this.#finish('completed'), 'primary') : btn(t('tut.skip'), 'btn-tut-skip', () => this.#finish('skipped'))),
    );
    if (this.el) this.el.replaceWith(body); else this.layer.appendChild(body);
    this.el = body;
    // swallow presses on the plate itself so a tap on the coach never falls through to combat
    for (const type of ['pointerdown', 'click']) body.addEventListener(type, (e) => e.stopPropagation());
  }
  #finish(state) {
    if (this.finished) return;
    this.finished = true;
    this.el?.remove();
    this.el = null;
    this.onFinish?.(state);
  }
  dispose() { this.el?.remove(); this.el = null; this.finished = true; }
}

/** Help / Codex page: the same three steps as a static guide (reopenable at any time). */
export function salvageGuideBody() {
  return [
    h('p', { class: 'coach-main', 'data-testid': 'help-main' }, t('tut.salvage.main')),
    h('ol', { class: 'help-steps' }, ...TUTORIAL_STEPS.map((k) => h('li', {}, h('b', {}, t(`tut.salvage.${k}.title`)), ' — ', t(`tut.salvage.${k}.text`)))),
    h('p', {}, t('tut.salvage.paths')),
    h('p', { class: 'dim' }, t('tut.salvage.workshop')),
  ];
}
