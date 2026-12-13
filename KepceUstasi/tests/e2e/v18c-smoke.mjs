// V1.8-C browser smoke on the TEST build (npm run build:test): real GameScene + RunController, TR (360×640) and EN
// (412×915). Checks: a tactical formation spawns with front/mid/back lines on screen without overlapping sprites, the
// card screen shows the NEXT formation before the pick, the wave flash names the formation, the optional mid-wave pick
// opens at a safe transition and the battle continues, a hard wall final (L40) spawns Boss Reinforcements escorts in
// front of the boss, no page errors. Ads / purchases are never touched.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v18c');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4198', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`);
};
const settle = (p) => p.waitForFunction(() => ['SWING_WAIT', 'SKILL_CHOICE', 'BOSS_RESULT', 'GAME_OVER'].includes(window.__KEPCE__.controller?.phase), null, { timeout: 40000 }).catch(() => {});

for (const [lang, vw, vh] of [['tr', 360, 640], ['en', 412, 915]]) {
  const tag = `${lang}-${vw}x${vh}`;
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await v18Auto(p);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const S = (fn, arg) => p.evaluate(fn, arg);
  const shot = (n) => p.screenshot({ path: join(OUT, `${tag}-${n}.png`) });
  await p.goto('http://localhost:4198/?dev=1');
  await p.waitForFunction(() => window.__KEPCE__?.menu, null, { timeout: 20000 });
  await S((lang) => {
    const { app } = window.__KEPCE__;
    app.save.settings.languageChosen = true;
    app.save.settings.language = lang;
    app.save.tutorialDone = true;
    for (let l = 1; l <= 51; l++) app.save.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    app.save.stageProgress.highestUnlocked = 52;
    app.persist();
  }, lang);
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  await S(() => { window.__KEPCE__.controller = null; window.__KEPCE__.menu.playLevel(52); });
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.phase === 'SWING_WAIT', null, { timeout: 30000 });
  await p.waitForTimeout(400);
  const f1 = await S(() => {
    const K = window.__KEPCE__;
    const c = K.controller;
    const live = c.run.enemies.filter((e) => !e.dead);
    const views = live.map((e) => K.scene.views.get(e.id)).filter(Boolean);
    let minD = 999;
    for (let i = 0; i < views.length; i++) for (let j = i + 1; j < views.length; j++) minD = Math.min(minD, Math.hypot(views[i].c.x - views[j].c.x, views[i].c.y - views[j].c.y));
    const L = K.scene.L;
    return {
      fam: c.run.formation?.family, lines: live.map((e) => e.line), n: live.length, minD,
      onScreen: views.every((v) => v.c.x > 20 && v.c.x < L.W - 20 && v.c.y > L.battle.top && v.c.y < L.battle.bottom),
    };
  });
  report(!!f1.fam && f1.lines.every((l) => ['front', 'mid', 'back'].includes(l)), `[${tag}] wave 1 formation '${f1.fam}' with lines ${[...new Set(f1.lines)].join('/')}`);
  report(f1.onScreen && f1.minD >= 40, `[${tag}] ${f1.n} enemies on screen, min sprite distance ${Math.round(f1.minD)} px`);
  await shot('01-formation');
  // card screen between waves shows the NEXT formation (preview) before the pick
  await S(() => { window.__V18_MANUAL = true; });
  const pv = await S(() => {
    const K = window.__KEPCE__;
    const c = K.controller;
    for (const e of c.run.enemies) if (!e.dead) { e.hp = 0; e.dead = true; }
    c.run.afterChoice = 'nextWave';
    c.enterSkillChoice('wave');
    return { phase: c.phase, prev: c.run.offer?.preview?.formation, expect: c.chapter.formations[c.run.wave] };
  });
  await p.waitForTimeout(500);
  const txt = await S(() => window.__KEPCE__.scene.children.list.flatMap((o) => (o.list || [o])).filter((o) => o.type === 'Text').map((o) => o.text).join(' | '));
  report(pv.phase === 'SKILL_CHOICE' && pv.prev === pv.expect && !!pv.prev, `[${tag}] card screen preview carries next formation '${pv.prev}'`);
  report(txt.includes(lang === 'en' ? 'Next wave' : 'Sıradaki dalga'), `[${tag}] preview text on the card screen`);
  await shot('02-card-preview');
  await S(() => window.__v18pick());
  await p.waitForFunction(() => window.__KEPCE__.controller.run.wave === 2 && window.__KEPCE__.controller.phase === 'SWING_WAIT', null, { timeout: 30000 }).catch(() => {});
  const w2 = await S(() => ({ wave: window.__KEPCE__.controller.run.wave, fam: window.__KEPCE__.controller.run.formation?.family }));
  report(w2.wave === 2 && !!w2.fam, `[${tag}] wave 2 spawned as '${w2.fam}'`);
  await shot('03-wave2');
  // optional mid-wave pick at a safe transition (after the pot refill), then the battle continues
  await S(() => {
    const c = window.__KEPCE__.controller;
    c.run.yellowStars = 3;
    c.run.waveTurn = 8; // this ladle turn is the 8th of the wave -> extra pick after its pot refill
    for (const e of c.run.enemies) if (!e.dead) e.hp = e.maxHp = 999;
    c.tap();
  });
  await p.waitForFunction(() => window.__KEPCE__.controller.phase === 'SKILL_CHOICE', null, { timeout: 40000 }).catch(() => {});
  const mid = await S(() => ({ phase: window.__KEPCE__.controller.phase, kind: window.__KEPCE__.controller.run.offer?.kind }));
  report(mid.phase === 'SKILL_CHOICE' && mid.kind === 'mid', `[${tag}] mid-wave pick opened (${mid.phase}/${mid.kind})`);
  await shot('04-mid-pick');
  await S(() => window.__v18pick(true));
  await S(() => { window.__V18_MANUAL = false; });
  await settle(p);
  const after = await S(() => window.__KEPCE__.controller.phase);
  report(after === 'SWING_WAIT', `[${tag}] battle continues after the mid-wave pick (${after})`);
  // hard wall L40: Boss Reinforcements final with escorts in front of the boss
  await S(() => {
    const K = window.__KEPCE__;
    K.app.save.stageProgress.highestUnlocked = 52;
    K.scene.scene.start('Menu');
  });
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 }).catch(() => {});
  await S(() => { window.__KEPCE__.controller = null; window.__KEPCE__.menu.playLevel(40); });
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.phase === 'SWING_WAIT' && window.__KEPCE__.controller.chapter.level === 40, null, { timeout: 30000 }).catch(() => {});
  await S(() => {
    const c = window.__KEPCE__.controller;
    c.run.wave = c.normalWaves;
    for (const e of c.run.enemies) if (!e.dead) { e.hp = 0; e.dead = true; }
    c.tap();
  });
  for (let k = 0; k < 4; k++) {
    await settle(p);
    if (await S(() => window.__KEPCE__.controller.phase === 'SKILL_CHOICE')) await S(() => window.__v18pick());
    if (await S(() => window.__KEPCE__.controller.run.wave > window.__KEPCE__.controller.normalWaves)) break;
  }
  await p.waitForTimeout(1300);
  const fin = await S(() => {
    const K = window.__KEPCE__;
    const c = K.controller;
    const live = c.run.enemies.filter((e) => !e.dead);
    const boss = live.find((e) => e.boss);
    const esc = live.filter((e) => e.escort);
    return { wave: c.run.wave, nw: c.normalWaves, fam: c.run.formation?.family, boss: !!boss, esc: esc.length, front: !!boss && esc.every((e) => e.x < boss.x), views: live.every((e) => K.scene.views.has(e.id)) };
  });
  report(fin.wave > fin.nw && fin.fam === 'boss_reinforcements' && fin.boss && fin.esc === 2 && fin.front && fin.views, `[${tag}] L40 hard wall final: ${JSON.stringify(fin)}`);
  await shot('05-hardwall-final');
  report(errs.length === 0, `[${tag}] no page errors${errs.length ? `: ${errs.slice(0, 3).join(' | ')}` : ''}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `V1.8-C smoke: ${fails} FAIL` : 'V1.8-C smoke: ALL PASS');
process.exit(fails ? 1 : 0);
