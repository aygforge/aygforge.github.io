// CombatService: turn lifecycle, card play validation/resolution, enemy action queue, intents,
// victory/defeat. All functions mutate the passed RunState only after validation and return
// ordered domain events. Called exclusively through GameController (validate→compute→commit→events).
import { Rng, deriveSeed } from '../core/rng.js';
import { emit, actor, PLAYER, livingEnemies, livingHelpers, drawCards, removeFrom, shuffleInto, withRng, nextUid, pileCounts, enemyByUid } from './combatState.js';
import { resolveEffects, helperAct, evalCond, dealAttack, runStatusHooks, tickMechanisms, consumeUsedMarks } from './effectResolver.js';
import { resourceRules, characterCombatState, resId, resValue, changeRes, mechanismTurnStart, tickProgram, hasKeen, markEnemy, mechanismState, enemyMarks } from '../characters/characterRules.js';
import { decayStatuses, attackDamage, stacks } from './statusRules.js';
import { effectiveDef, energyCost, threadCost, getCardDef } from '../cards/cardRegistry.js';
import { getEnemyDef, getEncounter, getMove } from '../enemies/enemyRegistry.js';
import { planIntent, intentPreview } from './enemyAI.js';
import { createEnemyActor, moveCooldown, ensureActorState } from './actorRules.js';
import { effectiveMoveEffects, selectMechanism, salvageCap } from '../salvage/mechanismRules.js';
import { getStatusDef } from './statusRules.js';
import { tickQueue } from './productionQueue.js';
import { equipmentAtCombatStart, emptyMods } from '../workshop/equipmentRules.js';
import { beltUse, consumeBeltItem } from '../workshop/workshopService.js';

export const COMBAT_VERSION = 1;

export function rulesFor(character) {
  return {
    energyPerTurn: character.baseStats.energyPerTurn,
    drawPerTurn: character.baseStats.drawPerTurn,
    handCap: character.baseStats.handCap,
    ...resourceRules(character),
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
    player: { block: 0, energy: 0, maxEnergy: rules.energyPerTurn, statuses: {}, nextTurn: { draw: 0, energy: 0 }, ...characterCombatState(character, rules) },
    cards: {},
    piles: { draw: [], hand: [], discard: [], exhaust: [], powers: [], resolving: [] },
    enemies: [],
    helpers: [],
    rng: {
      shuffle: new Rng(deriveSeed(seedBase, 'shuffle')).getState(),
      ai: new Rng(deriveSeed(seedBase, 'ai')).getState(),
      target: new Rng(deriveSeed(seedBase, 'target')).getState(),
      card: new Rng(deriveSeed(seedBase, 'card')).getState(),
    },
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0 },
    seq: 0,
  };
  run.combat = combat;
  const ctx = mkCtx(run, character);
  for (const inst of run.deck) combat.cards[inst.uid] = { uid: inst.uid, defId: inst.defId, upgrade: inst.upgrade || 0, costMod: 0 };
  const shuffled = shuffleInto(ctx, run.deck.map((c) => c.uid));
  // Innate: deterministic deck order, placed on top of the shuffled pile.
  const innate = run.deck.filter((c) => effectiveDef(c.defId, c.upgrade).innate).map((c) => c.uid);
  combat.piles.draw = [...innate, ...shuffled.filter((u) => !innate.includes(u))];
  combat.openingDraw = Math.min(rules.handCap, Math.max(rules.drawPerTurn, innate.length));
  enc.enemies.forEach((defId, slot) => combat.enemies.push(createEnemyActor(run, defId, slot)));
  combat.context = enc.context || 'normal'; // normal | elite | boss
  combat.ledger = { defeatTriggers: {}, immediate: 0 };
  emit(ctx, 'combat:started', { roomId, encounterId, enemies: combat.enemies.map((e) => ({ uid: e.uid, defId: e.defId, slot: e.slot, hp: e.hp })) });
  for (const e of combat.enemies) planIntent(ctx, e);
  applyEquipmentStart(ctx);
  startPlayerTurn(ctx);
  return ctx.ev;
}

/**
 * Phase 05: crafted equipment enters combat through the same pipeline. The modifier snapshot is
 * stored on the combat (equipment cannot change mid-fight); start effects resolve as normal ops.
 */
