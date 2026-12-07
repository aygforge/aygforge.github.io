// Seamless surface texture generators for Storage Halls (floor, wall, ceiling, trims, crates...).
// Each returns a canvas. Seamlessness: every feature is drawn wrapped (x and x±S).
import { makeCanvas, artRng, woodGrain, jitterHex, shadeHex, INK } from './paint.js';
import { AF_SURFACE_GENERATORS } from './texturesAssembly.js';

function wrapDraw(S, fn) {
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) fn(ox, oy);
}

function speckle(ctx, S, rng, n, colorFn) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colorFn(rng);
    const s = rng.next() * 2.2 + 0.4;
    ctx.fillRect(rng.next() * S, rng.next() * S, s, s);
  }
}

/** Warm worn floor planks running along U. 6 rows; plank seams wrap. */
export function floorPlanks(S) {
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = artRng('floor');
  const rows = 6;
  const rh = S / rows;
  const base = ['#6e4529', '#7b4e2d', '#5f3a22', '#86582f', '#6a4026'];
  ctx.fillStyle = '#20130b';
  ctx.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) {
    let x = rng.next() * S;
    const start = x;
    while (x < start + S) {
      const len = S * (0.35 + rng.next() * 0.45);
      const col = jitterHex(rng.pick(base), rng, 0.08);
      const y = r * rh;
      wrapDraw(S, (ox) => {
        const px = x + ox;
        if (px > S || px + len < 0) return;
        const g = ctx.createLinearGradient(0, y, 0, y + rh);
        g.addColorStop(0, shadeHex(col, 0.12));
        g.addColorStop(0.5, col);
        g.addColorStop(1, shadeHex(col, -0.22));
        ctx.fillStyle = g;
        ctx.fillRect(px + 1, y + 1, len - 2, rh - 2);
        const sub = artRng(`floorgrain${r}:${Math.round(x)}`);
        woodGrain(ctx, px + 1, y + 1, len - 2, rh - 2, sub, { lines: 6, color: 'rgba(28,12,4,0.55)' });
        // nails at plank ends
        ctx.fillStyle = '#2a1a10';
        for (const ny of [y + rh * 0.3, y + rh * 0.7]) {
          ctx.beginPath(); ctx.arc(px + 5, ny, S / 300 + 1, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(px + len - 6, ny, S / 300 + 1, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,220,160,0.10)';
        ctx.fillRect(px + 1, y + 1, len - 2, 1.5);
      });
      x += len;
    }
  }
  // worn walking path (lighter centre band along V) + dust
  const g = ctx.createLinearGradient(0, 0, S, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.0)');
  g.addColorStop(0.5, 'rgba(255,214,160,0.05)');
  g.addColorStop(1, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, rng, S * 2, (r) => (r.next() < 0.6 ? 'rgba(20,10,4,0.25)' : 'rgba(230,200,150,0.10)'));
  return c;
}

/** Wainscot + faded damask wallpaper wall, seamless horizontally. variant tints applied via vertex colour. */
export function wallStorage(S) {
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = artRng('wall');
  const railY = S * 0.6;
  // Wallpaper base
  const wg = ctx.createLinearGradient(0, 0, 0, railY);
  wg.addColorStop(0, '#2d3a3a');
  wg.addColorStop(1, '#3b4a45');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, S, railY);
  // Vertical stripes
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const x = (i / stripes) * S;
    ctx.fillStyle = 'rgba(214,170,96,0.07)';
    ctx.fillRect(x, 0, S / stripes / 2.6, railY);
    ctx.fillStyle = 'rgba(214,170,96,0.18)';
    ctx.fillRect(x + S / stripes / 2.6, 0, Math.max(1, S / 340), railY);
  }
  // Damask motif (wrapped): ochre fleur shapes, faded
  const motifs = 5;
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < motifs; i++) {
      const cx = ((i + (row % 2) * 0.5) / motifs) * S;
      const cy = (row + 0.5) * (railY / 4);
      wrapDraw(S, (ox) => {
        const x = cx + ox;
        if (x < -S / 4 || x > S + S / 4) return;
        ctx.save();
        ctx.translate(x, cy);
        const k = S / 760;
        ctx.scale(k, k);
        ctx.fillStyle = 'rgba(200,156,84,0.12)';
        ctx.strokeStyle = 'rgba(232,190,110,0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.bezierCurveTo(16, -22, 22, -6, 8, 6);
        ctx.bezierCurveTo(22, 4, 30, 18, 16, 28);
        ctx.bezierCurveTo(8, 20, 4, 18, 0, 30);
        ctx.bezierCurveTo(-4, 18, -8, 20, -16, 28);
        ctx.bezierCurveTo(-30, 18, -22, 4, -8, 6);
        ctx.bezierCurveTo(-22, -6, -16, -22, 0, -34);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(160,70,50,0.28)';
        ctx.fill();
        ctx.restore();
      });
    }
  }
  // Water stains & peeling (wrapped)
  for (let i = 0; i < 6; i++) {
    const sx = rng.next() * S, sy = rng.next() * railY * 0.9, sr = S * (0.05 + rng.next() * 0.12);
    wrapDraw(S, (ox) => {
      const g = ctx.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, sr);
      g.addColorStop(0, 'rgba(90,64,30,0.0)');
      g.addColorStop(0.75, 'rgba(70,50,24,0.18)');
      g.addColorStop(1, 'rgba(70,50,24,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx + ox - sr, sy - sr, sr * 2, sr * 2);
    });
  }
  for (let i = 0; i < 3; i++) {
    const px = rng.next() * S, py = rng.next() * railY * 0.7 + railY * 0.1;
    const pw = S * (0.04 + rng.next() * 0.06), ph = S * (0.03 + rng.next() * 0.05);
    wrapDraw(S, (ox) => {
      ctx.fillStyle = '#b8a68a';
      ctx.beginPath();
      ctx.moveTo(px + ox, py);
      ctx.lineTo(px + ox + pw, py + ph * 0.2);
      ctx.lineTo(px + ox + pw * 0.8, py + ph);
      ctx.lineTo(px + ox + pw * 0.1, py + ph * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(26,14,7,0.6)';
      ctx.lineWidth = Math.max(1, S / 400);
      ctx.stroke();
    });
  }
  // Top shadow under crown moulding
  const tg = ctx.createLinearGradient(0, 0, 0, S * 0.12);
  tg.addColorStop(0, 'rgba(0,0,0,0.55)');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, S, S * 0.12);
  // Wainscot boards (vertical), darker red-brown
  const boards = 8;
  for (let i = 0; i < boards; i++) {
    const x = (i / boards) * S;
    const col = jitterHex('#4e3422', rng, 0.08);
    const g = ctx.createLinearGradient(x, 0, x + S / boards, 0);
    g.addColorStop(0, shadeHex(col, 0.1));
    g.addColorStop(1, shadeHex(col, -0.2));
    ctx.fillStyle = g;
    ctx.fillRect(x, railY, S / boards, S - railY);
    woodGrain(ctx, x + 1, railY, S / boards - 2, S - railY, artRng('wains' + i), { vertical: true, lines: 4, color: 'rgba(20,8,2,0.5)' });
    ctx.fillStyle = 'rgba(10,4,2,0.75)';
    ctx.fillRect(x, railY, Math.max(1, S / 256), S - railY);
  }
  // Chair rail
  const rh = S * 0.045;
  const rg = ctx.createLinearGradient(0, railY - rh, 0, railY + rh * 0.3);
  rg.addColorStop(0, '#8a5a32');
  rg.addColorStop(0.5, '#5e3a20');
  rg.addColorStop(1, '#2a160a');
  ctx.fillStyle = rg;
  ctx.fillRect(0, railY - rh, S, rh * 1.3);
  ctx.fillStyle = 'rgba(255,210,150,0.25)';
  ctx.fillRect(0, railY - rh, S, Math.max(1, S / 512));
  // Floor contact darkening
  const bg = ctx.createLinearGradient(0, S * 0.85, 0, S);
  bg.addColorStop(0, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, S * 0.85, S, S * 0.15);
  speckle(ctx, S, rng, S * 1.5, (r) => (r.next() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,230,190,0.06)'));
  return c;
}

