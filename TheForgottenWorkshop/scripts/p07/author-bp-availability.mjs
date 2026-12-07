// Phase 07 Blueprint availability metadata, derived from data (never hand-typed): for every Blueprint,
// the biomes where it can be obtained and by which source (start, Workshop / cache / event discovery
// by tier, enemy loot by enemy id). Blueprint, recipe and product counts stay 60 / 60 / 60.
import fs from 'node:fs';
const read = (f) => JSON.parse(fs.readFileSync(new URL(`../../${f}`, import.meta.url)));
const bpDoc = read('data/workshop/blueprints.json');
const rules = read('data/workshop/rules.json');
const biomes = { storage_halls: read('data/enemies/storage_halls.json'), assembly_floor: read('data/enemies/assembly_floor.json') };
const discoveryByBiome = { storage_halls: ['workshopFirstVisit', 'cacheOpen', 'eliteVictory'], assembly_floor: ['workshopFirstVisit', 'cacheOpen', 'eliteVictory', 'eventFind'] };
for (const bp of bpDoc.blueprints) {
  const av = { biomes: [], sources: {} };
  for (const [biome, set] of Object.entries(biomes)) {
    const src = [];
    if (bp.discovery.start) src.push('start');
    for (const k of discoveryByBiome[biome]) if (rules.discovery[k]?.tiers.includes(bp.tier)) src.push(k);
    for (const e of set.enemies) if (e.loot?.blueprint?.ids?.includes(bp.id)) src.push(`enemy:${e.id}`);
    if (src.length) { av.biomes.push(biome); av.sources[biome] = src; }
  }
  av.firstBiome = av.biomes[0] || null;
  bp.availability = av;
}
fs.writeFileSync(new URL('../../data/workshop/blueprints.json', import.meta.url), JSON.stringify(bpDoc, null, 1) + '\n');
const only = (b) => bpDoc.blueprints.filter((x) => x.availability.biomes.length === 1 && x.availability.biomes[0] === b).length;
console.log(`${bpDoc.blueprints.length} blueprints; SH-only ${only('storage_halls')}, AF-only ${only('assembly_floor')}, none ${bpDoc.blueprints.filter((x) => !x.availability.biomes.length).length}`);
