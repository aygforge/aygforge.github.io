// tests/unit/economy.test.mjs — Phase 12 Economy & Platform: chapter curve, reward formula, anti fail-farming,
// coin sinks, rewarded ads (earned / cancel / fail / no fill / duplicate callbacks / daily limits), IAP (verified
// grant once, pending → purchased, canceled, unverified, duplicate token, non-consumable once, restore, refund),
// browser build without a provider (nothing granted, nothing offered). The stub is test / debug only.
import './_storage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Save } from '../../src/core/SaveManager.js';
import { Clock } from '../../src/core/Clock.js';
import { Progression } from '../../src/systems/Progression.js';
import { Modes } from '../../src/systems/GameModeController.js';
import { Meta } from '../../src/systems/Meta.js';
import { Ads, Store, Sinks } from '../../src/systems/Monetization.js';
import { ReviveHook } from '../../src/systems/ReviveHook.js';
import { PlatformAdapter } from '../../src/platform/PlatformAdapter.js';
import { CHAPTERS, EPISODE_ORDER } from '../../src/data/chapters.js';
import { MM_BASE } from '../../src/data/modes.js';
import { CONFIG } from '../../src/data/config.js';
import { COSMETICS } from '../../src/data/cosmetics.js';
import { GARAGE_GROWTH } from '../../src/data/garage.js';
import { AD_PLACEMENTS, EPISODE_ECON, IAP_PRODUCTS, chapterBase, deliveryReward, FAIL } from '../../src/data/economy.js';

let seq = 70000, gtok = 0, now = new Date(2026, 11, 10, 12); Clock.setClock(() => now);
const baseStats = o => Object.assign({ kills: 0, eliteKills: 0, pkgPct: 1, pkgDmg: 0, time: 30, playerDmg: 5, hp: 90, maxHp: 100, pkgHp: 100, pkgMax: 100, steamHits: 0, hazHits: 0, impacts: 0, risky: false, drops: 1, dropsTotal: 1, progress: 1 }, o);
const mk = (n, o = {}, extra = {}) => Object.assign({ id: 'e' + seq, seq: ++seq, ch: CHAPTERS[n - 1], n, mode: 'campaign', mm: Object.assign({}, MM_BASE), success: true, reason: null,
  stats: baseStats(o), skills: [], evos: [], pickN: 0, timer: CHAPTERS[n - 1].timer, pkg: { id: 'STANDARD_ORDER', ruleId: 'STANDARD_ORDER', reward: 1 }, rerolls: 0 }, extra);
function stub(opts = {}) {
  const st = { ad: opts.ad || 'earned', tok: 0, dupToken: opts.dupToken, purchases: opts.purchases || {}, finished: [], restoreItems: opts.restore || [] };
  PlatformAdapter.installStub({
    ads: { showRewarded: async () => ({ status: st.ad, token: st.dupToken || 'ad' + (++gtok) }) },
    billing: { products: async () => IAP_PRODUCTS.map(p => ({ id: p.id, price: '₺' + p.usd })), purchase: async id => Object.assign({ productId: id, token: 'pt' + (++gtok), status: 'purchased', verified: true }, st.purchases[id] || {}),
      restore: async () => ({ status: 'ok', items: st.restoreItems }), finish: async (t, c) => { st.finished.push([t, c]); return { status: 'ok' }; } },
  });
  return st;
}
const fresh = () => { Save.reset(); return Save.data; };

test('economy config: episode curve E1 100/400 … E10 370/1500, rising chapter base, garage ×1.20, skins 5000, Nightmare ×2', () => {
  assert.deepEqual(EPISODE_ORDER.map(ep => EPISODE_ECON[ep]), [[100, 400], [130, 500], [160, 600], [190, 700], [220, 800], [250, 900], [280, 1000], [310, 1100], [340, 1200], [370, 1500]]);
  EPISODE_ORDER.forEach(ep => { const l = CHAPTERS.filter(c => c.ep === ep); assert.equal(l[0].coins, EPISODE_ECON[ep][0]); l.forEach((c, i) => { assert.equal(c.coins, chapterBase(c)); if (i) assert.ok(c.coins > l[i - 1].coins, c.id); });
    assert.equal(CONFIG.bossFirstClearCoins[ep], EPISODE_ECON[ep][1]); });
  assert.ok(CHAPTERS.every(c => typeof c.legacyCoins === 'number'), 'migrated table kept as legacyCoins');
  assert.equal(GARAGE_GROWTH, 1.2); assert.equal(COSMETICS.reduce((a, c) => a + c.price, 0), 5000); assert.equal(CONFIG.modes.nightmare.reward, 2);
  assert.equal(AD_PLACEMENTS.daily_gift.coins, 250); assert.equal(AD_PLACEMENTS.garage_bonus.coins, 500); assert.equal(AD_PLACEMENTS.garage_bonus.perDay, 2);
  assert.deepEqual(IAP_PRODUCTS.map(p => [p.id, p.coins, p.usd, p.type]), [['coins_small', 1000, 0.99, 'consumable'], ['starter_pack', 2000, 1.99, 'once'], ['coins_medium', 4000, 2.99, 'consumable'], ['coins_large', 10000, 5.99, 'consumable'], ['supporter_pack', 3000, 4.99, 'once']]);
});

