// Phase 04 Storage Halls roster art (Dark Whimsical Illustrated): five normals, the Toy Captain
// elite, the Grand Toy Keeper boss and four support toys. Same contract as enemies.js: 100x100
// units, feet ~y97, BASE layer shows the scars revealed when parts come off, one layer per part.
import { smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, artRng, INK, woodGrain } from './paint.js';

const P = (pts) => smoothPath(pts);
const button = (ctx, x, y, r, col) => { dot(ctx, x, y, r, col, true, 1.2); for (const [dx, dy] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) dot(ctx, x + dx * r, y + dy * r, r * 0.16, '#e8d8b8', false); };
const gear = (ctx, x, y, r, col, teeth = 10) => {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2; const rr = i % 2 ? r * 0.8 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  paint(ctx, polyPath(pts), col, { lw: 1.2, light: 0.4 });
  dot(ctx, x, y, r * 0.3, '#3a2a14', true, 0.8);
};

// ------------------------------------------------------------------ Button-Eyed Doll
export const doll = {
  base(ctx) {
    paint(ctx, rectPath(39, 76, 8, 20, 3), '#e8d8c0', { lw: 1.5 });
    paint(ctx, rectPath(53, 76, 8, 20, 3), '#e8d8c0', { lw: 1.5 });
    stitches(ctx, [[39, 90], [47, 90]], '#5a2a3a', 0.9, [1.3, 1]); stitches(ctx, [[53, 90], [61, 90]], '#5a2a3a', 0.9, [1.3, 1]);
    // spool peg on the back (revealed when the spool is gone)
    paint(ctx, rectPath(26, 46, 6, 10, 1.5), '#6a4426', { lw: 1.2 });
    const dress = P([[38, 44], [62, 44], [74, 82], [26, 82]]);
    paint(ctx, dress, '#5a2e4a', { bounds: [26, 44, 48, 38] });
    ctx.save(); ctx.clip(dress); ctx.fillStyle = '#7a3e5e'; ctx.fillRect(26, 64, 20, 20); ctx.fillStyle = '#3a5a5a'; ctx.fillRect(52, 70, 24, 14); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(dress);
    stitches(ctx, [[27, 64], [46, 64], [46, 82]], '#e8c8a0', 0.9, [1.6, 1.3], false);
    paint(ctx, P([[40, 48], [30, 60], [28, 68], [34, 66], [42, 56]]), '#e8d8c0', { lw: 1.5 });
    // right shoulder stump (arm removed)
    paint(ctx, ellipsePath(62, 50, 4.5, 4), '#d8c4a8', { lw: 1.3 });
    stitches(ctx, [[59, 48], [62, 52], [65, 49]], '#5a2a3a', 0.9, [1.2, 1]);
    for (let i = 0; i < 12; i++) strokeLine(ctx, [[34 + i * 2.8, 12], [30 + i * 3.4, 38 + (i % 4) * 3]], '#3a1a14', 2.6);
    paint(ctx, ellipsePath(50, 30, 15, 15), '#efe2d0', { bounds: [35, 15, 30, 30] });
    // empty eye sockets: X stitches where the buttons were
    for (const x of [43, 57]) { strokeLine(ctx, [[x - 2.6, 31.4], [x + 2.6, 36.6]], '#2a1010', 1.2); strokeLine(ctx, [[x + 2.6, 31.4], [x - 2.6, 36.6]], '#2a1010', 1.2); }
    stitches(ctx, [[43, 41], [47, 43], [50, 41], [53, 43], [57, 41]], '#7a1a20', 1.2, [1.2, 0.8], false);
    dot(ctx, 39, 39, 2.4, 'rgba(200,90,110,0.45)', false); dot(ctx, 61, 39, 2.4, 'rgba(200,90,110,0.45)', false);
    for (let i = 0; i < 9; i++) strokeLine(ctx, [[37 + i * 3.4, 13], [36 + i * 3.6, 20]], '#4a2018', 2.8);
  },
  spool(ctx) {
    paint(ctx, rectPath(18, 36, 16, 4, 1.5), '#9a6a3e', { lw: 1.3 });
    paint(ctx, rectPath(20, 40, 12, 14, 1), '#b8463a', { lw: 1.3 });
    for (let y = 42; y < 54; y += 2) strokeLine(ctx, [[20, y], [32, y + 0.6]], '#7a2020', 0.7);
    paint(ctx, rectPath(18, 54, 16, 4, 1.5), '#9a6a3e', { lw: 1.3 });
    strokeLine(ctx, [[32, 46], [44, 40], [60, 46]], '#b8463a', 0.9, true);
  },
  arm(ctx) {
    paint(ctx, P([[60, 48], [72, 54], [80, 62], [74, 66], [62, 56]]), '#e8d8c0', { lw: 1.5 });
    stitches(ctx, [[64, 52], [74, 60]], '#5a2a3a', 0.8, [1.2, 1]);
    paint(ctx, polyPath([[76, 62], [96, 14], [97.4, 14.6], [78.4, 63.4]]), '#c8ccd2', { lw: 1.3, light: 0.5 });
    paint(ctx, ellipsePath(95.6, 17, 1.2, 2.4, 0.4), '#1a1a1a', { lw: 0.6 });
    strokeLine(ctx, [[95, 18], [88, 30], [92, 44], [84, 52]], '#b8463a', 0.8, true);
  },
  eyes(ctx) { button(ctx, 43, 34, 5.2, '#2a3a4a'); button(ctx, 57, 34, 5.2, '#4a2a3a'); },
};

