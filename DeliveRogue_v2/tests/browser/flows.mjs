// Garage, academy, shop, modes, settings, checkpoints, save recovery: everything by clicking the real buttons.
import { open, T, wait, clear, drive, SHOTS } from './_h.mjs';
const part = process.argv[2] || 'meta', X = new T('flows_' + part);
const S = (p, f, a) => p.evaluate(`(${f})(__DR.app, ${JSON.stringify(a ?? null)})`);
const ready = p => p.waitForFunction(() => window.__DR && __DR.app.state === 'menu');
const clickText = async (p, sel, re) => { for (const h of await p.$$(sel)) if (re.test((await h.textContent()).trim()) && await h.isEnabled()) { await h.click(); return true; } return false; };

async function meta() {
  const { b, p, log } = await open({});
  await S(p, a => {
    Object.assign(a.save, { maxEp: 24, tips: 9000, parts: 400, points: 12, tutorial: 1 });
    for (let i = 0; i < 3; i++) a.save.items.push({ uid: a.save.uidN++, base: 'h_courier', rar: 0, lvl: 2, lock: false, fav: false, aff: [] });
    a.save.items.push({ uid: a.save.uidN++, base: 'w_soda', rar: 2, lvl: 5, lock: false, fav: false, aff: [['dmg', .02]] });
    a.save.couriers.rookie.xp = 5000; a.persist(); a.go('home');
  });
  await p.click('.nav .btn >> nth=1');
  const uid = await S(p, a => a.save.items.find(i => i.base === 'w_soda').uid);
  await p.click(`[data-uid="${uid}"]`); await p.waitForSelector('[data-m=item]');
  const names = await p.$$eval('[data-m=item] button', l => l.map(x => x.textContent.trim()));
  X.ok(names.length >= 4, 'item sheet lists its actions', names);
  await clickText(p, '[data-m=item] .btn', /^(Kuşan|Tak|Donan)/i); await wait(150);
  X.ok(await S(p, (a, u) => a.save.equip.weapon === u, uid), 'equip works');
  if (!(await p.$('[data-m=item]'))) await p.click(`[data-uid="${uid}"]`);
  const lv = await S(p, (a, u) => a.save.items.find(i => i.uid === u).lvl, uid);
  await clickText(p, '[data-m=item] .btn', /^(Yükselt|Geliştir)/i); await wait(150);
  X.ok(await S(p, (a, u) => a.save.items.find(i => i.uid === u).lvl, uid) === lv + 1, 'upgrade raises the item level by one');
  await S(p, a => { a.closeModal(true); a.go('gear'); });
  const spare = await S(p, a => a.save.items.filter(i => i.base === 'h_courier' && !Object.values(a.save.equip).includes(i.uid)).map(i => i.uid));
  await p.click("[data-slot=helmet]"); await p.click(`[data-uid="${spare[0]}"]`); await clickText(p, '[data-m=item] .btn', /birle/i); await wait(200);
  if (await p.$('[data-m=confirm]')) await p.click('[data-m=confirm] .btn >> nth=1'); await wait(200);
  X.ok(await S(p, a => a.save.items.some(i => i.base === 'h_courier' && i.rar === 1)), 'three spare helmets merge into a better one');
  await S(p, a => { a.closeModal(true); a.go('academy'); }); await p.click('[data-n]'); await wait(80);
  const pt = await S(p, a => a.save.points); await p.locator('.btn.go').last().click(); await wait(100);
  X.ok(await S(p, a => a.save.academy.length) === 1 && await S(p, a => a.save.points) < pt, 'academy node bought with points');
  await S(p, a => a.go('couriers')); const lvl = await S(p, a => a.save.couriers.rookie.lvl); await clickText(p, '.body .btn', /yükselt|seviye/i); await wait(150);
  X.ok(await S(p, a => a.save.couriers.rookie.lvl) === lvl + 1, 'courier level bought');
  await S(p, a => a.go('tasks')); const n0 = await S(p, a => a.save.login.count); await p.locator('.body .btn.go:not([disabled])').first().click(); await wait(150);
  X.ok(await S(p, a => a.save.login.count) === n0 + 1, 'login reward claimed once');
  await S(p, a => a.go('shop')); const t0 = await S(p, a => a.save.tips); await p.locator('[data-buy]:not([disabled])').first().click(); await wait(150);
  X.ok(await S(p, a => a.save.tips) < t0, 'shop offer bought with tips');
  for (const m of ['verified', 'canceled']) {
    await S(p, (a, k) => { __DR.devHost.mode = k; }, m); const n = await S(p, a => a.save.ads.cases.n);
    await p.locator('.screen .btn').getByText('Aç', { exact: true }).click(); await wait(200);
    X.ok(await S(p, a => a.save.ads.cases.n) - n === (m === 'verified' ? 1 : 0), `daily case with a ${m} reply`);
  }
  await S(p, a => a.go('home')); await p.click('.side .btn >> nth=4'); await p.waitForSelector('[data-m=settings]');
  for (const x of await p.$$('[data-m=settings] .sw')) await x.click();
  const set = await S(p, a => ({ ...a.save.settings }));
  X.ok(set.left && set.motion && set.contrast && set.lowfx && set.fps30 && set.mute && set.joyFixed && !set.shake && !set.numbers && !set.haptics && set.analytics, 'every settings switch is wired', set);
  const text = await S(p, a => { a.closeModal(true); a.exportUI(); return document.querySelector('[data-m=export] textarea').value; });
  await S(p, a => { a.closeModal(true); a.save.tips = 1; a.importUI(); });
  await p.fill('[data-m=import] textarea', text); await p.click('[data-m=import] .btn >> nth=1'); await wait(200);
  if (await p.$('[data-m=confirm]')) await p.click('[data-m=confirm] .btn >> nth=1'); await wait(200);
  X.ok(await S(p, a => a.save.tips) > 1, 'export and import restore progress');
  X.ok(!log.errors.length, 'no errors', log.errors.slice(0, 2)); await b.close();
}