test('delivery formula: round(base × (1 + first + perf + package + risk) × mode); 2★/3★ not additive', () => {
  assert.equal(deliveryReward(100, {}).total, 100);
  assert.equal(deliveryReward(100, { first: true, stars: 3, pkgReward: 1.4, risky: true }).total, Math.round(100 * (1 + 0.5 + 0.3 + 0.4 + 0.1)));
  assert.equal(deliveryReward(100, { stars: 2 }).total, 115); assert.equal(deliveryReward(100, { stars: 3 }).total, 130);
  assert.equal(deliveryReward(200, { first: true, modeMul: 2 }).total, 600);
  // real settle: C1 first clear, 3 stars (fast, no damage, package 100 %), risky
  const s = fresh(); const r = Progression.settle(mk(1, { time: 10, playerDmg: 0, risky: true }));
  const base = CHAPTERS[0].coins; assert.equal(r.base, base); assert.equal(r.firstBonus, 50); assert.equal(r.riskBonus, 10);
  assert.equal(r.coins, Math.round(base * (1 + 0.5 + (r.stars === 3 ? 0.3 : r.stars === 2 ? 0.15 : 0) + 0.1)) + r.killBonus + r.skillBonus + r.mastery.length * CONFIG.masteryCoins + (r.eventBonus || 0));
  assert.ok(s.coins >= r.coins);
});

test('failure: small consolation with real progress, repeated fails on the same chapter decay to 0, success resets', () => {
  fresh(); const pay = () => Progression.settle(mk(3, { progress: 0.8, time: 40 }, { success: false, reason: 'hp' })).coins;
  const a = pay(), b = pay(), c = pay(), d = pay();
  assert.ok(a > 0 && b > 0 && c > 0); assert.equal(d, 0); assert.ok(b < a && c < b);
  assert.equal(a, Math.round(Math.min(CHAPTERS[2].coins * FAIL.pct * 0.8, CHAPTERS[2].coins * FAIL.pct)));
  assert.equal(Progression.settle(mk(3, { progress: 0.1, time: 40 }, { success: false, reason: 'hp' })).coins, 0, 'no progress no coins');
  Save.data.unlocked = 3; Progression.settle(mk(3)); assert.equal(Save.data.econ.fails['campaign:COF:3'], undefined);
  assert.ok(pay() > 0, 'streak reset after a success');
});

test('browser build: no provider → nothing offered, nothing granted, every request ends without reward', async () => {
  PlatformAdapter.removeStub(); const s = fresh(); const c0 = s.coins; const run = mk(1, {}, { state: 'play' });
  assert.equal(PlatformAdapter.kind, 'browser'); assert.equal(Ads.available, false); assert.equal(Store.available, false);
  assert.equal(Ads.canRevive(run, 'hp'), false); assert.equal(ReviveHook.offer(run, 'hp'), false); assert.equal(Ads.giftLeft(), 0); assert.equal(Ads.canDouble(run), false);
  assert.equal((await Ads.dailyGift()).ok, false); assert.equal((await Store.purchase('coins_small')).status, 'unavailable'); assert.equal(Save.data.coins, c0);
});

test('rewarded ads: earned pays once; cancel / fail / no fill pay nothing; duplicate token rejected; daily limits', async () => {
  const s = fresh(); let st = stub(); const c0 = s.coins;
  assert.ok((await Ads.dailyGift()).ok); assert.equal(Save.data.coins, c0 + 250); assert.equal(Ads.giftLeft(), 0); assert.equal((await Ads.dailyGift()).status, 'limit');
  assert.ok((await Ads.garageBonus()).ok); assert.ok((await Ads.garageBonus()).ok); assert.equal((await Ads.garageBonus()).status, 'limit'); assert.equal(Save.data.coins, c0 + 250 + 1000);
  now = new Date(2026, 11, 11, 9); assert.equal(Ads.giftLeft(), 1); assert.equal(Ads.garageLeft(), 2);
  for (const bad of ['canceled', 'failed', 'no_fill']) { st.ad = bad; const c = Save.data.coins; const r = await Ads.dailyGift(); assert.equal(r.ok, false); assert.equal(r.status, bad); assert.equal(Save.data.coins, c); }
  st = stub({ dupToken: 'same-token' }); const c1 = Save.data.coins; assert.ok((await Ads.dailyGift()).ok); assert.ok((await Ads.garageBonus()).ok === false, 'a replayed callback token never pays'); assert.equal(Save.data.coins, c1 + 250);
  // concurrent taps: one ad at a time per placement
  stub(); const [x, y] = await Promise.all([Ads.garageBonus(), Ads.garageBonus()]); assert.ok(x.ok !== y.ok || (!x.ok && !y.ok)); assert.ok([x.status, y.status].includes('busy'));
});

