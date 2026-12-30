// Captures the built single-file game (never mock-ups). node scripts/screenshots.mjs   ->  release/screenshots/*.png at exact window size.
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, rmSync } from 'node:fs';
import { makeSave } from './make-save.mjs';
import { projectGate } from '../src/core/solver.js';
import { serializeSave } from '../src/core/saveSchema.js';

const root = fileURLToPath(new URL('..', import.meta.url)); const { chromium } = createRequire(`${root}/`)('playwright'); const out = `${root}/release/screenshots`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const HD = [1920, 1080]; const SD = [1280, 720]; const save = (...a) => serializeSave(makeSave(...a), 1);
const click = (sel) => (p) => p.click(sel); const wait = (ms) => (p) => p.waitForTimeout(ms); const go = click('[data-act=continue]');
const resonance = async (p) => { await p.waitForSelector('.card.reso'); await p.click('.card.reso'); await p.waitForTimeout(620); };
/** First pulse from `turn` on where the bot career really gets a resonance offered. */
const withResonance = (id, turn) => { for (let t = turn; ; t += 1) { const s = makeSave(id, t, 'select'); if ([0, 1, 2].some((g) => projectGate(s.run, g).resonance)) return serializeSave(s, 1); } };
/** The moment before FINISH, so the result screen is reached through the real button. */
const beforeFinish = (id) => save(id, makeSave(id, 0, 'result').run.turn, 'prep');
const shots = [
  ['01-menu_1920x1080_en', HD, save('C6C', 14, 'prep'), [wait(900)]],
  ['02-prep_1280x720_en', SD, save('C2C', 9, 'prep'), [go, wait(700)]],
  ['03-select_1920x1080_en', HD, save('C6C', 14, 'select'), [go, wait(700)]],
  ['04-resonance_1920x1080_en', HD, withResonance('C4B', 9), [go, resonance]],
  ['05-workshop_1280x720_en', SD, save('C5B', 8, 'prep'), [go, click('[data-act=workshop]'), wait(500)]],
  ['06-result_1920x1080_en', HD, beforeFinish('C6B'), [go, click('[data-act=finish]'), wait(1600)]],
  ['07-map_1920x1080_tr', HD, save('C5A', 0, 'result', 'tr'), [go, wait(300), click('[data-act=toMap], [data-screen=map]'), wait(900)]],
  ['08-select_1280x720_tr', SD, save('C3B', 8, 'select', 'tr'), [go, wait(700)]],
];
const browser = await chromium.launch();
await Promise.all(shots.map(async ([name, [width, height], data, steps]) => {
  const ctx = await browser.newContext({ viewport: { width, height }, offline: true }); const page = await ctx.newPage(); page.setDefaultTimeout(8000); page.on('pageerror', (e) => { console.error(name, e); process.exitCode = 1; });
  await page.goto(pathToFileURL(`${root}/release/Reactor13_Standalone.html`).href); await page.evaluate((v) => localStorage.setItem('reactor13.save', v), data); await page.reload(); await page.waitForSelector('body.ready');
  for (const s of steps) await s(page); await page.mouse.move(2, 2); await page.waitForTimeout(80); await page.screenshot({ path: `${out}/${name}.png` }); await ctx.close(); console.log(name);
})); await browser.close();
