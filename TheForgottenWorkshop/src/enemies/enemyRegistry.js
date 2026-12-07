// Enemy + encounter registry and deterministic encounter binding per combat room.
import storageHalls from '../../data/enemies/storage_halls.json';
import assemblyFloor from '../../data/enemies/assembly_floor.json';
import { Rng, deriveSeed } from '../core/rng.js';

const SETS = [storageHalls, assemblyFloor];
export const BIOME_REWARDS = Object.fromEntries(SETS.map((s) => [s.biome, s.rewards || {}]));
export const ENEMY_DEFS = new Map();
export const ENCOUNTERS = new Map();
for (const s of SETS) {
  for (const e of s.enemies) ENEMY_DEFS.set(e.id, Object.freeze({ ...e, biome: s.biome }));
  for (const enc of s.encounters) ENCOUNTERS.set(enc.id, Object.freeze({ ...enc, biome: s.biome }));
}
export function getEnemyDef(id) {
  const d = ENEMY_DEFS.get(id);
  if (!d) throw new Error('Unknown enemy ' + id);
  return d;
}
export function getEncounter(id) {
  const e = ENCOUNTERS.get(id);
  if (!e) throw new Error('Unknown encounter ' + id);
  return e;
}
export function getMove(enemyDefId, moveId) {
  const m = getEnemyDef(enemyDefId).moves.find((x) => x.id === moveId);
  if (!m) throw new Error(`Unknown move ${enemyDefId}.${moveId}`);
  return m;
}

/** Deterministic encounter for a combat room: depends only on (seed, biome, x, y, tier). */
export function bindEncounter(seed, biome, room) {
  // elite / boss rooms bind their context encounter; normal combat rooms draw from their tier by weight
  const context = room.kind === 'elite' ? 'elite' : room.kind === 'boss' ? 'boss' : 'normal';
  const pool = [...ENCOUNTERS.values()].filter((e) => e.biome === biome && (context === 'normal' ? e.context === 'normal' && e.tier === (room.tier || 'early') : e.context === context));
  if (!pool.length) throw new Error(`No encounter for ${biome}/${context}/${room.tier}`);
  // Phase 07: biomes with several elites give the objective elite and the optional side elite
  // DIFFERENT encounters (one deterministic permutation per run+biome; hidden seed).
  if (context === 'elite' && pool.length > 1 && (room.tier === 'objective' || room.tier === 'optional')) {
    const perm = new Rng(deriveSeed(seed, 'elite', biome)).shuffle([...pool].sort((a, b) => (a.id < b.id ? -1 : 1)));
    return perm[room.tier === 'objective' ? 0 : 1];
  }
  const rng = new Rng(deriveSeed(seed, 'encounter', biome, room.x, room.y));
  return rng.weighted(pool, (e) => e.weight || 1);
}
