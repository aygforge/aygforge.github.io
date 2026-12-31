// The one palette of the game. Every picture is stored as indices into these hand-tuned ramps (dark -> light):
// shadows drift towards blue and violet, lights towards yellow, so no tone is a plain darker copy of another.
const RAMPS = {
  slate: '0B0E17 151B2A 242F43 394860 556880 7B91A7 A8BCCA D2E0E7 F5FBFA',
  steel: '0E1730 1A2B4A 294570 3C6897 5B93BE 8CC0DD C2E5F1',
  brass: '2A1712 4D2B1B 784822 A66E2C CE993F EAC35E FBE698 FFF8D8',
  fire: '2B0E1A 5B1525 952430 CE3E34 F0693A FB9A4B FFCB72 FFEFB2',
  wood: '1E1318 37211F 563427 794D33 9F6D45 C4955E E1BE86 F3E0B6',
  leaf: '0E1E1C 193929 295933 447F3A 6DA745 9FCD55 D2EB7E F3FBC0',
  aether: '0A1F29 10404B 166F70 21A29B 3FD6C6 86F2DE CFFFF1',
  water: '0F143E 1A2A76 2447B2 3475E3 55A4F8 92CFFF CEEFFF',
  arcane: '170E2B 2D1B52 4B2E85 7247BC 9B70E6 C5A0FA E9D5FF',
  umbra: '230A2E 47154F 752476 A83E9E D765C4 F49CE0 FFD4F2',
  bone: '3A2430 6B4447 A07460 CFA17C EACBA2 FAEDD3',
  stone: '1B1622 31293A 4C4255 6C6074 918599 BAB0BD',
  moss: '1B2116 323A1E 51592A 797E3B A8A655 D3CC84',
  frost: '1D3552 335C80 5B8DAE 8DBCD2 BCE0EA E4F8FB'
};
export const COL = ['#000000'];
export const RAMP_OF = [null]; // index 0 is "nothing"
export const RAMP = {};
for (const n in RAMPS) RAMP[n] = RAMPS[n].split(' ').map(h => { COL.push('#' + h); RAMP_OF.push([n, 0]); return COL.length - 1; });
for (const n in RAMP) RAMP[n].forEach((i, k) => { RAMP_OF[i] = [n, k]; });
export const INK = RAMP.slate[0];
export const WHITE = RAMP.slate[8];
const hexC = new Map();
export function rgb(c) { let v = hexC.get(c); if (v) return v; let h = c.slice(1); if (h.length === 3) h = h.replace(/./g, x => x + x); const n = parseInt(h, 16); v = [n >> 16 & 255, n >> 8 & 255, n & 255]; if (hexC.size > 4000) hexC.clear(); hexC.set(c, v); return v; }
export const RGB = COL.map(rgb);
export const U32 = new Uint32Array(COL.length); // little endian ABGR
for (let i = 1; i < COL.length; i++) { const [r, g, b] = RGB[i]; U32[i] = (255 << 24 | b << 16 | g << 8 | r) >>> 0; }
// perceptual distance
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
function lab(r, g, b) { r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; }
const LAB = RGB.map(c => lab(...c)), near = new Uint8Array(32768);
export function snap3(r, g, b) { const k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3; if (near[k]) return near[k]; const q = lab((k >> 10 << 3) + 4, ((k >> 5 & 31) << 3) + 4, ((k & 31) << 3) + 4); let bi = 1, bd = 9; for (let i = 1; i < LAB.length; i++) { const p = LAB[i], dl = p[0] - q[0], da = p[1] - q[1], db = p[2] - q[2], d = dl * dl + 2.2 * (da * da + db * db); if (d < bd) { bd = d; bi = i; } } return (near[k] = bi); }
const snapC = new Map();
export function snap(c) { if (typeof c === 'number') return c; let v = snapC.get(c); if (v) return v; const p = rgb(c); v = snap3(p[0], p[1], p[2]); if (snapC.size > 4000) snapC.clear(); snapC.set(c, v); return v; }
// move along the ramp of a colour: +1 = one step into the light
const N = COL.length, SHIFT = [];
for (let d = -8; d <= 8; d++) { const t = new Uint8Array(N); for (let i = 1; i < N; i++) { const [n, k] = RAMP_OF[i], R = RAMP[n], j = k + d; t[i] = j < 0 ? INK : j >= R.length ? (j > R.length ? WHITE : R[R.length - 1]) : R[j]; } SHIFT.push(t); }
export const tone = (i, d) => SHIFT[d < -8 ? 0 : d > 8 ? 16 : d + 8][i];
export const EDGE = new Uint8Array(N); for (let i = 1; i < N; i++) { const [n, k] = RAMP_OF[i]; EDGE[i] = k > 4 ? RAMP[n][1] : RAMP[n][0]; }
const mixC = new Map();
export function blend(a, b, t) { // palette colour closest to the mixture
  if (t <= 0) return a; if (t >= 1) return b; const q = Math.round(t * 16), k = a << 13 | b << 5 | q; let v = mixC.get(k); if (v) return v; const x = RGB[a], y = RGB[b], f = q / 16; v = snap3(Math.round(x[0] + (y[0] - x[0]) * f), Math.round(x[1] + (y[1] - x[1]) * f), Math.round(x[2] + (y[2] - x[2]) * f)); mixC.set(k, v); return v;
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
