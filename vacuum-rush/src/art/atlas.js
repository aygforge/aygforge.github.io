// Lazy sprite cache: rotated object rasters, silhouettes and machine headings, bounded by an LRU.
import { ITEMS } from './items.js';
import { drawObject } from './sprites.js';
import { drawVacuum, HEADINGS } from './vacuum.js';
import { TAU } from '../core/util.js';

export const ANGLES = 24;
const LIMIT = 1400;
const canvasOf = (w, h, b) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.buffer, b.byteOffset, w * h * 4), w, h), 0, 0); return c; };
const SHADE = 0x5a3a2426; // packed ABGR, soft plum
function shadowCanvas(g) { const b = new Uint32Array(g.w * g.h); for (let i = 0; i < b.length; i++) if (g.b[i] >>> 24 > 90) b[i] = SHADE; return canvasOf(g.w, g.h, b); }

export class Atlas {
  constructor() { this.map = new Map(); this.vac = new Map(); this.budget = 0; this.made = 0; }
  #touch(k, v) { this.map.delete(k); this.map.set(k, v); if (this.map.size > LIMIT) { const first = this.map.keys().next().value; this.map.delete(first); } }
  /** Resting sprite with its contact shadow baked in. bucket = angle index. */
  rest(world, rank, gold, bucket) {
    const k = `r${world}/${rank}/${gold}/${bucket}`; let s = this.map.get(k); if (s) return s;
    const a = this.spin(world, rank, gold, bucket, true), c = document.createElement('canvas'), d = rank < 10 ? 2 : 3; c.width = a.c.width + d; c.height = a.c.height + d;
    const x = c.getContext('2d'); x.drawImage(a.sh, d - 1, d); x.drawImage(a.c, 0, 0); s = { c, o: a.o }; this.#touch(k, s); return s;
  }
  /** Moving sprite + separate shadow. Returns the nearest ready angle when the frame budget is spent. */
  spin(world, rank, gold, bucket, force = false) {
    const base = `s${world}/${rank}/${gold}/`; let s = this.map.get(base + bucket); if (s) return s;
    if (!force && this.budget <= 0) for (let i = 1; i <= ANGLES / 2; i++) { s = this.map.get(base + ((bucket + i) % ANGLES)) || this.map.get(base + ((bucket - i + ANGLES) % ANGLES)); if (s) return s; }
    const t = performance.now(), g = drawObject(ITEMS[world][rank], (rank / 5) | 0, 1, !!gold, (bucket / ANGLES) * TAU);
    s = { c: canvasOf(g.w, g.h, g.b), sh: shadowCanvas(g), o: g.w / 2 }; this.#touch(base + bucket, s); this.budget -= performance.now() - t; this.made++; return s;
  }
  machine(model, skin, dir, frame) {
    const base = `${model}/${skin}/`; const k = base + dir + '/' + frame; let s = this.vac.get(k); if (s) return s;
    if (this.budget <= 0) for (let i = 0; i <= HEADINGS / 2; i++) for (const f of [frame, frame ^ 1]) { s = this.vac.get(`${base}${(dir + i) % HEADINGS}/${f}`) || this.vac.get(`${base}${(dir - i + HEADINGS) % HEADINGS}/${f}`); if (s) return s; }
    return this.#makeMachine(k, model, skin, dir, frame);
  }
  #makeMachine(k, model, skin, dir, frame) { const t = performance.now(); if (this.vac.size > 200) this.vac.clear(); const g = drawVacuum(model, skin, dir, frame), s = { c: canvasOf(g.w, g.h, g.b), ox: g.ox, oy: g.oy }; s.w = document.createElement('canvas'); s.w.width = g.w; s.w.height = g.h; const q = s.w.getContext('2d'); q.drawImage(s.c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, g.w, g.h); this.vac.set(k, s); this.budget -= performance.now() - t; return s; }
  /** Use idle frame time to finish the current machine's headings. */
  warm(model, skin, near) { if (this.budget <= 5) return; for (let i = 0; i <= HEADINGS / 2; i++) for (const d of [(near + i) % HEADINGS, (near - i + HEADINGS) % HEADINGS]) for (let f = 0; f < 2; f++) { const k = `${model}/${skin}/${d}/${f}`; if (!this.vac.has(k)) { this.#makeMachine(k, model, skin, d, f); return; } } }
}
