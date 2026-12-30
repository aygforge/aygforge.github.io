import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { dirname, join } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { cleanSettings, serializeSave } from '../../src/core/saveSchema.js'; import { farm } from '../unit/util.mjs';
const require = createRequire(import.meta.url);
export function loadPlaywright() { try { return require('playwright'); } catch { return require(join(execSync('npm root -g').toString().trim(), 'playwright')); } }
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PAGE = pathToFileURL(process.env.TFBF_PAGE ?? join(ROOT, 'dist/TinyFieldBigFarm_Standalone.html')).href;
/** A legal save at a chosen point of the campaign, built with the real reducer. */
export function saveAt(build, { wallet = 0, lifetime = 3e6, settings = {}, progress = () => 1, final = false } = {}) {
  const s = farm(build); s.lifetimeCoins = lifetime; s.walletCoins = wallet; s.harvestCount = 900; s.activeElapsedTicks = 20 * 60 * 22; s.tutorialFlags = { harvested: true, upgraded: true }; s.grandHarvestCompleted = final;
  s.achievements = s.achievements.filter((a) => (a !== 'grand_harvest' || final) && (a !== 'million_earned' || lifetime >= 1e6)); if (!s.achievements.includes('first_harvest')) s.achievements.push('first_harvest', 'five_hundred_crops');
  s.plots.forEach((p, i) => { if (i < s.unlockedPlotCount) p.cells.forEach((c, j) => { c.progress = progress(i, j); }); });
  return serializeSave({ state: s, settings: cleanSettings({ language: 'en', ...settings }), profileId: 'test', createdAt: 1, savedAt: 2 });
}
export async function open(browser, { save = null, width = 1280, height = 720, page = PAGE, ...ctx } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-US', ...ctx }), p = await context.newPage(); p.problems = []; p.requests = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) p.problems.push(m.text()); }); p.on('pageerror', (e) => p.problems.push(e.message)); p.on('request', (r) => { if (!/^(data|blob):/.test(r.url())) p.requests.push(r.url()); });
  // Seed from a neutral page of the same origin. (An init script would run again on reload and could overwrite the game's own save.)
  if (save) { await p.goto(new URL(page.startsWith('file:') ? pathToFileURL(join(ROOT, 'package.json')).href : './favicon.txt', page).href); await p.evaluate((x) => localStorage.setItem('tfbf.save', x), save); }
  await p.goto(`${page}#qa`); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.waitForTimeout(150); return p;
}
export const snap = (p) => p.evaluate(() => qa.snapshot());
export const point = (p, plot, id) => p.evaluate(([a, b]) => qa.point(a, b), [plot, id]);
export async function sweep(p, cells, steps = 5) { const pts = []; for (const [a, b] of cells) pts.push(await point(p, a, b)); await p.mouse.move(pts[0].x, pts[0].y); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(q.x, q.y, { steps }); await p.waitForTimeout(140); await p.mouse.up(); }
