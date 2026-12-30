// Real screenshots of the built standalone page (Chromium, device scale 2). Early scenes are played live from a new game;
// later ones load the farm exactly as the ACTIVE simulator bot left it at that moment, so coins and statistics are earned. Nothing is retouched.
import { mkdirSync } from 'node:fs'; import { join } from 'node:path';
import { loadPlaywright, open, point, ROOT, snap, sweep } from '../tests/browser/util.mjs';
import { cleanSettings, serializeSave } from '../src/core/saveSchema.js'; import { simulate } from './simulate.mjs';
const out = process.argv[2] ?? join(ROOT, '.sim/screenshots'); mkdirSync(out, { recursive: true });
const browser = await loadPlaywright().chromium.launch(), HD = { width: 1600, height: 900, deviceScaleFactor: 2 };
const shot = async (p, name) => { await p.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 90 }); console.log(name, JSON.stringify(await p.evaluate(() => { const s = qa.snapshot(); return { coins: s.walletCoins, plots: s.unlockedPlotCount, ranks: s.ranks }; }))); };
const row = (plot, r, cols) => [[plot, r * cols], [plot, r * cols + cols - 1]];
const hold = async (p, plot, a, b, name) => { const x = await point(p, plot, a), y = await point(p, plot, b); await p.mouse.move(x.x, x.y); await p.mouse.down(); await p.mouse.move(y.x, y.y, { steps: 14 }); await p.waitForTimeout(90); await shot(p, name); await p.mouse.up(); };
const run = simulate('ACTIVE', { maxSeconds: 7200 }), opened = (id) => run.log.find((l) => l.event === 'plot' && l.detail === id).seconds, end = run.log.find((l) => l.event === 'grand_harvest').seconds;
const botFarm = (seconds, language = 'en') => { const { state } = simulate('ACTIVE', { maxSeconds: seconds }); state.tutorialFlags = { harvested: true, upgraded: true }; return serializeSave({ state, settings: cleanSettings({ language }), profileId: 'screens', createdAt: 1, savedAt: 2 }); };
const scenes = [
  async () => { const p = await open(browser, HD); const q = await point(p, 0, 5); await p.mouse.move(q.x, q.y); await p.waitForTimeout(300); await shot(p, '01-early-field');
    await hold(p, 0, 0, 3, '02-first-harvest'); for (const r of [1, 2, 3]) await sweep(p, row(0, r, 4)); await p.click('#card-tool'); await p.waitForFunction(() => qa.snapshot().plots[0].cells.every((c) => c.progress === 1)); await p.waitForTimeout(3000);
    await hold(p, 0, 9, 10, '03-first-upgrade'); if ((await snap(p)).ranks.tool !== 1) throw new Error('first upgrade was not bought'); },
  async () => { const p = await open(browser, { ...HD, save: botFarm(opened('P2') + 75) }); await p.waitForTimeout(600); await hold(p, 2, 6, 13, '04-mid-expansion'); },
  async () => { const p = await open(browser, { ...HD, save: botFarm(opened('P5') + 30) }); await p.waitForTimeout(600); await hold(p, 5, 14, 22, '05-full-farm'); },
  async () => { const p = await open(browser, { ...HD, save: botFarm(end - 2) }); for (let i = 0; i < 40 && (await p.evaluate(() => qa.view())) !== 'finale'; i++) await sweep(p, [[i % 6, 8], [i % 6, 11]]); await p.waitForFunction(() => qa.view() === 'finale'); await p.waitForTimeout(700); await shot(p, '06-final'); },
  async () => { const p = await open(browser, { ...HD, save: botFarm(opened('P3') + 120) }); await p.click('[aria-label="Settings"]'); await p.waitForTimeout(400); await shot(p, '07-settings'); },
  async () => { const p = await open(browser, { ...HD, width: 1280, height: 720, save: botFarm(opened('P4') + 150, 'tr') }); await p.waitForTimeout(600); await hold(p, 4, 14, 16, '08-turkish-1280x720'); },
];
const lane = async () => { while (scenes.length) await scenes.shift()(); }; await Promise.all([lane(), lane()]); await browser.close();
