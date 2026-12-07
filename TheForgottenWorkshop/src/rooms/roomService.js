// Non-combat rooms (Safe Room, Event, Workshop) — the single authority for their domain state.
// Every resolution is an atomic transaction on RunState: validate -> compute -> commit, exactly once
// per room (run.roomState ledger), deterministic from (seed, room). Reload/revisit never re-rolls.
import { Rng, deriveSeed } from '../core/rng.js';
import { normalizeBundle, missing, spendBundle } from '../inventory/materialPool.js';
import { makeInstance, poolCards, canUpgradeCard } from '../cards/cardRegistry.js';
import { grantBundle, discoverBlueprints, blueprintCandidates } from '../combat/rewardAuthority.js';
import { nextUid } from '../combat/combatState.js';
import shEvents from '../../data/events/storage_halls.json';
import afEvents from '../../data/events/assembly_floor.json';

// Phase 07: event sets are per biome (biome.eventSet); ids are globally unique.
export const EVENT_SETS = { storage_halls: shEvents, assembly_floor: afEvents };
export const EVENT_DEFS = new Map(Object.values(EVENT_SETS).flatMap((set) => set.events.map((e) => [e.id, Object.freeze({ ...e, biome: set.biome })])));
export const SAFE_RULES = Object.fromEntries(Object.entries(EVENT_SETS).map(([b, set]) => [b, set.safeRoom]));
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
  if (!set) throw new Error('No event set for ' + biome);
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

/** Deterministic card an "upgradeCard" option improves: (seed, room) over the upgradable deck by uid. */
export function eventUpgradeTarget(run, roomId) {
  const cands = run.deck.filter((c) => canUpgradeCard(c)).sort((a, b) => a.uid.localeCompare(b.uid));
  if (!cands.length) return null;
  return new Rng(deriveSeed(run.seed, 'event_upgrade', roomId)).pick(cands);
}

/**
 * Exact, preview-able numbers for every option (what the UI shows is what resolution applies).
 * Phase 07: `cost` (materials paid atomically), `blueprint` (discovery rule key) and `upgradeCard`;
 * an option that cannot be paid / has nothing to give is `disabled` with a readable reason.
 */
export function eventOptionPreview(run, roomId, opt, character) {
  const e = opt.effects || {};
  const out = { id: opt.id, hpLoss: 0, heal: 0, materials: [], cost: [], card: null, blueprint: false, upgrade: null, disabled: null, noop: !Object.keys(e).length };
  if (e.hpLoss) out.hpLoss = Math.min(e.hpLoss, Math.max(0, run.player.hp - 1)); // nonlethal: never below 1 HP
  if (e.hpLoss) out.hpLossNominal = e.hpLoss;
  if (e.healPct) out.heal = Math.min(run.player.maxHp - run.player.hp, Math.max(e.healMin || 1, Math.floor(run.player.maxHp * e.healPct)));
  if (e.materials) out.materials = normalizeBundle(e.materials);
  if (e.card) out.card = eventCard(run, roomId, character.rewardPools || character.rewardPool);
  if (e.curse) out.curse = e.curse;
  if (e.cost) {
    out.cost = normalizeBundle(e.cost);
    const miss = missing(run.materials, out.cost);
    if (miss.length) out.disabled = { reason: 'need_materials', missing: miss };
  }
  if (e.blueprint) {
    out.blueprint = true;
    out.blueprintRule = e.blueprint;
    if (!out.disabled && !blueprintCandidates(run, e.blueprint).length) out.disabled = { reason: 'no_blueprint' };
  }
  if (e.upgradeCard) {
    const tgt = eventUpgradeTarget(run, roomId);
    out.upgrade = tgt ? { uid: tgt.uid, defId: tgt.defId } : null;
    if (!out.disabled && !tgt) out.disabled = { reason: 'no_upgradable_card' };
  }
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
 * Atomic event choice (Phase 06.1: materials go to the unlimited pool, so a choice never blocks).
 * Exactly-once: a resolved event rejects every further choice.
 */
export function chooseEvent(run, character, roomId, optionId) {
  const rec = run.roomState[roomId];
  if (!rec || rec.kind !== 'event') return { ok: false, reason: 'not_open' };
  if (rec.state === 'resolved') return { ok: false, reason: 'already_resolved' };
  const def = getEventDef(rec.eventId);
  const opt = def.options.find((o) => o.id === optionId);
  if (!opt) return { ok: false, reason: 'invalid_option' };
  const pv = eventOptionPreview(run, roomId, opt, character);
  if (pv.disabled) return { ok: false, reason: pv.disabled.reason, missing: pv.disabled.missing };
  // atomic: every check above passed, so the cost is paid and the rewards granted in one step
  if (pv.cost.length) { const r = spendBundle(run.materials, pv.cost); if (!r.ok) return { ok: false, reason: 'need_materials' }; }
  if (pv.materials.length) grantBundle(run, pv.materials);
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
  let blueprints = [];
  if (pv.blueprint) blueprints = discoverBlueprints(run, pv.blueprintRule, roomId).found;
  let upgraded = null;
  if (pv.upgrade) {
    const inst = run.deck.find((c) => c.uid === pv.upgrade.uid);
    inst.upgrade = 1;
    if (inst.bound && run.workshop?.items[inst.bound]?.boundCard) run.workshop.items[inst.bound].boundCard.upgrade = 1;
    upgraded = inst.defId;
  }
  rec.state = 'resolved';
  rec.choice = optionId;
  rec.pending = null;
  rec.result = { hpLoss: pv.hpLoss, heal: pv.heal, materials: pv.materials, cost: pv.cost, card: card ? card.defId : null, curse: curse ? curse.defId : null, blueprints, upgraded };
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
