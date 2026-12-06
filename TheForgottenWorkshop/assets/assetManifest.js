// Asset registry metadata (Phase 05 · K). Every runtime art asset is addressed by a stable ID and
// described here WITHOUT drawing anything: source, atlas + region, pixel size per quality profile,
// anchor, mask, layer order and variants. Final hand-made assets (Phase 12) replace an entry's
// `source` (procedural -> file) and keep the ID, region contract, anchor and layer order, so no
// gameplay code changes when art is swapped.
import { ATLAS_SPRITES, ATLAS_GRID } from './generators/props.js';
import { enemyAtlasLayout } from './generators/enemies.js';
import { SURFACE_GENERATORS } from './generators/textures.js';
import { CARD_ART_IDS } from './generators/cardArt.js';
import { EVENT_ART_IDS } from './generators/events.js';
import { MATERIAL_ICONS } from './generators/materials.js';
import { WORKSHOP_ICON_IDS } from './generators/workshopIcons.js';
import { CHARACTERS, RESOURCE_ICONS } from './generators/charactersArt.js';

export const MANIFEST_VERSION = 1;

const region = (i, grid, pad) => {
  const c = 1 / grid;
  return { u0: (i % grid) * c, v0: 1 - (Math.floor(i / grid) + 1) * c, u1: (i % grid + 1) * c, v1: 1 - Math.floor(i / grid) * c, pad };
};
const BOTTOM = { x: 0.5, y: 0 };   // billboards stand on the floor
const CENTER = { x: 0.5, y: 0.5 };

/** @param sizes { surfaceTex, atlasTex } from the active quality profile (pixel sizes) */
export function buildAssetManifest(sizes = { surfaceTex: 512, atlasTex: 2048 }) {
  const entries = [];
  const big = new Set(['tex_blocks', 'tex_fabric', 'tex_crate', 'tex_door']);
  for (const id of Object.keys(SURFACE_GENERATORS)) {
    const px = big.has(id) ? Math.min(512, sizes.surfaceTex) : sizes.surfaceTex;
    entries.push({ id, kind: 'surface', source: 'procedural', atlas: null, region: null, size: { w: px, h: px }, anchor: null, mask: 'opaque', layer: 0, variants: ['default'], tiling: 'repeat' });
  }
  const propPx = Math.floor(sizes.atlasTex / ATLAS_GRID);
  ATLAS_SPRITES.forEach(([id], i) => {
    const badge = id.startsWith('badge_');
    entries.push({ id, kind: badge ? 'badge' : 'prop', source: 'procedural', atlas: 'props', region: region(i, ATLAS_GRID, 0.04), size: { w: propPx, h: propPx }, anchor: badge || id === 'lantern_glow' ? CENTER : BOTTOM, mask: id === 'lantern_glow' ? 'additive' : 'alpha-cutout', layer: 0, variants: ['default'] });
  });
  const el = enemyAtlasLayout();
  const enemyAtlasPx = Math.min(2048, sizes.atlasTex);
  const cellPx = Math.floor(enemyAtlasPx / el.grid);
  el.cells.forEach((c, i) => {
    entries.push({
      id: c.id, kind: c.layer === 'base' ? 'enemy-base' : c.overlay ? 'enemy-overlay' : 'enemy-part', art: c.art, partLayer: c.layer === 'base' ? null : c.layer,
      source: 'procedural', atlas: 'enemies', region: region(i, el.grid, el.pad), size: { w: cellPx, h: cellPx }, anchor: BOTTOM,
      // part layers double as their own hit/highlight mask (alpha of the layer), base is the silhouette mask
      mask: c.layer === 'base' ? 'silhouette-alpha' : 'part-alpha', layer: c.order, pivot: c.pivot ? { x: c.pivot[0] / 100, y: 1 - c.pivot[1] / 100 } : null,
      variants: c.variant === 'broken' ? ['broken'] : c.overlay ? ['hidden', 'shown'] : c.layer === 'base' ? ['default'] : ['active', 'broken', 'removed(hidden)'],
      brokenStyle: c.brokenStyle || null,
    });
  });
  const ui = (ids, kind, px, variants = ['default']) => { for (const id of ids) entries.push({ id, kind, source: 'procedural', atlas: null, region: null, size: { w: px, h: px }, anchor: CENTER, mask: 'alpha', layer: 0, variants }); };
  ui(CARD_ART_IDS, 'card-art', 300);
  ui(EVENT_ART_IDS, 'event-art', 480);
  ui(MATERIAL_ICONS, 'material-icon', 96, ['damaged', 'intact', 'pristine']);
  ui(WORKSHOP_ICON_IDS, 'workshop-icon', 96);
  entries.push({ id: 'hands', kind: 'hands', source: 'procedural', atlas: null, region: null, size: { w: sizes.handsTex || 512, h: sizes.handsTex || 512 }, anchor: { x: 0.5, y: 0 }, mask: 'alpha', layer: 10, variants: ['left', 'right'] });
  // Phase 06: per-artisan hands, portraits, selection images and resource icons (replaceable by ID)
  for (const ch of CHARACTERS) {
    entries.push({ id: `hands_${ch}`, kind: 'hands', character: ch, aliasOf: ch === 'tailor' ? 'hands' : null, source: 'procedural', atlas: null, region: null, size: { w: sizes.handsTex || 512, h: sizes.handsTex || 512 }, anchor: { x: 0.5, y: 0 }, mask: 'alpha', layer: 10, variants: ['left', 'right'] });
    entries.push({ id: `portrait_${ch}`, kind: 'portrait', character: ch, source: 'procedural', atlas: null, region: null, size: { w: 192, h: 192 }, anchor: CENTER, mask: 'opaque', layer: 0, variants: ['default'] });
    entries.push({ id: `select_${ch}`, kind: 'character-select', character: ch, source: 'procedural', atlas: null, region: null, size: { w: 256, h: 256 }, anchor: CENTER, mask: 'opaque', layer: 0, variants: ['default'] });
  }
  ui(Object.keys(RESOURCE_ICONS), 'resource-icon', 64);
  return { version: MANIFEST_VERSION, count: entries.length, entries };
}
