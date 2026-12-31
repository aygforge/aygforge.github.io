// Uygulama simgesi: 128 px çizim, 8 kat büyütülerek 1024 px verilir. Tente, tüten çorba, fener ışığı.
import { Px, ramp, mix, PAL } from './px.js';
export function appIcon() {
  const p = new Px(128, 128), sky = ['#3a2c4c', '#5b3b56', '#8d4f55', '#c56f4a', '#e79a4d', '#f6c26a'];
  // Akşam göğü (titreşimli geçiş) + fener halesi
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const d = Math.hypot(x - 64, (y - 70) * 1.05) / 78, t = Math.max(0, Math.min(4.99, (1 - d) * 5.6 + (((x + y) & 1) ? 0.22 : -0.22))); const i = Math.floor(t); p.set(x, y, sky[i]);
  }
  // Uzak tepeler ve çamlar
  for (let x = 0; x < 128; x++) { const h = 88 - Math.round(Math.sin(x / 19 + 1) * 5 + Math.sin(x / 8) * 2); for (let y = h; y < 104; y++) p.set(x, y, '#6b4457'); }
  for (const [x, h] of [[8, 34], [20, 24], [108, 26], [120, 36]]) for (let j = 0; j < h; j++) { const w = Math.floor(((j % 9) + 3 + j * 0.22) * 0.85); p.hl(x - w, 98 - h + j, w * 2 + 1, j % 9 > 6 ? '#3d3148' : '#4c3a50'); }
  // Tezgâh
  const W = ramp('#a9683f'); p.rect(0, 98, 128, 30, W[2]).rect(0, 98, 128, 3, W[4]).rect(0, 101, 128, 2, W[3]).rect(0, 111, 128, 1, W[1]).rect(0, 112, 128, 1, W[3]);
  for (const [x, y, w] of [[8, 105, 16], [40, 108, 22], [92, 105, 24], [18, 117, 20], [66, 120, 26], [104, 116, 14]]) p.hl(x, y, w, W[1]);
  for (let x = -6; x < 134; x++) { const e = ((x - 64) / 44) ** 2; if (e < 1) for (let y = 0; y < 5; y++) if ((x + y) & 1 || y < 3) p.set(x, 104 + y, mix(W[0], W[1], 0.35)); }
  // Kâse
  const B = ramp('#3f7f8c'), C = ramp('#f4e6c4');
  for (let y = 0; y < 34; y++) { const k = Math.sqrt(1 - (y / 40) ** 2.3), hw = Math.round(41 * k); for (let x = -hw; x <= hw; x++) { const u = x / 41, l = 0.55 - u * 0.62 - y / 80 + ((x + y) & 1 ? 0.04 : -0.04); p.set(64 + x, 70 + y, B[l > 0.95 ? 4 : l > 0.66 ? 3 : l > 0.24 ? 2 : l > -0.08 ? 1 : 0]); } }
  for (let x = -39; x <= 39; x++) { const y = 84 + Math.round(Math.sqrt(1 - (x / 46) ** 2) * 4) - 4, l = x < 14 ? 3 : 2; p.set(64 + x, y, C[l]).set(64 + x, y + 1, C[l]).set(64 + x, y + 4, C[l - 1]); if (((x + 60) % 9) < 4) p.set(64 + x, y + 2, C[l]).set(64 + x, y + 3, C[l]); }
  p.rect(48, 103, 32, 4, B[1]).hl(48, 103, 32, B[0]).hl(50, 106, 28, B[0]);
  // Ağız ve çorba
  p.ell(64, 70, 43.4, 13.6, '#2b2f45').ell(64, 70, 42.4, 12.4, C[3]).ell(64, 70, 38, 9.6, C[1]).ell(64, 71, 37, 8.6, '#d9652f').ell(62, 70, 33, 6.8, '#e9823b').ell(56, 68.5, 20, 3.6, '#f4a552');
  for (const [x, y, c] of [[42, 70, '#f08c2e'], [52, 74, '#f0b23c'], [77, 73, '#f08c2e'], [87, 69, '#f0b23c'], [68, 67, '#f08c2e']]) p.ell(x, y, 4.2, 2.6, ramp(c)[1]).ell(x, y - 0.8, 3.8, 2.2, c).hl(x - 2, y - 2, 3, ramp(c)[4]);
  for (const [x, y] of [[47, 66], [60, 72], [71, 71], [82, 66], [57, 66]]) p.ell(x, y, 2.6, 1.6, '#4d7d3c').hl(x - 1, y - 1, 2, '#8fbf5c');
  // Tahta kaşık
  const S = ramp('#c98d52'); for (let i = 0; i < 40; i++) { const x = 84 + Math.round(i * 0.62), y = 66 - i; p.rect(x, y, 5, 2, S[2]).vl(x, y, 2, S[3]).vl(x + 4, y, 2, S[1]); } p.ell(110, 24, 5, 5, S[2]).ell(109, 23, 3, 3, S[3]); p.rect(82, 65, 7, 3, '#b5562c');
  // Buhar
  for (const [x0, y0, n, ph] of [[46, 56, 26, 0], [62, 54, 32, 1.6], [77, 57, 22, 3]]) for (let i = 0; i < n; i++) { const w = i < 4 || i > n - 5 ? 2 : 4, x = x0 + Math.round(Math.sin(i / 4.6 + ph) * 3.6); p.rect(x, y0 - i, w, 1, i > n - 6 ? '#f3d9b0' : '#fff3da'); }
  // Tente
  for (let x = 0; x < 128; x++) { const s = Math.floor(x / 16), red = s & 1 ? '#f7ead0' : '#c24a3c', r = ramp(red), lx = x % 16, dip = Math.round(Math.sqrt(1 - ((lx - 7.5) / 8) ** 2) * 7); for (let y = 0; y < 18 + dip; y++) p.set(x, y, y < 3 ? r[3] : y > 13 + dip ? r[1] : lx === 0 ? r[1] : r[2]); p.set(x, 18 + dip, '#2b2028').set(x, 19 + dip, '#2b2028'); }
  p.rect(0, 0, 128, 4, '#6b432f').hl(0, 0, 128, '#a9744b').hl(0, 4, 128, '#3a2624').hl(0, 5, 128, '#3a2624');
  // Fener
  const F = ramp(PAL.brass), X = 18; p.vl(X, 26, 10, '#2b2028').vl(X + 1, 26, 10, '#2b2028'); p.rect(X - 6, 37, 14, 3, F[1]).hl(X - 6, 37, 14, F[3]).rect(X - 3, 34, 8, 3, F[2]).rect(X - 7, 40, 16, 20, '#2b2028').rect(X - 5, 41, 12, 18, '#ffd77a').rect(X - 3, 44, 8, 13, '#fff0b8').rect(X - 1, 47, 4, 9, '#f2973d').rect(X, 45, 2, 5, '#f7b955').vl(X, 41, 4, F[1]).vl(X + 1, 41, 4, F[1]).rect(X - 7, 60, 16, 4, F[2]).hl(X - 7, 60, 16, F[4]).hl(X - 7, 63, 16, F[0]);
  return p;
}
