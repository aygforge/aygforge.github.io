// Original card illustrations. Each art is composed from shared tailoring motifs on a
// type-coloured vignette (art window 100x70 units). No text is baked in.
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK, woodGrain } from './paint.js';
import tailorCards from '../../data/cards/tailor.json';
import clockmakerCards from '../../data/cards/clockmaker.json';
import carverCards from '../../data/cards/carver.json';
import commonCards from '../../data/cards/common.json';
import specialCards from '../../data/cards/special.json';
import craftedCards from '../../data/cards/crafted.json';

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
  // ---- Phase 03
  card_tl_pick_seam: (c) => { patch(c, 46, 42, 60, 30, '#6a4a5a', 0.05); for (let i = 0; i < 6; i++) strokeLine(c, [[24 + i * 8, 36 + (i % 2) * 4], [28 + i * 8, 46 - (i % 2) * 4]], '#efe2c4', 1.6); paint(c, rectPath(70, 6, 7, 22, 3), '#a8342e', { lw: 1.4 }); paint(c, P([[71.5, 28], [75.5, 28], [74, 40], [70, 46], [70, 40]]), '#c0c6ce', { lw: 1.2, light: 0.4 }); strokeLine(c, [[70, 46], [60, 40], [52, 44]], '#efe2c4', 1.2, true); },
  card_tl_tailors_chalk: (c) => { paint(c, polyPath([[30, 52], [60, 18], [72, 26], [42, 60]]), '#e8e2d4', { lw: 1.8 }); paint(c, polyPath([[60, 18], [72, 26], [76, 20], [64, 12]]), '#c8bfa8', { lw: 1.4 }); for (const [x1, y1, x2, y2] of [[14, 62, 40, 62], [52, 64, 86, 50], [70, 58, 92, 58]]) strokeLine(c, [[x1, y1], [x2, y2]], 'rgba(240,236,220,0.85)', 2.4); for (let i = 0; i < 4; i++) dot(c, 78 + i * 4, 40 - i * 3, 1.6, '#e8e2d4', false); },
  card_tl_unpick: (c) => { patch(c, 50, 44, 64, 26, '#4a5a6a'); for (let i = 0; i < 5; i++) { const x = 26 + i * 11; strokeLine(c, [[x, 38], [x + 4, 30 - i], [x + 8, 24 + (i % 2) * 4]], '#e8c84a', 1.6, true); } needle(c, 90, 12, 76, 28, '#e8c84a', [[70, 30], [64, 26]]); },
  card_tl_careful_cut: (c) => { paint(c, ellipsePath(50, 40, 26, 22), 'rgba(0,0,0,0)', { lw: 1.2, shade: 0, light: 0, ink: 'rgba(255,230,180,0.6)' }); stitches(c, [[24, 40], [76, 40]], 'rgba(255,230,180,0.8)', 1.2, [2, 2], false); scissors(c, 54, 46, 0.85, -0.9, 0.18); slash(c, [[30, 42], [56, 40]], 'rgba(255,240,210,0.9)', 2); },
  card_tl_measure_twice: (c) => { paint(c, rectPath(10, 30, 80, 10, 2), '#e8d48a', { lw: 1.6 }); for (let i = 0; i < 20; i++) strokeLine(c, [[12 + i * 4, 30], [12 + i * 4, i % 2 ? 34 : 37]], INK, 0.7); paint(c, rectPath(16, 46, 70, 10, 2), '#e8c84a', { lw: 1.6 }); for (let i = 0; i < 17; i++) strokeLine(c, [[18 + i * 4, 46], [18 + i * 4, i % 2 ? 50 : 53]], INK, 0.7); sparkle(c, 84, 18, 5); },
  card_tl_spare_bobbin: (c) => { spool(c, 38, 36, 1.2, '#3a6ac2'); spool(c, 62, 40, 1.0, '#c8302a'); sparkle(c, 82, 18, 6, '#ffd98a'); for (const [x, y] of [[18, 16], [84, 56]]) sparkle(c, x, y, 3); },
  card_tl_cutting_table: (c) => { paint(c, polyPath([[6, 44], [94, 44], [86, 58], [14, 58]]), '#8a5a30', { lw: 1.6 }); patch(c, 40, 36, 34, 14, '#5a7a5a', -0.05); scissors(c, 70, 30, 0.6, 1.2, 0.3); for (const [x, r] of [[24, -0.4], [80, 0.5]]) { c.save(); c.translate(x, 18); c.rotate(r); paint(c, rectPath(-6, -8, 12, 16, 1.5), '#e9dcbc', { lw: 1.2 }); c.restore(); } },
  card_tl_patient_hem: (c) => { patch(c, 50, 38, 56, 36, '#6a3a4a'); stitches(c, [[22, 54], [78, 54]], '#e8c84a', 1.8, [2.2, 1.6], false); paint(c, P([[50, 10], [58, 14], [56, 22], [50, 26], [44, 22], [42, 14]]), '#d8b050', { lw: 1.4 }); },
  card_tl_quick_fix: (c) => { patch(c, 34, 44, 30, 22, '#7a5a3a', 0.2); patch(c, 60, 34, 24, 18, '#3f6e8a', -0.15); for (let i = 0; i < 3; i++) slash(c, [[70 + i * 6, 58], [80 + i * 6, 44]], 'rgba(255,240,200,0.8)', 1.6); sparkle(c, 84, 16, 5); },
  card_tl_overtime: (c) => { paint(c, ellipsePath(50, 38, 22, 22), '#e9dcbc', { lw: 1.8 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; strokeLine(c, [[50 + Math.cos(a) * 18, 38 + Math.sin(a) * 18], [50 + Math.cos(a) * 21, 38 + Math.sin(a) * 21]], INK, 1); } strokeLine(c, [[50, 38], [50, 24]], INK, 2.2); strokeLine(c, [[50, 38], [61, 44]], INK, 2.2); spool(c, 82, 50, 0.7, '#c8302a'); sparkle(c, 18, 18, 5, '#ffd98a'); },
  card_tl_scrap_bin: (c) => { paint(c, polyPath([[26, 30], [74, 30], [68, 64], [32, 64]]), '#6a4426', { lw: 1.8 }); for (const [x, y, col, r] of [[38, 26, '#b8463a', -0.3], [52, 22, '#3f6e8a', 0.2], [64, 27, '#d7a73a', 0.5]]) { c.save(); c.translate(x, y); c.rotate(r); paint(c, rectPath(-7, -6, 14, 12, 1), col, { lw: 1.2 }); c.restore(); } },
  // Phase 04 balance cards
  card_tl_stuffing_salve: (c) => { paint(c, P([[30, 22], [70, 22], [74, 62], [26, 62]]), '#c8a07a', { lw: 1.8 }); for (const [x, y, r] of [[40, 36, 7], [56, 32, 8], [62, 48, 6], [44, 52, 7]]) paint(c, ellipsePath(x, y, r, r * 0.85), '#f2eee4', { lw: 1, shade: 0.15 }); paint(c, P([[50, 8], [54, 14], [50, 20], [46, 14]]), '#c83a3a', { lw: 1.2 }); sparkle(c, 82, 18, 5, '#ffd98a'); },
  card_tl_reinforced_seam: (c) => { patch(c, 50, 40, 60, 36, '#3f6e8a'); for (let i = 0; i < 4; i++) stitches(c, [[24, 28 + i * 8], [76, 28 + i * 8]], '#e8c84a', 1.4, [2, 1.4], false); paint(c, P([[50, 12], [64, 18], [62, 30], [50, 38], [38, 30], [36, 18]]), '#8a8a90', { lw: 1.4, light: 0.5 }); },
  card_tl_shearing_flurry: (c) => { for (let i = 0; i < 3; i++) slash(c, [[18 + i * 14, 62], [44 + i * 14, 14]], i === 1 ? '#fff2c8' : 'rgba(255,240,200,0.8)', 2.4 - i * 0.4); paint(c, polyPath([[60, 40], [86, 22], [88, 26], [64, 44]]), '#c8ccd2', { lw: 1.3, light: 0.6 }); paint(c, polyPath([[60, 44], [86, 58], [84, 62], [58, 48]]), '#c8ccd2', { lw: 1.3, light: 0.6 }); paint(c, ellipsePath(58, 46, 4, 4), '#c8302a', { lw: 1 }); sparkle(c, 30, 20, 5); },
  card_tl_pull_taut: (c) => { strokeLine(c, [[10, 40], [90, 40]], '#c8302a', 2.6); for (const x of [10, 90]) paint(c, ellipsePath(x, 40, 4, 4), '#d8b050', { lw: 1.2 }); slash(c, [[30, 64], [62, 16]]); spool(c, 74, 58, 0.6, '#c8302a'); },
  card_tl_frayed_edge: (c) => { patch(c, 46, 40, 52, 34, '#7a5a3a', -0.08); for (let i = 0; i < 9; i++) strokeLine(c, [[72 + (i % 3) * 2, 24 + i * 4], [80 + (i % 2) * 6, 26 + i * 4]], '#e8d8b0', 1.1); slash(c, [[16, 64], [52, 14]], 'rgba(255,236,200,0.9)', 2.6); },
  // Phase 05 Bound Cards (blueprint-linked): a small brass maker's stamp marks crafted art.
  card_cr_guardian_stitch: (c) => { doll(c, 40, 40, 1.4); paint(c, P([[66, 18], [86, 22], [84, 44], [70, 56], [58, 44], [56, 22]]), '#4a6a8a', { lw: 1.8, light: 0.4 }); stitches(c, [[62, 26], [80, 28], [78, 44], [68, 50]], '#e8c84a', 1.3, [2, 1.6]); makerStamp(c); },
  card_cr_pinking_cut: (c) => { const zz = []; for (let i = 0; i <= 12; i++) zz.push([12 + i * 6.4, 44 + (i % 2 ? -7 : 7)]); strokeLine(c, zz, 'rgba(255,236,200,0.95)', 3); scissors(c, 70, 28, 0.9, 1.0, 0.45, '#3a6a4a'); makerStamp(c); },
  card_cr_prickle_guard: (c) => { paint(c, P([[50, 8], [74, 18], [70, 48], [50, 62], [30, 48], [26, 18]]), '#6a4a3a', { lw: 2, light: 0.3 }); for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.65; strokeLine(c, [[50 + Math.cos(a) * 18, 34 + Math.sin(a) * 18], [50 + Math.cos(a) * 30, 34 + Math.sin(a) * 30]], '#c0c6ce', 1.3); } makerStamp(c); },
  card_cr_masters_seam: (c) => { patch(c, 46, 40, 62, 32, '#5a2a3a', -0.05); stitches(c, [[18, 40], [76, 40]], '#ffd98a', 2.2, [3, 2], false); scissors(c, 74, 22, 0.8, 0.9, 0.3, '#c8a050'); needle(c, 30, 12, 46, 30, '#ffd98a'); sparkle(c, 88, 52, 6, '#ffd98a'); makerStamp(c); },
  card_cr_pry_open: (c) => { paint(c, rectPath(22, 26, 46, 30, 3), '#8a5a30', { lw: 1.8 }); paint(c, polyPath([[60, 22], [86, 12], [90, 18], [66, 30]]), '#9aa4ae', { lw: 1.4, light: 0.5 }); strokeLine(c, [[30, 26], [52, 20], [66, 26]], '#efe2c4', 1.4, true); sparkle(c, 54, 18, 4); makerStamp(c); },
  card_cr_lullaby: (c) => { paint(c, rectPath(26, 30, 44, 28, 3), '#7a4a6a', { lw: 1.8 }); paint(c, rectPath(24, 24, 48, 8, 2), '#a8687a', { lw: 1.4 }); for (const [x, y] of [[66, 16], [78, 10], [86, 22]]) { paint(c, ellipsePath(x, y, 3, 2.4), '#efe2c4', { lw: 1 }); strokeLine(c, [[x + 3, y], [x + 3, y - 9]], '#efe2c4', 1.2); } makerStamp(c); },
  card_sp_scrap_patch: (c) => { patch(c, 50, 38, 40, 30, '#8a7a5a', 0.12); for (const [x, y] of [[30, 20], [72, 56]]) sparkle(c, x, y, 3); },
  card_st_tangle: (c) => { for (let k = 0; k < 7; k++) { const pts = []; for (let i = 0; i <= 14; i++) { const a = i * 0.9 + k; pts.push([50 + Math.cos(a) * (8 + k * 3) + Math.sin(i * 1.7) * 4, 36 + Math.sin(a * 1.3) * (6 + k * 2)]); } strokeLine(c, pts, k % 2 ? '#8a8a80' : '#b8b0a0', 1.2, true); } },
  card_cu_moth_eaten: (c) => { patch(c, 50, 44, 66, 30, '#6a5a3a'); for (const [x, y, r] of [[34, 42, 4], [58, 48, 5], [70, 38, 3], [44, 54, 2.5]]) paint(c, ellipsePath(x, y, r, r * 0.8), '#0d140c', { lw: 1, shade: 0 }); paint(c, P([[50, 14], [36, 6], [34, 20], [50, 18], [66, 20], [64, 6]]), '#8a8070', { lw: 1.4 }); strokeLine(c, [[50, 12], [50, 24]], INK, 2); },
};

