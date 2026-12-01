// Square-grid primitives. Facing: 0=N(-z/-y), 1=E(+x), 2=S(+z/+y), 3=W(-x).
export const DIRS = Object.freeze([
  Object.freeze({ dx: 0, dy: -1, name: 'N' }),
  Object.freeze({ dx: 1, dy: 0, name: 'E' }),
  Object.freeze({ dx: 0, dy: 1, name: 'S' }),
  Object.freeze({ dx: -1, dy: 0, name: 'W' }),
]);
export const opposite = (d) => (d + 2) % 4;
export const turnLeft = (d) => (d + 3) % 4;
export const turnRight = (d) => (d + 1) % 4;
export const cellKey = (x, y) => `${x},${y}`;
export const roomIdOf = (x, y) => `r_${x}_${y}`;
export const edgesToMask = (edges) => edges.reduce((m, e, i) => (e ? m | (1 << i) : m), 0);
export const maskToEdges = (mask) => [0, 1, 2, 3].map((i) => (mask & (1 << i)) !== 0);
export const degreeOf = (room) => room.edges.filter(Boolean).length;

/** Classify tile shape from its open edges. */
export function shapeOf(room) {
  const e = room.edges;
  const deg = degreeOf(room);
  if (deg === 0) return 'isolated';
  if (deg === 1) return 'dead_end';
  if (deg === 2) return (e[0] && e[2]) || (e[1] && e[3]) ? 'straight' : 'turn';
  if (deg === 3) return 'tee';
  return 'cross';
}
