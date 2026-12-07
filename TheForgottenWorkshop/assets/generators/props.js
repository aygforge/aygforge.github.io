// Illustrated cutout prop + badge atlas (alpha sprites). Each sprite is authored in a 100x100
// unit cell; the atlas manifest gives UV rects. No text is baked into any sprite.
import {
  makeCanvas, artRng, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine,
  stitches, dot, groundShadow, grain, shadeHex, INK, woodGrain,
} from './paint.js';
import { AF_PROP_SPRITES } from './propsAssembly.js';

const P = (pts) => smoothPath(pts);

// ---------- props ----------
function teddy(ctx) {
  groundShadow(ctx, 50, 95, 36, 6);
  // legs
  paint(ctx, ellipsePath(32, 84, 13, 10, -0.3), '#8a5a34');
  paint(ctx, ellipsePath(68, 84, 13, 10, 0.3), '#8a5a34');
  paint(ctx, ellipsePath(28, 86, 6, 6.5), '#d9b48a', { lw: 1.6 });
  paint(ctx, ellipsePath(72, 86, 6, 6.5), '#d9b48a', { lw: 1.6 });
  // body
  paint(ctx, P([[50, 42], [70, 50], [74, 70], [64, 86], [36, 86], [26, 70], [30, 50]]), '#946238');
  // belly patch (different fabric) + stitches
  paint(ctx, polyPath([[40, 62], [58, 60], [60, 76], [42, 78]]), '#5e7a8a', { lw: 1.6 });
  stitches(ctx, [[41, 63], [57, 61], [59, 75], [43, 77], [41, 63]], '#e9d9b5', 1, [2, 1.6], false);
  // arms
  paint(ctx, ellipsePath(24, 60, 8, 14, 0.5), '#8a5a34');
  paint(ctx, ellipsePath(77, 62, 8, 14, -0.6), '#8a5a34');
  // head
  paint(ctx, ellipsePath(30, 18, 8, 8), '#8a5a34');
  paint(ctx, ellipsePath(70, 18, 8, 8), '#8a5a34');
  paint(ctx, ellipsePath(30, 18, 4, 4), '#d9b48a', { lw: 1.2, shade: 0.2 });
  paint(ctx, ellipsePath(70, 18, 4, 4), '#d9b48a', { lw: 1.2, shade: 0.2 });
  paint(ctx, ellipsePath(50, 30, 21, 18), '#9a6a3e');
  paint(ctx, ellipsePath(50, 37, 9, 7), '#e0c09a', { lw: 1.6 });
  dot(ctx, 50, 34.5, 2.6, INK, false);
  strokeLine(ctx, [[50, 37], [50, 40], [46, 42]], INK, 1.2, true);
  strokeLine(ctx, [[50, 40], [54, 42]], INK, 1.2);
  // button eye + stitched X eye
  dot(ctx, 42, 27, 3.4, '#22303a', true, 1.2);
  dot(ctx, 41.2, 26.2, 0.9, '#9ab', false);
  strokeLine(ctx, [[56, 24], [62, 30]], INK, 1.6);
  strokeLine(ctx, [[62, 24], [56, 30]], INK, 1.6);
  stitches(ctx, [[36, 16], [44, 13], [52, 14]], '#3b2414', 1, [1.6, 1.4]);
}

function tinSoldier(ctx) {
  groundShadow(ctx, 50, 96, 26, 4);
  paint(ctx, rectPath(30, 90, 40, 7, 2), '#3a5a3a');
  paint(ctx, rectPath(37, 66, 11, 25, 2), '#2f4a78');
  paint(ctx, rectPath(52, 66, 11, 25, 2), '#2f4a78');
  paint(ctx, rectPath(36, 84, 13, 7, 1), '#1d1a18');
  paint(ctx, rectPath(51, 84, 13, 7, 1), '#1d1a18');
  paint(ctx, rectPath(33, 36, 34, 32, 4), '#b0302a');
  strokeLine(ctx, [[34, 38], [66, 66]], '#e8dcc0', 2.4);
  strokeLine(ctx, [[66, 38], [34, 66]], '#e8dcc0', 2.4);
  for (const y of [42, 50, 58]) dot(ctx, 50, y, 1.5, '#e0b040', true, 0.8);
  paint(ctx, rectPath(25, 38, 9, 26, 4), '#b0302a');
  paint(ctx, rectPath(66, 38, 9, 26, 4), '#b0302a');
  // rifle
  paint(ctx, rectPath(74, 14, 3.2, 56, 1), '#5a3a20', { lw: 1.4 });
  paint(ctx, rectPath(74.6, 8, 2, 8, 1), '#9aa0a8', { lw: 1.2 });
  paint(ctx, ellipsePath(29, 66, 4, 4), '#efc9a0');
  paint(ctx, ellipsePath(71, 66, 4, 4), '#efc9a0');
  // head
  paint(ctx, ellipsePath(50, 28, 10, 10), '#efcaa2');
  dot(ctx, 46, 27, 1.2, INK, false); dot(ctx, 54, 27, 1.2, INK, false);
  dot(ctx, 44, 31, 2.2, 'rgba(210,90,80,0.55)', false); dot(ctx, 56, 31, 2.2, 'rgba(210,90,80,0.55)', false);
  strokeLine(ctx, [[42, 25], [58, 25]], '#4a2414', 1.4); // moustache line under hat
  // shako + plume
  paint(ctx, polyPath([[40, 22], [60, 22], [58, 4], [42, 4]]), '#1b1b22');
  paint(ctx, rectPath(39, 19, 22, 4, 1), '#e0b040', { lw: 1.4 });
  paint(ctx, P([[50, 4], [46, -2], [50, -6], [55, -1]]), '#e8e0d0', { lw: 1.4 });
  // chipped paint
  dot(ctx, 60, 48, 1.6, '#8a8a90', false); dot(ctx, 40, 76, 1.4, '#8a8a90', false);
}

function rockingHorse(ctx) {
  groundShadow(ctx, 50, 94, 44, 5);
  ctx.save();
  ctx.lineWidth = 6.5; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.arc(50, 30, 64, Math.PI * 0.27, Math.PI * 0.73); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = '#7a3a22';
  ctx.beginPath(); ctx.arc(50, 30, 64, Math.PI * 0.27, Math.PI * 0.73); ctx.stroke();
  ctx.restore();
  for (const [x1, x2] of [[30, 26], [40, 38], [62, 64], [72, 76]]) paint(ctx, polyPath([[x1 - 2.5, 56], [x1 + 2.5, 56], [x2 + 2.5, 86], [x2 - 2.5, 86]]), '#d8c6a0', { lw: 1.4 });
  paint(ctx, P([[24, 46], [44, 40], [70, 42], [80, 52], [70, 60], [40, 62], [24, 58]]), '#e4d4b0');
  for (const [x, y] of [[36, 50], [48, 54], [60, 48], [68, 55]]) dot(ctx, x, y, 2.2, 'rgba(150,110,80,0.6)', false);
  paint(ctx, P([[42, 40], [56, 38], [58, 50], [42, 52]]), '#a82e2a', { lw: 1.6 });
  // neck & head
  paint(ctx, P([[70, 46], [80, 26], [90, 22], [96, 30], [90, 34], [82, 50]]), '#e4d4b0');
  dot(ctx, 88, 26, 1.4, INK, false);
  paint(ctx, P([[72, 26], [82, 14], [86, 20], [78, 30], [74, 44], [70, 40]]), '#5a3420', { lw: 1.6 });
  paint(ctx, P([[26, 48], [12, 44], [8, 56], [20, 54]]), '#5a3420', { lw: 1.6 });
  strokeLine(ctx, [[92, 30], [84, 36], [74, 46]], '#a82e2a', 1.4, true);
}

