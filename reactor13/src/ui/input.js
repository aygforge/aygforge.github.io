// One delegated listener set. Held keys never repeat an action; pointer clicks release focus so Space stays bound to Pulse.
import { DISPLAY_GATES } from '../render/ringGeometry.js';

export function bindInput(app) {
  const root = document.body;
  const fire = (el) => { if (el.getAttribute('aria-disabled') === 'true') { app.audio.play('deny'); if (el.dataset.why) app.toast(el.dataset.why, 'warn', 2600); return; } app.act(el.dataset.act, el.dataset); };
  root.addEventListener('click', (e) => {
    app.audio.unlock(); const el = e.target.closest?.('[data-act]'); if (!el) return; fire(el);
    if (e.detail > 0 && app.ui.screen === 'reactor' && !app.ui.modal && !app.ui.popover) document.activeElement?.blur?.();
  });
  const setFrom = (e) => { const el = e.target; const k = el.dataset?.set; if (!k) return; app.setSetting(k, el.type === 'checkbox' ? el.checked : Number(el.value)); };
  root.addEventListener('change', setFrom);
  root.addEventListener('input', (e) => { if (e.target.type === 'range') { const o = e.target.parentElement.querySelector('output'); if (o) o.textContent = `${e.target.value}%`; if (e.target.dataset.set !== 'uiScale') setFrom(e); } });
  root.addEventListener('mousemove', (e) => { at = `${e.clientX},${e.clientY}`; const el = tipOf(e); if (el) app.showTip(el); });
  const tipOf = (e) => e.target.closest?.('[data-tip]');
  let at = '';
  // A new screen can slide a control under a resting pointer. Only a real move opens a tip.
  root.addEventListener('mouseover', (e) => { const el = tipOf(e); const now = `${e.clientX},${e.clientY}`; const moved = now !== at; at = now; if (el && moved) app.showTip(el); else app.hideTip(); const c = e.target.closest?.('[data-hover]'); if (app.ui.screen === 'reactor') app.setHover(c ? Number(c.dataset.hover) : -1); });
  root.addEventListener('focusin', (e) => { if (!e.target.matches?.(':focus-visible')) return; const el = tipOf(e); if (el) app.showTip(el); else app.hideTip(); const c = e.target.closest?.('[data-hover]'); if (c) app.setHover(Number(c.dataset.hover)); });
  root.addEventListener('mousedown', (e) => { at = `${e.clientX},${e.clientY}`; });
  document.addEventListener('scroll', () => app.hideTip(), true);
  document.addEventListener('keydown', (e) => {
    app.audio.unlock();
    if (app.ui.binding) { e.preventDefault(); app.bindKey(e.code); return; }
    const typing = e.target.matches?.('input[type=text]'); const onButton = e.target.closest?.('button, input, [role=dialog] a');
    if (e.repeat && (e.code === 'Space' || e.code === 'Enter') && !typing) { e.preventDefault(); return; }
    if (e.code === 'Escape') { e.preventDefault(); if (app.ui.modal) app.close(); else if (app.ui.popover) app.act('closePop'); else if (app.ui.screen === 'reactor') app.open('pause'); else if (app.ui.screen === 'brief') app.go('map'); else if (['map', 'blueprints', 'archive', 'glossary', 'records', 'mastery'].includes(app.ui.screen)) app.go('title'); return; }
    if (e.code === 'Tab' && app.ui.modal) { const f = [...document.querySelectorAll('#modalBox button, #modalBox input')].filter((x) => x.offsetParent); const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus(); } return; }
    if (typing || e.repeat || e.ctrlKey || e.metaKey || e.altKey || app.ui.modal || app.ui.screen !== 'reactor') return;
    const k = app.state.settings.keys; const hit = Object.keys(k).find((n) => k[n] === e.code); if (!hit) return;
    if (e.code === 'Space' && onButton) return; // a focused button keeps its native Space behaviour
    e.preventDefault(); const g = ['gate1', 'gate2', 'gate3'].indexOf(hit);
    if (hit === 'scan') app.act('scan'); else if (g >= 0) app.act('commit', { gate: DISPLAY_GATES[g] }); else if (hit === 'breakdown') app.setSetting('showBreakdown', !app.state.settings.showBreakdown); else { const el = document.querySelector(`#ui [data-act="${hit}"]`); if (el) fire(el); }
  });
}
