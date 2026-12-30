// The farmstead: six visual stages, built from reusable original parts. Origin = middle of the front door step.
import { ell, line, lin, poly, rr, rng, TAU, leaf } from './draw.js';
import { THEME as T } from '../data/theme.js';

const cast = (c, x, y, w) => ell(c, x + 8, y + 2, w * 0.56, 11, 'rgba(50,40,15,.26)');

function windowPane(c, x, y, w, h, box = false) {
  rr(c, x - 2.5, y - 2.5, w + 5, h + 5, 2, '#8a5a35'); rr(c, x, y, w, h, 1, lin(c, x, y, x + w, y + h, '#fff2b8', '#f6c965'));
  line(c, [[x + w / 2, y], [x + w / 2, y + h]], '#8a5a35', 1.6); line(c, [[x, y + h / 2], [x + w, y + h / 2]], '#8a5a35', 1.6);
  if (box) { rr(c, x - 3, y + h + 2, w + 6, 5, 1.5, '#74492a'); for (let i = 0; i < 4; i++) { ell(c, x + (i + 0.5) * (w / 4), y + h + 1, 2.6, 2.4, i % 2 ? '#e4574f' : '#f7d257'); } }
}
function shingles(c, pts, w, y0, y1, colA, colB) {
  c.save(); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = colA; c.fill(); c.clip();
  const r = rng(w | 0); let k = 0;
  for (let y = y0; y < y1 + 8; y += 8, k++) for (let x = -w; x < w; x += 12) { c.fillStyle = r() > 0.62 ? colB : r() > 0.5 ? 'rgba(255,205,170,.16)' : 'rgba(60,10,10,.08)'; c.beginPath(); c.roundRect(x + (k % 2) * 6, y, 11, 8.6, [0, 0, 4, 4]); c.fill(); }
  c.fillStyle = 'rgba(255,235,200,.22)'; c.fillRect(-w, y0, w * 2, 3.5); c.restore();
}
/** Side-gabled house: wall w x h with a steep front roof slope. */
function cottage(c, w, h, roof, { door = true, windows = 2, chimney = 1, porch = false, boxes = false } = {}) {
  const L = -w / 2; cast(c, 0, 0, w + 16);
  if (chimney) { const x = w * 0.27; rr(c, x, -h - roof - 13, 15, 30, 1.5, lin(c, x, 0, x + 15, 0, '#c08d78', '#8d5d4d')); rr(c, x - 2.5, -h - roof - 17, 20, 6, 1.5, '#74483c'); }
  rr(c, L, -h, w, h, 2, lin(c, 0, -h, 0, 0, T.wallShade, T.wall, '#efdcb8'));
  c.strokeStyle = 'rgba(150,110,60,.22)'; c.lineWidth = 1; for (let y = -h + 9; y < -8; y += 8) { c.beginPath(); c.moveTo(L, y); c.lineTo(L + w, y); c.stroke(); }
  for (const x of [L + 2.5, L + w - 2.5]) line(c, [[x, -h], [x, -2]], '#a8733f', 4.5);
  for (let x = L; x < L + w; x += 11) rr(c, x + 0.5, -7, 10, 7, 2.5, (x / 11) & 1 ? '#a9a294' : '#c2bbab');
  if (door) {
    rr(c, -11, -32, 22, 32, [9, 9, 0, 0], '#74492a'); rr(c, -8.5, -29.5, 17, 29.5, [7, 7, 0, 0], lin(c, -8, 0, 8, 0, '#5f9aa0', '#43757c'));
    line(c, [[0, -28], [0, -1]], 'rgba(20,50,55,.35)', 1); ell(c, 5, -13, 1.6, 1.6, '#f4cd66'); rr(c, -14, -2, 28, 5, 2, '#c9c1b0');
  }
  const spots = windows === 2 ? [L + w * 0.13, L + w * 0.87 - 18] : [L + w * 0.08, L + w * 0.27, L + w * 0.73 - 18, L + w * 0.92 - 18];
  for (const x of spots) windowPane(c, x, -h + 12, 18, 17, boxes);
  const pts = [[L - 10, -h + 5], [L + w * 0.1, -h - roof], [L + w * 0.9, -h - roof], [L + w + 10, -h + 5]];
  c.save(); c.translate(0, 0); shingles(c, pts, w, -h - roof, -h + 5, lin(c, 0, -h - roof, 0, -h, T.roofLight, T.roof, T.roofDark), T.roofDark); c.restore();
  line(c, [pts[0], pts[3]], '#6d2c28', 3.4); rr(c, L + w * 0.1 - 3, -h - roof - 3, w * 0.8 + 6, 6, 3, T.roofLight);
  if (porch) { shingles(c, [[-30, -33], [-22, -46], [22, -46], [30, -33]], 32, -46, -33, T.roof, T.roofDark); line(c, [[-30, -33], [30, -33]], '#6d2c28', 2.6); for (const x of [-26, 26]) line(c, [[x, -31], [x, 1]], '#a8733f', 3.6); }
}
function barn(c, w, h) {
  cast(c, 0, 0, w + 12); const L = -w / 2, top = -h - w * 0.36;
  const shape = [[L, 0], [L, -h], [L + w * 0.17, -h - w * 0.24], [0, top], [-L - w * 0.17, -h - w * 0.24], [-L, -h], [-L, 0]];
  poly(c, shape, lin(c, L, 0, -L, 0, '#cc5a4b', T.barn, '#96362f'));
  c.save(); c.beginPath(); shape.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.clip(); c.strokeStyle = 'rgba(70,15,12,.25)'; c.lineWidth = 1.2; for (let x = L; x < -L; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, top); c.stroke(); } c.restore();
  const roof = [[L - 7, -h + 4], [L + w * 0.15, -h - w * 0.26], [0, top - 5], [-L - w * 0.15, -h - w * 0.26], [-L + 7, -h + 4]];
  line(c, roof, '#5c4a42', 9); line(c, roof.map(([x, y]) => [x, y - 2]), '#8b7467', 4);
  const dw = w * 0.42, dh = h * 0.78; rr(c, -dw / 2 - 3, -dh - 3, dw + 6, dh + 3, 2, '#f7ead0'); rr(c, -dw / 2, -dh, dw, dh, 1, T.barnDark);
  for (const s of [-1, 1]) { const x0 = s < 0 ? -dw / 2 : 1, x1 = x0 + dw / 2 - 1; line(c, [[x0 + 2, -2], [x1 - 2, -dh + 2]], '#f7ead0', 2.4); line(c, [[x0 + 2, -dh + 2], [x1 - 2, -2]], '#f7ead0', 2.4); } line(c, [[0, 0], [0, -dh]], '#f7ead0', 2.4);
  rr(c, -9, -h - w * 0.18, 18, 15, 2, '#f7ead0'); rr(c, -6.5, -h - w * 0.18 + 2.5, 13, 10, 1, '#4c2420'); ell(c, 0, -h - w * 0.18 + 11, 6, 3, '#f0c659');
}
function silo(c, w, h) {
  cast(c, 0, 0, w + 6); rr(c, -w / 2, -h, w, h, 3, lin(c, -w / 2, 0, w / 2, 0, '#e8e2d2', '#c5beac', '#8d8676'));
  c.strokeStyle = 'rgba(90,80,65,.35)'; c.lineWidth = 1.6; for (let y = -h + 12; y < 0; y += 13) { c.beginPath(); c.moveTo(-w / 2, y); c.quadraticCurveTo(0, y + 5, w / 2, y); c.stroke(); }
  c.beginPath(); c.moveTo(-w / 2 - 3, -h + 2); c.bezierCurveTo(-w / 2, -h - w * 0.72, w / 2, -h - w * 0.72, w / 2 + 3, -h + 2); c.closePath(); c.fillStyle = lin(c, -w / 2, 0, w / 2, 0, T.roofLight, T.roof, T.roofDark); c.fill();
}
function millTower(c) {
  cast(c, 0, 0, 62); poly(c, [[-27, 0], [-18, -92], [18, -92], [27, 0]], lin(c, -27, 0, 27, 0, '#fff5dd', T.wall, '#cdb78f'));
  for (let i = 0; i < 5; i++) line(c, [[-26 + i * 1.7, -12 - i * 17], [26 - i * 1.7, -12 - i * 17]], 'rgba(150,115,70,.22)', 1.2);
  rr(c, -8, -24, 16, 24, [8, 8, 0, 0], '#74492a'); windowPane(c, -6, -58, 12, 12);
  c.beginPath(); c.moveTo(-23, -90); c.quadraticCurveTo(-14, -120, 0, -122); c.quadraticCurveTo(14, -120, 23, -90); c.closePath(); c.fillStyle = lin(c, -20, 0, 20, 0, T.roofLight, T.roof, T.roofDark); c.fill();
}
export const MILL_HUB = Object.freeze({ x: 0, y: -94 });
export function paintMillSails(c, angle) {
  c.save(); c.rotate(angle);
  for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); line(c, [[0, 0], [0, -56]], '#74492a', 3.4); rr(c, 1.5, -55, 14, 40, 1.5, 'rgba(255,246,224,.95)', '#b08450', 1.2); for (let y = -47; y < -18; y += 8) line(c, [[1.5, y], [15, y]], '#c9a26c', 1); }
  c.restore(); ell(c, 0, 0, 5, 5, '#8a5a35'); ell(c, -1, -1, 2, 2, '#e0b173');
}
function well(c) { cast(c, 0, 0, 36); rr(c, -15, -15, 30, 16, 5, lin(c, -15, 0, 15, 0, '#cbc4b4', '#928b7c')); ell(c, 0, -15, 15, 5, '#ded7c6'); ell(c, 0, -15, 11, 3.4, '#4d6f7c'); for (const x of [-12, 12]) line(c, [[x, -14], [x, -38]], '#8a5a35', 3); poly(c, [[-19, -36], [-10, -48], [10, -48], [19, -36]], T.roof); line(c, [[0, -36], [0, -22]], '#6b4a2c', 1.2); rr(c, -4, -25, 8, 7, 1.5, '#a8733f'); }
export function paintHay(c) { ell(c, 3, 2, 17, 5, 'rgba(50,40,15,.25)'); rr(c, -16, -17, 32, 19, 5, lin(c, 0, -17, 0, 2, '#f6d777', '#d2a13e')); for (const x of [-6, 6]) line(c, [[x, -17], [x, 1]], '#a8623a', 2); for (let i = 0; i < 9; i++) line(c, [[-14 + i * 3.4, -14 + (i * 7) % 12], [-11 + i * 3.4, -13 + (i * 7) % 12]], '#fbe9a6', 1); }
function cart(c) { cast(c, 0, 0, 46); poly(c, [[-22, -21], [22, -21], [17, -6], [-17, -6]], lin(c, 0, -21, 0, -6, '#c98e54', '#8d5c33')); for (const [x, k] of [[-12, '#ef8a2c'], [-3, '#e0453b'], [6, '#f2b233'], [14, '#ef8a2c'], [2, '#7fae44']]) ell(c, x, -22, 6, 5.5, k); line(c, [[20, -15], [35, -19]], '#74492a', 3); for (const x of [-10, 10]) { ell(c, x, -2, 7, 7, '#5a3a22'); ell(c, x, -2, 4.4, 4.4, '#c98e54'); ell(c, x, -2, 1.6, 1.6, '#5a3a22'); } }
function bunting(c, x0, y0, x1, y1) { const n = 8, sag = 16; const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag]; line(c, Array.from({ length: 13 }, (_, i) => at(i / 12)), '#7a5a3a', 1.2); for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n); poly(c, [[x - 4.5, y], [x + 4.5, y], [x, y + 9]], ['#e4574f', '#f4cd66', '#6fa8ad', '#f7ead0'][i % 4]); } }
function flowerBed(c, x, w) { for (let i = 0; i * 7 < w; i++) { leaf(c, x + i * 7, 2, -0.5, 8, 2.4, '#5f9a3c'); leaf(c, x + i * 7, 2, 0.5, 8, 2.4, '#7fb44b'); ell(c, x + i * 7, -6 - (i % 2) * 2, 2.7, 2.6, ['#f06a76', '#fff6e0', '#f7cf4d'][i % 3]); } }

