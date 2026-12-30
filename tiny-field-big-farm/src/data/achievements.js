import { FINAL_GOAL_COINS, UPGRADE_IDS, maxRank } from './upgrades.js';
import { PLOTS } from './plots.js';

// Local achievements only. `test` reads authoritative state and never mutates it.
export const ACHIEVEMENTS = Object.freeze([
  { id: 'first_harvest',      test: (s) => s.harvestCount >= 1 },
  { id: 'first_upgrade',      test: (s) => UPGRADE_IDS.some((u) => s.ranks[u] > 0) },
  { id: 'first_expand',       test: (s) => s.unlockedPlotCount >= 2 },
  { id: 'first_helper',       test: (s) => s.ranks.helper >= 1 },
  { id: 'five_hundred_crops', test: (s) => s.harvestCount >= 500 },
  { id: 'three_plots',        test: (s) => s.unlockedPlotCount >= 3 },
  { id: 'all_plots',          test: (s) => s.unlockedPlotCount >= PLOTS.length },
  { id: 'million_earned',     test: (s) => s.lifetimeCoins >= 1_000_000 },
  { id: 'master_tool',        test: (s) => s.ranks.tool >= maxRank('tool') },
  { id: 'max_soil',           test: (s) => s.ranks.soil >= maxRank('soil') },
  { id: 'all_upgrades',       test: (s) => UPGRADE_IDS.every((u) => s.ranks[u] >= maxRank(u)) },
  { id: 'grand_harvest',      test: (s) => s.grandHarvestCompleted === true },
].map(Object.freeze));
export const ACHIEVEMENT_IDS = Object.freeze(ACHIEVEMENTS.map((a) => a.id));
export { FINAL_GOAL_COINS };
