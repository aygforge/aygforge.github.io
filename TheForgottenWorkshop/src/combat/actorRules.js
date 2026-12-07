// Generic actor contracts (GDD Ek A U1/U4/U5): resources with a dynamic effective maximum,
// action cooldowns, scheduled-turn counters, actor flags, phase transitions, support ownership
// and the condition language used by priority AI. Everything is data-driven from EnemyDef:
// no boss id or enemy name is ever checked here.
import { emit, livingEnemies, nextUid } from './combatState.js';
import { getEnemyDef } from '../enemies/enemyRegistry.js';
import { createMechanisms, impaired, activeModifiers } from '../salvage/mechanismRules.js';
import { queueHas, queueOf, queueCap } from './productionQueue.js';

/** Fresh per-actor state for an EnemyDef (stored on the actor, fully serializable). */
export function initActorState(def) {
  const resources = {};
  for (const [id, r] of Object.entries(def.resources || {})) resources[id] = { value: r.start || 0 };
  return { resources, cooldowns: {}, flags: {}, turnCount: 0, phase: 1, summonSeq: 0, interceptor: null, ...(def.queue ? { queue: [], queueSeq: 0 } : {}) };
}

/** Make sure an actor created by an older schema has every generic field. */
export function ensureActorState(e) {
  const def = getEnemyDef(e.defId);
  const base = initActorState(def);
  for (const k of Object.keys(base)) if (e[k] === undefined) e[k] = base[k];
  for (const [id, r] of Object.entries(base.resources)) if (!e.resources[id]) e.resources[id] = r;
  return e;
}

// ------------------------------------------------------------------ resources
export function resourceMax(e, id) {
  const def = getEnemyDef(e.defId).resources?.[id];
  if (!def) return 0;
  const delta = activeModifiers(e).filter((m) => m.type === 'resourceMaxDelta' && m.resource === id).reduce((n, m) => n + m.value, 0);
  return Math.max(0, def.max + delta);
}
export const resourceValue = (e, id) => e.resources?.[id]?.value || 0;

export function changeResource(ctx, e, id, delta) {
  if (!e.resources?.[id]) return 0;
  const before = e.resources[id].value;
  e.resources[id].value = Math.max(0, Math.min(resourceMax(e, id), before + delta));
  const d = e.resources[id].value - before;
  emit(ctx, 'resource:changed', { actor: e.uid, resource: id, delta: d, value: e.resources[id].value, max: resourceMax(e, id) });
  return d;
}

/** Clamp every resource to its (possibly reduced) effective maximum. */
export function clampResources(ctx, e) {
  for (const id of Object.keys(e.resources || {})) {
    const max = resourceMax(e, id);
    if (e.resources[id].value > max) {
      const before = e.resources[id].value;
      e.resources[id].value = max;
      emit(ctx, 'resource:changed', { actor: e.uid, resource: id, delta: max - before, value: max, max, clamped: true });
    } else emit(ctx, 'resource:max', { actor: e.uid, resource: id, value: e.resources[id].value, max });
  }
}

// ------------------------------------------------------------------ cooldowns
/** Effective cooldown of a move after mechanism modifiers (e.g. a disrupted bell slows summons). */
export function moveCooldown(e, move) {
  let cd = move.cooldown || 0;
  for (const m of activeModifiers(e)) {
    if (m.move !== move.id) continue;
    if (m.type === 'cooldownSet') cd = m.value;
    if (m.type === 'cooldownDelta') cd += m.value;
  }
  return Math.max(0, cd);
}
export const cooldownReady = (e, moveId) => !(e.cooldowns?.[moveId] > 0);

/** Scheduled planning only (never revalidation / immediate actions): one tick per normal turn. */
export function tickCooldowns(e) {
  for (const k of Object.keys(e.cooldowns || {})) if (e.cooldowns[k] > 0) e.cooldowns[k] -= 1;
}

// ------------------------------------------------------------------ allies / supports
export const isPrimary = (e) => e.primary !== false;
export function livingSupports(c, owner = null) {
  return livingEnemies(c).filter((e) => !isPrimary(e) && (!owner || e.summonedBy === owner.uid || !e.summonedBy));
}
export function supportCap(e) { return getEnemyDef(e.defId).supportCap || 0; }

