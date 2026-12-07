// Smart target preview (Phase 06.1). Pure: builds the short read-out for a dragged card from the
// real preview result (previewPlay: resolved on a deep clone through the central EffectResolver)
// plus mechanism DATA run through the same modifier rules the combat uses. Enemy name, HP loss,
// Block absorbed, lethal, mechanism result (what changes in its behaviour), Smart Salvage gained,
// resource change. No mutation, no RNG, no rewards, no saves.
import { getEnemyDef } from '../enemies/enemyRegistry.js';
import { mechDef, effectiveMoveEffects, isMoveDisabled, salvageCap, activeModifiers } from '../salvage/mechanismRules.js';

const sumDamage = (effects) => {
  const d = effects.filter((e) => e.op === 'damage' && (e.target || 'player') === 'player');
  if (!d.length) return null;
  return { each: d[0].amount, hits: d.reduce((n, e) => n + (e.hits || 1), 0) - (d.length - 1) };
};
const blockOf = (effects) => effects.filter((e) => e.op === 'block').reduce((n, e) => n + e.amount, 0) || null;

/** Behaviour changes if mechanism `mechId` ends in state `to` (vs now). [{move, kind, from, to}] */
export function mechConsequences(enemy, mechId, to) {
  const def = getEnemyDef(enemy.defId);
  const md = mechDef(enemy.defId, mechId);
  const after = { ...enemy, mechs: (enemy.mechs || []).map((m) => (m.mechId === mechId ? { ...m, state: to } : m)) };
  const out = [];
  // Phase 07 Production Queue: what this mechanism result does to the pending jobs (shown first).
  const held = (en, moveId) => activeModifiers(en).some((m) => m.type === 'queueHold' && m.move === moveId);
  for (const job of enemy.queue || []) {
    const mv = def.moves.find((x) => x.id === job.move);
    if (!mv || isMoveDisabled(enemy, mv.id)) continue;
    if (isMoveDisabled(after, mv.id)) { out.push({ move: mv.id, kind: 'queueCancel', current: true }); continue; }
    if (held(after, mv.id) && !held(enemy, mv.id)) out.push({ move: mv.id, kind: 'queueDelay', current: true });
    const da = sumDamage(effectiveMoveEffects(enemy, mv)), db = sumDamage(effectiveMoveEffects(after, mv));
    if (da && db && da.each !== db.each) out.push({ move: mv.id, kind: 'queueDowngrade', from: da.each, to: db.each, current: true });
  }
  const queued = new Set((enemy.queue || []).map((j) => j.move));
  for (const mv of def.moves) {
    if (queued.has(mv.id)) continue;
    if (isMoveDisabled(enemy, mv.id)) continue;
    if (isMoveDisabled(after, mv.id)) { out.push({ move: mv.id, kind: 'disabled', current: mv.id === enemy.intent?.moveId }); continue; }
    const a = effectiveMoveEffects(enemy, mv), b = effectiveMoveEffects(after, mv);
    const da = sumDamage(a), db = sumDamage(b);
    if (da && db && da.each !== db.each) out.push({ move: mv.id, kind: 'damage', from: da.each, to: db.each, current: mv.id === enemy.intent?.moveId });
    if (da && db && da.hits !== db.hits) out.push({ move: mv.id, kind: 'hits', from: da.hits, to: db.hits, current: mv.id === enemy.intent?.moveId });
    const ba = blockOf(a), bb = blockOf(b);
    if (ba !== bb && (ba || bb)) out.push({ move: mv.id, kind: 'block', from: ba || 0, to: bb || 0, current: mv.id === enemy.intent?.moveId });
  }
  for (const m of md[to] || []) {
    if (m.type === 'removeStatus') out.push({ kind: 'loseStatus', status: m.status });
    else if (m.type === 'bodyDamageTakenMult') out.push({ kind: 'vulnerable', value: m.value });
    else if (m.type === 'clearFlag' && enemy.flags?.[m.flag]) out.push({ kind: 'interrupt', flag: m.flag, current: true });
  }
  return out;
}

/**
 * @param run      RunState (read only)
 * @param pv       previewPlay() result
 * @param target   { enemy: uid }
 */
export function buildSmartPreview(run, pv, target) {
  if (!pv?.ok || !run?.combat) return null;
  const enemy = run.combat.enemies.find((e) => e.uid === target.enemy);
  if (!enemy) return null;
  const edef = getEnemyDef(enemy.defId);
  const ev = pv.enemies.find((e) => e.uid === enemy.uid) || { hpLoss: 0, blockLoss: 0, lethal: false, mechs: [], salvage: 0, marks: 0 };
  const mech = (ev.mechs || [])[0] || null;
  return {
    enemy: { uid: enemy.uid, name: edef.locName, hp: enemy.hp, maxHp: enemy.maxHp, block: enemy.block, support: enemy.primary === false },
    hpLoss: ev.hpLoss, blockLoss: ev.blockLoss, hpAfter: enemy.hp - ev.hpLoss, lethal: ev.lethal,
    mechanism: mech ? { mechId: mech.mechId, family: mechDef(enemy.defId, mech.mechId).family, from: mech.from, to: mech.to, turns: mech.turns, consequences: ev.lethal ? [] : mechConsequences(enemy, mech.mechId, mech.to) } : null,
    noMechanism: !!ev.noMechanism, blockedNoHit: !!ev.blockedNoHit, intentTo: ev.intentTo || null,
    salvage: ev.salvage ? { added: ev.salvage, total: ev.salvageAfter, cap: salvageCap(enemy.defId) } : null,
    marks: ev.marks ? { added: ev.marks, total: ev.marksAfter } : null,
    victory: pv.victory, player: pv.player, others: pv.enemies.filter((e) => e.uid !== enemy.uid),
  };
}
