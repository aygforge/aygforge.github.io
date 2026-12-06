// Workshop product + module icons (Phase 05 functional art, replaceable in Phase 12 by asset ID).
// Each product family gets its own silhouette built from the shared tailoring motifs; modules sit in a
// brass socket frame with an individual emblem. No text is baked in (names come from TR/EN loc).
import { makeCanvas, smoothPath, polyPath, ellipsePath, rectPath, paint, strokeLine, stitches, dot, grain, artRng, INK, woodGrain } from './paint.js';
import { MOTIFS } from './cardArt.js';

const { scissors, needle, spool, patch, doll, slash, sparkle, bolt } = MOTIFS;
const M = MOTIFS; // Phase 06 artisan motifs (gear, spring, clock, key, chisel, mallet, plank, notch, whet, shield, burst, punchCard)
const rng6 = (id) => artRng('ws6' + id);
const P = (pts) => smoothPath(pts);
const gear = (c, x, y, r, col = '#c8a050', teeth = 10) => {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2; const rr = i % 2 ? r * 0.78 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  paint(c, polyPath(pts), col, { lw: 1.4, light: 0.45 });
  paint(c, ellipsePath(x, y, r * 0.32, r * 0.32), '#5a3a18', { lw: 1 });
};
const wood = (c, x, y, w, h, col = '#9a6a3a', seed = 'w') => { paint(c, rectPath(x, y, w, h, 2), col, { lw: 1.6 }); c.save(); c.clip(rectPath(x, y, w, h, 2)); woodGrain(c, x, y, w, h, artRng(seed), { lines: 3 }); c.restore(); };

