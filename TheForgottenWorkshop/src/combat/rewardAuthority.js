// RewardAuthority: the single canonical authority for combat rewards (card offer + battle materials +
// Smart Salvage bonus + enemy Blueprint discovery), Material Cache rewards and the boss partial heal.
// Everything is rolled once from seeds derived from (run seed, source id), stored as records and
// granted exactly once through ledgers. Phase 06.1: the material pool has no capacity, so battle
// materials enter the pool at victory (no pending loot, no inventory screen).
import { Rng, deriveSeed } from '../core/rng.js';
import { poolCards, makeInstance } from '../cards/cardRegistry.js';
import { nextUid } from './combatState.js';
import { getEnemyDef, BIOME_REWARDS } from '../enemies/enemyRegistry.js';
import { salvageCap } from '../salvage/mechanismRules.js';
import { addBundle, normalizeBundle } from '../inventory/materialPool.js';
import cacheTable from '../../data/loot/storage_halls_cache.json';
import afCacheTable from '../../data/loot/assembly_floor_cache.json';
import { blueprintsFor, WORKSHOP_RULES } from '../workshop/workshopData.js';

const RARITY_WEIGHT = { common: 3, uncommon: 1.2, rare: 0.45 }; // Phase 04: rare cards exist now
export const CACHE_TABLES = { storage_halls: cacheTable, assembly_floor: afCacheTable };

export function rollCardOffer(seed, sourceId, pool, count = 3, weights = RARITY_WEIGHT) {
  const rng = new Rng(deriveSeed(seed, 'reward', 'cards', sourceId));
  const candidates = poolCards(pool).filter((c) => weights[c.rarity] > 0);
  const picks = [];
  while (picks.length < count && picks.length < candidates.length) {
    const left = candidates.filter((c) => !picks.includes(c.id));
    picks.push(rng.weighted(left, (c) => weights[c.rarity]).id);
  }
  return picks;
}

/**
 * Battle materials: base loot for every defeated primary enemy + its Smart Salvage bonus entries
 * (one per salvage point, bounded by the enemy's bonus table) + enemy Blueprint discovery when the
 * enemy's stated condition was met. Supports have no loot. Deterministic per (seed, room, enemy).
 */
export function computeBattleLoot(run) {
  const c = run.combat;
  const lines = [];
  const blueprintChecks = [];
  for (const e of c.enemies) {
    const def = getEnemyDef(e.defId);
    if (e.primary === false) continue; // supports: no independent loot or reward (GDD)
    if (def.loot?.body) {
      const rng = new Rng(deriveSeed(run.seed, 'loot', 'body', c.roomId, e.uid));
      for (let i = 0; i < (def.loot.body.picks || 1); i++) lines.push({ source: 'base', enemy: e.uid, enemyDef: e.defId, items: normalizeBundle(rng.weighted(def.loot.body.entries).items) });
    }
    const n = Math.min(e.salvage || 0, salvageCap(e.defId));
    for (let i = 0; i < n; i++) lines.push({ source: 'salvage', enemy: e.uid, enemyDef: e.defId, point: i + 1, items: normalizeBundle(def.loot.bonus[i]) });
    const bp = def.loot?.blueprint;
    if (bp) {
      const met = bp.when === 'victory' || (bp.when === 'salvage' && n >= salvageCap(e.defId)) || (bp.when === 'disabled' && (e.mechs || []).some((m) => m.state === 'disabled'));
      blueprintChecks.push({ enemy: e.uid, enemyDef: e.defId, when: bp.when, met });
    }
  }
  return { lines, blueprintChecks };
}

/** First eligible (character + run-available) undiscovered blueprint from the enemy's themed list. */
export function enemyBlueprintFor(run, enemyDefId) {
  const bp = getEnemyDef(enemyDefId).loot?.blueprint;
  if (!bp || !run.workshop) return null;
  const mine = new Set(blueprintsFor(run.character).map((b) => b.id));
  return bp.ids.find((id) => mine.has(id) && !run.workshop.blueprints.includes(id)) || null;
}

