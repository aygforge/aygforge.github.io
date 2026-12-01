// Original card illustrations. Each art is composed from shared tailoring motifs on a
// type-coloured vignette (art window 100x70 units). No text is baked in.
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK } from './paint.js';

const P = (pts) => smoothPath(pts);
const BG = {
  attack: ['#5a2a1e', '#2a120c', 'rgba(255,140,80,0.35)'],
  skill: ['#21403e', '#0e1e1e', 'rgba(140,220,200,0.28)'],
  power: ['#3e2650', '#1a0f24', 'rgba(220,170,255,0.3)'],
  status: ['#3a3a36', '#1a1a18', 'rgba(220,220,200,0.2)'],
  curse: ['#233020', '#0d140c', 'rgba(160,220,120,0.22)'],
};

function backdrop(ctx, type) {
  const [a, b, glow] = BG[type];
  const g = ctx.createRadialGradient(50, 34, 4, 50, 40, 70);
  g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 100, 70);
  const l = ctx.createRadialGradient(50, 30, 0, 50, 30, 40);
  l.addColorStop(0, glow); l.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = l; ctx.fillRect(0, 0, 100, 70);
  // faint fabric weave
  ctx.globalAlpha = 0.07; ctx.fillStyle = '#fff';
  for (let y = 0; y < 70; y += 3) ctx.fillRect(0, y, 100, 0.6);
  for (let x = 0; x < 100; x += 3) ctx.fillRect(x, 0, 0.6, 70);
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- motifs
function scissors(ctx, x, y, s, rot, open = 0.35, handle = '#a8342e') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  for (const side of [-1, 1]) {
    ctx.save(); ctx.rotate(side * open);
    paint(ctx, polyPath([[-1.6, 0], [0, -30], [2.2, -30], [2, 0]]), '#c0c6ce', { lw: 1.5, light: 0.45, bounds: [-2, -30, 4, 30] });
    strokeLine(ctx, [[0.3, -2], [1, -28]], 'rgba(255,255,255,0.7)', 0.7);
    paint(ctx, ellipsePath(side * 3, 9, 4.6, 6.4), handle, { lw: 1.6, bounds: [-8, 2, 16, 14] });
    paint(ctx, ellipsePath(side * 3, 9, 2.2, 3.6), 'rgba(0,0,0,0.55)', { lw: 1, shade: 0, light: 0 });
    ctx.restore();
  }
  dot(ctx, 0, 0, 1.8, '#d8b050', true, 0.8);
  ctx.restore();
}
function needle(ctx, x1, y1, x2, y2, thread = '#c8302a', trail = null) {
  if (trail) {
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    const p = smoothPath([[x2, y2], ...trail], false); ctx.stroke(p);
    ctx.strokeStyle = thread; ctx.lineWidth = 1.3; ctx.stroke(p); ctx.restore();
  }
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * 1.1, ny = Math.cos(a) * 1.1;
  paint(ctx, polyPath([[x1, y1], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny]]), '#d0d4da', { lw: 1.2, light: 0.4 });
  dot(ctx, x2 - Math.cos(a) * 2, y2 - Math.sin(a) * 2, 0.7, '#222', false);
}
function spool(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  paint(ctx, rectPath(-9, -12, 18, 4, 1), '#9a6a3a', { lw: 1.4 });
  paint(ctx, rectPath(-7, -8, 14, 16, 1), color, { lw: 1.4, bounds: [-7, -8, 14, 16] });
  for (let i = 0; i < 6; i++) strokeLine(ctx, [[-7, -6 + i * 2.6], [7, -5 + i * 2.6]], 'rgba(0,0,0,0.3)', 0.5);
  paint(ctx, rectPath(-9, 8, 18, 4, 1), '#9a6a3a', { lw: 1.4 });
  ctx.restore();
}
function patch(ctx, x, y, w, h, color, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  paint(ctx, rectPath(-w / 2, -h / 2, w, h, 1.5), color, { lw: 1.8, bounds: [-w / 2, -h / 2, w, h] });
  stitches(ctx, [[-w / 2 + 2, -h / 2 + 2], [w / 2 - 2, -h / 2 + 2], [w / 2 - 2, h / 2 - 2], [-w / 2 + 2, h / 2 - 2], [-w / 2 + 2, -h / 2 + 2]], '#efe2c4', 1, [2, 1.6], false);
  ctx.restore();
}
function doll(ctx, x, y, s, mood = 'brave') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  paint(ctx, P([[-6, -4], [6, -4], [11, 14], [-11, 14]]), '#3f6e8a', { lw: 1.4, bounds: [-11, -4, 22, 18] });
  paint(ctx, rectPath(-6, 13, 4, 8, 2), '#efe2c4', { lw: 1.2 }); paint(ctx, rectPath(2, 13, 4, 8, 2), '#efe2c4', { lw: 1.2 });
  for (let i = 0; i < 6; i++) strokeLine(ctx, [[-7 + i * 2.8, -18], [-8 + i * 3.2, -6]], '#2f9a88', 2.4);
  paint(ctx, ellipsePath(0, -12, 7, 7), '#f0dcc0', { lw: 1.4 });
  dot(ctx, -2.6, -12, 1.4, '#2a2a3a', false); dot(ctx, 2.6, -12, 1.4, '#2a2a3a', false);
  stitches(ctx, mood === 'hurt' ? [[-2.5, -8], [2.5, -8]] : [[-2.5, -8.5], [0, -7.5], [2.5, -8.5]], '#7a2020', 0.8, [1, 0.7]);
  ctx.restore();
}
function slash(ctx, pts, color = 'rgba(255,236,200,0.9)', w = 3) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,170,90,0.35)'; ctx.lineWidth = w * 3; ctx.stroke(smoothPath(pts, false));
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(smoothPath(pts, false));
  ctx.restore();
}
function sparkle(ctx, x, y, r, color = '#ffe7a8') {
  paint(ctx, polyPath(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; const rr = i % 2 ? r * 0.35 : r; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; })), color, { lw: 0.8, shade: 0 });
}
function bolt(ctx, x, y, w, h, color) {
  paint(ctx, rectPath(x, y, w, h, 2), color, { lw: 1.6, bounds: [x, y, w, h] });
  paint(ctx, ellipsePath(x + w, y + h / 2, 3, h / 2), '#e8dcc8', { lw: 1.3 });
  for (let i = 1; i < 4; i++) strokeLine(ctx, [[x + 2, y + (h * i) / 4], [x + w - 2, y + (h * i) / 4]], 'rgba(0,0,0,0.2)', 0.6);
}

