import { UPGRADES } from '../data/upgrades.js';
import { debit, quotePlot, quoteUpgrade } from './economy.js';
import { growTick } from './growth.js';
import { harvestSweep } from './harvest.js';
import { helperTick, initialHelperTimer } from './helpers.js';
import { settleProgress } from './progression.js';

/**
 * The only entry point that changes authoritative game state.
 * Commands: {type:'tick', centers}, {type:'buyPlot'}, {type:'buyUpgrade', id}.
 * Each command is one synchronous transaction; events describe what happened for render/audio/UI.
 */
export function dispatch(state, command) {
  const events = [];
  let ok = true, reason = null;
  switch (command.type) {
    case 'tick': {
      state.activeElapsedTicks += 1;
      if (command.centers?.length) {
        const { cells, total } = harvestSweep(state, command.centers);
        if (cells.length) {
          state.tutorialFlags.harvested = true;
          events.push({ type: 'harvest', cells, total });
        }
      }
      for (const job of helperTick(state)) events.push({ type: 'helperHarvest', ...job });
      const ripened = growTick(state);
      if (ripened.length) events.push({ type: 'ripened', cells: ripened });
      break;
    }
    case 'buyPlot': {
      const q = quotePlot(state);
      if (!q.ok || !debit(state, q.cost)) { ok = false; reason = q.reason ?? 'funds'; break; }
      const index = q.plot.index;
      state.unlockedPlotCount = index + 1;
      for (const cell of state.plots[index].cells) cell.progress = 1;
      events.push({ type: 'plotOpened', plot: index, cost: q.cost });
      break;
    }
    case 'buyUpgrade': {
      const q = quoteUpgrade(state, command.id);
      if (!q.ok || !debit(state, q.cost)) { ok = false; reason = q.reason ?? 'funds'; break; }
      const { id } = UPGRADES[command.id];
      state.ranks[id] += 1;
      state.tutorialFlags.upgraded = true;
      if (id === 'helper') {
        const helperId = state.ranks.helper - 1;
        state.helperSchedule.push({ id: helperId, timer: initialHelperTimer(helperId, state.activeElapsedTicks) });
      }
      events.push({ type: 'upgraded', id, rank: state.ranks[id], cost: q.cost });
      break;
    }
    default:
      return { ok: false, reason: 'unknown', events };
  }
  if (ok) settleProgress(state, events);
  return { ok, reason, events };
}
