// tests/smoke/econ_runtime.mjs — Phase 12 Economy & Platform in the real engine (dist, ?debug=1).
// 1) browser build without a provider: no ad / store UI, an HP fail settles normally (no revive offer);
// 2) debug-only stub provider: emergency revival overlay → revive (HP / timer / invulnerability) → the run can still
//    succeed and unlock but earns no mastery; decline path = normal fail; cancelled ad = no revive;
// 3) delivery double once per run; ad + coin rerolls; daily gift; garage bonus; daily task refresh;
// 4) store: purchase / duplicate callback / pending → purchased / canceled / unverified / once-only / supporter badge / restore.
// The stub never exists outside ?debug=1 or tests, and every grant goes through the RewardLedger.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist'), shotDir = path.resolve('docs/screenshots/phase12'); fs.mkdirSync(shotDir, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(root, p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const url = `http://localhost:${srv.address().port}/?debug=1`;
await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
const ready = () => pg.waitForFunction(() => window.__DR && window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning, null, { timeout: 10000 });
await ready();
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) }); };
const go = async (id, p = {}) => { if (await pg.evaluate(id => window.__DR.UI.current === id, id)) await go('MainMenu'); for (let i = 0; i < 8; i++) { await pg.waitForTimeout(300); await pg.evaluate(([id, p]) => window.__DR.UI.go(id, p), [id, p]); await pg.waitForTimeout(350); if (await pg.evaluate(id => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning, id)) return; } throw new Error('nav ' + id); };
const waitScene = id => pg.waitForFunction(id => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning, id, { timeout: 15000 });
const shot = async name => { await pg.waitForTimeout(250); await pg.evaluate(() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }); await pg.screenshot({ path: `${shotDir}/${name}.png` }); };
const click = async sel => { await pg.waitForTimeout(350); await pg.evaluate(sel => { const e = document.querySelector(sel); if (!e) throw new Error('no ' + sel); e.click(); }, sel); await pg.waitForTimeout(250); };
const has = sel => pg.evaluate(sel => !!document.querySelector(sel), sel);
const S = f => pg.evaluate(f);
const coins = () => S(() => window.__DR.Save.data.coins);

const installBot = () => pg.evaluate(() => {
  const D = window.__DR, G = D.G;
  window.__bot = {
    pickAll(r) { let g = 0; while (r.state === 'pick' && g++ < 30) D.Game.choose(r.offer[0]); },
    play({ inv = true, maxSec = 420 } = {}) {
      const r = G.run; if (!r) return null; let steps = 0;
      while (!r.ended && steps++ < maxSec * 60) {
        if (r.state === 'intro') { D.Game.beginPicks(); continue; }
        if (r.state === 'pick') { this.pickAll(r); continue; }
        if (r.state === 'revive') return { revive: true };
        if (r.paused) r.paused = false;
        const p = G.player, w = G.world, f = D.Nav.flowDir(r.picked ? w.dropField : w.pickField, p.x, p.y) || { x: 0, y: -1 };
        D.Input.enabled = true; D.Input.joy.dx = f.x; D.Input.joy.dy = f.y; D.Input.fire.key = true;
        if (inv) { p.inv = 1e9; p.pkgInv = 1e9; }
        D.Game.update(1 / 60);
      }
      for (let i = 0; i < 240 && r.state === 'ending'; i++) D.Game.update(1 / 60);
      D.Input.fire.key = false; D.Input.joy.dx = D.Input.joy.dy = 0;
      return { success: r.success, reason: r.reason, revived: !!r.revived, settled: r.settled };
    },
    /** walk a little, then drop HP to 0 for one frame: either a revive offer or a settled fail */
    hpFail() { const r = G.run; if (r.state === 'intro') D.Game.beginPicks(); this.pickAll(r); for (let i = 0; i < 120; i++) { D.Input.joy.dy = -1; D.Game.update(1 / 60); this.pickAll(r); }
      D.Input.joy.dy = 0; for (let i = 0; i < 20 && r.state === 'play'; i++) { G.player.inv = 0; G.player.hp = 0; D.Game.update(1 / 60); }
      for (let i = 0; i < 240 && r.state === 'ending'; i++) D.Game.update(1 / 60); return { state: r.state, ended: !!r.ended, reason: r.reason || r.reviveReason }; },
  };
});
await installBot();
// debug-only provider stub, controlled from the test (window.__stubCfg)
const installStub = () => pg.evaluate(() => {
  const D = window.__DR, cfg = window.__stubCfg = { ad: 'earned', n: 0, buy: {}, finished: [], restore: [] };
  return D.Platform.installStub({
    ads: { showRewarded: async () => ({ status: cfg.ad, token: cfg.dup || 'sad' + (++cfg.n) }) },
    billing: { products: async () => D.Econ.IAP_PRODUCTS.map(p => ({ id: p.id, price: '₺' + (p.usd * 40).toFixed(2) })),
      purchase: async id => Object.assign({ productId: id, token: 'spt' + (++cfg.n), status: 'purchased', verified: true }, cfg.buy[id] || {}),
      restore: async () => ({ status: 'ok', items: cfg.restore }), finish: async (t, c) => { cfg.finished.push([t, c]); return { status: 'ok' }; } },
  });
});
const prep = () => S(() => { const D = window.__DR, s = D.Save.reset(); s.coins = 2000; s.unlocked = 3; s.completed[0] = s.completed[1] = true; s.stars[0] = s.stars[1] = 1; s.starMask[0] = s.starMask[1] = 1; D.Save.write(); D.Clock.setClock(() => new Date('2026-12-10T12:00:00')); });

