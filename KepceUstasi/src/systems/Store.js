// V1.5 Phase 06 — hybrid store rules (platform independent, testable).
// Billing results come from PurchaseService (Google Play). A grant happens only for a 'purchased' state with a token,
// once per token (Monetization.applyPurchase); pending / cancelled / failed results never grant.
import STORE from '../data/v15/store_p06.json' with { type: 'json' };
import { applyPurchase, restorePurchases, hasEntitlement } from './Monetization.js';
import { grantBundle } from './Rewards.js';
import { scaled } from './Daily.js';
import { stageByLevel, LEVEL_COUNT } from '../data/stages.js';
import { COSMETICS } from '../events/Cosmetics.js';
import { EVENT_CONFIGS, eventState } from '../events/EventManager.js';

export const STORE_P06 = STORE;
export const PRODUCTS = STORE.products;
export const productById = (id) => PRODUCTS.find((p) => p.id === id) || null;
export const GROUPS = ['offers', 'tips', 'energy', 'materials', 'cosmetics', 'seasonal'];
const cleared = (save, l) => !!save?.stageProgress?.levels?.[l]?.cleared;

// ---------------------------------------------------------------- visibility
// Hidden: legacy ids, the starter pack before Menemen chapter 3 opens (L2 cleared), a seasonal pack outside its event.
export function productVisible(save, p, now = Date.now()) {
  if (!p || p.hidden) return false;
  if (p.unlockAfterLevel && !cleared(save, p.unlockAfterLevel) && !hasEntitlement(save, p.id)) return false;
  if (p.requiresEvent) {
    const cfg = EVENT_CONFIGS.find((c) => c.eventId === p.requiresEvent);
    if (!cfg || eventState(cfg, now) !== 'active') return false;
  }
  return true;
}
export const visibleProducts = (save, group = null, now = Date.now()) =>
  PRODUCTS.filter((p) => (!group || p.group === group) && productVisible(save, p, now));

// ---------------------------------------------------------------- contents
// What a product gives right now (consumables scale with progress like other rewards).
export function contentsOf(save, id) {
  const p = productById(id);
  if (!p) return null;
  if (p.growthPack) return { growthPack: true };
  if (p.removesAds) return { removesAds: true };
  if (p.cosmetics) return { cosmetics: [...p.cosmetics] };
  if (p.scaled) return scaled(save, p.scaled);
  return { ...(p.grant || {}) };
}

// Grant the contents of a product that was just recorded by applyPurchase / restorePurchases.
export function grantContents(save, id, now = Date.now()) {
  const c = contentsOf(save, id);
  if (!c || c.growthPack || c.removesAds) return c;
  if (c.cosmetics) {
    const out = { tips: 0, cosmetics: [] };
    c.cosmetics.forEach((cid) => {
      const g = grantBundle(save, { cosmetic: cid }, `iap_${id}`, now);
      if (g.cosmetic) out.cosmetics.push(g.cosmetic);
      out.tips += g.cosmeticTips;
    });
    return out;
  }
  return grantBundle(save, c, `iap_${id}`, now);
}

// Restore gives back permanent contents only (entitlement + cosmetics); one-time resources of a pack are not
// granted again (they belong to the save that bought them).
const restoreGrant = (save, id) => (productById(id)?.cosmetics ? grantContents(save, id) : null);

// ---------------------------------------------------------------- purchase results
export function handlePurchase(save, result, now = Date.now()) {
  return applyPurchase(save, result, (s, id) => grantContents(s, id, now));
}
export function handleRestore(save, ownedIds) {
  return restorePurchases(save, ownedIds, restoreGrant);
}
// Startup / restore reconciliation of the store's purchase list ({productId, token, state, acknowledged}).
// - purchased and NOT acknowledged: the game never finished it (closed before the grant / before finish) ->
//   full grant once per token, then it is returned in `finish` (acknowledge / consume) so Google Play keeps it.
// - purchased and acknowledged: finished earlier, possibly on another install -> only the permanent right
//   (entitlement + cosmetics) is restored; one-time resources are not paid again.
// - pending: waits (no grant).
export function reconcile(save, purchases, now = Date.now()) {
  const granted = [];
  const finish = [];
  const owned = [];
  for (const p of purchases || []) {
    const def = productById(p?.productId);
    if (!def || p.state !== 'purchased' || !p.token) continue;
    if (p.acknowledged) {
      if (def.type === 'non_consumable') owned.push(p.productId);
      continue;
    }
    const r = handlePurchase(save, p, now);
    if (r.ok) granted.push(r);
    finish.push({ token: p.token, productId: p.productId, consumable: def.type === 'consumable' });
  }
  const restored = handleRestore(save, owned);
  return { granted, finish, restored: restored.added };
}

// ---------------------------------------------------------------- Chef Growth Pack (12 episode rewards)
const iapState = (save) => (save.iap ||= { entitlements: [], tokens: [] });
const growthClaimed = (save) => (iapState(save).growthClaimed ||= []);
export const GROWTH_REWARDS = STORE.growthPack.rewards;
export function growthReward(e) {
  const r = GROWTH_REWARDS.find((x) => x.episode === e);
  if (!r) return null;
  const { episode, tipsX, ...rest } = r;
  const tips = Math.round(tipsX * stageByLevel(Math.min(LEVEL_COUNT, e * 10)).baseTip);
  return { ...rest, tips, cosmetic: r.cosmetic && COSMETICS[r.cosmetic] ? r.cosmetic : undefined };
}
export function growthState(save, e) {
  if (!growthReward(e)) return 'none';
  if (growthClaimed(save).includes(e)) return 'claimed';
  if (!cleared(save, Math.min(LEVEL_COUNT, e * 10))) return 'locked';
  return hasEntitlement(save, 'chef_growth_pack') ? 'ready' : 'needs_pack';
}
export function claimGrowth(save, e, now = Date.now()) {
  const st = growthState(save, e);
  if (st !== 'ready') return { ok: false, reason: st };
  growthClaimed(save).push(e); // recorded before paying
  return { ok: true, granted: grantBundle(save, growthReward(e), `growth_${e}`, now) };
}
export const growthReady = (save) => GROWTH_REWARDS.map((r) => r.episode).filter((e) => growthState(save, e) === 'ready');
export const storeBadges = (save) => growthReady(save).length;
