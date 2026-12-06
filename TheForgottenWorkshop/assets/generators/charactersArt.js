// Phase 06 character art (procedural, replaceable in Phase 12 by asset ID): portraits, selection
// images, first-person hands and resource icons for the three artisans. No text is baked in.
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK, woodGrain } from './paint.js';
import { drawLeftHand, drawRightHand } from './hands.js';
import { MOTIFS } from './cardArt.js';

const P = (pts) => smoothPath(pts);
const { gear, spring, key, chisel, mallet, whet, spool, scissors, needle, sparkle, clock } = MOTIFS;
export const CHARACTERS = ['tailor', 'clockmaker', 'carver'];

const LOOK = {
  tailor: { skin: '#e2b48c', hair: '#5a3a2a', coat: '#2c4646', trim: '#c9b48f', accent: '#c8302a', bg: ['#3a2a2a', '#140c0c'] },
  clockmaker: { skin: '#d8a07a', hair: '#8a8a90', coat: '#4a3a28', trim: '#c8a050', accent: '#3a6ac2', bg: ['#3a3020', '#120e08'] },
  carver: { skin: '#c88e64', hair: '#2a1a10', coat: '#3a4a2a', trim: '#a8784a', accent: '#f0c878', bg: ['#2a3420', '#0c1208'] },
};

// ---------------------------------------------------------------- portraits (100x100 units)
function bust(ctx, id) {
  const L = LOOK[id];
  const g = ctx.createRadialGradient(50, 40, 6, 50, 50, 70);
  g.addColorStop(0, L.bg[0]); g.addColorStop(1, L.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 100, 100);
  // shoulders / coat
  paint(ctx, P([[8, 100], [14, 74], [32, 64], [68, 64], [86, 74], [92, 100]]), L.coat, { lw: 2.2, shade: 0.45 });
  paint(ctx, P([[40, 64], [50, 80], [60, 64]]), L.trim, { lw: 1.4 });
  // neck + head
  paint(ctx, rectPath(43, 54, 14, 14, 3), L.skin, { lw: 1.6 });
  paint(ctx, P([[34, 38], [36, 22], [50, 14], [64, 22], [66, 38], [60, 54], [50, 58], [40, 54]]), L.skin, { lw: 2 });
  dot(ctx, 43, 38, 1.8, INK, false); dot(ctx, 57, 38, 1.8, INK, false);
  strokeLine(ctx, [[45, 49], [50, 51], [55, 49]], '#6a2a1a', 1.2, true);
}
const PORTRAIT_DETAIL = {
  tailor: (ctx) => {
    paint(ctx, P([[32, 30], [36, 14], [50, 8], [64, 14], [68, 30], [62, 22], [50, 18], [38, 22]]), LOOK.tailor.hair, { lw: 1.6 });
    strokeLine(ctx, [[20, 70], [36, 66], [50, 76], [64, 66], [80, 70]], '#e8c84a', 3, true); // measuring tape over shoulders
    for (let i = 0; i < 8; i++) strokeLine(ctx, [[24 + i * 7, 68 + Math.sin(i) * 2], [24 + i * 7, 71 + Math.sin(i) * 2]], INK, 0.6);
    spool(ctx, 80, 86, 1, LOOK.tailor.accent); needle(ctx, 16, 78, 28, 90, '#c8302a');
  },
  clockmaker: (ctx) => {
    paint(ctx, P([[32, 32], [34, 18], [50, 10], [66, 18], [68, 32], [60, 20], [40, 20]]), LOOK.clockmaker.hair, { lw: 1.6 });
    for (const x of [43, 57]) { paint(ctx, ellipsePath(x, 37, 6, 6), '#c8a050', { lw: 1.4, light: 0.5 }); paint(ctx, ellipsePath(x, 37, 4, 4), 'rgba(120,180,220,0.6)', { lw: 0.8 }); }
    strokeLine(ctx, [[49, 37], [51, 37]], '#c8a050', 1.6); strokeLine(ctx, [[37, 36], [33, 32]], '#5a3a18', 1.4);
    gear(ctx, 78, 84, 10, '#c8a050', 10, 0.2); gear(ctx, 66, 92, 6, '#9aa4ae', 8, 0.5); key(ctx, 22, 84, 0.9, -0.5);
  },
  carver: (ctx) => {
    paint(ctx, P([[32, 30], [34, 14], [50, 8], [66, 14], [68, 30], [58, 18], [42, 18]]), LOOK.carver.hair, { lw: 1.6 });
    paint(ctx, P([[38, 50], [50, 60], [62, 50], [60, 58], [50, 64], [40, 58]]), LOOK.carver.hair, { lw: 1.2 }); // beard
    paint(ctx, P([[34, 66], [66, 66], [70, 100], [30, 100]]), '#7a5a3a', { lw: 1.6 }); // apron
    for (let i = 0; i < 5; i++) strokeLine(ctx, [[18 + i * 5, 90 - i * 3], [24 + i * 5, 88 - i * 3], [21 + i * 5, 94 - i * 3]], '#d8b880', 1.2, true); // shavings
    chisel(ctx, 80, 84, 1.1, 0.5); mallet(ctx, 22, 84, 0.8, -0.6);
  },
};
export function drawPortrait(ctx, id) { bust(ctx, id); PORTRAIT_DETAIL[id](ctx); }

