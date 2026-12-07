// Layered enemy + helper billboard sprites (Dark Whimsical Illustrated), 100x100 units, feet ~y97.
// Each enemy = BASE layer (with the scars/holes revealed when parts come off) + one layer per
// targetable part + a generated BROKEN variant of every part layer. Layers share one coordinate
// space so they stack exactly on the billboard; removed parts simply hide their layer.
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK, woodGrain } from './paint.js';
import { doll, caterpillar, duck, bear, mimic, captain, keeper, tinRecruit, lostTinling, lostBlockling, lostPlush } from './enemiesP4.js';
import { AF_ENEMIES } from './enemiesAF.js';

const P = (pts) => smoothPath(pts);

// ------------------------------------------------------------------ Patched Rabbit
const rabbit = {
  base(ctx) {
    paint(ctx, P([[40, 30], [30, 14], [22, 4], [14, 8], [20, 20], [32, 34]]), '#c79c86');
    paint(ctx, P([[36, 28], [28, 16], [22, 9], [19, 12], [26, 22], [33, 31]]), '#e3b9b4', { lw: 1.2, shade: 0.2 });
    stitches(ctx, [[24, 12], [28, 18]], '#3b2414', 1, [1.2, 1]);
    paint(ctx, P([[56, 30], [58, 12], [64, 0], [70, 6], [68, 20], [62, 34]]), '#c79c86');
    paint(ctx, P([[59, 28], [61, 13], [65, 5], [67, 9], [65, 20], [62, 30]]), '#e3b9b4', { lw: 1.2, shade: 0.2 });
    paint(ctx, P([[30, 84], [26, 96], [42, 98], [44, 86]]), '#b98c76');
    paint(ctx, P([[70, 84], [74, 96], [58, 98], [56, 86]]), '#b98c76');
    const body = P([[50, 44], [66, 50], [74, 68], [70, 88], [50, 92], [30, 88], [26, 68], [34, 50]]);
    paint(ctx, body, '#c9a08a', { bounds: [26, 44, 48, 48] });
    // torn hole under the belly patch (revealed when the patch is removed)
    paint(ctx, P([[32, 64], [40, 62], [46, 65], [45, 74], [38, 77], [32, 73]]), '#3a2418', { lw: 1.4, shade: 0, light: 0 });
    for (const [x, y] of [[36, 68], [41, 71], [38, 74]]) paint(ctx, ellipsePath(x, y, 2.6, 2), '#f2eee4', { lw: 0.8, shade: 0.1 });
    ctx.save(); ctx.clip(body); ctx.fillStyle = '#4a6a8a'; ctx.fillRect(54, 52, 13, 12); ctx.restore();
    ctx.lineWidth = 1.4; ctx.strokeStyle = INK; ctx.strokeRect(54, 52, 13, 12);
    stitches(ctx, [[55, 53], [66, 53], [66, 63], [55, 63], [55, 53]], '#efe2c4', 0.9, [1.6, 1.3], false);
    paint(ctx, P([[30, 54], [18, 66], [16, 74], [24, 72], [34, 62]]), '#c29682');
    for (const [x, y, a] of [[16, 74, -0.4], [19, 75, 0]]) { strokeLine(ctx, [[x, y], [x + Math.sin(a) * 2, y + 6]], '#c8ccd2', 1.2); dot(ctx, x, y, 1, '#a83a2a', true, 0.5); }
    // shoulder stump where the right arm attaches (revealed when removed)
    paint(ctx, ellipsePath(68, 56, 5, 4.4), '#a87a66', { lw: 1.3 });
    stitches(ctx, [[64, 54], [68, 58], [72, 55]], '#3b2414', 0.9, [1.2, 1]);
    strokeLine(ctx, [[70, 58], [73, 63], [71, 66]], '#e8d6b0', 0.8, true);
    paint(ctx, P([[50, 22], [66, 28], [70, 40], [62, 50], [38, 50], [30, 40], [34, 28]]), '#cfa690', { bounds: [30, 22, 40, 28] });
    // empty eye socket with a dangling thread (revealed when the button eye is removed)
    paint(ctx, ellipsePath(42, 36, 3.2, 3), '#2a1a12', { lw: 0.9, shade: 0, light: 0 });
    strokeLine(ctx, [[43, 38], [44, 42], [42, 45]], '#3b2414', 0.7, true);
    strokeLine(ctx, [[58, 33], [59, 38]], '#3b2414', 0.8);
    dot(ctx, 59, 40, 3, '#7a2a24', true, 1.1); dot(ctx, 58.4, 39.4, 0.8, '#e88', false);
    stitches(ctx, [[40, 45], [44, 43], [48, 46], [52, 43], [56, 46], [60, 43]], '#2a120a', 1.4, [2, 0.6], false);
    paint(ctx, P([[48, 40], [52, 40], [50, 42.5]]), '#e08a90', { lw: 0.9, shade: 0 });
  },
  arm(ctx) {
    paint(ctx, P([[70, 54], [82, 64], [86, 72], [78, 72], [66, 62]]), '#c29682');
    stitches(ctx, [[70, 58], [80, 66]], '#3b2414', 0.8, [1.3, 1]);
    for (const [x, y, a] of [[86, 72, 0.4], [83, 74, 0]]) { strokeLine(ctx, [[x, y], [x + Math.sin(a) * 2, y + 6]], '#c8ccd2', 1.2); dot(ctx, x, y, 1, '#a83a2a', true, 0.5); }
  },
  patch(ctx) {
    ctx.fillStyle = '#d8c8a8'; ctx.fillRect(30, 62, 18, 16);
    ctx.fillStyle = 'rgba(150,40,34,0.55)';
    for (let i = 0; i < 4; i++) { ctx.fillRect(30 + i * 4.5, 62, 2, 16); ctx.fillRect(30, 62 + i * 4, 18, 2); }
    ctx.lineWidth = 1.4; ctx.strokeStyle = INK; ctx.strokeRect(30, 62, 18, 16);
    stitches(ctx, [[31, 63], [47, 63], [47, 77], [31, 77], [31, 63]], '#efe2c4', 0.9, [1.6, 1.3], false);
    paint(ctx, ellipsePath(48, 79, 3.4, 2.6), '#f2eee4', { lw: 0.8, shade: 0.15 });
  },
  eye(ctx) {
    dot(ctx, 42, 36, 4.4, '#1e2a34', true, 1.2); dot(ctx, 41, 35, 1.1, '#8ab', false);
    for (const [x, y] of [[41, 36], [43, 36], [42, 34.5], [42, 37.5]]) dot(ctx, x, y, 0.5, '#d8c8a8', false);
  },
};

