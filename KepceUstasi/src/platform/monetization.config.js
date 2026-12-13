// Monetizasyon yapılandırması — GERÇEK kimlikler kullanıcı tarafından girilir; burada UYDURULMUŞ ID YOKTUR.
// Google'ın herkese açık AdMob TEST kimlikleri yalnız debug/test derlemeleri içindir (gerçek gelir üretmez).
import STORE from '../data/v15/store_p06.json' with { type: 'json' };

export const MONETIZATION = {
  admob: {
    // IDs are mirrored in GameAdsPlugin.java, where the native build selects test/production.
    appId: 'ca-app-pub-4335865220444326~1287852195',
    units: {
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
    },
    // All ten placements now have production IDs. Keep the empty compatibility map.
    testOnlyUnits: {},
    // Native test ads are always used in debug and in release unless -PproductionAds=true.
    testAppId: 'ca-app-pub-3940256099942544~3347511713',
    testUnits: { rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' },
  },
  billing: {
    // V1.5 Phase 06: catalog in src/data/v15/store_p06.json (ids must match Google Play Console in-app products).
    // Prices are never stored here: the shop shows only the localized price returned by Google Play.
    products: Object.fromEntries(STORE.products.map((p) => [p.id, { type: p.type }])),
  },
};
export const needsConfiguration = () => !MONETIZATION.admob.appId || !Object.values(MONETIZATION.admob.units).every(Boolean);