function applyEquipmentStart(ctx) {
  const c = ctx.combat;
  const { mods, worn } = equipmentAtCombatStart(ctx.run);
  c.player.mods = mods;
  if (!mods.sources.length) return;
  emit(ctx, 'equipment:active', { sources: mods.sources.map((s) => s.defId), worn });
  const res = resId(c);
  // Thread-specific kinds only touch Thread; the generic kinds touch the character's own resource.
  if (mods.start.threadMax && res === 'thread') c.rules.threadMax += mods.start.threadMax;
  if (mods.start.resourceMax) c.rules[`${res}Max`] += mods.start.resourceMax;
  if (mods.start.thread && res === 'thread') resolveEffects(ctx, [{ op: 'gainThread', amount: mods.start.thread }], { id: PLAYER, side: 'player', equipment: true });
  if (mods.start.resource) changeRes(ctx, res, mods.start.resource, 'equipment');
  if (mods.start.marks) for (const e of livingEnemies(c).filter((x) => x.primary !== false)) markEnemy(ctx, e, mods.start.marks);
  // Phase 06.1 (converted startLoosen): the front enemy starts the fight with a disrupted mechanism.
  if (mods.start.disrupt) resolveEffects(ctx, [{ op: 'disrupt', count: mods.start.disrupt, target: 'front_enemy' }], { id: PLAYER, side: 'player', equipment: true });
  for (const [status, n] of Object.entries(mods.start.statuses)) resolveEffects(ctx, [{ op: 'applyStatus', status, stacks: n, target: 'self' }], { id: PLAYER, side: 'player', equipment: true });
  for (const helper of mods.start.helpers) if (ctx.character.helpers[helper]) resolveEffects(ctx, [{ op: 'summon', helper }], { id: PLAYER, side: 'player', equipment: true });
}

function startPlayerTurn(ctx) {
  const c = ctx.combat;
  c.turn += 1;
  c.phase = 'player';
  c.player.block = 0;
  c.player.turnPlays = 0;
  for (const h of livingHelpers(c)) if (h.block) h.block = 0;
  const mod = c.player.nextTurn || { draw: 0, energy: 0 };
  const first = c.turn === 1 ? (c.player.mods || emptyMods()).start : null;
  c.player.energy = Math.max(0, c.player.maxEnergy + mod.energy + (first?.energy || 0));
  const base = c.turn === 1 && c.openingDraw ? c.openingDraw : c.rules.drawPerTurn;
  const drawN = Math.max(0, base + mod.draw + (first?.draw || 0));
  if (first?.block) { c.player.block = first.block; emit(ctx, 'block:gained', { target: PLAYER, amount: first.block, blockAfter: c.player.block, equipment: true }); }
  c.player.nextTurn = { draw: 0, energy: 0 };
  emit(ctx, 'turn:player', { turn: c.turn, energy: c.player.energy, draw: drawN, drawMod: mod.draw, energyMod: mod.energy, retained: c.piles.hand.length });
  mechanismTurnStart(ctx); // Clockmaker: a running Main Mechanism winds itself (may jam on overflow)
  drawCards(ctx, drawN);
  // Phase 06: power hooks, then the Program Queue (scheduled order) — both after the draw.
  if (c.status === 'active') runStatusHooks(ctx, 'turnStart');
  if (c.status === 'active') tickProgram(ctx, 'turn_start', resolveEffects);
}

// ------------------------------------------------------------------ play card
const ENEMY_ONLY_OPS = new Set(['disrupt', 'salvage', 'markEnemy', 'clearMarks']);
/**
 * Would these effects do anything to this enemy? Damage/status/self effects always count; an effect
 * list made ONLY of mechanism/salvage/mark effects that cannot apply makes the card unplayable on it.
 */
export function effectsApplyTo(effects, enemy) {
  const flat = [];
  const walk = (list) => { for (const e of list || []) { flat.push(e); if (e.op === 'if') { walk(e.then); walk(e.else); } } };
  walk(effects);
  if (flat.some((e) => !ENEMY_ONLY_OPS.has(e.op) && e.op !== 'if')) return true;
  return flat.some((e) => {
    if (e.op === 'disrupt') return !!selectMechanism(enemy, e.families || null);
    if (e.op === 'salvage') return (enemy.salvage || 0) < salvageCap(enemy.defId);
    if (e.op === 'markEnemy') return enemyMarks(enemy) < getStatusDef('carve_mark').params.maxStacks;
    if (e.op === 'clearMarks') return enemyMarks(enemy) > 0;
    return false;
  });
}