/* ---------------- 1) browser build (no provider) ---------------- */
await prep(); await go('Garage');
const b1 = await S(() => ({ kind: window.__DR.Platform.kind, plus: !!document.querySelector('[data-store]'), gar: !!document.querySelector('[data-a="adgarage"]') }));
await go('MetaHub'); const gift0 = await has('[data-a="adgift"]');
check('browser build: no provider → no store "+" button, no garage / daily-gift ad offers', b1.kind === 'browser' && !b1.plus && !b1.gar && !gift0, { b1, gift0 });
await go('FightScene', { chapter: 3 }); await pg.waitForTimeout(300);
const f0 = await S(() => window.__bot.hpFail()); await waitScene('RunSummary');
check('browser build: HP fail settles at once (no revive offer)', f0.ended && f0.reason === 'hp' && !(await has('[data-a="addouble"]')), f0);

/* ---------------- 2) emergency revival (stub) ---------------- */
check('debug stub installs only in ?debug=1', await installStub());
await go('FightScene', { chapter: 3 }); await pg.waitForTimeout(300);
const f1 = await S(() => window.__bot.hpFail()); await pg.waitForTimeout(400);
const ov = await S(() => ({ state: window.__DR.G.run.state, rev: !!document.querySelector('[data-a="adrevive"]'), give: !!document.querySelector('[data-a="giveup"]') }));
await shot('01_revive_offer');
check('HP fail in Campaign → revive offer before settlement (overlay: watch ad / give up)', f1.state === 'revive' && ov.rev && ov.give && !f1.ended, { f1, ov });
const pre = await S(() => { const r = window.__DR.G.run, p = window.__DR.G.player; return { timer: r.timer, maxHp: p.maxHp, pkg: p.pkgHp, pkgMax: p.pkgMax, settled: window.__DR.Save.data.settled.length }; });
await click('[data-a="adrevive"]'); await pg.waitForTimeout(500);
const post = await S(() => { const r = window.__DR.G.run, p = window.__DR.G.player; return { state: r.state, revived: r.revived, hp: p.hp, maxHp: p.maxHp, timer: r.timer, inv: p.inv, pkg: p.pkgHp, ovl: document.querySelector('#modal.open') ? 1 : 0 }; });
check('revive: 50 % HP, +15 s timer, 3 s invulnerability, package HP +30 % (clamped), run continues', post.state === 'play' && post.revived && post.hp === Math.round(post.maxHp * 0.5) && Math.abs(post.timer - pre.timer - 15) < 0.2 && post.inv > 1 && post.inv <= 3 && post.pkg >= pre.pkg && post.pkg <= pre.pkgMax && !post.ovl, { pre, post });
await shot('02_revived_in_run');
const rr = await S(() => window.__bot.play()); await waitScene('RunSummary');
const rs = await S(() => ({ m: window.__DR.Save.data.mastery2, ul: window.__DR.Save.data.unlocked, ui: [...document.querySelectorAll('.rs-b')].map(e => e.textContent).join(' | ') }));
await shot('03_revived_run_summary');
check('revived run can succeed and unlock the next chapter but earns no mastery goal', rr.success && rr.revived && rr.settled.mastery.length === 0 && rs.ul >= 4 && !Object.keys(rs.m).some(k => /:3:|^COF:3|_3_/.test(k)), { rr: { s: rr.success, m: rr.settled.mastery }, ul: rs.ul });
// only once per run: a second fail after revive settles
await go('FightScene', { chapter: 3 }); await pg.waitForTimeout(300);
await S(() => window.__bot.hpFail()); await click('[data-a="adrevive"]'); await pg.waitForTimeout(400);
const f2 = await S(() => window.__bot.hpFail()); await waitScene('RunSummary');
check('revival is once per run: the next HP fail settles normally', f2.ended && f2.reason === 'hp', f2);
// decline path
await go('FightScene', { chapter: 3 }); await pg.waitForTimeout(300);
await S(() => window.__bot.hpFail()); await click('[data-a="giveup"]'); await waitScene('RunSummary');
const dc = await S(() => ({ s: window.__DR.G.run.success, r: window.__DR.G.run.reason, rev: !!window.__DR.G.run.revived }));
check('give up → normal fail settlement', dc.s === false && dc.r === 'hp' && !dc.rev, dc);
// cancelled ad → no revive, normal fail
await S(() => { window.__stubCfg.ad = 'canceled'; });
await go('FightScene', { chapter: 3 }); await pg.waitForTimeout(300);
await S(() => window.__bot.hpFail()); await click('[data-a="adrevive"]'); await waitScene('RunSummary');
const cc = await S(() => ({ s: window.__DR.G.run.success, rev: !!window.__DR.G.run.revived }));
check('cancelled revive ad → no revive, run fails normally', cc.s === false && !cc.rev, cc);
await S(() => { window.__stubCfg.ad = 'earned'; });

