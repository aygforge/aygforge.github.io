// Replaceable procedural sound bank. Each ID can later be swapped for a recorded/composed file
// without touching gameplay code. All synthesis is original.
import { Rng } from '../core/rng.js';

const env = (param, t, peak, attack, decay, floor = 0.0001) => {
  param.cancelScheduledValues(t);
  param.setValueAtTime(floor, t);
  param.exponentialRampToValueAtTime(peak, t + attack);
  param.exponentialRampToValueAtTime(floor, t + attack + decay);
};

function noiseBurst(am, out, t, { freq = 500, q = 1.2, type = 'bandpass', gain = 0.6, attack = 0.003, decay = 0.1, sweepTo = null, dur = null }) {
  const c = am.ctx;
  const src = c.createBufferSource();
  src.buffer = am.noise;
  src.playbackRate.value = 0.8;
  const f = c.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + (dur || attack + decay));
  const g = c.createGain();
  env(g.gain, t, gain, attack, decay);
  src.connect(f).connect(g).connect(out);
  src.start(t, (t * 7.3) % 1.5);
  src.stop(t + attack + decay + 0.05);
}

function tone(am, out, t, { freq, type = 'sine', gain = 0.4, attack = 0.005, decay = 0.3, slideTo = null, detune = 0 }) {
  const c = am.ctx;
  const o = c.createOscillator();
  o.type = type; o.frequency.value = freq; o.detune.value = detune;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + attack + decay);
  const g = c.createGain();
  env(g.gain, t, gain, attack, decay);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + attack + decay + 0.05);
}

/** Music-box / bell voice with inharmonic partials. */
function bell(am, out, t, freq, gain = 0.25, decay = 1.4, partials = [1, 2.0, 3.01, 4.2]) {
  partials.forEach((p, i) => tone(am, out, t, { freq: freq * p, gain: gain / (1 + i * 1.6), attack: 0.003, decay: decay / (1 + i * 0.6) }));
}

const STEP = [
  { f: 420, thump: 82 }, { f: 520, thump: 74 }, { f: 360, thump: 90 }, { f: 610, thump: 78 },
];

