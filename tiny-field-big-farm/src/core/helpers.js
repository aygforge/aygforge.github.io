import { HELPER_PERIOD_SECONDS, maxRank } from '../data/upgrades.js';
import { harvestCell } from './harvest.js';
import { TICKS_PER_SECOND, isReady } from './state.js';

export const HELPER_PERIOD_TICKS = Math.round(HELPER_PERIOD_SECONDS * TICKS_PER_SECOND); // 44

/** Helpers fire on evenly spread phases of a shared 44-tick cycle, whatever moment they were hired. */
export function initialHelperTimer(helperId, tick) {
  const phase = Math.floor((helperId * HELPER_PERIOD_TICKS) / maxRank('helper'));
  const wait = (((phase - tick) % HELPER_PERIOD_TICKS) + HELPER_PERIOD_TICKS) % HELPER_PERIOD_TICKS;
  return wait === 0 ? HELPER_PERIOD_TICKS : wait;
}

export const assignedPlot = (helperId, openPlots) => helperId % openPlots;

/** First ripe tile (lowest id) in the assigned plot, else in the following plots, wrapping round. */
export function findHelperTarget(state, helperId) {
  const n = state.unlockedPlotCount;
  const start = assignedPlot(helperId, n);
  for (let k = 0; k < n; k++) {
    const plot = (start + k) % n;
    const cell = state.plots[plot].cells.find(isReady);
    if (cell) return { plot, cell: cell.id };
  }
  return null;
}

/** Runs after the player's sweep, so contested tiles already belong to the player. */
export function helperTick(state) {
  const jobs = [];
  for (const h of state.helperSchedule) {
    h.timer -= 1;
    if (h.timer > 0) continue;
    h.timer = HELPER_PERIOD_TICKS;
    const target = findHelperTarget(state, h.id);
    if (!target) continue;
    const coins = harvestCell(state, target.plot, target.cell, true);
    jobs.push({ helper: h.id, ...target, coins });
  }
  return jobs;
}