/* ---------------- 3) delivery double, rerolls ---------------- */
await go('FightScene', { chapter: 2 }); await pg.waitForTimeout(300);
const d1 = await S(() => window.__bot.play()); await waitScene('RunSummary'); await pg.waitForTimeout(300);
const hasDbl = await has('[data-a="addouble"]'); await shot('04_summary_double_offer');
const c0 = await coins(); await click('[data-a="addouble"]'); await pg.waitForTimeout(400);
const c1 = await coins(), base2 = await S(() => window.__DR.G.run.ch.coins), dbl = await has('[data-a="addouble"]');
await shot('05_summary_doubled');
const replay = await S(async () => (await window.__DR.Ads.delivery(window.__DR.G.run)).ok);
check('delivery double: + chapter base once, button becomes a "doubled" badge, second request refused', d1.success && hasDbl && c1 - c0 === base2 && !dbl && !replay && (await coins()) === c1, { c0, c1, base2 });
await go('FightScene', { chapter: 2 }); await pg.waitForTimeout(300);
await S(() => { const D = window.__DR, r = D.G.run; if (r.state === 'intro') D.Game.beginPicks(); r.rerolls = 0; D.Bus.emit('pick', { kind: r.pickKind }); }); await pg.waitForTimeout(400);
const rb = await S(() => ({ ad: !!document.querySelector('[data-a="adreroll"]'), coin: document.querySelector('[data-a="coinreroll"]')?.textContent }));
await shot('06_pick_extra_rerolls');
const off0 = await S(() => window.__DR.G.run.offer.join()); await click('[data-a="adreroll"]'); await pg.waitForTimeout(500);
const ar = await S(() => ({ off: window.__DR.G.run.offer.join(), rer: window.__DR.G.run.rerolls, ad: window.__DR.G.run.adReroll, btn: !!document.querySelector('[data-a="adreroll"]') }));
check('extra skill reroll (ad): offered after the free reroll is used, gives one new offer, once per run', rb.ad && ar.ad && ar.rer === 0 && ar.off !== off0 && !ar.btn, { rb, ar });
const cr0 = await coins(); await click('[data-a="coinreroll"]'); await pg.waitForTimeout(400);
const cr1 = await coins(), crb = await S(() => document.querySelector('[data-a="coinreroll"]')?.textContent || '');
check('coin reroll sink: 100 then 250 coins (Campaign / Nightmare), logged as a sink', cr0 - cr1 === 100 && /250/.test(crb) && (await S(() => window.__DR.Save.data.ledger.log.some(l => l.k === 'sink:reroll'))), { cr0, cr1, crb });
await S(() => window.__DR.Game.quit && window.__DR.Game.quit()); await go('MainMenu');

