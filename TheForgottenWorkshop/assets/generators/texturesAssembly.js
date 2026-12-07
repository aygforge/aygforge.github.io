// Phase 07 Assembly Floor seamless surfaces (riveted iron floor plates, machinery wall with
// panels, pipe wall, dark coffered ceiling, support beam, shutter door, brushed brass, worn
// industrial wood floor). Every feature is drawn wrapped (x and x±S) so the textures tile.
import { makeCanvas, artRng, woodGrain, jitterHex, shadeHex } from './paint.js';

const wrap = (S, fn) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) fn(ox, oy); };
const speckle = (ctx, S, rng, n, col) => { for (let i = 0; i < n; i++) { ctx.fillStyle = col(rng); const s = rng.next() * 2 + 0.5; ctx.fillRect(rng.next() * S, rng.next() * S, s, s); } };
const rivet = (ctx, x, y, r) => {
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.arc(x + r * 0.3, y + r * 0.3, r, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
  g.addColorStop(0, '#d8c8a0'); g.addColorStop(1, '#5a4a32');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
};
const grime = (ctx, S, rng, n = 26) => {
  for (let i = 0; i < n; i++) {
    const x = rng.next() * S, y = rng.next() * S, r = S * (0.04 + rng.next() * 0.12);
    wrap(S, (ox, oy) => {
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, `rgba(14,8,4,${0.12 + rng.next() * 0.1})`); g.addColorStop(1, 'rgba(14,8,4,0)');
      ctx.fillStyle = g; ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    });
  }
};

/** Riveted iron floor plates (2x2 per tile) with tread pattern and oil stains. */
export function afFloorPlates(S) {
  const c = makeCanvas(S, S); const ctx = c.getContext('2d'); const rng = artRng('af_floor');
  ctx.fillStyle = '#17130f'; ctx.fillRect(0, 0, S, S);
  const n = 2, w = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const col = jitterHex('#4a4640', rng, 0.08), x = i * w, y = j * w;
    const g = ctx.createLinearGradient(x, y, x + w, y + w);
    g.addColorStop(0, shadeHex(col, 0.14)); g.addColorStop(1, shadeHex(col, -0.18));
    ctx.fillStyle = g; ctx.fillRect(x + 2, y + 2, w - 4, w - 4);
    ctx.strokeStyle = 'rgba(255,230,190,0.06)'; ctx.lineWidth = Math.max(1, S / 340);
    for (let k = 0; k < 10; k++) for (let l = 0; l < 10; l++) {
      const cx = x + (k + 0.5) * (w / 10), cy = y + (l + 0.5) * (w / 10), d = w / 34;
      ctx.beginPath(); if ((k + l) % 2) { ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d); } else { ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx - d, cy + d); } ctx.stroke();
    }
    for (const [rx, ry] of [[0.06, 0.06], [0.94, 0.06], [0.06, 0.94], [0.94, 0.94], [0.5, 0.06], [0.5, 0.94]]) rivet(ctx, x + rx * w, y + ry * w, S / 120);
  }
  grime(ctx, S, rng, 18);
  speckle(ctx, S, rng, S * 1.2, (r) => `rgba(${r.pick(['200,160,110', '20,14,8'])},${0.05 + r.next() * 0.08})`);
  return c;
}

/** Worn industrial wood floor (wide boards with iron bands). */
export function afFloorWood(S) {
  const c = makeCanvas(S, S); const ctx = c.getContext('2d'); const rng = artRng('af_wood');
  ctx.fillStyle = '#1a100a'; ctx.fillRect(0, 0, S, S);
  const rows = 4, rh = S / rows;
  for (let r = 0; r < rows; r++) {
    const col = jitterHex(rng.pick(['#5a3a22', '#4e321e', '#644228']), rng, 0.06);
    const y = r * rh;
    ctx.fillStyle = col; ctx.fillRect(0, y + 1, S, rh - 2);
    woodGrain(ctx, 0, y + 1, S, rh - 2, artRng('afw' + r), { lines: 7, color: 'rgba(20,8,2,0.5)' });
  }
  for (const x of [S * 0.25, S * 0.75]) { ctx.fillStyle = '#2e2a26'; ctx.fillRect(x - S / 60, 0, S / 30, S); for (let k = 0; k < rows; k++) rivet(ctx, x, k * rh + rh / 2, S / 140); }
  grime(ctx, S, rng, 14);
  return c;
}

/** Machinery wall: dark riveted panels, a brass pipe run and gauge plates. */
export function afWallMachinery(S) {
  const c = makeCanvas(S, S); const ctx = c.getContext('2d'); const rng = artRng('af_wall');
  ctx.fillStyle = '#211b16'; ctx.fillRect(0, 0, S, S);
  const cols = 3, rows = 3, w = S / cols, h = S / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const col = jitterHex(j === rows - 1 ? '#3e3a34' : '#4a3f34', rng, 0.07), x = i * w, y = j * h;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, shadeHex(col, 0.1)); g.addColorStop(1, shadeHex(col, -0.2));
    ctx.fillStyle = g; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
    for (const [rx, ry] of [[0.08, 0.1], [0.92, 0.1], [0.08, 0.9], [0.92, 0.9]]) rivet(ctx, x + rx * w, y + ry * h, S / 150);
  }
  // horizontal brass pipe run (wraps in x)
  const py = S * 0.62;
  const g = ctx.createLinearGradient(0, py - S / 40, 0, py + S / 40);
  g.addColorStop(0, '#e0b060'); g.addColorStop(0.5, '#a8743a'); g.addColorStop(1, '#4a2e14');
  ctx.fillStyle = g; ctx.fillRect(0, py - S / 40, S, S / 20);
  for (let k = 0; k < 3; k++) { ctx.fillStyle = '#6a4a26'; ctx.fillRect(k * w + w * 0.45, py - S / 30, S / 60, S / 15); }
  grime(ctx, S, rng, 22);
  speckle(ctx, S, rng, S, (r) => `rgba(${r.pick(['220,170,110', '10,6,2'])},${0.04 + r.next() * 0.07})`);
  return c;
}