// ------------------------------------------------------------------ Wooden Sentry
const sentry = {
  base(ctx) {
    paint(ctx, rectPath(38, 72, 9, 22, 3), '#9a6a3e', { lw: 1.6 });
    paint(ctx, rectPath(53, 72, 9, 22, 3), '#9a6a3e', { lw: 1.6 });
    paint(ctx, ellipsePath(50, 95, 20, 3.5), '#6a4426', { lw: 1.4 });
    // bare peg joint visible when the hinge is gone
    paint(ctx, rectPath(44, 66, 12, 8, 2), '#6a4426', { lw: 1.2 });
    dot(ctx, 50, 70, 1.4, '#2a160a', false);
    const body = rectPath(33, 40, 34, 30, 8);
    paint(ctx, body, '#a8784a', { bounds: [33, 40, 34, 30] });
    ctx.save(); ctx.clip(body);
    woodGrain(ctx, 33, 40, 34, 30, artRng('sentrybody'), { vertical: true, lines: 6 });
    ctx.fillStyle = 'rgba(60,90,140,0.75)'; ctx.fillRect(33, 40, 34, 20);
    ctx.fillStyle = 'rgba(160,140,110,0.5)';
    for (let i = 0; i < 9; i++) ctx.fillRect(33 + ((i * 13) % 34), 42 + ((i * 7) % 16), 3, 1.4);
    ctx.restore();
    ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke(body);
    strokeLine(ctx, [[34, 58], [66, 58]], '#e0b040', 2.2);
    for (const y of [45, 52]) dot(ctx, 50, y, 1.6, '#e0b040', true, 0.7);
    strokeLine(ctx, [[60, 44], [57, 50], [61, 54], [58, 57]], '#2a160a', 0.9);
    paint(ctx, P([[62, 46], [72, 50], [76, 56], [70, 58], [62, 54]]), '#8a5a34', { lw: 1.6 });
    paint(ctx, ellipsePath(50, 30, 12, 12), '#d8b08a', { bounds: [38, 18, 24, 24] });
    dot(ctx, 45, 29, 1.8, INK, false); dot(ctx, 55, 29, 1.8, INK, false);
    dot(ctx, 43, 34, 2.6, 'rgba(200,70,60,0.55)', false); dot(ctx, 57, 34, 2.6, 'rgba(200,70,60,0.55)', false);
    strokeLine(ctx, [[46, 36], [54, 36]], '#3a1a0a', 1.4);
    strokeLine(ctx, [[44, 26], [48, 27.5]], INK, 1.3); strokeLine(ctx, [[56, 26], [52, 27.5]], INK, 1.3);
    paint(ctx, polyPath([[38, 22], [62, 22], [56, 2], [44, 2]]), '#2f4a78', { bounds: [38, 2, 24, 20] });
    paint(ctx, rectPath(36, 20, 28, 4, 1.5), '#e0b040', { lw: 1.4 });
    paint(ctx, ellipsePath(50, 2, 3, 3), '#a82e2a', { lw: 1 });
  },
  spear(ctx) {
    paint(ctx, rectPath(72, 6, 3.4, 86, 1), '#7a5030', { lw: 1.4 });
    paint(ctx, polyPath([[70, 8], [73.7, -2], [77.4, 8], [73.7, 12]]), '#b8bcc4', { lw: 1.4, light: 0.4 });
    paint(ctx, rectPath(70.5, 12, 6.4, 3, 1), '#a82e2a', { lw: 1 });
    paint(ctx, P([[70, 52], [77, 51], [77, 57], [70, 58]]), '#8a5a34', { lw: 1.2 }); // fist on the shaft
  },
  hinge(ctx) {
    paint(ctx, rectPath(41, 64, 18, 10, 2), '#b8923c', { lw: 1.5, light: 0.4 });
    strokeLine(ctx, [[50, 64], [50, 74]], '#5a4020', 1.4);
    for (const [x, y] of [[44, 67], [44, 71], [56, 67], [56, 71]]) dot(ctx, x, y, 1, '#3a2a14', false);
  },
  shield(ctx) {
    paint(ctx, polyPath([[14, 44], [36, 42], [38, 76], [16, 80]]), '#b48a5a', { bounds: [14, 42, 24, 38] });
    ctx.save(); ctx.clip(polyPath([[14, 44], [36, 42], [38, 76], [16, 80]])); woodGrain(ctx, 14, 42, 24, 38, artRng('shield'), { vertical: true, lines: 4 }); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(polyPath([[14, 44], [36, 42], [38, 76], [16, 80]]));
    strokeLine(ctx, [[15, 60], [37, 58]], '#5a3a20', 2.4);
    dot(ctx, 25, 59, 1.6, '#8a8a90', true, 0.6);
    for (const [x, y] of [[14, 50], [13, 66], [37, 70]]) paint(ctx, polyPath([[x, y], [x - 4, y + 1], [x, y + 3]]), '#c8a070', { lw: 0.8 });
  },
};

