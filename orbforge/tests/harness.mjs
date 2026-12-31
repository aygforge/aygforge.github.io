// Tiny test runner: each file registers cases, runs them, prints one JSON line per case for tests/run.mjs.
const cases = [];
export const test = (id, name, fn) => cases.push({ id, name, fn });
export class Fail extends Error {}
export const ok = (v, m) => { if (!v) throw new Fail(m || 'expected a true value'); };
export const eq = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Fail(`${m || 'values differ'}: got ${x} expected ${y}`); };
export const near = (a, b, d, m) => { if (!(Math.abs(a - b) <= d)) throw new Fail(`${m || 'not close'}: ${a} vs ${b}`); };
export async function run() {
  for (const c of cases) { const t = performance.now(); let r = { id: c.id, name: c.name, ok: true }; try { const info = await c.fn(); if (info !== undefined) r.info = info; } catch (e) { r.ok = false; r.err = e instanceof Fail ? e.message : String(e.stack || e).split('\n').slice(0, 4).join(' | '); } r.ms = Math.round(performance.now() - t); console.log('@@' + JSON.stringify(r)); }
}
