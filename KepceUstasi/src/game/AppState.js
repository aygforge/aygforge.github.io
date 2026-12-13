// AppState — uygulama genelindeki tek kayıt nesnesi ve kalıcı yazım noktası.
import { SaveService } from '../systems/SaveService.js';
import { audio } from '../platform/AudioService.js';
import { lifecycle } from '../platform/Lifecycle.js';
import { setLanguage } from '../i18n.js';

const DEV_QUERY = typeof import.meta.env !== 'undefined' &&
  !!(import.meta.env.DEV || import.meta.env.VITE_TEST_HOOKS === '1' || import.meta.env.VITE_EVENT_DEBUG === '1');

class AppState {
  constructor() {
    this.saveService = new SaveService();
    this.save = this.saveService.load();
    this.notice = this.saveService.notice;
    // A snapshot whose reward was already granted must never be resumed.
    if (this.save.activeRun && this.save.claimedRuns.includes(this.save.activeRun.runId)) {
      this.save.activeRun = null;
      this.persist();
    }
    lifecycle.vibration = this.save.settings.vibration;
    setLanguage(this.save.settings.language || 'tr');
    // V1.4.9: release builds ignore ?dev / ?test / ?seed (the VC18 bundle hard-codes dev = false).
    // Test hooks only exist in dev server, `npm run build:test` and the event-debug build.
    const p = DEV_QUERY ? new URLSearchParams(location.search) : new URLSearchParams();
    this.dev = p.has('dev') || p.has('test');
    this.forcedSeed = p.has('seed') ? Number(p.get('seed')) >>> 0 : null;
  }
  persist() {
    return this.saveService.save(this.save);
  }
  setSetting(k, v) {
    this.save.settings[k] = v;
    lifecycle.vibration = this.save.settings.vibration;
    audio.apply(this.save.settings);
    this.persist();
  }
  resetAll() {
    this.save = this.saveService.reset();
    this.persist();
  }
}

export const app = new AppState();