// ---------------------------------------------------------------- Phase 06 motifs (Clockmaker / Carver / shared)
function gearM(ctx, x, y, r, col = '#c8a050', teeth = 10, rot = 0) {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) { const a = rot + (i / (teeth * 2)) * Math.PI * 2; const rr = i % 2 ? r * 0.78 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  paint(ctx, polyPath(pts), col, { lw: 1.3, light: 0.45 });
  paint(ctx, ellipsePath(x, y, r * 0.3, r * 0.3), '#4a2e14', { lw: 1 });
}
function springM(ctx, x, y, w, h, col = '#c8a050', turns = 6) {
  const pts = [];
  for (let i = 0; i <= turns * 10; i++) { const t = i / (turns * 10); pts.push([x + Math.cos(t * Math.PI * 2 * turns) * w / 2, y - h / 2 + t * h]); }
  strokeLine(ctx, pts, INK, 3, true); strokeLine(ctx, pts, col, 1.6, true);
}
function clockM(ctx, x, y, r, hour = 2, min = 9) {
  paint(ctx, ellipsePath(x, y, r, r), '#c8a050', { lw: 1.6, light: 0.5 });
  paint(ctx, ellipsePath(x, y, r * 0.8, r * 0.8), '#efe2c4', { lw: 1 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; strokeLine(ctx, [[x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62], [x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74]], INK, 0.8); }
  const ha = (hour / 12) * Math.PI * 2 - Math.PI / 2, ma = (min / 12) * Math.PI * 2 - Math.PI / 2;
  strokeLine(ctx, [[x, y], [x + Math.cos(ha) * r * 0.4, y + Math.sin(ha) * r * 0.4]], INK, 1.8);
  strokeLine(ctx, [[x, y], [x + Math.cos(ma) * r * 0.62, y + Math.sin(ma) * r * 0.62]], INK, 1.3);
  dot(ctx, x, y, 1.4, '#a8342e', false);
}
function keyM(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  paint(ctx, P([[-12, -6], [-4, -8], [-2, 0], [-4, 8], [-12, 6], [-14, 0]]), '#c8a050', { lw: 1.3, light: 0.5 });
  paint(ctx, ellipsePath(-8, 0, 2.2, 2.2), '#4a2e14', { lw: 0.8, shade: 0 });
  paint(ctx, rectPath(-2, -1.6, 18, 3.2, 1), '#c8a050', { lw: 1.2, light: 0.5 });
  paint(ctx, rectPath(12, 1.6, 3, 4, 0.6), '#c8a050', { lw: 1 });
  ctx.restore();
}
function punchCardM(ctx, x, y, w, h, rng) {
  paint(ctx, rectPath(x, y, w, h, 1.5), '#e8dcbc', { lw: 1.4 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < Math.floor(w / 6); c++) if (rng.next() < 0.45) paint(ctx, rectPath(x + 3 + c * 6, y + 3 + r * (h - 6) / 3, 3, 3, 0.5), '#2a1a0e', { lw: 0, shade: 0, light: 0 });
}
function chiselM(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  paint(ctx, rectPath(-3, 2, 6, 18, 2), '#9a6a3a', { lw: 1.3 });
  paint(ctx, polyPath([[-2.4, 2], [2.4, 2], [2.8, -14], [0, -18], [-2.8, -14]]), '#c0c6ce', { lw: 1.2, light: 0.5 });
  strokeLine(ctx, [[0.6, 0], [1, -14]], 'rgba(255,255,255,0.7)', 0.6);
  ctx.restore();
}
function malletM(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  paint(ctx, rectPath(-2, -2, 4, 24, 1.5), '#8a5a30', { lw: 1.2 });
  paint(ctx, rectPath(-11, -12, 22, 11, 2), '#a8784a', { lw: 1.5 });
  ctx.save(); ctx.clip(rectPath(-11, -12, 22, 11, 2)); woodGrain(ctx, -11, -12, 22, 11, artRng('mallet' + x + y), { lines: 3 }); ctx.restore();
  ctx.restore();
}
function plankM(ctx, x, y, w, h, col, rng) {
  paint(ctx, rectPath(x, y, w, h, 2), col, { lw: 1.5 });
  ctx.save(); ctx.clip(rectPath(x, y, w, h, 2)); woodGrain(ctx, x, y, w, h, rng, { lines: 4 }); ctx.restore();
}
function notchM(ctx, x, y, s, col = '#f0c878') {
  strokeLine(ctx, [[x - 4 * s, y - 4 * s], [x, y + 3 * s], [x + 4 * s, y - 4 * s]], INK, 2.6 * s);
  strokeLine(ctx, [[x - 4 * s, y - 4 * s], [x, y + 3 * s], [x + 4 * s, y - 4 * s]], col, 1.3 * s);
}
function whetM(ctx, x, y, s) {
  paint(ctx, P([[x - 14 * s, y + 4 * s], [x - 10 * s, y - 5 * s], [x + 14 * s, y - 5 * s], [x + 12 * s, y + 5 * s]]), '#6a7480', { lw: 1.4, light: 0.4 });
  for (let i = 0; i < 4; i++) sparkle(ctx, x - 8 * s + i * 6 * s, y - 8 * s - (i % 2) * 3, 2.4);
}
function shieldM(ctx, x, y, s, col) {
  paint(ctx, P([[x, y - 18 * s], [x + 16 * s, y - 12 * s], [x + 14 * s, y + 8 * s], [x, y + 18 * s], [x - 14 * s, y + 8 * s], [x - 16 * s, y - 12 * s]]), col, { lw: 1.8, light: 0.35 });
}
function burstM(ctx, x, y, r, col = 'rgba(255,214,150,0.85)') {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; strokeLine(ctx, [[x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35], [x + Math.cos(a) * r, y + Math.sin(a) * r]], col, 1.6); }
}
function cardsFanM(ctx, x, y, n = 3) {
  for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35 + i * 0.35); paint(ctx, rectPath(-6, -16, 12, 17, 1.5), '#e9dcbc', { lw: 1.1 }); ctx.restore(); }
}
function crossM(ctx, x, y, s, col = '#8ae0a0') { strokeLine(ctx, [[x - 5 * s, y], [x + 5 * s, y]], col, 2.6 * s); strokeLine(ctx, [[x, y - 5 * s], [x, y + 5 * s]], col, 2.6 * s); }

