import { cpuContext } from '../platform/device.js';
import { CROP_BOX, paintCrop, paintProduce } from './crops.js';
import { TOOL_BOX, paintTool } from './tools.js';
import { paintWorker } from './workers.js';
import { paintIcon } from './icons.js';

export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

/** Lazily prerendered sprites at the current pixel density. Bounded: the key space is finite and cleared on rescale. */
export class AssetCache {
  constructor() { this.density = 1; this.map = new Map(); }
  setDensity(d) { const q = Math.min(3, Math.max(0.5, d)); if (Math.abs(q - this.density) > 0.01) { this.density = q; this.map.clear(); } }
  #get(key, box, paint) {
    let s = this.map.get(key);
    if (!s) {
      const d = this.density, cv = makeCanvas(box.w * d, box.h * d), c = cpuContext(cv);
      c.scale(d, d); c.translate(-box.x, -box.y); paint(c);
      s = { cv, ...box }; this.map.set(key, s);
    }
    return s;
  }
  crop(id, stage, variant) { return this.#get(`c${id}${stage}${variant}`, CROP_BOX, (c) => paintCrop(c, id, stage, variant)); }
  produce(id) { return this.#get(`p${id}`, { x: -18, y: -20, w: 36, h: 40 }, (c) => paintProduce(c, id)); }
  tool(rank, frame) { return this.#get(`t${rank}.${frame}`, TOOL_BOX, (c) => paintTool(c, rank, 0.6 + frame * (Math.PI / 24))); }
  worker(v, walk, swing) { return this.#get(`w${v}.${walk}.${swing}`, { x: -22, y: -52, w: 46, h: 60 }, (c) => paintWorker(c, v, walk / 6, swing / 6)); }
}
export function blit(c, s, x, y, k = 1) { c.drawImage(s.cv, x + s.x * k, y + s.y * k, s.w * k, s.h * k); }

/** DOM icon drawn by the same painters as the game world. */
export function iconElement(id, px = 48) {
  const cv = makeCanvas(px * 2, px * 2); cv.className = 'icon'; cv.dataset.icon = id; cv.setAttribute('aria-hidden', 'true');
  drawIcon(cv, id); return cv;
}
export function drawIcon(cv, id) {
  const c = cpuContext(cv); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.scale(cv.width / 68, cv.width / 68); c.translate(34, 34); paintIcon(c, id); cv.dataset.icon = id;
}
