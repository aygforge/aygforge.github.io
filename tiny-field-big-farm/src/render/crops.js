// Original crop art: 6 crops x 4 growth stages, 3 natural variants each.
// Origin (0,0) is the ground point of the tile; plants grow towards negative y.
import { ell, leaf, curve, line, lin, rad, rng, TAU, lerp } from './draw.js';

const G = { d: '#3f7030', m: '#5f9a3c', l: '#8fc456', y: '#b9cf5e' };

function mound(c, w = 20, seedDots = 0, r = Math.random) {
  ell(c, 0, 3, w, 6.5, 'rgba(48,26,14,.32)');
  ell(c, 0, 1, w * 0.92, 5.5, '#9a6a4a');
  ell(c, -2, -0.6, w * 0.62, 3, '#b58563');
  for (let i = 0; i < seedDots; i++) ell(c, lerp(-w * 0.6, w * 0.6, r()), lerp(-1, 3, r()), 1.5, 1.1, '#e9c98f');
}
const shadow = (c, rx, ry = 7, a = 0.26) => ell(c, 3, 3, rx, ry, `rgba(45,28,12,${a})`);

function sprout(c, x, h, col = G) {
  curve(c, x, 1, x - 1, -h * 0.5, x, -h, col.m, 2.2);
  leaf(c, x, -h + 1, -0.95, h * 0.85, h * 0.3, col.l, col.m);
  leaf(c, x, -h + 1, 0.95, h * 0.85, h * 0.3, col.m, col.d);
}

// ---------------------------------------------------------------- wheat
function wheatStalk(c, x0, lean, h, stage, r) {
  const x1 = x0 + lean, green = stage < 3;
  const stem = stage === 1 ? G.m : stage === 2 ? '#93ac45' : '#cf9a35';
  curve(c, x0, 2, x0 + lean * 0.2, -h * 0.55, x1, -h, stem, stage === 3 ? 2 : 1.9);
  if (stage === 1) return;
  const ang = Math.atan2(lean * 1.5, h) + (r() - 0.5) * 0.12;
  c.save(); c.translate(x1, -h + 2); c.rotate(ang);
  const n = green ? 4 : 6, kw = green ? 2.1 : 3.2, kh = green ? 3.3 : 4;
  c.strokeStyle = green ? '#b7c75f' : '#f3cf6c'; c.lineWidth = 0.9; c.lineCap = 'round';
  c.beginPath();
  for (let i = 1; i < n; i++) for (const s of [-1, 1]) { c.moveTo(s * 1.5, -i * kh * 0.78); c.lineTo(s * (kw + 3.4), -i * kh * 0.78 - (green ? 6 : 10)); }
  c.stroke();
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    ell(c, s * kw * 0.62, -i * kh * 0.78 - 1.5, kw * 0.72, kh * 0.62, s < 0 ? (green ? '#c3d169' : '#ffdf7e') : (green ? '#94ab43' : '#e2a63a'), s * 0.42);
  }
  ell(c, 0, -n * kh * 0.78 - 1, kw * 0.6, kh * 0.66, green ? '#c3d169' : '#ffe79a');
  c.restore();
}
function wheat(c, stage, r) {
  if (stage === 0) { mound(c, 22, 3, r); for (const x of [-12, -3, 6, 14]) sprout(c, x + r() * 2, 7 + r() * 3); return; }
  shadow(c, stage === 3 ? 25 : 19);
  const n = [0, 9, 10, 13][stage], h = [0, 17, 24, 27][stage], spread = [0, 19, 19, 22][stage];
  const list = Array.from({ length: n }, (_, i) => ({ x: lerp(-spread, spread, i / (n - 1)) + (r() - 0.5) * 4, k: r() })).sort((a, b) => a.k - b.k);
  for (const s of list) {
    if (stage < 3 || s.k > 0.55) leaf(c, s.x, 2, (s.x / spread) * 0.65 + (r() - 0.5) * 0.7, h * (0.62 + r() * 0.2), 2.6, stage === 3 ? '#d6a944' : stage === 2 ? '#86ab45' : r() > 0.5 ? G.l : G.m);
  }
  for (const s of list) wheatStalk(c, s.x, (s.x / spread) * (stage === 3 ? 7 : 4) + (r() - 0.5) * 4, h * (0.84 + s.k * 0.28), stage, r);
}

