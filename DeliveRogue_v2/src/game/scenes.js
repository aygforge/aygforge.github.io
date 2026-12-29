// Canvas backdrops for menus and the short delivery scene. Same pixel buffer as combat.
import { Px } from '../art/raster.js';
import { blit, mk } from '../render/sprites.js';
import { paintSky, drawStore, drawScooter, drawLogo, THEME } from '../art/scene.js';
import { drawCourier, BAG_LOOK } from '../art/couriers.js';
import { disc } from '../render/shapes.js';
const S = Math.sin, R = Math.round, TAU = 6.2832;
export class Scenes {
  constructor(rd) { this.rd = rd; this.sky = {}; this.t = 0; }
  bg(rid, H) { const k = rid + H; if (this.sky.k !== k) this.sky = { k, c: blit(paintSky(rid, 360, H, 3, this.hz(H)), 360, H) }; return this.sky.c; }
  hz(H) { return H - 286; }
  big(id, skin, pose, f, weapon, bag, s = 2) { const sp = this.rd.sp, w = R(44 * s), h = R(40 * s); return sp.custom(['cb', id, skin, pose, f, weapon, bag, s].join(), w * 2, h * 2, w, R(h * 2 - 6 * s), p => { p.scale(s); const P = pose === 'walk' ? { leg: S(f / 6 * TAU), bob: Math.abs(Math.cos(f / 6 * TAU)) * 1.2, aim: .2 } : pose === 'cheer' ? { cheer: 1, bob: [0, 2, 3, 1][f] } : pose === 'box' ? { cheer: 0, box: .6 + .4 * S(f), bob: [0, .5, 1, .5][f], aim: .3 } : pose === 'down' ? { down: 1 } : { bob: [0, .5, 1, .5][f], blink: f === 3, aim: 1.1 }; drawCourier(p, id, skin, pose === 'side' ? 1 : 0, P, pose === 'cheer' ? null : weapon, bag); }); }
  store(rid, f, s = 1.9) { const w = R(64 * s), h = R(114 * s); return this.rd.sp.custom('st' + rid + f + s, w * 2, h + 4, w, h, p => { p.scale(s); drawStore(p, rid, f / 4); }); }
  scoot(col, bag, f, s = 1.9) { return this.rd.sp.custom(['sc', col, bag, f, s].join(), R(62 * s), R(50 * s), R(31 * s), R(46 * s), p => { p.scale(s); drawScooter(p, col, f / 4, { bag }); }); }
  logo() { return this.rd.sp.custom('logo', 182, 76, 0, 0, drawLogo); }
  put(s, x, y, a = 1) { const g = this.rd.b; g.globalAlpha = a; g.drawImage(s.c, R(x) - s.ax, R(y) - s.ay); g.globalAlpha = 1; }
  shadow(x, y, r) { this.rd.shadow(this.rd.b, x, y, r, .34); }
  // look: {rid, courier, skin, weapon, bag}
  home(dt, look, o = {}) { const rd = this.rd, g = rd.b, H = rd.H; this.t += dt; rd.sp.clock++; const t = this.t, f = Math.floor(t * 4) & 3, hz = this.hz(H); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.bg(look.rid, H), 0, 0); const base = R(hz + 14); this.put(this.store(look.rid, Math.floor(t * 2) & 3), 112, base); g.globalAlpha = .16; g.fillStyle = THEME[look.rid][6]; for (let i = 0; i < 5; i++) g.fillRect(24 + i * 8, base + 2 + i * 5, 176 - i * 16, 5); g.globalAlpha = 1; const col = THEME[look.rid][0]; this.shadow(282, base + 26, 46); this.put(this.scoot(col, BAG_LOOK[look.bag][0], 0), 284, base + 26); this.shadow(186, base + 47, 23); this.put(this.big(look.courier, look.skin, o.pose || 'idle', f, look.weapon, look.bag, 2.2), 186, base + 48 + 11); for (let i = 0; i < 3; i++) { const q = (t * .25 + i / 3) % 1; g.globalAlpha = .28 * (1 - q); g.fillStyle = '#f6ead2'; g.beginPath(); disc(g, 60 + i * 6 + S(q * 5 + i) * 5, base - 215 - q * 60, 5 + q * 7); g.fill(); } g.globalAlpha = 1; if (o.dim) { g.globalAlpha = o.dim; g.fillStyle = '#1d1626'; g.fillRect(0, 0, 360, H); g.globalAlpha = 1; } rd.present(); }
  // 1.9 s delivery: ride in, hand over, cheer. q in seconds.
  delivery(q, dt, look) { const rd = this.rd, g = rd.b, H = rd.H; rd.sp.clock++; const hz = this.hz(H), base = hz + 14, f = Math.floor(q * 10) & 3; g.setTransform(1, 0, 0, 1, 0, 0); const sk = this.bg(look.rid, H); g.drawImage(sk, 0, 0); this.put(this.store(look.rid, f), 236, base); const e = Math.min(1, q / .8), x = -70 + 175 * (1 - (1 - e) * (1 - e)), bounce = e < 1 ? Math.abs(S(q * 30)) * 1.5 : 0; this.shadow(x, base + 40, 44); this.put(this.scoot(THEME[look.rid][0], BAG_LOOK[look.bag][0], e < 1 ? f : 0), x, base + 40 - bounce); if (e < 1) { for (let i = 0; i < 4; i++) { g.globalAlpha = .5 - i * .1; g.fillStyle = '#d8ccc0'; g.beginPath(); disc(g, x - 52 - i * 12, base + 32 - i * 2, 6 - i); g.fill(); } g.globalAlpha = 1; } else { const a = Math.min(1, (q - .8) / .4), cx = 130 + a * 56; this.shadow(cx, base + 47, 23); this.put(this.big(look.courier, look.skin, a < 1 ? 'box' : 'cheer', f, a < 1 ? null : look.weapon, look.bag, 2.2), cx, base + 59); if (a >= 1) for (let i = 0; i < 18; i++) { const p = (q - 1.2) * 1.3, X = cx + S(i * 7.3) * (30 + p * 90), Y = base - 60 - p * 60 + p * p * 130 + (i % 5) * 9; g.fillStyle = ['#ffd23f', '#e5484d', '#4cc2a0', '#5ec8ff', '#f59ab8'][i % 5]; g.fillRect(R(X), R(Y), (Math.floor(q * 14 + i) & 1) ? 4 : 2, 3); } } rd.present(); }
}
export function logoCanvas() { const p = new Px(182, 76); drawLogo(p); const s = blit(p.render(), 182, 76), c = mk(182 * 4, 76 * 4), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 728, 304); return c; }
export { THEME };
