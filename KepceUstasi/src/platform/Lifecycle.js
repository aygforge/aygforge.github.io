// Lifecycle — arka plan/ön plan, Android geri tuşu (native: @capacitor/app backButton; tarayıcıda history), titreşim.
import { App } from '@capacitor/app';
import { Haptics } from '@capacitor/haptics';
import { registerPlugin } from '@capacitor/core';

// V1.2.1: own Android plugin (MainActivity) — vibration tagged as media/game so phones do not drop it.
const GameHaptics = registerPlugin('GameHaptics');
const native = () => !!globalThis.Capacitor?.isNativePlatform?.();
const hasGameHaptics = () => native() && !!globalThis.Capacitor?.isPluginAvailable?.('GameHaptics');
const PULSE = { light: [28, 110], medium: [42, 180], heavy: [70, 255] };
export class Lifecycle {
  constructor() {
    this.handlers = { hidden: new Set(), back: new Set() };
    this.vibration = true;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.handlers.hidden.forEach((f) => f());
      });
      window.addEventListener('pagehide', () => this.handlers.hidden.forEach((f) => f()));
      window.addEventListener('blur', () => this.handlers.hidden.forEach((f) => f()));
      if (globalThis.Capacitor?.isNativePlatform?.()) {
        // Android: hardware back = pause / close menu (never exits mid-run); app pause = game pause + save
        App.addListener('backButton', () => this.handlers.back.forEach((f) => f())).catch(() => {});
        App.addListener('pause', () => this.handlers.hidden.forEach((f) => f())).catch(() => {});
      }
      // Browser stand-in for the Android back button: keep one history entry and treat "back" as pause/menu.
      try {
        history.pushState({ kepce: 1 }, '');
        window.addEventListener('popstate', () => {
          history.pushState({ kepce: 1 }, '');
          this.handlers.back.forEach((f) => f());
        });
      } catch {
        /* sandboxed */
      }
    }
  }
  on(kind, fn) {
    this.handlers[kind].add(fn);
    return () => this.handlers[kind].delete(fn);
  }
  vibrate(ms, amplitude = -1) {
    if (!this.vibration) return Promise.resolve({ ok: false, reason: 'off' });
    if (hasGameHaptics()) return GameHaptics.vibrate({ duration: Math.max(20, ms), amplitude }).catch(() => ({ ok: false }));
    if (native()) return Haptics.vibrate({ duration: Math.max(20, ms) }).then(() => ({ ok: true }), () => ({ ok: false }));
    try {
      return Promise.resolve({ ok: !!navigator.vibrate?.(ms) });
    } catch {
      return Promise.resolve({ ok: false });
    }
  }
  // short game ticks: 'light' every shot, 'medium' on a kill / big hit, 'heavy' for boss moments
  tap(kind = 'light') {
    if (!this.vibration) return;
    const now = performance.now();
    if (now - (this.lastTap || 0) < (kind === 'light' ? 70 : 30)) return; // never a continuous buzz
    this.lastTap = now;
    const [ms, amp] = PULSE[kind] || PULSE.light;
    this.vibrate(ms, amp);
  }
  // Settings test button: what the device says + one strong pulse
  async test() {
    const info = hasGameHaptics() ? await GameHaptics.info().catch(() => null) : null;
    const was = this.vibration;
    this.vibration = true;
    const r = await this.vibrate(250, 255);
    this.vibration = was;
    return { native: native(), plugin: hasGameHaptics(), info, result: r };
  }
}

export const lifecycle = new Lifecycle();
