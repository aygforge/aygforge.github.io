// V1.5 Phase 02 browser smoke on the TEST build (npm run build:test), TR + EN, 360x640 and 412x915.
// Battle tab (restaurant, flags, recommended power), episode celebration once, chapter reward + milestone claimed
// through the real buttons (once), rank capacity, energy / events / ranks screens, battle start from a flag and the
// return to the battle tab. No ads are shown (browser has no ad plugin).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v15p02');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4196', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };

// presses a real button (pointerdown + pointerup) found by its label in the overlay or the battle tab
const press = (p, label, where = 'overlay') => p.evaluate(([label, where]) => {
  const m = window.__KEPCE__.menu;
  const find = (o) => {
    if (!o) return null;
    if (o.label?.text === label && o.input?.enabled !== false) return o;
    for (const ch of o.list || []) { const f = find(ch); if (f) return f; }
    return null;
  };
  const btn = find(where === 'home' ? m.homeC : m.overlay);
  if (!btn) return false;
  btn.emit('pointerdown', {}, 0, 0, {});
  btn.emit('pointerup', {}, 0, 0, {});
  return true;
}, [label, where]);

for (const [lang, vw, vh] of [['tr', 360, 640], ['en', 360, 640], ['tr', 412, 915]]) {
  const tag = `${lang}-${vw}x${vh}`;
  const T = (tr, en) => (lang === 'en' ? en : tr);
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const shot = (n) => p.screenshot({ path: join(OUT, `${tag}-${n}.png`) });
  const restartMenu = async () => {
    await p.evaluate(() => window.__KEPCE__.menu.scene.restart());
    await p.waitForTimeout(700);
  };
  await p.goto('http://localhost:4196/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await p.evaluate(() => { const { app } = window.__KEPCE__; app.save.settings.languageChosen = true; app.save.tutorialDone = true; app.persist(); });
  await restartMenu();
  await shot('01-home-fresh');
  const fresh = await p.evaluate(() => { const m = window.__KEPCE__.menu; return [m.selLevel, m.viewEp, !!m.homeC, window.__KEPCE__.app.save.p02.newInstall]; });
  report(JSON.stringify(fresh) === '[1,1,true,true]', `[${tag}] fresh: battle tab on Episode 1 / Chapter 1 ${JSON.stringify(fresh)}`);

  // progress: L1–L12 cleared, total 10 main levels (rank Apprentice), episode 1 not celebrated yet
  await p.evaluate(() => {
    const { app } = window.__KEPCE__;
    const s = app.save;
    for (let l = 1; l <= 12; l++) s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    s.stageProgress.highestUnlocked = 13;
    s.mainUpgrades.damage = 6;
    s.mainUpgrades.health = 4;
    s.tips = 5000;
    s.p02.celebrated = [];
    app.ui = null;
    app.persist();
  });
  await restartMenu();
  await shot('02-celebration');
  const cel = await p.evaluate(() => [!!window.__KEPCE__.menu.overlay, window.__KEPCE__.app.save.p02.celebrated]);
  report(cel[0] && JSON.stringify(cel[1]) === '[1]', `[${tag}] episode 1 completion shown once and recorded ${JSON.stringify(cel)}`);
  report(await press(p, T('DEVAM', 'CONTINUE')), `[${tag}] celebration CONTINUE`);
  await p.waitForTimeout(500);
  await shot('03-home-ep2');
  const ep2 = await p.evaluate(() => { const m = window.__KEPCE__.menu; return [m.viewEp, m.selLevel, !!m.overlay, window.__KEPCE__.app.save.energy.cap]; });
  report(JSON.stringify(ep2) === '[2,13,false,35]', `[${tag}] next episode shown, chapter 13 selected, rank capacity 35 ${JSON.stringify(ep2)}`);
  await restartMenu();
  report(await p.evaluate(() => !window.__KEPCE__.menu.overlay), `[${tag}] no second celebration after a restart`);

  // chapter rewards (episode 1: L1/L3/L5/L8/L10 ready, L11 ready in episode 2)
  await p.evaluate(() => window.__KEPCE__.menu.openChapterRewards(1));
  await p.waitForTimeout(400);
  await shot('04-chapter-rewards');
  const t0 = await p.evaluate(() => window.__KEPCE__.app.save.tips);
  await press(p, T('AL', 'CLAIM'));
  await p.waitForTimeout(300);
  await press(p, T('AL', 'CLAIM'));
  await p.waitForTimeout(300);
  await shot('05-chapter-rewards-claimed');
  const cr = await p.evaluate(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p02.chapterRewards, s.energy.value]; });
  report(JSON.stringify(cr[1]) === '["chapter_L1","chapter_L3"]' && cr[0] === t0 + 60 + 105, `[${tag}] two chapter rewards claimed once each via the button ${JSON.stringify(cr)}`);

  // ranks + milestones
  await p.evaluate(() => window.__KEPCE__.menu.openRanks());
  await p.waitForTimeout(400);
  await shot('06-ranks');
  await press(p, T('AL', 'CLAIM'));
  await p.waitForTimeout(300);
  const ms = await p.evaluate(() => window.__KEPCE__.app.save.mainUpgrades.milestonesClaimed);
  report(JSON.stringify(ms) === '["main_5"]', `[${tag}] milestone 5 claimed via the button ${JSON.stringify(ms)}`);
  await shot('07-ranks-claimed');

  // energy + events tabs
  await p.evaluate(() => window.__KEPCE__.menu.openEnergy());
  await p.waitForTimeout(300);
  await shot('08-energy');
  await p.evaluate(() => window.__KEPCE__.menu.openEventsTab());
  await p.waitForTimeout(300);
  await shot('09-events');
  await p.evaluate(() => window.__KEPCE__.menu.openUpgrades('main'));
  await p.waitForTimeout(300);
  await shot('10-upgrades');
  await p.evaluate(() => window.__KEPCE__.menu.closeOverlay());

  // battle from a flag: Episode 1 / Chapter 3 (replay), back to the battle tab
  await p.evaluate(() => { const m = window.__KEPCE__.menu; m.viewEpisode(1, 3); });
  await p.waitForTimeout(300);
  await shot('11-home-ep1-ch3');
  await p.evaluate(() => (window.__KEPCE__.controller = null));
  report(await press(p, T('SAVAŞ!', 'BATTLE!'), 'home'), `[${tag}] BATTLE button on the battle tab`);
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.run, null, { timeout: 20000 });
  const ch = await p.evaluate(() => window.__KEPCE__.controller.run.chapterId);
  report(ch === 'L3', `[${tag}] battle started on the selected chapter (${ch})`);
  await p.waitForTimeout(800);
  await p.evaluate(() => window.__KEPCE__.scene.abandon());
  await p.waitForTimeout(2500);
  await p.evaluate(() => window.__KEPCE__.scene.scene.start('Menu'));
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Menu') && window.__KEPCE__.menu?.homeC);
  await p.waitForTimeout(600);
  const back = await p.evaluate(() => [window.__KEPCE__.menu.viewEp, window.__KEPCE__.menu.selLevel]);
  report(JSON.stringify(back) === '[1,3]', `[${tag}] back from the battle: battle tab, same episode/chapter ${JSON.stringify(back)}`);
  await shot('12-home-after-battle');
  report(errs.length === 0, `[${tag}] no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await p.close();
}
await b.close();
srv.kill();
process.exit(fails ? 1 : 0);
