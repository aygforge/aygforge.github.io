// AssetRegistry: builds procedural textures/atlases from the generators in /assets per quality
// profile and hands out three.js textures by stable art ID. Gameplay code never touches this.
import * as THREE from 'three';
import { SURFACE_GENERATORS } from '../../assets/generators/textures.js';
import { buildPropAtlas, PROP_ATLAS_SPRITES } from '../../assets/generators/props.js';
import { buildHands } from '../../assets/generators/hands.js';
import { buildCharacterHands } from '../../assets/generators/charactersArt.js';
import { buildEnemyAtlas } from '../../assets/generators/enemies.js';
import { buildAssetManifest } from '../../assets/assetManifest.js';

export class AssetRegistry {
  constructor(profile, maxAnisotropy = 1) {
    this.profile = profile;
    this.maxAniso = maxAnisotropy;
    this.textures = new Map();
    this.atlas = null;
    this.hands = null;
    this.biomeId = null;
    this.buildMs = 0;
  }
  /**
   * Build the resident set for one biome (Phase 07): that biome's surfaces (lazily, by surface id),
   * its prop atlas and its enemy atlas. Switching biome disposes the previous biome's atlases and the
   * surfaces the new biome does not use, so only one biome's GPU textures stay resident.
   */
  build(biome = { id: 'storage_halls' }) {
    const t0 = performance.now();
    this.biomeId = biome.id || 'storage_halls';
    this.surfaceIds = new Set(['tex_fabric', 'tex_blocks', ...Object.values(biome.surfaces || { a: 'tex_floor', b: 'tex_wall', c: 'tex_ceiling', d: 'tex_trim', e: 'tex_door', f: 'tex_metal', g: 'tex_crate' })]);
    for (const id of this.surfaceIds) this.#surface(id);
    const atlas = buildPropAtlas(this.profile.atlasTex, PROP_ATLAS_SPRITES[this.biomeId] || PROP_ATLAS_SPRITES.storage_halls);
    this.atlas = { texture: this.#tex(atlas.canvas, false), rects: atlas.rects };
    if (!this.hands) { this.hands = buildHands(this.profile.handsTex); this.handsByChar = new Map([['tailor', this.hands]]); }
    const ea = buildEnemyAtlas(Math.min(2048, this.profile.atlasTex), this.biomeId);
    this.enemyAtlas = { texture: this.#tex(ea.canvas, false), rects: ea.rects };
    if (!this.shadowTex) this.shadowTex = this.#tex(radialShadow(128), false);
    this.buildMs = performance.now() - t0;
    return this;
  }
  /** Phase 07 biome transition: rebuild for the new biome and free what the old one used. */
  setBiome(biome) {
    if ((biome.id || 'storage_halls') === this.biomeId) return { changed: false };
    const oldAtlas = this.atlas, oldEnemy = this.enemyAtlas;
    this.build(biome);
    oldAtlas?.texture.dispose(); oldEnemy?.texture.dispose();
    let freed = 0;
    for (const [id, t] of [...this.textures]) if (!this.surfaceIds.has(id)) { t.dispose(); this.textures.delete(id); freed++; }
    return { changed: true, freedSurfaces: freed, resident: [...this.textures.keys()] };
  }
  #surface(id) {
    if (this.textures.has(id)) return this.textures.get(id);
    const gen = SURFACE_GENERATORS[id];
    if (!gen) throw new Error(`Unknown texture ${id}`);
    const size = id === 'tex_blocks' || id === 'tex_fabric' || id === 'tex_crate' || id === 'tex_door' ? Math.min(512, this.profile.surfaceTex) : this.profile.surfaceTex;
    const t = this.#tex(gen(size), true);
    this.textures.set(id, t);
    return t;
  }
  #tex(canvas, repeat) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(4, this.maxAniso);
    if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  }
  /** Phase 06: first-person hands per character (built lazily, cached by character id). */
  handsFor(charId = 'tailor') {
    if (!this.handsByChar.has(charId)) this.handsByChar.set(charId, buildCharacterHands(this.profile.handsTex, charId));
    return this.handsByChar.get(charId);
  }
  tex(id) { return this.#surface(id); }
  rect(id) {
    const r = this.atlas.rects[id];
    if (!r) throw new Error(`Unknown atlas sprite ${id}`);
    return r;
  }
  /** Phase 05 · K: metadata for every registered asset (id, atlas region, size, anchor, mask, layer, variants). */
  metadata() { return this.manifest || (this.manifest = buildAssetManifest(this.profile)); }
  has(id) { return this.textures.has(id) || (this.atlas && id in this.atlas.rects); }
  markAllDirty() { for (const t of this.textures.values()) t.needsUpdate = true; if (this.atlas) this.atlas.texture.needsUpdate = true; if (this.enemyAtlas) this.enemyAtlas.texture.needsUpdate = true; if (this.shadowTex) this.shadowTex.needsUpdate = true; }
  dispose() {
    for (const t of this.textures.values()) t.dispose();
    this.atlas?.texture.dispose();
    this.enemyAtlas?.texture.dispose();
    this.shadowTex?.dispose();
    this.textures.clear();
  }
}

function radialShadow(px) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  gr.addColorStop(0, 'rgba(8,4,2,0.75)');
  gr.addColorStop(0.6, 'rgba(8,4,2,0.35)');
  gr.addColorStop(1, 'rgba(8,4,2,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, px, px);
  return c;
}
