import { PLOTS } from '../data/plots.js';
import { TOOL_PATTERNS } from '../data/toolPatterns.js';
import { cropReward, credit } from './economy.js';
import { isPlotOpen, isReady } from './state.js';

export const MAX_CENTERS_PER_TICK = 12;

/** Legal tile ids covered by the tool around a centre, clipped to that one plot. UI highlight uses this too. */
export function footprint(plotIndex, col, row, toolRank) {
  const plot = PLOTS[plotIndex];
  if (!plot || col < 0 || row < 0 || col >= plot.cols || row >= plot.rows) return [];
  const out = [];
  for (const [dc, dr] of TOOL_PATTERNS[toolRank]) {
    const c = col + dc, r = row + dr;
    if (c >= 0 && r >= 0 && c < plot.cols && r < plot.rows) out.push(r * plot.cols + c);
  }
  return out;
}

/** Atomically harvest one tile: pays once, resets growth. Returns coins gained (0 when illegal). */
export function harvestCell(state, plotIndex, cellId, byHelper = false) {
  if (!isPlotOpen(state, plotIndex)) return 0;
  const cell = state.plots[plotIndex].cells[cellId];
  if (!cell || !isReady(cell)) return 0;
  cell.progress = 0;
  state.harvestCount += 1;
  if (byHelper) state.helperHarvestCount += 1;
  return credit(state, cropReward(PLOTS[plotIndex].cropId, state.ranks.market));
}

/** Apply up to MAX_CENTERS_PER_TICK unique tool centres. */
export function harvestSweep(state, centers) {
  const seen = new Set();
  const cells = [];
  let total = 0;
  for (const c of centers) {
    if (!c || !isPlotOpen(state, c.plot)) continue;
    const key = `${c.plot}:${c.col}:${c.row}`;
    if (seen.has(key)) continue;
    if (seen.size >= MAX_CENTERS_PER_TICK) break;
    seen.add(key);
    for (const id of footprint(c.plot, c.col, c.row, state.ranks.tool)) {
      if (!isReady(state.plots[c.plot].cells[id])) continue;
      const coins = harvestCell(state, c.plot, id);
      cells.push({ plot: c.plot, cell: id, coins });
      total += coins;
    }
  }
  return { cells, total };
}
