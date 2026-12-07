// Seeded square-grid dungeon generator.
// Order: structural graph -> room kind binding (quota) -> validation. Visual variants are
// bound separately in binding.js from (seed, x, y) so exploration order never matters.
import { Rng, deriveSeed } from '../core/rng.js';
import { hashObject } from '../core/hash.js';
import { DIRS, opposite, cellKey, roomIdOf, degreeOf, shapeOf, edgesToMask, maskToEdges } from './grid.js';

// v2 (Phase 06.1, guided): combat tier strictly by distance (no late fight in the opening), an early
// Workshop near the main path, side rooms on short branches near the main path (less backtracking),
// and at most one empty dead end (branches lead somewhere). Old saves keep their packed v1 topology.
export const GENERATOR_VERSION = 2;
/** Guided-progression thresholds (depth ratio = graph depth / boss depth). */
export const GUIDE = Object.freeze({ earlyMax: 0.4, lateMin: 0.65, openingMax: 0.35, workshopMax: 0.45, maxEmptyDeadEnds: 1, maxSideBranch: 3 });

export class GenerationError extends Error {
  constructor(message, failures) {
    super(message);
    this.name = 'GenerationError';
    this.failures = failures;
  }
}

/**
 * Generate a validated topology for a biome. Deterministic for (seed, biome, generator version).
 * Retries are deterministic (attempt index is part of the derived seed). Never silently falls back.
 */
export function generateDungeon(seed, biomeDef) {
  const g = biomeDef.generator;
  const failures = [];
  for (let attempt = 0; attempt < g.maxAttempts; attempt++) {
    const rng = new Rng(deriveSeed(seed, 'topology', biomeDef.id, GENERATOR_VERSION, attempt));
    let topo;
    try {
      topo = buildTopology(rng, biomeDef, String(seed), attempt);
    } catch (e) {
      failures.push({ attempt, errors: [e.message] });
      continue;
    }
    const v = validateTopology(topo, biomeDef);
    if (v.ok) {
      topo.hash = topologyHash(topo);
      return topo;
    }
    failures.push({ attempt, errors: v.errors });
  }
  throw new GenerationError(`Dungeon generation failed for seed "${seed}" after ${g.maxAttempts} attempts`, failures);
}