// Products: drawn in a 100x100 box.
const PRODUCTS = {
  prod_shears: (c) => scissors(c, 50, 52, 1.7, 0.6, 0.38),
  prod_pinking: (c) => { scissors(c, 46, 54, 1.6, 0.5, 0.3, '#3a6a4a'); const zz = []; for (let i = 0; i <= 8; i++) zz.push([14 + i * 9, 88 + (i % 2 ? -4 : 4)]); strokeLine(c, zz, '#efe2c4', 2.4); },
  prod_apron: (c) => { paint(c, P([[30, 18], [70, 18], [74, 40], [80, 86], [20, 86], [26, 40]]), '#7a5a3a', { lw: 2 }); patch(c, 50, 62, 26, 18, '#4a6a8a', 0.05); stitches(c, [[26, 44], [74, 44]], '#e8c84a', 1.4, [3, 2], false); strokeLine(c, [[30, 18], [22, 6]], '#efe2c4', 2); strokeLine(c, [[70, 18], [78, 6]], '#efe2c4', 2); },
  prod_spool: (c) => { spool(c, 50, 50, 2.2, '#c8302a'); sparkle(c, 80, 20, 6); },
  prod_reel: (c) => { spool(c, 42, 52, 1.9, '#e8d8f0'); strokeLine(c, [[56, 50], [70, 34], [88, 30]], '#e8d8f0', 1.6, true); sparkle(c, 84, 70, 6, '#fff2c8'); },
  prod_needle: (c) => { needle(c, 84, 14, 20, 84, '#3a6ac2', [[40, 70], [30, 50], [16, 44]]); sparkle(c, 80, 20, 7); },
  prod_doll: (c) => { doll(c, 50, 54, 2.0); paint(c, rectPath(24, 40, 52, 8, 3), '#5a3a2a', { lw: 1.4 }); for (const x of [30, 50, 70]) dot(c, x, 44, 2.6, '#e8c84a'); },
  prod_cloak: (c) => { paint(c, P([[50, 10], [76, 22], [88, 88], [12, 88], [24, 22]]), '#4a3a5a', { lw: 2 }); patch(c, 36, 50, 18, 16, '#8a4a3a', 0.2); patch(c, 64, 64, 20, 16, '#3f6e8a', -0.2); patch(c, 52, 32, 14, 10, '#b8892e', 0.1); },
  prod_tape: (c) => { paint(c, ellipsePath(40, 48, 26, 26), '#e8c84a', { lw: 2 }); paint(c, ellipsePath(40, 48, 9, 9), '#8a6a2a', { lw: 1.4 }); paint(c, P([[58, 64], [92, 70], [92, 82], [56, 76]]), '#e8d48a', { lw: 1.4 }); for (let i = 0; i < 8; i++) strokeLine(c, [[62 + i * 4, 67 + i * 0.6], [62 + i * 4, 71 + i * 0.6]], INK, 0.8); },
  prod_thimble: (c) => { paint(c, P([[30, 84], [32, 36], [50, 18], [68, 36], [70, 84]]), '#b8bcc4', { lw: 2, light: 0.5 }); for (let y = 36; y < 80; y += 8) for (let x = 38; x < 66; x += 8) dot(c, x + (y % 16 ? 4 : 0), y, 1.6, '#6a6e76', false); paint(c, rectPath(28, 80, 44, 8, 2), '#c8a050', { lw: 1.4 }); },
  prod_kit: (c) => { paint(c, rectPath(14, 40, 72, 46, 5), '#5a2a3a', { lw: 2 }); paint(c, rectPath(14, 34, 72, 12, 4), '#7a3a4a', { lw: 1.6 }); scissors(c, 38, 62, 0.9, 0.2, 0.25, '#c8a050'); needle(c, 82, 50, 60, 76, '#ffd98a'); sparkle(c, 82, 20, 8, '#ffd98a'); },
  prod_pattern: (c) => { paint(c, polyPath([[18, 14], [80, 18], [84, 86], [16, 82]]), '#d8c8a0', { lw: 1.8 }); stitches(c, [[34, 30], [66, 32], [70, 70], [30, 68], [34, 30]], '#8a3a3a', 1.6, [3, 2.4], false); doll(c, 50, 50, 0.9); },
  prod_bracer: (c) => { paint(c, P([[22, 30], [78, 26], [82, 74], [18, 76]]), '#6a4a3a', { lw: 2 }); for (let i = 0; i < 7; i++) strokeLine(c, [[26 + i * 8, 30], [24 + i * 8, 12]], '#c0c6ce', 1.6); stitches(c, [[22, 52], [80, 50]], '#e8c84a', 1.4, [3, 2], false); },
  prod_mending: (c) => { paint(c, rectPath(18, 30, 64, 48, 6), '#c8a07a', { lw: 2 }); paint(c, rectPath(42, 40, 16, 28, 2), '#c83a3a', { lw: 1.2 }); paint(c, rectPath(36, 46, 28, 16, 2), '#c83a3a', { lw: 1.2 }); strokeLine(c, [[34, 30], [40, 18], [60, 18], [66, 30]], '#5a3a2a', 2.6, true); },
  prod_ripper: (c) => { paint(c, rectPath(44, 50, 14, 40, 4), '#a8342e', { lw: 1.6 }); paint(c, P([[47, 50], [55, 50], [54, 24], [58, 12], [50, 18], [48, 30]]), '#c0c6ce', { lw: 1.4, light: 0.5 }); slash(c, [[16, 30], [36, 14]]); },
  prod_mallet: (c) => { wood(c, 46, 40, 10, 52, '#8a5a30', 'mh'); wood(c, 18, 16, 64, 30, '#a8784a', 'mt'); },
  prod_toolkit: (c) => { paint(c, rectPath(12, 46, 76, 38, 5), '#4a5a3a', { lw: 2 }); strokeLine(c, [[36, 46], [40, 34], [60, 34], [64, 46]], '#2a2018', 3, true); paint(c, polyPath([[24, 40], [44, 20], [48, 24], [28, 44]]), '#9aa4ae', { lw: 1.3, light: 0.5 }); paint(c, polyPath([[60, 42], [80, 14], [84, 18], [66, 44]]), '#9aa4ae', { lw: 1.3, light: 0.5 }); },
  prod_vest: (c) => { paint(c, P([[28, 14], [44, 20], [56, 20], [72, 14], [82, 84], [18, 84]]), '#5a6a4a', { lw: 2 }); for (let y = 34; y < 80; y += 12) stitches(c, [[24, y], [76, y]], '#e8d8b0', 1.2, [2.4, 2], false); for (const y of [36, 50, 64]) dot(c, 50, y, 3, '#c8a050'); },
  prod_watch: (c) => { paint(c, ellipsePath(50, 56, 30, 30), '#c8a050', { lw: 2, light: 0.5 }); paint(c, ellipsePath(50, 56, 24, 24), '#efe2c4', { lw: 1.2 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; strokeLine(c, [[50 + Math.cos(a) * 19, 56 + Math.sin(a) * 19], [50 + Math.cos(a) * 22, 56 + Math.sin(a) * 22]], INK, 1); } strokeLine(c, [[50, 56], [50, 40]], INK, 2.2); strokeLine(c, [[50, 56], [62, 62]], INK, 2.2); paint(c, rectPath(44, 16, 12, 10, 3), '#c8a050', { lw: 1.4 }); },
  prod_button: (c) => { paint(c, ellipsePath(50, 50, 32, 32), '#c25a3a', { lw: 2, light: 0.4 }); paint(c, ellipsePath(50, 50, 24, 24), '#a8442a', { lw: 1 }); for (const [dx, dy] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) dot(c, 50 + dx, 50 + dy, 3.4, '#2a120a', false); strokeLine(c, [[43, 43], [57, 57]], '#efe2c4', 2); strokeLine(c, [[57, 43], [43, 57]], '#efe2c4', 2); sparkle(c, 82, 18, 6); },
  prod_buckler: (c) => { paint(c, ellipsePath(50, 52, 36, 36), '#9aa4ae', { lw: 2, light: 0.5 }); paint(c, ellipsePath(50, 52, 12, 12), '#6a7480', { lw: 1.4, light: 0.5 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; dot(c, 50 + Math.cos(a) * 28, 52 + Math.sin(a) * 28, 2.2, '#5a6470'); } strokeLine(c, [[28, 34], [36, 42]], INK, 1.4); },
  prod_gauntlet: (c) => { paint(c, P([[30, 88], [28, 50], [34, 22], [44, 18], [50, 30], [58, 16], [68, 20], [72, 50], [70, 88]]), '#8a8a90', { lw: 2, light: 0.5 }); gear(c, 50, 62, 12); },
  prod_lantern: (c) => { paint(c, rectPath(32, 30, 36, 50, 4), '#3a2a1a', { lw: 2 }); const g = c.createRadialGradient(50, 55, 2, 50, 55, 22); g.addColorStop(0, '#fff2b0'); g.addColorStop(1, '#e8a040'); paint(c, rectPath(37, 36, 26, 38, 3), g, { lw: 1 }); strokeLine(c, [[40, 30], [50, 14], [60, 30]], '#3a2a1a', 2.4, true); },
  prod_boots: (c) => { for (const [x, col] of [[30, '#6a4426'], [60, '#7a5430']]) { paint(c, P([[x, 20], [x + 16, 20], [x + 16, 70], [x + 30, 76], [x + 28, 88], [x - 2, 88]]), col, { lw: 1.8 }); stitches(c, [[x + 2, 30], [x + 14, 30]], '#e8d8b0', 1.1, [2, 1.6], false); } },
  prod_clamp: (c) => { paint(c, P([[20, 20], [70, 20], [70, 34], [34, 34], [34, 66], [70, 66], [70, 80], [20, 80]]), '#4a6a8a', { lw: 2, light: 0.4 }); strokeLine(c, [[60, 34], [60, 66]], '#c0c6ce', 3.4); paint(c, rectPath(54, 8, 12, 14, 3), '#a8784a', { lw: 1.4 }); wood(c, 40, 42, 34, 16, '#b48a5a', 'cl'); },
  prod_musicbox: (c) => { wood(c, 16, 44, 68, 40, '#7a4a6a', 'mb'); paint(c, polyPath([[16, 44], [84, 44], [76, 26], [24, 26]]), '#a8687a', { lw: 1.6 }); gear(c, 50, 64, 9); for (const [x, y] of [[74, 14], [86, 22]]) { paint(c, ellipsePath(x, y, 3, 2.4), '#efe2c4', { lw: 1 }); strokeLine(c, [[x + 3, y], [x + 3, y - 9]], '#efe2c4', 1.2); } sparkle(c, 18, 18, 6, '#ffd98a'); },
  prod_bandage: (c) => { paint(c, ellipsePath(40, 54, 24, 24), '#efe8d8', { lw: 2 }); paint(c, ellipsePath(40, 54, 8, 8), '#c8b898', { lw: 1.2 }); paint(c, P([[56, 64], [92, 60], [92, 74], [56, 78]]), '#efe8d8', { lw: 1.6 }); strokeLine(c, [[70, 62], [70, 76]], '#c83a3a', 2); },
  prod_plank: (c) => { wood(c, 20, 14, 60, 74, '#a8784a', 'pk'); strokeLine(c, [[20, 40], [80, 40]], INK, 1.4); strokeLine(c, [[20, 64], [80, 64]], INK, 1.4); for (const [x, y] of [[26, 22], [74, 22], [26, 80], [74, 80]]) dot(c, x, y, 2.2, '#5a6470'); },
  prod_spring: (c) => { const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push([50 + Math.cos(t * Math.PI * 12) * 20, 16 + t * 70]); } strokeLine(c, pts, INK, 4, true); strokeLine(c, pts, '#c8a050', 2.4, true); sparkle(c, 82, 20, 6); },
  prod_oilcan: (c) => { paint(c, P([[22, 86], [24, 50], [40, 40], [62, 40], [76, 50], [78, 86]]), '#b8463a', { lw: 2, light: 0.4 }); paint(c, polyPath([[60, 44], [92, 14], [94, 18], [66, 50]]), '#9aa4ae', { lw: 1.3 }); paint(c, P([[94, 20], [96, 26], [92, 28]]), '#3a2a1a', { lw: 1 }); },
  // ---- Phase 06 · Clockmaker products
  prod_clock_scissors: (c) => { scissors(c, 46, 56, 1.5, 0.55, 0.36, '#9aa4ae'); M.gear(c, 50, 52, 9, '#c8a050', 10, 0.2); },
  prod_winder: (c) => { M.key(c, 50, 50, 2.2, -0.7); M.spring(c, 74, 74, 14, 20, '#c8a050', 4); },
  prod_temporal: (c) => { M.clock(c, 46, 46, 22, 10, 2); M.spring(c, 78, 76, 12, 18, '#9aa4ae', 5); sparkle(c, 82, 18, 6, '#9ad0ff'); },
  prod_escapement: (c) => { M.shield(c, 50, 52, 2.0, '#4a5a6a'); M.gear(c, 50, 52, 11, '#c8a050', 12, 0.1); },
  prod_cog_shield: (c) => { M.gear(c, 50, 52, 30, '#7a7e86', 14, 0.15); paint(c, ellipsePath(50, 52, 14, 14), '#c8a050', { lw: 1.4, light: 0.5 }); },
  prod_card_case: (c) => { paint(c, rectPath(18, 24, 64, 56, 5), '#5a3a28', { lw: 2 }); M.punchCard(c, 26, 32, 48, 30, rng6('case')); paint(c, rectPath(18, 66, 64, 14, 3), '#7a5a3a', { lw: 1.4 }); },
  prod_mainspring: (c) => { M.spring(c, 50, 50, 30, 64, '#c8a050', 7); sparkle(c, 82, 18, 7); },
  prod_chime: (c) => { paint(c, P([[30, 76], [34, 40], [50, 22], [66, 40], [70, 76]]), '#c8a050', { lw: 2, light: 0.55 }); paint(c, rectPath(26, 74, 48, 8, 3), '#a8803a', { lw: 1.4 }); dot(c, 50, 86, 4, '#7a5a2a'); strokeLine(c, [[50, 22], [50, 10]], '#5a3a18', 2); },
  prod_balance_wheel: (c) => { paint(c, ellipsePath(50, 50, 30, 30), 'rgba(0,0,0,0)', { lw: 3 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; strokeLine(c, [[50, 50], [50 + Math.cos(a) * 30, 50 + Math.sin(a) * 30]], '#c8a050', 2.4); } paint(c, ellipsePath(50, 50, 7, 7), '#c8a050', { lw: 1.4 }); },
  prod_wrench: (c) => { paint(c, polyPath([[30, 76], [64, 40], [70, 46], [36, 82]]), '#9aa4ae', { lw: 1.8, light: 0.5 }); paint(c, P([[58, 22], [78, 18], [84, 32], [76, 42], [66, 36], [62, 30]]), '#9aa4ae', { lw: 1.8, light: 0.5 }); M.gear(c, 28, 30, 9, '#c8a050', 8, 0.3); },
  prod_tick_counter: (c) => { paint(c, rectPath(20, 30, 60, 40, 6), '#3a3020', { lw: 2 }); for (let i = 0; i < 3; i++) paint(c, rectPath(26 + i * 18, 38, 14, 24, 2), '#e8dcbc', { lw: 1.2 }); M.gear(c, 80, 78, 10, '#c8a050', 9, 0); },
  prod_greaves: (c) => { for (const x of [36, 64]) paint(c, P([[x - 10, 20], [x + 10, 20], [x + 12, 70], [x + 4, 86], [x - 8, 86], [x - 12, 70]]), '#7a7e86', { lw: 1.8, light: 0.45 }); M.gear(c, 36, 46, 6, '#c8a050', 8); M.gear(c, 64, 46, 6, '#c8a050', 8); },
  prod_reservoir: (c) => { paint(c, P([[36, 30], [64, 30], [72, 50], [70, 84], [30, 84], [28, 50]]), '#5a6a3a', { lw: 2, light: 0.4 }); paint(c, rectPath(42, 18, 16, 14, 2), '#c8a050', { lw: 1.4 }); dot(c, 50, 62, 7, 'rgba(240,200,90,0.85)'); },
  prod_pendulum: (c) => { strokeLine(c, [[50, 10], [60, 70]], '#c8a050', 2.4); paint(c, ellipsePath(62, 76, 12, 12), '#c8a050', { lw: 1.8, light: 0.55 }); M.burst(c, 62, 76, 22, 'rgba(255,220,150,0.6)'); },
  prod_regulator: (c) => { M.clock(c, 50, 50, 26, 4, 8); M.key(c, 80, 80, 0.8, 0.8); },
  // ---- Phase 06 · Carver products
  prod_chisel: (c) => { M.chisel(c, 50, 50, 2.6, 0.75); sparkle(c, 80, 20, 7); },
  prod_carving_kit: (c) => { paint(c, rectPath(14, 40, 72, 44, 5), '#5a3a1a', { lw: 2 }); M.chisel(c, 36, 60, 1.2, 1.2); M.mallet(c, 64, 60, 1.0, -0.4); sparkle(c, 82, 22, 8, '#ffd98a'); },
  prod_gouge: (c) => { for (let i = 0; i < 3; i++) M.chisel(c, 32 + i * 18, 52, 1.4, 0.3 + i * 0.25); },
  prod_mark_mallet: (c) => { M.mallet(c, 50, 50, 2.2, 0.6); M.notch(c, 24, 80, 1.4); },
  prod_grain_reader: (c) => { wood(c, 16, 40, 52, 40, '#a8784a', 'grain6'); paint(c, ellipsePath(62, 40, 16, 16), 'rgba(200,230,255,0.5)', { lw: 2 }); strokeLine(c, [[73, 51], [86, 64]], '#5a3a18', 4); },
  prod_whittle: (c) => { paint(c, polyPath([[24, 74], [70, 28], [76, 32], [34, 80]]), '#c0c6ce', { lw: 1.6, light: 0.5 }); paint(c, rectPath(14, 70, 24, 12, 4), '#7a5a3a', { lw: 1.6 }); for (let i = 0; i < 3; i++) strokeLine(c, [[62 + i * 7, 70], [68 + i * 7, 66], [64 + i * 7, 76]], '#d8b880', 1.4, true); },
  prod_burnisher: (c) => { paint(c, P([[30, 74], [60, 30], [70, 34], [42, 80]]), '#d8d0b8', { lw: 1.8, light: 0.6 }); paint(c, rectPath(18, 72, 22, 14, 4), '#7a5a3a', { lw: 1.6 }); sparkle(c, 70, 26, 10, '#fff2c8'); },
  prod_sanding: (c) => { paint(c, rectPath(22, 36, 56, 30, 4), '#a8784a', { lw: 1.8 }); paint(c, rectPath(22, 60, 56, 10, 2), '#d8c090', { lw: 1.2 }); for (let i = 0; i < 14; i++) dot(c, 26 + (i * 3.7) % 50, 63 + (i % 3) * 2, 0.8, '#7a5a3a', false); },
  prod_veneer: (c) => { M.shield(c, 50, 50, 2.0, '#8a5a2a'); c.save(); c.clip(P([[50, 14], [82, 26], [78, 66], [50, 86], [22, 66], [18, 26]])); woodGrain(c, 18, 14, 64, 72, rng6('veneer'), { lines: 5 }); c.restore(); },
  prod_stamp: (c) => { paint(c, rectPath(38, 14, 24, 40, 4), '#7a5a3a', { lw: 1.6 }); paint(c, rectPath(28, 52, 44, 16, 3), '#4a3a2a', { lw: 1.6 }); M.notch(c, 50, 80, 1.8); },
  prod_jig: (c) => { wood(c, 14, 24, 40, 28, '#a8784a', 'jig1'); wood(c, 46, 48, 40, 28, '#9a6a3a', 'jig2'); for (let i = 0; i < 3; i++) paint(c, polyPath([[46 + i * 10, 48], [52 + i * 10, 48], [54 + i * 10, 40], [44 + i * 10, 40]]), '#a8784a', { lw: 1 }); },
  prod_wax: (c) => { paint(c, P([[30, 40], [70, 40], [74, 80], [26, 80]]), '#d8a040', { lw: 2, light: 0.5 }); paint(c, ellipsePath(50, 40, 20, 6), '#f0c878', { lw: 1.4 }); strokeLine(c, [[50, 34], [50, 18]], '#3a2a1a', 1.6); },
  prod_heartwood: (c) => { paint(c, P([[50, 84], [24, 56], [24, 34], [38, 24], [50, 32], [62, 24], [76, 34], [76, 56]]), '#8a4a2a', { lw: 2, light: 0.4 }); c.save(); c.clip(P([[50, 84], [24, 56], [24, 34], [38, 24], [50, 32], [62, 24], [76, 34], [76, 56]])); woodGrain(c, 20, 20, 60, 66, rng6('heart'), { lines: 5 }); c.restore(); },
  prod_lathe: (c) => { paint(c, rectPath(12, 60, 76, 12, 3), '#5a3a1a', { lw: 1.6 }); wood(c, 30, 40, 40, 18, '#c89a6a', 'lathe'); M.gear(c, 20, 48, 9, '#c8a050', 9); strokeLine(c, [[80, 48], [92, 32]], '#9aa4ae', 2.4); },
  prod_marking_gauge: (c) => { paint(c, rectPath(14, 44, 72, 10, 2), '#a8784a', { lw: 1.6 }); paint(c, rectPath(52, 34, 18, 30, 3), '#7a5a3a', { lw: 1.6 }); for (let i = 0; i < 7; i++) strokeLine(c, [[18 + i * 5, 44], [18 + i * 5, 49]], INK, 0.8); M.notch(c, 30, 74, 1.2); },
};

// Modules: socket frame + emblem.
const EMBLEM = {
  honed_edge: (c) => slash(c, [[34, 66], [66, 34]], '#fff2c8', 4),
  weighted_head: (c) => paint(c, rectPath(36, 38, 28, 22, 3), '#6a7480', { lw: 1.4, light: 0.5 }),
  fine_tooth: (c) => { for (let i = 0; i < 6; i++) strokeLine(c, [[36 + i * 5, 44], [38 + i * 5, 58]], '#efe2c4', 1.6); },
  quilted_lining: (c) => { patch(c, 50, 50, 28, 24, '#4a6a8a'); stitches(c, [[38, 50], [62, 50]], '#e8c84a', 1.2, [2, 1.6], false); },
  brass_rivets: (c) => { for (const [x, y] of [[40, 40], [60, 40], [40, 60], [60, 60]]) dot(c, x, y, 4, '#c8a050'); },
  spare_bobbin: (c) => spool(c, 50, 50, 0.9, '#3a6ac2'),
  button_eyes: (c) => { for (const x of [40, 60]) { dot(c, x, 50, 6, '#2a120a'); dot(c, x - 1.5, 48.5, 1.4, '#efe2c4', false); } },
  stuffed_padding: (c) => { for (const [x, y, r] of [[44, 54, 9], [56, 50, 10], [50, 42, 7]]) paint(c, ellipsePath(x, y, r, r * 0.85), '#f2eee4', { lw: 1.2, shade: 0.2 }); },
  gear_train: (c) => { gear(c, 44, 54, 10); gear(c, 60, 42, 7, '#a8803a', 8); },
  mainspring: (c) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = i * 0.45; pts.push([50 + Math.cos(a) * a * 0.9, 50 + Math.sin(a) * a * 0.9]); } strokeLine(c, pts, '#c8a050', 2, true); },
  magnifier: (c) => { paint(c, ellipsePath(46, 46, 12, 12), 'rgba(200,230,255,0.5)', { lw: 2 }); strokeLine(c, [[55, 55], [66, 66]], '#5a3a18', 4); },
  lucky_charm: (c) => { for (const a of [0, 1.57, 3.14, 4.71]) paint(c, ellipsePath(50 + Math.cos(a) * 7, 50 + Math.sin(a) * 7, 7, 7), '#4a9a4a', { lw: 1.2 }); },
  iron_plate: (c) => { paint(c, P([[50, 34], [66, 40], [64, 58], [50, 68], [36, 58], [34, 40]]), '#7a7e86', { lw: 1.6, light: 0.5 }); },
  thorn_tacks: (c) => { for (let i = 0; i < 5; i++) { const x = 38 + i * 6; paint(c, polyPath([[x - 3, 60], [x + 3, 60], [x, 40]]), '#c0c6ce', { lw: 1 }); } },
  steady_grip: (c) => { paint(c, rectPath(40, 32, 20, 36, 6), '#a8784a', { lw: 1.6 }); for (let y = 38; y < 66; y += 6) strokeLine(c, [[40, y], [60, y + 3]], '#5a3a18', 1.2); sparkle(c, 66, 32, 4, '#ffd98a'); },
  pattern_notes: (c) => { paint(c, polyPath([[36, 34], [64, 36], [62, 66], [34, 64]]), '#d8c8a0', { lw: 1.4 }); for (let i = 0; i < 4; i++) strokeLine(c, [[40, 42 + i * 6], [58, 43 + i * 6]], '#5a3a3a', 1); },
  // ---- Phase 06 emblems
  wind_key: (c) => M.key(c, 50, 50, 1.0, -0.6),
  escapement_pin: (c) => { M.gear(c, 50, 50, 14, '#c8a050', 12, 0.2); strokeLine(c, [[42, 66], [58, 34]], '#9aa4ae', 2.4); },
  cog_tooth: (c) => M.gear(c, 50, 50, 16, '#9aa4ae', 8, 0),
  chime_spring: (c) => M.spring(c, 50, 50, 14, 30, '#c8a050', 5),
  tick_regulator: (c) => M.clock(c, 50, 50, 15, 3, 0),
  oil_seal: (c) => { paint(c, P([[50, 32], [62, 52], [58, 64], [50, 68], [42, 64], [38, 52]]), '#d8a040', { lw: 1.4, light: 0.5 }); },
  jam_guard: (c) => { M.shield(c, 50, 50, 1.0, '#4a6a8a'); M.gear(c, 50, 50, 6, '#c8a050', 8); },
  carve_edge: (c) => M.chisel(c, 50, 50, 1.1, 0.7),
  grain_lens: (c) => { paint(c, ellipsePath(48, 48, 12, 12), 'rgba(200,230,255,0.5)', { lw: 2 }); strokeLine(c, [[56, 56], [64, 64]], '#5a3a18', 3); },
  wax_coat: (c) => { paint(c, P([[50, 30], [62, 50], [58, 66], [42, 66], [38, 50]]), '#f0c878', { lw: 1.4, light: 0.6 }); sparkle(c, 64, 34, 4); },
  dovetail_lock: (c) => { for (let i = 0; i < 3; i++) paint(c, polyPath([[36 + i * 10, 40], [44 + i * 10, 40], [46 + i * 10, 58], [34 + i * 10, 58]]), '#a8784a', { lw: 1.2 }); },
  heartwood_inlay: (c) => paint(c, P([[50, 66], [36, 50], [38, 38], [50, 42], [62, 38], [64, 50]]), '#8a4a2a', { lw: 1.4, light: 0.4 }),
  veneer_layer: (c) => { for (let i = 0; i < 3; i++) paint(c, rectPath(36, 36 + i * 9, 28, 7, 2), ['#c89a6a', '#a8784a', '#8a5a2a'][i], { lw: 1 }); },
  mark_stamp: (c) => M.notch(c, 50, 52, 2.2),
};
const MODULES = Object.fromEntries(Object.entries(EMBLEM).map(([k, f]) => [`mod_${k}`, (c) => {
  paint(c, P([[50, 8], [86, 28], [86, 72], [50, 92], [14, 72], [14, 28]]), '#3a2a1a', { lw: 2.2 });
  paint(c, P([[50, 16], [78, 32], [78, 68], [50, 84], [22, 68], [22, 32]]), '#c8a050', { lw: 1.4, light: 0.5 });
  paint(c, ellipsePath(50, 50, 24, 24), '#2a1e14', { lw: 1.2 });
  f(c);
}]));

export const WORKSHOP_ICON_IDS = [...Object.keys(PRODUCTS), ...Object.keys(MODULES)];
const cache = new Map();

/** Render (and cache) a workshop icon canvas by stable asset ID. */
export function renderWorkshopIcon(id, px = 96) {
  const key = id + '@' + px;
  if (cache.has(key)) return cache.get(key);
  const draw = PRODUCTS[id] || MODULES[id];
  if (!draw) throw new Error('Unknown workshop icon ' + id);
  const c = makeCanvas(px, px);
  const ctx = c.getContext('2d');
  ctx.scale(px / 100, px / 100);
  draw(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  grain(ctx, 0, 0, px, px, artRng('ws' + id), 0.05);
  cache.set(key, c);
  return c;
}
