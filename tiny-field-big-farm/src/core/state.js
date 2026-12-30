import { PLOTS } from '../data/plots.js';

export const TICK_MS = 50;
export const TICK_SECONDS = TICK_MS / 1000;
export const TICKS_PER_SECOND = 1000 / TICK_MS;
export const SAVE_VERSION = 1;

/** Fresh authoritative game state. Only code in src/core may mutate it, via dispatch(). */
export function createState() {
  return {
    walletCoins: 0,
    lifetimeCoins: 0,
    harvestCount: 0,
    helperHarvestCount: 0,
    unlockedPlotCount: 1,
    ranks: { tool: 0, soil: 0, helper: 0, market: 0 },
    plots: PLOTS.map((p, i) => ({
      id: p.id,
      cells: Array.from({ length: p.cells }, (_, id) => ({ id, progress: i === 0 ? 1 : 0 })),
    })),
    helperSchedule: [],
    activeElapsedTicks: 0,
    tutorialFlags: { harvested: false, upgraded: false },
    achievements: [],
    grandHarvestCompleted: false,
  };
}

export const isReady = (cell) => cell.progress >= 1;
export const isPlotOpen = (state, plotIndex) => plotIndex >= 0 && plotIndex < state.unlockedPlotCount;
