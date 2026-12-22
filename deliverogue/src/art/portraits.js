/* Portraits: tight crops of the real in-game rigs, so books, menus and HUD always show the same characters. */
import { Pix, cache, canvas, uiCache } from "./engine.js";
import { enemyFrame, enemyMini } from "./enemies/index.js";
import { bossFrame, BOSSES } from "./bosses/index.js";
import { bossPose } from "./bosses/rig.js";
import { courierFrame } from "./courier.js";
const wrap = (cv) => ({ img: cv, w: cv.width, h: cv.height, ax: cv.width >> 1, ay: cv.height, glows: [] });
/** Whole creature, anchored bottom centre. ph selects the boss phase. */
export const creature = (sh, ph = 0) => (BOSSES[sh] ? bossFrame(sh, ph, "idle", 0) : enemyFrame(sh, "idle", 0, 1));
/* [face x, face y, scale] in rig units, measured from the ground anchor. Bosses are re-sculpted small, never scaled. */
const FACE = { LD: [17, -100, 0.5], BMT: [1, -76, 0.36], AOR: [0, -110, 0.46], DTT: [0, -96, 0.4], GQN: [0, -116, 0.52], SDV: [0, -48, 0.36], GHH: [2, -126, 0.4], LFF: [1, -118, 0.4], KGI: [2, -124, 0.4], TOV: [0, -136, 0.42] };
/** Square head-and-shoulders crop of n art pixels. */
export const headshot = (sh, n = 28, ph = 0) => uiCache.get(`hs:${sh}:${n}:${ph}`, () => {
  const b = BOSSES[sh], c = canvas(n, n), g = c.getContext("2d");
  if (b) { const [fx, fy, k] = FACE[sh] || [0, -b.h * 0.6, 0.42], z = k * n / 30, p = new Pix(Math.ceil(b.w * z) + 8, Math.ceil(b.h * z) + 8, Math.round(b.w * z / 2) + 4, Math.ceil((b.h - 8) * z) + 4); p.sc(z); b.draw(p, bossPose("idle", 0, ph, "", "")); const s = p.sprite(); g.drawImage(s.img, Math.round(n / 2 - s.ax - fx * z), Math.round(n / 2 - s.ay - fy * z)); return wrap(c); }
  const s = creature(sh), big = s.w > n * 1.5 || s.h > n * 1.7; let q = s; if (big) q = enemyMini(sh, 0.6); g.drawImage(q.img, Math.round(n / 2 - q.ax), Math.round(Math.max(1, n - q.h) > 1 ? n - q.h - 1 : 1)); return wrap(c);
});
/** Courier on the scooter, three-quarter side view for menus and the garage. */
export const riderShot = (skin, dir = 3, st = "idle", f = 0, pkg = 0) => courierFrame(skin, dir, st, f, 0, pkg);
void cache;
