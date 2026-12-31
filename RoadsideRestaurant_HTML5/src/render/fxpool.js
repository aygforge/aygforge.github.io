// Havuzlu parçacıklar ve uçan etiketler (görsel; sim RNG'sine dokunmaz).
import { FX } from '../art/fx.js';
import { spr } from './sprites.js';
import { localRng } from '../core/util.js';

const rnd = localRng(90210);
export class FxPool {
  constructor() { this.p = Array.from({ length: 150 }, () => ({ on: false })); this.max = 150; this.t = Array.from({ length: 24 }, () => ({ on: false })); this.i = 0; }
  quality(q) { this.max = q === 'low' ? 60 : 150; for (let i = this.max; i < this.p.length; i++) this.p[i].on = false; }
  add(fx, map, x, y, o = {}) {
    for (let k = 0; k < this.max; k++) {
      this.i = (this.i + 1) % this.max; const q = this.p[this.i]; if (q.on) continue;
      Object.assign(q, { on: true, fx, map, x, y, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, life: 0, max: o.life || 0.5, z: o.z || 0, loop: o.loop || 0 }); return q;
    }
    return null;
  }
  burst(fx, map, x, y, n, sp = 18, o = {}) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283; this.add(fx, map, x + Math.cos(a) * 3, y + Math.sin(a) * 2, { vx: Math.cos(a) * sp * (0.5 + rnd()), vy: Math.sin(a) * sp * 0.5 - sp * 0.5, life: 0.35 + rnd() * 0.35, ...o }); } }
  label(map, x, y, text, tone = '#fff3d2', icon = null) {
    let q = this.t.find((l) => !l.on); if (!q) { q = this.t.reduce((a, b) => (a.life > b.life ? a : b)); }
    let dy = 0; for (const l of this.t) if (l.on && l.map === map && Math.abs(l.x - x) < 40 && l.life < 0.5 && Math.abs(l.y0 - y + l.dy) < 60) dy += 12;
    Object.assign(q, { on: true, map, x, y0: y, dy: -dy, text, tone, icon, life: 0 });
  }
  clear() { for (const q of this.p) q.on = false; for (const q of this.t) q.on = false; }
  tick(dt) {
    for (const q of this.p) if (q.on) { q.life += dt; if (q.life >= q.max) { q.on = false; continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    for (const q of this.t) if (q.on) { q.life += dt; if (q.life > 1.5) q.on = false; }
  }
  frame(q) { return q.loop ? Math.floor(q.life * q.loop) & 3 : Math.min(3, Math.floor((q.life / q.max) * 4)); }
}
export const fxSpr = (id, f) => spr(`fx.${id}.${f}`, () => FX[id](f));
export { rnd as fxRnd };
