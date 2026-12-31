// Bölge minyatürü: gerçek yerleşim verisinden 4 px/karo; nesneler gerçek sprite'ların küçültülmüşü.
import { getMap } from '../world/maps.js';
import { propSprite, restaurant, EXT } from '../art/props.js';
import { INDOOR_ART, furnSprite } from '../art/furniture.js';
import { furnDef, furnSize } from '../domain/state.js';
import { spr } from '../render/sprites.js';
import { SEASON_PAL } from '../art/px.js';
import { seasonOf, hash01 } from '../core/util.js';
import { getLang } from '../i18n/index.js';

const C = { r: '#a99a84', d: '#b08a5e', s: '#b7aa96', w: '#537f94', a: '#dcc793', k: '#8a6242', b: '#8a6242', f: '#b78150', t: '#c9bda6', c: '#a87a5a', v: '#a5744a', F: '#e7d3a8', '#': '#5a4038', ' ': '#241d2b' }, K = 4;
export function minimap(id, S) {
  const m = getMap(id, S), sea = seasonOf(S.day), g = SEASON_PAL[sea], base = g.grass;
  const c = document.createElement('canvas'); c.width = m.w * K; c.height = m.h * K; const x = c.getContext('2d');
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const q = m.ground[j][i]; x.fillStyle = C[q] || base; x.fillRect(i * K, j * K, K, K); const h = hash01('mm', i, j); if (h < 0.35 && q !== ' ') { x.fillStyle = h < 0.18 ? 'rgba(255,245,210,.14)' : 'rgba(40,30,40,.1)'; x.fillRect(i * K + (h * 40 | 0) % 3, j * K + 1, 2, 1); } }
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; const list = [];
  for (const p of m.props) { const s = spr(`mm.${p.t}.${p.v || 0}.${p.e || ''}.${sea}`, () => { const o = { season: sea, v: p.v || 0, e: p.e, f: 0, open: false, weather: 'sunny' }; return INDOOR_ART[p.t] ? INDOOR_ART[p.t](o) : propSprite(p.t, o); }); list.push([(p.y + p.h) * 16, s, p.x * 16 - s.ax, (p.y + p.h) * 16 - s.ay]); }
  if (id === 'inn') for (const f of S.furn) { const [, h] = furnSize(f), s = spr(`mf.${f.fid}.${f.rot}`, () => (f.fid === 'pot' ? INDOOR_ART.pot({ st: 0, f: 0 }) : furnSprite(f.fid, f.rot, 0, 0))); list.push([furnDef(f.fid).mount === 'rug' ? 0 : (f.y + h) * 16, s, f.x * 16 - s.ax, (f.y + h) * 16 - s.ay]); }
  if (id === 'homestead') { const s = spr(`mr.${S.exp}.${sea}`, () => restaurant({ exp: S.exp, season: sea, night: false, lang: getLang() })); list.push([s.footY - 20, s, EXT.x, EXT.y]); }
  list.sort((a, b) => a[0] - b[0]); for (const [, s, a, b] of list) x.drawImage(s.c, a / K, b / K, s.w / K, s.h / K);
  return c;
}
