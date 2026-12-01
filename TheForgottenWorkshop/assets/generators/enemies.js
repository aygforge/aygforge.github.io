// Enemy + helper billboard sprites (Dark Whimsical Illustrated). 100x100 unit cells, feet at y≈97.
// Shadows are separate ground decals at runtime, so sprites contain no baked ground shadow.
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK, woodGrain } from './paint.js';

const P = (pts) => smoothPath(pts);

function patchedRabbit(ctx) {
  // ears (left floppy with stitched tear, right tall)
  paint(ctx, P([[40, 30], [30, 14], [22, 4], [14, 8], [20, 20], [32, 34]]), '#c79c86');
  paint(ctx, P([[36, 28], [28, 16], [22, 9], [19, 12], [26, 22], [33, 31]]), '#e3b9b4', { lw: 1.2, shade: 0.2 });
  stitches(ctx, [[24, 12], [28, 18]], '#3b2414', 1, [1.2, 1]);
  paint(ctx, P([[56, 30], [58, 12], [64, 0], [70, 6], [68, 20], [62, 34]]), '#c79c86');
  paint(ctx, P([[59, 28], [61, 13], [65, 5], [67, 9], [65, 20], [62, 30]]), '#e3b9b4', { lw: 1.2, shade: 0.2 });
  // legs
  paint(ctx, P([[30, 84], [26, 96], [42, 98], [44, 86]]), '#b98c76');
  paint(ctx, P([[70, 84], [74, 96], [58, 98], [56, 86]]), '#b98c76');
  // body (pear)
  const body = P([[50, 44], [66, 50], [74, 68], [70, 88], [50, 92], [30, 88], [26, 68], [34, 50]]);
  paint(ctx, body, '#c9a08a', { bounds: [26, 44, 48, 48] });
  ctx.save(); ctx.clip(body);
  // gingham patch + blue patch with stitches
  ctx.fillStyle = '#d8c8a8'; ctx.fillRect(30, 62, 18, 16);
  ctx.fillStyle = 'rgba(150,40,34,0.55)';
  for (let i = 0; i < 4; i++) { ctx.fillRect(30 + i * 4.5, 62, 2, 16); ctx.fillRect(30, 62 + i * 4, 18, 2); }
  ctx.fillStyle = '#4a6a8a'; ctx.fillRect(54, 52, 13, 12);
  ctx.restore();
  ctx.lineWidth = 1.4; ctx.strokeStyle = INK; ctx.strokeRect(30, 62, 18, 16); ctx.strokeRect(54, 52, 13, 12);
  stitches(ctx, [[31, 63], [47, 63], [47, 77], [31, 77], [31, 63]], '#efe2c4', 0.9, [1.6, 1.3], false);
  stitches(ctx, [[55, 53], [66, 53], [66, 63], [55, 63], [55, 53]], '#efe2c4', 0.9, [1.6, 1.3], false);
  // stuffing poking from a split seam
  paint(ctx, ellipsePath(66, 78, 4, 3), '#f2eee4', { lw: 1, shade: 0.15 });
  // arms with pin claws
  paint(ctx, P([[30, 54], [18, 66], [16, 74], [24, 72], [34, 62]]), '#c29682');
  paint(ctx, P([[70, 54], [82, 64], [86, 72], [78, 72], [66, 62]]), '#c29682');
  for (const [x, y, a] of [[16, 74, -0.4], [19, 75, 0], [86, 72, 0.4], [83, 74, 0]]) { strokeLine(ctx, [[x, y], [x + Math.sin(a) * 2, y + 6]], '#c8ccd2', 1.2); dot(ctx, x, y, 1, '#a83a2a', true, 0.5); }
  // head
  paint(ctx, P([[50, 22], [66, 28], [70, 40], [62, 50], [38, 50], [30, 40], [34, 28]]), '#cfa690', { bounds: [30, 22, 40, 28] });
  // mismatched button eyes, one hanging by a thread
  dot(ctx, 42, 36, 4.4, '#1e2a34', true, 1.2); dot(ctx, 41, 35, 1.1, '#8ab', false);
  for (const [x, y] of [[41, 36], [43, 36], [42, 34.5], [42, 37.5]]) dot(ctx, x, y, 0.5, '#d8c8a8', false);
  strokeLine(ctx, [[58, 33], [59, 38]], '#3b2414', 0.8);
  dot(ctx, 59, 40, 3, '#7a2a24', true, 1.1); dot(ctx, 58.4, 39.4, 0.8, '#e88', false);
  // zigzag stitched grin
  stitches(ctx, [[40, 45], [44, 43], [48, 46], [52, 43], [56, 46], [60, 43]], '#2a120a', 1.4, [2, 0.6], false);
  paint(ctx, P([[48, 40], [52, 40], [50, 42.5]]), '#e08a90', { lw: 0.9, shade: 0 });
}

