import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MONETIZATION, needsConfiguration } from '../../src/platform/monetization.config.js';
const read = p => fs.readFileSync(new URL('../../'+p, import.meta.url), 'utf8');
const expected = {
  rewarded_continue:'3340521659', rewarded_tip_bonus:'9714358311', rewarded_reroll:'3666603525',
  rewarded_energy_refill:'7414276849', interstitial:'8769263101', rewarded_patrol_double:'9680295182',
  rewarded_quick_patrol:'2508061375', rewarded_daily_gift_double:'7054131844', rewarded_dungeon_entry:'5741050171',
  rewarded_boss_entry:'1558921721'
};
test('VC21 all ten exact production IDs and native switch agree', () => {
  const units = Object.fromEntries(Object.entries(expected).map(([key, id])=>[key,'ca-app-pub-4335865220444326/'+id]));
  assert.deepEqual(MONETIZATION.admob.units, units);
  assert.equal(new Set(Object.values(units)).size, 10);
  assert.deepEqual(MONETIZATION.admob.testOnlyUnits, {});
  assert.equal(needsConfiguration(), false);
  const java = read('android/app/src/main/java/com/aygforge/kepceustasi/GameAdsPlugin.java');
  const native = Object.fromEntries([...java.matchAll(/case "([^"]+)": production = "([^"]+)"; break;/g)].map(m=>[m[1],m[2]]));
  assert.deepEqual(native, units);
});
test('native release opt-in; debug and default builds keep demo IDs', () => {
  const java = read('android/app/src/main/java/com/aygforge/kepceustasi/GameAdsPlugin.java');
  assert.match(java,/if \(BuildConfig\.PRODUCTION_ADS && !BuildConfig\.DEBUG\) return production;/);
  assert.match(java,/default: return null;/);
  for (const id of Object.values(MONETIZATION.admob.testUnits)) assert.ok(java.includes(id));
  const gradle = read('android/app/build.gradle');
  assert.match(gradle,/debug\s*\{\s*buildConfigField "boolean", "PRODUCTION_ADS", "false"/);
  assert.match(gradle,/project\.findProperty\("productionAds"\) == "true"/);
  assert.match(gradle,/applicationId "com\.aygforge\.ladlemaster"/);
  assert.match(gradle,/versionCode 21\b/);
  assert.match(gradle,/versionName "1\.8\.0"/);
  assert.ok(read('android/app/src/main/AndroidManifest.xml').includes(MONETIZATION.admob.appId));
});
