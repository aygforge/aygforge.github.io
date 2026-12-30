// Everything that stands still: meadow, lanes, soil beds, fences, trees and the farmstead.
import { CELL_H, CELL_W, PLOTS } from '../data/plots.js';
import { THEME as T } from '../data/theme.js';
import { FARM_BOUNDS, paintFarmstead } from './buildings.js';
import { FARM_POS } from './camera.js';
import { curve, ell, leaf, lin, line, rad, rng, rr, TAU } from './draw.js';
import { paintPlotSign } from './icons.js';

const LANE_Y = 345;
/** Lanes appear with the fields they lead to. */
const LANES = [
  { from: 1, pts: [[304, 12], [304, LANE_Y]] }, { from: 1, pts: [[-1400, LANE_Y], [304, LANE_Y]] }, { from: 1, pts: [[304, LANE_Y], [640, LANE_Y]] },
  { from: 3, pts: [[640, LANE_Y], [1070, LANE_Y]] }, { from: 3, pts: [[720, 40], [720, LANE_Y]] }, { from: 4, pts: [[272, LANE_Y], [272, 720]] },
  { from: 5, pts: [[752, LANE_Y], [752, 730]] }, { from: 6, pts: [[1070, LANE_Y], [1236, LANE_Y]] },
];
export const signPos = (p) => (p.index < 3 ? { x: p.x + 24, y: p.y + p.h + 44 } : { x: p.x + 24, y: p.y + p.h + 50 });
const POND = { x: 1196, y: 150, rx: 62, ry: 34 };

export function paintTree(c, k, r) {
  const s = 0.9 + r() * 0.35; c.save(); c.scale(s, s); ell(c, 9, 2, 36, 11, 'rgba(45,45,15,.26)');
  c.beginPath(); c.moveTo(-9, 4); c.quadraticCurveTo(-4, -8, -5, -34); c.lineTo(6, -34); c.quadraticCurveTo(5, -8, 10, 4); c.closePath(); c.fillStyle = lin(c, -8, 0, 9, 0, '#94663f', '#5c3b22'); c.fill();
  const tones = [['#4f7d38', '#6a9c46', '#93bd5c'], ['#5a8436', '#7da748', '#adc968'], ['#47743c', '#5e9048', '#86b45e']][k % 3];
  if (k % 4 === 3) for (let i = 0; i < 4; i++) { const y = -22 - i * 21, w = 34 - i * 7; for (const [dx, f] of [[2, tones[0]], [0, tones[1]]]) { c.beginPath(); c.moveTo(-w + dx, y + dx * 1.5); c.quadraticCurveTo(0, y + 10, w + dx, y + dx * 1.5); c.lineTo(dx, y - 34); c.closePath(); c.fillStyle = f; c.fill(); } line(c, [[-w * 0.55, y - 4], [-3, y - 26]], tones[2], 3); }
  else {
    const b = [[-22, -44, 21], [22, -42, 21], [0, -38, 22], [-11, -66, 22], [13, -65, 21], [1, -82, 17]];
    for (const [x, y, R] of b) ell(c, x + 2, y + 4, R, R * 0.92, tones[0]); for (const [x, y, R] of b) ell(c, x, y, R * 0.93, R * 0.84, tones[1]); for (const [x, y, R] of b) ell(c, x - R * 0.26, y - R * 0.3, R * 0.58, R * 0.44, tones[2]);
    for (let i = 0; i < 38; i++) { const q = b[i % 6], a = r() * TAU, d = q[2] * 0.85 * Math.sqrt(r()); leaf(c, q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d * 0.9, a, 7, 2.4, r() > 0.5 ? tones[2] : tones[0]); }
  }
  c.restore();
}
function bush(c, r) { ell(c, 3, 2, 19, 6, 'rgba(45,45,15,.22)'); for (const [x, y, R] of [[-9, -6, 10], [9, -6, 10], [0, -11, 11]]) { ell(c, x + 1, y + 2, R, R * 0.85, '#53803a'); ell(c, x, y, R * 0.92, R * 0.76, '#73a34a'); ell(c, x - 3, y - 3, R * 0.5, R * 0.36, '#9dc562'); } if (r() > 0.45) for (let i = 0; i < 6; i++) ell(c, -12 + r() * 24, -15 + r() * 13, 1.9, 1.8, r() > 0.5 ? '#ffe9ee' : '#f6d45a'); }
function rock(c, r) { const s = 0.7 + r() * 0.6; ell(c, 2, 1, 13 * s, 4.5 * s, 'rgba(45,45,15,.24)'); c.beginPath(); c.moveTo(-12 * s, 1); c.quadraticCurveTo(-11 * s, -10 * s, -2 * s, -11 * s); c.quadraticCurveTo(10 * s, -11 * s, 12 * s, 1); c.closePath(); c.fillStyle = lin(c, -10, -10, 10, 2, '#d8d1c1', '#9a9384'); c.fill(); }
function flowers(c, r) { const k = ['#fff8e8', '#f7cf4d', '#ef8390', '#b99ad6'][Math.floor(r() * 4)]; for (let i = 0; i < 4; i++) { const x = -9 + r() * 18, y = -3 + r() * 7; line(c, [[x, y], [x, y - 6]], '#5f9a3c', 1.4); for (let j = 0; j < 5; j++) ell(c, x + Math.cos(j * 1.256) * 2, y - 7 + Math.sin(j * 1.256) * 1.8, 1.6, 1.5, k); ell(c, x, y - 7, 1.1, 1, k === '#f7cf4d' ? '#c9762a' : '#f4bf3a'); } }
const DECOR = { tree: { r: 34, h: 112, f: (c, r, k) => paintTree(c, k, r) }, bush: { r: 21, h: 24, f: bush }, rock: { r: 15, h: 14, f: rock }, flowers: { r: 12, h: 12, f: flowers } };

