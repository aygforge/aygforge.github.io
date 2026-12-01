// RewardAuthority: canonical, exact-once rewards. Offers are rolled once from a seed derived from
// (run seed, source room) and stored as a pending RewardRecord; reload never re-rolls.
import { Rng, deriveSeed } from '../core/rng.js';
import { poolCards, makeInstance } from '../cards/cardRegistry.js';
import { nextUid } from './combatState.js';

const RARITY_WEIGHT = { common: 3, uncommon: 1, rare: 0.35 };

export function rollCardOffer(seed, sourceId, pool, count = 3) {
  const rng = new Rng(deriveSeed(seed, 'reward', 'cards', sourceId));
  const candidates = poolCards(pool).filter((c) => RARITY_WEIGHT[c.rarity] > 0);
  const picks = [];
  while (picks.length < count && picks.length < candidates.length) {
    const left = candidates.filter((c) => !picks.includes(c.id));
    picks.push(rng.weighted(left, (c) => RARITY_WEIGHT[c.rarity]).id);
  }
  return picks;
}

/** Create the pending reward for a won combat (idempotent: existing record is returned). */
export function offerCombatReward(run, character, sourceId) {
  const id = `rw_${sourceId}`;
  if (run.ledgers.rewards[id]) return { record: null, already: run.ledgers.rewards[id] };
  if (run.pending && run.pending.id === id) return { record: run.pending, already: null };
  const record = { id, kind: 'card_offer', sourceId, state: 'offered', options: rollCardOffer(run.seed, sourceId, character.rewardPool), selected: null, revision: 1 };
  run.pending = record;
  return { record, already: null };
}

/** choice: index 0..2 or 'skip'. Validates fully before any mutation. */
export function resolveReward(run, choice) {
  const p = run.pending;
  if (!p || p.state !== 'offered') return { ok: false, reason: 'no_pending_reward' };
  if (run.ledgers.rewards[p.id]) return { ok: false, reason: 'already_claimed' };
  let card = null;
  if (choice !== 'skip') {
    if (!Number.isInteger(choice) || choice < 0 || choice >= p.options.length) return { ok: false, reason: 'invalid_choice' };
    card = makeInstance(nextUid(run, 'c'), p.options[choice], 0);
    run.deck.push(card);
  }
  run.ledgers.rewards[p.id] = { state: choice === 'skip' ? 'skipped' : 'claimed', card: card ? card.defId : null, uid: card ? card.uid : null };
  const done = { ...p, state: choice === 'skip' ? 'skipped' : 'claimed', selected: choice, revision: p.revision + 1 };
  run.pending = null;
  return { ok: true, record: done, card };
}