function buildTopology(rng, def, seed, attempt) {
  const g = def.generator;
  const W = g.grid.width;
  const H = g.grid.height;
  const cells = new Map();
  const inBounds = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const add = (x, y) => {
    const r = { x, y, edges: [false, false, false, false] };
    cells.set(cellKey(x, y), r);
    return r;
  };
  const connect = (a, b) => {
    const d = DIRS.findIndex((v) => a.x + v.dx === b.x && a.y + v.dy === b.y);
    if (d < 0) throw new Error('connect: cells not adjacent');
    a.edges[d] = true;
    b.edges[opposite(d)] = true;
  };
  const occupiedNeighbors = (x, y) => DIRS.map((v) => cells.get(cellKey(x + v.dx, y + v.dy))).filter(Boolean);

  // 1) Main path: self-avoiding walk from the bottom edge, biased upward, with backtracking.
  const startX = rng.int(2, W - 3);
  const startY = H - 1;
  const targetLen = rng.int(g.mainPath.min, g.mainPath.max);
  const path = [{ x: startX, y: startY, lastDir: 0 }];
  const onPath = new Set([cellKey(startX, startY)]);
  const deadMarks = new Set();
  let backtracks = 0;
  while (path.length < targetLen) {
    const tail = path[path.length - 1];
    const options = [];
    for (let d = 0; d < 4; d++) {
      const nx = tail.x + DIRS[d].dx;
      const ny = tail.y + DIRS[d].dy;
      const k = cellKey(nx, ny);
      if (!inBounds(nx, ny) || onPath.has(k) || deadMarks.has(`${path.length}:${k}`)) continue;
      // keep the main path from touching itself (only the tail may be adjacent)
      let touches = 0;
      for (const v of DIRS) {
        const kk = cellKey(nx + v.dx, ny + v.dy);
        if (onPath.has(kk) && kk !== cellKey(tail.x, tail.y)) touches++;
      }
      if (touches > 0) continue;
      let w = 1;
      if (d === 0) w += 2.2; // upward progress
      if (d === 2) w *= 0.25;
      if (d === tail.lastDir) w += 1.0; // straight runs
      options.push({ d, nx, ny, w });
    }
    if (!options.length) {
      if (path.length <= 1 || ++backtracks > 300) throw new Error('main path walk exhausted');
      const dead = path.pop();
      onPath.delete(cellKey(dead.x, dead.y));
      deadMarks.add(`${path.length}:${cellKey(dead.x, dead.y)}`);
      continue;
    }
    const pick = rng.weighted(options, (o) => o.w);
    path.push({ x: pick.nx, y: pick.ny, lastDir: pick.d });
    onPath.add(cellKey(pick.nx, pick.ny));
  }
  const pathRooms = path.map((p) => add(p.x, p.y));
  for (let i = 1; i < pathRooms.length; i++) connect(pathRooms[i - 1], pathRooms[i]);
  const entrance = pathRooms[0];
  const boss = pathRooms[pathRooms.length - 1];
  const approach = pathRooms[pathRooms.length - 2];
  const manhattan = Math.abs(entrance.x - boss.x) + Math.abs(entrance.y - boss.y);
  if (manhattan < g.minEntranceBossManhattan) throw new Error(`entrance-boss too close (${manhattan})`);
  const reserved = new Set([cellKey(boss.x, boss.y), cellKey(approach.x, approach.y)]);
  const nearBoss = (x, y) => DIRS.some((v) => reserved.has(cellKey(x + v.dx, y + v.dy)));

  // 2) Side branches until tile target is reached.
  const targetTiles = rng.int(g.tiles.min, g.tiles.max);
  let tries = 0;
  while (cells.size < targetTiles && tries++ < 600) {
    const origins = [...cells.values()].filter((c) => !reserved.has(cellKey(c.x, c.y)));
    let cur = rng.pick(origins);
    const len = rng.int(g.branchLength.min, g.branchLength.max);
    let lastDir = -1;
    for (let s = 0; s < len && cells.size < targetTiles; s++) {
      const dirs = rng.shuffle([0, 1, 2, 3]).sort((a, b) => (a === lastDir ? -1 : b === lastDir ? 1 : 0));
      let moved = false;
      for (const d of dirs) {
        const nx = cur.x + DIRS[d].dx;
        const ny = cur.y + DIRS[d].dy;
        if (!inBounds(nx, ny) || cells.has(cellKey(nx, ny)) || nearBoss(nx, ny)) continue;
        // Branch cells mostly avoid hugging other corridors (keeps walls readable).
        const touching = occupiedNeighbors(nx, ny).filter((n) => n !== cur).length;
        if (touching > 0 && !rng.chance(0.18)) continue;
        const n = add(nx, ny);
        connect(cur, n);
        cur = n;
        lastDir = d;
        moved = true;
        break;
      }
      if (!moved) break;
    }
  }

  // 3) Loops: connect adjacent but unconnected cells that are far apart in the graph.
  const forbiddenLoop = new Set([...reserved, cellKey(entrance.x, entrance.y)]);
  const loopTarget = rng.int(g.loops.min, g.loops.max);
  let loopsAdded = 0;
  for (let pass = 0; pass < 4 && loopsAdded < loopTarget; pass++) {
    const candidates = [];
    for (const c of cells.values()) {
      for (const d of [1, 2]) {
        const n = cells.get(cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy));
        if (!n || c.edges[d]) continue;
        if (forbiddenLoop.has(cellKey(c.x, c.y)) || forbiddenLoop.has(cellKey(n.x, n.y))) continue;
        candidates.push([c, n]);
      }
    }
    for (const [a, b] of rng.shuffle(candidates)) {
      if (loopsAdded >= loopTarget) break;
      if (graphDistance(cells, a, b) >= g.loops.minGraphDistance) {
        connect(a, b);
        loopsAdded++;
      }
    }
    // If not enough adjacency exists, grow a connector cell that bridges two distant corridors.
    if (loopsAdded < loopTarget) {
      const free = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (cells.has(cellKey(x, y)) || nearBoss(x, y)) continue;
        const ns = occupiedNeighbors(x, y).filter((n) => !forbiddenLoop.has(cellKey(n.x, n.y)));
        if (ns.length >= 2) free.push({ x, y, ns });
      }
      for (const f of rng.shuffle(free)) {
        if (loopsAdded >= loopTarget) break;
        let best = null;
        for (let i = 0; i < f.ns.length; i++) for (let j = i + 1; j < f.ns.length; j++) {
          const dist = graphDistance(cells, f.ns[i], f.ns[j]);
          if (dist >= g.loops.minGraphDistance - 1 && (!best || dist > best.dist)) best = { a: f.ns[i], b: f.ns[j], dist };
        }
        if (!best || cells.has(cellKey(f.x, f.y))) continue;
        const n = add(f.x, f.y);
        connect(best.a, n);
        connect(n, best.b);
        loopsAdded++;
      }
    }
  }

  // 4) Room kinds from biome quota.
  const rooms = [...cells.values()];
  const depth = bfsDepth(cells, entrance);
  const bossDepth = depth.get(cellKey(boss.x, boss.y));
  const mainSet = new Set(pathRooms.map((r) => cellKey(r.x, r.y)));
  // distance of every cell to the main path (side-room detour cost)
  const toMain = new Map();
  { const q = []; for (const r of rooms) if (mainSet.has(cellKey(r.x, r.y))) { toMain.set(cellKey(r.x, r.y), 0); q.push(r); }
    while (q.length) { const c = q.shift(); for (let d = 0; d < 4; d++) { if (!c.edges[d]) continue; const k = cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy); if (toMain.has(k) || !cells.has(k)) continue; toMain.set(k, toMain.get(cellKey(c.x, c.y)) + 1); q.push(cells.get(k)); } } }
  for (const r of rooms) {
    r.kind = 'corridor';
    r.depth = depth.get(cellKey(r.x, r.y));
    r.depthRatio = r.depth / bossDepth;
    r.main = mainSet.has(cellKey(r.x, r.y));
    r.side = toMain.get(cellKey(r.x, r.y)) || 0;
  }
  const near = (r) => (r.side <= 2 ? 1.6 : r.side <= GUIDE.maxSideBranch ? 1 : 0.35); // less backtracking
  entrance.kind = 'entrance';
  boss.kind = 'boss';
  const blocked = new Set([cellKey(entrance.x, entrance.y), cellKey(boss.x, boss.y), cellKey(approach.x, approach.y)]);
  const special = [];
  const spacingOk = (r, minDist) => special.every((s) => Math.abs(s.x - r.x) + Math.abs(s.y - r.y) >= minDist);
  const choose = (kind, count, score, tier) => {
    for (let i = 0; i < count; i++) {
      let pool = rooms.filter((r) => r.kind === 'corridor' && !blocked.has(cellKey(r.x, r.y)));
      if (!pool.length) throw new Error(`no free tile for ${kind}`);
      let spaced = pool.filter((r) => spacingOk(r, 2));
      if (spaced.length) pool = spaced;
      const scored = pool.map((r) => ({ r, w: Math.max(0.01, score(r)) * (0.6 + rng.next()) }));
      scored.sort((a, b) => b.w - a.w);
      const r = scored[0].r;
      r.kind = kind;
      if (tier) r.tier = tier;
      special.push(r);
    }
  };
  const q = def.quota;
  const isDead = (r) => degreeOf(r) === 1;
  const combatCount = rng.int(q.combat.min, q.combat.max);
  const eliteCount = rng.int(q.elite.min, q.elite.max);
  const eliteScore = (r) => (r.depthRatio > 0.55 && r.depthRatio < 0.95 ? 3 : 0.2) * (r.main ? 1.5 : 1);
  if (def.guide?.optionalEliteSide) {
    // Phase 07: the first (objective) elite sits on/next to the main path; extra elites are optional
    // side challenges (any defeated elite opens the boss gate, so no route choice can soft-lock).
    choose('elite', 1, (r) => eliteScore(r) * (r.side <= 1 ? 2 : 0.3), 'objective');
    choose('elite', eliteCount - 1, (r) => (r.depthRatio > 0.35 && r.depthRatio < 0.9 ? 3 : 0.2) * (r.main ? 0.3 : 1.5), 'optional');
  } else choose('elite', eliteCount, eliteScore);
  choose('safe', 1, (r) => (r.depthRatio > 0.6 ? 2.5 : 0.3) * (isDead(r) ? 2 : 1));
  choose('safe', q.safe.min - 1, (r) => (r.depthRatio > 0.25 && r.depthRatio < 0.7 ? 2 : 0.4) * (isDead(r) ? 2 : 1));
  // early Workshop: shallow, on or right next to the main path
  choose('workshop', 1, (r) => (r.depthRatio >= 0.12 && r.depthRatio <= GUIDE.workshopMax ? 3 : 0.05) * (r.side <= 1 ? 2 : 0.5));
  const lastWs = def.guide?.lastWorkshopMin ?? 0.5; // Phase 07: a late Workshop before the elite/boss
  choose('workshop', q.workshop.min - 1, (r) => (r.depthRatio >= lastWs ? 2 : 0.4) * (def.guide?.lastWorkshopMin && r.side <= 1 ? 1.5 : 1));
  // side rooms reward short branches (dead ends near the main path first: a branch leads somewhere)
  choose('cache', rng.int(q.cache.min, q.cache.max), (r) => (isDead(r) ? 3 : 1) * (r.main ? 0.6 : 1) * near(r));
  choose('event', rng.int(q.event.min, q.event.max), (r) => (isDead(r) ? 2.5 : 1) * (r.main ? 0.7 : 1) * near(r));
  const tiers = def.combatTiers;
  choose('combat', tiers.early, (r) => (r.depthRatio < GUIDE.earlyMax - 0.05 ? 3 : 0.05), 'early');
  choose('combat', tiers.mid, (r) => (r.depthRatio >= 0.3 && r.depthRatio < 0.75 ? 3 : 0.1), 'mid');
  choose('combat', tiers.late, (r) => (r.depthRatio >= GUIDE.lateMin ? 3 : 0.05), 'late');
  const rest = combatCount - tiers.early - tiers.mid - tiers.late;
  for (let i = 0; i < rest; i++) choose('combat', 1, (r) => (r.main ? 2 : 1) * (isDead(r) ? 1.5 : 1), null);
  // Guided progression: the tier is DERIVED from distance (never a late fight in the opening).
  for (const r of rooms) if (r.kind === 'combat') r.tier = r.depthRatio < GUIDE.earlyMax ? 'early' : r.depthRatio < GUIDE.lateMin ? 'mid' : 'late';

  const roomList = rooms
    .map((r) => ({
      id: roomIdOf(r.x, r.y),
      x: r.x,
      y: r.y,
      edges: r.edges.slice(),
      kind: r.kind,
      ...(r.tier ? { tier: r.tier } : {}),
      depth: r.depth,
      main: r.main,
    }))
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const gateDir = DIRS.findIndex((v) => approach.x + v.dx === boss.x && approach.y + v.dy === boss.y);
  const pre = def.idPrefix || '';
  for (const r of roomList) r.id = roomIdOf(r.x, r.y, pre);
  return {
    version: GENERATOR_VERSION,
    seed,
    biome: def.id,
    attempt,
    width: W,
    height: H,
    rooms: roomList,
    ...(pre ? { idPrefix: pre } : {}),
    entrance: roomIdOf(entrance.x, entrance.y, pre),
    entranceFacing: 0,
    boss: roomIdOf(boss.x, boss.y, pre),
    bossApproach: roomIdOf(approach.x, approach.y, pre),
    gates: [{ id: 'gate_boss', from: roomIdOf(approach.x, approach.y, pre), to: roomIdOf(boss.x, boss.y, pre), dir: gateDir, state: 'sealed', opensInPhase: 4 }],
    loopsAdded,
  };
}

