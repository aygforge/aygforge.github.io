// Rewarded-ad bridge. The HTML build has no ad SDK, so the only bridge it can create is this unavailable one.
// A native shell would replace createAdBridge() with one whose request() resolves
// { verified: true, id, kind: 'fuel' | 'sale' | 'repair', runId? } after the SDK's own reward callback; that receipt goes to
// economy.adReward(). The game never calls adReward() itself and shows no ad button while `available` is false.
export function createAdBridge() { return { available: false, async request() { return { verified: false, reason: 'unavailable' }; } }; }
