// UI icons and world signs. Icons are drawn in a 64x64 box centred on (0,0).
import { ell, leaf, line, curve, lin, poly, rr, rad, TAU } from './draw.js';
import { paintProduce } from './crops.js';
import { paintTool } from './tools.js';
import { paintWorker } from './workers.js';
import { PLOTS } from '../data/plots.js';

export function paintCoin(c, R = 24, squash = 1) {
  c.save(); c.scale(squash, 1); ell(c, 0, R * 0.09, R, R, '#a86b1a'); ell(c, 0, 0, R, R, lin(c, -R, -R, R, R, '#ffe99a', '#f4c04a', '#d8932a')); ell(c, 0, 0, R * 0.76, R * 0.76, '#d99a2f'); ell(c, 0, R * 0.05, R * 0.72, R * 0.72, lin(c, 0, -R, 0, R, '#f9d468', '#ffe28a'));
  c.scale(R / 24, R / 24); for (const a of [0, 0.62, -0.62]) { c.save(); c.translate(0, 9); c.rotate(a); line(c, [[0, 0], [0, -11]], '#b8761d', 2.4); for (const s of [-1, 1]) { leaf(c, 0, -8, s * 0.55, 8, 2.8, '#b8761d'); } leaf(c, 0, -11, 0, 9, 3, '#b8761d'); c.restore(); }
  ell(c, -11, -13, 5, 2.2, 'rgba(255,255,255,.75)', -0.75); c.restore();
}
export function paintBasket(c, fill = 1) {
  c.beginPath(); c.arc(0, -4, 20, Math.PI, 0); c.strokeStyle = '#7a4a26'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#c08a50'; c.lineWidth = 2.4; c.stroke();
  if (fill) for (const [x, y, id] of [[-12, -6, 'apple'], [12, -7, 'carrot'], [0, -10, 'wheat'], [-1, -3, 'strawberry']]) { c.save(); c.translate(x, y); c.scale(0.9, 0.9); paintProduce(c, id); c.restore(); }
  c.beginPath(); c.moveTo(-25, -3); c.lineTo(25, -3); c.quadraticCurveTo(22, 22, 14, 23); c.lineTo(-14, 23); c.quadraticCurveTo(-22, 22, -25, -3); c.fillStyle = lin(c, -25, 0, 25, 0, '#d9a263', '#b87d43', '#8a5830'); c.fill();
  c.save(); c.clip(); for (let y = 0; y < 5; y++) for (let x = -5; x < 6; x++) rr(c, x * 9 + (y % 2) * 4.5 - 4, y * 5.4 - 2, 8, 4, 2, (x + y) & 1 ? 'rgba(255,225,170,.35)' : 'rgba(90,50,20,.22)'); c.restore();
  rr(c, -27, -6, 54, 6.5, 3, '#cf9758', '#7a4a26', 1.4);
}
export function paintLock(c) {
  c.beginPath(); c.arc(0, -7, 10.5, Math.PI, 0); c.lineTo(10.5, 0); c.moveTo(-10.5, -7); c.lineTo(-10.5, 0); c.strokeStyle = '#6f675c'; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#cfc8b8'; c.lineWidth = 2.6; c.stroke();
  rr(c, -17, -3, 34, 26, 6, lin(c, 0, -3, 0, 23, '#ffdf83', '#d99a30'), '#8f5d1c', 2); ell(c, 0, 7, 4, 4, '#6b4216'); poly(c, [[-2.4, 8], [2.4, 8], [3.4, 17], [-3.4, 17]], '#6b4216');
}
function soilIcon(c) {
  c.beginPath(); c.moveTo(-27, 10); c.quadraticCurveTo(-18, 0, 0, 1); c.quadraticCurveTo(18, 0, 27, 10); c.quadraticCurveTo(27, 24, 14, 25); c.lineTo(-14, 25); c.quadraticCurveTo(-27, 24, -27, 10); c.fillStyle = lin(c, 0, 0, 0, 25, '#9a6a4a', '#5f3d2b'); c.fill(); for (const [x, y] of [[-15, 12], [12, 15], [-3, 19], [18, 9]]) ell(c, x, y, 2.6, 2, '#c49a74');
  curve(c, 0, 5, -2, -8, 0, -18, '#4f8534', 4.6); leaf(c, 0, -10, -1.05, 25, 8, '#8fc456', '#4f8534'); leaf(c, 0, -14, 0.95, 26, 8.4, '#6fa53f', '#3f7030');
  for (const [x, y] of [[-20, -22], [22, -24]]) { line(c, [[x, y + 6], [x, y - 4]], '#f0b534', 3.4); line(c, [[x - 4.4, y], [x, y - 5], [x + 4.4, y]], '#f0b534', 3.4); }
}
function helperIcon(c) { c.save(); c.translate(-1, 33); c.scale(1.4, 1.4); paintWorker(c, 0, 0, 0); c.restore(); }
function marketIcon(c) {
  for (const x of [-21, 21]) line(c, [[x, -8], [x, 25]], '#8a5a35', 4.4); rr(c, -26, 7, 52, 18, 3, lin(c, 0, 7, 0, 25, '#cf9758', '#96673c'), '#74492a', 1.4);
  for (const [x, id] of [[-15, 'carrot'], [0, 'pumpkin'], [15, 'apple']]) { c.save(); c.translate(x, 2); c.scale(0.85, 0.85); paintProduce(c, id); c.restore(); }
  for (let i = 0; i < 5; i++) { const x = -29 + i * 11.6; c.beginPath(); c.moveTo(x + 2 - (i - 2) * 0.9, -25); c.lineTo(x + 9.6 - (i - 2) * 0.9, -25); c.lineTo(x + 11.6, -10); c.arc(x + 5.8, -10, 5.8, 0, Math.PI); c.closePath(); c.fillStyle = i % 2 ? '#fff3dc' : '#cf5546'; c.fill(); }
}
function gear(c, col = '#6b4a30') { for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * TAU); rr(c, -5, -28, 10, 14, 3, col); c.restore(); } ell(c, 0, 0, 20.5, 20.5, col); c.globalCompositeOperation = 'destination-out'; ell(c, 0, 0, 8.5, 8.5, '#000'); c.globalCompositeOperation = 'source-over'; }
const pause = (c) => { rr(c, -17, -21, 12, 42, 4, '#6b4a30'); rr(c, 5, -21, 12, 42, 4, '#6b4a30'); };
const play = (c) => poly(c, [[-12, -20], [20, 0], [-12, 20]], '#6b4a30', '#6b4a30', 6);
function trophy(c) {
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 18, -10, 9, 10, 0, 0, TAU); c.strokeStyle = '#c98a24'; c.lineWidth = 4.4; c.stroke(); }
  c.beginPath(); c.moveTo(-18, -25); c.lineTo(18, -25); c.quadraticCurveTo(18, 4, 0, 8); c.quadraticCurveTo(-18, 4, -18, -25); c.fillStyle = lin(c, -18, 0, 18, 0, '#ffe99a', '#f4c04a', '#d08a26'); c.fill(); rr(c, -4, 6, 8, 10, 1, '#d8932a'); rr(c, -14, 15, 28, 9, 3, '#8a5a35'); ell(c, -9, -14, 2.6, 7, 'rgba(255,255,255,.6)', 0.15);
}
export function paintGrandHarvest(c) { for (let i = 0; i < 12; i++) { c.save(); c.rotate((i / 12) * TAU); poly(c, [[-4, -14], [4, -14], [7, -31], [-7, -31]], i % 2 ? '#ffe28a' : '#f4c04a'); c.restore(); } ell(c, 0, 0, 20, 20, rad(c, 0, 0, 20, '#fffbe0', '#ffd866')); c.save(); c.translate(0, 3); c.scale(0.62, 0.62); paintBasket(c); c.restore(); }
function close(c) { for (const s of [-1, 1]) line(c, [[-14 * s, -14], [14 * s, 14]], '#6b4a30', 7); }
function check(c) { line(c, [[-15, 1], [-4, 12], [16, -12]], '#4f8534', 8); }

