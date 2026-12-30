import { INCIDENT_BY_CODE } from '../data/incidents.js';
import { contractOf } from './contractView.js';

/** Resolves a schedule entry to its numeric effect record. Staged entries borrow another incident's effect. */
export function resolveIncident(entry) {
  if (!entry) return null;
  const def = INCIDENT_BY_CODE[entry.code];
  if (!def.stages) return { ...def, at: entry.at };
  const effect = INCIDENT_BY_CODE[def.stages[entry.stage]];
  return { ...effect, id: def.id, code: def.code, effectId: effect.id, stage: entry.stage, at: entry.at };
}
export function incidentAt(run, dispatchIndex) {
  return resolveIncident(contractOf(run).incidents.find((e) => e.at === dispatchIndex));
}
/** The incident that applies to the dispatch being prepared or selected right now. */
export const activeIncident = (run) => incidentAt(run, run.turn + 1);

/** Forecast list: next incident, or next two with the Forecast Antenna. A synchronisation sequence is announced whole. */
export function forecast(run) {
  const upcoming = contractOf(run).incidents.filter((e) => e.at > run.turn);
  let count = 1 + (run.ranks.res_forecast ?? 0);
  if (upcoming[0]?.code === 'Y') count = Math.max(count, upcoming.filter((e) => e.code === 'Y').length);
  return upcoming.slice(0, count).map((e) => ({ ...resolveIncident(e), inPulses: e.at - run.turn }));
}
