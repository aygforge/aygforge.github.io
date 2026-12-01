// Persistent first-person hands for the Tailor: right hand with tailor's shears,
// left hand with a spool of red thread and a needle. Drawn once into two canvases.
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK } from './paint.js';

const SKIN = '#e2b48c';
const SKIN_DARK = '#b98460';
const SLEEVE = '#2c4646';
const SLEEVE_PATCH = '#7a4a2a';
const CUFF = '#c9b48f';
const P = (pts) => smoothPath(pts);

function knuckleLines(ctx, pts) { for (const seg of pts) strokeLine(ctx, seg, 'rgba(90,40,20,0.55)', 0.8, true); }

/** Right hand + shears. Canvas units 100x100, origin top-left; wrist enters from bottom-right. */
export function drawRightHand(ctx) {
  // Back blade (lower) + its handle loop
  paint(ctx, polyPath([[47, 44], [14, 6], [19, 5], [53, 40]]), '#9ea6b0', { lw: 1.8, bounds: [14, 5, 40, 40], light: 0.35 });
  strokeLine(ctx, [[46, 41], [17, 7]], 'rgba(255,255,255,0.55)', 0.9);
  paint(ctx, P([[50, 47], [44, 56], [46, 66], [56, 68], [62, 60], [58, 50]]), '#8a2a26', { lw: 2 });
  paint(ctx, P([[51, 52], [48, 58], [50, 63], [55, 63], [57, 57], [55, 52]]), 'rgba(0,0,0,0)', { lw: 1.4, shade: 0, light: 0 });
  // Sleeve
  const sleeve = P([[58, 100], [60, 84], [70, 70], [84, 64], [100, 64], [100, 100]]);
  paint(ctx, sleeve, SLEEVE, { lw: 2.4, bounds: [58, 64, 42, 36], shade: 0.5 });
  ctx.save(); ctx.clip(sleeve);
  ctx.globalAlpha = 0.16; ctx.strokeStyle = '#9ac'; ctx.lineWidth = 0.6;
  for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.moveTo(56 + i * 3, 100); ctx.lineTo(70 + i * 3, 60); ctx.stroke(); }
  ctx.restore();
  paint(ctx, polyPath([[80, 80], [94, 76], [97, 92], [82, 95]]), SLEEVE_PATCH, { lw: 1.6, bounds: [80, 76, 17, 19] });
  stitches(ctx, [[81, 81], [93, 77], [96, 91], [83, 94], [81, 81]], '#e8d6b0', 0.9, [1.8, 1.4], false);
  // Cuff
  paint(ctx, P([[62, 78], [68, 68], [80, 62], [86, 66], [80, 72], [68, 82]]), CUFF, { lw: 2, bounds: [62, 62, 24, 20] });
  stitches(ctx, [[66, 76], [72, 68], [82, 64]], '#8a6a4a', 0.8, [1.4, 1.2]);
  // Palm / back of hand
  paint(ctx, P([[50, 58], [56, 48], [66, 46], [76, 54], [78, 64], [70, 72], [60, 72], [52, 68]]), SKIN, { lw: 2.2, bounds: [50, 46, 28, 26] });
  // Fingers curled around handle (stacked)
  const fingers = [
    [[52, 52], [46, 50], [42, 54], [44, 58], [52, 58]],
    [[52, 58], [45, 57], [42, 61], [45, 65], [53, 64]],
    [[53, 64], [47, 64], [45, 68], [48, 71], [56, 69]],
  ];
  for (const f of fingers) paint(ctx, P(f), SKIN, { lw: 1.8, bounds: [42, 50, 14, 22], shade: 0.35 });
  knuckleLines(ctx, [[[45, 53], [46, 56]], [[45, 60], [46, 63]]]);
  for (const [x, y] of [[43.5, 55], [43.5, 61.5], [46.5, 68]]) paint(ctx, ellipsePath(x, y, 1.6, 1.2), '#f0d2b8', { lw: 0.8, shade: 0 });
  // Front blade (upper) + pivot
  paint(ctx, polyPath([[46, 48], [24, 5], [29, 4], [52, 44]]), '#b8c0c8', { lw: 1.8, bounds: [24, 4, 28, 44], light: 0.4 });
  strokeLine(ctx, [[47, 45], [26, 6]], 'rgba(255,255,255,0.7)', 0.9);
  // Front handle loop (thumb through it)
  paint(ctx, P([[54, 42], [62, 34], [72, 36], [74, 44], [66, 50], [57, 49]]), '#a8342e', { lw: 2 });
  paint(ctx, P([[59, 41], [64, 37.5], [69, 39.5], [69, 44], [64, 46], [60, 45]]), SKIN_DARK, { lw: 1.4, shade: 0.2 });
  dot(ctx, 49.5, 45.5, 2.4, '#d8b050', true, 1.2);
  dot(ctx, 49.2, 45.2, 0.8, '#fff6d0', false);
  // Thumb over the loop
  paint(ctx, P([[66, 50], [64, 42], [68, 36], [74, 38], [76, 46], [74, 54]]), SKIN, { lw: 2, bounds: [64, 36, 12, 18] });
  paint(ctx, ellipsePath(69.5, 39.5, 2.6, 2), '#f0d2b8', { lw: 0.9, shade: 0 });
  // Tailor thimble on thumb? keep: bandage wrap (craft wear)
  paint(ctx, polyPath([[65, 45], [75, 44], [75.5, 47], [65.5, 48.5]]), '#e8e0cc', { lw: 1.1, shade: 0.2 });
}

