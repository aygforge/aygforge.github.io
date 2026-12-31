// Varlık kayıt defteri: her görselin kimliği, ölçüsü, kare/pivot bilgisi ve kod üretici işlevi tek yerde.
import { ITEMS, CROPS, FISH, RECIPE_IDS, FURNITURE, FURNITURE_IDS, REGULARS, STAFF, EVENTS, FESTIVALS, QUESTS, ACHIEVEMENTS, CHAPTERS, WEATHERS } from '../content/data.js';
import { PROP_DEFS, restaurantBody } from '../world/maps.js';
import { hash32 } from '../core/util.js';
import { charFrame, ANIMS, ANIM_FPS, CHAR_IDS, lookFor, CPX, CPY } from './chars.js';
import { itemIcon, dishIcon, plateSprite, batchSprite, fishSprite, cropSprite, traySprite } from './food.js';
import { furnSprite, INDOOR_ART } from './furniture.js';
import { PROP_ART, propSprite, restaurant, EXT } from './props.js';
import { icon, UI_NAMES, portrait, frame, FRAME_IDS, logo } from './ui.js';
import { FX, FX_IDS } from './fx.js';
import { renderGround, soilTile, waterGlint } from './terrain.js';

export const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'];
const REG = new Map();
function add(id, category, gen, o = {}) { REG.set(id, { id, category, gen, frames: 1, fps: 0, palette: 'amber-road', seed: hash32('art', id), footprint: null, solid: false, anchors: null, seasonal: false, night: false, ...o }); }
const swatch = (code, name) => (o = {}) => { const g = Array.from({ length: 8 }, (_, y) => Array.from({ length: 8 }, (_, x) => (code === 'g' || x < 2 || y < 2 || x > 5 || y > 5 ? (code === 'w' ? 'a' : 'g') : code)).join('')); return renderGround({ id: 'sw' + name, w: 8, h: 8, ground: 'ftcv#F'.includes(code) ? Array.from({ length: 8 }, () => code.repeat(8)) : g, indoor: 'ftcv#F'.includes(code) }, o.season || 'spring', 16, 16, 96, 96); };