// ---------------------------------------------------------------- carrot
function frond(c, ang, len, col, r) {
  c.save(); c.rotate(ang);
  curve(c, 0, 0, 0, -len * 0.5, ang * 3, -len, col.m, 1.9);
  for (let i = 1; i <= 6; i++) {
    const y = -len * (0.24 + i * 0.13), w = len * 0.26 * (1.15 - Math.abs(i - 3) * 0.17);
    for (const s of [-1, 1]) leaf(c, ang * 3 * (i / 7), y, s * (0.95 - i * 0.06), w, w * 0.3, (i + (s > 0)) % 2 ? col.l : col.m);
  }
  leaf(c, ang * 3, -len * 0.95, ang * 0.3, len * 0.24, len * 0.07, col.l);
  c.restore();
}
function carrotRoot(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-8.6, -8); c.bezierCurveTo(-9, -14, 9, -14, 8.6, -8); c.bezierCurveTo(8, 0, 4.6, 7, 1.6, 13); c.quadraticCurveTo(0, 15, -1.6, 13); c.bezierCurveTo(-4.6, 7, -8, 0, -8.6, -8);
  c.fillStyle = lin(c, -8, 0, 8, 0, '#ffb157', '#f5852a', '#cf5c17'); c.fill();
  c.strokeStyle = 'rgba(170,70,15,.7)'; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6.6, -4); c.lineTo(-2, -3.2); c.moveTo(1.6, 0.4); c.lineTo(5.4, -0.2); c.moveTo(-4.2, 4); c.lineTo(-1, 4.4); c.stroke();
  ell(c, 0, -10.6, 4.6, 1.7, '#b8551c'); ell(c, -4.4, -6, 1.6, 3.2, 'rgba(255,240,200,.7)', 0.2);
  c.restore();
}
function carrot(c, stage, r) {
  if (stage === 0) { mound(c, 21, 2, r); sprout(c, -8, 7); sprout(c, 7, 8.5); return; }
  shadow(c, [0, 14, 20, 24][stage]);
  if (stage === 3) {
    ell(c, 0, 3, 25, 7, '#7a4f37');
    const roots = [[-14, 1, 0.86], [13, 0, 0.9], [-1, 3, 1.12]];
    for (const [x, y, s] of roots) {
      c.save(); c.translate(x, y - 10 * s); for (const a of [-0.75, 0.72, -0.28, 0.3, 0]) frond(c, a + (r() - 0.5) * 0.2, 25 * s, G, r); c.restore();
      carrotRoot(c, x, y, s);
      ell(c, x, y + 10 * s, 8 * s, 3.2, '#8f6043'); ell(c, x - 1, y + 9.2 * s, 5 * s, 1.6, '#ab7a58');
    }
    return;
  }
  mound(c, 20);
  if (stage === 1) for (const x of [-9, 8]) { c.save(); c.translate(x, 0); for (const a of [-0.55, 0.5, 0]) frond(c, a, 14 + r() * 3, G, r); c.restore(); }
  else for (const x of [-12, 12, 0]) {
    c.save(); c.translate(x, x ? 0 : 2); for (const a of [-0.7, 0.68, -0.25, 0.25]) frond(c, a + (r() - 0.5) * 0.15, 23 + r() * 3, G, r); c.restore();
    ell(c, x, x ? 1 : 3, 4.5, 2.6, '#e8812e');
  }
}