/* ---------------- 4) daily gift, task refresh, garage bonus ---------------- */
await S(() => window.__DR.Clock.setClock(() => new Date('2026-12-11T12:00:00'))); // new day: fresh, unfinished daily tasks
await go('MetaHub'); await click('[data-a="view"][data-v="daily"]').catch(() => {});
const g0 = await coins(), giftBtn = await has('[data-a="adgift"]'); await shot('07_daily_gift_refresh');
await click('[data-a="adgift"]'); await pg.waitForTimeout(500);
const g1 = await coins(), giftAfter = await has('[data-a="adgift"]');
check('daily gift: 250 coins, 1 per day, row disappears', giftBtn && g1 - g0 === 250 && !giftAfter, { g0, g1 });
const ids0 = await S(() => window.__DR.Save.data.meta.daily.ids.slice());
const canRef = await has('[data-a="refresh"]'); if (canRef) await click('[data-a="refresh"]');
const ids1 = await S(() => window.__DR.Save.data.meta.daily.ids.slice()), g2 = await coins(), refAfter = await has('[data-a="refresh"]');
check('daily task refresh sink: 150 coins, one task replaced, once per day', canRef && g1 - g2 === 150 && ids0.join() !== ids1.join() && !refAfter, { ids0, ids1 });
await go('Garage'); const ga0 = await coins(); const garBtn = await has('[data-a="adgarage"]'); await shot('08_garage_bonus');
await click('[data-a="adgarage"]'); await pg.waitForTimeout(500); await click('[data-a="adgarage"]'); await pg.waitForTimeout(500);
const ga1 = await coins(), garAfter = await has('[data-a="adgarage"]');
check('garage bonus: 500 coins, 2 per day, then hidden', garBtn && ga1 - ga0 === 1000 && !garAfter, { ga0, ga1 });
await S(() => { window.__stubCfg.ad = 'no_fill'; window.__DR.Clock.setClock(() => new Date('2026-12-12T09:00:00')); }); await go('Garage');
const nf0 = await coins(); await click('[data-a="adgarage"]'); await pg.waitForTimeout(500);
check('no fill / failed ad: no coins, offer stays available', (await coins()) === nf0 && (await has('[data-a="adgarage"]')));
await S(() => { window.__stubCfg.ad = 'earned'; });

