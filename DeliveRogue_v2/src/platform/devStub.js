// TEST-ONLY host: simulates native replies. Included exclusively in DeliveRogue_Dev.html.
export const devHost = { test: true, mode: 'verified', capabilities: { rewarded: true, interstitial: true, purchases: true }, n: 0,
  showRewarded(q) { return this.mode === 'verified' ? { status: 'verified', ...q, token: 'TESTTOKEN' + (++this.n) } : this.mode === 'bad' ? { status: 'verified', placement: 'x' } : { status: this.mode }; },
  showInterstitial() { return { status: 'shown' }; }, getProducts() { return [{ sku: 'dr_adfree', price: 'TEST' }]; }, purchase(q) { return { status: 'verified', sku: q.sku, transactionId: 'TEST' + (++this.n) }; }, restore() { return { status: 'verified', skus: ['dr_adfree'] }; } };
for (const k of ['showRewarded', 'showInterstitial', 'getProducts', 'purchase', 'restore']) devHost[k] = devHost[k].bind(devHost);
