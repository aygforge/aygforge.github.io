// Part system: PartInstances on enemy actors, damage/dismantle lifecycle and data-driven modifiers
// that change enemy moves. One-way transitions Active -> Broken -> Removed (or Active -> Removed),
// each recorded exactly once in the battle salvage ledger. Body HP is never touched here.
import { getEnemyDef } from '../enemies/enemyRegistry.js';

export const WEAKNESS_MULT = 1.25;
export const EXPOSED_MULT = 1.5;
export const DAMAGE_TYPES = ['cut', 'impact', 'mechanical', 'neutral'];
export const MODIFIER_TYPES = ['damageDelta', 'hitsDelta', 'blockDelta', 'disableMove', 'statusDelta', 'removeStatus', 'bodyDamageTakenMult',
  'damageSet', 'cooldownSet', 'cooldownDelta', 'resourceMaxDelta', 'resourceGainSet', 'resourceGainDelta', 'clearFlag'];

export function partDef(enemyDefId, partId) {
  const p = (getEnemyDef(enemyDefId).parts || []).find((x) => x.id === partId);
  if (!p) throw new Error(`Unknown part ${enemyDefId}.${partId}`);
  return p;
}

export function createParts(enemyDefId, enemyUid) {
  return (getEnemyDef(enemyDefId).parts || []).map((p) => ({
    pid: `${enemyUid}.${p.id}`, partId: p.id, parent: enemyUid,
    maxDurability: p.durability, durability: p.durability,
    resistance: p.dismantle, progress: 0,
    state: 'active', exposed: false, loose: 0, secured: false,
    everBroken: false, removedExposed: false,
  }));
}

export function findPart(combat, pid) {
  for (const e of combat.enemies) for (const p of e.parts || []) if (p.pid === pid) return { part: p, enemy: e };
  return null;
}

/** Can this part be targeted right now? (parent alive, not removed) */
export function partTargetable(combat, pid) {
  const f = findPart(combat, pid);
  return !!(f && f.enemy.alive && f.part.state !== 'removed');
}

/** All modifiers currently granted by the enemy's broken/removed parts. */
export function activeModifiers(enemy) {
  const mods = [];
  for (const p of enemy.parts || []) {
    if (p.state === 'active') continue;
    const def = partDef(enemy.defId, p.partId);
    mods.push(...(p.state === 'broken' ? def.broken : def.removed).map((m) => ({ ...m, part: p.partId })));
  }
  return mods;
}

export function isMoveDisabled(enemy, moveId) {
  return activeModifiers(enemy).some((m) => m.type === 'disableMove' && m.move === moveId);
}

export function bodyDamageTakenMult(enemy) {
  return activeModifiers(enemy).filter((m) => m.type === 'bodyDamageTakenMult').reduce((k, m) => k * m.value, 1);
}

/** Move effects after part modifiers (damage/hits/block/status deltas). Pure. */
export function effectiveMoveEffects(enemy, move) {
  const mods = activeModifiers(enemy).filter((m) => !m.move || m.move === move.id);
  return move.effects.map((e) => {
    const out = { ...e };
    for (const m of mods) {
      if (m.type === 'damageDelta' && e.op === 'damage') out.amount = Math.max(0, out.amount + m.value);
      if (m.type === 'hitsDelta' && e.op === 'damage') out.hits = Math.max(1, (out.hits || 1) + m.value);
      if (m.type === 'blockDelta' && e.op === 'block') out.amount = Math.max(0, out.amount + m.value);
      if (m.type === 'statusDelta' && e.op === 'applyStatus' && e.status === m.status) out.stacks = Math.max(0, out.stacks + m.value);
      if (m.type === 'damageSet' && e.op === 'damage') out.amount = m.value;
      if (m.type === 'resourceGainSet' && e.op === 'gainResource' && e.resource === m.resource) out.amount = m.value;
      if (m.type === 'resourceGainDelta' && e.op === 'gainResource' && e.resource === m.resource) out.amount = Math.max(0, out.amount + m.value);
    }
    return out;
  }).filter((e) => !(e.op === 'applyStatus' && e.stacks === 0) && !(e.op === 'gainResource' && e.amount === 0));
}

/** Pure calculation shared by resolution and drag preview. */
export function partDamageAmount(enemyDefId, part, base, dmgType) {
  const def = partDef(enemyDefId, part.partId);
  let n = base;
  const weak = dmgType === def.weak;
  if (weak) n = Math.floor(n * WEAKNESS_MULT);
  if (part.exposed) n = Math.floor(n * EXPOSED_MULT);
  return { amount: Math.max(0, n), weak, exposedBonus: part.exposed };
}
export function dismantleAmount(part, base) {
  let n = base + part.loose;
  if (part.exposed) n = Math.floor(n * EXPOSED_MULT);
  return { amount: Math.max(0, n), blockedBySecure: part.secured, loose: part.loose, exposedBonus: part.exposed };
}
