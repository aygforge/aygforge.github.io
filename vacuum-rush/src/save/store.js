// Versioned save envelope: IndexedDB primary, two alternating localStorage snapshots, checksum on each.
import { hashStr } from '../core/util.js';
import { validateProfile } from '../meta/profile.js';

export const KEY = 'vacuum_rush_save_v1', VERSION = 1;
export const seal = (seq, state, t) => { const data = JSON.stringify(state); return { v: VERSION, seq, t, sum: hashStr(`${VERSION}|${seq}|${data}`), data }; };
/** Returns { state } or throws. err.newer is set for envelopes written by a later release. */
export function open(env) {
  if (!env || typeof env !== 'object' || !Number.isInteger(env.v)) throw new Error('not a save');
  if (env.v > VERSION) { const e = new Error('newer save'); e.newer = true; throw e; }
  if (typeof env.data !== 'string' || hashStr(`${env.v}|${env.seq}|${env.data}`) !== env.sum) throw new Error('checksum');
  const state = JSON.parse(env.data); validateProfile(state.profile); return { state, seq: env.seq, t: env.t };
}
/** Pick the newest valid candidate. */
export function choose(cands) {
  let best = null, damaged = 0, newer = false;
  for (const c of cands) { if (c == null) continue; try { const o = open(c); if (!best || o.seq > best.seq) best = o; } catch (e) { if (e.newer) newer = true; else damaged++; } }
  return { best, damaged, newer };
}
const parse = (s) => { if (s == null) return null; try { return JSON.parse(s); } catch { return { v: 0 }; } };

export class Store {
  constructor(ls, idb) { this.ls = ls; this.idb = idb; this.seq = 0; this.slot = 0; this.status = 'idle'; this.at = 0; this.locked = false; this.tab = Math.random().toString(36).slice(2); this.onconflict = null; this.db = null; this.pending = null; }
  async #opendb() { if (!this.idb) return null; if (this.db) return this.db; return new Promise((ok) => { let r; try { r = this.idb.open(KEY, 1); } catch { ok(null); return; } r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => { this.db = r.result; ok(this.db); }; r.onerror = () => ok(null); r.onblocked = () => ok(null); setTimeout(() => ok(null), 1500); }); }
  async #idbGet() { const d = await this.#opendb(); if (!d) return null; return new Promise((ok) => { try { const q = d.transaction('s').objectStore('s').get('main'); q.onsuccess = () => ok(q.result ?? null); q.onerror = () => ok(null); } catch { ok(null); } }); }
  async #idbPut(env) { const d = await this.#opendb(); if (!d) return false; return new Promise((ok) => { try { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put(env, 'main'); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false); } catch { ok(false); } }); }
  #get(k) { try { return this.ls?.getItem(k) ?? null; } catch { return null; } }
  #set(k, v) { try { this.ls.setItem(k, v); return this.ls.getItem(k) === v; } catch { return false; } }
  async load() {
    const a = parse(this.#get(KEY + '_a')), b = parse(this.#get(KEY + '_b')), i = await this.#idbGet(), r = choose([i, a, b]);
    if (r.newer) { this.locked = true; this.status = 'newer'; } this.seq = r.best ? r.best.seq : 0; this.slot = (a?.seq || 0) > (b?.seq || 0) ? 1 : 0; this.claim(); return r;
  }
  /** Last opened tab owns the save; the older one stops writing. */
  claim() { this.#set(KEY + '_tab', this.tab); if (typeof window !== 'undefined' && !this.bound) { this.bound = true; window.addEventListener('storage', (e) => { if (e.key === KEY + '_tab' && e.newValue && e.newValue !== this.tab) { this.locked = true; this.status = 'conflict'; this.onconflict?.(); } }); } }
  /** Synchronous local snapshot plus queued IndexedDB write. Returns true when at least one copy is stored. */
  save(state, now = Date.now()) {
    if (this.locked) return false; const env = seal(this.seq + 1, state, now), local = this.#set(KEY + (this.slot ? '_b' : '_a'), JSON.stringify(env)); this.seq = env.seq; if (local) this.slot ^= 1;
    this.status = local ? 'ok' : 'busy'; this.at = now; this.pending = this.#idbPut(env).then((ok) => { if (this.locked) return ok; if (!ok && !local) this.status = 'fail'; else if (this.status !== 'fail' || ok) this.status = 'ok'; this.onstatus?.(this.status); return ok || local; }); return local;
  }
  async wipe() { for (const s of ['_a', '_b']) try { this.ls.removeItem(KEY + s); } catch { /* storage disabled */ } const d = await this.#opendb(); if (d) await new Promise((ok) => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').clear(); t.oncomplete = t.onerror = () => ok(); }); this.locked = false; }
}
