// Efekt kareleri ve duygu balonları.
import { Px, ramp, mix, withA, hex } from './px.js';
import { icon, frame, fit } from './ui.js';
const four = (fn, w = 12, h = 12) => (f) => { const p = new Px(w, h); fn(p, f & 3); return p; };
export const FX = {
  steam: four((p, f) => { const c = (a) => withA('#fff6e2', a); for (let i = 0; i < 9; i++) { const y = 11 - i - (f % 2), x = 5 + Math.sin(i * 0.8 + f * 1.57) * 2.2; p.set(x, y, c(190 - i * 17)).set(x + 1, y, c(150 - i * 14)); } }),
  smoke: four((p, f) => { const r = 2.4 + f * 0.9; p.ell(6, 6, r, r, withA('#cfc6bd', 120 - f * 26)).ell(5, 5, r * 0.6, r * 0.6, withA('#f2ebdf', 120 - f * 26)); }),
  sparkle: four((p, f) => { const L = [1, 3, 4, 2][f]; p.vl(6, 6 - L, L * 2 + 1, '#fff3c0').hl(6 - L, 6, L * 2 + 1, '#fff3c0').set(6, 6, '#ffffff'); if (f === 2) p.pts('#ffe08a', [4, 4, 8, 4, 4, 8, 8, 8]); }),
  splash: four((p, f) => { p.ell(6, 9, 1.4 + f * 1.3, 0.8 + f * 0.5, '#c3e0d6').ell(6, 9, 0.6 + f * 1.1, 0.3 + f * 0.4, 0); if (f < 3) p.pts('#e9f7f2', [6 - f - 1, 6 - f, 6 + f + 1, 6 - f, 6, 5 - f]); }),
  puff: four((p, f) => { for (let a = 0; a < 5; a++) { const t = a * 1.257 + f * 0.3, d = 1.5 + f * 1.2; p.ell(6 + Math.cos(t) * d, 7 + Math.sin(t) * d * 0.6, 2.2 - f * 0.4, 1.8 - f * 0.35, withA(a & 1 ? '#e6d3ad' : '#cbb286', 230 - f * 45)); } }),
  chips: four((p, f) => { for (let a = 0; a < 6; a++) { const t = a * 1.047 + 0.4, d = 1 + f * 1.6; p.rect(6 + Math.cos(t) * d, 6 + Math.sin(t) * d + f * f * 0.25, a & 1 ? 2 : 1, 1, a % 3 ? '#d9ab6c' : '#8f6238'); } }),
  heart: four((p, f) => { const y = 7 - f, r = ramp('#e2605c'); p.pts(r[2], [4, y - 2, 5, y - 2, 7, y - 2, 8, y - 2]).hl(3, y - 1, 7, r[2]).hl(3, y, 7, r[2]).hl(4, y + 1, 5, r[2]).hl(5, y + 2, 3, r[1]).set(6, y + 3, r[1]).set(4, y - 1, r[4]); }),
  coin: four((p, f) => { const w = [4, 3, 1, 3][f], g = ramp('#e0a93f'); p.ell(6, 6, w, 4, g[1]).ell(6, 6, Math.max(0.6, w - 1), 3, g[3]); if (w > 2) p.vl(6, 5, 3, g[1]); }),
  leaf: four((p, f) => { const c = ['#cf8036', '#c6503f', '#dfae47', '#cf8036'][f]; const s = [[4, 6, 7, 4], [4, 5, 7, 6], [5, 4, 6, 7], [5, 6, 7, 5]][f]; p.line(s[0], s[1], s[2], s[3], c).line(s[0], s[1] + 1, s[2], s[3] + 1, mix(c, '#5a3020', 0.3)); }),
  petal: four((p, f) => { p.rect(5, 5 + (f & 1), 2, 1, '#f6cdd4').set(5 + (f >> 1), 4 + (f & 1), '#fbe6ea'); }),
  rain: four((p, f) => { p.line(7, f, 5, 7 + f, withA('#c9dbe4', 170)); }),
  snow: four((p, f) => { p.set(6, 6, '#ffffff'); if (f & 1) p.set(7, 6, '#eef4f7').set(6, 7, '#eef4f7').set(7, 7, '#dfe9ef'); }),
  ripple: four((p, f) => { p.ell(6, 6, 1.4 + f * 1.2, 0.6 + f * 0.55, withA('#d6e6ea', 190 - f * 45)).ell(6, 6, 0.6 + f * 1.1, 0.2 + f * 0.45, 0); }),
  firefly: four((p, f) => { const a = [90, 180, 255, 180][f]; p.set(6, 6, withA('#fff2a0', a)).set(5, 6, withA('#ffe066', a >> 2)).set(7, 6, withA('#ffe066', a >> 2)).set(6, 5, withA('#ffe066', a >> 2)).set(6, 7, withA('#ffe066', a >> 2)); }),
  bobber: four((p, f) => { const y = 6 + [0, 1, 1, 0][f]; p.ell(6, y, 2.2, 2.2, '#c6503f').rect(4, y, 5, 2, '#fbf3e0').set(6, y - 3, '#3a2f35').hl(3, y + 2, 7, '#c3e0d6'); }),
  crumb: four((p, f) => { p.pts('#f0d9a8', [4 + f, 7 - f, 8 - f, 6, 6, 8 - f]).pts('#c99a62', [5, 6 + (f & 1), 7, 5 + (f >> 1)]); }),
  arrow: four((p, f) => { const y = [1, 2, 3, 2][f], r = ramp('#f0a83c'); p.rect(4, y, 4, 4, r[2]).poly([[1, y + 4], [11, y + 4], [6, y + 9]], r[2]).vl(4, y, 4, r[4]).line(1, y + 4, 5, y + 8, r[4]); p.outline('#3a2a2c'); }, 14, 14),
};
export const FX_IDS = Object.keys(FX);
// Müşteri durum balonu: 22×22, içinde küçültülmüş ikon
export function bubble(content, tone = null) { const p = new Px(24, 27), f = frame('bubble'); p.draw(f, 0, 0); if (tone) p.shade((x, y, c) => (c === hex('#fbf3e0') ? mix(tone, '#ffffff', 0.62) : undefined)); p.rect(10, 23, 4, 1, '#fbf3e0').rect(11, 24, 2, 1, '#fbf3e0').pts('#4a3a42', [9, 23, 14, 23, 10, 24, 13, 24, 11, 25, 12, 25]); const q = fit(content, 18, 18); p.draw(q, 3, 3); return p; }
export { icon };
