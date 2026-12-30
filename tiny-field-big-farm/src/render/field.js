import { cpuContext, light, maxDensity, screenContext } from '../platform/device.js';
import { PLOTS } from '../data/plots.js';
import { growthStage } from '../data/crops.js';
import { footprint } from '../core/harvest.js';
import { growSeconds } from '../core/growth.js';
import { isReady, TICK_SECONDS } from '../core/state.js';
import { AssetCache, blit, makeCanvas } from './assetCache.js';
import { CHIMNEY, MILL_HUB, MILL_POS, paintMillSails } from './buildings.js';
import { Camera, FARM_POS, fitView } from './camera.js';
import { CROP_VARIANTS } from './crops.js';
import { clamp, easeBack, ell, line, rad, rr, TAU } from './draw.js';
import { Effects, groundOf } from './effects.js';
import { cellRect } from './gridGeometry.js';
import { paintScenery } from './scenery.js';
import { WorkerActors } from './workerActors.js';

const TOOL_SCALE = [0.85, 0.9, 0.95, 1.05, 1.1, 1.2, 1.45];
const LAYER_MARGIN = 0.12;

/** Draws the farm. Reads state, never writes it. */
export class FieldView {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = screenContext(canvas, { alpha: false });
    this.cache = new AssetCache(); this.camera = new Camera(); this.fx = new Effects(); this.workers = new WorkerActors();
    this.layer = null; this.oldLayer = null; this.fade = 0; this.reduced = false;
    this.pops = new Map(); this.ripeAt = new Map(); this.swing = 0; this.spin = 0; this.time = 0; this.basket = { x: 60, y: 50 };
    this.cloud = makeCanvas(256, 128); const c = cpuContext(this.cloud); c.scale(1, 0.5); c.fillStyle = rad(c, 128, 128, 126, 'rgba(30,50,35,.2)', 'rgba(30,50,35,.12)', 'rgba(30,50,35,0)'); c.fillRect(0, 0, 256, 256);
  }
  layout(w, h, rect, dpr, open, now, glide) {
    this.w = w; this.h = h; this.dpr = Math.min(maxDensity, dpr || 1);
    const pw = Math.round(w * this.dpr), ph = Math.round(h * this.dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) { this.canvas.width = pw; this.canvas.height = ph; }
    const view = fitView(open, rect);
    if (glide && !this.reduced) this.camera.glide(view, now, 1100); else this.camera.jump(view);
    this.cache.setDensity(view.scale * this.dpr);
    const key = [w, h, this.dpr, open, view.scale.toFixed(4), view.ox.toFixed(1), view.oy.toFixed(1)].join(); if (key === this.layerKey) return; // the ground is expensive: draw it once per view
    this.layerKey = key; if (glide && !light) { this.oldLayer = this.layer; this.fade = 1; } else this.oldLayer = null;
    this.layer = null; this.layer = this.#renderLayer(view, open);
  }
  #renderLayer(view, open) {
    const mx = this.w * LAYER_MARGIN, my = this.h * LAYER_MARGIN, d = this.dpr;
    const cv = makeCanvas((this.w + mx * 2) * d, (this.h + my * 2) * d), c = cpuContext(cv, { alpha: false });
    const x0 = (-mx - view.ox) / view.scale, y0 = (-my - view.oy) / view.scale, w = (this.w + mx * 2) / view.scale, h = (this.h + my * 2) / view.scale;
    c.scale(d * view.scale, d * view.scale); c.translate(-x0, -y0); paintScenery(c, open, { x0, y0, x1: x0 + w, y1: y0 + h });
    return { cv, x0, y0, w, h };
  }
  popPlot(plot) { if (this.reduced) return; for (const cell of PLOTS[plot] ? Array(PLOTS[plot].cells).keys() : []) this.pops.set(`${plot}:${cell}`, -0.25 - (cell % PLOTS[plot].cols) * 0.05 - Math.floor(cell / PLOTS[plot].cols) * 0.05); }
  onRipe(cells) { let n = 0; for (const { plot, cell } of cells) { this.ripeAt.set(`${plot}:${cell}`, 0); if (n++ < 6) this.fx.sparkle(plot, cell); } }

  /** pointer: {x,y (world), inside, held, center} ; demo: show the first-harvest gesture */
  draw(state, { dt, now, alpha, pointer, focusCell, demo, format }) {
    const { ctx: c, camera: cam, dpr } = this; this.time += dt;
    cam.update(now);
    this.workers.sync(state); this.workers.plan(state);
    if (dt > 0) { this.workers.update(dt); this.fx.update(dt); for (const m of [this.pops, this.ripeAt]) for (const [k, v] of m) { if (v + dt > 0.4) m.delete(k); else m.set(k, v + dt); } }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#86ad5c'; c.fillRect(0, 0, this.w, this.h);
    const world = () => c.setTransform(dpr * cam.scale, 0, 0, dpr * cam.scale, dpr * cam.ox, dpr * cam.oy);
    world();
    const L = this.layer; c.drawImage(L.cv, L.x0, L.y0, L.w, L.h);
    if (this.oldLayer && this.fade > 0) { this.fade -= dt * 1.6; if (this.fade <= 0) this.oldLayer = null; else { const O = this.oldLayer; c.globalAlpha = clamp(this.fade, 0, 1); c.drawImage(O.cv, O.x0, O.y0, O.w, O.h); c.globalAlpha = 1; } }
    if (state.unlockedPlotCount >= 6) { c.save(); c.translate(FARM_POS.x + MILL_POS.x + MILL_HUB.x, FARM_POS.y + MILL_POS.y + MILL_HUB.y); paintMillSails(c, this.reduced ? 0.4 : this.time * 0.55); c.restore(); }
    if (!this.reduced) this.#smoke(c, state);

    const center = pointer.held || pointer.inside ? pointer.center : focusCell;
    const cells = center ? footprint(center.plot, center.col, center.row, state.ranks.tool) : [];
    if (cells.length) this.#highlightUnder(c, state, center.plot, cells, pointer.held);
    this.#plants(c, state, alpha);
    if (cells.length) this.#highlightOver(c, state, center, cells);
    this.fx.drawWorld(c, this.cache);
    if (!this.reduced && !light) this.#clouds(c);

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.fx.drawScreen(c, this.cache, this.basket, cam, format);
    if (demo) this.#demo(c, cam);
    if (pointer.inside || pointer.held) { world(); this.#tool(c, state, pointer, dt); }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  #plants(c, state, alpha) {
    const list = [];
    for (const w of this.workers.list) list.push({ y: w.y, w });
    for (let p = 0; p < state.unlockedPlotCount; p++) {
      const def = PLOTS[p], step = TICK_SECONDS / growSeconds(def.cropId, state.ranks.soil);
      for (const cell of state.plots[p].cells) { const g = groundOf(p, cell.id); list.push({ y: g.y, x: g.x, p, id: cell.id, v: isReady(cell) ? 1 : Math.min(0.9999, cell.progress + step * alpha), crop: def.cropId }); }
    }
    list.sort((a, b) => a.y - b.y);
    for (const o of list) {
      if (o.w) { this.#worker(c, o.w); continue; }
      const stage = growthStage(o.v), key = `${o.p}:${o.id}`, tree = o.crop === 'apple';
      let k = 1;
      if (stage < 3 && !tree) { const lo = [0, 0.25, 0.65][stage], hi = [0.25, 0.65, 1][stage]; k = 0.84 + 0.2 * ((o.v - lo) / (hi - lo)); }
      let sy = k; const ripe = this.ripeAt.get(key), pop = this.pops.get(key);
      if (ripe !== undefined && !this.reduced) { const b = Math.sin(clamp(ripe / 0.4, 0, 1) * Math.PI); sy = k * (1 + 0.14 * b); k *= 1 - 0.05 * b; }
      if (pop !== undefined) { if (pop <= 0) continue; const e = easeBack(clamp(pop / 0.4, 0.01, 1)); k *= e; sy *= e; }
      const variant = (o.id * 7 + o.p * 3 + (o.id >> 2)) % CROP_VARIANTS, flip = (o.id * 5 + o.p) % 2 ? -1 : 1;
      const sway = this.reduced || light ? 0 : Math.sin(this.time * 1.7 + o.x * 0.013 + o.y * 0.021) * (stage === 3 ? 0.05 : 0.03) * (tree ? 0.35 : 1);
      const s = this.cache.crop(o.crop, stage, variant);
      if (light && k === sy && k === 1 && flip === 1) { blit(c, s, o.x, o.y); continue; }
      c.save(); c.transform(k * flip, 0, -sway, sy, o.x, o.y); blit(c, s, 0, 0); c.restore();
    }
  }
  #worker(c, w) { const s = this.cache.worker(w.id, w.moving ? Math.floor(w.walk * 6) : 0, w.swing ? clamp(Math.round(w.swing * 6), 1, 5) : 0); c.save(); c.translate(w.x, w.y); c.scale(w.face, 1); blit(c, s, 0, 0, 1.12); c.restore(); }
  #highlightUnder(c, state, plot, cells, held) { for (const id of cells) { const r = cellRect(plot, id), ready = isReady(state.plots[plot].cells[id]); rr(c, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 11, ready ? (held ? 'rgba(255,236,150,.75)' : 'rgba(255,240,175,.5)') : 'rgba(255,255,255,.13)'); } }
  /** Outline = the union of exactly the tiles footprint() returns. */
  #highlightOver(c, state, center, cells) {
    const p = PLOTS[center.plot], set = new Set(cells), anyReady = cells.some((id) => isReady(state.plots[center.plot].cells[id]));
    c.beginPath();
    for (const id of cells) {
      const r = cellRect(center.plot, id), col = id % p.cols, x1 = r.x + r.w, y1 = r.y + r.h;
      if (!set.has(id - p.cols)) { c.moveTo(r.x, r.y); c.lineTo(x1, r.y); } if (!set.has(id + p.cols)) { c.moveTo(r.x, y1); c.lineTo(x1, y1); }
      if (col === 0 || !set.has(id - 1)) { c.moveTo(r.x, r.y); c.lineTo(r.x, y1); } if (col === p.cols - 1 || !set.has(id + 1)) { c.moveTo(x1, r.y); c.lineTo(x1, y1); }
    }
    c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = 'rgba(80,45,15,.45)'; c.stroke(); c.lineWidth = 3.2; c.strokeStyle = anyReady ? '#fff6c9' : 'rgba(255,255,255,.62)'; c.stroke();
    const id = center.row * p.cols + center.col, cell = state.plots[center.plot].cells[id];
    if (!isReady(cell)) { const g = groundOf(center.plot, id), y = g.y - 52; c.lineWidth = 5; c.strokeStyle = 'rgba(60,35,15,.5)'; c.beginPath(); c.arc(g.x, y, 9, 0, TAU); c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#ffe27a'; c.beginPath(); c.arc(g.x, y, 9, -TAU / 4, -TAU / 4 + TAU * cell.progress); c.stroke(); }
  }
  #tool(c, state, pointer, dt) {
    const rank = state.ranks.tool; this.swing = pointer.held ? this.swing + dt : 0; if (pointer.held) this.spin = (this.spin + dt * 26) % 8;
    const hand = rank < 3, a = hand && pointer.held && !this.reduced ? Math.sin(this.swing * 17) * 0.42 - 0.1 : 0;
    const k = TOOL_SCALE[rank] * clamp(1 / Math.sqrt(this.camera.scale), 0.85, 1.15);
    c.save(); c.globalAlpha = pointer.held ? 1 : pointer.center ? 0.92 : 0.6; c.translate(pointer.x, pointer.y + (hand ? 0 : 12)); c.rotate(a); blit(c, this.cache.tool(rank, hand || this.reduced ? 0 : Math.floor(this.spin)), 0, 0, k); c.restore();
  }
  #smoke(c, state) { const [x, y] = CHIMNEY[state.unlockedPlotCount - 1]; for (let i = 0; i < 4; i++) { const k = (this.time * 0.22 + i / 4) % 1; c.globalAlpha = 0.42 * (1 - k) * Math.min(1, k * 6); ell(c, FARM_POS.x + x + Math.sin(k * 5 + i) * 6 + k * 16, FARM_POS.y + y - k * 48, 5 + k * 10, 4 + k * 8, '#fffaf0'); } c.globalAlpha = 1; }
  #clouds(c) { for (let i = 0; i < 3; i++) { const w = 620 + i * 130, x = ((this.time * (9 + i * 3) + i * 1100) % 3400) - 1200, y = -260 + i * 330; c.drawImage(this.cloud, x, y, w, w * 0.45); } }
  /** Silent demonstration of the one gesture: a mouse with its left button down, dragged over a row. */
  #demo(c, cam) {
    const p = PLOTS[0], k = this.reduced ? 0.55 : (this.time * 0.42) % 1, e = clamp((k - 0.14) / 0.66, 0, 1), y = p.y + 1.6 * 56, a = cam.toScreen(p.x + 30, y), b = cam.toScreen(p.x + p.w - 30, y), x = a.x + (b.x - a.x) * e, s = clamp(cam.scale, 0.8, 1.4);
    c.save(); c.globalAlpha = k > 0.88 && !this.reduced ? (1 - k) / 0.12 : 1; c.setLineDash([3, 13]); line(c, [[a.x, a.y], [b.x, a.y]], 'rgba(255,255,255,.9)', 6); c.setLineDash([]); line(c, [[a.x, a.y], [x, a.y]], '#fff3b0', 6);
    c.translate(x, a.y); c.scale(s, s); ell(c, 0, 0, 24, 24, 'rgba(255,243,176,.4)'); c.translate(0, 8); rr(c, -17, -14, 36, 52, 18, 'rgba(50,30,10,.3)'); rr(c, -18, -16, 36, 52, 18, '#fffaf0', '#5b3a1c', 3); c.save(); c.beginPath(); c.roundRect(-16.5, -14.5, 33, 49, 16.5); c.clip(); c.fillStyle = k > 0.1 ? '#ef8a2c' : '#fffaf0'; c.fillRect(-18, -16, 18, 22); c.restore(); line(c, [[0, -15], [0, 6]], '#5b3a1c', 2.4); line(c, [[-17, 6], [17, 6]], '#5b3a1c', 2.4); c.restore();
  }
}
