// Assembly Floor event illustrations (Dark Whimsical Illustrated: warm lamp light, brass, cloth and
// rough wood; not sci-fi). 160x100 units, one original scene per event, no text baked into the art.
import { smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, artRng, woodGrain } from './paint.js';

function backdrop(ctx, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, 100);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 160, 100);
  ctx.fillStyle = 'rgba(255,180,90,0.13)';
  ctx.beginPath(); ctx.ellipse(80, 38, 72, 40, 0, 0, Math.PI * 2); ctx.fill();
  // riveted plank floor
  ctx.fillStyle = 'rgba(46,30,18,0.9)'; ctx.fillRect(0, 84, 160, 16);
  for (let x = 6; x < 160; x += 24) { dot(ctx, x, 88, 0.9, '#a88850', false); dot(ctx, x, 96, 0.9, '#a88850', false); }
  // overhead pipe
  paint(ctx, rectPath(0, 6, 160, 5, 2), '#6a5236', { lw: 1, light: 0.4 });
  for (const x of [30, 90, 140]) paint(ctx, rectPath(x, 4, 4, 9, 1), '#8a6a40', { lw: 0.8 });
}
function gear(ctx, x, y, r, col, teeth = 12) {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2; const rr = i % 2 ? r * 0.8 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  paint(ctx, polyPath(pts), col, { lw: 1, light: 0.5 });
  dot(ctx, x, y, r * 0.3, '#3a2a14', true, 0.6);
}
function lamp(ctx, x, y) {
  strokeLine(ctx, [[x, 11], [x, y - 4]], '#2a1a0e', 0.8);
  paint(ctx, polyPath([[x - 5, y], [x + 5, y], [x + 3, y - 5], [x - 3, y - 5]]), '#8a6a40', { lw: 0.8 });
  dot(ctx, x, y + 1.5, 2.2, '#ffd890', false);
}

