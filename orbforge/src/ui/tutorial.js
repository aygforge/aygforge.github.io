// First-run coach: eight short steps derived from the real run state. Nothing is scripted outside the normal rules.
import { ui } from '../core/i18n.js';
import * as R from '../sim/run.js';
import { h, fill, $ } from './dom.js';
import { btn } from './bits.js';
const STEPS = [
  { k: 'tut1', at: '[data-k="launch"]', done: r => r.tutCasts >= 1 },
  { k: 'tut2', at: '.drawer', ack: true, done: () => false },
  { k: 'tut2b', at: '[data-k="launch"]', done: r => r.tutCasts >= 2 },
  { k: 'tut3', at: '[data-k="merge"]', done: r => r.stats.merges >= 1 || !R.mergeGroups(r, 'all').length },
  { k: 'tut4', at: 'arena', ack: true, done: r => !!r.tutMoved },
  { k: 'tut5', at: '[data-k="battle"]', done: r => r.wave > 1 },
  { k: 'tut6', at: '[data-k="shop"]', done: r => r.wave > 1 && !!r.tutShop },
  { k: 'tut7', at: '[data-k="tabup"]', ack: true, low: true, done: () => false }
];
export const TUT_STEPS = STEPS.length;
export function coach(P, box) {
  const run = P.run; fill(box); if (!run.tutorial || run.tutEnd || P.cast || P.battle || P.paused || run.phase !== 'PREP') return; run.tut = run.tut || 0;
  if (run.wave > 1 && P.panel && P.panel.t === 'shop') run.tutShop = true;
  let g = 0; while (run.tut < STEPS.length && STEPS[run.tut].done(run) && g++ < 9) run.tut++; if (run.wave > 1 && run.tut < 6) run.tut = 6;
  if (run.tut >= STEPS.length) { finish(P); return; } const s = STEPS[run.tut]; if (s.at === 'arena' && P.panel && P.panel.t === 'cast') { P.panel = null; P.renderSide(); P.renderArena(); } const ring = h('div', { class: 'ring' });
  const c = h('div', { class: 'coach panel', role: 'note' }, h('p', null, ui(s.k)), h('div', { class: 'row', style: 'justify-content:space-between;margin-top:.5rem' }, h('span', { class: 'dim num' }, `${run.tut + 1}/${STEPS.length}`), h('div', { class: 'row' }, btn(ui('tutSkip'), () => { run.tut = STEPS.length; run.tutCasts = 99; finish(P); P.render(); }, { k: 'tskip' }), s.ack ? btn(ui('next'), () => { run.tut++; if (s.k === 'tut2') P.panel = null; P.app.saveRun(run); P.render(); }, { cls: 'go', k: 'tnext' }) : null))); box.appendChild(ring); box.appendChild(c); let last = '';
  P.coachPlace = () => { // follows its target, which may still be sliding in
    if (!c.isConnected) { P.coachPlace = null; return; } const L = P.app.L, r = target(P, s), key = r ? [r.left, r.top, r.right, r.bottom].map(Math.round).join() + L.W + L.H : 'x' + L.W + L.H; if (key === last) return; last = key; ring.style.display = r ? '' : 'none'; const o = 5, m = 14, w = c.offsetWidth, H = c.offsetHeight; let x, y;
    if (r) { ring.style.left = r.left - o + 'px'; ring.style.top = r.top - o + 'px'; ring.style.width = r.right - r.left + o * 2 + 'px'; ring.style.height = r.bottom - r.top + o * 2 + 'px'; const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; if (s.low) { x = cx - w / 2; y = L.H * 0.62; } else if (r.right + w + m * 2 < L.W) { x = r.right + m; y = cy - H / 2; } else if (r.left - w - m * 2 > 0) { x = r.left - w - m; y = cy - H / 2; } else { x = cx - w / 2; y = r.top - H - m > L.top ? r.top - H - m : r.bottom + m; } } else { x = (L.W - w) / 2; y = L.top + m; }
    c.style.left = Math.max(6, Math.min(L.W - w - 6, x)) + 'px'; c.style.top = Math.max(L.top + 4, Math.min(L.H - H - 6, y)) + 'px';
  }; P.coachPlace();
}
function target(P, s) {
  if (s.at === 'arena') { const a = P.slotPt(0), b = P.slotPt(5); return { left: Math.min(a[0], b[0]) - 50, right: Math.max(a[0], b[0]) + 50, top: Math.min(a[1], b[1]) - 30, bottom: Math.max(a[1], b[1]) + 40 }; }
  let e = $(s.at, P.app.hudEl); if (s.k === 'tut7' && !e) e = $('[data-k="shop"]', P.app.hudEl); return e ? e.getBoundingClientRect() : null;
}
function finish(P) { const p = P.app.profile; P.run.tutEnd = true; P.run.tut = STEPS.length; if (!p.tutorialDone) { p.tutorialDone = true; P.app.toast(ui('tutDone')); } P.app.saveProfile(); P.app.saveRun(P.run); }
