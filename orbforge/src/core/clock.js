// Fixed-step accumulator. Rendering never feeds its own delta into the simulation;
// lost time (blur, long frames) is dropped instead of being caught up without bound.
export class FixedClock {
  constructor(dt, maxTicks) { this.dt = dt; this.maxTicks = maxTicks; this.acc = 0; }
  reset() { this.acc = 0; }
  // returns how many fixed ticks must run now
  advance(realDt, speed = 1) {
    const cap = this.maxTicks * Math.max(1, speed);
    this.acc += Math.min(realDt, 0.1) * speed;
    let n = Math.floor(this.acc / this.dt + 1e-9);
    if (n > cap) { n = cap; this.acc = 0; } else this.acc -= n * this.dt;
    return n;
  }
  get alpha() { return Math.max(0, Math.min(1, this.acc / this.dt)); }
}
