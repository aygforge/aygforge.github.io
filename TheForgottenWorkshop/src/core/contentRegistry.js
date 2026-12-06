// ContentDB: stable content IDs, bundled at build time (no runtime fetch, file:// safe).
import manifest from '../../data/content_manifest.json';
import roomKinds from '../../data/rooms/room_kinds.json';
import storageHalls from '../../data/biomes/storage_halls.json';
import storageHallsDecor from '../../data/biomes/storage_halls_decor.json';
import tailor from '../../data/characters/tailor.json';
import clockmaker from '../../data/characters/clockmaker.json';
import carver from '../../data/characters/carver.json';

export const CONTENT = Object.freeze({
  manifest,
  roomKinds: Object.fromEntries(roomKinds.roomKinds.map((r) => [r.id, r])),
  biomes: { storage_halls: storageHalls },
  decorSets: { storage_halls_decor: storageHallsDecor },
  characters: { tailor, clockmaker, carver },
});

export const SCHEMA_VERSION = manifest.schemaVersion;
export const CONTENT_VERSION = manifest.contentVersion;

export function getBiome(id) {
  const b = CONTENT.biomes[id];
  if (!b) throw new Error(`Unknown biome ${id}`);
  return b;
}
export function getDecorSet(biome) {
  const d = CONTENT.decorSets[biome.decorSet];
  if (!d) throw new Error(`Unknown decor set ${biome.decorSet}`);
  return d;
}
export function getCharacter(id) {
  const c = CONTENT.characters[id];
  if (!c) throw new Error(`Unknown character ${id}`);
  return c;
}
/** Characters selectable in this build (data order). */
export const CHARACTER_IDS = Object.freeze(manifest.characters.filter((id) => CONTENT.characters[id]));
export function getRoomKind(id) {
  const k = CONTENT.roomKinds[id];
  if (!k) throw new Error(`Unknown room kind ${id}`);
  return k;
}
