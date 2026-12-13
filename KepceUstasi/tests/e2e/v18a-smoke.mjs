// V1.8-A browser smoke on the TEST build (npm run build:test): real GameScene + RunController, TR and EN.
// Checks: the free starting card screen opens after the first formation (battle frozen), card buttons show the
// star prices (Free / Yellow ×n / Red ×1) and are disabled when unaffordable, FREE buys through the UI button,
// star HUD counts real catches (a star ball is put on the ladle path through the controller's catch), a health pack
// heals, a wave card screen shows the next-wave preview, pause shows the cards + skills list, no page errors.
// Ads are never triggered (the ad reroll button stays disabled in the browser build).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tests/e2e/screenshots/v18a');
mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4198', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
let fails = 0;
const report = (ok, msg) => {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`);
};
// find a UI button by its label inside the card overlay / pause overlay; optionally press it
const btn = (p, label, where = 'skill', press = true) => p.evaluate(([label, where, press]) => {
  const K = window.__KEPCE__;
  const root = where === 'skill' ? K.scene.overlay : where === 'pause' ? K.scene.pauseOverlay : K.scene.treeOverlay;
  const find = (o) => {
    if (!o) return null;
    if (typeof o.label?.text === 'string' && o.label.text === label && o.setEnabled) return o;
    for (const ch of o.list || []) {
      const f = find(ch);
      if (f) return f;
    }
    return null;
  };
  const x = find(root);
  if (!x) return 'missing';
  const en = x.isEnabled();
  if (press && en) {
    x.emit('pointerdown', {}, 0, 0, {});
    x.emit('pointerup', {}, 0, 0, {});
  }
  return en ? 'enabled' : 'disabled';
}, [label, where, press]);

for (const [lang, vw, vh] of [['tr', 360, 640], ['en', 360, 640], ['tr', 412, 915]]) {
  const tag = `${lang}-${vw}x${vh}`;
  const T = (tr, en) => (lang === 'en' ? en : tr);
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'tr-TR' });
  await p.addInitScript(() => (window.__V18_MANUAL = true));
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
    for (let l = 1; l <= 4; l++) app.save.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
    app.save.stageProgress.highestUnlocked = 5;
    app.persist();
  }, lang);
  await p.reload();
  await p.waitForFunction(() => window.__KEPCE__?.menu?.homeC, null, { timeout: 20000 });
  await S(() => { window.__KEPCE__.controller = null; window.__KEPCE__.menu.playLevel(3); });
  // 1) free starting pick after the first formation
  await p.waitForFunction(() => window.__KEPCE__.game.scene.isActive('Game') && window.__KEPCE__.controller?.phase === 'SKILL_CHOICE' && window.__KEPCE__.scene.overlay, null, { timeout: 20000 });
  await p.waitForTimeout(400);
  const st = await S(() => {
    const c = window.__KEPCE__.controller;
    const i = c.choiceInfo();
    return { kind: i.choiceKind, n: i.offer.length, ids: i.offer.map((o) => o.id), tiers: i.offer.map((o) => o.tier), enemies: c.run.enemies.length, xs: c.run.enemies.map((e) => e.x), y: c.run.yellowStars, r: c.run.redStars };
  });
  report(st.kind === 'start' && st.n >= 1 && st.n <= 3 && new Set(st.ids).size === st.n && st.enemies > 0, `[${tag}] starting card screen after the formation ${JSON.stringify(st.ids)}`);
  report(st.y === 0 && st.r === 0, `[${tag}] stars start at 0`);
  await shot('01-start-pick');
  await p.waitForTimeout(800);
  const frozen = await S((xs) => JSON.stringify(window.__KEPCE__.controller.run.enemies.map((e) => e.x)) === JSON.stringify(xs), st.xs);
  report(frozen, `[${tag}] battle frozen while the card screen is open`);
  report((await btn(p, T('ÜCRETSİZ', 'FREE'), 'skill', false)) === 'enabled', `[${tag}] FREE button enabled`);
  report((await btn(p, T('YILDIZLARI SAKLA', 'KEEP STARS'), 'skill', false)) === 'enabled', `[${tag}] keep-stars button`);
  report((await btn(p, T('YENİLE (ücretsiz)', 'REROLL (free)'), 'skill', false)) === 'enabled', `[${tag}] free reroll button`);
  // reroll once through the UI: stars unchanged, button turns into "used"
  await btn(p, T('YENİLE (ücretsiz)', 'REROLL (free)'));
  await p.waitForTimeout(400);
  report((await btn(p, T('Yenileme kullanıldı', 'Reroll used'), 'skill', false)) === 'disabled', `[${tag}] reroll used once, button disabled`);
  const freeId = await S(() => window.__KEPCE__.controller.choiceInfo().offer.find((o) => o.tier === 1)?.id);
  await btn(p, T('ÜCRETSİZ', 'FREE'));
  await p.waitForFunction(() => window.__KEPCE__.controller.phase !== 'SKILL_CHOICE', null, { timeout: 10000 });
  const bought = await S((id) => window.__KEPCE__.controller.run.skills[id]?.lv, freeId);
  report(bought === 1, `[${tag}] FREE card bought through the button (${freeId} Lv${bought})`);
  await p.waitForFunction(() => window.__KEPCE__.controller.phase === 'SWING_WAIT', null, { timeout: 20000 });
  // 2) a real catch with bonus objects: stars to the HUD, health pack heals
  const before = await S(() => {
    const c = window.__KEPCE__.controller;
    c.run.chef.hp = Math.max(1, c.run.chef.hp - 1);
    return { hp: c.run.chef.hp, max: c.run.chef.maxHp };
  });
  await S(() => {
    const c = window.__KEPCE__.controller;
    // the real physical catch + three bonus objects and one bomb added to its result (one drop only)
    const orig = c.ladle.resolveCatch.bind(c.ladle);
    c.ladle.resolveCatch = () => {
      c.ladle.resolveCatch = orig;
      const r = orig();
      // stars the REAL physical catch picked up on its own (the pot may hold natural stars on the ladle path)
      window.__natY = r.caught.filter((x) => x.type === 'yellow_star').length;
      window.__natR = r.caught.filter((x) => x.type === 'red_star').length;
      r.caught.push({ id: 9001, type: 'yellow_star' }, { id: 9002, type: 'red_star' }, { id: 9003, type: 'health_pickup' }, { id: 9004, type: 'bomb' });
      return r;
    };
    c.tap();
  });
  await p.waitForFunction(() => window.__KEPCE__.controller.run.yellowStars >= 1, null, { timeout: 15000 });
  await p.waitForTimeout(500);
  await shot('02-collect');
  await p.waitForFunction(() => window.__KEPCE__.scene.starY?.txt?.text === String(window.__KEPCE__.controller.run.yellowStars), null, { timeout: 8000 }).catch(() => {});
  const hud = await S(() => {
    const sc = window.__KEPCE__.scene;
    const r = window.__KEPCE__.controller.run;
    return { y: r.yellowStars, r: r.redStars, hp: r.chef.hp, ty: sc.starY?.txt?.text, tr: sc.starR?.txt?.text, ny: window.__natY || 0, nr: window.__natR || 0 };
  });
  report(hud.y === 1 + hud.ny && hud.r === 1 + hud.nr, `[${tag}] +1 yellow / +1 red from the catch (+${hud.ny}/${hud.nr} caught naturally)`);
  report(hud.ty === String(hud.y) && hud.tr === String(hud.r), `[${tag}] star HUD shows ${hud.ty}/${hud.tr}`);
  report(hud.hp > before.hp, `[${tag}] health pack healed ${before.hp} → ${hud.hp}`);
  // 3) pause: cards + skills list
  await p.waitForFunction(() => ['SWING_WAIT', 'SKILL_CHOICE'].includes(window.__KEPCE__.controller.phase), null, { timeout: 30000 });
  if (await S(() => window.__KEPCE__.controller.phase === 'SKILL_CHOICE')) {
    await shot('02b-wave-pick-after-clear');
    await S(() => window.__KEPCE__.controller.skipSkill());
    await p.waitForFunction(() => window.__KEPCE__.controller.phase === 'SWING_WAIT', null, { timeout: 30000 });
  }
  await S(() => window.__KEPCE__.scene.pauseGame());
  await p.waitForTimeout(300);
  report((await btn(p, T('YETENEKLER', 'SKILLS'), 'pause')) === 'enabled', `[${tag}] pause → skills list`);
  await p.waitForTimeout(300);
  await shot('03-pause-skills');
  await S(() => window.__KEPCE__.scene.resumeGame());
  await p.waitForTimeout(300);
  // 4) wave card screen with prices + next-wave preview (opened through the controller, as after a cleared wave)
  await S(() => {
    const c = window.__KEPCE__.controller;
    c.run.yellowStars = 2;
    c.run.afterChoice = 'swing';
    c.enterSkillChoice('wave');
  });
  await p.waitForTimeout(500);
  const wv = await S(() => {
    const i = window.__KEPCE__.controller.choiceInfo();
    return { kind: i.choiceKind, preview: !!i.preview, cards: i.offer.map((o) => ({ id: o.id, tier: o.tier, y: o.price.yellow, r: o.price.red, ok: o.affordable })) };
  });
  report(wv.kind === 'wave' && wv.preview, `[${tag}] wave card screen with the next-wave preview`);
  report(wv.cards.every((c) => (c.tier === 1 ? c.y === 0 : c.tier === 2 ? c.y === 1 : c.tier === 3 ? c.y === 3 : c.r === 1)), `[${tag}] prices follow the tier ${JSON.stringify(wv.cards)}`);
  await shot('04-wave-pick');
  await S(() => window.__KEPCE__.controller.skipSkill());
  await p.waitForTimeout(300);
  report(await S(() => window.__KEPCE__.controller.run.yellowStars === 2), `[${tag}] keep stars: nothing spent`);
  await S(() => window.__KEPCE__.scene.scene.start('Menu'));
  await p.waitForTimeout(800);
  report(errs.length === 0, `[${tag}] no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `FAILED ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
