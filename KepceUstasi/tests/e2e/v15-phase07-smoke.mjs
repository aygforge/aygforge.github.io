// V1.5 Phase 07 browser smoke on the TEST build: TR/EN text overflow on every main screen at 360x640 (texts must stay
// inside the 540-wide game), battle HUD, a rough headless frame-rate sample (indicative only, not a device test).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v15p07');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4197', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };


// every visible Text object of the active scene: horizontal overflow beyond the 540-wide game, or beyond its panel
const overflow = (p) => p.evaluate(() => {
  const K = window.__KEPCE__;
  const sc = K.game.scene.isActive('Game') ? K.scene : K.menu;
  const W = sc.scale.width;
  const bad = [];
  const walk = (o) => {
    if (!o || o.visible === false || o.alpha === 0) return;
    if (o.type === 'Text' && o.text && o.text.trim()) {
      const b = o.getBounds();
      if (b.left < -2 || b.right > W + 2) bad.push(`${o.text.replace(/\n/g, ' ').slice(0, 40)} [${Math.round(b.left)}..${Math.round(b.right)}]`);
    }
    for (const ch of o.list || []) walk(ch);
  };
  sc.children.list.forEach(walk);
  return bad;
});
const SCREENS = [
  ['home', null], ['shop-cos', ['openShop', 'cosmetics']], ['shop-packs', ['openShop', 'packs', 'offers']], ['shop-growth', ['openShop', 'growth']],
  ['upgrades', ['openUpgrades']], ['equipment', ['openEquipment']], ['bag', ['openBag']], ['ranks', ['openRanks']], ['chapter-rewards', ['openChapterRewards']],
  ['energy', ['openEnergy']], ['tipjar', ['openTipJar']], ['gift', ['openDailyGift']], ['quests', ['openQuests', 'daily']], ['quests-w', ['openQuests', 'weekly']],
  ['achievements', ['openQuests', 'ach']], ['modes', ['openModes']], ['challenges', ['openChallenges', 6]], ['stars', ['openStarRewards']], ['dungeons', ['openDungeons5']],
  ['bosskitchen', ['openBossKitchen']], ['tower', ['openTower']], ['settings', ['openSettings']], ['events', ['openEventsTab']], ['wardrobe', ['openWardrobe']],
  ['recipebook', ['openRecipeBook']], ['levels', ['openLevels']],
];
for (const [lang, vw, vh] of [['tr', 360, 640], ['en', 360, 640]]) {
  const tag = `${lang}-${vw}x${vh}`;
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const S = (fn, arg) => p.evaluate(fn, arg);
  await p.goto('http://localhost:4197/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await S(() => {
    const { app } = window.__KEPCE__;
    app.save.settings.languageChosen = true; app.save.tutorialDone = true;
    for (let l = 1; l <= 64; l++) app.save.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    app.save.stageProgress.highestUnlocked = 65;
    app.save.tips = 1234567; app.save.currencyParts = 9876; app.save.bossSeals = 42;
    app.save.mainUpgrades.damage = 120; app.save.mainUpgrades.health = 110; app.save.mainUpgrades.armor = 100;
    app.persist();
  });
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  await p.waitForTimeout(500);
  const all = [];
  for (const [name, call] of SCREENS) {
    const ok = await S((call) => {
      const m = window.__KEPCE__.menu;
      m.closeOverlay?.();
      if (!call) { m.rebuildHome?.(); return true; }
      const [fn, ...args] = call;
      if (typeof m[fn] !== 'function') return false;
      m[fn](...args);
      return true;
    }, call);
    if (!ok) { report(false, `[${tag}] ${name}: opener missing`); continue; }
    await p.waitForTimeout(350);
    const bad = await overflow(p);
    if (bad.length) all.push(`${name}: ${bad.slice(0, 3).join(' | ')}`);
    if (['home', 'shop-packs', 'upgrades', 'challenges', 'achievements'].includes(name)) await p.screenshot({ path: join(OUT, `${tag}-${name}.png`) });
  }
  report(all.length === 0, `[${tag}] ${SCREENS.length} screens, no text outside the screen${all.length ? ': ' + all.join(' || ') : ''}`);

  // battle HUD + a rough frame-rate sample (headless software rendering: indicative only, not a device measurement)
  await S(() => { window.__KEPCE__.menu.closeOverlay?.(); window.__KEPCE__.menu.scene.start('Game', { chapterId: 'L64', runId: 'p07-perf' }); });
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.phase === 'SWING_WAIT', null, { timeout: 20000 });
  await p.waitForTimeout(800);
  const hud = await overflow(p);
  report(hud.length === 0, `[${tag}] battle HUD inside the screen${hud.length ? ': ' + hud.join(' | ') : ''}`);
  const fps = await S(() => new Promise((res) => {
    const g = window.__KEPCE__.game;
    let frames = 0;
    const t0 = performance.now();
    const on = () => frames++;
    g.events.on('poststep', on);
    setTimeout(() => { g.events.off('poststep', on); res(Math.round((frames * 1000) / (performance.now() - t0))); }, 4000);
  }));
  console.log(`INFO [${tag}] headless battle frame rate ~${fps} fps (software rendering, indicative only)`);
  await p.screenshot({ path: join(OUT, `${tag}-battle.png`) });
  report(errs.length === 0, `[${tag}] no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
