export const BIOMES = [
  { id: 'garden', act: 1, els: ['nature', 'earth'], bosses: ['B01', 'B02'], unlock: null, n0: 1, e0: 1, c: '#77C455' },
  { id: 'ash', act: 1, els: ['fire', 'earth'], bosses: ['B03', 'B04'], unlock: 'biomeAsh', n0: 11, e0: 5, c: '#FF7A3C' },
  { id: 'frost', act: 2, els: ['ice', 'water'], bosses: ['B05', 'B06'], unlock: null, n0: 21, e0: 9, c: '#86D8F7' },
  { id: 'storm', act: 2, els: ['volt', 'water'], bosses: ['B07', 'B08'], unlock: 'biomeStorm', n0: 31, e0: 13, c: '#F2CF3B' },
  { id: 'void', act: 3, els: ['shadow', 'light'], bosses: ['B09', 'B10'], unlock: 'biomeVoid', n0: 41, e0: 17, c: '#B45CC9' },
  { id: 'core', act: 3, els: ['light', 'fire'], bosses: ['B11', 'B12'], unlock: null, n0: 51, e0: 21, c: '#39D5D1' }
].map(b => Object.freeze({ ...b, assetId: 'biome/' + b.id, nameKey: 'b.' + b.id + '.n', introKey: 'b.' + b.id + '.i' }));
export const BIOME_BY_ID = Object.fromEntries(BIOMES.map(b => [b.id, b]));
