import { ACHIEVEMENT_IDS } from '../data/achievements.js';
import { PLOTS } from '../data/plots.js';
import { FINAL_GOAL_COINS, MAX_COINS, UPGRADES, UPGRADE_IDS, maxRank } from '../data/upgrades.js';
import { HELPER_PERIOD_TICKS } from './helpers.js';

export class SaveError extends Error {
  constructor(code, detail = '') { super(`${code}${detail ? `: ${detail}` : ''}`); this.code = code; }
}
const bad = (detail) => { throw new SaveError('invalid', detail); };
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const int = (v, min, max, name) => (Number.isSafeInteger(v) && v >= min && v <= max ? v : bad(name));

/** Validates untrusted save data and returns a clean, freshly built state. Throws SaveError. */
export function validateGame(raw) {
  if (!isObj(raw)) bad('root');
  const lifetimeCoins = int(raw.lifetimeCoins, 0, MAX_COINS, 'lifetimeCoins');
  const walletCoins = int(raw.walletCoins, 0, lifetimeCoins, 'walletCoins');
  const harvestCount = int(raw.harvestCount, 0, Number.MAX_SAFE_INTEGER, 'harvestCount');
  const helperHarvestCount = int(raw.helperHarvestCount, 0, harvestCount, 'helperHarvestCount');
  const unlockedPlotCount = int(raw.unlockedPlotCount, 1, PLOTS.length, 'unlockedPlotCount');
  if (!isObj(raw.ranks)) bad('ranks');
  const ranks = {};
  for (const id of UPGRADE_IDS) {
    ranks[id] = int(raw.ranks[id], 0, maxRank(id), `ranks.${id}`);
    if (ranks[id] > 0 && unlockedPlotCount < UPGRADES[id].unlockPlots) bad(`ranks.${id} locked`);
  }
  if (!Array.isArray(raw.plots) || raw.plots.length !== PLOTS.length) bad('plots');
  const plots = PLOTS.map((def, i) => {
    const p = raw.plots[i];
    if (!isObj(p) || p.id !== def.id || !Array.isArray(p.cells) || p.cells.length !== def.cells) bad(`plot ${def.id}`);
    return {
      id: def.id,
      cells: p.cells.map((c, id) => {
        if (!isObj(c) || c.id !== id || !Number.isFinite(c.progress) || c.progress < 0 || c.progress > 1) bad(`${def.id} tile ${id}`);
        if (i >= unlockedPlotCount && c.progress !== 0) bad(`${def.id} locked tile`);
        return { id, progress: c.progress };
      }),
    };
  });
  if (!Array.isArray(raw.helperSchedule) || raw.helperSchedule.length !== ranks.helper) bad('helperSchedule');
  const helperSchedule = raw.helperSchedule.map((h, id) => {
    if (!isObj(h) || h.id !== id) bad('helperSchedule id');
    return { id, timer: int(h.timer, 1, HELPER_PERIOD_TICKS, 'helper timer') };
  });
  const activeElapsedTicks = int(raw.activeElapsedTicks, 0, Number.MAX_SAFE_INTEGER, 'activeElapsedTicks');
  const f = isObj(raw.tutorialFlags) ? raw.tutorialFlags : bad('tutorialFlags');
  if (!Array.isArray(raw.achievements) || new Set(raw.achievements).size !== raw.achievements.length
    || !raw.achievements.every((a) => ACHIEVEMENT_IDS.includes(a))) bad('achievements');
  const done = raw.grandHarvestCompleted;
  if (typeof done !== 'boolean') bad('grandHarvestCompleted');
  if (done && (unlockedPlotCount < PLOTS.length || lifetimeCoins < FINAL_GOAL_COINS)) bad('grandHarvestCompleted early');
  return {
    walletCoins, lifetimeCoins, harvestCount, helperHarvestCount, unlockedPlotCount, ranks, plots, helperSchedule,
    activeElapsedTicks, tutorialFlags: { harvested: f.harvested === true, upgraded: f.upgraded === true },
    achievements: [...raw.achievements], grandHarvestCompleted: done,
  };
}