for (const id of Object.keys(ITEMS)) add('item.' + id, id.endsWith('_seed') ? 'seed' : 'item', () => itemIcon(id));
for (const id of Object.keys(CROPS)) for (let s = 0; s < 4; s++) add(`crop.${id}.${s}`, 'crop', () => cropSprite(id, s), { pivot: [8, 21], footprint: [1, 1] });
for (const id of Object.keys(FISH)) add('fish.' + id, 'fish', () => fishSprite(id));
for (const id of RECIPE_IDS) { add('dish.' + id, 'dish', () => dishIcon(id)); add('plate.' + id, 'plate', (o = {}) => plateSprite(id, o.f === undefined ? 2 : [2, 1, 0][o.f % 3]), { frames: 3, fps: 1, pivot: [6, 10] }); add('batch.' + id, 'batch', () => batchSprite(id), { pivot: [10, 13] }); }
for (const id of FURNITURE_IDS) { const d = FURNITURE[id], st = d.kind === 'station' || id === 'hearth'; add('furn.' + id, 'furniture', (o = {}) => furnSprite(id, o.rot || 0, o.st || 0, o.f || 0), { footprint: [d.w, d.h], solid: d.solid, frames: st ? 4 : 1, fps: st ? 6 : 0, states: st ? ['idle', 'cooking', 'done'] : null, rotations: d.rotations, anchors: d.seatAnchors ? { seats: d.seatAnchors } : null }); }
add('station.pot', 'station', (o = {}) => INDOOR_ART.pot({ st: o.st || 0, f: o.f || 0 }), { footprint: [2, 2], solid: true, frames: 4, fps: 6, states: ['idle', 'cooking', 'done'] });
for (const id of Object.keys(INDOOR_ART)) if (id !== 'pot') add('prop.' + id, 'indoor', (o = {}) => INDOOR_ART[id]({ night: o.night, open: o.f === undefined ? o.open : o.f % 2, season: o.season, weather: o.weather, snow: o.season === 'winter' }), { footprint: PROP_DEFS[id] ? PROP_DEFS[id].slice(0, 2) : null, solid: true, night: id === 'window_in', frames: id === 'door_sign' ? 2 : 1, fps: 1 });
for (const id of Object.keys(PROP_ART)) add('prop.' + id, /^(house|atelier|hut|stall|fish_market|lighthouse|stage|fountain|well)/.test(id) ? 'building' : /^(tree|palm|bush|sapling|stump|tall|flowers|reeds|lily)/.test(id) ? 'nature' : 'outdoor', (o = {}) => propSprite(id, { season: o.season || 'spring', night: o.night, v: o.v || 0, f: o.f || 0, open: o.open, mail: o.mail, full: o.full, empty: o.empty }), { footprint: PROP_DEFS[id] ? PROP_DEFS[id].slice(0, 2) : [1, 1], solid: PROP_DEFS[id] ? !!PROP_DEFS[id][2] : true, seasonal: true, night: true, frames: id === 'fountain' ? 4 : 1, fps: id === 'fountain' ? 5 : 0 });
for (let e = 0; e < 5; e++) add('building.restaurant.' + e, 'building', (o = {}) => restaurant({ exp: e, season: o.season || 'spring', night: o.night, lang: o.lang }), { seasonal: true, night: true, footprint: [[16, 9], [21, 9], [26, 9], [26, 12], [33, 12]][e], solid: true, pivot: [22 * 16 - EXT.x, (e >= 3 ? 17 : 14) * 16 - EXT.y], cells: restaurantBody(e).map(([x, y, w, h]) => [x * 16 - EXT.x, y * 16 - EXT.y, w * 16, h * 16]) });
for (const id of CHAR_IDS) add('char.' + id, 'character', (o = {}) => charFrame(lookFor(id, o.v || 0), o.anim || 'idle', o.dir || 'd', o.f || 0), { pivot: [CPX, CPY], frames: 4, fps: 8, anims: ANIMS, animFps: ANIM_FPS, dirs: ['d', 'u', 'r', 'l'], variants: ['player', ...Object.keys(REGULARS), ...Object.keys(STAFF)].includes(id) ? 1 : 36 });
for (const id of [...Object.keys(REGULARS), ...Object.keys(STAFF)]) add('portrait.' + id, 'portrait', (o = {}) => portrait(id, null, o.f || 0), { frames: 3, fps: 0.8 });
for (const n of UI_NAMES) add('ui.' + n, 'ui', () => icon(n));
for (const [pre, set] of [['event', EVENTS], ['cup', FESTIVALS], ['quest', QUESTS], ['ach', ACHIEVEMENTS]]) for (const id of Object.keys(set)) add(`ui.${pre}_${id}`, pre, () => icon(`${pre}_${id}`));
for (const c of CHAPTERS) add('ui.badge_' + c.id, 'badge', () => icon('badge_' + c.id));
for (const id of FRAME_IDS) add('frame.' + id, 'frame', () => frame(id), { slice: 6 });
for (const l of ['tr', 'en']) add('logo.' + l, 'logo', () => logo(l));
for (const id of FX_IDS) add('fx.' + id, 'fx', (o = {}) => FX[id](o.f || 0), { frames: 4, fps: 8 });
for (const [c, n] of [['g', 'grass'], ['m', 'meadow'], ['d', 'dirt'], ['r', 'road'], ['s', 'plaza'], ['w', 'water'], ['a', 'sand'], ['k', 'pier'], ['b', 'bridge'], ['f', 'parquet'], ['t', 'kitchen_tile'], ['c', 'bedroom_floor'], ['v', 'veranda_deck'], ['F', 'wall_face'], ['#', 'wall_cap']]) add('tile.' + n, 'terrain', swatch(c, n), { seasonal: !'ftcF#'.includes(c) });
add('tile.soil_dry', 'terrain', () => soilTile(false)); add('tile.soil_wet', 'terrain', () => soilTile(true));
add('tile.water_glint', 'terrain', (o = {}) => waterGlint(o.f || 0, o.v || 0, o.season || 'spring'), { frames: 4, fps: 4, seasonal: true });
add('tray.sample', 'plate', () => traySprite(['beef_stew', 'mint_tea', 'garden_salad']));

export const REGISTRY = REG;
export const assetIds = () => [...REG.keys()];
export function asset(id) { const a = REG.get(id); if (!a) throw new Error('varlık yok: ' + id); return a; }
export const make = (id, o) => asset(id).gen(o || {});
// Veri dosyasının istediği tüm kimlikler
export function requiredIds() {
  const r = [];
  for (const i of Object.values(ITEMS)) r.push(i.assetId || 'item.' + i.id);
  for (const id of Object.keys(CROPS)) for (let s = 0; s < 4; s++) r.push(`crop.${id}.${s}`);
  for (const id of Object.keys(FISH)) r.push('fish.' + id);
  for (const id of RECIPE_IDS) r.push('dish.' + id);
  for (const f of Object.values(FURNITURE)) r.push(f.assetId);
  r.push('station.pot'); for (const id of CHAR_IDS) r.push('char.' + id);
  for (const id of [...Object.keys(REGULARS), ...Object.keys(STAFF)]) r.push('portrait.' + id);
  for (const s of [EVENTS, FESTIVALS, QUESTS, ACHIEVEMENTS]) for (const x of Object.values(s)) r.push(x.assetId);
  for (const c of CHAPTERS) r.push(c.assetId); for (const w of WEATHERS) r.push('ui.w_' + w); for (const s of SEASON_IDS) r.push('ui.s_' + s);
  for (const t of Object.keys(PROP_DEFS)) r.push('prop.' + t); for (let e = 0; e < 5; e++) r.push('building.restaurant.' + e);
  return r;
}
