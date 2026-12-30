// Prices, availability and limits. Pure reads over run state.
import { MODULES, MODULE_BY_ID } from '../data/modules.js';
import { BLUEPRINT_BY_ID } from '../data/blueprints.js';
import { CONTRACTS, contractOrder } from '../data/contracts.js';
import { RULES, tierFactor } from '../data/tiers.js';
import { contractOf } from './contractView.js';
import { hasFlag, techSum } from './solver.js';

/** 0.0001 slack keeps exact products (e.g. 12 * 1.5) from being pushed up a unit by binary error. */
const ceil = (v) => Math.ceil(v - 1e-4);

export const accessChapter = (run) => CONTRACTS[run.access].chapter;
export const toolUnlocked = (run, tool) => accessChapter(run) >= RULES.toolChapter[tool];
export const moduleUnlocked = (run, id) => run.access >= contractOrder(MODULE_BY_ID[id].unlock);
export const availableModules = (run) => MODULES.filter((m) => moduleUnlocked(run, m.id));
export const hasPermit = (tech, moduleId) => tech.some((id) => BLUEPRINT_BY_ID[id].permit === moduleId);

export function moduleCost(run, id) {
  const def = MODULE_BY_ID[id];
  const rank = run.ranks[id] ?? 0;
  if (rank >= def.max) return null;
  const raw = def.base * tierFactor(contractOf(run).startTier) * def.growth ** rank;
  return ceil(raw * (hasPermit(run.tech, id) ? 1 - RULES.permitDiscount : 1));
}
const tierBase = (run) => RULES.tierCostBase * tierFactor(run.tier) * RULES.tierCostGrowth ** (run.tier - contractOf(run).startTier);
export function tierCost(run) {
  const c = contractOf(run);
  if (run.tier >= c.maxTier) return null;
  return ceil(tierBase(run) * (c.mod.tierCostMult ?? 1));
}
export const patchCost = (run) => ceil(ceil(tierBase(run)) * RULES.patchCostShare);
export const patchAmount = (run) => RULES.patchAmount + 3 * (run.ranks.prot_patch ?? 0);
export const holdCost = (run) => RULES.holdCost - (run.ranks.ctrl_hold ?? 0);
export const trimCost = (run) => RULES.trimCost - (run.ranks.ctrl_trim ?? 0);
export const ventAmount = (run) => RULES.ventHeat + 5 * (run.ranks.cool_vent ?? 0);
export const fitCap = (run) => Math.min(RULES.fitCeiling, 1 + techSum(run.tech, 'fitCap') + (run.ranks.ctrl_fit ?? 0));
export const fitCost = (run, ring) => ceil(RULES.fitCostBase * tierFactor(contractOf(run).startTier) * RULES.fitCostGrowth ** run.rings[ring].fits);
export const xAllowed = (run) => toolUnlocked(run, 'fitX') && hasFlag(run.tech, 'xFit') && !contractOf(run).mod.noX;
export const fittableGlyphs = (run) => ['P', 'A', 'C', 'B', 'T', 'S', ...(xAllowed(run) ? ['X'] : [])];

/** Rings must each keep one P, and one C must remain somewhere: no softlock layout is reachable. */
export const ringsValid = (tileSets) => tileSets.every((t) => t.includes('P')) && tileSets.some((t) => t.includes('C'));
