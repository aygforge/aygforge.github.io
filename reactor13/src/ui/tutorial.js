// Contextual coach for the first C1A run. Pure: the step follows from the run, so save/reload lands on the right hint.
import * as eco from '../core/economy.js';
import { projectAll } from '../core/solver.js';
import { objectivesMet } from '../core/progression.js';
import { forecast } from '../core/incidents.js';

/** @returns {{id:string, anchor:string, side:'top'|'left'|'right'}|null} */
export function tutorialStep(run, revealed) {
  if (!run?.tutorial || run.phase === 'RESULT') return null;
  const s = (id, anchor, side) => ({ id, anchor, side });
  if (run.phase === 'SELECT') {
    if (!revealed) return null;
    if (run.turn === 0) return s('choose', 'tray', 'right');
    if (run.turn === 1) return s('coolant', 'tray', 'right');
    if (!run.counters.resonances && projectAll(run).some((o) => o.resonance)) return s('resonance', 'tray', 'right');
    return null;
  }
  if (objectivesMet(run)) return s('finish', 'finish', 'top');
  if (run.turn === 0) return s('pulse', 'pulse', 'top');
  if (run.turn === 1) return s('energy', 'energy', 'right');
  if (run.heat >= 45 && !run.counters.vents && run.ventCd === 0) return s('vent', 'cmds', 'top');
  if (!run.counters.ranksBought && run.tier === 1 && eco.availableModules(run).some((m) => eco.moduleCost(run, m.id) <= run.energy)) return s('buy', 'shop', 'left');
  if (forecast(run)[0]?.inPulses === 2 && run.turn < 8) return s('forecast', 'forecast', 'right');
  if (run.tier === 1 && run.energy >= eco.tierCost(run)) return s('tier', 'tier', 'left');
  if (run.counters.ranksBought === 1 && run.counters.firstBuyTurn === run.turn) return s('bought', 'pulse', 'top');
  return null;
}
