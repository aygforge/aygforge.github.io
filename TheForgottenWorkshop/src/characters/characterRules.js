// Phase 06 · generic character mechanics. Every character runs on the SAME combat resolver; what
// differs is data (data/characters/<id>.json): the character resource and its lifecycle, an optional
// Main Mechanism and the Program Queue. This module owns those state transitions; the
// EffectResolver calls it from its opcodes and CombatService from the turn lifecycle.
//
// Resource lifecycle (CharacterDef.resource):
//   id             state key on combat.player (thread | windup | sharpness)
//   max            cap (equipment may raise it: rules.<id>Max)
//   startOfCombat  value at combat start; resetAfterCombat: the value never leaves the combat
//   overflow       'cap'  -> excess is lost
//                  'jam'  -> excess is lost AND a running Main Mechanism jams (Clockmaker)
//   dullOnKeen     Sharpness lost after a card with a Keen effect resolves (Carver)
import { emit, nextUid, enemyByUid, livingEnemies } from '../combat/combatState.js';
import { findPart } from '../salvage/partRules.js';
import { getCardDef } from '../cards/cardRegistry.js';
import { addStatus, getStatusDef, stacks } from '../combat/statusRules.js';

export const RESOURCE_IDS = ['thread', 'windup', 'sharpness'];

export const resId = (c) => c.rules.resource || 'thread';
export const resValue = (c, id = resId(c)) => c.player[id] || 0;
export const resMax = (c, id = resId(c)) => c.rules[`${id}Max`] ?? 0;

/** Combat-rule snapshot of the character resource (stored on combat.rules). */
export function resourceRules(character) {
  const r = character.resource;
  const out = { resource: r.id, resourceOverflow: r.overflow || 'cap', [`${r.id}Max`]: r.max, [`${r.id}Start`]: r.startOfCombat };
  if (r.dullOnKeen) out.dullOnKeen = r.dullOnKeen;
  return out;
}

/** Initial combat.player fields owned by the character (resource, mechanism, queue, combo counter). */
export function characterCombatState(character, rules) {
  return {
    [rules.resource]: rules[`${rules.resource}Start`],
    turnPlays: 0,
    program: [],
    mechanism: character.mechanism ? { state: character.mechanism.startState || 'running', jams: 0 } : null,
  };
}

/**
 * Change the character resource by `delta`. Gains are capped at max; with overflow 'jam' any excess
 * jams a running mechanism. Spending never goes below 0. Emits player:resource (and the legacy
 * thread:changed for Thread). Returns the applied delta.
 */
export function changeRes(ctx, id, delta, reason = null) {
  const c = ctx.combat;
  if (!delta) return 0;
  const before = resValue(c, id);
  const max = resMax(c, id);
  let next = Math.max(0, before + delta);
  let overflow = 0;
  if (next > max) { overflow = next - max; next = max; }
  c.player[id] = next;
  const applied = next - before;
  if (applied || overflow) {
    emit(ctx, 'player:resource', { res: id, delta: applied, value: next, max, overflow, reason });
    if (id === 'thread' && applied) emit(ctx, 'thread:changed', { delta: applied, thread: next });
  }
  if (overflow > 0 && c.rules.resourceOverflow === 'jam' && id === resId(c)) jamMechanism(ctx, 'overflow');
  return applied;
}

// ------------------------------------------------------------------ Main Mechanism (Clockmaker)
export function mechanismState(c) { return c.player.mechanism?.state || null; }

