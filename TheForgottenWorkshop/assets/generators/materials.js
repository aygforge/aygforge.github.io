// Material icons (6 types) + quality treatment (Damaged: cracks/frayed edge, Intact: clean,
// Pristine: gold rim + sparkle). Quality is ALSO shown as text/frame in the DOM (not colour only).
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK, woodGrain } from './paint.js';

const P = (pts) => smoothPath(pts);
const ICONS = {
  mat_cloth: (c) => { paint(c, P([[18, 30], [70, 22], [84, 36], [80, 74], [30, 80], [16, 62]]), '#b8463a'); c.save(); c.clip(P([[18, 30], [70, 22], [84, 36], [80, 74], [30, 80], [16, 62]])); c.fillStyle = 'rgba(240,220,180,0.45)'; for (let i = 0; i < 9; i++) { c.fillRect(10 + i * 9, 10, 3, 80); c.fillRect(10, 18 + i * 8, 80, 3); } c.restore(); stitches(c, [[24, 36], [72, 30], [76, 70], [32, 74]], '#efe2c4', 1.4, [3, 2.4]); },
  mat_stuffing: (c) => { for (const [x, y, r] of [[38, 56, 18], [60, 50, 20], [50, 34, 16], [30, 38, 12], [70, 70, 12]]) paint(c, ellipsePath(x, y, r, r * 0.85), '#f2eee4', { lw: 1.8, shade: 0.25 }); },
  mat_wood: (c) => { for (const [y, col] of [[30, '#a8784a'], [50, '#8a5a30'], [70, '#b48a5a']]) { paint(c, rectPath(14, y - 8, 72, 16, 3), col, { lw: 1.8 }); c.save(); c.clip(rectPath(14, y - 8, 72, 16, 3)); woodGrain(c, 14, y - 8, 72, 16, artRng('mw' + y), { lines: 3 }); c.restore(); paint(c, ellipsePath(86, y, 3, 8), '#d8b88a', { lw: 1.2 }); } },
  mat_metal: (c) => { paint(c, polyPath([[20, 30], [70, 20], [82, 62], [34, 78]]), '#9aa4ae', { lw: 1.8, light: 0.45 }); for (const [x, y] of [[28, 34], [68, 26], [76, 60], [38, 72]]) dot(c, x, y, 2.2, '#5a6470', true, 0.8); c.save(); c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30; const x = 30 + t * 40 + Math.sin(t * 20) * 3; const y = 86 - t * 4 + Math.cos(t * 20) * 3; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.strokeStyle = '#c8ccd2'; c.lineWidth = 1.2; c.stroke(); c.restore(); },
  mat_mechanism: (c) => { for (const [x, y, r] of [[40, 46, 22], [70, 66, 14]]) { c.save(); c.translate(x, y); const pts = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const rr = i % 2 ? r * 0.82 : r; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } paint(c, polyPath(pts), '#c8a050', { lw: 1.6, bounds: [-r, -r, 2 * r, 2 * r], light: 0.4 }); paint(c, ellipsePath(0, 0, r * 0.35, r * 0.35), '#6a4a20', { lw: 1.2 }); c.restore(); } },
  mat_ornament: (c) => { paint(c, ellipsePath(40, 44, 18, 18), '#c25a7a', { lw: 1.8 }); for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) dot(c, 40 + dx, 44 + dy, 2.2, '#f2d8e0', true, 0.6); for (let i = 0; i < 6; i++) dot(c, 62 + (i % 3) * 8, 62 + Math.floor(i / 3) * 10, 4, ['#e0b040', '#3a6ac2', '#efe2c4'][i % 3], true, 0.9); strokeLine(c, [[58, 60], [82, 76]], INK, 0.8); },
};
export const MATERIAL_ICONS = Object.keys(ICONS);

export function renderMaterialIcon(type, quality, px = 96) {
  const id = `mat_${type}`;
  const c = makeCanvas(px, px);
  const ctx = c.getContext('2d');
  ctx.scale(px / 100, px / 100);
  ICONS[id](ctx);
  const rng = artRng(`q:${type}:${quality}`);
  if (quality === 'damaged') {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(40,24,14,0.38)';
    ctx.fillRect(0, 0, 100, 100);
    ctx.strokeStyle = '#140c08';
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); let x = 30 + rng.range(0, 40), y = 20 + rng.range(0, 30); ctx.moveTo(x, y); for (let s = 0; s < 5; s++) { x += rng.range(-9, 9); y += rng.range(2, 10); ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.restore();
  } else if (quality === 'pristine') {
    const g = ctx.createRadialGradient(50, 50, 10, 50, 50, 60);
    g.addColorStop(0, 'rgba(255,240,180,0)'); g.addColorStop(1, 'rgba(255,220,120,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 100, 100);
    for (const [x, y, r] of [[80, 18, 7], [18, 80, 5], [86, 84, 4]]) {
      paint(ctx, polyPath(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; const rr = i % 2 ? r * 0.35 : r; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; })), '#fff2b0', { lw: 0.8, shade: 0 });
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  grain(ctx, 0, 0, px, px, artRng('mg' + type + quality), 0.06);
  return c;
}
