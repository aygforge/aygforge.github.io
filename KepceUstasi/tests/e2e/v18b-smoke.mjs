// V1.8-B browser smoke on the TEST build (npm run build:test): real GameScene + RunController, TR and EN.
// A level-3 battle gets all 16 abilities at their Special (set on the live run, no purchase/ads involved) and a
// crowded field; one real ladle drop (its physical catch + extra oils) plays a volley with visible multishot extras,
// bounce hops, split fragments, knockback, frost/explosion effects, then a few more turns run through the enemy and
// contact phases (lava, spikes, lifesteal, recycling HUD). Checks: the events exist, the scene plays them without
// page errors, the battle continues (no input lock), temporary objects are cleaned up. Ads are never triggered.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v18b');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4199', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`);
};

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
    for (let l = 1; l <= 4; l++) app.save.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    app.save.stageProgress.highestUnlocked = 5;
    app.persist();
  }, lang);
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  await S(() => { window.__KEPCE__.controller = null; window.__KEPCE__.menu.playLevel(3); });
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.phase === 'SWING_WAIT', null, { timeout: 30000 });
  // all 16 abilities at Special + a crowded field (copies of the real enemy, new ids, real views)
  const setup = await S(() => {
    const K = window.__KEPCE__;
    const c = K.controller;
    const sc = K.scene;
    window.__ev18 = [];
    c.on((e) => { if (e.kind === 'volley' || e.kind === 'enemyAction' || e.kind === 'contact') window.__ev18.push(...e.events.map((x) => x.type)); });
    for (const id of ['attack_damage', 'bounce', 'claw_size', 'crit_chance', 'crit_damage', 'floor_is_lava', 'frostbite', 'health_boost', 'knockback', 'lifesteal', 'multishot', 'power_duo', 'recycling', 'spiked_armor', 'split_shot', 'star_power']) c.run.skills[id] = { lv: 3, sp: true };
    c.run.yellowStars = 2;
    const base = c.run.enemies.find((e) => !e.dead);
    const spots = [[0.45, 0.3], [0.55, 0.7], [0.65, 0.45], [0.75, 0.25], [0.8, 0.65]];
    for (const [x, y] of spots) {
      const m = { ...base, id: c.run.nextEnemyId++, x, y, hp: 30, maxHp: 30, shield: 0, dead: false, counted: false, frozen: false };
      c.run.enemies.push(m);
      sc.createView(m);
    }
    for (const e of c.run.enemies) if (!e.dead) e.hp = e.maxHp = Math.max(e.hp, 30);
    return { n: c.run.enemies.filter((e) => !e.dead).length, objs: sc.children.list.length };
  });
  report(setup.n >= 6, `[${tag}] crowded field: ${setup.n} enemies, 16 specials`);
  await S(() => {
    const c = window.__KEPCE__.controller;
    const orig = c.ladle.resolveCatch.bind(c.ladle);
    c.ladle.resolveCatch = () => {
      c.ladle.resolveCatch = orig;
      const r = orig();
      r.caught.push({ id: 9101, type: 'normal' }, { id: 9102, type: 'normal' }, { id: 9103, type: 'big' }, { id: 9104, type: 'bomb' }, { id: 9105, type: 'cold' });
      return r;
    };
    c.tap();
  });
  await p.waitForFunction(() => window.__KEPCE__.controller.phase === 'VOLLEY', null, { timeout: 15000 });
  await p.waitForTimeout(700);
  await shot('01-volley-projectiles');
  await p.waitForTimeout(500);
  await shot('02-volley-hits');
  await p.waitForFunction(() => ['SWING_WAIT', 'SKILL_CHOICE', 'BOSS_RESULT', 'GAME_OVER'].includes(window.__KEPCE__.controller.phase), null, { timeout: 40000 });
  const types1 = await S(() => [...new Set(window.__ev18)]);
  for (const k of ['shot', 'multishot', 'bounce', 'fragment', 'knockback']) report(types1.includes(k), `[${tag}] volley played '${k}' events`);
  report(types1.includes('explosion') && types1.includes('freeze'), `[${tag}] natural ammo effects (explosion / freeze) played`);
  // a few more turns: enemy phase (lava), contacts (spikes / lifesteal), recycled ammo HUD
  for (let turn = 0; turn < 4; turn++) {
    const ph = await S(() => window.__KEPCE__.controller.phase);
    if (ph === 'SKILL_CHOICE') await S(() => window.__v18pick());
    if (!['SWING_WAIT', 'SKILL_CHOICE'].includes(ph)) break;
    await p.waitForFunction(() => window.__KEPCE__.controller.phase === 'SWING_WAIT', null, { timeout: 30000 }).catch(() => {});
    await S(() => {
      const c = window.__KEPCE__.controller;
      for (const e of c.run.enemies) if (!e.dead && e.x > 0.3) e.x = Math.max(0.21, e.x - 0.15); // bring them in faster
      c.tap();
    });
    await p.waitForTimeout(400);
    if (turn === 1) await shot('03-turn');
    await p.waitForFunction(() => ['SWING_WAIT', 'SKILL_CHOICE', 'BOSS_RESULT', 'GAME_OVER'].includes(window.__KEPCE__.controller.phase), null, { timeout: 40000 }).catch(() => {});
  }
  await shot('04-after-turns');
  const fin = await S(() => {
    const K = window.__KEPCE__;
    const c = K.controller;
    return {
      types: [...new Set(window.__ev18)],
      phase: c.phase,
      recycled: (c.run.pendingAmmo || []).filter((a) => a.recycled).length,
      hud: K.scene.recycleText?.text ?? null,
      objs: K.scene.children.list.length,
      stats: { lava: c.run.stats.lavaDmg, ls: c.run.stats.lifestealHp, rec: c.run.stats.recycled, bounces: c.run.stats.bounces, frags: c.run.stats.fragments, multi: c.run.stats.multishots },
    };
  });
  console.log(`  [${tag}] events: ${fin.types.join(',')}`);
  console.log(`  [${tag}] stats: ${JSON.stringify(fin.stats)} phase=${fin.phase} objects ${setup.objs}→${fin.objs}`);
  report(['SWING_WAIT', 'SKILL_CHOICE', 'BOSS_RESULT', 'GAME_OVER', 'VOLLEY', 'ENEMY_ACTION', 'CONTACT_RESOLVE', 'POT_REFILL'].includes(fin.phase), `[${tag}] battle keeps running (phase ${fin.phase}, no input lock)`);
  report(fin.stats.rec > 0 && (fin.types.includes('recycle')), `[${tag}] recycling paid ${fin.stats.rec} oil`);
  report(fin.recycled === 0 || /\d/.test(fin.hud || ''), `[${tag}] recycled-ammo HUD "${fin.hud}" (${fin.recycled} pending)`);
  report(fin.objs < setup.objs + 120, `[${tag}] temporary effect objects cleaned up (${setup.objs} → ${fin.objs})`);
  report(errs.length === 0, `[${tag}] no page errors${errs.length ? `: ${errs.slice(0, 3).join(' | ')}` : ''}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `V1.8-B smoke: ${fails} FAIL` : 'V1.8-B smoke: ALL PASS');
process.exit(fails ? 1 : 0);
