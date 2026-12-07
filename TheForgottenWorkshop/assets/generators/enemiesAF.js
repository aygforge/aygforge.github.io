// Phase 07 Assembly Floor roster art (Dark Whimsical Illustrated: brass, copper, riveted iron, warm
// lamp eyes, wooden toy bodies half-finished on the line). Same contract as enemies.js / enemiesP4.js:
// 100x100 units, feet ~y97, BASE layer shows the scar left when the mechanism layer is disabled, one
// layer per mechanism (the layer name = mechanism `layer` in data/enemies/assembly_floor.json).
import { smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, groundShadow, artRng, woodGrain, INK } from './paint.js';

const P = (pts) => smoothPath(pts);
const BRASS = '#b8893a', COPPER = '#b0663c', IRON = '#5e626a', DARK = '#34363c', WOOD = '#9a6a3a', LAMP = '#ffb04a', BONE = '#e8d8b8';

export const gear = (ctx, x, y, r, col = BRASS, teeth = 10, hub = '#3a2a14') => {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2; const rr = i % 2 ? r * 0.78 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  paint(ctx, polyPath(pts), col, { lw: 1.2, light: 0.4, bounds: [x - r, y - r, r * 2, r * 2] });
  paint(ctx, ellipsePath(x, y, r * 0.48, r * 0.48), 'rgba(0,0,0,0)', { lw: 0.9, shade: 0, light: 0 });
  dot(ctx, x, y, r * 0.24, hub, true, 0.8);
};
const rivets = (ctx, pts, r = 1.1) => { for (const [x, y] of pts) dot(ctx, x, y, r, '#d8c08a', true, 0.6); };
const lampEye = (ctx, x, y, r = 3.2) => {
  dot(ctx, x, y, r * 2.2, 'rgba(255,170,70,0.22)', false);
  dot(ctx, x, y, r, LAMP, true, 1);
  dot(ctx, x - r * 0.3, y - r * 0.3, r * 0.35, '#fff2c8', false);
};
const legs = (ctx, xs, top = 80, col = IRON) => { for (const x of xs) { paint(ctx, rectPath(x, top, 7, 96 - top, 2), col, { lw: 1.3 }); paint(ctx, rectPath(x - 1.5, 93, 10, 4, 1.5), DARK, { lw: 1.1 }); } };
const pipe = (ctx, pts, col = COPPER, lw = 4) => { strokeLine(ctx, pts, INK, lw + 1.6, true); strokeLine(ctx, pts, col, lw, true); strokeLine(ctx, pts, 'rgba(255,230,190,0.35)', lw * 0.3, true); };
const plate = (ctx, x, y, w, h, col = IRON, r = 3) => { const p = rectPath(x, y, w, h, r); paint(ctx, p, col, { bounds: [x, y, w, h], light: 0.3 }); return p; };
const scar = (ctx, x, y, w = 10) => { paint(ctx, ellipsePath(x, y, w / 2, w / 3), '#2a1e16', { lw: 1, shade: 0, light: 0 }); strokeLine(ctx, [[x - w / 2.5, y], [x + w / 2.5, y + 1]], '#5a4630', 0.8); };

// ------------------------------------------------------------------ AF-N01 Cogwheel Scout (small, fast)
const scout = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 26, 3.5);
    paint(ctx, ellipsePath(50, 84, 12, 12), DARK, { lw: 1.5 });
    scar(ctx, 50, 84, 12);
    const body = P([[30, 74], [34, 52], [50, 44], [66, 52], [70, 74], [50, 80]]);
    paint(ctx, body, BRASS, { bounds: [30, 44, 40, 36] });
    rivets(ctx, [[36, 70], [64, 70], [50, 50]]);
    paint(ctx, P([[40, 44], [44, 30], [56, 30], [60, 44]]), IRON, { lw: 1.5 });
    lampEye(ctx, 50, 38, 3.6);
    strokeLine(ctx, [[50, 30], [52, 20]], INK, 1.4); dot(ctx, 52, 19, 2, '#c8463a', true, 0.8);
    paint(ctx, P([[30, 60], [20, 64], [18, 70], [26, 70]]), IRON, { lw: 1.3 });
    paint(ctx, P([[70, 60], [80, 64], [82, 70], [74, 70]]), IRON, { lw: 1.3 });
  },
  drive(ctx) { gear(ctx, 50, 84, 13, BRASS, 12); gear(ctx, 32, 88, 7, COPPER, 8); gear(ctx, 68, 88, 7, COPPER, 8); },
};

