/* Portraits: tight crops of the real in-game rigs, so books, menus and HUD always show the same characters. */
import { cache, canvas, uiCache } from "./engine.js";
import { enemyFrame } from "./enemies/index.js";
import { bossFrame, BOSSES } from "./bosses/index.js";
import { courierFrame } from "./courier.js";
const wrap = (cv) => ({ img: cv, w: cv.width, h: cv.height, ax: cv.width >> 1, ay: cv.height, glows: [] });
/** Whole creature, anchored bottom centre. ph selects the boss phase. */
export const creature = (sh, ph = 0) => (BOSSES[sh] ? bossFrame(sh, ph, "idle", 0) : enemyFrame(sh, "idle", 0, 1));
/** Square head-and-shoulders crop of n art pixels. */
export const headshot = (sh, n = 28, ph = 0) => uiCache.get(`hs:${sh}:${n}:${ph}`, () => { const s = creature(sh, ph), c = canvas(n, n), g = c.getContext("2d"), k = BOSSES[sh] ? 0.5 : s.w > n * 1.5 || s.h > n * 1.7 ? 0.5 : 1; g.imageSmoothingEnabled = k !== 1; if (k === 1) g.drawImage(s.img, Math.round(n / 2 - s.ax), Math.round(Math.max(1, n - s.h) > 1 ? n - s.h - 1 : 1)); else { const w = Math.round(s.w * k), h = Math.round(s.h * k); g.drawImage(s.img, Math.round(n / 2 - s.ax * k), h < n ? n - h : 1, w, h); } return wrap(c); });
/** Courier on the scooter, three-quarter side view for menus and the garage. */
export const riderShot = (skin, dir = 3, st = "idle", f = 0, pkg = 0) => courierFrame(skin, dir, st, f, 0, pkg);
void cache;