function dressForm(ctx) {
  groundShadow(ctx, 50, 96, 26, 4);
  for (const [a, b] of [[50, 30], [50, 70]]) strokeLine(ctx, [[50, 78], [a === b ? 50 : a, 96]], INK, 3);
  strokeLine(ctx, [[50, 80], [30, 96]], INK, 3); strokeLine(ctx, [[50, 80], [70, 96]], INK, 3); strokeLine(ctx, [[50, 80], [50, 97]], INK, 3);
  strokeLine(ctx, [[50, 80], [30, 96]], '#5a3a20', 1.6); strokeLine(ctx, [[50, 80], [70, 96]], '#5a3a20', 1.6);
  paint(ctx, rectPath(48, 62, 4, 20, 1), '#5a3a20', { lw: 1.4 });
  paint(ctx, P([[50, 8], [66, 12], [72, 22], [66, 38], [70, 54], [62, 66], [38, 66], [30, 54], [34, 38], [28, 22], [34, 12]]), '#d8c8a8');
  strokeLine(ctx, [[50, 10], [50, 64]], 'rgba(90,60,40,0.5)', 1, false);
  stitches(ctx, [[36, 14], [40, 38], [38, 64]], '#8a6a4a', 0.9, [1.6, 1.4]);
  stitches(ctx, [[64, 14], [60, 38], [62, 64]], '#8a6a4a', 0.9, [1.6, 1.4]);
  paint(ctx, ellipsePath(50, 6, 4, 3), '#5a3a20', { lw: 1.2 });
  // measuring tape draped
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
  ctx.stroke(smoothPath([[34, 14], [44, 22], [56, 22], [66, 14], [70, 30], [72, 48]], false));
  ctx.strokeStyle = '#e8c84a'; ctx.lineWidth = 3;
  ctx.stroke(smoothPath([[34, 14], [44, 22], [56, 22], [66, 14], [70, 30], [72, 48]], false));
  ctx.setLineDash([0.6, 2.2]); ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
  ctx.stroke(smoothPath([[34, 14], [44, 22], [56, 22], [66, 14], [70, 30], [72, 48]], false));
  ctx.restore();
  for (const [x, y, c] of [[44, 34, '#c33'], [56, 44, '#36c'], [46, 52, '#dc3']]) { strokeLine(ctx, [[x, y], [x + 4, y - 3]], '#bbb', 0.8); dot(ctx, x, y, 1.4, c, true, 0.6); }
}

