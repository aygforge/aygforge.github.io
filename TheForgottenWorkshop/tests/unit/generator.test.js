import { describe, it, expect, afterAll } from 'vitest';
import fs from 'node:fs';
import { generateDungeon, guideStats, validateTopology, topologyStats, packTopology, unpackTopology, GenerationError } from '../../src/dungeon/generator.js';
import { DIRS, opposite, cellKey, shapeOf } from '../../src/dungeon/grid.js';
import biome from '../../data/biomes/storage_halls.json';

const SEEDS = Array.from({ length: 30 }, (_, i) => `QA-${String(i).padStart(3, '0')}`);
const audit = [];

function bfs(topo, startId, { blockGate = false } = {}) {
  const byKey = new Map(topo.rooms.map((r) => [cellKey(r.x, r.y), r]));
  const start = topo.rooms.find((r) => r.id === startId);
  const seen = new Set([start.id]);
  const q = [start];
  while (q.length) {
    const c = q.shift();
    for (let d = 0; d < 4; d++) {
      if (!c.edges[d]) continue;
      const n = byKey.get(cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy));
      if (!n || seen.has(n.id)) continue;
      if (blockGate && topo.gates.some((g) => g.state !== 'open' && ((g.from === c.id && g.to === n.id) || (g.to === c.id && g.from === n.id)))) continue;
      seen.add(n.id); q.push(n);
    }
  }
  return seen;
}

describe(`dungeon generator over ${SEEDS.length} seeds`, () => {
  const results = SEEDS.map((seed) => {
    try {
      const topo = generateDungeon(seed, biome);
      return { seed, topo };
    } catch (e) {
      return { seed, error: e, failures: e.failures };
    }
  });
  afterAll(() => {
    fs.mkdirSync('tests/output', { recursive: true });
    fs.writeFileSync('tests/output/seed-audit.json', JSON.stringify({ generatedAt: new Date().toISOString(), seeds: audit }, null, 1));
  });

  it('every seed generates a valid topology (failed seeds are logged)', () => {
    for (const r of results) {
      if (r.error) audit.push({ seed: r.seed, ok: false, error: r.error.message, failures: r.failures });
      else {
        const st = topologyStats(r.topo);
        audit.push({ seed: r.seed, ok: true, attempt: r.topo.attempt, hash: r.topo.hash, ...st });
      }
    }
    const failed = results.filter((r) => r.error).map((r) => r.seed);
    expect(failed).toEqual([]);
  });

  it('edges are consistent (parity), no duplicate or out-of-bounds coordinates', () => {
    for (const { topo } of results) {
      const byKey = new Map();
      for (const r of topo.rooms) { expect(byKey.has(cellKey(r.x, r.y))).toBe(false); byKey.set(cellKey(r.x, r.y), r); }
      for (const r of topo.rooms) {
        expect(r.x >= 0 && r.y >= 0 && r.x < topo.width && r.y < topo.height).toBe(true);
        for (let d = 0; d < 4; d++) {
          if (!r.edges[d]) continue;
          const n = byKey.get(cellKey(r.x + DIRS[d].dx, r.y + DIRS[d].dy));
          expect(n).toBeTruthy();
          expect(n.edges[opposite(d)]).toBe(true);
        }
      }
    }
  });

  it('every room and the boss are reachable; only the boss lies behind the sealed gate', () => {
    for (const { topo } of results) {
      expect(bfs(topo, topo.entrance).size).toBe(topo.rooms.length);
      const open = bfs(topo, topo.entrance, { blockGate: true });
      expect(open.size).toBe(topo.rooms.length - 1);
      expect(open.has(topo.boss)).toBe(false);
      expect(open.has(topo.bossApproach)).toBe(true);
    }
  });

  it('has loops, branches, dead ends and all required tile shapes', () => {
    for (const { topo } of results) {
      const st = topologyStats(topo);
      expect(st.cycles).toBeGreaterThanOrEqual(biome.generator.loops.min);
      expect(st.branches).toBeGreaterThanOrEqual(2);
      expect(st.shapes.dead_end).toBeGreaterThanOrEqual(biome.generator.minDeadEnds);
      expect(st.shapes.straight).toBeGreaterThan(0);
      expect(st.shapes.turn).toBeGreaterThan(0);
      expect(st.shapes.tee).toBeGreaterThan(0);
      expect(topo.rooms.every((r) => shapeOf(r) !== 'isolated')).toBe(true);
    }
  });

  it('meets the Storage Halls room quota (B1) with early/mid/late combat tiers', () => {
    for (const { topo } of results) {
      const st = topologyStats(topo);
      for (const [k, q] of Object.entries(biome.quota)) {
        expect(st.kinds[k] || 0).toBeGreaterThanOrEqual(q.min);
        expect(st.kinds[k] || 0).toBeLessThanOrEqual(q.max);
      }
      const tiers = topo.rooms.filter((r) => r.kind === 'combat').map((r) => r.tier);
      for (const tier of ['early', 'mid', 'late']) expect(tiers).toContain(tier);
    }
  });

  it('Phase 06.1 guided progression: early first fight, no late fight in the opening, Workshop within reach (<=1 fight), tier by distance', () => {
    for (const { seed, topo } of results.filter((r) => r.topo)) {
      const g = guideStats(topo);
      expect(g.firstCombatTier, seed).toBe('early');
      expect(g.lateInOpening, seed).toBe(0);
      expect(g.fightsBeforeWorkshop, seed).toBeLessThanOrEqual(1);
      expect(g.firstWorkshopRatio, seed).toBeLessThanOrEqual(0.45);
      expect(g.tierOk, seed).toBe(true);
    }
  });

  it('is deterministic: same seed -> identical topology hash; seeds differ', () => {
    const hashes = new Set();
    for (const { seed, topo } of results) {
      expect(generateDungeon(seed, biome).hash).toBe(topo.hash);
      hashes.add(topo.hash);
    }
    expect(hashes.size).toBe(results.length);
  });

  it('pack/unpack round-trips and detects tampering', () => {
    for (const { topo } of results.slice(0, 20)) {
      const packed = JSON.parse(JSON.stringify(packTopology(topo)));
      const back = unpackTopology(packed);
      expect(back.hash).toBe(topo.hash);
      expect(validateTopology(back, biome).ok).toBe(true);
      packed.rooms[0][2] ^= 1;
      expect(() => unpackTopology(packed)).toThrow(/hash/);
    }
  });

  it('fails loudly (no silent fallback) when constraints are impossible', () => {
    const impossible = { ...biome, generator: { ...biome.generator, maxAttempts: 3, grid: { width: 3, height: 3 } } };
    expect(() => generateDungeon('X', impossible)).toThrow(GenerationError);
  });
});
