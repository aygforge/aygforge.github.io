// Bounded, purely cosmetic effects. Nothing here can create coins or touch game state.
import { CELL_H, PLOTS } from '../data/plots.js';
import { cellCenter } from './gridGeometry.js';
import { blit } from './assetCache.js';
import { clamp, easeOut, ell, leaf, TAU } from './draw.js';

export const FX_CAP = Object.freeze({ normal: 180, low: 60 });
const BITS = { wheat: ['#ffd866', '#e2a63a', '#fff0b0'], carrot: ['#8fc456', '#5f9a3c', '#f08a2c'], strawberry: ['#7fb44b', '#e3322f', '#fff6e0'], pumpkin: ['#6fa53f', '#f08a24', '#ffc93d'], sunflower: ['#ffc62e', '#e79d1f', '#6fa53f'], apple: ['#8abb52', '#5b923b', '#e0453b'] };
/** Ground point of a tile: where its plant is rooted. */
export const GROUND = 19;
export const groundOf = (plot, cell) => { const p = cellCenter(plot, cell); return { x: p.x, y: p.y + GROUND }; };

export class Effects {
  constructor() { this.items = []; this.low = false; this.gain = null; this.onToken = null; this.rand = Math.random; }
  get cap() { return this.low ? FX_CAP.low : FX_CAP.normal; }
  add(o) { if (this.items.length >= this.cap) return false; o.t = 0; this.items.push(o); return true; }
  clear() { this.items.length = 0; this.gain = null; }
  #bits(x, y, colors, n, power = 1) { for (let i = 0; i < n; i++) this.add({ k: 'bit', x: x + (this.rand() - 0.5) * 26, y: y - 12 - this.rand() * 20, vx: (this.rand() - 0.5) * 150 * power, vy: (-70 - this.rand() * 110) * power, rot: this.rand() * TAU, vr: (this.rand() - 0.5) * 12, s: 3.5 + this.rand() * 3.5, col: colors[i % colors.length], life: 0.45 + this.rand() * 0.25 }); }
  /** One aggregated burst for a whole sweep tick. */
  harvest(cells, total, toolRank, at, screenOf) {
    const n = cells.length, bitsEach = this.low ? 0 : n > 14 ? 2 : n > 6 ? 3 : 5;
    for (const h of cells) {
      const g = groundOf(h.plot, h.cell), crop = PLOTS[h.plot].cropId;
      if (!this.low) this.add({ k: 'ghost', crop, x: g.x, y: g.y, dir: g.x < at.x ? -1 : 1, life: 0.26, delay: Math.min(0.09, Math.hypot(g.x - at.x, g.y - at.y) / 2600) });
      this.#bits(g.x, g.y, BITS[crop], bitsEach, 1 + toolRank * 0.07);
    }
    const tokens = this.low ? 0 : clamp(Math.ceil(n / 2), n > 1 ? 2 : 1, 6);
    for (let i = 0; i < tokens; i++) { const h = cells[Math.floor((i * n) / tokens)], g = groundOf(h.plot, h.cell), s = screenOf(g.x, g.y - 20); this.add({ k: 'token', crop: PLOTS[h.plot].cropId, x0: s.x, y0: s.y, bend: (this.rand() - 0.5) * 120, life: 0.6 + i * 0.05 }); }
    if (this.gain && this.gain.t < 0.4) { this.gain.total += total; this.gain.t = 0; this.gain.pop = 1; this.gain.x = at.x; this.gain.y = at.y; }
    else this.gain = { total, x: at.x, y: at.y, t: 0, pop: 1 };
  }
  helper(plot, cell) { const g = groundOf(plot, cell), crop = PLOTS[plot].cropId; if (!this.low) this.add({ k: 'ghost', crop, x: g.x, y: g.y, dir: 1, life: 0.26, delay: 0.05 }); this.#bits(g.x, g.y, BITS[crop], this.low ? 0 : 3, 0.7); this.add({ k: 'coin', x: g.x, y: g.y - 26, life: 0.7 }); }
  sparkle(plot, cell) { if (this.low) return; const g = groundOf(plot, cell); this.add({ k: 'spark', x: g.x + 13, y: g.y - 34, life: 0.38 }); }
  openPlot(plot) { const p = PLOTS[plot], n = this.low ? 12 : 70; for (let i = 0; i < n; i++) { const x = p.x + this.rand() * p.w, y = p.y + this.rand() * p.h; if (i % 3) this.add({ k: 'puff', x, y, s: 10 + this.rand() * 16, life: 0.6 + this.rand() * 0.4 }); else this.#bits(x, y, BITS[p.cropId], 1, 1.7); } }
  confetti(w, h) { for (let i = 0; i < (this.low ? 0 : 110); i++) this.add({ k: 'conf', x: this.rand() * w, y: -20 - this.rand() * h * 0.5, vx: (this.rand() - 0.5) * 50, vy: 110 + this.rand() * 130, s: 5 + this.rand() * 5, rot: this.rand() * TAU, col: ['#f4cd66', '#e4574f', '#8fc456', '#6fa8ad', '#fff3d0'][i % 5], life: 4 + this.rand() * 2 }); }

  update(dt) {
    const a = this.items; let w = 0;
    for (let i = 0; i < a.length; i++) {
      const o = a[i];
      if (o.delay > 0) { o.delay -= dt; a[w++] = o; continue; }
      o.t += dt;
      if (o.t >= o.life) { if (o.k === 'token') this.onToken?.(); continue; }
      if (o.k === 'bit') { o.vy += 520 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; }
      else if (o.k === 'conf') { o.x += (o.vx + Math.sin(o.t * 3 + o.rot) * 40) * dt; o.y += o.vy * dt; }
      a[w++] = o;
    }
    a.length = w;
    if (this.gain) { this.gain.t += dt; this.gain.pop = Math.max(0, this.gain.pop - dt * 6); if (this.gain.t > 1.05) this.gain = null; }
  }
  /** World-space layer; c is already transformed to world units. */
  drawWorld(c, cache) {
    for (const o of this.items) {
      const k = o.t / o.life;
      if (o.k === 'ghost') { c.save(); c.globalAlpha = 1 - k * k; c.translate(o.x + o.dir * 9 * easeOut(k), o.y - 20 * easeOut(k)); c.rotate(o.dir * 0.42 * k); if (o.crop === 'apple') { c.beginPath(); c.rect(-40, -62, 80, 46); c.clip(); } const s = 1 - k * 0.35; blit(c, cache.crop(o.crop, 3, 0), 0, 0, s); c.restore(); }
      else if (o.k === 'bit') { c.globalAlpha = 1 - k ** 3; leaf(c, o.x, o.y, o.rot, o.s * 1.9, o.s * 0.62, o.col); c.globalAlpha = 1; }
      else if (o.k === 'spark') { const s = Math.sin(k * Math.PI) * 7; c.fillStyle = '#fffbe2'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, R = i % 2 ? s * 0.28 : s; c.lineTo(o.x + Math.cos(a) * R, o.y + Math.sin(a) * R); } c.fill(); }
      else if (o.k === 'puff') { c.globalAlpha = 0.5 * (1 - k); ell(c, o.x, o.y - k * 18, o.s * (0.6 + k), o.s * (0.45 + k * 0.7), '#d9b48e'); c.globalAlpha = 1; }
      else if (o.k === 'coin') { c.globalAlpha = 1 - k ** 4; const y = o.y - 24 * easeOut(k); ell(c, o.x, y + 1, 6.4, 6.4, '#a86b1a'); ell(c, o.x, y, 6.2, 6.2, '#f7cb52'); ell(c, o.x, y, 3.8, 3.8, '#ffe28a'); c.globalAlpha = 1; }
    }
  }
  /** Screen-space layer: tokens, confetti and the single aggregated gain number. */
  drawScreen(c, cache, basket, cam, format) {
    for (const o of this.items) {
      if (o.k === 'token' && !(o.delay > 0)) { const k = o.t / o.life, e = k * k * (3 - 2 * k), x = o.x0 + (basket.x - o.x0) * e + Math.sin(k * Math.PI) * o.bend * 0.5, y = o.y0 + (basket.y - o.y0) * e - Math.sin(k * Math.PI) * 60; blit(c, cache.produce(o.crop), x, y, (1.15 - 0.45 * k) * clamp(cam.scale, 0.85, 1.3)); }
      else if (o.k === 'conf') { c.save(); c.translate(o.x, o.y); c.rotate(o.rot + o.t * 3); c.scale(1, Math.cos(o.t * 6 + o.rot)); c.fillStyle = o.col; c.fillRect(-o.s / 2, -o.s / 3, o.s, o.s * 0.66); c.restore(); }
    }
    const g = this.gain;
    if (g) {
      const s = cam.toScreen(g.x, g.y - CELL_H * 1.1), k = clamp((g.t - 0.45) / 0.6, 0, 1), size = clamp(26 * cam.scale, 22, 38) * (1 + g.pop * 0.22);
      c.save(); c.globalAlpha = 1 - k; c.font = `600 ${size}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * 0.24; c.strokeStyle = '#5b3a1c'; c.fillStyle = '#ffe27a';
      const y = Math.max(size, s.y - 14 - (this.low ? 0 : k * 26)), text = `+${format(g.total)}`; c.strokeText(text, s.x, y); c.fillText(text, s.x, y); c.restore();
    }
  }
}
