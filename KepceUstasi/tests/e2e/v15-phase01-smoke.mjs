// V1.5 Phase 01 browser smoke on the TEST build (npm run build:test), TR + EN, 360x640.
// Fresh install: 30/30 energy, free L1 attempt (no energy spent, start confirmed), upgrade screen buys through the real
// button, energy capacity follows the rank, compact HP HUD with high Health, abandon pays 0, migration of a V1.4.9 save
// sample (gift once, reload no second gift). No ads are shown (browser has no ad plugin).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v15');
mkdirSync(OUT, { recursive: true });
const FX = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/v149_save_sample.json'), 'utf8'));
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4195', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };

const clickLabel = (p, label) => p.evaluate((label) => {
  const find = (o) => {
    if (o.label?.text === label && o.input?.enabled !== false) return o;
    for (const ch of o.list || []) { const f = find(ch); if (f) return f; }
    return null;
  };
  const btn = find(window.__KEPCE__.menu.overlay);
  if (!btn) return false;
  btn.emit('pointerdown', {}, 0, 0, {});
  btn.emit('pointerup', {}, 0, 0, {});
  return true;
}, label);

for (const lang of ['tr', 'en']) {
  const p = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const shot = (n) => p.screenshot({ path: join(OUT, `${lang}-${n}.png`) });
  await p.goto('http://localhost:4195/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await p.evaluate(() => { const { app } = window.__KEPCE__; app.save.settings.langChosen = true; app.save.tutorialDone = true; app.persist(); window.__KEPCE__.menu.scene.restart(); });
  await p.waitForTimeout(800);
  const fresh = await p.evaluate(() => { const s = window.__KEPCE__.app.save; return [s.energy.value, s.energy.cap, s.tips, s.v15.newInstall, s.v15.gift]; });
  report(JSON.stringify(fresh) === JSON.stringify([30, 30, 0, true, null]), `[${lang}] fresh install: 30/30 energy, no gift ${JSON.stringify(fresh)}`);
  await p.evaluate(() => window.__KEPCE__.menu.openLevels(1));
  await p.waitForTimeout(400);
  await shot('levels-free');
  // free first attempt of L1: no energy spent, start confirmed by the battle scene
  await p.evaluate(() => { window.__KEPCE__.menu.closeOverlay(); window.__KEPCE__.menu.playLevel(1); });
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller, null, { timeout: 20000 });
  await p.waitForTimeout(800);
  const st = await p.evaluate(() => { const e = window.__KEPCE__.app.save.energy; return [e.value, e.freeUsed, e.pendingStart]; });
  report(st[0] === 30 && st[1].includes(1) && st[2] === null, `[${lang}] L1 first attempt free and confirmed ${JSON.stringify(st)}`);
  // abandon: no tips for this battle
  const tipsBefore = await p.evaluate(() => window.__KEPCE__.app.save.tips);
  await p.evaluate(() => window.__KEPCE__.scene.abandon());
  await p.waitForTimeout(2800);
  await shot('abandon-result');
  const tipsAfter = await p.evaluate(() => window.__KEPCE__.app.save.tips);
  report(tipsAfter === tipsBefore, `[${lang}] abandon pays 0 tips (${tipsBefore} -> ${tipsAfter})`);
  await p.evaluate(() => window.__KEPCE__.scene.scene.start('Menu'));
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Menu'));
  await p.waitForTimeout(600);
  // upgrade screen: buy Damage through the real button; rank -> capacity 35 at total 10
  await p.evaluate(() => { const { app } = window.__KEPCE__; app.save.tips = 2000; app.save.mainUpgrades.health = 9; app.persist(); window.__KEPCE__.menu.refreshTips?.(); window.__KEPCE__.menu.openUpgrades('main'); });
  await p.waitForTimeout(500);
  await shot('upgrade-main-before');
  const bought = await clickLabel(p, '51');
  await p.waitForTimeout(400);
  await shot('upgrade-main-after');
  const after = await p.evaluate(() => { const s = window.__KEPCE__.app.save; return [s.mainUpgrades.damage, s.tips, s.energy.cap]; });
  report(bought && JSON.stringify(after) === JSON.stringify([1, 1949, 35]), `[${lang}] buy Damage Lv1 for 51 via button; rank cap 35 ${JSON.stringify(after)}`);
  await p.evaluate(() => window.__KEPCE__.menu.openUpgrades('spec'));
  await p.waitForTimeout(400);
  await shot('upgrade-spec');
  // compact HP HUD with a high Health level
  await p.evaluate(() => { const { app } = window.__KEPCE__; app.save.mainUpgrades.health = 60; app.persist(); window.__KEPCE__.controller = null; window.__KEPCE__.menu.closeOverlay(); window.__KEPCE__.menu.playLevel(1); });
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.run, null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  await shot('battle-hp-compact');
  const hp = await p.evaluate(() => window.__KEPCE__.controller.run.chef.maxHp);
  const en2 = await p.evaluate(() => window.__KEPCE__.app.save.energy.value);
  report(hp === 25, `[${lang}] Health 60 -> max HP 5 + 20 = ${hp}`);
  report(en2 === 25, `[${lang}] second L1 start (free used) costs 5; cap rise adds no energy: 30 -> ${en2}`);
  await p.evaluate(() => window.__KEPCE__.scene.scene.start('Menu'));
  await p.waitForTimeout(800);
  report(errs.length === 0, `[${lang}] no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await p.close();
}

// migration of the V1.4.9 save sample in the real game (build:test uses the production save key)
{
  const p = await b.newPage({ viewport: { width: 360, height: 640 }, locale: 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript((env) => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('kepceUstasi.save.v1', env); sessionStorage.setItem('seeded', '1'); } }, FX.envelope);
  await p.goto('http://localhost:4195/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await p.waitForTimeout(600);
  const a = await p.evaluate(() => { const s = window.__KEPCE__.app.save; return { tips: s.tips, gift: s.v15.gift, energy: s.energy.value, pre: !!localStorage.getItem('kepceUstasi.save.v1.preV15') }; });
  await p.screenshot({ path: join(OUT, 'migrated-menu.png') });
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await p.waitForTimeout(600);
  const c = await p.evaluate(() => window.__KEPCE__.app.save.tips);
  report(a.gift?.tips === 400 && a.tips === 378 + 400 && a.energy === 63 && a.pre && c === a.tips && errs.length === 0, `V1.4.9 sample migrated in game: gift once, backup kept, reload same ${JSON.stringify(a)} reload tips ${c}`);
  await p.close();
}
await b.close();
srv.kill();
process.exit(fails ? 1 : 0);