/** Dark ceiling boards. */
export function ceilingBoards(S) {
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = artRng('ceiling');
  const n = 5;
  for (let i = 0; i < n; i++) {
    const y = (i / n) * S;
    const col = jitterHex('#3a261a', rng, 0.1);
    ctx.fillStyle = col;
    ctx.fillRect(0, y, S, S / n);
    woodGrain(ctx, 0, y + 1, S, S / n - 2, artRng('ceil' + i), { lines: 5, color: 'rgba(10,4,0,0.5)' });
    ctx.fillStyle = 'rgba(5,2,0,0.85)';
    ctx.fillRect(0, y, S, Math.max(1, S / 200));
  }
  speckle(ctx, S, rng, S, () => 'rgba(0,0,0,0.25)');
  return c;
}

/** Dark trim wood for posts, beams, door frames. */
export function trimWood(S) {
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = artRng('trim');
  const g = ctx.createLinearGradient(0, 0, S, 0);
  g.addColorStop(0, '#4a2c18');
  g.addColorStop(0.5, '#5c3820');
  g.addColorStop(1, '#3e2414');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  woodGrain(ctx, 0, 0, S, S, rng, { vertical: true, lines: 10, color: 'rgba(16,6,0,0.55)' });
  ctx.strokeStyle = 'rgba(255,210,150,0.12)';
  ctx.lineWidth = Math.max(1, S / 128);
  ctx.strokeRect(S * 0.02, S * 0.02, S * 0.96, S * 0.96);
  return c;
}

