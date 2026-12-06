// Smart target preview (Phase 05 · B). Pure: builds the tactical read-out for a dragged card from
// (a) the real preview result (previewPlay: the card resolved on a deep clone through the central
// EffectResolver) and (b) the enemy/part DATA run through the same part-modifier rules the combat
// uses (effectiveMoveEffects / isMoveDisabled). No mutation, no RNG, no rewards, no saves.
import { getEnemyDef } from '../enemies/enemyRegistry.js';
import { partDef, effectiveMoveEffects, isMoveDisabled } from '../salvage/partRules.js';
import { normalizeBundle, matId } from '../inventory/inventoryService.js';

const sumDamage = (effects) => {
  const d = effects.filter((e) => e.op === 'damage' && (e.target || 'player') === 'player');
  if (!d.length) return null;
  return { amount: d.reduce((n, e) => n + (e.amount || 0), 0), hits: d.reduce((n, e) => n + (e.hits || 1), 0) - (d.length - 1), each: d[0].amount, multi: d.some((e) => (e.hits || 1) > 1) };
};
const blockOf = (effects) => effects.filter((e) => e.op === 'block').reduce((n, e) => n + e.amount, 0) || null;
const statusOf = (effects) => Object.fromEntries(effects.filter((e) => e.op === 'applyStatus').map((e) => [e.status, e.stacks]));
const gainOf = (effects) => Object.fromEntries(effects.filter((e) => e.op === 'gainResource').map((e) => [e.resource, e.amount]));

/**
 * What changes for this enemy if the part ends in `outcome` ('broken' | 'removed').
 * Returns [{ move, kind, from, to, status?, resource?, current }] plus non-move consequences.
 */
export function partConsequences(enemy, partId, outcome, { currentMove = null } = {}) {
  const def = getEnemyDef(enemy.defId);
  const pdef = partDef(enemy.defId, partId);
  const after = { ...enemy, parts: (enemy.parts || []).map((p) => (p.partId === partId ? { ...p, state: outcome } : p)) };
  const out = [];
  const touched = new Set((outcome === 'broken' ? pdef.broken : pdef.removed).map((m) => m.move).filter(Boolean));
  const global = (outcome === 'broken' ? pdef.broken : pdef.removed).filter((m) => !m.move);
  if (global.some((m) => m.type === 'damageDelta' || m.type === 'hitsDelta')) for (const m of def.moves) touched.add(m.id);
  for (const mv of def.moves) {
    if (!touched.has(mv.id)) continue;
    const cur = mv.id === currentMove;
    if (isMoveDisabled(enemy, mv.id)) continue; // already gone
    if (isMoveDisabled(after, mv.id)) { out.push({ move: mv.id, kind: 'disabled', current: cur }); continue; }
    const a = effectiveMoveEffects(enemy, mv), b = effectiveMoveEffects(after, mv);
    const da = sumDamage(a), db = sumDamage(b);
    if (da && db && (da.each !== db.each)) out.push({ move: mv.id, kind: 'damage', from: da.each, to: db.each, hits: db.multi ? db.hits : null, current: cur });
    if (da && db && da.hits !== db.hits) out.push({ move: mv.id, kind: 'hits', from: da.hits, to: db.hits, current: cur });
    const ba = blockOf(a), bb = blockOf(b);
    if (ba !== bb && (ba || bb)) out.push({ move: mv.id, kind: 'block', from: ba || 0, to: bb || 0, current: cur });
    const sa = statusOf(a), sb = statusOf(b);
    for (const st of new Set([...Object.keys(sa), ...Object.keys(sb)])) if ((sa[st] || 0) !== (sb[st] || 0)) out.push({ move: mv.id, kind: 'status', status: st, from: sa[st] || 0, to: sb[st] || 0, current: cur });
    const ga = gainOf(a), gb = gainOf(b);
    for (const r of new Set([...Object.keys(ga), ...Object.keys(gb)])) if ((ga[r] || 0) !== (gb[r] || 0)) out.push({ move: mv.id, kind: 'gain', resource: r, from: ga[r] || 0, to: gb[r] || 0, current: cur });
  }
  for (const m of outcome === 'broken' ? pdef.broken : pdef.removed) {
    if (m.type === 'removeStatus') out.push({ kind: 'loseStatus', status: m.status });
    else if (m.type === 'bodyDamageTakenMult') out.push({ kind: 'vulnerable', value: m.value });
    else if (m.type === 'clearFlag') out.push({ kind: 'interrupt', flag: m.flag, current: !!enemy.flags?.[m.flag] });
    else if (m.type === 'cooldownSet') out.push({ move: m.move, kind: 'cooldown', to: m.value, current: m.move === currentMove });
    else if (m.type === 'cooldownDelta') out.push({ move: m.move, kind: 'cooldownDelta', value: m.value, current: m.move === currentMove });
    else if (m.type === 'resourceMaxDelta') out.push({ kind: 'resourceMax', resource: m.resource, value: m.value });
  }
  return out;
}

