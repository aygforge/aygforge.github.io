// Combat onboarding v2 (Phase 06.1). Short, skippable, replayable, versioned. A non-blocking coach
// plate in the first normal combat with four steps that advance only from the combat's own committed
// events (pure reducer below): 1) play a card on an enemy, 2) disrupt a mechanism, 3) gain Smart
// Salvage, 4) finish the fight. The plate never feeds input into combat (pointer-events only on its
// own buttons). Completion lives in profile.tutorials[TUTORIAL_ID] = { state, version }.
import { h, onTap } from './dom.js';
import { t } from '../localization/i18n.js';

export const TUTORIAL_ID = 'combat';
export const TUTORIAL_VERSION = 2;
export const TUTORIAL_STEPS = ['drag', 'disrupt', 'salvage', 'workshop'];

/** Should the tutorial start for this combat? (first normal fight; not done for this version) */
export function shouldStartTutorial(profile, combat, { force = false } = {}) {
  if (!combat || combat.context !== 'normal') return false;
  if (force) return true;
  const rec = profile?.tutorials?.[TUTORIAL_ID];
  return !rec || (rec.version || 0) < TUTORIAL_VERSION;
}

/** Pure reducer: committed combat events -> next step index (TUTORIAL_STEPS.length = done). */
export function advanceTutorial(step, events) {
  let s = step;
  for (const ev of events) {
    if (s >= TUTORIAL_STEPS.length) break;
    const k = TUTORIAL_STEPS[s];
    if (k === 'drag' && ev.type === 'card:played' && ev.target) s++;
    else if (k === 'disrupt' && (ev.type === 'mechanism:disrupted' || ev.type === 'mechanism:disabled')) s++;
    else if (k === 'salvage' && ev.type === 'salvage:gained' && ev.added > 0) s++;
    else if (k === 'workshop' && ev.type === 'combat:victory') s++;
  }
  return s;
}

export class CombatCoach {
  /** @param {{layer:HTMLElement, onFinish:(state:'completed'|'skipped'|'seen')=>void, audio?:any}} o */
  constructor({ layer, onFinish, audio }) {
    this.layer = layer; this.onFinish = onFinish; this.audio = audio;
    this.step = 0; this.el = null; this.finished = false;
  }
  start() { this.step = 0; this.finished = false; this.#render(); }
  onEvents(events) {
    if (this.finished || !this.el) return;
    const before = this.step;
    this.step = advanceTutorial(this.step, events);
    if (events.some((e) => e.type === 'combat:defeat')) { this.#finish('seen'); return; }
    if (this.step !== before) { this.audio?.play('objective_chime'); this.#render(); }
  }
  #render() {
    const done = this.step >= TUTORIAL_STEPS.length;
    const steps = TUTORIAL_STEPS.map((k, i) => h('li', { class: i < this.step ? 'done' : i === this.step ? 'now' : '', 'data-testid': `tut-step-${k}`, 'data-state': i < this.step ? 'done' : i === this.step ? 'now' : 'todo' },
      h('b', {}, `${i < this.step ? '✓' : i + 1}. ${t(`tut2.${k}.title`)}`), i === this.step ? h('small', {}, t(`tut2.${k}`)) : null));
    const btn = (label, test, fn, cls = '') => onTap(h('button', { class: `btn ${cls}`, type: 'button', 'data-testid': test }, label), (e) => { e?.stopPropagation?.(); fn(); });
    const body = h('div', { class: 'plate coach', 'data-testid': 'combat-tutorial', 'data-step': String(this.step), 'data-version': String(TUTORIAL_VERSION) },
      h('div', { class: 'coach-h' }, t('tut2.title')),
      h('ol', {}, ...steps),
      h('div', { class: 'coach-btns' }, done ? btn(t('tut2.done'), 'btn-tut-done', () => this.#finish('completed'), 'primary') : btn(t('tut2.skip'), 'btn-tut-skip', () => this.#finish('skipped'))));
    if (this.el) this.el.replaceWith(body); else this.layer.appendChild(body);
    this.el = body;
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

/** Help / Codex: the same steps as a static guide (reopenable at any time). */
export function combatGuideBody() {
  return [
    h('ol', { class: 'help-steps', 'data-testid': 'help-steps' }, ...TUTORIAL_STEPS.map((k) => h('li', {}, h('b', {}, t(`tut2.${k}.title`)), ' — ', t(`tut2.${k}`)))),
    h('p', {}, t('tut2.damage')),
    h('p', { class: 'dim' }, t('tut2.belt')),
  ];
}
