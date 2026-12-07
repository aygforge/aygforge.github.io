// Enemy mechanisms (Phase 06.1 Smart Salvage). Each enemy is ONE combat target; its characteristic
// mechanisms are state on the EnemyInstance, never separate targets and never HP/durability bars.
// States: active -> disrupted (temporary, N enemy actions) -> disabled (permanent; boss: protected).
// A disrupted mechanism grants its `disrupted` modifiers, a disabled one its `disabled` modifiers.
// Mechanism selection for a card is deterministic (no second target choice, no RNG).
import { getEnemyDef } from '../enemies/enemyRegistry.js';

export const MECH_STATES = ['active', 'disrupted', 'disabled', 'guarded'];
export const MECH_FAMILIES = ['guard', 'weapon', 'spring', 'stitch', 'command', 'core'];
export const MODIFIER_TYPES = ['damageDelta', 'hitsDelta', 'blockDelta', 'disableMove', 'statusDelta', 'removeStatus', 'bodyDamageTakenMult',
  'damageSet', 'cooldownSet', 'cooldownDelta', 'resourceMaxDelta', 'resourceGainSet', 'resourceGainDelta', 'clearFlag', 'healDelta', 'queueHold'];

export function mechDefs(enemyDefId) { return getEnemyDef(enemyDefId).mechanisms || []; }
export function mechDef(enemyDefId, mechId) {
  const m = mechDefs(enemyDefId).find((x) => x.id === mechId);
  if (!m) throw new Error(`Unknown mechanism ${enemyDefId}.${mechId}`);
  return m;
}

export function createMechanisms(enemyDefId, enemyUid) {
  return mechDefs(enemyDefId).map((m) => ({ mid: `${enemyUid}.${m.id}`, mechId: m.id, state: 'active', turns: 0 }));
}

export function findMech(combat, mid) {
  for (const e of combat.enemies) for (const m of e.mechs || []) if (m.mid === mid) return { mech: m, enemy: e };
  return null;
}

/** All modifiers currently granted by the enemy's disrupted/disabled mechanisms. */
export function activeModifiers(enemy) {
  const mods = [];
  for (const m of enemy.mechs || []) {
    if (m.state !== 'disrupted' && m.state !== 'disabled') continue;
    const def = mechDef(enemy.defId, m.mechId);
    mods.push(...(def[m.state] || []).map((x) => ({ ...x, mech: m.mechId })));
  }
  return mods;
}
export function isMoveDisabled(enemy, moveId) {
  return activeModifiers(enemy).some((m) => m.type === 'disableMove' && m.move === moveId);
}
export function bodyDamageTakenMult(enemy) {
  return activeModifiers(enemy).filter((m) => m.type === 'bodyDamageTakenMult').reduce((k, m) => k * m.value, 1);
}
export const impaired = (enemy) => (enemy.mechs || []).some((m) => m.state === 'disrupted' || m.state === 'disabled');
export const disabledCount = (enemy) => (enemy.mechs || []).filter((m) => m.state === 'disabled').length;

/** Move effects after mechanism modifiers (damage/hits/block/status deltas). Pure. */
export function effectiveMoveEffects(enemy, move) {
  const mods = activeModifiers(enemy).filter((m) => !m.move || m.move === move.id);
  return move.effects.map((e) => {
    const out = { ...e };
    for (const m of mods) {
      if (m.type === 'damageDelta' && e.op === 'damage') out.amount = Math.max(0, out.amount + m.value);
      if (m.type === 'hitsDelta' && e.op === 'damage') out.hits = Math.max(1, (out.hits || 1) + m.value);
      if (m.type === 'blockDelta' && e.op === 'block') out.amount = Math.max(0, out.amount + m.value);
      if (m.type === 'healDelta' && e.op === 'heal') out.amount = Math.max(0, out.amount + m.value);
      if (m.type === 'statusDelta' && e.op === 'applyStatus' && e.status === m.status) out.stacks = Math.max(0, out.stacks + m.value);
      if (m.type === 'damageSet' && e.op === 'damage') out.amount = m.value;
      if (m.type === 'resourceGainSet' && e.op === 'gainResource' && e.resource === m.resource) out.amount = m.value;
      if (m.type === 'resourceGainDelta' && e.op === 'gainResource' && e.resource === m.resource) out.amount = Math.max(0, out.amount + m.value);
    }
    return out;
  }).filter((e) => !(e.op === 'applyStatus' && e.stacks === 0) && !(e.op === 'gainResource' && e.amount === 0) && !(e.op === 'heal' && e.amount === 0));
}

/** Can a disruption on this (already disrupted) mechanism disable it now? Boss protection lives here. */
export function canDisable(enemy, mech) {
  const def = mechDef(enemy.defId, mech.mechId);
  const p = def.protection;
  if (p?.disableFromPhase && (enemy.phase || 1) < p.disableFromPhase) return false;
  const cap = getEnemyDef(enemy.defId).mechanismRules?.maxDisabled;
  if (cap !== undefined && disabledCount(enemy) >= cap) return false;
  return true;
}

/** What a disruption would do to this mechanism: 'disrupted' | 'disabled' | null (no effect). */
export function disruptOutcome(enemy, mech) {
  if (mech.state === 'active') return 'disrupted';
  if (mech.state === 'disrupted') return canDisable(enemy, mech) ? 'disabled' : null;
  return null; // disabled (terminal) or guarded (boss protection window)
}

/**
 * Deterministic mechanism selection for one disruption (shared by preview and commit):
 * 1) only mechanisms of the card's families (if any) where the disruption has an effect;
 * 2) a mechanism linked to the enemy's current intent; 3) content priority; 4) stable id.
 */
export function selectMechanism(enemy, families = null) {
  if (!enemy?.alive) return null;
  const cands = (enemy.mechs || []).map((m, i) => ({ m, i, def: mechDef(enemy.defId, m.mechId) }))
    .filter(({ m, def }) => (!families || families.includes(def.family)) && disruptOutcome(enemy, m));
  if (!cands.length) return null;
  const intent = enemy.intent?.moveId;
  cands.sort((a, b) => (+(b.def.links || []).includes(intent) - +(a.def.links || []).includes(intent))
    || (a.def.priority ?? 9) - (b.def.priority ?? 9) || (a.m.mechId < b.m.mechId ? -1 : a.m.mechId > b.m.mechId ? 1 : 0));
  const pick = cands[0].m;
  return { mech: pick, def: cands[0].def, outcome: disruptOutcome(enemy, pick) };
}

/** Bounded Smart Salvage capacity of an enemy (one bonus loot entry per point). Supports: 0. */
export function salvageCap(enemyDefId) {
  const d = getEnemyDef(enemyDefId);
  return d.role === 'support' ? 0 : (d.loot?.bonus?.length || 0);
}
