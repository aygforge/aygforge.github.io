// EffectResolver: the ONE interpreter for card, enemy-move, helper and curse effects.
// New mechanics are added as opcodes here (never as name-based branches elsewhere).
// Every mutation emits a domain event; presentation replays events and never computes results.
import { emit, actor, PLAYER, livingEnemies, livingHelpers, drawCards, withRng, nextUid } from './combatState.js';
import { addStatus, attackDamage, stacks, getStatusDef, scaleEffects, statusHooks } from './statusRules.js';
import { resId, resValue, changeRes, scheduleProgram, triggerProgramEarly, tickProgram, cancelProgram, repairMechanism, jamMechanism, mechanismState, markPart, clearMarks, partMarks, markParams } from '../characters/characterRules.js';
import { getCardDef, energyCost } from '../cards/cardRegistry.js';
import { findPart, partDef, partDamageAmount, dismantleAmount, bodyDamageTakenMult, isMoveDisabled, activeModifiers } from '../salvage/partRules.js';
import { planIntent } from './enemyAI.js';
import { changeResource, clampResources, createEnemyActor, livingSupports, supportCap, nextSummon, checkPhase, isPrimary, condHolds, ensureActorState } from './actorRules.js';
import { getEnemyDef, getMove } from '../enemies/enemyRegistry.js';
import { effectiveMoveEffects } from '../salvage/partRules.js';
import { bodyDamageBonus, partDamageBonus, weakHitBonus, dismantleBonus, blockBonus, helperDamageBonus, helperMaxHpBonus, keenBonus, programDamageBonus, markDamageBonus } from '../workshop/equipmentRules.js';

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
    // enemy-side ally selectors (supports protecting their summoner / the primary actor)
    case 'summoner': case 'primary_ally': {
      const me = c.enemies.find((e) => e.uid === src.id);
      const owner = me?.summonedBy && c.enemies.find((e) => e.uid === me.summonedBy && e.alive);
      const prim = owner || livingEnemies(c).find((e) => isPrimary(e) && e.uid !== src.id);
      return prim ? [prim.uid] : [];
    }
    case 'weakest_ally': {
      const pool = livingEnemies(c).filter((e) => e.uid !== src.id);
      const w = [...pool].sort((a, b) => (isPrimary(b) - isPrimary(a)) || a.hp / a.maxHp - b.hp / b.maxHp)[0];
      return w ? [w.uid] : [];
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
      let base = eff.amountFrom ? amountFrom(ctx, eff.amountFrom, src) : eff.amount;
      const hits = eff.hits || 1;
      const dtype = eff.type || 'neutral';
      // Phase 06: programmed payloads gain Momentum (+ equipment) per hit.
      if (src.programmed) base += stacks(c.player.statuses, 'momentum') * getStatusDef('momentum').params.programDamagePerStack + programDamageBonus(ctx);
      // A card aimed at a part routes its (untargeted) damage effects to that part's durability only.
      if (!eff.target && src.targetPart) {
        let pb = src.id === PLAYER && src.cardUid ? partDamageBonus(ctx, dtype) : 0; // crafted equipment (Phase 05)
        if (eff.keen && src.id === PLAYER) pb += keenAmount(ctx); // Sharpness: eligible (Keen) part hits only
        for (let h = 0; h < hits; h++) { if (c.status !== 'active') return; partHit(ctx, src, src.targetPart, base + pb, dtype); }
        return;
      }
      // Crafted equipment: player card attacks gain the body bonus; helpers gain the helper bonus.
      if (src.id === PLAYER && src.cardUid) base += bodyDamageBonus(ctx, dtype);
      else if (src.helper) base += helperDamageBonus(ctx);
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
        const amount = (eff.amountFrom ? amountFrom(ctx, eff.amountFrom, src) : eff.amount) + (id === PLAYER && src.id === PLAYER && src.cardUid ? blockBonus(ctx) : 0);
        a.block += amount;
        emit(ctx, 'block:gained', { target: id, amount, blockAfter: a.block });
      }
      return;
    }
    // Thread ops are the Tailor's names for the generic resource ops (kept: stable card data).
    case 'gainThread': changeRes(ctx, 'thread', eff.amount); return;
    case 'spendThread': changeRes(ctx, 'thread', -(eff.amount === 'all' ? resValue(c, 'thread') : Math.min(eff.amount, resValue(c, 'thread')))); return;
    case 'gainRes': {
      const id = eff.res || resId(c);
      if (id !== resId(c)) return; // another character's resource: no effect (never converted)
      changeRes(ctx, id, eff.amount);
      return;
    }
    case 'spendRes': {
      const id = eff.res || resId(c);
      if (id !== resId(c)) return;
      changeRes(ctx, id, -(eff.amount === 'all' ? resValue(c, id) : Math.min(eff.amount, resValue(c, id))));
      return;
    }
    // ---------------------------------------------------------- Clockmaker (Phase 06)
    case 'program': scheduleProgram(ctx, eff, src); return;
    case 'triggerProgram': triggerProgramEarly(ctx, eff.count || 1, resolveEffects); return;
    case 'advanceProgram': tickProgram(ctx, 'any', resolveEffects, eff.amount || 1); return;
    case 'cancelProgram': cancelProgram(ctx, eff.which || 'newest', eff.refund || 0); return;
    case 'repairMechanism': repairMechanism(ctx, 'card'); return;
    case 'jamMechanism': jamMechanism(ctx, 'card'); return;
    // ---------------------------------------------------------- Carver (Phase 06)
    case 'markPart': {
      if (eff.scope === 'enemy') {
        const f = src.targetPart ? findPart(c, src.targetPart) : null;
        const e = f ? f.enemy : src.targetId ? actor(ctx, src.targetId) : null;
        if (e?.alive) for (const p of e.parts || []) if (p.state !== 'removed') markPart(ctx, p.pid, eff.stacks);
      } else if (src.targetPart) markPart(ctx, src.targetPart, eff.stacks);
      return;
    }
    case 'clearMarks': { if (src.targetPart) clearMarks(ctx, src.targetPart, 'consumed'); return; }
    // ---------------------------------------------------------- Tailor (Phase 06)
    case 'blockHelper': {
      for (const h of livingHelpers(c)) { h.block = (h.block || 0) + eff.amount; emit(ctx, 'block:gained', { target: h.uid, amount: eff.amount, blockAfter: h.block }); }
      return;
    }
    case 'draw': drawCards(ctx, eff.amount); return;
    case 'reduceBlock': {
      // Guard break: strips Block without dealing damage (e.g. the Button-Eyed Doll unpicks your guard).
      for (const id of targetsFor(ctx, eff, src, sourceIsPlayerSide(src) ? 'enemy' : 'player')) {
        const a = actor(ctx, id);
        const n = Math.min(a.block, eff.amount);
        if (n > 0) { a.block -= n; emit(ctx, 'block:reduced', { target: id, amount: n, blockAfter: a.block }); }
      }
      return;
    }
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
        afterDamaged(ctx, a);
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
        const maxHp = hdef.maxHp + helperMaxHpBonus(ctx);
        const h = { uid: nextUid(ctx.run, 'h'), defId: eff.helper, kind: 'helper', side: 'player', hp: maxHp, maxHp, block: 0, statuses: {}, alive: true };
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
    case 'dismantle': {
      if (!src.targetPart) return;
      let n = (eff.amountFrom ? amountFrom(ctx, eff.amountFrom, src) : eff.amount) + (src.id === PLAYER && src.cardUid ? dismantleBonus(ctx) : 0);
      if (src.id === PLAYER) n += stacks(c.player.statuses, 'steady_hand') * getStatusDef('steady_hand').params.dismantlePerStack;
      if (eff.keen && src.id === PLAYER) n += keenAmount(ctx);
      dismantlePart(ctx, src.targetPart, n);
      return;
    }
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
      // Repairs ACTIVE parts only (broken/removed are terminal). scope 'allies' = any living enemy-side
      // actor (primary first). Eligible target = lowest durability ratio; ties by actor slot then part order.
      const me = actor(ctx, src.id);
      const owners = eff.scope === 'allies' ? [...livingEnemies(c)].sort((a, b) => isPrimary(b) - isPrimary(a) || a.slot - b.slot) : [me];
      const cand = [];
      for (const o of owners) (o.parts || []).forEach((x, i) => { if (x.state === 'active' && (!eff.part || x.partId === eff.part) && x.durability < x.maxDurability) cand.push({ o, x, i }); });
      cand.sort((a, b) => a.x.durability / a.x.maxDurability - b.x.durability / b.x.maxDurability || a.o.slot - b.o.slot || a.i - b.i);
      const pick = cand[0];
      if (pick) { const p = pick.x; const before = p.durability; p.durability = Math.min(p.maxDurability, p.durability + eff.amount); emit(ctx, 'part:repaired', { pid: p.pid, enemy: pick.o.uid, amount: p.durability - before, durability: p.durability }); }
      else emit(ctx, 'part:repair_none', { by: src.id });
      return;
    }
    // ---------------------------------------------------------- generic actor contracts (Phase 04, GDD U1/U4/U5)
    case 'summonSupport': {
      const me = actor(ctx, src.id);
      ensureActorState(me);
      if (livingSupports(c, me).length >= supportCap(me)) { emit(ctx, 'summon:capped', { by: me.uid }); return; }
      const nxt = eff.sequence ? nextSummon(c, me, eff.sequence) : { defId: eff.support, index: 0 };
      if (!nxt) { emit(ctx, 'summon:none', { by: me.uid }); return; }
      if (eff.sequence) me.summonSeq = (nxt.index + 1) % eff.sequence.length;
      const slot = Math.max(...c.enemies.map((e) => e.slot)) + 1;
      const s = createEnemyActor(ctx.run, nxt.defId, slot, { primary: false, summonedBy: me.uid });
      s.justSummoned = c.phase === 'enemy';
      c.enemies.push(s);
      emit(ctx, 'enemy:summoned', { enemy: s.uid, defId: s.defId, by: me.uid, slot, hp: s.hp });
      planIntent(ctx, s, { tick: false });
      return;
    }
    case 'commandAllies': {
      // U4 immediate ally action: deterministic snapshot by slot, re-validated before each action,
      // does not consume the ally's scheduled turn/counter/cooldown, no recursive commands.
      const me = actor(ctx, src.id);
      if (src.immediate || c.ledger?.commandDepth > 0) { emit(ctx, 'command:blocked', { by: me.uid }); return; }
      c.ledger = c.ledger || {};
      c.ledger.commandDepth = 1;
      const snapshot = livingSupports(c, me).map((x) => x.uid);
      emit(ctx, 'command:issued', { by: me.uid, allies: snapshot });
      for (const uid of snapshot) {
        if (c.status !== 'active' || ctx.run.player.hp <= 0) break;
        const ally = c.enemies.find((e) => e.uid === uid);
        if (!ally || !ally.alive) { emit(ctx, 'ally:skipped', { ally: uid }); continue; }
        const def = getEnemyDef(ally.defId);
        if (!def.immediateMove) continue;
        const move = getMove(ally.defId, def.immediateMove);
        emit(ctx, 'ally:immediate', { ally: uid, moveId: move.id, by: me.uid });
        resolveEffects(ctx, effectiveMoveEffects(ally, move), { id: uid, side: 'enemy', immediate: true });
      }
      c.ledger.commandDepth = 0;
      return;
    }
    case 'gainResource': { const me = actor(ctx, src.id); ensureActorState(me); changeResource(ctx, me, eff.resource, eff.amount); return; }
    case 'spendResource': {
      const me = actor(ctx, src.id);
      ensureActorState(me);
      const cur = me.resources?.[eff.resource]?.value || 0;
      changeResource(ctx, me, eff.resource, -(eff.amount === 'all' ? cur : Math.min(cur, eff.amount)));
      return;
    }
    case 'setFlag': { const me = actor(ctx, src.id); me.flags = { ...(me.flags || {}), [eff.flag]: eff.value ?? true }; emit(ctx, 'flag:set', { actor: me.uid, flag: eff.flag }); return; }
    case 'clearFlag': { const me = actor(ctx, src.id); if (me.flags?.[eff.flag]) { delete me.flags[eff.flag]; emit(ctx, 'flag:cleared', { actor: me.uid, flag: eff.flag }); } return; }
    case 'interceptor': {
      // Support Absorb: the first living support in priority order will take one full body-damage
      // instance aimed at this actor until its next normal turn.
      const me = actor(ctx, src.id);
      const sup = (eff.priority || []).map((d) => livingSupports(c, me).find((x) => x.defId === d)).find(Boolean);
      if (!sup) { emit(ctx, 'interceptor:none', { actor: me.uid }); return; }
      me.interceptor = { by: sup.uid, set: c.turn };
      emit(ctx, 'interceptor:set', { actor: me.uid, by: sup.uid });
      return;
    }
    case 'ifActor': {
      const me = actor(ctx, src.id);
      resolveEffects(ctx, condHolds(ctx, me, eff.when) ? eff.then : eff.else || [], src);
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
      const ok = evalCond(ctx, eff.cond, src);
      resolveEffects(ctx, ok ? eff.then : eff.else || [], src);
      return;
    }
    default:
      throw new Error('Unknown effect op ' + eff.op);
  }
}

