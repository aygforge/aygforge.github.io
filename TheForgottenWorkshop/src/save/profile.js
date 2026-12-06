// Persistent profile = meta (persistent) + settings + active run (run scope).
import { validateRun } from '../core/runState.js';

export const DEFAULT_SETTINGS = Object.freeze({
  lang: 'auto',
  masterVolume: 0.8,
  musicVolume: 0.55,
  sfxVolume: 0.8,
  ambienceVolume: 0.6,
  muted: false,
  textScale: 1,
  reducedMotion: false,
  reducedFlashes: false,
  screenShake: true,
  animSpeed: 1,
  leftHanded: false,
  quality: 'auto',
  showFps: false,
});

export function createProfile(now = 0) {
  return {
    profileId: 'p_' + now.toString(36),
    createdAt: now,
    settings: { ...DEFAULT_SETTINGS },
    meta: { objectives: {}, stats: { expeditionsStarted: 0, stepsTotal: 0, defeats: 0, combatsWon: 0 } },
    ledger: { claims: {} },
    run: null,
    selectedCharacter: 'tailor',
    tutorials: {},
    codex: { blueprints: {} },
    debugProfile: false,
  };
}

export function normalizeSettings(s) {
  const out = { ...DEFAULT_SETTINGS, ...(s || {}) };
  const clamp = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
  out.masterVolume = clamp(out.masterVolume, 0, 1, DEFAULT_SETTINGS.masterVolume);
  out.musicVolume = clamp(out.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume);
  out.sfxVolume = clamp(out.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume);
  out.ambienceVolume = clamp(out.ambienceVolume, 0, 1, DEFAULT_SETTINGS.ambienceVolume);
  out.textScale = [0.9, 1, 1.15, 1.3].includes(out.textScale) ? out.textScale : 1;
  out.animSpeed = [1, 1.5, 2].includes(out.animSpeed) ? out.animSpeed : 1;
  out.quality = ['auto', 'low', 'medium', 'high'].includes(out.quality) ? out.quality : 'auto';
  out.lang = ['auto', 'en', 'tr'].includes(out.lang) ? out.lang : 'auto';
  return out;
}

export function validateProfile(p) {
  const errors = [];
  if (!p || typeof p !== 'object') return ['profile missing'];
  if (typeof p.profileId !== 'string') errors.push('profileId');
  if (!p.settings || typeof p.settings !== 'object') errors.push('settings');
  if (!p.meta || typeof p.meta !== 'object') errors.push('meta');
  if (!p.ledger || typeof p.ledger !== 'object') errors.push('ledger');
  if (p.run !== null && p.run !== undefined) errors.push(...validateRun(p.run).map((e) => 'run: ' + e));
  return errors;
}
