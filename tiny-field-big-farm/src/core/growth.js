import { CROPS, MIN_GROW_SECONDS, SOIL_FACTOR } from '../data/crops.js';
import { PLOTS } from '../data/plots.js';
import { TICK_SECONDS } from './state.js';

export function growSeconds(cropId, soilRank) {
  return Math.max(MIN_GROW_SECONDS, CROPS[cropId].growSeconds * SOIL_FACTOR ** soilRank);
}

/** Advance every planted tile by one tick. Returns tiles that became ripe on this tick. */
export function growTick(state) {
  const ripened = [];
  for (let p = 0; p < state.unlockedPlotCount; p++) {
    const step = TICK_SECONDS / growSeconds(PLOTS[p].cropId, state.ranks.soil);
    for (const cell of state.plots[p].cells) {
      if (cell.progress >= 1) continue;
      const next = cell.progress + step;
      // Snap so that accumulated float error can never cost an extra tick.
      cell.progress = next >= 1 - 1e-9 ? 1 : next;
      if (cell.progress === 1) ripened.push({ plot: p, cell: cell.id });
    }
  }
  return ripened;
}
