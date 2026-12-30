// Visual helpers. They walk toward the tile the scheduler will really pick and swing when it pays.
// Timing and income live in core/helpers.js; this file only reads state.
import { HELPER_PERIOD_TICKS, assignedPlot } from '../core/helpers.js';
import { isReady } from '../core/state.js';
import { PLOTS } from '../data/plots.js';
import { groundOf } from './effects.js';

const spotFor = (plot, cell) => { const g = groundOf(plot, cell); return { x: g.x - 20, y: g.y + 9 }; };
export class WorkerActors {
  constructor() { this.list = []; }
  sync(state) {
    while (this.list.length > state.helperSchedule.length) this.list.pop();
    while (this.list.length < state.helperSchedule.length) { const i = this.list.length; this.list.push({ id: i, x: 304 + (i % 3) * 14, y: 30 + (i % 2) * 14, tx: 304, ty: 60, swing: 0, walk: i / 8, face: 1, moving: false }); }
  }
  /** Same search as the scheduler, but tiles already promised to an earlier helper are skipped. */
  plan(state) {
    const taken = new Set(), n = state.unlockedPlotCount;
    for (const h of [...state.helperSchedule].sort((a, b) => a.timer - b.timer || a.id - b.id)) {
      const a = this.list[h.id], start = assignedPlot(h.id, n); let found = null;
      for (let k = 0; k < n && !found; k++) { const p = (start + k) % n, cell = state.plots[p].cells.find((x) => isReady(x) && !taken.has(`${p}:${x.id}`)); if (cell) found = { p, id: cell.id }; }
      if (found) { taken.add(`${found.p}:${found.id}`); const s = spotFor(found.p, found.id); a.tx = s.x; a.ty = s.y; }
      else { const p = PLOTS[start]; a.tx = p.x + 40 + ((h.id * 53) % (p.w - 60)); a.ty = p.y + p.h + 26; }
      a.eta = Math.max(0.12, (h.timer / HELPER_PERIOD_TICKS) * 2.2);
    }
  }
  worked(job) { const a = this.list[job.helper]; if (!a) return; const s = spotFor(job.plot, job.cell); a.x = s.x; a.y = s.y; a.tx = s.x; a.ty = s.y; a.face = 1; a.swing = 0.001; }
  update(dt) {
    for (const a of this.list) {
      if (a.swing > 0) { a.swing += dt / 0.36; if (a.swing >= 1) a.swing = 0; a.moving = false; continue; }
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); a.moving = d > 2;
      if (!a.moving) continue;
      const v = Math.min(d, Math.max(46, d / (a.eta ?? 1)) * dt); a.x += (dx / d) * v; a.y += (dy / d) * v; a.walk = (a.walk + dt * 2.3) % 1; if (Math.abs(dx) > 3) a.face = dx < 0 ? -1 : 1;
    }
  }
}