/** Character-select image: portrait + a signature still life (100x100 units). */
export function drawSelect(ctx, id) {
  drawPortrait(ctx, id);
  if (id === 'clockmaker') { clock(ctx, 16, 18, 10, 3, 10); spring(ctx, 86, 18, 8, 20, '#c8a050', 4); }
  else if (id === 'carver') { whet(ctx, 16, 18, 0.6); sparkle(ctx, 86, 16, 5); }
  else { scissors(ctx, 16, 18, 0.6, 0.6, 0.3); sparkle(ctx, 86, 16, 5); }
}

// ---------------------------------------------------------------- resource icons (100x100)
export const RESOURCE_ICONS = {
  res_tailor: (ctx) => { spool(ctx, 50, 50, 2.6, '#c8302a'); },
  res_clockmaker: (ctx) => { key(ctx, 50, 50, 2.4, -0.6); },
  res_carver: (ctx) => { chisel(ctx, 50, 54, 2.2, 0.6); sparkle(ctx, 72, 24, 9, '#ffe7a8'); },
};

// ---------------------------------------------------------------- hands (100x100 per side)
function sleeveAndPalm(ctx, side, L) {
  const flip = side === 'left';
  ctx.save();
  if (flip) { ctx.translate(100, 0); ctx.scale(-1, 1); }
  const sleeve = P([[58, 100], [60, 84], [70, 70], [84, 64], [100, 64], [100, 100]]);
  paint(ctx, sleeve, L.coat, { lw: 2.4, bounds: [58, 64, 42, 36], shade: 0.5 });
  paint(ctx, P([[62, 78], [68, 68], [80, 62], [86, 66], [80, 72], [68, 82]]), L.trim, { lw: 2, bounds: [62, 62, 24, 20] });
  paint(ctx, P([[50, 58], [56, 48], [66, 46], [76, 54], [78, 64], [70, 72], [60, 72], [52, 68]]), L.skin, { lw: 2.2, bounds: [50, 46, 28, 26] });
  for (const f of [[[52, 52], [46, 50], [42, 54], [44, 58], [52, 58]], [[52, 58], [45, 57], [42, 61], [45, 65], [53, 64]], [[53, 64], [47, 64], [45, 68], [48, 71], [56, 69]]]) paint(ctx, P(f), L.skin, { lw: 1.8, shade: 0.35 });
  ctx.restore();
}
const HANDS = {
  clockmaker: {
    right: (ctx) => { // wrench + brass gear glove
      paint(ctx, polyPath([[48, 50], [20, 14], [26, 10], [54, 46]]), '#9aa4ae', { lw: 1.6, light: 0.5 });
      paint(ctx, P([[16, 4], [30, 4], [34, 14], [26, 20], [20, 12], [14, 14]]), '#9aa4ae', { lw: 1.6, light: 0.5 });
      sleeveAndPalm(ctx, 'right', LOOK.clockmaker);
      gear(ctx, 70, 60, 6, '#c8a050', 8, 0.3);
    },
    left: (ctx) => { // winding key held up
      key(ctx, 46, 30, 1.8, -1.0);
      spring(ctx, 70, 26, 8, 20, '#c8a050', 4);
      sleeveAndPalm(ctx, 'left', LOOK.clockmaker);
    },
  },
  carver: {
    right: (ctx) => { chisel(ctx, 40, 30, 2.0, -0.7); sleeveAndPalm(ctx, 'right', LOOK.carver); },
    left: (ctx) => { mallet(ctx, 50, 34, 1.8, 0.6); sleeveAndPalm(ctx, 'left', LOOK.carver); for (let i = 0; i < 3; i++) strokeLine(ctx, [[20 + i * 6, 20], [26 + i * 6, 18], [22 + i * 6, 24]], '#d8b880', 1.2, true); },
  },
  tailor: { right: drawRightHand, left: drawLeftHand },
};

/** Returns { left, right } canvases for a character (default Tailor = the original Phase 01 hands). */
export function buildCharacterHands(px, id = 'tailor') {
  const set = HANDS[id] || HANDS.tailor;
  const out = {};
  for (const side of ['left', 'right']) {
    const c = makeCanvas(px, px);
    const ctx = c.getContext('2d');
    ctx.scale(px / 100, px / 100);
    set[side](ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    grain(ctx, 0, 0, px, px, artRng(`hands_${id}${side}`), 0.08);
    out[side] = c;
  }
  return out;
}

function render(fn, w, h, label) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.scale(w / 100, h / 100);
  fn(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  grain(ctx, 0, 0, w, h, artRng(label), 0.06);
  return c;
}
export const renderPortrait = (id, px = 192) => render((ctx) => drawPortrait(ctx, id), px, px, 'portrait_' + id);
export const renderSelect = (id, px = 256) => render((ctx) => drawSelect(ctx, id), px, px, 'select_' + id);
export const renderResourceIcon = (iconId, px = 64) => render(RESOURCE_ICONS[iconId], px, px, iconId);

export const CHARACTER_ART_IDS = [
  ...CHARACTERS.map((id) => `hands_${id}`), ...CHARACTERS.map((id) => `portrait_${id}`),
  ...CHARACTERS.map((id) => `select_${id}`), ...Object.keys(RESOURCE_ICONS),
];
// keep tree-shaking honest for helpers only used by some builds
void woodGrain; void stitches; void ellipsePath;
