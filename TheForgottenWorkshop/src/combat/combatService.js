// CombatService: turn lifecycle, card play validation/resolution, enemy action queue, intents,
// victory/defeat. All functions mutate the passed RunState only after validation and return
// ordered domain events. Called exclusively through GameController (validate→compute→commit→events).
import { Rng, deriveSeed } from '../core/rng.js';
import { emit, actor, PLAYER, livingEnemies, livingHelpers, drawCards, removeFrom, shuffleInto, withRng, nextUid, pileCounts, enemyByUid } from './combatState.js';
import { resolveEffects, helperAct, evalCond, dealAttack } from './effectResolver.js';
import { decayStatuses, attackDamage, stacks } from './statusRules.js';
import { effectiveDef, energyCost, threadCost, getCardDef } from '../cards/cardRegistry.js';
import { getEnemyDef, getEncounter, getMove } from '../enemies/enemyRegistry.js';

export const COMBAT_VERSION = 1;

export function rulesFor(character) {
  return {
    energyPerTurn: character.baseStats.energyPerTurn,
    drawPerTurn: character.baseStats.drawPerTurn,
    handCap: character.baseStats.handCap,
    threadMax: character.resource.max,
    threadStart: character.resource.startOfCombat,
  };
}

const mkCtx = (run, character) => ({ run, combat: run.combat, ev: [], character });

/** Create combat for an encounter in a room. Entry pose is kept for presentation/return. */
export function startCombat(run, character, { roomId, encounterId, entryPose }) {
  if (run.combat) throw new Error('combat already active');
  const enc = getEncounter(encounterId);
  const rules = rulesFor(character);
  const seedBase = deriveSeed(run.seed, 'combat', roomId);
  const combat = {
    v: COMBAT_VERSION,
    id: `cb_${roomId}`,
    roomId,
    encounterId,
    status: 'active',
    phase: 'player',
    turn: 0,
    entryPose: { ...entryPose },
    rules,
    player: { block: 0, energy: 0, maxEnergy: rules.energyPerTurn, thread: rules.threadStart, statuses: {} },
    cards: {},
    piles: { draw: [], hand: [], discard: [], exhaust: [], powers: [], resolving: [] },
    enemies: [],
    helpers: [],
    rng: {
      shuffle: new Rng(deriveSeed(seedBase, 'shuffle')).getState(),
      ai: new Rng(deriveSeed(seedBase, 'ai')).getState(),
      target: new Rng(deriveSeed(seedBase, 'target')).getState(),
    },
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0 },
    seq: 0,
  };
  run.combat = combat;
  const ctx = mkCtx(run, character);
  for (const inst of run.deck) combat.cards[inst.uid] = { uid: inst.uid, defId: inst.defId, upgrade: inst.upgrade || 0, costMod: 0 };
  combat.piles.draw = shuffleInto(ctx, run.deck.map((c) => c.uid));
  enc.enemies.forEach((defId, slot) => {
    const d = getEnemyDef(defId);
    const uid = nextUid(run, 'e');
    combat.enemies.push({ uid, id: uid, kind: 'enemy', defId, slot, hp: d.baseHP, maxHp: d.baseHP, block: d.baseBlock || 0, statuses: { ...(d.startStatuses || {}) }, alive: true, primary: true, intent: null, history: [], cycle: null });
  });
  emit(ctx, 'combat:started', { roomId, encounterId, enemies: combat.enemies.map((e) => ({ uid: e.uid, defId: e.defId, slot: e.slot, hp: e.hp })) });
  for (const e of combat.enemies) planIntent(ctx, e);
  startPlayerTurn(ctx);
  return ctx.ev;
}

function startPlayerTurn(ctx) {
  const c = ctx.combat;
  c.turn += 1;
  c.phase = 'player';
  c.player.block = 0;
  c.player.energy = c.player.maxEnergy;
  emit(ctx, 'turn:player', { turn: c.turn, energy: c.player.energy });
  drawCards(ctx, c.rules.drawPerTurn);
}

// ------------------------------------------------------------------ play card
/** Pure validation (no mutation). Returns { ok, reason?, def, cost, tcost }. */
export function validatePlay(run, character, uid, targetId) {
  const c = run.combat;
  if (!c || c.status !== 'active') return { ok: false, reason: 'no_combat' };
  if (c.phase !== 'player') return { ok: false, reason: 'not_your_turn' };
  if (!c.piles.hand.includes(uid)) return { ok: false, reason: 'not_in_hand' };
  const inst = c.cards[uid];
  const def = effectiveDef(inst.defId, inst.upgrade);
  if (def.unplayable) return { ok: false, reason: 'unplayable', def };
  const cost = energyCost(inst);
  const tcost = threadCost(inst);
  if (def.requires?.helper && !livingHelpers(c).length) return { ok: false, reason: 'needs_helper', def };
  if (def.requires?.threadMin && c.player.thread < def.requires.threadMin) return { ok: false, reason: 'no_thread', def };
  if (cost > c.player.energy) return { ok: false, reason: 'no_energy', def, cost };
  if (tcost > c.player.thread) return { ok: false, reason: 'no_thread', def, tcost };
  if (def.target === 'enemy') {
    if (!targetId) return { ok: false, reason: 'needs_target', def };
    const e = enemyByUid(c, targetId);
    if (!e || !e.alive) return { ok: false, reason: 'invalid_target', def };
  } else if (targetId) {
    return { ok: false, reason: 'no_target_needed', def };
  }
  return { ok: true, def, cost, tcost };
}