const lootOf = (items) => (items ? normalizeBundle(items.map((x) => (x.mat ? x : { mat: matId(x.material, x.quality), qty: x.qty }))) : []);

/**
 * @param run      RunState (read only)
 * @param pv       previewPlay() result
 * @param target   { kind:'body'|'part', enemy, part }
 * @param opts     { guidance(enemyDefId, partId) -> {broken, removed, pristine} | null }
 */
export function buildSmartPreview(run, pv, target, { guidance = null } = {}) {
  if (!pv?.ok || !run?.combat) return null;
  const enemy = run.combat.enemies.find((e) => e.uid === target.enemy);
  if (!enemy) return null;
  const edef = getEnemyDef(enemy.defId);
  const intentMove = enemy.intent?.moveId || null;
  const ev = pv.enemies.find((e) => e.uid === enemy.uid) || { hpLoss: 0, blockLoss: 0, lethal: false };
  const body = {
    name: edef.locName, hp: enemy.hp, maxHp: enemy.maxHp, block: enemy.block,
    hpLoss: ev.hpLoss, blockLoss: ev.blockLoss, hpAfter: enemy.hp - ev.hpLoss, lethal: ev.lethal,
    quickKill: ev.lethal && (enemy.parts || []).some((p) => p.state === 'active'),
    standardLoot: ev.lethal && enemy.primary !== false && !!edef.loot?.body,
    support: enemy.primary === false,
  };
  const out = { kind: target.kind, body, victory: pv.victory, player: pv.player, others: pv.enemies.filter((e) => e.uid !== enemy.uid) };
  if (target.kind !== 'part') return out;
  const p = enemy.parts.find((x) => x.pid === target.part);
  if (!p) return out;
  const pd = partDef(enemy.defId, p.partId);
  const r = pv.parts.find((x) => x.pid === p.pid) || { durabilityLoss: 0, durability: p.durability, maxDurability: p.maxDurability, progressGain: 0, progress: p.progress, resistance: p.resistance };
  const outcome = r.removes ? 'removed' : r.breaks ? 'broken' : null;
  const pristineNow = r.removes && p.exposed && !p.everBroken && !!pd.loot.pristine;
  const g = guidance ? guidance(enemy.defId, p.partId) : null;
  out.part = {
    partId: p.partId, state: p.state, weak: pd.weak, weakHit: !!r.weak, exposed: p.exposed, exposedBonus: !!r.exposedBonus, secured: p.secured, secureBlocked: !!r.secureBlocked, loose: p.loose,
    marks: r.marks ?? 0, marksAfter: r.marksAfter ?? r.marks ?? 0,
    durability: p.durability, durabilityAfter: r.durability, maxDurability: p.maxDurability, durabilityLoss: r.durabilityLoss,
    progress: p.progress, progressAfter: r.progress, resistance: p.resistance, progressGain: r.progressGain,
    outcome, toBreak: p.state === 'active' ? Math.max(0, r.durability) : 0, toRemove: Math.max(0, r.resistance - r.progress),
    consequences: outcome ? partConsequences(enemy, p.partId, outcome, { currentMove: intentMove }) : [],
    nextOutcome: outcome ? null : (r.progressGain || p.state === 'broken') ? 'removed' : 'broken',
    nextConsequences: outcome ? [] : partConsequences(enemy, p.partId, (r.progressGain || p.state === 'broken') ? 'removed' : 'broken', { currentMove: intentMove }),
    loot: outcome ? lootOf(pristineNow ? pd.loot.pristine : outcome === 'removed' ? pd.loot.removed : pd.loot.broken) : [],
    lootBroken: lootOf(pd.loot.broken), lootRemoved: lootOf(pd.loot.removed), lootPristine: lootOf(pd.loot.pristine),
    pristine: pristineNow, pristinePossible: !!pd.loot.pristine && !p.everBroken && p.state !== 'removed',
    tracked: g ? { broken: !!g.broken, removed: !!g.removed, pristine: !!g.pristine } : null,
    support: enemy.primary === false,
  };
  return out;
}
