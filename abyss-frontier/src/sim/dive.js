// The dive simulation. Pure state in / state out at a fixed 1/30 s step; nothing here reads a clock or draws.
import { TILE_M, ORES, OILS, SCRAP, BURST_SECONDS, mapOf, orePrice } from '../data/catalog.js';
import { generate, generateScrap, T, isOpen, isOre, isOil, START_X } from './mapgen.js';

export const DT = 1 / 30;
export const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
export const HAZARD_GRACE = 0.8;

/** Rebuilds the grid for a dive (new or restored) from its seed plus the saved changes. */
export function openRuntime(d) {
  const g = d.scrap ? generateScrap(d.mapId, d.seed) : generate(d.mapId, d.seed);
  for (const i of d.dug) { g.t[i] = T.DUG; g.hp[i] = 0; }
  for (const k in d.part) g.hp[k] = d.part[k];
  return { g, guide: null, guideKey: '' };
}
export const cargoCount = (d) => d.cargo.length;
export const cargoGross = (d) => d.cargo.reduce((s, c) => s + valueOf(d, c.o), 0);
export const valueOf = (d, ore) => (d.scrap ? Math.ceil(mapOf(d.mapId).fuel * SCRAP.perScrap) : orePrice(d.mapId, ore));
export const cellOf = (d) => (d.mv && d.mv.p >= 0.5 ? [d.x + d.mv.dx, d.y + d.mv.dy] : [d.x, d.y]);
export const posOf = (d) => (d.mv ? [d.x + d.mv.dx * d.mv.p, d.y + d.mv.dy * d.mv.p] : [d.x, d.y]);
export const depthOf = (d) => Math.max(0, posOf(d)[1] * TILE_M);

/** Every number the sim uses right now, including HP penalties, items and buffs. */
export function modifiers(d) {
  const r = d.hp / d.hpMax, turbo = d.turbo > 0;
  return {
    dps: d.dps * (r < 0.6 ? 0.9 : 1) * (1 + (d.prep.includes('sharp_tip') ? 0.15 : 0) + (d.buff ? 0.1 : 0)),
    speed: d.speed * (r < 0.4 ? 0.85 : 1) * (turbo ? 1.45 : 1),
    burn: d.burn * (r < 0.25 ? 1.2 : 1) * (turbo ? 1.25 : 1),
    dmg: d.prep.includes('coating') ? 0.8 : 1,
  };
}

export function gasRate(depthM) { return depthM < 150 ? 1.5 : depthM < 250 ? 3 : depthM < 350 ? 5 : 7; }
export function ringRate(sec) { return sec < 5 ? 4 : sec < 10 ? 7 : sec < 20 ? 12 : 18; }
/** Lava vent cycle: 5 s closed (last 1.2 s is the glow warning), 2 s open. */
export function ventState(z, time) { const c = (time + z.phase) % 7; return c < 3.8 ? { s: 'off', k: 0 } : c < 5 ? { s: 'warn', k: (c - 3.8) / 1.2 } : { s: 'on', k: (c - 5) / 2 }; }
/** Rare thermal pulse: every 16 s, announced 1.5 s ahead. */
export function pulseState(z, time) { const c = (time + z.phase) % 16; return c < 14.5 ? { s: 'off', k: 0 } : { s: 'warn', k: (c - 14.5) / 1.5 }; }

function hurt(d, amount, src, ev) {
  if (amount <= 0) return;
  d.hp = Math.max(0, d.hp - amount);
  if (src !== 'wear') { d.stats.hz[src] = (d.stats.hz[src] || 0) + amount; ev.push({ e: 'hurt', src, n: amount }); }
  d.stats.minHp = Math.min(d.stats.minHp, d.hp / d.hpMax);
}

export function zoneAt(g, x, y) { for (const z of g.zones) if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return z; return null; }

