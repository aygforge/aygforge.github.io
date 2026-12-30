// GDD 6.2. `permit` nodes discount one module; `mod` nodes add to the listed start-of-run technology stat.
const COST = [1, 1, 2, 2, 3, 3, 4, 4];
const T = {
  A: [{ permit: 'out_amp' }, { mod: { flat: 1 } }, { permit: 'out_focus' }, { permit: 'out_turbo' }, { mod: { amp: 0.1 } }, { permit: 'out_dark' }, { mod: { flat: 2 } }, { mod: { amp: 0.15 } }],
  B: [{ mod: { fitCap: 1 } }, { permit: 'sto_cap' }, { permit: 'ctrl_hold' }, { permit: 'ctrl_trim' }, { permit: 'ctrl_fit' }, { flag: 'xFit' }, { mod: { startReserve: 2 } }, { mod: { fitCap: 1 } }],
  C: [{ permit: 'cool_pump' }, { mod: { startHeat: -3 } }, { permit: 'prot_field' }, { permit: 'cool_chill' }, { mod: { startShield: 1 } }, { permit: 'prot_damp' }, { mod: { maxIntegrity: 5 } }, { mod: { cooling: 1 } }],
  D: [{ flag: 'archive' }, { permit: 'res_array' }, { mod: { startTelemetry: 1 } }, { permit: 'res_signal' }, { permit: 'res_forecast' }, { permit: 'res_contain' }, { flag: 'signalMemory' }, { flag: 'advancedDiagnostics' }],
};
export const BLUEPRINT_BRANCHES = Object.freeze({ A: 'generation', B: 'control', C: 'resilience', D: 'analysis' });
export const BLUEPRINTS = Object.freeze(Object.entries(T).flatMap(([branch, nodes]) => nodes.map((n, k) => Object.freeze({
  id: `${branch}${k + 1}`, branch, depth: k + 1, cost: COST[k], requires: k ? `${branch}${k}` : null, ...n,
}))));
export const BLUEPRINT_BY_ID = Object.freeze(Object.fromEntries(BLUEPRINTS.map((x) => [x.id, x])));
