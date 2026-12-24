// Data-URL sprites for DOM screens, rasterised on demand by the game renderers and cached.
import { drawObject } from '../art/sprites.js';
import { ITEMS } from '../art/items.js';
import { drawVacuum } from '../art/vacuum.js';
import { paintRoom, roomOrigin } from '../art/background.js';
import { WORLDS } from '../content/worlds.js';
import { objAt, RADIUS } from '../content/objects.js';
import { propDist } from '../content/levels.js';
import { makeRng } from '../core/util.js';
import { pixCanvas } from './icons.js';

const cache = new Map();
const once = (k, f) => { let v = cache.get(k); if (!v) cache.set(k, (v = f())); return v; };
const trim = (g) => { let x0 = g.w, y0 = g.h, x1 = 0, y1 = 0; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.b[y * g.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } const w = x1 - x0 + 1, h = y1 - y0 + 1, b = new Uint32Array(w * h); for (let y = 0; y < h; y++) b.set(g.b.subarray((y0 + y) * g.w + x0, (y0 + y) * g.w + x0 + w), y * w); return { w, h, b }; };
const shot = (g) => { const q = trim(g); return { w: q.w, h: q.h, url: pixCanvas(q, 2).toDataURL() }; };
/** <img> markup scaled so the longest side is `s` design units. */
const img = (o, s, cls = '') => { const k = s / Math.max(o.w, o.h); return `<img class="spr ${cls}" alt="" draggable="false" src="${o.url}" style="width:calc(${(o.w * k).toFixed(1)}*var(--u));height:calc(${(o.h * k).toFixed(1)}*var(--u))">`; };
export const objectImg = (world, rank, gold, s, cls) => img(once(`o${world}/${rank}/${gold ? 1 : 0}`, () => shot(drawObject(ITEMS[world][rank], (rank / 5) | 0, 1, gold))), s, cls);
export const machineImg = (model, skin, s, cls, dir = 5) => img(once(`m${model}/${skin}/${dir}`, () => shot(drawVacuum(model, skin, dir, 0))), s, cls);
/** A small real room, painted by the level renderer, used for world cards. */
export function worldThumb(w) {
  return once('w' + w, () => {
    const W = WORLDS[w - 1], rng = makeRng(w * 977), key = 'abcd'[(w * 3) % 4], P = W.props[key], lv = { world: w, w: 176, h: 78, local: 3, zone: 0, decals: [{ k: w & 1, x: 122, y: 46 }], props: [{ k: key, w: P[0], h: P[1], s: P[2], x: 8 + P[0] / 2, y: Math.min(76 - P[1] / 2, 34 + P[1] / 4) }] };
    const g = paintRoom(lv), put = []; for (const t of [15 + (w % 5), 10 + ((w * 2) % 5), 5, 7, 12, 1, 3, 2, 0, 4]) for (let i = 0; i < 40; i++) { const r = RADIUS[t], x = rng.range(r + 2, lv.w - r - 2), y = rng.range(r + 2, lv.h - r - 2); if (propDist(lv.props[0], x, y) < r + 1 || put.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + r - 1)) continue; put.push([x, y, r, t]); break; }
    put.sort((a, b) => a[1] - b[1]); for (const [x, y, , t] of put) { const s = drawObject(ITEMS[w][t], (t / 5) | 0), X = Math.round(roomOrigin.x + x * 1.5 - s.w / 2), Y = Math.round(roomOrigin.y + y * 1.5 - s.h / 2); for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.b[j * s.w + i], n = (Y + j) * g.w + X + i; if (c >>> 24 > 128 && X + i >= 0 && X + i < g.w && Y + j >= 0 && Y + j < g.h) g.b[n] = c; } }
    return pixCanvas(g).toDataURL();
  });
}
export const thumbReady = (w) => cache.has('w' + w);
export { objAt };
