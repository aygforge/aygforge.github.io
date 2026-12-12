// V1.5 Phase 05 browser smoke on the TEST build (npm run build:test), TR + EN, 360x640 and 412x915.
// Save v12, Modes hub (locked → open), Recipe Challenges screen → a real challenge battle through the real button
// (5 energy, Last Stand half HP) → result with the star (once) and the shared interstitial counter, dungeon entries
// with a MOCK ad bridge (failed ad = nothing, verified mock reward = +1 entry; a mock, NOT a real ad verification,
// no real ad is requested), Boss Kitchen (only beaten bosses, entry spent once), Cauldron Tower floor 1 → NEXT floor 2,
// refund of an entry whose battle never started.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v15p05');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4199', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };

const btn = (p, label, where = 'menu', doPress = true) => p.evaluate(([label, where, doPress]) => {
  const K = window.__KEPCE__;
  const root = where === 'menu' ? K.menu.overlay : K.scene.overlay;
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
const texts = (p, where = 'game') => p.evaluate((where) => {
  const K = window.__KEPCE__;
  const out = [];
  const walk = (o) => { if (!o) return; if (typeof o.text === 'string') out.push(o.text); for (const ch of o.list || []) walk(ch); };
  walk(where === 'menu' ? K.menu.overlay : K.scene.overlay);
  return out.join(' | ');
}, where);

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
  const toMenu = async () => {
    await S(() => window.__KEPCE__.scene.scene.start('Menu'));
    await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Menu') && window.__KEPCE__.menu?.homeC, null, { timeout: 20000 });
    await p.waitForTimeout(400);
  };
  const inBattle = (id) => p.waitForFunction((id) => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.run?.chapterId === id && window.__KEPCE__.controller.phase === 'SWING_WAIT', id, { timeout: 20000 });
  const finish = async (victory) => {
    await S((v) => window.__KEPCE__.controller.finish(v), victory);
    await p.waitForFunction(() => window.__KEPCE__.scene.overlay && window.__KEPCE__.scene.ended, null, { timeout: 20000 });
    await p.waitForTimeout(500);
  };
  await p.goto('http://localhost:4199/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await S(() => { const { app } = window.__KEPCE__; app.save.settings.languageChosen = true; app.save.tutorialDone = true; app.persist(); });
  const fresh = await S(() => [window.__KEPCE__.app.save.dataVersion, !!window.__KEPCE__.app.save.p05?.migrated]);
  report(fresh[0] === 12 && fresh[1], `[${tag}] fresh save v12 with p05 ${JSON.stringify(fresh)}`);
  await S(() => window.__KEPCE__.menu.openModes());
  await p.waitForTimeout(300);
  report((await btn(p, T('KİLİTLİ', 'LOCKED'), 'menu', false)) === 'disabled', `[${tag}] new player: modes locked with the unlock level shown`);

  // progress to L20 (dungeon L5, Boss Kitchen + challenges L10, tower L20 open)
  await S(() => {
    const { app } = window.__KEPCE__;
    const s = app.save;
    for (let l = 1; l <= 20; l++) s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    s.stageProgress.highestUnlocked = 21;
    s.p02.celebrated = [1, 2];
    s.energy.value = 60;
    s.tips = 5000;
    app.persist();
  });
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  await S(() => window.__KEPCE__.menu.openModes());
  await p.waitForTimeout(300);
  await shot('01-modes');
  report((await btn(p, T('KİLİTLİ', 'LOCKED'), 'menu', false)) === 'missing', `[${tag}] all four modes open at L20`);

  // ---- Recipe Challenge through the real button: 5 energy, Last Stand half HP, star once
  await S(() => window.__KEPCE__.menu.openChallenges(1));
  await p.waitForTimeout(300);
  await shot('02-challenges');
  const e0 = await S(() => window.__KEPCE__.app.save.energy.value);
  const m0 = await S(() => ({ ...(window.__KEPCE__.app.save.monet || {}) }));
  report((await btn(p, 'Normal*')) === 'enabled', `[${tag}] challenge Normal button`);
  await inBattle('C_last_stand:1:0');
  await p.waitForTimeout(1800);
  await shot('03-challenge-battle');
  const cb = await S(() => { const c = window.__KEPCE__.controller; return [c.run.chef.hp, c.run.chef.maxHp, window.__KEPCE__.app.save.energy.value, c.run.rules?.healMult]; });
  report(cb[0] === Math.ceil(cb[1] / 2) && e0 - cb[2] === 5 && cb[3] === 0.5, `[${tag}] Last Stand: half HP, 5 energy, heal halved ${JSON.stringify([e0, ...cb])}`);
  await finish(true);
  await shot('04-challenge-result');
  const r1 = await S(() => { const s = window.__KEPCE__.app.save; return [Object.keys(s.p05.ch.stars), s.monet.completedRuns, s.monet.sinceInterstitial]; });
  const rt = await texts(p);
  report(r1[0].includes('C_last_stand:1:0') && rt.includes('★'), `[${tag}] star granted on the first win ${JSON.stringify(r1[0])}`);
  report(r1[1] === (m0.completedRuns || 0) + 1 && r1[2] === (m0.sinceInterstitial || 0) + 1, `[${tag}] shared interstitial counter +1 like any battle ${JSON.stringify([m0.completedRuns, m0.sinceInterstitial, r1[1], r1[2]])}`);
  report((await btn(p, `${T('SONRAKİ', 'NEXT')}*`, 'game', false)) === 'enabled', `[${tag}] NEXT goes to the Hard difficulty`);
  // replay from the result screen: same start rule, no second star
  await btn(p, T('TEKRAR', 'REPLAY'), 'game');
  await inBattle('C_last_stand:1:0');
  await finish(true);
  const r2 = await S(() => [Object.keys(window.__KEPCE__.app.save.p05.ch.stars).length, window.__KEPCE__.app.save.energy.value]);
  report(r2[0] === 1 && cb[2] - r2[1] === 5, `[${tag}] replay: 5 energy, star not granted twice ${JSON.stringify(r2)}`);
  await toMenu();

  // ---- dungeon entries + MOCK ad bridge
  await S(() => { const { app } = window.__KEPCE__; const d = app.save.p05.dg; d.day = new Date().toISOString().slice(0, 10); d.used = { gold_kitchen: 2 }; app.persist(); window.__KEPCE__.menu.openDungeons5(); });
  await p.waitForTimeout(300);
  report((await btn(p, T('GİR', 'ENTER'), 'menu', false)) === 'disabled', `[${tag}] no free entries: ENTER disabled`);
  report((await btn(p, '+1*', 'menu', false)) === 'disabled', `[${tag}] browser without ads: ad entry disabled`);
  await S(() => {
    let n = 0;
    window.__mockAd = 'fail';
    window.__KEPCE__.ads.getPlugin = () => ({
      initialize: async () => ({ status: 'ready' }),
      show: async () => (window.__mockAd === 'ok' ? { status: 'rewarded', rewarded: true, rewardId: `mock5-${Date.now()}-${n++}` } : { status: 'failed' }),
    });
    window.__KEPCE__.menu.openDungeons5();
  });
  await p.waitForTimeout(300);
  await btn(p, '+1*');
  await p.waitForTimeout(500);
  const a1 = await S(() => { const d = window.__KEPCE__.app.save.p05.dg; return [d.bank.gold_kitchen || 0, d.ad.gold_kitchen || 0]; });
  report(a1[0] === 0 && a1[1] === 0, `[${tag}] MOCK failed ad: no entry, ad right not used ${JSON.stringify(a1)}`);
  await S(() => { window.__mockAd = 'ok'; });
  await btn(p, '+1*');
  await p.waitForTimeout(600);
  const a2 = await S(() => { const d = window.__KEPCE__.app.save.p05.dg; return [d.bank.gold_kitchen || 0, d.ad.gold_kitchen || 0]; });
  report(a2[0] === 1 && a2[1] === 1 && (await btn(p, '+1*', 'menu', false)) === 'disabled', `[${tag}] MOCK verified reward: +1 entry, once per day ${JSON.stringify(a2)}`);
  await shot('05-dungeons');
  const eBefore = await S(() => window.__KEPCE__.app.save.energy.value);
  await btn(p, T('GİR', 'ENTER'));
  await inBattle('DG_gold_kitchen:0');
  const d1 = await S(() => [window.__KEPCE__.app.save.p05.dg.bank.gold_kitchen, window.__KEPCE__.app.save.energy.value, window.__KEPCE__.app.save.p05.pendingEntry]);
  report(d1[0] === 0 && d1[1] === eBefore && d1[2] === null, `[${tag}] dungeon: ad entry spent, no energy, start confirmed ${JSON.stringify(d1)}`);
  await finish(true);
  await shot('06-dungeon-result');
  const d2 = await S(() => window.__KEPCE__.app.save.p05.dg.cleared.gold_kitchen);
  report(Array.isArray(d2) && d2[0] === true, `[${tag}] Normal cleared -> Hard opens ${JSON.stringify(d2)}`);
  await S(() => { window.__KEPCE__.ads.getPlugin = () => null; });
  await toMenu();

  // ---- Boss Kitchen: only beaten bosses (L10, L20), an entry spent once
  await S(() => window.__KEPCE__.menu.openBossKitchen());
  await p.waitForTimeout(300);
  await shot('07-boss-kitchen');
  const bk = await S(() => { const s = window.__KEPCE__.app.save; return [s.p05.bk.picks, s.p05.bk.used]; });
  report(JSON.stringify(bk[0]) === '[10,20]', `[${tag}] Boss Kitchen picks only beaten bosses ${JSON.stringify(bk)}`);
  await btn(p, T('SAVAŞ', 'FIGHT'));
  await inBattle('BK_10');
  await S(() => window.__KEPCE__.scene.abandon());
  await p.waitForFunction(() => window.__KEPCE__.scene.ended, null, { timeout: 20000 });
  const bk2 = await S(() => window.__KEPCE__.app.save.p05.bk.used);
  report(bk2 === bk[1] + 1, `[${tag}] Boss Kitchen entry spent once (abandon) ${bk2}`);
  await toMenu();

  // ---- Cauldron Tower: floor 1 -> NEXT floor 2
  await S(() => window.__KEPCE__.menu.openTower());
  await p.waitForTimeout(300);
  await shot('08-tower');
  await btn(p, T('1. KAT*', 'FLOOR 1*'));
  await inBattle('TF_1');
  await finish(true);
  await shot('09-tower-result');
  const tw = await S(() => [window.__KEPCE__.app.save.tower.best, window.__KEPCE__.app.save.p05.tw.paidUpTo]);
  report(tw[0] === 1 && tw[1] === 1 && (await btn(p, `${T('SONRAKİ', 'NEXT')}*`, 'game', false)) === 'enabled', `[${tag}] tower floor 1 cleared, NEXT floor 2 ${JSON.stringify(tw)}`);
  await toMenu();

  // ---- an entry whose battle never started is given back on the menu (once)
  await S(() => {
    const { app } = window.__KEPCE__;
    const p5 = app.save.p05;
    p5.bk.used += 1;
    p5.pendingEntry = { runId: 'never-started', kind: 'boss', id: 'boss', source: 'free', day: p5.dg.day };
    app.persist();
  });
  const u0 = await S(() => window.__KEPCE__.app.save.p05.bk.used);
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  const u1 = await S(() => [window.__KEPCE__.app.save.p05.bk.used, window.__KEPCE__.app.save.p05.pendingEntry]);
  report(u1[0] === u0 - 1 && u1[1] === null, `[${tag}] unstarted entry refunded once ${JSON.stringify([u0, ...u1])}`);
  await S(() => window.__KEPCE__.menu.openModes());
  await p.waitForTimeout(300);
  await shot('10-modes-after');
  report(errs.length === 0, `[${tag}] no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
