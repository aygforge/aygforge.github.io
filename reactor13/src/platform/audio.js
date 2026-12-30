// Procedural sound effects (Web Audio). No samples, no music. Every call is safe when audio is missing or blocked.
export function createAudio(getSettings) {
  let ctx = null; let sfx; let amb; let noiseBuf; let humOn = false; let hum; let allowed = false;
  const level = (k) => { const s = getSettings(); return s.muted ? 0 : (s.volMaster / 100) * (s[k] / 100); };
  function ensure() {
    if (!allowed) return false; // browsers block audio before the first gesture
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.connect(ctx.destination);
      sfx = ctx.createGain(); amb = ctx.createGain(); sfx.connect(comp); amb.connect(comp);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i += 1) { s = (Math.imul(s, 1664525) + 1013904223) | 0; d[i] = s / 2147483648; }
      applyVolumes(); return true;
    } catch { ctx = null; return false; }
  }
  function applyVolumes() { if (!ctx) return; const t = ctx.currentTime; sfx.gain.setTargetAtTime(level('volSfx') * 0.55, t, 0.02); amb.gain.setTargetAtTime(level('volAmbience') * 0.16, t, 0.2); }
  function tone(freq, dur, { type = 'sine', to = freq, vol = 0.3, at = 0, attack = 0.004 } = {}) { const t = ctx.currentTime + at; const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(sfx); o.start(t); o.stop(t + dur + 0.02); }
  function noise(dur, { type = 'bandpass', freq = 1200, to = freq, q = 1, vol = 0.3, at = 0, attack = 0.005 } = {}) { const t = ctx.currentTime + at; const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f).connect(g).connect(sfx); n.start(t, 0.1); n.stop(t + dur + 0.02); }
  const S = {
    click: () => { noise(0.03, { freq: 2600, q: 2, vol: 0.25 }); tone(190, 0.04, { type: 'square', vol: 0.05 }); },
    deny: () => { tone(120, 0.13, { type: 'square', to: 92, vol: 0.09 }); },
    step: (i = 0) => { noise(0.028, { freq: [2300, 1700, 1250][i], q: 5, vol: 0.32 }); tone([260, 200, 150][i], 0.035, { type: 'triangle', vol: 0.1 }); },
    lock: () => { noise(0.07, { freq: 800, to: 300, q: 1.5, vol: 0.45 }); tone(96, 0.12, { to: 58, vol: 0.32 }); },
    // Discharge weight follows output size; deliberately one swell, no counting ticks or coin-like patterns.
    discharge: (mag = 1) => { const m = Math.min(7, mag); tone(70 + m * 5, 0.42 + m * 0.04, { type: 'sawtooth', to: 42, vol: 0.11 + m * 0.012 }); noise(0.36 + m * 0.03, { freq: 420, to: 1500 + m * 260, q: 0.7, vol: 0.2 + m * 0.015, attack: 0.05 }); tone(46, 0.5, { to: 34, vol: 0.4 }); },
    resonance: () => { for (const [k, f] of [174, 261, 349].entries()) tone(f, 0.9, { type: 'triangle', to: f * 1.003, vol: 0.1, at: k * 0.05, attack: 0.06 }); },
    coolant: () => noise(0.55, { type: 'highpass', freq: 3400, to: 1700, q: 0.4, vol: 0.13, attack: 0.04 }),
    vent: () => { noise(1.1, { type: 'bandpass', freq: 2600, to: 420, q: 0.5, vol: 0.42, attack: 0.03 }); },
    buffer: () => { tone(210, 0.26, { type: 'triangle', to: 430, vol: 0.13 }); },
    shield: () => { tone(520, 0.4, { to: 380, vol: 0.1, attack: 0.02 }); noise(0.2, { freq: 900, q: 3, vol: 0.12 }); },
    shock: () => { noise(0.3, { freq: 260, to: 90, q: 0.8, vol: 0.75 }); tone(64, 0.34, { type: 'square', to: 34, vol: 0.18 }); },
    warning: () => { for (const at of [0, 0.42]) tone(294, 0.26, { type: 'triangle', to: 277, vol: 0.15, at, attack: 0.03 }); },
    install: () => { noise(0.05, { freq: 1600, q: 3, vol: 0.4 }); noise(0.09, { freq: 640, q: 2, vol: 0.45, at: 0.09 }); tone(140, 0.14, { to: 104, vol: 0.24, at: 0.09 }); },
    tier: () => { tone(55, 1.3, { type: 'sawtooth', to: 165, vol: 0.14, attack: 0.3 }); noise(1.2, { freq: 200, to: 2600, q: 0.8, vol: 0.22, attack: 0.5 }); tone(82, 0.7, { to: 50, vol: 0.45, at: 1.05 }); },
    restore: () => { for (const [k, f] of [98, 147, 196, 247, 294].entries()) tone(f, 2.6, { type: 'triangle', to: f, vol: 0.1, at: k * 0.22, attack: 0.35 }); noise(2.2, { freq: 300, to: 1800, q: 0.5, vol: 0.09, attack: 0.9 }); },
    fail: () => { tone(110, 1.6, { type: 'sawtooth', to: 28, vol: 0.18, attack: 0.02 }); noise(1.4, { freq: 700, to: 80, q: 0.6, vol: 0.28 }); },
    page: () => noise(0.12, { type: 'highpass', freq: 1800, to: 3600, q: 0.4, vol: 0.1, attack: 0.03 }),
  };
  return {
    play(name, arg) { if (getSettings().muted) return; try { if (ensure()) S[name]?.(arg); } catch { /* audio must never block play */ } },
    unlock() { allowed = true; try { ensure(); } catch { /* no audio device */ } },
    applyVolumes,
    /** Low reactor-room tone; heat raises its pitch slightly. */
    ambience(on, heat = 0) {
      try {
        if (on && !getSettings().muted && ensure()) { if (!humOn) { hum = [48, 72.4, 96.7].map((f, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; g.gain.value = [0.5, 0.22, 0.12][i]; o.connect(g).connect(amb); o.start(); return [o, f]; }); humOn = true; } for (const [o, f] of hum) o.frequency.setTargetAtTime(f * (1 + heat / 900), ctx.currentTime, 0.6); } else if (humOn) { for (const [o] of hum) o.stop(); humOn = false; }
      } catch { /* ambience is optional */ }
    },
    get state() { return ctx?.state ?? 'none'; },
    sounds: Object.keys(S),
  };
}