export function playCard(run, character, uid, targetId) {
  const v = validatePlay(run, character, uid, targetId);
  if (!v.ok) return { ok: false, reason: v.reason, events: [] };
  const ctx = mkCtx(run, character);
  const c = ctx.combat;
  const { def, cost, tcost } = v;
  c.player.energy -= cost;
  if (tcost) c.player.thread -= tcost;
  removeFrom(c.piles.hand, uid);
  c.piles.resolving.push(uid);
  c.stats.cardsPlayed++;
  emit(ctx, 'card:played', { uid, defId: def.id, target: targetId || null, cost, tcost, energy: c.player.energy, thread: c.player.thread, cardType: def.type });
  resolveEffects(ctx, def.effects, { id: PLAYER, side: 'player', targetId, cardUid: uid });
  removeFrom(c.piles.resolving, uid);
  const dest = def.type === 'power' ? 'powers' : def.exhaust ? 'exhaust' : 'discard';
  c.piles[dest].push(uid);
  emit(ctx, 'card:moved', { uid, to: dest });
  return { ok: true, events: ctx.ev };
}

// ------------------------------------------------------------------ end turn / enemy turn
export function endTurn(run, character) {
  const c = run.combat;
  if (!c || c.status !== 'active') return { ok: false, reason: 'no_combat', events: [] };
  if (c.phase !== 'player') return { ok: false, reason: 'not_your_turn', events: [] };
  const ctx = mkCtx(run, character);
  emit(ctx, 'turn:end', { turn: c.turn });
  // End-of-turn hand: curses trigger, ethereal exhausts, the rest is discarded.
  for (const uid of [...c.piles.hand]) {
    const inst = c.cards[uid];
    const def = effectiveDef(inst.defId, inst.upgrade);
    if (def.endOfTurnInHand && c.status === 'active') resolveEffects(ctx, def.endOfTurnInHand, { id: PLAYER, side: 'player', cardUid: uid });
  }
  if (c.status !== 'active') return { ok: true, events: ctx.ev };
  const exhausted = [], discarded = [];
  for (const uid of [...c.piles.hand]) {
    const def = effectiveDef(c.cards[uid].defId, c.cards[uid].upgrade);
    removeFrom(c.piles.hand, uid);
    if (def.ethereal) { c.piles.exhaust.push(uid); exhausted.push(uid); } else if (!def.retain) { c.piles.discard.push(uid); discarded.push(uid); } else c.piles.hand.push(uid);
  }
  emit(ctx, 'hand:discarded', { discarded, exhausted });
  // Helpers act at the end of the player's turn.
  for (const h of livingHelpers(c)) { if (c.status !== 'active') break; helperAct(ctx, h, 'turn_end'); }
  if (c.status !== 'active') return { ok: true, events: ctx.ev };
  const pd = decayStatuses(c.player.statuses);
  if (pd.length) emit(ctx, 'status:decayed', { target: PLAYER, changes: pd });
  runEnemyTurn(ctx);
  if (c.status === 'active') startPlayerTurn(ctx);
  return { ok: true, events: ctx.ev };
}

function runEnemyTurn(ctx) {
  const c = ctx.combat;
  c.phase = 'enemy';
  emit(ctx, 'turn:enemy', { turn: c.turn });
  // Action queue = deterministic snapshot of living enemies by slot. Dead actors are skipped.
  const queue = livingEnemies(c).map((e) => e.uid);
  for (const e of livingEnemies(c)) { if (e.block) { e.block = 0; emit(ctx, 'block:cleared', { target: e.uid }); } }
  for (const uid of queue) {
    if (c.status !== 'active') return;
    const e = enemyByUid(c, uid);
    if (!e.alive || !e.intent) continue;
    const move = getMove(e.defId, e.intent.moveId);
    emit(ctx, 'enemy:acts', { enemy: uid, moveId: move.id });
    resolveEffects(ctx, move.effects, { id: uid, side: 'enemy' });
    e.history.push(move.id);
    if (e.history.length > 6) e.history.shift();
  }
  if (c.status !== 'active') return;
  for (const e of livingEnemies(c)) {
    const d = decayStatuses(e.statuses);
    if (d.length) emit(ctx, 'status:decayed', { target: e.uid, changes: d });
  }
  for (const e of livingEnemies(c)) planIntent(ctx, e);
}

