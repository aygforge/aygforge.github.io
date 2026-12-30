// GDD 7.3 mastery modifiers. `applies` restricts where a modifier is offered.
export const MODIFIERS = Object.freeze([
  { id: 'hot_grid', heat: 2 },
  { id: 'frugal_start', tierCostMult: 1.25 },
  { id: 'silent_sensors', noPassiveTelemetry: true },
  { id: 'bare_frame', noStartShield: true, shieldCap: -2, shieldCapMin: 2 },
  { id: 'low_reserve', reserveCapMult: 0.75 },
  { id: 'dense_signals', telemetryObjective: 1, applies: 'telemetryObjective' },
  { id: 'short_window', maxPulses: -4, maxPulsesFloor: 4 },
  { id: 'clean_power', noX: true, applies: 'xFit' },
].map(Object.freeze));
export const MODIFIER_BY_ID = Object.freeze(Object.fromEntries(MODIFIERS.map((x) => [x.id, x])));
