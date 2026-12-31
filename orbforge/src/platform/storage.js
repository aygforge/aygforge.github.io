// localStorage with a temp-then-commit write, a checksum against corruption and two rotating backups.
import { SCHEMA } from '../core/config.js';
import { hashStr } from '../core/rng.js';
const mem = {};
export const memoryBackend = () => { const m = {}; return { get: k => (k in m ? m[k] : null), set: (k, v) => { m[k] = String(v); }, del: k => { delete m[k]; }, m }; };
function browserBackend() {
  try { const t = '__of_t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v), del: k => localStorage.removeItem(k) }; } catch (e) { return null; }
}
let be = null; export const persistent = () => be && !be.fallback;
export function useBackend(b) { be = b; }
function B() { if (!be) { be = browserBackend(); if (!be) { be = memoryBackend(); be.fallback = true; } } return be; }
const P = 'orbforge.';
export function pack(data) { const body = JSON.stringify(data, (k, v) => (typeof k === 'string' && k[0] === '_' ? undefined : v)); return JSON.stringify({ app: 'orbforge', v: SCHEMA, sum: hashStr(body), body }); }
const BAD = ['__proto__', 'constructor', 'prototype'];
export function safeParse(str, max = 1048576) {
  if (typeof str !== 'string' || !str.length) throw new Error('empty'); if (str.length > max) throw new Error('size');
  return JSON.parse(str, function (k, v) { if (BAD.includes(k)) throw new Error('key'); return v; });
}
export function unpack(str) {
  const o = safeParse(str); if (!o || o.app !== 'orbforge' || typeof o.body !== 'string') throw new Error('format'); if (typeof o.v !== 'number' || o.v > SCHEMA) throw new Error('version');
  if (hashStr(o.body) !== o.sum) throw new Error('checksum'); return migrate(safeParse(o.body), o.v);
}
export function migrate(d, v) { if (v < 1 && d && !d.v) d.v = 1; return d; }
export function write(key, data) {
  const b = B(), s = pack(data); try { b.set(P + key + '.tmp', s); if (b.get(P + key + '.tmp') !== s) return false; const cur = b.get(P + key); if (cur) { const b1 = b.get(P + key + '.b1'); if (b1) b.set(P + key + '.b2', b1); b.set(P + key + '.b1', cur); } b.set(P + key, s); b.del(P + key + '.tmp'); return true; } catch (e) { mem[key] = s; return false; }
}
export function read(key) { // returns {data, from} ; damaged copies are skipped, never executed
  const b = B(); let damaged = false; for (const suf of ['', '.b1', '.b2']) { const s = b.get(P + key + suf); if (!s) continue; try { return { data: unpack(s), from: suf || 'main', damaged }; } catch (e) { damaged = true; } } return { data: null, from: null, damaged };
}
export function remove(key) { const b = B(); for (const s of ['', '.b1', '.b2', '.tmp']) b.del(P + key + s); }