function woodenSentry(ctx) {
  // spear (behind)
  paint(ctx, rectPath(72, 6, 3.4, 86, 1), '#7a5030', { lw: 1.4 });
  paint(ctx, polyPath([[70, 8], [73.7, -2], [77.4, 8], [73.7, 12]]), '#b8bcc4', { lw: 1.4, light: 0.4 });
  paint(ctx, rectPath(70.5, 12, 6.4, 3, 1), '#a82e2a', { lw: 1 });
  // peg legs + base
  paint(ctx, rectPath(38, 72, 9, 22, 3), '#9a6a3e', { lw: 1.6 });
  paint(ctx, rectPath(53, 72, 9, 22, 3), '#9a6a3e', { lw: 1.6 });
  paint(ctx, ellipsePath(50, 95, 20, 3.5), '#6a4426', { lw: 1.4 });
  // body cylinder (painted coat, faded)
  const body = rectPath(33, 40, 34, 36, 8);
  paint(ctx, body, '#a8784a', { bounds: [33, 40, 34, 36] });
  ctx.save(); ctx.clip(body);
  woodGrain(ctx, 33, 40, 34, 36, artRng('sentrybody'), { vertical: true, lines: 6 });
  ctx.fillStyle = 'rgba(60,90,140,0.75)'; ctx.fillRect(33, 40, 34, 22);
  ctx.fillStyle = 'rgba(160,140,110,0.5)';
  for (let i = 0; i < 9; i++) ctx.fillRect(33 + ((i * 13) % 34), 42 + ((i * 7) % 18), 3, 1.4); // chipped paint
  ctx.restore();
  ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke(body);
  strokeLine(ctx, [[34, 60], [66, 60]], '#e0b040', 2.2);
  for (const y of [45, 52]) dot(ctx, 50, y, 1.6, '#e0b040', true, 0.7);
  // crack
  strokeLine(ctx, [[60, 44], [57, 50], [61, 54], [58, 59]], '#2a160a', 0.9);
  // arm holding the spear
  paint(ctx, P([[62, 46], [72, 50], [76, 56], [70, 58], [62, 54]]), '#8a5a34', { lw: 1.6 });
  // plank shield with nail and splinters
  paint(ctx, polyPath([[14, 44], [36, 42], [38, 76], [16, 80]]), '#b48a5a', { bounds: [14, 42, 24, 38] });
  ctx.save(); ctx.clip(polyPath([[14, 44], [36, 42], [38, 76], [16, 80]])); woodGrain(ctx, 14, 42, 24, 38, artRng('shield'), { vertical: true, lines: 4 }); ctx.restore();
  strokeLine(ctx, [[15, 60], [37, 58]], '#5a3a20', 2.4);
  dot(ctx, 25, 59, 1.6, '#8a8a90', true, 0.6);
  for (const [x, y] of [[14, 50], [13, 66], [37, 70]]) paint(ctx, polyPath([[x, y], [x - 4, y + 1], [x, y + 3]]), '#c8a070', { lw: 0.8 });
  // head: round, painted cheeks, tall helmet
  paint(ctx, ellipsePath(50, 30, 12, 12), '#d8b08a', { bounds: [38, 18, 24, 24] });
  dot(ctx, 45, 29, 1.8, INK, false); dot(ctx, 55, 29, 1.8, INK, false);
  dot(ctx, 43, 34, 2.6, 'rgba(200,70,60,0.55)', false); dot(ctx, 57, 34, 2.6, 'rgba(200,70,60,0.55)', false);
  strokeLine(ctx, [[46, 36], [54, 36]], '#3a1a0a', 1.4);
  strokeLine(ctx, [[44, 26], [48, 27.5]], INK, 1.3); strokeLine(ctx, [[56, 26], [52, 27.5]], INK, 1.3); // stern brows
  paint(ctx, polyPath([[38, 22], [62, 22], [56, 2], [44, 2]]), '#2f4a78', { bounds: [38, 2, 24, 20] });
  paint(ctx, rectPath(36, 20, 28, 4, 1.5), '#e0b040', { lw: 1.4 });
  paint(ctx, ellipsePath(50, 2, 3, 3), '#a82e2a', { lw: 1 });
}