export function jamMechanism(ctx, reason) {
  const c = ctx.combat;
  const m = c.player.mechanism;
  if (!m || m.state === 'jammed') return false;
  const guard = c.player.mods?.jamGuard || 0;
  if (guard > (c.player.jamGuarded || 0)) {
    c.player.jamGuarded = (c.player.jamGuarded || 0) + 1;
    emit(ctx, 'mechanism:guarded', { reason });
    return false;
  }
  m.state = 'jammed';
  m.jams = (m.jams || 0) + 1;
  emit(ctx, 'mechanism:changed', { state: 'jammed', reason, jams: m.jams });
  // A jam always puts one Stuck Gear in hand (or discard at hand cap): the in-deck way to repair.
  const card = ctx.character.mechanism?.jamCard;
  if (card) {
    getCardDef(card);
    const uid = nextUid(ctx.run, 'c');
    c.cards[uid] = { uid, defId: card, upgrade: 0, costMod: 0, temporary: true };
    const pile = c.piles.hand.length >= c.rules.handCap ? 'discard' : 'hand';
    c.piles[pile].push(uid);
    emit(ctx, 'card:created', { uid, defId: card, pile, by: 'mechanism' });
  }
  return true;
}

export function repairMechanism(ctx, reason = 'card') {
  const m = ctx.combat.player.mechanism;
  if (!m || m.state === 'running') return false;
  m.state = 'running';
  emit(ctx, 'mechanism:changed', { state: 'running', reason, jams: m.jams });
  return true;
}

/** Player turn start: a running mechanism winds itself (may overflow -> jam). */
export function mechanismTurnStart(ctx) {
  const c = ctx.combat;
  const m = c.player.mechanism;
  if (!m || m.state !== 'running') return;
  const n = (ctx.character.mechanism?.windPerTurn || 0) + (c.player.mods?.windPerTurn || 0);
  if (n > 0) changeRes(ctx, resId(c), n, 'mechanism');
}

// ------------------------------------------------------------------ Program Queue (Clockmaker)
/**
 * Schedule a payload. Entry = { id, source (card uid), defId, target {enemy, part}, delay, trigger,
 * seq, fallback, refund, payload }. `delay` counts ticks of `trigger` ('turn_start' | 'turn_end').
 */
export function scheduleProgram(ctx, eff, src) {
  const c = ctx.combat;
  c.programSeq = (c.programSeq || 0) + 1;
  const entry = {
    id: nextUid(ctx.run, 'pg'),
    source: src.cardUid || null,
    defId: src.cardUid ? c.cards[src.cardUid]?.defId || null : null,
    target: { enemy: src.targetId || null, part: src.targetPart || null },
    delay: Math.max(1, eff.delay ?? 1),
    trigger: eff.trigger || 'turn_start',
    seq: c.programSeq,
    fallback: eff.fallback || 'fizzle',
    refund: eff.refund || 0,
    payload: eff.effects,
  };
  c.player.program.push(entry);
  emit(ctx, 'program:added', { entry: { ...entry, payload: undefined }, queue: c.player.program.length });
  return entry;
}

/** Validate an entry's target at execution time; returns the src to run with or null (cancelled). */
function programTarget(ctx, entry) {
  const c = ctx.combat;
  const { enemy, part } = entry.target;
  if (!enemy && !part) return { ok: true, targetId: null, targetPart: null };
  const e = enemy && enemyByUid(c, enemy);
  if (part) {
    const f = findPart(c, part);
    if (f && f.enemy.alive && f.part.state !== 'removed') return { ok: true, targetId: f.enemy.uid, targetPart: part };
    if (entry.fallback === 'body' && e && e.alive) return { ok: true, targetId: e.uid, targetPart: null, fallback: 'body' };
  } else if (e && e.alive) return { ok: true, targetId: e.uid, targetPart: null };
  if (entry.fallback === 'front') {
    const f = livingEnemies(c)[0];
    if (f) return { ok: true, targetId: f.uid, targetPart: null, fallback: 'front' };
  }
  return { ok: false, reason: part ? 'part_gone' : 'target_gone' };
}

