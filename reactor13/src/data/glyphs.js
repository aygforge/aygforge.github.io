// GDD 4.2. Direct effects are per selected glyph.
export const GLYPHS = Object.freeze({
  P: { energy: 4, amp: 0, heat: 1, reserve: 0, telemetry: 0, shield: 0, color: '#54E4D3' },
  A: { energy: 0, amp: 0.25, heat: 2, reserve: 0, telemetry: 0, shield: 0, color: '#FFB84A' },
  C: { energy: 0, amp: 0, heat: -5, reserve: 0, telemetry: 0, shield: 0, color: '#93E28C' },
  B: { energy: 0, amp: 0, heat: 0, reserve: 3, telemetry: 0, shield: 0, color: '#E8D9A8' },
  T: { energy: 0, amp: 0, heat: 0, reserve: 0, telemetry: 1, shield: 0, color: '#ADA1FF' },
  S: { energy: 0, amp: 0, heat: 0, reserve: 0, telemetry: 0, shield: 2, color: '#80B7FF' },
  X: { energy: 2, amp: 0, heat: 3, reserve: 0, telemetry: 0, shield: 0, color: '#FF7DB8' },
});
export const GLYPH_CODES = Object.freeze(Object.keys(GLYPHS));

// GDD 4.2 baseline ring layouts, INNER / MIDDLE / OUTER.
export const DEFAULT_RINGS = Object.freeze([
  Object.freeze(['P', 'C', 'P', 'A', 'B', 'P', 'C', 'S']),
  Object.freeze(['P', 'A', 'C', 'B', 'P', 'C', 'T', 'S']),
  Object.freeze(['P', 'B', 'A', 'P', 'C', 'S', 'T', 'P']),
]);
export const RING_IDS = Object.freeze(['inner', 'middle', 'outer']);
export const SECTORS = 8;
// Physical output gates, top-origin clockwise sector index.
export const GATES = Object.freeze([0, 3, 6]);
export const STEPS = Object.freeze([-3, -2, -1, 1, 2, 3]);
export const NOISE_STEPS = Object.freeze([-2, 2]);
