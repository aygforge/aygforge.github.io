/* Boss frame factory: phase, state, attack and frame -> cached sprite. */
import { Pix, cache } from "../engine.js";
import { BOSSES, BOSS_ANIM, bossPose, defeatPost, LOOPING } from "./rig.js";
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
export { BOSSES, BOSS_ANIM, LOOPING };
export function bossFrame(short, ph = 0, state = "idle", f = 0, atk = "", type = "", flip = 1) {
  const d = BOSSES[short]; if (!d) return null; if (state === "shift" && !ph) state = "idle"; /* phase 1 has nothing to shift from */
  const n = (BOSS_ANIM[state] || BOSS_ANIM.idle)[0]; f = Math.max(0, Math.min(n - 1, f | 0));
  return cache.get(`b:${short}:${ph}:${state}:${atk}:${f}:${flip}`, () => {
    const p = new Pix(d.w, d.h, d.w >> 1, d.h - 8); if (flip < 0) p.sc(-1, 1);
    const P = bossPose(state, f, ph, atk, type); d.draw(p, P);
    return p.sprite(state === "defeat" ? defeatPost(d.die, P.u) : null);
  });
}
