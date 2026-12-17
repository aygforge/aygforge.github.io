/* Monetization logic (no DOM): daily crystals, rewarded-ad crystal limits, interstitial pacing,
 * store catalogue and entitlements. Entitlements (Remove Ads, Gold Pass, unclaimed purchased crystals)
 * live OUTSIDE the career save so that wiping or importing a save never removes what the player paid for. */
(function (G) {
  'use strict';
  const CS = G.CS, C = CS.Config, Game = CS.Game, U = CS.U;
  const M = CS.Monet = {};
  const EKEY = 'chronoSmuggler.ent';
  const DAY_MS = 24 * 3600 * 1000;

  /* product ids are the store SKUs; prices shown here are only a fallback until the store reports localized prices */
  M.PRODUCTS = [
    { id: 'cs_remove_ads', kind: 'noads', type: 'nonconsumable', price: '$2.99' },
    { id: 'cs_gold_pass_30', kind: 'gold', type: 'nonconsumable_timed', days: 30, price: '$3.99' },
    { id: 'cs_crystals_10', kind: 'crystals', type: 'consumable', crystals: 10, price: '$0.99' },
    { id: 'cs_crystals_35', kind: 'crystals', type: 'consumable', crystals: 35, price: '$2.99', tag: 'popular' },
    { id: 'cs_crystals_80', kind: 'crystals', type: 'consumable', crystals: 80, price: '$5.99', tag: 'best' },
  ];
  M.product = (id) => M.PRODUCTS.find((p) => p.id === id);

  M.ent = { noAds: false, goldUntil: 0, pendingCrystals: 0, receipts: [] };
  M.now = () => Date.now();
  M.loadEnt = function () {
    try { const raw = Game.storage && Game.storage.get(EKEY); if (raw) Object.assign(M.ent, JSON.parse(raw)); } catch (e) { /* keep defaults */ }
    M.ent.pendingCrystals = U.safeInt(M.ent.pendingCrystals);
    return M.ent;
  };
  M.saveEnt = function () { try { Game.storage && Game.storage.set(EKEY, JSON.stringify(M.ent)); } catch (e) { /* ignore */ } };
  M.goldActive = () => M.ent.goldUntil > M.now();
  M.goldDaysLeft = () => Math.max(0, Math.ceil((M.ent.goldUntil - M.now()) / DAY_MS));

  /* ---------- daily crystals (called inside the next-day action) ---------- */
  M.morningCrystals = function (S) {
    const cfg = C.crystals;
    const free = Math.max(0, Math.min(cfg.daily, cfg.cap - S.crystal));
    const gold = M.goldActive() ? cfg.goldPassDaily : 0;
    if (free + gold) Game.earn(S, 0, free + gold);
    S.stats.freeCrystals += free;
    return { free, gold, capped: free < cfg.daily };
  };

  /* ---------- rewarded ads ---------- */
  M.adLeft = (S) => (S && S.day_ ? Math.max(0, C.crystals.adPerDay - (S.day_.adCrystals || 0)) : 0);
  /* call ONLY after the ad SDK reported a completed reward */
  M.grantAdCrystal = () => Game.act('adCrystal', (S) => {
    if (M.adLeft(S) <= 0) return { ok: false, err: 'adLimit' };
    S.day_.adCrystals = (S.day_.adCrystals || 0) + 1;
    S.stats.adCrystals++;
    Game.earn(S, 0, 1);
    CS.emit('adReward', { n: 1 });
    return { ok: true };
  });

  /* ---------- interstitial pacing: at the end of every Nth day, never during a rift or a deal ---------- */
  M.interstitialDue = (S) => !M.ent.noAds && !!S && S.day % C.crystals.interstitialEvery === 0 && !(S.day_ && S.day_.interShown);
  M.markInterstitial = () => Game.act('inter', (S) => { S.day_.interShown = true; return { ok: true }; });

  /* ---------- purchases ---------- */
  /* apply a verified purchase. Consumable crystals go to the career if one is loaded, else wait in pendingCrystals. */
  M.applyPurchase = function (id, receipt) {
    const p = M.product(id); if (!p) return { ok: false, err: 'product' };
    if (receipt && M.ent.receipts.includes(receipt)) return { ok: true, dup: true };
    if (receipt) { M.ent.receipts.push(receipt); if (M.ent.receipts.length > 200) M.ent.receipts.shift(); }
    if (p.kind === 'noads') M.ent.noAds = true;
    if (p.kind === 'gold') M.ent.goldUntil = Math.max(M.now(), M.ent.goldUntil) + p.days * DAY_MS;
    if (p.kind === 'crystals') M.ent.pendingCrystals += p.crystals;
    M.saveEnt();
    if (p.kind === 'crystals') M.claimPending();
    CS.emit('purchase', { id });
    return { ok: true };
  };
  M.claimPending = function () {
    const n = M.ent.pendingCrystals;
    if (!n || !Game.S) return 0;
    const r = Game.act('iapCrystals', (S) => { Game.earn(S, 0, n); S.stats.crystalsBought += n; return { ok: true }; });
    if (r.ok) { M.ent.pendingCrystals = 0; M.saveEnt(); return n; }
    return 0;
  };
})(typeof window !== 'undefined' ? window : globalThis);