export function evalCond(ctx, cond, src = {}) {
  const c = ctx.combat;
  if (cond.helper !== undefined) return (livingHelpers(c).length > 0) === cond.helper;
  if (cond.threadMin !== undefined) return resValue(c, 'thread') >= cond.threadMin;
  if (cond.resMin !== undefined) return resValue(c) >= cond.resMin;
  if (cond.playedMin !== undefined) return (c.player.turnPlays || 0) >= cond.playedMin;
  if (cond.mechanism !== undefined) return mechanismState(c) === cond.mechanism;
  if (cond.programMin !== undefined) return (c.player.program?.length || 0) >= cond.programMin;
  if (cond.marked !== undefined) { const f = src.targetPart && findPart(c, src.targetPart); return (partMarks(f?.part) > 0) === cond.marked; }
  if (cond.exposed !== undefined) { const f = src.targetPart && findPart(c, src.targetPart); return !!f?.part.exposed === cond.exposed; }
  if (cond.blockMin !== undefined) return c.player.block >= cond.blockMin;
  throw new Error('Unknown condition ' + JSON.stringify(cond));
}

/** Phase 06: derived amounts. source = a resource id | played | marks | program | block. */
export function amountFrom(ctx, from, src = {}) {
  const c = ctx.combat;
  let v;
  switch (from.source) {
    case 'thread': case 'windup': case 'sharpness': v = resValue(c, from.source); break;
    case 'played': v = c.player.turnPlays || 0; break;
    case 'program': v = c.player.program?.length || 0; break;
    case 'block': v = c.player.block; break;
    case 'marks': {
      const f = src.targetPart && findPart(c, src.targetPart);
      if (f) v = partMarks(f.part);
      else { const e = src.targetId && c.enemies.find((x) => x.uid === src.targetId); v = e ? (e.parts || []).reduce((n, p) => n + partMarks(p), 0) : 0; }
      break;
    }
    default: throw new Error('Unknown amount source ' + from.source);
  }
  return Math.max(0, v * (from.mult ?? 1) + (from.add || 0));
}

