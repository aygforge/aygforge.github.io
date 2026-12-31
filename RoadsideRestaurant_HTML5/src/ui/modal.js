// Tek modal yığını: açık panel varken simülasyon durur, dünya girdi almaz.
import { h, pic, t } from './dom.js';

export class Modals {
  constructor(root, app) { this.root = root; this.app = app; this.stack = []; root.addEventListener('keydown', (e) => this.trap(e)); }
  get open() { return this.stack.length > 0; }
  get top() { return this.stack[this.stack.length - 1] || null; }
  // def: {id, title(), icon, body(m), foot?(m), wide, closable, onClose}
  show(def, replace = false) {
    if (replace || this.open) this.dispose();
    const m = { ...def, ret: document.activeElement, state: def.state || {} };
    m.refresh = () => this.render(m); m.close = () => this.close(m);
    this.stack = [m]; try { this.render(m, true); } catch (e) { this.stack = []; if (m.el) m.el.remove(); throw e; } this.app.sfx('open'); this.app.onModal(true); return m;
  }
  dispose() { const m = this.top; if (!m) return; this.stack = []; if (m.el) m.el.remove(); if (m.onClose) m.onClose(); }
  close(m = this.top) { if (!m || m !== this.top) return; if (m.closable === false) return; const ret = m.ret; this.dispose(); this.app.sfx('close'); this.app.onModal(false); if (m.after) m.after(); else if (ret && ret.focus && document.contains(ret) && ret !== document.body) ret.focus({ preventScroll: true }); }
  force() { if (this.top) { this.top.closable = true; this.close(); } }
  render(m, first = false) {
    const old = m.el, keep = [], fk = !first && document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    if (old) old.querySelectorAll('[data-scroll]').forEach((e) => keep.push([e.dataset.scroll, e.scrollTop, e.scrollLeft]));
    const tt = m.title ? m.title() : '';
    const el = h('div', { class: 'veil ' + (m.kind || ''), data: { modal: m.id } },
      h('section', { class: `panel ${m.wide ? 'wide' : ''} ${m.cls || ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': tt },
        tt ? h('header', { class: 'phead' }, m.icon ? pic(m.icon, 30) : null, h('h2', {}, tt), m.head ? m.head(m) : null, m.closable === false ? null : h('button', { type: 'button', class: 'btn x', 'aria-label': t('ui.close'), data: { key: '__x' }, onclick: () => m.close() }, pic('ui:close', 24))) : null,
        m.tabs ? h('nav', { class: 'tabs', role: 'tablist', data: { scroll: 'tabs' } }, m.tabs(m).map(([id, label, ic, dot]) => h('button', { type: 'button', role: 'tab', class: 'tab ' + (m.state.tab === id ? 'on' : ''), 'aria-selected': String(m.state.tab === id), data: { key: 'tab-' + id }, onclick: () => { m.state.tab = id; m.state.sel = null; this.app.sfx('click'); m.refresh(); const b = m.el.querySelector('[data-scroll=body]'); if (b) b.scrollTop = 0; } }, ic ? pic(ic, 22) : null, h('span', {}, label), dot ? h('i', { class: 'dot', 'aria-label': t('ui.new') }) : null))) : null,
        h('div', { class: 'pbody', data: { scroll: 'body' } }, m.body(m)), m.foot ? h('footer', { class: 'pfoot' }, m.foot(m)) : null));
    m.el = el; if (old) old.replaceWith(el); else this.root.appendChild(el);
    if (!first) el.classList.add('still');
    for (const [k, a, b] of keep) { const e = el.querySelector(`[data-scroll="${k}"]`); if (e) { e.scrollTop = a; e.scrollLeft = b; } }
    const on = el.querySelector('.tab.on'), bar = on && on.parentElement; if (bar && (on.offsetLeft < bar.scrollLeft || on.offsetLeft + on.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2; // seçili sekme hep görünür
    const f = (fk && [...el.querySelectorAll('[data-key]')].find((q) => q.dataset.key === fk && !q.disabled)) || (first || fk ? el.querySelector('[data-focus]') || el.querySelector('.pbody button:not(:disabled), .pbody input') || el.querySelector('button') : null);
    if (f) f.focus({ preventScroll: true });
  }
  trap(e) {
    if (e.key !== 'Tab' || !this.top) return;
    const l = [...this.top.el.querySelectorAll('button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]')].filter((q) => q.offsetParent); if (!l.length) return;
    const i = l.indexOf(document.activeElement); e.preventDefault(); e.stopPropagation(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
  }
}
export function confirmBox(app, { title, text, yes, no, icon = 'ui:warn', tone = 'green', on, back = null }) {
  const m = app.modals.show({ id: 'confirm', title: () => title, icon, cls: 'small', body: () => h('p', { class: 'lead' }, text), foot: () => [h('button', { type: 'button', class: 'btn', data: { key: 'no' }, onclick: () => { m.close(); if (back) back(); } }, h('span', {}, no || t('ui.cancel'))), h('button', { type: 'button', class: 'btn btn-' + tone, 'data-focus': '', data: { key: 'yes' }, onclick: () => { m.after = null; m.close(); on(); } }, h('span', {}, yes || t('ui.ok')))] });
  if (back) m.after = back; return m;
}
