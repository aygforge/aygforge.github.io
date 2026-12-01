// PlatformAdapter (browser). Android/Capacitor adapter will implement the same surface in Phase 13.
export class BrowserPlatform {
  constructor(win = window) { this.win = win; this.doc = win.document; this.name = 'browser'; }
  get isFileProtocol() { return this.win.location.protocol === 'file:'; }
  get supportsFullscreen() { return !!(this.doc.documentElement.requestFullscreen || this.doc.documentElement.webkitRequestFullscreen); }
  get isFullscreen() { return !!(this.doc.fullscreenElement || this.doc.webkitFullscreenElement); }
  /** Must be called from a user gesture. */
  async enterFullscreen() {
    const el = this.doc.documentElement;
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      try { await this.win.screen.orientation?.lock?.('landscape'); } catch { /* not supported: orientation prompt covers it */ }
      return true;
    } catch { return false; }
  }
  async exitFullscreen() {
    try { if (this.doc.exitFullscreen) await this.doc.exitFullscreen(); else this.doc.webkitExitFullscreen?.(); } catch { /* ignore */ }
  }
  isPortrait() { return this.win.innerHeight > this.win.innerWidth; }
  onVisibility(fn) {
    const h = () => fn(this.doc.visibilityState === 'visible');
    this.doc.addEventListener('visibilitychange', h);
    this.win.addEventListener('pagehide', () => fn(false));
    return () => this.doc.removeEventListener('visibilitychange', h);
  }
  async requestPersistentStorage() {
    try { return (await this.win.navigator.storage?.persist?.()) || false; } catch { return false; }
  }
  downloadText(filename, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = this.doc.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    this.doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  pickTextFile(accept = '.json,application/json') {
    return new Promise((resolve) => {
      const input = this.doc.createElement('input');
      input.type = 'file'; input.accept = accept; input.style.display = 'none';
      input.addEventListener('change', async () => {
        const f = input.files?.[0];
        input.remove();
        if (!f) return resolve(null);
        resolve({ name: f.name, text: await f.text() });
      });
      this.doc.body.appendChild(input);
      input.click();
    });
  }
  vibrate(ms) { try { this.win.navigator.vibrate?.(ms); } catch { /* ignore */ } }
  entropy32() {
    const a = new Uint32Array(1);
    (this.win.crypto || globalThis.crypto).getRandomValues(a);
    return a[0];
  }
}
