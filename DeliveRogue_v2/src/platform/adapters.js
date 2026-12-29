// Platform boundary. The standalone build ships with every capability unavailable; a native host may inject window.DeliveRogueNative.
// See docs/NATIVE_INTEGRATION.md for the bridge contract.
export const STATUS = ['verified', 'canceled', 'unavailable', 'error', 'timeout', 'duplicate', 'malformed'];
export const PLACEMENTS = ['revive', 'double_tips', 'reroll', 'daily_case'];
export function createAdapter(host, { timeoutMs = 45000, now = () => Date.now() } = {}) {
  let n = 0; const has = k => !!(host && host.capabilities && host.capabilities[k] === true);
  const call = (fn, payload, ms = timeoutMs) => new Promise(res => { let done = false; const end = r => { if (!done) { done = true; clearTimeout(t); res(r); } }; const t = setTimeout(() => end({ status: 'timeout' }), ms); try { Promise.resolve(fn(payload)).then(end, () => end({ status: 'error' })); } catch { end({ status: 'error' }); } });
  return {
    capabilities: () => ({ rewarded: has('rewarded'), interstitial: has('interstitial'), purchases: has('purchases'), test: !!(host && host.test) }),
    async rewarded(placement, runId, save) {
      if (!PLACEMENTS.includes(placement)) return { status: 'malformed' }; if (!has('rewarded')) return { status: 'unavailable' };
      const requestId = 'rq' + (++n) + '_' + now().toString(36), r = await call(host.showRewarded, { requestId, placement, runId });
      if (!r || typeof r !== 'object' || !STATUS.includes(r.status)) return { status: 'malformed' }; if (r.status !== 'verified') return { status: r.status };
      if (r.requestId !== requestId || r.placement !== placement || r.runId !== runId || typeof r.token !== 'string' || r.token.length < 8) return { status: 'malformed' };
      if (save.tokens.includes(r.token)) return { status: 'duplicate' }; save.tokens.push(r.token); if (save.tokens.length > 300) save.tokens.shift(); return { status: 'verified', token: r.token };
    },
    async interstitial() { if (!has('interstitial')) return { status: 'unavailable' }; const r = await call(host.showInterstitial, { requestId: 'is' + (++n) }); return r && r.status === 'shown' ? { status: 'shown' } : { status: 'unavailable' }; },
    async products() { if (!has('purchases')) return []; const r = await call(host.getProducts, {}); return Array.isArray(r) ? r.filter(p => p && typeof p.sku === 'string' && typeof p.price === 'string') : []; },
    async purchase(sku, save) { if (!has('purchases')) return { status: 'unavailable' }; const r = await call(host.purchase, { sku, requestId: 'iap' + (++n) }, timeoutMs * 14); /* store sheets stay open for minutes */ if (!r || r.status !== 'verified') return { status: r && STATUS.includes(r.status) ? r.status : 'malformed' }; if (r.sku !== sku || typeof r.transactionId !== 'string') return { status: 'malformed' }; if (save.purchases.includes(r.transactionId)) return { status: 'duplicate' }; save.purchases.push(r.transactionId); return { status: 'verified', transactionId: r.transactionId }; },
    async restore() { if (!has('purchases')) return { status: 'unavailable', skus: [] }; const r = await call(host.restore, {}); return r && r.status === 'verified' && Array.isArray(r.skus) ? { status: 'verified', skus: r.skus.filter(x => typeof x === 'string') } : { status: 'error', skus: [] }; },
  };
}
// Interstitial cadence: every condition must hold. `ctx.rewardedThisRun` covers revive, reroll and double-tips views.
export function interstitialAllowed(save, ctx, now) {
  const a = save.ads; return ctx.point === 'result_dismiss' && save.counters.playSec >= 900 && a.runsFinal > 3 && a.runsSince >= 2 && now - a.lastShown >= 180000 && !ctx.rewardedThisRun && !save.entitlements.adfree;
}
export function markInterstitialShown(save, now) { save.ads.lastShown = now; save.ads.runsSince = 0; }
// Analytics: local ring buffer only, and only after opt-in. The standalone build has no network path.
export function createAnalytics(getSettings) { const buf = []; return { track(ev, data) { if (!getSettings().analytics) return; buf.push({ ev, data }); if (buf.length > 200) buf.shift(); }, dump: () => buf.slice() }; }
// Explicit development stub. Never bundled into the shipping build (tools/build.mjs only includes it for --dev).
