// Winter Fest 2027 tarayıcı smoke testi (debug test derlemesi üzerinde, gerçek sahneler):
// debug override ile etkinliği aç → merkez / harita / mağaza / görevler / gardırop → L1 (Altın Çan) ve L5 (boss) → Asset Preview.
// Kullanım: npm run build:eventdebug && node tests/e2e/winterfest-smoke.mjs <ekran-görüntüsü-klasörü> [en-US|tr-TR]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { v18Auto } from './v18-auto.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('../..', import.meta.url).pathname;
const OUT = process.argv[2] || 'reports/winterfest';
const LOC = process.argv[3] || 'tr-TR';
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [ROOT + 'node_modules/vite/bin/vite.js', 'preview', '--outDir', 'dist-eventdebug', '--port', '4190', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
const [VW, VH] = (process.argv[4] || '390x844').split('x').map(Number);
const ctx = await b.newContext({ viewport: { width: VW, height: VH }, locale: LOC });
const p = await ctx.newPage();
await v18Auto(p);
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const shot = (n) => p.screenshot({ path: `${OUT}/${LOC}_${n}.png` });
await p.goto('http://localhost:4190/?dev=1');
await p.waitForFunction(() => window.__KEPCE__?.menu);
// a mid-game save: L30 cleared, language chosen; then the debug override turns the event on
await p.evaluate((lang) => {
  const { app } = window.__KEPCE__;
  for (let l = 1; l <= 30; l++) app.save.stageProgress.levels[l] = { cleared: true, stars: 2, plays: 1 };
  app.save.stageProgress.highestUnlocked = 31;
  app.save.settings.language = lang;
  app.save.settings.languageChosen = true;
  app.persist();
  localStorage.setItem('kepceUstasi.debug.events', JSON.stringify({ winter_fest_2027: 'active' }));
}, LOC.startsWith('tr') ? 'tr' : 'en');
await p.reload();
await p.waitForFunction(() => window.__KEPCE__?.menu?.scene?.isActive());
await p.waitForTimeout(900);
await shot('01_menu');
// open the hub through the real entry button
await p.evaluate(async () => {
  const m = window.__KEPCE__.menu;
  const btn = [...m.children.list, ...(m.homeC?.list || [])].find((o) => o.label && /ETKİNLİK|EVENT/.test(o.label.text));
  btn.emit('pointerdown', null, 0, 0, null);
  btn.emit('pointerup', null, 0, 0, null);
});
await p.waitForTimeout(600);
await shot('02_hub');
const tapLabel = async (re) => {
  const ok = await p.evaluate((src) => {
    const m = window.__KEPCE__.menu;
    const all = m.overlay ? m.overlay.list : [...m.children.list, ...(m.homeC?.list || [])]; // V1.5 Phase 02: home buttons live in homeC
    const btn = all.find((o) => o.label && new RegExp(src).test(o.label.text));
    if (!btn) return false;
    btn.emit('pointerdown', null, 0, 0, null);
    btn.emit('pointerup', null, 0, 0, null);
    return true;
  }, re);
  await p.waitForTimeout(600);
  return ok;
};
await tapLabel('MAĞAZA|SHOP');
await shot('03_shop');
await p.evaluate(() => {
  const { app } = window.__KEPCE__;
  app.save.events.winter_fest_2027.snowflakes = 300;
  app.persist();
});
await p.evaluate(() => window.__KEPCE__.menu.closeOverlay());
await p.evaluate(() => {
  const m = window.__KEPCE__.menu;
  const btn = [...m.children.list, ...(m.homeC?.list || [])].find((o) => o.label && /ETKİNLİK|EVENT/.test(o.label.text));
  btn.emit('pointerdown', null, 0, 0, null);
  btn.emit('pointerup', null, 0, 0, null);
});
await p.waitForTimeout(400);
await tapLabel('MAĞAZA|SHOP');
const bought = await tapLabel('SATIN AL|BUY');
await shot('04_shop_bought');
await tapLabel('KUŞAN|EQUIP');
await p.evaluate(() => window.__KEPCE__.menu.closeOverlay());
await p.evaluate(() => { const m = window.__KEPCE__.menu; const b2 = [...m.children.list, ...(m.homeC?.list || [])].find((o) => o.label && /ETKİNLİK|EVENT/.test(o.label.text)); b2.emit('pointerdown', null, 0, 0, null); b2.emit('pointerup', null, 0, 0, null); });
await p.waitForTimeout(400);
await tapLabel('GÖREVLER|QUESTS');
await shot('05_quests');
await p.evaluate(() => window.__KEPCE__.menu.closeOverlay());
await p.evaluate(() => { const m = window.__KEPCE__.menu; const b2 = [...m.children.list, ...(m.homeC?.list || [])].find((o) => o.label && /ETKİNLİK|EVENT/.test(o.label.text)); b2.emit('pointerdown', null, 0, 0, null); b2.emit('pointerup', null, 0, 0, null); });
await p.waitForTimeout(400);
await tapLabel('GARDIROP|WARDROBE');
await shot('06_wardrobe');
await p.evaluate(() => window.__KEPCE__.menu.closeOverlay());
await p.evaluate(() => { const m = window.__KEPCE__.menu; const b2 = [...m.children.list, ...(m.homeC?.list || [])].find((o) => o.label && /ETKİNLİK|EVENT/.test(o.label.text)); b2.emit('pointerdown', null, 0, 0, null); b2.emit('pointerup', null, 0, 0, null); });
await p.waitForTimeout(400);
await tapLabel('BÖLÜMLER|LEVELS');
await shot('07_levels');
await tapLabel('^1\\. ');
await p.waitForFunction(() => window.__KEPCE__?.controller?.phase === 'SWING_WAIT', null, { timeout: 20000 });
await p.waitForTimeout(600);
const lvl1 = await p.evaluate(() => { const c = window.__KEPCE__.controller; return { id: c.chapter.id, bellRate: c.chapter.bellRate, perm: c.run.perm.capacity, enemies: c.run.enemies.length }; });
for (let i = 0; i < 12; i++) {
  const ph = await p.evaluate(() => window.__KEPCE__.controller.phase);
  if (ph === 'SWING_WAIT') await p.mouse.click(VW / 2, VH * 0.82);
  if (ph === 'SKILL_CHOICE') await p.evaluate(() => { const c = window.__KEPCE__.controller; window.__v18pick(); });
  await p.waitForTimeout(450);
}
await shot('08_level1');
// bell + snowstorm (give the bells directly: the physics roll is random)
// wait for the next ladle swing (pick a card if a skill choice is open)
for (let i = 0; i < 60; i++) {
  const ph = await p.evaluate(() => window.__KEPCE__.controller.phase);
  if (ph === 'SWING_WAIT') break;
  if (ph === 'SKILL_CHOICE') await p.evaluate(() => { const c = window.__KEPCE__.controller; window.__v18pick(); });
  await p.waitForTimeout(300);
}
const storm = await p.evaluate(() => { const c = window.__KEPCE__.controller; c.run.bells = 3; const ok = c.useSnowstorm(); return { ok, frozen: c.run.enemies.filter((e) => !e.dead && e.frozen).length }; });
await p.waitForTimeout(500);
await shot('09_snowstorm');
await p.evaluate(() => { const c = window.__KEPCE__.controller; c.finish(true); });
await p.waitForTimeout(2800);
await shot('10_result');
const sf = await p.evaluate(() => window.__KEPCE__.app.save.events.winter_fest_2027.snowflakes);
// boss level 5 (unlocked by the debug panel action), check phases on screen
await p.evaluate(() => window.__KEPCE__.scene.scene.start('Menu'));
await p.waitForFunction(() => window.__KEPCE__?.menu?.scene?.isActive());
await p.evaluate(() => { localStorage.setItem('kepceUstasi.debug.events', JSON.stringify({ winter_fest_2027: 'active', 'winter_fest_2027:unlockAll': 'yes' })); const ev = window.__KEPCE__.app.save.events.winter_fest_2027; ev.highest = 10; window.__KEPCE__.app.persist(); });
await p.evaluate(() => window.__KEPCE__.menu.playEventLevel({ eventId: 'winter_fest_2027' }, 5));
await p.waitForFunction(() => window.__KEPCE__?.controller?.chapter?.level === 5 && window.__KEPCE__.controller.phase === 'SWING_WAIT', null, { timeout: 20000 });
await p.evaluate(() => { const c = window.__KEPCE__.controller; c.run.enemies.forEach((e) => (e.dead = true)); c.run.wave = c.chapter.waves.length; c.waveCleared(); });
await p.waitForTimeout(800);
await p.evaluate(() => { const c = window.__KEPCE__.controller; window.__v18pick(); });
await p.waitForTimeout(2500);
await p.evaluate(() => { const c = window.__KEPCE__.controller; const k = c.run.enemies.find((e) => e.type === 'winter_gingerbread_king'); if (k) k.hp = 50; });
for (let i = 0; i < 10; i++) {
  const ph = await p.evaluate(() => window.__KEPCE__.controller.phase);
  if (ph === 'SWING_WAIT') await p.mouse.click(VW / 2, VH * 0.82);
  await p.waitForTimeout(500);
}
await shot('11_boss');
const boss = await p.evaluate(() => { const c = window.__KEPCE__.controller; const k = c.run.enemies.find((e) => e.type === 'winter_gingerbread_king'); return k && { hp: k.hp, phases: k.phasesDone, minions: c.run.enemies.filter((e) => e.summonedBy === k.id).length }; });
// asset preview pages
await p.evaluate(() => window.__KEPCE__.scene.scene.start('AssetPreview'));
await p.waitForTimeout(800);
for (let pg = 0; pg < 5; pg++) {
  await shot(`12_preview_${pg}`);
  await p.evaluate(() => { const s = window.__KEPCE__.game.scene.getScene('AssetPreview'); s.go(1); });
  await p.waitForTimeout(600);
}
const ok = errs.length === 0 && bought && lvl1.bellRate > 0 && storm.ok && storm.frozen > 0 && sf >= 25 && boss && boss.phases.length >= 1;
console.log(JSON.stringify({ ok, bought, lvl1, storm, snowflakes: sf, boss, errors: errs.slice(0, 5) }));
await b.close();
srv.kill();
process.exit(ok ? 0 : 1);
