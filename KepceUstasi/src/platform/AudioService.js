// AudioService — kısa özgün sesler; aynı anda aşırı gürültüyü engelleyen tekrar/eşzamanlılık limiti.
// V1.4.9 (recovered from VC18): app background lifecycle — sound is muted and music paused while the page/app is
// hidden (visibilitychange, pagehide/pageshow, web blur/focus, native App pause/resume/appStateChange) and resumed after.
import { App } from '@capacitor/app';
export const SFX = ['click', 'swing', 'drop', 'catch', 'shoot', 'hit', 'sizzle', 'hurt', 'shield', 'warn', 'coin', 'skill', 'victory', 'defeat', 'boss_warn', 'execute'];

const MIN_GAP = { shoot: 55, hit: 45, sizzle: 90, click: 30, coin: 60, execute: 120 };
const MAX_CONCURRENT = 6;

export class AudioService {
  constructor() {
    this.game = null;
    this.settings = { sound: true, volume: 0.8, music: true };
    this.last = {};
    this.active = 0;
    this.music = null;
    this._hidden = false;
    this._pageHidden = false;
    this._nativeInactive = false;
    this._webBlur = false;
    this._lifecycleBound = false;
  }
  isBackground() {
    return this._hidden || this._pageHidden || this._nativeInactive || this._webBlur;
  }
  attach(game, settings) {
    this.game = game;
    this.bindLifecycle();
    this.apply(settings);
  }
  bindLifecycle() {
    if (this._lifecycleBound) return;
    this._lifecycleBound = true;
    const native = !!globalThis.Capacitor?.isNativePlatform?.();
    const sync = () => this.syncAudio();
    if (typeof document !== 'undefined') {
      this._hidden = !!document.hidden;
      document.addEventListener('visibilitychange', () => {
        this._hidden = !!document.hidden;
        sync();
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        this._pageHidden = true;
        sync();
      });
      window.addEventListener('pageshow', () => {
        this._pageHidden = false;
        this._hidden = !!document.hidden;
        sync();
      });
      if (!native) {
        window.addEventListener('blur', () => {
          this._webBlur = true;
          sync();
        });
        window.addEventListener('focus', () => {
          this._webBlur = false;
          this._hidden = !!document.hidden;
          sync();
        });
      }
    }
    if (native) {
      let serial = 0;
      const state = (inactive) => {
        serial++;
        this._nativeInactive = !!inactive;
        sync();
      };
      const listen = (name, fn) => {
        try {
          Promise.resolve(App.addListener(name, fn)).catch(() => {});
        } catch {
          /* plugin missing */
        }
      };
      listen('pause', () => state(true));
      listen('resume', () => state(false));
      listen('appStateChange', (e) => state(!e.isActive));
      try {
        const initial = serial;
        Promise.resolve(App.getState())
          .then((e) => {
            if (serial === initial && typeof e?.isActive === 'boolean') state(!e.isActive);
          })
          .catch(() => {});
      } catch {
        /* plugin missing */
      }
    }
  }
  apply(settings) {
    this.settings = { ...this.settings, ...settings };
    this.syncAudio();
  }
  syncAudio() {
    if (!this.game) return;
    this.game.sound.mute = !this.settings.sound || this.isBackground();
    this.game.sound.volume = this.settings.volume;
    this.updateMusic();
  }
  play(key, opts = {}) {
    if (!this.game || !this.settings.sound || this.isBackground()) return;
    const now = performance.now();
    const gap = MIN_GAP[key] ?? 20;
    if (this.last[key] && now - this.last[key] < gap) return;
    if (this.active >= MAX_CONCURRENT) return;
    this.last[key] = now;
    try {
      const s = this.game.sound.add(key, { volume: opts.volume ?? 0.7, detune: opts.detune ?? 0 });
      this.active++;
      s.once('complete', () => {
        this.active--;
        s.destroy();
      });
      s.play();
    } catch {
      /* audio is optional */
    }
  }
  clearMusic() {
    if (!this.music) return;
    const m = this.music;
    this.music = null;
    try {
      m.stop();
    } finally {
      m.destroy();
    }
  }
  // Seasonal alternative music (falls back to the normal track until an event track is in the manifest).
  setMusicKey(key) {
    const k = key && this.game?.cache.audio.exists(key) ? key : 'music';
    if (k === (this.musicKey || 'music')) return;
    this.musicKey = k;
    this.clearMusic();
    this.updateMusic();
  }
  updateMusic() {
    if (!this.game) return;
    const want = this.settings.sound && this.settings.music;
    if (!want) {
      this.clearMusic();
      return;
    }
    if (this.isBackground()) {
      if (this.music?.isPlaying) this.music.pause();
      return;
    }
    if (this.game.sound.locked) {
      // mobile: no audio before the first user interaction
      if (!this._waitUnlock) {
        this._waitUnlock = true;
        this.game.sound.once('unlocked', () => {
          this._waitUnlock = false;
          this.syncAudio();
        });
      }
      return;
    }
    try {
      if (!this.music) {
        this.music = this.game.sound.add(this.musicKey || 'music', { loop: true, volume: 0.35 });
        this.music.play();
      } else if (this.music.isPaused) {
        this.music.resume();
      } else if (!this.music.isPlaying) {
        this.music.play();
      }
    } catch {
      this.clearMusic();
    }
  }
}

export const audio = new AudioService();
