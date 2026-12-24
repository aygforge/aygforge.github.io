// Object sprite factory: registry id -> cached pixel sprites (rotated re-rasterisation, never resampled).
import { Pix } from './pix.js';

export const ART = 1.5;                       // art pixels per world unit
export const GROUP_R = [13, 18, 25, 36];      // sprite half-extent in art pixels per weight group
const PAD = 4;

/** Rasterise object drawing fn. zoom multiplies the native pixel size. */
export function drawObject(fn, group, k = 1, gold = false, rot = 0, zoom = 1) {
  const R = GROUP_R[group] * k * zoom, n = Math.ceil((R * (rot ? 1.36 : 1.08) + PAD) * 2);
  const g = new Pix(n, n, n / 2, n / 2, R / 20, rot);
  fn(g); g.outline(); if (gold) g.gild();
  return g;
}
