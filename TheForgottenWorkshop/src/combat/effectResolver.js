// EffectResolver: the ONE interpreter for card, enemy-move, helper and curse effects.
// New mechanics are added as opcodes here (never as name-based branches elsewhere).
// Every mutation emits a domain event; presentation replays events and never computes results.
import { emit, actor, PLAYER, livingEnemies, livingHelpers, drawCards, withRng, nextUid } from './combatState.js';
import { addStatus, attackDamage, stacks, getStatusDef } from './statusRules.js';
import { getCardDef, energyCost } from '../cards/cardRegistry.js';
import { findPart, partDef, partDamageAmount, dismantleAmount, bodyDamageTakenMult, isMoveDisabled, activeModifiers } from '../salvage/partRules.js';
import { planIntent } from './enemyAI.js';

/**
 * @param ctx { run, combat, ev, character }
 * @param effects effect list
 * @param src { id: 'player'|enemyUid|helperUid, targetId?: string, cardUid?: string }
 */
export function resolveEffects(ctx, effects, src) {
  for (const eff of effects) {
    if (ctx.combat.status !== 'active') return;
    resolveOne(ctx, eff, src);
  }
}

function targetsFor(ctx, eff, src, fallback) {
  const sel = eff.target || fallback;
  const c = ctx.combat;
  switch (sel) {
    case 'self': return [src.id];
    case 'player': return [PLAYER];
    case 'enemy': return src.targetId ? [src.targetId] : [];
    case 'all_enemies': return livingEnemies(c).map((e) => e.uid);
    case 'front_enemy': { const f = livingEnemies(c)[0]; return f ? [f.uid] : []; }
    case 'random_enemy': {
      const alive = livingEnemies(c);
      return alive.length ? [withRng(c, 'target', (r) => r.pick(alive)).uid] : [];
    }
    default: throw new Error('Unknown target selector ' + sel);
  }
}

const sourceIsPlayerSide = (src) => src.id === PLAYER || src.side === 'player';