export const SFX_BANK = {
  step_wood: { variants: 4, play(am, out, v, t) {
    const s = STEP[v];
    noiseBurst(am, out, t, { freq: s.f, q: 1.4, gain: 0.55, decay: 0.09 });
    tone(am, out, t, { freq: s.thump, gain: 0.5, decay: 0.08, slideTo: s.thump * 0.6 });
    if (v === 2) tone(am, out, t + 0.05, { freq: 230, type: 'sawtooth', gain: 0.025, attack: 0.04, decay: 0.18, slideTo: 260 });
  } },
  step_back: { variants: 2, play(am, out, v, t) {
    noiseBurst(am, out, t, { freq: v ? 300 : 380, q: 1, gain: 0.45, decay: 0.12 });
    tone(am, out, t, { freq: 70, gain: 0.4, decay: 0.1, slideTo: 45 });
  } },
  turn_swish: { variants: 2, play(am, out, v, t) {
    noiseBurst(am, out, t, { freq: v ? 900 : 700, sweepTo: v ? 2600 : 2100, q: 0.9, gain: 0.18, attack: 0.08, decay: 0.2 });
  } },
  bump: { variants: 2, play(am, out, v, t) {
    tone(am, out, t, { freq: v ? 64 : 56, gain: 0.7, decay: 0.16, slideTo: 38 });
    noiseBurst(am, out, t, { freq: 220, type: 'lowpass', q: 0.7, gain: 0.5, decay: 0.12 });
  } },
  door_creak: { variants: 2, play(am, out, v, t) {
    const c = am.ctx;
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(v ? 150 : 190, t);
    o.frequency.linearRampToValueAtTime(v ? 240 : 170, t + 0.25);
    o.frequency.linearRampToValueAtTime(v ? 180 : 230, t + 0.55);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 6;
    const g = c.createGain(); env(g.gain, t, 0.12, 0.08, 0.55);
    o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 0.7);
  } },
  ui_tap: { variants: 2, play(am, out, v, t) {
    noiseBurst(am, out, t, { freq: v ? 2400 : 2000, type: 'bandpass', q: 3, gain: 0.25, decay: 0.03 });
    tone(am, out, t, { freq: v ? 740 : 660, type: 'triangle', gain: 0.12, decay: 0.05 });
  } },
  ui_open: { variants: 1, play(am, out, v, t) {
    tone(am, out, t, { freq: 523, type: 'triangle', gain: 0.14, decay: 0.12 });
    tone(am, out, t + 0.06, { freq: 784, type: 'triangle', gain: 0.12, decay: 0.16 });
  } },
  ui_close: { variants: 1, play(am, out, v, t) {
    tone(am, out, t, { freq: 784, type: 'triangle', gain: 0.12, decay: 0.1 });
    tone(am, out, t + 0.06, { freq: 523, type: 'triangle', gain: 0.12, decay: 0.14 });
  } },
  objective_chime: { variants: 1, play(am, out, v, t) {
    [659, 784, 988, 1319].forEach((f, i) => bell(am, out, t + i * 0.14, f, 0.22, 1.6));
  } },
  locked_rattle: { variants: 1, play(am, out, v, t) {
    for (let i = 0; i < 3; i++) {
      [411, 587, 1033].forEach((f) => tone(am, out, t + i * 0.07, { freq: f + i * 9, type: 'square', gain: 0.03, decay: 0.06 }));
      noiseBurst(am, out, t + i * 0.07, { freq: 3200, q: 4, gain: 0.12, decay: 0.05 });
    }
  } },
  keeper_bell: { variants: 3, play(am, out, v, t) {
    const base = [392, 349, 440][v];
    bell(am, out, t, base, 0.32, 2.4, [1, 2.76, 5.4, 8.93]);
  } },
};

// ---------------------------------------------------------------- music (scheduled sequencers)
function sequencer(am, out, { bpm, bars, notes, voice, pad }) {
  const c = am.ctx;
  const beat = 60 / bpm;
  let nextTime = c.currentTime + 0.15;
  let step = 0;
  const total = bars * 8; // eighth notes
  let stopped = false;
  let padNodes = null;
  if (pad) padNodes = pad(am, out);
  const tick = () => {
    if (stopped) return;
    while (nextTime < c.currentTime + 0.4) {
      const n = notes[step % total];
      if (n) n.forEach(([midi, vel, len]) => voice(am, out, nextTime, midiToHz(midi), vel, len * beat));
      nextTime += beat / 2;
      step++;
    }
  };
  const id = setInterval(tick, 90);
  tick();
  return { stop() { stopped = true; clearInterval(id); padNodes?.forEach((n) => { try { n.stop(); } catch { /* */ } }); } };
}
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function musicBoxVoice(am, out, t, f, vel, len) { bell(am, out, t, f, 0.16 * vel, Math.max(0.8, len * 1.6), [1, 2.0, 3.01]); }
function pianoVoice(am, out, t, f, vel, len) {
  tone(am, out, t, { freq: f, type: 'triangle', gain: 0.11 * vel, attack: 0.006, decay: Math.max(0.6, len * 1.2) });
  tone(am, out, t, { freq: f * 2, type: 'sine', gain: 0.03 * vel, attack: 0.004, decay: 0.4 });
}
function dronePad(rootMidi) {
  return (am, out) => {
    const c = am.ctx;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = c.createGain(); g.gain.value = 0.05;
    f.connect(g).connect(out);
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = c.createGain(); lfoG.gain.value = 140;
    lfo.connect(lfoG).connect(f.frequency);
    const oscs = [0, 7, 12].map((iv, i) => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = midiToHz(rootMidi + iv); o.detune.value = (i - 1) * 6; o.connect(f); o.start(); return o; });
    lfo.start();
    return [...oscs, lfo];
  };
}

