// Run after npm run build:test, in a Playwright environment, as in the v15 browser checks.
// Only local dist bytes are served, with fresh isolated browser storage. No ad or billing calls.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { resolve, sep } from 'node:path';
import { v18Auto } from './v18-auto.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const dist = fileURLToPath(new URL('../../dist', import.meta.url));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [locale, width, height] of [
    ['tr-TR', 360, 640],
    ['en-US', 412, 915],
  ]) {
    const p = await browser.newPage({ viewport: { width, height }, locale, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await v18Auto(p);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await p.route('**/*', (route) => {
      const u = new URL(route.request().url());
      const file = resolve(dist, '.' + (u.pathname === '/' ? '/index.html' : u.pathname));
      if (u.origin !== 'http://localhost:4187' || !file.startsWith(dist + sep)) return route.abort();
      return route.fulfill({ path: file });
    });
    p.setDefaultTimeout(12000);
    const ready = () => p.waitForFunction(() => window.__KEPCE__?.menu?.homeC?.active && __KEPCE__.game.scene.isActive('Menu'));
    await p.goto('http://localhost:4187/?dev=1');
    await ready();
    const H = await p.evaluate(() => __KEPCE__.menu.H);
    const tap = async (x, y) => {
      await p.touchscreen.tap((width * x) / 540, (height * y) / H);
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    };
    const overlay = () => p.evaluate(() => !!__KEPCE__.menu.overlay);
    const close = () => p.evaluate(() => __KEPCE__.menu.closeOverlay());
    await tap(270, (H - 470) / 2 - 20 + (locale.startsWith('tr') ? 190 : 314));
    assert.equal(await overlay(), false);
    for (const [x, y] of [
      [503, 34],
      [399, 34],
      [185, 92],
      [60, H - 330],
      [60, H - 249],
      [60, H - 168],
      [480, H - 330],
      [480, H - 249],
      [480, H - 168],
      [54, H - 52],
      [378, H - 52],
      [486, H - 52],
    ]) {
      await tap(x, y);
      assert.equal(await overlay(), true, 'Open ' + x + ',' + y);
      await close();
    }
    await tap(493, 201);
    assert.equal(await p.evaluate(() => __KEPCE__.menu.viewEp), 2);
    await tap(270, H - 200);
    assert.equal(await p.evaluate(() => __KEPCE__.menu.viewEp), 1);
    await tap(88, H - 422);
    assert.equal(await p.evaluate(() => __KEPCE__.menu.selLevel), 1);
    await tap(162, H - 50);
    const tradeY = 676 + 0.705 * (H - 960);
    await tap(397, tradeY);
    assert.equal(await p.evaluate(() => __KEPCE__.app.save.equipLevels.weapon), 0);
    const ty = 211 + 0.155 * (H - 960);
    for (const [i, key] of ['weapon', 'ladle', 'apron', 'pan'].entries()) {
      await tap(78 + i * 128, ty);
      assert.equal(await p.evaluate(() => __KEPCE__.menu.gearSlot), key);
    }
    await tap(42, 37);
    assert.equal(await overlay(), false);
    // An existing player with enough materials for one enhancement and a quality upgrade.
    await p.evaluate(() => {
      const { app, menu } = __KEPCE__,
        s = app.save;
      for (let i = 1; i <= 10; i++) s.stageProgress.levels[i] = { stars: 2, cleared: true, plays: 1 };
      s.stageProgress.highestUnlocked = 11;
      s.p02.celebrated = [1];
      s.tutorialDone = true;
      s.settings.lowMotion = true;
      s.tips = 10000;
      s.currencyParts = 1000;
      s.equipLevels.ladle = 4;
      app.persist();
      menu.rebuildHome();
    });
    await tap(162, H - 52);
    await tap(206, ty);
    await tap(397, tradeY);
    await tap(143, tradeY);
    const record = () =>
      p.evaluate(() => {
        const s = __KEPCE__.app.save;
        return [s.equipment.ladle, s.equipLevels.ladle, s.tips, s.currencyParts, s.stageProgress.highestUnlocked];
      });
    const upgraded = await record();
    assert.deepEqual(upgraded.slice(0, 2), ['uncommon', 5]);
    assert.equal(upgraded[4], 11);
    await p.reload();
    await ready();
    assert.deepEqual(await record(), upgraded);
    await tap(162, H - 52);
    await tap(270, H - 52);
    assert.equal(await overlay(), false);
    assert.equal(await p.evaluate(() => __KEPCE__.menu.homeTw.length), 0);
    await tap(48, 201);
    await tap(192, H - 422);
    assert.equal(await p.evaluate(() => __KEPCE__.menu.selLevel), 4);
    const energy = () => p.evaluate(() => __KEPCE__.app.save.energy.value);
    const before = await energy();
    const battle = () => p.waitForFunction(() => __KEPCE__.game.scene.isActive('Game') && __KEPCE__.controller?.phase === 'SWING_WAIT');
    await tap(270, H - 200);
    await battle();
    assert.equal(await energy(), before - 5);
    await tap(506, 28);
    await tap(270, H / 2 + 62);
    await ready();
    assert.equal(await p.evaluate(() => __KEPCE__.app.save.activeRun.chapterId), 'L4');
    await tap(270, H - 200);
    await battle();
    assert.equal(await energy(), before - 5);
    assert.deepEqual(errors, []);
    console.log('PASS', locale, width, height, 'navigation, locked, gear, persist, low motion, battle, save and resume');
    await p.close();
  }
} finally {
  await browser.close();
}