// ------------------------------------------------------------------ AF-N02 Rivet Soldier (defender)
const rivetSoldier = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 24, 3.5);
    legs(ctx, [38, 55], 76);
    const torso = P([[34, 78], [32, 46], [50, 38], [68, 46], [66, 78]]);
    paint(ctx, torso, '#4a5a6e', { bounds: [32, 38, 36, 40] });
    strokeLine(ctx, [[50, 42], [50, 76]], '#2a3442', 1.2);
    paint(ctx, ellipsePath(50, 30, 10, 10), WOOD, { bounds: [40, 20, 20, 20] });
    paint(ctx, P([[38, 26], [42, 14], [58, 14], [62, 26]]), IRON, { lw: 1.6 });
    rivets(ctx, [[42, 22], [50, 18], [58, 22]]);
    lampEye(ctx, 46, 31, 2.2); lampEye(ctx, 55, 31, 2.2);
    paint(ctx, P([[66, 50], [78, 58], [80, 72], [72, 72], [68, 60]]), '#4a5a6e', { lw: 1.4 });
    paint(ctx, rectPath(76, 44, 6, 32, 2), DARK, { lw: 1.3 });
    scar(ctx, 30, 60, 9);
  },
  plating(ctx) {
    const p = plate(ctx, 14, 42, 26, 40, '#8a929c', 5);
    ctx.save(); ctx.clip(p); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(14, 46, 26, 4); ctx.restore();
    rivets(ctx, [[18, 46], [36, 46], [18, 78], [36, 78], [27, 62]], 1.5);
    paint(ctx, rectPath(36, 50, 28, 6, 2), '#8a929c', { lw: 1.1 });
    rivets(ctx, [[40, 53], [50, 53], [60, 53]]);
  },
};

// ------------------------------------------------------------------ AF-N03 Spring Hopper
const hopper = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 22, 3.5);
    paint(ctx, rectPath(34, 90, 32, 6, 2), DARK, { lw: 1.3 });
    paint(ctx, rectPath(46, 66, 8, 24, 2), '#4a3a2a', { lw: 1.2 });
    scar(ctx, 50, 78, 10);
    const body = P([[32, 66], [30, 42], [50, 30], [70, 42], [68, 66]]);
    paint(ctx, body, '#6a8a5a', { bounds: [30, 30, 40, 36] });
    paint(ctx, ellipsePath(50, 54, 10, 8), '#e0d0a0', { lw: 1.2 });
    lampEye(ctx, 42, 42, 3); lampEye(ctx, 58, 42, 3);
    paint(ctx, P([[36, 34], [30, 16], [38, 26]]), '#6a8a5a', { lw: 1.3 }); paint(ctx, P([[64, 34], [70, 16], [62, 26]]), '#6a8a5a', { lw: 1.3 });
  },
  spring(ctx) {
    for (let i = 0; i < 6; i++) { const y = 68 + i * 3.6; strokeLine(ctx, [[38, y], [62, y + 1.8], [38, y + 3.6]], INK, 3.2); strokeLine(ctx, [[38, y], [62, y + 1.8], [38, y + 3.6]], '#c8ccd2', 1.8); }
  },
};

