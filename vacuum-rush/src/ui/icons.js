// Interface icons and nine-slice frames, rasterised by the same pixel engine as the game art.
import { Pix, ramp, rgb, pack } from '../art/pix.js';
import { TAU } from '../core/util.js';

const star = (r, k = 0.5) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2, q = i & 1 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; }).flat();
const D = {
  coin: (g) => { g.E(0, 1, 13, 13, 'f0a52a', 's'); g.E(0, 0.4, 9.6, 9.6, 'ffd45c', 'b'); g.E(-0.6, -0.4, 4.6, 4.6, 'e79a22', 'f').E(-0.6, -0.4, 2.2, 2.2, 'fff0b0', 'f'); g.L([3.4, 1.4, 6.6, 4.2], 2.6, 'e79a22', 'f'); },
  star: (g) => { g.P(star(12.4, 0.54), 'ffc62e', 'b', 2); g.P(star(6, 0.54), 'ffe27a', 'f', 1); }, starOff: (g) => { g.P(star(12.4, 0.54), 'b9b2c4', 'b', 2); g.P(star(8, 0.54), 'a59db3', 'f', 1); },
  power: (g) => { g.E(0, 0, 14, 14, 'ff7f6b', 'b').E(0, 0, 11, 11, 'fff1dc', 'f'); for (let i = 0; i < 6; i++) g.at(0, 0, i * 60, 1, () => g.P([1.6, -1.6, 5, -8.6, 9, -7, 5, 0.4], 'f0523e', 'b', 0.6)); g.E(0, 0, 3.6, 3.6, '3b3050', 'o').E(-0.8, -0.8, 1.1, 1.1, 'ffffff', 'f'); },
  range: (g) => { g.A(0, 0, 13, 13, 2.6, 0, 360, '35b5c4', 'f').A(0, 0, 8.4, 8.4, 2.4, 0, 360, '7fdce4', 'f').E(0, 0, 4.4, 4.4, 'ff7f6b', 'o'); for (let i = 0; i < 4; i++) g.at(0, 0, i * 90 + 45, 1, () => g.P([9.4, -2.6, 9.4, 2.6, 5.6, 0], '3b3050', 'f')); },
  speed: (g) => { g.E(2, 1, 11.6, 11.6, '3b3050', 'o').E(2, 1, 7.4, 7.4, 'ffd45c', 'b').E(2, 1, 2.8, 2.8, '3b3050', 'f'); for (let i = 0; i < 5; i++) g.at(2, 1, i * 72, 1, () => g.L([3.4, 0, 6.2, 0], 1.6, 'b9742a', 'f')); for (const [y, x, l] of [[-7, -15, 6], [0, -15, 4.4], [7, -15, 7]]) g.L([x, y, x + l, y], 2.4, '4fc4d8', 'f'); },
  gear: (g) => { for (let i = 0; i < 8; i++) g.at(0, 0, i * 45, 1, () => g.B(-2.8, -14, 2.8, -7, 1, '7d8aa8', 'b')); g.E(0, 0, 10.4, 10.4, '8e9cba', 'b').E(0, 0, 4.4, 4.4, 'fff6e6', 'f'); },
  pause: (g) => { g.B(-8.4, -10, -2, 10, 2, 'ffffff', 'b').B(2, -10, 8.4, 10, 2, 'ffffff', 'b'); }, play: (g) => g.P([-7, -10, 10, 0, -7, 10], 'ffffff', 'b', 2), back: (g) => g.L([5, -9, -5, 0, 5, 9], 5.6, 'ffffff', 'f'), close: (g) => { g.L([-7, -7, 7, 7], 5, 'ffffff', 'f').L([7, -7, -7, 7], 5, 'ffffff', 'f'); }, next: (g) => g.L([-5, -9, 5, 0, -5, 9], 5.6, 'ffffff', 'f'),
  redo: (g) => { g.A(0, 1, 8.8, 8.8, 4.2, -30, 235, 'ffffff', 'f'); g.P([0, -14, 0, -1, 10, -7], 'ffffff', 'f'); }, check: (g) => g.L([-9, 0, -3, 7, 10, -8], 5.4, '4dbb6c', 'o'),
  lock: (g) => { g.A(0, -3, 6.4, 8, 3.6, 180, 360, 'aab2c6', 'o'); g.B(-10.6, -2.4, 10.6, 13, 3, 'f2b93c', 'b'); g.E(0, 4, 2.6, 2.6, '3b3050', 'f').B(-1.2, 4, 1.2, 9, 0.8, '3b3050', 'f'); },
  map: (g) => { g.P([-14, -9, -5, -12, 5, -9, 14, -12, 14, 9, 5, 12, -5, 9, -14, 12], 'fff1dc', 'b', 1); g.P([-14, -9, -5, -12, -5, 9, -14, 12], '8fd49a', 'f').P([5, -9, 14, -12, 14, 9, 5, 12], '7cd4e4', 'f'); g.L([-10, 6, -6, 0, 0, 3, 5, -3], 1.8, 'f0523e', 'f'); g.E(8, -5, 3.4, 3.4, 'f0523e', 'o'); },
  up: (g) => { g.P([0, -14, 12, -1, 5.4, -1, 5.4, 5, -5.4, 5, -5.4, -1, -12, -1], 'ff7f6b', 'b', 1); g.B(-5.4, 8, 5.4, 12.6, 1, 'ffd45c', 'b'); },
  book: (g) => { g.B(-14, -11, 14, 12, 2.4, '5a7bd0', 'b'); g.P([-12, -10, 0, -7.4, 0, 10.6, -12, 8], 'fff6e6', 'b', 0.6).P([12, -10, 0, -7.4, 0, 10.6, 12, 8], 'fff6e6', 'b', 0.6); g.E(-6.4, -1, 3.2, 3.2, 'ff8a7a', 'o').P([6, -6, 9.6, 1, 2.6, 1], '58b56b', 'b'); },
  calendar: (g) => { g.B(-13, -10, 13, 13, 3, 'fff6e6', 'b').B(-13, -10, 13, -3, 3, 'ff7f6b', 'b'); g.L([-6.6, -13, -6.6, -7], 3, '3b3050', 'o').L([6.6, -13, 6.6, -7], 3, '3b3050', 'o'); g.P(star(6.6), 'ffc62e', 'b', 0.6); },
  endless: (g) => { g.S([0, 0, -5, -6, -11, -5, -13, 0, -11, 5, -5, 6, 0, 0, 5, -6, 11, -5, 13, 0, 11, 5, 5, 6, 0, 0], 4.8, '9a6be0', 'o'); }, home: (g) => { g.P([0, -13, 14, 0, -14, 0], 'ff7f6b', 'b', 1).B(-9.4, -1, 9.4, 12.6, 1, 'fff1dc', 'b').B(-3, 4, 3, 12.6, 0.8, '35b5c4', 'b'); },
  vac: (g) => { g.E(-2, 0, 10.4, 10.4, 'ee5548', 's').E(-2, 0, 5.6, 5.6, 'fff1dc', 'b').E(-2, 0, 2.2, 2.2, '4fc2c4', 'f'); g.B(8, -7.4, 13.6, 7.4, 1.6, 'f7c65a', 'b').B(12, -5.8, 14, 5.8, 0.6, '3b3050', 'f'); g.B(-10, -13.6, -2, -9.6, 1.4, '3b3050', 'b').B(-10, 9.6, -2, 13.6, 1.4, '3b3050', 'b'); },
  globe: (g) => { g.E(0, 0, 13, 13, '4fb4dc', 'o'); g.P([-9, -7, -2, -9, 1, -3, -4, 2, -9, 0], '7ccc7a', 'f', 0.6).P([3, 1, 9, -1, 8, 7, 3, 9], '7ccc7a', 'f', 0.6); }, gold: (g) => { g.P([-9, -6, 9, -6, 13, 8, -13, 8], 'f7b93c', 'b', 1); g.P([-9, -6, 9, -6, 7.4, -1, -7.4, -1], 'ffe48a', 'f'); }, trophy: (g) => { g.A(-9, -5, 4, 5, 2.4, 90, 270, 'f0a52a', 'o').A(9, -5, 4, 5, 2.4, -90, 90, 'f0a52a', 'o'); g.P([-9, -12, 9, -12, 7, 1, 2, 5, -2, 5, -7, 1], 'ffc62e', 'b', 1); g.B(-2, 5, 2, 9, 0, 'f0a52a', 'b').B(-7.4, 8.6, 7.4, 13, 1.2, '8a5a3c', 'b'); g.P(star(4.4), 'fff3c0', 'f'); },
  hand: (g) => { g.L([-2, -10, -2, 2], 5.4, 'ffe0c4', 'o'); g.B(-6, -1, 9.4, 12, 4, 'ffe0c4', 'b'); g.L([2.6, -3, 2.6, 3], 4.4, 'ffe0c4', 'o').L([6.6, -2, 6.6, 3], 4, 'ffe0c4', 'o').L([-9, 1, -5, 6], 4.4, 'ffe0c4', 'o'); }, phone: (g) => { g.B(-8, -14, 8, 14, 3, '3b3050', 'b').B(-6, -10.4, 6, 9.6, 0.8, '7cd4e4', 'f').E(0, 12, 1.2, 1.2, 'fff1dc', 'f'); g.E(0, 0, 3.6, 3.6, 'ee5548', 'o'); }, warn: (g) => { g.P([0, -11, 12, 10, -12, 10], 'ffc62e', 'b', 2).L([0, -4, 0, 3], 3, '3b3050', 'f').E(0, 7.4, 1.6, 1.6, '3b3050', 'f'); }, finish: (g) => { g.L([-9, -12, -9, 13], 2.8, 'fff1dc', 'o'); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) g.B(-7 + i * 4, -11 + j * 4, -3 + i * 4, -7 + j * 4, 0, (i + j) & 1 ? 'ffffff' : '3b3050', 'f'); },
};
const cache = new Map();
export function pixCanvas(g, z = 1) { const c = document.createElement('canvas'); c.width = g.w * z; c.height = g.h * z; const s = document.createElement('canvas'); s.width = g.w; s.height = g.h; s.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(g.b.buffer), g.w, g.h), 0, 0); if (z === 1) return s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, c.width, c.height); return c; }
export function iconUrl(n) { let u = cache.get(n); if (!u) { const g = new Pix(32, 32, 16, 16, 0.98); D[n](g); g.outline(0.34); u = pixCanvas(g, 3).toDataURL(); cache.set(n, u); } return u; }
/** Icon element markup, s = size in design units. */
export const icon = (n, s = 24, cls = '') => `<i class="ico ${cls}" style="--s:${s};background-image:var(--i-${n})"></i>`;

