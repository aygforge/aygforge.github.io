// V1.5 Phase 04 browser smoke on the TEST build (npm run build:test), TR + EN, 360x640 and 412x915.
// Save v11, one-time lossless equipment migration notice, equipment screen (20 levels, mastery pips, 100 % enhance
// through the real button), material bag (only materials), Recipe Book (tabs + detail), in-battle card choice with a
// guaranteed evolution card, the dynamic skill tree (from the card choice and from pause), picking the evolution.
// No ads are requested in this smoke.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v15p04');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4198', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };

// finds a button (exact label, or prefix with a trailing '*') in a container; presses it when enabled
const btn = (p, label, where = 'menu', doPress = true) => p.evaluate(([label, where, doPress]) => {
  const K = window.__KEPCE__;
  const root = where === 'menu' ? K.menu.overlay : where === 'skill' ? K.scene.overlay : where === 'pause' ? K.scene.pauseOverlay : K.scene.treeOverlay;
  const find = (o) => {
    if (!o) return null;
    const prefix = label.endsWith('*');
    const want = prefix ? label.slice(0, -1) : label;
    if (typeof o.label?.text === 'string' && (prefix ? o.label.text.startsWith(want) : o.label.text === want) && o.setEnabled) return o;
    for (const ch of o.list || []) { const f = find(ch); if (f) return f; }
    return null;
  };
  const x = find(root);
  if (!x) return 'missing';
  const enabled = x.isEnabled();
  if (doPress && enabled) {
    x.emit('pointerdown', {}, 0, 0, {});
    x.emit('pointerup', {}, 0, 0, {});
  }
  return enabled ? 'enabled' : 'disabled';
}, [label, where, doPress]);