/** Victory: create the combined reward record and grant materials/blueprints/heal exactly once. */
export function offerCombatReward(run, character, sourceId) {
  const id = `rw_${sourceId}`;
  if (run.ledgers.rewards[`${id}:card`] || run.ledgers.rewards[id]) return { record: null };
  if (run.pending && run.pending.id === id) return { record: run.pending };
  const loot = computeBattleLoot(run);
  // Elite / boss context reward (data: enemies/<biome>.json "rewards"): a base material bundle on top.
  const context = run.combat?.context || 'normal';
  const ctxReward = context !== 'normal' ? BIOME_REWARDS[run.biome]?.[context] : null;
  if (ctxReward?.materials?.length) loot.lines.push({ source: context, items: normalizeBundle(ctxReward.materials) });
  // Enemy-specific Blueprint discovery (condition known in advance; never another artisan's; once).
  const blueprints = [];
  for (const chk of loot.blueprintChecks) {
    if (!chk.met) continue;
    const key = `bp_enemy_${sourceId}_${chk.enemy}`;
    if (run.ledgers.rewards[key]) continue;
    const found = enemyBlueprintFor(run, chk.enemyDef);
    if (found) {
      run.workshop.blueprints.push(found);
      run.workshop.discovered[found] = { source: 'enemy', sourceId, enemy: chk.enemyDef, when: chk.when };
      blueprints.push({ id: found, enemyDef: chk.enemyDef, when: chk.when });
    } else {
      const alt = getEnemyDef(chk.enemyDef).loot.blueprint.known || [];
      if (alt.length) loot.lines.push({ source: 'blueprint_known', enemy: chk.enemy, enemyDef: chk.enemyDef, items: normalizeBundle(alt) });
    }
    run.ledgers.rewards[key] = { state: 'claimed', blueprint: found || null };
  }
  if (context === 'elite') for (const b of discoverBlueprints(run, 'eliteVictory', sourceId).found) blueprints.push({ id: b, enemyDef: null, when: 'elite' });
  const bundle = normalizeBundle(loot.lines.flatMap((l) => l.items));
  // Materials enter the pool now (no capacity) — once, by ledger.
  const matKey = `${id}:materials`;
  if (bundle.length && !run.ledgers.rewards[matKey]) { grantBundle(run, bundle); run.ledgers.rewards[matKey] = { state: 'claimed', via: 'victory' }; }
  // Boss: partial healing (data healPct of MISSING HP, floor, min 1 if any missing), exactly once.
  let heal = null;
  if (ctxReward?.healPct && !run.ledgers.rewards[`${id}:heal`]) {
    const miss = run.player.maxHp - run.player.hp;
    const amount = miss > 0 ? Math.max(1, Math.floor((miss * ctxReward.healPct) / 100)) : 0;
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + amount);
    run.ledgers.rewards[`${id}:heal`] = { state: 'claimed', amount };
    heal = { pct: ctxReward.healPct, amount, missing: miss };
  }
  const record = {
    id, kind: 'combat', sourceId, context, state: 'offered', revision: 1,
    options: rollCardOffer(run.seed, sourceId, character.rewardPools || character.rewardPool, ctxReward?.cards || 3, ctxReward?.rarityWeights || RARITY_WEIGHT), selected: null,
    materials: { id: matKey, state: bundle.length ? 'claimed' : 'none', bundle, lines: loot.lines },
    completion: ctxReward?.completionFlag ? { flag: ctxReward.completionFlag, next: ctxReward.next } : null,
    blueprints, heal,
  };
  run.pending = record;
  return { record };
}

const claimedKey = (run, key) => !!run.ledgers.rewards[key];

/** The one place reward materials enter the pool: add + run statistics. */
export function grantBundle(run, bundle) {
  const r = addBundle(run.materials, bundle);
  const st = run.stats;
  st.materials = st.materials || {};
  for (const { material, qty } of r.bundle) st.materials[material] = (st.materials[material] || 0) + qty;
  return r;
}

/** Card pick (index) or 'skip'. Materials were already granted at victory. */
export function resolveReward(run, choice) {
  const p = run.pending;
  if (!p || p.state !== 'offered') return { ok: false, reason: 'no_pending_reward' };
  const cardKey = p.kind === 'combat' ? `${p.id}:card` : p.id;
  if (run.ledgers.rewards[cardKey]) return { ok: false, reason: 'already_claimed' };
  let card = null;
  if (choice !== 'skip') {
    if (!Number.isInteger(choice) || choice < 0 || choice >= p.options.length) return { ok: false, reason: 'invalid_choice' };
    card = makeInstance(nextUid(run, 'c'), p.options[choice], 0);
    run.deck.push(card);
  }
  run.ledgers.rewards[cardKey] = { state: choice === 'skip' ? 'skipped' : 'claimed', card: card ? card.defId : null, uid: card ? card.uid : null };
  const done = { ...p, state: choice === 'skip' ? 'skipped' : 'claimed', selected: choice, revision: p.revision + 1 };
  run.pending = null;
  return { ok: true, record: done, card };
}