function jackBox(ctx) {
  groundShadow(ctx, 50, 95, 34, 5);
  paint(ctx, rectPath(18, 52, 64, 42, 2), '#3a5a8a');
  ctx.save(); ctx.clip(rectPath(18, 52, 64, 42, 2));
  for (let i = -2; i < 8; i++) for (let j = 0; j < 4; j++) {
    ctx.fillStyle = (i + j) % 2 ? 'rgba(210,60,50,0.75)' : 'rgba(230,190,80,0.6)';
    ctx.beginPath(); ctx.moveTo(18 + i * 12, 52 + j * 12 + 6); ctx.lineTo(24 + i * 12, 52 + j * 12); ctx.lineTo(30 + i * 12, 52 + j * 12 + 6); ctx.lineTo(24 + i * 12, 52 + j * 12 + 12); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke(rectPath(18, 52, 64, 42, 2));
  // crank
  strokeLine(ctx, [[82, 70], [92, 70], [92, 62]], INK, 2.6); strokeLine(ctx, [[82, 70], [92, 70], [92, 62]], '#c8a050', 1.4);
  dot(ctx, 92, 60, 2.6, '#a82e2a');
  // spring + jester peeking
  ctx.save(); ctx.strokeStyle = '#9a9aa0'; ctx.lineWidth = 1.6;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { ctx.ellipse(50, 48 - i * 2.2, 7, 1.6, 0, 0, Math.PI * 2); } ctx.stroke(); ctx.restore();
  paint(ctx, ellipsePath(50, 26, 11, 11), '#efe0c8');
  paint(ctx, P([[39, 22], [30, 6], [44, 16], [50, 2], [56, 16], [70, 6], [61, 22]]), '#7a2a6a', { lw: 1.8 });
  dot(ctx, 30, 6, 2.2, '#e0b040'); dot(ctx, 50, 2, 2.2, '#e0b040'); dot(ctx, 70, 6, 2.2, '#e0b040');
  dot(ctx, 46, 25, 1.8, INK, false); dot(ctx, 55, 25, 1.8, INK, false);
  strokeLine(ctx, [[43, 31], [47, 34], [53, 34], [57, 31]], '#7a1a1a', 1.4, true);
  dot(ctx, 50, 29, 2, '#c23a2a', false);
  // lid tilted open
  paint(ctx, polyPath([[16, 52], [60, 52], [50, 40], [8, 42]]), '#2f4a72');
}

function ragDoll(ctx) {
  groundShadow(ctx, 50, 95, 34, 5);
  paint(ctx, P([[20, 86], [34, 80], [40, 90], [26, 94]]), '#e9d2b2');
  paint(ctx, P([[80, 88], [66, 80], [60, 90], [74, 95]]), '#e9d2b2');
  paint(ctx, P([[36, 50], [64, 50], [76, 88], [24, 88]]), '#8a3a4a');
  ctx.save(); ctx.clip(P([[36, 50], [64, 50], [76, 88], [24, 88]]));
  for (let i = 0; i < 12; i++) dot(ctx, 26 + (i % 4) * 14, 56 + Math.floor(i / 4) * 11, 1.6, '#e8cfa0', false);
  ctx.restore();
  paint(ctx, polyPath([[44, 66], [58, 64], [60, 76], [46, 78]]), '#5a7a5a', { lw: 1.4 });
  stitches(ctx, [[45, 67], [57, 65], [59, 75], [47, 77], [45, 67]], '#e8d6b0', 0.9, [1.6, 1.4], false);
  paint(ctx, P([[36, 54], [20, 66], [16, 74], [24, 72], [38, 60]]), '#e9d2b2');
  paint(ctx, P([[64, 54], [80, 62], [86, 70], [78, 70], [62, 60]]), '#e9d2b2');
  // head tilted
  ctx.save(); ctx.translate(50, 34); ctx.rotate(-0.25);
  for (let i = 0; i < 9; i++) strokeLine(ctx, [[-16 + i * 4, -8], [-20 + i * 5, 14 + (i % 3) * 3]], '#b5452a', 3, false);
  paint(ctx, ellipsePath(0, 0, 14, 15), '#f0d8b8', { bounds: [-14, -15, 28, 30] });
  for (let i = 0; i < 7; i++) strokeLine(ctx, [[-12 + i * 4, -12], [-14 + i * 4.5, -4]], '#c4552e', 2.6);
  dot(ctx, -5, 1, 2.8, '#2a2a3a', true, 1); dot(ctx, 6, 1, 2.8, '#2a2a3a', true, 1);
  stitches(ctx, [[-5, 8], [0, 10], [5, 8]], '#7a2020', 1, [1.2, 1]);
  dot(ctx, -9, 6, 2.4, 'rgba(220,100,100,0.5)', false); dot(ctx, 10, 6, 2.4, 'rgba(220,100,100,0.5)', false);
  ctx.restore();
}

function painting(ctx) {
  ctx.save(); ctx.translate(50, 50); ctx.rotate(-0.04); ctx.translate(-50, -50);
  paint(ctx, rectPath(6, 10, 88, 80, 3), '#a8822e', { shade: 0.5 });
  paint(ctx, rectPath(16, 20, 68, 60, 1), '#3a4a52', { lw: 1.6, light: 0, shade: 0 });
  ctx.save(); ctx.clip(rectPath(16, 20, 68, 60, 1));
  const sky = ctx.createLinearGradient(0, 20, 0, 80);
  sky.addColorStop(0, '#2a3346'); sky.addColorStop(1, '#6a5a52');
  ctx.fillStyle = sky; ctx.fillRect(16, 20, 68, 60);
  dot(ctx, 66, 34, 6, '#e8d8a8', false);
  ctx.fillStyle = '#33402e'; ctx.fill(P([[10, 70], [30, 56], [50, 64], [70, 52], [92, 66], [92, 90], [10, 90]]));
  ctx.fillStyle = '#242c20'; ctx.fill(P([[10, 80], [36, 66], [60, 76], [92, 70], [92, 90], [10, 90]]));
  // tiny distant toy-factory silhouette
  ctx.fillStyle = '#151a16'; ctx.fillRect(30, 54, 10, 10); ctx.fillRect(33, 48, 3, 6);
  ctx.fillStyle = '#e8b860'; ctx.fillRect(33, 57, 2, 2); ctx.fillRect(37, 57, 2, 2);
  ctx.fillStyle = 'rgba(180,160,120,0.18)';
  for (let i = 0; i < 60; i++) ctx.fillRect(16 + (i * 37) % 68, 20 + (i * 53) % 60, 2, 1);
  ctx.restore();
  ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke(rectPath(16, 20, 68, 60, 1));
  for (const [x, y] of [[10, 14], [90, 14], [10, 86], [90, 86]]) dot(ctx, x, y, 2.4, '#d8b050');
  strokeLine(ctx, [[30, 10], [50, 0], [70, 10]], '#6a5a4a', 1);
  ctx.restore();
}

function pegboard(ctx) {
  paint(ctx, rectPath(4, 8, 92, 84, 3), '#b08a58', { shade: 0.45 });
  for (let y = 14; y < 90; y += 8) for (let x = 10; x < 94; x += 8) dot(ctx, x, y, 0.9, '#3a2614', false);
  // scissors
  ctx.save(); ctx.translate(26, 46); ctx.rotate(0.1);
  paint(ctx, polyPath([[-2, -30], [2, -30], [3, 6], [-3, 6]]), '#b8bcc4', { lw: 1.4 });
  paint(ctx, polyPath([[4, -28], [8, -26], [4, 6], [0, 6]]), '#9aa0a8', { lw: 1.4 });
  paint(ctx, ellipsePath(-5, 14, 6, 8), '#a82e2a', { lw: 1.6 }); paint(ctx, ellipsePath(-5, 14, 3, 4.6), '#b08a58', { lw: 1.2, shade: 0 });
  paint(ctx, ellipsePath(7, 14, 6, 8), '#a82e2a', { lw: 1.6 }); paint(ctx, ellipsePath(7, 14, 3, 4.6), '#b08a58', { lw: 1.2, shade: 0 });
  ctx.restore();
  // spools
  for (const [x, c] of [[52, '#c23a3a'], [64, '#3a6ac2'], [76, '#d8a83a']]) {
    paint(ctx, rectPath(x - 5, 22, 10, 4, 1), '#8a6a44', { lw: 1.2 });
    paint(ctx, rectPath(x - 4, 26, 8, 14, 1), c, { lw: 1.2 });
    paint(ctx, rectPath(x - 5, 40, 10, 4, 1), '#8a6a44', { lw: 1.2 });
    for (let i = 0; i < 4; i++) strokeLine(ctx, [[x - 4, 28 + i * 3], [x + 4, 29 + i * 3]], 'rgba(0,0,0,0.25)', 0.6);
  }
  // ruler
  paint(ctx, rectPath(48, 58, 42, 7, 1), '#e8d48a', { lw: 1.4 });
  for (let i = 0; i < 14; i++) strokeLine(ctx, [[50 + i * 3, 58], [50 + i * 3, i % 2 ? 61 : 63]], INK, 0.6);
  // thimble & tape
  paint(ctx, P([[54, 82], [56, 72], [64, 72], [66, 82]]), '#b8bcc4', { lw: 1.3 });
  paint(ctx, ellipsePath(80, 78, 9, 9), '#e8c84a', { lw: 1.5 }); dot(ctx, 80, 78, 3, '#8a6a2a');
}

function sacks(ctx) {
  groundShadow(ctx, 50, 95, 46, 6);
  const sack = (cx, s, col) => {
    paint(ctx, P([[cx - 22 * s, 94], [cx - 26 * s, 70], [cx - 16 * s, 46], [cx - 6 * s, 40], [cx + 6 * s, 40], [cx + 16 * s, 46], [cx + 26 * s, 70], [cx + 22 * s, 94]]), col);
    ctx.save(); ctx.clip(P([[cx - 22 * s, 94], [cx - 26 * s, 70], [cx - 16 * s, 46], [cx - 6 * s, 40], [cx + 6 * s, 40], [cx + 16 * s, 46], [cx + 26 * s, 70], [cx + 22 * s, 94]]));
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#000';
    for (let y = 40; y < 96; y += 2) ctx.fillRect(cx - 30, y, 60, 0.6);
    for (let x = cx - 30; x < cx + 30; x += 2) ctx.fillRect(x, 40, 0.6, 56);
    ctx.restore();
    paint(ctx, P([[cx - 7 * s, 40], [cx - 10 * s, 30], [cx, 34], [cx + 10 * s, 30], [cx + 7 * s, 40]]), col, { lw: 1.6 });
    strokeLine(ctx, [[cx - 8 * s, 40], [cx + 8 * s, 40]], '#a8452a', 2.2);
    for (let i = 0; i < 4; i++) paint(ctx, ellipsePath(cx - 6 * s + i * 4 * s, 28 - (i % 2) * 3, 4 * s, 3.5 * s), '#f2eee4', { lw: 1.1, shade: 0.2 });
  };
  sack(30, 0.95, '#a8865a');
  sack(66, 1.1, '#9a7a50');
  paint(ctx, ellipsePath(48, 92, 6, 3.5), '#f2eee4', { lw: 1, shade: 0.2 });
  paint(ctx, ellipsePath(88, 90, 5, 3), '#f2eee4', { lw: 1, shade: 0.2 });
}

function cobweb(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(230,226,215,0.75)';
  const ox = 2, oy = 2;
  const spokes = 7;
  ctx.lineWidth = 0.9;
  for (let i = 0; i <= spokes; i++) {
    const a = (i / spokes) * Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a) * 96, oy + Math.sin(a) * 96); ctx.stroke();
  }
  ctx.lineWidth = 0.6;
  for (let r = 12; r < 96; r += 11) {
    ctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * Math.PI / 2;
      const rr = r - Math.sin(i * 1.7) * 1.5;
      const px = ox + Math.cos(a) * rr, py = oy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else {
        const pa = ((i - 0.5) / spokes) * Math.PI / 2;
        ctx.quadraticCurveTo(ox + Math.cos(pa) * (rr - 4), oy + Math.sin(pa) * (rr - 4), px, py);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
  dot(ctx, 46, 52, 2.4, '#1a1410', false);
}

function bunting(ctx) {
  const pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([t * 100, 10 + Math.sin(t * Math.PI) * 16]); }
  strokeLine(ctx, pts, INK, 2, true);
  strokeLine(ctx, pts, '#d8c8a0', 0.9, true);
  const cols = ['#b8463a', '#d7a73a', '#3f6e9a', '#4e8a52', '#c25a7a'];
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = t * 100, y = 10 + Math.sin(t * Math.PI) * 16;
    paint(ctx, polyPath([[x - 5, y], [x + 5, y + 0.4], [x + 0.5, y + 16]]), cols[i % cols.length], { lw: 1.4, bounds: [x - 5, y, 10, 16] });
  }
}

