/* EnemyArt / EliteArt registry: one drawing rig per creature, every frame drawn from its pose and cached lazily. */
import { Pix, cache } from "../engine.js";
import { ANIM, pose, deathPost } from "../anim.js";
import { DEFS } from "./rig.js";
import "./cof.js";
import "./brg.js";
import "./sus.js";
import "./don.js";
import "./des.js";
import "./piz.js";
import "./veg.js";
import "./fsh.js";
import "./kum.js";
import "./tac.js";
export { DEFS };
export function enemyFrame(short, state = "idle", f = 0, flip = 1, extra = 0) {
  const d = DEFS[short]; if (!d) return null;
  const n = (ANIM[state] || ANIM.idle)[0]; f = Math.max(0, Math.min(n - 1, f | 0));
  return cache.get(`e:${short}:${state}:${f}:${flip}:${extra}`, () => {
    const p = new Pix(d.w, d.h, d.w >> 1, d.h - 4); if (flip < 0) p.sc(-1, 1);
    const P = pose(state, f, d); P.x = extra; d.draw(p, P);
    return p.sprite(state === "death" ? deathPost(d.die, P.u) : null);
  });
}
/** Whole creature re-sculpted at another size (portraits). */
export const enemyMini = (short, k) => cache.get(`em:${short}:${k}`, () => { const d = DEFS[short], p = new Pix(Math.ceil(d.w * k) + 6, Math.ceil(d.h * k) + 6, Math.round(d.w * k / 2) + 3, Math.ceil((d.h - 4) * k) + 3); p.sc(k); const P = pose("idle", 0, d); P.x = 0; d.draw(p, P); return p.sprite(); });
