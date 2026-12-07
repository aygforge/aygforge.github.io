// Phase 07 Assembly Floor cutout props (alpha sprites, 100x100 units, no baked text). Used by the
// Assembly Floor prop atlas, which also carries the shared sprites (route badges, gate, lantern glow,
// pegboard/jars for the Workshop bench, cobweb) so one atlas serves the whole biome.
import { smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, dot, groundShadow, artRng, woodGrain, INK } from './paint.js';
import { gear } from './enemiesAF.js';

const P = (pts) => smoothPath(pts);
const BRASS = '#b8893a', COPPER = '#b0663c', IRON = '#5e626a', DARK = '#34363c', WOOD = '#8a5a32', BONE = '#e8d8b8', LAMP = '#ffb04a';
const rivets = (ctx, pts, r = 1.1) => { for (const [x, y] of pts) dot(ctx, x, y, r, '#d8c08a', true, 0.6); };
const box = (ctx, x, y, w, h, col, seed) => { const p = rectPath(x, y, w, h, 2); paint(ctx, p, col, { bounds: [x, y, w, h] }); if (seed) { ctx.save(); ctx.clip(p); woodGrain(ctx, x, y, w, h, artRng(seed), { lines: 4 }); ctx.restore(); ctx.lineWidth = 1.8; ctx.strokeStyle = INK; ctx.stroke(p); } return p; };
const shell = (ctx, x, y, s, col) => { paint(ctx, ellipsePath(x, y - 12 * s, 6 * s, 6 * s), col, { lw: 1.1 }); paint(ctx, P([[x - 7 * s, y - 6 * s], [x + 7 * s, y - 6 * s], [x + 8 * s, y + 8 * s], [x - 8 * s, y + 8 * s]]), col, { lw: 1.1 }); };

