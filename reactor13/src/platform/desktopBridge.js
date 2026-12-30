// Save store backed by the Electron preload API (window.reactorDesktop). Same contract as browserSave.
import { parseSave, serializeSave } from '../core/saveSchema.js';

export function createDesktopStore(api) {
  return {
    kind: 'desktop',
    async load() {
      const { main, backup } = await api.load();
      if (main === null && backup === null) return { status: 'empty' };
      const a = main === null ? { ok: false, error: 'saveCorrupt' } : parseSave(main);
      if (a.ok) return { status: 'ok', state: a.state, runDropped: a.runDropped };
      const b = backup === null ? { ok: false } : parseSave(backup);
      return b.ok ? { status: 'recovered', state: b.state, runDropped: b.runDropped, error: a.error } : { status: 'corrupt', error: a.error };
    },
    async save(state) { try { return (await api.save(serializeSave(state))) ? { ok: true } : { ok: false, error: 'saveFailed' }; } catch { return { ok: false, error: 'saveFailed' }; } },
  };
}
