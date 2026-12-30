// Which drawing path to use, and a guard against start-up crash loops.
const KEY = 'tfbf.boot', nav = globalThis.navigator ?? {};
export const isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent ?? '') || (/Mac/.test(nav.platform ?? '') && nav.maxTouchPoints > 1);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const write = (v) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* storage blocked: no guard, same game */ } };

/** A start that never reached "settled" and never closed normally ended in a crash. */
const last = read();
export const crashes = Number.isInteger(last?.n) ? last.n : 0;
export const crashStep = crashes ? String(last.step).slice(0, 20) : '';
/** Light drawing: one small CPU-drawn picture per frame, nothing vector-drawn on the graphics chip. */
export const light = isPhone || crashes > 0;
export const maxDensity = crashes > 0 ? 1 : isPhone ? 1.5 : 2;

let done = false;
export function step(name) { if (!done) write({ n: crashes + 1, step: name }); }
export function settled() { done = true; write(null); }
// A normal close or a switch to another app is not a crash.
globalThis.addEventListener?.('pagehide', () => { if (!done) write(crashes ? { n: crashes, step: crashStep } : null); });

/** 2D context. Artwork is baked on the CPU: thousands of small paths can bring down a phone's graphics driver. */
export const cpuContext = (canvas, options) => canvas.getContext('2d', { ...options, willReadFrequently: true });
export const screenContext = (canvas, options) => (light ? cpuContext(canvas, options) : canvas.getContext('2d', options));