async function save() {
  const { b, p, log } = await open({ speed: 3 });
  await S(p, a => { Object.assign(a.save, { maxEp: 5, tips: 500, tutorial: 1 }); for (const i of a.save.items) i.lvl = 12; a.persist(); a.startRun({ mode: 'campaign', ep: 3, contract: null, seed: 4 }); });
  await drive(p, { maxSec: 90, until: q => q.wave >= 3 }); await clear(p); await wait(900);
  const w = await S(p, a => ({ cp: a.save.checkpoint?.snap.wave })); X.ok(w.cp >= 2, 'checkpoint written at a wave boundary', w.cp);
  await p.reload(); await ready(p); X.ok(await S(p, a => !!a.save.checkpoint), 'checkpoint survives closing the page');
  await p.screenshot({ path: SHOTS + '/21_resume.png' }); await p.click('.playbox .btn.big'); await p.waitForFunction(() => __DR.app.sim);
  const r = await S(p, a => ({ w: a.sim.wave, sk: a.sim.skills })); X.ok(r.w === w.cp, 'run resumes on the same wave', r);
  await S(p, a => { a.save.checkpoint = null; a.sim = null; a.save.tips = 700; a.persist(); a.save.tips = 900; a.persist(); a.state = 'idle'; a.persist = () => true; });
  await p.evaluate(() => { const n = 'deliverogue.v2.', q = localStorage.getItem(n + 'ptr'); localStorage.setItem(n + q, localStorage.getItem(n + q).slice(0, -30)); });
  await p.reload(); await ready(p); const g = await S(p, a => [a.save.tips, a.store.status]); X.ok(g[0] === 700, 'damaged slot falls back to the previous save', g);
  await p.evaluate(() => { __DR.app.persist = () => true; localStorage.setItem('deliverogue.v2.A', 'x'); localStorage.setItem('deliverogue.v2.B', 'y'); });
  await p.reload(); await ready(p); const z = await S(p, a => [a.save.tips, a.store.status]); X.ok(z[0] === 0 && z[1] === 'corrupt', 'fully damaged storage starts clean and is reported', z);
  X.ok(!log.errors.length, 'no errors', log.errors.slice(0, 2)); await b.close();
}

async function modes() {
  const { b, p, log } = await open({ speed: 3 });
  await S(p, a => {
    Object.assign(a.save, { maxEp: 60, tips: 500, tutorial: 1 }); for (const i of a.save.items) { i.lvl = 26; i.rar = 3; } a.save.couriers.rookie.lvl = 30;
    for (let r = 1; r <= 2; r++) for (const k of ['mini', 'boss']) a.save.bossWins['r0' + r + '_' + k] = 1;
  });
  for (const m of ['endless', 'rush', 'bossrush', 'nightmare', 'daily']) {
    await S(p, a => { a.closeModal(true); a.go('modes'); }); await p.click(`[data-mode=${m}]`); await p.click('.foot .btn.go'); await p.waitForFunction(() => __DR.app.sim);
    await drive(p, { maxSec: 9 }); const q = await S(p, a => ({ mode: a.sim?.cfg.mode, wave: a.sim?.wave, kills: a.sim?.stats.kills, done: !a.sim }));
    X.ok(q.done || (q.mode === m && (q.kills > 0 || m === 'bossrush')), `${m} starts from its button and is playable`, q);
    if (!q.done) {
      await clear(p); await S(p, a => { a.sim.stats.revived = true; });
      for (let i = 0; i < 300 && !(await p.$('[data-s=result]')); i++) { await clear(p); await S(p, a => { if (a.sim && !a.sim.over && a.sim.phase === 'combat') { a.sim.player.iframe = 0; a.sim.hurt(1e6, 'melee'); } }); await wait(120); }
    }
    X.ok(await p.$('[data-s=result]'), `${m} ends on a result screen`); await p.screenshot({ path: `${SHOTS}/mode_${m}_result.png` });
  }
  X.ok(!log.errors.length, 'no errors', log.errors.slice(0, 2)); await b.close();
}
await { meta, save, modes }[part]();
X.end();
