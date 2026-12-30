import { ACHIEVEMENTS } from '../data/achievements.js';
import { PLOTS } from '../data/plots.js';
import { FINAL_GOAL_COINS } from '../data/upgrades.js';

export const allPlotsOpen = (s) => s.unlockedPlotCount >= PLOTS.length;
export const finalReached = (s) => allPlotsOpen(s) && s.lifetimeCoins >= FINAL_GOAL_COINS;

/** Flags the finale and achievements exactly once; appends one-time events. */
export function settleProgress(state, events) {
  if (!state.grandHarvestCompleted && finalReached(state)) {
    state.grandHarvestCompleted = true;
    events.push({ type: 'grandHarvest' });
  }
  for (const a of ACHIEVEMENTS) {
    if (!state.achievements.includes(a.id) && a.test(state)) {
      state.achievements.push(a.id);
      events.push({ type: 'achievement', id: a.id });
    }
  }
}
