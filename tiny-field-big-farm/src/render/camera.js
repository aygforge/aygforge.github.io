import { PLOTS } from '../data/plots.js';
import { FARM_BOUNDS } from './buildings.js';

/** The farmhouse door opens onto the lane between the first two fields. */
export const FARM_POS = Object.freeze({ x: 304, y: 4 });
const PAD = Object.freeze({ side: 34, top: 14, bottom: 62 });

/** World rectangle that must stay visible: open fields, the next field for sale, and the farmstead. */
export function focusBounds(openPlots) {
  const b = FARM_BOUNDS[openPlots - 1];
  let x0 = FARM_POS.x + b.x, y0 = FARM_POS.y + b.y, x1 = x0 + b.w, y1 = y0 + b.h;
  for (let i = 0; i < Math.min(PLOTS.length, openPlots + 1); i++) {
    const p = PLOTS[i];
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y - 20); x1 = Math.max(x1, p.x + p.w); y1 = Math.max(y1, p.y + p.h);
  }
  return { x0: x0 - PAD.side, y0: y0 - PAD.top, x1: x1 + PAD.side, y1: y1 + PAD.bottom };
}

/** rect = free screen area {x,y,w,h} in CSS px, not covered by header and panel. */
export function fitView(openPlots, rect) {
  const b = focusBounds(openPlots);
  const scale = Math.min(rect.w / (b.x1 - b.x0), rect.h / (b.y1 - b.y0), 2.2);
  return { scale, ox: rect.x + rect.w / 2 - ((b.x0 + b.x1) / 2) * scale, oy: rect.y + rect.h / 2 - ((b.y0 + b.y1) / 2) * scale };
}

export class Camera {
  constructor() { this.scale = 1; this.ox = 0; this.oy = 0; this.anim = null; }
  get target() { return this.anim?.to ?? { scale: this.scale, ox: this.ox, oy: this.oy }; }
  jump(v) { Object.assign(this, v); this.anim = null; }
  glide(to, now, ms) { this.anim = { from: { scale: this.scale, ox: this.ox, oy: this.oy }, to, start: now, ms }; }
  update(now) {
    if (!this.anim) return false;
    const { from, to, start, ms } = this.anim, k = Math.min(1, Math.max(0, (now - start) / ms)), e = k * k * (3 - 2 * k);
    for (const f of ['scale', 'ox', 'oy']) this[f] = from[f] + (to[f] - from[f]) * e;
    if (k === 1) this.anim = null;
    return true;
  }
  toWorld(sx, sy) { return { x: (sx - this.ox) / this.scale, y: (sy - this.oy) / this.scale }; }
  toScreen(x, y) { return { x: x * this.scale + this.ox, y: y * this.scale + this.oy }; }
}
