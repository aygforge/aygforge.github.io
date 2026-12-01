// RunState: serializable expedition domain. Presentation never owns a copy of this.
import { generateDungeon, packTopology, unpackTopology } from '../dungeon/generator.js';
import { DungeonGridService } from '../dungeon/traversal.js';
import { Rng, deriveSeed } from './rng.js';
import { getBiome, getCharacter } from './contentRegistry.js';

export const RUN_VERSION = 1;

export function createRun({ seed, character = 'tailor', biome = 'storage_halls', mode = 'expedition', now = 0 }) {
  const biomeDef = getBiome(biome);
  const charDef = getCharacter(character);
  const topology = generateDungeon(seed, biomeDef);
  const entrance = topology.rooms.find((r) => r.id === topology.entrance);
  // Entrance faces its first open edge so the very first view is down a corridor.
  const facing = entrance.edges.findIndex(Boolean);
  const run = {
    v: RUN_VERSION,
    id: `run_${seed}_${now.toString(36)}`,
    seed: String(seed),
    mode,
    character,
    biome,
    topology: packTopology(topology),
    pose: { x: entrance.x, y: entrance.y, facing },
    fog: { seen: [], visited: [] },
    player: { hp: charDef.baseStats.maxHp, maxHp: charDef.baseStats.maxHp },
    deck: [],
    inventory: null,
    equipment: null,
    combat: null,
    pending: null,
    rngStates: { gameplay: new Rng(deriveSeed(seed, 'gameplay')).getState() },
    ledgers: { objectives: {} },
    stats: { steps: 0, turns: 0, interactions: 0, startedAt: now, playtimeMs: 0 },
    status: 'active',
  };
  new DungeonGridService(topology).reveal(run.fog, run.pose);
  return run;
}

export function runTopology(run) {
  return unpackTopology(run.topology);
}

/** Structural validation for loaded/imported runs; returns list of errors. */
export function validateRun(run) {
  const errors = [];
  if (!run || typeof run !== 'object') return ['run missing'];
  if (run.v !== RUN_VERSION) errors.push(`run version ${run.v}`);
  for (const k of ['seed', 'character', 'biome', 'topology', 'pose', 'fog', 'player', 'rngStates', 'ledgers', 'stats']) {
    if (run[k] === undefined) errors.push(`run.${k} missing`);
  }
  if (errors.length) return errors;
  let topo;
  try { topo = unpackTopology(run.topology); } catch (e) { return [`topology: ${e.message}`]; }
  const svc = new DungeonGridService(topo);
  const { x, y, facing } = run.pose;
  if (!svc.room(x, y)) errors.push('pose not on a room');
  if (![0, 1, 2, 3].includes(facing)) errors.push('invalid facing');
  if (!(run.player.hp >= 0 && run.player.hp <= run.player.maxHp)) errors.push('invalid hp');
  if (!Array.isArray(run.fog.seen) || !Array.isArray(run.fog.visited)) errors.push('invalid fog');
  if (!Array.isArray(run.rngStates.gameplay) || run.rngStates.gameplay.length !== 4) errors.push('invalid rng state');
  return errors;
}
