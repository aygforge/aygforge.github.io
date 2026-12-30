// Eight members of one farmhand family. Origin = feet; about 46px tall.
import { ell, line, lin, rr, curve, TAU } from './draw.js';

export const WORKERS = Object.freeze([
  { shirt: '#d9604f', overall: '#4f7f9c', skin: '#f0c49b', hair: '#6b3f22', hat: 'straw', band: '#b5443a' },
  { shirt: '#f0b83f', overall: '#5f8a4c', skin: '#c98c5f', hair: '#2f211a', hat: 'scarf', band: '#e27a3a' },
  { shirt: '#7fb0b5', overall: '#8a5a44', skin: '#8f5b3c', hair: '#241812', hat: 'straw', band: '#3f7d85' },
  { shirt: '#f4e6c8', overall: '#b5443a', skin: '#f3d0ae', hair: '#d59a3e', hat: 'cap', band: '#4f7f9c' },
  { shirt: '#a7c46a', overall: '#6d5a8a', skin: '#d9a273', hair: '#51301c', hat: 'bucket', band: '#6d5a8a' },
  { shirt: '#ec9aa0', overall: '#51708f', skin: '#a56c47', hair: '#1f1612', hat: 'scarf', band: '#f4cd66' },
  { shirt: '#e58b45', overall: '#3f6d5d', skin: '#f0c49b', hair: '#b9b2a6', hat: 'straw', band: '#3f6d5d' },
  { shirt: '#c7d8dd', overall: '#a86a2f', skin: '#6f452d', hair: '#19110d', hat: 'cap', band: '#c9483f' },
].map(Object.freeze));

/** walk: 0..1 stride phase; swing: 0..1 cutting motion (0 = none). Faces right. */
export function paintWorker(c, variant, walk = 0, swing = 0) {
  const w = WORKERS[variant], st = Math.sin(walk * TAU), bob = Math.abs(st) * 1.4, lean = swing ? Math.sin(swing * Math.PI) : 0;
  ell(c, 1, 1, 12, 4, 'rgba(45,30,12,.28)');
  for (const s of [-1, 1]) { const f = st * 5 * s; line(c, [[s * 3.4, -11], [s * 3.4 + f * 0.7, -2]], '#3f5a6b', 5); line(c, [[s * 3.4, -11], [s * 3.4 + f * 0.7, -2.4]], w.overall, 4.2); ell(c, s * 3.4 + f * 0.7 + 1.4, -1, 4, 2.5, '#5a3820'); }
  c.save(); c.translate(0, -bob); c.rotate(lean * 0.24);
  rr(c, -13, -23, 8, 12, 3, '#b27a45'); line(c, [[-12, -19], [-6, -19]], '#8a5a35', 1.2); ell(c, -9, -23.5, 4, 2.6, '#f0c659'); // back basket
  rr(c, -8.5, -26, 17, 17, 6, lin(c, -8, 0, 8, 0, w.shirt, w.shirt)); rr(c, -7.5, -19, 15, 11, [2, 2, 5, 5], w.overall); for (const x of [-4.4, 4.4]) line(c, [[x, -25], [x, -18]], w.overall, 2.6); ell(c, -4.4, -18, 1.1, 1.1, '#f4cd66'); ell(c, 4.4, -18, 1.1, 1.1, '#f4cd66');
  const hx = 12 + lean * 6, hy = -17 + lean * 7 - st * 1.5; line(c, [[6, -23], [hx, hy]], w.shirt, 4.8); ell(c, hx, hy, 2.6, 2.6, w.skin);
  c.save(); c.translate(hx, hy); c.rotate(-0.5 + lean * 1.7); line(c, [[0, 0], [3, -6]], '#74492a', 2.4); c.beginPath(); c.arc(8, -11, 6.5, 2.6, 6.0); c.strokeStyle = '#e4eaec'; c.lineWidth = 2.4; c.stroke(); c.restore();
  // head
  ell(c, 0, -34, 9.2, 8.8, w.hair); ell(c, 1.2, -33, 8.3, 8, w.skin); ell(c, 4.4, -33.4, 1.15, 1.6, '#35251c'); ell(c, -1, -33.4, 1.15, 1.6, '#35251c'); ell(c, 6.4, -30.6, 1.8, 1.2, 'rgba(230,100,80,.4)'); ell(c, -2.6, -30.6, 1.8, 1.2, 'rgba(230,100,80,.4)'); curve(c, 0.4, -29.6, 2, -28.2, 3.6, -29.6, '#8a4a34', 1.1);
  if (w.hat === 'straw') { ell(c, 0, -38, 14.5, 4.6, '#d9a941'); ell(c, 0, -38.8, 13.5, 3.9, '#f5d57c'); rr(c, -7.6, -46, 15.2, 8.4, [6, 6, 1, 1], '#f0c964'); rr(c, -7.6, -41, 15.2, 2.8, 0.5, w.band); }
  else if (w.hat === 'bucket') { rr(c, -8.4, -45, 16.8, 9, [6, 6, 1, 1], '#d9d0ae'); ell(c, 0, -37.4, 12, 3.8, '#c5ba92'); rr(c, -8.4, -39.6, 16.8, 2.2, 0.5, w.band); }
  else if (w.hat === 'cap') { rr(c, -8.8, -44.4, 17.4, 8.6, [8, 8, 1, 1], w.band); ell(c, 9, -36.6, 6.5, 2.2, w.band); ell(c, 0, -44.2, 1.6, 1.2, '#fff3d0'); }
  else { c.beginPath(); c.moveTo(-9.6, -34); c.quadraticCurveTo(-9, -45, 1, -44.4); c.quadraticCurveTo(10, -44, 9.8, -37); c.quadraticCurveTo(0, -40.5, -9.6, -34); c.fillStyle = w.band; c.fill(); ell(c, -10.5, -34.5, 2.6, 3.6, w.band, 0.5); for (const [x, y] of [[-4, -41], [2, -42], [6, -40.5]]) ell(c, x, y, 1, 1, '#fff6e0'); }
  c.restore();
}