function tinMouse(ctx) {
  // spring tail
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const x = 80 + t * 16 + Math.sin(t * 18) * 2; const y = 74 - t * 30 + Math.cos(t * 18) * 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  ctx.strokeStyle = '#a8adb6'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
  // wheels
  for (const x of [28, 68]) { paint(ctx, ellipsePath(x, 90, 7, 7), '#3a3430', { lw: 1.6 }); paint(ctx, ellipsePath(x, 90, 2.4, 2.4), '#c8a050', { lw: 0.8 }); }
  // body (tin dome)
  const body = P([[14, 86], [16, 66], [32, 52], [56, 48], [76, 56], [86, 72], [84, 86]]);
  paint(ctx, body, '#8a97a6', { bounds: [14, 48, 72, 38], light: 0.35 });
  ctx.save(); ctx.clip(body);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(24, 56, 46, 3);
  ctx.fillStyle = 'rgba(120,60,40,0.35)'; ctx.fillRect(14, 76, 72, 10);
  ctx.restore();
  strokeLine(ctx, [[16, 76], [85, 76]], INK, 1.4);
  for (let i = 0; i < 8; i++) dot(ctx, 22 + i * 8.6, 79.5, 1, '#4a4038', false);
  stitches(ctx, [[30, 54], [44, 50], [60, 50], [74, 58]], '#5a6470', 1, [1, 2.2]);
  // wind-up key
  strokeLine(ctx, [[56, 49], [58, 38]], INK, 3); strokeLine(ctx, [[56, 49], [58, 38]], '#c8a050', 1.6);
  paint(ctx, P([[50, 36], [58, 30], [66, 36], [58, 40]]), '#d8b050', { lw: 1.6 });
  dot(ctx, 54.5, 35.5, 1.5, '#5a4020', false); dot(ctx, 61.5, 35.5, 1.5, '#5a4020', false);
  // head + ears
  paint(ctx, ellipsePath(22, 52, 11, 11), '#8a97a6', { lw: 2, light: 0.35 });
  paint(ctx, ellipsePath(22, 52, 6, 6), '#c88a8a', { lw: 1.2, shade: 0.2 });
  paint(ctx, P([[8, 74], [6, 62], [14, 56], [26, 58], [30, 70], [22, 78]]), '#97a4b2', { bounds: [6, 56, 24, 22], light: 0.35 });
  // glowing eyes
  const g = ctx.createRadialGradient(13, 64, 0, 13, 64, 6);
  g.addColorStop(0, 'rgba(255,90,60,0.9)'); g.addColorStop(1, 'rgba(255,60,40,0)');
  ctx.fillStyle = g; ctx.fillRect(6, 57, 14, 14);
  dot(ctx, 13, 64, 2, '#ff6a4a', true, 0.8);
  dot(ctx, 4.5, 72, 1.8, '#2a1410', true, 0.6); // nose
  // teeth
  paint(ctx, polyPath([[7, 76], [10, 76], [8.5, 80]]), '#f2eee4', { lw: 0.8, shade: 0 });
  paint(ctx, polyPath([[11, 76], [14, 76], [12.5, 79.5]]), '#f2eee4', { lw: 0.8, shade: 0 });
  // whiskers (wire)
  for (const dy of [-2, 1, 4]) strokeLine(ctx, [[6, 72 + dy * 0.6], [-1, 70 + dy * 1.6]], '#c8ccd2', 0.6);
}

