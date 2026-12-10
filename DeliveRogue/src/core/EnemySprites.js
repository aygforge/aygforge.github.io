// core/EnemySprites.js — Phase 13 real enemy art: lazy atlas loading + slicing into per-frame sprites.
// Atlases (tools/pack_enemy_art.py) are 4 × 3 cells: row 0 Walk, 1 Attack, 2 Dead. Each frame is sliced once into a
// small canvas at the on-screen resolution and returned as an Art sprite object ({img, w, h, ax, ay}), so Art.draw /
// hit-flash work unchanged. Enemies without art (bosses, districts not delivered yet) or a failed load keep the
// procedural sprites — gameplay never waits for an image.
import { ENEMY_ART } from '../data/enemyArt.js';
import { ENEMY_DB } from '../data/enemies.js';
import { ART_CFG } from '../data/artConfig.js';
import { View } from './state.js';

const C = ART_CFG.enemy, ROW = { W: 0, A: 1, D: 2 };
const status = new Map(); // id -> 'loading' | 'ready' | 'missing'
const sets = new Map();   // id -> { frames: [[4] W, [4] A, [4] D], size, top }
let base = './';

export function enemyCell(d) { return Math.round(Math.max(d.elite ? C.eliteMin : C.normalMin, d.h * C.scale)); }

function slice(id, img) {
  const a = ENEMY_ART[id], S = a.cell, d = ENEMY_DB[id], size = enemyCell(d);
  const px = Math.max(16, Math.min(S, Math.ceil(size * (View.low ? C.texelLow : C.texel))));
  const frames = [[], [], []];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(img, c * S, r * S, S, S, 0, 0, px, px);
    frames[r].push({ img: cv, w: size, h: size, ax: size / 2, ay: size - 1, flash: null, real: true });
  }
  const b = a.boxes[0]; // Walk 1: visible top above the feet, for health bars / markers
  sets.set(id, { frames, size, top: Math.round(size * (S - b[1]) / S), faceLeft: C.faceLeft.includes(id) });
}

export const EnemySprites = {
  setBase(b) { base = b; },
  has: id => !!ENEMY_ART[id],
  ready: id => status.get(id) === 'ready',
  /** Start loading (never throws, never blocks). Resolves true when the art is usable. */
  load(id) {
    if (!ENEMY_ART[id]) return Promise.resolve(false);
    const s = status.get(id); if (s === 'ready') return Promise.resolve(true); if (s) return s === 'missing' ? Promise.resolve(false) : EnemySprites._p.get(id);
    status.set(id, 'loading');
    const p = new Promise(res => {
      const img = new Image();
      img.onload = () => { try { slice(id, img); status.set(id, 'ready'); EnemySprites.onReady.forEach(f => f(id)); res(true); } catch (e) { status.set(id, 'missing'); res(false); } };
      img.onerror = () => { status.set(id, 'missing'); console.warn('[EnemySprites] missing atlas', id); res(false); };
      const inl = globalThis.__DR_ART__; img.src = (inl && inl[ENEMY_ART[id].file]) || base + ENEMY_ART[id].file; // standalone build: embedded data URLs
    });
    EnemySprites._p.set(id, p); return p;
  },
  _p: new Map(),
  onReady: [],
  loadMany(ids) { return Promise.all([...new Set(ids)].map(id => EnemySprites.load(id))); },
  /** Sprite for (id, anim 'W'|'A'|'D', frame 0..3) or null while not ready (caller falls back to procedural). */
  frame(id, anim, f) { const s = sets.get(id); return s ? s.frames[ROW[anim]][f & 3] : null; },
  info: id => sets.get(id) || null,
  /** Drop sliced frames (e.g. after the low-quality switch) so they are rebuilt at the new resolution. */
  reset() { sets.clear(); status.clear(); EnemySprites._p.clear(); },
  report() { const r = { ready: [], loading: [], missing: [], none: Object.keys(ENEMY_DB).filter(id => !ENEMY_ART[id]).length }; for (const [id, s] of status) r[s].push(id); return r; },
};