function marionette(ctx) {
  paint(ctx, rectPath(24, 2, 52, 5, 1), '#6a4426', { lw: 1.4 });
  paint(ctx, rectPath(47, 0, 6, 16, 1), '#6a4426', { lw: 1.4 });
  for (const [x1, x2, y2] of [[26, 34, 56], [74, 66, 56], [50, 50, 22], [30, 40, 86], [70, 60, 86]]) strokeLine(ctx, [[x1, 6], [x2, y2]], 'rgba(220,220,210,0.7)', 0.5);
  paint(ctx, ellipsePath(50, 28, 8, 9), '#e8d2b2');
  dot(ctx, 47, 27, 1.2, INK, false); dot(ctx, 53, 27, 1.2, INK, false);
  strokeLine(ctx, [[46, 32], [54, 32]], INK, 1);
  strokeLine(ctx, [[47.5, 32], [47.5, 36]], INK, 0.8); strokeLine(ctx, [[52.5, 32], [52.5, 36]], INK, 0.8);
  paint(ctx, P([[50, 16], [62, 22], [58, 18], [50, 12], [42, 18], [38, 22]]), '#2a6a5a', { lw: 1.2 });
  paint(ctx, P([[40, 38], [60, 38], [64, 66], [36, 66]]), '#2a6a5a');
  stitches(ctx, [[50, 40], [50, 64]], '#e0c070', 1, [1.5, 1.5], false);
  paint(ctx, rectPath(31, 40, 6, 18, 2), '#2a6a5a', { lw: 1.4 }); paint(ctx, rectPath(63, 40, 6, 18, 2), '#2a6a5a', { lw: 1.4 });
  paint(ctx, rectPath(39, 66, 8, 22, 2), '#6a3a2a', { lw: 1.4 }); paint(ctx, rectPath(53, 66, 8, 22, 2), '#6a3a2a', { lw: 1.4 });
  for (const [x, y] of [[34, 40], [66, 40], [43, 66], [57, 66], [34, 58], [66, 58]]) dot(ctx, x, y, 1.6, '#c8a050', true, 0.6);
}

function bedroll(ctx) {
  groundShadow(ctx, 50, 92, 48, 6);
  paint(ctx, P([[4, 90], [6, 70], [60, 66], [96, 72], [96, 92]]), '#6a4a7a');
  ctx.save(); ctx.clip(P([[4, 90], [6, 70], [60, 66], [96, 72], [96, 92]]));
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? 'rgba(230,200,120,0.25)' : 'rgba(0,0,0,0.1)'; ctx.fillRect(i * 10, 60, 5, 40); }
  ctx.restore();
  stitches(ctx, [[8, 74], [94, 76]], '#e8d6b0', 1, [2, 1.6], false);
  paint(ctx, ellipsePath(20, 64, 16, 9, -0.1), '#e8dcc8');
  stitches(ctx, [[8, 62], [32, 60]], '#b0a080', 0.8, [1.4, 1.2]);
  // candle with flame
  paint(ctx, rectPath(78, 48, 8, 18, 1), '#efe4c8', { lw: 1.4 });
  paint(ctx, ellipsePath(82, 66, 10, 3), '#8a7a5a', { lw: 1.4 });
  const g = ctx.createRadialGradient(82, 40, 0, 82, 40, 14);
  g.addColorStop(0, 'rgba(255,200,110,0.65)'); g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g; ctx.fillRect(66, 24, 32, 32);
  paint(ctx, P([[82, 34], [85, 42], [82, 47], [79, 42]]), '#ffd27a', { lw: 1, shade: 0 });
}

function musicBox(ctx) {
  groundShadow(ctx, 50, 95, 40, 5);
  paint(ctx, rectPath(14, 58, 72, 34, 3), '#7a2a3a');
  ctx.save(); ctx.clip(rectPath(14, 58, 72, 34, 3));
  woodGrain(ctx, 14, 58, 72, 34, artRng('mb'), { lines: 6, color: 'rgba(30,6,10,0.4)' });
  ctx.restore();
  ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke(rectPath(14, 58, 72, 34, 3));
  paint(ctx, rectPath(20, 64, 60, 4, 1), '#d8b050', { lw: 1.2 });
  paint(ctx, polyPath([[12, 58], [88, 58], [92, 24], [16, 30]]), '#8a3446');
  paint(ctx, polyPath([[20, 54], [82, 54], [85, 30], [22, 34]]), '#c8b8a0', { lw: 1.4, shade: 0.3 });
  ctx.save(); ctx.clip(polyPath([[20, 54], [82, 54], [85, 30], [22, 34]])); ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff';
  ctx.fillRect(30, 30, 3, 30); ctx.restore();
  // ballerina
  paint(ctx, ellipsePath(50, 56, 9, 2.4), '#d8b050', { lw: 1.2 });
  strokeLine(ctx, [[50, 54], [50, 38]], INK, 2.2); strokeLine(ctx, [[50, 54], [50, 38]], '#f0d8c0', 1);
  paint(ctx, P([[42, 44], [58, 44], [54, 40], [46, 40]]), '#e8a8b8', { lw: 1.2 });
  strokeLine(ctx, [[50, 38], [43, 30]], '#f0d8c0', 1.4); strokeLine(ctx, [[50, 38], [57, 30]], '#f0d8c0', 1.4);
  dot(ctx, 50, 35, 2.6, '#f0d8c0', true, 0.9);
  strokeLine(ctx, [[86, 72], [94, 72], [94, 64]], INK, 2.4); strokeLine(ctx, [[86, 72], [94, 72], [94, 64]], '#d8b050', 1.2);
  // floating notes as plain shapes
  for (const [x, y] of [[24, 16], [72, 10], [80, 20]]) { dot(ctx, x, y, 2.4, '#e8c060', true, 0.8); strokeLine(ctx, [[x + 2, y], [x + 2, y - 8]], '#e8c060', 1.2); }
}

