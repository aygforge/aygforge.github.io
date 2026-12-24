// Draws the simulation: camera, sprites, dust film, suction field and particles.
// The world is composed on a low resolution buffer and enlarged by whole pixels, so art stays crisp.
import { ART } from '../art/sprites.js';
import { ANGLES } from '../art/atlas.js';
import { HEADINGS } from '../art/vacuum.js';
import { paintRoom, WALL } from '../art/background.js';
import { WORLDS } from '../content/worlds.js';
import { propDist } from '../content/levels.js';
import { ST } from './sim.js';
import { PHY } from '../content/economy.js';
import { TAU, clamp, lerp, makeRng, wrapAngle, hash2 } from '../core/util.js';

const BURST = { // colour sets, gravity, drag, piece shape
  glass: [['e8fbff', '9fe4f4', 'ffffff'], 40, 3, 'shard'], metal: [['fff3b0', 'dfe8f2', 'ffc24a'], 60, 3.4, 'spark'], paper: [['ffffff', 'f3ead6', 'dfe6ee'], 14, 4.5, 'flake'], fabric: [['ffffff', 'f7d6de', 'd8e4f4'], 8, 5, 'fluff'],
  plastic: [['ffd45c', 'ff8a7a', '7cd4e4'], 90, 2.4, 'dot'], wood: [['d9a868', 'b98a54', 'f0cf98'], 90, 3, 'chip'], food: [['f7c65a', 'ff9d7a', 'a4dc6c'], 90, 3, 'dot'], rubber: [['6f7690', 'a8b0c4', 'ff8a7a'], 80, 2.4, 'dot'], stone: [['d8d2c8', 'b8b0a4', 'f0ece4'], 110, 3, 'chip'], tech: [['7af0d8', 'b4f4ff', 'ffffff'], 0, 3.4, 'spark'],
};
export const QUALITY = { low: 30, med: 160, high: 320 };
// Streak colours: every tier is a longer run of captures without a pause. Looks only, no reward multiplier.
const TIER = [['ffffff', 0], ['7fe8f4', 5], ['ffd45c', 10], ['ff8f5c', 18], ['ff7ac0', 30]];
export const STREAK_WINDOW = 1.5;
export const streakTier = (n) => { let k = 0; while (k < TIER.length - 1 && n >= TIER[k + 1][1]) k++; return k; };
const DIG = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0] };
const labels = new Map();
/** Small pixel number with a coin in front, cached by text and size. */
function label(text, col, z) {
  const key = text + col + z; let c = labels.get(key); if (c) return c; if (labels.size > 160) labels.clear(); const cw = 7 * z, w = cw + (text.length * 4 + 1) * z + 3, h = 7 * z + 3; c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const px = (f, o) => { g.fillStyle = f; [...text].forEach((d, n) => DIG[d].forEach((r, y) => { for (let x = 0; x < 3; x++) if (r & (4 >> x)) g.fillRect(cw + (n * 4 + x) * z - o, (y + 1) * z - o + 1, z + o * 2, z + o * 2); })); }; px('#3b2146', 2); px('#' + col, 0);
  for (const [r, f] of [[3.2 * z, '#8a4b1c'], [2.5 * z, '#ffc93c'], [1.1 * z, '#fff0a8']]) { g.fillStyle = f; g.beginPath(); g.arc(3.4 * z, 3.5 * z + 1, r, 0, TAU); g.fill(); } labels.set(key, c); return c;
}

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
    this.sim = sim; this.level = sim.level; this.skin = skin; this.parts.length = 0; this.coins = []; this.coinDebt = 0; this.pulled = []; this.trail = []; this.waves = []; this.floats = []; this.pop = null; this.streak = 0; this.streakT = 0; this.sinceWave = 0; this.shake = 0; this.cele = -1; this.flash = 0; this.squash = 0; this.squashV = 0; this.intro = clean || this.demoMode ? 9 : 0; this.shine = -1; this.combo = 0;
    const room = paintRoom(sim.level), c = document.createElement('canvas'); c.width = room.w; c.height = room.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(room.b.buffer), room.w, room.h), 0, 0); this.bg = c; this.mask = room.mask; this.maskW = room.w;
    sim.ents.forEach((e, i) => { const a = sim.level.objs[i].a; e.base = e.def.flat ? Math.floor(a * ANGLES) : 0; e.lift = 0; });
    this.wr = clamp(sim.eq.range * 0.42, 22, 46); this.#dust(clean); this.outer = WORLDS[sim.level.world - 1].trim[1];
    if (this.cssW) this.resize(this.cssW, this.cssH, this.dpr || 1);
    this.#camera(1); this.atlas.budget = 40; this.atlas.machine(sim.eq.model, skin, this.#dir(sim.vac.a), 0);
  }
  /** Pre-raster the resting sprites; yields so a loading bar can move. */
  *prepare() { const seen = new Set(); let n = 0; for (const e of this.sim.ents) { if (e.st >= ST.INTAKE) continue; const b = this.#rot(e, e.rot), k = e.def.rank + '/' + e.gold + '/' + b; if (seen.has(k)) continue; seen.add(k); this.atlas.rest(this.level.world, e.def.rank, e.gold, b); if (++n % 6 === 0) yield n; } }
  #dust(clean) {
    const L = this.level, w = Math.ceil(L.w * ART), h = Math.ceil(L.h * ART), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = new Uint32Array(im.data.buffer);
    const ox = Math.round(WALL.side * ART), oy = Math.round(WALL.top * ART); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (this.mask[(y + oy) * this.maskW + x + ox]) continue; const n = hash2(x, y, 31), s = hash2(x >> 1, y >> 1, 32), v = hash2(x >> 5, y >> 5, 33); d[y * w + x] = n > 0.982 ? 0x98405060 : n < 0.01 ? 0x90d0e0ea : s > 0.86 ? 0x80586c86 : v > 0.6 ? 0x6c60748c : 0x5c6c7e94; }
    g.putImageData(im, 0, 0); const F = document.createElement('canvas'); F.width = this.bg.width; F.height = this.bg.height; const f = F.getContext('2d', { alpha: false }); f.drawImage(this.bg, 0, 0); f.drawImage(c, ox, oy); f.fillStyle = f.createPattern(this.bg, 'no-repeat'); this.floor = F; this.fg = f; this.ox = ox; this.oy = oy; this.dw = w; this.dh = h;
    this.#seedCrumbs(); this.gw = Math.ceil(L.w / 10); this.gh = Math.ceil(L.h / 10); this.clean = new Uint8Array(this.gw * this.gh);
    if (clean) for (let i = 0; i < this.clean.length; i++) if (clean[i] === '1') { this.clean[i] = 1; this.#polish(((i % this.gw) + 0.5) * 10, (Math.floor(i / this.gw) + 0.5) * 10); }
    if (clean) this.sweepCrumbs();
    this.wipe(this.sim.vac.x, this.sim.vac.y);
  }
  /** Drop the crumbs that lie on floor already cleaned (used when a saved room is reopened). */
  sweepCrumbs() {
    const R = this.wr + 6, n = Math.ceil(R / 10), W = this.gw, H = this.gh, C = this.clean;
    this.crumbs = this.crumbs.filter((c) => { const i = Math.floor(c.x / 10), j = Math.floor(c.y / 10); for (let b = Math.max(0, j - n); b <= Math.min(H - 1, j + n); b++) for (let a = Math.max(0, i - n); a <= Math.min(W - 1, i + n); a++) if (C[b * W + a] && ((a + 0.5) * 10 - c.x) ** 2 + ((b + 0.5) * 10 - c.y) ** 2 < R * R) return false; return true; });
  }
  cleanString() { return Array.from(this.clean).join(''); }
  #polish(x, y, R = this.wr) { const f = this.fg, r = R * ART, X = Math.round(x * ART) + this.ox, Y = Math.round(y * ART) + this.oy; f.beginPath(); for (let j = -r; j < r; j += 1.5) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))), a = Math.max(this.ox, X - w), b = Math.min(this.ox + this.dw, X + w), q = Math.round(Y + j), e = Math.round(Y + j + 1.5); if (b > a && q >= this.oy && e <= this.oy + this.dh) f.rect(a, q, b - a, e - q); } f.fill(); }
  wipe(x, y) {
    this.#polish(x, y); const i = Math.floor(x / 10), j = Math.floor(y / 10); this.wx = x; this.wy = y; if (i < 0 || j < 0 || i >= this.gw || j >= this.gh || this.clean[j * this.gw + i]) return; this.clean[j * this.gw + i] = 1;
    if (this.reduced) return; const r = this.rng; for (let n = 0; n < 5; n++) { const a = r() * TAU, d = r.range(20, 40); this.emit(x + Math.cos(a) * d, y + Math.sin(a) * d, a, d, r.range(0.22, 0.42), r.pick(['b8a68c', 'd8c8ac', '94826c']), 'mote', r() < 0.4 ? 3 : 2); } if (r() < 0.5) this.emit(x + r.range(-17, 17), y + r.range(-10, 14), 0, 0, 0.7, 'ffffff', 'glint', 2);
  }
  /** A cleared patch sends a polishing ring across the floor. */
  #wave(x, y, max, col) { if (!this.reduced && this.waves.length < 4) this.waves.push({ x, y, r: 16, max, col }); }
  get tier() { return streakTier(this.streak); }
  /** Finish-star reached. */
  milestone() { if (this.reduced) return; const V = this.sim.vac, r = this.rng; this.shake = Math.max(this.shake, 2); this.#wave(V.x, V.y, 120, 'ffd45c'); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, s = r.range(90, 190); this.emit(V.x, V.y, Math.cos(a) * s, Math.sin(a) * s, r.range(0.5, 0.9), r.pick(['ffe27a', 'ffffff', 'ffc23c']), 'star', 2); } }
  #dir(a) { return ((Math.round((a / TAU) * HEADINGS) % HEADINGS) + HEADINGS) % HEADINGS; }
  #rot(e, r) { return (((e.base + Math.round((r / TAU) * ANGLES)) % ANGLES) + ANGLES) % ANGLES; }
  #camera(k, x = this.sim.vac.x, y = this.sim.vac.y) {
    const L = this.level, vw = this.aw / ART, vh = this.ah / ART, top = this.safe.top / this.unit, bot = this.safe.bottom / this.unit, x0 = -WALL.side - 4, x1 = L.w + WALL.side + 4, y0 = -WALL.top - top, y1 = L.h + WALL.bottom + 4 + bot;
    const fx = x1 - x0 <= vw ? (x0 + x1 - vw) / 2 : clamp(x - vw / 2, x0, x1 - vw), fy = y1 - y0 <= vh ? (y0 + y1 - vh) / 2 : clamp(y - top * 0.5 - (vh - top) * 0.53, y0, y1 - vh);
    this.cam.x += (fx - this.cam.x) * k; this.cam.y += (fy - this.cam.y) * k;
  }
  emit(x, y, vx, vy, life, col, kind, size = 1) { if (this.parts.length >= this.maxParts) return; const m = kind === 'mote'; this.parts.push({ x, y, vx: m ? 0 : vx, vy: m ? 0 : vy, a0: vx, d0: vy, t: 0, life, col, kind, size, g: 0, d: 3 }); }
  /** Consume simulation events: material bursts, coins, rings. */
  feedback(ev) {
    const r = this.rng;
    for (const v of ev) {
      if (v.k === 'touch') { if (!this.reduced && v.e.r > 9) for (let i = 0; i < 4; i++) this.emit(v.e.x, v.e.y + v.e.r * 0.6, r.range(-24, 24), r.range(-16, 4), 0.3, 'fff6e4', 'puff', 2); continue; }
      const [cols, grav, drag, kind] = BURST[v.e.def.mat] || BURST.plastic, G = v.e.def.group, n = Math.round((this.maxParts >= 90 && !this.eco ? 7 : 2) + G * 3.4), a = this.sim.vac.a;
      for (let i = 0; i < n; i++) { const q = a + r.range(-1.5, 1.5), s = r.range(50, 130 + G * 24); this.emit(v.x, v.y, Math.cos(q) * s, Math.sin(q) * s - 22, r.range(0.3, 0.62), v.e.gold ? ['ffe27a', 'fff6c8', 'f7b93c'][i % 3] : cols[i % 3], kind, i % 3 === 0 ? 3 : i & 1 ? 1 : 2); const p = this.parts[this.parts.length - 1]; if (p) { p.g = grav; p.d = drag; } }
      this.streak++; this.streakT = 0; this.sinceWave++; const T = this.tier, sum = v.e.coin * (this.coinFactor || 1);
      if (this.pop && this.pop.t < 0.5) { this.pop.sum += sum; this.pop.t = 0; this.pop.b = 1; } else { if (this.pop) this.floats.push(this.pop); this.pop = { sum, t: 0, b: 1, x: this.sim.vac.x, y: this.sim.vac.y }; }
      if (this.reduced) { this.coinDebt = 1; continue; }
      const c = v.e.gold ? 'ffd23c' : TIER[T][0]; this.emit(v.x, v.y, 0, 0, 0.28 + G * 0.05, c, 'ring', 7 + v.e.r * 1.3); if (G || v.e.gold) this.emit(v.x, v.y, 0, 0, 0.2 + G * 0.04, 'ffffff', 'rays', 10 + v.e.r); this.emit(v.x, v.y, 0, 0, 0.11, 'ffffff', 'core', 5 + G * 2);
      if (v.e.gold) for (let i = 0; i < 12; i++) { const q = r() * TAU, s = r.range(60, 150); this.emit(v.x, v.y, Math.cos(q) * s, Math.sin(q) * s - 30, r.range(0.5, 0.9), r.pick(['ffe27a', 'fff6c8', 'f7b93c']), 'star', 2); }
      this.shake = Math.max(this.shake, v.e.gold ? 2 : [0, 0.7, 1.5, 2.8][G]); this.flash = Math.min(0.7, this.flash + 0.22 + G * 0.12); this.squashV += 5 + G * 3;
      this.coinDebt = (this.coinDebt || 0) + 1;
      if (this.sinceWave >= 6) { let left = 0; const V = this.sim.vac; this.sim.query(V.x, V.y, 78, (e) => { if ((e.x - V.x) ** 2 + (e.y - V.y) ** 2 < 6084) left++; }); if (!left) { this.sinceWave = 0; this.#wave(V.x, V.y, 104, T > 1 ? TIER[T][0] : 'ffffff'); } }
    }
  }
  celebrate() { this.shine = 0; if (this.reduced) return; const r = this.rng; this.cele = 0; this.fire = 0; this.shake = 3; this.#wave(this.sim.vac.x, this.sim.vac.y, 260, 'ffd45c'); for (let i = 0; i < 90; i++) { this.emit(this.cam.x + r() * this.aw / ART, this.cam.y + r() * 40 - 30, r.range(-30, 30), r.range(20, 80), r.range(1.2, 2.4), r.pick(['ff8a7a', 'ffd45c', '4fc4d8', 'a4dc6c', 'b48af0', 'ffffff']), 'confetti', 2); const p = this.parts[this.parts.length - 1]; if (p) { p.g = 26; p.d = 0.6; } } }
  draw(alpha, dt, opt = {}) {
    const S = this.sim, g = this.g, L = this.level, V = S.vac, at = this.atlas; this.time += dt; this.avg = lerp(this.avg || 0.0167, Math.min(dt, 0.1), 0.04); this.eco = this.lite || this.avg > (this.eco ? 0.019 : 0.023); at.budget = this.lite || dt > 0.022 ? 2 : 5; // a busy frame rasters fewer new sprites
    const vx = lerp(V.px, V.x, alpha), vy = lerp(V.py, V.y, alpha); let va = V.pa + wrapAngle(V.a - V.pa) * alpha; this.mx = vx; this.my = vy;
    this.streakT += dt; if (this.streakT > STREAK_WINDOW) this.streak = 0; const T = this.tier, tc = '#' + TIER[T][0]; this.intro += dt; this.flash = Math.max(0, this.flash - dt * 4); this.shake *= Math.exp(-dt * 9); this.squashV += (-this.squash * 420 - this.squashV * 15) * Math.min(dt, 0.033); this.squash = clamp(this.squash + this.squashV * Math.min(dt, 0.033), -0.35, 0.5);
    if (this.cele >= 0) { this.cele += dt; const u = Math.min(1, this.cele / 0.95); va += (1 - (1 - u) ** 3) * TAU * 2; if (this.cele > this.fire && this.fire < 1.5) { this.fire += 0.2; this.#firework(); } }
    this.#camera(1 - Math.exp(-dt * 6.5), vx + V.vx * 0.16, vy + V.vy * 0.16);
    this.va = va; const cx = this.cam.x * ART, cy = this.cam.y * ART, ix = Math.floor(cx), iy = Math.floor(cy), W = this.aw, H = this.ah, sx = (x) => Math.round(x * ART) - ix, sy = (y) => Math.round(y * ART) - iy;
    if (Math.hypot(vx - (this.wx ?? -99), vy - (this.wy ?? -99)) > 3) { const n = Math.min(6, Math.ceil(Math.hypot(vx - this.wx, vy - this.wy) / 6)), ox = this.wx, oy = this.wy; for (let i = 1; i <= n; i++) this.wipe(lerp(ox, vx, i / n), lerp(oy, vy, i / n)); this.trail.push([vx, vy]); if (this.trail.length > 15) this.trail.shift();
      if (!this.reduced && this.rng() < 0.55) this.emit(vx - Math.cos(va) * 14 + this.rng.range(-6, 6), vy - Math.sin(va) * 11 + 6 + this.rng.range(-3, 3), -V.vx * 0.12, -V.vy * 0.12 - 5, 0.42, 'fff6e4', 'puff', 3); } else if (Math.hypot(V.vx, V.vy) < 8 && this.trail.length) this.trail.shift();
    for (const q of this.waves) { q.r += dt * (q.max * 2.1 + 40) * (1.08 - q.r / q.max * 0.6); this.#polish(q.x, q.y, Math.min(q.r, q.max) - 6); if (this.rng() < 0.8) { const a = this.rng() * TAU; this.emit(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r, 0, 0, 0.6, 'ffffff', 'glint', 2); } if (q.r >= q.max) this.#mark(q); } this.waves = this.waves.filter((q) => q.r < q.max);
    const bx = this.ox + ix, by = this.oy + iy; if (bx < 0 || by < 0 || bx + W + 1 > this.floor.width || by + H + 1 > this.floor.height) { g.fillStyle = '#' + this.outer; g.fillRect(0, 0, W + 1, H + 1); g.fillStyle = 'rgba(30,20,50,.42)'; g.fillRect(0, 0, W + 1, H + 1); g.save(); g.translate(-(ix % 48) - 48, -(iy % 48) - 48); g.fillStyle = this.wallpaper; g.fillRect(0, 0, W + 145, H + 145); g.restore(); }
    g.drawImage(this.floor, -bx, -by);
    this.#drawCrumbs(dt, sx, sy, vx, vy, S.eq.range);
    for (const q of this.waves) { g.globalAlpha = 0.75 * (1 - q.r / q.max) + 0.1; g.strokeStyle = '#' + q.col; g.lineWidth = 4; g.beginPath(); g.arc(sx(q.x), sy(q.y), q.r * ART, 0, TAU); g.stroke(); g.globalAlpha *= 0.35; g.lineWidth = 11; g.beginPath(); g.arc(sx(q.x), sy(q.y), Math.max(1, (q.r - 6) * ART), 0, TAU); g.stroke(); g.globalAlpha = 1; }
    if (T && !this.reduced && !this.eco) { g.fillStyle = tc; const n = this.trail.length; for (let i = 0; i < n; i++) { g.globalAlpha = 0.05 + (i / n) * 0.17; const q = this.trail[i]; this.#ellipse(g, sx(q[0]), sy(q[1]) + 3, 5 + (i / n) * 14, 4 + (i / n) * 12); } g.globalAlpha = 1; }
    // Suction field: soft disc, contracting rings and curved wind streaks that wind into the machine.
    const R = S.eq.range * ART, X = sx(vx), Y = sy(vy), tm = this.time, busy = S.active.length;
    g.fillStyle = tc; g.globalAlpha = busy ? 0.2 : 0.13; this.#ellipse(g, X, Y, R, R); g.globalAlpha = busy ? 0.24 : 0.13; this.#ellipse(g, X, Y, R * 0.6, R * 0.6); g.globalAlpha = 0.85;
    const dots = 28; for (let i = 0; i < dots; i++) { const a = (i / dots) * TAU + (this.reduced ? 0 : tm * 0.5); g.fillRect(Math.round(X + Math.cos(a) * R) - 1, Math.round(Y + Math.sin(a) * R) - 1, 2, 2); }
    g.globalAlpha = 1; if (!this.reduced) {
      g.strokeStyle = tc; g.lineWidth = 1.5; for (let i = 0; i < 2; i++) { const f = 1 - ((tm * (busy ? 1.5 : 0.8) + i / 2) % 1); g.globalAlpha = (1 - f) * f * (busy ? 1.5 : 0.8); g.beginPath(); g.arc(X, Y, 14 + (R - 14) * f, 0, TAU); g.stroke(); }
      const arms = this.eco ? 6 : 13, sp = busy ? 1.45 : 0.75; g.lineCap = 'round'; for (let i = 0; i < arms; i++) { const f = 1 - ((tm * sp + ((i * 7) % arms) / arms + (i & 1) * 0.04) % 1), a0 = (i / arms) * TAU + tm * 1.3, len = busy ? 0.3 : 0.2; g.globalAlpha = Math.min(1, (1 - f) * 2.4) * Math.min(1, f * 4) * (busy ? 0.9 : 0.5); g.lineWidth = f < 0.5 ? 3.4 : 2.2; g.beginPath(); for (let j = 0; j <= 5; j++) { const h = Math.min(1, f + (len * j) / 5), a = a0 + (1 - h) * 3.1, q = 15 * ART + (R - 16 * ART) * h; const x = X + Math.cos(a) * q, y = Y + Math.sin(a) * q; if (j) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
    this.#drawPulled(sx, sy);
    // Visible pieces sorted by depth.
    const list = [], x0 = this.cam.x - 30, x1 = this.cam.x + W / ART + 30, y0 = this.cam.y - 30, y1 = this.cam.y + H / ART + 30;
    for (const e of S.ents) if (e.st !== ST.GONE && e.x > x0 && e.x < x1 && e.y > y0 && e.y < y1) { e.zy = e.st === ST.INTAKE ? vy + Math.sin(va) * 13 : lerp(e.py, e.y, alpha); list.push(e); }
    list.sort((a, b) => a.zy - b.zy); let drawn = false; const world = L.world;
    for (const e of list) {
      if (!drawn && e.zy > vy + 2) { this.#machine(X, Y, va, V, S); drawn = true; }
      if (!e.act) { e.woke = 0; if (e.gold && !this.reduced && this.rng() < 0.035) this.emit(e.x + this.rng.range(-e.r, e.r), e.y + this.rng.range(-e.r, e.r), 0, 0, 0.6, 'fff6c8', 'glint', 2);
        if (this.intro < 1.1 && !this.reduced) { const u = clamp((this.intro - Math.hypot(e.x - vx, e.y - vy) * 0.0013) / 0.3, 0, 1), q = u - 1, z = u <= 0 ? 0 : 1 + 2.7 * q * q * q + 1.7 * q * q; if (z < 0.99 || z > 1.01) { if (z > 0.05) { const s = at.rest(world, e.def.rank, e.gold, this.#rot(e, e.rot)), w = Math.round(s.c.width * z), h = Math.round(s.c.height * z); g.drawImage(s.c, sx(e.x) - (w >> 1), sy(e.y) - (h >> 1) - Math.round((1 - u) * 16), w, h); } continue; } }
        const s = at.rest(world, e.def.rank, e.gold, this.#rot(e, e.rot)); g.drawImage(s.c, sx(e.x) - s.o, sy(e.y) - s.o); continue; }
      const s = at.spin(world, e.def.rank, e.gold, this.#rot(e, e.prot + (e.rot - e.prot) * alpha));
      if (e.st === ST.INTAKE) {
        const t = clamp((S.tick - e.ct + alpha) / e.cd, 0, 1), n = S.intake({ x: vx, y: vy, a: va }), u = t * t * (3 - 2 * t), k = 0.95 - 0.85 * Math.pow(t, 1.3), bx = lerp(e.sx, n.x, u), by = lerp(e.sy, n.y, u) - Math.sin(t * Math.PI) * 9, spin = at.spin(world, e.def.rank, e.gold, this.#rot(e, e.rot + e.spin * t * 7)); if (!this.reduced && t > 0.15) { const u2 = u * 0.72, gx = lerp(e.sx, n.x, u2), gy = lerp(e.sy, n.y, u2) - 4, w = spin.c.width * k, h = spin.c.height * k; g.globalAlpha = 0.3; g.drawImage(spin.c, Math.round(gx * ART - ix - w / 2), Math.round(gy * ART - iy - h / 2), w, h); g.globalAlpha = 1; }
        const w = spin.c.width * k * (1 - 0.35 * t), h = spin.c.height * k * (1 + 0.2 * Math.sin(t * Math.PI)); g.drawImage(spin.c, Math.round(bx * ART - ix - w / 2), Math.round(by * ART - iy - h / 2), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); continue;
      }
      let ex = lerp(e.px, e.x, alpha), ey = lerp(e.py, e.y, alpha); const sp = Math.hypot(e.vx, e.vy), heavy = e.m / S.eq.power;
      if (!e.woke) e.woke = this.time; const age = this.time - e.woke, jel = this.reduced || age > 0.42 ? 0 : Math.sin(age * 22) * (1 - age / 0.42) * 0.2; let lift = Math.min(13, sp * 0.06 * (e.def.mat === 'paper' || e.def.mat === 'fabric' ? 1.5 : 1)) * Math.min(1, 1.6 / Math.sqrt(heavy + 0.4)); e.lift += (lift - e.lift) * Math.min(1, dt * 12);
      const strain = e.st === ST.SWIRL ? e.dw / e.need : 0; if (e.st === ST.SWIRL || (e.st === ST.ATTRACT && heavy > 1.4 && sp < 40)) { const q = this.reduced ? 0.4 : 0.7 + strain * 0.9; ex += Math.sin(S.tick * 1.9 + e.uid) * q; ey += Math.cos(S.tick * 2.3 + e.uid * 1.7) * q * 0.7; }
      if (sp > 55 && !this.reduced && !this.eco) { for (let i = 2; i; i--) { g.globalAlpha = 0.3 / i; g.drawImage(s.c, sx(ex - e.vx * 0.03 * i) - s.o, sy(ey - e.lift - e.vy * 0.03 * i) - s.o); } g.globalAlpha = 1; }
      g.drawImage(s.sh, sx(ex) - s.o + 1, sy(ey) - s.o + 2 + Math.round(e.lift * 0.6)); const k = (1 - strain * 0.12) * (1 + jel + Math.min(0.1, e.lift * 0.008)), dx = sx(ex), dy = sy(ey - e.lift); if (Math.abs(k - 1) < 0.02) g.drawImage(s.c, dx - s.o, dy - s.o); else { const w = Math.round(s.c.width * k), h = Math.round(s.c.height * (k - jel * 1.7 + Math.sin(S.tick * 0.7) * 0.05 * strain)); g.drawImage(s.c, dx - (w >> 1), dy - (h >> 1), w, h); }
    }
    if (!drawn) this.#machine(X, Y, va, V, S);
    if (opt.hint) this.#hint(list, sx, sy, vx, vy);
    this.#particles(dt, sx, sy);
    this.#coins(dt, X, Y); this.#sums(dt, sx, sy, vx, vy);
    if (this.shine >= 0) { this.shine += dt * 1.25; const q = this.shine * (this.dw + this.dh * 0.5) - 20, D = this.fg; D.save(); D.beginPath(); D.rect(this.ox, this.oy, this.dw, this.dh); D.clip(); D.beginPath(); D.moveTo(this.ox, this.oy); D.lineTo(this.ox + q, this.oy); D.lineTo(this.ox + q - this.dh * 0.5, this.oy + this.dh); D.lineTo(this.ox, this.oy + this.dh); D.fill(); D.restore(); const p = this.shine * (W + H * 0.5 + 120) - 60; g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(p, 0); g.lineTo(p + 44, 0); g.lineTo(p + 44 - H * 0.5, H); g.lineTo(p - H * 0.5, H); g.fill(); if (this.shine > 1.3) this.shine = -1; }
    const c = this.ctx, k = this.k; c.imageSmoothingEnabled = false; const sh = this.reduced || !this.shakeOn ? 0 : this.shake; if (sh > 0.25) { const m = Math.ceil(sh + 1), jx = Math.sin(tm * 71) * sh, jy = Math.cos(tm * 83) * sh; c.drawImage(this.buf, m + jx, m + jy, W + 1 - m * 2, H + 1 - m * 2 * (H / W), 0, 0, W * k, H * k); } else c.drawImage(this.buf, -Math.round((cx - ix) * k), -Math.round((cy - iy) * k), (W + 1) * k, (H + 1) * k); this.lastList = list.length;
  }
  /** Loose crumbs: decoration only, never counted. They stream into the machine between the real pieces. */
  #seedCrumbs() {
    const L = this.level, r = this.rng, C = (this.crumbs = []), n = Math.min(3200, Math.round((L.w * L.h) / (this.lite ? 620 : 290))), cols = ['#5d4938', '#7d6248', '#4b4058', '#e8d6b0', '#a5825a', '#' + WORLDS[L.world - 1].accent];
    const heaps = L.objs.length; for (let i = 0; i < n; i++) { let x = r() * L.w, y = r() * L.h; if (i % 5 < 3 && heaps) { const o = L.objs[Math.floor(r() * heaps)], a = r() * TAU, d = 8 + r() * 26; x = o.x + Math.cos(a) * d; y = o.y + Math.sin(a) * d; } if (x < 4 || y < 4 || x > L.w - 4 || y > L.h - 4 || L.props.some((p) => propDist(p, x, y) < 4)) continue; C.push({ x, y, vx: 0, vy: 0, on: 0, c: cols[Math.floor(r() ** 1.5 * cols.length)], z: r() < 0.3 ? 3 : 2, sp: r.range(0.8, 1.25) }); }
    C.sort((a, b) => (a.c < b.c ? -1 : a.c > b.c ? 1 : 0));
  }
  #drawCrumbs(dt, sx, sy, vx, vy, R) {
    const g = this.g, C = this.crumbs, W = this.aw + 4, H = this.ah + 4, d = Math.min(dt, 0.033), R2 = R * R * 0.86, k = Math.exp(-d * 3.2), P = this.pulled; P.length = 0; let w = 0, ate = 0; g.fillStyle = 'rgba(40,28,52,.45)';
    for (let i = 0; i < C.length; i++) {
      const c = C[i]; let dx = vx - c.x, dy = vy - c.y; const q = dx * dx + dy * dy;
      if (!c.on) { if (q < R2) c.on = 1; else if (this.cele >= 0 && q < (this.cele * 900) ** 2) c.on = 2; else if (this.waves.length && this.waves.some((v) => (v.x - c.x) ** 2 + (v.y - c.y) ** 2 < v.r * v.r)) c.on = 2; if (c.on && this.reduced && q > 484) c.on = 0; }
      if (c.on) {
        if (q < 240 || this.reduced) { ate++; continue; } const l = Math.sqrt(q); dx /= l; dy /= l; if (c.on === 1 && l > R * 1.15) c.on = 3; const a = c.on === 3 ? 0 : (c.on === 2 ? 1500 : 420 + 620 * (1 - Math.min(1, l / R))) * c.sp, s = c.on === 2 ? 160 : 330 * Math.min(1, (l / R) * 1.3), b = l < R * 0.55 ? Math.exp(-d * 9) : 1, vr = c.vx * dx + c.vy * dy; c.vx = dx * vr + (c.vx - dx * vr) * b; c.vy = dy * vr + (c.vy - dy * vr) * b;
        c.vx = (c.vx + (dx * a - dy * s) * d) * k; c.vy = (c.vy + (dy * a + dx * s) * d) * k; c.x += c.vx * d; c.y += c.vy * d; if (c.on === 3 && c.vx * c.vx + c.vy * c.vy < 90) { c.on = 0; c.vx = c.vy = 0; } P.push(c);
      } else { const X = sx(c.x), Y = sy(c.y); if (X > -4 && Y > -4 && X < W && Y < H) { g.fillRect(X + 1, Y + 1, c.z, c.z); c.s = 1; } else c.s = 0; }
      C[w++] = c;
    }
    C.length = w; let last = ''; for (let i = 0; i < w; i++) { const c = C[i]; if (!c.on && c.s) { if (c.c !== last) g.fillStyle = last = c.c; g.fillRect(sx(c.x), sy(c.y), c.z, c.z); } }
    if (ate) { this.squashV += Math.min(1.6, ate * 0.3); this.ate = (this.ate || 0) + ate; if (this.ate >= 5) { this.ate = 0; const n = this.sim.intake({ x: vx, y: vy, a: this.va }); this.emit(n.x, n.y, 0, 0, 0.16, 'ffffff', 'ring', 5); } }
  }
  #drawPulled(sx, sy) { const g = this.g; g.lineCap = 'round'; for (const c of this.pulled) { const X = sx(c.x), Y = sy(c.y - 3); g.strokeStyle = c.c; g.lineWidth = c.z; g.beginPath(); g.moveTo(X, Y); g.lineTo(sx(c.x - c.vx * 0.035), sy(c.y - 3 - c.vy * 0.035)); g.stroke(); g.fillStyle = '#fff8e6'; g.fillRect(X - 1, Y - 1, 2, 2); } }
  #mark(q) { const R = q.max / 10, cx = q.x / 10, cy = q.y / 10; for (let j = Math.max(0, Math.floor(cy - R)); j < Math.min(this.gh, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i < Math.min(this.gw, cx + R); i++) if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 < (R - 1.4) ** 2) this.clean[j * this.gw + i] = 1; }
  #firework() { const r = this.rng, x = this.cam.x + r.range(0.15, 0.85) * (this.aw / ART), y = this.cam.y + r.range(0.2, 0.7) * (this.ah / ART), c = r.pick(['ff8a7a', 'ffd45c', '4fc4d8', 'a4dc6c', 'b48af0']); this.emit(x, y, 0, 0, 0.4, 'ffffff', 'ring', 26); for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, s = r.range(80, 150); this.emit(x, y, Math.cos(a) * s, Math.sin(a) * s, r.range(0.6, 1), i & 1 ? c : 'ffffff', 'star', 2); const p = this.parts[this.parts.length - 1]; if (p) { p.g = 70; p.d = 2.2; } } }
  /** Running coin total over the machine; it lifts off when the streak pauses. */
  #sums(dt, sx, sy, vx, vy) {
    const g = this.g, F = this.floats; if (this.pop) { const p = this.pop; p.t += dt; p.b = Math.max(0, p.b - dt * 6); p.x = vx; p.y = vy; if (p.t > 0.5) { F.push(p); this.pop = null; } else this.#sum(g, p, sx, sy, 0); }
    let w = 0; for (const p of F) { p.f = (p.f || 0) + dt / 0.55; if (p.f >= 1) continue; F[w++] = p; this.#sum(g, p, sx, sy, p.f); } F.length = w;
  }
  #sum(g, p, sx, sy, f) { const n = Math.max(1, Math.round(p.sum)), z = n >= 60 ? 6 : n >= 25 ? 5 : n >= 6 ? 4 : 3, c = label('+' + n, n >= 60 ? 'ff9ad0' : n >= 25 ? 'ffb45c' : n >= 12 ? 'ffe27a' : 'ffffff', z), k = 1 + p.b * 0.4, w = Math.round(c.width * k), h = Math.round(c.height * k); g.globalAlpha = 1 - f * f; g.drawImage(c, sx(p.x) - (w >> 1), sy(p.y - 34 - f * 22) - h, w, h); g.globalAlpha = 1; }
  /** One small coin per 0.1 s of captures travels to the pending counter; purely visual. */
  #coins(dt, X, Y) {
    const g = this.g, T = this.coinTarget, q = this.coins; if (!T || this.reduced) { this.coinDebt = 0; return; } this.coinWait = (this.coinWait || 0) - dt;
    if (this.coinDebt && this.coinWait <= 0) { if (q.length < 14) q.push({ x: X, y: Y - 14, t: 0 }); this.coinDebt = 0; this.coinWait = 0.07; }
    const tx = (T[0] / this.unit) * ART, ty = (T[1] / this.unit) * ART; let w = 0;
    for (const c of q) { c.t += dt / 0.55; if (c.t >= 1) continue; q[w++] = c; const u = c.t * c.t, x = Math.round(lerp(c.x, tx, u) + Math.sin(c.t * Math.PI) * 18), y = Math.round(lerp(c.y, ty, u) - Math.sin(c.t * Math.PI) * 16), h = Math.max(2, Math.round(Math.abs(Math.cos(c.t * 8)) * 7)); g.fillStyle = '#7a3f18'; this.#ellipse(g, x, y, h + 1.5, 8.5); g.fillStyle = '#ffc02e'; this.#ellipse(g, x, y, h, 7); if (h > 3) { g.fillStyle = '#fff0a8'; this.#ellipse(g, x - 1, y - 1, h * 0.45, 3.4); } }
    q.length = w;
  }
  #ellipse(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  #machine(X, Y, a, V, S) {
    const g = this.g, dir = this.#dir(a), moving = Math.hypot(V.vx, V.vy) > 6, s = this.atlas.machine(S.eq.model, this.skin, dir, Math.floor(V.wheel / 2.6) & 1);
    g.fillStyle = 'rgba(38,28,60,.34)'; const nx = Math.cos(a), ny = Math.sin(a); this.#ellipse(g, X + 3 + Math.round(nx * 3), Y + 7 + Math.round(ny * 3), 23, 16); this.#ellipse(g, X + 2 + Math.round(nx * 18), Y + 6 + Math.round(ny * 17), 12, 9);
    const p = V.gulp, q = this.reduced ? 0 : this.squash, jig = this.reduced ? 0 : (S.tick >> 1) & 1 ? 0 : moving ? 1 : 0, k = 1 + p * 0.07 - q * 0.5; const w = Math.round(s.c.width * (1 + p * 0.05 + q * 0.5)), h = Math.round(s.c.height * k), big = p > 0.04 || Math.abs(q) > 0.02;
    const mx = big ? X - Math.round((s.ox * w) / s.c.width) : X - s.ox, my = (big ? Y - Math.round((s.oy * h) / s.c.height) : Y - s.oy) - jig; if (big) g.drawImage(s.c, mx, my, w, h); else g.drawImage(s.c, mx, my);
    if (this.flash > 0.05 && !this.reduced) { g.globalAlpha = this.flash; g.drawImage(s.w, mx, my, big ? w : s.c.width, big ? h : s.c.height); g.globalAlpha = 1; }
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
      if (p.kind === 'mote') { const f = 1 - u * u, a = p.a0 + u * 1.6; const X = sx(this.mx + Math.cos(a) * p.d0 * f), Y = sy(this.my + Math.sin(a) * p.d0 * f); g.fillRect(X, Y, p.size, p.size); continue; }
      if (p.kind === 'core') { g.globalAlpha = 0.9; this.#ellipse(g, x, y, p.size * ART * (1 - u * 0.6), p.size * ART * (1 - u * 0.6)); g.globalAlpha = 1; continue; }
      if (p.kind === 'rays') { g.strokeStyle = '#' + p.col; g.lineWidth = 2.4 * (1 - u) + 0.6; g.globalAlpha = 1 - u * 0.5; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3, r0 = (6 + p.size * u) * ART, r1 = r0 + p.size * 0.55 * (1 - u) * ART; g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); } g.stroke(); g.globalAlpha = 1; continue; }
      if (p.kind === 'star') { const z = u < 0.55 ? 5 : u < 0.8 ? 4 : 2; g.fillRect(x - z, y - 1, z * 2 + 1, 3); g.fillRect(x - 1, y - z, 3, z * 2 + 1); if (z > 3) g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); continue; }
      if (p.kind === 'ring') { g.strokeStyle = '#' + p.col; g.lineWidth = 4.5 * (1 - u) + 0.5; g.globalAlpha = 0.95 * (1 - u * u); g.beginPath(); g.arc(x, y, (4 + p.size * (1 - (1 - u) ** 2)) * ART, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      else if (p.kind === 'glint') { const z = Math.round(Math.sin(u * Math.PI) * 4); g.fillRect(x - z, y, z * 2 + 1, 1); g.fillRect(x, y - z, 1, z * 2 + 1); }
      else if (p.kind === 'puff') { g.globalAlpha = 0.7 * (1 - u); const z = 2 + Math.round(u * 4); g.fillRect(x - (z >> 1), y - (z >> 1), z, z); g.globalAlpha = 1; }
      else if (p.kind === 'flake' || p.kind === 'confetti') { const f = Math.sin(p.t * 16 + p.x) > 0; g.fillRect(x, y, f ? 4 : 2, f ? 2 : 4); }
      else if (p.kind === 'spark') { const l = Math.hypot(p.vx, p.vy) || 1; g.fillRect(x, y, 2, 2); g.fillRect(Math.round(x - (p.vx / l) * 3), Math.round(y - (p.vy / l) * 3), 1, 1); }
      else if (p.kind === 'shard') { g.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y, 3, 1); } else { const z = p.size + (u < 0.5 ? 1 : 0); g.fillRect(x, y, z, z); }
    }
    P.length = w;
  }
}
