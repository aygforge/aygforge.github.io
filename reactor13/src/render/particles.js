// Bounded pool. Particles are visual only.
import { fxRandom } from './theme.js';

export class Particles {
  constructor() { this.pool = []; this.rand = fxRandom(77); this.max = 220; }
  clear() { this.pool.length = 0; }
  /** kind 'path' follows points; kind 'free' uses velocity. */
  add(p) { if (this.pool.length < this.max) this.pool.push({ t: 0, delay: 0, size: 3, ...p }); }
  path(points, color, n, { size = 3, spread = 5, dur = 620, delay = 0 } = {}) {
    for (let i = 0; i < n; i += 1) this.add({ points, color, size: size * (0.6 + this.rand() * 0.8), off: (this.rand() - 0.5) * spread * 2, dur: dur * (0.8 + this.rand() * 0.45), delay: delay + (i / n) * 260 });
  }
  burst(x, y, color, n, { speed = 0.16, dur = 600, size = 3, gravity = 0, up = false } = {}) {
    for (let i = 0; i < n; i += 1) { const a = up ? -Math.PI / 2 + (this.rand() - 0.5) * 0.9 : this.rand() * Math.PI * 2; const v = speed * (0.35 + this.rand()); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity, color, size: size * (0.5 + this.rand()), dur: dur * (0.6 + this.rand() * 0.7) }); }
  }
  steam(x, y, n, scale = 1) { for (let i = 0; i < n; i += 1) this.add({ x: x + (this.rand() - 0.5) * 20 * scale, y, vx: (this.rand() - 0.5) * 0.05 * scale, vy: -(0.05 + this.rand() * 0.09) * scale, color: null, size: (12 + this.rand() * 20) * scale, dur: 1100 + this.rand() * 900, delay: i * 26 }); }
  step(dt) {
    let w = 0;
    for (const p of this.pool) { if (p.delay > 0) p.delay -= dt; else { p.t += dt; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 0) * dt; } } if (p.t < p.dur) this.pool[w++] = p; }
    this.pool.length = w;
  }
  draw(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of this.pool) {
      if (p.delay > 0) continue;
      const k = p.t / p.dur; let { x, y } = p;
      if (p.points) { const e = k * k * (3 - 2 * k); const f = e * (p.points.length - 1); const i = Math.min(p.points.length - 2, Math.floor(f)); const q = f - i; const [a, b] = [p.points[i], p.points[i + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; x = a[0] + (b[0] - a[0]) * q - ((b[1] - a[1]) / len) * p.off; y = a[1] + (b[1] - a[1]) * q + ((b[0] - a[0]) / len) * p.off; }
      if (p.color === null) { ctx.globalAlpha = 0.09 * Math.sin(Math.PI * k); ctx.fillStyle = '#cfe6e4'; ctx.beginPath(); ctx.arc(x, y, p.size * (0.6 + k), 0, 7); ctx.fill(); continue; }
      const a = Math.sin(Math.PI * Math.min(1, k * 1.05)); ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.22 * a; ctx.beginPath(); ctx.arc(x, y, p.size * 2.6, 0, 7); ctx.fill(); ctx.globalAlpha = 0.95 * a; ctx.beginPath(); ctx.arc(x, y, p.size, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}
