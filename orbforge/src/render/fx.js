// Pooled particles, rings and floating numbers. The budget follows the quality setting; combat numbers win over sparks.
import { EL } from '../data/elements.js';
import { hex, q, ring, disc, dith, pline, bolt, puff, light, put, icon } from './live.js';
import { drawText } from './font.js';
export const BUDGET = { low: 80, mid: 160, high: 240 };
export class Fx {
  constructor(q0 = 'high') { this.max = BUDGET[q0]; this.p = []; this.free = []; this.rings = []; this.arcs = []; this.txt = []; this.seed = 1; this.scale = 1; this.flash = true; this.nums = true; this.drops = 0; }
  setQuality(k) { this.max = BUDGET[k]; }
  r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; } // visual only
  get count() { return this.p.length; }
  add(x, y, vx, vy, life, size, c, kind = 0, grav = 0, drag = 0) {
    if (this.p.length >= this.max) { this.drops++; return; } const p = this.free.pop() || {}; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.t = 0; p.life = life; p.size = size; p.c = c; p.kind = kind; p.grav = grav; p.drag = drag; p.rot = this.r() * 6; this.p.push(p);
  }
  burst(x, y, c, n, sp = 90, size = 7, kind = 0, grav = 160, life = 0.5) { n = Math.round(n * Math.min(1, this.max / 160)); for (let i = 0; i < n; i++) { const a = this.r() * 6.283, v = sp * (0.35 + this.r() * 0.75); this.add(x, y, Math.cos(a) * v, Math.sin(a) * v - sp * 0.25, life * (0.6 + this.r() * 0.6), size * (0.6 + this.r() * 0.7), c, kind, grav, 1.5); } }
  ring(x, y, r, c, life = 0.4, w = 4, flatY = 0.45, fill = false) { if (this.rings.length > 40) this.rings.shift(); this.rings.push({ x, y, r, c, t: 0, life, w, fy: flatY, fill }); }
  arc(x1, y1, x2, y2, c, w = 3, life = 0.18, beam = false) { if (this.arcs.length > 30) this.arcs.shift(); this.arcs.push({ x1, y1, x2, y2, c, w, t: 0, life, beam, s: this.r() * 99 }); }
  text(x, y, s, c, size = 15, o = {}) { if (this.txt.length >= 44) { const i = this.txt.findIndex(k => !k.keep); if (i < 0) return; this.txt.splice(i, 1); } this.txt.push({ x: x + (this.r() - 0.5) * (o.j === undefined ? 14 : o.j), y, s: String(s), c, size, t: 0, life: o.life || 0.8, up: o.up || 34, keep: !!o.keep, icon: o.icon || null }); }
  clear() { this.p.length = this.rings.length = this.arcs.length = this.txt.length = 0; }
  update(dt) {
    for (let i = this.p.length - 1; i >= 0; i--) { const p = this.p[i]; p.t += dt; if (p.t >= p.life) { this.free.push(p); this.p[i] = this.p[this.p.length - 1]; this.p.pop(); continue; } p.vy += p.grav * dt; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (const L of ['rings', 'arcs', 'txt']) { const A = this[L]; for (let i = A.length - 1; i >= 0; i--) { A[i].t += dt; if (A[i].t >= A[i].life) A.splice(i, 1); } }
  }
  draw(g) {
    for (const o of this.rings) { const k = o.t / o.life, r = o.r * (0.25 + 0.75 * Math.sqrt(k)) / 2, w = Math.max(1, Math.round(o.w * (1 - k) / 2 + 0.4)), x = q(o.x), y = q(o.y); if (o.fill) disc(g, x, y, r, r * o.fy, dith(g, o.c, (1 - k) * 0.5)); ring(g, x, y, r, r * o.fy, w, k > 0.82 ? hex(o.c, -2) : k > 0.6 ? hex(o.c, -1) : k < 0.18 ? hex(o.c, 2) : hex(o.c)); }
    for (const p of this.p) { // sparks cool down along their colour ramp and shrink
      const u = p.t / p.life, x = q(p.x), y = q(p.y);
      if (p.kind === 0) { const s = Math.max(1, Math.round(p.size * 0.42 * (1 - u * 0.75))); g.fillStyle = hex(p.c, u < 0.16 ? 3 : u < 0.4 ? 1 : u < 0.72 ? 0 : -2); if (s > 2) { g.fillRect(x - (s >> 1), y - (s >> 1) + 1, s, s - 2); g.fillRect(x - (s >> 1) + 1, y - (s >> 1), s - 2, s); } else g.fillRect(x, y, s, s); }
      else if (p.kind === 1) put(g, puff(p.c, Math.max(2, Math.min(9, Math.round(p.size * 0.32 * (1 + u)))), Math.max(1, 4 - Math.floor(u * 4))), x, y);
      else if (p.kind === 2) { const s = Math.max(1, Math.round(p.size * 0.36)); g.fillStyle = hex(p.c, -2); g.fillRect(x, y, s + 1, s + 1); g.fillStyle = hex(p.c, (p.rot + p.t * 9 | 0) & 1 ? 1 : 0); g.fillRect(x, y, s, s); }
      else { const c = hex(p.c, u < 0.3 ? 2 : u > 0.75 ? -2 : 0), s = u > 0.7 ? 1 : 2; g.fillStyle = c; g.fillRect(x - s, y, s * 2 + 1, 1); g.fillRect(x, y - s, 1, s * 2 + 1); if (p.kind === 3 && s > 1) { g.fillRect(x - 1, y - 1, 3, 3); } }
    }
    for (const o of this.arcs) { const u = o.t / o.life, x1 = o.x1 / 2, y1 = o.y1 / 2, x2 = o.x2 / 2, y2 = o.y2 / 2; if (o.beam) { const w = Math.max(1, Math.round(o.w * (1 - u))); pline(g, x1, y1, x2, y2, hex(o.c, -1), w + 2); pline(g, x1, y1, x2, y2, hex(o.c, 1), w); pline(g, x1, y1, x2, y2, hex('#F5FBFA'), Math.max(1, w - 2)); } else if (u < 0.55 || (o.t * 60 | 0) % 2) bolt(g, x1, y1, x2, y2, o.c, u < 0.4 ? 2 : 1, Math.floor(o.s + Math.floor(o.t * 20))); }
  }
  drawText(g, k = 1) { // small figures for everyday hits, the full face for everything that matters
    for (const o of this.txt) { const u = o.t / o.life; if (u > 0.8 && (o.t * 30 | 0) % 2) continue; const s = o.size * k, y = q(o.y - o.up * (1 - (1 - u) * (1 - u))) - (u < 0.1 ? 1 : 0), x = q(o.x), big = s >= 16, w = drawText(g, o.s, x, y, u < 0.08 ? '#FFFFFF' : o.c, { tiny: !big && s < 15.5, bold: big }); if (o.icon) icon(g, o.icon, x - (w >> 1) - 4, y, o.c, { small: 1, ink: 1 }); }
  }
}
// Ambient weather per biome, drawn in stage coordinates.
export class Ambient {
  constructor(b, n) { this.b = b; this.n = n; this.p = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) this.p.push({ x: r() * 870, y: r() * 566, z: 0.4 + r() * 0.8, f: r() * 6.28 }); }
  draw(g, t) {
    const b = this.b, dot = (x, y, s, c) => { g.fillStyle = c; g.fillRect(q(x), q(y), s, s); }; for (const p of this.p) { let x = p.x, y = p.y; const z = p.z, big = z > 0.8 ? 2 : 1;
      if (b === 'garden') { x = (x + Math.sin(t * 0.5 + p.f) * 22 + t * 5 * z) % 870; y += Math.sin(t * 0.8 + p.f * 2) * 16; const a = Math.sin(t * 1.6 + p.f); if (a > -0.2) { if (a > 0.6 && big > 1) light(g, '#D9DE86', q(x), q(y), 5); dot(x, y, 1, hex('#F4E3A0', a > 0.5 ? 1 : -1)); } }
      else if (b === 'ash') { y = (((y - t * 34 * z) % 566) + 566) % 566; x += Math.sin(t + p.f) * 15; dot(x, y, big, hex('#F0693A', Math.sin(t * 6 + p.f) > 0.2 ? 2 : 0)); }
      else if (b === 'frost') { y = (y + t * 30 * z) % 566; x = (x + t * 12 * z + Math.sin(t + p.f) * 12) % 870; dot(x, y, big, hex('#F5FBFA')); }
      else if (b === 'storm') { y = (y + t * 560 * z) % 566; x = (((x - t * 150 * z) % 870) + 870) % 870; const X = q(x), Y = q(y); g.fillStyle = hex('#7FB0E0', z > 0.8 ? 0 : -2); g.fillRect(X, Y, 1, 4); g.fillRect(X - 1, Y + 4, 1, 4); }
      else if (b === 'void') { x += Math.cos(t * 0.4 + p.f) * 26; y += Math.sin(t * 0.5 + p.f) * 20; const a = Math.sin(t + p.f); if (a > -0.4) dot(x, y, big, hex('#C77BFF', a > 0.4 ? 1 : -1)); }
      else { y = (((y - t * 22 * z) % 566) + 566) % 566; const X = q(x), Y = q(y); g.fillStyle = hex('#3FD6C6', big > 1 ? 1 : -1); g.fillRect(X, Y, 1, big + 1); }
    }
  }
}
export const elC = e => (EL[e] ? EL[e].c : '#FFFFFF');
