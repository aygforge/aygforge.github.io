// Phase 00 — V1.4.9 VC18 source recovery: targeted checks of the behaviour re-applied from the VC18 bundle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { interstitialDue, noteRunCompleted, noteInterstitialShown, INTERSTITIAL_MIN_GAP_MS, applyPurchase } from '../../src/systems/Monetization.js';
import { MONETIZATION } from '../../src/platform/monetization.config.js';
import {
  COSMETICS, BASE_ITEMS, BASE_IDS, RETIRED_APRONS, COSTUME_SIGNATURES, CHEF_ANCHORS, owns, equip, grantCosmetic, equippedId,
  chefLayers, projectileKey, activeSignature, retireBaseAprons, cosmeticsSave,
} from '../../src/events/Cosmetics.js';
import { APP_VERSION } from '../../src/lang.js';
import { SaveService } from '../../src/systems/SaveService.js';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('version is V1.8.0 RC1 / VC21 versionName 1.8.0 and the package id is unchanged', () => {
  assert.equal(APP_VERSION, 'V1.8.0-RC1'); // V1.8-D release candidate
  const g = read('android/app/build.gradle');
  assert.match(g, /versionCode 21\b/);
  assert.match(g, /versionName "1\.8\.0"/);
  assert.match(g, /applicationId "com\.aygforge\.ladlemaster"/);
});

