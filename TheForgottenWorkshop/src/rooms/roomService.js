// Non-combat rooms (Safe Room, Event, Workshop) — the single authority for their domain state.
// Every resolution is an atomic transaction on RunState: validate -> compute -> commit, exactly once
// per room (run.roomState ledger), deterministic from (seed, room). Reload/revisit never re-rolls.
import { Rng, deriveSeed } from '../core/rng.js';
import { normalizeBundle, planAdd } from '../inventory/inventoryService.js';
import { makeInstance, poolCards } from '../cards/cardRegistry.js';
import { grantBundle, discoverBlueprints } from '../combat/rewardAuthority.js';
import { nextUid } from '../combat/combatState.js';
import eventsData from '../../data/events/storage_halls.json';

const EVENT_SETS = { storage_halls: eventsData };
export const EVENT_DEFS = new Map(eventsData.events.map((e) => [e.id, Object.freeze(e)]));
export const SAFE_RULES = { storage_halls: eventsData.safeRoom };
export function getEventDef(id) { const d = EVENT_DEFS.get(id); if (!d) throw new Error('Unknown event ' + id); return d; }

const bump = (run) => { run.stats.nonCombatResolved = (run.stats.nonCombatResolved || 0) + 1; };
const resolveRoom = (run, roomId) => { if (!run.resolvedRooms.includes(roomId)) run.resolvedRooms.push(roomId); };

// ------------------------------------------------------------------ Safe Room
export function restAmount(run, biome = run.biome) {
  const r = SAFE_RULES[biome];
  return Math.max(r.min, Math.floor(run.player.maxHp * r.healPct));
}
export function safeState(run, roomId) {
  const st = run.roomState[roomId];
  const used = !!st?.used;
  const full = run.player.hp >= run.player.maxHp;
  return { used, full, canRest: !used && !full, heal: Math.min(restAmount(run), run.player.maxHp - run.player.hp) };
}
/** Rest: one successful use per Safe Room; at full HP it is disabled and the use is NOT consumed. */
export function rest(run, roomId) {
  const s = safeState(run, roomId);
  if (s.used) return { ok: false, reason: 'already_used' };
  if (s.full) return { ok: false, reason: 'full_hp' };
  const before = run.player.hp;
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + restAmount(run));
  run.roomState[roomId] = { kind: 'safe', used: true, healed: run.player.hp - before };
  resolveRoom(run, roomId);
  bump(run);
  return { ok: true, healed: run.player.hp - before, hp: run.player.hp };
}

// ------------------------------------------------------------------ Events
/**
 * Deterministic event binding for ALL event rooms of a topology at once (independent of the order
 * rooms are explored): rooms sorted by id draw events by weight WITHOUT replacement, so two event
 * rooms in one run never show the same event while the pool lasts.
 */
export function eventBindings(seed, biome, topology) {
  const set = EVENT_SETS[biome];
  const rooms = topology.rooms.filter((r) => r.kind === 'event').map((r) => r.id).sort();
  const rng = new Rng(deriveSeed(seed, 'events', biome));
  let pool = [...set.events];
  const out = {};
  for (const id of rooms) {
    if (!pool.length) pool = [...set.events];
    const ev = rng.weighted(pool, (e) => e.weight || 1);
    out[id] = ev.id;
    pool = pool.filter((e) => e !== ev);
  }
  return out;
}

/** Card granted by "study"-type options: deterministic per (seed, room) from the reward pool. */
export function eventCard(run, roomId, pool) {
  const cands = poolCards(pool).filter((c) => ['common', 'uncommon'].includes(c.rarity));
  return new Rng(deriveSeed(run.seed, 'event_card', roomId)).pick(cands).id;
}

