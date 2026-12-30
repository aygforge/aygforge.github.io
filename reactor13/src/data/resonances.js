// GDD 4.5. Ordered triples [inner, middle, outer]; `heat` is additional heat delta.
const r = (id, triple, fx) => Object.freeze({ id, triple: Object.freeze(triple.split('')), flat: 0, amp: 0, heat: 0, reserve: 0, shield: 0, telemetry: 0, ...fx });
export const RESONANCES = Object.freeze([
  r('full_ignition', 'PPP', { flat: 6, heat: 2 }),
  r('harmonic_gain', 'AAA', { amp: 0.75, heat: 2 }),
  r('cold_cycle', 'CCC', { heat: -8, telemetry: 1 }),
  r('supercapacitor', 'BBB', { reserve: 5, shield: 1 }),
  r('deep_scan', 'TTT', { telemetry: 3 }),
  r('barrier_mesh', 'SSS', { shield: 4 }),
  r('clean_drive', 'PCA', { amp: 0.25, heat: -2 }),
  r('hot_circuit', 'APP', { amp: 0.5, heat: 3 }),
  r('recharge', 'BPC', { reserve: 4, heat: -1 }),
  r('field_loop', 'SCS', { shield: 3, heat: -2 }),
  r('diagnostics', 'TCP', { telemetry: 2 }),
  r('relay', 'PTA', { telemetry: 2, amp: 0.25 }),
  r('dark_current', 'XPA', { amp: 1, heat: 5 }),
  r('containment', 'CXS', { flat: 2, heat: -5, shield: 3 }),
]);
const BY_TRIPLE = new Map(RESONANCES.map((x) => [x.triple.join(''), x]));
export const RESONANCE_BY_ID = Object.freeze(Object.fromEntries(RESONANCES.map((x) => [x.id, x])));
export const findResonance = (triple) => BY_TRIPLE.get(triple.join('')) ?? null;