function toyPile(ctx) {
  groundShadow(ctx, 50, 93, 48, 6);
  paint(ctx, P([[6, 92], [16, 70], [40, 62], [66, 60], [88, 70], [96, 92]]), '#4a3428');
  paint(ctx, rectPath(14, 70, 16, 16, 1), '#b8463a', { lw: 1.6 });
  paint(ctx, rectPath(66, 64, 14, 14, 1), '#3f6e9a', { lw: 1.6 });
  paint(ctx, ellipsePath(46, 66, 9, 9), '#d7a73a');
  strokeLine(ctx, [[38, 66], [54, 66]], '#a83a2a', 1.4);
  // broken doll arm, wheel, tin key
  paint(ctx, P([[54, 80], [76, 74], [80, 78], [58, 86]]), '#efd2b2', { lw: 1.5 });
  paint(ctx, ellipsePath(30, 60, 8, 8), '#2a2a2a', { lw: 1.6 }); paint(ctx, ellipsePath(30, 60, 3, 3), '#8a8a90', { lw: 1 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; strokeLine(ctx, [[30, 60], [30 + Math.cos(a) * 7, 60 + Math.sin(a) * 7]], '#8a8a90', 0.8); }
  paint(ctx, P([[80, 50], [86, 46], [90, 52], [86, 56], [84, 62], [81, 62]]), '#c8a050', { lw: 1.4 });
  strokeLine(ctx, [[36, 84], [42, 78], [48, 86]], '#9a9aa0', 1.6);
  // ominous glints (eyes) in the pile
  dot(ctx, 58, 70, 1.4, '#ffd27a', false); dot(ctx, 62, 70, 1.4, '#ffd27a', false);
}

function drumBanner(ctx) {
  groundShadow(ctx, 50, 96, 34, 5);
  paint(ctx, rectPath(70, 4, 3, 90, 1), '#5a3a20', { lw: 1.4 });
  paint(ctx, P([[73, 8], [96, 14], [90, 22], [96, 30], [73, 32]]), '#a82e2a', { lw: 1.6 });
  dot(ctx, 82, 20, 3, '#e0b040', true, 0.8);
  paint(ctx, rectPath(18, 56, 52, 38, 2), '#b0302a');
  ctx.save(); ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1.6;
  ctx.beginPath(); for (let i = 0; i < 6; i++) { ctx.moveTo(18 + i * 10.4, 58); ctx.lineTo(18 + (i + 1) * 10.4 - 5, 92); ctx.lineTo(18 + (i + 1) * 10.4, 58); } ctx.stroke(); ctx.restore();
  paint(ctx, ellipsePath(44, 56, 26, 7), '#efe2c8', { lw: 2 });
  paint(ctx, rectPath(17, 88, 54, 6, 2), '#e0b040', { lw: 1.4 });
  strokeLine(ctx, [[30, 54], [12, 30]], INK, 3); strokeLine(ctx, [[30, 54], [12, 30]], '#c8a070', 1.6); dot(ctx, 12, 30, 2.6, '#efe2c8');
  strokeLine(ctx, [[56, 54], [70, 34]], INK, 3); strokeLine(ctx, [[56, 54], [70, 34]], '#c8a070', 1.6);
}

function coatRack(ctx) {
  groundShadow(ctx, 50, 97, 22, 3.5);
  strokeLine(ctx, [[50, 90], [36, 98]], INK, 3); strokeLine(ctx, [[50, 90], [64, 98]], INK, 3);
  paint(ctx, rectPath(48, 6, 4, 88, 1.5), '#5a3a20', { lw: 1.4 });
  for (const [x, y] of [[40, 12], [60, 12]]) strokeLine(ctx, [[50, 14], [x, y]], '#5a3a20', 2.4);
  // coat
  paint(ctx, P([[40, 14], [60, 14], [66, 30], [64, 70], [54, 74], [46, 74], [36, 70], [34, 30]]), '#3a4a5a');
  strokeLine(ctx, [[50, 16], [48, 72]], 'rgba(0,0,0,0.35)', 1.2);
  for (const y of [30, 40, 50]) dot(ctx, 53, y, 1.4, '#c8a050', true, 0.6);
  paint(ctx, polyPath([[44, 56], [50, 56], [50, 64], [44, 64]]), '#5a6a7a', { lw: 1.2 });
  // scarf
  paint(ctx, P([[42, 16], [58, 16], [60, 20], [44, 22]]), '#a8452a', { lw: 1.4 });
  paint(ctx, P([[56, 20], [62, 22], [62, 44], [56, 42]]), '#a8452a', { lw: 1.4 });
  for (let i = 0; i < 4; i++) strokeLine(ctx, [[56, 26 + i * 5], [62, 27 + i * 5]], '#e0b040', 1);
  paint(ctx, ellipsePath(50, 8, 9, 3), '#2a2420', { lw: 1.4 }); paint(ctx, rectPath(44, 1, 12, 7, 2), '#2a2420', { lw: 1.4 });
}

function sconceLantern(ctx) {
  // wall plate + arm
  paint(ctx, P([[44, 46], [56, 46], [58, 62], [50, 68], [42, 62]]), '#6a5028', { lw: 1.6 });
  strokeLine(ctx, [[50, 54], [50, 40], [62, 36]], INK, 3.2); strokeLine(ctx, [[50, 54], [50, 40], [62, 36]], '#a8823c', 1.8);
  // lantern
  const g = ctx.createRadialGradient(50, 22, 0, 50, 22, 26);
  g.addColorStop(0, 'rgba(255,214,140,0.55)'); g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g; ctx.fillRect(20, -4, 60, 56);
  paint(ctx, polyPath([[40, 10], [60, 10], [56, 4], [44, 4]]), '#5a4020', { lw: 1.6 });
  paint(ctx, rectPath(40, 10, 20, 24, 1), 'rgba(255,214,140,0.9)', { lw: 1.6, shade: 0.15, light: 0.35 });
  paint(ctx, P([[50, 14], [54, 22], [50, 28], [46, 22]]), '#fff2c0', { lw: 0.8, shade: 0 });
  strokeLine(ctx, [[40, 10], [40, 34]], '#5a4020', 2); strokeLine(ctx, [[60, 10], [60, 34]], '#5a4020', 2); strokeLine(ctx, [[50, 10], [50, 34]], 'rgba(90,64,32,0.8)', 1.2);
  paint(ctx, rectPath(38, 34, 24, 4, 1), '#5a4020', { lw: 1.4 });
  dot(ctx, 50, 2, 2.4, '#5a4020');
}

function lanternGlow(ctx) {
  const g = ctx.createRadialGradient(50, 50, 0, 50, 50, 50);
  g.addColorStop(0, 'rgba(255,230,170,1)');
  g.addColorStop(0.2, 'rgba(255,190,100,0.55)');
  g.addColorStop(0.55, 'rgba(255,150,60,0.15)');
  g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 100, 100);
}

function shelfJars(ctx) {
  const items = [
    () => { paint(ctx, rectPath(4, 52, 18, 40, 4), 'rgba(180,200,190,0.75)', { lw: 1.6 }); for (let i = 0; i < 7; i++) dot(ctx, 8 + (i % 3) * 5, 64 + Math.floor(i / 3) * 8, 2, ['#c23a3a', '#3a6ac2', '#e0b040'][i % 3], true, 0.6); paint(ctx, rectPath(3, 46, 20, 7, 2), '#8a6a3a', { lw: 1.4 }); },
    () => { paint(ctx, rectPath(28, 70, 10, 4, 1), '#8a6a44', { lw: 1.2 }); paint(ctx, rectPath(29, 74, 8, 14, 1), '#a83a6a', { lw: 1.2 }); paint(ctx, rectPath(28, 88, 10, 4, 1), '#8a6a44', { lw: 1.2 }); },
    () => { paint(ctx, rectPath(42, 60, 18, 32, 5), 'rgba(200,180,120,0.75)', { lw: 1.6 }); for (let i = 0; i < 6; i++) dot(ctx, 46 + (i % 3) * 5, 72 + Math.floor(i / 3) * 8, 2.2, '#f2eee4', true, 0.5); paint(ctx, rectPath(41, 54, 20, 7, 2), '#6a5030', { lw: 1.4 }); },
    () => { paint(ctx, P([[64, 86], [66, 76], [78, 74], [92, 78], [94, 86]]), '#3a7a8a', { lw: 1.6 }); paint(ctx, ellipsePath(70, 88, 4, 4), INK, { lw: 0.8 }); paint(ctx, ellipsePath(88, 88, 4, 4), INK, { lw: 0.8 }); paint(ctx, rectPath(72, 70, 10, 6, 1), '#a8d0d8', { lw: 1.2 }); },
  ];
  items.forEach((f) => f());
}

function shelfToys(ctx) {
  paint(ctx, ellipsePath(14, 80, 11, 11), '#b8463a'); strokeLine(ctx, [[3, 80], [25, 80]], '#e8d6b0', 2); strokeLine(ctx, [[14, 69], [14, 91]], '#e8d6b0', 1.4);
  paint(ctx, P([[32, 70], [48, 70], [42, 90], [38, 90]]), '#d7a73a'); strokeLine(ctx, [[40, 60], [40, 70]], INK, 2.4);
  paint(ctx, rectPath(52, 74, 16, 16, 1), '#3f6e9a', { lw: 1.6 }); paint(ctx, rectPath(56, 60, 13, 14, 1), '#4e8a52', { lw: 1.6 });
  paint(ctx, P([[74, 84], [80, 72], [90, 72], [94, 66], [98, 70], [96, 80], [88, 88], [76, 90]]), '#e8c84a', { lw: 1.6 });
  dot(ctx, 92, 70, 1, INK, false); paint(ctx, polyPath([[97, 70], [100, 71], [97, 73]]), '#e07a2a', { lw: 0.8 });
}

