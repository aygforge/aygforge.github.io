// GameAds is a local Capacitor plugin. The native build decides test vs production IDs.
import { registerPlugin } from '@capacitor/core';
import { MONETIZATION } from './monetization.config.js';
let nativePlugin;
const plugin = () => {
  const C = globalThis.Capacitor;
  if (!C?.isNativePlatform?.() || !C.isPluginAvailable?.('GameAds')) return null;
  return (nativePlugin ||= registerPlugin('GameAds'));
};
// Production units + the Phase 03 test-only placements (no production id until Phase 06; native side decides).
export const isKnownKind = (kind) => Object.hasOwn(MONETIZATION.admob.units, kind) || Object.hasOwn(MONETIZATION.admob.testOnlyUnits, kind);
export class AdService {
  constructor(getPlugin = plugin) {
    this.getPlugin = getPlugin;
    this.busy = false;
    this.initializing = null;
    this.ready = false;
    this.privacyRequired = false;
    this.lastRewardedAt = 0;
  }
  isAvailable() { return !!this.getPlugin(); }
  async init() {
    const p = this.getPlugin();
    if (!p) return false;
    if (this.ready) return true;
    if (!this.initializing) this.initializing = Promise.resolve().then(async () => {
      try {
        const r = await p.initialize();
        this.privacyRequired = !!r.privacyRequired;
        return (this.ready = r.status === 'ready');
      } catch { return false; }
      finally { this.initializing = null; }
    });
    return this.initializing;
  }
  async privacyOptions() {
    if (this.busy) return false;
    this.busy = true;
    try {
      await this.init();
      if (!this.privacyRequired) return false;
      const r = await this.getPlugin().privacyOptions();
      this.privacyRequired = !!r.privacyRequired;
      this.ready = false; // re-check before the next request
      return r.status === 'closed';
    } catch { return false; }
    finally { this.busy = false; }
  }
  async show(kind) {
    const fail = status => ({ status, kind, rewarded: false });
    const p = this.getPlugin();
    if (!p || this.busy || !isKnownKind(kind)) return fail('unavailable');
    this.busy = true;
    try {
      if (!(await this.init())) return fail('unavailable');
      const r = await p.show({ kind });
      this.privacyRequired = !!r.privacyRequired;
      if (kind === 'interstitial') return fail(r.status === 'shown' ? 'shown' : (r.status || 'failed'));
      if (r.status === 'rewarded' && r.rewarded === true && typeof r.rewardId === 'string' && r.rewardId) {
        this.lastRewardedAt = Date.now();
        return { status: 'rewarded', verified: true, rewardId: r.rewardId, kind, rewarded: true };
      }
      return fail(r.status === 'cancelled' ? 'cancelled' : 'failed');
    } catch { return fail('failed'); }
    finally { this.busy = false; }
  }
  shouldShowInterstitial(now = Date.now()) {
    return this.isAvailable() && !this.busy && now - this.lastRewardedAt >= 180000;
  }
}
export const adService = new AdService();
