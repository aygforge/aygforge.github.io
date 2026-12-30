// Shared geometry in reactor units (housing radius 264). Angles are top-origin clockwise.
import { GATES } from '../data/glyphs.js';
import { sectorAngle } from './theme.js';

export const RINGS = Object.freeze([{ r0: 74, r1: 121 }, { r0: 126, r1: 173 }, { r0: 178, r1: 225 }]);
export const ringMid = (i) => (RINGS[i].r0 + RINGS[i].r1) / 2;
export const HOUSING = Object.freeze({ r0: 229, r1: 264 });
/** Screen order left to right: gate at sector 6 (left), sector 0 (top), sector 3 (lower right). Conduits then never cross. */
export const DISPLAY_GATES = Object.freeze([2, 0, 1]);
export const GATE_LETTERS = Object.freeze(['B', 'C', 'A']);
export const gateAngle = (gateIndex) => sectorAngle(GATES[gateIndex]);
export const polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
