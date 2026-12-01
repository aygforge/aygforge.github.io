// Combat state helpers: actor accessors, piles, deterministic RNG streams, event emission.
// CombatState is plain JSON inside RunState.combat (fully serializable for save/resume).
import { Rng } from '../core/rng.js';

export const PLAYER = 'player';

export function emit(ctx, type, data = {}) {
  ctx.combat.seq = (ctx.combat.seq || 0) + 1;
  ctx.ev.push({ type, seq: ctx.combat.seq, ...data });
}

/** Run an operation with a combat RNG stream and persist the advanced state back. */
export function withRng(combat, stream, fn) {
  const r = Rng.fromState(combat.rng[stream]);
  const out = fn(r);
  combat.rng[stream] = r.getState();
  return out;
}

export function nextUid(run, prefix) {
  run.nextUid = (run.nextUid || 1) + 1;
  return `${prefix}${run.nextUid - 1}`;
}

export function enemyByUid(combat, uid) { return combat.enemies.find((e) => e.uid === uid) || null; }
export function livingEnemies(combat) { return combat.enemies.filter((e) => e.alive).sort((a, b) => a.slot - b.slot); }
export function livingHelpers(combat) { return combat.helpers.filter((h) => h.alive); }

/** Uniform view over player / enemy / helper actors. */
export function actor(ctx, id) {
  const { run, combat } = ctx;
  if (id === PLAYER) {
    return {
      id, kind: 'player',
      get hp() { return run.player.hp; }, set hp(v) { run.player.hp = v; },
      get maxHp() { return run.player.maxHp; },
      get block() { return combat.player.block; }, set block(v) { combat.player.block = v; },
      get statuses() { return combat.player.statuses; },
      get alive() { return run.player.hp > 0; }, set alive(v) { /* derived from hp */ },
    };
  }
  // enemies/helpers are stored with id === uid and a kind field, so they are their own actor view
  const e = enemyByUid(combat, id);
  if (e) return e;
  const hl = combat.helpers.find((x) => x.uid === id);
  if (hl) return hl;
  throw new Error('Unknown actor ' + id);
}

// ------------------------------------------------------------------ piles
export function removeFrom(list, uid) {
  const i = list.indexOf(uid);
  if (i >= 0) list.splice(i, 1);
  return i >= 0;
}

export function shuffleInto(ctx, uids) {
  return withRng(ctx.combat, 'shuffle', (r) => r.shuffle(uids));
}

/** Draw n cards honoring the hand cap (cards that cannot be drawn stay in the draw pile). */
export function drawCards(ctx, n) {
  const { combat } = ctx;
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (combat.piles.hand.length >= combat.rules.handCap) { emit(ctx, 'draw:capped', { remaining: n - i }); break; }
    if (!combat.piles.draw.length) {
      if (!combat.piles.discard.length) break;
      combat.piles.draw = shuffleInto(ctx, combat.piles.discard);
      combat.piles.discard = [];
      emit(ctx, 'pile:reshuffled', { count: combat.piles.draw.length });
    }
    const uid = combat.piles.draw.shift();
    combat.piles.hand.push(uid);
    drawn.push(uid);
  }
  if (drawn.length) emit(ctx, 'cards:drawn', { uids: drawn, hand: combat.piles.hand.length, draw: combat.piles.draw.length });
  return drawn;
}

export function pileCounts(combat) {
  return { draw: combat.piles.draw.length, hand: combat.piles.hand.length, discard: combat.piles.discard.length, exhaust: combat.piles.exhaust.length, powers: combat.piles.powers.length };
}
