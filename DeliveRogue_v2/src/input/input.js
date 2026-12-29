// Floating joystick (touch / mouse) + keyboard. Coordinates are logical stage pixels.
import { clamp } from '../core/math.js';
export class Input {
  constructor(el, toLogical, cfg) { this.el = el; this.map = toLogical; this.cfg = cfg; this.id = null; this.keys = new Set(); this.x = 0; this.y = 0; this.dx = 0; this.dy = 0; this.enabled = false; this.used = 0; this.onKey = null; this.H = 640;
    el.addEventListener('pointerdown', e => this.down(e)); addEventListener('pointermove', e => this.move(e)); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => this.up(e)); addEventListener('blur', () => this.release());
    addEventListener('keydown', e => { if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.code; if (this.enabled && /^(Arrow|Space)/.test(k)) e.preventDefault(); if (!e.repeat && this.onKey) this.onKey(k, e); this.keys.add(k); }); addEventListener('keyup', e => this.keys.delete(e.code)); el.addEventListener('contextmenu', e => e.preventDefault()); }
  get r() { return 32 * this.cfg().joySize; }
  home() { const r = this.r; return [this.cfg().left ? 360 - r - 18 : r + 18, this.H - r - 8]; }
  down(e) { if (!this.enabled || this.id !== null || (e.pointerType === 'mouse' && e.button)) return; const [x, y] = this.map(e.clientX, e.clientY); this.id = e.pointerId; const r = this.r; if (this.cfg().joyFixed) { [this.x, this.y] = this.home(); } else { this.x = clamp(x, r + 4, 356 - r); this.y = clamp(y, r + 60, this.H - r * .7); } this.set(x, y); e.preventDefault(); }
  move(e) { if (e.pointerId !== this.id) return; const [x, y] = this.map(e.clientX, e.clientY); this.set(x, y); }
  set(x, y) { let dx = x - this.x, dy = y - this.y; const d = Math.hypot(dx, dy), r = this.r; if (d > r && !this.cfg().joyFixed) { this.x += dx * (1 - r / d) * .5; this.y += dy * (1 - r / d) * .5; } if (d > r) { dx *= r / d; dy *= r / d; } this.dx = dx / r; this.dy = dy / r; }
  up(e) { if (e.pointerId === this.id) this.release(); }
  release() { this.id = null; this.dx = this.dy = 0; this.keys.clear(); }
  vector() { const K = this.keys, q = (a, b) => K.has(a) || K.has(b); let x = (q('KeyD', 'ArrowRight') ? 1 : 0) - (q('KeyA', 'ArrowLeft') ? 1 : 0), y = (q('KeyS', 'ArrowDown') ? 1 : 0) - (q('KeyW', 'ArrowUp') ? 1 : 0); if (!x && !y && this.id !== null) { const m = Math.hypot(this.dx, this.dy), dz = this.cfg().deadzone; if (m > dz) { const k = Math.min(1, (m - dz) / (.75 - dz)) / m; x = this.dx * k; y = this.dy * k; } } const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (m > .05) this.used++; return { mx: x, my: y }; }
  joy() { const on = this.id !== null; if (!on && !this.enabled) return null; const [hx, hy] = this.home(); return on ? { x: this.x, y: this.y, r: this.r, dx: this.dx, dy: this.dy, on } : { x: hx, y: hy, r: this.r, dx: 0, dy: 0, on }; }
}
