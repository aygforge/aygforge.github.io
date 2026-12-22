/* Visual effect list. Effects are renderer-only: they read the game state but never write to it. */
import { R, bl, blA, blL, light } from "./core.js";
export const FX = []; const CAP = () => (R.low ? 48 : 150);
/** add({x,y,dur,draw(c,u,e)|sprite(f,e), n frames, z: sort depth | null = air layer, d: delay, keep: never evicted}) */
export function add(e) { if (FX.length >= CAP()) { const i = FX.findIndex((o) => !o.keep); FX.splice(i < 0 ? 0 : i, 1); } e.t = -(e.d || 0); FX.push(e); return e; }
export const clearFx = () => { FX.length = 0; };
export function tickFx(dt) { for (let i = FX.length - 1; i >= 0; i--) { const e = FX[i]; e.t += dt; if (e.t < 0) continue; if (e.vx) e.x += e.vx * dt; if (e.vy) { e.y += e.vy * dt; if (e.g) e.vy += e.g * dt; } if (e.t >= e.dur) FX.splice(i, 1); } }
export function drawFx(e) { if (e.t < 0) return; const u = Math.min(0.999, e.t / e.dur), a = e.a ?? 1; if (e.draw) return e.draw(R.c, u, e); const s = e.sprite(Math.floor(u * e.n), e); if (!s) return; a < 1 ? blA(s, e.x, e.y, a) : blL(s, e.x, e.y); }
/** collect depth-sorted effects into a draw list and leave air effects for later */
export function sortFx(list) { for (const e of FX) if (e.z != null && e.t >= 0) list.push({ y: e.z, fx: e }); }
export function airFx() { for (const e of FX) if (e.z == null) drawFx(e); }
export { bl, blA, blL, light };
