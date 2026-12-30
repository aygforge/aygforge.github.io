export const PAL = Object.freeze({
  bg: '#0B1218', steel: '#1D3038', panel: '#16252D', text: '#EAF3F1', muted: '#9AAFB0', power: '#54E4D3', heat: '#F0A65A', critical: '#FF636C', telemetry: '#ADA1FF', shield: '#80B7FF',
  ceramic: '#D8CCB8', ceramicDark: '#A79A86', ink: '#1A2126', brass: '#B98B4E', buffer: '#E8D9A8', coolant: '#93E28C', anomaly: '#FF7DB8', amp: '#FFB84A',
});
// Core light per reactor tier: ember -> amber -> cyan -> azure -> white-azure.
export const TIER_COLORS = Object.freeze(['#F08A4B', '#F0B35A', '#A9DD8A', '#54E4D3', '#3FC9F2', '#4C9DFF', '#7FB6FF', '#D9EEFF']);
export const CHAPTER_COLORS = Object.freeze(['#E2934E', '#7FD6B4', '#F0803C', '#9C8CFF', '#5E9BFF', '#8FE3FF']);

const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const rgba = (hex, a) => { const [r, g, b] = parse(hex); return `rgba(${r},${g},${b},${a})`; };
export function mix(a, b, t) {
  const A = parse(a); const B = parse(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
export const TAU = Math.PI * 2;
/** Clock angle (0 = top, clockwise) of a sector position to canvas radians. */
export const sectorAngle = (pos) => (pos / 8) * TAU - Math.PI / 2;

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
/** Visual-only pseudo random sequence. Never touches the simulation RNG. */
export function fxRandom(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
