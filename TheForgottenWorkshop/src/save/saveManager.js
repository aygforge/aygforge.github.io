// SaveManager: dual A/B slots, monotonic revision, schema/content version, checksum,
// read-back validation. Newest valid slot wins; a corrupt newest slot falls back to the older.
import { fnv1a, stableStringify, toHex32 } from '../core/hash.js';
import { migratePayload } from './migrations.js';
import { probeBackend } from './backends.js';

export const SAVE_MAGIC = 'TFW-SAVE';
const SLOTS = ['slotA', 'slotB'];

export function checksumOf(payload) {
  return toHex32(fnv1a(stableStringify(payload)));
}

export class SaveManager {
  /**
   * @param {object} o
   * @param {Array} o.backends candidate backends in priority order
   * @param {number} o.schemaVersion
   * @param {string} o.contentVersion
   * @param {(payload:object)=>string[]} [o.validatePayload]
   */
  constructor({ backends, schemaVersion, contentVersion, validatePayload = () => [], namespace = 'profile' }) {
    this.candidates = backends;
    this.schemaVersion = schemaVersion;
    this.contentVersion = contentVersion;
    this.validatePayload = validatePayload;
    this.ns = namespace;
    this.backend = null;
    this.status = { backend: 'none', persistent: false, warning: null };
    this.revision = 0;
    this.latestSlot = null;
    this.queue = Promise.resolve();
    this.pending = null;
    this.lastResult = null;
  }

  async init() {
    for (const b of this.candidates) {
      if (await probeBackend(b)) {
        this.backend = b;
        this.status = { backend: b.name, persistent: b.persistent, warning: b.persistent ? null : 'save.warn.volatile' };
        return this.status;
      }
    }
    throw new Error('No storage backend available');
  }

  key(slot) { return `${this.ns}:${slot}`; }

  envelope(payload, revision) {
    return {
      magic: SAVE_MAGIC,
      schema: this.schemaVersion,
      content: this.contentVersion,
      revision,
      savedAt: Date.now(),
      checksum: checksumOf(payload),
      payload,
    };
  }

  /** Parse + verify an envelope string. Returns { ok, env?, error? } (migration applied to a copy). */
  inspect(text) {
    if (text == null) return { ok: false, error: 'empty' };
    let env;
    try { env = JSON.parse(text); } catch { return { ok: false, error: 'parse' }; }
    if (!env || env.magic !== SAVE_MAGIC) return { ok: false, error: 'magic' };
    if (typeof env.revision !== 'number' || typeof env.schema !== 'number') return { ok: false, error: 'header' };
    if (env.schema > this.schemaVersion) return { ok: false, error: 'newer_schema' };
    if (checksumOf(env.payload) !== env.checksum) return { ok: false, error: 'checksum' };
    let payload = env.payload;
    if (env.schema < this.schemaVersion) {
      try { payload = migratePayload(structuredCloneSafe(payload), env.schema, this.schemaVersion); }
      catch (e) { return { ok: false, error: 'migration', detail: e.message }; }
    }
    const errs = this.validatePayload(payload);
    if (errs.length) return { ok: false, error: 'invalid', detail: errs.join('; ') };
    return { ok: true, env: { ...env, payload, migratedFrom: env.schema < this.schemaVersion ? env.schema : null } };
  }

  /** Load newest valid slot. status: 'ok' | 'recovered' | 'empty' | 'corrupt' */
  async load() {
    const results = [];
    for (const slot of SLOTS) {
      const raw = await this.backend.get(this.key(slot));
      results.push({ slot, raw, ...this.inspect(raw) });
    }
    const valid = results.filter((r) => r.ok).sort((a, b) => b.env.revision - a.env.revision);
    const present = results.filter((r) => r.raw != null);
    if (!present.length) return { status: 'empty' };
    if (!valid.length) return { status: 'corrupt', errors: results.map((r) => `${r.slot}:${r.error}`) };
    const best = valid[0];
    this.revision = Math.max(...results.filter((r) => r.ok).map((r) => r.env.revision));
    this.latestSlot = best.slot;
    const newestPresentRevision = Math.max(...present.map((r) => { try { return JSON.parse(r.raw).revision || 0; } catch { return -1; } }));
    const recovered = present.some((r) => !r.ok) && (newestPresentRevision > best.env.revision || present.length === 2);
    return {
      status: recovered ? 'recovered' : 'ok',
      payload: best.env.payload,
      revision: best.env.revision,
      slot: best.slot,
      migratedFrom: best.env.migratedFrom,
      errors: results.filter((r) => !r.ok && r.raw != null).map((r) => `${r.slot}:${r.error}`),
    };
  }

  /** Serialized, coalesced save. Resolves with the write result of the payload passed (or a newer one). */
  save(payload) {
    this.pending = payload;
    const run = this.queue.then(async () => {
      if (this.pending === null) return this.lastResult;
      const p = this.pending;
      this.pending = null;
      this.lastResult = await this.#write(p);
      return this.lastResult;
    });
    this.queue = run.catch(() => {});
    return run;
  }

  async #write(payload) {
    const errs = this.validatePayload(payload);
    if (errs.length) return { ok: false, error: 'invalid', detail: errs.join('; ') };
    const snapshot = JSON.parse(JSON.stringify(payload));
    const revision = this.revision + 1;
    const target = this.latestSlot === 'slotA' ? 'slotB' : 'slotA';
    const text = JSON.stringify(this.envelope(snapshot, revision));
    try {
      await this.backend.set(this.key(target), text);
      const back = await this.backend.get(this.key(target));
      const check = this.inspect(back);
      if (!check.ok || check.env.revision !== revision) return { ok: false, error: 'readback', detail: check.error };
    } catch (e) {
      return { ok: false, error: 'write', detail: e.message };
    }
    this.revision = revision;
    this.latestSlot = target;
    return { ok: true, revision, slot: target, bytes: text.length };
  }

  async flush() { await this.queue; return this.lastResult; }

  /** Human-portable JSON (the newest committed envelope format). */
  exportText(payload) {
    return JSON.stringify(this.envelope(JSON.parse(JSON.stringify(payload)), this.revision), null, 1);
  }

  /** Validate an import without touching storage. Caller must confirm before calling save(). */
  parseImport(text) {
    const r = this.inspect(text);
    if (!r.ok) return { ok: false, error: r.error, detail: r.detail };
    return { ok: true, payload: r.env.payload, revision: r.env.revision, migratedFrom: r.env.migratedFrom };
  }

  async resetAll() {
    for (const slot of SLOTS) await this.backend.del(this.key(slot));
    this.revision = 0;
    this.latestSlot = null;
  }

  /** Debug/test helper: overwrite a slot with garbage to exercise recovery. */
  async corruptSlot(slot) {
    await this.backend.set(this.key(slot), '{"magic":"TFW-SAVE","revision":999999,"schema":1,"checksum":"bad","payload":{}}');
  }
}

function structuredCloneSafe(v) { return JSON.parse(JSON.stringify(v)); }