test('delivery double + revival + extra reroll: per run, Campaign / Nightmare only, revived run keeps no mastery / no-damage record', async () => {
  fresh(); stub(); Save.data.unlocked = 5; Save.write();
  const run = mk(2); run.settled = Progression.settle(run); const c0 = Save.data.coins;
  assert.ok(Ads.canDouble(run)); assert.ok((await Ads.delivery(run)).ok); assert.equal(Save.data.coins, c0 + CHAPTERS[1].coins); assert.equal(run.adDoubled, CHAPTERS[1].coins);
  assert.equal(Ads.canDouble(run), false); assert.equal((await Ads.delivery(run)).ok, false, 'once per run');
  const failed = mk(3, {}, { success: false, reason: 'hp' }); assert.equal(Ads.canDouble(failed), false);
  // revival eligibility
  const rv = mk(3, {}, { state: 'play' }); assert.ok(Ads.canRevive(rv, 'hp') && Ads.canRevive(rv, 'time'));
  assert.equal(Ads.canRevive(rv, 'pkg'), false); assert.equal(Ads.canRevive(rv, 'hot'), false, 'package rules are never revivable');
  assert.equal(Ads.canRevive(mk(3, {}, { mode: 'endless' }), 'hp'), false); assert.equal(Ads.canRevive(mk(3, {}, { mode: 'timeAttack' }), 'hp'), false);
  assert.equal(Ads.canRevive(mk(3, {}, { mode: 'nightmare' }), 'hp'), true);
  rv.state = 'revive'; let applied = 0; assert.ok((await Ads.revive(rv, () => { applied++; })).ok); assert.equal(applied, 1);
  rv.revived = true; rv.reviveOffered = true; assert.equal(Ads.canRevive(rv, 'hp'), false, 'once per run');
  const st = stub({ ad: 'canceled' }); const rv2 = mk(3, {}, { state: 'revive' }); applied = 0; assert.equal((await Ads.revive(rv2, () => { applied++; })).ok, false); assert.equal(applied, 0); void st;
  // revived run: success + unlock allowed, but no mastery and no no-damage telemetry
  stub(); Save.data.stars[3] = 3; Save.data.completed[3] = true; Save.data.unlocked = 5; Save.write();
  const nod = Save.data.tele.nodmg || 0, m0 = Object.keys(Save.data.mastery2).length;
  const rr = mk(4, { playerDmg: 0, time: 5, eliteKills: 9, kills: 40 }, { revived: true }); rr.settled = Progression.settle(rr);
  assert.ok(rr.settled.unlockedNext || Save.data.unlocked >= 5); assert.equal(Object.keys(Save.data.mastery2).length, m0); assert.equal(Save.data.tele.nodmg || 0, nod);
  // extra reroll: after the free ones, one ad reroll, Campaign / Nightmare only
  const pk = mk(5, {}, { state: 'pick', rerolls: 0 }); assert.ok(Ads.canReroll(pk)); assert.ok((await Ads.reroll(pk)).ok); assert.equal(pk.rerolls, 1); pk.rerolls = 0; assert.equal(Ads.canReroll(pk), false, 'one ad reroll per run');
  assert.equal(Ads.canReroll(mk(5, {}, { state: 'pick', rerolls: 0, mode: 'daily' })), false);
});

