import { TICK_MS } from './state.js';

export const MAX_TICKS_PER_FRAME = 5;

/** Fixed-timestep accumulator. Anything beyond 5 ticks (250 ms) of backlog is discarded, never replayed. */
export class FixedClock {
  constructor() { this.acc = 0; this.last = null; }
  /** Forget elapsed real time (after pause, hidden tab, modal...). */
  reset() { this.last = null; this.acc = 0; }
  advance(now) {
    if (this.last === null) { this.last = now; return 0; }
    const dt = Math.max(0, now - this.last);
    this.last = now;
    this.acc += Math.min(dt, TICK_MS * MAX_TICKS_PER_FRAME);
    let n = Math.floor(this.acc / TICK_MS);
    this.acc -= n * TICK_MS;
    if (n > MAX_TICKS_PER_FRAME) n = MAX_TICKS_PER_FRAME;
    return n;
  }
  get alpha() { return this.acc / TICK_MS; }
}