/** Remove the entry FIRST (exactly-once even if its payload ends the combat), then resolve it. */
export function executeProgram(ctx, entry, resolveEffects, how = 'scheduled') {
  const c = ctx.combat;
  const i = c.player.program.findIndex((x) => x.id === entry.id);
  if (i < 0) return;
  c.player.program.splice(i, 1);
  const t = programTarget(ctx, entry);
  if (!t.ok) {
    emit(ctx, 'program:fizzled', { id: entry.id, defId: entry.defId, reason: t.reason, refund: entry.refund });
    if (entry.refund) changeRes(ctx, resId(c), entry.refund, 'program_refund');
    return;
  }
  emit(ctx, 'program:executed', { id: entry.id, defId: entry.defId, how, target: t.targetId, part: t.targetPart, fallback: t.fallback || null });
  resolveEffects(ctx, entry.payload, { id: 'player', side: 'player', targetId: t.targetId, targetPart: t.targetPart, cardUid: entry.source, programmed: true });
}

/** Tick every entry with this trigger by `n`; due entries execute in scheduled order. */
export function tickProgram(ctx, trigger, resolveEffects, n = 1) {
  const c = ctx.combat;
  const q = c.player.program;
  if (!q?.length) return;
  for (const e of q) if (e.trigger === trigger || trigger === 'any') e.delay = Math.max(0, e.delay - n);
  emit(ctx, 'program:ticked', { trigger, queue: q.map((e) => ({ id: e.id, delay: e.delay })) });
  const due = q.filter((e) => e.delay <= 0).sort((a, b) => a.seq - b.seq);
  for (const e of due) { if (c.status !== 'active') return; executeProgram(ctx, e, resolveEffects); }
}

/** Early activation: the `count` soonest entries (lowest delay, then order) fire now. */
export function triggerProgramEarly(ctx, count, resolveEffects) {
  const c = ctx.combat;
  const picks = [...c.player.program].sort((a, b) => a.delay - b.delay || a.seq - b.seq).slice(0, count);
  if (!picks.length) { emit(ctx, 'program:empty', {}); return; }
  for (const e of picks) { if (c.status !== 'active') return; executeProgram(ctx, e, resolveEffects, 'early'); }
}

export function cancelProgram(ctx, which = 'newest', refund = 0) {
  const c = ctx.combat;
  const q = c.player.program;
  if (!q.length) { emit(ctx, 'program:empty', {}); return; }
  const e = which === 'oldest' ? [...q].sort((a, b) => a.seq - b.seq)[0] : [...q].sort((a, b) => b.seq - a.seq)[0];
  q.splice(q.indexOf(e), 1);
  emit(ctx, 'program:cancelled', { id: e.id, defId: e.defId, refund });
  if (refund) changeRes(ctx, resId(c), refund, 'program_cancel');
}

// ------------------------------------------------------------------ Carve Marks (Carver)
// Carve Mark is a central status (statuses.json, scope 'part') stored on the PartInstance itself,
// so it follows the part's stable pid — never the enemy, never a slot index.
export const partMarks = (part) => stacks(part?.statuses, 'carve_mark');

export function markPart(ctx, pid, n) {
  const f = findPart(ctx.combat, pid);
  if (!f || !f.enemy.alive || f.part.state === 'removed') return 0;
  f.part.statuses = f.part.statuses || {};
  const cap = getStatusDef('carve_mark').params.maxStacks;
  const room = Math.max(0, cap - partMarks(f.part));
  const add = Math.min(room, n);
  if (add > 0) addStatus(f.part.statuses, 'carve_mark', add);
  emit(ctx, 'part:marked', { pid, enemy: f.enemy.uid, marks: partMarks(f.part), added: add });
  return add;
}

export function clearMarks(ctx, pid, reason) {
  const f = findPart(ctx.combat, pid);
  const n = partMarks(f?.part);
  if (!n) return 0;
  delete f.part.statuses.carve_mark;
  emit(ctx, 'part:marks_cleared', { pid, enemy: f.enemy.uid, removed: n, reason });
  return n;
}

export const markParams = () => getStatusDef('carve_mark').params;

/** Does a card definition carry a Keen effect (Sharpness-eligible)? Nested if/then included. */
export function hasKeen(effects) {
  for (const e of effects || []) {
    if (e.keen) return true;
    if (e.then && hasKeen(e.then)) return true;
    if (e.else && hasKeen(e.else)) return true;
  }
  return false;
}
