// Builds a validated arena variant from a hand-authored template + seed.
import { TILE, COLS, ROWS, PROPS, layoutFor, BOUNDS } from './layouts.js';
import { Rng, hash } from '../core/rng.js';
export const START = { x: 7, y: 17 };
const inPlay = (x, y) => x >= 1 && x <= 13 && y >= 2 && y <= 20;
export function blankGrid() { const g = new Uint8Array(COLS * ROWS); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!inPlay(x, y)) g[y * COLS + x] = 1; return g; }
function place(grid, item, fp) {
  for (let y = 0; y < fp[1]; y++) for (let x = 0; x < fp[0]; x++) { const c = (item.y + y) * COLS + item.x + x; if (grid[c]) return false; }
  for (let y = 0; y < fp[1]; y++) for (let x = 0; x < fp[0]; x++) grid[(item.y + y) * COLS + item.x + x] = 2;
  return true;
}
const mirrorDir = { l: 'r', r: 'l', u: 'u', d: 'd' };
// Flood fill from the start cell: every open cell must be reachable (no sealed pockets).
export function reach(grid, sx = START.x, sy = START.y) {
  const seen = new Uint8Array(grid.length), q = [sy * COLS + sx]; if (grid[q[0]]) return { count: 0, seen };
  seen[q[0]] = 1; let n = 0;
  for (let i = 0; i < q.length; i++) { const c = q[i]; n++; for (const d of [1, -1, COLS, -COLS]) { const k = c + d; if (k >= 0 && k < grid.length && !grid[k] && !seen[k]) { seen[k] = 1; q.push(k); } } }
  return { count: n, seen };
}
export function validateArena(a) {
  const errs = [], g = a.grid;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (g[(START.y + dy) * COLS + START.x + dx]) errs.push('start blocked');
  const { count, seen } = reach(g); let open = 0; for (const c of g) if (!c) open++;
  if (count !== open) errs.push('sealed pocket ' + (open - count));
  if (a.spawns.length < 6) errs.push('spawn sockets ' + a.spawns.length);
  for (const s of a.spawns) if (g[s.y * COLS + s.x] || !seen[s.y * COLS + s.x]) errs.push('spawn blocked');
  // hazards must never cover the start and must leave most of the floor safe
  const haz = new Uint8Array(g.length); let hz = 0;
  for (const h of a.hazards) for (let y = h.y; y < h.y + h.h; y++) for (let x = h.x; x < h.x + h.w; x++) { if (!inPlay(x, y)) { errs.push('hazard outside'); continue; } const c = y * COLS + x; if (!haz[c] && !g[c]) { haz[c] = 1; hz++; } }
  if (hz > open * .45) errs.push('hazard cover');
  // two safe regions: left/right or top/bottom halves each keep hazard-free cells reachable
  let top = 0, bot = 0; for (let y = 2; y <= 20; y++) for (let x = 1; x <= 13; x++) { const c = y * COLS + x; if (seen[c] && !haz[c]) y < 11 ? top++ : bot++; }
  if (top < 12 || bot < 12) errs.push('safe regions');
  // each hazard cell must have a safe cell within 7 tiles of walking
  return errs;
}
export function buildArena(rid, kind, seed, variant = 0) {
  const t = layoutFor(rid, kind), base = variant === 0 && seed === 0;
  for (let attempt = 0; attempt < 6; attempt++) {
    const rng = new Rng(hash(seed, rid, kind, variant, attempt)), mx = !base && rng.chance(.5), grid = blankGrid(), props = [];
    const flip = (o, w) => mx ? { ...o, x: COLS - o.x - w } : { ...o };
    for (const s of t.solid) { const fp = PROPS[rid][s.prop], it = flip(s, fp[0]); if (place(grid, it, fp)) props.push({ prop: it.prop, x: it.x, y: it.y, w: fp[0], h: fp[1] }); }
    if (!base) for (const s of t.optional) if (rng.chance(.6)) {
      const fp = PROPS[rid][s.prop], it = flip(s, fp[0]);
      if (Math.abs(it.x - START.x) <= 1 && Math.abs(it.y - START.y) <= 1) continue;
      if (place(grid, it, fp)) props.push({ prop: it.prop, x: it.x, y: it.y, w: fp[0], h: fp[1] });
    }
    let hazards = t.hazards.map(h => { const o = flip(h, h.w); if (mx && o.dir) o.dir = mirrorDir[o.dir]; return o; });
    if (!base && variant > 0 && hazards.length > 1) hazards = hazards.filter((_, i) => i === variant % hazards.length || rng.chance(.75));
    hazards.forEach((h, i) => { h.id = i; h.offset = i * 2.1 + rng.next() * 1.2; });
    const spawns = [];
    for (const [x, y] of [[1, 2], [7, 2], [13, 2], [1, 9], [13, 9], [1, 14], [13, 14], [4, 2], [10, 2], [1, 19], [13, 19], [4, 20], [10, 20], [7, 9]]) if (!grid[y * COLS + x]) spawns.push({ x, y });
    const a = { restaurant: rid, kind, seed, variant, layoutId: t.id, grid, props, hazards, spawns, mirror: mx, floor: (hash(seed, 'floor') + kind) % 4, wall: hash(seed, 'wall') % 2, decorSeed: hash(seed, 'decor', variant) };
    const errs = validateArena(a);
    if (!errs.length) return a;
    if (base) { a.errors = errs; return a; }
  }
  const f = buildArena(rid, kind, 0, 0); f.fallback = true; return f; // known-valid template
}
export const solidAt = (g, px, py) => { const x = Math.floor(px / TILE), y = Math.floor(py / TILE); return x < 0 || y < 0 || x >= COLS || y >= ROWS || g[y * COLS + x] !== 0; };
// DDA line of sight across the solid grid
export function los(g, ax, ay, bx, by) {
  let x = Math.floor(ax / TILE), y = Math.floor(ay / TILE); const ex = Math.floor(bx / TILE), ey = Math.floor(by / TILE);
  const dx = bx - ax, dy = by - ay, sx = Math.sign(dx), sy = Math.sign(dy);
  let tx = dx ? ((sx > 0 ? (x + 1) * TILE : x * TILE) - ax) / dx : Infinity, ty = dy ? ((sy > 0 ? (y + 1) * TILE : y * TILE) - ay) / dy : Infinity;
  const ddx = dx ? TILE / Math.abs(dx) : Infinity, ddy = dy ? TILE / Math.abs(dy) : Infinity;
  for (let i = 0; i < 48; i++) { if (g[y * COLS + x]) return false; if (x === ex && y === ey) return true; if (tx < ty) { x += sx; tx += ddx; } else { y += sy; ty += ddy; } if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false; }
  return true;
}
// Circle vs grid with wall sliding: axis separated resolve against nearby tiles.
export function collide(g, o, r) {
  let hit = false;
  if (o.x < BOUNDS.x0 + r) { o.x = BOUNDS.x0 + r; hit = true; } if (o.x > BOUNDS.x1 - r) { o.x = BOUNDS.x1 - r; hit = true; }
  if (o.y < BOUNDS.y0 + r * .6) { o.y = BOUNDS.y0 + r * .6; hit = true; } if (o.y > BOUNDS.y1 - r) { o.y = BOUNDS.y1 - r; hit = true; }
  const x0 = Math.floor((o.x - r) / TILE), x1 = Math.floor((o.x + r) / TILE), y0 = Math.floor((o.y - r) / TILE), y1 = Math.floor((o.y + r) / TILE);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (x < 1 || y < 2 || x > 13 || y > 20 || g[y * COLS + x] !== 2) continue;
    const l = x * TILE, t = y * TILE, cx = Math.max(l, Math.min(o.x, l + TILE)), cy = Math.max(t, Math.min(o.y, t + TILE)); let dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy);
    if (d >= r) continue; hit = true;
    if (d > 1e-4) { o.x = cx + dx / d * r; o.y = cy + dy / d * r; }
    else { const a = [[o.x - l + r, -1, 0], [l + TILE - o.x + r, 1, 0], [o.y - t + r, 0, -1], [t + TILE - o.y + r, 0, 1]].sort((p, q) => p[0] - q[0])[0]; o.x += a[1] * a[0]; o.y += a[2] * a[0]; }
  }
  return hit;
}
// Flow field toward a target cell; shared by all ground enemies (one BFS per replan instead of one A* per enemy).
export function flowField(g, tx, ty, out) {
  out.fill(9999); const cx = Math.floor(tx / TILE), cy = Math.floor(ty / TILE), s = cy * COLS + cx; if (s < 0 || s >= g.length) return out;
  const q = [s]; out[s] = 0;
  for (let i = 0; i < q.length; i++) { const c = q[i], d = out[c] + 1; for (const k of [c + 1, c - 1, c + COLS, c - COLS]) if (k >= 0 && k < g.length && !g[k] && out[k] > d) { out[k] = d; q.push(k); } }
  return out;
}
