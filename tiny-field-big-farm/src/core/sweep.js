import { traverseSegment, cellAt } from '../render/gridGeometry.js';
import { MAX_CENTERS_PER_TICK } from './harvest.js';

const MAX_PENDING = 60;
const same = (a, b) => a && b && a.plot === b.plot && a.col === b.col && a.row === b.row;

/**
 * Turns held-pointer samples (world coordinates) into tool centres for the fixed tick.
 * Independent of frame rate: segments between samples are traversed tile by tile.
 * At most 12 unique centres leave per tick; a very fast sweep spills into the next tick(s).
 */
export class SweepQueue {
  constructor() { this.cancel(); }
  press(x, y, openPlots) {
    this.held = true; this.x = x; this.y = y;
    this.#push([cellAt(x, y, openPlots)]);
  }
  move(x, y, openPlots) {
    if (!this.held) return;
    this.#push(traverseSegment(this.x, this.y, x, y, openPlots));
    this.x = x; this.y = y;
  }
  /** The view moved under a still pointer: adopt the new position without sweeping the tiles between. */
  reanchor(x, y) { this.x = x; this.y = y; }
  /** Normal button release: tiles already swept still count. */
  release() { this.held = false; }
  /** Blur, Escape, pointercancel, pause: drop everything. */
  cancel() { this.held = false; this.pending = []; this.x = 0; this.y = 0; }
  #push(cells) {
    for (const c of cells) {
      if (!c || same(c, this.pending.at(-1)) || this.pending.length >= MAX_PENDING) continue;
      this.pending.push(c);
    }
  }
  /** Called once per simulation tick. */
  drain(openPlots) {
    const out = [], seen = new Set();
    while (this.pending.length && out.length < MAX_CENTERS_PER_TICK) {
      const c = this.pending.shift();
      const key = `${c.plot}:${c.col}:${c.row}`;
      if (!seen.has(key)) { seen.add(key); out.push(c); }
    }
    if (this.held && out.length < MAX_CENTERS_PER_TICK) {
      const c = cellAt(this.x, this.y, openPlots); // holding still keeps harvesting as crops ripen
      if (c && !seen.has(`${c.plot}:${c.col}:${c.row}`)) out.push(c);
    }
    return out;
  }
}