// ------------------------------------------------------------------ Block Caterpillar
const block = (ctx, x, y, w, h, col, letter, seed) => {
  const r = rectPath(x, y, w, h, 2.4);
  paint(ctx, r, col, { bounds: [x, y, w, h], light: 0.35 });
  ctx.save(); ctx.clip(r); woodGrain(ctx, x, y, w, h, artRng(seed), { lines: 3 }); ctx.restore();
  ctx.lineWidth = 1.8; ctx.strokeStyle = INK; ctx.stroke(r);
  paint(ctx, rectPath(x + 3, y + 3, w - 6, h - 6, 1.6), 'rgba(255,240,210,0.0)', { lw: 1, shade: 0, light: 0 });
  ctx.save(); ctx.font = `bold ${Math.round(h * 0.5)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f2e2b8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
  ctx.strokeText(letter, x + w / 2, y + h / 2 + 1); ctx.fillText(letter, x + w / 2, y + h / 2 + 1); ctx.restore();
};
export const caterpillar = {
  base(ctx) {
    for (const x of [18, 28, 44, 54, 68, 80]) paint(ctx, rectPath(x, 84, 4, 12, 1.5), '#6a4426', { lw: 1.1 });
    // stuffed fabric tube that threads the blocks together (always visible)
    const tube = P([[10, 74], [30, 66], [52, 62], [76, 56], [92, 60], [90, 70], [70, 76], [48, 80], [26, 84], [10, 82]]);
    paint(ctx, tube, '#6a7a4a', { bounds: [10, 56, 82, 28] });
    stitches(ctx, [[14, 78], [34, 72], [56, 70], [80, 64]], '#e8d8a8', 0.9, [1.6, 1.3], false);
    // raw cord ends where segments come off
    for (const [x, y] of [[22, 72], [48, 66], [76, 60]]) { strokeLine(ctx, [[x, y], [x + 3, y - 5], [x + 1, y - 9]], '#d8c8a0', 1.1, true); dot(ctx, x, y, 1.6, '#3a2a14', false); }
    // tiny face on the tube front (head removed)
    dot(ctx, 86, 62, 1.4, INK, false);
  },
  rear(ctx) { block(ctx, 8, 56, 26, 26, '#b8463a', 'C', 'cat_c'); paint(ctx, P([[8, 64], [2, 58], [4, 70]]), '#6a7a4a', { lw: 1.2 }); },
  middle(ctx) { block(ctx, 32, 46, 28, 32, '#3f6e8a', 'B', 'cat_b'); },
  head(ctx) {
    block(ctx, 58, 36, 30, 30, '#d7a73a', 'A', 'cat_a');
    strokeLine(ctx, [[66, 37], [62, 24], [58, 20]], INK, 1.3, true); dot(ctx, 58, 20, 2.2, '#b8463a', true, 0.8);
    strokeLine(ctx, [[80, 37], [84, 24], [88, 20]], INK, 1.3, true); dot(ctx, 88, 20, 2.2, '#b8463a', true, 0.8);
    dot(ctx, 67, 46, 2.6, '#f2eee4', true, 0.8); dot(ctx, 67.5, 46.4, 1.2, INK, false);
    dot(ctx, 80, 46, 2.6, '#f2eee4', true, 0.8); dot(ctx, 80.5, 46.4, 1.2, INK, false);
    strokeLine(ctx, [[68, 58], [74, 55], [80, 58]], INK, 1.2, true);
  },
};

// ------------------------------------------------------------------ Wind-up Duck
export const duck = {
  base(ctx) {
    for (const x of [42, 58]) paint(ctx, rectPath(x, 78, 4, 12, 1.4), '#9a8a6a', { lw: 1.1 }); // bare leg rods
    const body = P([[22, 56], [36, 44], [62, 46], [78, 58], [74, 76], [50, 82], [28, 76]]);
    paint(ctx, body, '#e0b040', { bounds: [22, 44, 56, 38], light: 0.45 });
    ctx.save(); ctx.clip(body); ctx.fillStyle = 'rgba(180,70,40,0.35)'; ctx.fillRect(22, 70, 60, 14); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(body);
    for (const [x, y] of [[32, 54], [44, 49], [58, 50], [70, 58], [38, 74], [60, 76]]) dot(ctx, x, y, 1.1, '#8a6a20', true, 0.5);
    paint(ctx, P([[38, 58], [56, 56], [64, 66], [48, 70], [36, 66]]), '#c89030', { lw: 1.5 }); // wing
    strokeLine(ctx, [[42, 62], [58, 62]], '#7a5a18', 0.9);
    // key socket on the back (key removed)
    paint(ctx, ellipsePath(24, 54, 3.4, 3.4), '#3a2a14', { lw: 1.1 });
    const head = ellipsePath(70, 36, 12, 12);
    paint(ctx, head, '#e8bc48', { bounds: [58, 24, 24, 24], light: 0.45 });
    dot(ctx, 73, 32, 2.8, '#f2eee4', true, 0.8); dot(ctx, 73.6, 32.4, 1.4, INK, false);
    strokeLine(ctx, [[66, 26], [72, 25]], INK, 1.2);
    paint(ctx, rectPath(62, 44, 14, 4, 1.5), '#a83a2a', { lw: 1.1 }); // scarf
    dot(ctx, 80, 37, 1.2, '#2a160a', false); // beak hole
  },
  key(ctx) {
    paint(ctx, rectPath(10, 52, 14, 3.4, 1), '#c8a050', { lw: 1.2, light: 0.5 });
    for (const dy of [-1, 1]) paint(ctx, P([[10, 53.7], [4, 53.7 + dy * 12], [0, 53.7 + dy * 8], [6, 53.7 + dy * 2]]), '#d8b060', { lw: 1.3, light: 0.5 });
    dot(ctx, 4.6, 41.6, 1.6, '#7a5a20', false); dot(ctx, 4.6, 65.8, 1.6, '#7a5a20', false);
  },
  beak(ctx) {
    paint(ctx, P([[78, 34], [94, 36], [96, 40], [78, 42]]), '#e07a28', { lw: 1.4, light: 0.4 });
    strokeLine(ctx, [[79, 38.4], [95, 38.6]], '#8a3a10', 0.9);
  },
  feet(ctx) {
    for (const x of [40, 58]) {
      paint(ctx, rectPath(x, 76, 6, 10, 1.5), '#8a8a90', { lw: 1.2, light: 0.4 });
      paint(ctx, P([[x - 6, 92], [x + 12, 90], [x + 14, 96], [x - 6, 97]]), '#e07a28', { lw: 1.3 });
      gear(ctx, x + 3, 86, 4, '#c8a050', 8);
    }
  },
};

// ------------------------------------------------------------------ Plush Bear
export const bear = {
  base(ctx) {
    for (const x of [30, 58]) paint(ctx, ellipsePath(x + 6, 90, 12, 8), '#7a4a2a', { lw: 1.6 });
    const body = P([[50, 40], [72, 48], [80, 70], [72, 88], [50, 92], [28, 88], [20, 70], [28, 48]]);
    paint(ctx, body, '#8a5a34', { bounds: [20, 40, 60, 52] });
    // torn chest: stuffing bursting out (revealed when the chest panel is removed)
    paint(ctx, P([[36, 56], [62, 54], [64, 78], [38, 80]]), '#4a2a18', { lw: 1.4, shade: 0, light: 0 });
    for (const [x, y, r] of [[42, 62, 4], [52, 60, 5], [58, 70, 4], [44, 72, 5], [52, 76, 3]]) paint(ctx, ellipsePath(x, y, r, r * 0.85), '#f2eee4', { lw: 0.8, shade: 0.15 });
    paint(ctx, P([[28, 50], [14, 62], [12, 74], [20, 74], [32, 60]]), '#8a5a34', { lw: 1.6 }); // left arm
    stitches(ctx, [[18, 62], [26, 56]], '#3a1a0a', 0.9, [1.3, 1]);
    paint(ctx, ellipsePath(72, 52, 5, 4.4), '#6a3a1e', { lw: 1.3 }); // right shoulder stump
    stitches(ctx, [[68, 50], [72, 55], [76, 51]], '#f2eee4', 0.9, [1.2, 1]);
    for (const x of [34, 66]) { paint(ctx, ellipsePath(x, 16, 7, 7), '#8a5a34', { lw: 1.6 }); paint(ctx, ellipsePath(x, 16, 3.4, 3.4), '#d8a888', { lw: 1, shade: 0.1 }); }
    paint(ctx, ellipsePath(50, 30, 18, 16), '#9a6a3e', { bounds: [32, 14, 36, 32] });
    paint(ctx, ellipsePath(50, 36, 8, 6), '#d8b896', { lw: 1.3 });
    dot(ctx, 50, 33, 2.2, INK, true, 0.6);
    strokeLine(ctx, [[50, 35], [50, 38], [46, 40]], INK, 1, true); strokeLine(ctx, [[50, 38], [54, 40]], INK, 1, true);
    button(ctx, 43, 27, 2.6, '#1a1a1a'); button(ctx, 57, 27, 2.6, '#1a1a1a');
    strokeLine(ctx, [[38, 20], [44, 22]], '#3a1a0a', 1.2);
    stitches(ctx, [[56, 18], [60, 24], [64, 22]], '#f2eee4', 0.9, [1.2, 1]); // scar
  },
  chest(ctx) {
    const panel = P([[36, 54], [64, 52], [66, 80], [36, 82]]);
    paint(ctx, panel, '#c8a07a', { bounds: [36, 52, 30, 30], light: 0.35 });
    stitches(ctx, [[37, 55], [63, 53], [65, 79], [37, 81], [37, 55]], '#5a2a14', 1, [1.6, 1.3], false);
    strokeLine(ctx, [[40, 70], [60, 68]], 'rgba(120,70,40,0.6)', 1);
  },
  arm(ctx) {
    paint(ctx, P([[70, 50], [84, 40], [94, 28], [98, 34], [90, 50], [76, 62]]), '#8a5a34', { lw: 1.6 });
    paint(ctx, ellipsePath(95, 30, 4.6, 4), '#d8a888', { lw: 1.1 });
    for (const a of [-0.6, 0, 0.6]) strokeLine(ctx, [[95 + Math.sin(a) * 3, 26], [95 + Math.sin(a) * 6, 20]], '#efe2c4', 1.4);
    stitches(ctx, [[76, 52], [88, 40]], '#3a1a0a', 0.9, [1.3, 1]);
  },
  heart(ctx) {
    paint(ctx, P([[46, 50], [42, 46], [44, 42], [47, 43], [48, 46], [49, 43], [52, 42], [54, 46], [50, 50], [48, 54]]), '#b8262a', { lw: 1.3, light: 0.4 });
    stitches(ctx, [[44, 46], [48, 52], [52, 46]], '#efe2c4', 0.8, [1, 0.8]);
  },
};

// ------------------------------------------------------------------ Toy Box Mimic
export const mimic = {
  base(ctx) {
    for (const x of [22, 70]) paint(ctx, P([[x, 88], [x + 8, 88], [x + 6, 97], [x + 2, 97]]), '#6a4426', { lw: 1.3 });
    const box = rectPath(16, 40, 68, 50, 3);
    paint(ctx, box, '#7a3e2a', { bounds: [16, 40, 68, 50] });
    ctx.save(); ctx.clip(box); woodGrain(ctx, 16, 40, 68, 50, artRng('mimicbox'), { lines: 5 });
    ctx.fillStyle = 'rgba(40,60,110,0.55)'; ctx.fillRect(16, 76, 68, 14); ctx.restore();
    ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke(box);
    for (const [x, y] of [[24, 82], [36, 84], [64, 82], [76, 84]]) paint(ctx, polyPath([[x, y - 3], [x + 1, y - 1], [x + 3, y - 1], [x + 1.4, y + 0.6], [x + 2, y + 3], [x, y + 1.6], [x - 2, y + 3], [x - 1.4, y + 0.6], [x - 3, y - 1], [x - 1, y - 1]]), '#e0c050', { lw: 0.6 });
    // dark maw with eyes and teeth
    paint(ctx, rectPath(20, 40, 60, 14, 2), '#1a0a08', { lw: 1.4, shade: 0, light: 0 });
    for (let i = 0; i < 9; i++) paint(ctx, polyPath([[22 + i * 6.4, 40], [25.2 + i * 6.4, 46], [28.4 + i * 6.4, 40]]), '#efe2c4', { lw: 0.6, shade: 0.1 });
    dot(ctx, 38, 48, 2.2, '#ffcc40', false); dot(ctx, 62, 48, 2.2, '#ffcc40', false);
    // bent hinge pins where the lid was
    for (const x of [26, 74]) paint(ctx, rectPath(x - 2, 36, 4, 6, 1), '#8a8a90', { lw: 1 });
    // empty lock plate
    paint(ctx, rectPath(45, 62, 10, 8, 1.5), '#5a4020', { lw: 1.1 });
  },
  lid(ctx) {
    const lid = polyPath([[14, 40], [86, 40], [80, 16], [20, 14]]);
    paint(ctx, lid, '#8a4a30', { bounds: [14, 14, 72, 26], light: 0.4 });
    ctx.save(); ctx.clip(lid); woodGrain(ctx, 14, 14, 72, 26, artRng('mimiclid'), { lines: 3 }); ctx.restore();
    ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke(lid);
    strokeLine(ctx, [[17, 30], [83, 30]], '#c8a050', 2.2);
    for (const x of [26, 50, 74]) dot(ctx, x, 30, 1.4, '#e0c050', true, 0.6);
  },
  tongue(ctx) {
    for (let i = 0; i < 6; i++) paint(ctx, ellipsePath(54 + i * 5, 50 - Math.sin(i) * 3, 3.2, 5), 'rgba(200,204,210,1)', { lw: 1, light: 0.5 });
    paint(ctx, P([[84, 44], [96, 40], [98, 48], [86, 52]]), '#c8384a', { lw: 1.3 });
    strokeLine(ctx, [[88, 46], [96, 44]], '#7a1a20', 0.8);
  },
  lock(ctx) {
    paint(ctx, P([[44, 66], [44, 60], [50, 56], [56, 60], [56, 66]]), 'rgba(0,0,0,0)', { lw: 2.4, shade: 0, light: 0 });
    paint(ctx, rectPath(42, 64, 16, 14, 2), '#c8a050', { lw: 1.5, light: 0.55 });
    paint(ctx, P([[49, 68], [51, 68], [52, 73], [48, 73]]), '#3a2a14', { lw: 0.8 });
  },
};

// ------------------------------------------------------------------ Toy Captain (elite)
export const captain = {
  base(ctx) {
    paint(ctx, rectPath(38, 70, 10, 24, 2), '#efe8dc', { lw: 1.5 });
    paint(ctx, rectPath(52, 70, 10, 24, 2), '#efe8dc', { lw: 1.5 });
    for (const x of [36, 50]) paint(ctx, rectPath(x, 90, 14, 7, 2), '#1a1a1a', { lw: 1.3, light: 0.3 });
    const coat = P([[34, 36], [66, 36], [72, 74], [28, 74]]);
    paint(ctx, coat, '#2a4a8a', { bounds: [28, 36, 44, 38] });
    ctx.save(); ctx.clip(coat); ctx.fillStyle = '#efe8dc'; ctx.beginPath(); ctx.moveTo(30, 36); ctx.lineTo(72, 74); ctx.lineTo(66, 74); ctx.lineTo(28, 40); ctx.fill(); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(coat);
    for (const y of [44, 52, 60, 68]) dot(ctx, 44, y, 1.3, '#e0c050', true, 0.5);
    for (const x of [32, 68]) paint(ctx, rectPath(x - 6, 34, 12, 5, 2), '#e0c050', { lw: 1.2, light: 0.5 }); // epaulettes
    paint(ctx, P([[30, 40], [22, 56], [24, 62], [30, 60], [36, 46]]), '#2a4a8a', { lw: 1.5 }); // left arm
    // badge pin holes / drum strap ring / sword hilt socket
    dot(ctx, 57, 46, 1.4, '#2a160a', false); paint(ctx, ellipsePath(30, 62, 2.4, 2.4), '#8a8a90', { lw: 0.9 }); paint(ctx, ellipsePath(70, 44, 3, 3), '#1a2a5a', { lw: 1 });
    paint(ctx, ellipsePath(50, 24, 11, 11), '#f0d8bc', { bounds: [39, 13, 22, 22] });
    dot(ctx, 45, 23, 1.6, INK, false); dot(ctx, 55, 23, 1.6, INK, false);
    paint(ctx, P([[42, 29], [50, 27], [58, 29], [54, 31], [50, 30], [46, 31]]), '#3a1a0a', { lw: 0.9 }); // mustache
    dot(ctx, 43, 28, 2.2, 'rgba(210,90,80,0.5)', false); dot(ctx, 57, 28, 2.2, 'rgba(210,90,80,0.5)', false);
    paint(ctx, P([[30, 16], [50, 4], [70, 16], [50, 13]]), '#1a1a2a', { lw: 1.6 }); // bicorne
    paint(ctx, ellipsePath(50, 9, 2.6, 2.6), '#c83a2a', { lw: 0.8 });
  },
  drum(ctx) {
    paint(ctx, rectPath(14, 60, 24, 20, 3), '#c83a2a', { lw: 1.6 });
    ctx.save(); ctx.clip(rectPath(14, 60, 24, 20, 3)); for (let i = 0; i < 5; i++) strokeLine(ctx, [[14 + i * 6, 62], [20 + i * 6, 78]], '#efe8dc', 1.6); ctx.restore();
    paint(ctx, ellipsePath(26, 60, 12, 3), '#efe8dc', { lw: 1.3 }); paint(ctx, ellipsePath(26, 80, 12, 3), '#e0c050', { lw: 1.3 });
    strokeLine(ctx, [[30, 62], [36, 50]], '#3a2a14', 1.2); strokeLine(ctx, [[22, 59], [16, 50]], '#3a2a14', 1.2);
  },
  sword(ctx) {
    paint(ctx, P([[66, 38], [74, 44], [76, 50], [70, 52], [64, 44]]), '#2a4a8a', { lw: 1.5 });
    paint(ctx, ellipsePath(72, 48, 3.4, 3.2), '#f0d8bc', { lw: 1 });
    paint(ctx, polyPath([[72, 46], [92, 2], [95, 3], [75, 48]]), '#d8dce4', { lw: 1.3, light: 0.6 });
    paint(ctx, P([[68, 46], [76, 44], [77, 48], [69, 50]]), '#e0c050', { lw: 1.1 });
  },
  badge(ctx) {
    const st = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2; const r = i % 2 ? 3 : 6.4; st.push([57 + Math.cos(a) * r, 47 + Math.sin(a) * r]); }
    paint(ctx, polyPath(st), '#e0c050', { lw: 1.2, light: 0.6 });
    paint(ctx, rectPath(55, 38, 4, 4, 0.6), '#c83a2a', { lw: 0.8 });
  },
};

// ------------------------------------------------------------------ supports (no parts)
export function tinRecruit(ctx) {
  for (const x of [42, 52]) paint(ctx, rectPath(x, 70, 7, 22, 2), '#efe8dc', { lw: 1.4 });
  paint(ctx, rectPath(38, 42, 24, 30, 4), '#4a6a3a', { lw: 1.8 });
  for (const y of [48, 56, 64]) dot(ctx, 50, y, 1.1, '#e0c050', true, 0.5);
  paint(ctx, ellipsePath(50, 32, 9, 9), '#f0d8bc', { bounds: [41, 23, 18, 18] });
  dot(ctx, 46, 31, 1.4, INK, false); dot(ctx, 54, 31, 1.4, INK, false);
  paint(ctx, rectPath(41, 14, 18, 12, 2), '#1a1a2a', { lw: 1.4 });
  paint(ctx, polyPath([[62, 70], [72, 6], [74, 6.4], [65, 71]]), '#7a5030', { lw: 1.2 });
  paint(ctx, polyPath([[71, 8], [73, -2], [75, 8]]), '#c8ccd2', { lw: 1 });
  for (const x of [41, 51]) paint(ctx, rectPath(x, 90, 10, 6, 1.5), '#1a1a1a', { lw: 1.1 });
}
export function lostTinling(ctx) {
  paint(ctx, ellipsePath(50, 62, 18, 16), '#9aa4ae', { lw: 1.8, light: 0.45 });
  for (const [x, y] of [[38, 56], [62, 56], [44, 72], [56, 72]]) dot(ctx, x, y, 1.1, '#5a6470', true, 0.6);
  gear(ctx, 50, 62, 7, '#c8a050', 8);
  for (const [a, b] of [[34, 70], [66, 70]]) strokeLine(ctx, [[a, b], [a + (a < 50 ? -8 : 8), 92]], '#5a6470', 2.2);
  paint(ctx, ellipsePath(50, 40, 10, 9), '#b8c0c8', { lw: 1.6, light: 0.5 });
  dot(ctx, 46, 40, 2.2, '#ffcc40', false); dot(ctx, 54, 40, 2.2, '#ffcc40', false);
  paint(ctx, polyPath([[66, 56], [84, 40], [88, 44], [70, 60]]), '#8a8a90', { lw: 1.2 });
  paint(ctx, P([[84, 36], [92, 38], [90, 46], [86, 42]]), '#8a8a90', { lw: 1.1 });
}
export function lostBlockling(ctx) {
  const b = (x, y, w, h, c, l) => { paint(ctx, rectPath(x, y, w, h, 2), c, { lw: 1.6, light: 0.35 }); ctx.save(); ctx.font = `bold ${Math.round(h * 0.55)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f2e2b8'; ctx.fillText(l, x + w / 2, y + h / 2 + 1); ctx.restore(); };
  b(30, 70, 22, 24, '#3f6e8a', 'K'); b(50, 72, 22, 22, '#b8463a', 'E'); b(38, 46, 26, 26, '#d7a73a', 'P');
  dot(ctx, 46, 56, 2, INK, false); dot(ctx, 56, 56, 2, INK, false);
  strokeLine(ctx, [[46, 64], [51, 62], [56, 64]], INK, 1.2, true);
}
export function lostPlush(ctx) {
  paint(ctx, P([[50, 40], [68, 50], [72, 74], [62, 92], [38, 92], [28, 74], [32, 50]]), '#c8a0b8', { lw: 1.8 });
  for (const x of [38, 62]) paint(ctx, P([[x - 4, 44], [x - 2, 20], [x + 3, 18], [x + 4, 44]]), '#c8a0b8', { lw: 1.5 });
  button(ctx, 43, 56, 3, '#2a2a3a'); strokeLine(ctx, [[55, 53], [60, 59]], '#2a1010', 1.2); strokeLine(ctx, [[60, 53], [55, 59]], '#2a1010', 1.2);
  stitches(ctx, [[42, 68], [50, 66], [58, 68]], '#5a2a3a', 1, [1.3, 1]);
  paint(ctx, P([[30, 70], [22, 78], [26, 84], [34, 78]]), '#a87a98', { lw: 1.2 });
  stitches(ctx, [[48, 76], [52, 86]], '#efe2c4', 0.9, [1.4, 1]);
}

// ------------------------------------------------------------------ Grand Toy Keeper (boss)
export const keeper = {
  base(ctx) {
    for (const x of [26, 64]) paint(ctx, P([[x, 84], [x + 10, 84], [x + 8, 97], [x + 2, 97]]), '#4a2a18', { lw: 1.6 });
    const cab = P([[22, 34], [78, 34], [84, 60], [80, 88], [20, 88], [16, 60]]);
    paint(ctx, cab, '#4a2a3a', { bounds: [16, 34, 68, 54] });
    ctx.save(); ctx.clip(cab); woodGrain(ctx, 16, 34, 68, 54, artRng('keepercab'), { vertical: true, lines: 6 });
    ctx.fillStyle = 'rgba(110,30,50,0.5)'; ctx.fillRect(16, 34, 68, 54); ctx.restore();
    ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke(cab);
    for (const [x, y] of [[24, 40], [76, 40], [22, 82], [78, 82]]) dot(ctx, x, y, 1.6, '#c8a050', true, 0.7);
    // ragged left arm (not a part)
    paint(ctx, P([[22, 40], [8, 56], [6, 72], [14, 70], [24, 54]]), '#5a3a2a', { lw: 1.6 });
    stitches(ctx, [[10, 60], [18, 48]], '#d8c8a0', 0.9, [1.4, 1]);
    // cavities revealed by removed parts: drawer slot, core socket, claw mount
    paint(ctx, rectPath(32, 66, 34, 14, 1.5), '#140808', { lw: 1.4, shade: 0, light: 0 });
    paint(ctx, ellipsePath(50, 50, 8, 8), '#140808', { lw: 1.4, shade: 0, light: 0 });
    paint(ctx, ellipsePath(80, 44, 5, 5), '#2a1a14', { lw: 1.2 });
    // porcelain mask head with a toy crown
    paint(ctx, ellipsePath(50, 20, 13, 14), '#efe6da', { bounds: [37, 6, 26, 28], light: 0.5 });
    dot(ctx, 45, 19, 2.6, '#1a1010', false); dot(ctx, 55, 19, 2.6, '#1a1010', false);
    strokeLine(ctx, [[44, 27], [50, 29], [56, 27]], '#5a2a2a', 1.1, true);
    strokeLine(ctx, [[56, 10], [58, 16], [55, 22]], '#8a7a6a', 0.7); // hairline crack
    paint(ctx, polyPath([[38, 8], [42, 0], [46, 6], [50, -1], [54, 6], [58, 0], [62, 8]]), '#c8a050', { lw: 1.2, light: 0.6 });
  },
  drawer(ctx) {
    paint(ctx, rectPath(30, 64, 38, 18, 2), '#7a4a2a', { lw: 1.6, light: 0.35 });
    ctx.save(); ctx.clip(rectPath(30, 64, 38, 18, 2)); woodGrain(ctx, 30, 64, 38, 18, artRng('kdrawer'), { lines: 3 }); ctx.restore();
    paint(ctx, rectPath(44, 71, 10, 3, 1), '#c8a050', { lw: 1, light: 0.6 });
    // trinkets peeking out of the drawer
    for (const [x, c] of [[36, '#b8463a'], [60, '#3f6e8a']]) paint(ctx, ellipsePath(x, 63, 3, 2.4), c, { lw: 0.8 });
    dot(ctx, 48, 62, 1.6, '#e0c050', true, 0.6);
  },
  claw(ctx) {
    paint(ctx, polyPath([[76, 40], [92, 34], [94, 40], [80, 48]]), '#6a6a72', { lw: 1.5, light: 0.45 });
    paint(ctx, polyPath([[90, 36], [96, 54], [92, 56], [86, 42]]), '#6a6a72', { lw: 1.4, light: 0.45 });
    gear(ctx, 92, 37, 4, '#c8a050', 8);
    for (const dx of [-6, 0, 6]) paint(ctx, P([[92 + dx * 0.5, 55], [88 + dx, 64], [90 + dx, 70], [94 + dx * 0.8, 62]]), '#b8bcc4', { lw: 1.2, light: 0.6 });
  },
  bell(ctx) {
    paint(ctx, rectPath(32, 30, 36, 6, 3), '#8a2a3a', { lw: 1.4 });
    for (const x of [36, 44, 56, 64]) dot(ctx, x, 33, 1, '#e0c050', true, 0.4);
    paint(ctx, P([[46, 36], [54, 36], [57, 45], [43, 45]]), '#e0b040', { lw: 1.4, light: 0.6 });
    dot(ctx, 50, 46, 1.6, '#7a5a18', true, 0.6);
  },
  core(ctx) {
    paint(ctx, ellipsePath(50, 50, 9, 9), '#3a2a20', { lw: 1.6 });
    gear(ctx, 50, 50, 7.6, '#d8a040', 12);
    dot(ctx, 50, 50, 3, '#ff8a3a', false);
    dot(ctx, 50, 50, 1.4, '#fff2c0', false);
  },
  // Phase 2 overlay (not a part): glowing seams and burning eyes
  phase2(ctx) {
    for (const pts of [[[30, 40], [36, 48], [32, 58]], [[70, 38], [64, 50], [70, 60]], [[44, 84], [50, 76], [56, 86]]]) strokeLine(ctx, pts, '#ff5a2a', 1.6, true);
    dot(ctx, 45, 19, 2, '#ff3a1a', false); dot(ctx, 55, 19, 2, '#ff3a1a', false);
    strokeLine(ctx, [[47, 8], [50, 14], [48, 20]], '#ff7a3a', 0.9, true);
  },
};