// ------------------------------------------------------------------ AF-N04 Stitching Automaton
const automaton = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 26, 3.5);
    legs(ctx, [36, 57], 78, WOOD);
    const body = P([[30, 80], [28, 44], [50, 34], [72, 44], [70, 80]]);
    paint(ctx, body, '#7a4a5a', { bounds: [28, 34, 44, 46] });
    stitches(ctx, [[30, 60], [50, 64], [70, 60]], BONE, 1, [1.6, 1.2]);
    paint(ctx, ellipsePath(50, 26, 11, 10), BONE, { bounds: [39, 16, 22, 20] });
    lampEye(ctx, 46, 26, 2.4); dot(ctx, 55, 26, 2.4, '#2a2a3a', true, 0.8);
    stitches(ctx, [[44, 32], [50, 34], [56, 32]], '#5a2a3a', 1, [1.2, 0.9]);
    scar(ctx, 68, 52, 9);
    paint(ctx, P([[30, 50], [18, 60], [16, 70], [24, 68], [32, 58]]), '#7a4a5a', { lw: 1.3 });
  },
  sewing(ctx) {
    paint(ctx, rectPath(62, 40, 26, 12, 3), DARK, { lw: 1.4, light: 0.45 });
    strokeLine(ctx, [[66, 44], [84, 44]], BRASS, 1.2);
    paint(ctx, rectPath(80, 52, 5, 14, 1), '#8a8a90', { lw: 1.1 });
    strokeLine(ctx, [[82.5, 66], [82.5, 76]], '#e0e4ea', 1);
    paint(ctx, ellipsePath(64, 46, 4, 5), BRASS, { lw: 1.1 });
    strokeLine(ctx, [[64, 41], [70, 30], [86, 34]], '#c8463a', 0.8, true);
  },
};

// ------------------------------------------------------------------ AF-N05 Conveyor Crawler
const crawler = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 40, 4);
    paint(ctx, rectPath(14, 78, 72, 16, 7), DARK, { lw: 1.5 });
    scar(ctx, 50, 86, 24);
    const shell = P([[18, 78], [22, 56], [50, 46], [78, 56], [82, 78]]);
    paint(ctx, shell, '#7a5a3a', { bounds: [18, 46, 64, 32] });
    ctx.save(); ctx.clip(shell); woodGrain(ctx, 18, 46, 64, 32, artRng('crawlerShell'), { lines: 5 }); ctx.restore();
    paint(ctx, rectPath(70, 52, 18, 16, 4), IRON, { lw: 1.4 });
    lampEye(ctx, 80, 58, 2.6);
    for (const x of [30, 44, 58]) paint(ctx, rectPath(x, 50, 8, 5, 1.5), BRASS, { lw: 1 });
  },
  belt(ctx) {
    paint(ctx, rectPath(12, 78, 76, 17, 8), '#2a2622', { lw: 1.6 });
    for (let i = 0; i < 12; i++) strokeLine(ctx, [[16 + i * 6, 79], [16 + i * 6, 94]], '#5a524a', 1.4);
    for (const x of [21, 50, 79]) gear(ctx, x, 86.5, 6, COPPER, 8);
  },
};

// ------------------------------------------------------------------ AF-N06 Pressure Doll
const pressureDoll = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 24, 3.5);
    paint(ctx, rectPath(40, 78, 7, 18, 3), BONE, { lw: 1.3 }); paint(ctx, rectPath(53, 78, 7, 18, 3), BONE, { lw: 1.3 });
    const dress = P([[36, 46], [64, 46], [74, 82], [26, 82]]);
    paint(ctx, dress, '#6a7a8a', { bounds: [26, 46, 48, 36] });
    paint(ctx, ellipsePath(50, 64, 11, 12), COPPER, { bounds: [39, 52, 22, 24] });
    rivets(ctx, [[42, 58], [58, 58], [42, 70], [58, 70]]);
    paint(ctx, ellipsePath(50, 30, 13, 13), '#f0e2d0', { bounds: [37, 17, 26, 26] });
    for (const x of [44, 56]) { strokeLine(ctx, [[x - 2, 29], [x + 2, 33]], '#2a1010', 1.2); strokeLine(ctx, [[x + 2, 29], [x - 2, 33]], '#2a1010', 1.2); }
    paint(ctx, ellipsePath(50, 38, 2.6, 1.6), '#a83a3a', { lw: 0.7 });
    scar(ctx, 66, 34, 8);
  },
  valve(ctx) {
    pipe(ctx, [[58, 54], [70, 40], [70, 24]], COPPER, 3.6);
    paint(ctx, ellipsePath(70, 20, 8, 3.2), '#c84a3a', { lw: 1.3 });
    strokeLine(ctx, [[62, 20], [78, 20]], INK, 1.4);
    paint(ctx, ellipsePath(70, 30, 6, 6), BONE, { lw: 1.2 });
    strokeLine(ctx, [[70, 30], [73, 27]], '#a82020', 1.1);
    for (let i = 0; i < 3; i++) dot(ctx, 78 + i * 4, 14 - i * 4, 2.6 + i, 'rgba(230,226,220,0.45)', false);
  },
};