/** Sharpness bonus for a Keen effect: current Sharpness + equipment Keen bonus (when Sharpness > 0). */
function keenAmount(ctx) {
  const c = ctx.combat;
  if (resId(c) !== 'sharpness') return 0;
  const s = resValue(c, 'sharpness');
  return s > 0 ? s + keenBonus(ctx) : 0;
}

/** Status hooks (power statuses): run each hook once with its effects scaled by stacks. */
export function runStatusHooks(ctx, hook) {
  for (const s of statusHooks(ctx.combat.player.statuses, hook)) {
    if (ctx.combat.status !== 'active') return;
    emit(ctx, 'status:hook', { status: s.id, hook, stacks: s.n });
    resolveEffects(ctx, scaleEffects(s.def.hooks[hook], s.n), { id: PLAYER, side: 'player', hook: s.id });
  }
}

export function helperAct(ctx, h, reason) {
  const hdef = ctx.character.helpers[h.defId];
  emit(ctx, 'helper:acts', { helper: h.uid, reason });
  resolveEffects(ctx, hdef.endOfTurn, { id: h.uid, side: 'player', helper: true });
}

/** Attack hit: Taut/Slack/Frayed -> Block -> helper damage sharing -> HP -> Splinters thorns -> death. */
export function dealAttack(ctx, src, tgt, base, type, meta = {}) {
  const c = ctx.combat;
  const attacker = src.id === PLAYER ? actor(ctx, PLAYER) : actor(ctx, src.id);
  // Temporary damage interceptor (Support Absorb): one full body-damage instance is redirected.
  if (tgt.kind === 'enemy' && tgt.interceptor && sourceIsPlayerSide(src)) {
    const by = c.enemies.find((e) => e.uid === tgt.interceptor.by);
    tgt.interceptor = null;
    if (by && by.alive) {
      emit(ctx, 'interceptor:absorbed', { actor: tgt.uid, by: by.uid, hit: meta.hit || 1 });
      dealAttack(ctx, src, by, base, type, meta);
      return;
    }
    emit(ctx, 'interceptor:expired', { actor: tgt.uid, by: by?.uid || null });
  }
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
      // The helper takes its share on its own Block first (Phase 06 helper protection), then HP.
      const want = Math.floor(rem * hdef.share);
      const hb = Math.min(h.block || 0, want);
      if (hb) h.block -= hb;
      shared = hb + Math.min(h.hp, want - hb);
      if (shared > 0) {
        h.hp -= shared - hb;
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
  afterDamaged(ctx, tgt);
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
  a.interceptor = null;
  emit(ctx, 'enemy:defeated', { target: a.uid, defId: a.defId, primary: isPrimary(a) });
  // Support defeat trigger: data-driven, exactly once per actor (ledger survives save/reload).
  const od = getEnemyDef(a.defId).onDefeat;
  c.ledger = c.ledger || { defeatTriggers: {} };
  c.ledger.defeatTriggers = c.ledger.defeatTriggers || {};
  if (od && !c.ledger.defeatTriggers[a.uid] && c.status === 'active') {
    c.ledger.defeatTriggers[a.uid] = c.turn;
    emit(ctx, 'defeat:trigger', { actor: a.uid, defId: a.defId });
    resolveEffects(ctx, od, { id: a.uid, side: 'enemy', trigger: true });
  }
  // Interceptors pointing at a dead support are dropped.
  for (const e of c.enemies) if (e.interceptor?.by === a.uid) { e.interceptor = null; emit(ctx, 'interceptor:expired', { actor: e.uid, by: a.uid }); }
  if (c.status === 'active' && livingEnemies(c).filter(isPrimary).length === 0) {
    c.status = 'victory';
    c.phase = 'ended';
    // Encounter completion: remaining supports leave the fight (no independent reward or loot).
    for (const s of livingEnemies(c)) { s.alive = false; s.intent = null; s.interceptor = null; emit(ctx, 'support:dismissed', { target: s.uid, defId: s.defId }); }
    emit(ctx, 'combat:victory', { turn: c.turn, context: c.context || 'normal' });
  }
}

/** Phase transitions after any HP loss: exactly once, only for living actors; intent is re-planned. */
function afterDamaged(ctx, a) {
  if (!a || a.kind !== 'enemy' || !a.alive || ctx.combat.status !== 'active') return;
  const next = checkPhase(ctx, a);
  if (!next) return;
  if (next.onEnter) resolveEffects(ctx, next.onEnter, { id: a.uid, side: 'enemy' });
  if (!a.alive || ctx.combat.status !== 'active') return;
  const old = a.intent?.moveId;
  planIntent(ctx, a, { tick: false });
  emit(ctx, 'intent:revalidated', { enemy: a.uid, from: old, to: a.intent.moveId, reason: 'phase' });
}

// ------------------------------------------------------------------ part lifecycle
function recordSalvage(ctx, enemy, part, outcome) {
  ctx.combat.salvage.push({ pid: part.pid, partId: part.partId, enemy: enemy.uid, enemyDef: enemy.defId, outcome, turn: ctx.combat.turn, pristine: outcome === 'removed' && part.removedExposed && !part.everBroken });
}

function afterPartTransition(ctx, enemy) {
  // Immediate status removals granted by part state (e.g. Splinters lost with the shield).
  for (const m of activeModifiers(enemy)) {
    if (m.type === 'removeStatus' && enemy.statuses[m.status]) { delete enemy.statuses[m.status]; emit(ctx, 'status:removed', { target: enemy.uid, status: m.status }); }
    if (m.type === 'clearFlag' && enemy.flags?.[m.flag]) { delete enemy.flags[m.flag]; emit(ctx, 'flag:cleared', { actor: enemy.uid, flag: m.flag, reason: 'part' }); }
  }
  // A reduced effective maximum clamps the current resource value immediately.
  if (enemy.resources && Object.keys(enemy.resources).length) clampResources(ctx, enemy);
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
  let pre = attackDamage(base, attacker.statuses, {});
  // Phase 06: Carve Marks (bound to this PartInstance) and Brittle (on the parent) add flat part damage.
  if (sourceIsPlayerSide(src)) {
    const marks = partMarks(part);
    if (marks) pre += marks * markParams().partDamagePerStack + (src.id === PLAYER ? markDamageBonus(ctx) : 0);
    if (stacks(enemy.statuses, 'brittle')) pre += getStatusDef('brittle').params.partDamageTakenBonus;
  }
  const r = partDamageAmount(enemy.defId, part, pre, dmgType);
  const { weak, exposedBonus } = r;
  const amount = r.amount + (weak && src.id === PLAYER && src.cardUid ? weakHitBonus(ctx) : 0);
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
  const { amount, exposedBonus } = dismantleAmount(part, base + partMarks(part) * markParams().dismantlePerStack);
  const wasExposed = part.exposed;
  if (part.exposed) part.exposed = false;
  part.progress = Math.min(part.resistance, part.progress + amount);
  emit(ctx, 'part:dismantled', { pid, enemy: enemy.uid, amount, progress: part.progress, resistance: part.resistance, exposed: exposedBonus });
  if (part.progress >= part.resistance) {
    part.state = 'removed';
    part.removedExposed = wasExposed;
    part.exposed = false; part.secured = false;
    if (partMarks(part)) clearMarks(ctx, pid, 'removed');
    recordSalvage(ctx, enemy, part, 'removed');
    emit(ctx, 'part:removed', { pid, partId: part.partId, enemy: enemy.uid, pristine: wasExposed && !part.everBroken });
    afterPartTransition(ctx, enemy);
  }
}
