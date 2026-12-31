// Drawing vocabulary of the game. Everything lands on a Pix (palette pixels). Light comes from the upper left everywhere.
import { COL, snap, tone, INK, WHITE, BAYER, blend, rgb } from './pal.js';
import { lastMask } from './pix.js';
export { rgb };
export const TOK = { obs: '#111827', steel: '#294570', steel2: '#3C6897', brass: '#CE993F', brassL: '#EAC35E', brassD: '#784822', aether: '#3FD6C6', arkana: '#9B70E6', gold: '#EAC35E', ink: '#0B0E17', text: '#F5FBFA', bad: '#F0693A' };
const hx = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + hx(x[0] + (y[0] - x[0]) * t) + hx(x[1] + (y[1] - x[1]) * t) + hx(x[2] + (y[2] - x[2]) * t); };
export const rgba = (c, a) => { const x = rgb(c); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; };
// lighter and darker always mean "the next tones of the same ramp"
export const lite = (c, t) => COL[tone(snap(c), Math.round(t * 3.4))];
export const dark = (c, t) => COL[tone(snap(c), -Math.round(t * 3.4))];
export function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
export const poly = (...a) => 'M' + a[0] + ' ' + a[1] + a.slice(2).reduce((s, v, i) => s + (i % 2 ? ' ' + v : 'L' + v), '') + 'Z';
export const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const ell = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
export const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const colC = new Map();
export function col(c) { // '#rrggbb', 'rgba(r,g,b,a)' or a palette index -> [index, alpha]
  if (typeof c === 'number') return [c, 1]; let v = colC.get(c); if (v) return v; if (c[0] === '#') v = [snap(c), 1]; else { const n = c.match(/[\d.]+/g).map(Number); v = [snap('#' + hx(n[0]) + hx(n[1]) + hx(n[2])), n[3] === undefined ? 1 : n[3]]; } if (colC.size > 3000) colC.clear(); colC.set(c, v); return v;
}
// Solid material: three tones, light edge, shadow edge, dark seam against whatever lies below.
export function plate(g, d, c, b, o = {}) {
  if (!g.mask(d)) return; const [i, a] = col(c), M = lastMask(); if (o.ink !== 0 && M.n > 3) g.contour(o.inkC ? col(o.inkC)[0] : undefined, o.seam || 3); const x0 = M.x, y0 = M.y, x1 = M.x + M.w, y1 = M.y + M.h;
  const ga = g.ga; g.ga = ga * a; g.shade(i, [x0, y0, x1, y1], { round: o.round, deep: o.deep, hi: o.l === undefined ? 0.3 : Math.min(0.55, 0.12 + o.l * 0.62), lo: o.d === undefined ? 0.66 : Math.max(0.5, 1.02 - o.d * 0.72), rim: o.rim }); g.ga = ga; void b;
}
export function flat(g, d, c, ink = 0) { if (!g.mask(d)) return; const [i, a] = col(c); if (ink && lastMask().n > 2) g.contour(); g.paint(i, g.ga * a); }
export function line(g, d, c, w, cap = 'round') {
  if (!g.strokeMask(d, w, cap)) return; const [i, a] = col(c), W = w * g.k; if (W >= 2.2 && a === 1 && i !== INK) g.shade(i, [0, 0, 1, 1], { hi: -9, lo: 9e9, deep: 9e9, round: 0 }); else g.paint(i, g.ga * a);
}
// light on a surface: tints what is already there in dithered steps, never paints into empty space
export function glow(g, x, y, r, c, a = 0.8) {
  const [cx, cy] = g.at(x, y), R = r * g.k * 0.8, i = col(c)[0], W = g.w; for (let j = Math.max(0, Math.floor(cy - R)); j < Math.min(g.h, cy + R); j++) for (let k = Math.max(0, Math.floor(cx - R)); k < Math.min(W, cx + R); k++) { const q = j * W + k; if (!g.p[q] || g.keep[q] || (g.cp && !g.cp[q])) continue; const f = 1 - Math.hypot(k + 0.5 - cx, j + 0.5 - cy) / R; if (f <= 0) continue; const s = f * a * g.ga * 2.6 + (R > 9 ? (BAYER[(j & 3) * 4 + (k & 3)] - 0.5) * 0.5 : 0), n = s < 0.5 ? 0 : s < 1.2 ? 0.22 : s < 1.9 ? 0.42 : 0.62; if (n) g.p[q] = blend(g.p[q], i, n); }
}
export function gem(g, x, y, r, c, sides = 6, rot = -Math.PI / 2) { // faceted crystal
  const [cx, cy] = g.at(x, y), R = r * g.k, i = col(c)[0], fx = Math.floor(cx), fy = Math.floor(cy);
  if (R < 1.1) { g.set(fx, fy, tone(i, 1), 1); return; }
  if (R < 2.1) { for (const [a, b, t] of [[0, -1, 2], [-1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 1, -1]]) g.set(fx + a, fy + b, tone(i, t), 1); return; }
  const pts = []; for (let k = 0; k < sides; k++) { const a = rot + k / sides * Math.PI * 2; pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  if (!g.mask(poly(...pts))) return; g.contour(); const step = Math.PI * 2 / sides; g.each((X, Y, q) => { const dx = X + 0.5 - cx, dy = Y + 0.5 - cy, a = Math.atan2(dy, dx), m = (Math.floor((a - rot) / step) + 0.5) * step + rot, k = Math.cos(m + Math.PI * 0.72), d = Math.hypot(dx + R * 0.12, dy + R * 0.15) / R; const t = d < 0.42 ? (k > 0 ? 2 : 1) : k > 0.55 ? 1 : k > -0.35 ? 0 : k > -0.8 ? -1 : -2; g.p[q] = tone(i, t); });
  const sx = Math.floor(cx - R * 0.36), sy = Math.floor(cy - R * 0.42); g.set(sx, sy, WHITE, 1); if (R > 5) g.set(sx + 1, sy, WHITE, 1);
}