/** Pipe wall: vertical copper/iron pipes over dark brick. */
export function afPipeWall(S) {
  const c = makeCanvas(S, S); const ctx = c.getContext('2d'); const rng = artRng('af_pipes');
  ctx.fillStyle = '#2a1c16'; ctx.fillRect(0, 0, S, S);
  const bh = S / 12;
  for (let r = 0; r < 12; r++) for (let k = -1; k < 6; k++) {
    const bw = S / 5, x = k * bw + (r % 2 ? bw / 2 : 0);
    ctx.fillStyle = jitterHex('#4a2e24', rng, 0.1); ctx.fillRect(x + 1, r * bh + 1, bw - 2, bh - 2);
  }
  for (const [x, col, rw] of [[0.18, '#b0663c', 0.05], [0.3, '#5e626a', 0.035], [0.66, '#b0663c', 0.06], [0.84, '#8a7a5a', 0.03]]) {
    const px = x * S, half = rw * S / 2;
    const g = ctx.createLinearGradient(px - half, 0, px + half, 0);
    g.addColorStop(0, shadeHex(col, -0.35)); g.addColorStop(0.35, shadeHex(col, 0.3)); g.addColorStop(1, shadeHex(col, -0.45));
    ctx.fillStyle = g; ctx.fillRect(px - half, 0, half * 2, S);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = shadeHex(col, -0.25); ctx.fillRect(px - half * 1.3, (k + 0.3) * S / 3, half * 2.6, S / 40); }
  }
  grime(ctx, S, rng, 20);
  return c;
}

/** Dark coffered ceiling with soot. */
export function afCeiling(S) {
  const c = makeCanvas(S, S); const ctx = c.getContext('2d'); const rng = artRng('af_ceiling');
  ctx.fillStyle = '#141010'; ctx.fillRect(0, 0, S, S);
  const n = 4, w = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { ctx.fillStyle = jitterHex('#2e2620', rng, 0.08); ctx.fillRect(i * w + 3, j * w + 3, w - 6, w - 6); }
  grime(ctx, S, rng, 16);
  return c;
}

/** Support beam / trim: riveted iron I-beam. */
export function afBeam(S) {
  const c = makeCanvas(S, S); const ctx = c.getContext('2d'); const rng = artRng('af_beam');
  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#6a5e50'); g.addColorStop(0.5, '#4a423a'); g.addColorStop(1, '#2a2622');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 8; k++) for (const y of [0.12, 0.88]) rivet(ctx, (k + 0.5) * S / 8, y * S, S / 90);
  speckle(ctx, S, rng, S, (r) => `rgba(${r.pick(['200,170,120', '0,0,0'])},${0.05 + r.next() * 0.08})`);
  return c;
}

/** Mechanical doorway: corrugated shutter with a hazard rail. */
export function afDoorShutter(S) {
  const c = makeCanvas(S, S); const ctx = c.getContext('2d'); const rng = artRng('af_door');
  const slats = 14, h = S / slats;
  for (let i = 0; i < slats; i++) {
    const g = ctx.createLinearGradient(0, i * h, 0, (i + 1) * h);
    g.addColorStop(0, '#7a7068'); g.addColorStop(0.5, '#5a524c'); g.addColorStop(1, '#2a2622');
    ctx.fillStyle = g; ctx.fillRect(0, i * h, S, h);
  }
  for (let k = 0; k < 10; k++) { ctx.fillStyle = k % 2 ? '#d8a030' : '#1a1410'; ctx.beginPath(); const x = k * S / 10; ctx.moveTo(x, S * 0.9); ctx.lineTo(x + S / 10, S * 0.9); ctx.lineTo(x + S / 20, S); ctx.lineTo(x - S / 20, S); ctx.fill(); }
  grime(ctx, S, rng, 10);
  return c;
}

/** Brushed brass panel (machine housings, rings, rails). */
export function afBrass(S) {
  const c = makeCanvas(S, S); const ctx = c.getContext('2d'); const rng = artRng('af_brass');
  ctx.fillStyle = '#a8803e'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < S; i += 2) { ctx.fillStyle = `rgba(${rng.next() < 0.5 ? '255,230,170' : '60,36,10'},${0.04 + rng.next() * 0.08})`; ctx.fillRect(0, i, S, 1); }
  for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) rivet(ctx, (k + 0.5) * S / 4, (l + 0.5) * S / 4, S / 110);
  grime(ctx, S, rng, 10);
  return c;
}

export const AF_SURFACE_GENERATORS = {
  tex_af_floor: afFloorPlates,
  tex_af_floor_wood: afFloorWood,
  tex_af_wall: afWallMachinery,
  tex_af_pipe_wall: afPipeWall,
  tex_af_ceiling: afCeiling,
  tex_af_beam: afBeam,
  tex_af_door: afDoorShutter,
  tex_af_brass: afBrass,
};
