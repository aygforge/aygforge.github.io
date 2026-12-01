import { describe, it, expect } from 'vitest';
import { generateDungeon } from '../../src/dungeon/generator.js';
import { bindAll, bindRoom } from '../../src/dungeon/binding.js';
import { Rng } from '../../src/core/rng.js';
import biome from '../../data/biomes/storage_halls.json';
import decorSet from '../../data/biomes/storage_halls_decor.json';

describe('room & decor binding', () => {
  const seeds = Array.from({ length: 100 }, (_, i) => `BIND-${i}`);
  it('is identical for any exploration order (100 seeds, 3 random orders each)', () => {
    for (const seed of seeds) {
      const topo = generateDungeon(seed, biome);
      const base = JSON.stringify(bindAll(topo, decorSet));
      const ids = topo.rooms.map((r) => r.id);
      for (let k = 0; k < 3; k++) {
        const order = new Rng(`${seed}-order-${k}`).shuffle(ids);
        const shuffled = bindAll(topo, decorSet, order);
        const normalized = JSON.stringify(Object.fromEntries(ids.map((id) => [id, shuffled[id]])));
        expect(normalized).toBe(base);
      }
    }
  });
  it('depends only on (seed, coordinate): a room binds the same regardless of other rooms', () => {
    const topo = generateDungeon('BIND-X', biome);
    for (const r of topo.rooms) expect(JSON.stringify(bindRoom(topo.seed, topo.biome, r, decorSet))).toBe(JSON.stringify(bindRoom('BIND-X', 'storage_halls', { ...r }, decorSet)));
  });
  it('places decor only on closed walls / fully closed corners and never duplicates a decor on one tile', () => {
    for (const seed of seeds.slice(0, 40)) {
      const topo = generateDungeon(seed, biome);
      const all = bindAll(topo, decorSet);
      for (const r of topo.rooms) {
        const b = all[r.id];
        const seen = new Set();
        for (const p of b.decor) {
          if (p.anchor === 'wall' || p.anchor === 'wallHigh') expect(r.edges[p.side]).toBe(false);
          if (p.anchor === 'corner') { expect(r.edges[p.corner]).toBe(false); expect(r.edges[(p.corner + 1) % 4]).toBe(false); }
          if (!p.decorId.startsWith('center_') && p.decorId !== 'sh_wall_sconce') { expect(seen.has(p.decorId)).toBe(false); seen.add(p.decorId); }
        }
      }
    }
  });
  it('uses real variety: most decor types appear across a dungeon set', () => {
    const used = new Set();
    for (const seed of seeds.slice(0, 20)) {
      const topo = generateDungeon(seed, biome);
      for (const b of Object.values(bindAll(topo, decorSet))) for (const p of b.decor) used.add(p.decorId);
    }
    for (const d of decorSet.decor) expect(used.has(d.id)).toBe(true);
  });
  it('special rooms get a lantern and a centerpiece', () => {
    const topo = generateDungeon('BIND-LIGHT', biome);
    const all = bindAll(topo, decorSet);
    for (const r of topo.rooms.filter((q) => !['corridor', 'boss'].includes(q.kind))) {
      const b = all[r.id];
      if (r.edges.every(Boolean)) continue;
      expect(b.decor.some((p) => p.builder === 'sconce')).toBe(true);
      expect(b.decor.some((p) => p.decorId === `center_${r.kind}`)).toBe(true);
    }
  });
});