/** Pure validation (no mutation). Returns { ok, reason?, def, cost, tcost }. Every enemy is ONE target. */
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
  const res = resId(c);
  const noRes = res === 'thread' ? 'no_thread' : 'no_resource';
  if (def.requires?.helper && !livingHelpers(c).length) return { ok: false, reason: 'needs_helper', def };
  if (def.requires?.threadMin && resValue(c, 'thread') < def.requires.threadMin) return { ok: false, reason: 'no_thread', def };
  if (def.requires?.resMin && resValue(c) < def.requires.resMin) return { ok: false, reason: noRes, def };
  if (def.requires?.mechanism && mechanismState(c) !== def.requires.mechanism) return { ok: false, reason: def.requires.mechanism === 'running' ? 'mechanism_jammed' : 'mechanism_running', def };
  if (def.requires?.programMin && (c.player.program?.length || 0) < def.requires.programMin) return { ok: false, reason: 'no_program', def };
  if (cost > c.player.energy) return { ok: false, reason: 'no_energy', def, cost };
  if (tcost > resValue(c)) return { ok: false, reason: noRes, def, tcost };
  if (def.target === 'enemy') {
    if (!targetId) return { ok: false, reason: 'needs_target', def };
    const e = enemyByUid(c, targetId);
    if (!e || !e.alive) return { ok: false, reason: 'invalid_target', def };
    if (!effectsApplyTo(def.effects, e)) return { ok: false, reason: 'no_effect', def };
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
  const res = resId(c);
  if (tcost) c.player[res] -= tcost;
  removeFrom(c.piles.hand, uid);
  c.piles.resolving.push(uid);
  c.stats.cardsPlayed++;
  c.player.turnPlays = (c.player.turnPlays || 0) + 1;
  emit(ctx, 'card:played', { uid, defId: def.id, target: targetId || null, cost, tcost, res, energy: c.player.energy, thread: c.player.thread, resValue: c.player[res], cardType: def.type, plays: c.player.turnPlays });
  const src = { id: PLAYER, side: 'player', targetId: targetId || null, cardUid: uid };
  resolveEffects(ctx, def.effects, src);
  // Carver: a Keen card consumes the Carve Marks it used, then dulls the edge (data: dullOnKeen).
  if (c.status === 'active') consumeUsedMarks(ctx, src);
  if (c.rules.dullOnKeen && hasKeen(def.effects) && c.status === 'active') changeRes(ctx, res, -Math.min(c.rules.dullOnKeen, resValue(c)), 'dull');
  removeFrom(c.piles.resolving, uid);
  const dest = def.type === 'power' ? 'powers' : def.exhaust ? 'exhaust' : 'discard';
  c.piles[dest].push(uid);
  emit(ctx, 'card:moved', { uid, to: dest });
  return { ok: true, events: ctx.ev };
}