function hazards(d, g, mining, dmg, ev) {
  const [cx, cy] = cellOf(d), time = d.tick * DT, depth = cy * TILE_M;
  let here = null; d.warn = null;
  for (const z of g.zones) {
    const inz = cx >= z.x && cx < z.x + z.w && cy >= z.y && cy < z.y + z.h;
    let s = d.zt[z.id];
    if (!inz && !s) continue;
    if (!s) { s = d.zt[z.id] = { in: 0, out: 0, cd: 0, warn: 0, tx: 0, ty: 0 }; ev.push({ e: 'zone', type: z.type }); }
    if (inz) {
      here = z; s.out = 0;
      if (z.type === 'pressure') { s.in += DT; if (s.in > 1) hurt(d, 2 * DT * dmg, 'pressure', ev); else d.warn = { type: z.type, k: s.in }; }
      else if (z.type === 'crack') { s.in += DT; if (s.in > HAZARD_GRACE) hurt(d, (2 + (2 * cy) / g.bottom) * DT * dmg, 'crack', ev); else d.warn = { type: z.type, k: s.in / HAZARD_GRACE }; }
      else if (z.type === 'gas') { s.in += DT; if (s.in > HAZARD_GRACE) hurt(d, gasRate(depth) * (mining ? 1.25 : 1) * DT * dmg, 'gas', ev); else d.warn = { type: z.type, k: s.in / HAZARD_GRACE }; }
      else if (z.type === 'ring') { s.in += DT; if (s.in > HAZARD_GRACE) hurt(d, ringRate(s.in - HAZARD_GRACE) * DT * dmg, 'ring', ev); else d.warn = { type: z.type, k: s.in / HAZARD_GRACE }; }
      else if (z.type === 'vent') {
        const v = ventState(z, time);
        if (v.s === 'on') { hurt(d, (s.in < 1 ? 25 : s.in < 2 ? 40 : 70) * DT * dmg, 'vent', ev); s.in += DT; } else if (v.s === 'warn') d.warn = { type: z.type, k: v.k };
      } else if (z.type === 'pulse') {
        const v = pulseState(z, time), before = pulseState(z, (d.tick - 1) * DT); // same expression as `time`, so the edge is seen exactly once
        if (v.s === 'warn') d.warn = { type: z.type, k: v.k };
        else if (before.s === 'warn') { ev.push({ e: 'pulse', z: z.id }); hurt(d, 120 * dmg, 'pulse', ev); }
      } else if (z.type === 'quake' && s.cd <= 0 && s.warn <= 0) { s.warn = 1.2; s.tx = cx; s.ty = cy; ev.push({ e: 'crumble', x: cx, y: cy }); }
    } else { s.out += DT; if (s.out > (z.type === 'ring' ? 2 : 1.5)) { s.in = 0; if (z.type !== 'quake') delete d.zt[z.id]; } }
    if (z.type === 'quake') {
      if (s.cd > 0) s.cd -= DT;
      if (s.warn > 0) {
        s.warn -= DT; if (inz) d.warn = { type: 'quake', k: 1 - Math.max(0, s.warn) / 1.2 };
        if (s.warn <= 0) { s.cd = 6; ev.push({ e: 'rock', x: s.tx, y: s.ty }); if (Math.max(Math.abs(cx - s.tx), Math.abs(cy - s.ty)) <= 1) hurt(d, 14 * dmg, 'quake', ev); }
      }
      if (!inz && s.cd <= 0 && s.warn <= 0) delete d.zt[z.id];
    }
  }
  return here;
}

/** Hard-ore tip wear in HP/s: none for soft ore or above 10 m, 0.5-1.5 by hardness, down to 0.25 with an L10 tip. */
export function wearRate(d, oreId, y) {
  if (d.scrap || y * TILE_M <= 10) return 0;
  const k = mapOf(d.mapId).ores.indexOf(oreId); if (k < 3) return 0;
  const base = 0.5 + (k - 3) / 4; return Math.max(0.25, base + ((0.25 - base) * (d.lv.drill - 1)) / 9);
}

function breakTile(d, g, i, x, y, ev) {
  const code = g.t[i]; g.t[i] = T.DUG; g.hp[i] = 0; d.dug.push(i); delete d.part[i];
  ev.push({ e: 'break', x, y, code });
  if (isOre(code) || code === T.SCRAP) {
    const o = code === T.SCRAP ? 'scrap' : ORES[code - T.ORE].id;
    d.cargo.push({ o, i, l: d.hp / d.hpMax <= 0.2 ? 1 : 0 }); d.stats.mined++;
    ev.push({ e: 'ore', o, x, y, v: valueOf(d, o) });
    if (d.cargo.length >= d.cargoCap) ev.push({ e: 'full' });
  } else if (isOil(code)) {
    const oil = OILS[code - T.OIL], add = Math.min(d.fuelCap - d.fuel, oil.add * d.baseCap), got = Math.max(0, add);
    d.fuel += got; if (got > 0) { d.stats.oil[oil.id] = (d.stats.oil[oil.id] || 0) + 1; }
    ev.push({ e: 'oil', id: oil.id, n: got, x, y });
  }
}

