// Draws the simulation: camera, sprites, dust film, suction field and particles.
// The world is composed on a low resolution buffer and enlarged by whole pixels, so art stays crisp.
import { ART } from '../art/sprites.js';
import { ANGLES } from '../art/atlas.js';
import { HEADINGS } from '../art/vacuum.js';
import { paintRoom, WALL } from '../art/background.js';
import { WORLDS } from '../content/worlds.js';
import { ST } from './sim.js';
import { PHY } from '../content/economy.js';
import { TAU, clamp, lerp, makeRng, wrapAngle, hash2 } from '../core/util.js';

const BURST = { // colour sets, gravity, drag, piece shape
  glass: [['e8fbff', '9fe4f4', 'ffffff'], 40, 3, 'shard'], metal: [['fff3b0', 'dfe8f2', 'ffc24a'], 60, 3.4, 'spark'], paper: [['ffffff', 'f3ead6', 'dfe6ee'], 14, 4.5, 'flake'], fabric: [['ffffff', 'f7d6de', 'd8e4f4'], 8, 5, 'fluff'],
  plastic: [['ffd45c', 'ff8a7a', '7cd4e4'], 90, 2.4, 'dot'], wood: [['d9a868', 'b98a54', 'f0cf98'], 90, 3, 'chip'], food: [['f7c65a', 'ff9d7a', 'a4dc6c'], 90, 3, 'dot'], rubber: [['6f7690', 'a8b0c4', 'ff8a7a'], 80, 2.4, 'dot'], stone: [['d8d2c8', 'b8b0a4', 'f0ece4'], 110, 3, 'chip'], tech: [['7af0d8', 'b4f4ff', 'ffffff'], 0, 3.4, 'spark'],
};
export const QUALITY = { low: 30, med: 90, high: 160 };

