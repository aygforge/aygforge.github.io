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
    },
    // V1.5 placements (Phase 03 + 05). NO production unit yet: the real AdMob ids were not provided in Phase 06.
    // The native bridge serves only Google's demo rewarded unit for these in test/debug builds and reports
    // 'unavailable' in a production-ads build. To go live: move the kind into `units` with its real id AND set the
    // same id in GameAdsPlugin.adUnit (tests/unit/v15phase06.test.mjs checks that both lists agree).
    testOnlyUnits: {
      rewarded_patrol_double: 'LadleMaster_Rewarded_PatrolDouble',
      rewarded_quick_patrol: 'LadleMaster_Rewarded_QuickPatrol',
      rewarded_daily_gift_double: 'LadleMaster_Rewarded_DailyGiftDouble',
      // V1.5 Phase 05 (same rule: demo unit only until Phase 06)
      rewarded_dungeon_entry: 'LadleMaster_Rewarded_DungeonEntry',
      rewarded_boss_entry: 'LadleMaster_Rewarded_BossEntry',
    },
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
