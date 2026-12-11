// core/CourierSprites.js — Phase 13 real courier art (skin atlases from tools/pack_courier_art.py).
// Atlas: `frames` columns (1 = one static frame per view; 6 = 0-2 idle, 3-5 moving) × 4 rows (0 front, 1 right, 2 left, 3 rear). Frames are sliced once into
// Art sprite objects at on-screen resolution. Skins without an atlas keep the procedural courier.
import { COURIER_ART } from '../data/courierArt.js';
import { ART_CFG } from '../data/artConfig.js';
import { View } from './state.js';

const C = ART_CFG.courier, status = new Map(), sets = new Map(), pending = new Map();
let base = './';

function slice(skin, img) {
  const a = COURIER_ART[skin], k = C.height / a.ref, w = a.cw * k, h = a.ch * k;
  const t = View.low ? C.texelLow : C.texel, pw = Math.min(a.cw, Math.ceil(w * t)), ph = Math.min(a.ch, Math.ceil(h * t));
  const rows = [], nf = a.frames || 6;
  for (let r = 0; r < 4; r++) { const row = []; for (let c = 0; c < nf; c++) {
    const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(img, c * a.cw, r * a.ch, a.cw, a.ch, 0, 0, pw, ph);
    row.push({ img: cv, w, h, ax: w / 2, ay: h - C.foot * k, flash: null, real: true }); } rows.push(row); }
  sets.set(skin, rows);
}

export const CourierSprites = {
  setBase(b) { base = b; },
  has: skin => !!COURIER_ART[skin],
  ready: skin => status.get(skin) === 'ready',
  load(skin) {
    if (!COURIER_ART[skin]) return Promise.resolve(false);
    const s = status.get(skin); if (s === 'ready') return Promise.resolve(true); if (s === 'missing') return Promise.resolve(false); if (s) return pending.get(skin);
    status.set(skin, 'loading');
    const p = new Promise(res => { const img = new Image(), file = COURIER_ART[skin].file, inl = globalThis.__DR_ART__;
      img.onload = () => { try { slice(skin, img); status.set(skin, 'ready'); res(true); } catch (e) { status.set(skin, 'missing'); res(false); } };
      img.onerror = () => { status.set(skin, 'missing'); console.warn('[CourierSprites] missing atlas', skin); res(false); };
      img.src = (inl && inl[file]) || base + file; });
    pending.set(skin, p); return p;
  },
  /** row: 0 front, 1 right, 2 left, 3 rear; col 0-2 idle, 3-5 moving. null if the skin has no (loaded) art. */
  frame(skin, row, col) { const s = sets.get(skin); return s ? s[row][col % s[row].length] : null; },
};