test('IAP: verified purchase grants once per token; pending → purchased later; canceled / failed / unverified grant nothing; non-consumables once; restore; refund', async () => {
  const s = fresh(); const st = stub(); const c0 = s.coins;
  let r = await Store.purchase('coins_small'); assert.equal(r.status, 'granted'); assert.equal(Save.data.coins, c0 + 1000); assert.deepEqual(st.finished.at(-1), [st.finished.at(-1)[0], true], 'consumable consumed');
  const tok = st.finished.at(-1)[0]; assert.equal(Store.onTransaction({ status: 'purchased', token: tok, productId: 'coins_small', verified: true }).status, 'duplicate'); assert.equal(Save.data.coins, c0 + 1000);
  st.purchases.coins_medium = { status: 'canceled' }; assert.equal((await Store.purchase('coins_medium')).status, 'canceled');
  st.purchases.coins_medium = { status: 'failed' }; assert.equal((await Store.purchase('coins_medium')).status, 'failed');
  st.purchases.coins_medium = { verified: false }; assert.equal((await Store.purchase('coins_medium')).status, 'unverified'); assert.equal(Save.data.coins, c0 + 1000);
  st.purchases.coins_large = { status: 'pending', token: 'late-1' }; assert.equal((await Store.purchase('coins_large')).status, 'pending'); assert.equal(Save.data.econ.iap['late-1'].s, 'pending'); assert.equal(Save.data.coins, c0 + 1000);
  assert.equal(Store.onTransaction({ status: 'purchased', token: 'late-1', productId: 'coins_large', verified: true }).status, 'granted'); assert.equal(Save.data.coins, c0 + 11000); assert.equal(Save.data.econ.iap['late-1'].s, 'granted');
  // non-consumable: starter once, supporter badge
  assert.equal((await Store.purchase('starter_pack')).status, 'granted'); assert.equal((await Store.purchase('starter_pack')).status, 'owned'); assert.equal(Save.data.coins, c0 + 13000);
  assert.equal((await Store.purchase('supporter_pack')).status, 'granted'); assert.ok(Store.hasBadge('supporter')); assert.equal(Save.data.coins, c0 + 16000);
  assert.equal(st.finished.filter(x => x[1] === false).length, 2, 'non-consumables acknowledged, not consumed');
  // reinstall: a fresh save restores the entitlement; coins of an already-handled token are never paid again on this save
  const restoreItems = Object.entries(Save.data.econ.iap).filter(([, v]) => v.p === 'supporter_pack').map(([t]) => ({ token: t, productId: 'supporter_pack', state: 'purchased' }));
  const save = JSON.parse(JSON.stringify(Save.data)); const r2 = await (stub({ restore: restoreItems }), Store.restore()); assert.equal(r2.n, 0, 'same save: nothing new'); assert.equal(Save.data.coins, c0 + 16000);
  // refund removes the badge
  Store.onTransaction({ status: 'refunded', token: restoreItems[0].token, productId: 'supporter_pack' }); assert.equal(Store.hasBadge('supporter'), false);
  // hostile econ data is sanitized on load
  save.econ.iap['bad token!'] = { p: 'coins_small', s: 'granted' }; save.econ.iap.x = { p: 'nope', s: 'granted' }; save.econ.badges = ['supporter', 'admin'];
  const v = Save.validate(save); assert.equal(v.econ.iap['bad token!'], undefined); assert.equal(v.econ.iap.x, undefined); assert.deepEqual(v.econ.badges, ['supporter']);
  PlatformAdapter.removeStub();
});

test('coin sinks: extra coin rerolls (max 2, Campaign / Nightmare), daily task refresh once per day (never a finished / claimed task)', () => {
  const s = fresh(); s.coins = 1000; Save.write();
  const run = mk(1, {}, { state: 'pick', rerolls: 0 }); assert.equal(Sinks.rerollCost(run), 100);
  assert.ok(Sinks.reroll(run)); assert.equal(Save.data.coins, 900); assert.equal(run.rerolls, 1); run.rerolls = 0;
  assert.ok(Sinks.reroll(run)); assert.equal(Save.data.coins, 650); run.rerolls = 0; assert.equal(Sinks.reroll(run), false, 'max 2');
  assert.equal(Sinks.rerollCost(mk(1, {}, { mode: 'endless' })), null, 'record modes: no paid reroll');
  Meta.tick(); const ids = Save.data.meta.daily.ids.slice(), t0 = ids[0];
  const nid = Meta.refreshTask(t0); assert.ok(typeof nid === 'string' && nid !== t0 && !ids.includes(nid)); assert.equal(Save.data.coins, 500);
  assert.equal(Meta.refreshTask(Save.data.meta.daily.ids[1]), false, 'once per day'); assert.equal(Save.data.coins, 500);
  now = new Date(2026, 11, 13, 9); Meta.tick(); const t = Meta.tasks('daily')[0]; Save.data.tele[t.m] = (Save.data.tele[t.m] || 0) + t.n; Save.write();
  assert.equal(Meta.refreshTask(t.id), false, 'finished task cannot be refreshed');
  Clock.setClock(null);
});

test('production build refuses the test stub (no fake rewards outside debug / tests)', () => {
  globalThis.__DR_TEST__ = false;
  try { assert.equal(PlatformAdapter.installStub({ ads: { showRewarded: async () => ({ status: 'earned', token: 'x' }) } }), false); assert.equal(PlatformAdapter.testMode, false); assert.equal(Ads.available, false); }
  finally { globalThis.__DR_TEST__ = true; }
});