export const FARM_STAGES = 6;
export const MILL_POS = Object.freeze({ x: 330, y: 4 });
/** stage 0..5, one per opened plot. */
export function paintFarmstead(c, stage) {
  const at = (x, y, f) => { c.save(); c.translate(x, y); f(); c.restore(); };
  if (stage >= 3) at(-178, 2, () => barn(c, stage >= 5 ? 128 : 108, stage >= 5 ? 64 : 56));
  if (stage >= 4) at(-262, 4, () => silo(c, 40, 112));
  if (stage >= 5) at(MILL_POS.x, MILL_POS.y, () => millTower(c));
  if (stage >= 2) at(stage >= 4 ? 98 : 78, -6, () => cottage(c, stage >= 4 ? 96 : 78, stage >= 4 ? 52 : 42, 30, { door: false, windows: 2, chimney: 0, boxes: stage >= 3 }));
  const main = [[84, 44, 34, 2], [94, 46, 38, 2], [104, 48, 42, 2], [112, 52, 46, 4], [122, 58, 50, 4], [130, 62, 54, 4]][stage];
  cottage(c, main[0], main[1], main[2], { windows: main[3], porch: stage >= 1, boxes: stage >= 1 });
  if (stage >= 1) { flowerBed(c, -main[0] / 2 + 2, 24); flowerBed(c, main[0] / 2 - 24, 24); }
  if (stage === 1 || stage === 2) at(-92, 4, () => { cast(c, 0, 0, 50); rr(c, -22, -30, 44, 30, 2, lin(c, 0, -30, 0, 0, '#c08a55', '#96673c')); for (let x = -16; x < 22; x += 7) line(c, [[x, -29], [x, -1]], 'rgba(80,45,20,.35)', 1); rr(c, -8, -22, 16, 22, 1, '#6d4526'); shingles(c, [[-28, -27], [-20, -44], [20, -44], [28, -27]], 30, -44, -27, '#7f8d6a', '#66745a'); });
  if (stage >= 2) at(stage >= 4 ? 188 : 162, 6, () => well(c));
  if (stage >= 3) { at(-100, 10, () => paintHay(c)); at(-84, 14, () => paintHay(c)); }
  if (stage >= 4) at(238, 10, () => cart(c));
  if (stage >= 5) { bunting(c, -60, -56, -122, -58); bunting(c, 146, -52, 222, -34); line(c, [[222, -34], [222, 6]], '#8a5a35', 3); }
}
/** Bounding box of the farmstead art, used by camera framing and the asset viewer. */
export const FARM_BOUNDS = Object.freeze([[-70, -112, 140, 124], [-125, -118, 200, 136], [-125, -124, 325, 142], [-245, -128, 450, 148], [-292, -150, 575, 168], [-292, -165, 690, 184]]
  .map(([x, y, w, h]) => Object.freeze({ x, y, w, h })));
export const CHIMNEY = Object.freeze([[30, -98], [33, -104], [36, -110], [38, -118], [40, -128], [43, -136]]);