function cutoutGate(ctx) {
  // Ornate iron grate with Keeper crown & bell emblem (alpha between bars).
  for (let i = 0; i < 7; i++) {
    const x = 8 + i * 14;
    paint(ctx, rectPath(x - 2.2, 6, 4.4, 92, 1.5), '#3a3430', { lw: 1.4, light: 0.3 });
    paint(ctx, polyPath([[x - 4, 8], [x, 0], [x + 4, 8]]), '#3a3430', { lw: 1.2 });
  }
  for (const y of [22, 62, 92]) paint(ctx, rectPath(2, y - 2.5, 96, 5, 1.5), '#4a403a', { lw: 1.4, light: 0.3 });
  for (let i = 0; i < 7; i++) for (const y of [22, 62, 92]) dot(ctx, 8 + i * 14, y, 1.5, '#8a7a5a', true, 0.6);
  paint(ctx, ellipsePath(50, 42, 17, 17), '#6a3a2a', { lw: 2 });
  paint(ctx, polyPath([[38, 46], [36, 30], [43, 37], [50, 26], [57, 37], [64, 30], [62, 46]]), '#d8b050', { lw: 1.6 });
  paint(ctx, P([[44, 46], [56, 46], [58, 56], [42, 56]]), '#c8a050', { lw: 1.4 });
  dot(ctx, 50, 58, 2.4, '#c8a050');
  for (const x of [43, 50, 57]) dot(ctx, x, 32 + (x === 50 ? -4 : 0), 1.6, '#a82e2a', true, 0.6);
}

// ---------- badges (round painted wooden plaques) ----------
function plaque(ctx, color) {
  paint(ctx, ellipsePath(50, 50, 44, 44), '#6a4426', { lw: 2.6 });
  ctx.save(); ctx.clip(ellipsePath(50, 50, 44, 44)); woodGrain(ctx, 6, 6, 88, 88, artRng('plaque'), { lines: 9 }); ctx.restore();
  paint(ctx, ellipsePath(50, 50, 35, 35), color, { lw: 2, shade: 0.35, light: 0.2 });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; dot(ctx, 50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40, 1.8, '#c8a050', true, 0.7); }
}
const IVORY = '#efe2c4';
function badgeEntrance(ctx) { plaque(ctx, '#3a5a4a'); paint(ctx, P([[34, 74], [34, 40], [50, 26], [66, 40], [66, 74]]), IVORY, { lw: 2 }); paint(ctx, P([[42, 74], [42, 48], [50, 40], [58, 48], [58, 74]]), '#2a2018', { lw: 1.6, shade: 0 }); }
function badgeCombat(ctx) {
  plaque(ctx, '#7a2a24');
  for (const s of [1, -1]) {
    ctx.save(); ctx.translate(50, 50); ctx.rotate(s * Math.PI / 4);
    paint(ctx, polyPath([[-3.5, -30], [0, -36], [3.5, -30], [3.5, 14], [-3.5, 14]]), IVORY, { lw: 1.8, bounds: [-4, -36, 8, 50] });
    paint(ctx, rectPath(-10, 14, 20, 5, 2), '#d8b050', { lw: 1.6, bounds: [-10, 14, 20, 5] });
    paint(ctx, rectPath(-3, 19, 6, 12, 2), '#6a4426', { lw: 1.6, bounds: [-3, 19, 6, 12] });
    ctx.restore();
  }
}
function badgeElite(ctx) {
  plaque(ctx, '#6a2a5a');
  paint(ctx, rectPath(30, 42, 40, 28, 2), IVORY, { lw: 2 });
  strokeLine(ctx, [[30, 44], [40, 68], [50, 44], [60, 68], [70, 44]], '#7a2a24', 2);
  paint(ctx, ellipsePath(50, 42, 20, 5), '#f6ecd4', { lw: 1.8 });
  paint(ctx, polyPath(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 4 : 9; return [50 + Math.cos(a) * r, 26 + Math.sin(a) * r]; })), '#e0b040', { lw: 1.4 });
}
function badgeBoss(ctx) {
  plaque(ctx, '#2a2a3a');
  paint(ctx, polyPath([[28, 56], [26, 30], [38, 40], [50, 24], [62, 40], [74, 30], [72, 56]]), '#d8b050', { lw: 2 });
  paint(ctx, rectPath(28, 56, 44, 8, 2), '#c8a040', { lw: 1.8 });
  paint(ctx, P([[44, 64], [56, 64], [58, 76], [42, 76]]), IVORY, { lw: 1.6 });
  dot(ctx, 50, 79, 2.6, IVORY);
  for (const x of [38, 50, 62]) dot(ctx, x, 46, 2.2, '#a82e2a', true, 0.8);
}
function badgeWorkshop(ctx) {
  plaque(ctx, '#5a4a2a');
  ctx.save(); ctx.translate(50, 50);
  const teeth = 8; const pts = [];
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2; const r = i % 2 ? 22 : 27; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  paint(ctx, polyPath(pts), '#b8b0a0', { lw: 1.8, bounds: [-27, -27, 54, 54] });
  paint(ctx, ellipsePath(0, 0, 9, 9), '#5a4a2a', { lw: 1.6 });
  ctx.rotate(-0.7);
  paint(ctx, rectPath(-3, -6, 6, 36, 2), '#8a5a30', { lw: 1.6, bounds: [-3, -6, 6, 36] });
  paint(ctx, rectPath(-14, -16, 28, 11, 2), IVORY, { lw: 1.8, bounds: [-14, -16, 28, 11] });
  ctx.restore();
}
function badgeSafe(ctx) {
  plaque(ctx, '#2a4a5a');
  const g = ctx.createRadialGradient(50, 40, 0, 50, 40, 26);
  g.addColorStop(0, 'rgba(255,220,140,0.7)'); g.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = g; ctx.fillRect(20, 10, 60, 60);
  paint(ctx, rectPath(42, 48, 16, 24, 2), IVORY, { lw: 1.8 });
  paint(ctx, ellipsePath(50, 74, 18, 5), '#c8a050', { lw: 1.8 });
  paint(ctx, P([[50, 26], [57, 38], [50, 46], [43, 38]]), '#ffd27a', { lw: 1.6, shade: 0.1 });
}
function badgeCache(ctx) {
  plaque(ctx, '#3a5a3a');
  paint(ctx, rectPath(28, 46, 44, 26, 2), '#8a5a30', { lw: 2 });
  paint(ctx, P([[28, 46], [30, 34], [50, 28], [70, 34], [72, 46]]), '#9a6a38', { lw: 2 });
  paint(ctx, rectPath(26, 44, 48, 5, 1), '#d8b050', { lw: 1.4 });
  paint(ctx, rectPath(46, 46, 8, 10, 1), '#d8b050', { lw: 1.4 });
  dot(ctx, 50, 52, 1.4, INK, false);
}
function badgeEvent(ctx) {
  plaque(ctx, '#4a3a6a');
  paint(ctx, P([[58, 24], [40, 30], [34, 50], [44, 70], [64, 74], [52, 66], [46, 50], [50, 34]]), IVORY, { lw: 1.8 });
  for (const [x, y, r] of [[66, 36, 5], [62, 54, 3], [72, 50, 2.4]]) {
    paint(ctx, polyPath(Array.from({ length: 8 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 4; const rr = i % 2 ? r * 0.4 : r; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; })), '#e0c060', { lw: 1.2 });
  }
}