const OWNER_TONE = {
  clockmaker: { main: '#c8a050', alt: '#9aa4ae', accent: '#a8342e' },
  carver: { main: '#a8784a', alt: '#6a8a4a', accent: '#f0c878' },
  tailor: { main: '#c8302a', alt: '#3f6e8a', accent: '#e8c84a' },
  any: { main: '#8aa0b4', alt: '#b8892e', accent: '#efe2c4' },
};

/**
 * Phase 06 semantic composer: the art of every card without a hand-composed entry is DERIVED from
 * its own data (owner, type, main effect, damage type) and placed with a per-ID seeded RNG, so each
 * of the new cards gets an individual illustration that also reads correctly (a delayed hammer shows
 * a clock + hammer; a Keen part cut shows a chisel + sparkle; a Carve Mark shows notches on wood).
 */
function composeArt(def) {
  const tone = OWNER_TONE[def.owner] || OWNER_TONE.any;
  const flat = [];
  const walk = (l) => { for (const e of l || []) { flat.push(e); walk(e.then); walk(e.else); walk(e.effects); } };
  walk(def.effects); walk(def.endOfTurnInHand);
  const has = (op) => flat.some((e) => e.op === op);
  const dmg = flat.find((e) => e.op === 'damage');
  return (c) => {
    const rng = artRng('p6:' + def.id);
    const j = (n) => (rng.next() - 0.5) * n;
    const rot = j(0.8);
    if (def.type === 'curse' || def.type === 'status') {
      if (def.id.includes('gear')) { gearM(c, 50 + j(6), 38, 18, '#8a7a5a', 9, rot); strokeLine(c, [[30, 20], [70, 56]], '#c83a3a', 3); }
      else if (def.id.includes('shaving')) for (let i = 0; i < 7; i++) { const x = 18 + i * 11 + j(4), y = 30 + j(18); strokeLine(c, [[x, y], [x + 8, y + 4 + j(4)], [x + 4, y + 10]], '#d8b880', 1.6, true); }
      else if (def.id.includes('thread')) { const pts = []; for (let i = 0; i <= 20; i++) pts.push([12 + i * 4, 36 + Math.sin(i * 1.3) * 10 + j(4)]); strokeLine(c, pts, '#c8302a', 1.6, true); spool(c, 82, 50, 0.7, '#c8302a'); }
      else if (def.id.includes('rust')) for (let i = 0; i < 12; i++) paint(c, ellipsePath(20 + rng.next() * 60, 16 + rng.next() * 40, 2 + rng.next() * 4, 1.6 + rng.next() * 2.4, rng.next() * 3), '#9a4a22', { lw: 0.8 });
      else if (def.id.includes('nerves')) for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 12; i++) pts.push([14 + i * 6, 20 + k * 10 + (i % 2 ? 4 : -4)]); strokeLine(c, pts, '#b8b0a0', 1.2); }
      else if (def.id.includes('key')) { keyM(c, 50, 36, 1.6, 0.4); strokeLine(c, [[56, 30], [64, 22], [70, 28]], '#5a3a18', 2); }
      else if (def.id.includes('tune')) for (const [x, y] of [[34, 30], [50, 22], [66, 34]]) { paint(c, ellipsePath(x, y + 10, 4, 3), '#8a9a80', { lw: 1 }); strokeLine(c, [[x + 4, y + 10], [x + 4, y - 4]], '#8a9a80', 1.4); }
      else { for (let i = 0; i < 5; i++) strokeLine(c, [[50, 36], [50 + Math.cos(i * 1.3) * 30, 36 + Math.sin(i * 1.3) * 20]], 'rgba(160,220,120,0.5)', 1.2, true); paint(c, ellipsePath(50, 36, 8, 8), '#233020', { lw: 1.2 }); }
      return;
    }
    // ---------------- primary motif by role
    if (has('program') || has('triggerProgram') || has('advanceProgram') || has('cancelProgram')) {
      clockM(c, 34 + j(6), 34 + j(4), 17, Math.floor(rng.next() * 12), Math.floor(rng.next() * 12));
      punchCardM(c, 56, 40 + j(6), 34, 16, rng);
      const sub = flat.find((e) => e.op === 'damage');
      if (sub?.type === 'impact') malletM(c, 76, 26, 0.9, 0.6 + j(0.4));
      else if (sub) gearM(c, 78, 22, 9, tone.main, 9, rot);
      else if (flat.some((e) => e.op === 'block')) shieldM(c, 80, 24, 0.6, tone.alt);
    } else if (has('markPart') || has('clearMarks')) {
      plankM(c, 14, 22 + j(6), 72, 30, '#a8784a', rng);
      const n = Math.max(1, (flat.find((e) => e.op === 'markPart')?.stacks || 1));
      for (let i = 0; i < Math.min(3, n + 1); i++) notchM(c, 30 + i * 18 + j(4), 36 + j(6), 1.2);
      if (dmg) slash(c, [[20, 64], [56, 30], [86, 12]]);
      else chiselM(c, 84, 30, 1.1, 0.5 + j(0.3));
    } else if (has('repairMechanism') || has('jamMechanism')) {
      gearM(c, 40 + j(6), 38, 18, tone.main, 11, rot); gearM(c, 64, 26, 11, tone.alt, 8, -rot);
      if (has('jamMechanism')) strokeLine(c, [[28, 18], [76, 56]], '#c83a3a', 3); else strokeLine(c, [[70, 56], [86, 40]], '#9aa4ae', 4);
    } else if (dmg) {
      const ty = dmg.type || 'neutral';
      const hits = dmg.hits || 1;
      if (ty === 'mechanical') { gearM(c, 34 + j(8), 40 + j(6), 15 + j(4), tone.main, 10, rot); if (hits > 1) gearM(c, 58, 24, 9, tone.alt, 8, rot); }
      else if (ty === 'impact') { malletM(c, 40 + j(8), 40, 1.3 + j(0.2), -0.6 + j(0.4)); burstM(c, 66 + j(6), 30 + j(6), 16); }
      else if (ty === 'cut') { if (def.owner === 'carver') chiselM(c, 44 + j(6), 40, 1.4, 0.7 + j(0.3)); else scissors(c, 44 + j(6), 40, 0.95, 0.8 + j(0.3), 0.35, tone.accent); }
      else { paint(c, P([[30, 50], [36, 30], [52, 26], [60, 36], [56, 52], [40, 56]]), '#e2b48c', { lw: 1.6 }); burstM(c, 66, 30, 14); }
      const path = dmg.target === 'all_enemies' ? [[8, 56], [50, 46], [94, 54]] : [[16 + j(8), 62], [52, 34 + j(8)], [88, 12 + j(8)]];
      for (let h = 0; h < Math.min(3, hits); h++) slash(c, path.map(([x, y]) => [x + h * 6, y - h * 4]), 'rgba(255,236,200,0.9)', 2.6 - h * 0.5);
      if (dmg.amountFrom?.source === 'windup' || has('spendRes')) springM(c, 82, 36, 12, 36, tone.main, 5);
      if (dmg.amountFrom?.source === 'block') shieldM(c, 80, 40, 0.55, tone.alt);
      if (dmg.amountFrom?.source === 'played') cardsFanM(c, 80, 56, 3);
    } else if (has('dismantle') || has('exposePart') || has('loosenPart')) {
      bolt(c, 18, 30 + j(6), 44, 12, '#7a6a5a');
      if (def.owner === 'carver') chiselM(c, 72, 34, 1.3, 0.4 + j(0.3)); else keyM(c, 72, 30, 1.1, 0.8 + j(0.3));
      if (has('exposePart')) for (let i = 0; i < 3; i++) sparkle(c, 30 + i * 12 + j(4), 20 + j(6), 3.4);
    } else if (has('block') || has('blockHelper')) {
      if (def.owner === 'carver') plankM(c, 26 + j(4), 12, 46, 46, '#9a6a3a', rng);
      else if (def.owner === 'clockmaker') { gearM(c, 50 + j(4), 36, 22, tone.alt, 14, rot); gearM(c, 50, 36, 10, tone.main, 8, -rot); }
      else shieldM(c, 50 + j(4), 36, 1.2, tone.alt);
      if (has('blockHelper')) doll(c, 78, 40, 0.9);
    } else if (has('gainRes') || has('spendRes')) {
      if (def.owner === 'clockmaker') { keyM(c, 40, 36, 1.8, rot); springM(c, 74, 36, 14, 40, tone.main); }
      else if (def.owner === 'carver') { whetM(c, 46 + j(6), 44, 1.4); chiselM(c, 76, 30, 1.1, 0.6); }
      else spool(c, 50, 38, 1.3, tone.main);
    } else if (def.type === 'power') {
      const st = flat.find((e) => e.op === 'applyStatus')?.status || 'x';
      const pal = { momentum: '#e8a040', flywheel: '#9aa4ae', steady_hand: '#e2b48c', whetstone: '#6a7480', rhythm: '#c8302a', guardian_thread: '#4a6a8a', taut: '#c8302a' };
      paint(c, ellipsePath(50, 36, 22, 22), 'rgba(0,0,0,0)', { lw: 1.6, shade: 0, light: 0, ink: 'rgba(255,230,180,0.6)' });
      if (st === 'flywheel' || st === 'momentum') gearM(c, 50, 36, 16, pal[st], 12, rot); else if (st === 'whetstone') whetM(c, 50, 40, 1.2); else if (st === 'steady_hand') chiselM(c, 50, 38, 1.4, 0.3); else spool(c, 50, 36, 1.2, pal[st] || tone.main);
      for (let i = 0; i < 4; i++) sparkle(c, 50 + Math.cos(i * 1.57 + rot) * 30, 36 + Math.sin(i * 1.57 + rot) * 24, 3.2);
    } else if (has('heal')) { crossM(c, 50, 36, 2.2); sparkle(c, 76, 20, 5); }
    else if (has('draw')) { cardsFanM(c, 50, 50, 3 + Math.floor(rng.next() * 2)); }
    else if (has('gainEnergy')) { burstM(c, 50, 36, 22, 'rgba(255,224,140,0.9)'); dot(c, 50, 36, 7, '#ffd98a'); }
    else { sparkle(c, 50, 36, 12); }
    // ---------------- secondary accents from the remaining effects
    if (has('draw') && !has('program')) cardsFanM(c, 14, 62, 2);
    if (flat.some((e) => e.keen)) { whetM(c, 20, 14, 0.6); }
    if (has('applyStatus') && def.type !== 'power') sparkle(c, 86 + j(4), 58, 4, '#c8b8ff');
    if (has('helperAct') || has('summon')) doll(c, 82, 46, 0.8);
    if (has('addCard')) cardsFanM(c, 86, 64, 1);
  };
}

