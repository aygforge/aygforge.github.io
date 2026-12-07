// Storage Halls event illustrations (Dark Whimsical Illustrated), 160x100 units, drawn to canvas for
// the event modal. One original scene per event; no text baked into the art.
import { AF_EVENT_SCENES } from './eventsAF.js';
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK, woodGrain } from './paint.js';

const P = (pts) => smoothPath(pts);
function backdrop(ctx, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, 100);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 160, 100);
  ctx.fillStyle = 'rgba(255,190,110,0.12)';
  ctx.beginPath(); ctx.ellipse(80, 40, 70, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(40,24,14,0.85)'; ctx.fillRect(0, 84, 160, 16);
  for (let x = 0; x < 160; x += 20) strokeLine(ctx, [[x, 84], [x + 6, 100]], 'rgba(0,0,0,0.3)', 0.8);
}

const SCENES = {
  event_jammed_drawer(ctx) {
    backdrop(ctx, '#3a2418', '#1a100a');
    const cab = rectPath(40, 24, 80, 62, 3);
    paint(ctx, cab, '#6a3e22', { bounds: [40, 24, 80, 62] });
    ctx.save(); ctx.clip(cab); woodGrain(ctx, 40, 24, 80, 62, artRng('ev_drawer'), { lines: 6 }); ctx.restore();
    for (const y of [30, 50]) { paint(ctx, rectPath(46, y, 68, 16, 2), '#7a4a2a', { lw: 1.4, light: 0.35 }); paint(ctx, rectPath(74, y + 6, 12, 3, 1), '#c8a050', { lw: 0.9 }); }
    // the jammed drawer, half out and crooked
    ctx.save(); ctx.translate(80, 76); ctx.rotate(-0.06);
    paint(ctx, rectPath(-36, -6, 72, 16, 2), '#8a5a30', { lw: 1.6, light: 0.4 });
    paint(ctx, rectPath(-6, 0, 12, 3, 1), '#c8a050', { lw: 0.9 });
    ctx.restore();
    for (const [x, y] of [[60, 70], [98, 68]]) { dot(ctx, x, y, 2.4, '#ffd860', false); }
    strokeLine(ctx, [[118, 72], [134, 64], [138, 70]], '#c8ccd2', 2); // crowbar
    gearAt(ctx, 70, 72, 5, '#c8a050');
  },
  event_soft_nest(ctx) {
    backdrop(ctx, '#2a2a3a', '#14141e');
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI; paint(ctx, ellipsePath(80 + Math.cos(a) * 44, 74 - Math.sin(a) * 14, 14, 9), ['#c8a0b8', '#e8d8c0', '#a8c0d8', '#d8b8a0'][i % 4], { lw: 1, shade: 0.15 }); }
    paint(ctx, ellipsePath(80, 76, 40, 10), '#efe2d0', { lw: 1.4, shade: 0.2 });
    for (const [x, y, r] of [[64, 70, 6], [80, 68, 7], [96, 71, 6]]) paint(ctx, ellipsePath(x, y, r, r * 0.8), '#f2eee4', { lw: 0.9, shade: 0.12 });
    stitches(ctx, [[46, 80], [114, 80]], '#7a3e5e', 1, [2, 1.4], false);
    for (const [x, y] of [[30, 20], [130, 24], [110, 12]]) dot(ctx, x, y, 1.2, '#ffe7a8', false);
  },
  event_music_box(ctx) {
    backdrop(ctx, '#2a1e2e', '#120c14');
    paint(ctx, rectPath(46, 52, 68, 32, 3), '#7a3e5e', { lw: 1.8 });
    paint(ctx, polyPath([[44, 52], [116, 52], [110, 30], [50, 34]]), '#8a4a6a', { lw: 1.6, light: 0.45 });
    paint(ctx, ellipsePath(80, 52, 6, 2), '#efe2c4', { lw: 1 });
    paint(ctx, P([[78, 50], [76, 38], [80, 30], [84, 38], [82, 50]]), '#efe2d0', { lw: 1.2 }); // dancer
    paint(ctx, ellipsePath(80, 28, 3, 3), '#efe2d0', { lw: 1 });
    for (let i = 0; i < 4; i++) { const x = 30 + i * 30; strokeLine(ctx, [[x, 30 - (i % 2) * 6], [x, 18 - (i % 2) * 6]], '#ffd27a', 1.2); dot(ctx, x - 2, 30 - (i % 2) * 6, 2.2, '#ffd27a', false); }
    paint(ctx, rectPath(114, 62, 8, 4, 1), '#c8a050', { lw: 1 });
    gearAt(ctx, 62, 68, 6, '#c8a050');
  },
  event_sewing_kit(ctx) {
    backdrop(ctx, '#2e2418', '#14100a');
    paint(ctx, P([[30, 80], [40, 50], [120, 50], [130, 80]]), '#8a2a3a', { lw: 1.8 });
    paint(ctx, P([[36, 52], [44, 30], [116, 30], [124, 52]]), '#a83a4a', { lw: 1.6, light: 0.4 });
    for (const [x, c] of [[56, '#3f6e8a'], [76, '#d7a73a'], [96, '#5a7a4a']]) { paint(ctx, rectPath(x - 6, 58, 12, 16, 2), c, { lw: 1.2 }); paint(ctx, rectPath(x - 8, 56, 16, 3, 1), '#7a5030', { lw: 0.9 }); paint(ctx, rectPath(x - 8, 74, 16, 3, 1), '#7a5030', { lw: 0.9 }); }
    paint(ctx, polyPath([[100, 76], [140, 52], [142, 55], [103, 79]]), '#c8ccd2', { lw: 1.2, light: 0.6 }); // needle
    strokeLine(ctx, [[140, 52], [150, 60], [146, 76]], '#b8463a', 1, true);
    for (const [x, y] of [[48, 40], [70, 36], [96, 38]]) dot(ctx, x, y, 2, ['#e0c050', '#c8ccd2', '#b8463a'][x % 3], true, 0.6);
  },
  event_whispering_chest(ctx) {
    backdrop(ctx, '#1e2228', '#0c0e12');
    const box = rectPath(42, 46, 76, 38, 3);
    paint(ctx, box, '#3a2a20', { bounds: [42, 46, 76, 38] });
    ctx.save(); ctx.clip(box); woodGrain(ctx, 42, 46, 76, 38, artRng('ev_chest'), { lines: 4 }); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(box);
    paint(ctx, polyPath([[40, 46], [120, 46], [114, 30], [46, 34]]), '#4a3428', { lw: 1.6 });
    // light leaking from the crack under the lid
    ctx.fillStyle = 'rgba(255,220,140,0.55)'; ctx.fillRect(48, 44, 64, 3);
    for (const [x, y] of [[66, 38], [92, 36]]) { dot(ctx, x, y, 2, '#ffcc40', false); }
    for (let i = 0; i < 3; i++) strokeLine(ctx, [[120 + i * 8, 40 - i * 4], [128 + i * 8, 34 - i * 4], [124 + i * 8, 28 - i * 4]], 'rgba(220,220,255,0.5)', 0.9, true);
    paint(ctx, rectPath(74, 56, 12, 10, 1.5), '#c8a050', { lw: 1 });
  },
  event_forgotten_pattern(ctx) {
    backdrop(ctx, '#2a2418', '#120e08');
    ctx.save(); ctx.translate(80, 58); ctx.rotate(-0.05);
    paint(ctx, rectPath(-52, -30, 104, 56, 2), '#e8dcbc', { lw: 1.6, shade: 0.12 });
    for (const pts of [[[-40, -18], [-10, -24], [12, -8], [-14, 10], [-40, 4]], [[18, -20], [44, -12], [38, 16], [14, 12]]]) { strokeLine(ctx, pts, '#3a5a8a', 1.1, true); }
    stitches(ctx, [[-44, 18], [44, 18]], '#b8463a', 0.9, [1.6, 1.2], false);
    strokeLine(ctx, [[-30, -26], [-30, 22]], 'rgba(58,90,138,0.5)', 0.6);
    ctx.restore();
    paint(ctx, polyPath([[120, 70], [146, 54], [148, 58], [122, 74]]), '#c8ccd2', { lw: 1.1, light: 0.6 }); // chalk
    paint(ctx, rectPath(26, 74, 18, 6, 1), '#efe2c4', { lw: 0.9 });
  },
};
function gearAt(ctx, x, y, r, col) {
  const pts = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; const rr = i % 2 ? r * 0.78 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  paint(ctx, polyPath(pts), col, { lw: 1, light: 0.5 });
  dot(ctx, x, y, r * 0.3, '#3a2a14', true, 0.6);
}

Object.assign(SCENES, AF_EVENT_SCENES);
export const EVENT_ART_IDS = Object.keys(SCENES);
export function renderEventArt(id, w = 480) {
  const h = Math.round(w * 100 / 160);
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.scale(w / 160, h / 100);
  (SCENES[id] || SCENES.event_music_box)(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  grain(ctx, 0, 0, w, h, artRng('evgrain' + id), 0.07, Math.floor((w * h) / 80));
  return c;
}