/** Exact, preview-able numbers for every option (what the UI shows is what resolution applies). */
export function eventOptionPreview(run, roomId, opt, character) {
  const e = opt.effects || {};
  const out = { id: opt.id, hpLoss: 0, heal: 0, materials: [], card: null, noop: !Object.keys(e).length };
  if (e.hpLoss) out.hpLoss = Math.min(e.hpLoss, Math.max(0, run.player.hp - 1)); // nonlethal: never below 1 HP
  if (e.hpLoss) out.hpLossNominal = e.hpLoss;
  if (e.healPct) out.heal = Math.min(run.player.maxHp - run.player.hp, Math.max(e.healMin || 1, Math.floor(run.player.maxHp * e.healPct)));
  if (e.materials) out.materials = normalizeBundle(e.materials);
  if (e.card) out.card = eventCard(run, roomId, character.rewardPools || character.rewardPool);
  if (e.curse) out.curse = e.curse;
  return out;
}

export function openEvent(run, roomId, topology) {
  const cur = run.roomState[roomId];
  if (cur) return { ok: true, record: cur, first: false };
  const eventId = eventBindings(run.seed, run.biome, topology)[roomId];
  if (!eventId) return { ok: false, reason: 'not_an_event_room' };
  const record = { kind: 'event', eventId, state: 'open', choice: null, pending: null };
  run.roomState[roomId] = record;
  return { ok: true, record, first: true };
}

/**
 * Atomic event choice. If the material reward does not fit, NOTHING is applied (no HP loss/heal/card)
 * and the transaction stays pending on the room; it can be completed after freeing space, or the
 * player can pick another option. Exactly-once: a resolved event rejects every further choice.
 */
export function chooseEvent(run, character, roomId, optionId) {
  const rec = run.roomState[roomId];
  if (!rec || rec.kind !== 'event') return { ok: false, reason: 'not_open' };
  if (rec.state === 'resolved') return { ok: false, reason: 'already_resolved' };
  const def = getEventDef(rec.eventId);
  const opt = def.options.find((o) => o.id === optionId);
  if (!opt) return { ok: false, reason: 'invalid_option' };
  const pv = eventOptionPreview(run, roomId, opt, character);
  if (pv.materials.length) {
    const plan = planAdd(run.inventory, pv.materials);
    if (!plan.ok) { rec.pending = { option: optionId, reason: 'inventory_full', missingSlots: plan.missingSlots }; return { ok: false, reason: 'inventory_full', missingSlots: plan.missingSlots }; }
    grantBundle(run, pv.materials);
  }
  if (pv.hpLoss) run.player.hp -= pv.hpLoss;
  if (pv.heal) run.player.hp = Math.min(run.player.maxHp, run.player.hp + pv.heal);
  let card = null;
  if (pv.card) {
    card = makeInstance(nextUid(run, 'c'), pv.card, 0);
    run.deck.push(card);
    (run.stats.cardsTaken = run.stats.cardsTaken || []).push(card.defId);
  }
  // Phase 06: risky event options may add a Curse (shown in the option preview before choosing).
  let curse = null;
  if (pv.curse) { curse = makeInstance(nextUid(run, 'c'), pv.curse, 0); run.deck.push(curse); }
  rec.state = 'resolved';
  rec.choice = optionId;
  rec.pending = null;
  rec.result = { hpLoss: pv.hpLoss, heal: pv.heal, materials: pv.materials, card: card ? card.defId : null, curse: curse ? curse.defId : null };
  run.ledgers.rewards[`ev_${roomId}`] = { state: 'claimed', option: optionId };
  resolveRoom(run, roomId);
  bump(run);
  return { ok: true, result: rec.result, eventId: rec.eventId, option: optionId };
}

// ------------------------------------------------------------------ Workshop (shell)
/** Workshop is revisitable and never exhausted; Phase 04 only records visits (crafting = Phase 05). */
export function visitWorkshop(run, roomId) {
  const rec = run.roomState[roomId] || { kind: 'workshop', visits: 0 };
  rec.visits += 1;
  // Phase 05: the first visit of each Workshop reveals a schematic pinned to its board (exactly once).
  const found = rec.visits === 1 ? discoverBlueprints(run, 'workshopFirstVisit', roomId).found : [];
  if (found.length) rec.blueprints = found;
  run.roomState[roomId] = rec;
  return { ok: true, record: rec, found };
}