function stitchDoll(ctx) {
  // needle sword
  paint(ctx, polyPath([[70, 74], [94, 22], [96, 23], [73, 76]]), '#c8ccd2', { lw: 1.3, light: 0.4 });
  paint(ctx, ellipsePath(93.5, 26, 1, 2, 0.4), '#3a3430', { lw: 0.5, shade: 0 });
  // legs
  paint(ctx, rectPath(38, 74, 9, 22, 4), '#efe2c4', { lw: 1.5 });
  paint(ctx, rectPath(53, 74, 9, 22, 4), '#efe2c4', { lw: 1.5 });
  stitches(ctx, [[38, 88], [47, 88]], '#7a4a2a', 0.9, [1.4, 1]); stitches(ctx, [[53, 88], [62, 88]], '#7a4a2a', 0.9, [1.4, 1]);
  // patchwork dress
  const dress = P([[40, 46], [60, 46], [72, 80], [28, 80]]);
  paint(ctx, dress, '#3f6e8a', { bounds: [28, 46, 44, 34] });
  ctx.save(); ctx.clip(dress);
  ctx.fillStyle = '#b8463a'; ctx.fillRect(28, 62, 22, 20);
  ctx.fillStyle = '#d7a73a'; ctx.fillRect(50, 66, 24, 16);
  ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(dress);
  stitches(ctx, [[30, 62], [50, 62], [50, 80]], '#efe2c4', 0.9, [1.6, 1.3], false);
  stitches(ctx, [[50, 66], [70, 66]], '#efe2c4', 0.9, [1.6, 1.3], false);
  // arms
  paint(ctx, P([[40, 50], [28, 60], [26, 66], [32, 64], [42, 56]]), '#efe2c4', { lw: 1.5 });
  paint(ctx, P([[60, 50], [70, 62], [74, 72], [68, 70], [58, 56]]), '#efe2c4', { lw: 1.5 });
  // head + yarn hair
  for (let i = 0; i < 11; i++) strokeLine(ctx, [[33 + i * 3.4, 16], [30 + i * 4, 40 + (i % 3) * 3]], '#2a8a7a', 3.2);
  paint(ctx, ellipsePath(50, 30, 15, 15), '#f0dcc0', { bounds: [35, 15, 30, 30] });
  for (let i = 0; i < 9; i++) strokeLine(ctx, [[37 + i * 3.4, 14], [36 + i * 3.6, 22]], '#2f9a88', 3);
  dot(ctx, 44, 31, 3.2, '#2a2a3a', true, 1); dot(ctx, 56, 31, 3.2, '#2a2a3a', true, 1);
  for (const x of [44, 56]) for (const [dx, dy] of [[-0.9, -0.9], [0.9, 0.9]]) dot(ctx, x + dx, 31 + dy, 0.45, '#d8c8a8', false);
  stitches(ctx, [[45, 38], [50, 40], [55, 38]], '#7a2020', 1.1, [1.3, 0.9]);
  dot(ctx, 40, 36, 2.6, 'rgba(220,100,100,0.5)', false); dot(ctx, 60, 36, 2.6, 'rgba(220,100,100,0.5)', false);
  // little thimble helmet
  paint(ctx, P([[40, 18], [42, 8], [58, 8], [60, 18]]), '#c8a050', { lw: 1.5 });
  for (let i = 0; i < 8; i++) dot(ctx, 44 + (i % 4) * 4, 11 + Math.floor(i / 4) * 3.5, 0.6, '#5a4020', false);
}

export const ENEMY_SPRITES = [
  ['enemy_patched_rabbit', patchedRabbit],
  ['enemy_wooden_sentry', woodenSentry],
  ['enemy_tin_mouse', tinMouse],
  ['helper_stitch_doll', stitchDoll],
];

/** Separate atlas (2x2) so enemy resolution is independent from the decor atlas. */
export function buildEnemyAtlas(size) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const cell = size / 2;
  const rects = {};
  ENEMY_SPRITES.forEach(([id, draw], i) => {
    const cx = (i % 2) * cell, cy = Math.floor(i / 2) * cell;
    const pad = cell * 0.05;
    ctx.save();
    ctx.beginPath(); ctx.rect(cx, cy, cell, cell); ctx.clip();
    ctx.translate(cx + pad, cy + pad);
    ctx.scale((cell - 2 * pad) / 100, (cell - 2 * pad) / 100);
    draw(ctx);
    ctx.restore();
    grain(ctx, cx, cy, cell, cell, artRng('eg' + id), 0.08, Math.floor((cell * cell) / 55));
    rects[id] = [cx / size, 1 - (cy + cell) / size, (cx + cell) / size, 1 - cy / size];
  });
  return { canvas, rects };
}

export function renderEnemySprite(id, px) {
  const entry = ENEMY_SPRITES.find(([k]) => k === id);
  if (!entry) throw new Error('Unknown enemy sprite ' + id);
  const c = makeCanvas(px, px);
  const ctx = c.getContext('2d');
  ctx.scale(px / 100, px / 100);
  entry[1](ctx);
  return c;
}
