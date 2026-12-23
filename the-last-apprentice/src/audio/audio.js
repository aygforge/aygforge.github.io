// All sound is synthesised at run time. Three buses (effects, music, ambience), at most 16 effect voices, nothing plays before a user gesture.
let C = null, bus = {}, noiseB = null, voices = 0, vol = { sfx: 0.7, music: 0.45, amb: 0.5 }, last = {}, song = null, ambNow = null, timer = 0;
export const audioState = () => ({ on: !!C && C.state === 'running', voices, song: song && song.id, amb: ambNow && ambNow.id });
export function unlockAudio() {
  if (C) { if (C.state === 'suspended' && !document.hidden) C.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { C = new AC(); } catch (e) { return; }
  const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(C.destination);
  for (const k of ['sfx', 'music', 'amb']) { const g = C.createGain(); g.gain.value = 0; g.connect(comp); bus[k] = g; }
  // a short synthetic room gives plucks and bells some air
  const len = C.sampleRate * 1.6, ir = C.createBuffer(2, len, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 7 + c; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741824 - 1) * Math.pow(1 - i / len, 3.2); } }
  const cv = C.createConvolver(), cg = C.createGain(); cv.buffer = ir; cg.gain.value = 0.32; cv.connect(cg); cg.connect(bus.music); bus.room = cv;
  noiseB = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); { const d = noiseB.getChannelData(0); let s = 91; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741824 - 1; } }
  setVolumes(); if (want.song) playMusic(want.song); if (want.amb) playAmbience(want.amb);
}
const want = { song: null, amb: null };
export function setVolumes(o) { if (o) vol = { sfx: o.sfx / 100, music: o.music / 100, amb: o.amb / 100 }; if (!C) return; for (const k of ['sfx', 'music', 'amb']) bus[k].gain.setTargetAtTime(vol[k] * vol[k] * (k === 'sfx' ? 0.9 : k === 'music' ? 0.75 : 0.6), C.currentTime, 0.05); }
export function audioVisible(v) { if (!C) return; if (v) C.resume(); else C.suspend(); }
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function env(g, t, a, p, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, p), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function osc(type, f0, f1, t, a, d, p, out, det) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d); if (det) o.detune.value = det; env(g, t, a, p, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05); return o; }
function nz(f0, f1, q, type, t, a, d, p, out) { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = noiseB; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + a + d); env(g, t, a, p, d); s.connect(f); f.connect(g); g.connect(out); s.start(t, (t * 7) % 1.5); s.stop(t + a + d + 0.05); return s; }
// ---------- effects
const X = {
  swing: (t, o) => nz(900, 2600, 1.2, 'bandpass', t, 0.03, 0.11, 0.22, o), hit: (t, o) => { nz(1500, 300, 0.8, 'bandpass', t, 0.004, 0.09, 0.5, o); osc('triangle', 170, 70, t, 0.004, 0.1, 0.4, o); }, crit: (t, o) => { nz(2600, 400, 0.8, 'bandpass', t, 0.003, 0.14, 0.55, o); osc('triangle', 240, 60, t, 0.003, 0.16, 0.5, o); osc('square', 1320, 1980, t + 0.02, 0.004, 0.1, 0.06, o); },
  hurt: (t, o) => { nz(700, 180, 0.9, 'bandpass', t, 0.004, 0.12, 0.42, o); osc('sine', 130, 60, t, 0.004, 0.14, 0.4, o); }, block: (t, o) => { osc('square', 740, 700, t, 0.002, 0.1, 0.09, o); osc('triangle', 1480, 1400, t, 0.002, 0.18, 0.12, o); nz(3200, 1800, 2, 'bandpass', t, 0.002, 0.05, 0.3, o); },
  arrow: (t, o) => { osc('triangle', 520, 180, t, 0.003, 0.08, 0.22, o); nz(3400, 1400, 1.5, 'bandpass', t + 0.01, 0.01, 0.12, 0.2, o); }, arcane: (t, o) => { osc('sine', 520, 1180, t, 0.02, 0.16, 0.2, o); osc('triangle', 780, 1560, t + 0.02, 0.02, 0.14, 0.08, o); }, fire: (t, o) => { nz(500, 1600, 0.7, 'lowpass', t, 0.04, 0.32, 0.5, o); osc('sine', 110, 60, t, 0.02, 0.26, 0.3, o); },
  frost: (t, o) => { for (let i = 0; i < 4; i++) osc('sine', 2100 + i * 430, 1900 + i * 390, t + i * 0.03, 0.003, 0.2, 0.07, o); nz(5200, 2600, 3, 'bandpass', t, 0.004, 0.14, 0.16, o); }, shock: (t, o) => { for (let i = 0; i < 4; i++) nz(4200, 900, 3, 'bandpass', t + i * 0.035, 0.002, 0.04, 0.4, o); osc('sawtooth', 210, 70, t, 0.003, 0.2, 0.14, o); }, venom: (t, o) => { for (let i = 0; i < 3; i++) osc('sine', 260 + i * 70, 420 + i * 90, t + i * 0.06, 0.01, 0.08, 0.16, o); nz(900, 400, 2, 'bandpass', t, 0.02, 0.2, 0.18, o); },
  heal: (t, o) => { [72, 76, 79, 84].forEach((n, i) => osc('sine', hz(n), 0, t + i * 0.06, 0.01, 0.3, 0.12, o)); }, ward: (t, o) => { osc('sine', 392, 587, t, 0.03, 0.4, 0.14, o); osc('triangle', 784, 1175, t, 0.03, 0.3, 0.05, o); }, wardbreak: (t, o) => { nz(4800, 1200, 1.4, 'bandpass', t, 0.002, 0.2, 0.35, o); [90, 86, 81].forEach((n, i) => osc('sine', hz(n), 0, t + i * 0.03, 0.003, 0.15, 0.09, o)); },
  potion: (t, o) => { for (let i = 0; i < 3; i++) osc('sine', 340 - i * 50, 520 - i * 50, t + i * 0.07, 0.01, 0.06, 0.22, o); }, coin: (t, o) => { osc('square', 1318, 0, t, 0.002, 0.05, 0.05, o); osc('square', 1760, 0, t + 0.05, 0.002, 0.13, 0.05, o); }, kill: (t, o) => { osc('triangle', 220, 55, t, 0.005, 0.26, 0.35, o); nz(800, 120, 0.7, 'lowpass', t, 0.005, 0.24, 0.35, o); },
  loot: (t, o, q) => { const b = [64, 67, 71, 74, 76][q || 0]; [0, 4, 7, 12].slice(0, 2 + (q || 0)).forEach((n, i) => osc('triangle', hz(b + n), 0, t + i * 0.07, 0.005, 0.26, 0.17, o)); }, level: (t, o) => { [60, 64, 67, 72, 76].forEach((n, i) => { osc('triangle', hz(n), 0, t + i * 0.08, 0.008, 0.34, 0.18, o); osc('sine', hz(n + 12), 0, t + i * 0.08, 0.008, 0.4, 0.07, o); }); }, page: (t, o) => { nz(2200, 5200, 0.8, 'bandpass', t, 0.05, 0.22, 0.28, o); [57, 64, 69, 72, 76, 81].forEach((n, i) => osc('sine', hz(n), 0, t + 0.12 + i * 0.1, 0.02, 0.8, 0.12, o)); },
  boss: (t, o) => { osc('sawtooth', 65, 49, t, 0.08, 1.2, 0.2, o); osc('sawtooth', 98, 73, t, 0.08, 1.2, 0.12, o, 7); nz(180, 60, 0.7, 'lowpass', t, 0.02, 0.9, 0.7, o); }, phase: (t, o) => { osc('sawtooth', 110, 233, t, 0.05, 0.5, 0.16, o); nz(300, 3000, 0.8, 'bandpass', t, 0.1, 0.4, 0.4, o); }, victory: (t, o) => { [[0, 60], [0.12, 64], [0.24, 67], [0.4, 72], [0.4, 76], [0.62, 79], [0.62, 72]].forEach(([d, n]) => osc('triangle', hz(n), 0, t + d, 0.01, 0.5, 0.18, o)); }, defeat: (t, o) => { [57, 53, 50, 45].forEach((n, i) => osc('triangle', hz(n), 0, t + i * 0.18, 0.02, 0.5, 0.18, o)); },
  ui: (t, o) => { osc('triangle', 620, 760, t, 0.002, 0.04, 0.13, o); }, tab: (t, o) => { nz(1800, 3200, 1, 'bandpass', t, 0.01, 0.07, 0.16, o); }, equip: (t, o) => { nz(2600, 1200, 2, 'bandpass', t, 0.003, 0.06, 0.3, o); osc('triangle', 320, 480, t + 0.03, 0.003, 0.09, 0.2, o); }, upgrade: (t, o) => { for (const d of [0, 0.13]) { osc('triangle', 980, 920, t + d, 0.002, 0.16, 0.16, o); nz(3000, 1500, 2, 'bandpass', t + d, 0.002, 0.05, 0.35, o); } osc('sine', 1568, 0, t + 0.28, 0.004, 0.4, 0.12, o); }, unlock: (t, o) => { [67, 71, 74, 79].forEach((n, i) => osc('sine', hz(n), 0, t + i * 0.055, 0.006, 0.36, 0.13, o)); },
  no: (t, o) => { osc('square', 180, 140, t, 0.004, 0.1, 0.07, o); }, ach: (t, o) => { [72, 79, 76, 84].forEach((n, i) => osc('triangle', hz(n), 0, t + i * 0.09, 0.006, 0.5, 0.15, o)); }, thunder: (t, o) => { nz(260, 50, 0.6, 'lowpass', t + 0.25, 0.06, 1.8, 0.6, o); }, telegraph: (t, o) => { osc('triangle', 440, 660, t, 0.02, 0.16, 0.12, o); osc('triangle', 440, 660, t + 0.16, 0.02, 0.16, 0.1, o); },
};
export const SFX_NAMES = Object.keys(X);
const LONG = { boss: 1, level: 1, page: 1, victory: 1, defeat: 1 };
export function sfx(n, a) {
  if (!C || C.state !== 'running' || vol.sfx <= 0 || !X[n]) return false; const t = C.currentTime; if (t - (last[n] || -9) < (LONG[n] ? 0.3 : 0.055) || (voices >= 16)) return false;
  last[n] = t; voices += 1; const g = C.createGain(); g.connect(bus.sfx); X[n](t + 0.002, g, a); setTimeout(() => { voices = Math.max(0, voices - 1); g.disconnect(); }, LONG[n] ? 1600 : 700); return true;
}
// ---------- music: mode, chord walk, a hand-written 32 step melody and an accompaniment figure per place
const MODES = { ion: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10], aeo: [0, 2, 3, 5, 7, 8, 10], har: [0, 2, 3, 5, 7, 8, 11] };
const m = (s) => s.split(' ').map(x => (x === '.' ? null : +x));
export const SONGS = {
  title: { bpm: 72, root: 57, mode: 'aeo', ch: [0, 5, 2, 6], arp: [0, 2, 4, 7, 4, 2, 4, 2], lead: 'bell', mel: m('4 . . . 7 . 6 . 4 . . . . . 2 . 4 . . . 9 . 7 . 6 . . . 4 . . .') },
  hub: { bpm: 78, root: 60, mode: 'ion', ch: [0, 5, 3, 4], arp: [0, 4, 2, 4, 7, 4, 2, 4], lead: 'pluck', mel: m('2 . 4 . 7 . 6 4 5 . 4 . 2 . . . 3 . 5 . 7 . 9 7 6 . 4 . 4 . . .') },
  r1: { bpm: 92, root: 62, mode: 'mix', ch: [0, 6, 3, 0], arp: [0, 4, 7, 4, 2, 4, 7, 4], lead: 'pluck', mel: m('4 . 5 7 . 5 4 . 2 . 3 4 . . 1 . 3 . 4 5 . 4 3 . 2 . 1 0 . . . .') },
  r2: { bpm: 84, root: 52, mode: 'phr', ch: [0, 1, 5, 0], arp: [0, 0, 4, 0, 1, 0, 4, 2], lead: 'reed', mel: m('4 . . 5 4 . 3 . 1 . . . 0 . 1 . 5 . . 4 5 . 7 . 4 . . . . . . .'), perc: 1 },
  r3: { bpm: 70, root: 55, mode: 'dor', ch: [0, 3, 6, 0], arp: [0, 2, 7, 4, 2, 7, 4, 2], lead: 'glass', mel: m('7 . . . 6 . 4 . . . 5 . 3 . . . 2 . . . 4 . 3 . 1 . . . 0 . . .') },
  r4: { bpm: 66, root: 64, mode: 'aeo', ch: [0, 2, 5, 4], arp: [0, 4, 7, 9, 7, 4, 2, 4], lead: 'bell', mel: m('. . 7 . 9 . 11 . 9 . . . 7 . . . . . 6 . 7 . 9 . 6 . . . 4 . . .') },
  r5: { bpm: 104, root: 57, mode: 'dor', ch: [0, 6, 3, 4], arp: [0, 7, 4, 7, 2, 7, 4, 7], lead: 'saw', mel: m('0 . 4 . 5 4 2 . 3 . 5 . 6 . 7 . 9 . 7 6 7 . 4 . 5 . 4 . 2 . . .'), perc: 1 },
  r6: { bpm: 60, root: 50, mode: 'har', ch: [0, 5, 3, 4], arp: [0, 4, 7, 4, 9, 7, 4, 2], lead: 'organ', mel: m('4 . . . 5 . . . 6 . . . 7 . . . 5 . . . 3 . . . 4 . . . . . . .') },
  r7: { bpm: 88, root: 61, mode: 'lyd', ch: [0, 1, 4, 1], arp: [0, 4, 9, 6, 11, 6, 9, 4], lead: 'glass', mel: m('9 . 7 . 6 . . 7 4 . . . 3 . 4 . 6 . 7 . 11 . . 9 8 . 6 . 7 . . .') },
  r8: { bpm: 76, root: 53, mode: 'har', ch: [0, 5, 1, 4], arp: [0, 2, 4, 7, 9, 7, 4, 2], lead: 'reed', mel: m('0 . 2 . 4 . 6 7 . . 5 . 4 . . . 9 . 7 . 5 . 3 . 4 . . 2 0 . . .') },
  boss: { bpm: 126, root: 50, mode: 'har', ch: [0, 0, 5, 4], arp: [0, 0, 7, 0, 4, 0, 7, 6], lead: 'saw', mel: m('7 . 7 6 7 . 9 . 7 . 5 . 4 . 3 . 5 . 5 4 5 . 7 . 6 . 4 . 6 . . .'), perc: 2 },
  final: { bpm: 132, root: 48, mode: 'har', ch: [0, 5, 3, 4, 0, 1, 4, 4], arp: [0, 4, 7, 4, 9, 7, 4, 7], lead: 'organ', mel: m('7 . . 9 . . 11 . 9 . 7 . 6 . 7 . 5 . . 7 . . 9 . 8 . 6 . 4 . 6 .'), perc: 2 },
  end: { bpm: 68, root: 60, mode: 'ion', ch: [0, 4, 5, 3], arp: [0, 2, 4, 7, 9, 7, 4, 2], lead: 'bell', mel: m('4 . . 2 4 . 7 . 9 . . . 7 . . . 5 . . 4 5 . 7 . 4 . . . 2 . . .') },
};
const INST = {
  pluck: (f, t, p, o) => { osc('triangle', f, 0, t, 0.004, 0.42, p, o); osc('sine', f * 2, 0, t, 0.004, 0.16, p * 0.4, o); }, bell: (f, t, p, o) => { osc('sine', f, 0, t, 0.004, 1.3, p, o); osc('sine', f * 2.76, 0, t, 0.003, 0.5, p * 0.22, o); }, glass: (f, t, p, o) => { osc('sine', f * 2, 0, t, 0.02, 0.9, p * 0.7, o); osc('sine', f * 2.01, 0, t, 0.02, 0.9, p * 0.4, o); }, reed: (f, t, p, o) => { osc('sawtooth', f, 0, t, 0.05, 0.5, p * 0.25, o); osc('triangle', f, 0, t, 0.04, 0.5, p * 0.7, o, 5); }, saw: (f, t, p, o) => { osc('sawtooth', f, 0, t, 0.008, 0.26, p * 0.28, o, -6); osc('sawtooth', f, 0, t, 0.008, 0.26, p * 0.28, o, 6); }, organ: (f, t, p, o) => { osc('sine', f, 0, t, 0.06, 0.9, p * 0.7, o); osc('sine', f * 2, 0, t, 0.06, 0.8, p * 0.35, o); osc('sine', f * 3, 0, t, 0.06, 0.6, p * 0.15, o); },
};
const deg = (S, d) => { const M = MODES[S.mode], n = M.length; return S.root + M[((d % n) + n) % n] + 12 * Math.floor(d / n); };
function step(s, t) {
  const S = s.S, i = s.i++, bar = Math.floor(i / 8), ch = S.ch[bar % S.ch.length], q = i % 8, out = s.g, sec = 60 / S.bpm / 2, verse = Math.floor(i / 32) % 4;
  if (q === 0) { osc('triangle', hz(deg(S, ch) - 24), 0, t, 0.02, sec * 6, 0.2, out); for (const d of [0, 2, 4]) { const f = hz(deg(S, ch + d) - 12); osc('sine', f, 0, t, sec * 1.5, sec * 7, 0.035, out, d * 2 - 4); } } if (q === 4 && S.perc) osc('triangle', hz(deg(S, ch) - 24), 0, t, 0.01, sec * 3, 0.14, out);
  if (verse !== 3 || q % 2 === 0) INST.pluck(hz(deg(S, ch + S.arp[q])), t, 0.045 + (q === 0 ? 0.02 : 0), out);
  const mn = S.mel[i % 32]; if (mn != null && (verse === 1 || verse === 2 || S.perc === 2)) INST[S.lead](hz(deg(S, mn) + (verse === 2 ? 12 : 0)), t + 0.004, 0.13, out);
  if (S.perc) { if (q === 0 || (S.perc > 1 && q === 5)) osc('sine', 120, 42, t, 0.003, 0.16, 0.36, out); if (q === 4) nz(1500, 700, 0.8, 'bandpass', t, 0.002, 0.1, 0.16, out); if (S.perc > 1 && q % 2 === 1) nz(6200, 5200, 1.4, 'highpass', t, 0.002, 0.03, 0.05, out); }
}
export function playMusic(id) {
  want.song = id; if (!C || (song && song.id === id) || !SONGS[id]) return; const t = C.currentTime; if (song) { const o = song; o.g.gain.setTargetAtTime(0, t, 0.35); setTimeout(() => o.g.disconnect(), 2600); }
  const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.2); g.connect(bus.music); g.connect(bus.room); song = { id, S: SONGS[id], g, i: 0, next: t + 0.15 };
  if (!timer) timer = setInterval(() => { if (!song || C.state !== 'running' || vol.music <= 0) return; if (song.next < C.currentTime) song.next = C.currentTime + 0.05; while (song.next < C.currentTime + 0.35) { step(song, song.next); song.next += 60 / song.S.bpm / 2; } }, 90);
}
// ---------- ambience: filtered noise beds with slow movement, plus sparse one-shots
const AMB = { r1: [520, 0.5, 0.10, 'bandpass', 0.12], r2: [180, 0.6, 0.30, 'lowpass', 0.5], r3: [340, 1.6, 0.14, 'bandpass', 0.25], r4: [620, 1.1, 0.20, 'bandpass', 0.09], r5: [1400, 0.3, 0.16, 'lowpass', 0.05], r6: [140, 2, 0.24, 'bandpass', 0.07], r7: [2600, 4, 0.05, 'bandpass', 0.18], r8: [110, 1.4, 0.32, 'lowpass', 0.06], hub: [240, 0.5, 0.16, 'lowpass', 0.6], title: [300, 0.8, 0.10, 'lowpass', 0.1] };
export function playAmbience(id) {
  want.amb = id; if (!C || (ambNow && ambNow.id === id) || !AMB[id]) return; const t = C.currentTime; if (ambNow) { const o = ambNow; o.g.gain.setTargetAtTime(0, t, 0.4); setTimeout(() => { o.s.stop(); o.l.stop(); o.g.disconnect(); }, 2400); }
  const [f, q, p, ty, r] = AMB[id], s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain(); s.buffer = noiseB; s.loop = true; b.type = ty; b.frequency.value = f; b.Q.value = q; l.frequency.value = r; lg.gain.value = f * 0.35; l.connect(lg); lg.connect(b.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + 2); s.connect(b); b.connect(g); g.connect(bus.amb); s.start(); l.start(); ambNow = { id, s, l, g };
}
export function stopMusic() { want.song = null; if (song) { song.g.gain.setTargetAtTime(0, C.currentTime, 0.4); song = null; } }