function resolveOne(ctx, eff, src) {
  const c = ctx.combat;
  switch (eff.op) {
    case 'damage': {
      const fallback = sourceIsPlayerSide(src) ? 'enemy' : 'player';
      const ids = targetsFor(ctx, eff, src, fallback);
      let base = eff.amount;
      if (eff.amountFrom?.source === 'thread') base = c.player.thread * eff.amountFrom.mult;
      const hits = eff.hits || 1;
      // A card aimed at a part routes its (untargeted) damage effects to that part's durability only.
      if (!eff.target && src.targetPart) {
        for (let h = 0; h < hits; h++) { if (c.status !== 'active') return; partHit(ctx, src, src.targetPart, base, eff.type || 'neutral'); }
        return;
      }
      for (let h = 0; h < hits; h++) {
        for (const id of ids) {
          if (c.status !== 'active') return;
          const tgt = actor(ctx, id);
          if (!tgt.alive) continue; // dead actors are never targets
          dealAttack(ctx, src, tgt, base, eff.type || 'neutral', { hit: h + 1, hits });
        }
      }
      return;
    }
    case 'block': {
      for (const id of targetsFor(ctx, eff, src, 'self')) {
        const a = actor(ctx, id);
        if (!a.alive) continue;
        a.block += eff.amount;
        emit(ctx, 'block:gained', { target: id, amount: eff.amount, blockAfter: a.block });
      }
      return;
    }
    case 'gainThread': {
      const before = c.player.thread;
      c.player.thread = Math.min(c.rules.threadMax, c.player.thread + eff.amount);
      emit(ctx, 'thread:changed', { delta: c.player.thread - before, thread: c.player.thread });
      return;
    }
    case 'spendThread': {
      const n = eff.amount === 'all' ? c.player.thread : Math.min(eff.amount, c.player.thread);
      c.player.thread -= n;
      emit(ctx, 'thread:changed', { delta: -n, thread: c.player.thread });
      return;
    }
    case 'draw': drawCards(ctx, eff.amount); return;
    case 'gainEnergy': c.player.energy += eff.amount; emit(ctx, 'energy:changed', { energy: c.player.energy }); return;
    case 'heal': {
      for (const id of targetsFor(ctx, eff, src, 'self')) {
        const a = actor(ctx, id);
        const before = a.hp;
        a.hp = Math.min(a.maxHp, a.hp + eff.amount);
        emit(ctx, 'healed', { target: id, amount: a.hp - before, hpAfter: a.hp });
      }
      return;
    }
    case 'loseHp': {
      for (const id of targetsFor(ctx, eff, src, 'self')) {
        const a = actor(ctx, id);
        const loss = Math.min(a.hp, eff.amount);
        a.hp -= loss;
        emit(ctx, 'hp:lost', { target: id, amount: loss, hpAfter: a.hp });
        checkDeath(ctx, a);
      }
      return;
    }
    case 'applyStatus': {
      const fallback = sourceIsPlayerSide(src) ? 'enemy' : 'player';
      for (const id of targetsFor(ctx, eff, src, fallback)) {
        const a = actor(ctx, id);
        if (!a.alive) continue;
        const now = addStatus(a.statuses, eff.status, eff.stacks);
        emit(ctx, 'status:applied', { target: id, status: eff.status, stacks: eff.stacks, total: now, kind: getStatusDef(eff.status).kind });
      }
      return;
    }
    case 'summon': {
      const hdef = ctx.character.helpers[eff.helper];
      const existing = livingHelpers(c).find((x) => x.defId === eff.helper);
      if (existing) {
        const before = existing.hp;
        existing.hp = existing.maxHp;
        emit(ctx, 'helper:repaired', { helper: existing.uid, amount: existing.hp - before, hpAfter: existing.hp });
      } else if (livingHelpers(c).length < hdef.cap) {
        const h = { uid: nextUid(ctx.run, 'h'), defId: eff.helper, kind: 'helper', side: 'player', hp: hdef.maxHp, maxHp: hdef.maxHp, block: 0, statuses: {}, alive: true };
        h.id = h.uid;
        c.helpers.push(h);
        emit(ctx, 'helper:summoned', { helper: h.uid, defId: h.defId, hp: h.hp });
      }
      return;
    }
    case 'repairHelper': {
      for (const h of livingHelpers(c)) {
        const before = h.hp;
        h.hp = Math.min(h.maxHp, h.hp + eff.amount);
        emit(ctx, 'helper:repaired', { helper: h.uid, amount: h.hp - before, hpAfter: h.hp });
      }
      return;
    }
    case 'helperAct': {
      for (const h of livingHelpers(c)) helperAct(ctx, h, 'command');
      return;
    }
    case 'addCard': {
      const n = eff.count || 1;
      for (let i = 0; i < n; i++) {
        getCardDef(eff.card);
        const uid = nextUid(ctx.run, 'c');
        c.cards[uid] = { uid, defId: eff.card, upgrade: 0, costMod: 0, temporary: true };
        let pile = eff.pile || 'discard';
        if (pile === 'hand' && c.piles.hand.length >= c.rules.handCap) pile = 'discard'; // never lost, never over cap
        c.piles[pile].push(uid);
        emit(ctx, 'card:created', { uid, defId: eff.card, pile, by: src.id });
      }
      return;
    }
    // ---------------------------------------------------------- parts (Phase 03)
    case 'dismantle': { if (src.targetPart) dismantlePart(ctx, src.targetPart, eff.amount); return; }
    case 'exposePart': {
      const f = src.targetPart && findPart(c, src.targetPart);
      if (f && f.part.state !== 'removed' && !f.part.exposed) { f.part.exposed = true; emit(ctx, 'part:exposed', { pid: f.part.pid, enemy: f.enemy.uid }); }
      return;
    }
    case 'loosenPart': {
      const f = src.targetPart && findPart(c, src.targetPart);
      if (f && f.part.state !== 'removed') { f.part.loose += eff.stacks; emit(ctx, 'part:loosened', { pid: f.part.pid, enemy: f.enemy.uid, loose: f.part.loose }); }
      return;
    }
    case 'securePart': {
      // enemy effect: secure one of its own parts (blocks the next dismantle attempt)
      const e = actor(ctx, src.id);
      const p = (e.parts || []).find((x) => x.partId === eff.part && x.state !== 'removed');
      if (p && !p.secured) { p.secured = true; emit(ctx, 'part:secured', { pid: p.pid, enemy: e.uid }); }
      return;
    }
    case 'repairPart': {
      const e = actor(ctx, src.id);
      const parts = (e.parts || []).filter((x) => x.state === 'active' && (!eff.part || x.partId === eff.part) && x.durability < x.maxDurability);
      const p = parts.sort((a, b) => a.durability / a.maxDurability - b.durability / b.maxDurability)[0];
      if (p) { const before = p.durability; p.durability = Math.min(p.maxDurability, p.durability + eff.amount); emit(ctx, 'part:repaired', { pid: p.pid, enemy: e.uid, amount: p.durability - before, durability: p.durability }); }
      return;
    }
    // ---------------------------------------------------------- deck lifecycle (Phase 03)
    case 'discard': {
      const hand = c.piles.hand;
      const n = Math.min(eff.amount, hand.length);
      const picked = withRng(c, 'card', (r) => r.shuffle(hand).slice(0, n));
      for (const uid of picked) { hand.splice(hand.indexOf(uid), 1); c.piles.discard.push(uid); }
      if (picked.length) emit(ctx, 'cards:discarded', { uids: picked });
      return;
    }
    case 'drawNextTurn': c.player.nextTurn.draw += eff.amount; emit(ctx, 'modifier:next_turn', { ...c.player.nextTurn }); return;
    case 'energyNextTurn': c.player.nextTurn.energy += eff.amount; emit(ctx, 'modifier:next_turn', { ...c.player.nextTurn }); return;
    case 'costModify': {
      const pool = c.piles.hand.filter((u) => energyCost(c.cards[u]) > 0);
      const picks = eff.scope === 'hand' ? pool : pool.length ? [withRng(c, 'card', (r) => r.pick(pool))] : [];
      for (const uid of picks) {
        const inst = c.cards[uid];
        if (eff.duration === 'combat') inst.costMod = (inst.costMod || 0) + eff.amount; else inst.tempCostMod = (inst.tempCostMod || 0) + eff.amount;
        emit(ctx, 'card:cost_changed', { uid, cost: energyCost(inst) });
      }
      return;
    }
    case 'if': {
      const ok = evalCond(ctx, eff.cond);
      resolveEffects(ctx, ok ? eff.then : eff.else || [], src);
      return;
    }
    default:
      throw new Error('Unknown effect op ' + eff.op);
  }
}

