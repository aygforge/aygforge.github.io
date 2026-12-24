// Seeded region generator. Same (mapId, seed) always gives the same tiles, ores, oil and hazards.
import { OIL_RATE, COLS, TILE_M, ORES, ORE_IDX, ORE_WEIGHTS, SCRAP, mapOf, oreHp, QUESTS } from '../data/catalog.js';
import { rng, hashStr } from './rng.js';

export const T = { OPEN: 0, GROUND: 1, DUG: 2, OIL: 3, OIL2: 4, OIL3: 5, ORE: 10, SCRAP: 40 };
export const isOpen = (t) => t === 0 || t === 2;
export const isOre = (t) => t >= 10 && t < 40;
export const isOil = (t) => t >= 3 && t <= 5;
export const START_X = 15;

const DENSITY = [0.18, 0.24, 0.30, 0.34];

function questOres(mapId) {
  const s = new Set();
  for (const q of QUESTS[mapId]) {
    if (q.ore) s.add(q.ore);
    if (q.c && q.c.sold) Object.keys(q.c.sold).forEach((k) => s.add(k));
    if (q.c && q.c.low) s.add(q.c.low);
  }
  return s;
}

export function generate(mapId, seed) {
  const M = mapOf(mapId);
  const R = rng(hashStr(mapId + ':' + seed));
  const w = COLS, bottom = Math.round(M.depth / TILE_M), h = bottom + 1;
  const t = new Uint8Array(w * h).fill(T.GROUND);
  const at = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && x < w && y >= 1 && y < h;
  for (let x = 0; x < w; x++) t[at(x, 0)] = T.OPEN;
  const open = (x, y) => { if (inside(x, y) && y >= 3) t[at(x, y)] = T.OPEN; };

  // --- region architecture: every region carves its own kind of space
  if (mapId === 'reef') {
    for (let i = 0, n = R.int(7, 9); i < n; i++) {
      const cx = R.int(2, w - 3), cy = R.int(5, h - 4), rx = R.int(1, 3), ry = R.int(1, 1 + (rx > 1 ? 1 : 0));
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.4) + (y * y) / (ry * ry + 0.4) <= 1) open(cx + x, cy + y);
    }
  } else if (mapId === 'rock') {
    for (let i = 0, n = R.int(8, 10); i < n; i++) {
      let x = R.int(1, 14), y = 6 + Math.floor((i / n) * (h - 10)) + R.int(0, 2);
      for (let k = R.int(8, 15); k > 0; k--) { open(x, y); if (R() < 0.14) { const d = R() < 0.5 ? -1 : 1; for (let j = 1, m = R.int(2, 4); j <= m; j++) open(x, y + d * j); } if (R() < 0.12) y += R() < 0.5 ? 1 : -1, open(x, y); x++; }
    }
  } else if (mapId === 'toxic') {
    for (let i = 0, n = R.int(9, 11); i < n; i++) {
      const x = R.int(2, w - 4), y = 6 + Math.floor((i / n) * (h - 16)) + R.int(0, 3), len = R.int(4, 8);
      for (let k = 0; k < len; k++) { open(x, y + k); if (k % 3 === 1) open(x + (R() < 0.5 ? 1 : -1), y + k); }
      for (let yy = 0; yy < 2; yy++) for (let xx = -1; xx <= 2; xx++) open(x + xx, y + len + yy);
    }
  } else if (mapId === 'lava') {
    for (let i = 0, n = R.int(9, 12); i < n; i++) {
      let x = R.int(3, w - 4), y = 6 + Math.floor((i / n) * (h - 16)) + R.int(0, 3); const d = R() < 0.5 ? -1 : 1;
      for (let k = R.int(6, 12); k > 0; k--) { open(x, y); if (k % 2) y++; else x += d; }
    }
  } else {
    for (let i = 0, n = R.int(8, 10); i < n; i++) {
      const cw = R.int(4, 7), ch = R.int(2, 3), x = R.int(1, w - cw - 2), y = 7 + Math.floor((i / n) * (h - 14)) + R.int(0, 2);
      for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) open(x + xx, y + yy);
      const sx = x + R.int(0, cw - 1); for (let k = 0, m = R.int(2, 4); k < m; k++) open(sx, y + ch + k);
    }
  }
  for (let x = START_X - 2; x <= START_X + 2; x++) t[at(x, 1)] = T.OPEN;

  // --- safe corridor: a 3-wide winding band that never contains a hazard
  const safe = new Int8Array(h); let sx = START_X;
  for (let y = 0; y < h; y++) { if (y > 5 && R() < 0.45) sx += R() < 0.5 ? -1 : 1; sx = Math.max(4, Math.min(w - 5, sx)); safe[y] = sx; }

  // --- veins
  const minRow = (id) => Math.max(2, Math.ceil(ORES[ORE_IDX[id]].min * bottom));
  const keep = new Set();
  const vein = (id, x, y, size, lo, hi, guard) => {
    const code = T.ORE + ORE_IDX[id]; let n = 0, tries = 0;
    const cells = [];
    if (!inside(x, y) || t[at(x, y)] !== T.GROUND) return 0;
    t[at(x, y)] = code; cells.push([x, y]); n = 1;
    while (n < size && tries++ < 40) {
      const [bx, by] = cells[Math.floor(R() * cells.length)];
      const d = R.int(0, 5); const nx = bx + (d === 0 || d === 4 ? 1 : d === 1 || d === 5 ? -1 : 0), ny = by + (d === 2 ? 1 : d === 3 ? -1 : 0);
      if (!inside(nx, ny) || ny < lo || ny > hi || t[at(nx, ny)] !== T.GROUND) continue;
      t[at(nx, ny)] = code; cells.push([nx, ny]); n++;
    }
    if (guard) for (const [cx, cy] of cells) keep.add(at(cx, cy));
    return n;
  };
  const byDepth = [...M.ores].sort((p, q) => ORES[ORE_IDX[p]].min - ORES[ORE_IDX[q]].min);
  // shallow starter ores next to the entry point (always the region's lowest tier)
  let shallow = 0; const wantShallow = R.int(6, 10);
  for (let k = 0; k < 60 && shallow < wantShallow; k++) {
    const x = START_X + R.int(-5, 5), y = R.int(2, 5);
    shallow += vein(byDepth[mapId === 'reef' ? R.int(0, 2) : R.int(0, 1)], x, y, Math.min(3, wantShallow - shallow), 2, 5, true);
  }
  // guaranteed veins: quest minerals get two (>= 10 blocks), everything else one
  const quest = questOres(mapId);
  for (const id of M.ores) {
    const lo = minRow(id), hi = Math.min(h - 2, lo + Math.max(6, Math.round(bottom * 0.25)));
    const need = quest.has(id) ? 10 : 4; let got = 0, veins = 0;
    for (let k = 0; k < 200 && (got < need || (quest.has(id) && veins < 2)); k++) {
      const y = R.int(lo, hi), near = veins === 0;
      const x = near ? safe[y] + R.int(-3, 3) : R.int(1, w - 2);
      const n = vein(id, x, y, R.int(5, 6), lo, hi, near); if (n) { got += n; veins++; }
    }
  }
  // fill to the band density
  for (let b = 0; b < 4; b++) {
    const y0 = b === 0 ? 2 : Math.floor((bottom * b) / 4) + 1, y1 = Math.floor((bottom * (b + 1)) / 4);
    const area = (y1 - y0 + 1) * w; let count = 0;
    for (let y = y0; y <= y1; y++) for (let x = 0; x < w; x++) if (isOre(t[at(x, y)])) count++;
    for (let k = 0; k < 900 && count < area * DENSITY[b]; k++) {
      const y = R.int(y0, y1), x = R.int(0, w - 1);
      let pool = M.ores.map((id, i) => [id, ORE_WEIGHTS[i]]).filter(([id]) => minRow(id) <= y);
      if (!pool.length) { if (R() < 0.5) { count += 0.5; continue; } pool = [[byDepth[0], 3], [byDepth[1], 1]]; }
      let r = R() * pool.reduce((s, p) => s + p[1], 0), id = pool[0][0];
      for (const p of pool) { r -= p[1]; if (r <= 0) { id = p[0]; break; } }
      count += vein(id, x, y, R.int(3, 6), Math.min(y, minRow(id)), y1, false);
    }
  }
  // --- oil: never above 10 m, denser with depth; two early pockets are guaranteed near the safe band
  const oil = (x, y, code) => { if (inside(x, y) && t[at(x, y)] === T.GROUND) { t[at(x, y)] = code; return true; } return false; };
  for (let y = 3; y < h; y++) for (let x = 0; x < w; x++) {
    const r = R(), f = 0.5 + y / bottom;
    if (r < OIL_RATE.common * f) oil(x, y, T.OIL); else if (r < (OIL_RATE.common + OIL_RATE.dense) * f) oil(x, y, mapId === 'ancient' && R() < 0.6 ? T.OIL3 : T.OIL2);
  }
  const sure = (code, f0, f1, n) => { for (let k = 0; k < 200 && n > 0; k++) { const y = R.int(Math.ceil(f0 * bottom), Math.floor(f1 * bottom)); if (oil(safe[y] + R.int(-3, 3), y, code)) n--; } };
  sure(T.OIL, 0.18, 0.4, 2); if (mapId === 'ancient') sure(T.OIL3, 0.3, 0.7, 2); else sure(T.OIL2, 0.5, 0.75, 1);

  // --- hazards
  const zones = [];
  const zone = (type, yLo, yHi, wLo, wHi, hLo, hHi) => {
    yLo = Math.max(6, yLo); yHi = Math.min(yHi, h - 2);
    for (let k = 0; k < 60; k++) {
      const zw = R.int(wLo, wHi), zh = R.int(hLo, hHi), x = R.int(0, w - zw), y = R.int(yLo, Math.max(yLo, yHi - zh + 1));
      let bad = false;
      for (let yy = y; yy < y + zh && !bad; yy++) { if (yy >= h) { bad = true; break; } for (let xx = x; xx < x + zw; xx++) if (Math.abs(xx - safe[yy]) <= 1 || keep.has(at(xx, yy))) { bad = true; break; } }
      if (!bad) for (const z of zones) if (x < z.x + z.w + 1 && z.x < x + zw + 1 && y < z.y + z.h + 1 && z.y < y + zh + 1) { bad = true; break; }
      if (bad) continue;
      zones.push({ id: zones.length, type, x, y, w: zw, h: zh, phase: Math.round(R() * 70) / 10 });
      return true;
    }
    return false;
  };
  const row = (m) => Math.ceil(m / TILE_M);
  const spread = (type, fromM, n, ...dim) => { const a = row(fromM), span = (h - 2 - a) / n; for (let i = 0; i < n; i++) if (!zone(type, Math.floor(a + i * span), Math.ceil(a + (i + 1) * span) + 3, ...dim)) zone(type, a, h - 2, ...dim); };
  if (mapId === 'reef') { spread('current', 60, 5, 4, 7, 2, 3); spread('pressure', 100, 6, 3, 5, 2, 4); }
  if (mapId === 'rock') { spread('quake', 80, 7, 4, 6, 2, 4); spread('crack', 80, 5, 3, 4, 2, 3); }
  if (mapId === 'toxic') spread('gas', 100, 13, 3, 6, 3, 5);
  if (mapId === 'lava') { spread('vent', 120, 12, 3, 5, 2, 4); spread('pulse', 250, 3, 4, 6, 3, 4); }
  if (mapId === 'ancient') spread('ring', 150, 14, 3, 6, 3, 5);

  // --- block HP
  const hp = new Float32Array(w * h);
  for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) hp[at(x, y)] = blockHp(mapId, t[at(x, y)], y, bottom);
  return { mapId, seed, w, h, bottom, t, hp, max: hp.slice(), zones, safe };
}

