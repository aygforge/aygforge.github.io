// Lazy sprite cache shared by the game and the Asset Viewer. Bounded by estimated pixel bytes, least recently used first out.
import { Px } from '../art/raster.js';
import { E } from '../art/enemies.js';
import { B } from '../art/bosses.js';
import { drawCourier, drawBag, drawWeapon, drawDrone } from '../art/couriers.js';
import { drawProp, propSize, propAnimated } from '../art/props.js';
import { paintArena, HAZ, HAZ_ANIM } from '../art/tiles.js';
import { PROJ, PICKUP, FX, bulletArt } from '../art/proj.js';
import { drawIcon } from '../art/icons.js';
const TAU = Math.PI * 2;
export const FXP = 10; // transparent margin around effect sprites
export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function blit(buf, w, h) { const c = mk(w, h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.buffer, buf.byteOffset, w * h * 4), w, h), 0, 0); return c; }
export const POSES = { idle: 4, walk: 6, wind: 4, act: 2, roll: 8, rec: 2, hit: 1, stun: 2, spawn: 4, death: 5 };
export const CPOSES = { idle: 4, walk: 6, attack: 2, moveattack: 6, hit: 1, dodge: 2, cheer: 4, down: 3 };
// facing angle -> [direction 0 front / 1 side / 2 back, mirrored]
export const facing = a => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > .62 ? [1, c < 0] : [s >= 0 ? 0 : 2, false]; };
export const enemySize = id => id.endsWith('_mini') ? [164, 150, 82, 138] : id.endsWith('_boss') ? [212, 158, 106, 145] : [80, 76, 40, 66];
export function enemyK(pose, f, d, ph, st = {}) {
  const n = POSES[pose], q = f / n, k = { d, ph, leg: 0, w: 0, a: 0, t: q, shut: 0, ...st };
  switch (pose) { case 'walk': k.leg = Math.sin(q * TAU); break; case 'wind': k.w = .3 + .7 * f / (n - 1); break; case 'act': k.a = 1; k.w = f ? .15 : 0; k.leg = f ? .8 : -.8; break; case 'roll': k.a = 1; k.roll = q * TAU + .01; k.leg = Math.sin(q * TAU); break; case 'rec': k.a = f ? .1 : .4; k.shut = f; break; case 'hit': k.shut = 1; k.leg = .4; break; case 'stun': k.shut = 1; k.leg = f ? .3 : -.3; break; case 'spawn': k.shut = f < 2 ? 1 : 0; break; case 'death': k.shut = 1; k.w = .4; break; }
  return k;
}
export class SpriteCache {
  constructor(limit = 40 << 20) { this.m = new Map(); this.bytes = 0; this.limit = limit; this.clock = 0; this.bakes = 0; }
  put(key, s) { s.b = s.c.width * s.c.height * 4; s.u = this.clock; this.m.set(key, s); this.bytes += s.b; this.bakes++; if (this.bytes > this.limit) this.evict(); return s; }
  evict() { const l = [...this.m.entries()].filter(e => e[1].u < this.clock).sort((a, b) => a[1].u - b[1].u); for (const [k, s] of l) { if (this.bytes < this.limit * .8) break; this.m.delete(k); this.bytes -= s.b; s.c.width = s.c.height = 0; } }
  has(k) { const s = this.m.get(k); if (s) s.u = this.clock; return s; }
  bake(key, w, h, ax, ay, draw, o) { const p = new Px(w, h); p.at(ax, ay); draw(p); return this.put(key, { c: blit(p.render(o), w, h), w, h, ax, ay }); }
  get(key, w, h, ax, ay, draw, o) { return this.has(key) || this.bake(key, w, h, ax, ay, draw, o); }
  flash(key, s, col = '#ffffff', a = .78) { const k = key + '*' + col; const q = this.has(k); if (q) return q; const c = mk(s.w, s.h), x = c.getContext('2d'); x.drawImage(s.c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, s.w, s.h); return this.put(k, { c, w: s.w, h: s.h, ax: s.ax, ay: s.ay }); }
  enemy(id, pose, f, d, ph = 1, st, sk = '') {
    f %= POSES[pose]; const key = 'e|' + id + pose + f + d + ph + sk; const q = this.has(key); if (q) { q.key = key; return q; } const [w, h, ax, ay] = enemySize(id), fn = E[id] || B[id];
    const s = this.bake(key, w, h, ax, ay, p => { if (pose === 'death') { const z = f / 4; p.scale(1 + z * .22, 1 - z * .4); } else if (pose === 'hit') p.scale(1.06, .93); else if (pose === 'act') p.scale(f ? 1 : 1.04, f ? 1 : .97); fn(p, enemyK(pose, f, d, ph, st)); if (pose === 'death') p.dissolve(f * .22); if (pose === 'spawn') p.dissolve(.8 - f * .24, 3); }); s.key = key; return s;
  }
  courier(id, skin, d, pose, f, aim, weapon, bag) {
    f %= CPOSES[pose]; const qa = Math.round(aim / (TAU / 16)) & 15, key = ['c', id, skin, d, pose, f, qa, weapon, bag].join(); return this.has(key) || this.bake(key, 84, 78, 42, 62, p => { const q = f / CPOSES[pose], P = { bob: 0, leg: 0, aim: qa * TAU / 16 };
      if (pose === 'idle') P.bob = [0, .5, 1, .5][f], P.blink = f === 3; else if (pose === 'walk' || pose === 'moveattack') { P.leg = Math.sin(q * TAU); P.bob = Math.abs(Math.cos(q * TAU)) * 1.2; if (pose === 'moveattack') P.recoil = f % 3 === 0 ? 1 : .2; } else if (pose === 'attack') { P.recoil = f ? .3 : 1; P.lean = d === 1 ? (f ? 0 : -.05) : 0; } else if (pose === 'hit') { P.hurt = 1; P.leg = .4; } else if (pose === 'dodge') { P.lean = d === 1 ? .28 : .16; P.leg = f ? .9 : -.9; } else if (pose === 'cheer') { P.cheer = 1; P.bob = [0, 2, 3, 1][f]; } else if (pose === 'down') P.down = (f + 1) / 3;
      drawCourier(p, id, skin, d, P, pose === 'cheer' ? null : weapon, bag); });
  }
  prop(r, id, f = 0) { const z = propSize(r, id), a = propAnimated(r, id); f = a ? f & 3 : 0; return this.get('p|' + r + id + f, z.w, z.h, z.ax, z.ay, p => drawProp(p, r, id, { t: f / 4 })); }
  hazard(kind, w, h, st, f, dir) { f = HAZ_ANIM.has(kind) ? f & 3 : 0; const v = kind === 'belt' && (dir === 'u' || dir === 'd'), W = v ? h : w, H = v ? w : h, key = ['h', kind, w, h, st, f, dir].join(); const q = this.has(key); if (q) return q; const p = new Px(W, H); HAZ[kind](p, W, H, st, f / 4); let c = blit(p.render({ outline: false }), W, H); if (kind === 'belt' && dir !== 'r') { const o = mk(w, h), x = o.getContext('2d'); x.translate(w / 2, h / 2); if (dir === 'l') x.scale(-1, 1); else x.rotate(dir === 'd' ? Math.PI / 2 : -Math.PI / 2); x.drawImage(c, -W / 2, -H / 2); c = o; } return this.put(key, { c, w, h, ax: 0, ay: 0 }); }
  arena(r, fl, wl, seed) { const k = ['a', r, fl, wl, seed % 97].join(); return this.has(k) || this.put(k, { c: blit(paintArena(r, fl, wl, seed), 360, 528), w: 360, h: 528, ax: 0, ay: 0 }); }
  proj(kind, a = 0, t = 0, s = 1) { const n = 12, ia = ((Math.round(a / (TAU / n)) % n) + n) % n, it = Math.floor(t * 8) & 7, m = Math.ceil(17 * s); return this.get('j|' + kind + ia + '_' + it + '_' + s, m * 2, m * 2, m, m, p => { p.rot(ia * TAU / n).scale(s); PROJ[kind](p, it / 8); }); }
  pickup(kind, f = 0) { f &= 7; return this.get('u|' + kind + f, 16, 16, 8, 8, p => PICKUP[kind](p, f / 16)); }
  fx(name, q) { const [w, h, n, fn] = FX[name], f = Math.min(n - 1, Math.max(0, Math.floor(q * n))); return this.get('f|' + name + f, w + FXP * 2, h + FXP * 2, w / 2 + FXP, h / 2 + FXP, p => fn(p, n > 1 ? f / (n - 1 || 1) : 0)); }
  icon(key, ctx) { return this.get('i|' + key, 34, 34, 17, 17, p => { p.scale(.88); drawIcon(p, key, ctx); }); }
  custom(key, w, h, ax, ay, fn, o) { return this.get('x|' + key, w, h, ax, ay, fn, o); }
}
export { Px, PROJ, PICKUP, FX, bulletArt, drawBag, drawWeapon, drawDrone };
