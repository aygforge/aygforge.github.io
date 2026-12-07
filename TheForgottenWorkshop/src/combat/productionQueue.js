// Enemy-owned scheduled effects (Phase 07 "Production Queue"). Same principles as the Clockmaker
// Program Queue (characterRules.js) but owned by an EnemyInstance: every entry has an explicit
// countdown, is removed BEFORE it resolves (exactly once, also across save/reload), never outlives
// its owner, and is capped by EnemyDef.queue.cap. The player can only influence entries through
// Smart Salvage: a disrupted mechanism may `queueHold` (delay) an entry, a disabled one cancels it
// (the queued move becomes disabled) or downgrades it (damageDelta etc. on the queued move).
import { emit } from './combatState.js';
import { getEnemyDef, getMove } from '../enemies/enemyRegistry.js';
import { activeModifiers, isMoveDisabled, effectiveMoveEffects } from '../salvage/mechanismRules.js';

export const queueCap = (e) => getEnemyDef(e.defId).queue?.cap || 0;
export const queueOf = (e) => e.queue || [];
export const queueHas = (e, moveId) => queueOf(e).some((q) => q.move === moveId);
/** Is this queued move currently held (delayed) by a disrupted mechanism? */
export const queueHeld = (e, moveId) => activeModifiers(e).some((m) => m.type === 'queueHold' && m.move === moveId);

/** Enemy op `enqueue`: add a pending job (no duplicate of the same move, never above the cap). */
export function enqueue(ctx, e, eff) {
  e.queue = e.queue || [];
  if (queueHas(e, eff.move)) { emit(ctx, 'queue:duplicate', { actor: e.uid, move: eff.move }); return null; }
  if (e.queue.length >= queueCap(e)) { emit(ctx, 'queue:full', { actor: e.uid, move: eff.move }); return null; }
  e.queueSeq = (e.queueSeq || 0) + 1;
  const entry = { id: `${e.uid}.q${e.queueSeq}`, move: eff.move, left: Math.max(1, eff.countdown || 1), seq: e.queueSeq, fresh: true };
  e.queue.push(entry);
  emit(ctx, 'queue:added', { actor: e.uid, entry: { ...entry }, size: e.queue.length });
  return entry;
}

/**
 * After the owner's own scheduled action: each entry counts down by one (entries added during this
 * very action wait for the next one; held entries do not move). Due entries leave the queue first,
 * then resolve with the owner's CURRENT mechanism modifiers (cancelled if their move is disabled).
 */
export function tickQueue(ctx, e, resolveEffects) {
  const q = queueOf(e);
  if (!q.length) return;
  for (const entry of q) {
    if (entry.fresh) { delete entry.fresh; continue; }
    if (queueHeld(e, entry.move)) { emit(ctx, 'queue:held', { actor: e.uid, id: entry.id, move: entry.move, left: entry.left }); continue; }
    entry.left = Math.max(0, entry.left - 1);
  }
  emit(ctx, 'queue:ticked', { actor: e.uid, queue: q.map((x) => ({ id: x.id, move: x.move, left: x.left })) });
  const due = q.filter((x) => x.left <= 0).sort((a, b) => a.seq - b.seq);
  for (const entry of due) {
    if (ctx.combat.status !== 'active' || !e.alive) return;
    const i = e.queue.findIndex((x) => x.id === entry.id);
    if (i < 0) continue;
    e.queue.splice(i, 1);
    if (isMoveDisabled(e, entry.move)) { emit(ctx, 'queue:cancelled', { actor: e.uid, id: entry.id, move: entry.move, reason: 'disabled' }); continue; }
    emit(ctx, 'queue:resolved', { actor: e.uid, id: entry.id, move: entry.move });
    resolveEffects(ctx, effectiveMoveEffects(e, getMove(e.defId, entry.move)), { id: e.uid, side: 'enemy', queued: true });
  }
}

/** A mechanism became disabled: pending jobs whose move it disables are cancelled now (once). */
export function cancelDisabledEntries(ctx, e) {
  if (!e.queue?.length) return;
  for (const entry of [...e.queue]) {
    if (!isMoveDisabled(e, entry.move)) continue;
    e.queue.splice(e.queue.indexOf(entry), 1);
    emit(ctx, 'queue:cancelled', { actor: e.uid, id: entry.id, move: entry.move, reason: 'disabled' });
  }
}

/** Owner defeated / combat ended: nothing it scheduled can still resolve. */
export function clearQueue(ctx, e, reason = 'defeated') {
  if (!e.queue?.length) return;
  emit(ctx, 'queue:cleared', { actor: e.uid, count: e.queue.length, reason });
  e.queue = [];
}

/** Pure view of the queue for HUD/preview: countdown, held state and the effective payload preview. */
export function queueView(e) {
  return queueOf(e).map((x) => {
    const move = getMove(e.defId, x.move);
    const effects = effectiveMoveEffects(e, move);
    const dmg = effects.find((f) => f.op === 'damage');
    return {
      id: x.id, move: x.move, left: x.left, held: queueHeld(e, x.move), disabled: isMoveDisabled(e, x.move),
      kind: dmg ? 'attack' : effects.some((f) => f.op === 'summonSupport') ? 'summon' : effects.some((f) => f.op === 'commandAllies') ? 'command' : 'other',
      damage: dmg ? dmg.amount : 0, hits: dmg ? dmg.hits || 1 : 0,
    };
  });
}