// ------------------------------------------------------------------ Material Cache rooms
export function rollCacheReward(seed, biome, roomId) {
  const table = CACHE_TABLES[biome];
  if (!table) throw new Error('No cache table for ' + biome);
  const rng = new Rng(deriveSeed(seed, 'cache', biome, roomId));
  const items = [];
  for (let i = 0; i < table.picks; i++) { const e = rng.weighted(table.entries); items.push({ material: e.material, qty: e.qty }); }
  return normalizeBundle(items);
}

/** First open binds the canonical bundle to the room; reopening never re-rolls. */
export function openCache(run, roomId) {
  const rec = run.caches[roomId];
  if (rec) return { ok: true, record: rec, first: false };
  const record = { id: `cache_${roomId}`, roomId, state: 'opened', bundle: rollCacheReward(run.seed, run.biome, roomId) };
  record.blueprints = discoverBlueprints(run, 'cacheOpen', roomId).found; // tucked-away schematic
  run.caches[roomId] = record;
  return { ok: true, record, first: true };
}

export function claimCache(run, roomId) {
  const rec = run.caches[roomId];
  if (!rec || rec.state !== 'opened') return { ok: false, reason: rec ? 'already_claimed' : 'not_opened' };
  if (claimedKey(run, rec.id)) return { ok: false, reason: 'already_claimed' };
  grantBundle(run, rec.bundle);
  rec.state = 'claimed';
  run.ledgers.rewards[rec.id] = { state: 'claimed', via: 'cache' };
  if (!run.resolvedRooms.includes(roomId)) run.resolvedRooms.push(roomId);
  return { ok: true, bundle: rec.bundle };
}

// ------------------------------------------------------------------ Blueprint discovery (Phase 05)
/**
 * Deterministic run discovery: (seed, source, sourceId) picks undiscovered, run-available blueprints
 * of the source's tiers. Exactly once per source (ledger); no gameplay RNG stream is consumed.
 * Rule keys: workshopFirstVisit | cacheOpen | eliteVictory (data/workshop/rules.json).
 */
/** Undiscovered, run-available Blueprints a discovery rule could give in the current biome (sorted). */
export function blueprintCandidates(run, ruleKey) {
  const w = run.workshop;
  const rule = WORKSHOP_RULES.discovery[ruleKey];
  if (!w || !rule) return [];
  return blueprintsFor(run.character)
    .filter((b) => !w.blueprints.includes(b.id) && rule.tiers.includes(b.tier) && availableIn(b, run.biome))
    .sort((a, b) => a.id.localeCompare(b.id));
}
/** Blueprint availability metadata (Phase 07): which biomes may hand it out; absent = everywhere. */
export const availableIn = (bp, biome) => !bp.availability?.biomes || bp.availability.biomes.includes(biome);

export function discoverBlueprints(run, ruleKey, sourceId) {
  const w = run.workshop;
  const key = `bp_${ruleKey}_${sourceId}`;
  if (!w || run.ledgers.rewards[key]) return { ok: true, found: [], already: true };
  const rule = WORKSHOP_RULES.discovery[ruleKey];
  const pool = blueprintCandidates(run, ruleKey);
  const rng = new Rng(deriveSeed(run.seed, 'blueprint', ruleKey, sourceId));
  const found = [];
  for (let k = 0; k < rule.count && pool.length; k++) {
    const pick = rng.weighted(pool, (b) => (b.tier === 1 ? 3 : b.tier === 2 ? 2 : 1));
    pool.splice(pool.indexOf(pick), 1);
    found.push(pick.id);
  }
  for (const id of found) { w.blueprints.push(id); w.discovered[id] = { source: ruleKey, sourceId }; }
  run.ledgers.rewards[key] = { state: 'claimed', blueprints: found };
  return { ok: true, found };
}
