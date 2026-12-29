// Shared steering, facing, dash-contact and summon helpers for normals, elites and bosses.
import { clamp, TAU, angDiff } from '../core/math.js';
import { TILE, COLS } from '../world/layouts.js';
import { los } from '../world/arena.js';
// ----- movement helpers -----
export function go(sim, e, tx, ty, sp, k = .12) {
  let dx = tx - e.x, dy = ty - e.y; const d = Math.hypot(dx, dy) || 1;
  if (!los(sim.grid, e.x, e.y, tx, ty)) { const v = flow(sim, e); if (v) { dx = v[0]; dy = v[1]; } else { dx /= d; dy /= d; } } else { dx /= d; dy /= d; }
  e.vx += (dx * sp - e.vx) * k; e.vy += (dy * sp - e.vy) * k; if (sp > 5) e.face = Math.atan2(dy, dx);
}
function flow(sim, e) {
  const cx = clamp(Math.floor(e.x / TILE), 0, COLS - 1), cy = Math.floor(e.y / TILE), c = cy * COLS + cx, f = sim.ff; let b = f[c], best = null;
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const k = c + dy * COLS + dx; if (sim.grid[k] || (dx && dy && (sim.grid[c + dx] || sim.grid[c + dy * COLS]))) continue; if (f[k] < b) { b = f[k]; best = [cx + dx, cy + dy]; } }
  if (!best) return null; const x = (best[0] + .5) * TILE - e.x, y = (best[1] + .5) * TILE - e.y, d = Math.hypot(x, y) || 1; return [x / d, y / d];
}
export function stop(e, k = .2) { e.vx *= 1 - k; e.vy *= 1 - k; }
export const setState = (e, s) => { e.state = s; e.st = 0; e.k = 0; };
export const faceP = (e, p, k = 1) => { const a = Math.atan2(p.y - e.y, p.x - e.x); e.face += angDiff(a, e.face) * k; return a; };
export function lead(sim, t) { const p = sim.player; return { x: p.x + p.vx * t * .55, y: p.y + p.vy * t * .55 }; }
export function hitDash(sim, e, dm) { const p = sim.player; if (!e.did && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r + 1) { e.did = true; if (sim.hurt(dm, 'melee', e.def)) sim.shove(p, { x: e.x, y: e.y }, 120); } }
export function minions(sim, owner) { let n = 0; for (const m of sim.enemies) if (m.kind === 'minion' && (!owner || m.owner === owner)) n++; return n; }
export function summon(sim, e, n, cap = 6) {
  const id = e.def.restaurant + '_minion'; for (let i = 0; i < n && minions(sim) < cap; i++) { for (let q = 0; q < 8; q++) { const a = e.seed + i / n * TAU + q * .8 + sim.t, x = e.x + Math.cos(a) * (e.r + 20), y = e.y + Math.sin(a) * (e.r + 20); if (Math.hypot(x - sim.player.x, y - sim.player.y) > 42 && los(sim.grid, e.x, e.y, x, y)) { sim.spawn(id, { x, y }, { owner: e }); break; } } }
}
export const front = (e, o, half) => o.srcA !== undefined && Math.abs(angDiff(o.srcA + Math.PI, e.face)) < half;