export function blockHp(mapId, code, y, bottom) {
  const M = mapOf(mapId), g = M.ground * (1 + (0.4 * y) / bottom);
  if (isOpen(code)) return 0;
  if (code === T.GROUND) return g;
  if (isOil(code)) return g * (code === T.OIL ? 2.5 : 3);
  return oreHp(mapId, ORES[code - T.ORE].id);
}

export function generateScrap(mapId, seed) {
  const R = rng(hashStr('scrap:' + seed)), w = SCRAP.w, h = SCRAP.rows + 1;
  const t = new Uint8Array(w * h).fill(T.GROUND), at = (x, y) => y * w + x;
  for (let x = 0; x < w; x++) t[at(x, 0)] = T.OPEN;
  for (let x = 2; x < 10; x++) t[at(x, 1)] = T.SCRAP; // first 8 are right under the crane
  let left = SCRAP.count - 8;
  while (left > 0) { const x = R.int(0, w - 1), y = R.int(2, h - 1); if (t[at(x, y)] === T.GROUND) { t[at(x, y)] = T.SCRAP; left--; } }
  const hp = new Float32Array(w * h);
  for (let i = w; i < w * h; i++) hp[i] = t[i] === T.SCRAP ? SCRAP.hp : SCRAP.ground;
  return { mapId, seed, scrap: true, w, h, bottom: h - 1, t, hp, max: hp.slice(), zones: [], safe: new Int8Array(h).fill(6) };
}
