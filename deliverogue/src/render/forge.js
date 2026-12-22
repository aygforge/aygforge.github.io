/*
 * SpriteForge: draws upcoming animation frames ahead of time. A background worker runs the very same art code (the
 * game bundle itself, started headless) and returns raw pixels; without worker support frames are baked on the main
 * thread inside a small per-frame time budget. Rendering never waits: until a frame is ready the previous one stays up.
 */
import { cache, Sprite, enemyFrame, bossFrame, courierFrame, ANIM, BOSS_ANIM } from "../art/index.js";
import { R } from "./core.js";
const KEY = { e: (a) => `e:${a[0]}:${a[1]}:${a[2]}:${a[3]}:${a[4] || 0}`, b: (a) => `b:${a[0]}:${a[1]}:${a[2]}:${a[4] || ""}:${a[3]}:${a[6] || 1}`, c: (a) => `c:${a[0]}:${a[1]}:${a[2]}:${a[3]}:${a[4]}:${a[5]}` };
const GEN = { e: (a) => enemyFrame(...a), b: (a) => bossFrame(...a), c: (a) => courierFrame(...a) };
export const isWorker = typeof document === "undefined" && typeof self !== "undefined" && typeof postMessage === "function";
/** Worker side: answer with transferable pixels. */
export function serve() { self.onmessage = (ev) => { for (const [kind, args] of ev.data) { let s = null; try { s = GEN[kind](args); } catch (e) { s = null; } if (s && s.raw) { const b = s.raw.buffer.slice(0); self.postMessage({ k: KEY[kind](args), b, w: s.w, h: s.h, ax: s.ax, ay: s.ay, g: s.glows }, [b]); } else self.postMessage({ k: KEY[kind](args), b: null }); cache.trim(2e6); } }; }
let worker = null, tried = false, src = null; const pend = new Map(), Q = [];
export const setWorkerSource = (s) => { src = s; };
function boot() {
  if (tried) return; tried = true; if (!src || typeof Worker === "undefined" || typeof Blob === "undefined") return;
  try { const u = URL.createObjectURL(new Blob([src], { type: "text/javascript" })); worker = new Worker(u); worker.onmessage = (ev) => { const m = ev.data; pend.delete(m.k); if (m.b && !cache.has(m.k)) cache.put(m.k, new Sprite(new Uint32Array(m.b), m.w, m.h, m.ax, m.ay, m.g)); }; worker.onerror = (e) => { if (e.preventDefault) e.preventDefault(); worker = null; pend.clear(); }; } catch { worker = null; }
}
/** Current frame if cached, otherwise schedule it. `force` bakes it right now (first frame of an actor). */
export function get(kind, args, force) {
  const k = KEY[kind](args), s = cache.peek(k); if (s) return s; if (force) return GEN[kind](args);
  boot(); const p = pend.get(k); if (!p) { pend.set(k, performance.now()); worker ? worker.postMessage([[kind, args]]) : Q.unshift([kind, args, k]); } else if (performance.now() - p > (worker ? (kind === "b" ? 900 : 400) : 140)) { pend.delete(k); return GEN[kind](args); } return null;
}
/** Queue a batch of frames that will be needed soon. */
export function warm(list) { boot(); const send = []; for (const [kind, args] of list) { const k = KEY[kind](args); if (cache.has(k) || pend.has(k)) continue; if (worker) { pend.set(k, 1e15); send.push([kind, args]); } else Q.push([kind, args, k]); } if (worker) for (let i = 0; i < send.length; i += 6) worker.postMessage(send.slice(i, i + 6)); }
/** Main-thread fallback: spend at most `ms` on queued frames. */
export function work(ms) { if (!Q.length || worker) return; const t = performance.now(); do { const [kind, args, k] = Q.shift(); pend.delete(k); if (!cache.has(k)) GEN[kind](args); } while (Q.length && performance.now() - t < ms); }
export const pending = () => (worker ? pend.size : Q.length);
export const hasWorker = () => !!worker;
export function dropQueue() { Q.length = 0; }

/* ----- frame lists ----- */
const seq = (kind, mk, n) => Array.from({ length: n }, (_, f) => [kind, mk(f)]);
export function enemyList(sh, states = ["walk", "idle", "alert", "windup", "attack", "recover", "hit", "death"]) { const o = []; for (const st of states) for (const fl of [1, -1]) o.push(...seq("e", (f) => [sh, st, f, fl, 0], ANIM[st][0])); return o; }
export function bossList(sh, ph, attacks, full = true) { const o = [], add = (st, a = "", t = "") => o.push(...seq("b", (f) => [sh, ph, st, f, a, t, 1], BOSS_ANIM[st][0])); add("idle"); add("walk"); if (ph > 0) add("shift"); else add("intro"); for (const [a, t] of attacks) { add("warn", a, t); add("act", a, t); add("rec", a, t); } if (full) { add("hit"); add("turn"); if (ph === 2) { add("stagger"); add("defeat"); } } return o; }
export function courierList(skin, pkg) { const o = []; for (const d of [1, 3, 2, 0]) { for (const atk of [0, 2]) o.push(...seq("c", (f) => [skin, d, "ride", f, atk, pkg], 8)); o.push(...seq("c", (f) => [skin, d, "idle", f, 0, pkg], 6)); } return o; }
export function tuneCache() { cache.limit = R.low ? 7e6 : 15e6; }