for (const [lang, vw, vh] of [['tr', 360, 640], ['en', 360, 640], ['tr', 412, 915]]) {
  const tag = `${lang}-${vw}x${vh}`;
  const T = (tr, en) => (lang === 'en' ? en : tr);
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const shot = (n) => p.screenshot({ path: join(OUT, `${tag}-${n}.png`) });
  const S = (fn, arg) => p.evaluate(fn, arg);
  await p.goto('http://localhost:4198/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await S(() => { const { app } = window.__KEPCE__; app.save.settings.languageChosen = true; app.save.tutorialDone = true; app.persist(); });
  const fresh = await S(() => [window.__KEPCE__.app.save.dataVersion, window.__KEPCE__.app.save.p04?.equipMigrated]);
  report(fresh[0] >= 11 && fresh[1] === true, `[${tag}] fresh save v11+ with p04 ${JSON.stringify(fresh)}`);

  // an "old" save: 0–30 levels, not migrated yet -> reload migrates once and shows the report once
  await S(() => {
    const { app } = window.__KEPCE__;
    const s = app.save;
    s.equipLevels = { weapon: 30, ladle: 7, apron: 0, pan: 1 };
    s.p04 = { equipMigrated: false };
    s.tips = 100;
    s.currencyParts = 10;
    for (let l = 1; l <= 12; l++) s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    s.stageProgress.highestUnlocked = 13;
    s.p02.celebrated = [];
    app.persist();
  });
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await p.waitForTimeout(900);
  await shot('01-migration-notice');
  const mig = await S(() => { const s = window.__KEPCE__.app.save; return [s.equipLevels, s.p04.reportSeen, s.tips > 100, s.currencyParts > 10]; });
  report(JSON.stringify(mig) === JSON.stringify([{ weapon: 20, ladle: 4, apron: 0, pan: 0 }, true, true, true]), `[${tag}] old 0–30 levels -> 20-level scale + refund, notice shown once ${JSON.stringify(mig)}`);

  // equipment screen: enhance through the real button (100 % success), mastery reached at Lv 5
  await S(() => { const { app } = window.__KEPCE__; app.save.tips = 1e6; app.save.currencyParts = 5000; app.persist(); window.__KEPCE__.menu.openEquipment(); });
  await p.waitForTimeout(400);
  await shot('02-equipment');
  const before = await S(() => window.__KEPCE__.app.save.equipLevels.ladle);
  const pressed = await btn(p, `${T('GÜÇLENDİR', 'ENHANCE')}*`);
  await p.waitForTimeout(300);
  const lv = await S(() => window.__KEPCE__.app.save.equipLevels);
  report(pressed === 'enabled' && lv.weapon === 20 && Object.values(lv).reduce((a, x) => a + x, 0) === 25, `[${tag}] enhance button +1 (100 %) ${JSON.stringify(lv)} (ladle was ${before})`);
  await shot('03-equipment-after');
  // material bag: only parts + seals
  await btn(p, T('MALZEME ÇANTASI', 'MATERIAL BAG'));
  await p.waitForTimeout(300);
  await shot('04-bag');
  const bag = await S(() => {
    const out = [];
    const walk = (o) => { if (typeof o?.text === 'string') out.push(o.text); for (const ch of o?.list || []) walk(ch); };
    walk(window.__KEPCE__.menu.overlay);
    const s = window.__KEPCE__.app.save;
    return { txt: out, parts: s.currencyParts, seals: s.bossSeals || 0 };
  });
  const counts = bag.txt.filter((x) => /^x\d+$/.test(x));
  report(JSON.stringify(counts) === JSON.stringify([`x${bag.parts}`, `x${bag.seals}`]), `[${tag}] bag lists only the 2 materials with their counts ${JSON.stringify(counts)}`);
  // Recipe Book
  await btn(p, T('EKİPMANA DÖN', 'BACK TO GEAR'));
  await p.waitForTimeout(200);
  // V1.8-A: the Recipe Book lists the V1.8 star abilities (no category tabs any more)
  await S(() => { const b = window.__KEPCE__.app.save.p04.book; b.seen.claw_size = 1; b.picked.claw_size = 3; b.evolved.claw_size = 1; });
  await btn(p, T('TARİF DEFTERİ', 'RECIPE BOOK'));
  await p.waitForTimeout(300);
  await shot('05-book-savas');
  await btn(p, T('DETAY', 'INFO'));
  await p.waitForTimeout(300);
  await shot('06-book-element-detail');
  report(await S(() => !!window.__KEPCE__.menu.overlay), `[${tag}] Recipe Book + ability detail open`);
  await S(() => window.__KEPCE__.menu.closeOverlay());

  // battle (V1.8-A): star card choice, ability list, pick
  await S(() => { window.__KEPCE__.controller = null; window.__KEPCE__.menu.playLevel(3); });
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.phase === 'SWING_WAIT', null, { timeout: 20000 });
  await S(() => {
    const c = window.__KEPCE__.controller;
    c.run.yellowStars = 3;
    c.run.redStars = 1;
    c.run.afterChoice = 'swing';
    c.enterSkillChoice('wave');
  });
  await p.waitForTimeout(500);
  await shot('07-card-choice-evolution');
  const offer = await S(() => window.__KEPCE__.controller.choiceInfo().offer);
  report(offer.length >= 1 && offer.length <= 3 && new Set(offer.map((o) => o.id)).size === offer.length, `[${tag}] distinct V1.8 cards ${JSON.stringify(offer.map((o) => o.id + ':' + o.tier))}`);
  report((await btn(p, T('LİSTE', 'LIST'), 'skill')) === 'enabled', `[${tag}] ability list button in the card choice`);
  await p.waitForTimeout(300);
  await shot('08-tree-from-choice');
  await btn(p, T('KAPAT', 'CLOSE'), 'tree');
  const pick = offer.find((o) => o.affordable);
  await S((id) => { const c = window.__KEPCE__.controller; c.chooseSkill(id, c.run.offer.seq); }, pick.id);
  await p.waitForTimeout(900);
  const after = await S((id) => window.__KEPCE__.controller.run.skills[id]?.lv, pick.id);
  report(after === pick.tier, `[${tag}] card bought (${pick.id} → ${after})`);
  await p.waitForFunction(() => window.__KEPCE__.controller?.phase === 'SWING_WAIT', null, { timeout: 20000 });
  await S(() => window.__KEPCE__.scene.pauseGame());
  await p.waitForTimeout(300);
  await btn(p, T('YETENEKLER', 'SKILLS'), 'pause');
  await p.waitForTimeout(300);
  await shot('09-tree-from-pause');
  report(await S(() => !!window.__KEPCE__.scene.treeOverlay?.scene), `[${tag}] tree opens from pause`);
  await S(() => window.__KEPCE__.scene.resumeGame());
  await p.waitForTimeout(300);
  report(await S(() => !window.__KEPCE__.scene.treeOverlay && window.__KEPCE__.controller.phase !== 'PAUSED'), `[${tag}] resume closes the tree`);
  report(errs.length === 0, `[${tag}] no page errors ${errs.slice(0, 3).join(' | ')}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
