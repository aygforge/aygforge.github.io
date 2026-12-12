// V1.5 Phase 06 browser smoke on the TEST build (npm run build:test), TR + EN, 360x640 and 412x915.
// Web: real-money products show no price and cannot be bought. Then a MOCK Google Play bridge (NOT a real purchase,
// nothing is sent to Google): localized price, pending / cancelled / failed = nothing granted, success = one grant +
// consume, Chef Growth Pack claim, delivery of a purchase finished while the app was closed (once), events tab.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v15p06');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4198', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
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
  await p.goto('http://localhost:4198/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await S(() => {
    const { app } = window.__KEPCE__;
    app.save.settings.languageChosen = true; app.save.tutorialDone = true;
    for (let l = 1; l <= 30; l++) app.save.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    app.save.stageProgress.highestUnlocked = 31;
    app.persist();
  });
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  const open = async (tab, cat = 'all', n = null) => { await S(([t, c]) => window.__KEPCE__.menu.openShop(t, c), [tab, cat]); await p.waitForTimeout(400); if (n) await shot(n); };

  // ---- web build: no billing -> no price, no purchase
  await open('packs', 'offers', '01-packs-web');
  const web = await texts(p, 'menu');
  report(web.includes(T('Play sürümünde', 'Play version')) && !/[₺$]\s?\d/.test(web) && (await btn(p, T('Play sürümünde', 'Play version'), 'menu', false)) === 'disabled',
    `[${tag}] web: no price, purchase disabled`);
  report(web.includes(T('Başlangıç Paketi', 'Starter Pack')) && web.includes(T('Şef Gelişim Paketi', 'Chef Growth Pack')) && web.includes(T('Reklamsız', 'No Ads')), `[${tag}] offers listed`);

  // ---- MOCK Google Play bridge (unit stand-in: NOT a real purchase)
  await S(() => {
    const K = window.__KEPCE__;
    const m = window.__bill = { next: 'purchased', n: 0, finished: [], owned: [] };
    const prices = { tip_pack: '₺34,99', tip_pack_medium: '₺99,99', tip_pack_large: '₺169,99', chef_growth_pack: '₺169,99', remove_ads: '₺99,99', starter_pack: '₺69,99', energy_pack_small: '₺34,99' };
    K.billing.getPlugin = () => ({
      initialize: async () => ({ status: 'ready' }),
      getProducts: async ({ ids }) => ({ status: 'ok', products: ids.filter((id) => prices[id]).map((id) => ({ id, price: prices[id] })) }),
      purchase: async ({ productId }) => (m.next === 'purchased' ? { state: 'purchased', token: `mock-${productId}-${m.n++}` } : { state: m.next }),
      finish: async ({ token, consumable }) => { m.finished.push([token, consumable]); return { status: 'ok' }; },
      queryPurchases: async () => ({ status: 'ok', purchases: m.owned }),
      addListener: async () => ({ remove() {} }),
    });
    K.billing.prices = new Map();
  });
  await open('packs', 'tips');
  await p.waitForTimeout(400);
  await shot('02-packs-tips');
  const t0 = await S(() => window.__KEPCE__.app.save.tips);
  report((await btn(p, '₺34,99', 'menu', false)) === 'enabled', `[${tag}] localized price from the store`);
  for (const state of ['pending', 'cancelled', 'failed']) {
    await S((s) => (window.__bill.next = s), state);
    await btn(p, '₺34,99');
    await p.waitForTimeout(500);
    const t = await S(() => [window.__KEPCE__.app.save.tips, window.__bill.finished.length]);
    report(t[0] === t0 && t[1] === 0, `[${tag}] ${state}: nothing granted ${JSON.stringify(t)}`);
    if (state === 'pending') await shot('03-pending-toast');
    await open('packs', 'tips');
    await p.waitForTimeout(300);
  }
  await S(() => (window.__bill.next = 'purchased'));
  await btn(p, '₺34,99');
  await p.waitForTimeout(600);
  const t1 = await S(() => [window.__KEPCE__.app.save.tips, window.__bill.finished, window.__KEPCE__.app.save.iap.tokens.length]);
  report(t1[0] > t0 && t1[1].length === 1 && t1[1][0][1] === true && t1[2] === 1, `[${tag}] success: granted once, consumed ${JSON.stringify([t1[0] - t0, t1[1]])}`);
  await shot('04-after-buy');

  // ---- Chef Growth Pack: buy (offers) -> 3 finished episodes claimable
  await open('packs', 'offers');
  await p.waitForTimeout(300);
  await btn(p, '₺169,99');
  await p.waitForTimeout(600);
  const g = await S(() => window.__KEPCE__.app.save.iap.entitlements.includes('chef_growth_pack'));
  await open('growth', 'all', '05-growth');
  const tg = await S(() => window.__KEPCE__.app.save.tips);
  await btn(p, T('AL', 'CLAIM'));
  await p.waitForTimeout(700);
  const tg2 = await S(() => [window.__KEPCE__.app.save.tips, window.__KEPCE__.app.save.iap.growthClaimed]);
  report(g && tg2[0] > tg && JSON.stringify(tg2[1]) === '[1]', `[${tag}] growth pack owned, episode 1 claimed once ${JSON.stringify(tg2[1])}`);
  await shot('06-growth-claimed');

  // ---- a purchase finished while the app was closed is delivered on the menu (once)
  const e0 = await S(() => window.__KEPCE__.app.save.energy.value);
  await S(() => (window.__bill.owned = [{ productId: 'energy_pack_small', token: 'closed-1', state: 'purchased', acknowledged: false }]));
  const sy1 = await S(() => window.__KEPCE__.storeFlow.syncPurchases(window.__KEPCE__.app).then((r) => r.granted.length));
  const sy2 = await S(() => window.__KEPCE__.storeFlow.syncPurchases(window.__KEPCE__.app).then((r) => r.granted.length));
  const e1 = await S(() => window.__KEPCE__.app.save.energy.value);
  report(sy1 === 1 && sy2 === 0 && e1 === e0 + 40, `[${tag}] closed-app purchase delivered once (+40 energy) ${JSON.stringify([sy1, sy2, e0, e1])}`);

  // ---- events tab: the approved event stays configured as before (disabled)
  await S(() => window.__KEPCE__.menu.openEventsTab());
  await p.waitForTimeout(400);
  await shot('07-events');
  // ---- home: the shop badge only for a real claimable growth reward
  await S(() => window.__KEPCE__.menu.closeOverlay?.());
  await S(() => window.__KEPCE__.menu.rebuildHome?.());
  await p.waitForTimeout(300);
  await shot('08-home');
  report(errs.length === 0, `[${tag}] no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
