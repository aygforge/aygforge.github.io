// Phase 07 continuous biome progression (one run, several biomes). The CURRENT biome's spatial state
// stays at the top level of the run (topology, pose, fog, rooms, gates) so every existing system keeps
// working unchanged; a completed biome is archived under run.biomeArchive[biomeId] with its summary.
// Everything the player owns (character, HP, deck + upgrades, equipment, Belt, Blueprints, materials,
// stats, gameplay RNG) carries over untouched. The transition is ONE domain command guarded by a
// ledger, so reload / double Continue can never duplicate it, its reward or its heal.
import { generateDungeon, packTopology } from '../dungeon/generator.js';
import { DungeonGridService } from '../dungeon/traversal.js';
import { getBiome, isPlayableBiome, biomeInfo } from '../core/contentRegistry.js';

/** Objective ledger key for "reach the boss gate" of a biome (Storage Halls keeps its 06.1 key). */
export const gateObjectiveKey = (biome) => (biome === 'storage_halls' ? 'p01_reach_keeper_gate' : `p07_reach_gate_${biome}`);

/** Where the run can go next from its current biome. Pure. */
export function transitionState(run) {
  const from = run.biome;
  const done = run.ledgers.biomes?.[from] || null;
  const def = getBiome(from);
  const next = done?.next?.biome || def.completion?.next || def.next || null;
  const transitioned = !!run.ledgers.transitions?.[from];
  const playable = !!next && isPlayableBiome(next);
  return {
    from, complete: !!done, next, nextPlayable: playable, transitioned,
    available: !!done && playable && !transitioned && !run.combat && !run.pending && run.status === 'active',
    lockedReason: !done ? 'biome_incomplete' : !next ? 'no_next' : !playable ? 'next_locked' : transitioned ? 'already_transitioned' : run.combat || run.pending ? 'in_combat' : null,
    fromInfo: biomeInfo(from), nextInfo: next ? biomeInfo(next) : null,
  };
}

/** Archive the finished biome (spatial state + summary) and enter the next biome at its entrance. */
export function advanceToBiome(run, { summary = null } = {}) {
  const st = transitionState(run);
  if (!st.available) return { ok: false, reason: st.lockedReason || 'unavailable' };
  const from = st.from, to = st.next;
  const nextDef = getBiome(to);
  run.biomeArchive = run.biomeArchive || {};
  run.biomeArchive[from] = {
    topology: run.topology, pose: { ...run.pose }, fog: run.fog, resolvedRooms: run.resolvedRooms, roomState: run.roomState,
    caches: run.caches, gates: run.gates || {}, summary: summary || null,
    exit: { hp: run.player.hp, maxHp: run.player.maxHp, steps: run.stats.steps, deckSize: run.deck.length },
  };
  // New biome: hidden-seed topology from its own deterministic sub-stream (biome id is part of the seed path).
  const topology = generateDungeon(run.seed, nextDef);
  const entrance = topology.rooms.find((r) => r.id === topology.entrance);
  run.biome = to;
  run.topology = packTopology(topology);
  run.pose = { x: entrance.x, y: entrance.y, facing: entrance.edges.findIndex(Boolean) };
  run.fog = { seen: [], visited: [] };
  run.resolvedRooms = [];
  run.roomState = {};
  run.caches = {};
  run.gates = {};
  run.ledgers.transitions = { ...(run.ledgers.transitions || {}), [from]: { to, steps: run.stats.steps, entryHp: run.player.hp } };
  new DungeonGridService(topology).reveal(run.fog, run.pose);
  return { ok: true, from, to, entryHp: run.player.hp };
}

/** Run-level biome position for the HUD ("2 / 4"). */
export function biomeProgress(run) {
  const info = biomeInfo(run.biome);
  return { index: info.index, total: info.total, completed: Object.keys(run.ledgers.biomes || {}) };
}