function bodyRack(ctx) {
  groundShadow(ctx, 50, 96, 40, 4);
  box(ctx, 10, 18, 4, 78, DARK); box(ctx, 86, 18, 4, 78, DARK);
  for (const y of [40, 70]) { box(ctx, 10, y, 80, 4, IRON); }
  [[22, 36, '#d8c0a0'], [40, 36, '#c8a878'], [58, 36, BONE], [76, 36, '#d8b890'], [28, 66, '#a8b0b8'], [50, 66, '#c8a878'], [72, 66, '#d8c0a0']].forEach(([x, y, c]) => shell(ctx, x, y, 1, c));
}
function hangingShells(ctx) {
  strokeLine(ctx, [[10, 4], [90, 4]], INK, 3); strokeLine(ctx, [[10, 4], [90, 4]], IRON, 1.6);
  [[24, 46, BONE], [50, 58, '#c8a878'], [76, 42, '#a8b0b8']].forEach(([x, y, c]) => { strokeLine(ctx, [[x, 4], [x, y - 20]], '#2a2622', 1.1); shell(ctx, x, y, 1.3, c); });
}
function gearRack(ctx) {
  box(ctx, 6, 10, 88, 80, '#3a2e24', 'gearRack');
  for (let i = 0; i < 3; i++) strokeLine(ctx, [[10, 34 + i * 24], [90, 34 + i * 24]], '#1a120c', 1.4);
  [[22, 24, 9], [46, 24, 7], [72, 24, 10], [28, 50, 8], [58, 50, 11], [82, 52, 6], [20, 76, 6], [44, 76, 10], [74, 76, 8]].forEach(([x, y, r], i) => gear(ctx, x, y, r, i % 3 ? '#b8893a' : '#b0663c', 8 + (i % 4)));
}
function springBin(ctx) {
  groundShadow(ctx, 50, 96, 34, 4);
  box(ctx, 18, 56, 64, 40, WOOD, 'springBin');
  for (let k = 0; k < 6; k++) { const x = 26 + k * 9; for (let i = 0; i < 4; i++) { const y = 54 - i * 4; strokeLine(ctx, [[x - 4, y], [x + 4, y - 2], [x - 4, y - 4]], '#c8ccd2', 1.3); } }
  rivets(ctx, [[22, 60], [78, 60], [22, 92], [78, 92]]);
}
function press(ctx) {
  groundShadow(ctx, 50, 97, 40, 4);
  box(ctx, 12, 86, 76, 10, DARK);
  box(ctx, 16, 14, 10, 72, IRON); box(ctx, 74, 14, 10, 72, IRON);
  box(ctx, 12, 8, 76, 14, '#4a423a');
  box(ctx, 28, 30, 44, 18, '#6a5e50'); rivets(ctx, [[32, 34], [68, 34], [32, 44], [68, 44]]);
  paint(ctx, rectPath(46, 22, 8, 10, 1), '#c8ccd2', { lw: 1, light: 0.5 });
  box(ctx, 30, 74, 40, 12, '#5a4a3e'); for (let k = 0; k < 7; k++) strokeLine(ctx, [[14 + k * 12, 86], [20 + k * 12, 96]], k % 2 ? '#d8a030' : '#1a1410', 2.4);
}
function brokenPress(ctx) {
  groundShadow(ctx, 50, 97, 40, 4);
  box(ctx, 12, 86, 76, 10, DARK);
  box(ctx, 16, 20, 10, 66, IRON);
  ctx.save(); ctx.translate(74, 86); ctx.rotate(0.28); box(ctx, 0, -60, 10, 60, IRON); ctx.restore();
  ctx.save(); ctx.translate(12, 14); ctx.rotate(0.12); box(ctx, 0, 0, 70, 12, '#4a423a'); ctx.restore();
  box(ctx, 30, 70, 40, 16, '#5a4a3e');
  for (const [x, y] of [[60, 66], [70, 72], [38, 64]]) gear(ctx, x, y, 4, COPPER, 7);
  strokeLine(ctx, [[30, 50], [36, 58], [32, 64]], '#1a0a04', 1.2);
}
function toolCabinet(ctx) {
  groundShadow(ctx, 50, 96, 30, 4);
  box(ctx, 20, 12, 60, 84, '#5a3a2a', 'cabinet');
  box(ctx, 24, 16, 52, 40, '#2a221c');
  for (const [x, w] of [[28, 4], [36, 3], [44, 5], [54, 3], [62, 4], [70, 3]]) paint(ctx, rectPath(x, 20, w, 30, 1), x % 3 ? '#c8ccd2' : BRASS, { lw: 0.8, light: 0.4 });
  for (let i = 0; i < 3; i++) { box(ctx, 24, 60 + i * 12, 52, 10, '#6a4a32'); paint(ctx, rectPath(46, 63 + i * 12, 8, 3, 1), BRASS, { lw: 0.7 }); }
}
function keyCrate(ctx) {
  groundShadow(ctx, 50, 96, 34, 4);
  box(ctx, 16, 54, 68, 42, WOOD, 'keyCrate');
  for (let k = 0; k < 5; k++) {
    const x = 26 + k * 12, y = 48 - (k % 2) * 6;
    strokeLine(ctx, [[x, y + 8], [x, y - 4]], INK, 2.6); strokeLine(ctx, [[x, y + 8], [x, y - 4]], BRASS, 1.4);
    paint(ctx, P([[x - 6, y - 6], [x, y - 10], [x + 6, y - 6], [x, y - 3]]), BRASS, { lw: 1 });
  }
}
function scrapBin(ctx) {
  groundShadow(ctx, 50, 96, 36, 4);
  paint(ctx, P([[14, 50], [86, 50], [80, 96], [20, 96]]), '#4a4e44', { lw: 1.8, bounds: [14, 50, 72, 46] });
  rivets(ctx, [[20, 56], [80, 56], [24, 90], [76, 90]]);
  [[30, 44, 6], [48, 40, 8], [66, 46, 5]].forEach(([x, y, r], i) => gear(ctx, x, y, r, i % 2 ? COPPER : '#7a7e86', 8));
  paint(ctx, polyPath([[56, 50], [62, 30], [65, 31], [60, 50]]), '#c8ccd2', { lw: 1 });
  shell(ctx, 40, 52, 0.7, '#c8a878');
}
function mould(ctx) {
  groundShadow(ctx, 50, 96, 34, 4);
  box(ctx, 14, 60, 72, 36, '#4a423a');
  paint(ctx, P([[40, 70], [60, 70], [64, 90], [36, 90]]), '#1a1410', { lw: 1.2, shade: 0, light: 0 });
  paint(ctx, ellipsePath(50, 66, 8, 6), '#1a1410', { lw: 1.2, shade: 0, light: 0 });
  ctx.save(); ctx.translate(50, 60); ctx.rotate(-0.4); box(ctx, -36, -30, 72, 30, '#5a524a'); ctx.restore();
  rivets(ctx, [[18, 64], [82, 64]]);
}
function componentTray(ctx) {
  box(ctx, 6, 60, 88, 22, '#6a4a32', 'tray');
  for (let k = 0; k < 4; k++) strokeLine(ctx, [[6 + (k + 1) * 17.6, 62], [6 + (k + 1) * 17.6, 80]], '#2a1a10', 1.2);
  gear(ctx, 15, 64, 5, BRASS, 8); gear(ctx, 32, 64, 4, COPPER, 7);
  dot(ctx, 48, 64, 3, BONE, true, 0.8); dot(ctx, 52, 62, 2.4, BONE, true, 0.8);
  for (let i = 0; i < 3; i++) strokeLine(ctx, [[64 + i * 3, 66], [68 + i * 3, 56]], '#c8ccd2', 1.1);
  paint(ctx, rectPath(80, 56, 8, 8, 1), '#a83a2a', { lw: 0.8 });
}
function mechArm(ctx) {
  paint(ctx, rectPath(36, 0, 28, 10, 2), DARK, { lw: 1.4 });
  strokeLine(ctx, [[50, 10], [50, 34], [70, 54]], INK, 7); strokeLine(ctx, [[50, 10], [50, 34], [70, 54]], '#7a7e86', 4.6);
  paint(ctx, ellipsePath(50, 34, 5, 5), COPPER, { lw: 1.2 }); paint(ctx, ellipsePath(70, 54, 4, 4), COPPER, { lw: 1.2 });
  paint(ctx, P([[68, 58], [64, 74], [70, 70]]), '#8a929c', { lw: 1.1 }); paint(ctx, P([[74, 58], [80, 72], [74, 70]]), '#8a929c', { lw: 1.1 });
  shell(ctx, 72, 88, 0.8, BONE);
}
function woodFigure(ctx) {
  groundShadow(ctx, 50, 96, 22, 3.5);
  box(ctx, 34, 88, 32, 8, DARK);
  paint(ctx, rectPath(42, 64, 6, 24, 2), '#c8a070', { lw: 1.2 }); paint(ctx, rectPath(53, 64, 6, 24, 2), '#c8a070', { lw: 1.2 });
  paint(ctx, P([[38, 66], [38, 40], [50, 34], [62, 40], [62, 66]]), '#c8a070', { lw: 1.4 });
  ctx.save(); ctx.clip(P([[38, 66], [38, 40], [50, 34], [62, 40], [62, 66]])); woodGrain(ctx, 38, 34, 24, 32, artRng('woodfig'), { lines: 4 }); ctx.restore();
  paint(ctx, ellipsePath(50, 24, 9, 10), '#d8b080', { lw: 1.3 });
  for (const x of [34, 66]) dot(ctx, x, 44, 2.2, '#2a1a10', true, 0.6); // empty arm sockets
  strokeLine(ctx, [[44, 20], [56, 20]], 'rgba(40,20,8,0.5)', 0.8);
}
function tinFigure(ctx) {
  groundShadow(ctx, 50, 96, 22, 3.5);
  box(ctx, 34, 88, 32, 8, DARK);
  paint(ctx, rectPath(42, 66, 6, 22, 2), '#a8b0b8', { lw: 1.2 });
  paint(ctx, P([[38, 68], [36, 40], [50, 32], [64, 40], [62, 68]]), '#a8b0b8', { lw: 1.4, light: 0.4 });
  rivets(ctx, [[42, 44], [58, 44], [50, 60]]);
  paint(ctx, ellipsePath(50, 22, 9, 9), '#c8ccd2', { lw: 1.3, light: 0.4 });
  paint(ctx, P([[58, 22], [66, 14], [62, 26]]), '#c8ccd2', { lw: 1 });
  strokeLine(ctx, [[64, 40], [74, 50]], INK, 1.2); dot(ctx, 75, 51, 1.6, BRASS, true, 0.6);
}
function lantern(ctx) {
  strokeLine(ctx, [[50, 2], [50, 18]], INK, 1.6);
  paint(ctx, P([[38, 22], [50, 16], [62, 22]]), DARK, { lw: 1.3 });
  paint(ctx, rectPath(40, 22, 20, 30, 3), 'rgba(255,190,90,0.9)', { lw: 1.4, shade: 0.1, light: 0.4 });
  for (const x of [44, 50, 56]) strokeLine(ctx, [[x, 22], [x, 52]], DARK, 1.2);
  for (const y of [32, 42]) strokeLine(ctx, [[40, y], [60, y]], DARK, 1.1);
  paint(ctx, rectPath(38, 52, 24, 5, 1.5), DARK, { lw: 1.2 });
  paint(ctx, rectPath(20, 6, 4, 50, 1), IRON, { lw: 1 }); strokeLine(ctx, [[22, 8], [50, 8]], IRON, 2);
}
function safetyGate(ctx) {
  groundShadow(ctx, 50, 96, 40, 3);
  for (const x of [10, 86]) box(ctx, x, 20, 5, 76, '#2a2622');
  strokeLine(ctx, [[12, 24], [88, 24]], INK, 5); strokeLine(ctx, [[12, 24], [88, 24]], '#d8a030', 3.4);
  for (let k = 0; k < 8; k++) strokeLine(ctx, [[16 + k * 10, 24], [16 + k * 10, 90]], '#6a6e76', 2.2);
  for (let k = 0; k < 6; k++) { const x = 14 + k * 12; strokeLine(ctx, [[x, 58], [x + 10, 58]], k % 2 ? '#d8a030' : '#1a1410', 5); }
}
function hatch(ctx) {
  paint(ctx, ellipsePath(50, 56, 34, 34), IRON, { lw: 2, bounds: [16, 22, 68, 68], light: 0.35 });
  paint(ctx, ellipsePath(50, 56, 26, 26), '#4a4e56', { lw: 1.4 });
  rivets(ctx, Array.from({ length: 10 }, (_, i) => [50 + Math.cos(i * 0.628) * 30, 56 + Math.sin(i * 0.628) * 30]), 1.3);
  paint(ctx, ellipsePath(50, 56, 9, 9), 'rgba(0,0,0,0)', { lw: 3, shade: 0, light: 0 });
  strokeLine(ctx, [[41, 56], [59, 56]], '#a83a2a', 2.4); strokeLine(ctx, [[50, 47], [50, 65]], '#a83a2a', 2.4);
}
function boilerGauge(ctx) {
  paint(ctx, ellipsePath(50, 50, 30, 30), BRASS, { lw: 2, bounds: [20, 20, 60, 60] });
  paint(ctx, ellipsePath(50, 50, 24, 24), BONE, { lw: 1.4 });
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.8 + i * 0.175); strokeLine(ctx, [[50 + Math.cos(a) * 20, 50 + Math.sin(a) * 20], [50 + Math.cos(a) * 23, 50 + Math.sin(a) * 23]], i > 6 ? '#a82020' : INK, 1.2); }
  strokeLine(ctx, [[50, 50], [64, 40]], '#a82020', 1.8); dot(ctx, 50, 50, 2.4, DARK, true, 0.7);
}
function steamPuff(ctx) {
  for (const [x, y, r, a] of [[50, 70, 16, 0.5], [40, 50, 18, 0.42], [60, 36, 20, 0.34], [48, 20, 16, 0.26]]) dot(ctx, x, y, r, `rgba(236,232,226,${a})`, false);
}
function workBench(ctx) {
  groundShadow(ctx, 50, 96, 40, 4);
  box(ctx, 8, 48, 84, 8, '#6a4a32', 'afbench');
  for (const x of [12, 82]) box(ctx, x, 56, 6, 40, DARK);
  shell(ctx, 30, 40, 0.9, BONE); gear(ctx, 58, 40, 7, BRASS, 10); gear(ctx, 72, 42, 4, COPPER, 7);
  paint(ctx, polyPath([[40, 46], [52, 30], [55, 32], [44, 47]]), '#c8ccd2', { lw: 1 });
}

export const AF_PROP_SPRITES = [
  ['cut_af_body_rack', bodyRack], ['cut_af_hanging_shells', hangingShells], ['cut_af_gear_rack', gearRack], ['cut_af_spring_bin', springBin],
  ['cut_af_press', press], ['cut_af_broken_press', brokenPress], ['cut_af_tool_cabinet', toolCabinet], ['cut_af_key_crate', keyCrate],
  ['cut_af_scrap_bin', scrapBin], ['cut_af_mould', mould], ['cut_af_component_tray', componentTray], ['cut_af_mech_arm', mechArm],
  ['cut_af_wood_figure', woodFigure], ['cut_af_tin_figure', tinFigure], ['cut_af_lantern', lantern], ['cut_af_safety_gate', safetyGate],
  ['cut_af_hatch', hatch], ['cut_af_gauge', boilerGauge], ['cut_af_steam', steamPuff], ['cut_af_workbench', workBench],
];
