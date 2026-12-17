/* Procedural Web Audio: 9 original looping tracks generated from seeded
 * patterns + synthesized SFX. Fails silently if audio is unavailable. */
(function (G) {
  'use strict';
  const CS = G.CS;
  const A = CS.Audio = { ok: false, ctx: null, track: null, vol: { master: 0.8, music: 0.55, sfx: 0.8 }, muted: false };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const MODES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], penta: [0, 2, 4, 7, 9, 12, 14], phryg: [0, 1, 4, 5, 7, 8, 10], japan: [0, 1, 5, 7, 8, 12, 13], mixo: [0, 2, 4, 5, 7, 9, 10] };
  /* track definitions: everything else is generated deterministically */
  const TRACKS = {
    menu: { bpm: 84, root: 57, mode: 'dorian', prog: [0, 5, 3, 4], lead: 'triangle', bass: 'sine', drums: 'soft', pad: true, density: 0.45, seed: 11 },
    shop: { bpm: 104, root: 60, mode: 'major', prog: [0, 3, 4, 0, 5, 3, 1, 4], lead: 'square', bass: 'triangle', drums: 'swing', pad: false, density: 0.55, seed: 22 },
    night: { bpm: 72, root: 50, mode: 'minor', prog: [0, 5, 6, 4], lead: 'sine', bass: 'sine', drums: 'tick', pad: true, density: 0.35, seed: 33 },
    rift_ww: { bpm: 112, root: 52, mode: 'mixo', prog: [0, 0, 6, 4], lead: 'square', bass: 'triangle', drums: 'gallop', pad: false, density: 0.6, seed: 44 },
    rift_rome: { bpm: 96, root: 55, mode: 'dorian', prog: [0, 3, 4, 0], lead: 'triangle', bass: 'square', drums: 'march', pad: true, density: 0.5, seed: 55 },
    rift_viking: { bpm: 90, root: 50, mode: 'minor', prog: [0, 6, 5, 6], lead: 'sawtooth', bass: 'triangle', drums: 'boom', pad: true, density: 0.45, seed: 66 },
    rift_egypt: { bpm: 100, root: 52, mode: 'phryg', prog: [0, 1, 0, 6], lead: 'square', bass: 'sine', drums: 'darbuka', pad: false, density: 0.6, seed: 77 },
    rift_japan: { bpm: 88, root: 57, mode: 'japan', prog: [0, 3, 0, 4], lead: 'triangle', bass: 'sine', drums: 'taiko', pad: true, density: 0.4, seed: 88 },
    rift_future: { bpm: 124, root: 53, mode: 'minor', prog: [0, 5, 2, 6], lead: 'sawtooth', bass: 'square', drums: 'four', pad: true, density: 0.65, seed: 99 },
  };
  A.TRACKS = Object.keys(TRACKS);

  function build(def) {
    const rng = new CS.RNG(def.seed), sc = MODES[def.mode];
    const deg = (d, oct) => def.root + sc[((d % sc.length) + sc.length) % sc.length] + 12 * (Math.floor(d / sc.length) + (oct || 0));
    const bars = def.prog.length, steps = 16 * bars;
    const lead = [], bass = [], drum = [], pad = [];
    // motif: two-bar phrase repeated with variation
    const motif = []; let cur = rng.int(2, 5);
    for (let s = 0; s < 32; s++) {
      if (rng.chance(def.density) && (s % 2 === 0 || rng.chance(0.3))) { cur = Math.max(0, Math.min(9, cur + rng.pick([-2, -1, -1, 0, 1, 1, 2, 3, -3]))); motif.push({ s, d: cur, len: rng.pick([1, 2, 2, 3, 4]) }); }
    }
    for (let b = 0; b < bars; b++) {
      const ch = def.prog[b];
      motif.filter((m) => (b % 2 ? m.s >= 16 : m.s < 16)).forEach((m) => {
        const vary = b >= bars / 2 && rng.chance(0.3) ? rng.pick([-1, 1, 2]) : 0;
        lead.push({ t: b * 16 + (m.s % 16), n: deg(m.d + ch + vary, 1), len: m.len });
      });
      const bpat = def.drums === 'gallop' ? [0, 3, 4, 8, 11, 12] : def.drums === 'four' ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 6, 8, 12];
      bpat.forEach((s, i) => bass.push({ t: b * 16 + s, n: deg(ch + (i % 3 === 2 ? 4 : 0), -1), len: 2 }));
      if (def.pad) pad.push({ t: b * 16, n: [deg(ch), deg(ch + 2), deg(ch + 4)], len: 16 });
      for (let s = 0; s < 16; s++) {
        const k = { soft: s === 0 || s === 8, swing: s % 8 === 0, tick: s === 0, gallop: s % 4 === 0, march: s % 4 === 0, boom: s === 0 || s === 10, darbuka: [0, 3, 6, 10, 12].includes(s), taiko: s === 0 || s === 6 || s === 12, four: s % 4 === 0 }[def.drums];
        const sn = { soft: s === 12, swing: s === 4 || s === 12, tick: false, gallop: s === 4 || s === 12, march: s === 8 || s === 14, boom: s === 8, darbuka: [2, 8, 14].includes(s), taiko: s === 10, four: s === 4 || s === 12 }[def.drums];
        const hh = { soft: false, swing: s % 4 === 2, tick: s % 4 === 0, gallop: s % 2 === 1, march: s % 2 === 0, boom: false, darbuka: s % 2 === 1, taiko: false, four: s % 2 === 1 }[def.drums];
        if (k) drum.push({ t: b * 16 + s, k: 'kick' });
        if (sn) drum.push({ t: b * 16 + s, k: 'snare' });
        if (hh) drum.push({ t: b * 16 + s, k: 'hat' });
      }
    }
    return { steps, lead, bass, drum, pad };
  }

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume().catch(() => {}); return; }
    try {
      const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return;
      const ctx = A.ctx = new AC();
      A.master = ctx.createGain(); A.master.connect(ctx.destination);
      A.musicBus = ctx.createGain(); A.musicBus.connect(A.master);
      A.sfxBus = ctx.createGain(); A.sfxBus.connect(A.master);
      const len = ctx.sampleRate * 0.5, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let s = 1; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
      A.noise = buf;
      A.ok = true; A.applyVolume();
      A.timer = setInterval(schedule, 50);
      if (A.want) A.play(A.want);
    } catch (e) { A.ok = false; }
  };
  A.applyVolume = function () {
    if (!A.ok) return;
    const t = A.ctx.currentTime, m = A.muted ? 0 : A.vol.master;
    A.master.gain.setTargetAtTime(m, t, 0.05);
    A.musicBus.gain.setTargetAtTime(A.vol.music * 0.5, t, 0.05);
    A.sfxBus.gain.setTargetAtTime(A.vol.sfx * 0.6, t, 0.05);
  };
  A.suspend = (on) => { if (!A.ok) return; try { on ? A.ctx.suspend() : A.ctx.resume(); } catch (e) { /* ignore */ } };

  function voice(bus, type, freq, t, dur, vol, opt) {
    opt = opt || {};
    const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (opt.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.slide), t + dur);
    if (opt.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = opt.vib; lg.gain.value = freq * 0.012; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.1); }
    const a = opt.a || 0.008;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opt.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; node.connect(f); node = f; }
    node.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(bus, t, dur, vol, hp, lp) {
    const ctx = A.ctx, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = A.noise;
    let n = s;
    if (hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; n.connect(f); n = f; }
    if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; n.connect(f); n = f; }
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(g).connect(bus); s.start(t); s.stop(t + dur + 0.02);
  }

  /* ---------- music scheduler ---------- */
  let seq = null;
  A.play = function (name) {
    A.want = name;
    if (!A.ok || (seq && seq.name === name)) return;
    const def = TRACKS[name]; if (!def) return;
    const now = A.ctx.currentTime;
    if (seq) { const old = seq; old.stopAt = now + 0.6; }
    seq = { name, def, pat: build(def), step: 0, next: now + 0.15, fade: now };
    A.track = name;
  };
  A.stopMusic = () => { seq = null; A.want = null; A.track = null; };
  function schedule() {
    if (!A.ok || !seq || A.ctx.state !== 'running') return;
    const ctx = A.ctx, def = seq.def, sp = 60 / def.bpm / 4;
    while (seq.next < ctx.currentTime + 0.2) {
      const st = seq.step % seq.pat.steps, t = seq.next;
      const fadeIn = Math.min(1, (t - seq.fade) / 1.2 + 0.1);
      seq.pat.lead.forEach((n) => { if (n.t === st) voice(A.musicBus, def.lead, mtof(n.n), t, n.len * sp * 1.1, 0.07 * fadeIn, { lp: def.lead === 'sawtooth' ? 1800 : 3200, vib: n.len > 2 ? 5 : 0 }); });
      seq.pat.bass.forEach((n) => { if (n.t === st) voice(A.musicBus, def.bass, mtof(n.n), t, n.len * sp, 0.1 * fadeIn, { lp: 900 }); });
      seq.pat.pad.forEach((n) => { if (n.t === st) n.n.forEach((m) => voice(A.musicBus, 'triangle', mtof(m), t, n.len * sp, 0.025 * fadeIn, { a: 0.4, lp: 1400 })); });
      seq.pat.drum.forEach((d) => {
        if (d.t !== st) return;
        if (d.k === 'kick') voice(A.musicBus, 'sine', 120, t, 0.18, 0.22 * fadeIn, { slide: 40 });
        if (d.k === 'snare') noise(A.musicBus, t, 0.12, 0.08 * fadeIn, 1200);
        if (d.k === 'hat') noise(A.musicBus, t, 0.04, 0.035 * fadeIn, 6000);
      });
      seq.step++; seq.next += sp * (def.drums === 'swing' && seq.step % 2 ? 1.12 : def.drums === 'swing' ? 0.88 : 1);
    }
  }

  /* ---------- sound effects ---------- */
  const FX = {
    click: (t) => voice(A.sfxBus, 'square', 880, t, 0.04, 0.05),
    bell: (t) => { [1320, 1760].forEach((f, i) => voice(A.sfxBus, 'sine', f, t + i * 0.09, 0.7, 0.12)); voice(A.sfxBus, 'sine', 2640, t, 0.4, 0.03); },
    step: (t) => noise(A.sfxBus, t, 0.06, 0.05, 200, 900),
    coin: (t) => { [988, 1319].forEach((f, i) => voice(A.sfxBus, 'square', f, t + i * 0.07, 0.18, 0.06)); },
    crystal: (t) => { [1568, 2093, 2637].forEach((f, i) => voice(A.sfxBus, 'sine', f, t + i * 0.05, 0.4, 0.06)); },
    offer: (t) => voice(A.sfxBus, 'triangle', 660, t, 0.12, 0.08, { slide: 880 }),
    reject: (t) => voice(A.sfxBus, 'square', 330, t, 0.2, 0.05, { slide: 160 }),
    angry: (t) => { voice(A.sfxBus, 'sawtooth', 180, t, 0.25, 0.06, { slide: 90, lp: 800 }); },
    portal: (t) => { voice(A.sfxBus, 'sawtooth', 80, t, 1.4, 0.08, { slide: 900, lp: 1200 }); noise(A.sfxBus, t, 1.2, 0.08, 300, 3000); },
    extend: (t) => voice(A.sfxBus, 'square', 220, t, 0.22, 0.04, { slide: 520, lp: 1500 }),
    grab: (t) => { noise(A.sfxBus, t, 0.05, 0.12, 2000); voice(A.sfxBus, 'square', 160, t, 0.08, 0.06); },
    retract: (t) => voice(A.sfxBus, 'square', 500, t, 0.3, 0.035, { slide: 200, lp: 1400 }),
    fail: (t) => { voice(A.sfxBus, 'sawtooth', 140, t, 0.35, 0.07, { slide: 70, lp: 700 }); noise(A.sfxBus, t, 0.2, 0.06, 100, 600); },
    damaged: (t) => voice(A.sfxBus, 'triangle', 440, t, 0.25, 0.07, { slide: 330 }),
    rareU: (t) => [784, 988].forEach((f, i) => voice(A.sfxBus, 'triangle', f, t + i * 0.08, 0.25, 0.07)),
    rareR: (t) => [784, 988, 1175].forEach((f, i) => voice(A.sfxBus, 'triangle', f, t + i * 0.08, 0.3, 0.07)),
    rareA: (t) => { [523, 659, 784, 1047, 1319].forEach((f, i) => voice(A.sfxBus, 'square', f, t + i * 0.09, 0.4, 0.05)); voice(A.sfxBus, 'sine', 2093, t + 0.45, 0.9, 0.06, { vib: 6 }); },
    paradox: (t) => { voice(A.sfxBus, 'sine', 300, t, 1.2, 0.08, { vib: 9, slide: 600 }); voice(A.sfxBus, 'sine', 450, t + 0.2, 1, 0.05, { vib: 7, slide: 220 }); },
    upgrade: (t) => [523, 659, 784, 1047].forEach((f, i) => voice(A.sfxBus, 'square', f, t + i * 0.1, 0.3, 0.06)),
    result: (t) => [659, 784, 988, 1319].forEach((f, i) => voice(A.sfxBus, 'triangle', f, t + i * 0.12, 0.35, 0.07)),
    page: (t) => noise(A.sfxBus, t, 0.15, 0.06, 1500, 6000),
    tick: (t) => voice(A.sfxBus, 'square', 1200, t, 0.03, 0.03),
    alarm: (t) => [0, 0.25].forEach((d) => voice(A.sfxBus, 'square', 740, t + d, 0.18, 0.05, { slide: 520 })),
  };
  A.SFX = Object.keys(FX);
  A.sfx = function (name) {
    if (!A.ok || A.muted || A.ctx.state !== 'running') return;
    try { FX[name] && FX[name](A.ctx.currentTime + 0.01); } catch (e) { /* ignore */ }
  };
})(typeof window !== 'undefined' ? window : globalThis);
