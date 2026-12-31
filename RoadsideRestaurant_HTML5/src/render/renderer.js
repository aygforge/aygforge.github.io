// Dünya çizimi: önbellekli zemin parçaları, ayak çizgisine göre sıralama, ışık, hava, balonlar.
import { spr, charSpr, shadowSpr, toCanvas } from './sprites.js';
import { FxPool, fxSpr, fxRnd } from './fxpool.js';
import { renderGround, soilTile, waterGlint } from '../art/terrain.js';
import { propSprite, restaurant, EXT } from '../art/props.js';
import { furnSprite, INDOOR_ART } from '../art/furniture.js';
import { plateSprite, batchSprite, cropSprite, dishIcon, traySprite } from '../art/food.js';
import { SOCKET, ANIMS, ANIM_FPS, CPX, CPY } from '../art/chars.js';
import { icon } from '../art/ui.js';
import { bubble } from '../art/fx.js';
import { Px, withA } from '../art/px.js';
import { getMap, gardenCell, PROP_DEFS } from '../world/maps.js';
import { FURNITURE, STATIONS } from '../content/data.js';
import { furnSize, furnDef, cropStage, slotFree } from '../domain/state.js';
import { allSeats, seatOwner } from '../domain/service.js';
import { treeReady, gatherReady } from '../domain/nature.js';
import { surfaceSpots } from '../domain/placement.js';
import { pendingStory } from '../domain/progress.js';
import { TILE, clamp, hash01, seasonOf } from '../core/util.js';

const CH = 128;
const FLAT = new Set(['window_in', 'lily', 'starfish']);
const ANIMATED = { fountain: 4 };
const ALWAYS = new Set(['fence_h', 'fence_v', 'fence_post', 'flowers_a', 'flowers_b', 'tall_grass', 'reeds']);
const LAMP = { lamp_post: [0, -38, 46], stone_lantern: [0, -14, 30], lighthouse: [16, -92, 80], stall_food: [24, -24, 44], fish_market: [24, -24, 44], stage: [32, -30, 56], house_a: [40, -22, 44], house_b: [36, -22, 40], house_c: [40, -22, 44], atelier: [48, -24, 52], hut: [36, -20, 38] };
const KEYS = [[480, 255, 236, 210], [560, 255, 252, 246], [990, 255, 250, 238], [1080, 255, 216, 172], [1170, 158, 146, 188], [1260, 104, 112, 168], [1320, 88, 98, 156]];
export function ambientAt(min, season, weather, indoor) {
  const m = min + (season === 'winter' && min > 700 ? 60 : season === 'summer' && min > 700 ? -40 : 0);
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= m) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((m - a[0]) / (b[0] - a[0]), 0, 1);
  const c = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t);
  const w = { sunny: [1, 1, 1], cloudy: [0.93, 0.95, 0.98], rain: [0.8, 0.86, 0.94], fog: [0.93, 0.95, 0.96], snow: [0.93, 0.96, 1] }[weather];
  for (let k = 0; k < 3; k++) { c[k] *= w[k]; if (indoor) c[k] = c[k] + ([236, 206, 188][k] - c[k]) * 0.5; }
  if (indoor) for (let k = 0; k < 3; k++) c[k] = Math.min(255, c[k] + Math.max(0, 40 - (255 - c[k])));
  return c;
}
export const isNight = (min, season) => min >= (season === 'winter' ? 1020 : season === 'summer' ? 1130 : 1085);

