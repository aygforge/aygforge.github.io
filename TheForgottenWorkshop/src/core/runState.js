// RunState: serializable expedition domain. Presentation never owns a copy of this.
import { generateDungeon, packTopology, unpackTopology } from '../dungeon/generator.js';
import { DungeonGridService } from '../dungeon/traversal.js';
import { Rng, deriveSeed } from './rng.js';
import { getBiome, getCharacter, isPlayableBiome, BIOME_ORDER } from './contentRegistry.js';
import { makeInstance } from '../cards/cardRegistry.js';
import { validateCombat } from '../combat/combatService.js';
import { createPool, validatePool } from '../inventory/materialPool.js';
import { createWorkshopState, validateWorkshop } from '../workshop/workshopService.js';

/** Starter deck instances with stable uids c1..cN (deterministic, order = data order). */
export function starterDeck(charDef) {
  const deck = [];
  let n = 1;
  for (const { card, count } of charDef.starterDeck) for (let i = 0; i < count; i++) deck.push(makeInstance(`c${n++}`, card));
  return deck;
}

export const RUN_VERSION = 7;

/** Run statistics used by the biome completion summary (all derived from committed domain events). */
export function emptyRunStats(now = 0) {
  return { steps: 0, turns: 0, interactions: 0, startedAt: now, playtimeMs: 0, combatTurns: 0, combats: { normal: 0, elite: 0, boss: 0 }, mechanisms: { disrupted: 0, disabled: 0 }, salvage: 0, materials: {}, blueprints: 0, cardsTaken: [], nonCombatResolved: 0 };
}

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
    player: { hp: charDef.baseStats.maxHp, maxHp: charDef.baseStats.maxHp, baseMaxHp: charDef.baseStats.maxHp },
    deck: starterDeck(charDef),
    nextUid: 0,
    materials: createPool(),
    caches: {},
    workshop: createWorkshopState(character),
    combat: null,
    pending: null,
    rngStates: { gameplay: new Rng(deriveSeed(seed, 'gameplay')).getState() },
    ledgers: { objectives: {}, rewards: {}, combats: {}, biomes: {} },
    roomState: {},
    resolvedRooms: [],
    stats: emptyRunStats(now),
    status: 'active',
  };
  run.nextUid = run.deck.length + 1;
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
  for (const k of ['seed', 'character', 'biome', 'topology', 'pose', 'fog', 'player', 'rngStates', 'ledgers', 'stats', 'deck']) {
    if (run[k] === undefined) errors.push(`run.${k} missing`);
  }
  if (errors.length) return errors;
  errors.push(...validateBiomeChain(run));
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
  if (!Array.isArray(run.deck) || !run.deck.length) errors.push('deck missing');
  if (!run.ledgers.rewards || !Array.isArray(run.resolvedRooms)) errors.push('ledgers missing');
  if (run.combat) errors.push(...validateCombat(run).map((e) => 'combat: ' + e));
  errors.push(...validatePool(run.materials).map((e) => 'materials: ' + e));
  if (typeof run.caches !== 'object') errors.push('loot records missing');
  if (run.pending && !run.pending.id) errors.push('invalid pending reward');
  errors.push(...validateWorkshop(run).map((e) => 'workshop: ' + e));
  return errors;
}

/**
 * Phase 07 multi-biome integrity: the current biome must be playable; every earlier biome in the run
 * order must be completed, transitioned exactly once (ledger) and archived. A save can never skip a
 * biome or claim a transition it did not earn.
 */
export function validateBiomeChain(run) {
  const errors = [];
  if (!isPlayableBiome(run.biome)) return [`biome ${run.biome} not playable`];
  const idx = BIOME_ORDER.indexOf(run.biome);
  const tr = run.ledgers.transitions || {};
  for (const [from, rec] of Object.entries(tr)) {
    if (!rec || typeof rec.to !== 'string') errors.push(`transition ${from} malformed`);
    else if (BIOME_ORDER.indexOf(rec.to) !== BIOME_ORDER.indexOf(from) + 1) errors.push(`transition ${from}->${rec.to} skips order`);
    if (!run.ledgers.biomes?.[from]) errors.push(`transition from incomplete biome ${from}`);
  }
  for (const prev of BIOME_ORDER.slice(0, Math.max(0, idx))) {
    if (!run.ledgers.biomes?.[prev]) errors.push(`earlier biome ${prev} not completed`);
    if (!tr[prev]) errors.push(`earlier biome ${prev} not transitioned`);
    if (!run.biomeArchive?.[prev]) errors.push(`earlier biome ${prev} not archived`);
  }
  for (const b of Object.keys(run.biomeArchive || {})) {
    if (BIOME_ORDER.indexOf(b) >= idx) errors.push(`archive for current/future biome ${b}`);
  }
  return errors;
}