// ------------------------------------------------------------------ Tin Mouse
const mouse = {
  base(ctx) {
    for (const x of [28, 68]) { paint(ctx, ellipsePath(x, 90, 7, 7), '#3a3430', { lw: 1.6 }); paint(ctx, ellipsePath(x, 90, 2.4, 2.4), '#c8a050', { lw: 0.8 }); }
    // clockwork innards (seen when the shell is gone)
    paint(ctx, P([[18, 86], [22, 70], [36, 60], [58, 58], [76, 64], [82, 78], [80, 86]]), '#3a3632', { bounds: [18, 58, 64, 28], light: 0.1 });
    for (const [x, y, r] of [[40, 72, 7], [56, 70, 5], [66, 78, 4], [30, 78, 4]]) {
      ctx.save(); ctx.translate(x, y);
      const teeth = 10; const pts = [];
      for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2; const rr = i % 2 ? r * 0.8 : r; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      paint(ctx, polyPath(pts), '#b8923c', { lw: 1, bounds: [-r, -r, 2 * r, 2 * r], light: 0.35 });
      dot(ctx, 0, 0, r * 0.25, '#5a4020', false);
      ctx.restore();
    }
    paint(ctx, rectPath(16, 76, 68, 10, 2), '#7a5a4a', { lw: 1.4 });
    for (let i = 0; i < 8; i++) dot(ctx, 22 + i * 8.6, 81, 1, '#4a4038', false);
    paint(ctx, ellipsePath(22, 52, 11, 11), '#8a97a6', { lw: 2, light: 0.35 });
    paint(ctx, ellipsePath(22, 52, 6, 6), '#c88a8a', { lw: 1.2, shade: 0.2 });
    paint(ctx, P([[8, 74], [6, 62], [14, 56], [26, 58], [30, 70], [22, 78]]), '#97a4b2', { bounds: [6, 56, 24, 22], light: 0.35 });
    const g = ctx.createRadialGradient(13, 64, 0, 13, 64, 6);
    g.addColorStop(0, 'rgba(255,90,60,0.9)'); g.addColorStop(1, 'rgba(255,60,40,0)');
    ctx.fillStyle = g; ctx.fillRect(6, 57, 14, 14);
    dot(ctx, 13, 64, 2, '#ff6a4a', true, 0.8);
    dot(ctx, 4.5, 72, 1.8, '#2a1410', true, 0.6);
    paint(ctx, polyPath([[7, 76], [10, 76], [8.5, 80]]), '#f2eee4', { lw: 0.8, shade: 0 });
    paint(ctx, polyPath([[11, 76], [14, 76], [12.5, 79.5]]), '#f2eee4', { lw: 0.8, shade: 0 });
    for (const dy of [-2, 1, 4]) strokeLine(ctx, [[6, 72 + dy * 0.6], [-1, 70 + dy * 1.6]], '#c8ccd2', 0.6);
    // key socket
    dot(ctx, 57, 50, 2.2, '#2a2420', true, 0.8);
  },
  tail(ctx) {
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const x = 80 + t * 16 + Math.sin(t * 18) * 2; const y = 74 - t * 30 + Math.cos(t * 18) * 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    ctx.strokeStyle = '#a8adb6'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    dot(ctx, 96, 44, 1.8, '#c8a050', true, 0.6);
  },
  shell(ctx) {
    const shell = P([[14, 80], [16, 66], [32, 52], [56, 48], [76, 56], [86, 72], [84, 80]]);
    paint(ctx, shell, '#8a97a6', { bounds: [14, 48, 72, 32], light: 0.35 });
    ctx.save(); ctx.clip(shell);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(24, 56, 46, 3);
    ctx.restore();
    stitches(ctx, [[30, 54], [44, 50], [60, 50], [74, 58]], '#5a6470', 1, [1, 2.2]);
    for (let i = 0; i < 7; i++) dot(ctx, 22 + i * 9.5, 76, 0.9, '#4a5460', false);
  },
  key(ctx) {
    strokeLine(ctx, [[56, 49], [58, 38]], INK, 3); strokeLine(ctx, [[56, 49], [58, 38]], '#c8a050', 1.6);
    paint(ctx, P([[50, 36], [58, 30], [66, 36], [58, 40]]), '#d8b050', { lw: 1.6 });
    dot(ctx, 54.5, 35.5, 1.5, '#5a4020', false); dot(ctx, 61.5, 35.5, 1.5, '#5a4020', false);
  },
};

