// Enemy AI: intent planning (weighted / cycle, with part-disabled moves filtered and a data
// fallback move) and the pure intent preview shown to the player.
import { emit, withRng, livingEnemies, enemyByUid } from './combatState.js';
import { attackDamage } from './statusRules.js';
import { getEnemyDef, getMove } from '../enemies/enemyRegistry.js';
import { isMoveDisabled, effectiveMoveEffects } from '../salvage/partRules.js';

export function planIntent(ctx, e, { revalidate = false } = {}) {
  const def = getEnemyDef(e.defId);
  const ai = def.ai;
  const allowed = (id) => !isMoveDisabled(e, id) && !getMove(e.defId, id).fallbackOnly;
  let moveId = null;
  if (ai.type === 'cycle') {
    for (let k = 0; k < ai.order.length; k++) {
      if (e.cycle === null || e.cycle === undefined) e.cycle = ai.start === 'random' ? withRng(ctx.combat, 'ai', (r) => r.int(0, ai.order.length - 1)) : 0;
      else e.cycle = (e.cycle + 1) % ai.order.length;
      if (allowed(ai.order[e.cycle])) { moveId = ai.order[e.cycle]; break; }
    }
  } else if (ai.type === 'weighted') {
    if (!revalidate && !e.history.length && !e.intent && ai.first && allowed(ai.first)) moveId = ai.first;
    else {
      const options = def.moves.filter((m) => {
        if (!allowed(m.id)) return false;
        if (revalidate && e.intent && m.id === e.intent.moveId) return false;
        const max = ai.maxRepeat?.[m.id];
        if (!max) return true;
        const tail = e.history.slice(-max);
        return !(tail.length === max && tail.every((x) => x === m.id));
      });
      if (options.length) moveId = withRng(ctx.combat, 'ai', (r) => r.weighted(options, (m) => ai.weights[m.id] || 1)).id;
    }
  } else throw new Error('Unknown AI type ' + ai.type);
  if (!moveId) moveId = ai.fallback; // every enemy defines a fallback that no part can disable
  e.intent = { moveId };
  emit(ctx, 'intent:planned', { enemy: e.uid, moveId, revalidate });
}

/** Intent as shown to the player: real numbers after part modifiers, Taut/Slack/Frayed. Pure. */
export function intentPreview(run, enemyUid) {
  const c = run.combat;
  const e = enemyByUid(c, enemyUid);
  if (!e || !e.alive || !e.intent) return null;
  const move = getMove(e.defId, e.intent.moveId);
  const effects = effectiveMoveEffects(e, move);
  // Debuffs that enemies earlier in the action queue will apply to the player already count.
  const projected = { ...c.player.statuses };
  for (const o of livingEnemies(c)) {
    if (o.slot >= e.slot) break;
    if (!o.intent) continue;
    for (const eff of effectiveMoveEffects(o, getMove(o.defId, o.intent.moveId))) {
      if (eff.op === 'applyStatus' && eff.target === 'player') projected[eff.status] = (projected[eff.status] || 0) + eff.stacks;
    }
  }
  const out = { moveId: move.id, kinds: [], damage: 0, hits: 0, block: 0, statuses: [], cards: [], secures: [] };
  for (const eff of effects) {
    if (eff.op === 'damage') {
      out.kinds.push((eff.hits || 1) > 1 ? 'attack_multi' : 'attack');
      out.damage = attackDamage(eff.amount, e.statuses, projected);
      out.hits = eff.hits || 1;
    } else if (eff.op === 'block') { out.kinds.push('block'); out.block += eff.amount; }
    else if (eff.op === 'applyStatus') { out.kinds.push(eff.target === 'self' ? 'buff' : 'debuff'); out.statuses.push({ id: eff.status, stacks: eff.stacks, target: eff.target }); }
    else if (eff.op === 'addCard') { out.kinds.push('status_card'); out.cards.push({ card: eff.card, count: eff.count || 1 }); }
    else if (eff.op === 'securePart') { out.secures.push(eff.part); }
  }
  return out;
}
