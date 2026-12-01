// AssetRegistry: builds procedural textures/atlases from the generators in /assets per quality
// profile and hands out three.js textures by stable art ID. Gameplay code never touches this.
import * as THREE from 'three';
import { SURFACE_GENERATORS } from '../../assets/generators/textures.js';
import { buildPropAtlas } from '../../assets/generators/props.js';
import { buildHands } from '../../assets/generators/hands.js';

export class AssetRegistry {
  constructor(profile, maxAnisotropy = 1) {
    this.profile = profile;
    this.maxAniso = maxAnisotropy;
    this.textures = new Map();
    this.atlas = null;
    this.hands = null;
    this.buildMs = 0;
  }
  build() {
    const t0 = performance.now();
    for (const [id, gen] of Object.entries(SURFACE_GENERATORS)) {
      const size = id === 'tex_blocks' || id === 'tex_fabric' || id === 'tex_crate' || id === 'tex_door' ? Math.min(512, this.profile.surfaceTex) : this.profile.surfaceTex;
      const canvas = gen(size);
      this.textures.set(id, this.#tex(canvas, true));
    }
    const atlas = buildPropAtlas(this.profile.atlasTex);
    this.atlas = { texture: this.#tex(atlas.canvas, false), rects: atlas.rects };
    this.hands = buildHands(this.profile.handsTex);
    this.buildMs = performance.now() - t0;
    return this;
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
  tex(id) {
    const t = this.textures.get(id);
    if (!t) throw new Error(`Unknown texture ${id}`);
    return t;
  }
  rect(id) {
    const r = this.atlas.rects[id];
    if (!r) throw new Error(`Unknown atlas sprite ${id}`);
    return r;
  }
  has(id) { return this.textures.has(id) || (this.atlas && id in this.atlas.rects); }
  markAllDirty() { for (const t of this.textures.values()) t.needsUpdate = true; if (this.atlas) this.atlas.texture.needsUpdate = true; }
  dispose() {
    for (const t of this.textures.values()) t.dispose();
    this.atlas?.texture.dispose();
    this.textures.clear();
  }
}