/** Compose a deterministic melody from a scale and a motif table (not random noise). */
function composeExploration() {
  const rng = new Rng('mus_storage_explore');
  const scale = [57, 60, 62, 64, 65, 67, 69, 72, 74, 76]; // A minor / music box register
  const motifs = [[0, 2, 4, 2], [4, 5, 4, 2], [7, 6, 4, 5], [2, 1, 0, -1]];
  const chords = [[45, 52], [41, 48], [43, 50], [40, 47]];
  const bars = 16;
  const notes = new Array(bars * 8).fill(null);
  for (let b = 0; b < bars; b++) {
    const ch = chords[Math.floor(b / 2) % 4];
    notes[b * 8] = [[ch[0] + 12, 0.6, 3], [ch[1] + 12, 0.4, 3]];
    if (b % 4 === 3 && rng.chance(0.5)) continue; // breathing room
    const m = motifs[(b + (b >> 2)) % motifs.length];
    m.forEach((deg, i) => {
      if (deg < 0 || (i === 3 && b % 2)) return;
      const slot = b * 8 + 2 + i * (b % 2 ? 2 : 1.5) | 0;
      const idx = Math.min(scale.length - 1, deg + (b >= 8 ? 2 : 0));
      notes[slot] = [...(notes[slot] || []), [scale[idx], 0.8 - i * 0.08, 1]];
    });
  }
  return notes;
}
function composeMenu() {
  const prog = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]]; // Dm Bb C A
  const bars = 8;
  const notes = new Array(bars * 8).fill(null);
  for (let b = 0; b < bars; b++) {
    const ch = prog[b % 4];
    [0, 1, 2, 3, 2, 1].forEach((k, i) => { const s = b * 8 + i; notes[s] = [[ch[k] + 12, i === 0 ? 0.9 : 0.55, 1.5]]; });
    notes[b * 8] = [...notes[b * 8], [ch[0], 0.6, 4]];
    if (b % 2 === 1) notes[b * 8 + 6] = [[ch[3] + 24, 0.4, 2]];
  }
  return notes;
}

export const MUSIC_BANK = {
  mus_storage_explore: { start: (am, out) => sequencer(am, out, { bpm: 68, bars: 16, notes: composeExploration(), voice: musicBoxVoice, pad: dronePad(45) }) },
  mus_menu: { start: (am, out) => sequencer(am, out, { bpm: 58, bars: 8, notes: composeMenu(), voice: pianoVoice, pad: dronePad(38) }) },
};

export const AMBIENCE_BANK = {
  amb_storage_halls: {
    start(am, out) {
      const c = am.ctx;
      const src = c.createBufferSource(); src.buffer = am.brown; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
      const g = c.createGain(); g.gain.value = 0.32;
      src.connect(f).connect(g).connect(out); src.start();
      const rng = new Rng('amb_storage');
      let stopped = false;
      // Distant clock tick + occasional timber creaks.
      let next = c.currentTime + 1;
      const id = setInterval(() => {
        if (stopped) return;
        while (next < c.currentTime + 0.5) {
          tone(am, out, next, { freq: 1800, type: 'square', gain: 0.008, decay: 0.02 });
          if (rng.chance(0.08)) SFX_BANK.door_creak.play(am, out, rng.int(0, 1), next + 0.3);
          next += 1.0;
        }
      }, 200);
      return { stop() { stopped = true; clearInterval(id); try { src.stop(); } catch { /* */ } } };
    },
  },
};

export const BANK_IDS = {
  sfx: Object.keys(SFX_BANK),
  music: Object.keys(MUSIC_BANK),
  ambience: Object.keys(AMBIENCE_BANK),
  sfxVariants: Object.values(SFX_BANK).reduce((n, d) => n + (d.variants || 1), 0),
};