/** Advance one fixed step. `dir` is 'u' | 'd' | 'l' | 'r' | null. Events are appended to `ev`. */
export function step(d, rt, dir, ev = []) {
  if (d.status !== 'active') return ev;
  const g = rt.g, m = modifiers(d);
  let mode = 'idle'; d.blocked = null; d.mining = null;
  if (d.y === 0 && !d.mv && dir === 'u' && d.stats.maxDepth > 0) { d.status = 'surface'; ev.push({ e: 'end', s: 'surface' }); return ev; }
  d.tick++;
  if (dir) d.heading = dir;
  if (dir && d.mv) { const [dx, dy] = DIRS[dir]; if (dx === -d.mv.dx && dy === -d.mv.dy) { d.x += d.mv.dx; d.y += d.mv.dy; d.mv = { dx, dy, p: 1 - d.mv.p }; } }
  const slow = zoneAt(g, ...cellOf(d)); const spd = m.speed * (slow && slow.type === 'current' ? 0.7 : 1);
  let budget = spd * DT;
  for (let guard = 0; guard < 4 && budget > 1e-9; guard++) {
    if (d.mv) {
      mode = 'move'; const need = 1 - d.mv.p, use = Math.min(need, budget); d.mv.p += use; budget -= use;
      if (d.mv.p >= 1 - 1e-9) { d.x += d.mv.dx; d.y += d.mv.dy; d.mv = null; d.stats.maxDepth = Math.max(d.stats.maxDepth, d.y * TILE_M); } else break;
    }
    if (!dir) break;
    const [dx, dy] = DIRS[dir], nx = d.x + dx, ny = d.y + dy;
    if (nx < 0 || nx >= g.w || ny < 0 || ny >= g.h) { d.blocked = ny < 0 ? null : 'edge'; break; }
    const i = ny * g.w + nx, code = g.t[i];
    if (isOpen(code)) { d.mv = { dx, dy, p: 0 }; continue; }
    if ((isOre(code) || code === T.SCRAP) && d.cargo.length >= d.cargoCap) { d.blocked = 'full'; break; }
    if (mode === 'move') break; // the rest of this tick belongs to the movement that just ended
    mode = 'dig'; d.mining = { x: nx, y: ny };
    g.hp[i] -= m.dps * DT; d.part[i] = g.hp[i];
    if (isOre(code)) hurt(d, wearRate(d, ORES[code - T.ORE].id, ny) * DT, 'wear', ev);
    if (g.hp[i] <= 1e-6) breakTile(d, g, i, nx, ny, ev);
    break;
  }
  if (!d.scrap) hazards(d, g, mode === 'dig', m.dmg, ev);
  d.mode = mode; if (d.turbo > 0) d.turbo = Math.max(0, d.turbo - DT);
  // Fuel burns on every tick away from the surface row; the harbour row itself is free.
  if (d.y > 0 || d.mv) {
    const use = m.burn * (mode === 'idle' ? 0.3 : mode === 'move' ? 1 : 1.25) * DT;
    d.fuel = Math.max(0, d.fuel - use); d.stats.fuelUsed += use;
  }
  if (d.hp <= 0) { d.status = 'hp'; ev.push({ e: 'end', s: 'hp' }); }
  else if (d.fuel <= 0) { d.status = d.scrap ? 'surface' : 'fuel'; ev.push({ e: 'end', s: d.status }); }
  else if (d.scrap && d.cargo.length >= SCRAP.count) { d.status = 'surface'; ev.push({ e: 'end', s: 'surface' }); }
  return ev;
}

/** Leave through the surface row (button). */
export function surfaceNow(d) { if (d.status !== 'active' || (!d.scrap && (d.y !== 0 || d.mv || !d.stats.maxDepth))) return false; d.status = 'surface'; return true; }
export function abortDive(d) { if (d.status !== 'active') return false; d.status = 'abort'; return true; }