// ------------------------------------------------------------------ AF-N07 Gear Technician
const technician = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 22, 3.5);
    legs(ctx, [40, 54], 80, DARK);
    const coat = P([[34, 82], [33, 50], [50, 42], [67, 50], [66, 82]]);
    paint(ctx, coat, '#5a6a4a', { bounds: [33, 42, 34, 40] });
    paint(ctx, rectPath(42, 58, 16, 12, 2), '#4a5a3a', { lw: 1.1 });
    paint(ctx, ellipsePath(50, 32, 11, 11), WOOD, { bounds: [39, 21, 22, 22] });
    paint(ctx, P([[38, 30], [40, 18], [60, 18], [62, 30]]), '#8a6a3a', { lw: 1.4 });
    paint(ctx, ellipsePath(46, 33, 4, 4), '#d8e0e8', { lw: 1.2 }); paint(ctx, ellipsePath(55, 33, 4, 4), '#d8e0e8', { lw: 1.2 });
    dot(ctx, 46, 33, 1.4, LAMP, false); dot(ctx, 55, 33, 1.4, LAMP, false);
    scar(ctx, 30, 70, 8);
  },
  toolkit(ctx) {
    paint(ctx, rectPath(16, 64, 22, 16, 3), '#a83a2a', { lw: 1.4 });
    strokeLine(ctx, [[20, 64], [22, 58], [32, 58], [34, 64]], INK, 1.4);
    paint(ctx, polyPath([[66, 52], [84, 34], [88, 38], [70, 56]]), '#c8ccd2', { lw: 1.2, light: 0.5 });
    paint(ctx, P([[82, 30], [92, 30], [92, 38], [86, 40]]), '#c8ccd2', { lw: 1.1 });
    gear(ctx, 27, 72, 4, BRASS, 8);
  },
};

// ------------------------------------------------------------------ AF-N08 Assembly Claw
const claw = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 26, 3.5);
    paint(ctx, rectPath(30, 82, 40, 14, 3), DARK, { lw: 1.5 });
    paint(ctx, rectPath(42, 50, 16, 32, 2), IRON, { lw: 1.4, bounds: [42, 50, 16, 32] });
    rivets(ctx, [[45, 56], [55, 56], [45, 76], [55, 76]]);
    paint(ctx, ellipsePath(50, 46, 9, 7), BRASS, { lw: 1.4 });
    lampEye(ctx, 50, 46, 3);
    scar(ctx, 58, 36, 10);
  },
  joint(ctx) {
    pipe(ctx, [[50, 44], [62, 26], [78, 22]], '#7a7e86', 5);
    paint(ctx, ellipsePath(62, 26, 5, 5), COPPER, { lw: 1.3 });
    paint(ctx, rectPath(56, 30, 4, 14, 1.5), '#c8ccd2', { lw: 1, light: 0.5 });
    paint(ctx, P([[76, 16], [92, 12], [94, 18], [82, 24]]), '#8a929c', { lw: 1.3 });
    paint(ctx, P([[78, 26], [94, 34], [90, 38], [78, 30]]), '#8a929c', { lw: 1.3 });
    rivets(ctx, [[80, 18], [82, 28]]);
  },
};

