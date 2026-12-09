// Lifecycle — arka plan/ön plan, Android geri tuşu (native: @capacitor/app backButton; tarayıcıda history), titreşim.
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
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
  vibrate(ms) {
    if (!this.vibration) return;
    if (globalThis.Capacitor?.isNativePlatform?.()) {
      Haptics.vibrate({ duration: ms }).catch(() => {}); // native vibrator (WebView navigator.vibrate is unreliable)
      return;
    }
    try {
      navigator.vibrate?.(ms);
    } catch {
      /* not supported */
    }
  }
  // V1.2 short haptic ticks: 'light' every shot, 'medium' on a kill, 'heavy' for boss moments / big hits.
  tap(kind = 'light') {
    if (!this.vibration) return;
    const now = performance.now();
    if (kind === 'light' && now - (this.lastTap || 0) < 45) return; // never a continuous buzz
    this.lastTap = now;
    if (globalThis.Capacitor?.isNativePlatform?.()) {
      const style = kind === 'heavy' ? ImpactStyle.Heavy : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light;
      Haptics.impact({ style }).catch(() => {});
      return;
    }
    try {
      navigator.vibrate?.(kind === 'heavy' ? 40 : kind === 'medium' ? 22 : 10);
    } catch {
      /* not supported */
    }
  }
}

export const lifecycle = new Lifecycle();
