// fx keys are read by sim/physics.js
export const ORBS = [
  { id: 'ORB01', key: 'normal', price: 50, mass: 1, radius: 7, rest: 1, E: 8, fx: {}, c: '#CFE7EA', unlock: null },
  { id: 'ORB02', key: 'heavy', price: 70, mass: 1.8, radius: 8, rest: 0.62, E: 11, fx: { breakE: 5 }, c: '#8C99A8', unlock: null },
  { id: 'ORB03', key: 'echo', price: 95, mass: 1, radius: 7, rest: 1, E: 14, fx: { echo: 1 }, c: '#7DE0C8', unlock: 'chain6' },
  { id: 'ORB04', key: 'ghost', price: 70, mass: 0.8, radius: 7, rest: 1, E: 12, fx: { ghost: 2 }, c: '#C9C2F2', unlock: 'elite2' },
  { id: 'ORB05', key: 'magnetic', price: 70, mass: 1.1, radius: 7, rest: 0.9, E: 12, fx: { magnetic: 1 }, c: '#E06F6F', unlock: 'boss1' },
  { id: 'ORB06', key: 'fire', price: 75, mass: 1, radius: 7, rest: 1, E: 12, fx: { startEl: 'fire', startN: 8 }, c: '#FF7A3C', unlock: null },
  { id: 'ORB07', key: 'prismatic', price: 100, mass: 1, radius: 7, rest: 1, E: 13, fx: { prism: 2 }, c: '#FFE9A6', unlock: 'star3' },
  { id: 'ORB08', key: 'chaos', price: 80, mass: 1, radius: 7, rest: 1, E: 11, fx: { chaos: 1 }, c: '#C36BE0', unlock: 'units10' },
  { id: 'ORB09', key: 'frost', price: 75, mass: 0.95, radius: 7, rest: 0.95, E: 12, fx: { startEl: 'ice', startN: 8, grav: 0.85 }, c: '#86D8F7', unlock: null },
  { id: 'ORB10', key: 'surge', price: 85, mass: 1, radius: 7, rest: 1, E: 10, fx: { surge: 3, surgeE: 2 }, c: '#F2CF3B', unlock: 'voltSyn' },
  { id: 'ORB11', key: 'anchor', price: 65, mass: 1.4, radius: 7, rest: 0.8, E: 11, fx: { steady: 0.35, vane: 1.5 }, c: '#C6A15B', unlock: null },
  { id: 'ORB12', key: 'twin', price: 100, mass: 0.8, radius: 6, rest: 1, E: 16, fx: { twin: 1 }, c: '#9FE07F', unlock: 'merge10' }
].map(o => Object.freeze({ ...o, assetId: 'orb/' + o.id, nameKey: 'orb.' + o.id + '.n', descKey: 'orb.' + o.id + '.d' }));
export const ORB_BY_ID = Object.fromEntries(ORBS.map(o => [o.id, o]));
// Chaos rolls exactly one of these before launch and tells the player which one
export const CHAOS_ROLLS = ['heavy', 'surge'];
