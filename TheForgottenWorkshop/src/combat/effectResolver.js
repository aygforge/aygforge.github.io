// EffectResolver: the ONE interpreter for card, enemy-move, helper and curse effects.
// New mechanics are added as opcodes here (never as name-based branches elsewhere).
// Every mutation emits a domain event; presentation replays events and never computes results.
import { emit, actor, PLAYER, livingEnemies, livingHelpers, drawCards, withRng, nextUid } from './combatState.js';
import { addStatus, attackDamage, stacks, getStatusDef } from './statusRules.js';
import { getCardDef } from '../cards/cardRegistry.js';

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
        c.piles[eff.pile || 'discard'].push(uid);
        emit(ctx, 'card:created', { uid, defId: eff.card, pile: eff.pile || 'discard', by: src.id });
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
  const amount = attackDamage(base, attacker.statuses, tgt.statuses);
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