const hits = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
const plotBox = (p) => ({ x0: p.x, y0: p.y, x1: p.x + p.w, y1: p.y + p.h });
/** Seeded, permanent scatter; items standing on land that has since been opened are cleared away. */
const DECOR_LIST = (() => {
  const r = rng(77), out = [], farm = FARM_BOUNDS[5], fb = { x0: FARM_POS.x + farm.x, y0: FARM_POS.y + farm.y + 30, x1: FARM_POS.x + farm.x + farm.w, y1: 60 };
  const hero = [['tree', -92, 60, 0], ['tree', -120, 214, 1], ['tree', 712, -28, 2], ['tree', 1150, 330, 3], ['tree', 1160, 0, 0], ['tree', -40, -58, 3]];
  const push = (type, x, y, k) => {
    const d = DECOR[type], box = { x0: x - d.r, y0: y - d.h, x1: x + d.r, y1: y + 4 };
    let removedBy = 99;
    if (hits(box, fb, type === 'flowers' ? 0 : 6) || hits(box, { x0: POND.x - POND.rx, y0: POND.y - POND.ry, x1: POND.x + POND.rx, y1: POND.y + POND.ry }, 8)) return;
    for (const p of PLOTS) if (hits(box, plotBox(p), p.index === 0 || type === 'tree' ? 14 : 8)) { if (p.index === 0 || (type === 'tree' && k !== -1)) return; removedBy = Math.min(removedBy, p.index + 1); }
    for (const l of LANES) { const [[ax, ay], [bx, by]] = l.pts; if (hits(box, { x0: Math.min(ax, bx) - 26, x1: Math.max(ax, bx) + 26, y0: Math.min(ay, by) - 24, y1: Math.max(ay, by) + 24 })) { if (l.from === 1) return; removedBy = Math.min(removedBy, l.from); } }
    for (const p of PLOTS) { const s = signPos(p); if (hits(box, { x0: s.x - 30, y0: s.y - 60, x1: s.x + 30, y1: s.y + 6 })) return; }
    if (out.some((o) => type !== 'flowers' && o.type !== 'flowers' && Math.abs(o.x - x) < (d.r + DECOR[o.type].r) * 0.8 && Math.abs(o.y - y) < 40)) return;
    out.push({ type, x, y, k, removedBy, seed: out.length + 1 });
  };
  for (const h of hero) push(...h);
  for (let i = 0; i < 2600; i++) { const x = -1500 + r() * 4400, y = -900 + r() * 2500, q = r(), far = x < -230 || x > 1330 || y < -190 || y > 830; push(q < (far ? 0.4 : 0.12) ? 'tree' : q < 0.55 ? 'bush' : q < 0.66 ? 'rock' : 'flowers', x, y, Math.floor(r() * 8)); }
  return out.sort((a, b) => a.y - b.y);
})();

