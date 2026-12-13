// Monetization — saf kurallar (platform bağımsız, test edilebilir). Gerçek SDK çağrıları platform/ adaptörlerinde.
// - Interstitial: ilk 2 tamamlanan koşuda yok; en az 2 tamamlanan koşu arayla ve ≥ 120 sn (V1.4.9); reklam kaldırma hakkında hiç yok.
//   Yalnız sonuç ekranından menüye geçerken çağrılır (savaş/dalga/kart seçiminde ASLA).
// - Rewarded: ödül yalnız doğrulanmış sağlayıcı callback'i ({status:'rewarded', verified:true, rewardId}) sonrası, rewardId başına 1 kez.
// - IAP: satın alma token'ı başına tek tahsis; restore yalnız sahip olunan (iade edilmemiş) kalıcı hakları bırakır.
import { MONETIZATION } from '../platform/monetization.config.js';

const monet = (save) => (save.monet ||= { completedRuns: 0, sinceInterstitial: 0, lastInterstitialAt: 0, adRewardIds: [], tipBonusRuns: [] });
const iap = (save) => (save.iap ||= { entitlements: [], tokens: [] });
export const hasEntitlement = (save, id) => iap(save).entitlements.includes(id);

export function noteRunCompleted(save) {
  const m = monet(save);
  m.completedRuns++;
  m.sinceInterstitial++;
}
// V1.4.9 (recovered from the VC18 bundle): minimum gap between interstitials 120 s (was 5 min in V1.4).
export const INTERSTITIAL_MIN_GAP_MS = 120 * 1000;
export function interstitialDue(save, now) {
  const m = monet(save);
  if (hasEntitlement(save, 'remove_ads')) return false;
  return m.completedRuns > 2 && m.sinceInterstitial >= 2 && now - (m.lastInterstitialAt || 0) >= INTERSTITIAL_MIN_GAP_MS;
}
export function noteInterstitialShown(save, now) {
  const m = monet(save);
  m.sinceInterstitial = 0;
  m.lastInterstitialAt = now;
}

// true once per verified reward event; anything else (unavailable/failed/cancelled/unverified/replayed) -> false
export function consumeAdReward(save, result) {
  if (!result || result.status !== 'rewarded' || result.verified !== true || !result.rewardId) return false;
  const m = monet(save);
  if (m.adRewardIds.includes(result.rewardId)) return false;
  m.adRewardIds.push(result.rewardId);
  if (m.adRewardIds.length > 100) m.adRewardIds.splice(0, m.adRewardIds.length - 100);
  return true;
}

// Result screen: +40 % of that run's tip reward, once per runId, only for a verified reward.
export function applyTipBonus(save, runId, runTips, adResult) {
  const m = monet(save);
  if (!runTips || m.tipBonusRuns.includes(runId)) return 0;
  if (!consumeAdReward(save, adResult)) return 0;
  const bonus = Math.round(runTips * 0.4);
  m.tipBonusRuns.push(runId);
  if (m.tipBonusRuns.length > 50) m.tipBonusRuns.splice(0, m.tipBonusRuns.length - 50);
  save.tips += bonus;
  return bonus;
}

// Purchase from the billing adapter: { productId, token, state: 'purchased' | 'pending' | 'failed' | 'cancelled' }.
// Only a 'purchased' state with a token grants, once per token (duplicate callbacks / restarts find the token).
// The contents are granted by `grant(save, productId)` (Store.grantContents); a non-consumable is recorded as an
// entitlement and never granted twice, even under a different token.
export function applyPurchase(save, p, grant = null) {
  const def = MONETIZATION.billing.products[p?.productId];
  if (!def) return { ok: false, reason: 'unknown' };
  if (p.state === 'pending') return { ok: false, reason: 'pending' };
  if (p.state !== 'purchased' || !p.token) return { ok: false, reason: 'not_purchased' };
  const s = iap(save);
  if (s.tokens.includes(p.token)) return { ok: false, reason: 'duplicate' };
  if (def.type === 'non_consumable' && s.entitlements.includes(p.productId)) {
    s.tokens.push(p.token);
    return { ok: false, reason: 'owned' };
  }
  s.tokens.push(p.token); // recorded before granting: a second callback finds 'duplicate'
  if (s.tokens.length > 500) s.tokens.splice(0, s.tokens.length - 500);
  if (def.type === 'non_consumable') s.entitlements.push(p.productId);
  const granted = grant ? grant(save, p.productId) : null;
  return { ok: true, productId: p.productId, granted };
}

// Restore: entitlements the store reports as owned are added (permanent contents granted by `grant`).
// V1.5 Phase 06: restore never removes a right on its own. Google Play's purchase list cannot tell a refund from
// a different account / an incomplete list, so the old no-ads right stays; refund revocation needs a server
// (Voided Purchases API) and is reported as an open item.
export function restorePurchases(save, ownedIds, grant = null) {
  const s = iap(save);
  const nonCons = Object.entries(MONETIZATION.billing.products).filter(([, d]) => d.type === 'non_consumable').map(([id]) => id);
  const added = nonCons.filter((id) => (ownedIds || []).includes(id) && !s.entitlements.includes(id));
  added.forEach((id) => {
    s.entitlements.push(id);
    if (grant) grant(save, id);
  });
  return { added, removed: [] };
}
