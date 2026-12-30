// GDD 6.1. `per` is the value per rank, `when` the condition checked against the selected triple / pre-dispatch state.
const m = (id, branch, base, growth, max, unlock, effect) => Object.freeze({ id, branch, base, growth, max, unlock, ...effect });
export const MODULES = Object.freeze([
  m('out_coil', 'output', 8, 1.8, 3, 'C1A', { stat: 'flat', per: 2 }),
  m('out_bus', 'output', 12, 1.7, 3, 'C1A', { stat: 'flat', per: 1, when: 'P' }),
  m('out_amp', 'output', 16, 2.0, 3, 'C1B', { stat: 'amp', per: 0.15 }),
  m('out_focus', 'output', 22, 1.8, 3, 'C2A', { stat: 'amp', per: 0.1, when: 'resonance' }),
  m('out_turbo', 'output', 30, 2.0, 3, 'C3A', { stat: 'flat', per: 2, heatPer: 1 }),
  m('out_dark', 'output', 40, 2.1, 2, 'C4A', { stat: 'amp', per: 0.25, when: 'X' }),
  m('cool_sink', 'cooling', 10, 1.8, 3, 'C1A', { stat: 'cooling', per: 1 }),
  m('cool_pump', 'cooling', 16, 1.7, 3, 'C1B', { stat: 'cooling', per: 2, when: 'C' }),
  m('cool_vent', 'cooling', 18, 1.9, 2, 'C2A', { stat: 'vent', per: 5 }),
  m('cool_chill', 'cooling', 30, 2.0, 2, 'C3A', { stat: 'cooling', per: 3, when: 'hot' }),
  m('sto_cap', 'storage', 10, 1.8, 3, 'C1B', { stat: 'reserveCap', per: 4 }),
  m('sto_cell', 'storage', 14, 1.8, 3, 'C2A', { stat: 'reserve', per: 1, when: 'B' }),
  m('sto_recycle', 'storage', 20, 1.9, 2, 'C2B', { stat: 'reserve', per: 1, when: 'A' }),
  m('ctrl_hold', 'control', 16, 1.8, 1, 'C2B', { stat: 'holdCost', per: 1 }),
  m('ctrl_trim', 'control', 24, 1.8, 1, 'C3A', { stat: 'trimCost', per: 1 }),
  m('ctrl_fit', 'control', 20, 1.8, 1, 'C3B', { stat: 'fitCap', per: 1 }),
  m('prot_plate', 'protection', 12, 1.8, 3, 'C1C', { stat: 'shieldCap', per: 2 }),
  m('prot_field', 'protection', 16, 1.9, 3, 'C2A', { stat: 'shield', per: 1, when: 'S' }),
  m('prot_damp', 'protection', 25, 1.9, 2, 'C3C', { stat: 'damper', per: 1 }),
  m('prot_patch', 'protection', 16, 2.0, 2, 'C2C', { stat: 'patch', per: 3 }),
  m('res_array', 'research', 12, 1.7, 3, 'C2A', { stat: 'telemetry', per: 1, when: 'T' }),
  m('res_signal', 'research', 18, 1.8, 2, 'C3B', { stat: 'telemetry', per: 1, when: 'resonance' }),
  m('res_forecast', 'research', 24, 1.8, 1, 'C4A', { stat: 'forecast', per: 1 }),
  m('res_contain', 'research', 32, 2.0, 2, 'C4B', { stat: 'telemetry', per: 1, when: 'XC' }),
]);
export const MODULE_BY_ID = Object.freeze(Object.fromEntries(MODULES.map((x) => [x.id, x])));
export const MODULE_BRANCHES = Object.freeze(['output', 'cooling', 'storage', 'control', 'protection', 'research']);
export const HOT_THRESHOLD = 70;
