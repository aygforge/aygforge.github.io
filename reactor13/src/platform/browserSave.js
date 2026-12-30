// Save store over a localStorage-like object, with rolling backup, quarantine of unreadable data and explicit errors.
import { parseSave, serializeSave } from '../core/saveSchema.js';

export function createSaveStore(storage, prefix = 'reactor13.save') {
  const keys = { main: prefix, backup: `${prefix}.backup`, quarantine: `${prefix}.unreadable` };
  const read = (k) => { try { return storage?.getItem(k) ?? null; } catch { return null; } };
  return {
    keys,
    kind: 'browser',
    /** status: ok | empty | recovered | corrupt | unavailable */
    async load() {
      if (!storage) return { status: 'unavailable' };
      const main = read(keys.main);
      const backup = read(keys.backup);
      if (main === null && backup === null) return { status: 'empty' };
      const a = main === null ? { ok: false, error: 'saveCorrupt' } : parseSave(main);
      if (a.ok) return { status: 'ok', state: a.state, runDropped: a.runDropped };
      if (main !== null) { try { storage.setItem(keys.quarantine, main); } catch { /* keep going: recovery matters more */ } }
      const b = backup === null ? { ok: false } : parseSave(backup);
      if (b.ok) return { status: 'recovered', state: b.state, runDropped: b.runDropped, error: a.error };
      return { status: 'corrupt', error: a.error };
    },
    async save(state) {
      if (!storage) return { ok: false, error: 'saveUnavailable' };
      try {
        const old = read(keys.main);
        if (old !== null && parseSave(old).ok) storage.setItem(keys.backup, old);
        storage.setItem(keys.main, serializeSave(state));
        return { ok: true };
      } catch {
        return { ok: false, error: 'saveFailed' };
      }
    },
  };
}
export function localStorageOrNull() {
  try {
    const s = window.localStorage;
    s.setItem('reactor13.probe', '1');
    s.removeItem('reactor13.probe');
    return s;
  } catch { return null; }
}