function makerStamp(ctx) {
  paint(ctx, ellipsePath(10, 60, 6, 6), '#c8a050', { lw: 1.2, light: 0.5 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; dot(ctx, 10 + Math.cos(a) * 6.5, 60 + Math.sin(a) * 6.5, 1.1, '#8a6a2a', false); }
  dot(ctx, 10, 60, 1.8, '#5a3a18', false);
}

// Phase 06: every card art not hand-composed above is composed from its card's data (see composeArt).
export const COMPOSED_ART_IDS = [];
for (const pool of [tailorCards, clockmakerCards, carverCards, commonCards, specialCards, craftedCards]) {
  for (const def of pool.cards) {
    if (ARTS[def.art]) continue;
    ARTS[def.art] = composeArt({ ...def, owner: def.character || pool.owner });
    COMPOSED_ART_IDS.push(def.art);
  }
}
export const CARD_ART_IDS = Object.keys(ARTS);
export const MOTIFS = { scissors, needle, spool, patch, doll, slash, sparkle, bolt, gear: gearM, spring: springM, clock: clockM, key: keyM, chisel: chiselM, mallet: malletM, plank: plankM, notch: notchM, whet: whetM, shield: shieldM, burst: burstM, punchCard: punchCardM };

export function renderCardArt(id, type, w = 300) {
  const draw = ARTS[id];
  if (!draw) throw new Error('Unknown card art ' + id);
  if (COMPOSED_ART_IDS.includes(id)) type = type || 'skill';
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