// ------------------------------------------------------------------ AF-N09 Clockwork Twins (ONE target)
const twins = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 34, 3.5);
    paint(ctx, rectPath(14, 90, 72, 6, 2), WOOD, { lw: 1.3 });
    for (const [x, col] of [[30, '#3f6e8a'], [70, '#8a3f4a']]) {
      legs(ctx, [x - 8, x + 1], 78, IRON);
      paint(ctx, P([[x - 12, 80], [x - 12, 50], [x, 44], [x + 12, 50], [x + 12, 80]]), col, { bounds: [x - 12, 44, 24, 36] });
      paint(ctx, ellipsePath(x, 34, 9, 9), '#f0e2d0', { bounds: [x - 9, 25, 18, 18] });
      lampEye(ctx, x - 3, 34, 1.8); lampEye(ctx, x + 3, 34, 1.8);
      paint(ctx, P([[x - 10, 28], [x, 18], [x + 10, 28]]), col, { lw: 1.2 });
    }
    paint(ctx, rectPath(42, 62, 16, 4, 1.5), IRON, { lw: 1 });
    scar(ctx, 50, 56, 8);
  },
  syncgear(ctx) { gear(ctx, 50, 56, 10, BRASS, 12); gear(ctx, 40, 66, 5, COPPER, 8); gear(ctx, 60, 66, 5, COPPER, 8); strokeLine(ctx, [[30, 58], [40, 56]], INK, 1.2); strokeLine(ctx, [[60, 56], [70, 58]], INK, 1.2); },
};

// ------------------------------------------------------------------ AF-N10 Heavy Press Guardian
const pressGuardian = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 36, 4);
    paint(ctx, rectPath(18, 84, 64, 12, 3), DARK, { lw: 1.6 });
    const body = rectPath(22, 40, 56, 44, 5);
    paint(ctx, body, '#6a5a4a', { bounds: [22, 40, 56, 44] });
    ctx.save(); ctx.clip(body); woodGrain(ctx, 22, 40, 56, 44, artRng('pressGuard'), { lines: 6 }); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(body);
    for (const x of [24, 70]) paint(ctx, rectPath(x, 40, 6, 44, 2), IRON, { lw: 1.2 });
    lampEye(ctx, 40, 54, 3.2); lampEye(ctx, 60, 54, 3.2);
    paint(ctx, rectPath(36, 64, 28, 6, 2), '#2a1e16', { lw: 1 });
    scar(ctx, 50, 32, 14);
  },
  motor(ctx) {
    paint(ctx, rectPath(28, 10, 44, 30, 4), IRON, { lw: 1.6, bounds: [28, 10, 44, 30] });
    rivets(ctx, [[32, 14], [68, 14], [32, 36], [68, 36]], 1.4);
    gear(ctx, 50, 24, 9, BRASS, 12);
    pipe(ctx, [[72, 18], [84, 18], [84, 50]], COPPER, 3);
    paint(ctx, rectPath(30, 38, 40, 4, 1.5), '#c8ccd2', { lw: 1, light: 0.5 });
  },
};

// ------------------------------------------------------------------ supports (base only)
const rivetDrone = (ctx) => {
  groundShadow(ctx, 50, 96, 16, 2.5, 0.3);
  strokeLine(ctx, [[50, 30], [50, 20]], INK, 1.2); strokeLine(ctx, [[34, 18], [66, 18]], INK, 2); strokeLine(ctx, [[34, 18], [66, 18]], '#c8ccd2', 1);
  paint(ctx, ellipsePath(50, 44, 16, 13), IRON, { bounds: [34, 31, 32, 26] });
  rivets(ctx, [[40, 40], [60, 40], [50, 54]]);
  lampEye(ctx, 50, 44, 3);
  paint(ctx, rectPath(46, 56, 8, 8, 2), DARK, { lw: 1.1 });
};
const repairDrone = (ctx) => {
  groundShadow(ctx, 50, 96, 16, 2.5, 0.3);
  strokeLine(ctx, [[36, 22], [64, 22]], INK, 2); strokeLine(ctx, [[50, 22], [50, 32]], INK, 1.2);
  paint(ctx, ellipsePath(50, 46, 15, 13), '#d8d0b8', { bounds: [35, 33, 30, 26] });
  paint(ctx, rectPath(44, 42, 12, 4, 1), '#c84a3a', { lw: 0.8 }); paint(ctx, rectPath(48, 38, 4, 12, 1), '#c84a3a', { lw: 0.8 });
  strokeLine(ctx, [[60, 54], [70, 64], [74, 60]], '#c8ccd2', 1.4);
};
const gearGuard = (ctx) => {
  groundShadow(ctx, 50, 96, 20, 3);
  legs(ctx, [40, 53], 82, DARK);
  gear(ctx, 50, 58, 22, BRASS, 14);
  paint(ctx, ellipsePath(50, 58, 9, 9), IRON, { lw: 1.2 });
  lampEye(ctx, 50, 58, 2.6);
};
const springRunner = (ctx) => {
  groundShadow(ctx, 50, 96, 16, 2.5);
  for (let i = 0; i < 4; i++) { const y = 78 + i * 4; strokeLine(ctx, [[42, y], [58, y + 2], [42, y + 4]], '#c8ccd2', 1.6); }
  paint(ctx, P([[36, 78], [36, 56], [50, 48], [64, 56], [64, 78]]), '#c8863a', { bounds: [36, 48, 28, 30] });
  lampEye(ctx, 50, 62, 2.8);
  paint(ctx, P([[40, 50], [34, 38], [44, 46]]), '#c8863a', { lw: 1.1 }); paint(ctx, P([[60, 50], [66, 38], [56, 46]]), '#c8863a', { lw: 1.1 });
};

