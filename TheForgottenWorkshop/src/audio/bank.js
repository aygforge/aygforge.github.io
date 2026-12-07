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
  // ---- combat (Phase 02)
  combat_start: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 110, type: 'sawtooth', gain: 0.12, attack: 0.02, decay: 0.6, slideTo: 82 }); [220, 233, 330].forEach((f, i) => bell(am, out, t + 0.05 + i * 0.09, f, 0.12, 0.8, [1, 2.4, 4.1])); } },
  turn_bell: { variants: 1, play(am, out, v, t) { bell(am, out, t, 784, 0.12, 0.9); bell(am, out, t + 0.08, 1175, 0.08, 0.7); } },
  card_draw: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: v ? 3400 : 2900, q: 1.5, gain: 0.12, attack: 0.01, decay: 0.07 }); } },
  card_shuffle: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 6; i++) noiseBurst(am, out, t + i * 0.035, { freq: 2600 + i * 120, q: 1.2, gain: 0.08, decay: 0.04 }); } },
  card_play: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 1800, sweepTo: v ? 4200 : 3600, q: 1, gain: 0.16, attack: 0.02, decay: 0.12 }); } },
  card_discard: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 2400, sweepTo: 900, q: 1, gain: 0.1, attack: 0.02, decay: 0.16 }); } },
  slash_cut: { variants: 3, play(am, out, v, t) { noiseBurst(am, out, t, { freq: [5200, 4600, 5800][v], sweepTo: 1800, q: 2.4, gain: 0.32, attack: 0.004, decay: 0.12 }); tone(am, out, t, { freq: [1900, 2100, 1700][v], type: 'triangle', gain: 0.05, decay: 0.08, slideTo: 900 }); } },
  hit_impact: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 140 : 120, gain: 0.45, decay: 0.12, slideTo: 60 }); noiseBurst(am, out, t, { freq: 700, q: 1, gain: 0.3, decay: 0.08 }); } },
  thorns: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 3; i++) noiseBurst(am, out, t + i * 0.03, { freq: 3800, q: 6, gain: 0.12, decay: 0.03 }); } },
  player_hurt: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 90 : 78, gain: 0.6, decay: 0.2, slideTo: 42 }); noiseBurst(am, out, t, { freq: 420, type: 'lowpass', q: 0.7, gain: 0.4, decay: 0.16 }); } },
  block_hit: { variants: 1, play(am, out, v, t) { [512, 769, 1043].forEach((f) => tone(am, out, t, { freq: f, type: 'triangle', gain: 0.07, decay: 0.22 })); noiseBurst(am, out, t, { freq: 1500, q: 2, gain: 0.15, decay: 0.05 }); } },
  block_gain: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 600, sweepTo: 1400, q: 0.8, gain: 0.14, attack: 0.03, decay: 0.15 }); tone(am, out, t + 0.04, { freq: 392, type: 'triangle', gain: 0.06, decay: 0.2 }); } },
  status_debuff: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 330, type: 'sine', gain: 0.1, decay: 0.3, slideTo: 196 }); } },
  status_buff: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 262, type: 'sine', gain: 0.1, decay: 0.28, slideTo: 440 }); } },
  thread_gain: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 988, type: 'triangle', gain: 0.06, decay: 0.12, slideTo: 1319 }); } },
  // Phase 06 artisan cues
  wind_tick: { variants: 2, play(am, out, v, t) { for (let i = 0; i < 2; i++) noiseBurst(am, out, t + i * 0.06, { freq: v ? 4200 : 3600, q: 9, gain: 0.12, decay: 0.025 }); tone(am, out, t + 0.12, { freq: 1568, type: 'triangle', gain: 0.04, decay: 0.08 }); } },
  mech_jam: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 700, sweepTo: 180, q: 1.4, gain: 0.3, decay: 0.25 }); tone(am, out, t, { freq: 110, type: 'square', gain: 0.07, decay: 0.3, slideTo: 70 }); } },
  mech_repair: { variants: 1, play(am, out, v, t) { [392, 523, 784].forEach((f, i) => tone(am, out, t + i * 0.05, { freq: f, type: 'triangle', gain: 0.07, decay: 0.12 })); noiseBurst(am, out, t, { freq: 3000, q: 6, gain: 0.08, decay: 0.03 }); } },
  program_set: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 2600, q: 8, gain: 0.12, decay: 0.03 }); bell(am, out, t + 0.04, 1175, 0.05, 0.5); } },
  program_fire: { variants: 1, play(am, out, v, t) { bell(am, out, t, 880, 0.14, 0.9); bell(am, out, t + 0.09, 1319, 0.1, 0.7); } },
  program_fizzle: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 660, type: 'triangle', gain: 0.06, decay: 0.25, slideTo: 330 }); } },
  mark_carve: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: v ? 2400 : 2000, sweepTo: 900, q: 2.2, gain: 0.2, attack: 0.01, decay: 0.12 }); } },
  sharpen: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 5200, sweepTo: 7600, q: 3, gain: 0.12, attack: 0.04, decay: 0.16 }); } },
  dull: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 1600, sweepTo: 700, q: 2, gain: 0.08, decay: 0.08 }); } },
  helper_summon: { variants: 1, play(am, out, v, t) { [523, 659, 784].forEach((f, i) => bell(am, out, t + i * 0.07, f, 0.1, 0.6)); } },
  helper_snip: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 6000, sweepTo: 2500, q: 3, gain: 0.18, decay: 0.06 }); } },
  helper_break: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 900, sweepTo: 300, q: 0.8, gain: 0.25, decay: 0.3 }); } },
  heal: { variants: 1, play(am, out, v, t) { [659, 880].forEach((f, i) => bell(am, out, t + i * 0.08, f, 0.08, 0.6)); } },
  enemy_whoosh: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: v ? 500 : 420, sweepTo: 1800, q: 0.7, gain: 0.22, attack: 0.08, decay: 0.12 }); } },
  enemy_defeat: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 330, type: 'square', gain: 0.05, decay: 0.5, slideTo: 82 }); noiseBurst(am, out, t + 0.05, { freq: 1200, sweepTo: 200, q: 0.8, gain: 0.2, attack: 0.02, decay: 0.4 }); } },
  victory: { variants: 1, play(am, out, v, t) { [523, 659, 784, 1047].forEach((f, i) => bell(am, out, t + i * 0.12, f, 0.18, 1.4)); tone(am, out, t + 0.5, { freq: 262, type: 'triangle', gain: 0.1, attack: 0.05, decay: 1.2 }); } },
  defeat: { variants: 1, play(am, out, v, t) { [392, 330, 262, 196].forEach((f, i) => bell(am, out, t + i * 0.25, f, 0.14, 1.6, [1, 2.76, 5.4])); } },
  error_buzz: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 150, type: 'square', gain: 0.06, decay: 0.12 }); tone(am, out, t + 0.1, { freq: 130, type: 'square', gain: 0.06, decay: 0.12 }); } },
  reward_pick: { variants: 1, play(am, out, v, t) { [784, 988, 1319].forEach((f, i) => bell(am, out, t + i * 0.06, f, 0.12, 0.8)); } },
  // ---- Phase 03: targeting, deck lifecycle, salvage, inventory
  target_start: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 440, type: 'triangle', gain: 0.05, attack: 0.01, decay: 0.12, slideTo: 620 }); } },
  target_valid: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 880, type: 'sine', gain: 0.06, decay: 0.08 }); tone(am, out, t + 0.04, { freq: 1175, type: 'sine', gain: 0.04, decay: 0.08 }); } },
  target_invalid: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 196, type: 'triangle', gain: 0.06, decay: 0.1, slideTo: 165 }); } },
  target_cancel: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 1600, sweepTo: 700, q: 1, gain: 0.06, attack: 0.01, decay: 0.1 }); } },
  card_retain: { variants: 1, play(am, out, v, t) { bell(am, out, t, 660, 0.06, 0.5); tone(am, out, t + 0.05, { freq: 990, type: 'triangle', gain: 0.03, decay: 0.15 }); } },
  card_exhaust: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 900, sweepTo: 5200, q: 0.9, gain: 0.12, attack: 0.05, decay: 0.32 }); tone(am, out, t, { freq: 520, type: 'sine', gain: 0.04, decay: 0.35, slideTo: 1560 }); } },
  hit_mechanical: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 1320 : 1180, type: 'square', gain: 0.05, decay: 0.05 }); noiseBurst(am, out, t, { freq: 3200, q: 4, gain: 0.16, decay: 0.05 }); tone(am, out, t + 0.03, { freq: 210, gain: 0.18, decay: 0.08, slideTo: 120 }); } },
  part_damaged: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: v ? 1900 : 1500, q: 2.5, gain: 0.12, decay: 0.06 }); } },
  part_broken: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 2400, sweepTo: 400, q: 0.7, gain: 0.32, attack: 0.003, decay: 0.28 }); tone(am, out, t, { freq: 180, gain: 0.3, decay: 0.2, slideTo: 70 }); [1400, 1900].forEach((f, i) => tone(am, out, t + 0.05 + i * 0.05, { freq: f, type: 'triangle', gain: 0.05, decay: 0.12 })); } },
  part_removed: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 4; i++) noiseBurst(am, out, t + i * 0.05, { freq: 3000 - i * 400, q: 3, gain: 0.12, decay: 0.04 }); tone(am, out, t + 0.22, { freq: 330, type: 'triangle', gain: 0.1, decay: 0.3, slideTo: 495 }); bell(am, out, t + 0.3, 880, 0.08, 0.6); } },
  material_pickup: { variants: 2, play(am, out, v, t) { bell(am, out, t, v ? 1047 : 988, 0.08, 0.5); noiseBurst(am, out, t, { freq: 2200, q: 1.5, gain: 0.06, decay: 0.05 }); } },
  quality_reveal: { variants: 1, play(am, out, v, t) { [1047, 1319, 1568, 2093].forEach((f, i) => bell(am, out, t + i * 0.07, f, 0.09, 0.9)); } },
  inventory_full: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 220, type: 'square', gain: 0.05, decay: 0.15 }); tone(am, out, t + 0.14, { freq: 175, type: 'square', gain: 0.05, decay: 0.2 }); noiseBurst(am, out, t, { freq: 500, q: 1, gain: 0.1, decay: 0.12 }); } },
  inventory_discard: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 1200, sweepTo: 300, q: 0.8, gain: 0.14, attack: 0.01, decay: 0.25 }); } },
  // ---- Phase 04: roster attacks, elite/boss, rooms, completion
  atk_button_doll: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: v ? 6400 : 5600, sweepTo: 2600, q: 4, gain: 0.16, decay: 0.07 }); tone(am, out, t + 0.03, { freq: 1400, type: 'triangle', gain: 0.04, decay: 0.1, slideTo: 900 }); } },
  atk_block_caterpillar: { variants: 3, play(am, out, v, t) { for (let i = 0; i < 3; i++) { tone(am, out, t + i * 0.07, { freq: [520, 460, 600][v] - i * 40, type: 'square', gain: 0.05, decay: 0.05 }); noiseBurst(am, out, t + i * 0.07, { freq: 1100, q: 3, gain: 0.14, decay: 0.04 }); } } },
  atk_windup_duck: { variants: 2, play(am, out, v, t) { for (let i = 0; i < 5; i++) noiseBurst(am, out, t + i * 0.025, { freq: 3600, q: 8, gain: 0.08, decay: 0.015 }); tone(am, out, t + 0.14, { freq: v ? 420 : 380, type: 'sawtooth', gain: 0.07, attack: 0.01, decay: 0.16, slideTo: 300 }); } },
  atk_plush_bear: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 300, type: 'lowpass', q: 0.6, gain: 0.5, attack: 0.02, decay: 0.22 }); tone(am, out, t, { freq: v ? 72 : 64, gain: 0.35, decay: 0.25, slideTo: 40 }); } },
  atk_toybox_mimic: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: 160, type: 'square', gain: 0.08, decay: 0.08, slideTo: 90 }); noiseBurst(am, out, t + 0.02, { freq: 900, q: 1.4, gain: 0.32, attack: 0.002, decay: 0.09 }); noiseBurst(am, out, t + 0.12, { freq: 2400, q: 6, gain: 0.08, decay: 0.12 }); } },
  atk_toy_captain: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: v ? 5200 : 4600, sweepTo: 1600, q: 2.2, gain: 0.28, attack: 0.004, decay: 0.12 }); tone(am, out, t + 0.05, { freq: 1760, type: 'triangle', gain: 0.05, decay: 0.3 }); } },
  atk_grand_toy_keeper: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 58 : 52, type: 'sawtooth', gain: 0.18, attack: 0.01, decay: 0.45, slideTo: 34 }); noiseBurst(am, out, t, { freq: 420, q: 0.7, gain: 0.45, decay: 0.3 }); for (let i = 0; i < 3; i++) noiseBurst(am, out, t + 0.12 + i * 0.05, { freq: 2800 - i * 500, q: 5, gain: 0.08, decay: 0.04 }); } },
  atk_tin_recruit: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 4200, sweepTo: 2000, q: 3, gain: 0.14, decay: 0.06 }); } },
  atk_lost_tinling: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 2; i++) { tone(am, out, t + i * 0.08, { freq: 1180, type: 'square', gain: 0.04, decay: 0.04 }); noiseBurst(am, out, t + i * 0.08, { freq: 3000, q: 5, gain: 0.1, decay: 0.03 }); } } },
  atk_lost_plush: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 360, type: 'lowpass', q: 0.6, gain: 0.32, attack: 0.02, decay: 0.16 }); } },
  recruit_summon: { variants: 1, play(am, out, v, t) { [392, 523, 659].forEach((f, i) => tone(am, out, t + i * 0.09, { freq: f, type: 'square', gain: 0.045, attack: 0.01, decay: 0.12 })); } },
  bell_summon: { variants: 1, play(am, out, v, t) { bell(am, out, t, 311, 0.2, 2.2, [1, 2.76, 5.4, 8.9]); bell(am, out, t + 0.5, 311, 0.12, 1.8, [1, 2.76, 5.4]); } },
  captain_command: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 8; i++) noiseBurst(am, out, t + i * 0.045, { freq: 260 + i * 8, type: 'lowpass', q: 0.8, gain: 0.18 + i * 0.02, decay: 0.05 }); tone(am, out, t + 0.38, { freq: 98, gain: 0.3, decay: 0.3 }); } },
  collection_gain: { variants: 2, play(am, out, v, t) { bell(am, out, t, v ? 988 : 880, 0.07, 0.4); noiseBurst(am, out, t, { freq: 2600, q: 3, gain: 0.05, decay: 0.05 }); } },
  perfect_prepare: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 110, type: 'sawtooth', gain: 0.08, attack: 0.3, decay: 1.2, slideTo: 220 }); for (let i = 0; i < 6; i++) tone(am, out, t + i * 0.12, { freq: 660 + i * 110, type: 'triangle', gain: 0.03, decay: 0.1 }); } },
  perfect_execute: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 180, type: 'lowpass', q: 0.6, gain: 0.7, attack: 0.002, decay: 0.5 }); tone(am, out, t, { freq: 46, gain: 0.5, decay: 0.6, slideTo: 30 }); for (let i = 0; i < 5; i++) noiseBurst(am, out, t + 0.05 * i, { freq: 3400 - i * 400, q: 4, gain: 0.1, decay: 0.05 }); } },
  reassemble: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 6; i++) { tone(am, out, t + i * 0.06, { freq: 700 + (i % 3) * 140, type: 'square', gain: 0.03, decay: 0.04 }); noiseBurst(am, out, t + i * 0.06, { freq: 3200, q: 6, gain: 0.06, decay: 0.03 }); } } },
  support_absorb: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 330, type: 'triangle', gain: 0.07, decay: 0.3, slideTo: 495 }); noiseBurst(am, out, t, { freq: 1400, q: 1.2, gain: 0.12, attack: 0.03, decay: 0.2 }); } },
  boss_phase: { variants: 1, play(am, out, v, t) { [196, 185, 174, 147].forEach((f, i) => bell(am, out, t + i * 0.18, f, 0.16, 1.4, [1, 2.4, 4.1])); noiseBurst(am, out, t, { freq: 240, type: 'lowpass', q: 0.6, gain: 0.5, attack: 0.05, decay: 0.8 }); } },
  boss_defeat: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 10; i++) noiseBurst(am, out, t + i * 0.07, { freq: 2600 - i * 200, q: 3, gain: 0.12, decay: 0.08 }); [262, 330, 392, 523].forEach((f, i) => bell(am, out, t + 0.6 + i * 0.15, f, 0.14, 1.6)); } },
  keeper_entrance: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 41, gain: 0.4, attack: 0.2, decay: 1.6 }); bell(am, out, t + 0.4, 220, 0.12, 2.2, [1, 2.76, 5.4]); bell(am, out, t + 0.9, 165, 0.12, 2.4, [1, 2.76, 5.4]); } },
  guard_break: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 2400, sweepTo: 800, q: 2, gain: 0.16, decay: 0.12 }); tone(am, out, t, { freq: 620, type: 'triangle', gain: 0.05, decay: 0.15, slideTo: 300 }); } },
  gate_open: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 70, type: 'sawtooth', gain: 0.1, attack: 0.1, decay: 1.2, slideTo: 110 }); noiseBurst(am, out, t, { freq: 500, q: 0.6, gain: 0.16, attack: 0.2, decay: 0.9 }); bell(am, out, t + 0.8, 392, 0.1, 1.2); } },
  safe_rest: { variants: 1, play(am, out, v, t) { [523, 659, 784].forEach((f, i) => bell(am, out, t + i * 0.22, f, 0.07, 1.6)); tone(am, out, t, { freq: 262, type: 'sine', gain: 0.06, attack: 0.4, decay: 1.4 }); } },
  event_drawer: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 700, q: 1, gain: 0.2, attack: 0.05, decay: 0.3, sweepTo: 1200 }); tone(am, out, t + 0.3, { freq: 160, type: 'square', gain: 0.05, decay: 0.1 }); } },
  event_nest: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 400, type: 'lowpass', q: 0.5, gain: 0.18, attack: 0.2, decay: 0.8 }); bell(am, out, t + 0.2, 784, 0.04, 1.2); } },
  event_music_box: { variants: 1, play(am, out, v, t) { [76, 79, 83, 81, 79].forEach((m, i) => bell(am, out, t + i * 0.24, 440 * Math.pow(2, (m - 69) / 12) * 0.97, 0.06, 1.0, [1, 2.0, 3.01])); } },
  event_sewing_kit: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 4; i++) noiseBurst(am, out, t + i * 0.09, { freq: 5800, sweepTo: 3000, q: 4, gain: 0.07, decay: 0.05 }); } },
  event_whisper: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 3; i++) noiseBurst(am, out, t + i * 0.35, { freq: 1800 + i * 300, q: 6, gain: 0.05, attack: 0.15, decay: 0.3 }); } },
  event_pattern: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 3000, sweepTo: 1500, q: 1.2, gain: 0.1, attack: 0.04, decay: 0.3 }); bell(am, out, t + 0.25, 1047, 0.05, 0.8); } },
  // ---- Phase 05 Workshop families (original procedural synthesis; replaceable per id)
  workshop_open: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 260, q: 0.8, gain: 0.3, decay: 0.18 }); tone(am, out, t, { freq: 98, gain: 0.3, decay: 0.2, slideTo: 70 }); bell(am, out, t + 0.12, v ? 659 : 587, 0.07, 0.8); tone(am, out, t + 0.22, { freq: 1480, type: 'triangle', gain: 0.03, decay: 0.1 }); } },
  craft_complete: { variants: 2, play(am, out, v, t) { for (let i = 0; i < 3; i++) { noiseBurst(am, out, t + i * 0.09, { freq: 1800 + i * 300, q: 3, gain: 0.12, decay: 0.05 }); tone(am, out, t + i * 0.09, { freq: 160, gain: 0.2, decay: 0.06, slideTo: 90 }); } [784, 988, 1175].forEach((f, i) => bell(am, out, t + 0.3 + i * 0.08, v ? f * 1.06 : f, 0.08, 0.9)); } },
  module_craft: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 1240, type: 'square', gain: 0.04, decay: 0.05 }); tone(am, out, t + 0.07, { freq: 1480, type: 'square', gain: 0.04, decay: 0.05 }); bell(am, out, t + 0.16, 1319, 0.07, 0.6); } },
  upgrade_complete: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 392 : 349, type: 'triangle', gain: 0.12, attack: 0.02, decay: 0.3, slideTo: v ? 784 : 698 }); noiseBurst(am, out, t + 0.05, { freq: 2600, sweepTo: 6000, q: 2, gain: 0.08, attack: 0.05, decay: 0.2 }); bell(am, out, t + 0.3, v ? 1568 : 1397, 0.1, 1.1); } },
  module_install: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 900 : 760, type: 'square', gain: 0.05, decay: 0.03 }); noiseBurst(am, out, t + 0.02, { freq: 2800, q: 5, gain: 0.14, decay: 0.03 }); tone(am, out, t + 0.06, { freq: 220, gain: 0.22, decay: 0.07, slideTo: 140 }); } },
  dismantle_product: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 5; i++) noiseBurst(am, out, t + i * 0.06, { freq: 2600 - i * 300, q: 2.5, gain: 0.1, decay: 0.05 }); tone(am, out, t + 0.3, { freq: 200, gain: 0.2, decay: 0.15, slideTo: 110 }); } },
  repair: { variants: 2, play(am, out, v, t) { for (let i = 0; i < 4; i++) { tone(am, out, t + i * 0.12, { freq: (v ? 1100 : 980) - i * 40, type: 'triangle', gain: 0.05, decay: 0.08 }); noiseBurst(am, out, t + i * 0.12, { freq: 1500, q: 3, gain: 0.08, decay: 0.04 }); } } },
  convert: { variants: 2, play(am, out, v, t) { [0, 1, 2].forEach((i) => noiseBurst(am, out, t + i * 0.05, { freq: 900 + i * 400, q: 2, gain: 0.08, decay: 0.05 })); bell(am, out, t + 0.2, v ? 1175 : 1047, 0.09, 0.7); } },
  inventory_expand: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 400, sweepTo: 1400, q: 0.8, gain: 0.2, attack: 0.08, decay: 0.25 }); bell(am, out, t + 0.3, 784, 0.08, 0.8); bell(am, out, t + 0.4, 1047, 0.07, 0.8); } },
  equip: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: v ? 700 : 560, q: 1.2, gain: 0.2, decay: 0.08 }); tone(am, out, t + 0.04, { freq: v ? 660 : 587, type: 'triangle', gain: 0.06, decay: 0.12 }); } },
  blueprint_found: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 3400, sweepTo: 1200, q: 0.8, gain: 0.1, attack: 0.04, decay: 0.35 }); [659, 880, 1319].forEach((f, i) => bell(am, out, t + 0.15 + i * 0.1, f, 0.08, 1.0)); } },
  recipe_tracked: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 880, type: 'triangle', gain: 0.06, decay: 0.08 }); tone(am, out, t + 0.08, { freq: 1175, type: 'triangle', gain: 0.06, decay: 0.12 }); } },
  recipe_complete: { variants: 1, play(am, out, v, t) { [784, 988, 1175, 1568].forEach((f, i) => bell(am, out, t + i * 0.09, f, 0.08, 1.0)); } },
  valuable_part: { variants: 1, play(am, out, v, t) { bell(am, out, t, 1568, 0.08, 0.7); tone(am, out, t + 0.06, { freq: 2093, type: 'triangle', gain: 0.03, decay: 0.15 }); } },
  workshop_tools: { variants: 2, play(am, out, v, t) { for (let i = 0; i < 3; i++) { tone(am, out, t + i * 0.16, { freq: (v ? 880 : 740) + i * 60, type: 'triangle', gain: 0.04, decay: 0.12 }); noiseBurst(am, out, t + i * 0.16, { freq: 2200, q: 4, gain: 0.06, decay: 0.04 }); } } },
  biome_complete: { variants: 1, play(am, out, v, t) { [523, 659, 784, 1047, 1319].forEach((f, i) => bell(am, out, t + i * 0.16, f, 0.16, 2.0)); tone(am, out, t + 0.8, { freq: 262, type: 'triangle', gain: 0.12, attack: 0.1, decay: 2.2 }); } },
  cache_open: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 140, type: 'sawtooth', gain: 0.06, attack: 0.05, decay: 0.4, slideTo: 210 }); noiseBurst(am, out, t, { freq: 800, q: 0.6, gain: 0.1, attack: 0.08, decay: 0.3 }); bell(am, out, t + 0.35, 784, 0.1, 0.8); } },
  // ---- Phase 07 Assembly Floor families (original procedural synthesis; replaceable per id)
  step_metal: { variants: 4, play(am, out, v, t) {
    const f = [1250, 1420, 1100, 1560][v];
    noiseBurst(am, out, t, { freq: 420 + v * 40, q: 1.2, gain: 0.42, decay: 0.08 });
    tone(am, out, t, { freq: 78 + v * 4, gain: 0.38, decay: 0.07, slideTo: 52 });
    tone(am, out, t + 0.01, { freq: f, type: 'triangle', gain: 0.018, decay: 0.12 }); // faint plate ring
  } },
  press_thump: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 44 : 40, gain: 0.5, attack: 0.01, decay: 0.5, slideTo: 28 }); noiseBurst(am, out, t, { freq: 260, type: 'lowpass', q: 0.6, gain: 0.45, decay: 0.32 }); noiseBurst(am, out, t + 0.42, { freq: 3200, sweepTo: 1200, q: 1, gain: 0.05, attack: 0.08, decay: 0.5 }); } },
  atk_af_mech_enemy: { variants: 3, play(am, out, v, t) { tone(am, out, t, { freq: [190, 230, 170][v], type: 'square', gain: 0.06, decay: 0.07, slideTo: 110 }); noiseBurst(am, out, t + 0.02, { freq: [1300, 1700, 1100][v], q: 2, gain: 0.26, attack: 0.002, decay: 0.08 }); for (let i = 0; i < 2; i++) noiseBurst(am, out, t + 0.09 + i * 0.04, { freq: 4200, q: 7, gain: 0.06, decay: 0.02 }); } },
  atk_af_drone: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 740 : 660, type: 'sawtooth', gain: 0.03, attack: 0.01, decay: 0.16, slideTo: v ? 980 : 880 }); noiseBurst(am, out, t + 0.06, { freq: 2600, q: 4, gain: 0.1, decay: 0.05 }); } },
  atk_assembly_foreman: { variants: 2, play(am, out, v, t) { tone(am, out, t, { freq: v ? 50 : 46, type: 'sawtooth', gain: 0.16, attack: 0.01, decay: 0.4, slideTo: 30 }); noiseBurst(am, out, t, { freq: 380, q: 0.7, gain: 0.5, decay: 0.28 }); noiseBurst(am, out, t + 0.3, { freq: 2400, sweepTo: 900, q: 1, gain: 0.08, attack: 0.04, decay: 0.4 }); } },
  foreman_entrance: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 3; i++) SFX_BANK.press_thump.play(am, out, i % 2, t + i * 0.55); tone(am, out, t + 1.6, { freq: 233, type: 'sawtooth', gain: 0.05, attack: 0.3, decay: 1.4 }); tone(am, out, t + 1.6, { freq: 311, type: 'sawtooth', gain: 0.04, attack: 0.3, decay: 1.4 }); } },
  queue_enqueue: { variants: 1, play(am, out, v, t) { for (let i = 0; i < 3; i++) { tone(am, out, t + i * 0.07, { freq: 880 - i * 60, type: 'square', gain: 0.035, decay: 0.04 }); noiseBurst(am, out, t + i * 0.07, { freq: 3000, q: 6, gain: 0.07, decay: 0.03 }); } tone(am, out, t + 0.25, { freq: 120, gain: 0.2, decay: 0.12, slideTo: 80 }); } },
  queue_resolve: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 1047, type: 'square', gain: 0.04, decay: 0.06 }); tone(am, out, t + 0.08, { freq: 1047, type: 'square', gain: 0.04, decay: 0.06 }); noiseBurst(am, out, t + 0.16, { freq: 600, q: 0.8, gain: 0.3, decay: 0.16 }); } },
  queue_cancel: { variants: 1, play(am, out, v, t) { noiseBurst(am, out, t, { freq: 1400, sweepTo: 220, q: 1.4, gain: 0.24, attack: 0.01, decay: 0.3 }); tone(am, out, t, { freq: 330, type: 'triangle', gain: 0.06, decay: 0.3, slideTo: 140 }); } },
  steam_hiss: { variants: 2, play(am, out, v, t) { noiseBurst(am, out, t, { freq: v ? 5200 : 4600, type: 'highpass', q: 0.5, gain: 0.12, attack: 0.05, decay: 0.6 }); } },
  biome_transition: { variants: 1, play(am, out, v, t) { tone(am, out, t, { freq: 62, type: 'sawtooth', gain: 0.08, attack: 0.3, decay: 1.6, slideTo: 98 }); noiseBurst(am, out, t, { freq: 400, q: 0.6, gain: 0.14, attack: 0.4, decay: 1.2 }); [392, 494, 587, 784].forEach((f, i) => bell(am, out, t + 0.9 + i * 0.14, f, 0.08, 1.4)); } },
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