export function evalCond(ctx, cond) {
  if (cond.helper !== undefined) return (livingHelpers(ctx.combat).length > 0) === cond.helper;
  if (cond.threadMin !== undefined) return ctx.combat.player.thread >= cond.threadMin;
  throw new Error('Unknown condition ' + JSON.stringify(cond));
}

export function helperAct(ctx, h, reason) {
  const hdef = ctx.character.helpers[h.defId];
  emit(ctx, 'helper:acts', { helper: h.uid, reason });
  resolveEffects(ctx, hdef.endOfTurn, { id: h.uid, side: 'player' });
}

/** Attack hit: Taut/Slack/Frayed -> Block -> helper damage sharing -> HP -> Splinters thorns -> death. */
export function dealAttack(ctx, src, tgt, base, type, meta = {}) {
  const c = ctx.combat;
  const attacker = src.id === PLAYER ? actor(ctx, PLAYER) : actor(ctx, src.id);
  let amount = attackDamage(base, attacker.statuses, tgt.statuses);
  if (tgt.kind === 'enemy') { const k = bodyDamageTakenMult(tgt); if (k !== 1) amount = Math.floor(amount * k); }
  const blocked = Math.min(tgt.block, amount);
  tgt.block -= blocked;
  let rem = amount - blocked;
  let shared = 0;
  let sharedBy = null;
  if (tgt.id === PLAYER && rem > 0) {
    const h = livingHelpers(c)[0];
    if (h) {
      const hdef = ctx.character.helpers[h.defId];
      shared = Math.min(h.hp, Math.floor(rem * hdef.share));
      if (shared > 0) {
        h.hp -= shared;
        rem -= shared;
        sharedBy = h.uid;
      }
    }
  }
  const hpLoss = Math.min(tgt.hp, rem);
  tgt.hp -= hpLoss;
  emit(ctx, 'damage', { source: src.id, target: tgt.id, dmgType: type, amount, blocked, hpLoss, shared, sharedBy, hpAfter: tgt.hp, blockAfter: tgt.block, hit: meta.hit || 1, hits: meta.hits || 1, cardUid: src.cardUid || null });
  if (sharedBy) {
    const h = actor(ctx, sharedBy);
    if (h.hp <= 0) { h.hp = 0; h.alive = false; emit(ctx, 'helper:destroyed', { helper: h.uid }); }
  }
  checkDeath(ctx, tgt);
  // Splinters: being hit by an attack hurts the attacker (not itself an attack: no thorns loop).
  const thorns = stacks(tgt.statuses, 'splinters');
  if (thorns > 0 && c.status === 'active' && attacker.alive && amount > 0) {
    const tb = Math.min(attacker.block, thorns);
    attacker.block -= tb;
    const loss = Math.min(attacker.hp, thorns - tb);
    attacker.hp -= loss;
    emit(ctx, 'damage', { source: tgt.id, target: attacker.id, dmgType: 'thorns', amount: thorns, blocked: tb, hpLoss: loss, shared: 0, sharedBy: null, hpAfter: attacker.hp, blockAfter: attacker.block, hit: 1, hits: 1, thorns: true });
    checkDeath(ctx, attacker);
  }
}