// ------------------------------------------------------------------ Elite: The Line Supervisor
const supervisor = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 30, 4);
    legs(ctx, [36, 57], 76, DARK);
    const coat = P([[28, 80], [30, 40], [50, 32], [70, 40], [72, 80]]);
    paint(ctx, coat, '#4a3a5a', { bounds: [28, 32, 44, 48] });
    for (const y of [48, 58, 68]) dot(ctx, 50, y, 1.6, BRASS, true, 0.7);
    paint(ctx, ellipsePath(50, 24, 11, 11), '#d8c8a8', { bounds: [39, 13, 22, 22] });
    paint(ctx, P([[36, 18], [40, 6], [60, 6], [64, 18]]), DARK, { lw: 1.5 }); paint(ctx, rectPath(34, 16, 32, 4, 1.5), DARK, { lw: 1.2 });
    lampEye(ctx, 46, 25, 2.4); lampEye(ctx, 55, 25, 2.4);
    strokeLine(ctx, [[44, 31], [56, 31]], '#3a2020', 1.2);
    paint(ctx, P([[70, 46], [82, 54], [84, 64], [78, 64]]), '#4a3a5a', { lw: 1.3 });
    scar(ctx, 30, 52, 9); scar(ctx, 66, 44, 7);
  },
  commandgear(ctx) {
    gear(ctx, 22, 44, 11, BRASS, 12);
    strokeLine(ctx, [[22, 33], [22, 22]], INK, 1.3); dot(ctx, 22, 20, 2.6, '#c8463a', true, 0.8);
    pipe(ctx, [[32, 44], [40, 46]], COPPER, 2.4);
  },
  frame(ctx) {
    paint(ctx, rectPath(32, 40, 36, 6, 2), '#8a929c', { lw: 1.2 });
    paint(ctx, rectPath(30, 70, 40, 6, 2), '#8a929c', { lw: 1.2 });
    rivets(ctx, [[36, 43], [50, 43], [64, 43], [34, 73], [50, 73], [66, 73]]);
    paint(ctx, polyPath([[80, 62], [92, 22], [96, 24], [84, 64]]), DARK, { lw: 1.3 });
    paint(ctx, ellipsePath(93, 22, 4, 4), BRASS, { lw: 1.1 });
  },
};

