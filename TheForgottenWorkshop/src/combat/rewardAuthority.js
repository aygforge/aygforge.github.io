// RewardAuthority: the single canonical authority for combat rewards (card offer + battle salvage
// materials), pending loot and Material Cache rewards. Everything is rolled once from seeds derived
// from (run seed, source id), stored as records, and claimed exactly once through ledgers.
// Inventory insertion is atomic (InventoryService); a bundle that does not fit stays pending.
import { Rng, deriveSeed } from '../core/rng.js';
import { poolCards, makeInstance } from '../cards/cardRegistry.js';
import { nextUid } from './combatState.js';
import { getEnemyDef, BIOME_REWARDS } from '../enemies/enemyRegistry.js';
import { partDef } from '../salvage/partRules.js';
import { addBundleAtomic, normalizeBundle, matId } from '../inventory/inventoryService.js';
import cacheTable from '../../data/loot/storage_halls_cache.json';
import { blueprintsFor, WORKSHOP_RULES } from '../workshop/workshopData.js';

const RARITY_WEIGHT = { common: 3, uncommon: 1.2, rare: 0.45 }; // Phase 04: rare cards exist now
const CACHE_TABLES = { storage_halls: cacheTable };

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
 * Battle salvage: body loot for every defeated enemy + one loot line per part by its FINAL state
 * (removed beats broken -> never both). Pristine replaces the removal loot only under the
 * explicit content rule (removed while Exposed and never Broken). Deterministic per (seed, room).
 */
export function computeBattleLoot(run) {
  const c = run.combat;
  const lines = [];
  for (const e of c.enemies) {
    const def = getEnemyDef(e.defId);
    if (e.primary === false) continue; // supports: no independent loot or reward (GDD)
    if (!e.alive && def.loot?.body) {
      const rng = new Rng(deriveSeed(run.seed, 'loot', 'body', c.roomId, e.uid));
      for (let i = 0; i < (def.loot.body.picks || 1); i++) lines.push({ source: 'body', enemy: e.uid, enemyDef: e.defId, items: normalizeBundle(rng.weighted(def.loot.body.entries).items) });
    }
    for (const p of e.parts || []) {
      if (p.state === 'active') continue;
      const pd = partDef(e.defId, p.partId);
      const pristine = p.state === 'removed' && p.removedExposed && !p.everBroken && pd.loot.pristine;
      const items = pristine ? pd.loot.pristine : p.state === 'removed' ? pd.loot.removed : pd.loot.broken;
      lines.push({ source: 'part', enemy: e.uid, enemyDef: e.defId, partId: p.partId, outcome: p.state, pristine: !!pristine, items: normalizeBundle(items) });
    }
  }
  const bundle = lines.length ? normalizeBundle(lines.flatMap((l) => l.items)) : [];
  return { lines, bundle };
}

/** Victory: create the combined reward record (idempotent). */
export function offerCombatReward(run, character, sourceId) {
  const id = `rw_${sourceId}`;
  if (run.ledgers.rewards[`${id}:card`] || run.ledgers.rewards[id]) return { record: null };
  if (run.pending && run.pending.id === id) return { record: run.pending };
  const loot = computeBattleLoot(run);
  // Elite / boss context reward (data: enemies/<biome>.json "rewards"): a base material bundle on top
  // of the part salvage, and context card weights. Never multiplies part loot.
  const context = run.combat?.context || 'normal';
  const ctxReward = context !== 'normal' ? BIOME_REWARDS[run.biome]?.[context] : null;
  if (ctxReward?.materials?.length) loot.lines.push({ source: context, items: normalizeBundle(ctxReward.materials) });
  const bundle = loot.lines.length ? normalizeBundle(loot.lines.flatMap((l) => l.items)) : [];
  const record = {
    id, kind: 'combat', sourceId, context, state: 'offered', revision: 1,
    options: rollCardOffer(run.seed, sourceId, character.rewardPools || character.rewardPool, ctxReward?.cards || 3, ctxReward?.rarityWeights || RARITY_WEIGHT), selected: null,
    materials: { id: `${id}:materials`, state: bundle.length ? 'offered' : 'none', bundle, lines: loot.lines },
    completion: ctxReward?.completionFlag ? { flag: ctxReward.completionFlag, next: ctxReward.next } : null,
    blueprints: context === 'elite' ? discoverBlueprints(run, 'eliteVictory', sourceId).found : [],
  };
  run.pending = record;
  return { record };
}

const claimedKey = (run, key) => !!run.ledgers.rewards[key];

/** The one place materials enter the Satchel from rewards: atomic insert + run statistics. */
export function grantBundle(run, bundle) {
  const r = addBundleAtomic(run.inventory, bundle);
  if (!r.ok) return r;
  const st = run.stats;
  st.materials = st.materials || {};
  st.quality = st.quality || { damaged: 0, intact: 0, pristine: 0 };
  for (const { mat, qty } of normalizeBundle(bundle)) { st.materials[mat] = (st.materials[mat] || 0) + qty; const q = mat.split('_').pop(); st.quality[q] = (st.quality[q] || 0) + qty; }
  return r;
}

