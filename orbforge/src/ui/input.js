// Keyboard and gamepad. Bindings live in settings; text fields always win over shortcuts.
import { moveFocus } from './dom.js';
const ALIAS = { KeyA: 'left', KeyD: 'right' };
const typing = e => e && (e.tagName === 'TEXTAREA' || e.tagName === 'SELECT' || (e.tagName === 'INPUT' && e.type !== 'range' && e.type !== 'checkbox'));
export const keyLabel = c => ({ Space: 'Space', Enter: 'Enter', Escape: 'Esc', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }[c] || c.replace(/^Key|^Digit/, ''));
export class Input {
  // host: { action(name) -> bool, back() -> bool, root() -> focus scope or null, keys() -> bindings }
  constructor(host) {
    this.h = host; this.capture = null; this.pad = {}; this.rep = 0; this.kb = false;
    window.addEventListener('keydown', e => this.key(e)); window.addEventListener('pointerdown', () => { this.kb = false; document.documentElement.classList.remove('kb'); }, true);
    window.addEventListener('click', e => { if (!this.kb && e.detail > 0 && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); }, false);
  }
  useKb() { this.kb = true; document.documentElement.classList.add('kb'); }
  key(e) {
    if (this.capture) { e.preventDefault(); const f = this.capture; this.capture = null; f(e.code); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return; const el = document.activeElement; if (typing(el)) { if (e.code === 'Escape') el.blur(); return; }
    const K = this.h.keys(), btn = el && el !== document.body && el.tagName === 'BUTTON', range = el && el.tagName === 'INPUT'; if (e.code === 'Tab') { this.useKb(); return; }
    if (btn && (e.code === 'Enter' || e.code === 'Space')) return; let act = Object.keys(K).find(k => K[k] === e.code); if (!act && ALIAS[e.code] && !Object.values(K).includes(e.code)) act = ALIAS[e.code];
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (dir && !(range && dir[0])) { const root = this.h.root(); if (root && (dir[1] || (el && el !== document.body && root.contains(el)) || !this.h.aiming())) { this.useKb(); if (moveFocus(root, dir[0], dir[1])) e.preventDefault(); return; } }
    if (range && dir) return; if (e.code === K.pause) { e.preventDefault(); if (el && el !== document.body && this.kb && this.h.aiming()) { el.blur(); return; } this.h.back(); return; }
    if (e.repeat && act !== 'left' && act !== 'right') return; if (act && this.h.action(act)) e.preventDefault();
  }
  poll(dt) {
    const P = navigator.getGamepads ? navigator.getGamepads() : []; let g = null; for (const q of P) if (q && q.connected) { g = q; break; } if (!g) return; const b = i => !!(g.buttons[i] && g.buttons[i].pressed), o = this.pad, on = i => b(i) && !o[i]; const el = document.activeElement;
    const ax = g.axes[0] || 0, ay = g.axes[1] || 0, dx = b(15) ? 1 : b(14) ? -1 : 0, dy = b(13) ? 1 : b(12) ? -1 : Math.abs(ay) > 0.6 ? Math.sign(ay) : 0; this.rep -= dt;
    if (dx || dy || Math.abs(ax) > 0.5) { if (this.rep <= 0) { this.rep = this.held ? 0.13 : 0.32; this.held = true; const root = this.h.root(); if (!dx && !dy && this.h.aiming()) this.h.action(ax > 0 ? 'right' : 'left'); else if (root) { this.useKb(); moveFocus(root, dx || (dy ? 0 : Math.sign(ax)), dx ? 0 : dy); } } } else { this.rep = 0; this.held = false; }
    if (on(0)) { if (el && el !== document.body && el.click) el.click(); else this.h.action('cast'); } if (on(1)) this.h.back(); if (on(2)) this.h.action('cast'); if (on(3)) this.h.action('shop'); if (on(4)) this.h.action('slower'); if (on(5)) this.h.action('faster'); if (on(7)) this.h.action('battle'); if (on(6)) this.h.action('merge'); if (on(9)) this.h.action('pause'); for (let i = 0; i < 16; i++) o[i] = b(i);
  }
}