export class View {
  constructor(canvas, atlas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d', { alpha: false }); this.atlas = atlas; this.buf = document.createElement('canvas'); this.g = this.buf.getContext('2d', { alpha: false });
    this.parts = []; this.maxParts = QUALITY.high; this.reduced = false; this.safe = { top: 70, bottom: 20 }; this.cam = { x: 0, y: 0 }; this.time = 0; this.coinTarget = null; this.rng = makeRng(7); this.shine = -1;
    this.wallpaper = this.g.createPattern(this.#motif(), 'repeat');
  }
  #motif() { const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.06)'; for (const [x, y] of [[12, 12], [36, 36]]) { for (let i = -7; i <= 7; i++) { const w = 7 - Math.abs(i); g.fillRect(x - w, y + i, w * 2 + 1, 1); } } return c; }
  resize(cssW, cssH, dpr) {
    this.cssW = cssW; this.cssH = cssH; const L = this.level, asp = cssH / cssW, roomW = L ? L.w + WALL.side * 2 + 8 : 340;
    let w = roomW <= 348 ? Math.max(316, roomW) : 322; if (w * asp < 540) w = clamp(540 / asp, w, Math.max(w, Math.min(roomW, 560)));
    this.unit = cssW / w; const aw = Math.ceil(w * ART), ah = Math.ceil(w * asp * ART), k = this.lite ? 1 : clamp(Math.ceil((cssW * dpr) / aw - 0.35), 1, 3);
    this.aw = aw; this.ah = ah; this.k = k; if (this.buf.width !== aw + 1 || this.buf.height !== ah + 1) { this.buf.width = aw + 1; this.buf.height = ah + 1; }
    if (this.cv.width !== aw * k || this.cv.height !== ah * k) { this.cv.width = aw * k; this.cv.height = ah * k; }
    this.cv.style.width = cssW + 'px'; this.cv.style.height = cssH + 'px'; this.cv.style.imageRendering = this.lite ? 'pixelated' : 'auto'; if (this.sim) this.#camera(1);
  }
  load(sim, skin, clean) {
    this.sim = sim; this.level = sim.level; this.skin = skin; this.parts.length = 0; this.coins = []; this.coinDebt = 0; this.shine = -1; this.combo = 0;
    const room = paintRoom(sim.level), c = document.createElement('canvas'); c.width = room.w; c.height = room.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(room.b.buffer), room.w, room.h), 0, 0); this.bg = c; this.mask = room.mask; this.maskW = room.w;
    sim.ents.forEach((e, i) => { const a = sim.level.objs[i].a; e.base = e.def.flat ? Math.floor(a * ANGLES) : 0; e.lift = 0; });
    this.#dust(clean); this.outer = WORLDS[sim.level.world - 1].trim[1];
    if (this.cssW) this.resize(this.cssW, this.cssH, this.dpr || 1);
    this.#camera(1); this.atlas.budget = 40; this.atlas.machine(sim.eq.model, skin, this.#dir(sim.vac.a), 0);
  }
  /** Pre-raster the resting sprites; yields so a loading bar can move. */
  *prepare() { const seen = new Set(); let n = 0; for (const e of this.sim.ents) { if (e.st >= ST.INTAKE) continue; const b = this.#rot(e, e.rot), k = e.def.rank + '/' + e.gold + '/' + b; if (seen.has(k)) continue; seen.add(k); this.atlas.rest(this.level.world, e.def.rank, e.gold, b); if (++n % 6 === 0) yield n; } }
  #dust(clean) {
    const L = this.level, w = Math.ceil(L.w * ART), h = Math.ceil(L.h * ART), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = new Uint32Array(im.data.buffer);
    const ox = Math.round(WALL.side * ART), oy = Math.round(WALL.top * ART); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (this.mask[(y + oy) * this.maskW + x + ox]) continue; const n = hash2(x, y, 31), s = hash2(x >> 1, y >> 1, 32), v = hash2(x >> 5, y >> 5, 33); d[y * w + x] = n > 0.985 ? 0x70485868 : n < 0.012 ? 0x80d8e8f0 : s > 0.86 ? 0x58687c94 : v > 0.6 ? 0x46708298 : 0x3a7c8c9e; }
    g.putImageData(im, 0, 0); const F = document.createElement('canvas'); F.width = this.bg.width; F.height = this.bg.height; const f = F.getContext('2d', { alpha: false }); f.drawImage(this.bg, 0, 0); f.drawImage(c, ox, oy); f.fillStyle = f.createPattern(this.bg, 'no-repeat'); this.floor = F; this.fg = f; this.ox = ox; this.oy = oy; this.dw = w; this.dh = h;
    this.gw = Math.ceil(L.w / 10); this.gh = Math.ceil(L.h / 10); this.clean = new Uint8Array(this.gw * this.gh);
    if (clean) for (let i = 0; i < this.clean.length; i++) if (clean[i] === '1') { this.clean[i] = 1; this.#polish(((i % this.gw) + 0.5) * 10, (Math.floor(i / this.gw) + 0.5) * 10); }
    this.wipe(this.sim.vac.x, this.sim.vac.y);
  }
  cleanString() { return Array.from(this.clean).join(''); }
  #polish(x, y) { const f = this.fg, r = 17 * ART, X = Math.round(x * ART) + this.ox, Y = Math.round(y * ART) + this.oy; f.beginPath(); for (let j = -r; j < r; j += 1.5) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))), a = Math.max(this.ox, X - w), b = Math.min(this.ox + this.dw, X + w), q = Math.round(Y + j), e = Math.round(Y + j + 1.5); if (b > a && q >= this.oy && e <= this.oy + this.dh) f.rect(a, q, b - a, e - q); } f.fill(); }
  wipe(x, y) { this.#polish(x, y); const i = Math.floor(x / 10), j = Math.floor(y / 10); if (i >= 0 && j >= 0 && i < this.gw && j < this.gh) this.clean[j * this.gw + i] = 1; this.wx = x; this.wy = y; }
  #dir(a) { return ((Math.round((a / TAU) * HEADINGS) % HEADINGS) + HEADINGS) % HEADINGS; }
  #rot(e, r) { return (((e.base + Math.round((r / TAU) * ANGLES)) % ANGLES) + ANGLES) % ANGLES; }
  #camera(k, x = this.sim.vac.x, y = this.sim.vac.y) {
    const L = this.level, vw = this.aw / ART, vh = this.ah / ART, top = this.safe.top / this.unit, bot = this.safe.bottom / this.unit, x0 = -WALL.side - 4, x1 = L.w + WALL.side + 4, y0 = -WALL.top - top, y1 = L.h + WALL.bottom + 4 + bot;
    const fx = x1 - x0 <= vw ? (x0 + x1 - vw) / 2 : clamp(x - vw / 2, x0, x1 - vw), fy = y1 - y0 <= vh ? (y0 + y1 - vh) / 2 : clamp(y - top * 0.5 - (vh - top) * 0.53, y0, y1 - vh);
    this.cam.x += (fx - this.cam.x) * k; this.cam.y += (fy - this.cam.y) * k;
  }
  emit(x, y, vx, vy, life, col, kind, size = 1) { if (this.parts.length >= this.maxParts) return; this.parts.push({ x, y, vx, vy, t: 0, life, col, kind, size, g: 0, d: 3 }); }
  /** Consume simulation events: material bursts, coins, rings. */
  feedback(ev) {
    const r = this.rng;
    for (const v of ev) {
      if (v.k === 'touch') { if (!this.reduced && v.e.r > 11) for (let i = 0; i < 2; i++) this.emit(v.e.x, v.e.y + v.e.r * 0.6, r.range(-24, 24), r.range(-16, 4), 0.3, 'fff6e4', 'puff', 2); continue; }
      const [cols, grav, drag, kind] = BURST[v.e.def.mat] || BURST.plastic, n = Math.round((this.maxParts >= 90 ? 3 : 2) + v.e.def.group * 1.4), a = this.sim.vac.a;
      for (let i = 0; i < n; i++) { const q = a + r.range(-1.25, 1.25), s = r.range(34, 95); this.emit(v.x, v.y, Math.cos(q) * s, Math.sin(q) * s - 18, r.range(0.25, 0.5), v.e.gold ? ['ffe27a', 'fff6c8', 'f7b93c'][i % 3] : cols[i % 3], kind, i & 1 ? 1 : 2); const p = this.parts[this.parts.length - 1]; if (p) { p.g = grav; p.d = drag; } }
      if (!this.reduced && (v.e.gold || v.e.def.group > 1)) this.emit(v.x, v.y, 0, 0, 0.3, v.e.gold ? 'ffd23c' : 'ffffff', 'ring', 8 + v.e.r);
      this.coinDebt = (this.coinDebt || 0) + 1;
    }
  }
  celebrate() { this.shine = 0; if (this.reduced) return; const L = this.level, r = this.rng; for (let i = 0; i < 70; i++) { this.emit(this.cam.x + r() * this.aw / ART, this.cam.y + r() * 40 - 30, r.range(-30, 30), r.range(20, 80), r.range(1.2, 2.4), r.pick(['ff8a7a', 'ffd45c', '4fc4d8', 'a4dc6c', 'b48af0', 'ffffff']), 'confetti', 2); const p = this.parts[this.parts.length - 1]; if (p) { p.g = 26; p.d = 0.6; } } }
  draw(alpha, dt, opt = {}) {
    const S = this.sim, g = this.g, L = this.level, V = S.vac, at = this.atlas; this.time += dt; at.budget = this.lite || dt > 0.022 ? 2 : 5; // a busy frame rasters fewer new sprites
    const vx = lerp(V.px, V.x, alpha), vy = lerp(V.py, V.y, alpha), va = V.pa + wrapAngle(V.a - V.pa) * alpha;
    this.#camera(1 - Math.exp(-dt * 6.5), vx + V.vx * 0.16, vy + V.vy * 0.16);
    const cx = this.cam.x * ART, cy = this.cam.y * ART, ix = Math.floor(cx), iy = Math.floor(cy), W = this.aw, H = this.ah, sx = (x) => Math.round(x * ART) - ix, sy = (y) => Math.round(y * ART) - iy;
    if (Math.hypot(vx - (this.wx ?? -99), vy - (this.wy ?? -99)) > 3) { const n = Math.min(6, Math.ceil(Math.hypot(vx - this.wx, vy - this.wy) / 6)), ox = this.wx, oy = this.wy; for (let i = 1; i <= n; i++) this.wipe(lerp(ox, vx, i / n), lerp(oy, vy, i / n)); if (!this.reduced && this.rng() < 0.2) this.emit(vx + this.rng.range(-13, 13), vy + this.rng.range(-6, 13), 0, 0, 0.5, 'ffffff', 'glint', 2); }
    const bx = this.ox + ix, by = this.oy + iy; if (bx < 0 || by < 0 || bx + W + 1 > this.floor.width || by + H + 1 > this.floor.height) { g.fillStyle = '#' + this.outer; g.fillRect(0, 0, W + 1, H + 1); g.fillStyle = 'rgba(30,20,50,.42)'; g.fillRect(0, 0, W + 1, H + 1); g.save(); g.translate(-(ix % 48) - 48, -(iy % 48) - 48); g.fillStyle = this.wallpaper; g.fillRect(0, 0, W + 145, H + 145); g.restore(); }
    g.drawImage(this.floor, -bx, -by);
    // Suction field: ring plus inward swirl dots.
    const R = S.eq.range * ART, X = sx(vx), Y = sy(vy), tm = this.time, busy = S.active.length;
    g.fillStyle = 'rgba(255,255,255,.10)'; this.#ellipse(g, X, Y, R, R); g.fillStyle = 'rgba(255,255,255,.75)';
    const dots = 28; for (let i = 0; i < dots; i++) { const a = (i / dots) * TAU + (this.reduced ? 0 : tm * 0.5); g.fillRect(Math.round(X + Math.cos(a) * R) - 1, Math.round(Y + Math.sin(a) * R) - 1, 2, 2); }
    if (!this.reduced) { const arms = 4, P = this.maxParts >= 90 ? 9 : 5; for (let i = 0; i < arms; i++) for (let j = 0; j < P; j++) { const f = 1 - (((tm * 0.85 + j / P + i * 0.13) % 1)), a = (i / arms) * TAU + tm * 1.1 + (1 - f) * 2.6; g.fillStyle = `rgba(255,255,255,${(0.1 + (busy ? 0.42 : 0.2) * (1 - f)).toFixed(2)})`; const q = 18 * ART + (R - 20 * ART) * f, z = f < 0.5 ? 2 : 1; g.fillRect(Math.round(X + Math.cos(a) * q), Math.round(Y + Math.sin(a) * q), z + 1, z); } }
    // Visible pieces sorted by depth.
    const list = [], x0 = this.cam.x - 30, x1 = this.cam.x + W / ART + 30, y0 = this.cam.y - 30, y1 = this.cam.y + H / ART + 30;
    for (const e of S.ents) if (e.st !== ST.GONE && e.x > x0 && e.x < x1 && e.y > y0 && e.y < y1) { e.zy = e.st === ST.INTAKE ? vy + Math.sin(va) * 13 : lerp(e.py, e.y, alpha); list.push(e); }
    list.sort((a, b) => a.zy - b.zy); let drawn = false; const world = L.world;
    for (const e of list) {
      if (!drawn && e.zy > vy + 2) { this.#machine(X, Y, va, V, S); drawn = true; }
      if (!e.act) { const s = at.rest(world, e.def.rank, e.gold, this.#rot(e, e.rot)); g.drawImage(s.c, sx(e.x) - s.o, sy(e.y) - s.o); continue; }
      const s = at.spin(world, e.def.rank, e.gold, this.#rot(e, e.prot + (e.rot - e.prot) * alpha));
      if (e.st === ST.INTAKE) {
        const t = clamp((S.tick - e.ct + alpha) / e.cd, 0, 1), n = S.intake({ x: vx, y: vy, a: va }), u = t * t * (3 - 2 * t), k = 0.95 - 0.85 * Math.pow(t, 1.3), bx = lerp(e.sx, n.x, u), by = lerp(e.sy, n.y, u) - Math.sin(t * Math.PI) * 5, spin = at.spin(world, e.def.rank, e.gold, this.#rot(e, e.rot + e.spin * t * 5));
        const w = spin.c.width * k * (1 - 0.35 * t), h = spin.c.height * k * (1 + 0.2 * Math.sin(t * Math.PI)); g.drawImage(spin.c, Math.round(bx * ART - ix - w / 2), Math.round(by * ART - iy - h / 2), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); continue;
      }
      let ex = lerp(e.px, e.x, alpha), ey = lerp(e.py, e.y, alpha); const sp = Math.hypot(e.vx, e.vy), heavy = e.m / S.eq.power;
      let lift = Math.min(7, sp * 0.035 * (e.def.mat === 'paper' || e.def.mat === 'fabric' ? 1.5 : 1)) * Math.min(1, 1.6 / Math.sqrt(heavy + 0.4)); e.lift += (lift - e.lift) * Math.min(1, dt * 12);
      const strain = e.st === ST.SWIRL ? e.dw / e.need : 0; if (e.st === ST.SWIRL || (e.st === ST.ATTRACT && heavy > 1.4 && sp < 40)) { const q = this.reduced ? 0.4 : 0.7 + strain * 0.9; ex += Math.sin(S.tick * 1.9 + e.uid) * q; ey += Math.cos(S.tick * 2.3 + e.uid * 1.7) * q * 0.7; }
      g.drawImage(s.sh, sx(ex) - s.o + 1, sy(ey) - s.o + 2 + Math.round(e.lift * 0.6)); const k = 1 - strain * 0.12, dx = sx(ex), dy = sy(ey - e.lift); if (k > 0.985) g.drawImage(s.c, dx - s.o, dy - s.o); else { const w = Math.round(s.c.width * k), h = Math.round(s.c.height * (k + Math.sin(S.tick * 0.7) * 0.03 * strain)); g.drawImage(s.c, dx - (w >> 1), dy - (h >> 1), w, h); }
    }
    if (!drawn) this.#machine(X, Y, va, V, S);
    if (opt.hint) this.#hint(list, sx, sy, vx, vy);
    this.#particles(dt, sx, sy);
    this.#coins(dt, X, Y);
    if (this.shine >= 0) { this.shine += dt * 1.25; const q = this.shine * (this.dw + this.dh * 0.5) - 20, D = this.fg; D.save(); D.beginPath(); D.rect(this.ox, this.oy, this.dw, this.dh); D.clip(); D.beginPath(); D.moveTo(this.ox, this.oy); D.lineTo(this.ox + q, this.oy); D.lineTo(this.ox + q - this.dh * 0.5, this.oy + this.dh); D.lineTo(this.ox, this.oy + this.dh); D.fill(); D.restore(); const p = this.shine * (W + H * 0.5 + 120) - 60; g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(p, 0); g.lineTo(p + 44, 0); g.lineTo(p + 44 - H * 0.5, H); g.lineTo(p - H * 0.5, H); g.fill(); if (this.shine > 1.3) this.shine = -1; }
    const c = this.ctx, k = this.k; c.imageSmoothingEnabled = false; c.drawImage(this.buf, -Math.round((cx - ix) * k), -Math.round((cy - iy) * k), (W + 1) * k, (H + 1) * k); this.lastList = list.length;
  }
  /** One small coin per 0.1 s of captures travels to the pending counter; purely visual. */
  #coins(dt, X, Y) {
    const g = this.g, T = this.coinTarget, q = this.coins; if (!T || this.reduced) { this.coinDebt = 0; return; } this.coinWait = (this.coinWait || 0) - dt;
    if (this.coinDebt && this.coinWait <= 0) { if (q.length < 8) q.push({ x: X, y: Y - 14, t: 0 }); this.coinDebt = 0; this.coinWait = 0.1; }
    const tx = (T[0] / this.unit) * ART, ty = (T[1] / this.unit) * ART; let w = 0;
    for (const c of q) { c.t += dt / 0.55; if (c.t >= 1) continue; q[w++] = c; const u = c.t * c.t, x = Math.round(lerp(c.x, tx, u) + Math.sin(c.t * Math.PI) * 18), y = Math.round(lerp(c.y, ty, u) - Math.sin(c.t * Math.PI) * 16), h = Math.abs(Math.cos(c.t * 9)) > 0.4 ? 4 : 2; g.fillStyle = '#8a4b1c'; g.fillRect(x - h - 1, y - 4, h * 2 + 2, 9); g.fillRect(x - h, y - 5, h * 2, 11); g.fillStyle = '#ffc93c'; g.fillRect(x - h, y - 4, h * 2, 9); g.fillStyle = '#fff0a8'; g.fillRect(x - h + 1, y - 3, 1, 5); }
    q.length = w;
  }
  #ellipse(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  #machine(X, Y, a, V, S) {
    const g = this.g, dir = this.#dir(a), moving = Math.hypot(V.vx, V.vy) > 6, s = this.atlas.machine(S.eq.model, this.skin, dir, Math.floor(V.wheel / 2.6) & 1);
    g.fillStyle = 'rgba(38,28,60,.34)'; const nx = Math.cos(a), ny = Math.sin(a); this.#ellipse(g, X + 3 + Math.round(nx * 3), Y + 7 + Math.round(ny * 3), 23, 16); this.#ellipse(g, X + 2 + Math.round(nx * 18), Y + 6 + Math.round(ny * 17), 12, 9);
    const p = V.gulp, jig = this.reduced ? 0 : (S.tick >> 1) & 1 ? 0 : moving ? 1 : 0, k = 1 + p * 0.07; const w = Math.round(s.c.width * (1 + p * 0.05)), h = Math.round(s.c.height * k);
    if (p > 0.04) g.drawImage(s.c, X - Math.round((s.ox * w) / s.c.width), Y - Math.round((s.oy * h) / s.c.height) - jig, w, h); else g.drawImage(s.c, X - s.ox, Y - s.oy - jig);
    this.atlas.warm(S.eq.model, this.skin, dir);
    if (S.active.length && !this.reduced) { const n = S.intake({ x: 0, y: 0, a }); g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 5; i++) { const f = 1 - ((this.time * 2.6 + i / 5) % 1), q = a + (i - 2) * 0.34 * (0.3 + f), d = 22 + f * 20; g.fillRect(Math.round(X + Math.cos(q) * d), Math.round(Y + Math.sin(q) * d - 2), f > 0.5 ? 2 : 3, 1); } }
  }
  #hint(list, sx, sy, vx, vy) {
    const g = this.g, S = this.sim, t = this.time; let near = null, nd = 1e9;
    for (const e of S.ents) { if (e.st >= ST.INTAKE) continue; const d = Math.hypot(e.x - vx, e.y - vy); if (d < nd) { nd = d; near = e; } }
    for (const e of list) { if (e.st >= ST.INTAKE) continue; const p = (t * 0.7 + (e.uid % 7) / 7) % 1; if (p < 0.4) { const z = Math.round(Math.sin((p / 0.4) * Math.PI) * 5), x = sx(e.x + e.r * 0.5), y = sy(e.y - e.r * 0.6); g.fillStyle = '#fff'; g.fillRect(x - z, y, z * 2 + 1, 1); g.fillRect(x, y - z, 1, z * 2 + 1); g.fillRect(x - 1, y - 1, 3, 3); } }
    if (near) { const X = sx(near.x), Y = sy(near.y), top = (this.safe.top / this.unit) * ART + 14, m = 16; if (X < 4 || X > this.aw - 4 || Y < top - 8 || Y > this.ah - 4) { const cx = clamp(X, m, this.aw - m), cy = clamp(Y, top, this.ah - m - 10), a = Math.atan2(Y - cy, X - cx), b = Math.round(Math.sin(t * 6) * 2); this.#arrow(cx + Math.cos(a) * b, cy + Math.sin(a) * b, a); } }
  }
  #arrow(x, y, a) { const g = this.g; for (const [r, c] of [[12, '#3b3050'], [9, '#ffd45c']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a + 2.4) * r, y + Math.sin(a + 2.4) * r); g.lineTo(x + Math.cos(a - 2.4) * r, y + Math.sin(a - 2.4) * r); g.fill(); } }
  #particles(dt, sx, sy) {
    const g = this.g, P = this.parts; let w = 0;
    for (const p of P) {
      p.t += dt; if (p.t >= p.life) continue; P[w++] = p; const k = Math.exp(-p.d * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const u = p.t / p.life, x = sx(p.x), y = sy(p.y); g.fillStyle = '#' + p.col;
      if (p.kind === 'ring') { const r = (4 + p.size * u) * ART, n = 18; g.globalAlpha = 1 - u; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2); } g.globalAlpha = 1; }
      else if (p.kind === 'glint') { const z = Math.round(Math.sin(u * Math.PI) * 3); g.fillRect(x - z, y, z * 2 + 1, 1); g.fillRect(x, y - z, 1, z * 2 + 1); }
      else if (p.kind === 'puff') { g.globalAlpha = 0.7 * (1 - u); const z = 2 + Math.round(u * 4); g.fillRect(x - (z >> 1), y - (z >> 1), z, z); g.globalAlpha = 1; }
      else if (p.kind === 'flake' || p.kind === 'confetti') { const f = Math.sin(p.t * 16 + p.x) > 0; g.fillRect(x, y, f ? 4 : 2, f ? 2 : 4); }
      else if (p.kind === 'spark') { const l = Math.hypot(p.vx, p.vy) || 1; g.fillRect(x, y, 2, 2); g.fillRect(Math.round(x - (p.vx / l) * 3), Math.round(y - (p.vy / l) * 3), 1, 1); }
      else if (p.kind === 'shard') { g.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y, 3, 1); } else { const z = p.size + (u < 0.5 ? 1 : 0); g.fillRect(x, y, z, z); }
    }
    P.length = w;
  }
}
