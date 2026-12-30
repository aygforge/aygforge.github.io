import { CROPS } from '../data/crops.js';
import { PLOTS } from '../data/plots.js';
import { UPGRADES, MARKET_STEP_PERCENT, MAX_COINS, maxRank } from '../data/upgrades.js';

/** Coins for one harvested tile: ceil(base * (100 + 15*rank) / 100), integer arithmetic only. */
export function cropReward(cropId, marketRank) {
  return Math.floor((CROPS[cropId].reward * (100 + MARKET_STEP_PERCENT * marketRank) + 99) / 100);
}

export const upgradeCost = (id, rank) => (rank < maxRank(id) ? UPGRADES[id].costs[rank] : null);
export const isUpgradeVisible = (state, id) => state.unlockedPlotCount >= UPGRADES[id].unlockPlots;

/** The single source of truth for "can I buy this, and if not, why" - used by UI and reducer alike. */
export function quoteUpgrade(state, id) {
  if (!Object.hasOwn(UPGRADES, id)) return { ok: false, reason: 'unknown', cost: null };
  const rank = state.ranks[id];
  if (!isUpgradeVisible(state, id)) return { ok: false, reason: 'locked', cost: null, rank };
  const cost = upgradeCost(id, rank);
  if (cost === null) return { ok: false, reason: 'max', cost: null, rank };
  if (state.walletCoins < cost) return { ok: false, reason: 'funds', cost, rank };
  return { ok: true, reason: null, cost, rank };
}

export function quotePlot(state) {
  const plot = PLOTS[state.unlockedPlotCount];
  if (!plot) return { ok: false, reason: 'max', cost: null, plot: null };
  if (state.walletCoins < plot.price) return { ok: false, reason: 'funds', cost: plot.price, plot };
  return { ok: true, reason: null, cost: plot.price, plot };
}

export function credit(state, coins) {
  if (!Number.isSafeInteger(coins) || coins <= 0) return 0;
  // Both totals move by the same clamped amount, so wallet <= lifetime always holds.
  const gained = Math.min(coins, MAX_COINS - state.lifetimeCoins);
  state.walletCoins += gained;
  state.lifetimeCoins += gained;
  return gained;
}

export function debit(state, coins) {
  if (!Number.isSafeInteger(coins) || coins < 0 || state.walletCoins < coins) return false;
  state.walletCoins -= coins;
  return true;
}