// ---------------------------------------------------------------- strawberry
function trifoil(c, x, y, s, ang, col) {
  c.save(); c.translate(x, y); c.rotate(ang);
  for (const [a, f] of [[-1.25, col.m], [1.25, col.d], [0, col.l]]) {
    leaf(c, 0, 0, a, 12 * s, 5.6 * s, f, 'rgba(35,70,25,.4)');
  }
  c.restore();
}
function berry(c, x, y, s, color = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const [a, b, d] = color ? ['#e6efb0', '#c2d77a', '#93b04d'] : ['#ff6a58', '#e3322f', '#ab1b28'];
  c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-7, 5, -9, -3, -5.5, -6); c.bezierCurveTo(-3, -8, 3, -8, 5.5, -6); c.bezierCurveTo(9, -3, 7, 5, 0, 9);
  c.fillStyle = rad(c, -2.5, -3, 12, a, b, d); c.fill();
  c.fillStyle = color ? '#f4f7d0' : '#ffe08a';
  for (const [sx, sy] of [[-4, -2], [0, -3], [4, -2], [-2.4, 1.4], [2.4, 1.4], [0, 5]]) { c.beginPath(); c.ellipse(sx, sy, 0.75, 1.1, 0, 0, TAU); c.fill(); }
  for (const a2 of [-1.35, -0.7, 0, 0.7, 1.35]) leaf(c, 0, -5, a2 + Math.PI * (Math.abs(a2) > 1 ? 1 : 1) * 0, 5.4, 1.9, '#4d8a33');
  c.restore();
}
function flower(c, x, y, s) {
  for (let i = 0; i < 5; i++) ell(c, x + Math.cos((i / 5) * TAU) * 2.7 * s, y + Math.sin((i / 5) * TAU) * 2.4 * s, 2.2 * s, 2 * s, '#fffaf0');
  ell(c, x, y, 1.8 * s, 1.6 * s, '#f2c23e');
}
function strawberry(c, stage, r) {
  if (stage === 0) { mound(c, 21, 2, r); trifoil(c, -1, -3, 0.62, -0.1, G); curve(c, 0, 1, 0, -1, -1, -3, G.m, 1.8); return; }
  shadow(c, [0, 15, 22, 25][stage]); ell(c, 0, 2, [0, 15, 21, 23][stage], 6, '#8d5f43');
  const n = [0, 4, 8, 9][stage], R = [0, 9, 15, 17][stage], s = [0, 0.75, 0.95, 1.05][stage];
  for (let i = 0; i < n; i++) {
    const a = lerp(-1.35, 1.35, i / (n - 1)) + (r() - 0.5) * 0.2, back = i % 2;
    const x = Math.sin(a) * R, y = -4 - Math.cos(a) * R * (back ? 0.85 : 0.45);
    curve(c, 0, 1, x * 0.4, y * 0.7, x, y, G.d, 1.6); trifoil(c, x, y, s * (back ? 1 : 0.92), a * 0.6, G);
  }
  if (stage === 2) { flower(c, -10, -9, 1); flower(c, 9, -13, 0.95); berry(c, 3, -2, 0.55, 1); berry(c, -13, 0, 0.5, 1); }
  if (stage === 3) { berry(c, -15, -3, 1.02); berry(c, 15, -4, 1); berry(c, 7, -15, 0.8); berry(c, -5, -13, 0.78); berry(c, 0, 0.5, 1.22); }
}

// ---------------------------------------------------------------- pumpkin
function broadLeaf(c, x, y, s, rot, f = G.m) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s * 0.8);
  c.beginPath(); c.moveTo(0, 5);
  c.bezierCurveTo(-6, 8, -13, 3, -10, -3); c.bezierCurveTo(-12, -9, -5, -11, -3, -9); c.bezierCurveTo(-1, -13, 4, -13, 5, -9);
  c.bezierCurveTo(11, -9, 12, -3, 10, 0); c.bezierCurveTo(11, 6, 5, 8, 0, 5);
  c.fillStyle = f; c.fill(); c.strokeStyle = 'rgba(30,64,22,.38)'; c.lineWidth = 1; c.beginPath();
  c.moveTo(0, 5); c.lineTo(0, -8); c.moveTo(0, 1); c.lineTo(-7, -4); c.moveTo(0, 1); c.lineTo(7, -4); c.stroke();
  c.restore();
}
export function pumpkinFruit(c, x, y, s, green = false) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const [a, b, d] = green ? ['#cfe08a', '#8fb04a', '#5f8233'] : ['#ffb547', '#f08a24', '#bf5a14'];
  curve(c, 0, -22, 1, -27, 5, -28, '#5f7a2f', 4);
  for (const [ox, w] of [[-13, 8], [13, 8], [-7.5, 9], [7.5, 9], [0, 9]]) { ell(c, ox, -11, w, 11.6 - Math.abs(ox) * 0.12, rad(c, ox - 3, -17, 21, a, b, d)); }
  c.strokeStyle = green ? 'rgba(70,100,35,.6)' : 'rgba(160,70,15,.55)'; c.lineWidth = 1.2;
  for (const ox of [-10, -4, 4, 10]) { c.beginPath(); c.moveTo(ox * 0.35, -22); c.quadraticCurveTo(ox * 1.35, -11, ox * 0.6, 0); c.stroke(); }
  ell(c, -10, -16, 2.6, 4.2, 'rgba(255,245,205,.55)', 0.5);
  c.restore();
}
function pumpkin(c, stage, r) {
  if (stage === 0) { mound(c, 21, 2, r); sprout(c, 0, 11); return; }
  shadow(c, [0, 17, 23, 27][stage], 8);
  if (stage === 1) { curve(c, -14, 2, 0, -6, 14, 0, G.d, 2); for (const [x, y, s, a] of [[-12, -3, 0.72, -0.3], [11, -4, 0.75, 0.3], [0, -7, 0.85, 0]]) broadLeaf(c, x, y, s, a, x ? G.m : G.l); return; }
  curve(c, -25, 2, -5, -10, 25, 1, G.d, 2.4);
  for (const [x, y, s, a] of [[-18, -10, 0.92, -0.4], [18, -11, 0.92, 0.45], [0, -17, 0.95, 0]]) broadLeaf(c, x, y, s, a + (r() - 0.5) * 0.2, y < -15 ? G.d : G.m);
  if (stage === 2) {
    pumpkinFruit(c, 3, 3, 0.52, true);
    for (let i = 0; i < 5; i++) leaf(c, -13, -4, i * 1.25, 8, 3.2, '#ffc93d'); ell(c, -13, -4, 2.4, 2.4, '#e2932a');
    broadLeaf(c, 18, 0, 0.62, 0.5, G.l); broadLeaf(c, -21, 2, 0.5, -0.5, G.l); return;
  }
  pumpkinFruit(c, 0, 4, 1.18);
  broadLeaf(c, -22, 1, 0.62, -0.5, G.l); broadLeaf(c, 23, 2, 0.58, 0.5, G.l);
}

