// Deterministically pick seeds for browser tests from real generator output (no fixtures):
// MAIN  : Keeper's Gate reachable without crossing combat rooms, an early fight close by
// DUAL  : a 'mid' (2-enemy) combat room reachable without crossing other combat rooms
// TRIPLE: a 'late' (3-enemy) combat room reachable without crossing other combat rooms
// CACHE : a Material Cache room reachable without crossing combat rooms (Phase 03)
import { withViteNode } from './lib/viteNode.mjs';

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function pathAvoiding(topo, fromId, toId, blocked) {
  const at = new Map(topo.rooms.map((r) => [`${r.x},${r.y}`, r]));
  const byId = new Map(topo.rooms.map((r) => [r.id, r]));
  const prev = new Map([[fromId, null]]);
  const q = [byId.get(fromId)];
  while (q.length) {
    const c = q.shift();
    if (c.id === toId) break;
    for (let d = 0; d < 4; d++) {
      if (!c.edges[d]) continue;
      const n = at.get(`${c.x + DIRS[d][0]},${c.y + DIRS[d][1]}`);
      if (!n || prev.has(n.id) || n.kind === 'boss') continue;
      if (n.id !== toId && blocked.has(n.id)) continue;
      prev.set(n.id, { id: c.id, d });
      q.push(n);
    }
  }
  if (!prev.has(toId)) return null;
  const dirs = [];
  let cur = toId;
  while (prev.get(cur)) { const p = prev.get(cur); dirs.unshift(p.d); cur = p.id; }
  return dirs;
}

export async function findTestSeeds(root) {
  return withViteNode(root, async (load) => {
    const { generateDungeon } = await load('/src/dungeon/generator.js');
    const { getBiome } = await load('/src/core/contentRegistry.js');
    const { bindEncounter } = await load('/src/enemies/enemyRegistry.js');
    const biome = getBiome('storage_halls');
    const out = {};
    for (let i = 0; i < 600 && Object.keys(out).length < 8; i++) {
      const seed = `P02-${i}`;
      const topo = generateDungeon(seed, biome);
      const combats = topo.rooms.filter((r) => r.kind === 'combat');
      const blocked = new Set(combats.map((r) => r.id));
      const routes = combats.map((r) => ({ r, dirs: pathAvoiding(topo, topo.entrance, r.id, blocked), enc: bindEncounter(seed, 'storage_halls', r) })).filter((x) => x.dirs);
      const gate = pathAvoiding(topo, topo.entrance, topo.bossApproach, blocked);
      const early = routes.filter((x) => x.r.tier === 'early' && x.enc.enemies.length === 1 && x.dirs.length <= 4).sort((a, b) => a.dirs.length - b.dirs.length)[0];
      if (!out.MAIN && gate && early) out.MAIN = { seed, room: early.r.id, steps: early.dirs.length, encounter: early.enc.id, gateSteps: gate.length };
      const mid = routes.filter((x) => x.r.tier === 'mid' && x.enc.enemies.length === 2 && x.dirs.length <= 7).sort((a, b) => a.dirs.length - b.dirs.length)[0];
      if (!out.DUAL && mid) out.DUAL = { seed, room: mid.r.id, steps: mid.dirs.length, encounter: mid.enc.id };
      const late = routes.filter((x) => x.r.tier === 'late' && x.enc.enemies.length === 3 && x.dirs.length <= 9).sort((a, b) => a.dirs.length - b.dirs.length)[0];
      const caches = topo.rooms.filter((r) => r.kind === 'cache').map((r) => ({ r, dirs: pathAvoiding(topo, topo.entrance, r.id, blocked) })).filter((x) => x.dirs && x.dirs.length <= 8).sort((a, b) => a.dirs.length - b.dirs.length);
      if (!out.CACHE && caches[0]) out.CACHE = { seed, room: caches[0].r.id, steps: caches[0].dirs.length };
      // Phase 04: non-combat rooms and the elite, each reachable without crossing a combat room
      const near = (kind, max) => topo.rooms.filter((r) => r.kind === kind).map((r) => ({ r, dirs: pathAvoiding(topo, topo.entrance, r.id, blocked) })).filter((x) => x.dirs && x.dirs.length <= max).sort((a, b) => a.dirs.length - b.dirs.length)[0];
      for (const [key, kind, max] of [['ELITE', 'elite', 9], ['SAFE', 'safe', 6], ['EVENT', 'event', 6], ['WORKSHOP', 'workshop', 6]]) {
        const n = near(kind, max);
        if (!out[key] && n) out[key] = { seed, room: n.r.id, steps: n.dirs.length };
      }
      if (!out.TRIPLE && late) out.TRIPLE = { seed, room: late.r.id, steps: late.dirs.length, encounter: late.enc.id };
    }
    return out;
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const path = await import('node:path');
  console.log(JSON.stringify(await findTestSeeds(path.resolve(path.dirname(process.argv[1]), '..')), null, 1));
}