// ------------------------------------------------------------------ AI / intents
export function planIntent(ctx, e) {
  const def = getEnemyDef(e.defId);
  const ai = def.ai;
  let moveId;
  if (ai.type === 'cycle') {
    if (e.cycle === null || e.cycle === undefined) e.cycle = ai.start === 'random' ? withRng(ctx.combat, 'ai', (r) => r.int(0, ai.order.length - 1)) : 0;
    else e.cycle = (e.cycle + 1) % ai.order.length;
    moveId = ai.order[e.cycle];
  } else if (ai.type === 'weighted') {
    if (!e.history.length && !e.intent && ai.first) moveId = ai.first;
    else {
      const options = def.moves.filter((m) => {
        const max = ai.maxRepeat?.[m.id];
        if (!max) return true;
        const tail = e.history.slice(-max);
        return !(tail.length === max && tail.every((x) => x === m.id));
      });
      moveId = withRng(ctx.combat, 'ai', (r) => r.weighted(options, (m) => ai.weights[m.id] || 1)).id;
    }
  } else throw new Error('Unknown AI type ' + ai.type);
  e.intent = { moveId };
  emit(ctx, 'intent:planned', { enemy: e.uid, moveId });
}

/** Intent as shown to the player (real numbers after Taut/Slack/Frayed). Pure. */
export function intentPreview(run, enemyUid) {
  const c = run.combat;
  const e = enemyByUid(c, enemyUid);
  if (!e || !e.alive || !e.intent) return null;
  const move = getMove(e.defId, e.intent.moveId);
  // Project player statuses as they will be when this enemy acts: debuffs applied to the player
  // by enemies earlier in the action queue (slot order) already count.
  const projected = { ...c.player.statuses };
  for (const o of livingEnemies(c)) {
    if (o.slot >= e.slot) break;
    if (!o.intent) continue;
    for (const eff of getMove(o.defId, o.intent.moveId).effects) {
      if (eff.op === 'applyStatus' && eff.target === 'player') projected[eff.status] = (projected[eff.status] || 0) + eff.stacks;
    }
  }
  const out = { moveId: move.id, kinds: [], damage: 0, hits: 0, block: 0, statuses: [], cards: [] };
  for (const eff of move.effects) {
    if (eff.op === 'damage') {
      out.kinds.push((eff.hits || 1) > 1 ? 'attack_multi' : 'attack');
      out.damage = attackDamage(eff.amount, e.statuses, projected);
      out.hits = eff.hits || 1;
    } else if (eff.op === 'block') { out.kinds.push('block'); out.block += eff.amount; }
    else if (eff.op === 'applyStatus') { out.kinds.push(eff.target === 'self' ? 'buff' : 'debuff'); out.statuses.push({ id: eff.status, stacks: eff.stacks, target: eff.target }); }
    else if (eff.op === 'addCard') { out.kinds.push('status_card'); out.cards.push({ card: eff.card, count: eff.count || 1 }); }
  }
  return out;
}

export function combatSummary(run) {
  const c = run.combat;
  return {
    status: c.status, phase: c.phase, turn: c.turn,
    player: { hp: run.player.hp, maxHp: run.player.maxHp, ...c.player },
    piles: pileCounts(c),
    enemies: c.enemies.map((e) => ({ uid: e.uid, defId: e.defId, hp: e.hp, block: e.block, alive: e.alive, statuses: { ...e.statuses }, intent: intentPreview(run, e.uid) })),
    helpers: c.helpers.map((h) => ({ uid: h.uid, hp: h.hp, alive: h.alive })),
  };
}

/** Structural invariants used by save validation and tests. */
export function validateCombat(run) {
  const c = run.combat;
  const errors = [];
  if (!c) return errors;
  const all = [...c.piles.draw, ...c.piles.hand, ...c.piles.discard, ...c.piles.exhaust, ...c.piles.powers, ...c.piles.resolving];
  if (new Set(all).size !== all.length) errors.push('card in two piles');
  for (const uid of all) if (!c.cards[uid]) errors.push('unknown card ' + uid);
  for (const uid of Object.keys(c.cards)) if (!all.includes(uid)) errors.push('card missing from piles ' + uid);
  if (c.piles.hand.length > c.rules.handCap) errors.push('hand over cap');
  for (const e of c.enemies) {
    try { getEnemyDef(e.defId); } catch { errors.push('unknown enemy ' + e.defId); }
    if (e.hp < 0 || e.hp > e.maxHp) errors.push('enemy hp out of range');
    if (!e.alive && e.intent) errors.push('dead enemy has intent');
  }
  for (const id of Object.keys(c.cards)) { try { getCardDef(c.cards[id].defId); } catch { errors.push('unknown card def'); } }
  if (!['active', 'victory', 'defeat'].includes(c.status)) errors.push('bad combat status');
  return errors;
}

export { stacks, dealAttack, evalCond, actor };
