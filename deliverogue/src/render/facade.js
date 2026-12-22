/* Art facade used by game logic and DOM templates. Everything is drawn by code in src/art. */
import * as A from "../art/index.js";
import { chunkNow } from "./map.js";
import { SKILLS } from "../data/skills.js";
import { ENEMIES } from "../data/enemies.js";
export { TT } from "../art/env/index.js";
const rarOf = (id) => { const s = SKILLS[id]; return s ? [s.cat || "evo", s.rarity || "V"] : ["evo", "V"]; };
let seq = 0; const ids = new WeakMap(), idOf = (s) => { let i = ids.get(s); if (!i) ids.set(s, (i = "s" + ++seq)); return i; };
export const Art = {
  /** data URL of a sprite, integer upscaled so the browser never has to blur it */
  url: (s, scale = 2) => (s ? A.spriteURL(s, scale, idOf(s) + ":" + scale) : ""),
  courierPortrait: (skin) => A.courierPortrait(skin),
  courier: (skin, dir = 3) => A.riderShot(skin, dir),
  portrait: (short) => A.headshot(short, 30),
  creature: (short, ph = 0) => A.creature(short, ph),
  portraitImg: (short, cls = "") => `<img class="px ${cls}" alt="" src="${Art.url(A.headshot(short, 30))}">`,
  /** <img> at the sprite's native size (k: whole-number enlargement in logical pixels) */
  img: (s, cls = "", k = 1) => `<img class="px ${cls}" alt="" draggable="false" width="${s.w * k}" height="${s.h * k}" src="${Art.url(s)}">`,
  skillIcon: (id, size = 32) => A.skillIcon(id, ...rarOf(id), size),
  garageIcon: (id, size = 36) => A.garageIcon(id, size),
  pkgIcon: (id, size = 32, dmg = 0) => A.pkgIcon(id, dmg, size),
  emblem: (ep, s = 1) => A.emblem(ep, s),
  renderChunk: (world, r0, r1) => chunkNow(world, r0, r1),
};
/** Kept for the debug bridge: lists every procedural creature and renders any frame of it. */
export const EnemySprites = { list: () => Object.values(ENEMIES).map((e) => e.short), frame: (sh, st = "idle", f = 0, flip = 1) => A.enemyFrame(sh, st, f, flip), boss: (sh, ph, st, f, atk = "", type = "") => A.bossFrame(sh, ph, st, f, atk, type, 1) };