/** Take the battle materials into the inventory (atomic) — or leave them as pending loot. */
export function claimCombatMaterials(run) {
  const p = run.pending;
  if (!p || p.kind !== 'combat' || p.materials.state !== 'offered') return { ok: false, reason: 'no_materials' };
  if (claimedKey(run, p.materials.id)) return { ok: false, reason: 'already_claimed' };
  const r = grantBundle(run, p.materials.bundle);
  if (!r.ok) return { ok: false, reason: r.reason, missingSlots: r.missingSlots };
  run.ledgers.rewards[p.materials.id] = { state: 'claimed', via: 'victory' };
  p.materials = { ...p.materials, state: 'claimed' };
  p.revision++;
  return { ok: true, bundle: p.materials.bundle };
}

export function leaveCombatMaterials(run) {
  const p = run.pending;
  if (!p || p.kind !== 'combat' || p.materials.state !== 'offered') return { ok: false, reason: 'no_materials' };
  movePendingMaterials(run, p);
  return { ok: true };
}

function movePendingMaterials(run, p) {
  if (!run.pendingLoot.some((x) => x.id === p.materials.id)) run.pendingLoot.push({ id: p.materials.id, source: 'combat', sourceId: p.sourceId, bundle: p.materials.bundle });
  p.materials = { ...p.materials, state: 'pending' };
  p.revision++;
}

/** Card pick (index) or 'skip'. Unclaimed materials are never lost: they move to pending loot. */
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
  if (p.kind === 'combat' && p.materials.state === 'offered') movePendingMaterials(run, p);
  run.ledgers.rewards[cardKey] = { state: choice === 'skip' ? 'skipped' : 'claimed', card: card ? card.defId : null, uid: card ? card.uid : null };
  const done = { ...p, state: choice === 'skip' ? 'skipped' : 'claimed', selected: choice, revision: p.revision + 1 };
  run.pending = null;
  return { ok: true, record: done, card };
}

/** Claim a pending loot entry from the inventory screen (after freeing space). */
export function claimPendingLoot(run, lootId) {
  const i = run.pendingLoot.findIndex((x) => x.id === lootId);
  if (i < 0) return { ok: false, reason: 'no_such_loot' };
  if (claimedKey(run, lootId)) return { ok: false, reason: 'already_claimed' };
  const entry = run.pendingLoot[i];
  const r = grantBundle(run, entry.bundle);
  if (!r.ok) return { ok: false, reason: r.reason, missingSlots: r.missingSlots };
  run.pendingLoot.splice(i, 1);
  run.ledgers.rewards[lootId] = { state: 'claimed', via: 'pending' };
  return { ok: true, bundle: entry.bundle };
}

// ------------------------------------------------------------------ Material Cache rooms
export function rollCacheReward(seed, biome, roomId) {
  const table = CACHE_TABLES[biome];
  if (!table) throw new Error('No cache table for ' + biome);
  const rng = new Rng(deriveSeed(seed, 'cache', biome, roomId));
  const items = [];
  for (let i = 0; i < table.picks; i++) { const e = rng.weighted(table.entries); items.push({ mat: matId(e.material, table.quality), qty: e.qty }); }
  return normalizeBundle(items);
}

/** First open binds the canonical bundle to the room; reopening never re-rolls. */
export function openCache(run, roomId) {
  const rec = run.caches[roomId];
  if (rec) return { ok: true, record: rec, first: false };
  const record = { id: `cache_${roomId}`, roomId, state: 'opened', bundle: rollCacheReward(run.seed, run.biome, roomId) };
  record.blueprints = discoverBlueprints(run, 'cacheOpen', roomId).found; // tucked-away schematic (no Satchel space)
  run.caches[roomId] = record;
  return { ok: true, record, first: true };
}

export function claimCache(run, roomId) {
  const rec = run.caches[roomId];
  if (!rec || rec.state !== 'opened') return { ok: false, reason: rec ? 'already_claimed' : 'not_opened' };
  if (claimedKey(run, rec.id)) return { ok: false, reason: 'already_claimed' };
  const r = grantBundle(run, rec.bundle);
  if (!r.ok) return { ok: false, reason: r.reason, missingSlots: r.missingSlots };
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
export function discoverBlueprints(run, ruleKey, sourceId) {
  const w = run.workshop;
  const key = `bp_${ruleKey}_${sourceId}`;
  if (!w || run.ledgers.rewards[key]) return { ok: true, found: [], already: true };
  const rule = WORKSHOP_RULES.discovery[ruleKey];
  const pool = blueprintsFor(run.character).filter((b) => !w.blueprints.includes(b.id) && rule.tiers.includes(b.tier)).sort((a, b) => a.id.localeCompare(b.id));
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