// ------------------------------------------------------------------ Elite: The Press Warden
const warden = {
  base(ctx) {
    groundShadow(ctx, 50, 96, 38, 4);
    legs(ctx, [26, 40, 54, 68], 82, DARK);
    const body = rectPath(20, 44, 60, 40, 6);
    paint(ctx, body, '#5a4a3e', { bounds: [20, 44, 60, 40] });
    ctx.save(); ctx.clip(body); woodGrain(ctx, 20, 44, 60, 40, artRng('warden'), { lines: 5 }); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(body);
    lampEye(ctx, 38, 56, 3.4); lampEye(ctx, 62, 56, 3.4);
    rivets(ctx, [[24, 48], [76, 48], [24, 80], [76, 80]], 1.4);
    scar(ctx, 50, 36, 14); scar(ctx, 50, 72, 16);
  },
  pump(ctx) {
    paint(ctx, rectPath(32, 8, 36, 30, 4), IRON, { lw: 1.6, bounds: [32, 8, 36, 30] });
    paint(ctx, ellipsePath(50, 22, 9, 9), COPPER, { lw: 1.3 });
    paint(ctx, ellipsePath(50, 22, 6, 6), BONE, { lw: 1 });
    strokeLine(ctx, [[50, 22], [54, 18]], '#a82020', 1.2);
    pipe(ctx, [[32, 20], [16, 20], [16, 48]], COPPER, 3.4); pipe(ctx, [[68, 20], [84, 20], [84, 48]], COPPER, 3.4);
  },
  jaw(ctx) {
    paint(ctx, P([[26, 66], [74, 66], [78, 76], [22, 76]]), '#8a929c', { lw: 1.5 });
    for (let i = 0; i < 9; i++) paint(ctx, polyPath([[28 + i * 5.2, 66], [30.6 + i * 5.2, 60], [33.2 + i * 5.2, 66]]), BONE, { lw: 0.8 });
    rivets(ctx, [[28, 72], [72, 72]], 1.3);
  },
};

// ------------------------------------------------------------------ Boss: The Assembly Foreman
const foreman = {
  base(ctx) {
    groundShadow(ctx, 50, 97, 44, 4);
    paint(ctx, rectPath(10, 86, 80, 11, 3), DARK, { lw: 1.7 });
    const body = P([[22, 86], [20, 44], [36, 30], [64, 30], [80, 44], [78, 86]]);
    paint(ctx, body, '#6a4a32', { bounds: [20, 30, 60, 56] });
    ctx.save(); ctx.clip(body); woodGrain(ctx, 20, 30, 60, 56, artRng('foreman'), { lines: 7 }); ctx.restore();
    ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke(body);
    paint(ctx, ellipsePath(50, 22, 12, 10), BRASS, { bounds: [38, 12, 24, 20] });
    paint(ctx, rectPath(38, 8, 24, 5, 2), DARK, { lw: 1.2 });
    lampEye(ctx, 44, 22, 3); lampEye(ctx, 56, 22, 3);
    strokeLine(ctx, [[42, 28], [58, 28]], '#2a1e16', 1.4);
    scar(ctx, 84, 46, 12); scar(ctx, 50, 80, 20); scar(ctx, 50, 52, 12); scar(ctx, 18, 50, 10);
  },
  arm(ctx) {
    pipe(ctx, [[76, 44], [88, 34], [92, 20]], '#7a7e86', 6);
    paint(ctx, ellipsePath(88, 34, 5, 5), COPPER, { lw: 1.3 });
    paint(ctx, rectPath(84, 6, 16, 14, 2), DARK, { lw: 1.4 });
    paint(ctx, rectPath(82, 4, 20, 4, 1.5), '#8a929c', { lw: 1 });
  },
  conveyor(ctx) {
    paint(ctx, rectPath(14, 76, 72, 10, 5), '#2a2622', { lw: 1.6 });
    for (let i = 0; i < 12; i++) strokeLine(ctx, [[18 + i * 6, 77], [18 + i * 6, 85]], '#5a524a', 1.2);
    for (const x of [20, 50, 80]) gear(ctx, x, 81, 4.6, COPPER, 8);
    paint(ctx, rectPath(28, 68, 10, 8, 1.5), WOOD, { lw: 1 }); paint(ctx, rectPath(60, 69, 8, 7, 1.5), '#c8ccd2', { lw: 1 });
  },
  chamber(ctx) {
    paint(ctx, ellipsePath(50, 54, 14, 14), COPPER, { bounds: [36, 40, 28, 28] });
    rivets(ctx, [[40, 46], [60, 46], [40, 62], [60, 62], [50, 41], [50, 67]], 1.2);
    paint(ctx, ellipsePath(50, 54, 7, 7), BONE, { lw: 1.1 });
    strokeLine(ctx, [[50, 54], [54, 50]], '#a82020', 1.3);
    pipe(ctx, [[36, 54], [26, 54], [26, 36]], COPPER, 3);
  },
  console(ctx) {
    paint(ctx, rectPath(6, 42, 22, 18, 2), '#3a4a3a', { lw: 1.4 });
    for (let i = 0; i < 3; i++) dot(ctx, 11 + i * 6, 48, 1.6, ['#c8463a', LAMP, '#6ac86a'][i], true, 0.6);
    for (let i = 0; i < 3; i++) strokeLine(ctx, [[10 + i * 6, 54], [10 + i * 6, 57]], '#c8ccd2', 1.2);
    strokeLine(ctx, [[16, 42], [16, 32]], INK, 1.3); dot(ctx, 16, 31, 2.2, LAMP, true, 0.7);
  },
  phase2(ctx) { for (const [x, y] of [[30, 36], [70, 34], [60, 70]]) for (let i = 0; i < 3; i++) dot(ctx, x + i * 3, y - i * 5, 2.4 + i * 1.2, 'rgba(235,230,224,0.42)', false); strokeLine(ctx, [[24, 60], [32, 66], [28, 74]], '#2a1408', 1.2); },
  phase3(ctx) { dot(ctx, 50, 54, 16, 'rgba(255,90,40,0.28)', false); for (const [x, y] of [[44, 22], [56, 22]]) dot(ctx, x, y, 4.2, 'rgba(255,70,40,0.55)', false); strokeLine(ctx, [[70, 60], [76, 70], [72, 78]], '#2a1408', 1.3); },
};

