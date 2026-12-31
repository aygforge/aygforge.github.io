// Tamamen kodla üretilen ses: gürültü + zarf + filtre. Örnek dosya, melodi alıntısı yok.
import { localRng } from '../core/util.js';

export class Audio {
  constructor() { this.ctx = null; this.vol = { master: 80, fx: 80, amb: 60, music: 35 }; this.mute = false; this.scene = null; this.ducked = false; this.last = {}; this.played = 0; }
  // İlk kullanıcı hareketinden sonra açılır
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.hidden) this.ctx.resume(); return; }
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return;
    try { this.ctx = new C(); } catch { return; }
    const c = this.ctx, g = (to) => { const n = c.createGain(); n.connect(to); return n; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(c.destination);
    this.out = g(comp); this.fxBus = g(this.out); this.ambBus = g(this.out); this.musBus = g(this.out);
    const rnd = localRng(4242), len = c.sampleRate * 2; this.noise = c.createBuffer(1, len, c.sampleRate); const d = this.noise.getChannelData(0); let b = 0; for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
    this.brown = c.createBuffer(1, len * 2, c.sampleRate); const e = this.brown.getChannelData(0); for (let i = 0; i < len * 2; i++) { b = (b + 0.02 * (rnd() * 2 - 1)) / 1.02; e[i] = b * 3.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; e[i] = e[i] * k + e[len * 2 - 4000 + i] * (1 - k); }
    this.rnd = rnd; this.apply(true); if (this.want) this.setScene(this.want);
  }
  apply(now) { if (!this.ctx) return; const t = this.ctx.currentTime, v = (k) => (this.vol[k] / 100) ** 1.6, set = (n, x) => { n.gain.cancelScheduledValues(t); if (now) n.gain.value = x; else n.gain.setTargetAtTime(x, t, 0.08); }; set(this.out, this.mute ? 0 : v('master')); set(this.fxBus, v('fx')); set(this.ambBus, v('amb') * (this.ducked ? 0.35 : 1)); set(this.musBus, v('music') * (this.ducked ? 0.6 : 1)); }
  setVol(v, mute) { Object.assign(this.vol, v); this.mute = !!mute; this.apply(); }
  duck(on) { if (this.ducked !== on) { this.ducked = on; this.apply(); } }
  hide(on) { this.hidden = on; if (!this.ctx) return; if (on) this.ctx.suspend(); else this.ctx.resume(); }
  // ---- Ses yapı taşları ----
  env(node, t, a, peak, d) { node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  tone(f, t, d, peak, type = 'sine', f2 = null, bus = this.fxBus, a = 0.006) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); this.env(g, t, a, peak, d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + a + d + 0.05); }
  hiss(t, d, peak, freq, q = 1, type = 'bandpass', f2 = null, a = 0.004, bus = this.fxBus) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d); f.Q.value = q; this.env(g, t, a, peak, d); s.connect(f); f.connect(g); g.connect(bus); s.start(t, this.rnd() * 1.5); s.stop(t + a + d + 0.05); }
  play(id, o = {}) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.mute) return; const t = c.currentTime + 0.005, min = { step: 0.16, click: 0.04 }[id] || 0.05; if (this.last[id] && t - this.last[id] < min) return; this.last[id] = t; this.played++;
    const r = this.rnd, j = (x) => x * (0.95 + r() * 0.1);
    switch (id) {
      case 'click': this.tone(j(620), t, 0.04, 0.12, 'triangle', 420); this.hiss(t, 0.02, 0.08, 2600, 2); break;
      case 'open': this.hiss(t, 0.12, 0.09, 700, 0.8, 'bandpass', 1900); break; case 'close': this.hiss(t, 0.1, 0.08, 1700, 0.8, 'bandpass', 600); break;
      case 'step': { const s = { wood: [240, 0.1, 2], tile: [900, 0.06, 3], dirt: [420, 0.07, 0.8], grass: [1500, 0.045, 0.6], snow: [1100, 0.09, 0.7], sand: [800, 0.06, 0.6] }[o.on || 'wood']; this.hiss(t, 0.05, s[1], j(s[0]), s[2]); if (o.on === 'wood') this.tone(j(110), t, 0.05, 0.08); break; }
      case 'door': this.hiss(t, 0.16, 0.12, 380, 3, 'bandpass', 240); this.tone(150, t + 0.05, 0.09, 0.14, 'sine', 90); this.tone(1320, t + 0.06, 0.5, 0.05); this.tone(1980, t + 0.09, 0.4, 0.03); break;
      case 'plate': this.tone(j(1850), t, 0.12, 0.09, 'sine'); this.tone(j(2790), t, 0.08, 0.05); this.hiss(t, 0.02, 0.08, 4200, 1); break;
      case 'coin': for (const [k, f] of [[0, 1480], [0.06, 1960], [0.13, 2350]]) { this.tone(j(f), t + k, 0.16, 0.08, 'sine'); this.tone(f * 1.51, t + k, 0.08, 0.03); } break;
      case 'water': this.hiss(t, 0.32, 0.12, 900, 0.7, 'bandpass', 2200, 0.05); for (let i = 0; i < 4; i++) this.tone(700 + r() * 700, t + 0.08 + i * 0.05, 0.05, 0.03, 'sine', 1500); break;
      case 'splash': this.hiss(t, 0.26, 0.18, 1400, 0.5, 'bandpass', 500, 0.01); this.tone(240, t, 0.12, 0.1, 'sine', 90); break;
      case 'till': this.hiss(t, 0.12, 0.17, 480, 0.8, 'bandpass', 260); this.tone(95, t, 0.07, 0.14); break;
      case 'plant': this.hiss(t, 0.08, 0.09, 760, 1); break;
      case 'harvest': this.hiss(t, 0.1, 0.12, 2400, 1, 'bandpass', 1200); this.tone(520, t + 0.05, 0.07, 0.09, 'triangle', 760); break;
      case 'chop': this.tone(j(170), t, 0.08, 0.26, 'triangle', 70); this.hiss(t, 0.06, 0.2, 1500, 1.2); break;
      case 'fall': this.hiss(t, 0.55, 0.2, 420, 0.6, 'lowpass', 180, 0.12); this.tone(80, t + 0.42, 0.2, 0.24, 'sine', 45); break;
      case 'sizzle': this.hiss(t, 0.5, 0.09, 5200, 0.6, 'highpass', null, 0.05); this.tone(180, t, 0.08, 0.1); break;
      case 'done': for (const [k, f] of [[0, 784], [0.1, 988]]) this.tone(f, t + k, 0.3, 0.1, 'triangle'); this.hiss(t, 0.3, 0.05, 3000, 0.7); break;
      case 'bell': this.tone(1180, t, 0.7, 0.08); this.tone(1770, t, 0.45, 0.04); this.tone(2950, t, 0.2, 0.02); break;
      case 'error': this.tone(210, t, 0.09, 0.13, 'triangle', 170); this.tone(165, t + 0.09, 0.12, 0.12, 'triangle', 140); break;
      case 'place': this.tone(130, t, 0.09, 0.22, 'sine', 80); this.hiss(t, 0.05, 0.12, 900, 1); break;
      case 'stow': this.hiss(t, 0.09, 0.12, 600, 1); this.tone(300, t, 0.05, 0.08, 'triangle', 220); break;
      case 'reel': for (let i = 0; i < 5; i++) this.hiss(t + i * 0.045, 0.015, 0.1, 3200, 5); break;
      case 'bite': this.tone(880, t, 0.08, 0.12, 'triangle'); this.tone(1175, t + 0.09, 0.12, 0.12, 'triangle'); break;
      case 'quest': for (const [k, f] of [[0, 523], [0.09, 659], [0.18, 784], [0.3, 1047]]) this.tone(f, t + k, 0.32, 0.08, 'triangle'); break;
      case 'fest': for (const [k, f] of [[0, 392], [0.1, 523], [0.2, 659], [0.3, 784], [0.45, 1047], [0.45, 1319]]) this.tone(f, t + k, 0.55, 0.075, 'triangle'); this.hiss(t + 0.45, 0.5, 0.05, 6000, 0.5, 'highpass'); break;
      case 'sleep': for (const [k, f] of [[0, 660], [0.22, 494], [0.44, 392]]) this.tone(f, t + k, 0.6, 0.06, 'sine'); break;
    }
  }
  // ---- Ambiyans ----
  loop(buf, type, freq, q, gain, rate = 1) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0.0001; g.gain.setTargetAtTime(gain, c.currentTime, 0.6); s.connect(f); f.connect(g); g.connect(this.ambBus); s.start(0, this.rnd() * 2); return { s, g, f }; }
  setScene(o) { // {map, weather, night, cooking, fire}
    this.want = o; if (!this.ctx) return; const key = JSON.stringify(o); if (key === this.scene) return; this.scene = key; const t = this.ctx.currentTime;
    for (const l of this.loops || []) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0.0001, t, 0.4); l.s.stop(t + 2.2); }
    const L = (this.loops = []), out = o.map !== 'inn', B = this.brown, N = this.noise;
    if (out) L.push(this.loop(B, 'lowpass', 420, 0.4, 0.2)); else L.push(this.loop(B, 'lowpass', 160, 0.3, 0.13));
    if (o.weather === 'rain') { L.push(this.loop(N, out ? 'highpass' : 'lowpass', out ? 2400 : 700, 0.4, out ? 0.075 : 0.06)); }
    if (o.map === 'harbor') { const w = this.loop(B, 'lowpass', 620, 0.6, 0.34, 0.8), lfo = this.ctx.createOscillator(), lg = this.ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.2; lfo.connect(lg); lg.connect(w.g.gain); lfo.start(); lfo.stop(t + 3600); L.push(w); }
    if (o.map === 'riverbank') L.push(this.loop(N, 'bandpass', 900, 0.7, 0.045, 0.7));
    if (o.fire) L.push(this.loop(B, 'bandpass', 300, 0.8, 0.2, 1.3));
    if (o.cooking) L.push(this.loop(B, 'bandpass', 520, 2.4, 0.3, 1.7));
    this.sc = o; this.next = t + 1;
  }
  // Seyrek canlı sesler + müzik zamanlayıcısı; oyun döngüsünden çağrılır
  pump(minute, playing) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, r = this.rnd, o = this.sc;
    if (o && t > (this.next || 0)) {
      this.next = t + 0.6 + r() * 2.6; const out = o.map !== 'inn', b = this.ambBus;
      if (o.fire || o.cooking) for (let i = 0; i < 2; i++) this.hiss(t + r() * 0.4, 0.02, 0.09, 1200 + r() * 1800, 2, 'bandpass', null, 0.002, b);
      if (out && o.weather !== 'rain' && o.map !== 'harbor' && r() < 0.55) { if (!o.night) { const f = 2100 + r() * 1500, n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) this.tone(f * (1 + r() * 0.12), t + i * 0.13, 0.07, 0.03, 'sine', f * (1.1 + r() * 0.2), b); } else { const f = 3900 + r() * 300; for (let i = 0; i < 6; i++) this.tone(f, t + i * 0.07, 0.03, 0.012, 'triangle', null, b); } }
      if (o.map === 'harbor' && !o.night && r() < 0.3) for (let i = 0; i < 2; i++) this.tone(1050 + r() * 120, t + i * 0.26, 0.17, 0.028, 'triangle', 780, b);
    }
    if (this.vol.music > 0 && playing && t > (this.mNext || 0)) this.bar(t + 0.05, minute);
  }
  // Ortam müziği: sabah açık, akşam yumuşak iki doku; ağırlıklı rastgele yürüyüş, sabit ezgi yok
  bar(t, minute) {
    const eve = minute > 1050, root = eve ? 146.83 : 174.61, M = eve ? [0, 2, 3, 5, 7, 9, 10] : [0, 2, 4, 5, 7, 9, 11], beat = eve ? 0.92 : 0.78, r = this.rnd, hz = (d, o = 0) => root * 2 ** ((M[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + o)) / 12);
    this.deg = this.deg === undefined ? 0 : [0, 3, 5, 4, 1, 0, 2][Math.floor(r() * 7)];
    for (const [k, v] of [[0, 0.05], [2, 0.035], [4, 0.03]]) this.pad(hz(this.deg + k, 0), t, beat * 4.4, v);
    this.pluck(hz(this.deg, -1), t, 1.6, 0.1); if (r() < 0.6) this.pluck(hz(this.deg + 4, -1), t + beat * 2, 1.3, 0.07);
    let n = this.deg + 7 + Math.floor(r() * 3); for (let i = 0; i < 8; i++) { if (r() < (eve ? 0.34 : 0.46)) { this.pluck(hz(n, 0), t + i * beat * 0.5 + r() * 0.012, 1.1, 0.045 + r() * 0.025); } n += [-2, -1, 1, 2, 0][Math.floor(r() * 5)]; n = Math.max(5, Math.min(14, n)); }
    this.mNext = t + beat * 4 - 0.05;
  }
  pad(f, t, d, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = (this.rnd() - 0.5) * 8; l.type = 'lowpass'; l.frequency.value = 900; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + d * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(l); l.connect(g); g.connect(this.musBus); o.start(t); o.stop(t + d + 0.1); }
  pluck(f, t, d, v) { const c = this.ctx, g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(f * 6, t); l.frequency.exponentialRampToValueAtTime(f * 1.5, t + d * 0.6); this.env(g, t, 0.008, v, d); for (const [m, a] of [[1, 1], [2.003, 0.35], [3.01, 0.12]]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; q.gain.value = a; o.connect(q); q.connect(l); o.start(t); o.stop(t + d + 0.1); } l.connect(g); g.connect(this.musBus); }
}