function composeCombat() {
  // E minor, driving 8ths: low ostinato + music-box stabs; distinct from exploration/menu.
  const bars = 8;
  const notes = new Array(bars * 8).fill(null);
  const bass = [40, 40, 47, 40, 43, 40, 47, 45];
  const prog = [[64, 67, 71], [60, 64, 67], [62, 66, 69], [59, 63, 66]];
  for (let b = 0; b < bars; b++) {
    for (let i = 0; i < 8; i++) notes[b * 8 + i] = [[bass[i] + (b % 4 === 3 ? -2 : 0), i % 2 ? 0.45 : 0.75, 0.5]];
    const ch = prog[b % 4];
    notes[b * 8 + 2].push(...ch.map((n) => [n + 12, 0.5, 0.6]));
    notes[b * 8 + 5].push([ch[2] + 12, 0.6, 0.5]);
    if (b % 2) notes[b * 8 + 7].push([ch[1] + 24, 0.45, 0.4]);
  }
  return notes;
}
function combatVoice(am, out, t, f, vel, len) {
  if (f < 120) { tone(am, out, t, { freq: f, type: 'sawtooth', gain: 0.045 * vel, attack: 0.005, decay: Math.max(0.12, len * 0.6) }); tone(am, out, t, { freq: f / 2, type: 'sine', gain: 0.1 * vel, attack: 0.005, decay: 0.2 }); }
  else bell(am, out, t, f, 0.1 * vel, Math.max(0.4, len), [1, 2.0, 3.01]);
}