// ---------------------------------------------------------------- arts
const ARTS = {
  card_tl_snip: (c) => { slash(c, [[20, 58], [52, 34], [84, 12]]); scissors(c, 46, 40, 1.05, 0.75, 0.32); },
  card_tl_patch: (c) => { patch(c, 50, 36, 44, 34, '#7a5a3a', -0.08); patch(c, 54, 34, 26, 20, '#4a6a8a', 0.12); },
  card_tl_running_stitch: (c) => { stitches(c, [[8, 54], [28, 40], [50, 46], [70, 30]], '#efe2c4', 2.2, [4, 3]); needle(c, 92, 14, 72, 28, '#c8302a', [[60, 34], [52, 44]]); spool(c, 22, 30, 0.9, '#c8302a'); },
  card_tl_stitch_doll: (c) => { doll(c, 50, 38, 1.55); needle(c, 82, 10, 66, 40); sparkle(c, 24, 18, 5); sparkle(c, 78, 52, 3.5); },
  card_tl_hemline_slash: (c) => { slash(c, [[6, 20], [50, 46], [96, 26]], 'rgba(255,236,200,0.95)', 4); scissors(c, 70, 30, 0.95, 1.25, 0.5); patch(c, 22, 56, 26, 10, '#8a3a4a', 0.1); },
  card_tl_basting: (c) => { patch(c, 40, 40, 40, 30, '#5a7a5a', -0.1); stitches(c, [[14, 20], [30, 28], [46, 18], [64, 26], [82, 16]], '#e8c84a', 2, [5, 4]); spool(c, 78, 46, 1, '#e8c84a'); },
  card_tl_lockstitch: (c) => { patch(c, 50, 36, 50, 40, '#6a4a2a'); for (let i = 0; i < 4; i++) { const x = 34 + i * 11; strokeLine(c, [[x - 4, 26], [x + 4, 46]], '#efe2c4', 2); strokeLine(c, [[x + 4, 26], [x - 4, 46]], '#efe2c4', 2); } },
  card_tl_snip_snip: (c) => { slash(c, [[10, 50], [40, 20]]); slash(c, [[40, 58], [70, 22]]); slash(c, [[68, 60], [94, 30]]); scissors(c, 28, 44, 0.65, 0.6, 0.4); scissors(c, 74, 40, 0.65, -0.5, 0.4); },
  card_tl_whipstitch: (c) => { const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push([10 + t * 80, 36 + Math.sin(t * Math.PI * 6) * 14]); } strokeLine(c, pts, INK, 3.4, true); strokeLine(c, pts, '#c8302a', 1.8, true); needle(c, 96, 22, 82, 30); },
  card_tl_threading: (c) => { paint(c, P([[46, 10], [56, 10], [54, 64], [48, 64]]), '#d0d4da', { lw: 1.6, light: 0.4 }); paint(c, ellipsePath(51, 18, 2, 5), '#1a1410', { lw: 1, shade: 0 }); needle(c, 51, 18, 51, 18, '#3a6ac2', [[30, 30], [16, 54], [6, 60]]); strokeLine(c, [[51, 18], [72, 22], [90, 14]], INK, 2.6, true); strokeLine(c, [[51, 18], [72, 22], [90, 14]], '#3a6ac2', 1.3, true); sparkle(c, 70, 44, 4); },
  card_tl_measuring_tape: (c) => { paint(c, ellipsePath(34, 38, 18, 18), '#e8c84a', { lw: 1.8 }); paint(c, ellipsePath(34, 38, 7, 7), '#8a6a2a', { lw: 1.4 }); paint(c, P([[46, 48], [70, 52], [96, 40], [96, 48], [70, 60], [44, 56]]), '#e8d48a', { lw: 1.4 }); for (let i = 0; i < 12; i++) strokeLine(c, [[50 + i * 4, 52 + Math.sin(i / 3) * 2], [50 + i * 4, 55 + Math.sin(i / 3) * 2]], INK, 0.6); },
  card_tl_mend: (c) => { doll(c, 50, 40, 1.4, 'hurt'); patch(c, 44, 44, 10, 8, '#d7a73a', 0.3); needle(c, 82, 12, 64, 30, '#e8c84a', [[58, 40], [52, 46]]); for (const [x, y] of [[22, 24], [80, 52]]) { strokeLine(c, [[x - 4, y], [x + 4, y]], '#8ae0a0', 2.4); strokeLine(c, [[x, y - 4], [x, y + 4]], '#8ae0a0', 2.4); } },
  card_tl_seam_ripper: (c) => { patch(c, 50, 50, 70, 22, '#5a3a5a'); slash(c, [[20, 50], [80, 50]], 'rgba(255,220,200,0.8)', 2); paint(c, rectPath(56, 8, 8, 26, 3), '#a8342e', { lw: 1.5 }); paint(c, P([[58, 34], [62, 34], [60, 46], [57, 52], [56, 46]]), '#c0c6ce', { lw: 1.3, light: 0.4 }); for (const x of [30, 44, 70]) strokeLine(c, [[x, 46], [x + 3, 40]], '#efe2c4', 1.2); },
  card_tl_doll_command: (c) => { doll(c, 40, 42, 1.35); strokeLine(c, [[52, 32], [70, 20]], INK, 2.4); strokeLine(c, [[52, 32], [70, 20]], '#efe2c4', 1.2); sparkle(c, 76, 16, 7); sparkle(c, 86, 32, 3.5); slash(c, [[66, 54], [92, 40]]); },
  card_tl_taut_line: (c) => { for (const x of [12, 88]) { paint(c, rectPath(x - 1.5, 26, 3, 18, 1), '#c0c6ce', { lw: 1 }); dot(c, x, 26, 3, '#a8342e'); } strokeLine(c, [[12, 34], [88, 34]], INK, 3.4); strokeLine(c, [[12, 34], [88, 34]], '#c8302a', 1.8); for (let i = 0; i < 5; i++) sparkle(c, 22 + i * 14, 34, 2.6, '#ffd2a0'); },
  card_tl_bolt_wall: (c) => { bolt(c, 14, 44, 64, 14, '#7a4a6a'); bolt(c, 18, 30, 60, 14, '#3f6e8a'); bolt(c, 22, 16, 56, 14, '#b8892e'); },
  card_tl_unravel: (c) => { spool(c, 30, 38, 1.3, '#c8302a'); for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([40 + t * 56, 30 + k * 6 + Math.sin(t * 9 + k) * (4 + k)]); } strokeLine(c, pts, '#c8302a', 1.3, true); } slash(c, [[60, 64], [94, 8]], 'rgba(255,200,170,0.8)', 2); },
  card_tl_pincushion: (c) => { paint(c, ellipsePath(50, 44, 26, 18), '#a8342e', { lw: 2 }); for (let i = 0; i < 6; i++) strokeLine(c, [[30 + i * 8, 44 - (i % 2) * 6], [28 + i * 9, 18 + (i % 3) * 4]], '#c0c6ce', 1.1); for (let i = 0; i < 6; i++) dot(c, 28 + i * 9, 18 + (i % 3) * 4, 2, ['#e0b040', '#3a6ac2', '#efe2c4'][i % 3], true, 0.6); paint(c, rectPath(30, 56, 40, 6, 2), '#c8a050', { lw: 1.4 }); },
  card_st_tangle: (c) => { for (let k = 0; k < 7; k++) { const pts = []; for (let i = 0; i <= 14; i++) { const a = i * 0.9 + k; pts.push([50 + Math.cos(a) * (8 + k * 3) + Math.sin(i * 1.7) * 4, 36 + Math.sin(a * 1.3) * (6 + k * 2)]); } strokeLine(c, pts, k % 2 ? '#8a8a80' : '#b8b0a0', 1.2, true); } },
  card_cu_moth_eaten: (c) => { patch(c, 50, 44, 66, 30, '#6a5a3a'); for (const [x, y, r] of [[34, 42, 4], [58, 48, 5], [70, 38, 3], [44, 54, 2.5]]) paint(c, ellipsePath(x, y, r, r * 0.8), '#0d140c', { lw: 1, shade: 0 }); paint(c, P([[50, 14], [36, 6], [34, 20], [50, 18], [66, 20], [64, 6]]), '#8a8070', { lw: 1.4 }); strokeLine(c, [[50, 12], [50, 24]], INK, 2); },
};

export const CARD_ART_IDS = Object.keys(ARTS);

export function renderCardArt(id, type, w = 300) {
  const draw = ARTS[id];
  if (!draw) throw new Error('Unknown card art ' + id);
  const h = Math.round(w * 0.7);
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.scale(w / 100, h / 70);
  backdrop(ctx, BG[type] ? type : 'skill');
  draw(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  grain(ctx, 0, 0, w, h, artRng('card' + id), 0.07);
  return c;
}