/** Death handling + combat end detection, exact-once (status gate). */
export function checkDeath(ctx, a) {
  const c = ctx.combat;
  if (a.hp > 0) return;
  if (a.id === PLAYER) {
    if (c.status !== 'active') return;
    c.status = 'defeat';
    c.phase = 'ended';
    emit(ctx, 'combat:defeat', { turn: c.turn });
    return;
  }
  if (!a.alive) return;
  a.hp = 0;
  a.alive = false;
  a.block = 0;
  a.intent = null; // dead actors keep no intent / queue entry
  if (a.kind === 'helper') { emit(ctx, 'helper:destroyed', { helper: a.uid }); return; }
  emit(ctx, 'enemy:defeated', { target: a.uid, defId: a.defId });
  if (c.status === 'active' && livingEnemies(c).filter((e) => e.primary !== false).length === 0) {
    c.status = 'victory';
    c.phase = 'ended';
    emit(ctx, 'combat:victory', { turn: c.turn });
  }
}

// ------------------------------------------------------------------ part lifecycle
function recordSalvage(ctx, enemy, part, outcome) {
  ctx.combat.salvage.push({ pid: part.pid, partId: part.partId, enemy: enemy.uid, enemyDef: enemy.defId, outcome, turn: ctx.combat.turn, pristine: outcome === 'removed' && part.removedExposed && !part.everBroken });
}

function afterPartTransition(ctx, enemy) {
  // Immediate status removals granted by part state (e.g. Splinters lost with the shield).
  for (const m of activeModifiers(enemy)) {
    if (m.type === 'removeStatus' && enemy.statuses[m.status]) { delete enemy.statuses[m.status]; emit(ctx, 'status:removed', { target: enemy.uid, status: m.status }); }
  }
  // Intent revalidation: a disabled move is replaced now; value changes are re-shown.
  if (enemy.alive && enemy.intent && isMoveDisabled(enemy, enemy.intent.moveId)) {
    const old = enemy.intent.moveId;
    planIntent(ctx, enemy, { revalidate: true });
    emit(ctx, 'intent:revalidated', { enemy: enemy.uid, from: old, to: enemy.intent.moveId });
  } else if (enemy.alive) emit(ctx, 'intent:updated', { enemy: enemy.uid });
}

/** Part damage hit: Taut/Slack of the attacker, then weakness x1.25 (floor) and Exposed x1.5 (floor). */
export function partHit(ctx, src, pid, base, dmgType) {
  const f = findPart(ctx.combat, pid);
  if (!f || !f.enemy.alive || f.part.state === 'removed') return;
  const { part, enemy } = f;
  const attacker = src.id === PLAYER ? actor(ctx, PLAYER) : actor(ctx, src.id);
  const pre = attackDamage(base, attacker.statuses, {});
  const { amount, weak, exposedBonus } = partDamageAmount(enemy.defId, part, pre, dmgType);
  if (part.exposed) part.exposed = false;
  if (part.state === 'broken') { emit(ctx, 'part:damaged', { pid, enemy: enemy.uid, dmgType, amount: 0, weak, exposed: exposedBonus, durability: 0, maxDurability: part.maxDurability, state: 'broken', cardUid: src.cardUid || null }); return; }
  part.durability = Math.max(0, part.durability - amount);
  emit(ctx, 'part:damaged', { pid, enemy: enemy.uid, dmgType, amount, weak, exposed: exposedBonus, durability: part.durability, maxDurability: part.maxDurability, state: part.state, cardUid: src.cardUid || null });
  if (part.durability === 0 && part.state === 'active') {
    part.state = 'broken';
    part.everBroken = true;
    part.secured = false;
    recordSalvage(ctx, enemy, part, 'broken');
    emit(ctx, 'part:broken', { pid, partId: part.partId, enemy: enemy.uid });
    afterPartTransition(ctx, enemy);
  }
}

/** Dismantle: progress += amount + Loose (Exposed x1.5); Secured negates one attempt. Removal is terminal. */
export function dismantlePart(ctx, pid, base) {
  const f = findPart(ctx.combat, pid);
  if (!f || !f.enemy.alive || f.part.state === 'removed') return;
  const { part, enemy } = f;
  const def = partDef(enemy.defId, part.partId);
  if (part.state === 'broken' && !def.removableWhenBroken) return;
  if (part.secured) {
    part.secured = false;
    emit(ctx, 'part:secure_blocked', { pid, enemy: enemy.uid });
    return;
  }
  const { amount, exposedBonus } = dismantleAmount(part, base);
  const wasExposed = part.exposed;
  if (part.exposed) part.exposed = false;
  part.progress = Math.min(part.resistance, part.progress + amount);
  emit(ctx, 'part:dismantled', { pid, enemy: enemy.uid, amount, progress: part.progress, resistance: part.resistance, exposed: exposedBonus });
  if (part.progress >= part.resistance) {
    part.state = 'removed';
    part.removedExposed = wasExposed;
    part.exposed = false; part.secured = false;
    recordSalvage(ctx, enemy, part, 'removed');
    emit(ctx, 'part:removed', { pid, partId: part.partId, enemy: enemy.uid, pristine: wasExposed && !part.everBroken });
    afterPartTransition(ctx, enemy);
  }
}
