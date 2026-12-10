// platform/PlatformAdapter.js — browser vs native capability boundary (Phase 12 Economy & Platform).
// Browser / offline build: rewarded ads and billing are UNAVAILABLE — every request resolves to
// { status: 'unavailable' } and the UI hides those buttons; the free game is complete without them.
// Native Android: a WebView bridge `window.DeliveRogueNative` (AdMob rewarded + Play Billing, written in the
// native project) implements the same async contract. This file never fakes a grant: rewards are paid by
// systems/Monetization.js only for an `earned` ad callback / a `purchased` + `verified` transaction.
//
// Bridge contract (all async):
//   ads.showRewarded(placementId)  -> { status: 'earned' | 'canceled' | 'failed' | 'no_fill', token }
//   billing.products()            -> [{ id, price }]            (localized store price string)
//   billing.purchase(productId)   -> { status: 'purchased' | 'pending' | 'canceled' | 'failed', token, productId, verified }
//   billing.restore()             -> { items: [{ token, productId, state: 'purchased' | 'refunded' }] }
//   billing.finish(token, consume) -> acknowledge (non-consumable) / consume (consumable) after the grant is saved
// Purchase verification (server-side Play Developer API check of the purchase token) is a native/backend duty:
// `verified` must come from it. localStorage alone cannot make real money safe.
//
// Test stub: debug builds (?debug=1, separate save namespace) and node unit tests only. It is refused in production.
import { StorageAdapter } from './StorageAdapter.js';

const NATIVE = typeof window !== 'undefined' && window.DeliveRogueNative ? window.DeliveRogueNative : null;
const UNAVAILABLE = { status: 'unavailable' };
const testAllowed = () => StorageAdapter.debug || globalThis.__DR_TEST__ === true;
let stub = null;

const bridge = () => stub || NATIVE;
async function call(group, fn, ...a) {
  const b = bridge(); const g = b && b[group];
  if (!g || typeof g[fn] !== 'function') return UNAVAILABLE;
  try { const r = await g[fn](...a); return r == null ? { status: 'failed' } : r; } catch (e) { return { status: 'failed', error: String(e && e.message || e) }; }
}

export const PlatformAdapter = {
  get kind() { return stub ? 'stub' : NATIVE ? 'native' : 'browser'; },
  ads: {
    get available() { const b = bridge(); return !!(b && b.ads && b.ads.available !== false); },
    showRewarded: placement => call('ads', 'showRewarded', placement),
  },
  billing: {
    get available() { const b = bridge(); return !!(b && b.billing && b.billing.available !== false); },
    async products() { const r = await call('billing', 'products'); return Array.isArray(r) ? r : []; },
    purchase: productId => call('billing', 'purchase', productId),
    async restore() { const r = await call('billing', 'restore'); return r && Array.isArray(r.items) ? r : { status: r.status || 'failed', items: [] }; },
    finish: (token, consume) => call('billing', 'finish', token, consume),
  },
  /** Debug / unit-test only: install a scripted bridge. Returns false (and does nothing) in production. */
  installStub(s) { if (!testAllowed()) return false; stub = s; return true; },
  removeStub() { stub = null; },
  get testMode() { return !!stub; },
};