export function graphDistance(cells, a, b) {
  const target = cellKey(b.x, b.y);
  const seen = new Set([cellKey(a.x, a.y)]);
  let frontier = [a];
  let dist = 0;
  while (frontier.length) {
    const next = [];
    for (const c of frontier) {
      if (cellKey(c.x, c.y) === target) return dist;
      for (let d = 0; d < 4; d++) {
        if (!c.edges[d]) continue;
        const k = cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy);
        if (seen.has(k)) continue;
        seen.add(k);
        const n = cells.get(k);
        if (n) next.push(n);
      }
    }
    frontier = next;
    dist++;
  }
  return Infinity;
}

function bfsDepth(cells, start) {
  const depth = new Map([[cellKey(start.x, start.y), 0]]);
  const queue = [start];
  while (queue.length) {
    const c = queue.shift();
    const dc = depth.get(cellKey(c.x, c.y));
    for (let d = 0; d < 4; d++) {
      if (!c.edges[d]) continue;
      const k = cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy);
      if (depth.has(k) || !cells.has(k)) continue;
      depth.set(k, dc + 1);
      queue.push(cells.get(k));
    }
  }
  return depth;
}

/** Structural statistics used by tests, the debug panel and the QA report. */
export function topologyStats(topo) {
  const shapes = { dead_end: 0, straight: 0, turn: 0, tee: 0, cross: 0, isolated: 0 };
  let edgeCount = 0;
  const kinds = {};
  for (const r of topo.rooms) {
    shapes[shapeOf(r)]++;
    edgeCount += degreeOf(r);
    kinds[r.kind] = (kinds[r.kind] || 0) + 1;
  }
  edgeCount /= 2;
  const cycles = edgeCount - topo.rooms.length + 1; // connected graph cyclomatic number
  const branches = topo.rooms.filter((r) => degreeOf(r) >= 3).length;
  return { tiles: topo.rooms.length, edges: edgeCount, cycles, branches, shapes, kinds };
}