const SCENES = {
  event_af_conveyor(ctx) {
    backdrop(ctx, '#3a2a1c', '#18100a');
    lamp(ctx, 80, 26);
    paint(ctx, rectPath(14, 58, 132, 12, 5), '#3a2c22', { lw: 1.4, shade: 0.3 });
    for (let x = 20; x <= 140; x += 15) dot(ctx, x, 64, 4.4, '#7a6040', true, 0.8);
    // bolts of cloth and a half-built limb wedged under the rollers
    for (const [x, c] of [[42, '#9a4a5a'], [60, '#5a7a9a'], [78, '#c8a870']]) paint(ctx, ellipsePath(x, 52, 8, 6), c, { lw: 1, shade: 0.2 });
    paint(ctx, smoothPath([[96, 54], [112, 48], [124, 50], [118, 56], [100, 58]]), '#d8c0a0', { lw: 1.1, shade: 0.18 });
    stitches(ctx, [[100, 54], [118, 52]], '#7a4a2a', 0.8, [1.6, 1.2], false);
    strokeLine(ctx, [[128, 70], [134, 80]], '#2a1a0e', 2); strokeLine(ctx, [[24, 70], [20, 80]], '#2a1a0e', 2);
    gear(ctx, 140, 44, 7, '#b08a48');
  },
  event_af_exchange(ctx) {
    backdrop(ctx, '#2e2a22', '#141210');
    paint(ctx, rectPath(30, 18, 100, 64, 3), '#5a3e26', { bounds: [30, 18, 100, 64] });
    ctx.save(); ctx.clip(rectPath(30, 18, 100, 64, 3)); woodGrain(ctx, 30, 18, 100, 64, artRng('af_exchange'), { lines: 6 }); ctx.restore();
    for (const y of [34, 52, 70]) paint(ctx, rectPath(32, y, 96, 3, 1), '#3a2816', { lw: 0.8 });
    // springs on one side, cloth on the other, an empty slot between
    for (let i = 0; i < 3; i++) { const x = 42 + i * 10; strokeLine(ctx, [[x, 30], [x + 3, 27], [x - 3, 24], [x + 3, 21], [x, 19]], '#c8b080', 1.3); }
    for (const [x, c] of [[96, '#7a9ab0'], [108, '#b07a8a'], [120, '#9ab07a']]) paint(ctx, rectPath(x - 4, 40, 8, 11, 2), c, { lw: 0.9, shade: 0.2 });
    paint(ctx, rectPath(70, 58, 20, 10, 1), '#241810', { lw: 0.8 });
    paint(ctx, rectPath(56, 74, 48, 7, 1), '#e8d8b0', { lw: 0.8 }); // the label card (blank)
  },
  event_af_inspection(ctx) {
    backdrop(ctx, '#33281e', '#15100c');
    paint(ctx, rectPath(28, 60, 104, 10, 2), '#6a4a2c', { lw: 1.3, light: 0.3 });
    strokeLine(ctx, [[40, 70], [38, 84]], '#2a1a0e', 2.2); strokeLine(ctx, [[120, 70], [122, 84]], '#2a1a0e', 2.2);
    paint(ctx, rectPath(64, 54, 32, 6, 2), '#b09060', { lw: 1 }); // tray
    // brass arm with a magnifier, humming
    strokeLine(ctx, [[110, 60], [112, 34], [90, 26]], '#c8a050', 2.4);
    dot(ctx, 112, 34, 2.4, '#8a6a30', true, 0.8);
    paint(ctx, ellipsePath(84, 34, 11, 11), 'rgba(190,220,230,0.35)', { lw: 1.6 });
    for (const a of [0.3, 0.6, 0.9]) strokeLine(ctx, [[84 + Math.cos(a) * 14, 34 - Math.sin(a) * 14], [84 + Math.cos(a) * 18, 34 - Math.sin(a) * 18]], '#ffe0a0', 0.8);
    gear(ctx, 46, 54, 5, '#a8884c', 10);
    strokeLine(ctx, [[126, 56], [140, 52]], '#c8ccd2', 1.6); // loose screwdriver
  },
  event_af_cabinet(ctx) {
    backdrop(ctx, '#2c2420', '#120e0c');
    lamp(ctx, 46, 22);
    paint(ctx, rectPath(52, 20, 56, 64, 2), '#5a4a3a', { lw: 1.6, light: 0.25 });
    for (const [x, y] of [[56, 24], [104, 24], [56, 80], [104, 80], [80, 24], [80, 80]]) dot(ctx, x, y, 1.1, '#c8a050', false);
    // rolled schematics peeking out
    for (const [x, y, c] of [[62, 30, '#d8c8a0'], [70, 28, '#c8b890'], [94, 32, '#e0d0a8']]) paint(ctx, rectPath(x - 3, y - 12, 6, 14, 3), c, { lw: 0.8 });
    // the press lock with teeth
    paint(ctx, rectPath(72, 48, 16, 14, 2), '#8a7050', { lw: 1.2, light: 0.4 });
    for (let i = 0; i < 4; i++) paint(ctx, polyPath([[73 + i * 4, 62], [75 + i * 4, 66], [77 + i * 4, 62]]), '#d8d8d0', { lw: 0.6 });
    strokeLine(ctx, [[80, 48], [80, 40]], '#5a4630', 2);
  },
  event_af_steam(ctx) {
    backdrop(ctx, '#2a2a28', '#121210');
    paint(ctx, rectPath(20, 30, 14, 56, 3), '#6a5236', { lw: 1.2, light: 0.35 });
    paint(ctx, rectPath(20, 52, 70, 10, 4), '#7a5e3c', { lw: 1.2, light: 0.35 });
    // valve wheel + gauge
    paint(ctx, ellipsePath(62, 46, 9, 9), 'rgba(0,0,0,0)', { lw: 2 });
    strokeLine(ctx, [[53, 46], [71, 46]], '#b04a30', 1.6); strokeLine(ctx, [[62, 37], [62, 55]], '#b04a30', 1.6);
    paint(ctx, ellipsePath(96, 40, 9, 9), '#efe2c4', { lw: 1.4 });
    strokeLine(ctx, [[96, 40], [102, 35]], '#a02a1a', 1.2);
    ctx.save(); ctx.strokeStyle = '#c03a2a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(96, 40, 7, -0.9, -0.2); ctx.stroke(); ctx.restore();
    // warm steam
    for (let i = 0; i < 6; i++) paint(ctx, ellipsePath(92 + i * 8, 58 - i * 6, 7 + i * 2, 5 + i), `rgba(240,230,215,${0.32 - i * 0.04})`, { outline: false, shade: 0, light: 0, rim: false });
  },
  event_af_mannequins(ctx) {
    backdrop(ctx, '#2e2428', '#141012');
    strokeLine(ctx, [[10, 16], [150, 16]], '#5a4630', 2.2);
    for (const [x, c, sleeve] of [[40, '#7a5a6a', false], [80, '#5a6a7a', true], [120, '#6a7a5a', false]]) {
      strokeLine(ctx, [[x, 16], [x, 24]], '#3a2a1a', 1);
      paint(ctx, ellipsePath(x, 29, 5, 6), '#d8c4a8', { lw: 1, shade: 0.2 }); // faceless head
      paint(ctx, smoothPath([[x - 12, 38], [x + 12, 38], [x + 9, 66], [x - 9, 66]]), c, { lw: 1.2, shade: 0.25 });
      if (sleeve) { paint(ctx, smoothPath([[x + 11, 40], [x + 22, 52], [x + 18, 56], [x + 9, 46]]), c, { lw: 1 }); stitches(ctx, [[x + 12, 43], [x + 20, 53]], '#ffe8b0', 0.9, [1.6, 1.1], false); }
      strokeLine(ctx, [[x, 66], [x, 80]], '#3a2a1a', 1.4);
    }
  },
  event_af_ledger(ctx) {
    backdrop(ctx, '#30261c', '#14100a');
    lamp(ctx, 112, 24);
    paint(ctx, polyPath([[60, 84], [100, 84], [92, 60], [68, 60]]), '#5a3e26', { lw: 1.4, light: 0.25 }); // lectern
    paint(ctx, polyPath([[44, 60], [80, 52], [116, 60], [80, 66]]), '#efe2c4', { lw: 1.3 });
    strokeLine(ctx, [[80, 52], [80, 66]], '#8a7050', 1);
    for (let i = 0; i < 4; i++) { strokeLine(ctx, [[52 + i * 2, 58 + i * 1.5 - 1], [74, 54 + i * 2]], 'rgba(60,40,20,0.5)', 0.6); }
    gear(ctx, 98, 58, 3.4, '#8a6a40', 8); // margin doodle
    strokeLine(ctx, [[104, 56], [110, 52]], 'rgba(60,40,20,0.6)', 0.6);
    paint(ctx, rectPath(78, 64, 4, 14, 1), '#9a2a2a', { lw: 0.6 }); // bookmark ribbon
  },
  event_af_arm(ctx) {
    backdrop(ctx, '#2c2620', '#12100c');
    paint(ctx, rectPath(10, 14, 140, 5, 1), '#5a4630', { lw: 1 }); // rail
    paint(ctx, rectPath(88, 18, 14, 8, 2), '#7a6040', { lw: 1 });
    // segmented arm hanging, cracked joint, good plating
    paint(ctx, rectPath(91, 26, 8, 26, 3), '#b8a070', { lw: 1.2, light: 0.45 });
    dot(ctx, 95, 54, 4.4, '#6a5236', true, 1);
    strokeLine(ctx, [[93, 51], [96, 54], [94, 57]], '#1a0e06', 0.9); // crack
    paint(ctx, polyPath([[95, 56], [70, 70], [66, 66], [91, 52]]), '#b8a070', { lw: 1.2, light: 0.45 });
    paint(ctx, polyPath([[66, 66], [56, 64], [58, 72], [68, 72]]), '#8a7050', { lw: 1 }); // claw
    for (const [x, y] of [[94, 30], [94, 44], [80, 62]]) dot(ctx, x, y, 0.9, '#e0c890', false);
    // twitch lines
    for (const d of [0, 4]) strokeLine(ctx, [[48 - d, 60 + d], [44 - d, 58 + d]], '#ffe0a0', 0.7);
    paint(ctx, rectPath(120, 72, 18, 10, 1), '#6a4a2c', { lw: 1 }); // spare wood
  },
};

export const AF_EVENT_SCENES = SCENES;
