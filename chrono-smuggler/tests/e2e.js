#!/usr/bin/env node
/* Browser end-to-end test of the standalone build (Playwright, preinstalled Chromium).
   usage: node tests/e2e.js [--shots]   (--shots also writes docs/screenshots/*.png at 1920x1080)
   Writes tests/e2e_results.json. */
'use strict';
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'dist/ChronoSmuggler_Standalone.html');
const SHOTS = process.argv.includes('--shots');
const SHOTDIR = path.join(ROOT, 'docs/screenshots');

const VIEWPORTS = [
  { name: '1920x1080', viewport: { width: 1920, height: 1080 } },
  { name: '1280x720', viewport: { width: 1280, height: 720 } },
  { name: '960x540', viewport: { width: 960, height: 540 } },
  { name: '800x450', viewport: { width: 800, height: 450 } },
  { name: 'mobile-landscape (iPhone 13)', ...devices['iPhone 13 landscape'] },
];

async function runViewport(browser, vp) {
  const { name, ...opts } = vp;
  const ctx = await browser.newContext(opts);
  const p = await ctx.newPage();
  const errors = [], external = [], checks = [];
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', (e) => errors.push(String(e.stack || e)));
  await p.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) r.continue(); else { external.push(u); r.abort(); } });
  const check = (label, cond, note) => { checks.push({ label, ok: !!cond, note: note || '' }); if (!cond) console.log('   ✗', name, label, note || ''); };
  const S = () => p.evaluate(() => { const s = CS.Game.S; return s && { phase: s.phase, day: s.day, coin: s.coin, crystal: s.crystal, inv: s.inv.length, visit: s.day_.visit && s.day_.visit.state, kind: s.day_.visit && s.day_.visit.kind, sold: s.stats.sold }; });
  const has = async (a) => !!(await p.$(`[data-a="${a}"]:not([disabled])`));
  const click = async (a) => { await p.click(`[data-a="${a}"]:not([disabled])`, { timeout: 4000 }); await p.waitForTimeout(220); };
  const inView = async (sel) => { const b = await p.locator(sel).first().boundingBox(); const v = p.viewportSize(); return b && b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width + 1 && b.y + b.height <= v.height + 1 ? b : null; };

  await p.goto(URL); await p.waitForTimeout(900);
  check('menu renders, boot overlay removed', (await p.$('[data-a="newGame"]')) && !(await p.$('#boot')));
  check('New Career button inside viewport', await inView('[data-a="newGame"]'));
  await click('newGame'); await p.waitForTimeout(500);
  // tutorial: accept the first tip, then skip the rest (exercises both controls)
  if (await has('tutOk')) await click('tutOk');
  check('morning newspaper shown automatically', await p.$('.m-news'));
  await click('newsRead');
  if (await has('tutSkip')) await click('tutSkip');
  let st = await S();
  check('day 1 starting values', st.coin === 50 && st.crystal === 3 && st.inv === 3, JSON.stringify(st));

  // ---- day: serve every customer through the real buttons
  let guard = 0, negotiated = 0;
  while ((st = await S()).phase === 'day' && guard++ < 40) {
    if (!st.visit) { if (await has('arrive')) { await click('arrive'); await p.waitForTimeout(600); continue; } await click('closeShop'); break; }
    if (st.visit === 'offer') {
      if (!negotiated) { check('negotiation controls inside viewport', (await inView('[data-a="accept"]')) && (await inView('[data-a="counter"]')) && (await inView('[data-a="reject"]')) && (await inView('#cpIn'))); }
      negotiated++;
      if (negotiated % 2) { await p.fill('#cpIn', String(Math.max(1, (await p.evaluate(() => CS.Game.S.day_.visit.offer)) + 2))); await click('counter'); }
      else await click('accept');
      continue;
    }
    if (await has('dismiss')) { await click('dismiss'); continue; }
    let done = false;
    for (const a of ['storyGive', 'storyLater', 'basilDone', 'reject']) if (await has(a)) { await click(a); done = true; break; }
    if (!done) await p.waitForTimeout(200);
  }
  st = await S();
  check('day ended via Close shop', st.phase === 'dayClose', JSON.stringify(st));
  check('at least one sale on day 1', st.sold >= 1, 'sold ' + st.sold);
  await click('toNight');
  st = await S();
  check('night prep phase', st.phase === 'night');
  check('Open rift button inside viewport', await inView('[data-a="openRift"]'));
  const crBefore = st.crystal;
  await click('openRift'); await p.waitForTimeout(500);
  st = await S();
  check('rift opened and charged 1 crystal', st.phase === 'rift' && st.crystal === crBefore - 1, JSON.stringify(st));
  check('GRAB button inside viewport', await inView('#grabBtn'));

  // pointer path: click a target on the canvas
  const tgt = await p.evaluate(() => { const R = CS.Game.S.rift, t = CS.Rift.activeTargets(R)[0], q = CS.Rift.targetPos(R, t, R.elapsed), c = document.getElementById('scene').getBoundingClientRect(); return { x: c.left + q.x / 480 * c.width, y: c.top + q.y / 270 * c.height }; });
  await p.mouse.click(tgt.x, tgt.y); await p.waitForTimeout(120);
  check('clicking a target extends the claw', await p.evaluate(() => CS.Main._claw ? CS.Main._claw().mode !== 'idle' : true));

  // background-tab rule: hidden page must not consume rift time
  const e0 = await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); return CS.Game.S.rift.elapsed; });
  await p.waitForTimeout(1500);
  const e1 = await p.evaluate(() => { const e = CS.Game.S.rift.elapsed; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); return e; });
  check('hidden tab does not consume rift time', Math.abs(e1 - e0) < 0.05, `elapsed ${e0.toFixed(2)} -> ${e1.toFixed(2)}`);
  await p.waitForTimeout(200);
  while (await has('closeModal')) await click('closeModal'); // resume from auto-pause

  // grab until the rift ends (alternating Space presses with varied delays)
  const t0 = Date.now(); let k = 0;
  while ((await S()).phase === 'rift' && Date.now() - t0 < 90000) { await p.keyboard.press('Space'); await p.waitForTimeout(300 + ((k++ * 337) % 900)); while (await has('closeModal')) await click('closeModal'); }
  await p.waitForTimeout(600);
  st = await S();
  check('rift ended into night summary', st.phase === 'riftSummary', JSON.stringify(st));
  check('summary modal shown', await p.$('.m-summary'));
  const loot = await p.evaluate(() => CS.Game.S.summary && CS.Game.S.summary.loot.length);
  check('captured loot recorded', loot >= 1, 'loot ' + loot);
  await click('nextDay'); await p.waitForTimeout(400);
  st = await S();
  check('day 2 starts only after explicit click', st.phase === 'day' && st.day === 2, JSON.stringify(st));
  check('day 2 free crystal granted', st.crystal >= crBefore, `crystals ${st.crystal}`);

  // persistence: reload and continue
  const before = await S();
  await p.reload(); await p.waitForTimeout(900);
  check('Continue offered after reload', await has('continue'));
  await click('continue'); await p.waitForTimeout(300);
  const after = await S();
  check('state restored after reload', after.day === before.day && after.coin === before.coin && after.inv === before.inv, JSON.stringify([before, after]));

  // language switch
  await p.evaluate(() => { CS.UI.settings.lang = 'en'; CS.UI.applySettings(); CS.UI.mark(); }); await p.waitForTimeout(150);
  const enTitle = await p.title();
  await p.evaluate(() => { CS.UI.settings.lang = 'tr'; CS.UI.applySettings(); CS.UI.mark(); }); await p.waitForTimeout(150);
  check('language toggle EN/TR updates UI', enTitle && (await p.evaluate(() => document.documentElement.lang)) === 'tr');
  const missing = await p.evaluate(() => [...CS.i18n.missing]);
  check('no missing translation lookups during play', missing.length === 0, missing.slice(0, 5).join(', '));

  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  check('no network requests', external.length === 0, external.slice(0, 3).join(' | '));
  if (SHOTS && name === '1920x1080') await screenshots(p);
  await ctx.close();
  return { name, checks, errors, external };
}

