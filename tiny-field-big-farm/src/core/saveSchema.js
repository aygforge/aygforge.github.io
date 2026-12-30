import { SAVE_VERSION } from './state.js';
import { SaveError, validateGame } from './validation.js';

export const SAVE_FORMAT = 'tiny-field-big-farm';
export const DEFAULT_SETTINGS = Object.freeze({
  language: null, masterVolume: 0.7, sfxVolume: 0.8, muted: false, reducedMotion: null, uiScale: 100,
});

/** Lenient on purpose: a damaged preference must never cost the player their farm. */
export function cleanSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  return {
    language: ['en', 'tr'].includes(s.language) ? s.language : null,
    masterVolume: num(s.masterVolume, 0, 1, DEFAULT_SETTINGS.masterVolume),
    sfxVolume: num(s.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume),
    muted: s.muted === true,
    reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : null,
    uiScale: Math.round(num(s.uiScale, 85, 135, 100)),
  };
}

export function serializeSave({ state, settings, profileId, createdAt, savedAt }) {
  return JSON.stringify({
    format: SAVE_FORMAT, saveVersion: SAVE_VERSION, profileId, settings, ...state, timestamps: { createdAt, savedAt },
  });
}

/** v -> function upgrading a raw v save to v+1. Empty until a released schema changes. */
export const MIGRATIONS = Object.freeze({});

export function parseSave(text, { migrations = MIGRATIONS, version = SAVE_VERSION } = {}) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new SaveError('corrupt', 'not JSON'); }
  if (!raw || typeof raw !== 'object' || raw.format !== SAVE_FORMAT) throw new SaveError('corrupt', 'not a farm save');
  if (!Number.isSafeInteger(raw.saveVersion) || raw.saveVersion < 0) throw new SaveError('corrupt', 'version');
  if (raw.saveVersion > version) throw new SaveError('future', `v${raw.saveVersion}`);
  while (raw.saveVersion < version) {
    const step = migrations[raw.saveVersion];
    if (!step) throw new SaveError('unsupported', `v${raw.saveVersion}`);
    raw = { ...step(raw), saveVersion: raw.saveVersion + 1 };
  }
  const time = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
  return {
    state: validateGame(raw),
    settings: cleanSettings(raw.settings),
    profileId: typeof raw.profileId === 'string' && /^[\w-]{1,64}$/.test(raw.profileId) ? raw.profileId : 'farm',
    createdAt: time(raw.timestamps?.createdAt),
    savedAt: time(raw.timestamps?.savedAt),
  };
}
