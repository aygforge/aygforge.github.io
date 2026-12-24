// Converts Pix buffers to canvases and keeps animation frames in a byte-bounded LRU.
import { drawHero, HERO_ANIMS } from './hero.js';
import { drawFoe, EN_ANIMS } from './foes.js';
import { buildScene, SCENE_W, SCENE_H } from './scenes.js';
import { icon } from './icons.js';
import { drawTown, drawNpc, drawFire, NPC_FRAMES } from './town.js';
export function toCanvas(p) { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.c.buffer, p.c.byteOffset, p.c.length * 4), p.w, p.h), 0, 0); return c; }
export const CACHE = { limit: 48e6, bytes: 0, hits: 0, miss: 0, evict: 0, map: new Map() };
export function frame(k, make) {
  const M = CACHE.map; let e = M.get(k); if (e) { M.delete(k); M.set(k, e); CACHE.hits++; return e; } CACHE.miss++; e = make(); M.set(k, e); CACHE.bytes += e.b;
  while (CACHE.bytes > CACHE.limit && M.size > 40) { const [k0, v] = M.entries().next().value; M.delete(k0); CACHE.bytes -= v.b; CACHE.evict++; } return e;
}
const pack = (g, x) => Object.assign({ im: toCanvas(g), b: g.w * g.h * 4, lights: g.lights }, x);
const LOOP = { idle: 1, walk: 1, move: 1 };
const ft = (anim, i, n, last) => (LOOP[anim] ? i / n : anim === last && i === n - 1 ? 1 : (i + 0.5) / n);
export const lookKey = (l) => [l.style, l.main, l.off ? l.off.type[0] + l.off.T : 0, l.head, l.body, l.legs, l.boots, l.charm, l.ring, l.arrow || '', l.fx || ''].join('.');
export function heroFrame(look, anim, t) { const n = HERO_ANIMS[anim], i = Math.min(n - 1, Math.max(0, Math.floor(t * n))); return frame('h' + (look.k || (look.k = lookKey(look))) + anim + i, () => { const g = drawHero(look, anim, ft(anim, i, n, 'defeat')); return pack(g, { an: g.anchor }); }); }
export function foeFrame(id, anim, t, o) { const n = EN_ANIMS[anim], i = Math.min(n - 1, Math.max(0, Math.floor(t * n))); return frame('e' + id + (o.phase || 0) + (o.mut || '') + (o.elite ? 'E' : '') + anim + i, () => { const g = drawFoe(id, anim, ft(anim, i, n, 'death'), o); return pack(g, { gx: g.gx, gy: g.gy, stride: g.stride || 0 }); }); }
// scenes are heavier, so only a few stay alive
const scenes = new Map();
export function sceneOf(id) { let s = scenes.get(id); if (s) { scenes.delete(id); scenes.set(id, s); return s; } const b = buildScene(id); s = { ...b, layers: b.layers.map(l => ({ im: toCanvas(l.p), k: l.k, drift: l.drift })), top: '#' + ('000000' + (((b.layers[0].p.c[4] & 255) << 16 | (b.layers[0].p.c[4] & 65280) | (b.layers[0].p.c[4] >> 16 & 255)) >>> 0).toString(16)).slice(-6) }; scenes.set(id, s); while (scenes.size > 3) scenes.delete(scenes.keys().next().value); return s; }
export const sceneBytes = () => { let n = 0; for (const s of scenes.values()) n += s.layers.length * SCENE_W * SCENE_H * 4; return n; };
const thumbs = new Map();
export function sceneThumb(id, w, h) { const k = id + w; let c = thumbs.get(k); if (c) return c; const s = sceneOf(id); c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), cam = Math.round((s.mark || 256) - w / 2); for (const l of s.layers) { const o = -((Math.round(cam * l.k) % SCENE_W) + SCENE_W) % SCENE_W; for (let q = o; q < w; q += SCENE_W) x.drawImage(l.im, q, h - 174); } if (thumbs.size > 60) thumbs.clear(); thumbs.set(k, c); return c; }
// the town street is one wide picture, redrawn only when another chapter is recovered
let street = null;
export function townStrip(done) { if (!street || street.done !== done) { const g = drawTown(done); street = { done, im: toCanvas(g), lights: g.lights }; } return street; }
export function npcFrame(id, t) { const i = Math.min(NPC_FRAMES - 1, Math.floor(t * NPC_FRAMES)); return frame('npc' + id + i, () => { const g = drawNpc(id, (i + 0.1) / NPC_FRAMES); return pack(g, { gx: g.gx, gy: g.gy }); }); }
export function fireFrame(t) { const i = Math.floor(t * 8) % 8; return frame('fire' + i, () => { const g = drawFire(i / 8); return pack(g, { gx: g.gx, gy: g.gy }); }); }
const icons = new Map();
export function iconCanvas(k) { let c = icons.get(k); if (!c) { c = toCanvas(icon(k)); icons.set(k, c); } return c; }