/** Plot identity: an emblem plate whose silhouette differs per field. */
export function paintEmblem(c, plotIndex) {
  const p = ['#f0cf7a', '#e9b06a', '#f0b8b0', '#f3c58a', '#cfe0c0', '#dfe6b4'][plotIndex], edge = '#7a4e2c';
  const shapes = [() => { c.roundRect(-26, -22, 52, 44, 8); }, () => { c.moveTo(-27, -20); c.lineTo(27, -20); c.lineTo(20, 22); c.lineTo(-20, 22); c.closePath(); }, () => { c.moveTo(0, 26); c.bezierCurveTo(-34, 4, -26, -26, 0, -20); c.bezierCurveTo(26, -26, 34, 4, 0, 26); }, () => { c.ellipse(0, 0, 28, 22, 0, 0, TAU); }, () => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, R = i % 2 ? 22 : 28; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); }, () => { c.moveTo(-24, 22); c.lineTo(-24, -10); c.quadraticCurveTo(-22, -26, 0, -28); c.quadraticCurveTo(22, -26, 24, -10); c.lineTo(24, 22); c.closePath(); }];
  c.beginPath(); shapes[plotIndex](); c.fillStyle = p; c.fill(); c.strokeStyle = edge; c.lineWidth = 3.4; c.lineJoin = 'round'; c.stroke();
  c.save(); c.scale(1.35, 1.35); paintProduce(c, PLOTS[plotIndex].cropId); c.restore();
}
/** Standing wooden field marker. Origin = foot of the post. */
export function paintPlotSign(c, plotIndex, locked = false) {
  ell(c, 4, 1, 15, 4.5, 'rgba(45,30,12,.28)'); line(c, [[0, 0], [0, -26]], '#6b4226', 6.4); line(c, [[-0.8, 0], [-0.8, -26]], '#b27a45', 3.6);
  c.save(); c.translate(0, -36); c.scale(0.74, 0.74); if (locked) { rr(c, -28, -23, 56, 46, 6, lin(c, 0, -23, 0, 23, '#c98f56', '#a06b3b'), '#6b4226', 3); line(c, [[-26, 0], [26, 0]], 'rgba(90,50,20,.3)', 1.6); c.scale(0.86, 0.86); paintLock(c); } else paintEmblem(c, plotIndex); c.restore();
}

const ICONS = {
  coin: (c) => paintCoin(c, 27), basket: (c) => paintBasket(c), lock: paintLock, soil: soilIcon, helper: helperIcon, market: marketIcon, gear, pause, play, trophy, close, check, grand: paintGrandHarvest,
  ...Object.fromEntries(PLOTS.map((p, i) => [`plot${i}`, (c) => paintEmblem(c, i)])),
  ...Object.fromEntries([1.1, 0.88, 0.72, 0.82, 0.74, 0.84, 0.62].map((s, r) => [`tool${r}`, (c) => { c.save(); c.translate([-5, -4, 0, 0, 0, 0, 0][r], [-6, -5, -5, -12, -12, -6, 1][r]); c.scale(s, s); paintTool(c, r); c.restore(); }])),
};
export const ICON_IDS = Object.freeze(Object.keys(ICONS));
export function paintIcon(c, id) { ICONS[id](c); }
