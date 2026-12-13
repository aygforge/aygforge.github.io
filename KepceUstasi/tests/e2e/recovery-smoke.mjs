// Phase 00 (V1.4.9 VC18 source recovery) browser smoke on the TEST build (npm run build:test).
// Checks: cosmetics shop tabs + item page + wardrobe (TR & EN, 360x640), regular outfit + signature shot in battle,
// the shared result exit gate (failing ad never blocks, is not counted, double tap = one transition),
// audio muted while the page is hidden, and that a release build ignores ?dev=1.
// No real ads: the browser has no GameAds plugin; a fake "native" Capacitor only makes the gate try (and fail).
// Usage: npm run build:test && npm run build -- --outDir dist-release && node tests/e2e/recovery-smoke.mjs
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/recovery');
mkdirSync(OUT, { recursive: true });
const serve = (dir, port) => spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--outDir', dir, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
const servers = [serve('dist', 4192)];
if (existsSync(join(ROOT, 'dist-release'))) servers.push(serve('dist-release', 4193));
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };

for (const lang of ['tr', 'en']) {
  const p = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:4192/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await p.evaluate(() => {
    const { app } = window.__KEPCE__;
    app.save.settings.langChosen = true;
    app.save.tips = 20000;
    app.save.cosmetics ||= { owned: {}, equipped: {} };
    // a V1.4.x player who bought a now-withdrawn apron: must be refunded once on menu create
    app.save.cosmetics.owned.regular_apron_grill = { at: 1, source: 'base_shop' };
    app.persist();
    window.__KEPCE__.menu.scene.restart();
  });
  await p.waitForTimeout(900);
  const s = (n) => p.screenshot({ path: join(OUT, `${lang}-${n}.png`) });
  const tipsAfterRefund = await p.evaluate(() => window.__KEPCE__.app.save.tips);
  report(tipsAfterRefund === 20750, `[${lang}] withdrawn apron refunded (tips ${tipsAfterRefund})`);
  await s('menu');
  for (const tab of ['cosmetics', 'gold', 'premium']) {
    await p.evaluate((t) => window.__KEPCE__.menu.openShop(t), tab);
    await p.waitForTimeout(400);
    await s(`shop-${tab}`);
  }
  await p.evaluate(() => window.__KEPCE__.menu.openBaseItem('regular_outfit_ninja', 'outfit', 0));
  await p.waitForTimeout(400);
  await s('item-ninja');
  // buy + equip through the real item-page path is button driven; the purchase rule itself is unit-tested,
  // here we grant + equip through the save and check the screens and the battle render
  await p.evaluate(() => {
    const { app } = window.__KEPCE__;
    const c = app.save.cosmetics;
    c.owned.regular_outfit_ninja = { at: Date.now(), source: 'base_shop' };
    c.owned.regular_ladle_gold = { at: Date.now(), source: 'base_shop' };
    c.equipped.outfit = 'regular_outfit_ninja';
    c.equipped.ladle = 'regular_ladle_gold';
    app.persist();
    window.__KEPCE__.menu.scene.restart();
  });
  await p.waitForTimeout(900);
  await p.evaluate(() => window.__KEPCE__.menu.openWardrobe(null, 'outfit'));
  await p.waitForTimeout(500);
  await s('wardrobe-outfit');
  const chefTex = await p.evaluate(() => window.__KEPCE__.menu.baseChef?.texture?.key);
  report(chefTex === 'regular_outfit_ninja', `[${lang}] menu chef wears the outfit texture (${chefTex})`);

  // battle: signature shot
  await p.evaluate(() => { window.__KEPCE__.menu.closeOverlay(); window.__KEPCE__.menu.playLevel(1); });
  await p.waitForFunction(() => window.__KEPCE__?.controller, null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  let seen = new Set();
  for (let i = 0; i < 30 && !seen.has('regular_signature_ninja'); i++) {
    const ph = await p.evaluate(() => window.__KEPCE__.controller.phase);
    if (ph === 'SWING_WAIT') await p.mouse.click(180, 520);
    if (ph === 'SKILL_CHOICE') await p.evaluate(() => { const c = window.__KEPCE__.controller; window.__v18pick(); });
    await p.waitForTimeout(120);
    const keys = await p.evaluate(() => window.__KEPCE__.scene.children.list.map((o) => o.texture?.key).filter(Boolean));
    seen = new Set([...seen, ...keys]);
    if (seen.has('regular_signature_ninja')) await s('battle-signature');
  }
  report(seen.has('regular_signature_ninja'), `[${lang}] ninja signature shot rendered in battle`);

  // result gate: interstitial is due, ad layer "native" but failing -> one transition, not counted
  await p.evaluate(() => {
    const { app } = window.__KEPCE__;
    app.save.monet = { ...(app.save.monet || {}), completedRuns: 6, sinceInterstitial: 3, lastInterstitialAt: 0 };
    const c = window.__KEPCE__.controller;
    c.run.chef.hp = 0;
    c.finish(false);
  });
  await p.waitForTimeout(2600);
  await s('result');
  const gate = await p.evaluate(async () => {
    const sc = window.__KEPCE__.scene;
    const real = window.Capacitor;
    window.Capacitor = { ...real, isNativePlatform: () => true, isPluginAvailable: (n) => n === 'GameAds' || real?.isPluginAvailable?.(n) };
    let starts = 0;
    const orig = sc.scene.start.bind(sc.scene);
    sc.scene.start = (...a) => { starts++; return orig(...a); };
    const a = sc.toMenu();
    const b2 = sc.toMenu(); // double tap
    await Promise.all([a, b2]);
    window.Capacitor = real;
    const m = window.__KEPCE__.app.save.monet;
    return { starts, last: m.lastInterstitialAt, since: m.sinceInterstitial };
  });
  await p.waitForTimeout(800);
  const inMenu = await p.evaluate(() => window.__KEPCE__.game.scene.isActive('Menu'));
  report(gate.starts === 1 && gate.last === 0 && gate.since >= 3 && inMenu, `[${lang}] result exit gate: failed ad not counted, one transition ${JSON.stringify(gate)} menu=${inMenu}`);
  // audio (menu, after the gate; hiding the page also auto-pauses a battle): hidden page mutes, visible again unmutes
  const mute = await p.evaluate(async () => {
    const g = window.__KEPCE__.game;
    // read the value AudioService writes (Phaser's getter reads the gain node, which does not update while the
    // context is suspended on hide)
    let last;
    const proto = Object.getPrototypeOf(g.sound);
    const d = Object.getOwnPropertyDescriptor(proto, 'mute') || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(proto), 'mute');
    Object.defineProperty(g.sound, 'mute', { configurable: true, get: () => last, set: (v) => { last = v; d.set.call(g.sound, v); } });
    const set = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); };
    set(true);
    await new Promise((r) => setTimeout(r, 50));
    const hidden = g.sound.mute;
    set(false);
    await new Promise((r) => setTimeout(r, 50));
    return { hidden, visible: g.sound.mute };
  });
  report(mute.hidden === true && mute.visible === false, `[${lang}] background mute ${JSON.stringify(mute)}`);

  report(errs.length === 0, `[${lang}] no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await p.close();
}

if (servers.length > 1) {
  const p = await b.newPage({ viewport: { width: 360, height: 640 } });
  await v18Auto(p);
  await p.goto('http://localhost:4193/?dev=1&seed=1');
  await p.waitForTimeout(4000);
  const hooks = await p.evaluate(() => typeof window.__KEPCE__);
  report(hooks === 'undefined', `release build ignores ?dev=1 (window.__KEPCE__ ${hooks})`);
  await p.close();
} else console.log('NOT RUN release ?dev lock (dist-release missing)');
await b.close();
for (const s of servers) s.kill();
process.exit(fails ? 1 : 0);
