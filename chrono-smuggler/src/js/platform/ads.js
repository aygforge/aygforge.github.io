/* Platform adapters for ads and in-app purchases.
 * The game only talks to CS.Ads and CS.IAP. Two back ends:
 *  - native (Capacitor app): @capacitor-community/admob for ads (with Google UMP consent)
 *    and cordova-plugin-purchase (CdvPurchase) for store purchases;
 *  - web: a clearly labelled test placeholder for ads; purchases only in test mode (?test=1).
 * Rewards are granted ONLY after the provider reports a finished rewarded ad or a verified purchase. */
(function (G) {
  'use strict';
  const CS = G.CS;
  const loc = G.location || { search: '' };
  const cap = G.Capacitor;
  const P = CS.Platform = {
    native: !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()),
    os: cap && typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'web',
    test: /[?&]test=1\b/.test(loc.search || ''),
  };

  /* Ad unit ids. The publisher account is the one listed in /app-ads.txt (pub-4335865220444326).
   * Until real units are created in AdMob, Google's public TEST units are used: they never pay out. */
  CS.AdConfig = {
    testing: true,
    rewarded: { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' },
    interstitial: { android: 'ca-app-pub-3940256099942544/1033173712', ios: 'ca-app-pub-3940256099942544/4411468910' },
  };
  const unit = (kind) => CS.AdConfig[kind][P.os === 'ios' ? 'ios' : 'android'];
  const plugin = (name) => (cap && cap.Plugins && cap.Plugins[name]) || null;

  /* ---------------- ads ---------------- */
  const Ads = CS.Ads = { ready: false, busy: false };
  Ads.init = async function () {
    const AdMob = P.native && plugin('AdMob');
    if (!AdMob) { Ads.ready = true; return; }
    try {
      await AdMob.initialize({ initializeForTesting: CS.AdConfig.testing });
      // GDPR / UMP consent: ask only where required, then load ads accordingly
      const info = await AdMob.requestConsentInfo();
      if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
      Ads.ready = true;
    } catch (e) { Ads.ready = false; }
  };
  /* resolves { rewarded: boolean, error?: string } */
  Ads.rewarded = async function () {
    if (Ads.busy) return { rewarded: false, error: 'busy' };
    Ads.busy = true;
    try {
      const AdMob = P.native && plugin('AdMob');
      if (!AdMob) return await stubRewarded();
      let got = false;
      const h = await AdMob.addListener('onRewardedVideoAdReward', () => { got = true; });
      try {
        await AdMob.prepareRewardVideoAd({ adId: unit('rewarded'), isTesting: CS.AdConfig.testing });
        const item = await AdMob.showRewardVideoAd();
        return { rewarded: got || !!(item && item.amount !== undefined) };
      } finally { if (h && h.remove) h.remove(); }
    } catch (e) {
      return { rewarded: false, error: String(e && e.message || e) };
    } finally { Ads.busy = false; }
  };
  Ads.interstitial = async function () {
    if (Ads.busy || CS.Monet.ent.noAds) return;
    Ads.busy = true;
    try {
      const AdMob = P.native && plugin('AdMob');
      if (!AdMob) { await stubInterstitial(); return; }
      await AdMob.prepareInterstitial({ adId: unit('interstitial'), isTesting: CS.AdConfig.testing });
      await AdMob.showInterstitial();
    } catch (e) { /* an ad that fails to load never blocks play */ } finally { Ads.busy = false; }
  };
  /* web placeholder: a labelled panel with a short countdown, so the full flow can be tested */
  function stubRewarded() {
    return new Promise((resolve) => {
      let done = false;
      const finish = (r) => { if (!done) { done = true; clearInterval(tk); resolve({ rewarded: r }); } };
      const tk = setInterval(() => CS.UI.mark(), 250);
      CS.UI.open('adStub', { t0: Date.now(), secs: 3, finish, onClose: () => finish(false) });
    });
  }
  function stubInterstitial() {
    return new Promise((resolve) => { CS.UI.open('adInter', { onClose: resolve }); });
  }

  /* ---------------- in-app purchases ---------------- */
  const IAP = CS.IAP = { ready: false, prices: {} };
  const store = () => (P.native && G.CdvPurchase ? G.CdvPurchase.store : null);
  IAP.available = () => !!store() || P.test;
  IAP.price = (id) => IAP.prices[id] || CS.Monet.product(id).price;
  IAP.init = function () {
    const st = store();
    if (!st) { IAP.ready = P.test; return; }
    const CP = G.CdvPurchase, platform = P.os === 'ios' ? CP.Platform.APPLE_APPSTORE : CP.Platform.GOOGLE_PLAY;
    st.register(CS.Monet.PRODUCTS.map((p) => ({ id: p.id, platform, type: p.type === 'consumable' ? CP.ProductType.CONSUMABLE : CP.ProductType.NON_CONSUMABLE })));
    st.when()
      .productUpdated((p) => { if (p.pricing) IAP.prices[p.id] = p.pricing.price; CS.UI.mark(); })
      .approved((tr) => tr.verify())
      // NOTE: production builds should verify receipts on a server (validator URL) before granting.
      .verified((receipt) => {
        (receipt.collection || []).forEach((v) => (v.products || []).forEach((p) => CS.Monet.applyPurchase(p.id, v.id || receipt.id)));
        receipt.finish();
      });
    st.initialize([platform]).then(() => { IAP.ready = true; CS.UI.mark(); });
  };
  /* resolves { ok } once the purchase is applied (native: after verification) */
  IAP.buy = async function (id) {
    const st = store();
    if (st) {
      const p = st.get(id); const offer = p && p.getOffer();
      if (!offer) return { ok: false };
      const err = await st.order(offer);
      return { ok: !err, pending: true };
    }
    if (!P.test) return { ok: false };
    return new Promise((resolve) => {
      CS.UI.confirm(CS.t('store.confirm', { n: CS.t('store.' + id) }), () => resolve(CS.Monet.applyPurchase(id, 'test-' + Date.now())));
      const top = CS.UI.top(); if (top) top.args.onClose = () => setTimeout(() => resolve({ ok: false }), 0); // onYes runs first
    });
  };
  IAP.restore = async function () { const st = store(); if (st) await st.restorePurchases(); return { ok: true }; };
})(typeof window !== 'undefined' ? window : globalThis);
