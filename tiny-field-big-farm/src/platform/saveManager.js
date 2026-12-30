import { parseSave, serializeSave } from '../core/saveSchema.js';

export const AUTOSAVE_MS = 5000;
/** Owns save slots: main, backup (last known good), previous (before import/restart), damaged (never discarded). */
export class SaveManager {
  constructor(store, now = Date.now) { this.store = store; this.now = now; this.dirty = false; this.lastSave = 0; this.failed = false; this.meta = null; }
  /** -> {save|null, notice|null} */
  load() {
    const text = this.store.read('main');
    if (text === null) { const b = this.#tryParse(this.store.read('backup')); return b.save ? { save: b.save, notice: 'error.recovered' } : { save: null, notice: null }; }
    const main = this.#tryParse(text);
    if (main.save) { this.store.write('backup', text); return { save: main.save, notice: null }; }
    this.store.write('damaged', text); // keep the unreadable or newer file before anything overwrites it
    const backup = this.#tryParse(this.store.read('backup'));
    return backup.save ? { save: backup.save, notice: 'error.recovered' } : { save: null, notice: main.code === 'future' ? 'error.future' : 'error.fresh' };
  }
  #tryParse(text) { if (!text) return {}; try { return { save: parseSave(text) }; } catch (e) { return { code: e.code ?? 'corrupt' }; } }
  begin(meta) { this.meta = { profileId: meta.profileId, createdAt: meta.createdAt || this.now() }; this.lastSave = this.now(); }
  text(state, settings) { return serializeSave({ state, settings, ...this.meta, savedAt: this.now() }); }
  save(state, settings) { this.lastSave = this.now(); const ok = this.store.write('main', this.text(state, settings)); if (ok) this.dirty = false; this.failed = !ok; return ok; }
  due() { return this.dirty && this.now() - this.lastSave >= AUTOSAVE_MS; }
  keepPrevious(state, settings) { return this.store.write('previous', this.text(state, settings)); }
  previous() { return this.#tryParse(this.store.read('previous')).save ?? null; }
}