function composeBoss() {
  // D minor, heavy 3/4-feel ostinato with a tolling bell motif (the Keeper's collar).
  const bars = 8;
  const notes = new Array(bars * 8).fill(null);
  const bass = [38, 38, 45, 38, 41, 38, 45, 44];
  const prog = [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]];
  for (let b = 0; b < bars; b++) {
    for (let i = 0; i < 8; i++) notes[b * 8 + i] = [[bass[(i + b) % 8] - (b >= 4 ? 2 : 0), i % 3 === 0 ? 0.9 : 0.4, 0.45]];
    const ch = prog[b % 4];
    notes[b * 8].push([ch[0] + 12, 0.7, 2]);
    notes[b * 8 + 3].push(...ch.map((n) => [n + 12, 0.45, 0.8]));
    notes[b * 8 + 6].push([ch[2] + 24, 0.5, 0.6]);
  }
  return notes;
}
function composeElite() {
  // tension layer over a marching snare-like ostinato (drum = Command Drum)
  const bars = 8;
  const notes = new Array(bars * 8).fill(null);
  const bass = [43, 43, 50, 43, 46, 43, 50, 48];
  for (let b = 0; b < bars; b++) {
    for (let i = 0; i < 8; i++) notes[b * 8 + i] = [[bass[i], i % 2 ? 0.5 : 0.8, 0.4]];
    if (b % 2 === 0) notes[b * 8 + 4].push([67 + (b % 4), 0.6, 1.2]);
    if (b % 2 === 1) notes[b * 8 + 2].push([70, 0.5, 0.8], [74, 0.4, 0.8]);
  }
  return notes;
}
function composeAssembly(kind) {
  // Assembly Floor: same toy-music language, rebuilt on a mechanical pulse (clock ticks, plate stabs, G dorian).
  const bars = kind === 'explore' ? 16 : 8;
  const notes = new Array(bars * 8).fill(null);
  const bassBy = { explore: [43, 0, 0, 43, 0, 50, 0, 0], combat: [43, 43, 50, 43, 46, 43, 50, 48], boss: [31, 31, 38, 31, 34, 31, 38, 37] };
  const prog = [[67, 70, 74], [65, 69, 72], [63, 67, 70], [62, 65, 69]];
  const bass = bassBy[kind];
  for (let b = 0; b < bars; b++) {
    for (let i = 0; i < 8; i++) if (bass[i]) notes[b * 8 + i] = [[bass[i] - (kind === 'boss' && b >= 4 ? 1 : 0), i % 2 ? 0.45 : 0.8, kind === 'explore' ? 1.5 : 0.45]];
    const ch = prog[(b >> (kind === 'explore' ? 1 : 0)) % 4];
    const at = (s, n) => { notes[b * 8 + s] = [...(notes[b * 8 + s] || []), ...n]; };
    if (kind === 'explore') { at(2, [[ch[0] + 12, 0.6, 1]]); if (b % 2) at(5, [[ch[2] + 12, 0.5, 1]]); if (b % 4 === 1) at(7, [[ch[1] + 24, 0.35, 2]]); }
    else if (kind === 'combat') { at(2, ch.map((n) => [n + 12, 0.5, 0.5])); at(6, [[ch[2] + 12, 0.55, 0.4]]); if (b % 2) at(7, [[ch[0] + 24, 0.4, 0.3]]); }
    else { at(0, [[ch[0] + 12, 0.7, 2]]); at(3, ch.map((n) => [n, 0.45, 0.8])); at(6, [[ch[2] + 12, 0.5, 0.5]]); if (b % 2) at(7, [[ch[1] + 24, 0.45, 0.4]]); }
  }
  return notes;
}
function tickVoice(base) {
  return (am, out, t, f, vel, len) => {
    base(am, out, t, f, vel, len);
    if (f < 120) noiseBurst(am, out, t, { freq: 3800, q: 6, gain: 0.025 * vel, decay: 0.02 }); // escapement tick on the pulse
  };
}
export const MUSIC_BANK = {
  mus_assembly_explore: { start: (am, out) => sequencer(am, out, { bpm: 76, bars: 16, notes: composeAssembly('explore'), voice: tickVoice(musicBoxVoice), pad: dronePad(43) }) },
  mus_assembly_combat: { start: (am, out) => sequencer(am, out, { bpm: 126, bars: 8, notes: composeAssembly('combat'), voice: tickVoice(combatVoice), pad: dronePad(31) }) },
  mus_assembly_boss: { start: (am, out) => sequencer(am, out, { bpm: 98, bars: 8, notes: composeAssembly('boss'), voice: tickVoice(combatVoice), pad: dronePad(19) }) },
  mus_storage_boss: { start: (am, out) => sequencer(am, out, { bpm: 104, bars: 8, notes: composeBoss(), voice: combatVoice, pad: dronePad(26) }) },
  mus_storage_elite: { start: (am, out) => sequencer(am, out, { bpm: 120, bars: 8, notes: composeElite(), voice: combatVoice, pad: dronePad(31) }) },
  mus_storage_combat: { start: (am, out) => sequencer(am, out, { bpm: 132, bars: 8, notes: composeCombat(), voice: combatVoice, pad: dronePad(28) }) },
  mus_storage_explore: { start: (am, out) => sequencer(am, out, { bpm: 68, bars: 16, notes: composeExploration(), voice: musicBoxVoice, pad: dronePad(45) }) },
  mus_menu: { start: (am, out) => sequencer(am, out, { bpm: 58, bars: 8, notes: composeMenu(), voice: pianoVoice, pad: dronePad(38) }) },
};