export function validateTopology(topo, def) {
  const errors = [];
  const byKey = new Map();
  for (const r of topo.rooms) {
    const k = cellKey(r.x, r.y);
    if (byKey.has(k)) errors.push(`duplicate coordinate ${k}`);
    byKey.set(k, r);
    if (r.x < 0 || r.y < 0 || r.x >= topo.width || r.y >= topo.height) errors.push(`out of bounds ${k}`);
  }
  // Edge parity: every open edge must be matched by the neighbour's opposite edge.
  for (const r of topo.rooms) {
    for (let d = 0; d < 4; d++) {
      if (!r.edges[d]) continue;
      const n = byKey.get(cellKey(r.x + DIRS[d].dx, r.y + DIRS[d].dy));
      if (!n) errors.push(`edge to void from ${r.id} dir ${d}`);
      else if (!n.edges[opposite(d)]) errors.push(`edge parity mismatch ${r.id}->${n.id}`);
    }
    if (degreeOf(r) === 0) errors.push(`isolated room ${r.id}`);
  }
  // Reachability from entrance (through every edge, gates included -> boss reachable).
  const entrance = topo.rooms.find((r) => r.id === topo.entrance);
  const boss = topo.rooms.find((r) => r.id === topo.boss);
  if (!entrance || !boss) errors.push('missing entrance or boss');
  else {
    const seen = new Set([cellKey(entrance.x, entrance.y)]);
    const q = [entrance];
    while (q.length) {
      const c = q.shift();
      for (let d = 0; d < 4; d++) {
        if (!c.edges[d]) continue;
        const k = cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy);
        if (!seen.has(k) && byKey.has(k)) { seen.add(k); q.push(byKey.get(k)); }
      }
    }
    if (seen.size !== topo.rooms.length) errors.push(`unreachable rooms: ${topo.rooms.length - seen.size}`);
    if (degreeOf(boss) !== 1) errors.push('boss must be a single-entry chamber');
    const gate = topo.gates.find((gt) => gt.to === topo.boss);
    if (!gate) errors.push('boss gate missing');
    // Without the sealed gate every other room must still be reachable (gate seals only the boss).
    const seen2 = new Set([cellKey(entrance.x, entrance.y)]);
    const q2 = [entrance];
    while (q2.length) {
      const c = q2.shift();
      for (let d = 0; d < 4; d++) {
        if (!c.edges[d]) continue;
        const n = byKey.get(cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy));
        if (!n || n.id === topo.boss) continue;
        const k = cellKey(n.x, n.y);
        if (!seen2.has(k)) { seen2.add(k); q2.push(n); }
      }
    }
    if (seen2.size !== topo.rooms.length - 1) errors.push('rooms behind sealed gate');
  }
  if (def) {
    const stats = topologyStats(topo);
    const g = def.generator;
    if (stats.cycles < g.loops.min) errors.push(`too few loops ${stats.cycles}`);
    if (stats.shapes.dead_end < g.minDeadEnds) errors.push(`too few dead ends ${stats.shapes.dead_end}`);
    if (stats.branches < 2) errors.push(`too few branches ${stats.branches}`);
    if (!stats.shapes.straight || !stats.shapes.turn || !stats.shapes.tee) errors.push('missing required tile shapes');
    for (const [kind, q] of Object.entries(def.quota)) {
      const n = stats.kinds[kind] || 0;
      if (n < q.min || n > q.max) errors.push(`quota ${kind}=${n} not in ${q.min}..${q.max}`);
    }
    if ((stats.kinds.entrance || 0) !== 1) errors.push('entrance count');
    errors.push(...guideErrors(topo, def));
  }
  return { ok: errors.length === 0, errors };
}

