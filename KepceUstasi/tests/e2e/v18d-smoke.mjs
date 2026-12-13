// V1.8-D browser smoke on the TEST build (npm run build:test): TR 360×640 and EN 412×915.
// Checks: an episode 8 level spawns the new special variants with real sprites; the card screen shows the next wave as
// a mini map (one icon per enemy, role badges) inside the screen; the densest legal build (every ability at Special,
// 8 enemies, 14 real shots) resolves without losing shots, within bounded texts / effects / tweens; frame and round
// times are recorded (headless Chromium on this machine — not a phone measurement). No ads / purchases are touched.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v18d');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4199', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`);
};
const perfOut = {};
const settle = (p, t = 40000) => p.waitForFunction(() => ['SWING_WAIT', 'SKILL_CHOICE', 'BOSS_RESULT', 'GAME_OVER'].includes(window.__KEPCE__.controller?.phase), null, { timeout: t }).catch(() => {});

for (const [lang, vw, vh] of [['tr', 360, 640], ['en', 412, 915]]) {
  const tag = `${lang}-${vw}x${vh}`;
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const S = (fn, arg) => p.evaluate(fn, arg);
  const shot = (n) => p.screenshot({ path: join(OUT, `${tag}-${n}.png`) });
  await p.goto('http://localhost:4199/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await S((lang) => {
    const { app } = window.__KEPCE__;
    app.save.settings.languageChosen = true;
    app.save.settings.language = lang;
    app.save.tutorialDone = true;
    for (let l = 1; l <= 79; l++) app.save.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    app.save.stageProgress.highestUnlocked = 80;
    app.persist();
  }, lang);
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  // 1) L75 (episode 8 soft wall): Winged Tomato + Ram Potato with their own sprites
  await S(() => { window.__KEPCE__.controller = null; window.__KEPCE__.menu.playLevel(75); });
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.phase === 'SWING_WAIT', null, { timeout: 30000 });
  await S(() => { window.__V18_MANUAL = true; });
  // jump to wave 2, where the new variants live
  await S(() => {
    const c = window.__KEPCE__.controller;
    for (const e of c.run.enemies) if (!e.dead) { e.hp = 0; e.dead = true; }
    c.run.yellowStars = 2;
    c.run.afterChoice = 'nextWave';
    c.enterSkillChoice('wave');
  });
  await p.waitForTimeout(500);
  const pv = await S(() => {
    const K = window.__KEPCE__;
    const c = K.controller;
    const o = K.scene.overlay;
    const L = K.scene.L;
    let maxY = 0;
    let minY = 1e9;
    for (const ch of o.list) {
      const bnd = ch.getBounds?.();
      if (bnd && bnd.height < L.H) { maxY = Math.max(maxY, bnd.bottom); minY = Math.min(minY, bnd.top); }
    }
    const imgs = o.list.filter((x) => x.type === 'Image').map((x) => x.texture.key);
    return { layout: c.run.offer?.preview?.layout || [], imgs, maxY, minY, H: L.H, txt: o.list.filter((x) => x.type === 'Text').map((x) => x.text).join(' | ') };
  });
  const enemyIcons = pv.imgs.filter((k) => pv.layout.some(([t]) => t === k || k.startsWith(t)));
  report(pv.layout.length > 0 && enemyIcons.length >= pv.layout.length - 1, `[${tag}] card screen mini map: ${pv.layout.length} enemies, ${enemyIcons.length} icons`);
  report(pv.layout.some(([, , , role]) => ['flyer', 'charger', 'ranged'].includes(role)) && pv.imgs.some((k) => k.startsWith('ico_')), `[${tag}] special enemies carry a role badge`);
  report(pv.txt.includes(lang === 'en' ? 'enemies' : 'düşman'), `[${tag}] enemy count label`);
  report(pv.minY >= 0 && pv.maxY <= pv.H + 1, `[${tag}] card screen fits the screen (${Math.round(pv.minY)}–${Math.round(pv.maxY)} of ${pv.H})`);
  await shot('01-preview-map');
  await S(() => window.__v18pick());
  await p.waitForFunction(() => window.__KEPCE__.controller.run.wave === 2 && window.__KEPCE__.controller.phase === 'SWING_WAIT', null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(600);
  const sp = await S(() => {
    const K = window.__KEPCE__;
    const live = K.controller.run.enemies.filter((e) => !e.dead);
    return live.map((e) => ({ t: e.type, key: K.scene.views.get(e.id)?.spr?.texture?.key }));
  });
  const newOnes = sp.filter((x) => ['flying_tomato', 'charging_potato'].includes(x.t));
  report(newOnes.length > 0 && newOnes.every((x) => x.key && x.key.startsWith(x.t)), `[${tag}] new episode 8 variants on the field with own sprites ${JSON.stringify(newOnes)}`);
  await shot('02-new-variants');
  // 2) densest legal build: every ability at Special, 8 sturdy enemies, 14 real shots in one volley
  const dense = await S(async () => {
    const K = window.__KEPCE__;
    const c = K.controller;
    const sc = K.scene;
    for (const id of ['attack_damage', 'multishot', 'bounce', 'split_shot', 'crit_chance', 'crit_damage', 'frostbite', 'knockback', 'floor_is_lava', 'lifesteal', 'health_boost', 'recycling', 'spiked_armor', 'claw_size', 'star_power', 'power_duo']) c.run.skills[id] = { lv: 3, sp: true };
    for (const e of c.run.enemies) if (!e.dead) e.hp = e.maxHp = 900;
    c.run.pendingAmmo = Array.from({ length: 14 }, (_, i) => ({ oil: ['normal', 'big', 'bomb', 'cold', 'normal', 'normal', 'big'][i % 7], ballId: null, recycled: true }));
    sc.perf = null;
    const before = { shots: c.run.stats.shots || 0 };
    const t0 = performance.now();
    const ok = c.tap();
    const tapMs = performance.now() - t0;
    const heap0 = performance.memory?.usedJSHeapSize || 0;
    return { ok, tapMs, heap0, before };
  });
  const t0 = Date.now();
  await p.waitForFunction(() => window.__KEPCE__.controller.phase !== 'SWING_WAIT', null, { timeout: 10000 }).catch(() => {});
  await settle(p, 60000);
  const roundMs = Date.now() - t0;
  const res = await S(() => {
    const K = window.__KEPCE__;
    const c = K.controller;
    return { perf: K.scene.perf, capped: c.run.stats.cappedEvents || 0, phase: c.phase, heap: performance.memory?.usedJSHeapSize || 0, liveTexts: K.scene.ftLive?.length || 0, pool: K.scene.ftPool?.length || 0, fxPool: K.scene.fxPool?.length || 0 };
  });
  perfOut[tag] = { tapMs: +dense.tapMs.toFixed(2), roundMs, ...res.perf, capped: res.capped, heapMB: +((res.heap || 0) / 1048576).toFixed(1) };
  report(dense.ok && ['SWING_WAIT', 'SKILL_CHOICE', 'BOSS_RESULT', 'GAME_OVER'].includes(res.phase), `[${tag}] dense volley completed (${res.phase}) in ${roundMs} ms`);
  report(res.capped === 0, `[${tag}] no legal attack cancelled by a limit`);
  report(res.perf && res.perf.texts <= 26 && res.perf.tweens < 400 && res.perf.objects < 900, `[${tag}] bounded visuals ${JSON.stringify(res.perf)}`);
  report(res.pool > 0 || res.fxPool > 0, `[${tag}] pooled texts / effects reused (text pool ${res.pool}, fx pool ${res.fxPool})`);
  await shot('03-after-dense');
  await S(() => { window.__V18_MANUAL = false; });
  report(errs.length === 0, `[${tag}] no page errors${errs.length ? `: ${errs.slice(0, 3).join(' | ')}` : ''}`);
  await p.close();
}
await b.close();
srv.kill();
writeFileSync(join(OUT, 'perf.json'), JSON.stringify(perfOut, null, 1));
console.log('perf', JSON.stringify(perfOut));
console.log(fails ? `V1.8-D smoke: ${fails} FAIL` : 'V1.8-D smoke: ALL PASS');
process.exit(fails ? 1 : 0);
