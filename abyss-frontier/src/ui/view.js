// Dive renderer. World is drawn on a low-res pixel buffer (32 px per 5 m tile), scaled by an integer, then lit.
import { mk, h2, ramp } from '../art/px.js';
import { THEME, TP, paintTiles, silhouette } from '../art/terrain.js';
import { shipSprite } from '../art/ships.js';
import { oreColors, GLOW } from '../art/ores.js';
import { drawHazards } from '../art/hazards.js';
import { posOf, DIRS } from '../sim/dive.js';
import { ORES } from '../data/catalog.js';
import { T, isOre } from '../sim/mapgen.js';

const CH = 4;
export class DiveView {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.lo = mk(8, 8); this.l = this.lo.getContext('2d', { alpha: false }); this.dark = mk(8, 8); this.dk = this.dark.getContext('2d'); this.chunks = new Map(); this.parts = []; this.floats = []; this.low = false; this.shakeOn = true; this.pad = { top: 90, bottom: 190 }; this.reset(); }
  reset() { this.chunks.clear(); this.parts.length = 0; this.floats.length = 0; this.cam = null; this.ang = null; this.mir = 0; this.flip = 0; this.heat = 0; this.shake = 0; this.flash = 0; this.t = 0; this.prev = null; this.dirty = []; this.hurtAcc = 0; this.hurtT = 0; this.guide = false; }
  resize(cssW, cssH, dpr, low) {
    this.low = low; const r = Math.min(low ? 1.5 : 2, Math.max(low ? 1.5 : 2, dpr)); let k = 1, best = 1e9; for (let q = 1; q <= 8; q++) { const cols = (cssW * r) / (TP * q); const e = Math.abs(cols - 10.6); if (e < best) { best = e; k = q; } }
    let W = Math.round((cssW * r) / k); W = Math.max(9 * TP, Math.min(12 * TP, W)); const H = Math.ceil((W * cssH) / cssW);
    this.k = k; this.W = W; this.H = H; this.cssW = cssW; this.cssH = cssH; this.u = W / cssW; this.lo.width = W; this.lo.height = H; this.cv.width = W * k; this.cv.height = H * k; this.dark.width = Math.ceil(W / 4); this.dark.height = Math.ceil(H / 4); this.cam = null;
  }
  open(d, rt) { this.reset(); this.d = d; this.rt = rt; this.theme = d.scrap ? 'scrap' : d.mapId; this.prev = posOf(d); this.snapCam(d); }
  snapCam(d) { const p = this.camTarget(d, posOf(d)); this.cam = p; }
  camTarget(d, [x, y]) {
    const g = this.rt.g, top = this.pad.top * this.u, bot = this.pad.bottom * this.u, view = this.H - top - bot, wW = g.w * TP; let cx = x * TP + 16 - this.W / 2, cy = y * TP + 16 - top - view * 0.46;
    cx = wW < this.W ? (wW - this.W) / 2 : Math.max(0, Math.min(wW - this.W, cx)); cy = Math.max(-(top + 3.1 * TP), Math.min(g.h * TP - this.H + bot, cy)); return [cx, cy];
  }
  screenOf(x, y) { return [((x * TP + 16 - this.cam[0]) / this.W) * this.cssW, ((y * TP + 16 - this.cam[1]) / this.H) * this.cssH]; }
  beforeStep() { this.prev = posOf(this.d); }

  // ---- events from the sim
  onEvents(ev, L) {
    for (const e of ev) {
      if (e.e === 'break') { this.dirty.push([e.x, e.y]); const r = isOre(e.code) ? oreColors(ORES[e.code - T.ORE].id) : e.code === T.SCRAP ? oreColors('scrap') : THEME[this.theme].g; this.burst(e.x, e.y, r, this.low ? 6 : 10); }
      else if (e.e === 'ore') this.float(e.x, e.y, L.ore(e.o), '#fff3c4');
      else if (e.e === 'oil') this.float(e.x, e.y, e.n > 0.05 ? `+${e.n.toFixed(1)} L` : L.full, '#ffd27a');
      else if (e.e === 'hurt') { this.hurtAcc += e.n; this.flash = Math.max(this.flash, Math.min(0.55, 0.18 + e.n * 0.02)); if (e.n > 5) this.shake = 5; }
      else if (e.e === 'rock') { this.burst(e.x, e.y, ramp('#454870', '#70749c', '#a4a9c8'), 12); this.shake = 4; }
      else if (e.e === 'pulse') this.shake = 7;
      else if (e.e === 'burst') { this.shake = 4; this.burst(e.x, e.y, ramp('#ffb53a', '#fff0a8', '#ffffff'), 12); }
      else if (e.e === 'heal') this.float(...posOf(this.d), `+${Math.round(e.n)} HP`, '#a8ffb0');
      else if (e.e === 'turbo') this.float(...posOf(this.d), 'TURBO', '#8ff2ff');
    }
  }
  float(x, y, s, c) { if (this.floats.length > 7) this.floats.shift(); this.floats.push({ x, y, s, c, l: 0 }); }
  add(p) { if (this.parts.length >= (this.low ? 50 : 100)) this.parts.shift(); this.parts.push(p); }
  burst(x, y, r, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 20 + Math.random() * 55; this.add({ x: x * TP + 16 + Math.cos(a) * 7, y: y * TP + 16 + Math.sin(a) * 7, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 12, g: 60, l: 0, m: 0.45 + Math.random() * 0.4, s: 2 + ((Math.random() * 3) | 0), c: r[(Math.random() * r.length) | 0] }); } }
  bubble(x, y, vx = 0) { this.add({ x, y, vx: vx + (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 14, g: -18, l: 0, m: 0.7 + Math.random() * 0.8, s: 1 + ((Math.random() * 3) | 0), b: 1 }); }

  // ---- chunks
  chunk(cx, cy) { const k = cx + ',' + cy; let c = this.chunks.get(k); if (c) { this.chunks.delete(k); this.chunks.set(k, c); return c; } c = mk(CH * TP, CH * TP); c.getContext('2d').putImageData(paintTiles(this.rt.g, this.theme, cx * CH, cy * CH, CH, CH), 0, 0); this.chunks.set(k, c); if (this.chunks.size > 90) this.chunks.delete(this.chunks.keys().next().value); return c; }
  flushDirty() { for (const [x, y] of this.dirty) { const x0 = x - 1, y0 = Math.max(0, y - 1), img = paintTiles(this.rt.g, this.theme, x0, y0, 3, y + 2 - y0); for (let cy = Math.floor(y0 / CH); cy <= Math.floor((y + 1) / CH); cy++) for (let cx = Math.floor(x0 / CH); cx <= Math.floor((x + 1) / CH); cx++) { const c = this.chunks.get(cx + ',' + cy); if (c) c.getContext('2d').putImageData(img, (x0 - cx * CH) * TP, (y0 - cy * CH) * TP); } } this.dirty.length = 0; }

  draw(alpha, dt, o = {}) {
    const d = this.d, g = this.rt.g, c = this.l, W = this.W, H = this.H, th = THEME[this.theme]; this.t += dt; const t = this.t; if (this.dirty.length) this.flushDirty();
    const cur = posOf(d), pos = [this.prev[0] + (cur[0] - this.prev[0]) * alpha, this.prev[1] + (cur[1] - this.prev[1]) * alpha];
    const tg = this.camTarget(d, pos); if (!this.cam) this.cam = tg; const f = 1 - Math.exp(-dt * 7); this.cam[0] += (tg[0] - this.cam[0]) * f; this.cam[1] += (tg[1] - this.cam[1]) * f;
    let sx = 0, sy = 0; if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 16); if (this.shakeOn) { sx = (Math.random() - 0.5) * this.shake; sy = (Math.random() - 0.5) * this.shake; } }
    const ox = Math.round(this.cam[0] + sx), oy = Math.round(this.cam[1] + sy), SEA = 9;
    this.backdrop(c, ox, oy, SEA, th, t);
    const cx0 = Math.floor(ox / TP / CH), cx1 = Math.floor((ox + W) / TP / CH), cy0 = Math.max(0, Math.floor(oy / TP / CH)), cy1 = Math.floor((oy + H) / TP / CH), mx = Math.ceil(g.w / CH), my = Math.ceil(g.h / CH);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { if (cy >= my) { c.fillStyle = '#080a18'; c.fillRect(cx * CH * TP - ox, cy * CH * TP - oy, CH * TP, CH * TP); continue; } c.drawImage(this.chunk(cx, cy), cx * CH * TP - ox, cy * CH * TP - oy); }
    // prefetch one off-screen chunk per frame in the travel direction
    const [hx, hy] = DIRS[d.heading]; pf: for (let i = 0; i <= Math.max(cx1 - cx0, cy1 - cy0); i++) { const px = hx ? (hx > 0 ? cx1 + 1 : cx0 - 1) : cx0 + i, py = hy ? (hy > 0 ? cy1 + 1 : cy0 - 1) : cy0 + i; if (px >= -1 && px <= mx && py >= 0 && py < my && !this.chunks.has(px + ',' + py)) { this.chunk(px, py); break pf; } }
    this.surface(c, ox, oy, SEA, th, t);
    drawHazards(c, g, d, ox, oy, W, H, t, this.low);
    if (this.guide && o.guide) this.path(c, o.guide.path, ox, oy, t);
    if (o.marks) for (const [x, y] of o.marks) { const b = Math.round(Math.sin(t * 5) * 2); c.fillStyle = '#fff6b8'; const X = x * TP + 16 - ox, Y = y * TP - 4 - oy + b; c.fillRect(X - 3, Y - 5, 6, 2); c.fillRect(X - 2, Y - 3, 4, 2); c.fillRect(X - 1, Y - 1, 2, 2); }
    if (d.mining) this.cracks(c, d, g, ox, oy);
    this.ship(c, d, pos, ox, oy, t, dt);
    this.particles(c, ox, oy, dt);
    if (oy < SEA) { c.fillStyle = 'rgba(214,250,255,.75)'; for (let x = -((ox + t * 12) % 24); x < W; x += 24) c.fillRect(Math.round(x), SEA - oy + Math.round(Math.sin(t * 2 + (x + ox) * 0.05)), 13, 1); }
    // upscale + light
    const m = this.c, k = this.k; m.imageSmoothingEnabled = false; m.drawImage(this.lo, 0, 0, W * k, H * k); this.light(m, d, pos, ox, oy, th, t);
    this.overlay(m, dt, ox, oy, pos, d);
  }
  backdrop(c, ox, oy, SEA, th, t) {
    const W = this.W, H = this.H, seaY = SEA - oy, tot = this.rt.g.h * TP;
    if (seaY > 0) { const q = c.createLinearGradient(0, seaY - 170, 0, seaY); th.sky.forEach((s, i) => q.addColorStop(i / 2, s)); c.fillStyle = q; c.fillRect(0, 0, W, seaY + 1); if (this.theme === 'ancient') { c.fillStyle = '#e8f0ff'; for (let i = 0; i < 26; i++) c.fillRect((h2(i, 1, 2) * W) | 0, (seaY - 20 - h2(i, 2, 2) * 150) | 0, 1, 1); } c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 5; i++) { const x = ((h2(i, 3, 1) * 500 + t * (2 + i) - ox * 0.3) % (W + 120) + W + 120) % (W + 120) - 60, y = seaY - 50 - h2(i, 4, 1) * 80, s = 14 + h2(i, 5, 1) * 16; c.fillRect(x | 0, y | 0, (s * 2) | 0, 5); c.fillRect((x + s * 0.4) | 0, (y - 4) | 0, s | 0, 4); c.fillRect((x - 5) | 0, (y + 3) | 0, (s * 2 + 10) | 0, 3); } }
    const q = c.createLinearGradient(0, seaY, 0, seaY + tot); th.deep.forEach((s, i) => q.addColorStop(i / 3, s)); c.fillStyle = q; c.fillRect(0, Math.max(0, seaY), W, H);
    const sl = silhouette(this.theme), px = -(((ox * 0.5) % 256) + 256) % 256, py = -(((oy * 0.5) % 256) + 256) % 256; c.save(); c.beginPath(); c.rect(0, Math.max(0, seaY + 4), W, H); c.clip(); c.globalAlpha = 0.34; for (let y = py; y < H; y += 256) for (let x = px; x < W; x += 256) c.drawImage(sl, x | 0, y | 0); c.globalAlpha = 1;
    if (oy < 300 && !this.low) { c.fillStyle = 'rgba(255,255,235,.10)'; for (let i = 0; i < 5; i++) { const x = ((i * 97 - ox * 0.6 + Math.sin(t * 0.3 + i) * 12) % (W + 80) + W + 80) % (W + 80) - 40; c.beginPath(); c.moveTo(x, seaY); c.lineTo(x + 18, seaY); c.lineTo(x - 20, seaY + 190); c.lineTo(x - 62, seaY + 190); c.fill(); } }
    if (this.theme !== 'scrap') { c.fillStyle = this.theme === 'reef' ? '#ffd86b' : THEME[this.theme].rim; c.globalAlpha = 0.8; for (let i = 0; i < (this.low ? 4 : 12); i++) { const s = (i / 4) | 0, dir = s % 2 ? 1 : -1, x = ((s * 170 + i * 13 + dir * t * (13 + s * 4) - ox * 0.8) % (W + 60) + W + 60) % (W + 60) - 30, y = seaY + 8 + ((s * 230 + (i % 4) * 7 - 0) % 900) + Math.sin(t * 2 + i) * 2; c.fillRect(x | 0, y | 0, 5, 2); c.fillRect((x + (dir > 0 ? -2 : 5)) | 0, (y - 1) | 0, 2, 4); } c.globalAlpha = 1; }
    c.restore();
  }
  surface(c, ox, oy, SEA, th) {
    if (oy > TP * 1.5) return; const y0 = -oy, wood = ['#5a3a2e', '#8a5a3a', '#b98052', '#e0ae74'], bx = (this.rt.g.scrap ? 6 : 15) * TP - ox;
    for (const s of [-1, 1]) { const x = bx + s * 78 - 26; c.fillStyle = wood[0]; for (const px of [6, 38]) c.fillRect(x + px, y0 - 14, 6, 14 + 30); c.fillStyle = wood[1]; for (const px of [6, 38]) c.fillRect(x + px, y0 - 14, 3, 14 + 30); c.fillStyle = wood[0]; c.fillRect(x - 4, y0 - 20, 60, 8); c.fillStyle = wood[2]; c.fillRect(x - 4, y0 - 22, 60, 5); c.fillStyle = wood[3]; c.fillRect(x - 4, y0 - 22, 60, 1); c.fillStyle = wood[1]; for (let i = 0; i < 6; i++) c.fillRect(x + 4 + i * 9, y0 - 21, 1, 4); }
    // crane + lamp on the pier
    const X = bx - 88; c.fillStyle = '#2e3450'; c.fillRect(X, y0 - 78, 7, 57); c.fillStyle = '#e0a03a'; c.fillRect(X + 1, y0 - 77, 4, 55); c.fillStyle = '#2e3450'; c.fillRect(X - 14, y0 - 82, 66, 7); c.fillStyle = '#e0a03a'; c.fillRect(X - 13, y0 - 81, 64, 4); c.fillStyle = '#fff0b0'; c.fillRect(X - 13, y0 - 81, 64, 1); c.fillStyle = '#2e3450'; for (let i = 0; i < 7; i++) c.fillRect(X - 10 + i * 9, y0 - 81, 1, 4); c.fillRect(X - 15, y0 - 86, 12, 14); c.fillRect(X + 46, y0 - 76, 1, 26); c.fillRect(X + 44, y0 - 50, 5, 3);
    const LX = bx + 100; c.fillStyle = '#2e3450'; c.fillRect(LX, y0 - 52, 3, 31); c.fillStyle = '#ffe79a'; c.fillRect(LX - 3, y0 - 60, 9, 8); c.fillStyle = '#fffbe0'; c.fillRect(LX - 1, y0 - 58, 4, 4); c.fillStyle = '#2e3450'; c.fillRect(LX - 4, y0 - 62, 11, 2);
    c.fillStyle = '#6b3a34'; c.fillRect(bx + 60, y0 - 38, 18, 16); c.fillStyle = '#b5603f'; c.fillRect(bx + 61, y0 - 37, 16, 14); c.fillStyle = '#e79a5c'; c.fillRect(bx + 61, y0 - 37, 16, 2); c.fillStyle = '#6b3a34'; c.fillRect(bx + 61, y0 - 31, 16, 1); c.fillRect(bx + 68, y0 - 37, 1, 14);
    void th; void SEA;
  }
  path(c, p, ox, oy, t) { for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], x = bx * TP + 16 - ox, y = by * TP + 16 - oy; if (y < -40 || y > this.H + 40) continue; const on = (Math.floor(t * 6) - i) % 4 === 0; c.fillStyle = on ? '#ffffff' : '#8dffcf'; const dx = bx - ax, dy = by - ay; for (let q = 0; q < 4; q++) { const s = 4 - q; if (dx) c.fillRect(x + dx * q - 1, y - s, 2, s * 2); else c.fillRect(x - s, y + dy * q - 1, s * 2, 2); } } }
  cracks(c, d, g, ox, oy) {
    const { x, y } = d.mining, i = y * g.w + x; if (!g.max[i]) return; const k = 1 - g.hp[i] / g.max[i], n = Math.min(4, 1 + Math.floor(k * 4)), X = x * TP - ox, Y = y * TP - oy; c.lineWidth = 1;
    for (let q = 0; q < n * 2; q++) { const a = h2(x * 9 + q, y * 5, 31) * 6.28, l = 7 + n * 2.4 + h2(q, x + y, 32) * 5, mx = X + 16 + Math.cos(a) * l * 0.5 + (h2(q, y, 3) - 0.5) * 7, my = Y + 16 + Math.sin(a) * l * 0.5 + (h2(q, x, 4) - 0.5) * 7; for (const [col, o] of [['rgba(255,255,255,.35)', 1], ['rgba(14,12,28,.9)', 0]]) { c.strokeStyle = col; c.beginPath(); c.moveTo(X + 16 + o, Y + 16 + o); c.lineTo((mx | 0) + o, (my | 0) + o); c.lineTo(((X + 16 + Math.cos(a) * l) | 0) + o, ((Y + 16 + Math.sin(a) * l) | 0) + o); c.stroke(); } }
    if (Math.random() < 0.5) { const [hx, hy] = DIRS[d.heading], code = g.t[i], r = isOre(code) ? oreColors(ORES[code - T.ORE].id) : THEME[this.theme].g; this.add({ x: x * TP + 16 - hx * 14 + (Math.random() - 0.5) * 12 * Math.abs(hy), y: y * TP + 16 - hy * 14 + (Math.random() - 0.5) * 12 * Math.abs(hx), vx: -hx * 34 + (Math.random() - 0.5) * 50, vy: -hy * 34 + (Math.random() - 0.5) * 50, g: 70, l: 0, m: 0.35, s: 1 + ((Math.random() * 2) | 0), c: r[2 + ((Math.random() * 3) | 0)] || r[1] }); }
  }
  ship(c, d, pos, ox, oy, t, dt) {
    const h = d.heading; if (h === 'l' && !this.mir) { this.mirTo = 1; } else if (h === 'r' && this.mir) this.mirTo = 0; if (this.mirTo === undefined) this.mirTo = this.mir;
    if (this.mirTo !== this.mir) { this.flip += dt * 9; if (this.flip >= 1) { this.mir = this.mirTo; if (this.ang) this.ang = -this.ang; } } else if (this.flip > 0) this.flip = Math.max(0, this.flip - dt * 9);
    const s = this.mir ? -1 : 1, target = h === 'd' ? (Math.PI / 2) * s : h === 'u' ? (-Math.PI / 2) * s : 0; if (this.ang === null) this.ang = target; const da = target - this.ang; this.ang += Math.sign(da) * Math.min(Math.abs(da), dt * 11); const step = Math.PI / 8, ang = Math.round(this.ang / step) * step;
    const dig = d.mode === 'dig', mv = d.mode === 'move'; this.heat = Math.max(0, Math.min(1, this.heat + (dig ? dt * 0.09 : -dt * 0.5))); this.spin = (this.spin || 0) + dt * (dig ? 16 + d.lv.drill * 1.4 : mv ? 9 : 2.5) * (d.turbo > 0 ? 1.6 : 1);
    const spr = shipSprite(d.scrap ? 'scrap' : d.mapId, { ang, mir: this.mir, frame: Math.floor(this.spin) % 4, lv: d.lv, heat: this.heat > 0.4 ? this.heat : 0 }), [hx, hy] = DIRS[h];
    let x = pos[0] * TP + 16 - ox - hx * 2, y = pos[1] * TP + 16 - oy - hy * 2; if (dig) { x += hx * 4 + (Math.random() - 0.5) * 1.6; y += hy * 4 + (Math.random() - 0.5) * 1.6; } else if (!mv) y += Math.sin(t * 2.4) * 1.3;
    const sq = this.flip > 0 && !hy ? Math.max(0.15, this.mirTo !== this.mir ? 1 - this.flip : 1 - this.flip) : 1, w = spr.width * sq; c.drawImage(spr, Math.round(x - w / 2), Math.round(y - spr.height / 2), Math.round(w), spr.height);
    if (d.y > 0 && Math.random() < (mv ? 0.5 : dig ? 0.35 : 0.05) * (this.low ? 0.5 : 1)) this.bubble(pos[0] * TP + 16 - hx * 17, pos[1] * TP + 16 - hy * 17, -hx * 12);
    if (d.hp / d.hpMax < 0.4 && Math.random() < 0.14) this.add({ x: pos[0] * TP + 16, y: pos[1] * TP + 10, vx: (Math.random() - 0.5) * 14, vy: -26, g: -6, l: 0, m: 0.9, s: 3, c: [60, 58, 74] });
  }
  particles(c, ox, oy, dt) { const P = this.parts; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.l += dt; if (p.l > p.m) { P.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.l / p.m, s = p.b ? p.s : Math.max(1, Math.round(p.s * (0.4 + k * 0.7))), x = Math.round(p.x - ox), y = Math.round(p.y - oy); if (p.b) { if (p.y < 10) { p.l = p.m; continue; } c.fillStyle = `rgba(205,246,255,${0.35 + k * 0.5})`; if (s < 3) c.fillRect(x, y, s, s); else { c.fillRect(x + 1, y, 1, 1); c.fillRect(x, y + 1, 1, 1); c.fillRect(x + 2, y + 1, 1, 1); c.fillRect(x + 1, y + 2, 1, 1); } } else { c.fillStyle = `rgb(${p.c[0]},${p.c[1]},${p.c[2]})`; c.fillRect(x, y, s, s); } } }
  light(m, d, pos, ox, oy, th, t) {
    const dep = Math.max(0, Math.min(1, pos[1] / Math.max(20, this.rt.g.bottom * 0.7))), a = th.maxDark * dep; if (a > 0.03) {
      const q = this.dk, w = this.dark.width, h = this.dark.height; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.fillStyle = `rgba(${th.dark},${a})`; q.fillRect(0, Math.max(0, (9 - oy) / 4), w, h); q.globalCompositeOperation = 'destination-out';
      const spot = (x, y, r, k) => { const X = (x - ox) / 4, Y = (y - oy) / 4, R = r / 4; if (X < -R || Y < -R || X > w + R || Y > h + R) return; const gr = q.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(0.45, `rgba(0,0,0,${k * 0.75})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(X - R, Y - R, R * 2, R * 2); };
      const [hx, hy] = DIRS[d.heading]; spot(pos[0] * TP + 16, pos[1] * TP + 16, 150, 0.95); spot(pos[0] * TP + 16 + hx * 80, pos[1] * TP + 16 + hy * 80, 118, 0.6);
      for (const z of this.rt.g.zones) spot((z.x + z.w / 2) * TP, (z.y + z.h / 2) * TP, z.w * 24, 0.55);
      if (!this.low) { const g = this.rt.g, x0 = Math.max(0, Math.floor(ox / TP)), x1 = Math.min(g.w - 1, Math.floor((ox + this.W) / TP)), y0 = Math.max(1, Math.floor(oy / TP)), y1 = Math.min(g.h - 1, Math.floor((oy + this.H) / TP)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = g.t[y * g.w + x]; if (isOre(c) && GLOW[ORES[c - T.ORE].id]) { q.fillStyle = 'rgba(0,0,0,.34)'; const X = (x * TP - ox) / 4, Y = (y * TP - oy) / 4; q.fillRect(X, Y, 8, 8); } } }
      m.imageSmoothingEnabled = true; m.drawImage(this.dark, 0, 0, w * 4 * this.k, h * 4 * this.k);
    }
    void t;
  }
  overlay(m, dt, ox, oy, pos, d) {
    const k = this.k; if (this.hurtAcc > 0) { this.hurtT += dt; if (this.hurtT > 0.55 || this.hurtAcc > 13) { if (this.hurtAcc >= 0.5) this.float(pos[0], pos[1] - 0.6, '-' + Math.max(1, Math.round(this.hurtAcc)), '#ff8a7a'); this.hurtAcc = 0; this.hurtT = 0; } }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 1.4); const g = m.createRadialGradient(this.W * k / 2, this.H * k / 2, this.H * k * 0.28, this.W * k / 2, this.H * k / 2, this.H * k * 0.62); g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(255,50,40,${this.flash})`); m.fillStyle = g; m.fillRect(0, 0, this.W * k, this.H * k); }
    if (d.hp / d.hpMax < 0.15 && !d.scrap) { const a = 0.22 + 0.16 * Math.sin(this.t * 6); m.strokeStyle = `rgba(255,60,50,${a})`; m.lineWidth = 14 * k / 2; m.strokeRect(0, 0, this.W * k, this.H * k); }
    const fs = Math.round(14 * this.u * k); m.font = `800 ${fs}px system-ui, sans-serif`; m.textAlign = 'center'; m.lineJoin = 'round'; for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.l += dt; if (f.l > 1.15) { this.floats.splice(i, 1); continue; } const x = Math.max(50 * k, Math.min((this.W - 50) * k, (f.x * TP + 16 - ox) * k)), y = (f.y * TP - oy - 4 - f.l * 26 - i * 2) * k; m.globalAlpha = Math.min(1, (1.15 - f.l) * 3); m.strokeStyle = '#141430'; m.lineWidth = fs * 0.28; m.strokeText(f.s, x, y); m.fillStyle = f.c; m.fillText(f.s, x, y); m.globalAlpha = 1; }
  }
}