/** Guided progression checks (Phase 06.1). Pure; used by validation, tests and the QA report. */
export function guideStats(topo) {
  const boss = topo.rooms.find((r) => r.id === topo.boss);
  const ratio = (r) => r.depth / boss.depth;
  const combats = topo.rooms.filter((r) => r.kind === 'combat').sort((a, b) => a.depth - b.depth);
  const workshops = topo.rooms.filter((r) => r.kind === 'workshop').sort((a, b) => a.depth - b.depth);
  const emptyDeadEnds = topo.rooms.filter((r) => degreeOf(r) === 1 && r.kind === 'corridor').length;
  const tierOk = combats.every((r) => r.tier === (ratio(r) < GUIDE.earlyMax ? 'early' : ratio(r) < GUIDE.lateMin ? 'mid' : 'late'));
  // fights between the entrance and the first Workshop on the shortest route
  const byXY = new Map(topo.rooms.map((r) => [`${r.x},${r.y}`, r]));
  const prev = new Map([[topo.entrance, null]]);
  const q = [topo.rooms.find((r) => r.id === topo.entrance)];
  while (q.length) { const c = q.shift(); for (let d = 0; d < 4; d++) { if (!c.edges[d]) continue; const n = byXY.get(`${c.x + DIRS[d].dx},${c.y + DIRS[d].dy}`); if (!n || prev.has(n.id)) continue; prev.set(n.id, c.id); q.push(n); } }
  let fightsBeforeWorkshop = 0;
  for (let id = workshops[0]?.id; id && id !== topo.entrance; id = prev.get(id)) { const r = topo.rooms.find((x) => x.id === id); if (r.kind === 'combat' || r.kind === 'elite') fightsBeforeWorkshop++; }
  return {
    firstCombatTier: combats[0]?.tier || null,
    lateInOpening: combats.filter((r) => r.tier === 'late' && ratio(r) < 0.5).length,
    firstWorkshopRatio: workshops.length ? +ratio(workshops[0]).toFixed(2) : null,
    lastWorkshopRatio: workshops.length ? +ratio(workshops[workshops.length - 1]).toFixed(2) : null,
    elites: topo.rooms.filter((r) => r.kind === 'elite').length,
    eliteOnRoute: topo.rooms.filter((r) => r.kind === 'elite' && r.main).length,
    fightsBeforeWorkshop, emptyDeadEnds, tierOk,
    tiers: { early: combats.filter((r) => r.tier === 'early').length, mid: combats.filter((r) => r.tier === 'mid').length, late: combats.filter((r) => r.tier === 'late').length },
  };
}
function guideErrors(topo, def = null) {
  const g = guideStats(topo);
  const e = [];
  // Phase 07 (biome data guide): a late Workshop as the last preparation before the elite/boss.
  if (def?.guide?.lastWorkshopMin && !(g.lastWorkshopRatio >= def.guide.lastWorkshopMin)) e.push(`no late Workshop (${g.lastWorkshopRatio})`);
  if (!g.tierOk) e.push('combat tier not derived from distance');
  if (g.firstCombatTier && g.firstCombatTier !== 'early') e.push('first fight is not early tier');
  if (g.lateInOpening) e.push('late fight in the opening');
  if (g.firstWorkshopRatio === null || g.firstWorkshopRatio > GUIDE.workshopMax) e.push(`first Workshop too deep (${g.firstWorkshopRatio})`);
  if (g.fightsBeforeWorkshop > 1) e.push('more than one fight before the first Workshop');
  if (g.emptyDeadEnds > GUIDE.maxEmptyDeadEnds) e.push(`empty dead ends ${g.emptyDeadEnds}`);
  if (!g.tiers.early || !g.tiers.mid || !g.tiers.late) e.push('every tier needs at least one fight');
  return e;
}