/** Left hand + thread spool + needle; wrist enters from bottom-left. */
export function drawLeftHand(ctx) {
  // Thread trailing from spool to needle
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
  const thread = smoothPath([[48, 30], [60, 22], [70, 26], [74, 16], [82, 10]], false);
  ctx.stroke(thread);
  ctx.strokeStyle = '#c8302a'; ctx.lineWidth = 1.4; ctx.stroke(thread);
  ctx.restore();
  paint(ctx, polyPath([[78, 13], [92, 2], [93.5, 3.5], [80, 15.5]]), '#c8ccd2', { lw: 1.3, light: 0.4 });
  paint(ctx, ellipsePath(81, 12.5, 1.5, 0.9, -0.7), '#2a2420', { lw: 0.6, shade: 0 });
  // Sleeve
  const sleeve = P([[0, 64], [16, 64], [30, 70], [40, 84], [42, 100], [0, 100]]);
  paint(ctx, sleeve, SLEEVE, { lw: 2.4, bounds: [0, 64, 42, 36], shade: 0.5 });
  ctx.save(); ctx.clip(sleeve);
  ctx.globalAlpha = 0.16; ctx.strokeStyle = '#9ac'; ctx.lineWidth = 0.6;
  for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.moveTo(-4 + i * 3, 100); ctx.lineTo(-18 + i * 3, 60); ctx.stroke(); }
  ctx.restore();
  stitches(ctx, [[4, 90], [16, 80], [30, 84]], '#e8d6b0', 0.9, [1.8, 1.4]);
  // Cuff with a pincushion strapped to the wrist
  paint(ctx, P([[38, 78], [32, 68], [20, 62], [14, 66], [20, 72], [32, 82]]), CUFF, { lw: 2, bounds: [14, 62, 24, 20] });
  paint(ctx, ellipsePath(22, 74, 9, 6, 0.5), '#a8342e', { lw: 1.8 });
  for (const [x, y, c] of [[18, 70, '#e0b040'], [24, 69, '#3a6ac2'], [26, 75, '#efe2c4']]) { strokeLine(ctx, [[x, y], [x - 2, y - 6]], '#c8ccd2', 0.8); dot(ctx, x - 2, y - 6, 1.3, c, true, 0.5); }
  // Palm
  paint(ctx, P([[24, 60], [30, 50], [42, 46], [50, 52], [50, 62], [42, 70], [30, 70]]), SKIN, { lw: 2.2, bounds: [24, 46, 26, 24] });
  // Spool (held upright between thumb and fingers)
  paint(ctx, rectPath(38, 26, 22, 5, 1.5), '#9a6a3a', { lw: 1.8 });
  paint(ctx, rectPath(40, 31, 18, 20, 1), '#c8302a', { lw: 1.8, bounds: [40, 31, 18, 20] });
  ctx.save(); ctx.clip(rectPath(40, 31, 18, 20, 1));
  for (let i = 0; i < 10; i++) strokeLine(ctx, [[40, 32 + i * 2], [58, 33.5 + i * 2]], 'rgba(60,0,0,0.35)', 0.6);
  strokeLine(ctx, [[43, 31], [43, 51]], 'rgba(255,200,180,0.4)', 1.2);
  ctx.restore();
  paint(ctx, rectPath(38, 51, 22, 5, 1.5), '#9a6a3a', { lw: 1.8 });
  // Fingers wrapping the spool's far side
  const fingers = [
    [[50, 54], [58, 50], [62, 53], [60, 57], [52, 59]],
    [[50, 59], [58, 56], [62, 59], [59, 63], [51, 64]],
    [[48, 64], [55, 62], [58, 65], [55, 69], [47, 69]],
  ];
  for (const f of fingers) paint(ctx, P(f), SKIN, { lw: 1.8, bounds: [47, 50, 15, 19], shade: 0.35 });
  for (const [x, y] of [[59.5, 53.5], [59.5, 59], [55.5, 65.5]]) paint(ctx, ellipsePath(x, y, 1.5, 1.1), '#f0d2b8', { lw: 0.8, shade: 0 });
  // Thumb on the near side
  paint(ctx, P([[34, 56], [32, 46], [36, 38], [42, 40], [42, 50], [40, 58]]), SKIN, { lw: 2, bounds: [32, 38, 10, 20] });
  paint(ctx, ellipsePath(38.5, 41, 2.4, 1.8), '#f0d2b8', { lw: 0.9, shade: 0 });
  // Brass thimble on the thumb tip
  paint(ctx, P([[34, 44], [35, 37], [41, 36], [43, 42], [41, 45]]), '#c8a050', { lw: 1.4 });
  for (let i = 0; i < 6; i++) dot(ctx, 36 + (i % 3) * 2.2, 39 + Math.floor(i / 3) * 2.4, 0.5, '#5a4020', false);
}

/** Returns { left, right } canvases of the given pixel size. */
export function buildHands(px) {
  const out = {};
  for (const [side, fn] of [['left', drawLeftHand], ['right', drawRightHand]]) {
    const c = makeCanvas(px, px);
    const ctx = c.getContext('2d');
    ctx.scale(px / 100, px / 100);
    fn(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    grain(ctx, 0, 0, px, px, artRng('hands' + side), 0.08);
    out[side] = c;
  }
  return out;
}
