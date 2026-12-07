// Phase 06.1 generator check on the same 30 QA seeds as tests/unit/generator.test.js (NOT runs: topology only).
// Output: tests/output/p061_generator_guide.json
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from '../lib/viteNode.mjs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
await withViteNode(root, async (load) => {
  const { generateDungeon, guideStats, topologyStats } = await load('/src/dungeon/generator.js');
  const { getBiome } = await load('/src/core/contentRegistry.js');
  const biome = getBiome('storage_halls');
  const rows = [];
  for (let i = 0; i < 30; i++) {
    const seed = `QA-${String(i).padStart(3, '0')}`;
    const t = generateDungeon(seed, biome);
    const g = guideStats(t); const s = topologyStats(t);
    rows.push({ seed, attempt: t.attempt, rooms: t.rooms.length, cycles: s.cycles, deadEnds: s.shapes.dead_end, ...g, tiers: undefined });
  }
  const avg = (k) => +(rows.reduce((n, r) => n + r[k], 0) / rows.length).toFixed(2);
  const sum = { seeds: rows.length, firstCombatEarly: rows.filter((r) => r.firstCombatTier === 'early').length, lateInOpening: rows.reduce((n, r) => n + r.lateInOpening, 0), maxFightsBeforeWorkshop: Math.max(...rows.map((r) => r.fightsBeforeWorkshop)), avgFirstWorkshopRatio: avg('firstWorkshopRatio'), maxFirstWorkshopRatio: Math.max(...rows.map((r) => r.firstWorkshopRatio)), tierOk: rows.filter((r) => r.tierOk).length, emptyDeadEnds: avg('emptyDeadEnds'), avgRooms: avg('rooms'), avgCycles: avg('cycles'), maxAttempt: Math.max(...rows.map((r) => r.attempt)) };
  fs.writeFileSync(path.join(root, 'tests/output/p061_generator_guide.json'), JSON.stringify({ note: 'Topology-only check (no runs).', summary: sum, rows }, null, 1));
  console.log(JSON.stringify(sum));
});
