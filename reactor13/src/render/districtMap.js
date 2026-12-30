// Regional map: terrain, Facility 13 and six districts that light up when restored.
import { TAU, PAL, CHAPTER_COLORS, fxRandom, makeCanvas, mix, rgba } from './theme.js';
import { addGrain, glow } from './materials.js';

const W = 1000; const H = 780;
export const FACILITY = [500, 410];
export const DISTRICT_POS = [[250, 575], [180, 300], [430, 150], [750, 180], [835, 455], [610, 660]];
const LANDMARK = [
  (g) => { g.beginPath(); g.moveTo(-70, 26); g.quadraticCurveTo(0, -58, 70, 26); g.fill(); return [[-34, 6], [-14, -4], [6, -6], [26, 2], [-24, 16], [0, 12], [22, 16], [44, 16]]; },
  (g) => { for (const x of [-48, -10, 28]) { g.beginPath(); g.ellipse(x, 6, 17, 24, 0, 0, TAU); g.fill(); } g.fillRect(-66, 20, 132, 10); return [[-48, 0], [-10, 0], [28, 0], [-48, 14], [-10, 14], [28, 14], [54, 24], [-60, 24]]; },
  (g) => { for (let i = 0; i < 4; i += 1) { g.beginPath(); g.moveTo(-66 + i * 28, 30); g.lineTo(-66 + i * 28, 0); g.lineTo(-38 + i * 28, -16); g.lineTo(-38 + i * 28, 30); g.fill(); } for (const [x, h] of [[50, 66], [64, 52]]) g.fillRect(x, 30 - h, 9, h); return [[-56, 14], [-28, 14], [0, 14], [28, 14], [-46, 22], [-18, 22], [54, -26], [68, -12]]; },
  (g) => { g.lineWidth = 4; for (const [x, h] of [[-46, 50], [0, 84], [44, 62]]) { g.beginPath(); g.moveTo(x - 12, 30); g.lineTo(x, 30 - h); g.lineTo(x + 12, 30); g.moveTo(x - 7, 8); g.lineTo(x + 7, 8); g.stroke(); } return [[-46, -20], [0, -54], [44, -32], [-46, 14], [0, 14], [44, 14], [0, -20]]; },
  (g) => { g.fillRect(-60, -20, 46, 50); g.fillRect(-8, -40, 30, 70); g.fillRect(28, -6, 38, 36); g.lineWidth = 5; g.beginPath(); g.arc(50, -26, 18, 0.6, 2.9); g.stroke(); return [[-50, -8], [-36, -8], [-24, -8], [-50, 8], [-24, 8], [0, -26], [12, -26], [0, -6], [12, 12], [40, 8], [54, 8]]; },
  (g) => { g.beginPath(); g.arc(0, 24, 46, Math.PI, 0); g.fill(); g.fillRect(-6, -58, 12, 60); g.fillRect(-66, 20, 132, 10); return [[-28, 10], [-10, 0], [10, 0], [28, 10], [0, -50], [0, -30], [-52, 24], [52, 24]]; },
];
const roads = DISTRICT_POS.map(([x, y], i) => { const [fx, fy] = FACILITY; const mx = (x + fx) / 2 + (i % 2 ? 40 : -40); const my = (y + fy) / 2 + (i < 3 ? 26 : -26); return Array.from({ length: 31 }, (_, k) => { const t = k / 30; const q = 1 - t; return [q * q * fx + 2 * q * t * mx + t * t * x, q * q * fy + 2 * q * t * my + t * t * y]; }); });
let terrain;
function paintTerrain() {
  if (terrain) return terrain;
  const c = makeCanvas(W * 1.6, H * 1.6); const g = c.getContext('2d'); g.scale(1.6, 1.6); const r = fxRandom(23);
  const b = g.createRadialGradient(500, 400, 60, 500, 400, 640); b.addColorStop(0, '#1b2c33'); b.addColorStop(1, '#0c151a'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  const hills = Array.from({ length: 11 }, () => [r() * W, r() * H, 60 + r() * 150, r() * TAU]);
  for (const [x, y, s, rot] of hills) for (let k = 0; k < 7; k += 1) { g.strokeStyle = `rgba(150,180,185,${0.05 + k * 0.012})`; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i <= 60; i += 1) { const a = (i / 60) * TAU; const q = s * (1 - k * 0.13) * (1 + 0.14 * Math.sin(a * 3 + rot) + 0.07 * Math.sin(a * 5 + rot * 2)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * 0.8); } g.stroke(); }
  for (const [w, col] of [[26, '#0a1b24'], [18, '#12303c'], [5, '#1d4553']]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, 210); g.bezierCurveTo(140, 200, 210, 430, 90, 520); g.bezierCurveTo(20, 600, 120, 720, 90, 800); g.stroke(); }
  g.strokeStyle = 'rgba(160,190,195,.05)'; g.lineWidth = 1; for (let x = 0; x < W; x += 50) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 50) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  addGrain(g, 0, 0, W, H, 0.8); return (terrain = c);
}
/**
 * @param {number[]} levels six values 0..1: how brightly each district is lit
 * @param {number} time ms, 0 for a still image
 */