export function topologyHash(topo) {
  return hashObject({
    v: topo.version,
    seed: topo.seed,
    biome: topo.biome,
    rooms: topo.rooms.map((r) => [r.x, r.y, edgesToMask(r.edges), r.kind, r.tier || '']),
    gates: topo.gates,
  });
}

/** Compact serialization for saves (topology is saved, not re-derived, so future generator changes cannot corrupt a run). */
export function packTopology(topo) {
  return {
    version: topo.version,
    seed: topo.seed,
    biome: topo.biome,
    attempt: topo.attempt,
    width: topo.width,
    height: topo.height,
    ...(topo.idPrefix ? { idPrefix: topo.idPrefix } : {}),
    entrance: topo.entrance,
    entranceFacing: topo.entranceFacing,
    boss: topo.boss,
    bossApproach: topo.bossApproach,
    gates: topo.gates.map((g) => ({ ...g })),
    rooms: topo.rooms.map((r) => [r.x, r.y, edgesToMask(r.edges), r.kind, r.tier || '', r.depth, r.main ? 1 : 0]),
    hash: topo.hash,
    loopsAdded: topo.loopsAdded,
  };
}

export function unpackTopology(p) {
  const topo = {
    version: p.version,
    seed: p.seed,
    biome: p.biome,
    attempt: p.attempt,
    width: p.width,
    height: p.height,
    ...(p.idPrefix ? { idPrefix: p.idPrefix } : {}),
    entrance: p.entrance,
    entranceFacing: p.entranceFacing,
    boss: p.boss,
    bossApproach: p.bossApproach,
    gates: p.gates.map((g) => ({ ...g })),
    rooms: p.rooms.map(([x, y, mask, kind, tier, depth, main]) => ({
      id: roomIdOf(x, y, p.idPrefix || ''), x, y, edges: maskToEdges(mask), kind, ...(tier ? { tier } : {}), depth, main: !!main,
    })),
    loopsAdded: p.loopsAdded,
  };
  topo.hash = topologyHash(topo);
  if (p.hash && p.hash !== topo.hash) throw new Error('topology hash mismatch');
  return topo;
}
