// Yerel kayıt: 3 yuva, yuva başına iki dönüşümlü doğrulanmış kopya + işaretçi. Sunucu ya da ağ yok.
import { SCHEMA_VERSION, CONTENT_VERSION } from '../domain/state.js';
import { sanitizeState } from './sanitize.js';

export const BUILD = '1.0.0';
export const SLOTS = [1, 2, 3];
const PRE = 'rr2_';
export const IMPORT_LIMIT = 5 * 1024 * 1024;

export function checksum(s) { // FNV-1a çift şerit: bozulma algılar, kriptografik değildir
  let a = 0x811c9dc5, b = 0x9747b28c;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ (c + i), 2246822519); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}
function memoryBackend() { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), memory: true }; }
export function openBackend() {
  try { const ls = globalThis.localStorage; const k = PRE + 'probe'; ls.setItem(k, '1'); if (ls.getItem(k) !== '1') throw new Error('probe'); ls.removeItem(k); return ls; } catch { return memoryBackend(); }
}
export function encode(state, meta) {
  const payload = JSON.stringify(state);
  return JSON.stringify({ app: 'roadside-restaurant', schemaVersion: SCHEMA_VERSION, contentVersion: CONTENT_VERSION, build: BUILD, revision: meta.revision, savedAt: meta.savedAt, name: meta.name || '', checksum: checksum(payload), payload });
}
export function decode(text) { // {ok, rec, state} | {ok:false, err}
  if (typeof text !== 'string' || !text) return { ok: false, err: 'save.empty' };
  if (text.length > IMPORT_LIMIT) return { ok: false, err: 'save.tooBig' };
  let r; try { r = JSON.parse(text); } catch { return { ok: false, err: 'save.corrupt' }; }
  if (!r || typeof r !== 'object' || r.app !== 'roadside-restaurant' || typeof r.payload !== 'string') return { ok: false, err: 'save.corrupt' };
  if (r.schemaVersion !== SCHEMA_VERSION) return { ok: false, err: 'save.version' };
  if (checksum(r.payload) !== r.checksum) return { ok: false, err: 'save.corrupt' };
  let raw; try { raw = JSON.parse(r.payload); } catch { return { ok: false, err: 'save.corrupt' }; }
  const s = sanitizeState(raw);
  if (!s.ok) return { ok: false, err: 'save.invalid', why: s.why };
  return { ok: true, rec: { revision: Number.isInteger(r.revision) && r.revision >= 0 ? r.revision : 0, savedAt: Number.isFinite(r.savedAt) ? r.savedAt : 0, name: String(r.name || '').slice(0, 24), build: String(r.build || '').slice(0, 16) }, state: s.state };
}

export class Store {
  constructor(backend = openBackend(), now = () => Date.now()) {
    this.b = backend; this.now = now; this.persistent = !backend.memory;
    this.tab = Math.floor(now() % 1e9).toString(36) + '-' + (globalThis.performance ? Math.floor(performance.now() * 1000).toString(36) : '0');
    this.seen = {}; // yuva → bu sekmenin bildiği son revizyon
  }
  get(k) { try { return this.b.getItem(PRE + k); } catch { return null; } }
  put(k, v) { try { this.b.setItem(PRE + k, v); return true; } catch { return false; } }
  del(k) { try { this.b.removeItem(PRE + k); } catch { /* erişim yok */ } }
  records(slot) { return ['a', 'b'].map((w) => { const t = this.get(`s${slot}_${w}`); return t === null ? { w, empty: true } : { w, ...decode(t), text: t }; }); }
  latestRevision(slot) { return Math.max(0, ...this.records(slot).filter((r) => r.ok).map((r) => r.rec.revision)); }
  // Yuva özeti: en yeni geçerli kopya; birincil bozuksa yedek kullanıldığı bildirilir
  load(slot) {
    const rs = this.records(slot), good = rs.filter((r) => r.ok).sort((x, y) => y.rec.revision - x.rec.revision);
    if (rs.every((r) => r.empty)) return { status: 'empty' };
    if (!good.length) return { status: 'broken', raw: rs.filter((r) => r.text).map((r) => r.text), err: (rs.find((r) => r.err) || {}).err };
    const ptr = this.get(`s${slot}_ptr`), damaged = rs.some((r) => !r.empty && !r.ok);
    this.seen[slot] = good[0].rec.revision;
    return { status: 'ok', recovered: damaged || (ptr && ptr !== good[0].w && !rs.find((r) => r.w === ptr).ok), rec: good[0].rec, state: good[0].state, backup: good[1] ? good[1].rec : null };
  }
  loadBackup(slot) { const good = this.records(slot).filter((r) => r.ok).sort((x, y) => y.rec.revision - x.rec.revision); return good[1] ? { rec: good[1].rec, state: good[1].state } : null; }
  // Yaz → geri oku → doğrula → işaretçiyi çevir. Başarısızsa eski kopya durur.
  save(slot, state, name, { force = false } = {}) {
    const latest = this.latestRevision(slot);
    if (!force && this.seen[slot] !== undefined && latest > this.seen[slot]) return { ok: false, err: 'save.otherTab' };
    const rs = this.records(slot), good = rs.filter((r) => r.ok).sort((x, y) => y.rec.revision - x.rec.revision);
    const w = good.length ? (good[0].w === 'a' ? 'b' : 'a') : 'a';
    const revision = Math.max(latest, this.seen[slot] || 0) + 1, savedAt = this.now();
    const text = encode(state, { revision, savedAt, name });
    const old = this.get(`s${slot}_${w}`);
    if (!this.put(`s${slot}_${w}`, text)) { if (old !== null) this.put(`s${slot}_${w}`, old); return { ok: false, err: 'save.quota' }; }
    if (this.get(`s${slot}_${w}`) !== text) return { ok: false, err: 'save.quota' };
    this.put(`s${slot}_ptr`, w); this.seen[slot] = revision;
    return { ok: true, revision, savedAt, persistent: this.persistent };
  }
  erase(slot) { for (const w of ['a', 'b', 'ptr']) this.del(`s${slot}_${w}`); delete this.seen[slot]; }
  exportText(slot) { const l = this.load(slot); return l.status === 'ok' ? encode(l.state, l.rec) : l.status === 'broken' ? l.raw[0] : null; }
  // Sekme kiralaması: aynı yuvayı açan ikinci sekme uyarılır
  lease(slot) { const k = `lease${slot}`, v = this.get(k); if (v) { const [id, at] = v.split('@'); if (id !== this.tab && this.now() - +at < 6000) return false; } this.put(k, this.tab + '@' + this.now()); return true; }
  release(slot) { const v = this.get(`lease${slot}`); if (v && v.startsWith(this.tab + '@')) this.del(`lease${slot}`); }
  settings() { try { return JSON.parse(this.get('settings') || 'null'); } catch { return null; } }
  saveSettings(s) { return this.put('settings', JSON.stringify(s)); }
}