// ------------------------------------------------------------------ helper
function stitchDoll(ctx) {
  paint(ctx, polyPath([[70, 74], [94, 22], [96, 23], [73, 76]]), '#c8ccd2', { lw: 1.3, light: 0.4 });
  paint(ctx, rectPath(38, 74, 9, 22, 4), '#efe2c4', { lw: 1.5 });
  paint(ctx, rectPath(53, 74, 9, 22, 4), '#efe2c4', { lw: 1.5 });
  stitches(ctx, [[38, 88], [47, 88]], '#7a4a2a', 0.9, [1.4, 1]); stitches(ctx, [[53, 88], [62, 88]], '#7a4a2a', 0.9, [1.4, 1]);
  const dress = P([[40, 46], [60, 46], [72, 80], [28, 80]]);
  paint(ctx, dress, '#3f6e8a', { bounds: [28, 46, 44, 34] });
  ctx.save(); ctx.clip(dress); ctx.fillStyle = '#b8463a'; ctx.fillRect(28, 62, 22, 20); ctx.fillStyle = '#d7a73a'; ctx.fillRect(50, 66, 24, 16); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(dress);
  stitches(ctx, [[30, 62], [50, 62], [50, 80]], '#efe2c4', 0.9, [1.6, 1.3], false);
  paint(ctx, P([[40, 50], [28, 60], [26, 66], [32, 64], [42, 56]]), '#efe2c4', { lw: 1.5 });
  paint(ctx, P([[60, 50], [70, 62], [74, 72], [68, 70], [58, 56]]), '#efe2c4', { lw: 1.5 });
  for (let i = 0; i < 11; i++) strokeLine(ctx, [[33 + i * 3.4, 16], [30 + i * 4, 40 + (i % 3) * 3]], '#2a8a7a', 3.2);
  paint(ctx, ellipsePath(50, 30, 15, 15), '#f0dcc0', { bounds: [35, 15, 30, 30] });
  for (let i = 0; i < 9; i++) strokeLine(ctx, [[37 + i * 3.4, 14], [36 + i * 3.6, 22]], '#2f9a88', 3);
  dot(ctx, 44, 31, 3.2, '#2a2a3a', true, 1); dot(ctx, 56, 31, 3.2, '#2a2a3a', true, 1);
  stitches(ctx, [[45, 38], [50, 40], [55, 38]], '#7a2020', 1.1, [1.3, 0.9]);
  dot(ctx, 40, 36, 2.6, 'rgba(220,100,100,0.5)', false); dot(ctx, 60, 36, 2.6, 'rgba(220,100,100,0.5)', false);
  paint(ctx, P([[40, 18], [42, 8], [58, 8], [60, 18]]), '#c8a050', { lw: 1.5 });
}