/** Use one of the two loaded emergency items. Returns {ok, reason}. Nothing is consumed unless it takes effect. */
export function useItem(d, rt, slot, ev = []) {
  const it = d.active[slot];
  if (d.status !== 'active' || !it || it.used) return { ok: false, reason: 'none' };
  if (it.id === 'repair_kit') {
    if (d.stats.kit) return { ok: false, reason: 'once' };
    const add = Math.min(d.hpMax - d.hp, d.hpMax * 0.3); if (add < 0.5) return { ok: false, reason: 'hpfull' };
    d.hp += add; d.stats.kit = add; ev.push({ e: 'heal', n: add });
  } else if (it.id === 'turbo') { if (d.turbo > 0) return { ok: false, reason: 'running' }; d.turbo = 5; ev.push({ e: 'turbo' }); }
  else if (it.id === 'drill_burst') {
    if (d.mv) return { ok: false, reason: 'notarget' };
    const [dx, dy] = DIRS[d.heading], x = d.x + dx, y = d.y + dy, g = rt.g;
    if (x < 0 || x >= g.w || y < 1 || y >= g.h) return { ok: false, reason: 'notarget' };
    const i = y * g.w + x, code = g.t[i]; if (isOpen(code)) return { ok: false, reason: 'notarget' };
    if (isOre(code) && d.cargo.length >= d.cargoCap) return { ok: false, reason: 'full' };
    g.hp[i] -= 1.5 * mapOf(d.mapId).dps * BURST_SECONDS; d.part[i] = g.hp[i]; ev.push({ e: 'burst', x, y });
    if (g.hp[i] <= 1e-6) breakTile(d, g, i, x, y, ev);
  } else if (it.id === 'tow') { d.status = 'tow'; ev.push({ e: 'end', s: 'tow' }); }
  it.used = 1; return { ok: true };
}

/** Drops the single least valuable mineral. It never reappears in the world. */
export function cheapestCargo(d) { let b = -1; d.cargo.forEach((c, i) => { if (b < 0) { b = i; return; } const v = valueOf(d, c.o), w = valueOf(d, d.cargo[b].o); if (v < w || (v === w && c.l < d.cargo[b].l)) b = i; }); return b; }
export function dropCheapest(d) { const i = cheapestCargo(d); if (i < 0 || d.status !== 'active') return null; return d.cargo.splice(i, 1)[0]; }

/**
 * Way home over open cells only (dug or natural). Damaging zones cost extra, so an open detour wins when it is short.
 * Returns {path:[[x,y]..], len, fuel, risky} or null if no open route exists.
 */
export function returnGuide(d, rt) {
  const g = rt.g, [sx, sy] = cellOf(d), key = sx + ',' + sy + ',' + d.dug.length;
  if (rt.guideKey === key) return rt.guide;
  rt.guideKey = key;
  const N = g.w * g.h, dist = new Int32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), buckets = [[sy * g.w + sx]];
  if (!rt.danger) { rt.danger = new Uint8Array(N); for (const z of g.zones) if (z.type !== 'current') for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) rt.danger[y * g.w + x] = 1; }
  dist[sy * g.w + sx] = 0; let goal = -1;
  for (let c = 0; c < buckets.length && goal < 0; c++) for (const i of buckets[c] || []) {
    if (dist[i] !== c) continue; const x = i % g.w, y = (i / g.w) | 0; if (y === 0) { goal = i; break; }
    for (const k in DIRS) { const nx = x + DIRS[k][0], ny = y + DIRS[k][1]; if (nx < 0 || nx >= g.w || ny < 0 || ny >= g.h) continue; const j = ny * g.w + nx; if (!isOpen(g.t[j])) continue; const nc = c + (rt.danger[j] ? 6 : 1); if (nc < dist[j]) { dist[j] = nc; prev[j] = i; (buckets[nc] = buckets[nc] || []).push(j); } }
  }
  if (goal < 0) return (rt.guide = null);
  const path = []; let risky = false; for (let i = goal; i >= 0; i = prev[i]) { path.push([i % g.w, (i / g.w) | 0]); if (rt.danger[i]) risky = true; }
  path.reverse(); const len = path.length - 1;
  return (rt.guide = { path, len, risky });
}
export function returnFuel(d, guide) { const m = modifiers(d); return guide ? (guide.len / m.speed) * m.burn * 1.1 : Infinity; }

export { START_X };