/** Crate face with frame, diagonal brace, nails and a painted symbol (no text). */
export function crateFace(S) {
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = artRng('crate');
  ctx.fillStyle = '#21140b';
  ctx.fillRect(0, 0, S, S);
  const planks = 4;
  for (let i = 0; i < planks; i++) {
    const y = (i / planks) * S;
    const col = jitterHex('#9a6a3a', rng, 0.1);
    const g = ctx.createLinearGradient(0, y, 0, y + S / planks);
    g.addColorStop(0, shadeHex(col, 0.1));
    g.addColorStop(1, shadeHex(col, -0.25));
    ctx.fillStyle = g;
    ctx.fillRect(1, y + 1, S - 2, S / planks - 2);
    woodGrain(ctx, 1, y + 1, S - 2, S / planks - 2, artRng('cr' + i), { lines: 4 });
  }
  const f = S * 0.11;
  const frameCol = '#6e4626';
  ctx.fillStyle = frameCol;
  ctx.fillRect(0, 0, S, f); ctx.fillRect(0, S - f, S, f); ctx.fillRect(0, 0, f, S); ctx.fillRect(S - f, 0, f, S);
  ctx.save();
  ctx.translate(S / 2, S / 2);
  ctx.rotate(-Math.PI / 4);
  ctx.fillRect(-S * 0.7, -f / 2, S * 1.4, f);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, S / 120);
  ctx.strokeRect(f, f, S - 2 * f, S - 2 * f);
  ctx.strokeRect(1, 1, S - 2, S - 2);
  // painted symbol: faded red star in a ring
  ctx.save();
  ctx.translate(S * 0.72, S * 0.3);
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#a33a2a';
  ctx.lineWidth = S / 64;
  ctx.beginPath(); ctx.arc(0, 0, S * 0.09, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#a33a2a';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? S * 0.025 : S * 0.06;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#1c120a';
  for (const [x, y] of [[f / 2, f / 2], [S - f / 2, f / 2], [f / 2, S - f / 2], [S - f / 2, S - f / 2]]) {
    ctx.beginPath(); ctx.arc(x, y, S / 70, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

/** 2x2 fabric pattern atlas (gingham, stripes, polka, floral) for fabric rolls & curtains. */
export function fabricAtlas(S) {
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const h = S / 2;
  const rng = artRng('fabric');
  // gingham red
  ctx.fillStyle = '#c9b48f'; ctx.fillRect(0, 0, h, h);
  ctx.fillStyle = 'rgba(150,40,34,0.55)';
  for (let i = 0; i < 8; i++) { ctx.fillRect((i / 8) * h, 0, h / 16, h); ctx.fillRect(0, (i / 8) * h, h, h / 16); }
  // stripes blue
  ctx.fillStyle = '#2f4760'; ctx.fillRect(h, 0, h, h);
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#d8c9a0' : '#6d8aa0'; ctx.fillRect(h + (i / 10) * h, 0, h / 30, h); }
  // polka mustard
  ctx.fillStyle = '#b8892e'; ctx.fillRect(0, h, h, h);
  ctx.fillStyle = '#f0dfb4';
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    ctx.beginPath(); ctx.arc(((x + (y % 2) * 0.5) / 6) * h, h + ((y + 0.5) / 6) * h, h / 34, 0, Math.PI * 2); ctx.fill();
  }
  // floral green
  ctx.fillStyle = '#3c5238'; ctx.fillRect(h, h, h, h);
  for (let i = 0; i < 14; i++) {
    const x = h + rng.next() * h, y = h + rng.next() * h;
    ctx.fillStyle = rng.pick(['#c9765a', '#e3c27a', '#d8a0a8']);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * h / 60, y + Math.sin(a) * h / 60, h / 70, 0, Math.PI * 2); ctx.fill();
    }
  }
  // weave texture overall
  ctx.globalAlpha = 0.12;
  for (let y = 0; y < S; y += 2) { ctx.fillStyle = y % 4 ? '#000' : '#fff'; ctx.fillRect(0, y, S, 1); }
  ctx.globalAlpha = 1;
  return c;
}

