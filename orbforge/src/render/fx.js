// Pooled particles, rings and floating numbers. The budget follows the quality setting; combat numbers win over sparks.
import { EL } from '../data/elements.js';
import { glow, rgba, lite, flat, poly, line, bolt, glyph, mk } from './gfx.js';
export const BUDGET = { low: 80, mid: 160, high: 240 };
const sprites = new Map();
function dot(c) { let s = sprites.get(c); if (!s) { s = mk(32, 32); glow(s.getContext('2d'), 16, 16, 16, c, 1); const g = s.getContext('2d'); g.fillStyle = rgba(lite(c, 0.7), 0.95); g.beginPath(); g.arc(16, 16, 3.6, 0, 7); g.fill(); sprites.set(c, s); } return s; }
export class Fx {
  constructor(q = 'high') { this.max = BUDGET[q]; this.p = []; this.free = []; this.rings = []; this.arcs = []; this.txt = []; this.seed = 1; this.scale = 1; this.flash = true; this.nums = true; this.drops = 0; }
  setQuality(q) { this.max = BUDGET[q]; }
  r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; } // visual only
  get count() { return this.p.length; }
  add(x, y, vx, vy, life, size, c, kind = 0, grav = 0, drag = 0) {
    if (this.p.length >= this.max) { this.drops++; return; } const q = this.free.pop() || {}; q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.t = 0; q.life = life; q.size = size; q.c = c; q.kind = kind; q.grav = grav; q.drag = drag; q.rot = this.r() * 6; this.p.push(q);
  }
  burst(x, y, c, n, sp = 90, size = 7, kind = 0, grav = 160, life = 0.5) { n = Math.round(n * Math.min(1, this.max / 160)); for (let i = 0; i < n; i++) { const a = this.r() * 6.283, v = sp * (0.35 + this.r() * 0.75); this.add(x, y, Math.cos(a) * v, Math.sin(a) * v - sp * 0.25, life * (0.6 + this.r() * 0.6), size * (0.6 + this.r() * 0.7), c, kind, grav, 1.5); } }
  ring(x, y, r, c, life = 0.4, w = 4, flatY = 0.45, fill = false) { if (this.rings.length > 40) this.rings.shift(); this.rings.push({ x, y, r, c, t: 0, life, w, fy: flatY, fill }); }
  arc(x1, y1, x2, y2, c, w = 3, life = 0.18, beam = false) { if (this.arcs.length > 30) this.arcs.shift(); this.arcs.push({ x1, y1, x2, y2, c, w, t: 0, life, beam, s: this.r() * 99 }); }
  text(x, y, s, c, size = 15, o = {}) { if (this.txt.length >= 44) { const i = this.txt.findIndex(q => !q.keep); if (i < 0) return; this.txt.splice(i, 1); } this.txt.push({ x: x + (this.r() - 0.5) * (o.j === undefined ? 14 : o.j), y, s: String(s), c, size, t: 0, life: o.life || 0.8, up: o.up || 34, keep: !!o.keep, icon: o.icon || null }); }
  clear() { this.p.length = this.rings.length = this.arcs.length = this.txt.length = 0; }
  update(dt) {
    for (let i = this.p.length - 1; i >= 0; i--) { const q = this.p[i]; q.t += dt; if (q.t >= q.life) { this.free.push(q); this.p[i] = this.p[this.p.length - 1]; this.p.pop(); continue; } q.vy += q.grav * dt; const d = Math.max(0, 1 - q.drag * dt); q.vx *= d; q.vy *= d; q.x += q.vx * dt; q.y += q.vy * dt; }
    for (const L of ['rings', 'arcs', 'txt']) { const A = this[L]; for (let i = A.length - 1; i >= 0; i--) { A[i].t += dt; if (A[i].t >= A[i].life) A.splice(i, 1); } }
  }
  draw(g) {
    for (const q of this.rings) { const k = q.t / q.life, r = q.r * (0.25 + 0.75 * Math.sqrt(k)), a = 1 - k; g.beginPath(); g.ellipse(q.x, q.y, r, r * q.fy, 0, 0, 7); if (q.fill) { g.fillStyle = rgba(q.c, a * 0.28); g.fill(); } g.lineWidth = q.w * (1 - k * 0.6); g.strokeStyle = rgba(q.c, a * 0.9); g.stroke(); }
    g.globalCompositeOperation = 'lighter';
    for (const q of this.p) { if (q.kind > 1) continue; const k = 1 - q.t / q.life, s = q.size * (q.kind === 1 ? 1 + (1 - k) : 0.4 + 0.6 * k) * 2; g.globalAlpha = q.kind === 1 ? k * 0.45 : k; g.drawImage(dot(q.c), q.x - s / 2, q.y - s / 2, s, s); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (const q of this.p) { if (q.kind < 2) continue; const k = 1 - q.t / q.life; g.save(); g.translate(q.x, q.y); g.rotate(q.rot + q.t * 7); g.globalAlpha = Math.min(1, k * 2); if (q.kind === 2) flat(g, poly(-q.size * 0.6, q.size * 0.4, 0, -q.size, q.size * 0.5, q.size * 0.5), q.c, 0.8); else glyph(g, q.kind === 3 ? 'plus' : 'star', 0, 0, q.size * 2, q.c); g.restore(); }
    for (const q of this.arcs) { const a = 1 - q.t / q.life; if (q.beam) { line(g, `M${q.x1.toFixed(1)} ${q.y1.toFixed(1)}L${q.x2.toFixed(1)} ${q.y2.toFixed(1)}`, rgba(q.c, a * 0.35), q.w * 3); line(g, `M${q.x1.toFixed(1)} ${q.y1.toFixed(1)}L${q.x2.toFixed(1)} ${q.y2.toFixed(1)}`, rgba(lite(q.c, 0.6), a), q.w); } else { g.globalAlpha = a; bolt(g, q.x1, q.y1, q.x2, q.y2, q.c, q.w, q.s + Math.floor(q.t * 30)); g.globalAlpha = 1; } }
  }
  drawText(g, k = 1) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const q of this.txt) { const u = q.t / q.life, pop = u < 0.15 ? 0.7 + u * 3 : 1.15 - Math.min(0.15, (u - 0.15) * 0.6), s = q.size * pop * k; g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; const y = q.y - q.up * (1 - (1 - u) * (1 - u)); g.font = `800 ${s.toFixed(1)}px system-ui, "Segoe UI", Roboto, sans-serif`; g.lineWidth = Math.max(3, s * 0.24); g.strokeStyle = 'rgba(6,10,18,.92)'; g.strokeText(q.s, q.x, y); g.fillStyle = q.c; g.fillText(q.s, q.x, y); if (q.icon) glyph(g, q.icon, q.x - g.measureText(q.s).width / 2 - s * 0.65, y, s, q.c, { ink: 2 }); }
    g.globalAlpha = 1;
  }
}
// Ambient weather per biome, drawn in stage coordinates.
export class Ambient {
  constructor(b, n) { this.b = b; this.n = n; this.p = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) this.p.push({ x: r() * 870, y: r() * 566, z: 0.4 + r() * 0.8, f: r() * 6.28 }); }
  draw(g, t) {
    const b = this.b; for (const q of this.p) { let x = q.x, y = q.y; const z = q.z;
      if (b === 'garden') { x = (x + Math.sin(t * 0.5 + q.f) * 22 + t * 5 * z) % 870; y += Math.sin(t * 0.8 + q.f * 2) * 16; g.globalAlpha = 0.35 + 0.5 * Math.max(0, Math.sin(t * 1.6 + q.f)); const s = 9 * z; g.drawImage(dot('#F4F08A'), x - s, y - s, s * 2, s * 2); }
      else if (b === 'ash') { y = (((y - t * 34 * z) % 566) + 566) % 566; x += Math.sin(t + q.f) * 15; g.globalAlpha = 0.75; const s = 6 * z; g.drawImage(dot('#FF8A3C'), x - s, y - s, s * 2, s * 2); }
      else if (b === 'frost') { y = (y + t * 30 * z) % 566; x = (x + t * 12 * z + Math.sin(t + q.f) * 12) % 870; g.globalAlpha = 0.75; g.fillStyle = '#F2FBFF'; g.beginPath(); g.arc(x, y, 1.9 * z, 0, 7); g.fill(); }
      else if (b === 'storm') { y = (y + t * 560 * z) % 566; x = (((x - t * 150 * z) % 870) + 870) % 870; g.globalAlpha = 0.3; g.strokeStyle = '#C5D0F5'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5 * z, y + 19 * z); g.stroke(); }
      else if (b === 'void') { x += Math.cos(t * 0.4 + q.f) * 26; y += Math.sin(t * 0.5 + q.f) * 20; g.globalAlpha = 0.3 + 0.35 * Math.sin(t + q.f); const s = 8 * z; g.drawImage(dot('#C77BFF'), x - s, y - s, s * 2, s * 2); }
      else { y = (((y - t * 22 * z) % 566) + 566) % 566; g.globalAlpha = 0.6; const s = 6 * z; g.drawImage(dot('#6BFFF0'), x - s, y - s, s * 2, s * 2); }
    } g.globalAlpha = 1;
  }
}
export const elC = e => (EL[e] ? EL[e].c : '#FFFFFF');
export const spriteDot = dot;
