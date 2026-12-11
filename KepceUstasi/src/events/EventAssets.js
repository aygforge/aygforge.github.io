// Event Asset Registry — manifest-driven loading. Every event image/sound is a separate file listed in the event's
// manifest (public/assets/events/<eventId>/<eventId>_assets.json). Nothing is embedded in JS. Replacing a PNG at its
// path (or pointing `path` elsewhere in the manifest) swaps the asset; on-screen size always comes from `renderSize`,
// so a higher-resolution final sprite never changes physics or hitboxes.
import { EVENT_CONFIGS } from './EventManager.js';

export const MANIFESTS = {}; // eventId -> manifest
const BY_ID = new Map();
const AUDIO = new Map();

export function queueEventManifests(scene) {
  // manifest paths are relative to the web root ("assets/events/..."), independent of the loader's base path
  const prev = scene.load.path;
  scene.load.setPath('');
  for (const cfg of EVENT_CONFIGS) scene.load.json(`manifest_${cfg.eventId}`, cfg.assetManifest);
  // V1.4.x base cosmetics (shop / wardrobe / signature shots) use the same manifest loader
  scene.load.json('manifest_base_cosmetics', 'assets/cosmetics/base/manifest.json');
  scene.load.setPath(prev);
  scene.load.on('filecomplete', (key, type, data) => {
    if (type !== 'json' || !key.startsWith('manifest_')) return;
    registerManifest(data);
    const keep = scene.load.path;
    scene.load.setPath('');
    for (const a of data.assets) {
      if (a.frames > 1) scene.load.spritesheet(a.id, a.path, { frameWidth: a.frameWidth, frameHeight: a.frameHeight });
      else scene.load.image(a.id, a.path);
    }
    for (const s of data.audio || []) if (s.path) scene.load.audio(s.id, s.path);
    scene.load.setPath(keep);
  });
}
export function registerManifest(m) {
  MANIFESTS[m.eventId] = m;
  for (const a of m.assets) BY_ID.set(a.id, a);
  for (const s of m.audio || []) AUDIO.set(s.id, s);
}
export const assetDef = (id) => BY_ID.get(id) || null;
export const allAssets = () => [...BY_ID.values()];
// texture key if loaded, else a fallback key
export const tex = (scene, id, fallback = null) => (id && scene.textures.exists(id) ? id : fallback);
// audio id -> loaded event sound or its fallback sound key
export function audioKey(scene, id) {
  const s = AUDIO.get(id);
  if (s?.path && scene.cache.audio.exists(id)) return id;
  return s?.fallback || null;
}
// on-screen size from the manifest (not from the PNG), times an optional extra factor
export function applyRender(img, id, factor = 1) {
  const a = BY_ID.get(id);
  if (a) img.setDisplaySize(a.renderSize.w * factor, a.renderSize.h * factor);
  return img;
}
export function ensureAnims(scene) {
  for (const a of BY_ID.values()) {
    if (a.frames > 1 && a.animation && scene.textures.exists(a.id) && !scene.anims.exists(a.animation.name)) {
      scene.anims.create({ key: a.animation.name, frames: scene.anims.generateFrameNumbers(a.id, { start: 0, end: a.frames - 1 }), frameRate: a.animation.fps || 10, repeat: a.animation.loop ? -1 : 0 });
    }
  }
}