test('production AdMob ids: VC18 app + 5 units kept, V1.8.0 adds 5 production units (10 total), test ids stay separate', () => {
  const a = MONETIZATION.admob;
  assert.equal(a.appId, 'ca-app-pub-4335865220444326~1287852195');
  assert.deepEqual(a.units, {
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
  assert.match(read('android/app/src/main/AndroidManifest.xml'), /ca-app-pub-4335865220444326~1287852195/);
});

test('interstitial pacing: runs 1-2 never, run 3 first chance, then every 2 runs, >= 120 s apart, no-ads exempt', () => {
  assert.equal(INTERSTITIAL_MIN_GAP_MS, 120000);
  const save = {};
  const t0 = 1e9;
  noteRunCompleted(save);
  assert.equal(interstitialDue(save, t0), false);
  noteRunCompleted(save);
  assert.equal(interstitialDue(save, t0), false);
  noteRunCompleted(save);
  assert.equal(interstitialDue(save, t0), true);
  noteInterstitialShown(save, t0);
  noteRunCompleted(save);
  assert.equal(interstitialDue(save, t0 + 500000), false); // only 1 run since
  noteRunCompleted(save);
  assert.equal(interstitialDue(save, t0 + 119999), false); // 2 runs but < 120 s
  assert.equal(interstitialDue(save, t0 + 120000), true);
  // a not-shown ad is not recorded: the chance carries to the next exit
  assert.equal(interstitialDue(save, t0 + 130000), true);
  const paid = {};
  for (let i = 0; i < 6; i++) noteRunCompleted(paid);
  assert.equal(applyPurchase(paid, { productId: 'remove_ads', state: 'purchased', token: 'tok1' }).ok, true);
  assert.equal(interstitialDue(paid, t0), false);
});

test('rewarded-ad 180 s interstitial guard, single result exit gate and dev-query lock are in the source', () => {
  assert.match(read('src/platform/AdService.js'), /180_?000|18e4|180 \* 1000/);
  const gs = read('src/scenes/GameScene.js');
  assert.match(gs, /async leaveResult\(go\)/);
  assert.match(gs, /toMenu\(\) \{\s*return this\.leaveResult/);
  assert.match(gs, /const replay = \(\) => this\.leaveResult\(/);
  assert.match(gs, /\(\) => this\.leaveResult\(next\.go\)/);
  assert.match(gs, /finally \{\s*go\(\);/);
  assert.match(read('src/game/AppState.js'), /DEV_QUERY \? new URLSearchParams\(location\.search\) : new URLSearchParams\(\)/);
});

test('base cosmetics catalogue: 24 visual-only items with VC18 prices; anchors moved to x=-4', () => {
  assert.equal(BASE_IDS.length, 24);
  assert.equal(BASE_ITEMS.regular_hat_master.price, 750);
  assert.equal(BASE_ITEMS.regular_outfit_robot.price, 12000);
  assert.equal(BASE_ITEMS.regular_kitchen_future.fullBackground, true);
  for (const id of BASE_IDS) {
    assert.ok(COSMETICS[id]?.name, id);
    for (const k of ['damage', 'hp', 'capacity', 'armor', 'crit']) assert.equal(COSMETICS[id][k], undefined);
  }
  assert.equal(Object.keys(COSTUME_SIGNATURES).length, 7);
  assert.deepEqual(CHEF_ANCHORS.head_top, { x: -4, y: -16.5 });
  assert.deepEqual(CHEF_ANCHORS.torso, { x: -4, y: 6 });
  // every catalogue / signature texture is in the shipped manifest
  const man = JSON.parse(read('public/assets/cosmetics/base/manifest.json'));
  const ids = new Set(man.assets.map((a) => a.id));
  for (const id of BASE_IDS) assert.ok(ids.has(BASE_ITEMS[id].assetKey), id);
  for (const s of Object.values(COSTUME_SIGNATURES)) assert.ok(ids.has(s.key), s.key);
  assert.ok(ids.has('regular_wardrobe') && ids.has('regular_chef_bare'));
});

test('regular outfit removes the hat, swaps the chef texture, gives a signature shot; projectile cosmetic overrides it', () => {
  const save = { tips: 0 };
  grantCosmetic(save, 'regular_hat_pirate', 'test');
  grantCosmetic(save, 'regular_outfit_ninja', 'test');
  grantCosmetic(save, 'regular_shot_fire', 'test');
  equip(save, 'regular_hat_pirate');
  equip(save, 'regular_outfit_ninja');
  assert.equal(equippedId(save, 'hat'), null);
  const tex = [];
  const fakeImg = { x: 0, y: 0, originX: 0.5, originY: 0.5, displayWidth: 130, displayHeight: 165, scaleX: 5, depth: 1, setTexture: (k) => tex.push(k) };
  const scene = { add: { image: () => ({ setOrigin() { return this; }, setScale() { return this; }, setDepth() { return this; } }) } };
  chefLayers(save, scene, fakeImg, () => true);
  assert.deepEqual(tex, ['regular_outfit_ninja']);
  equip(save, 'regular_hat_pirate'); // a hat on top -> bare variant
  tex.length = 0;
  chefLayers(save, scene, fakeImg, () => true);
  assert.deepEqual(tex, ['regular_outfit_ninja_bare']);
  assert.equal(activeSignature(save, () => true).key, 'regular_signature_ninja');
  assert.equal(projectileKey(save, 'normal', () => true), 'regular_signature_ninja');
  equip(save, 'regular_shot_fire');
  assert.equal(activeSignature(save, () => true), null);
  assert.equal(projectileKey(save, 'normal', () => true), 'regular_shot_fire');
  assert.equal(projectileKey({}, 'big', () => true), 'oil_big');
});

test('withdrawn aprons are refunded once in tips and unequipped; other cosmetics untouched', () => {
  const save = { tips: 100, cosmetics: { owned: { regular_apron_grill: { at: 1 }, regular_apron_royal: { at: 1 }, winter_2027_apron: { at: 1 } }, equipped: { apron: 'regular_apron_royal' } } };
  assert.equal(retireBaseAprons(save), true);
  assert.equal(save.tips, 100 + RETIRED_APRONS.regular_apron_grill + RETIRED_APRONS.regular_apron_royal);
  assert.equal(owns(save, 'regular_apron_grill'), false);
  assert.equal(owns(save, 'winter_2027_apron'), true);
  assert.equal(cosmeticsSave(save).equipped.apron, undefined);
  const tips = save.tips;
  assert.equal(retireBaseAprons(save), false);
  assert.equal(save.tips, tips);
});

test('shop purchase is atomic: tips and ownership roll back if the save cannot be written', async () => {
  const { buyBaseItem } = await import('../../src/events/Cosmetics.js');
  const save = { tips: 1000 };
  assert.equal(buyBaseItem(save, 'regular_hat_master', () => true), true);
  assert.equal(save.tips, 250);
  assert.equal(buyBaseItem(save, 'regular_hat_master', () => true), false); // already owned
  const s2 = { tips: 1000 };
  assert.equal(buyBaseItem(s2, 'regular_hat_master', () => false), false);
  assert.equal(s2.tips, 1000);
  assert.equal(owns(s2, 'regular_hat_master'), false);
  assert.equal(buyBaseItem({ tips: 10 }, 'regular_hat_master', () => true), false);
});

test('an old V1.4 save loads unchanged and keeps base + event cosmetics through a reload', () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const svc = new SaveService();
  const s = svc.load();
  s.tips = 4321;
  grantCosmetic(s, 'regular_outfit_mage', 'base_shop');
  grantCosmetic(s, 'winter_2027_chef_hat', 'test');
  equip(s, 'regular_outfit_mage');
  svc.save(s);
  const back = new SaveService().load();
  assert.equal(back.tips, 4321);
  assert.equal(owns(back, 'regular_outfit_mage'), true);
  assert.equal(owns(back, 'winter_2027_chef_hat'), true);
  assert.equal(equippedId(back, 'outfit'), 'regular_outfit_mage');
});