/** Joystick art: [base, knob] data URLs. */
export function stickArt() {
  const b = new Pix(96, 96, 48, 48, 1); b.E(0, 0, 45, 45, '2b2146', 'f').E(0, 0, 41, 41, '4a3d72', 'f').E(0, 1.5, 38, 38, '392d5c', 'f'); for (let i = 0; i < 4; i++) b.at(0, 0, i * 90, 1, () => b.P([31, -6, 37, 0, 31, 6, 28.6, 3.6, 32.2, 0, 28.6, -3.6], 'fff1dc', 'f')); for (let i = 0; i < 24; i++) if (i % 6) b.at(0, 0, i * 15, 1, () => b.B(32.4, -1, 34.6, 1, 0, '7a6ab0', 'f'));
  const k = new Pix(56, 56, 28, 28, 1); k.E(0, 2.6, 24, 23.4, 'c04a3c', 'f').E(0, 0, 24, 23, 'ff7f6b', 'f').E(0, 0.8, 18.4, 17.4, 'e5614f', 'f').E(0, 0, 17.6, 16.6, 'ff8f7c', 'f').E(0, -1, 10.4, 9.8, 'd4503f', 'f').E(0, -1, 9, 8.4, 'fff1dc', 'f').E(-14, -13.4, 4.4, 2.6, 'ffd2c4', 'f'); for (let i = 0; i < 6; i++) k.at(0, -1, i * 60, 1, () => k.P([1, -1.2, 3.6, -6.6, 7, -5.2, 3.6, 0.6], 'f0523e', 'f')); k.E(0, -1, 2.4, 2.4, '3b3050', 'f'); k.outline(0.34);
  return [pixCanvas(b, 2).toDataURL(), pixCanvas(k, 2).toDataURL()];
}

