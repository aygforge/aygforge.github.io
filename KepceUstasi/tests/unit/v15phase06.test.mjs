// V1.5 Phase 06: hybrid store (Google Play Billing adapter), purchase states, restore, Chef Growth Pack, ads table,
// event compatibility. Billing / ad results here come from a MOCK plugin object (unit-level stand-in): this is NOT a
// real Google Play purchase test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PRODUCTS, productById, visibleProducts, contentsOf, reconcile, growthState, claimGrowth, growthReward, GROWTH_REWARDS, handlePurchase, storeBadges } from '../../src/systems/Store.js';
import { PurchaseService, PRODUCTS as PRODUCT_TEXT } from '../../src/platform/PurchaseService.js';
import { buyProduct, syncPurchases } from '../../src/platform/StoreFlow.js';
import { hasEntitlement, interstitialDue, noteRunCompleted, consumeAdReward } from '../../src/systems/Monetization.js';
import { MONETIZATION } from '../../src/platform/monetization.config.js';
import { AdService } from '../../src/platform/AdService.js';
import { defaultSave, SaveService } from '../../src/systems/SaveService.js';
import { LEVEL_COUNT } from '../../src/data/stages.js';
import { owns, COSMETICS } from '../../src/events/Cosmetics.js';
import { EVENT_CONFIGS, eventState } from '../../src/events/EventManager.js';
import { memStorage } from './helpers.mjs';

const read = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const clear = (s, l) => {
  s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
  s.stageProgress.highestUnlocked = Math.max(s.stageProgress.highestUnlocked, Math.min(LEVEL_COUNT, l + 1));
};
const saveAt = (n) => { const s = defaultSave(); for (let l = 1; l <= n; l++) clear(s, l); return s; };
const appOf = (save) => ({ save, persisted: 0, persist() { this.persisted++; } });

// Mock GameBilling plugin: scripted purchase results + a purchase list like queryPurchases.
function mockBilling({ prices = {}, result = null } = {}) {
  const m = {
    owned: [], finished: [], log: [],
    async initialize() { return { status: 'ready' }; },
    async getProducts({ ids }) { return { status: 'ok', products: ids.filter((id) => prices[id]).map((id) => ({ id, price: prices[id] })) }; },
    async purchase({ productId }) { m.log.push(productId); return typeof result === 'function' ? result(productId) : result; },
    async finish({ token, consumable }) { m.finished.push([token, consumable]); return { status: 'ok' }; },
    async queryPurchases() { return { status: 'ok', purchases: m.owned }; },
  };
  return m;
}

test('catalog: Play-valid unique ids, old ids kept, TR/EN texts, no hard-coded prices, contents valid', () => {
  const ids = PRODUCTS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.match(id, /^[a-z0-9][a-z0-9_.]{0,139}$/, id));
  for (const old of ['remove_ads', 'starter_pack', 'tip_pack', 'apron_cosmetic']) assert.ok(productById(old), old);
  assert.deepEqual(Object.keys(MONETIZATION.billing.products).sort(), [...ids].sort());
  PRODUCTS.forEach((p) => {
    assert.ok(['consumable', 'non_consumable'].includes(p.type), p.id);
    assert.ok(!('price' in p), 'price only from Google Play');
    if (!p.hidden) assert.notEqual(PRODUCT_TEXT.find((x) => x.id === p.id).name, p.id);
    (p.cosmetics || []).forEach((c) => assert.ok(COSMETICS[c], c));
  });
  const groups = new Set(PRODUCTS.filter((p) => !p.hidden).map((p) => p.group));
  ['offers', 'tips', 'energy', 'materials', 'cosmetics', 'seasonal'].forEach((g) => assert.ok(groups.has(g), g));
  assert.equal(PRODUCTS.filter((p) => p.group === 'tips').length, 3);
  assert.equal(PRODUCTS.filter((p) => p.group === 'energy').length, 3);
  assert.equal(GROWTH_REWARDS.length, 12);
  assert.ok(growthReward(12).cosmetic, 'final growth reward has a cosmetic');
  // consumables scale with progress
  assert.ok(contentsOf(saveAt(60), 'tip_pack').tips > contentsOf(saveAt(3), 'tip_pack').tips);
  // no store product sells the event currency
  PRODUCTS.forEach((p) => assert.ok(!JSON.stringify(p).includes('snowflake'), p.id));
});

