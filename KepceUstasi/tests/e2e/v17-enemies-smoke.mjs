// V1.7 browser battle smoke on the TEST build (npm run build:test): one real battle per new attack class at 360x640.
// The real GameScene / RunController play the turns (ladle taps through the controller); a V1.7 enemy with high HP is
// added to the live first wave next to its stop line so each class reaches its attack within a few turns.
// Checks: prep warning event + status icon, the attack resolved exactly once per attack turn (contact event with
// attack=shot/dive/charge), logical x never past the stop line, flying sprite drawn above its logical spot with a
// shadow, pause / resume, battle speed 2x, low-motion mode, scene shutdown, no page errors. TR and EN.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v17');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4198', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`);
};

const CASES = [
  { level: 14, type: 'salt_sniper', kind: 'ranged', attack: 'shot', x: 0.6, stop: 0.5 },
  { level: 24, type: 'flying_mushroom', kind: 'flying', attack: 'dive', x: 0.5, stop: 0.4, lowMotion: true },
  { level: 44, type: 'charging_olive', kind: 'charger', attack: 'charge', x: 0.6, stop: null, speed: 2 },
];

async function battle(p, c, tag) {
  const S = (fn, arg) => p.evaluate(fn, arg);
  await S(({ level, lowMotion, speed }) => {
    const K = window.__KEPCE__;
    K.app.save.settings.lowMotion = !!lowMotion;
    K.app.save.settings.animSpeed = speed || 1;
    K.menu.closeOverlay?.();
    K.menu.scene.start('Game', { chapterId: `L${level}`, runId: `v17-${level}-${Date.now()}` });
  }, c);
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.phase === 'SWING_WAIT', null, { timeout: 20000 });
  await p.waitForTimeout(400);
  const id = await S(({ type, x }) => {
    const K = window.__KEPCE__;
    const run = K.controller.run;
    run.chef.hp = run.chef.maxHp = 99;
    const e = {
      id: run.nextEnemyId++, type, x, y: 0.5, hp: 999, maxHp: 999, shield: 0, maxShield: 0, moveOpp: 0, dead: false, escaped: false,
      counted: false, boss: false, guard: false, guardWarn: false, actionCount: 0, summoned: false, hasted: false, move: 'one',
      shell: 0, maxShell: 0, altFrom: null, pulses: 0, contactState: null, bonusStep: 0, phasesDone: [], frozen: false,
      lastFrozenAction: null, atk: null, chargeUsed: false, chargeHit: false,
    };
    run.enemies.push(e);
    K.scene.createView(e);
    window.__V17 = { log: [], minX: e.x };
    K.controller.on((evt) => {
      if (evt.kind === 'enemyAction' || evt.kind === 'contact') {
        for (const ev of evt.events || []) if (ev.id === e.id) window.__V17.log.push(`${evt.kind}:${ev.type}${ev.attack ? '/' + ev.attack : ''}`);
      }
    });
    return e.id;
  }, c);
  let prepShot = false;
  let hitShot = false;
  let paused = false;
  for (let turn = 0; turn < 16; turn++) {
    await p.waitForFunction(() => {
      const ctl = window.__KEPCE__.controller;
      return ctl.phase === 'SWING_WAIT' || ctl.finished || ctl.phase === 'SKILL_CHOICE';
    }, null, { timeout: 30000 });
    const st = await S((id) => {
      const ctl = window.__KEPCE__.controller;
      const e = ctl.run.enemies.find((x) => x.id === id);
      window.__V17.minX = Math.min(window.__V17.minX, e.x);
      const v = window.__KEPCE__.scene.views.get(id);
      return { phase: ctl.phase, atk: e.atk, x: e.x, dead: e.dead, log: window.__V17.log, statusIcons: v ? v.status.list.length : 0, lift: v?.lift ? v.lift.y : null, shadow: !!v?.shadow };
    }, id);
    if (st.atk === 'aim' && !prepShot) {
      prepShot = true;
      report(st.statusIcons > 0, `[${tag}] ${c.type}: prep warning icon shown (atk=aim)`);
      await p.screenshot({ path: join(OUT, `${tag}-${c.kind}-prep.png`) });
      if (c.kind === 'flying') report(st.lift < 0 && st.shadow, `[${tag}] flying sprite drawn ${-st.lift}px above its logical spot, ground shadow present`);
    }
    if (!paused && turn === 2) {
      paused = true;
      const pr = await S(() => {
        const sc = window.__KEPCE__.scene;
        sc.pauseGame();
        const a = window.__KEPCE__.controller.paused && sc.time.paused;
        sc.resumeGame();
        return a && !sc.time.paused;
      });
      report(pr, `[${tag}] pause / resume during the battle`);
    }
    if (st.log.some((l) => l.endsWith(`/${c.attack}`)) && !hitShot) {
      hitShot = true;
      await p.waitForTimeout(250);
      await p.screenshot({ path: join(OUT, `${tag}-${c.kind}-hit.png`) });
    }
    if (hitShot && st.log.filter((l) => l.endsWith(`/${c.attack}`)).length >= (c.kind === 'charger' ? 1 : 2)) break;
    if (st.phase !== 'SWING_WAIT') break;
    await S(() => window.__KEPCE__.controller.tap());
    await p.waitForTimeout(200);
  }
  const fin = await S((id) => ({ log: window.__V17.log, minX: window.__V17.minX, e: window.__KEPCE__.controller.run.enemies.find((x) => x.id === id) }), id);
  const hits = fin.log.filter((l) => l === `contact:contact/${c.attack}`).length;
  const preps = fin.log.filter((l) => l === 'enemyAction:specialPrep').length;
  report(preps >= 1 && hits >= 1, `[${tag}] ${c.type}: prep ${preps}×, ${c.attack} hit ${hits}× (${fin.log.join(' ')})`);
  if (c.kind !== 'charger') {
    const starts = fin.log.filter((l) => l === `enemyAction:${c.kind === 'ranged' ? 'rangedFire' : 'diveStart'}`).length;
    report(starts === hits, `[${tag}] each attack resolved exactly once (${starts} starts / ${hits} hits)`);
    report(fin.minX >= c.stop - 1e-9, `[${tag}] never past the stop line x=${c.stop} (min ${fin.minX})`);
    report(!fin.log.includes('contact:contact'), `[${tag}] no melee contact`);
  } else {
    report(fin.e.chargeUsed && fin.log.filter((l) => l === 'enemyAction:charge').length === 1, `[${tag}] one special charge per life`);
  }
  // scene shutdown with live tweens / wing-flap timers
  await S(() => window.__KEPCE__.scene.scene.start('Menu'));
  await p.waitForFunction(() => window.__KEPCE__.menu?.scene?.isActive?.() || window.__KEPCE__.game.scene.isActive('Menu'), null, { timeout: 20000 });
  await p.waitForTimeout(600);
}

for (const [lang, vw, vh] of [['tr', 360, 640], ['en', 360, 640]]) {
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:4198/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await p.evaluate((lang) => {
    const { app } = window.__KEPCE__;
    app.save.settings.languageChosen = true;
    app.save.settings.language = lang;
    app.save.tutorialDone = true;
    for (let l = 1; l <= 44; l++) app.save.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    app.save.stageProgress.highestUnlocked = 45;
    app.save.mainUpgrades.damage = 60;
    app.save.mainUpgrades.health = 60;
    app.persist();
  }, lang);
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  const cases = lang === 'tr' ? CASES : [CASES[0]];
  for (const c of cases) await battle(p, c, lang);
  report(errs.length === 0, `[${lang}] no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
