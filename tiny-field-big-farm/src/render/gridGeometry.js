import { CELL_H, CELL_W, PLOTS } from '../data/plots.js';

export const cellCol = (plot, id) => id % plot.cols;
export const cellRow = (plot, id) => Math.floor(id / plot.cols);
export function cellRect(plotIndex, id) {
  const p = PLOTS[plotIndex];
  return { x: p.x + cellCol(p, id) * CELL_W, y: p.y + cellRow(p, id) * CELL_H, w: CELL_W, h: CELL_H };
}
export function cellCenter(plotIndex, id) {
  const r = cellRect(plotIndex, id);
  return { x: r.x + CELL_W / 2, y: r.y + CELL_H / 2 };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function toCell(p, x, y) {
  return {
    plot: p.index,
    col: clamp(Math.floor((x - p.x) / CELL_W), 0, p.cols - 1),
    row: clamp(Math.floor((y - p.y) / CELL_H), 0, p.rows - 1),
  };
}

/** World point -> tile of an open plot, or null over paths, grass and locked land. */
export function cellAt(x, y, openPlots) {
  for (let i = 0; i < openPlots; i++) {
    const p = PLOTS[i];
    if (x >= p.x && x < p.x + p.w && y >= p.y - p.canopy && y < p.y + p.h) return toCell(p, x, y);
  }
  return null;
}

function clipSegment(x0, y0, dx, dy, l, t, r, b) {
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, x0 - l], [dx, r - x0], [-dy, y0 - t], [dy, b - y0]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const k = q / p;
    if (p < 0) { if (k > t1) return null; if (k > t0) t0 = k; } else { if (k < t0) return null; if (k < t1) t1 = k; }
  }
  return t0 < t1 ? [t0, t1] : null;
}

/** Every open tile crossed by a straight pointer movement, in travel order, however long the segment is. */
export function traverseSegment(x0, y0, x1, y1, openPlots) {
  const dx = x1 - x0, dy = y1 - y0;
  if (dx === 0 && dy === 0) { const c = cellAt(x0, y0, openPlots); return c ? [c] : []; }
  const hits = [];
  for (let i = 0; i < openPlots; i++) {
    const p = PLOTS[i];
    const span = clipSegment(x0, y0, dx, dy, p.x, p.y - p.canopy, p.x + p.w, p.y + p.h);
    if (!span) continue;
    const cuts = [span[0], span[1]];
    if (dx) for (let c = 1; c < p.cols; c++) { const t = (p.x + c * CELL_W - x0) / dx; if (t > span[0] && t < span[1]) cuts.push(t); }
    if (dy) for (let r = 1; r < p.rows; r++) { const t = (p.y + r * CELL_H - y0) / dy; if (t > span[0] && t < span[1]) cuts.push(t); }
    cuts.sort((a, b) => a - b);
    for (let k = 1; k < cuts.length; k++) {
      if (cuts[k] - cuts[k - 1] < 1e-9) continue;
      const m = (cuts[k] + cuts[k - 1]) / 2;
      hits.push({ t: m, cell: toCell(p, x0 + dx * m, y0 + dy * m) });
    }
  }
  return hits.sort((a, b) => a.t - b.t).map((h) => h.cell);
}