/** Next support in a summon sequence: skips defs that already have a living duplicate. */
export function nextSummon(c, e, sequence) {
  const alive = new Set(livingSupports(c, e).map((s) => s.defId));
  for (let k = 0; k < sequence.length; k++) {
    const i = (e.summonSeq + k) % sequence.length;
    if (!alive.has(sequence[i])) return { defId: sequence[i], index: i };
  }
  return null;
}

// ------------------------------------------------------------------ phases
/** Phase transition check: exactly once per phase, never on a dead actor, never re-run on load. */
export function checkPhase(ctx, e) {
  const phases = getEnemyDef(e.defId).phases;
  if (!phases || !e.alive) return false;
  const next = phases.find((p) => p.id === (e.phase || 1) + 1);
  if (!next) return false;
  if (!condHolds(ctx, e, next.when)) return false;
  e.phase = next.id;
  e.phaseLedger = { ...(e.phaseLedger || {}), [next.id]: ctx.combat.turn };
  emit(ctx, 'boss:phase', { actor: e.uid, phase: next.id, hp: e.hp, maxHp: e.maxHp });
  return next;
}

// ------------------------------------------------------------------ conditions
/** Condition language shared by priority AI and conditional abilities. `when` = list (AND) or object. */
export function condHolds(ctx, e, when) {
  if (!when) return true;
  const list = Array.isArray(when) ? when : [when];
  return list.every((cond) => evalActorCond(ctx, e, cond));
}

export function evalActorCond(ctx, e, cond) {
  const c = ctx.combat;
  const [key] = Object.keys(cond);
  const v = cond[key];
  switch (key) {
    case 'hpPctLte': return e.hp * 100 <= e.maxHp * v;
    case 'phase': return (e.phase || 1) === v;
    case 'flag': return !!e.flags?.[v];
    case 'notFlag': return !e.flags?.[v];
    case 'turnModulo': return ((e.turnCount || 0) % v.every) === (v.offset || 0);
    case 'resourceAtMax': return resourceMax(e, v) > 0 && resourceValue(e, v) >= resourceMax(e, v);
    case 'resourceGte': return resourceValue(e, v.resource) >= v.value;
    case 'supportsBelowCap': return livingSupports(c, e).length < supportCap(e) === v;
    case 'canSummon': return (livingSupports(c, e).length < supportCap(e) && !!nextSummon(c, e, v)) ;
    case 'alliesAlive': return livingSupports(c, e).length >= v;
    case 'allyOfDef': return livingSupports(c, e).some((s) => v.includes(s.defId));
    case 'selfMechanismImpaired': return impaired(e) === v;
    case 'alliesMechanismImpaired': return livingEnemies(c).some((a) => a.uid !== e.uid && impaired(a)) === v;
    case 'mechanismState': { const m = (e.mechs || []).find((x) => x.mechId === v.mechanism); return !!m && v.in.includes(m.state); }
    case 'playerBlockGte': return c.player.block >= v;
    case 'playerHpPctLte': return ctx.run.player.hp * 100 <= ctx.run.player.maxHp * v;
    case 'turnGte': return (e.turnCount || 0) >= v;
    // Phase 07: ally sustain + Production Queue conditions
    case 'allyHpPctLte': return livingEnemies(c).some((a) => a.uid !== e.uid && a.hp * 100 <= a.maxHp * v);
    case 'otherEnemiesAlive': return livingEnemies(c).some((a) => a.uid !== e.uid) === v;
    case 'queueLacks': return !queueHas(e, v);
    case 'queueBelowCap': return (queueOf(e).length < queueCap(e)) === v;
    default: throw new Error('Unknown actor condition ' + key);
  }
}

// ------------------------------------------------------------------ actor creation (encounter + summons)
/** One factory for every enemy-side actor: encounter primaries and summoned supports alike. */
export function createEnemyActor(run, defId, slot, { primary = true, summonedBy = null } = {}) {
  const d = getEnemyDef(defId);
  const uid = nextUid(run, 'e');
  return {
    uid, id: uid, kind: 'enemy', defId, slot, role: d.role || 'normal',
    hp: d.baseHP, maxHp: d.baseHP, block: d.baseBlock || 0, statuses: { ...(d.startStatuses || {}) },
    alive: true, primary: primary && d.role !== 'support', summonedBy,
    intent: null, history: [], cycle: null, mechs: createMechanisms(defId, uid), salvage: 0,
    ...initActorState(d),
  };
}
