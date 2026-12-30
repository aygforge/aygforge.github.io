// GDD 7.1. `pre` incidents modify candidate evaluation; `post` incidents resolve after heat, in order shock -> heat -> drain.
const i = (id, code, fx) => Object.freeze({ id, code, shock: 0, heat: 0, drain: 0, loadMult: 1, coolingLoss: 0, telemetryLoss: 0, noise: false, echo: false, ...fx });
export const INCIDENTS = Object.freeze([
  i('grid_surge', 'G', { shock: 4 }),
  i('heat_wave', 'H', { heat: 4 }),
  i('load_spike', 'L', { loadMult: 0.85 }),
  i('coolant_leak', 'C', { coolingLoss: 2 }),
  i('capacitor_drain', 'D', { drain: 3 }),
  i('data_interference', 'I', { telemetryLoss: 1 }),
  i('insulation_fault', 'F', { shock: 6 }),
  i('phase_noise', 'N', { noise: true }),
  i('anomaly_echo', 'X', { echo: true, echoHeat: 2, echoTelemetry: 1 }),
  // Staged: each stage borrows the effect of the listed incident code.
  i('final_sync', 'Y', { stages: Object.freeze(['H', 'F', 'L']) }),
]);
export const INCIDENT_BY_CODE = Object.freeze(Object.fromEntries(INCIDENTS.map((x) => [x.code, x])));
export const INCIDENT_BY_ID = Object.freeze(Object.fromEntries(INCIDENTS.map((x) => [x.id, x])));
