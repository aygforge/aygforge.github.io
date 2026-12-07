// ContentDB: stable content IDs, bundled at build time (no runtime fetch, file:// safe).
import manifest from '../../data/content_manifest.json';
import roomKinds from '../../data/rooms/room_kinds.json';
import storageHalls from '../../data/biomes/storage_halls.json';
import storageHallsDecor from '../../data/biomes/storage_halls_decor.json';
import assemblyFloor from '../../data/biomes/assembly_floor.json';
import assemblyFloorDecor from '../../data/biomes/assembly_floor_decor.json';
import futureBiomes from '../../data/biomes/future_biomes.json';
import tailor from '../../data/characters/tailor.json';
import clockmaker from '../../data/characters/clockmaker.json';
import carver from '../../data/characters/carver.json';

export const CONTENT = Object.freeze({
  manifest,
  roomKinds: Object.fromEntries(roomKinds.roomKinds.map((r) => [r.id, r])),
  biomes: { storage_halls: storageHalls, assembly_floor: assemblyFloor },
  // Phase 07: metadata of biomes that exist in the run order but are not playable in this build.
  futureBiomes: Object.fromEntries(futureBiomes.biomes.map((b) => [b.id, b])),
  decorSets: { storage_halls_decor: storageHallsDecor, assembly_floor_decor: assemblyFloorDecor },
  characters: { tailor, clockmaker, carver },
});

export const SCHEMA_VERSION = manifest.schemaVersion;
export const CONTENT_VERSION = manifest.contentVersion;

export function getBiome(id) {
  const b = CONTENT.biomes[id];
  if (!b) throw new Error(`Unknown biome ${id}`);
  return b;
}
/** Run order of every biome (playable or not), e.g. Storage Halls = 1 / 4. */
export const BIOME_ORDER = Object.freeze([...manifest.biomes]);
export const PLAYABLE_BIOMES = Object.freeze([...(manifest.playableBiomes || manifest.biomes)].filter((id) => CONTENT.biomes[id]?.playable !== false));
export const isPlayableBiome = (id) => PLAYABLE_BIOMES.includes(id);
/** Biome metadata for HUD / transitions, playable or future. */
export function biomeInfo(id) {
  const b = CONTENT.biomes[id] || CONTENT.futureBiomes[id];
  if (!b) return null;
  return { id, index: b.index, locName: b.locName, playable: isPlayableBiome(id), next: b.next || b.completion?.next || null, total: BIOME_ORDER.length };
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
