// Fixed-step driver: turns arbitrary frame times into whole 1/30 s sim steps, never more than 5 per frame.
import { DT } from './dive.js';
export function createStepper(max = 5) {
  let acc = 0;
  return {
    reset() { acc = 0; },
    advance(dtSec, fn) { acc += Math.min(Math.max(0, dtSec), DT * max); let n = 0; while (acc >= DT - 1e-9 && n < max) { fn(); acc -= DT; n++; } if (acc < 0) acc = 0; return n; },
    get alpha() { return Math.min(1, acc / DT); },
  };
}