test('web / standalone: no billing -> unavailable, no price, no grant', async () => {
  const svc = new PurchaseService(() => null);
  assert.equal(svc.isAvailable(), false);
  const list = await svc.listProducts();
  assert.ok(list.every((p) => p.price === null && p.available === false));
  const app = appOf(saveAt(5));
  const tips = app.save.tips;
  const r = await buyProduct(app, 'tip_pack', svc);
  assert.deepEqual([r.state, r.ok, app.save.tips], ['unavailable', false, tips]);
  assert.equal((await syncPurchases(app, svc)).status, 'unavailable');
});

test('purchase states: success grants once then finishes; pending / cancel / fail grant nothing; duplicate is safe', async () => {
  let n = 0;
  const plug = mockBilling({ prices: { tip_pack: '₺34,99', remove_ads: '₺99,99', starter_pack: '₺69,99' }, result: (id) => ({ state: 'purchased', token: `tok-${id}-${n++}` }) });
  const svc = new PurchaseService(() => plug);
  const app = appOf(saveAt(5));
  const list = await svc.listProducts(['tip_pack', 'parts_pack']);
  assert.equal(list.find((p) => p.id === 'tip_pack').price, '₺34,99');
  assert.equal(list.find((p) => p.id === 'parts_pack').available, false, 'not set up in the store -> not buyable');

  const tips0 = app.save.tips;
  const want = contentsOf(app.save, 'tip_pack').tips;
  const r = await buyProduct(app, 'tip_pack', svc);
  assert.deepEqual([r.state, r.ok, app.save.tips - tips0], ['purchased', true, want]);
  assert.deepEqual(plug.finished.at(-1), ['tok-tip_pack-0', true], 'consumable consumed after the grant');
  assert.ok(app.persisted >= 1);
  // the same token again (duplicate callback) -> no second grant
  assert.equal(handlePurchase(app.save, { productId: 'tip_pack', token: 'tok-tip_pack-0', state: 'purchased' }).reason, 'duplicate');
  assert.equal(app.save.tips - tips0, want);

  // non-consumable: acknowledged, never granted twice under another token
  const ra = await buyProduct(app, 'remove_ads', svc);
  assert.ok(ra.ok && hasEntitlement(app.save, 'remove_ads'));
  assert.deepEqual(plug.finished.at(-1)[1], false);
  assert.equal(handlePurchase(app.save, { productId: 'remove_ads', token: 'other', state: 'purchased' }).reason, 'owned');

  for (const state of ['pending', 'cancelled', 'failed', 'owned']) {
    const p2 = mockBilling({ prices: { tip_pack: '$0.99' }, result: { state, token: state === 'pending' ? 'tok-pend' : undefined } });
    const s2 = new PurchaseService(() => p2);
    const before = app.save.tips;
    const x = await buyProduct(app, 'tip_pack', s2);
    assert.deepEqual([x.state, x.ok, app.save.tips, p2.finished.length], [state, false, before, 0], state);
  }
  // an exception in the bridge is a failure, not a purchase
  const bad = new PurchaseService(() => ({ ...mockBilling({ prices: { tip_pack: '$1' } }), purchase: async () => { throw new Error('x'); } }));
  assert.equal((await buyProduct(app, 'tip_pack', bad)).state, 'failed');
});