export function drawMap(ctx, w, h, { levels, selected = 0, time = 0 }) {
  const k = Math.max(w / W, h / H); ctx.save(); ctx.clearRect(0, 0, w, h); ctx.translate((w - W * k) / 2, (h - H * k) / 2); ctx.scale(k, k); ctx.drawImage(paintTerrain(), 0, 0, W, H); ctx.restore();
  const f = fitScale(w, h); ctx.save(); ctx.translate((w - W * f) / 2, (h - H * f) / 2); ctx.scale(f, f);
  roads.forEach((pts, i) => {
    const lv = levels[i]; const col = CHAPTER_COLORS[i]; const n = Math.round(30 * lv);
    const trace = (m) => { ctx.beginPath(); for (let j = 0; j <= m; j += 1) ctx[j ? 'lineTo' : 'moveTo'](...pts[j]); };
    ctx.lineCap = 'round'; ctx.strokeStyle = '#070c0f'; ctx.lineWidth = 6; trace(30); ctx.stroke(); ctx.strokeStyle = '#33474e'; ctx.lineWidth = 2.4; ctx.setLineDash([3, 7]); trace(30); ctx.stroke(); ctx.setLineDash([]);
    if (n > 0) { for (const [lw, a] of [[10, 0.18], [3, 0.95]]) { ctx.strokeStyle = rgba(col, a); ctx.lineWidth = lw; trace(n); ctx.stroke(); } if (time) for (let q = 0; q < 3; q += 1) { const f = ((time * 0.00012 + q / 3) % 1) * n; const [x, y] = pts[Math.floor(f)]; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); } }
  });
  DISTRICT_POS.forEach(([x, y], i) => {
    const lv = levels[i]; const col = CHAPTER_COLORS[i]; ctx.save(); ctx.translate(x, y);
    if (lv) glow(ctx, 0, 6, 120 * lv + 1, col, 1.1);
    ctx.fillStyle = mix('#070b0e', '#33444a', 0.25); ctx.beginPath(); ctx.ellipse(0, 34, 84, 20, 0, 0, TAU); ctx.fill();
    if (selected === i + 1) { ctx.strokeStyle = PAL.text; ctx.lineWidth = 2.6; ctx.setLineDash([9, 6]); ctx.beginPath(); ctx.ellipse(0, 34, 92, 24, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    const tone = mix('#3b4b51', '#54676d', lv); ctx.fillStyle = tone; ctx.strokeStyle = tone; const lights = LANDMARK[i](ctx); const on = Math.round(lights.length * lv);
    lights.forEach(([lx, ly], j) => { ctx.fillStyle = j < on ? mix(col, '#ffffff', 0.55) : '#1c262a'; ctx.fillRect(lx - 3, ly - 3, 6, 6); if (j < on) glow(ctx, lx, ly, 14, col, 1); }); ctx.restore();
  });
  const any = Math.max(...levels); const [fx, fy] = FACILITY; if (any) glow(ctx, fx, fy, 150, PAL.power, 0.9);
  for (const [r, c] of [[44, '#0a1013'], [40, '#43555b'], [33, '#162026'], [26, '#5b6c70'], [19, '#0f171b']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(fx, fy, r, 0, TAU); ctx.fill(); }
  ctx.fillStyle = any ? PAL.power : PAL.heat; ctx.beginPath(); ctx.arc(fx, fy, 10, 0, TAU); ctx.fill(); ctx.restore();
}
/** Districts always stay inside the view, even where the terrain has to be cropped. */
const fitScale = (w, h) => Math.min(Math.max(w / W, h / H), w / (W * 0.97));
/** Position of a map point as percentages of a w x h cover-fitted element. */
export function mapPercent([x, y], w, h) { const k = fitScale(w, h); return [(((w - W * k) / 2 + x * k) / w) * 100, (((h - H * k) / 2 + y * k) / h) * 100]; }