async function screenshots(p) {
  fs.mkdirSync(SHOTDIR, { recursive: true });
  const shot = async (f) => { await p.evaluate(() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }); await p.screenshot({ path: path.join(SHOTDIR, f + '.png') }); };
  const ev = (fn, arg) => p.evaluate(fn, arg);
  await ev(() => { CS.UI.settings.tut = false; CS.UI.settings.lang = 'en'; CS.UI.applySettings(); CS.UI.closeAll(); });
  // a richer save: give the shop some stock and discoveries
  await ev(() => CS.Game.act('demo', (S) => {
    S.coin = 1240; S.crystal = 14; S.rep = 46;
    CS.ERAS.forEach((e) => { S.research[e] = S.research[e] || 1; CS.Items.ofEra(e).slice(0, 14).forEach((it, i) => { CS.Game.discover(S, it.id, i % 3 === 0); if (i % 2 === 0) CS.Game.addItem(S, it.id, 0.7 + (i % 4) * 0.1, 'demo'); }); });
    CS.Customers.special.slice(0, 7).forEach((c, i) => { S.stories[c.id].met = true; S.stories[c.id].stage = i % 3; });
    CS.Customers.normal.slice(0, 18).forEach((c, i) => { S.custMem[c.id] = Object.assign({ visits: 2 + i % 4, good: 1 + i % 3 }, S.custMem[c.id]); });
    return { ok: true };
  }));
  await ev(() => { CS.Main.toMenu(); }); await p.waitForTimeout(400); await shot('01_menu');
  await ev(() => { CS.UI.settings.lang = 'tr'; CS.UI.applySettings(); CS.UI.mark(); }); await p.waitForTimeout(300); await shot('01_menu_tr');
  await ev(() => { CS.UI.settings.lang = 'en'; CS.UI.applySettings(); CS.Main.continueGame(); CS.Game.act('newsSeen', (S) => { S.day_.newsSeen = true; return { ok: true }; }); CS.UI.closeAll(); }); await p.waitForTimeout(400);
  // shop tiers with a customer at the counter
  for (let lv = 1; lv <= 6; lv++) {
    await ev((lv) => CS.Game.act('demo', (S) => { S.shopLv = lv; return { ok: true }; }), lv);
    await ev(() => { CS.UI.closeAll(); });
    if (!(await ev(() => CS.Game.S.day_.visit))) { if (await p.$('[data-a="arrive"]')) { await p.click('[data-a="arrive"]'); } }
    await p.waitForTimeout(1300);
    await shot('02_shop_lv' + lv);
    if (lv === 6) break;
  }
  // negotiation: find a normal customer with an offer
  for (let i = 0; i < 12; i++) {
    const v = await ev(() => { const v = CS.Game.S.day_.visit; return v && v.kind === 'normal' && v.state === 'offer'; });
    if (v) break;
    for (const a of ['dismiss', 'storyLater', 'basilDone', 'reject', 'arrive']) if (await p.$(`[data-a="${a}"]:not([disabled])`)) { await p.click(`[data-a="${a}"]`); break; }
    await p.waitForTimeout(700);
  }
  await p.waitForTimeout(600); await shot('03_negotiation');
  await ev(() => CS.UI.open('news')); await p.waitForTimeout(300); await shot('04_newspaper');
  await ev(() => { CS.UI.closeAll(); CS.UI.local.ltab = 'rival'; CS.UI.open('ledger'); }); await p.waitForTimeout(300); await shot('05_rival_ledger');
  await ev(() => { CS.UI.closeAll(); CS.UI.local.ctab = 'items'; CS.UI.local.cera = 'egypt'; CS.UI.local.citem = CS.Items.ofEra('egypt')[2].id; CS.UI.open('chrono'); }); await p.waitForTimeout(300); await shot('06_chronopedia');
  await ev(() => { CS.UI.closeAll(); CS.UI.local.ctab = 'customers'; CS.UI.open('chrono'); }); await p.waitForTimeout(300); await shot('06_chronopedia_customers');
  await ev(() => { CS.UI.closeAll(); CS.UI.open('inv'); }); await p.waitForTimeout(300); await shot('07_inventory');
  await ev(() => { CS.UI.closeAll(); CS.UI.open('settings'); }); await p.waitForTimeout(300); await shot('08_settings');
  // rifts in every era
  for (const era of ['ww', 'rome', 'viking', 'egypt', 'japan', 'future']) {
    await ev(() => CS.UI.closeAll());
    await ev((era) => CS.Game.act('demo', (S) => { S.phase = 'night'; S.day_.riftDone = false; S.crystal = Math.max(S.crystal, 10); S.clawLv = 4; return { ok: true }; }), era);
    await ev((era) => { CS.UI.local.era = era; CS.UI.local.rtype = 'standard'; CS.UI.local.ntab = 'rift'; CS.UI.mark(); }, era);
    await p.waitForTimeout(300);
    if (era === 'ww') await shot('09_night_prep');
    await p.click('[data-a="openRift"]'); await p.waitForTimeout(1500);
    await p.keyboard.press('Space'); await p.waitForTimeout(700);
    await shot('10_rift_' + era);
    await p.keyboard.press('Space'); await p.waitForTimeout(2600);
    await ev((era) => {
      const S = CS.Game.S; if (S.rift && S.rift.pending) CS.Rift.commit();
      if (era === 'future') for (let i = 0; i < 6; i++) { const R = CS.Game.S.rift, tg = CS.Rift.activeTargets(R)[0]; if (!tg) break; if (CS.Rift.press(tg.tid, i === 4 ? 0.62 : 0.5).ok) CS.Rift.commit(); }
      if (CS.Game.S.phase === 'rift') CS.Rift.finish();
    }, era);
    await p.waitForTimeout(500);
    if (era === 'future') await shot('11_night_summary');
  }
}

(async () => {
  const browser = await chromium.launch();
  const out = [];
  for (const vp of VIEWPORTS) {
    const t = Date.now();
    const r = await runViewport(browser, vp);
    const pass = r.checks.filter((c) => c.ok).length;
    console.log(`${pass === r.checks.length ? 'PASS' : 'FAIL'} ${r.name}: ${pass}/${r.checks.length} checks (${((Date.now() - t) / 1000).toFixed(0)}s)`);
    out.push(r);
  }
  await browser.close();
  fs.writeFileSync(path.join(__dirname, 'e2e_results.json'), JSON.stringify({ date: new Date().toISOString(), runs: out }, null, 1));
  process.exit(out.every((r) => r.checks.every((c) => c.ok)) ? 0 : 1);
})();