export const AMBIENCE_BANK = {
  amb_assembly_floor: {
    start(am, out) {
      const c = am.ctx;
      const src = c.createBufferSource(); src.buffer = am.brown; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
      const g = c.createGain(); g.gain.value = 0.3;
      src.connect(f).connect(g).connect(out); src.start();
      const rng = new Rng('amb_assembly');
      let stopped = false;
      // Distant line machinery: a slow two-beat clank, occasional steam and conveyor rattle.
      let next = c.currentTime + 1, beat = 0;
      const id = setInterval(() => {
        if (stopped) return;
        while (next < c.currentTime + 0.5) {
          noiseBurst(am, out, next, { freq: beat % 2 ? 520 : 380, q: 1.5, gain: 0.03, decay: 0.06 });
          if (rng.chance(0.06)) SFX_BANK.steam_hiss.play(am, out, rng.int(0, 1), next + 0.2);
          if (rng.chance(0.05)) for (let i = 0; i < 4; i++) noiseBurst(am, out, next + 0.3 + i * 0.06, { freq: 1800, q: 4, gain: 0.02, decay: 0.03 });
          next += 0.9; beat++;
        }
      }, 200);
      return { stop() { stopped = true; clearInterval(id); try { src.stop(); } catch { /* */ } } };
    },
  },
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