// layer order = draw order on the billboard (back to front)
const SH_ENEMIES = {
  enemy_patched_rabbit: { layers: rabbit, order: ['patch', 'arm', 'eye'], broken: { arm: 'tear', patch: 'tear', eye: 'crack' }, pivot: { arm: [68, 58], patch: [39, 70], eye: [42, 36] } },
  enemy_wooden_sentry: { layers: sentry, order: ['hinge', 'spear', 'shield'], broken: { spear: 'snap', hinge: 'bend', shield: 'crack' }, pivot: { spear: [73, 52], hinge: [50, 69], shield: [26, 60] } },
  enemy_tin_mouse: { layers: mouse, order: ['shell', 'tail', 'key'], broken: { tail: 'bend', key: 'bend', shell: 'dent' }, pivot: { tail: [82, 70], key: [57, 46], shell: [50, 64] } },
  // Phase 04 roster
  enemy_button_doll: { layers: doll, order: ['spool', 'arm', 'eyes'], broken: { spool: 'tear', arm: 'bend', eyes: 'crack' }, pivot: { spool: [26, 47], arm: [70, 56], eyes: [50, 34] } },
  enemy_block_caterpillar: { layers: caterpillar, order: ['rear', 'middle', 'head'], broken: { rear: 'crack', middle: 'crack', head: 'snap' }, pivot: { rear: [21, 69], middle: [46, 62], head: [73, 51] } },
  enemy_windup_duck: { layers: duck, order: ['feet', 'key', 'beak'], broken: { feet: 'bend', key: 'bend', beak: 'dent' }, pivot: { feet: [50, 88], key: [14, 54], beak: [86, 38] } },
  enemy_plush_bear: { layers: bear, order: ['chest', 'arm', 'heart'], broken: { chest: 'tear', arm: 'tear', heart: 'tear' }, pivot: { chest: [50, 66], arm: [82, 44], heart: [48, 47] } },
  enemy_toybox_mimic: { layers: mimic, order: ['lid', 'tongue', 'lock'], broken: { lid: 'crack', tongue: 'bend', lock: 'dent' }, pivot: { lid: [50, 28], tongue: [72, 48], lock: [50, 70] } },
  enemy_toy_captain: { layers: captain, order: ['drum', 'sword', 'badge'], broken: { drum: 'tear', sword: 'snap', badge: 'dent' }, pivot: { drum: [26, 70], sword: [80, 30], badge: [57, 47] } },
  enemy_grand_toy_keeper: { layers: keeper, order: ['drawer', 'claw', 'bell', 'core', 'phase2'], overlays: ['phase2'], broken: { drawer: 'crack', claw: 'bend', bell: 'dent', core: 'crack', phase2: 'crack' }, pivot: { drawer: [49, 73], claw: [88, 48], bell: [50, 38], core: [50, 50], phase2: [50, 50] } },
  enemy_tin_recruit: { layers: { base: tinRecruit }, order: [], broken: {}, pivot: {} },
  enemy_lost_tinling: { layers: { base: lostTinling }, order: [], broken: {}, pivot: {} },
  enemy_lost_blockling: { layers: { base: lostBlockling }, order: [], broken: {}, pivot: {} },
  enemy_lost_plush: { layers: { base: lostPlush }, order: [], broken: {}, pivot: {} },
};
for (const v of Object.values(SH_ENEMIES)) v.biome = 'storage_halls';
// Phase 07: every biome's roster in one registry; atlases are built PER BIOME (see buildEnemyAtlas).
const ENEMIES = { ...SH_ENEMIES, ...AF_ENEMIES };
export const ENEMY_BIOMES = Object.fromEntries(Object.entries(ENEMIES).map(([k, v]) => [k, v.biome]));
export const ENEMY_LAYERS = Object.fromEntries(Object.entries(ENEMIES).map(([k, v]) => [k, v.order.slice()]));
/** Presentation-only layers (not parts) that start hidden, e.g. the boss Phase 2 overlay. */
export const ENEMY_OVERLAYS = Object.fromEntries(Object.entries(ENEMIES).map(([k, v]) => [k, (v.overlays || []).slice()]));
export const ENEMY_SPRITES = [...Object.keys(ENEMIES).map((k) => [k, null]), ['helper_stitch_doll', stitchDoll]];