const L = (layers, order, pivot, broken, overlays = []) => ({ layers, order, pivot, broken, overlays });
const B = (fn) => ({ layers: { base: fn }, order: [], broken: {}, pivot: {} });
/** Assembly Floor atlas entries (art id -> layered definition). */
export const AF_ENEMIES = {
  enemy_cogwheel_scout: L(scout, ['drive'], { drive: [50, 84] }, { drive: 'snap' }),
  enemy_rivet_soldier: L(rivetSoldier, ['plating'], { plating: [27, 62] }, { plating: 'dent' }),
  enemy_spring_hopper: L(hopper, ['spring'], { spring: [50, 78] }, { spring: 'bend' }),
  enemy_stitching_automaton: L(automaton, ['sewing'], { sewing: [74, 48] }, { sewing: 'snap' }),
  enemy_conveyor_crawler: L(crawler, ['belt'], { belt: [50, 86] }, { belt: 'tear' }),
  enemy_pressure_doll: L(pressureDoll, ['valve'], { valve: [68, 30] }, { valve: 'bend' }),
  enemy_gear_technician: L(technician, ['toolkit'], { toolkit: [27, 70] }, { toolkit: 'dent' }),
  enemy_assembly_claw: L(claw, ['joint'], { joint: [62, 28] }, { joint: 'snap' }),
  enemy_clockwork_twins: L(twins, ['syncgear'], { syncgear: [50, 58] }, { syncgear: 'crack' }),
  enemy_heavy_press_guardian: L(pressGuardian, ['motor'], { motor: [50, 24] }, { motor: 'dent' }),
  enemy_rivet_drone: B(rivetDrone),
  enemy_repair_drone: B(repairDrone),
  enemy_gear_guard: B(gearGuard),
  enemy_spring_runner: B(springRunner),
  enemy_line_supervisor: L(supervisor, ['commandgear', 'frame'], { commandgear: [22, 44], frame: [50, 56] }, { commandgear: 'snap', frame: 'dent' }),
  enemy_press_warden: L(warden, ['pump', 'jaw'], { pump: [50, 22], jaw: [50, 70] }, { pump: 'dent', jaw: 'crack' }),
  enemy_assembly_foreman: L(foreman, ['conveyor', 'chamber', 'console', 'arm', 'phase2', 'phase3'], { conveyor: [50, 81], chamber: [50, 54], console: [16, 50], arm: [88, 30], phase2: [50, 50], phase3: [50, 50] },
    { conveyor: 'tear', chamber: 'dent', console: 'crack', arm: 'snap' }, ['phase2', 'phase3']),
};
for (const v of Object.values(AF_ENEMIES)) v.biome = 'assembly_floor';
