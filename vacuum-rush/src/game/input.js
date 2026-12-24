// Joystick (default), relative drag or finger-follow; keyboard always works on desktop. One pointer steers at a time.
import { clamp } from '../core/util.js';
const KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
export const SENS = 1.55, LEAD = 78;
export class Input {
  constructor(el, stick) {
    this.el = el; this.stick = stick; this.knob = stick?.querySelector('.knob'); this.mode = 'stick'; this.sx = this.sy = 0; if (stick) this.#bindStick(stick); this.id = null; this.keys = new Set(); this.enabled = false; this.view = null; this.tx = this.ty = 0; this.used = 0;
    const on = (t, f, o) => el.addEventListener(t, f, o);
    on('pointerdown', (e) => { if (!this.enabled || this.mode === 'stick' || this.id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return; e.preventDefault(); this.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointers cannot be captured */ } const v = this.view.sim.vac; this.lx = e.clientX; this.ly = e.clientY; this.tx = v.x; this.ty = v.y; if (this.follow) this.#abs(e); });
    on('pointermove', (e) => { if (e.pointerId !== this.id || !this.enabled) return; if (this.follow) { this.#abs(e); return; } const u = this.view.unit, dx = (e.clientX - this.lx) / u, dy = (e.clientY - this.ly) / u; this.lx = e.clientX; this.ly = e.clientY; this.used += Math.hypot(dx, dy); this.tx += dx * SENS; this.ty += dy * SENS; });
    const end = (e) => { if (e.pointerId === this.id) this.id = null; }; on('pointerup', end); on('pointercancel', end); on('lostpointercapture', end);
    on('contextmenu', (e) => e.preventDefault()); on('touchstart', (e) => { if (this.enabled) e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', (e) => { if (KEYS[e.code] && this.enabled) { this.keys.add(e.code); e.preventDefault(); } }); window.addEventListener('keyup', (e) => this.keys.delete(e.code)); window.addEventListener('blur', () => this.clear());
  }
  #abs(e) { const b = this.el.getBoundingClientRect(), v = this.view; this.tx = v.cam.x + (e.clientX - b.left) / v.unit; this.ty = v.cam.y + (e.clientY - b.top) / v.unit - 26; }
  get follow() { return this.mode === 'follow'; }
  #bindStick(st) {
    const move = (e) => { const b = st.getBoundingClientRect(), R = b.width * 0.31; let x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R; const q = Math.hypot(x, y); if (q > 1) { x /= q; y /= q; } this.sx = x; this.sy = y; this.#knob(R); };
    st.addEventListener('pointerdown', (e) => { if (!this.enabled || this.id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return; e.preventDefault(); this.id = e.pointerId; try { st.setPointerCapture(e.pointerId); } catch { /* synthetic pointers cannot be captured */ } st.classList.add('on'); this.used += 1; move(e); });
    st.addEventListener('pointermove', (e) => { if (e.pointerId === this.id && this.enabled) move(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(t, (e) => { if (e.pointerId === this.id) this.clear(false); });
    st.addEventListener('contextmenu', (e) => e.preventDefault()); st.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }
  #knob(R) { if (this.knob) this.knob.style.transform = `translate(${(this.sx * R).toFixed(1)}px,${(this.sy * R).toFixed(1)}px)`; }
  clear(keys = true) { this.id = null; if (keys) this.keys.clear(); this.sx = this.sy = 0; this.stick?.classList.remove('on'); this.#knob(0); }
  command(sim) {
    if (!this.enabled) return null;
    if (this.keys.size) { let x = 0, y = 0; for (const k of this.keys) { x += KEYS[k][0]; y += KEYS[k][1]; } if (x || y) { this.used += 1; const q = Math.hypot(x, y); return { k: 'dir', x: x / q, y: y / q }; } return null; }
    if (this.id === null) return null;
    if (this.mode === 'stick') { const q = Math.hypot(this.sx, this.sy); if (q < 0.14) return null; const s = Math.min(1, 0.25 + 0.75 * ((q - 0.14) / 0.66)); return { k: 'dir', x: (this.sx / q) * s, y: (this.sy / q) * s }; }
    const v = sim.vac, L = sim.level; let dx = this.tx - v.x, dy = this.ty - v.y; const q = Math.hypot(dx, dy), m = this.follow ? 1e9 : LEAD; if (q > m) { this.tx = v.x + (dx * m) / q; this.ty = v.y + (dy * m) / q; }
    this.tx = clamp(this.tx, 0, L.w); this.ty = clamp(this.ty, 0, L.h); return { k: 'to', x: this.tx, y: this.ty };
  }
}