function meadow(c, v) {
  c.fillStyle = T.grass; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  const G = 170;
  for (let gy = Math.floor(v.y0 / G) - 1; gy * G < v.y1 + G; gy++) for (let gx = Math.floor(v.x0 / G) - 1; gx * G < v.x1 + G; gx++) {
    const r = rng(gx * 7349 + gy * 911 + 50021), x = (gx + r()) * G, y = (gy + r()) * G, R = 90 + r() * 120, col = r() > 0.5 ? '172,205,116' : '104,146,70';
    c.save(); c.translate(x, y); c.scale(1, 0.62); c.fillStyle = rad(c, 0, 0, R, `rgba(${col},.5)`, `rgba(${col},0)`); c.fillRect(-R, -R, R * 2, R * 2); c.restore();
  }
  const S = 30;
  for (let gy = Math.floor(v.y0 / S); gy * S < v.y1 + S; gy++) for (let gx = Math.floor(v.x0 / S); gx * S < v.x1 + S; gx++) {
    const r = rng(gx * 131 + gy * 7919 + 91), x = (gx + r()) * S, y = (gy + r()) * S, h = 4 + r() * 5;
    if (r() < 0.28) continue;
    const col = r() > 0.5 ? 'rgba(83,125,54,.62)' : 'rgba(188,216,128,.7)'; for (const k of [-1, 0, 1]) curve(c, x + k * 1.6, y, x + k * 2.2, y - h * 0.6, x + k * 3.6, y - h * (k ? 0.8 : 1), col, 1.3);
  }
}
function lanes(c, open) {
  const active = LANES.filter((l) => l.from <= open);
  const strokeAll = (w, col, dx = 0, dy = 0) => { c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (const l of active) { c.moveTo(l.pts[0][0] + dx, l.pts[0][1] + dy); c.lineTo(l.pts[1][0] + dx, l.pts[1][1] + dy); } c.stroke(); };
  strokeAll(46, 'rgba(70,95,40,.45)', 0, 2); strokeAll(42, T.pathDark); strokeAll(37, T.path, 0, -1); strokeAll(20, 'rgba(255,240,205,.35)', 0, -2);
  for (const [i, l] of active.entries()) {
    const r = rng(i * 31 + 7), [[ax, ay], [bx, by]] = l.pts, len = Math.hypot(bx - ax, by - ay);
    for (let d = 0; d < len; d += 9) { const t = d / len, vert = ax === bx, o = (r() - 0.5) * 36, x = ax + (bx - ax) * t + (vert ? o : 0), y = ay + (by - ay) * t + (vert ? 0 : o * 0.9), s = 1.6 + r() * 3.4; ell(c, x + 0.6, y + 1, s * 1.25, s * 0.9, 'rgba(120,90,50,.35)'); ell(c, x, y, s * 1.2, s * 0.82, r() > 0.5 ? '#cfc6b3' : '#e9dcc0'); }
    for (let d = 0; d < len; d += 21) { const t = d / len, vert = ax === bx, side = r() > 0.5 ? 21 : -21, x = ax + (bx - ax) * t + (vert ? side : 0), y = ay + (by - ay) * t + (vert ? 0 : side); for (const k of [-0.5, 0, 0.5]) leaf(c, x, y + 2, k, 7 + r() * 3, 1.7, k ? '#6b9449' : '#a0c56b'); }
  }
}
function wobbly(c, x, y, w, h, r, amp) {
  const pts = [], R = 16; const edge = (ax, ay, bx, by) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 34)); for (let i = 0; i < n; i++) { const t = i / n; pts.push([ax + (bx - ax) * t + (r() - 0.5) * amp, ay + (by - ay) * t + (r() - 0.5) * amp]); } };
  edge(x + R, y, x + w - R, y); edge(x + w, y + R, x + w, y + h - R); edge(x + w - R, y + h, x + R, y + h); edge(x, y + h - R, x, y + R);
  c.beginPath(); const n = pts.length; c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) { const q = pts[(i + 1) % n]; c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + q[0]) / 2, (pts[i][1] + q[1]) / 2); } c.closePath();
}
function soilBed(c, p) {
  const m = 9; const shape = (dy, a) => wobbly(c, p.x - m, p.y - m + dy, p.w + m * 2, p.h + m * 2, rng(p.index + 11), a);
  shape(17, 5); c.fillStyle = 'rgba(55,60,20,.3)'; c.fill(); shape(10, 5); c.fillStyle = lin(c, 0, p.y + p.h, 0, p.y + p.h + 20, T.soilDark, T.soilEdge); c.fill();
  shape(0, 5); c.fillStyle = lin(c, p.x, p.y, p.x + p.w * 0.4, p.y + p.h, '#98694b', T.soil, '#7b5139'); c.fill(); c.strokeStyle = 'rgba(200,150,110,.55)'; c.lineWidth = 2; c.stroke();
  const r = rng(p.index * 5 + 2);
  for (let row = 0; row < p.rows; row++) for (let col = 0; col < p.cols; col++) {
    const x = p.x + col * CELL_W, y = p.y + row * CELL_H;
    rr(c, x + 3, y + 4, CELL_W - 6, CELL_H - 6, 12, 'rgba(62,36,22,.34)'); rr(c, x + 4, y + 4, CELL_W - 8, CELL_H - 10, 11, (row + col) % 2 ? '#8f6147' : '#85583f');
    for (let i = 0; i < 4; i++) { const yy = y + 12 + i * 10; curve(c, x + 9, yy, x + CELL_W / 2, yy + 3.5, x + CELL_W - 9, yy, i % 2 ? 'rgba(195,148,110,.32)' : 'rgba(60,34,20,.26)', 2.4); }
    for (let i = 0; i < 5; i++) ell(c, x + 8 + r() * (CELL_W - 16), y + 9 + r() * (CELL_H - 20), 1.5 + r() * 1.4, 1.2, r() > 0.5 ? 'rgba(210,165,125,.55)' : 'rgba(60,34,20,.4)');
  }
  for (let i = 0; i < (p.w + p.h) / 11; i++) { const side = Math.floor(r() * 4), t = r(), x = side < 2 ? p.x - m + t * (p.w + 2 * m) : side === 2 ? p.x - m : p.x + p.w + m, y = side === 0 ? p.y - m + 1 : side === 1 ? p.y + p.h + m + 12 : p.y + t * p.h; for (const k of [-0.6, 0, 0.6]) leaf(c, x + k * 3, y + 2, k, 7 + r() * 5, 2, k ? '#6b9449' : '#a5cb70'); }
}
function fenceBack(c, p) {
  const y = p.y - 12, n = Math.round((p.w + 24) / 36), step = (p.w + 24) / n, x0 = p.x - 12;
  for (const dy of [-19, -9]) { line(c, [[x0, y + dy + 1.5], [x0 + p.w + 24, y + dy + 1.5]], '#74492a', 4.6); line(c, [[x0, y + dy], [x0 + p.w + 24, y + dy]], '#c4915a', 3); }
  for (let i = 0; i <= n; i++) { const x = x0 + i * step; ell(c, x + 2, y + 1, 5, 2, 'rgba(45,30,12,.3)'); rr(c, x - 3.2, y - 27, 6.4, 28, [3, 3, 1, 1], lin(c, x - 3, 0, x + 3, 0, '#d6a56c', '#8f5e35')); }
}
function lockedPlot(c, p, isNext) {
  const r = rng(p.index + 41); c.save(); wobbly(c, p.x - 4, p.y - 4, p.w + 8, p.h + 8, r, 8); c.fillStyle = isNext ? 'rgba(196,216,130,.42)' : 'rgba(190,212,130,.2)'; c.fill();
  if (isNext) { c.setLineDash([11, 9]); c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,248,215,.85)'; c.stroke(); } c.restore();
  if (isNext) for (let i = 0; i < p.cells * 1.3; i++) { const x = p.x + 8 + r() * (p.w - 16), y = p.y + 12 + r() * (p.h - 14); for (const k of [-0.45, 0, 0.45]) leaf(c, x, y, k, 9 + r() * 6, 1.9, k ? '#7ba34f' : '#b3d07c'); }
  for (const [x, y] of [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]]) { ell(c, x + 3, y + 1, 6, 2.2, 'rgba(45,30,12,.25)'); rr(c, x - 3.4, y - 17, 6.8, 18, [3, 3, 1, 1], lin(c, x - 3, 0, x + 3, 0, '#d6a56c', '#8f5e35')); rr(c, x - 3.4, y - 14, 6.8, 4, 0, isNext ? '#d9604f' : '#f7ead0'); }
}
function pond(c) { const { x, y, rx, ry } = POND; ell(c, x, y + 3, rx + 7, ry + 6, '#8f8a63'); ell(c, x, y, rx + 3, ry + 3, '#d9c79c'); ell(c, x, y, rx, ry, lin(c, x, y - ry, x, y + ry, '#8fc3cf', '#5f9fb0')); ell(c, x - 16, y - 12, 24, 5, 'rgba(255,255,255,.4)'); for (const [dx, dy] of [[22, 10], [36, 2], [-30, 12]]) { ell(c, x + dx, y + dy, 8, 4, '#6fa53f'); ell(c, x + dx - 1, y + dy - 1, 5, 2, '#9bc75e'); } ell(c, x + 23, y + 7, 3, 2.6, '#ffd9e2'); for (const dx of [-54, -48, 50, 57]) { curve(c, x + dx, y + 8, x + dx, y - 10, x + dx + 2, y - 22, '#6b9449', 2); rr(c, x + dx, y - 29, 4, 10, 2, '#7c5030'); } }

/** Paint the still world for the visible rectangle v = {x0,y0,x1,y1}. */
export function paintScenery(c, open, v) {
  meadow(c, v); pond(c); lanes(c, open);
  for (const p of PLOTS) if (p.index >= open) lockedPlot(c, p, p.index === open);
  for (const p of PLOTS) if (p.index < open) { fenceBack(c, p); soilBed(c, p); }
  const farmY = FARM_POS.y; let farmDone = false;
  const farm = () => { farmDone = true; c.save(); c.translate(FARM_POS.x, FARM_POS.y); paintFarmstead(c, open - 1); c.restore(); };
  for (const d of DECOR_LIST) {
    if (!farmDone && d.y > farmY) farm();
    if (open >= d.removedBy || d.x < v.x0 - 60 || d.x > v.x1 + 60 || d.y < v.y0 - 10 || d.y > v.y1 + 150) continue;
    c.save(); c.translate(d.x, d.y); DECOR[d.type].f(c, rng(d.seed), d.k); c.restore();
  }
  if (!farmDone) farm();
  for (const p of PLOTS) if (p.index <= open) { const s = signPos(p); c.save(); c.translate(s.x, s.y); paintPlotSign(c, p.index, p.index === open); c.restore(); }
}
