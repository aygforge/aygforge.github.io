import { CONTRACT_BY_ID } from '../data/contracts.js';
import { MODIFIER_BY_ID } from '../data/modifiers.js';

const cache = new Map();
/** Contract data with the run's mastery modifier applied. Cached because the solver reads it for every preview. */
export function contractView(contractId, modifierId = null) {
  const key = `${contractId}|${modifierId ?? ''}`;
  if (cache.has(key)) return cache.get(key);
  const base = CONTRACT_BY_ID[contractId];
  const mod = modifierId ? MODIFIER_BY_ID[modifierId] : {};
  const view = Object.freeze({
    ...base,
    mod,
    heat: base.heat + (mod.heat ?? 0),
    startShield: mod.noStartShield ? 0 : base.startShield,
    maxPulses: mod.maxPulses ? Math.max(base.minPulses + mod.maxPulsesFloor, base.maxPulses + mod.maxPulses) : base.maxPulses,
    objectives: base.objectives.map((o) => (o.type === 'telemetry' && mod.telemetryObjective ? { ...o, value: o.value + mod.telemetryObjective } : o)),
  });
  cache.set(key, view);
  return view;
}
export const contractOf = (run) => contractView(run.contractId, run.modifier);
