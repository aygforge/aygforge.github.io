// V1.5 Phase 03 browser smoke on the TEST build (npm run build:test), TR + EN, 360x640 and 412x915.
// Home quick access (gift / tip jar), 28-day gift claimed once through the real button, tip jar 12 h cap + claim,
// quests (6 daily / 8 weekly, claim + activity chest), achievements claim, period-change delivery shown once.
// Ads: the browser has no ad plugin -> the ad buttons must be disabled. The ×2 / Quick Service flows are then checked
// with a MOCK bridge injected through the test hook (a mock, NOT a real ad verification; no real ad is requested).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v15p03');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4197', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };

// finds a button by exact label (or prefix with a trailing '*') in the overlay or the home container; presses it if enabled
const btn = (p, label, where = 'overlay', doPress = true) => p.evaluate(([label, where, doPress]) => {
  const m = window.__KEPCE__.menu;
  const find = (o) => {
    if (!o) return null;
    const prefix = label.endsWith('*');
    const want = prefix ? label.slice(0, -1) : label;
    if (typeof o.label?.text === 'string' && (prefix ? o.label.text.startsWith(want) : o.label.text === want) && o.setEnabled) return o;
    for (const ch of o.list || []) { const f = find(ch); if (f) return f; }
    return null;
  };
  const x = find(where === 'home' ? m.homeC : m.overlay);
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
  const restartMenu = async () => {
    await p.evaluate(() => window.__KEPCE__.menu.scene.restart());
    await p.waitForTimeout(700);
  };
  const S = (fn, arg) => p.evaluate(fn, arg);
  await p.goto('http://localhost:4197/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await S(() => { const { app } = window.__KEPCE__; app.save.settings.languageChosen = true; app.save.tutorialDone = true; app.persist(); });
  await restartMenu();
  await shot('01-home-fresh');
  const fresh = await S(() => window.__KEPCE__.app.save.dataVersion);
  report(fresh >= 10, `[${tag}] fresh save dataVersion >= 10 (${fresh})`);
  report((await btn(p, T('HEDİYE', 'GIFT'), 'home', false)) === 'enabled' && (await btn(p, T('KUMBARA', 'TIP JAR'), 'home', false)) === 'enabled', `[${tag}] gift + tip jar entries on the battle tab`);
  await btn(p, T('KUMBARA', 'TIP JAR'), 'home');
  await p.waitForTimeout(200);
  await shot('02-jar-locked');
  report(await S(() => !!window.__KEPCE__.menu.overlay), `[${tag}] locked tip jar explains how it opens`);

  // progress L1–L5
  await S(() => {
    const { app } = window.__KEPCE__;
    const s = app.save;
    for (let l = 1; l <= 5; l++) s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    s.stageProgress.highestUnlocked = 6;
    s.p02.celebrated = [];
    app.persist();
  });
  await restartMenu();
  await shot('03-home-unlocked');

  // ---- daily gift: once per UTC day
  await btn(p, T('HEDİYE', 'GIFT'), 'home');
  await p.waitForTimeout(200);
  await shot('04-gift');
  const g0 = await S(() => window.__KEPCE__.app.save.tips);
  report((await btn(p, T('×2 AL*', '×2 CLAIM*'), 'overlay', false)) === 'disabled', `[${tag}] gift ×2 ad button disabled in the browser`);
  report((await btn(p, T('AL', 'CLAIM'))) === 'enabled', `[${tag}] gift claim pressed`);
  await p.waitForTimeout(300);
  const g1 = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p03.gift.next]; });
  report(g1[0] > g0 && g1[1] === 1, `[${tag}] day 1 gift paid once, next day 2 ${JSON.stringify([g0, ...g1])}`);
  report((await btn(p, T('YARIN*', 'COME BACK*'), 'overlay', false)) === 'disabled', `[${tag}] second gift claim today not possible`);
  await shot('05-gift-claimed');

  // ---- tip jar: 13 h offline -> capped at 12 h, free claim once
  await S(() => {
    const { app } = window.__KEPCE__;
    app.save.p03.jar = { since: Date.now() - 13 * 3600000, accMs: 0, tips: 0, parts: 0, quickUsed: 0, quickDay: '', claims: 0, rateLevel: 5 };
    app.persist();
    window.__KEPCE__.menu.closeOverlay();
  });
  await btn(p, T('KUMBARA', 'TIP JAR'), 'home');
  await p.waitForTimeout(200);
  await shot('06-jar-full');
  const j0 = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p03.jar.accMs]; });
  report(j0[1] === 12 * 3600000, `[${tag}] 13 h offline capped at 12 h (${j0[1] / 3600000} h)`);
  report((await btn(p, T('×2 TOPLA*', '×2 COLLECT*'), 'overlay', false)) === 'disabled' && (await btn(p, T('HIZLI*', 'QUICK*'), 'overlay', false)) === 'disabled', `[${tag}] jar ad buttons disabled in the browser`);
  report((await btn(p, T('TOPLA', 'COLLECT'))) === 'enabled', `[${tag}] jar collect pressed`);
  await p.waitForTimeout(300);
  const j1 = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p03.jar.accMs, s.p03.life.jarCollect]; });
  report(j1[0] - j0[0] > 0 && j1[1] < 60000 && j1[2] === 1, `[${tag}] jar paid once and emptied ${JSON.stringify([j0[0], ...j1])}`);
  report((await btn(p, T('TOPLA', 'COLLECT'), 'overlay', false)) === 'disabled', `[${tag}] empty jar cannot be collected again`);

  // ---- MOCK ad bridge (test hook only): failed ad keeps everything, verified mock reward doubles / pays once
  await S(() => {
    let n = 0;
    window.__mockAd = 'fail';
    window.__KEPCE__.ads.getPlugin = () => ({
      initialize: async () => ({ status: 'ready' }),
      show: async () => (window.__mockAd === 'ok' ? { status: 'rewarded', rewarded: true, rewardId: `mock-${Date.now()}-${n++}` } : { status: 'failed' }),
    });
    const { app } = window.__KEPCE__;
    app.save.p03.jar.since = Date.now() - 2 * 3600000;
    app.persist();
    window.__KEPCE__.menu.openTipJar();
  });
  await p.waitForTimeout(200);
  const m0 = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p03.jar.accMs]; });
  await btn(p, T('×2 TOPLA*', '×2 COLLECT*'));
  await p.waitForTimeout(400);
  const m1 = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p03.jar.accMs > 0]; });
  report(m1[0] === m0[0] && m1[1], `[${tag}] MOCK failed ad: jar kept, nothing paid ${JSON.stringify([m0, m1])}`);
  await S(() => { window.__mockAd = 'ok'; });
  const before = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, Math.floor(s.p03.jar.tips)]; });
  await btn(p, T('×2 TOPLA*', '×2 COLLECT*'));
  await p.waitForTimeout(400);
  const m2 = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p03.jar.accMs]; });
  report(m2[1] < 60000 && m2[0] - before[0] >= 2 * before[1] && m2[0] - before[0] <= 2 * before[1] + 2, `[${tag}] MOCK verified reward: one ×2 claim ${JSON.stringify([before, m2])}`);
  const q0 = await S(() => window.__KEPCE__.app.save.tips);
  await btn(p, T('HIZLI*', 'QUICK*'));
  await p.waitForTimeout(400);
  await btn(p, T('HIZLI*', 'QUICK*'));
  await p.waitForTimeout(400);
  await shot('07-jar-quick-used');
  const q1 = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p03.jar.quickUsed, s.p03.jar.accMs]; });
  report(q1[0] > q0 && q1[1] === 2 && (await btn(p, T('HIZLI*', 'QUICK*'), 'overlay', false)) === 'disabled', `[${tag}] MOCK Quick Service 2/day, jar untouched ${JSON.stringify([q0, ...q1])}`);
  await S(() => { window.__KEPCE__.ads.getPlugin = () => null; window.__KEPCE__.menu.closeOverlay(); });

  // ---- quests
  await btn(p, T('GÖREVLER', 'QUESTS'), 'home');
  await p.waitForTimeout(200);
  await shot('08-quests-daily');
  const qd = await S(() => { const s = window.__KEPCE__.app.save; return [s.p03.q.daily.list.length, s.p03.q.weekly.list.length, s.p03.q.daily.list.every((q) => !['d39', 'd40'].includes(q.id))]; });
  report(JSON.stringify(qd) === '[6,8,true]', `[${tag}] 6 daily / 8 weekly active, no Phase 04 quests ${JSON.stringify(qd)}`);
  // complete two daily quests through the shared counters, claim them, then the 30-point chest (reached at 40)
  await S(() => {
    const s = window.__KEPCE__.app.save;
    const per = s.p03.q.daily;
    for (const q of per.list.slice(0, 2)) ((s.p03.cnt.d[per.key] ||= {})[q.metric] = q.target);
    window.__KEPCE__.menu.openQuests('daily');
  });
  await p.waitForTimeout(200);
  await btn(p, T('AL', 'CLAIM'));
  await p.waitForTimeout(250);
  await btn(p, T('AL', 'CLAIM'));
  await p.waitForTimeout(250);
  await btn(p, '30');
  await p.waitForTimeout(250);
  await shot('09-quests-claimed');
  const qc = await S(() => { const d = window.__KEPCE__.app.save.p03.q.daily; return [d.claimed.length, d.points, d.acts]; });
  report(JSON.stringify(qc) === '[2,40,[30]]', `[${tag}] 2 quests claimed (40 points), 30-chest claimed ${JSON.stringify(qc)}`);
  await btn(p, T('HAFTALIK', 'WEEKLY'));
  await p.waitForTimeout(200);
  await shot('10-quests-weekly');
  await btn(p, T('BAŞARIMLAR', 'ACHIEVEMENTS'));
  await p.waitForTimeout(200);
  await shot('11-achievements');
  const a0 = await S(() => (window.__KEPCE__.app.save.p03.ach || []).length);
  await btn(p, T('AL', 'CLAIM'));
  await p.waitForTimeout(250);
  const a1 = await S(() => window.__KEPCE__.app.save.p03.ach.length);
  report(a1 === a0 + 1, `[${tag}] one achievement claimed (episode/stars/state based) ${a0}->${a1}`);

  // ---- period change: yesterday's completed-but-unclaimed quest is delivered once on the next start
  await S(() => {
    const { app } = window.__KEPCE__;
    const s = app.save;
    const per = s.p03.q.daily;
    const old = '2000-01-01';
    per.key = old;
    per.claimed = [];
    per.acts = [];
    per.points = 0;
    s.p03.cnt.d[old] = { [per.list[0].metric]: per.list[0].target };
    s.p03.carry = [];
    app.persist();
  });
  const c0 = await S(() => window.__KEPCE__.app.save.tips);
  await restartMenu();
  await shot('12-carryover');
  const c1 = await S(() => { const s = window.__KEPCE__.app.save; return [s.tips, s.p03.q.daily.key !== '2000-01-01', s.p03.carry.length]; });
  report(c1[0] > c0 && c1[1] && c1[2] === 0, `[${tag}] unclaimed quest of the old period delivered once ${JSON.stringify([c0, ...c1])}`);
  await restartMenu();
  const c2 = await S(() => window.__KEPCE__.app.save.tips);
  report(c2 === c1[0], `[${tag}] restart does not deliver it again`);

  report(errs.length === 0, `[${tag}] no page errors ${errs.slice(0, 3).join(' | ')}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
