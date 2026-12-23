// The Grimoire itself: open spread for the title and page screens. Flame licks the left page, rime grows on the right, ink never quite dries.
import { Pix, hex, mix, noise } from './pix.js';
import { ELC } from './fx.js';
export function drawBook(t, o) {
  o = o || {}; const g = new Pix(196, 124), W = Math.PI * 2, s = Math.sin(t * W), N = noise(5, 2, 2); g.push(98, 66);
  // cover and page block
  g.poly([[-92, -34], [-4, -26], [-4, 46], [-92, 40]], '#5b2440', { bev: 3 }); g.poly([[92, -34], [4, -26], [4, 46], [92, 40]], '#5b2440', { bev: 3 }); g.rect(-6, -27, 12, 74, '#42182f', { bev: 3 });
  for (const q of [-1, 1]) { for (const [x, y] of [[88, -31], [88, 37]]) { g.poly([[q * x, y - 5], [q * (x + 5), y - 5], [q * (x + 5), y + 6], [q * (x - 6), y + 6]], '#d9a545', { bev: 1.4 }); } for (let i = 3; i >= 0; i--) g.poly([[0, -30 + i * 0.6], [q * 24, -40 + i], [q * 60, -40 + i], [q * (86 + i * 0.4), -35 + i], [q * (86 + i * 0.4), 34 + i * 1.6], [q * 58, 29 + i * 1.6], [q * 24, 30 + i * 1.6], [0, 41 + i * 1.6]], i ? (i % 2 ? '#cdb585' : '#e2cd9c') : '#f3e6c4', { bev: i ? 1 : 9, z: -0.02 }); }
  for (let y = -30; y < 40; y++) { g.px(-1, y, '#b79a68').px(0, y, '#a5875a').px(1, y, '#c8ae7c'); }
  // left: written lines and a circle; right: lines being written
  const ln = (x0, y, w, c) => { let x = x0; while (x < x0 + w) { const k = 2 + ((x * 3 + y * 7) & 3); g.line(x, y - Math.sin((x - 5) / 26) * 1.4, Math.min(x0 + w, x + k), y - Math.sin((x + k - 5) / 26) * 1.4, c); x += k + 2; } };
  for (let i = 0; i < 4; i++) ln(-76, -27 + i * 5, 26 - i * 2, '#6a4650'); const cx = -30, cy = -6; for (let i = 0; i < 70; i++) { const a = i / 70 * W; g.px(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, '#8a3a4c'); if (i % 2) g.px(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, '#a8604a'); } g.path([[cx, cy - 13], [cx + 11, cy + 7], [cx - 11, cy + 7], [cx, cy - 13]], '#8a3a4c'); g.ell(cx, cy, 3.6, 3.6, '#d23f50'); for (let i = 0; i < 4; i++) ln(-76, 18 + i * 4, 60 - i * 8, '#6a4650');
  const wr = o.write == null ? 1 : o.write; for (let i = 0; i < 9; i++) { const k = Math.max(0, Math.min(1, wr * 9 - i)); if (k > 0) ln(14, -26 + i * 6.4, (56 - (i % 3) * 9) * k, i % 4 === 0 ? '#8a3a4c' : '#5a4a70'); }
  // ink drop
  g.poly([[58, 14 - s], [62, 20], [54, 20]], '#2f2560', { bev: 0.8 }); g.ell(58, 22, 5, 4.4, '#2f2560'); g.px(56, 20, '#8a7ae0'); g.ell(66, 28, 1.6, 1.2, '#2f2560'); g.tube([[58, 26], [59, 31], [58, 36 + s]], 1.6, 0.8, '#2f2560');
  // flame along the left edge
  for (let i = 0; i < 9; i++) { const x = -86 + i * 5.2, y = 34 - i * 0.6, q = Math.sin(t * W + i * 1.7), h = (i < 2 || i > 6 ? 12 : 21) + q * 4 - i; g.poly([[x - 5, y + 3], [x - 4, y - h * 0.4], [x - 1 + q * 2, y - h], [x + 3, y - h * 0.5], [x + 5, y + 3]], '#ff7a2c', { bev: 2, lo: 1 }); g.poly([[x - 2.4, y + 3], [x - 1.4, y - h * 0.25], [x + q, y - h * 0.55], [x + 2.6, y + 3]], '#ffe07a', { bev: 1, lo: 3 }); }
  // rime on the right corner
  for (let i = 0; i < 8; i++) { const x = 86 - i * 4.4, y = -33 - (i % 3), l = 5 + (i * 7 % 6) + (i < 3 ? 5 : 0); g.poly([[x - 2.4, y], [x, y - l], [x + 2.4, y]], '#a8e4ff', { bev: 1, hi: 5 }); if (i < 5) g.poly([[x - 2, y], [x, y + l * 0.9], [x + 2, y]], '#c8f2ff', { bev: 0.8, hi: 5 }); } for (let i = 0; i < 5; i++) { const y = -28 + i * 6; g.poly([[87, y - 2.6], [94 - i, y], [87, y + 2.6]], '#a8e4ff', { bev: 1, hi: 5 }); }
  for (let y = -34; y < 40; y++) for (let x = -84; x < 85; x++) if (N(x, y) > 0.46) { const p = g.get(g.X(x, y), g.Y(x, y)); if (p === hex('#f3e6c4')) g.px(x, y, mix(p, hex('#b8925a'), 0.3)); }
  // embers and glyph motes
  for (let i = 0; i < 14; i++) { const k = (t + i * 0.171) % 1, x = -70 + (i * 37 % 150), y = 24 - k * 84, C = x < -20 ? ELC.fire : x > 30 ? ELC.frost : ELC.arcane; g.px(x + Math.sin(k * 6 + i) * 4, y, C[k < 0.5 ? 1 : 2]); if (k < 0.4) g.px(x + 1 + Math.sin(k * 6 + i) * 4, y, C[1]); }
  g.pop(); return g.finish();
}
// studio and game emblem
export function drawEmblem() { const g = new Pix(64, 64); g.push(32, 32); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; g.px(Math.cos(a) * 29, Math.sin(a) * 29, '#e8b64c').px(Math.cos(a) * 28, Math.sin(a) * 28, '#a8762c'); } g.poly([[-20, -12], [0, -7], [20, -12], [20, 14], [0, 19], [-20, 14]], '#7a2f4c', { bev: 2 }); g.poly([[-17, -13], [-8, -15], [0, -10], [0, 14], [-8, 10], [-17, 11]], '#f3e6c4', { bev: 2.4 }); g.poly([[17, -13], [8, -15], [0, -10], [0, 14], [8, 10], [17, 11]], '#fff3d4', { bev: 2.4 }); for (const y of [-8, -4, 0, 4]) { g.line(-13, y, -4, y + 2, '#8a5a6a'); g.line(4, y + 2, 13, y, '#8a5a6a'); } g.poly([[-1, -28], [5, -17], [1, -9], [-4, -16]], '#ff8a2c', { bev: 1.6 }); g.poly([[0, -20], [2, -15], [0, -11], [-2, -15]], '#ffe07a', { bev: 0.8 }); g.pop(); return g.finish(); }