// ---------- Phase 04 decor (7 new, distinct silhouettes) ----------
function sewingMachine(ctx) {
  groundShadow(ctx, 50, 95, 34, 4);
  paint(ctx, rectPath(14, 70, 72, 8, 2), '#6a4426', { lw: 1.6 });
  for (const x of [18, 78]) paint(ctx, rectPath(x, 78, 5, 18, 1.5), '#3a2a1a', { lw: 1.2 });
  ctx.save(); ctx.beginPath(); ctx.ellipse(50, 86, 10, 10, 0, 0, Math.PI * 2); ctx.restore();
  paint(ctx, ellipsePath(50, 88, 9, 9), 'rgba(0,0,0,0)', { lw: 1.6, shade: 0, light: 0 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; strokeLine(ctx, [[50, 88], [50 + Math.cos(a) * 9, 88 + Math.sin(a) * 9]], INK, 1); }
  const body = P([[24, 70], [24, 40], [34, 30], [76, 30], [80, 38], [80, 52], [70, 52], [66, 44], [40, 44], [38, 70]]);
  paint(ctx, body, '#1e1e24', { bounds: [24, 30, 56, 40], light: 0.5 });
  strokeLine(ctx, [[36, 36], [72, 36]], '#c8a050', 1.4);
  for (let i = 0; i < 5; i++) dot(ctx, 40 + i * 7, 33, 0.9, '#e0c050', false);
  paint(ctx, rectPath(68, 52, 6, 12, 1), '#8a8a90', { lw: 1.1, light: 0.5 });
  strokeLine(ctx, [[71, 64], [71, 70]], '#c8ccd2', 0.9);
  paint(ctx, ellipsePath(82, 40, 5, 7), '#3a3a40', { lw: 1.3, light: 0.4 });
  paint(ctx, rectPath(44, 22, 5, 10, 1), '#b8463a', { lw: 1 });
  strokeLine(ctx, [[46.5, 22], [46.5, 18], [60, 30]], '#e8d8b0', 0.7);
}
function jesterPuppet(ctx) {
  strokeLine(ctx, [[50, 0], [50, 14]], '#c8b898', 0.8);
  for (const x of [36, 64]) strokeLine(ctx, [[50, 2], [x, 30]], '#c8b898', 0.6);
  paint(ctx, rectPath(38, 0, 24, 4, 1), '#6a4426', { lw: 1 });
  const hat = polyPath([[38, 20], [28, 8], [40, 14], [50, 4], [60, 14], [72, 8], [62, 20]]);
  paint(ctx, hat, '#7a3e8a', { lw: 1.3 });
  for (const [x, y] of [[28, 8], [50, 4], [72, 8]]) dot(ctx, x, y, 2, '#e0c050', true, 0.6);
  paint(ctx, ellipsePath(50, 26, 9, 9), '#efe2d0', { lw: 1.4 });
  dot(ctx, 46, 25, 1.2, INK, false); dot(ctx, 54, 25, 1.2, INK, false);
  strokeLine(ctx, [[45, 30], [50, 32], [55, 30]], '#8a2a2a', 1, true);
  const body = P([[40, 36], [60, 36], [64, 66], [36, 66]]);
  paint(ctx, body, '#c83a3a', { bounds: [36, 36, 28, 30] });
  ctx.save(); ctx.clip(body); ctx.fillStyle = '#3f6e8a'; ctx.fillRect(50, 36, 14, 30); ctx.restore();
  ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke(body);
  for (const [a, b] of [[[40, 40], [26, 54]], [[60, 40], [74, 52]]]) strokeLine(ctx, [a, b], '#efe2d0', 3);
  for (const x of [44, 56]) strokeLine(ctx, [[x, 66], [x + (x < 50 ? -4 : 4), 90]], x < 50 ? '#3f6e8a' : '#c83a3a', 3.4);
}
function windupBox(ctx) {
  groundShadow(ctx, 50, 94, 30, 4);
  const box = rectPath(22, 50, 56, 44, 3);
  paint(ctx, box, '#8a5a30', { bounds: [22, 50, 56, 44] });
  ctx.save(); ctx.clip(box); woodGrain(ctx, 22, 50, 56, 44, artRng('windbox'), { lines: 4 }); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(box);
  paint(ctx, rectPath(30, 58, 40, 28, 2), '#1a1412', { lw: 1.2, shade: 0, light: 0 });
  for (const [x, y, r] of [[42, 70, 8], [58, 66, 6], [56, 80, 5]]) {
    const pts = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; const rr = i % 2 ? r * 0.78 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    paint(ctx, polyPath(pts), '#c8a050', { lw: 1, light: 0.5 });
    dot(ctx, x, y, r * 0.3, '#3a2a14', true, 0.6);
  }
  paint(ctx, rectPath(76, 66, 10, 4, 1), '#c8a050', { lw: 1.1 });
  for (const dy of [-1, 1]) paint(ctx, P([[86, 68], [92, 68 + dy * 10], [96, 68 + dy * 6], [90, 68 + dy * 2]]), '#d8b060', { lw: 1.1, light: 0.5 });
}
function clothRack(ctx) {
  groundShadow(ctx, 50, 95, 36, 4);
  for (const x of [16, 84]) paint(ctx, rectPath(x - 2, 14, 4, 82, 1), '#6a4426', { lw: 1.2 });
  for (const y of [20, 52]) paint(ctx, rectPath(14, y, 72, 4, 1), '#7a5030', { lw: 1.2 });
  const cols = ['#b8463a', '#3f6e8a', '#d7a73a', '#5a7a4a', '#7a3e5e', '#c8a07a'];
  for (let i = 0; i < 6; i++) {
    const x = 20 + i * 11;
    paint(ctx, rectPath(x, 24, 9, 26, 2), cols[i], { lw: 1.2 });
    paint(ctx, ellipsePath(x + 4.5, 24, 4.5, 1.6), shadeHex(cols[i], 0.2), { lw: 0.9 });
    paint(ctx, rectPath(x + (i % 2) * 2, 56, 9, 36, 2), cols[(i + 3) % 6], { lw: 1.2 });
  }
  stitches(ctx, [[22, 90], [80, 90]], '#efe2c4', 0.8, [1.6, 1.2], false);
}
function brokenToyCar(ctx) {
  groundShadow(ctx, 50, 94, 36, 4);
  const body = P([[12, 74], [16, 60], [34, 56], [42, 44], [70, 44], [80, 58], [90, 62], [88, 76], [14, 78]]);
  paint(ctx, body, '#c83a3a', { bounds: [12, 44, 78, 34], light: 0.5 });
  paint(ctx, P([[44, 47], [68, 47], [74, 57], [40, 57]]), '#9ac8e0', { lw: 1.3, light: 0.6 });
  strokeLine(ctx, [[50, 48], [58, 56], [54, 52], [66, 50]], '#ffffff', 0.7);
  strokeLine(ctx, [[30, 64], [36, 70], [33, 74]], '#3a0a08', 1.1);
  for (const [x, rot] of [[28, 0], [74, 0.5]]) { paint(ctx, ellipsePath(x, 80, 9, 9), '#1a1a1a', { lw: 1.4 }); paint(ctx, ellipsePath(x, 80, 3.4, 3.4), '#c8ccd2', { lw: 0.9 }); void rot; }
  paint(ctx, ellipsePath(90, 92, 6, 6), '#1a1a1a', { lw: 1.2 }); // loose wheel
  paint(ctx, ellipsePath(90, 92, 2.4, 2.4), '#c8ccd2', { lw: 0.8 });
  paint(ctx, rectPath(84, 60, 6, 4, 1), '#ffe08a', { lw: 0.8 });
}
function toyChest(ctx) {
  groundShadow(ctx, 50, 95, 38, 4);
  const box = rectPath(14, 52, 72, 42, 3);
  paint(ctx, box, '#3f6e8a', { bounds: [14, 52, 72, 42] });
  ctx.save(); ctx.clip(box); woodGrain(ctx, 14, 52, 72, 42, artRng('toychest'), { lines: 4 }); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(box);
  const lid = polyPath([[12, 52], [88, 52], [84, 30], [16, 34]]);
  paint(ctx, lid, '#4a7a9a', { bounds: [12, 30, 76, 22], light: 0.45 });
  for (const x of [26, 50, 74]) { strokeLine(ctx, [[x, 54], [x, 92]], '#e0c050', 1.6); }
  for (const [x, y, c] of [[30, 30, '#b8463a'], [52, 26, '#e0c050'], [70, 29, '#7a3e5e']]) paint(ctx, ellipsePath(x, y, 5, 4), c, { lw: 1 });
  paint(ctx, rectPath(46, 58, 8, 8, 1), '#c8a050', { lw: 1, light: 0.6 });
}
function toolBoard(ctx) {
  paint(ctx, rectPath(6, 8, 88, 84, 2), '#8a6a44', { lw: 1.8 });
  ctx.save(); ctx.clip(rectPath(6, 8, 88, 84, 2)); for (let y = 14; y < 92; y += 7) for (let x = 12; x < 92; x += 7) dot(ctx, x, y, 0.8, '#4a3420', false); ctx.restore();
  paint(ctx, polyPath([[16, 20], [20, 20], [22, 60], [14, 60]]), '#8a8a90', { lw: 1.1, light: 0.5 }); // file
  paint(ctx, rectPath(30, 18, 6, 30, 2), '#7a5030', { lw: 1 }); paint(ctx, rectPath(26, 16, 14, 7, 1.5), '#8a8a90', { lw: 1, light: 0.5 }); // mallet
  for (const [x, c] of [[50, '#b8463a'], [58, '#3f6e8a'], [66, '#d7a73a']]) { paint(ctx, rectPath(x, 20, 6, 10, 1), c, { lw: 1 }); strokeLine(ctx, [[x + 3, 30], [x + 3, 46]], '#c8ccd2', 1.2); } // screwdrivers
  paint(ctx, ellipsePath(80, 26, 6, 6), 'rgba(0,0,0,0)', { lw: 2, shade: 0, light: 0 });
  strokeLine(ctx, [[80, 32], [80, 50]], '#c8ccd2', 1.6); // key
  for (let i = 0; i < 3; i++) paint(ctx, ellipsePath(26 + i * 14, 74, 5, 5), ['#b8463a', '#5a7a4a', '#c8a07a'][i], { lw: 1 }); // spools
  paint(ctx, polyPath([[60, 66], [86, 60], [88, 64], [62, 70]]), '#c8ccd2', { lw: 1, light: 0.6 }); // scissors blade
  paint(ctx, polyPath([[60, 70], [86, 78], [84, 82], [58, 74]]), '#c8ccd2', { lw: 1, light: 0.6 });
  paint(ctx, ellipsePath(58, 70, 3, 3), '#b8463a', { lw: 0.9 });
}

export const ATLAS_SPRITES = [
  ['cut_teddy', teddy], ['cut_tin_soldier', tinSoldier], ['cut_rocking_horse', rockingHorse], ['cut_dress_form', dressForm],
  ['cut_jack_box', jackBox], ['cut_rag_doll', ragDoll], ['cut_painting', painting], ['cut_pegboard', pegboard],
  ['cut_sacks', sacks], ['cut_cobweb', cobweb], ['cut_bunting', bunting], ['cut_marionette', marionette],
  ['cut_bedroll', bedroll], ['cut_music_box', musicBox], ['cut_toy_pile', toyPile], ['cut_drum_banner', drumBanner],
  ['cut_coat_rack', coatRack], ['sconce_lantern', sconceLantern], ['lantern_glow', lanternGlow], ['shelf_jars', shelfJars],
  ['shelf_toys', shelfToys], ['cut_gate', cutoutGate],
  ['badge_entrance', badgeEntrance], ['badge_combat', badgeCombat], ['badge_elite', badgeElite], ['badge_boss', badgeBoss],
  ['badge_workshop', badgeWorkshop], ['badge_safe', badgeSafe], ['badge_cache', badgeCache], ['badge_event', badgeEvent],
  ['cut_sewing_machine', sewingMachine], ['cut_jester_puppet', jesterPuppet], ['cut_windup_box', windupBox], ['cut_cloth_rack', clothRack],
  ['cut_broken_car', brokenToyCar], ['cut_toy_chest', toyChest], ['cut_tool_board', toolBoard],
];

export const ATLAS_GRID = 7; // Phase 04: 37 sprites (Storage Halls atlas)

// Phase 07: one prop atlas PER BIOME. Shared sprites (route badges, boss gate, lantern glow, Workshop
// bench dressing, cobweb) are present in every biome atlas; the old biome atlas is disposed on transition.
export const COMMON_SPRITE_IDS = ['badge_entrance', 'badge_combat', 'badge_elite', 'badge_boss', 'badge_workshop', 'badge_safe', 'badge_cache', 'badge_event',
  'cut_gate', 'lantern_glow', 'sconce_lantern', 'cut_cobweb', 'cut_pegboard', 'shelf_jars'];
export const PROP_ATLAS_SPRITES = {
  storage_halls: ATLAS_SPRITES,
  assembly_floor: [...ATLAS_SPRITES.filter(([id]) => COMMON_SPRITE_IDS.includes(id)), ...AF_PROP_SPRITES],
};
export const atlasGrid = (sprites) => (sprites === ATLAS_SPRITES ? ATLAS_GRID : Math.ceil(Math.sqrt(sprites.length)));

/**
 * Build the prop/badge atlas. Returns { canvas, rects } where rects[id] = [u0, v0, u1, v1]
 * in texture UV space (v up, as three.js expects with flipY).
 */
export function buildPropAtlas(size, sprites = ATLAS_SPRITES) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const grid = atlasGrid(sprites);
  const cell = size / grid;
  const pad = cell * 0.04;
  const rects = {};
  sprites.forEach(([id, draw], i) => {
    const cx = (i % grid) * cell;
    const cy = Math.floor(i / grid) * cell;
    ctx.save();
    ctx.beginPath(); ctx.rect(cx, cy, cell, cell); ctx.clip();
    ctx.translate(cx + pad, cy + pad);
    const k = (cell - pad * 2) / 100;
    ctx.scale(k, k);
    draw(ctx);
    ctx.restore();
    // grain only within the sprite's pixels
    ctx.save(); ctx.beginPath(); ctx.rect(cx, cy, cell, cell); ctx.clip();
    if (id !== 'lantern_glow' && id !== 'cut_af_steam') grain(ctx, cx, cy, cell, cell, artRng('g' + id), 0.09, Math.floor((cell * cell) / 60));
    ctx.restore();
    rects[id] = [cx / size, 1 - (cy + cell) / size, (cx + cell) / size, 1 - cy / size];
  });
  return { canvas, rects, cellPx: cell };
}

/** Draw a single sprite into its own canvas (UI icons, minimap, codex later). */
export function renderSprite(id, px) {
  const entry = ATLAS_SPRITES.find(([k]) => k === id) || AF_PROP_SPRITES.find(([k]) => k === id);
  if (!entry) throw new Error('Unknown sprite ' + id);
  const c = makeCanvas(px, px);
  const ctx = c.getContext('2d');
  ctx.scale(px / 100, px / 100);
  entry[1](ctx);
  return c;
}

export { shadeHex };