// ---------------------------------------------------------------- sunflower
export function sunHead(c, x, y, R, r = rng(3)) {
  for (const [n, k, f] of [[15, 1, '#e79d1f'], [15, 0.93, '#ffc62e']]) for (let i = 0; i < n; i++) {
    const a = ((i + (k < 1 ? 0.5 : 0)) / n) * TAU; leaf(c, x + Math.sin(a) * R * 0.42, y - Math.cos(a) * R * 0.42, a, R * 0.68 * k, R * 0.17, f);
  }
  ell(c, x, y, R * 0.55, R * 0.53, '#5b3418'); ell(c, x, y, R * 0.44, R * 0.42, '#7a4a22'); ell(c, x, y, R * 0.24, R * 0.22, '#4a2a14');
  c.fillStyle = '#c98b45';
  for (let i = 0; i < 16; i++) { const a = i * 2.4, q = R * 0.49 * Math.sqrt(i / 16); c.beginPath(); c.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, R * 0.035, 0, TAU); c.fill(); }
}
function sunflower(c, stage, r) {
  if (stage === 0) { mound(c, 21, 2, r); sprout(c, 0, 12); return; }
  shadow(c, [0, 13, 17, 22][stage]); mound(c, 17);
  const h = [0, 21, 30, 29][stage], bend = (r() - 0.5) * 5;
  curve(c, 0, 2, -bend, -h * 0.5, bend, -h, '#4f8534', [0, 2.8, 3.6, 4.2][stage]);
  const L = [0, 12, 15, 17][stage];
  for (const [t, s] of stage === 1 ? [[0.45, 1], [0.6, -1], [0.98, 0.35], [0.98, -0.35]] : [[0.2, 1], [0.34, -1], [0.54, 1], [0.66, -1]]) {
    leaf(c, bend * t * 0.6, -h * t, s * (stage === 1 && t > 0.9 ? 0.5 : 1.12), L * (1.08 - t * 0.35), L * 0.33, s > 0 ? G.m : G.l, G.d);
  }
  if (stage === 2) {
    for (const a of [-0.9, 0.9, -0.45, 0.45, 0]) leaf(c, bend, -h + 4, a, 14, 4.6, a ? '#6fa53f' : '#94c454', G.d);
    leaf(c, bend - 2, -h - 3, -0.2, 10, 2.5, '#f2c03a'); leaf(c, bend + 2, -h - 3, 0.2, 10, 2.5, '#e6a927');
  }
  if (stage === 3) sunHead(c, bend, -h - 3, 19.5, r);
}