/** Broken look: deform around a pivot, then cracks/tears only inside the layer's own pixels. */
function drawBroken(ctx, fn, style, pivot, rng) {
  const rot = { tear: -0.12, crack: 0.05, snap: 0.32, bend: 0.22, dent: 0.03 }[style] || 0.08;
  const shift = { tear: [0, 2], crack: [0, 0], snap: [3, 4], bend: [2, 2], dent: [0, 1.5] }[style] || [0, 0];
  ctx.save();
  ctx.translate(pivot[0] + shift[0], pivot[1] + shift[1]);
  ctx.rotate(rot);
  ctx.translate(-pivot[0], -pivot[1]);
  fn(ctx);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(30,14,8,0.28)';
  ctx.fillRect(-10, -10, 120, 120);
  ctx.strokeStyle = style === 'tear' ? '#1a0a06' : '#140c08';
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    ctx.lineWidth = 0.8 + rng.next() * 1.4;
    ctx.beginPath();
    let x = pivot[0] + rng.range(-8, 8), y = pivot[1] + rng.range(-8, 8);
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) { x += rng.range(-5, 5); y += rng.range(-5, 5); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();
  if (style === 'tear') for (let k = 0; k < 3; k++) paint(ctx, ellipsePath(pivot[0] + rng.range(-6, 6), pivot[1] + rng.range(-5, 5), 2.4, 1.8), '#f2eee4', { lw: 0.7, shade: 0.1 });
  if (style === 'dent' || style === 'bend') { ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(pivot[0], pivot[1], 6, 0.2, 2.2); ctx.stroke(); ctx.restore(); }
}