/** Toy block faces 4x2 (colourful painted wood with symbols). */
export function blockFaces(S) {
  const c = makeCanvas(S, S / 2);
  const ctx = c.getContext('2d');
  const cw = S / 4;
  const cols = ['#b8463a', '#3f6e9a', '#d7a73a', '#4e8a52', '#8a4f9a', '#d27a3a', '#3a8a8a', '#c25a7a'];
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * cw, y = Math.floor(i / 4) * cw;
    ctx.fillStyle = '#e8d6ae';
    ctx.fillRect(x, y, cw, cw);
    ctx.fillStyle = cols[i];
    ctx.fillRect(x + cw * 0.08, y + cw * 0.08, cw * 0.84, cw * 0.84);
    ctx.fillStyle = '#f3e6c4';
    ctx.save();
    ctx.translate(x + cw / 2, y + cw / 2);
    const s = cw * 0.26;
    ctx.beginPath();
    switch (i % 4) {
      case 0: for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5; const r = k % 2 ? s * 0.45 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } break;
      case 1: ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2); break;
      case 2: ctx.moveTo(0, s); ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.5, -s * 1.2, 0, -s * 0.4); ctx.bezierCurveTo(s * 0.5, -s * 1.2, s * 1.4, -s * 0.2, 0, s); break;
      default: ctx.arc(0, 0, s, 0.6, Math.PI * 2 - 0.6); ctx.arc(s * 0.4, 0, s * 0.75, Math.PI * 2 - 0.9, 0.9, true); break;
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, cw / 40);
    ctx.strokeRect(x + 1, y + 1, cw - 2, cw - 2);
  }
  return c;
}

/** Painted door planks (vertical) with iron straps; tinted per variant through vertex colours. */
export function doorPlanks(S) {
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = artRng('door');
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = (i / n) * S;
    const col = jitterHex('#c9b089', rng, 0.06);
    ctx.fillStyle = col;
    ctx.fillRect(x, 0, S / n, S);
    woodGrain(ctx, x + 1, 0, S / n - 2, S, artRng('door' + i), { vertical: true, lines: 4, color: 'rgba(60,30,10,0.35)' });
    ctx.fillStyle = 'rgba(20,10,4,0.8)';
    ctx.fillRect(x, 0, Math.max(1, S / 180), S);
  }
  // chipped paint
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = 'rgba(90,56,30,0.6)';
    const x = rng.next() * S, y = rng.next() * S;
    ctx.beginPath(); ctx.ellipse(x, y, S / 60 + rng.next() * S / 40, S / 120 + rng.next() * S / 80, rng.next() * 3, 0, Math.PI * 2); ctx.fill();
  }
  for (const y of [S * 0.18, S * 0.78]) {
    ctx.fillStyle = '#2b2622';
    ctx.fillRect(0, y, S, S * 0.06);
    ctx.fillStyle = 'rgba(200,180,150,0.2)';
    ctx.fillRect(0, y, S, S * 0.01);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = '#121010'; ctx.beginPath(); ctx.arc((k + 0.5) * S / 6, y + S * 0.03, S / 120, 0, Math.PI * 2); ctx.fill(); }
  }
  return c;
}

/** Brass/iron metal for lantern frames and gate bars. */
export function metalBrass(S) {
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rng = artRng('metal');
  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, '#8a6a34');
  g.addColorStop(0.5, '#5a4220');
  g.addColorStop(1, '#2e2414');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, rng, S * 2, (r) => (r.next() < 0.5 ? 'rgba(30,50,40,0.3)' : 'rgba(255,220,150,0.12)'));
  return c;
}

export const SURFACE_GENERATORS = {
  tex_floor: floorPlanks,
  tex_wall: wallStorage,
  tex_ceiling: ceilingBoards,
  tex_trim: trimWood,
  tex_crate: crateFace,
  tex_fabric: fabricAtlas,
  tex_blocks: blockFaces,
  tex_door: doorPlanks,
  tex_metal: metalBrass,
  // Phase 07 Assembly Floor surfaces (built lazily: only the current biome's set is resident)
  ...AF_SURFACE_GENERATORS,
};
