// Karo ızgarası A*: 4 yön + köşe kesmeyen çapraz; deterministik eşitlik bozucu.
import { getMap, PROP_DEFS } from '../world/maps.js';
import { furnDef, furnSize, px, py, cellOf } from './state.js';
import { TILE } from '../core/util.js';

const cache = new Map();
export function navGrid(S, id) {
  const m = getMap(id, S), c = cache.get(id);
  if (c && c.key === m.key && (id !== 'inn' || (c.S === S && c.rev === S.layoutRev))) return c;
  const solid = Uint8Array.from(m.solid);
  for (const p of m.points) {
    const t = p.t === 'gather' ? PROP_DEFS[p.item + '_spot'][2] : p.t === 'fish' ? 1 : 1;
    if (t) solid[p.y * m.w + p.x] = 1;
  }
  if (id === 'inn') for (const f of S.furn) if (furnDef(f.fid).solid) { const [w, h] = furnSize(f); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) solid[(f.y + j) * m.w + f.x + i] = 1; }
  const g = { key: m.key, S: id === 'inn' ? S : null, rev: S.layoutRev, w: m.w, h: m.h, solid, map: m };
  cache.set(id, g);
  return g;
}
export const walkable = (g, x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && !g.solid[y * g.w + x];

const D = [[0, 1, 10], [1, 0, 10], [0, -1, 10], [-1, 0, 10], [1, 1, 14], [1, -1, 14], [-1, -1, 14], [-1, 1, 14]];
export function findPath(g, sx, sy, goals) {
  const W = g.w, goal = new Set();
  let list = [];
  for (const [x, y] of goals) if (walkable(g, x, y)) { goal.add(y * W + x); list.push([x, y]); }
  if (!goal.size) return null;
  const s = sy * W + sx;
  if (goal.has(s)) return [];
  const H = (x, y) => { let b = 1e9; for (const [a, c] of list) { const dx = Math.abs(a - x), dy = Math.abs(c - y); const h = 10 * Math.max(dx, dy) + 4 * Math.min(dx, dy); if (h < b) b = h; } return b; };
  const G = new Int32Array(W * g.h).fill(-1), from = new Int32Array(W * g.h).fill(-1), done = new Uint8Array(W * g.h);
  // ikili yığın: [f, sıra, düğüm]
  const heap = []; let ord = 0;
  const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (less(heap[i], heap[p])) { const t = heap[i]; heap[i] = heap[p]; heap[p] = t; i = p; } else break; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++; if (less(heap[c], heap[i])) { const t = heap[i]; heap[i] = heap[c]; heap[c] = t; i = c; } else break; } } return r; };
  G[s] = 0; push([H(sx, sy), ord++, s]);
  while (heap.length) {
    const n = pop()[2];
    if (done[n]) continue; done[n] = 1;
    if (goal.has(n)) { const out = []; let c = n; while (c !== s) { out.push([c % W, (c / W) | 0]); c = from[c]; } return out.reverse(); }
    const x = n % W, y = (n / W) | 0;
    for (let k = 0; k < 8; k++) {
      const [dx, dy, w] = D[k], a = x + dx, b = y + dy;
      if (!walkable(g, a, b)) continue;
      if (k >= 4 && (!walkable(g, a, y) || !walkable(g, x, b))) continue;
      const m = b * W + a, c = G[n] + w;
      if (G[m] < 0 || c < G[m]) { G[m] = c; from[m] = n; push([c + H(a, b), ord++, m]); }
    }
  }
  return null;
}
export function flood(g, sx, sy) {
  const seen = new Uint8Array(g.w * g.h); if (!walkable(g, sx, sy)) return seen;
  const q = [[sx, sy]]; seen[sy * g.w + sx] = 1;
  while (q.length) { const [x, y] = q.pop(); for (let k = 0; k < 4; k++) { const a = x + D[k][0], b = y + D[k][1]; if (walkable(g, a, b) && !seen[b * g.w + a]) { seen[b * g.w + a] = 1; q.push([a, b]); } } }
  return seen;
}
export function around(g, x, y, w = 1, h = 1) {
  const out = [];
  for (let i = 0; i < w; i++) { if (walkable(g, x + i, y + h)) out.push([x + i, y + h]); if (walkable(g, x + i, y - 1)) out.push([x + i, y - 1]); }
  for (let j = 0; j < h; j++) { if (walkable(g, x - 1, y + j)) out.push([x - 1, y + j]); if (walkable(g, x + w, y + j)) out.push([x + w, y + j]); }
  return out;
}
const NEXT = { inn: { '*': 'homestead' }, homestead: { inn: 'inn', woodland: 'woodland', '*': 'village' }, woodland: { '*': 'homestead' }, village: { riverbank: 'riverbank', harbor: 'harbor', '*': 'homestead' }, riverbank: { '*': 'village' }, harbor: { '*': 'village' } };
export const nextMap = (from, to) => NEXT[from][to] || NEXT[from]['*'];

export function setDest(a, map, cells) { a.dest = { map, cells }; a.path = null; a.stuck = 0; }
export function faceTo(a, x, y) { const dx = x - a.x, dy = y - a.y; a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'); }

// NPC adımı. 'arrive' | 'move' | 'wait' döndürür. Kapılardan geçerek haritalar arası yürür.
export function stepActor(G, a, speed) {
  const S = G.S;
  if (!a.dest) { a.moving = false; return 'arrive'; }
  if (!a.path) {
    if (a.stuck && S.tick % 10 !== 0) return 'wait';
    if (G.pathBudget <= 0) return 'wait';
    G.pathBudget--;
    const g = navGrid(S, a.map), [cx, cy] = cellOf(a);
    let cells = a.dest.cells, via = null;
    if (a.map !== a.dest.map) { via = nextMap(a.map, a.dest.map); cells = g.map.portals.find((p) => p.to === via).cells; }
    const p = findPath(g, cx, cy, cells);
    if (!p) {
      a.stuck = (a.stuck || 0) + 1; a.moving = false;
      if (a.stuck > 20) { // güvenli kurtarma: ulaşılabilir hedefe taşı ve raporla
        const c = cells.find(([x, y]) => walkable(g, x, y)) || cells[0];
        a.x = px(c[0]); a.y = py(c[1]); a.stuck = 0; G.diag('path_recover', { map: a.map, id: a.id });
        a.path = [];
      } else return 'wait';
    } else a.path = p;
  }
  let left = speed;
  while (left > 0 && a.path.length) {
    const [cx, cy] = a.path[0], tx = px(cx), ty = py(cy), dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
    if (d <= left) { a.x = tx; a.y = ty; a.path.shift(); left -= d; if (d > 0.01) faceDir(a, dx, dy); } else { a.x += (dx / d) * left; a.y += (dy / d) * left; faceDir(a, dx, dy); left = 0; }
  }
  a.moving = true;
  if (a.path.length) return 'move';
  if (a.map !== a.dest.map) {
    const from = a.map, to = nextMap(a.map, a.dest.map), sp = getMap(to, S).spawn[from];
    a.map = to; a.x = px(sp[0]) + ((a.id && a.id.length ? a.id.charCodeAt(a.id.length - 1) % 2 : 0) * TILE); a.y = py(sp[1]); a.path = null; a.warp = S.tick;
    return 'move';
  }
  a.dest = null; a.path = null; a.moving = false;
  return 'arrive';
}
function faceDir(a, dx, dy) { if (Math.abs(dx) > Math.abs(dy) + 0.1) a.dir = dx > 0 ? 'r' : 'l'; else if (Math.abs(dy) > 0.01) a.dir = dy > 0 ? 'd' : 'u'; }