/* ---------------- 5) store ---------------- */
await go('MainMenu'); await pg.waitForTimeout(300);
check('store "+" button appears only with a billing provider', await has('[data-store]'));
await click('[data-store]'); await pg.waitForTimeout(600); await shot('09_store');
const st0 = await coins(); await click('[data-st="buy"][data-id="coins_small"]'); await pg.waitForTimeout(500);
const st1 = await coins(), msg = await S(() => document.querySelector('.st-msg')?.textContent || '');
check('store purchase (verified): +1000 coins, consumable consumed, status shown', st1 - st0 === 1000 && msg.length > 0 && (await S(() => window.__stubCfg.finished.at(-1)[1] === true)), { st0, st1, msg });
const dupr = await S(() => { const t = window.__stubCfg.finished.at(-1)[0]; return window.DeliveRogueOnPurchase({ status: 'purchased', token: t, productId: 'coins_small', verified: true }).status; });
check('duplicate native callback for the same token pays nothing', dupr === 'duplicate' && (await coins()) === st1, dupr);
await S(() => { window.__stubCfg.buy.coins_medium = { status: 'canceled' }; }); await click('[data-st="buy"][data-id="coins_medium"]'); await pg.waitForTimeout(400);
await S(() => { window.__stubCfg.buy.coins_medium = { verified: false }; }); await click('[data-st="buy"][data-id="coins_medium"]'); await pg.waitForTimeout(400);
check('canceled / unverified purchase grants nothing', (await coins()) === st1);
await S(() => { window.__stubCfg.buy.coins_large = { status: 'pending', token: 'spend1' }; }); await click('[data-st="buy"][data-id="coins_large"]'); await pg.waitForTimeout(400);
await shot('10_store_pending');
const pend = await S(() => window.__DR.Save.data.econ.iap.spend1);
const late = await S(() => window.DeliveRogueOnPurchase({ status: 'purchased', token: 'spend1', productId: 'coins_large', verified: true }).status);
check('pending purchase → nothing yet; later purchased callback grants 10000 once', pend && pend.s === 'pending' && late === 'granted' && (await coins()) === st1 + 10000, { pend, late });
await click('[data-st="buy"][data-id="supporter_pack"]'); await pg.waitForTimeout(500);
const sup = await S(() => ({ badge: window.__DR.Store.hasBadge('supporter'), owned: !document.querySelector('[data-st="buy"][data-id="supporter_pack"]') }));
await shot('11_store_supporter_owned');
check('supporter pack: 3000 coins + badge, then shown as owned (non-consumable, acknowledged)', sup.badge && sup.owned && (await coins()) === st1 + 13000 && (await S(() => window.__stubCfg.finished.at(-1)[1] === false)), sup);
await click('[data-st="restore"]'); await pg.waitForTimeout(400);
check('restore on the same save adds nothing', (await coins()) === st1 + 13000);
await click('[data-st="close"]'); await pg.waitForTimeout(300); await shot('12_supporter_badge_menu');
check('supporter badge shown on the profile chip', await has('.p-sup'));

/* ---------------- 6) persistence + stub removal ---------------- */
const preS = await S(() => JSON.stringify({ e: window.__DR.Save.data.econ, c: window.__DR.Save.data.coins }));
await pg.reload(); await ready(); await installBot();
const postS = await S(() => JSON.stringify({ e: window.__DR.Save.data.econ, c: window.__DR.Save.data.coins }));
const k2 = await S(() => window.__DR.Platform.kind);
check('economy state survives a reload; the stub does not (browser again after reload)', preS === postS && k2 === 'browser', { k2 });

let fail = 0; for (const c of checks) { console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name + (c.detail && (!c.ok || c.detail.length < 260) ? ' — ' + c.detail : '')); if (!c.ok) fail++; }
console.log(errs.length ? 'FAIL console errors: ' + errs.slice(0, 3).join(' | ') : 'PASS no console errors'); if (errs.length) fail++;
console.log(`\n${checks.length + 1 - fail}/${checks.length + 1} passed`);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
