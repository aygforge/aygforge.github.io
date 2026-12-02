// AudioManager: Web Audio buses (master > music / ambience / sfx / spatial), first-gesture
// unlock, crossfade, suspend/resume. Sounds come from a replaceable bank of IDs.
// Presentation-only RNG; audio failure never blocks gameplay.
import { Rng } from '../core/rng.js';
import { SFX_BANK, MUSIC_BANK, AMBIENCE_BANK } from './bank.js';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.enabled = typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
    this.rng = new Rng('audio-presentation');
    this.volumes = { master: 0.8, music: 0.55, sfx: 0.8, ambience: 0.6, muted: false };
    this.music = null;
    this.ambience = null;
    this.emitters = new Map();
    this.listener = { x: 0, z: 0, yaw: 0 };
    this.counts = {};
    this.state = 'locked';
    this.wantMusic = null;
    this.wantAmbience = null;
  }

  /** Call from a user gesture. Safe to call repeatedly. */
  unlock() {
    if (!this.enabled) return false;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC({ latencyHint: 'interactive' });
        const c = this.ctx;
        this.bus = {
          master: c.createGain(),
          music: c.createGain(),
          ambience: c.createGain(),
          sfx: c.createGain(),
          spatial: c.createGain(),
        };
        const comp = c.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
        this.bus.master.connect(comp).connect(c.destination);
        for (const k of ['music', 'ambience', 'sfx', 'spatial']) this.bus[k].connect(this.bus.master);
        this.noise = makeNoiseBuffer(c, 2, 'white');
        this.brown = makeNoiseBuffer(c, 4, 'brown');
        this.applyVolumes();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this.state = 'running';
      if (this.wantMusic && !this.music) this.playMusic(this.wantMusic);
      if (this.wantAmbience && !this.ambience) this.playAmbience(this.wantAmbience);
      return true;
    } catch {
      this.enabled = false;
      this.state = 'unavailable';
      return false;
    }
  }

  setVolumes(s) {
    this.volumes = { master: s.masterVolume, music: s.musicVolume, sfx: s.sfxVolume, ambience: s.ambienceVolume, muted: s.muted };
    this.applyVolumes();
  }
  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = this.volumes;
    this.bus.master.gain.setTargetAtTime(v.muted ? 0 : v.master, t, 0.05);
    this.bus.music.gain.setTargetAtTime(v.music * 0.7, t, 0.05);
    this.bus.ambience.gain.setTargetAtTime(v.ambience, t, 0.05);
    this.bus.sfx.gain.setTargetAtTime(v.sfx, t, 0.05);
    this.bus.spatial.gain.setTargetAtTime(v.sfx * 0.9, t, 0.05);
  }

  #ready() { return this.ctx && this.ctx.state === 'running'; }

  has(id) { return !!SFX_BANK[id]; }

  play(id, opts = {}) {
    this.counts[id] = (this.counts[id] || 0) + 1;
    if (!this.#ready()) return false;
    const def = SFX_BANK[id];
    if (!def) return false;
    try {
      const variant = opts.variant ?? this.rng.int(0, (def.variants || 1) - 1);
      const out = this.ctx.createGain();
      out.gain.value = opts.gain ?? 1;
      let node = out;
      if (opts.pan !== undefined && this.ctx.createStereoPanner) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, opts.pan));
        out.connect(p);
        node = p;
      }
      node.connect(opts.bus ? this.bus[opts.bus] : this.bus.sfx);
      def.play(this, out, variant, this.ctx.currentTime + 0.005);
      return true;
    } catch { return false; }
  }

  playMusic(id, fade = 2.0) {
    this.wantMusic = id;
    if (!this.#ready()) return;
    if (this.music?.id === id) return;
    const old = this.music;
    const def = MUSIC_BANK[id];
    if (!def) return;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    g.connect(this.bus.music);
    const t = this.ctx.currentTime;
    g.gain.setTargetAtTime(1, t, fade / 3);
    const player = def.start(this, g);
    this.music = { id, gain: g, player };
    if (old) {
      old.gain.gain.setTargetAtTime(0, t, fade / 3);
      setTimeout(() => { old.player.stop(); old.gain.disconnect(); }, fade * 1000 + 600);
    }
  }

  playAmbience(id, fade = 1.5) {
    this.wantAmbience = id;
    if (!this.#ready()) return;
    if (this.ambience?.id === id) return;
    const old = this.ambience;
    const def = AMBIENCE_BANK[id];
    if (!def) return;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    g.connect(this.bus.ambience);
    g.gain.setTargetAtTime(1, this.ctx.currentTime, fade / 3);
    this.ambience = { id, gain: g, player: def.start(this, g) };
    if (old) {
      old.gain.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
      setTimeout(() => { old.player.stop(); old.gain.disconnect(); }, fade * 1000 + 600);
    }
  }

  // ----- spatial emitters (world x/z), pan + distance attenuation from listener pose
  setEmitter(key, { x, z, sound, interval = [2.5, 4.5], gain = 1 }) {
    this.emitters.set(key, { x, z, sound, interval, gain, next: 0 });
  }
  clearEmitters() { this.emitters.clear(); }
  updateListener(x, z, yaw) {
    this.listener = { x, z, yaw };
    if (!this.#ready()) return;
    const now = this.ctx.currentTime;
    for (const e of this.emitters.values()) {
      if (now < e.next) continue;
      e.next = now + this.rng.range(e.interval[0], e.interval[1]);
      const { pan, att } = this.spatialize(e.x, e.z);
      if (att < 0.02) continue;
      this.play(e.sound, { pan, gain: att * e.gain, bus: 'spatial' });
    }
  }
  /** Pure helper (tested): pan from relative angle, attenuation from distance in world units. */
  spatialize(x, z) {
    const dx = x - this.listener.x, dz = z - this.listener.z;
    const dist = Math.hypot(dx, dz);
    const angWorld = Math.atan2(dx, -dz); // 0 = -z (north)
    const facing = -this.listener.yaw; // yaw = -facing*PI/2 -> clockwise heading
    const rel = angWorld - facing;
    const pan = Math.sin(rel) * Math.min(1, dist / 3);
    const att = 1 / (1 + Math.pow(dist / 6, 2));
    return { pan, att, dist };
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') { this.ctx.suspend().catch(() => {}); this.state = 'suspended'; }
  }
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') { this.ctx.resume().then(() => { this.state = 'running'; }).catch(() => {}); }
  }
  stats() {
    return { state: this.ctx ? this.ctx.state : this.state, music: this.music?.id || null, wantMusic: this.wantMusic, ambience: this.ambience?.id || null, counts: { ...this.counts }, emitters: this.emitters.size };
  }
}

function makeNoiseBuffer(ctx, seconds, kind) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  const rng = new Rng('noise-' + kind);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = rng.next() * 2 - 1;
    if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  // fade ends so loops don't click
  const f = Math.min(2000, len >> 3);
  for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[len - 1 - i] *= k; }
  return buf;
}
