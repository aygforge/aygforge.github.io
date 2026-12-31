// Interface skin: frames, logo and marks are painted by the same code that paints the world, on the same palette.
// One interface pixel is an eighth of a rem; every frame is 32x32 of them, corners 8 (windows) or 4 (buttons) wide.
import { mk, plate, flat, line, glow, gem, circ, poly } from '../render/gfx.js';
import { Pix, lastMask } from '../render/pix.js';
import { RAMP as R, INK, WHITE, BAYER, tone, snap, COL } from '../render/pal.js';
import { glyphOf } from '../render/font.js';
const N = 32;
// box(steps): from the outside in; every step is [corner cut, light side, dark side]
function box(steps, fill, extra) {
  const g = new Pix(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const l = Math.min(x, y, N - 1 - x, N - 1 - y), d = Math.min(x, N - 1 - x) + Math.min(y, N - 1 - y); let v = 0, done = false;
    for (let i = 0; i < steps.length; i++) { const [cut, a, b] = steps[i], din = d - i * 2; if (din < cut) { if (i === 0 || din < cut - (cut > 0 ? 1 : 0)) { v = i ? pick(steps[i - 1], x, y) : 0; done = true; break; } } if (l === i || (din === cut - 1 && cut > 0)) { v = pick([cut, a, b], x, y); done = true; break; } }
    g.p[y * N + x] = done ? v : typeof fill === 'function' ? fill(x, y) : fill;
  } if (extra) extra(g); return g;
}
const pick = (s, x, y) => (x + y < N - 1 ? s[1] : s[2]) || 0;
const rivet = (g, x, y, r) => { for (const [a, b, t] of [[0, 0, 5], [1, 0, 4], [0, 1, 4], [1, 1, 2]]) g.set(x + a, y + b, r[t]); };
function button(r, k, ink = INK) { // raised key: light lip on top, two dark rows below
  return box([[2, ink, ink], [1, r[k + 2] || WHITE, r[k - 2]]], r[k], g => { for (let x = 2; x < N - 2; x++) { g.set(x, 1, r[k + 2] || WHITE); g.set(x, N - 2, r[k - 2]); g.set(x, N - 3, r[k - 1]); } for (let y = 2; y < N - 3; y++) { g.set(1, y, r[k + 1]); g.set(N - 2, y, r[k - 1]); } g.set(1, 1, 0 || ink); g.set(N - 2, 1, ink); g.set(1, N - 2, ink); g.set(N - 2, N - 2, ink); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [N - 1, 0], [N - 2, 0], [N - 1, 1], [0, N - 1], [0, N - 2], [1, N - 1], [N - 1, N - 1], [N - 1, N - 2], [N - 2, N - 1]]) g.p[y * N + x] = 0; });
}
export function framePix(name) {
  switch (name) {
    case 'panel': return box([[3, INK, INK], [2, R.brass[5], R.brass[3]], [2, R.brass[4], R.brass[2]], [1, INK, INK], [0, R.steel[2], R.steel[0]]], R.slate[1], g => { for (const [x, y] of [[4, 4], [N - 6, 4], [4, N - 6], [N - 6, N - 6]]) { for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) if ((i === -1 || i === 2) !== (j === -1 || j === 2) || (i > -1 && i < 2 && j > -1 && j < 2)) g.set(x + i, y + j, INK); rivet(g, x, y, R.brass); } });
    case 'card': return box([[2, INK, INK], [1, R.slate[4], R.slate[2]]], R.slate[2], g => { for (let x = 3; x < N - 3; x++) g.set(x, 2, R.slate[3]); });
    case 'cardon': return box([[2, INK, INK], [1, R.aether[6], R.aether[4]], [1, R.aether[4], R.aether[2]]], R.aether[1]);
    case 'cardgold': return box([[2, INK, INK], [1, R.brass[6], R.brass[4]], [1, R.brass[4], R.brass[2]]], R.brass[1]);
    case 'well': return box([[2, INK, R.slate[3]], [1, INK, R.slate[2]]], R.slate[0], g => { for (let x = 2; x < N - 2; x++) g.set(x, 2, INK); });
    case 'btn': return button(R.slate, 3); case 'go': return button(R.aether, 4); case 'gold': return button(R.brass, 5); case 'bad': return button(R.fire, 3);
    case 'off': return button(R.slate, 2); case 'ribbon': return ribbon(); default: throw new Error('frame ' + name);
  }
}
function ribbon() { const g = new Pix(N, N), b = R.brass; for (let y = 5; y < N - 5; y++) { const k = Math.min(y - 5, N - 6 - y), notch = Math.max(0, 6 - Math.abs(y - 15.5) * 0.6 | 0); for (let x = notch; x < N - notch; x++) { const e = k === 0 || x === notch || x === N - 1 - notch; g.p[y * N + x] = e ? INK : k === 1 ? (y < 16 ? b[7] : b[2]) : k === 2 ? (y < 16 ? b[6] : b[3]) : x < notch + 3 || x > N - 4 - notch ? b[3] : b[5]; } } return g; }
export function tilePix() { // workshop wall behind the full-screen pages: quiet plates with a seam and one rivet each
  const g = new Pix(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const o = y < 32 ? 0 : 32, X = (x + o) % 64, Y = y % 32; g.p[y * 64 + x] = Y === 31 || X === 63 ? INK : Y === 0 || X === 0 ? R.slate[2] : (X * 7 + Y * 13) % 61 === 0 && X > 6 ? INK : R.slate[1]; } for (const [x, y] of [[3, 3], [59, 3], [27, 35], [35, 35]]) { g.set(x, y, R.slate[3]); g.set(x + 1, y, R.slate[2]); g.set(x, y + 1, R.slate[2]); g.set(x + 1, y + 1, INK); } return g;
}
export const FRAMES = ['panel', 'card', 'cardon', 'cardgold', 'well', 'btn', 'go', 'gold', 'bad', 'off', 'ribbon'];
let last = 0;
export function installSkin(root, zoom = 2) { // zoom: device pixels per interface pixel, so that nothing has to be stretched
  zoom = Math.max(1, Math.ceil(zoom - 0.01)); if (zoom === last) return; last = zoom; for (const f of FRAMES) root.style.setProperty('--f-' + f, `url(${framePix(f).canvas(zoom).toDataURL()})`); root.style.setProperty('--f-tile', `url(${tilePix().canvas(zoom).toDataURL()})`);
}
// ORBFORGE lettering, built from strokes; the O letters hold two orbs
const LET = {
  O: [66, 'M17 10H49L59 20V60L49 70H17L7 60V20Z'], R: [60, 'M9 74V10H42L52 20V34L42 43H9M34 43L53 73'], B: [59, 'M9 10H40L49 18V30L41 38H9M41 38L52 47V61L42 70H9V10'], F: [52, 'M9 74V10H48M9 40H40'], G: [64, 'M57 24L45 10H17L7 20V60L17 70H47L57 60V43H36'], E: [53, 'M49 10H9V70H49M9 40H41']
};
export function logoPix(w, sub = 'AETHERFALL') { // w pixels wide
  const word = [...'ORBFORGE'], tot = word.reduce((a, c) => a + LET[c][0] + 5, -5), s = (w - 4) / tot, H = Math.round(84 * s) + 4, g = new Pix(w, H + (sub ? 14 : 0)); let x = 0, oi = 0; const top = 2;
  const at = (dy, fn) => { x = 0; for (const c of word) { g.save(); g.translate(2, top + dy).scale(s, s).translate(x, -2); fn(c); g.restore(); x += LET[c][0] + 5; } };
  at(2, c => { if (g.strokeMask(LET[c][1], 15.5, 'butt')) g.each((a, b, i) => { g.p[i] = R.brass[1]; }); });
  at(0, c => { if (!g.strokeMask(LET[c][1], 15.5, 'butt')) return; const M = lastMask(), y0 = top, h = 78 * s; g.each((a, b, i) => { const k = (b - y0) / h + (BAYER[(b & 3) * 4 + (a & 3)] - 0.5) * 0.12; g.p[i] = k < 0.24 ? R.brass[7] : k < 0.46 ? R.brass[6] : k < 0.52 ? R.brass[3] : k < 0.74 ? R.brass[5] : k < 0.95 ? R.brass[4] : R.brass[3]; }); void M; });
  { const o = g.p.slice(), W = g.w, letter = (a, b) => b >= 0 && b < g.h && a >= 0 && a < W && o[b * W + a]; for (let b = 0; b < g.h; b++) for (let a = 0; a < W; a++) if (letter(a, b) && o[b * W + a] !== R.brass[1]) { if (!letter(a, b - 1)) g.p[b * W + a] = WHITE; else if (!letter(a - 1, b) && b < top + 40 * s) g.p[b * W + a] = R.brass[7]; else if (o[(b + 1) * W + a] === R.brass[1]) g.p[b * W + a] = R.brass[2]; } }
  g.outline(INK); { const o = g.p.slice(); for (let b = 0; b < g.h - 1; b++) for (let a = 0; a < g.w; a++) if (o[b * g.w + a] === INK && !o[(b + 1) * g.w + a]) g.p[(b + 1) * g.w + a] = INK; }
  at(0, c => { if (c !== 'O') return; const cl = oi++ ? R.arcane[4] : R.aether[4]; flat(g, circ(33, 40, 16), INK); plate(g, circ(33, 40, 13), COL[cl], 0, { ink: 0, l: 0.35, d: 0.4, round: 1 }); const [cx, cy] = g.at(28, 34); g.set(cx, cy, WHITE); g.set(cx + 1, cy, WHITE); g.set(cx, cy + 1, tone(cl, 2)); });
  if (sub) { const L = [...sub], sp = Math.max(4, Math.round(w / 48)), tw = L.reduce((a, c) => a + glyphOf(c, 1).w, 0) + sp * (L.length - 1); let px = Math.round((w - tw) / 2); const y = H, dots = []; for (const c of L) { const q = glyphOf(c, 1); q.r.forEach((r, j) => r.forEach((v, i) => { if (v) dots.push([px + i, y + j]); })); px += q.w + sp; } for (const [a, b] of dots) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) g.set(a + i, b + j, INK); for (const [a, b] of dots) g.set(a, b, b < y + 5 ? R.aether[6] : R.aether[5]); for (const d of [-1, 1]) { const a = Math.round(w / 2 + d * (tw / 2 + 6)), b = Math.round(w / 2 + d * (w / 2 - 6)), m = y + 5; for (let i = Math.min(a, b); i <= Math.max(a, b); i++) { g.set(i, m - 1, INK); g.set(i, m, R.brass[5]); g.set(i, m + 1, R.brass[2]); g.set(i, m + 2, INK); } g.save(); gem(g, a + d * 1, m + 0.5, 4, COL[R.aether[4]], 4); g.restore(); } }
  return g;
}
export function logoCanvas(w, sub) { return logoPix(w, sub).canvas(); }
// app icon: orb caught in a forge ring
export function appIconPix() {
  const g = new Pix(64, 64), oct = (a, b, c) => poly(a + c, a, b - c, a, b, a + c, b, b - c, b - c, b, a + c, b, a, b - c, a, a + c); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const k = Math.hypot(x - 32, y - 27) / 42 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 0.16; g.p[y * 64 + x] = k < 0.55 ? R.steel[2] : k < 0.85 ? R.steel[1] : R.steel[0]; }
  g.save(); g.scale(0.64, 0.64); flat(g, oct(9, 91, 23), INK); plate(g, oct(12, 88, 22), COL[R.brass[4]], 0, { ink: 0 }); flat(g, oct(22, 78, 17), INK); flat(g, oct(24, 76, 16), COL[R.steel[0]]); glow(g, 50, 50, 44, COL[R.aether[4]], 0.9); flat(g, circ(50, 50, 21), INK); plate(g, circ(50, 50, 19), COL[R.aether[4]], 0, { ink: 0, l: 0.4, d: 0.4, round: 1 }); line(g, 'M35 56C42 45 58 60 66 47', COL[R.arcane[5]], 4); flat(g, 'M39 41C42 36 49 34 54 36 48 38 44 41 41 46Z', COL[WHITE]); for (const [x, y] of [[50, 17], [83, 50], [50, 83], [17, 50]]) gem(g, x, y, 7, COL[R.arcane[4]], 4); g.restore(); return g;
}
export function drawAppIcon(g, s) { g.imageSmoothingEnabled = s < 64; g.drawImage(appIconPix().canvas(s < 64 ? 1 : Math.ceil(s / 64)), 0, 0, s, s); }
export { mk, snap };