const YARD = { id: 'homestead', w: 40, h: 40, ground: Array.from({ length: 40 }, () => 'g'.repeat(40)), indoor: false, key: 'yard' };
export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
    this.cam = { x: 0, y: 0, set: false }; this.fx = new FxPool(); this.prev = new Map(); this.time = 0; this.quality = 'high'; this.reduced = false;
    this.chunks = new Map(); this.light = document.createElement('canvas'); this.lctx = this.light.getContext('2d');
    this.mapInfo = new Map(); this.emit = 0; this.lang = 'tr'; this.stats = { draws: 0 };
    this.glow = this.makeGlow(); this.fog = null; this.resize(1280, 720, 1);
  }
  makeGlow() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(0.45, 'rgba(255,190,115,0.5)'); g.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }
  resize(cssW, cssH, dpr) {
    const small = cssH < 560;
    this.dpr = this.quality === 'low' ? (small ? 1.5 : 1) : small ? 2 : Math.min(2, Math.max(1, dpr));
    this.cssW = cssW; this.cssH = cssH; const W = Math.max(1, Math.round(cssW * this.dpr)), H = Math.max(1, Math.round(cssH * this.dpr));
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    this.zoom = Math.max(1, Math.round(H / (small ? 262 : 360)));
    this.vw = W / this.zoom; this.vh = H / this.zoom; this.light.width = Math.ceil(this.vw / 4) + 2; this.light.height = Math.ceil(this.vh / 4) + 2;
    this.ctx.imageSmoothingEnabled = false; this.cam.set = false;
  }
  setQuality(q) { this.quality = q; this.fx.quality(q); }
  info(m) {
    let i = this.mapInfo.get(m.key); if (i) return i;
    let x0 = m.w, y0 = m.h, x1 = 0, y1 = 0; const water = [];
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const c = m.ground[y][x]; if (c !== ' ') { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); } if (c === 'w' && hash01('gl', x, y) < 0.34) water.push([x, y]); }
    const pad = m.indoor ? 2 : 0; // iç mekânda üst HUD duvardaki eşyaları kapatmasın diye ek boşluk
    i = { x0: (x0 - pad) * TILE, y0: (y0 - pad * 2) * TILE, x1: (x1 + pad) * TILE, y1: (y1 + pad) * TILE, water, stamp: new WeakMap() };
    this.mapInfo.set(m.key, i); return i;
  }
  // ---- Zemin ----
  chunkKey(m, season, i, j) { return `${m.key}|${m.indoor ? '' : season}|${i},${j}`; }
  buildChunk(m, season, i, j) { const k = this.chunkKey(m, season, i, j); let c = this.chunks.get(k); if (!c) { c = toCanvas(renderGround(m, season, i * CH, j * CH, Math.min(CH, m.w * TILE - i * CH), Math.min(CH, m.h * TILE - j * CH))); this.chunks.set(k, c); if (this.chunks.size > 260) this.chunks.delete(this.chunks.keys().next().value); } return c; }
  // Binanın dışı: karartılmış bahçe çimi (iç mekânın çevresi)
  yardChunk(season, i, j) {
    const k = `yard|${season}|${i},${j}`; let c = this.chunks.get(k); if (c) return c;
    c = toCanvas(renderGround(YARD, season, i * CH, j * CH, CH, CH)); const g = c.getContext('2d'); g.fillStyle = 'rgba(30,24,40,.58)'; g.fillRect(0, 0, CH, CH); this.chunks.set(k, c); return c;
  }
  // Eksik zemin parçalarını süre bütçesiyle üretir; bitince true
  prepare(m, season, budget = 8) {
    const t = performance.now();
    for (let j = 0; j * CH < m.h * TILE; j++) for (let i = 0; i * CH < m.w * TILE; i++) { if (this.chunks.has(this.chunkKey(m, season, i, j))) continue; this.buildChunk(m, season, i, j); if (performance.now() - t > budget) return false; }
    return true;
  }
  // ---- Kamera ----
  snap() { this.cam.set = false; }
  track(x, y, m, dt) {
    const i = this.info(m), W = i.x1 - i.x0, H = i.y1 - i.y0;
    const tx = W <= this.vw ? i.x0 + (W - this.vw) / 2 : clamp(x - this.vw / 2, i.x0, i.x1 - this.vw), ty = H <= this.vh ? i.y0 + (H - this.vh) / 2 : clamp(y - this.vh / 2 - 8, i.y0, i.y1 - this.vh);
    if (!this.cam.set || this.reduced) { this.cam.x = tx; this.cam.y = ty; this.cam.set = true; } else { const k = 1 - Math.exp(-dt * 9); this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k; }
  }
  toWorld(cx, cy) { return [this.cx + (cx * this.dpr) / this.zoom, this.cy + (cy * this.dpr) / this.zoom]; }
  toCss(wx, wy) { return [((wx - this.cx) * this.zoom) / this.dpr, ((wy - this.cy) * this.zoom) / this.dpr]; }
  // ---- Ara değerleme ----
  capture(S) { const P = this.prev; P.clear(); P.set('player', [S.player.x, S.player.y, S.player.map]); for (const c of S.customers) P.set(c.id, [c.x, c.y, c.map]); for (const w of Object.values(S.staff)) if (w) P.set(w.id, [w.x, w.y, w.map]); }
  at(id, a, al) { const p = this.prev.get(id); if (!p || p[2] !== a.map || Math.abs(p[0] - a.x) + Math.abs(p[1] - a.y) > 24) return [a.x, a.y]; return [p[0] + (a.x - p[0]) * al, p[1] + (a.y - p[1]) * al]; }
  // ---- Temel çizim ----
  img(c, wx, wy, w = c.width, h = c.height) { const z = this.zoom; this.ctx.drawImage(c, Math.round((wx - this.cx) * z), Math.round((wy - this.cy) * z), w * z, h * z); this.stats.draws++; }
  vis(x, y, w, h) { return x < this.cx + this.vw && x + w > this.cx && y < this.cy + this.vh && y + h > this.cy; }
  push(y, fn) { this.list.push({ y, n: this.list.length, fn }); }

  propState(p, S, L) { // görünümü etkileyen canlı durum
    switch (p.t) {
      case 'door_sign': case 'open_sign': return S.open ? 'o' : 'c';
      case 'mailbox': return S.orders.some((o) => o.status === 'pending') ? 'm' : '';
      case 'delivery_crate': return Object.keys(S.crate).length || Object.keys(S.crateFurn).length ? 'f' : '';
      case 'window_in': return (L.night ? 'n' : '') + S.weather;
    }
    return ANIMATED[p.t] ? String(Math.floor(this.time * 5) % ANIMATED[p.t]) : '';
  }
  prop(p, S, L) {
    const st = this.propState(p, S, L), nt = LAMP[p.t] || p.t === 'window_in' ? L.night : false;
    return spr(`p.${p.t}.${p.v || 0}.${p.e || ''}.${st}.${L.season}.${nt ? 1 : 0}`, () => {
      const o = { season: L.season, v: p.v || 0, e: p.e, night: nt, f: ANIMATED[p.t] ? +st : 0, open: S.open, mail: st === 'm', full: st === 'f', weather: S.weather, snow: L.season === 'winter' };
      return INDOOR_ART[p.t] ? INDOOR_ART[p.t](o) : propSprite(p.t, o);
    });
  }
  anchored(s, x, y, h) { return [x * TILE - s.ax, (y + h) * TILE - s.ay]; }

  charAnim(kind, v, a, x, y, anim, o = {}) {
    const n = ANIMS[anim], ph = o.phase || 0;
    let f = Math.floor(this.time * ANIM_FPS[anim] + ph) % n;
    if (anim === 'carry' && !o.moving) f = 0;
    if (anim === 'idle' && this.reduced) f = 0;
    if (o.frame !== undefined) f = o.frame;
    const c = charSpr(kind, v, anim, a.dir, f), X = x - CPX, Y = y - CPY;
    const held = o.held, so = SOCKET[a.dir], bob = anim === 'carry' && f % 2 ? -1 : 0;
    if (held && !so[2]) this.img(held.c, X + so[0] - held.w / 2, Y + so[1] - held.h + 2 + bob);
    this.img(c, X, Y);
    if (held && so[2]) this.img(held.c, X + so[0] - held.w / 2, Y + so[1] - held.h + 4 + bob);
  }
  held(a) {
    if (a.batch) return spr('batch.' + a.batch.recipeId, () => batchSprite(a.batch.recipeId));
    if (a.tray && a.tray.length) { const ids = a.tray.map((t) => t.recipeId); return spr('tray.' + ids.join(','), () => traySprite(ids)); }
    return null;
  }
  plateY(t, r) { const [, h] = furnSize(t), surf = h * 16 - 14, step = (surf - 2) / h; return (t.y + h) * TILE - (h * 16 - 2) + step * (r + 0.5) + 1; }

  draw(S, al, dt, ui = {}) {
    const x = this.ctx; this.time += ui.frozen ? 0 : dt; this.stats.draws = 0;
    const m = getMap(ui.map || S.player.map, S), season = ui.season || seasonOf(S.day), inf = this.info(m), min = 480 + S.clock / 10 + (ui.clockAdd || 0), night = isNight(min, season), L = { season, night, min };
    const [plx, ply] = this.at('player', S.player, al);
    if (ui.focus) this.track(ui.focus[0], ui.focus[1], m, dt); else this.track(plx, ply, m, dt);
    this.cx = Math.round(this.cam.x * this.zoom) / this.zoom; this.cy = Math.round(this.cam.y * this.zoom) / this.zoom;
    this.map = m; this.L = L;
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = false;
    if (m.indoor || inf.x1 - inf.x0 < this.vw || inf.y1 - inf.y0 < this.vh) { x.fillStyle = m.indoor ? '#241d2b' : '#2d3a33'; x.fillRect(0, 0, this.cv.width, this.cv.height); }
    if (m.indoor) for (let j = Math.floor(this.cy / CH); j * CH < this.cy + this.vh; j++) for (let i = Math.floor(this.cx / CH); i * CH < this.cx + this.vw; i++) this.img(this.yardChunk(season, (i + 40) % 5, (j + 40) % 5), i * CH, j * CH);
    // 1 zemin
    for (let j = Math.max(0, Math.floor(this.cy / CH)); j * CH < Math.min(m.h * TILE, this.cy + this.vh); j++) for (let i = Math.max(0, Math.floor(this.cx / CH)); i * CH < Math.min(m.w * TILE, this.cx + this.vw); i++) this.img(this.buildChunk(m, season, i, j), i * CH, j * CH);
    if (inf.water.length) { const f0 = Math.floor(this.time * 3); for (const [a, b] of inf.water) if (this.vis(a * 16, b * 16, 16, 16)) { const v = (a * 7 + b * 13) % 8, f = (f0 + v) % 9; if (f < 4) this.img(spr(`gl${f}.${v}.${season}`, () => waterGlint(f, v, season)).c, a * 16, b * 16); } }
    this.list = [];
    if (m.id === 'homestead') this.garden(S);
    // 2 düz nesneler + mobilya
    for (const p of m.props) {
      if (m.id === 'homestead' && false) continue;
      const s = this.prop(p, S, L), [dx, dy] = this.anchored(s, p.x, p.y, p.h);
      if (!this.vis(dx, dy, s.w, s.h)) continue;
      if (FLAT.has(p.t)) { this.img(s.c, dx, dy); continue; }
      const fy = (p.y + p.h) * TILE;
      if (!ALWAYS.has(p.t) && PROP_DEFS[p.t][2]) { const sh = shadowSpr(Math.min(120, p.w * 16 + 6)); this.img(sh.c, p.x * 16 - 1, fy - sh.h + 1); }
      const fade = s.h > 46 && !m.indoor && plx > dx + 2 && plx < dx + s.w - 2 && ply < fy - 4 && ply > dy + 8;
      this.push(fy, () => { if (fade) x.globalAlpha = 0.5; this.img(s.c, dx, dy); x.globalAlpha = 1; });
    }
    if (m.id === 'inn') this.inn(S, L, ui);
    if (m.id === 'homestead') { const s = spr(`rest.${S.exp}.${season}.${night ? 1 : 0}.${this.lang}`, () => restaurant({ exp: S.exp, season, night, lang: this.lang })); this.push(s.footY - 20, () => this.img(s.c, EXT.x, EXT.y)); }
    this.points(S, m, L);
    this.actors(S, m, al, plx, ply, ui);
    this.list.sort((a, b) => a.y - b.y || a.n - b.n);
    for (const d of this.list) d.fn();
    // 3 parçacıklar
    this.emitters(S, m, L, ui.frozen ? 0 : dt); if (!ui.frozen) this.fx.tick(dt);
    for (const q of this.fx.p) if (q.on && q.map === m.id) { const s = fxSpr(q.fx, this.fx.frame(q)); this.img(s.c, q.x - s.w / 2, q.y - s.h / 2); }
    if (!m.indoor) this.weather(S, L);
    this.lighting(S, m, L);
    this.overlay(S, m, al, ui, plx, ply);
  }
  garden(S) {
    for (let i = 0; i < S.garden.size; i++) {
      const c = S.garden.cells[i], [gx, gy] = gardenCell(i); if (!this.vis(gx * 16, gy * 16 - 12, 16, 28)) continue;
      if (c.s) this.img(spr(`soil${c.w || (S.weather === 'rain' && c.c) ? 1 : 0}.${i % 3}`, () => soilTile(!!(c.w || (S.weather === 'rain' && c.c)), i % 3)).c, gx * 16, gy * 16);
      if (c.c) { const st = cropStage(c), s = spr(`crop.${c.c}.${st}`, () => cropSprite(c.c, st)); this.push(gy * 16 + 13, () => this.img(s.c, gx * 16, gy * 16 - 7)); }
    }
  }
  points(S, m, L) {
    for (const p of m.points) {
      if (p.t === 'fish') { if (!this.vis(p.x * 16 - 8, p.y * 16 - 8, 32, 32)) continue; const left = 3 - (S.fishing.counts[p.id] || 0), cast = S.fishing.cast && S.fishing.cast.id === p.id; if (S.rank >= 3 && (left > 0 || cast)) { const s = fxSpr('ripple', Math.floor(this.time * 4) & 3); this.img(s.c, p.x * 16 + 2, p.y * 16 + 3); if (cast) { const b = fxSpr('bobber', Math.floor(this.time * (S.fishing.cast.phase === 'bite' ? 10 : 2)) & 3); this.push(p.y * 16 + 8, () => this.img(b.c, p.x * 16 + 2, p.y * 16 + (S.fishing.cast && S.fishing.cast.phase === 'bite' ? 4 : 1))); } } continue; }
      let s;
      if (p.t === 'tree') { const t = S.trees[p.id], ready = treeReady(S, p.id), kind = ready ? p.sp : S.day - t.cut >= 2 ? 'sapling' : 'stump'; s = spr(`p.${kind}.1.${L.season}`, () => propSprite(kind, { season: L.season, v: 1 })); } else if (p.t === 'branch') { const e = S.branchDay === S.day; s = spr(`p.branch.${e}.${L.season}`, () => propSprite('branch_pile', { season: L.season, empty: e })); } else { const e = !gatherReady(S, p.id); s = spr(`p.${p.item}_spot.${e}.${L.season}`, () => propSprite(p.item + '_spot', { season: L.season, empty: e })); }
      const [dx, dy] = this.anchored(s, p.x, p.y, 1); if (!this.vis(dx, dy, s.w, s.h)) continue;
      const shake = p.t === 'tree' && S.player.act && S.player.act.kind === 'chop' && S.player.act.data.id === p.id && S.player.act.left < 4 && !this.reduced ? 1 : 0;
      const sh = shadowSpr(22); this.img(sh.c, p.x * 16 - 3, p.y * 16 + 16 - sh.h + 1); this.push((p.y + 1) * 16, () => this.img(s.c, dx + shake, dy));
    }
  }
  inn(S, L, ui) {
    const seats = allSeats(S), byChair = new Map(seats.map((s) => [s.uid, s]));
    const f4 = Math.floor(this.time * 7) & 3, flicker = this.reduced ? 0 : f4;
    const drawF = (f, z, rug) => {
      if (ui.place && ui.place.uid === f.uid) return;
      const d = furnDef(f.fid); if ((d.mount === 'rug') !== !!rug) return;
      const st = STATIONS[f.fid] ? (f.job ? (f.job.done ? 2 : 1) : 0) : f.fid === 'hearth' ? (S.hearthOn ? 1 : 3) : 0, fr = st === 1 ? flicker : 0;
      let rot = f.rot; if (f.fid === 'chair') { const s = byChair.get(f.uid); if (s) rot = { d: 0, l: 1, u: 2, r: 3 }[s.dir]; }
      const s = f.fid === 'pot' ? spr(`pot.${st}.${fr}`, () => INDOOR_ART.pot({ st, f: fr })) : spr(`f.${f.fid}.${rot}.${st}.${fr}`, () => furnSprite(f.fid, rot, st, fr));
      const [, h] = furnSize(f); let [dx, dy] = this.anchored(s, f.x, f.y, h), y = (f.y + h) * TILE;
      if (d.mount === 'rug' || d.mount === 'wall') { this.img(s.c, dx, dy); return; }
      if (d.mount === 'surface') { const t = S.furn.find((q) => q !== f && FURNITURE[q.fid] && FURNITURE[q.fid].kind === 'table' && f.x >= q.x && f.y >= q.y && f.x < q.x + furnSize(q)[0] && f.y < q.y + furnSize(q)[1]); const base = t ? this.plateY(t, f.y - t.y) + 6 : 170; dy = base - s.ay; y = t ? (t.y + furnSize(t)[1]) * TILE + 0.6 : 12 * TILE + 0.6; } else if (d.kind === 'seat') { const se = byChair.get(f.uid); y = f.fid === 'chair' && se && se.dir === 'u' ? (f.y + 1) * TILE + 1 : f.y * TILE + 3; } else { const sh = shadowSpr(Math.min(120, d.w * 16 + 4)); this.img(sh.c, dx - 1, y - sh.h + 1); }
      this.push(y, () => this.img(s.c, dx, dy));
    };
    for (const f of S.furn) drawF(f, 0, true);
    for (const f of S.furn) drawF(f, 0, false);
    // Bar üstü: gerçek yuvalar
    S.bar.slots.forEach((b, i) => { if (b.total < 1 && !b.credits) return; const s = spr('barb.' + b.recipeId, () => batchSprite(b.recipeId)), two = S.bar.level > 0; const cxp = 14 * 16 + 8 + (i % 4) * 16, cyp = two ? (i < 4 ? 159 : 168) : 165; this.push(12 * 16 + 0.2 + i * 0.01, () => this.img(s.c, cxp - 10, cyp - 10)); });
    // Tabaklar
    for (const c of S.customers) if (c.sitting && c.order) {
      const s = byChair.get(c.seat); if (!s) continue; const t = S.furn.find((q) => q.uid === s.table); if (!t) continue; const [, th] = furnSize(t);
      const served = c.order.lines.filter((l) => l.status === 'SERVED'); if (!served.length || c.state === 'EXITING') continue;
      const px = s.plate[0] * 16 + (s.dir === 'r' ? 4 : s.dir === 'l' ? 12 : 8), py = this.plateY(t, s.plate[1] - t.y) + (s.dir === 'd' ? -2 : s.dir === 'u' ? 2 : 0), q = c.state === 'EATING' ? c.eat / Math.max(1, c.eatMax) : c.state === 'WAIT_FOOD' ? 1 : 0, fill = q > 0.55 ? 2 : q > 0.08 ? 1 : 0;
      served.forEach((l, i) => { const sp = spr(`pl.${l.recipeId}.${fill}`, () => plateSprite(l.recipeId, fill)); const ox = i ? (s.dir === 'l' ? -9 : 9) : 0, oy = i ? -3 : 0; this.push((t.y + th) * TILE + 0.5 + i * 0.01, () => this.img(sp.c, px + ox - 6, py + oy - 7)); });
    }
  }
  actors(S, m, al, plx, ply, ui) {
    const sh = shadowSpr(16);
    const person = (id, kind, v, a, anim, o) => { const [X, Y] = this.at(id, a, al); if (!this.vis(X - 16, Y - 40, 32, 44)) return; if (!o.sit) this.img(sh.c, X - 8, Y - 3); this.push(o.sit ? Math.floor(a.y / 16) * 16 + 14 : Y, () => this.charAnim(kind, v, a, X, Y + (o.dy || 0), anim, o)); };
    for (const c of S.customers) {
      if (c.map !== m.id) continue; const ph = (parseInt(c.id.slice(1), 10) || 0) * 0.37, kind = c.regular || c.profile;
      const anim = c.sitting ? (c.state === 'EATING' ? 'eat' : 'sit') : c.moving ? 'walk' : 'idle';
      person(c.id, kind, c.regular ? 0 : c.v, c, anim, { sit: c.sitting, phase: ph, dy: c.sitting ? -1 : 0, moving: c.moving });
    }
    for (const w of Object.values(S.staff)) if (w && w.map === m.id) { const h = this.held(w); person(w.id, w.id, 0, w, h ? 'carry' : w.act && ANIMS[w.act] ? w.act : w.moving ? 'walk' : 'idle', { held: h, moving: w.moving, phase: w.id.length }); }
    for (const a of m.ambient) {
      const len = Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]); let X = a.a[0], Y = a.a[1], dir = 'd', mv = false;
      if (a.sp && len) { const T = len / a.sp, W = 3.5, per = 2 * (T + W), t = ((S.tick + al) / 20 + a.v * 1.7) % per; let k; if (t < T) { k = t / T; mv = true; } else if (t < T + W) k = 1; else if (t < 2 * T + W) { k = 1 - (t - T - W) / T; mv = true; } else k = 0; X += (a.b[0] - a.a[0]) * k; Y += (a.b[1] - a.a[1]) * k; const s = t < T + W ? 1 : -1, dx = (a.b[0] - a.a[0]) * s, dy = (a.b[1] - a.a[1]) * s; dir = !mv ? 'd' : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'; }
      const o = { x: X * 16 + 8, y: Y * 16 + 11, dir, map: m.id }; person('amb' + a.id, a.look, a.v, o, mv ? 'walk' : 'idle', { phase: a.v, moving: mv });
    }
    for (const a of ui.extras || []) person(a.id, a.look, a.v || 0, { x: a.x, y: a.y, dir: a.dir, map: m.id }, a.anim || 'walk', { phase: a.ph || 0, moving: true, held: a.held ? this.held(a.held) : null });
    if (ui.hidePlayer || S.player.map !== m.id) return;
    const P = S.player, h = this.held(P); let anim = P.moving ? 'walk' : 'idle', fr;
    if (P.act) { anim = { harvest: 'plant', gather: 'plant' }[P.act.kind] || P.act.kind; fr = Math.min(ANIMS[anim] - 1, Math.floor((1 - P.act.left / P.act.total) * ANIMS[anim])); } else if (S.fishing.cast) anim = 'fish'; else if (h) anim = 'carry'; else if (ui.gesture > this.time) anim = ui.gestureKind || 'use';
    this.img(sh.c, plx - 8, ply - 3); this.push(ply + 0.1, () => this.charAnim('player', 0, P, plx, ply, anim, { held: h, moving: P.moving, frame: fr }));
  }
  emitters(S, m, L, dt) {
    this.emit += dt; if (this.emit < 0.16 || !dt) return; this.emit = 0; const F = this.fx, r = fxRnd;
    if (m.id === 'inn') {
      for (const f of S.furn) { if (!f.job) continue; const [w, h] = furnSize(f), X = f.x * 16 + w * 8, Y = (f.y + h) * 16 - 36; if (f.job.done ? r() < 0.2 : r() < 0.5) F.add('steam', 'inn', X + (r() - 0.5) * 10, Y, { vy: -9, vx: (r() - 0.5) * 4, life: 1.1 }); if (!f.job.done && f.fid !== 'prep' && r() < 0.12) F.add('sparkle', 'inn', X + (r() - 0.5) * 14, Y + 18, { vy: -6, life: 0.4 }); }
      S.bar.slots.forEach((b, i) => { if (b.total > 0 && r() < 0.05) F.add('steam', 'inn', 14 * 16 + 8 + (i % 4) * 16, 152, { vy: -7, life: 0.9 }); });
      for (const c of S.customers) if (c.state === 'EATING' && r() < 0.05) F.add('crumb', 'inn', c.x, c.y - 14, { life: 0.4, vy: 6 });
    } else {
      if (m.id === 'homestead' && (S.furn.some((f) => f.job) ? r() < 0.55 : r() < 0.12)) F.add('smoke', 'homestead', 419, 44, { vx: 5, vy: -10, life: 2.2 });
      if (this.quality !== 'low') { const X = this.cx + r() * this.vw, Y = this.cy + r() * this.vh; if (L.season === 'autumn' && r() < 0.35) F.add('leaf', m.id, X, this.cy - 4, { vx: 10 + r() * 8, vy: 20 + r() * 10, life: 7, loop: 5 }); if (L.season === 'spring' && r() < 0.3) F.add('petal', m.id, X, this.cy - 4, { vx: 8 + r() * 6, vy: 14 + r() * 8, life: 9, loop: 4 }); if (L.season === 'summer' && L.night && r() < 0.4) F.add('firefly', m.id, X, Y, { vx: (r() - 0.5) * 8, vy: (r() - 0.5) * 6, life: 3.5, loop: 3 }); if (S.weather === 'rain' && r() < 0.9) for (let k = 0; k < 3; k++) F.add('ripple', m.id, this.cx + r() * this.vw, this.cy + r() * this.vh, { life: 0.45 }); }
    }
  }
  weather(S, L) {
    const x = this.ctx, z = this.zoom, W = this.vw, H = this.vh, n = this.quality === 'low' ? 45 : 120, T = this.time, w = S.weather;
    if (w === 'rain') { const s = fxSpr('rain', 0).c; for (let i = 0; i < n; i++) { const X = (((hash01('rx', i) * (W + 60) - T * 46 - this.cx) % (W + 60)) + W + 60) % (W + 60) - 20, Y = (((hash01('ry', i) * (H + 30) + T * (260 + (i % 5) * 26) - this.cy) % (H + 30)) + H + 30) % (H + 30) - 14; x.drawImage(s, Math.round(X * z), Math.round(Y * z), 12 * z, 12 * z); } } else if (w === 'snow') { for (let i = 0; i < n; i++) { const X = (((hash01('sx', i) * (W + 40) + Math.sin(T * 0.8 + i) * 12 + T * 6 - this.cx) % (W + 40)) + W + 40) % (W + 40) - 14, Y = (((hash01('sy', i) * (H + 20) + T * (20 + (i % 6) * 6) - this.cy) % (H + 20)) + H + 20) % (H + 20) - 10; x.drawImage(fxSpr('snow', i & 1).c, Math.round(X * z), Math.round(Y * z), 12 * z, 12 * z); } } else if (w === 'fog') {
      if (!this.fog) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'); for (let i = 0; i < 26; i++) { const X = hash01('fx', i) * 256, Y = 14 + hash01('fy', i) * 100, R = 26 + hash01('fr', i) * 34; for (const o of [-256, 0, 256]) { const g = q.createRadialGradient(X + o, Y, 2, X + o, Y, R); g.addColorStop(0, 'rgba(236,240,238,.32)'); g.addColorStop(1, 'rgba(236,240,238,0)'); q.fillStyle = g; q.fillRect(0, 0, 256, 128); } } this.fog = c; }
      x.imageSmoothingEnabled = true; x.fillStyle = 'rgba(228,234,232,.10)'; x.fillRect(0, 0, this.cv.width, this.cv.height);
      x.globalAlpha = 0.5; for (let k = 0; k < 2; k++) { const w2 = 512, h2 = 256, off = -((((T * (6 + k * 5) + this.cx * (1 + k * 0.2)) % w2) + w2) % w2), oy = -((((this.cy + k * 90) % h2) + h2) % h2); for (let Y = oy; Y < H; Y += h2) for (let X = off; X < W; X += w2) x.drawImage(this.fog, X * z, Y * z, w2 * z, h2 * z); }
      x.globalAlpha = 1; x.imageSmoothingEnabled = false;
    }
  }
  lights(S, m, L, add) {
    if (m.id === 'inn') {
      for (const f of S.furn) { const [w, h] = furnSize(f), X = f.x * 16 + w * 8, Y = (f.y + h) * 16; if (f.job && !f.job.done && f.fid !== 'prep') add(X, Y - 14, 42, 0.8); if (f.fid === 'hearth' && S.hearthOn) add(X, Y - 10, 92, 1); else if (f.fid === 'lamp') add(X, Y - 26, 64, 0.9); else if (f.fid === 'candle') add(X, Y - 20, 40, 0.8); else if (f.fid === 'lantern') add(X, Y - 12, 52, 0.85); else if (f.fid === 'golden_lantern') add(X, Y - 16, 74, 1); }
      add(14 * 16, 172, 62, 0.75); add(18 * 16, 172, 62, 0.75); add(27.5 * 16, 92, 44, 0.8); add(11 * 16, 104, 50, 0.6); add(16 * 16, 19 * 16, 74, 0.55);
      if (S.exp >= 1) add(4.5 * 16, 15 * 16, 74, 0.7); if (S.exp >= 2) { add(27.5 * 16, 16 * 16, 74, 0.7); add(4 * 16, 7 * 16, 60, 0.6); } if (S.exp >= 3) for (const a of [11, 16, 21]) add(a * 16, 25 * 16, 62, 0.7); if (S.exp >= 4) { add(35.5 * 16, 10 * 16, 90, 0.75); add(35.5 * 16, 17 * 16, 80, 0.7); for (const a of [27, 32, 37]) add(a * 16, 25 * 16, 62, 0.7); }
    } else {
      for (const p of m.props) { const l = LAMP[p.t]; if (l) add(p.x * 16 + (l[0] || 8), (p.y + p.h) * 16 + l[1], l[2], 0.95); }
      if (m.id === 'homestead') { const fy = (S.exp >= 3 ? 17 : 14) * 16; add(22 * 16, fy - 26, 70, 1); add(17 * 16, 14 * 16 - 34, 40, 0.8); add(27 * 16, 14 * 16 - 34, 40, 0.8); if (S.exp >= 1) add(11 * 16, 14 * 16 - 26, 44, 0.8); if (S.exp >= 2) add(32 * 16, 14 * 16 - 26, 44, 0.8); if (S.exp >= 4) add(38 * 16, 14 * 16 - 30, 56, 0.8); }
    }
  }
  lighting(S, m, L) {
    const a = ambientAt(L.min, L.season, S.weather, m.indoor), lum = (a[0] + a[1] + a[2]) / 3; if (lum > 252) return;
    const x = this.ctx, l = this.lctx, w = this.light.width, h = this.light.height;
    l.globalCompositeOperation = 'source-over'; l.fillStyle = `rgb(${a.map((v) => Math.round(v)).join(',')})`; l.fillRect(0, 0, w, h);
    const dark = clamp((235 - lum) / 90, 0, 1);
    if (dark > 0.02) { l.globalCompositeOperation = 'lighter'; const fl = this.reduced ? 1 : 1 + Math.sin(this.time * 7) * 0.02; this.lights(S, m, L, (X, Y, R, k) => { if (!this.vis(X - R, Y - R, R * 2, R * 2)) return; l.globalAlpha = clamp(k * dark, 0, 1); const r = (R * 1.35 * fl) / 4; l.drawImage(this.glow, (X - this.cx) / 4 - r, (Y - this.cy) / 4 - r, r * 2, r * 2); }); l.globalAlpha = 1; }
    x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.drawImage(this.light, 0, 0, w * 4 * this.zoom, h * 4 * this.zoom);
    x.globalCompositeOperation = 'source-over';
    if (dark > 0.3 && this.quality !== 'low') { x.globalCompositeOperation = 'lighter'; this.lights(S, m, L, (X, Y, R, k) => { const q = R * 0.5; if (!this.vis(X - q, Y - q, q * 2, q * 2)) return; x.globalAlpha = 0.14 * k * dark; x.drawImage(this.glow, (X - this.cx - q) * this.zoom, (Y - this.cy - q) * this.zoom, q * 2 * this.zoom, q * 2 * this.zoom); }); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    x.imageSmoothingEnabled = false;
  }
  cell(cx, cy, color, w = 1, h = 1) { const x = this.ctx, z = this.zoom; x.fillStyle = color; x.fillRect(Math.round((cx * 16 - this.cx) * z), Math.round((cy * 16 - this.cy) * z), w * 16 * z, h * 16 * z); }
  bracket(r, color) { const x = this.ctx, z = this.zoom, X = Math.round((r[0] - 2 - this.cx) * z), Y = Math.round((r[1] - 2 - this.cy) * z), W = (r[2] + 4) * z, H = (r[3] + 4) * z, l = 5 * z, t = Math.max(1, z); for (const [c, o] of [['rgba(43,32,40,.75)', t], [color, 0]]) { x.fillStyle = c; for (const [a, b, sx, sy] of [[X, Y, 1, 1], [X + W, Y, -1, 1], [X, Y + H, 1, -1], [X + W, Y + H, -1, -1]]) { const p = (dx, dy, w, h) => x.fillRect(a + (sx > 0 ? dx : -dx - w) + o * 0, b + (sy > 0 ? dy : -dy - h) + (o ? t : 0), w, h); p(0, 0, l, t); p(0, 0, t, l); } } }
  bubbleSpr(key, gen, tone) { return spr('bub.' + key + (tone || ''), () => bubble(gen(), tone)); }
  overlay(S, m, al, ui, plx, ply) {
    const bob = this.reduced ? 0 : Math.round(Math.sin(this.time * 3) * 1);
    if (ui.place && m.id === 'inn') this.placing(S, ui.place);
    if (ui.seatPick && m.id === 'inn') for (const s of allSeats(S)) { const free = s.active && !seatOwner(S, s.uid); this.cell(s.x, s.y, free ? 'rgba(120,190,90,.45)' : 'rgba(190,80,70,.4)'); const i = spr('mk' + free, () => { const p = new Px(26, 26); p.draw(icon(free ? 'check' : 'lock'), 1, 1); return p; }); this.img(i.c, s.x * 16 - 5, s.y * 16 - 20 + (free ? bob : 0)); if (free && s.uid === ui.seatPick) this.bracket([s.x * 16, s.y * 16, 16, 16], '#fff3c4'); }
    for (const c of S.customers) {
      if (c.map !== m.id) continue; const [X, Y] = this.at(c.id, c, al); let b = null;
      if (c.state === 'WAIT_ENTRANCE') b = this.bubbleSpr('seat', () => icon('chair'));
      else if (c.state === 'WAIT_MENU') b = this.bubbleSpr('menu', () => icon('menu'), '#e0a24f');
      else if (c.state === 'WAIT_FOOD' || c.state === 'ORDER_RESERVED') { const l = c.order.lines.filter((q) => q.status === 'RESERVED' || q.status === 'TRAY'); if (l.length) { const q = l[Math.floor(this.time / 1.6) % l.length], late = S.tick - c.order.at > 90 * 20; b = this.bubbleSpr('d.' + q.recipeId, () => dishIcon(q.recipeId), q.status === 'TRAY' ? '#86a95c' : late ? '#d98a5a' : null); } } else if (c.state === 'BILL_READY') b = this.bubbleSpr('pay', () => icon('pay'), '#ecc452');
      else if (c.state === 'PAID' && c.sat >= 60) b = this.bubbleSpr('hearts', () => icon('hearts'));
      if (b && this.vis(X - 12, Y - 66, 24, 30)) this.img(b.c, X - 12, Y - 65 + (c.sitting ? 4 : 0) + bob);
    }
    if (m.id === 'inn') { for (const f of S.furn) if (f.job) { const [w, h] = furnSize(f), X = f.x * 16 + w * 8, Y = (f.y + h) * 16 - (f.fid === 'prep' ? 44 : 62); if (f.job.done) { const b = this.bubbleSpr('d.' + f.job.recipeId, () => dishIcon(f.job.recipeId), '#86a95c'); this.img(b.c, X - 12, Y - 8 + bob); } else this.bar(X - 12, Y + 6, 24, 1 - f.job.left / f.job.total); } this.barCounts(S); if (S.craft) { const w = S.furn.find((q) => q.fid === 'workbench'); if (w) this.bar(w.x * 16 + 4, w.y * 16 - 18, 24, 1 - S.craft.left / S.craft.total); } }
    if (S.player.act && S.player.map === m.id) this.bar(plx - 10, ply - 44, 20, 1 - S.player.act.left / S.player.act.total);
    if (S.fishing.cast && S.fishing.cast.phase === 'bite' && S.player.map === m.id) { const b = this.bubbleSpr('bite', () => icon('warn'), '#ecc452'); this.img(b.c, plx - 12, ply - 68 + bob); }
    if (ui.target && ui.target.rect) { this.bracket(ui.target.rect, '#ffe7a8'); }
    if (ui.guide && ui.guide.rect) { const r = ui.guide.rect, s = fxSpr('arrow', this.reduced ? 0 : Math.floor(this.time * 5) & 3), k = 2; const X = r[0] + r[2] / 2 - 14, Y = r[1] - (ui.guide.lift || 26) - 14; this.img(s.c, X, Y, s.w * k, s.h * k); this.edge(r); }
    // uçan etiketler
    const x = this.ctx, z = this.zoom; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${Math.round(14 * this.dpr)}px system-ui, "Segoe UI", sans-serif`; x.lineJoin = 'round';
    for (const q of this.fx.t) if (q.on && q.map === m.id) { const X = (q.x - this.cx) * z, Y = (q.y0 + q.dy - 14 * Math.min(1, q.life * 2) - this.cy) * z; x.globalAlpha = q.life > 1.1 ? (1.5 - q.life) / 0.4 : 1; if (q.icon) { const s = spr('ic.' + q.icon, () => icon(q.icon)), tw = x.measureText(q.text).width; x.drawImage(s.c, Math.round(X - tw / 2 - 22 * this.dpr), Math.round(Y - 11 * this.dpr), 22 * this.dpr, 22 * this.dpr); } x.lineWidth = 4 * this.dpr; x.strokeStyle = 'rgba(43,32,40,.9)'; x.strokeText(q.text, X, Y); x.fillStyle = q.tone; x.fillText(q.text, X, Y); }
    x.globalAlpha = 1;
  }
  edge(r) { // hedef görüş dışındaysa kenarda yön oku
    const X = r[0] + r[2] / 2, Y = r[1] + r[3] / 2; if (X > this.cx + 8 && X < this.cx + this.vw - 8 && Y > this.cy + 8 && Y < this.cy + this.vh - 8) return;
    const x = this.ctx, z = this.zoom, mx = clamp(X - this.cx, 26, this.vw - 26), my = clamp(Y - this.cy, 40, this.vh - 30), a = Math.atan2(Y - this.cy - my, X - this.cx - mx), s = fxSpr('arrow', 0); x.save(); x.translate(mx * z, my * z); x.rotate(a - Math.PI / 2); x.drawImage(s.c, -14 * z, -14 * z, 28 * z, 28 * z); x.restore();
  }
  bar(wx, wy, w, k) { const x = this.ctx, z = this.zoom, X = Math.round((wx - this.cx) * z), Y = Math.round((wy - this.cy) * z); x.fillStyle = '#2b2028'; x.fillRect(X, Y, w * z, 5 * z); x.fillStyle = '#6b5548'; x.fillRect(X + z, Y + z, (w - 2) * z, 3 * z); x.fillStyle = '#f0b64e'; x.fillRect(X + z, Y + z, Math.round((w - 2) * z * clamp(k, 0, 1)), 3 * z); }
  barCounts(S) {
    const x = this.ctx, z = this.zoom, d = this.dpr; x.font = `700 ${Math.round(12 * d)}px system-ui, "Segoe UI", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const two = S.bar.level > 0;
    S.bar.slots.forEach((b, i) => { if (b.total < 1) return; const X = Math.round((14 * 16 + 8 + (i % 4) * 16 - this.cx) * z), Y = Math.round(((two ? (i < 4 ? 178 : 187) : 180) - this.cy) * z), t = String(slotFree(b)), w = x.measureText(t).width + 6 * d; x.fillStyle = b.open ? 'rgba(43,32,40,.86)' : 'rgba(140,60,50,.9)'; x.fillRect(Math.round(X - w / 2), Y - 8 * d, Math.round(w), 16 * d); x.fillStyle = slotFree(b) ? '#ffe9b8' : '#f0a08a'; x.fillText(t, X, Y + d * 0.5); });
  }
  placing(S, g) {
    const m = this.map, d = furnDef(g.fid), W = this.info(m);
    const x0 = Math.floor(W.x0 / 16), x1 = Math.ceil(W.x1 / 16), y0 = Math.floor(W.y0 / 16), y1 = Math.ceil(W.y1 / 16);
    if (d.mount === 'surface') for (const s of surfaceSpots(S)) this.cell(s.x, s.y, 'rgba(236,196,82,.25)');
    else for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = (m.ground[y] || '')[x]; if (d.mount === 'wall' ? c === 'F' : 'ftcv'.includes(c || '#')) if ((x + y) & 1) this.cell(x, y, 'rgba(255,240,200,.09)'); }
    const [w, h] = furnSize(g), ok = !g.err; this.cell(g.x, g.y, ok ? 'rgba(120,190,90,.5)' : 'rgba(200,70,60,.5)', w, h);
    if (d.kind === 'table') { const anchors = g.rot % 2 && FURNITURE[g.fid].seatAnchorsR ? FURNITURE[g.fid].seatAnchorsR : FURNITURE[g.fid].seatAnchors; for (const [a, b] of anchors) this.cell(g.x + a, g.y + b, 'rgba(126,168,200,.4)'); }
    const s = spr(`f.${g.fid}.${g.rot}.0.0`, () => furnSprite(g.fid, g.rot, 0, 0)), x = this.ctx; let [dx, dy] = this.anchored(s, g.x, g.y, h); if (d.mount === 'surface') dy -= 12; x.globalAlpha = 0.85; this.img(s.c, dx, dy); x.globalAlpha = 1; this.bracket([g.x * 16, g.y * 16, w * 16, h * 16], ok ? '#c8f0a0' : '#ffb0a0');
  }
}
export { withA };