// Nine-slice frames: [face, rim light, lower edge, outline]
const FRAMES = { cream: ['fff4e0', 'fffdf6', 'eccfa4', '4a3b5e'], paper: ['fbe6c6', 'fff2dc', 'e4c496', 'd3ad7c'], coral: ['ff7f6b', 'ffab95', 'd4503f', '4a2b40'], teal: ['35b5c4', '7fdfe4', '1f8296', '1f3f58'], gold: ['ffcb3e', 'ffe891', 'd98f1c', '5a3a20'], grape: ['8a6ad8', 'b79cf2', '5f43a8', '35265c'], grey: ['c9c4d2', 'dedae6', 'a39cb0', '77708a'], dark: ['43385c', '5b4e79', '2e2642', '221b34'], green: ['5cc47c', '98e6a6', '34915a', '1f4a3c'], slot: ['f3d9b2', 'e2bf8e', 'fbe9cc', 'cfa56e'] };
function frameUrl([face, hi, lo, line]) {
  const N = 24, b = new Uint32Array(N * N), P = (c) => pack(...rgb(c)), at = [6, 4, 3, 2, 1, 1, 0]; const inset = (y) => { const d = Math.min(y, N - 1 - y); return d < 6 ? at[d] : 0; };
  for (let y = 0; y < N; y++) { const i = inset(y); for (let x = i; x < N - i; x++) { const e = x - i, r = N - 1 - i - x, edge = !y || y === N - 1 || !e || !r || Math.min(x, N - 1 - x) < inset(y - 1) || Math.min(x, N - 1 - x) < inset(y + 1); b[y * N + x] = P(edge ? line : y >= N - 5 ? lo : y <= 1 || (y < 4 && e < 3) ? hi : e === 1 || (y === 2) ? hi : r === 1 ? lo : face); } }
  return pixCanvas({ w: N, h: N, b }, 3).toDataURL();
}
/** Publish icons and frames as CSS variables. */
export function installArt(root) { for (const n in D) root.style.setProperty('--i-' + n, `url(${iconUrl(n)})`); for (const n in FRAMES) root.style.setProperty('--f-' + n, `url(${frameUrl(FRAMES[n])})`); }
export const ICONS = Object.keys(D);
