// Measures real frame pacing of the built page on THIS machine for a few seconds. The report says which renderer drew it.
import { loadPlaywright, open, point, saveAt } from './util.mjs';
const SEC = Number(process.argv[2] ?? 12), browser = await loadPlaywright().chromium.launch(), rows = [];
for (const [name, size, save] of [['new game', [1280, 720], null], ['full farm, sweeping', [1280, 720], 1], ['full farm, sweeping', [1920, 1080], 1]]) {
  const p = await open(browser, { width: size[0], height: size[1], save: save && saveAt({ plots: 6, tool: 6, soil: 9, helper: 8, market: 5 }, { wallet: 1, lifetime: 9e6, final: true }) }), plot = save ? 5 : 0, pts = [];
  for (const id of save ? [14, 17, 26, 23] : [4, 7, 11, 8]) pts.push(await point(p, plot, id)); await p.mouse.move(pts[0].x, pts[0].y); await p.mouse.down();
  await p.evaluate(() => { window.ft = []; let last = performance.now(); (function f() { requestAnimationFrame((t) => { ft.push(t - last); last = t; f(); }); })(); });
  const end = Date.now() + SEC * 1000; for (let i = 1; Date.now() < end; i++) await p.mouse.move(pts[i % 4].x, pts[i % 4].y, { steps: 12 }); await p.mouse.up();
  const ft = (await p.evaluate(() => ft.slice(5))).sort((a, b) => a - b), at = (q) => +ft[Math.floor(ft.length * q)].toFixed(1); rows.push({ scene: name, size: size.join('x'), fps: +(1000 / (ft.reduce((a, b) => a + b) / ft.length)).toFixed(1), medianMs: at(0.5), p95Ms: at(0.95), p99Ms: at(0.99) });
  rows.at(-1).gpu = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'), e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL).slice(0, 60) : 'no GPU'; }); await p.context().close();
}
await browser.close(); console.table(rows);