test('pending -> purchased later, closed-app delivery, restore of permanent rights only, old no-ads kept', async () => {
  const plug = mockBilling({ prices: { tip_pack: '$0.99' } });
  const svc = new PurchaseService(() => plug);
  const app = appOf(saveAt(5));
  const tips0 = app.save.tips;
  // a pending payment is listed but not granted
  plug.owned = [{ productId: 'tip_pack', token: 'pend-1', state: 'pending', acknowledged: false }];
  let r = await syncPurchases(app, svc);
  assert.deepEqual([r.granted.length, app.save.tips, plug.finished.length], [0, tips0, 0]);
  // it completes (app was closed): delivered once and consumed
  plug.owned = [{ productId: 'tip_pack', token: 'pend-1', state: 'purchased', acknowledged: false }];
  r = await syncPurchases(app, svc);
  assert.equal(r.granted.length, 1);
  const after = app.save.tips;
  assert.ok(after > tips0);
  assert.deepEqual(plug.finished, [['pend-1', true]]);
  r = await syncPurchases(app, svc); // the store still lists it (consume failed): no second grant
  assert.deepEqual([r.granted.length, app.save.tips], [0, after]);

  // new device: acknowledged non-consumables come back as rights (+cosmetics), the starter pack's resources do not
  const fresh = appOf(saveAt(5));
  const t1 = fresh.save.tips;
  plug.owned = [
    { productId: 'remove_ads', token: 'a1', state: 'purchased', acknowledged: true },
    { productId: 'starter_pack', token: 'a2', state: 'purchased', acknowledged: true },
    { productId: 'cosmetic_pack_pirate', token: 'a3', state: 'purchased', acknowledged: true },
  ];
  r = await syncPurchases(fresh, svc);
  assert.deepEqual(r.restored.sort(), ['cosmetic_pack_pirate', 'remove_ads', 'starter_pack']);
  assert.ok(owns(fresh.save, 'regular_outfit_pirate') && owns(fresh.save, 'regular_hat_pirate'));
  assert.equal(fresh.save.tips, t1, 'one-time resources are not paid again on restore');
  assert.equal((await syncPurchases(fresh, svc)).restored.length, 0, 'restore is idempotent');

  // an old save with the no-ads right keeps it even if the store list is empty (another account / refund unknown)
  const old = appOf(saveAt(30));
  old.save.iap.entitlements.push('remove_ads');
  plug.owned = [];
  await syncPurchases(old, svc);
  assert.ok(hasEntitlement(old.save, 'remove_ads'));
  for (let i = 0; i < 6; i++) noteRunCompleted(old.save);
  assert.equal(interstitialDue(old.save, Date.now() + 1e9), false, 'no interstitial with no-ads');
  assert.equal(consumeAdReward(old.save, { status: 'rewarded', verified: true, rewardId: 'opt-1' }), true, 'rewarded ads stay optional');
});

test('visibility: starter pack after L2, seasonal pack only while its event is active, legacy hidden', () => {
  const ids = (s) => visibleProducts(s).map((p) => p.id);
  assert.ok(!ids(saveAt(1)).includes('starter_pack'));
  assert.ok(ids(saveAt(2)).includes('starter_pack'), 'Menemen chapter 3 open');
  assert.ok(!ids(saveAt(50)).includes('apron_cosmetic'));
  const cfg = EVENT_CONFIGS.find((c) => c.eventId === 'winter_fest_2027');
  // the approved event stays as configured: disabled, dates unchanged, currency not purchasable
  assert.deepEqual([cfg.enabled, cfg.startAt, cfg.endAt, cfg.currency.purchasable], [false, '2026-12-24T00:00:00+03:00', '2027-01-08T00:00:00+03:00', false]);
  const inEvent = Date.parse('2026-12-30T12:00:00Z');
  assert.equal(eventState(cfg, inEvent), 'disabled');
  assert.ok(!visibleProducts(saveAt(40), null, inEvent).some((p) => p.id === 'winter_fest_pack_2027'));
  cfg.enabled = true; // what enabling the event would do (restored below)
  try {
    assert.ok(visibleProducts(saveAt(40), null, inEvent).some((p) => p.id === 'winter_fest_pack_2027'));
    assert.ok(!visibleProducts(saveAt(40), null, Date.parse('2027-02-01T00:00:00Z')).some((p) => p.id === 'winter_fest_pack_2027'), 'gone after the event');
  } finally { cfg.enabled = false; }
});

test('Chef Growth Pack: retroactive, once per episode, final cosmetic', () => {
  const s = saveAt(30);
  assert.deepEqual([1, 3, 4].map((e) => growthState(s, e)), ['needs_pack', 'needs_pack', 'locked']);
  assert.equal(claimGrowth(s, 1).ok, false);
  assert.ok(handlePurchase(s, { productId: 'chef_growth_pack', token: 'g1', state: 'purchased' }).ok);
  assert.equal(storeBadges(s), 3, 'episodes 1-3 already finished -> claimable');
  const t0 = s.tips;
  const r = claimGrowth(s, 1);
  assert.ok(r.ok);
  assert.equal(s.tips - t0, growthReward(1).tips);
  assert.equal(claimGrowth(s, 1).reason, 'claimed');
  assert.equal(growthState(s, 4), 'locked');
  for (let l = 31; l <= 120; l++) clear(s, l);
  for (let e = 2; e <= 12; e++) assert.ok(claimGrowth(s, e).ok, `episode ${e}`);
  assert.ok(owns(s, growthReward(12).cosmetic));
  assert.equal(storeBadges(s), 0);
  // persisted through the save service
  const st = memStorage();
  new SaveService(st).save(s);
  const back = new SaveService(st).load();
  assert.deepEqual([hasEntitlement(back, 'chef_growth_pack'), back.iap.growthClaimed.length], [true, 12]);
});

