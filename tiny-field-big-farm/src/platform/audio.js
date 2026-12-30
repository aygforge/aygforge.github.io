// All sounds are synthesised here at run time (AygForge original). There is no music and no audio file.
export class Audio {
  constructor() { this.ctx = null; this.master = 0.7; this.sfx = 0.8; this.muted = false; this.last = {}; this.noise = null; }
  /** Must be called from a user gesture. */
  unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!AC) return;
      try { this.ctx = new AC(); } catch { return; }
      this.out = this.ctx.createGain(); const limiter = this.ctx.createDynamicsCompressor(); limiter.threshold.value = -14; limiter.ratio.value = 6;
      this.out.connect(limiter); limiter.connect(this.ctx.destination); this.#level();
      const n = this.ctx.sampleRate * 0.5, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0); let s = 12345;
      for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; } this.noise = buf;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  configure({ masterVolume, sfxVolume, muted }) { this.master = masterVolume; this.sfx = sfxVolume; this.muted = muted; this.#level(); }
  #level() { if (this.ctx) this.out.gain.setTargetAtTime(this.muted ? 0 : this.master * this.sfx * 0.55, this.ctx.currentTime, 0.02); }
  suspend() { this.ctx?.suspend?.().catch(() => {}); }
  resume() { if (this.ctx) this.ctx.resume().catch(() => {}); }
  #ready(name, gap) { if (!this.ctx || this.muted || this.ctx.state !== 'running') return false; const t = this.ctx.currentTime; if (t - (this.last[name] ?? -9) < gap) return false; this.last[name] = t; return true; }
  #tone(f, at, len, vol, type = 'sine', slide = 1) { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + 0.02); }
  #hiss(at, len, vol, f0, f1, q = 1.2) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.2); s.stop(t + len + 0.02); }
  /** One coalesced sound per burst, however many tiles were cut. */
  harvest(count, toolRank) {
    if (!this.#ready('harvest', 0.075)) return; const v = 0.12 + Math.min(0.12, Math.log2(count + 1) * 0.03), j = 0.94 + Math.random() * 0.12;
    this.#hiss(0, 0.13, v * 1.5, 2600 * j, 5200 * j); this.#tone(210 * j, 0.01, 0.07, v, 'triangle', 0.6);
    if (toolRank >= 3) { this.#tone(84 * j, 0, 0.12, v * 0.8, 'sawtooth', 0.85); this.#hiss(0.02, 0.1, v * 0.6, 700, 420, 2); }
    if (this.#ready('coin', 0.13)) { const f = 1180 * [1, 1.122, 1.26][Math.floor(Math.random() * 3)]; this.#tone(f, 0.05, 0.16, 0.07); this.#tone(f * 1.5, 0.09, 0.2, 0.045); }
  }
  helper() { if (this.#ready('helper', 0.28)) { this.#hiss(0, 0.07, 0.05, 1800, 2600); this.#tone(320, 0, 0.05, 0.03, 'triangle', 0.7); } }
  buy(rank = 1) { if (this.#ready('buy', 0.05)) { const f = 392 * 1.03 ** rank; this.#tone(f, 0, 0.12, 0.16, 'triangle'); this.#tone(f * 1.335, 0.07, 0.14, 0.15, 'triangle'); this.#tone(f * 2, 0.14, 0.3, 0.1); this.#hiss(0, 0.08, 0.08, 900, 1500); } }
  tool() { if (this.#ready('tool', 0.05)) { this.#hiss(0.02, 0.28, 0.14, 3000, 7200, 3); this.#tone(1760, 0.1, 0.4, 0.05); this.#tone(2349, 0.13, 0.35, 0.03); } }
  open() { if (this.#ready('open', 0.2)) { [0, 4, 7, 12, 16].forEach((s, i) => this.#tone(330 * 2 ** (s / 12), i * 0.085, 0.42, 0.13, 'triangle')); this.#hiss(0, 0.5, 0.09, 400, 2200); this.#tone(110, 0, 0.35, 0.16, 'sine', 0.7); } }
  achievement() { if (this.#ready('ach', 0.4)) [0, 7, 14].forEach((s, i) => this.#tone(660 * 2 ** (s / 12), 0.12 + i * 0.08, 0.4, 0.07)); }
  finale() { if (this.#ready('fin', 1)) [0, 4, 7, 11, 14, 12, 16, 19, 24].forEach((s, i) => { this.#tone(262 * 2 ** (s / 12), i * 0.14, 0.75, 0.12, 'triangle'); if (i % 3 === 0) this.#tone(131 * 2 ** ([0, 5, 0][i / 3] / 12), i * 0.14, 0.9, 0.12); }); }
  deny() { if (this.#ready('deny', 0.15)) this.#tone(196, 0, 0.12, 0.08, 'triangle', 0.86); }
  click() { if (this.#ready('click', 0.04)) this.#tone(520, 0, 0.05, 0.06, 'triangle', 0.8); }
}
