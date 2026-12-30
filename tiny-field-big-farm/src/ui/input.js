import { SweepQueue } from '../core/sweep.js';
import { CELL_H, CELL_W, PLOTS } from '../data/plots.js';
import { cellAt, cellCenter } from '../render/gridGeometry.js';

/** Mouse, touch and keyboard -> one SweepQueue. Converts screen to world with the live camera. */
export class FieldInput {
  constructor(canvas, camera, hooks) {
    this.canvas = canvas; this.camera = camera; this.hooks = hooks; this.sweep = new SweepQueue();
    this.pointer = { sx: 0, sy: 0, x: 0, y: 0, inside: false, held: false, id: null, type: 'mouse' };
    this.keyboard = false; this.spaceHeld = false; this.focus = { plot: 0, col: 0, row: 0 };
    const on = (t, e, f, o) => t.addEventListener(e, f, o), p = this.pointer;
    on(canvas, 'pointerdown', (e) => {
      if (e.button !== 0 || p.held || !this.hooks.active()) return;
      e.preventDefault(); canvas.focus({ preventScroll: true }); this.keyboard = false; this.#place(e);
      p.held = true; p.id = e.pointerId; p.type = e.pointerType; try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      this.sweep.press(p.x, p.y, this.hooks.openPlots()); this.hooks.onPress(p);
    });
    on(canvas, 'pointermove', (e) => {
      if (p.held && e.pointerId !== p.id) return;
      this.keyboard = false; p.inside = true; p.type = e.pointerType;
      if (p.held && !(e.buttons & 1)) return this.#release(e); // button was let go somewhere we could not see
      for (const s of p.held && e.getCoalescedEvents ? e.getCoalescedEvents() : []) this.#trace(s);
      this.#trace(e);
    });
    on(canvas, 'pointerup', (e) => { if (e.pointerId === p.id && p.held) { this.#trace(e); this.#release(e); } });
    for (const ev of ['pointercancel', 'lostpointercapture']) on(canvas, ev, (e) => { if (p.held && e.pointerId === p.id) this.cancel(); });
    on(canvas, 'pointerleave', () => { if (!p.held) p.inside = false; });
    on(canvas, 'contextmenu', (e) => e.preventDefault());
    on(canvas, 'keydown', (e) => this.#key(e));
    on(globalThis, 'keyup', (e) => { if (e.code === 'Space' && this.spaceHeld) { this.spaceHeld = false; this.sweep.release(); } });
    on(globalThis, 'keydown', (e) => { if (document.activeElement === document.body && this.hooks.active() && (e.code === 'Space' || e.key.startsWith('Arrow'))) { canvas.focus({ preventScroll: true }); this.#key(e); } });
    on(canvas, 'blur', () => { if (this.spaceHeld) this.cancel(); });
    on(globalThis, 'blur', () => this.cancel());
  }
  #place(e) { const p = this.pointer, w = this.camera.toWorld(e.clientX, e.clientY); p.sx = e.clientX; p.sy = e.clientY; p.x = w.x; p.y = w.y; }
  #trace(e) { this.#place(e); if (this.pointer.held) this.sweep.move(this.pointer.x, this.pointer.y, this.hooks.openPlots()); }
  #release(e) { const p = this.pointer; p.held = false; p.id = null; this.sweep.release(); if (e?.pointerType === 'touch') p.inside = false; }
  get held() { return this.pointer.held || this.spaceHeld; }
  /** Escape, blur, hidden tab, dialogs, pointercancel: nothing may stay pressed. */
  cancel() { const p = this.pointer; if (p.held && p.id !== null) { const id = p.id; p.held = false; p.id = null; try { this.canvas.releasePointerCapture(id); } catch { /* already gone */ } } p.held = false; this.spaceHeld = false; this.sweep.cancel(); }
  /** Re-project after camera movement so the pointer always means what it shows. */
  refresh() {
    const p = this.pointer, w = this.camera.toWorld(p.sx, p.sy);
    if (w.x !== p.x || w.y !== p.y) { p.x = w.x; p.y = w.y; if (p.held) this.sweep.reanchor(w.x, w.y); }
  }
  center() { return cellAt(this.pointer.x, this.pointer.y, this.hooks.openPlots()); }
  #focusPoint() { return cellCenter(this.focus.plot, this.focus.row * PLOTS[this.focus.plot].cols + this.focus.col); }
  #key(e) {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!this.hooks.active()) return;
    if (dir) {
      e.preventDefault(); if (this.keyboard) this.#step(dir); this.keyboard = true; this.pointer.inside = false;
      if (this.spaceHeld) { const c = this.#focusPoint(); this.sweep.move(c.x, c.y, this.hooks.openPlots()); } this.hooks.onFocusCell(this.focus);
    } else if (e.code === 'Space') {
      e.preventDefault(); if (e.repeat || this.spaceHeld || this.pointer.held) return;
      this.keyboard = true; this.pointer.inside = false; this.spaceHeld = true; const c = this.#focusPoint(); this.sweep.press(c.x, c.y, this.hooks.openPlots()); this.hooks.onPress(c);
    }
  }
  /** Next tile in that direction, hopping over lanes to the nearest open field. */
  #step([dx, dy]) {
    const from = this.#focusPoint(); let best = null;
    for (let p = 0; p < this.hooks.openPlots(); p++) for (let id = 0; id < PLOTS[p].cells; id++) {
      const c = cellCenter(p, id), ax = (c.x - from.x) / CELL_W, ay = (c.y - from.y) / CELL_H, along = ax * dx + ay * dy, off = Math.abs(ax * dy) + Math.abs(ay * dx);
      if (along < 0.5 || off > along * 1.5) continue;
      const cost = along + off * 2.5; if (!best || cost < best.cost) best = { cost, plot: p, col: id % PLOTS[p].cols, row: Math.floor(id / PLOTS[p].cols) };
    }
    if (best) this.focus = { plot: best.plot, col: best.col, row: best.row };
  }
}