test('ads: 10 production units configured and mirrored natively, failures never reward', async () => {
  const java = read('android/app/src/main/java/com/aygforge/kepceustasi/GameAdsPlugin.java');
  const units = MONETIZATION.admob.units;
  assert.deepEqual(units, {
    rewarded_continue: 'ca-app-pub-4335865220444326/3340521659',
    rewarded_tip_bonus: 'ca-app-pub-4335865220444326/9714358311',
    rewarded_reroll: 'ca-app-pub-4335865220444326/3666603525',
    rewarded_energy_refill: 'ca-app-pub-4335865220444326/7414276849',
    interstitial: 'ca-app-pub-4335865220444326/8769263101',
    rewarded_patrol_double: 'ca-app-pub-4335865220444326/9680295182',
    rewarded_quick_patrol: 'ca-app-pub-4335865220444326/2508061375',
    rewarded_daily_gift_double: 'ca-app-pub-4335865220444326/7054131844',
    rewarded_dungeon_entry: 'ca-app-pub-4335865220444326/5741050171',
    rewarded_boss_entry: 'ca-app-pub-4335865220444326/1558921721',
  });
  for (const [kind, id] of Object.entries(units)) assert.ok(java.includes(`case "${kind}": production = "${id}"`), kind);
  assert.deepEqual(MONETIZATION.admob.testOnlyUnits, {});
  assert.equal(Object.keys(units).length, 10);
  assert.equal(new Set(Object.values(units)).size, 10);
  // bridge results
  const mk = (r) => new AdService(() => ({ initialize: async () => ({ status: 'ready' }), show: async () => r }));
  assert.equal((await mk({ status: 'rewarded', rewarded: true, rewardId: 'x1' }).show('rewarded_dungeon_entry')).verified, true);
  for (const r of [{ status: 'failed' }, { status: 'cancelled' }, { status: 'rewarded', rewarded: false }, { status: 'rewarded', rewarded: true }])
    assert.equal((await mk(r).show('rewarded_boss_entry')).rewarded, false);
  assert.equal((await mk({ status: 'rewarded', rewarded: true, rewardId: 'y' }).show('made_up_kind')).status, 'unavailable');
  // the billing bridge is registered natively and Play Billing is a real dependency
  assert.match(read('android/app/src/main/java/com/aygforge/kepceustasi/MainActivity.java'), /registerPlugin\(GameBillingPlugin\.class\)/);
  assert.match(read('android/app/build.gradle'), /com\.android\.billingclient:billing:8\./);
  const bill = read('android/app/src/main/java/com/aygforge/kepceustasi/GameBillingPlugin.java');
  ['acknowledgePurchase', 'consumeAsync', 'queryPurchasesAsync', 'enablePendingPurchases', 'USER_CANCELED', 'PENDING'].forEach((k) => assert.ok(bill.includes(k), k));
});

test('reconcile ignores unknown products and pending purchases; finish list matches consumable type', () => {
  const s = saveAt(10);
  const r = reconcile(s, [
    { productId: 'not_ours', token: 'n', state: 'purchased', acknowledged: false },
    { productId: 'energy_pack_small', token: 'e1', state: 'pending', acknowledged: false },
    { productId: 'energy_pack_small', token: 'e2', state: 'purchased', acknowledged: false },
    { productId: 'cosmetic_pack_royal', token: 'c1', state: 'purchased', acknowledged: false },
  ]);
  assert.equal(r.granted.length, 2);
  assert.deepEqual(r.finish.map((f) => [f.token, f.consumable]), [['e2', true], ['c1', false]]);
  assert.ok(owns(s, 'regular_kitchen_royal'));
});