// ---------------------------------------------------------------- apple tree (the tree itself always stays)
export function appleFruit(c, x, y, s, green = false) {
  curve(c, x, y - 4 * s, x + 0.5 * s, y - 7 * s, x + 2 * s, y - 8 * s, '#6a4324', 1.3 * s);
  ell(c, x, y, 5.4 * s, 5.2 * s, green ? rad(c, x - 2 * s, y - 2 * s, 8 * s, '#e3f0a4', '#a6c950', '#7ba038') : rad(c, x - 2 * s, y - 2 * s, 8 * s, '#ff8468', '#df2f2c', '#a11a24'));
  ell(c, x - 2 * s, y - 2.2 * s, 1.3 * s, 1 * s, 'rgba(255,255,255,.75)');
}
function canopy(c, blobs, tones, r) {
  for (const [x, y, R] of blobs) ell(c, x + 1.5, y + 3, R, R * 0.9, tones[0]);
  for (const [x, y, R] of blobs) ell(c, x, y, R * 0.94, R * 0.84, tones[1]);
  for (const [x, y, R] of blobs) ell(c, x - R * 0.24, y - R * 0.28, R * 0.58, R * 0.46, tones[2]);
  c.save(); c.globalAlpha *= 0.7;
  for (const [x, y, R] of blobs) for (let i = 0; i < 7; i++) { const a = r() * TAU, q = R * 0.86 * Math.sqrt(r()); leaf(c, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.88, a, 5.2, 1.9, r() > 0.45 ? tones[2] : tones[0]); }
  c.restore();
}
function apple(c, stage, r) {
  shadow(c, 24, 8, 0.3); ell(c, 0, 3, 17, 5, '#7a9a4a');
  c.beginPath(); c.moveTo(-7, 4); c.quadraticCurveTo(-3.6, -4, -4, -20); c.lineTo(4, -20); c.quadraticCurveTo(3.4, -4, 7.5, 4); c.closePath();
  c.fillStyle = lin(c, -6, 0, 6, 0, '#a5744a', '#7c5030', '#5a3820'); c.fill();
  curve(c, 0, -12, -8, -20, -14, -27, '#7c5030', 3.4); curve(c, 0, -13, 8, -20, 14, -27, '#5f3c22', 3.2); curve(c, 0, -14, 0, -26, 1, -36, '#6c4429', 3);
  if (stage === 0) { canopy(c, [[-13, -29, 9.5], [13, -28, 9], [0, -39, 10.5]], ['#4d7a35', '#6c9d45', '#93bf5f'], r); return; }
  const blobs = stage === 1 ? [[-13, -28, 12], [13, -27, 12], [0, -40, 13]] : [[-15, -28, 13.5], [15, -27, 13.5], [0, -26, 13], [-7, -42, 13], [8, -42, 13]];
  canopy(c, blobs, ['#3f6d2d', '#5b923b', '#8abb52'], r);
  if (stage === 1) for (const [x, y] of [[-17, -31], [-8, -25], [9, -30], [18, -24], [-3, -44], [6, -39]]) { for (let i = 0; i < 5; i++) ell(c, x + Math.cos(i * 1.256) * 2.2, y + Math.sin(i * 1.256) * 2, 1.8, 1.7, i % 2 ? '#ffe3e8' : '#ffffff'); ell(c, x, y, 1.1, 1.1, '#f0b23f'); }
  if (stage === 2) for (const [x, y] of [[-17, -26], [-4, -30], [12, -24], [18, -34], [-9, -45], [6, -43]]) appleFruit(c, x, y, 0.62, true);
  if (stage === 3) for (const [x, y, s] of [[-19, -25, 1], [-6, -28, 1.06], [9, -23, 1.08], [20, -31, 0.98], [-11, -43, 0.95], [4, -45, 1], [15, -44, 0.85]]) appleFruit(c, x, y, s * 1.08);
}

const PAINT = { wheat, carrot, strawberry, pumpkin, sunflower, apple };
export const CROP_VARIANTS = 3;
/** Art box around the ground point used for caching: x -36..36, y -72..14. */
export const CROP_BOX = Object.freeze({ x: -36, y: -72, w: 72, h: 86 });
export function paintCrop(c, cropId, stage, variant = 0) {
  PAINT[cropId](c, stage, rng(cropId.length * 97 + stage * 13 + variant * 7 + 5));
}

/** A single harvested item (flying token / emblem). Fits roughly in a 20px circle. */
export function paintProduce(c, cropId) {
  if (cropId === 'wheat') { c.save(); c.scale(0.66, 0.66); c.translate(0, 13); for (const a of [-0.4, 0.4, 0]) { c.save(); c.rotate(a); wheatStalk(c, 0, 0, 11, 3, rng(2)); c.restore(); } c.restore(); line(c, [[-2.6, 4], [2.6, 4]], '#a4482f', 2.6); }
  else if (cropId === 'carrot') { c.save(); c.translate(0, -3); for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(0, -3); c.rotate(a); leaf(c, 0, 0, 0, 9, 2.6, G.m); c.restore(); } c.beginPath(); c.moveTo(-5, -2); c.bezierCurveTo(-5, -5, 5, -5, 5, -2); c.quadraticCurveTo(4, 7, 0, 13); c.quadraticCurveTo(-4, 7, -5, -2); c.fillStyle = lin(c, -5, 0, 5, 0, '#ffab4d', '#ef7d22', '#cf5f19'); c.fill(); c.restore(); }
  else if (cropId === 'strawberry') berry(c, 0, 0, 1.05);
  else if (cropId === 'pumpkin') pumpkinFruit(c, 0, 8, 0.72);
  else if (cropId === 'sunflower') sunHead(c, 0, 0, 12);
  else appleFruit(c, 0, 1, 1.5);
}
