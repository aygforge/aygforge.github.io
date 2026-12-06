// Buff/debuff lifecycle (data-driven). duration = stacks count down at end of the owner's turn;
// intensity = stacks persist for the combat.
import statusData from '../../data/combat/statuses.json';

export const STATUS_DEFS = new Map(statusData.statuses.map((s) => [s.id, Object.freeze(s)]));
export function getStatusDef(id) {
  const s = STATUS_DEFS.get(id);
  if (!s) throw new Error('Unknown status ' + id);
  return s;
}
export const stacks = (statuses, id) => (statuses && statuses[id]) || 0;
export function addStatus(statuses, id, n) {
  getStatusDef(id);
  const v = (statuses[id] || 0) + n;
  if (v <= 0) delete statuses[id];
  else statuses[id] = v;
  return statuses[id] || 0;
}
/** Decay duration statuses at the end of their owner's turn. Returns list of changes. */
export function decayStatuses(statuses) {
  const changes = [];
  for (const id of Object.keys(statuses).sort()) {
    const def = getStatusDef(id);
    if (def.decay === 'owner_turn_end') {
      statuses[id] -= 1;
      changes.push({ id, stacks: Math.max(0, statuses[id]) });
      if (statuses[id] <= 0) delete statuses[id];
    }
  }
  return changes;
}

/** Attack damage pipeline shared by cards, enemies, helpers and intent previews. */
export function attackDamage(base, attackerStatuses, defenderStatuses) {
  let n = base + stacks(attackerStatuses, 'taut') * getStatusDef('taut').params.attackBonusPerStack;
  if (stacks(attackerStatuses, 'slack') > 0) n = Math.floor(n * getStatusDef('slack').params.damageDealtMult);
  if (stacks(defenderStatuses, 'frayed') > 0) n = Math.floor(n * getStatusDef('frayed').params.damageTakenMult);
  return Math.max(0, n);
}

/** Phase 06: multiply the scalable amounts of hook effects by a status' stacks (pure copy). */
export function scaleEffects(effects, k) {
  return effects.map((e) => {
    const o = { ...e };
    if (o.scale === 'stacks') {
      if (typeof o.amount === 'number') o.amount *= k;
      if (typeof o.stacks === 'number') o.stacks *= k;
    }
    delete o.scale;
    if (o.then) o.then = scaleEffects(o.then, k);
    if (o.else) o.else = scaleEffects(o.else, k);
    return o;
  });
}
/** Statuses that carry a hook for this moment, in deterministic (id) order. */
export function statusHooks(statuses, hook) {
  return Object.keys(statuses || {}).sort().map((id) => ({ id, n: statuses[id], def: getStatusDef(id) })).filter((s) => s.def.hooks?.[hook] && s.n > 0);
}
