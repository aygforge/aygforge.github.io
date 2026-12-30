// Plot registry. World units are "art pixels": one crop tile is CELL_W x CELL_H.
// The grid is planar (no isometric hit-testing); the 2.5D look is purely drawn.
export const CELL_W = 64;
export const CELL_H = 56;

// `canopy`: how far (world px) the top row's plants visibly lean over the plot's
// upper edge. Pointing at that visible plant counts as pointing at its tile.
export const PLOTS = Object.freeze([
  { id: 'P0', cropId: 'wheat',      cols: 4, rows: 4, x: 0,    y: 56,  price: 0,       canopy: 8 },
  { id: 'P1', cropId: 'carrot',     cols: 5, rows: 4, x: 352,  y: 56,  price: 240,     canopy: 6 },
  { id: 'P2', cropId: 'strawberry', cols: 5, rows: 5, x: 768,  y: 0,   price: 2500,    canopy: 6 },
  { id: 'P3', cropId: 'pumpkin',    cols: 6, rows: 5, x: -160, y: 400, price: 24000,   canopy: 6 },
  { id: 'P4', cropId: 'sunflower',  cols: 6, rows: 6, x: 320,  y: 400, price: 220000,  canopy: 10 },
  { id: 'P5', cropId: 'apple',      cols: 7, rows: 6, x: 800,  y: 400, price: 1750000, canopy: 14 },
].map((p, index) => Object.freeze({ ...p, index, cells: p.cols * p.rows, w: p.cols * CELL_W, h: p.rows * CELL_H })));

export const TOTAL_CELLS = PLOTS.reduce((n, p) => n + p.cells, 0);