/** Asset metadata (Phase 05 · K): atlas cell order + per-layer pivot/broken style, no drawing. */
export function enemyAtlasLayout(biome = null) {
  const cells = [];
  for (const [art, e] of Object.entries(ENEMIES)) {
    if (biome && e.biome !== biome) continue;
    cells.push({ id: `${art}:base`, art, layer: 'base', variant: 'active', order: 0 });
    e.order.forEach((layer, i) => {
      const overlay = (e.overlays || []).includes(layer);
      cells.push({ id: `${art}:${layer}`, art, layer, variant: 'active', order: i + 1, pivot: e.pivot[layer] || null, overlay });
      if (!overlay) cells.push({ id: `${art}:${layer}:broken`, art, layer, variant: 'broken', order: i + 1, pivot: e.pivot[layer] || null, brokenStyle: e.broken[layer] });
    });
  }
  cells.push({ id: 'helper_stitch_doll', art: 'helper_stitch_doll', layer: 'base', variant: 'active', order: 0 });
  return { cells, grid: Math.ceil(Math.sqrt(cells.length)), pad: 0.05 };
}

/** Atlas cells: `${art}:base`, `${art}:${layer}`, `${art}:${layer}:broken`, helper. 5x5 grid. */
export function buildEnemyAtlas(size, biome = 'storage_halls') {
  const rects = {};
  const jobs = [];
  for (const [art, e] of Object.entries(ENEMIES)) {
    if (biome && e.biome !== biome) continue; // Phase 07: one atlas per biome (old biome disposed on transition)
    jobs.push([`${art}:base`, (c) => e.layers.base(c)]);
    for (const layer of e.order) {
      jobs.push([`${art}:${layer}`, (c) => e.layers[layer](c)]);
      if ((e.overlays || []).includes(layer)) continue; // overlays have no broken variant
      jobs.push([`${art}:${layer}:broken`, (c) => drawBroken(c, e.layers[layer], e.broken[layer], e.pivot[layer], artRng(`broken:${art}:${layer}`))]);
    }
  }
  jobs.push(['helper_stitch_doll', stitchDoll]);
  // One shared atlas texture for every combat actor (one material, batched draw calls).
  const grid = Math.ceil(Math.sqrt(jobs.length));
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const cell = size / grid;
  const pad = cell * 0.05;
  jobs.forEach(([id, draw], i) => {
    const cx = (i % grid) * cell, cy = Math.floor(i / grid) * cell;
    // draw each layer in isolation on a scratch canvas so source-atop effects only touch it
    const scratch = makeCanvas(Math.ceil(cell), Math.ceil(cell));
    const sc = scratch.getContext('2d');
    sc.translate(pad, pad);
    sc.scale((cell - 2 * pad) / 100, (cell - 2 * pad) / 100);
    draw(sc);
    sc.setTransform(1, 0, 0, 1, 0, 0);
    grain(sc, 0, 0, cell, cell, artRng('eg' + id), 0.08, Math.floor((cell * cell) / 70));
    ctx.drawImage(scratch, cx, cy);
    rects[id] = [cx / size, 1 - (cy + cell) / size, (cx + cell) / size, 1 - cy / size];
  });
  return { canvas, rects, pad: 0.05, cells: jobs.length, grid };
}

/** Full composite (all parts active) for UI portraits. */
export function renderEnemySprite(id, px, partStates = {}) {
  const c = makeCanvas(px, px);
  const ctx = c.getContext('2d');
  ctx.scale(px / 100, px / 100);
  if (id === 'helper_stitch_doll') { stitchDoll(ctx); return c; }
  const e = ENEMIES[id];
  if (!e) throw new Error('Unknown enemy sprite ' + id);
  e.layers.base(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const layer of e.order) {
    const st = partStates[layer] || ((e.overlays || []).includes(layer) ? 'removed' : 'active');
    if (st === 'removed') continue;
    const s2 = makeCanvas(px, px);
    const x = s2.getContext('2d');
    x.scale(px / 100, px / 100);
    if (st === 'broken') drawBroken(x, e.layers[layer], e.broken[layer], e.pivot[layer], artRng(`broken:${id}:${layer}`));
    else e.layers[layer](x);
    ctx.drawImage(s2, 0, 0);
  }
  return c;
}