// ------------------------------------------------------------------ Mechanism Belt (Phase 06.1)
/** Pure validation of a single-use Belt mechanism (same rules for drag and tap). Costs Energy. */
export function validateConsumable(run, uid, targetId = null) {
  const c = run.combat;
  if (!c || c.status !== 'active') return { ok: false, reason: 'no_combat' };
  if (c.phase !== 'player') return { ok: false, reason: 'not_your_turn' };
  const use = beltUse(run, uid);
  if (!use) return { ok: false, reason: 'not_usable' };
  if ((use.cost || 0) > c.player.energy) return { ok: false, reason: 'no_energy', cost: use.cost };
  if (use.target === 'enemy') {
    const e = enemyByUid(c, targetId);
    if (!e || !e.alive) return { ok: false, reason: 'needs_target' };
    if (!effectsApplyTo(use.effects, e)) return { ok: false, reason: 'no_effect' };
    return { ok: true, use, enemyUid: e.uid };
  }
  if (targetId) return { ok: false, reason: 'no_target_needed' };
  return { ok: true, use, enemyUid: null };
}
export function useConsumable(run, character, uid, targetId = null) {
  const v = validateConsumable(run, uid, targetId);
  if (!v.ok) return { ok: false, reason: v.reason, events: [] };
  const ctx = mkCtx(run, character);
  const c = ctx.combat;
  const defId = run.workshop.items[uid].defId;
  if (v.use.cost) c.player.energy -= v.use.cost;
  // The crafted instance is consumed for the run FIRST (exactly once, even if the effect ends combat).
  consumeBeltItem(run, uid);
  emit(ctx, 'consumable:used', { uid, defId, target: v.enemyUid, cost: v.use.cost || 0, energy: c.player.energy });
  const src = { id: PLAYER, side: 'player', targetId: v.enemyUid, belt: uid };
  resolveEffects(ctx, v.use.effects, src);
  if (c.status === 'active') consumeUsedMarks(ctx, src);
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
  const exhausted = [], discarded = [], retained = [];
  for (const uid of [...c.piles.hand]) {
    const def = effectiveDef(c.cards[uid].defId, c.cards[uid].upgrade);
    // Lifecycle priority: Ethereal (exhaust) > Retain (stay) > discard.
    if (def.ethereal) { removeFrom(c.piles.hand, uid); c.piles.exhaust.push(uid); exhausted.push(uid); }
    else if (def.retain) retained.push(uid);
    else { removeFrom(c.piles.hand, uid); c.piles.discard.push(uid); discarded.push(uid); }
  }
  for (const inst of Object.values(c.cards)) if (inst.tempCostMod) inst.tempCostMod = 0; // "this turn" cost changes expire
  emit(ctx, 'hand:discarded', { discarded, exhausted, retained });
  // Helpers act at the end of the player's turn.
  for (const h of livingHelpers(c)) { if (c.status !== 'active') break; helperAct(ctx, h, 'turn_end'); }
  if (c.status === 'active') runStatusHooks(ctx, 'turnEnd');
  if (c.status === 'active') tickProgram(ctx, 'turn_end', resolveEffects);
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
    if (!e.alive || !e.intent) continue; // re-validated: actors that died earlier in the queue never act
    ensureActorState(e);
    if (e.interceptor) { emit(ctx, 'interceptor:expired', { actor: e.uid, by: e.interceptor.by }); e.interceptor = null; }
    const move = getMove(e.defId, e.intent.moveId);
    emit(ctx, 'enemy:acts', { enemy: uid, moveId: move.id, role: e.role });
    // Scheduled (normal) turn: counters and cooldowns advance here only — never for immediate actions.
    e.turnCount = (e.turnCount || 0) + 1;
    const cd = moveCooldown(e, move);
    if (cd) e.cooldowns[move.id] = cd;
    resolveEffects(ctx, effectiveMoveEffects(e, move), { id: uid, side: 'enemy' });
    e.history.push(move.id);
    if (e.history.length > 6) e.history.shift();
    // Production Queue (Phase 07): pending jobs count down after the owner's own action.
    if (e.queue?.length && e.alive && c.status === 'active') tickQueue(ctx, e, resolveEffects);
    // Disruptions affect exactly the enemy's next N actions, then wear off (boss: Guarded window).
    if (e.alive && c.status === 'active') tickMechanisms(ctx, e);
  }
  if (c.status !== 'active') return;
  for (const e of livingEnemies(c)) {
    const d = decayStatuses(e.statuses);
    if (d.length) emit(ctx, 'status:decayed', { target: e.uid, changes: d });
  }
  for (const e of livingEnemies(c)) {
    if (e.justSummoned) { delete e.justSummoned; continue; } // planned when it arrived
    planIntent(ctx, e);
  }
}

// AI / intents live in enemyAI.js (shared with the EffectResolver for intent revalidation).
export { planIntent, intentPreview };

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
    for (const m of e.mechs || []) {
      if (!['active', 'disrupted', 'disabled', 'guarded'].includes(m.state)) errors.push('bad mechanism state');
      if (!m.mid.startsWith(e.uid + '.')) errors.push('mechanism parent mismatch');
      if ((m.turns || 0) < 0) errors.push('mechanism turns negative');
    }
    if ((e.salvage || 0) < 0 || (e.salvage || 0) > salvageCap(e.defId)) errors.push('salvage out of range');
  }
  for (const id of Object.keys(c.cards)) { try { getCardDef(c.cards[id].defId); } catch { errors.push('unknown card def'); } }
  if (!['active', 'victory', 'defeat'].includes(c.status)) errors.push('bad combat status');
  return errors;
}

export { stacks, dealAttack, evalCond, actor };
