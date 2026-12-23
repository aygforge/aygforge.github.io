// Save storage: IndexedDB first, localStorage as fallback and as a synchronous mirror when the page goes away.
// Every record is an envelope {v, txn, at, sum, data}; the newest envelope whose checksum and shape are valid wins.
import { SCHEMA, MU, STYLE_IDS, MAX_LEVEL } from '../data/balance.js';
import { GEARS, IMPRINT, CONSUMABLE, MATERIAL, SLOTS } from '../data/gear.js';
import { NODE, PAGE } from '../data/world.js';
import { SKILL, TREE_NODE } from '../data/skills.js';
import { ENEMY } from '../data/enemies.js';
import { QUEST, MEM } from '../data/meta.js';
import { hashStr } from '../sim/rng.js';
export const PRE = 'tla_v1_';
export const SLOT_COUNT = 3;
const ls = () => { try { const s = window.localStorage; s.setItem(PRE + 'probe', '1'); s.removeItem(PRE + 'probe'); return s; } catch (e) { return null; } };
let LS = null, DB = null, chain = Promise.resolve();
export const store = { mode: 'none', lastError: null };
export async function openStore() {
  LS = ls();
  DB = await new Promise(ok => {
    let done = false; const fin = (v) => { if (!done) { done = true; ok(v); } }; setTimeout(() => fin(null), 2500);
    try { const r = indexedDB.open('tla_v1', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { if (done) { r.result.close(); return; } r.result.onversionchange = () => r.result.close(); fin(r.result); }; r.onerror = () => fin(null); r.onblocked = () => fin(null); } catch (e) { fin(null); }
  });
  store.mode = DB ? 'indexedDB' : LS ? 'localStorage' : 'memory'; return store.mode;
}
const mem = new Map();
const idb = (mode, fn) => new Promise((ok, no) => { const t = DB.transaction('kv', mode), s = t.objectStore('kv'); let out; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error('idb')); fn(s, v => { out = v; }); });
async function get(k) { if (DB) { try { return await idb('readonly', (s, r) => { const q = s.get(k); q.onsuccess = () => r(q.result); }); } catch (e) { store.lastError = String(e); } } if (LS) return LS.getItem(PRE + k); return mem.get(k); }
async function putPair(main, bak, str) { // the previous good record becomes the backup in the same transaction
  if (DB) { try { await idb('readwrite', (s) => { const q = s.get(main); q.onsuccess = () => { if (q.result && decode(q.result)) s.put(q.result, bak); s.put(str, main); }; }); return true; } catch (e) { store.lastError = String(e); } }
  if (LS) { try { const old = LS.getItem(PRE + main); if (old && decode(old)) LS.setItem(PRE + bak, old); LS.setItem(PRE + main, str); return true; } catch (e) { store.lastError = String(e); return false; } }
  if (mem.get(main)) mem.set(bak, mem.get(main)); mem.set(main, str); return true;
}
async function del(ks) { if (DB) { try { await idb('readwrite', (s) => { for (const k of ks) s.delete(k); }); } catch (e) { store.lastError = String(e); } } for (const k of ks) { if (LS) LS.removeItem(PRE + k); mem.delete(k); } }
export function encode(S) { const data = JSON.stringify(S); return JSON.stringify({ v: 1, txn: S.txn, at: S.updated, sum: hashStr(data), data }); }
export function decode(str) { try { const e = JSON.parse(str); if (!e || e.v !== 1 || typeof e.data !== 'string' || hashStr(e.data) !== e.sum) return null; const S = JSON.parse(e.data); return checkSave(S) ? S : null; } catch (x) { return null; } }

// Shape and bounds. Unknown ids mean the record is not ours or is damaged, so the backup is preferred over guessing.
export function checkSave(S) {
  const num = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b, obj = (o) => o && typeof o === 'object' && !Array.isArray(o), keys = (o, D) => obj(o) && Object.keys(o).every(k => D[k] !== undefined);
  if (!obj(S) || S.schema !== SCHEMA || typeof S.name !== 'string' || S.name.length > 16) return false;
  if (!num(S.lv, 1, MAX_LEVEL) || !num(S.xp, 0, 1e9) || !num(S.gold, 0, 1e12) || !num(S.dust, 0, 1e6) || !num(S.ed, 1, 1e4) || !num(S.tick, 0, 1e13) || !num(S.seen, 0, 1e14)) return false;
  if (!STYLE_IDS.includes(S.path) || !Array.isArray(S.bag) || !Array.isArray(S.inbox) || !Array.isArray(S.pending) || S.bag.length > 400 || !Array.isArray(S.bar) || S.bar.length !== 3) return false;
  if (!S.bar.every(b => b === null || SKILL[b]) || !keys(S.tree, TREE_NODE) || !keys(S.pages, PAGE) || !keys(S.nodes, NODE) || !keys(S.quests, QUEST) || !keys(S.mem, MEM) || !keys(S.res, ENEMY)) return false;
  const it = (i) => obj(i) && GEARS[i.b] && num(i.u, 1, 1e9) && num(i.q, 0, 4) && num(i.k, 0, 5) && (i.im === null || IMPRINT[i.im]); if (![...S.bag, ...S.inbox, ...S.pending].every(it)) return false;
  if (new Set([...S.bag, ...S.inbox, ...S.pending].map(i => i.u)).size !== S.bag.length + S.inbox.length + S.pending.length) return false;
  for (const k in S.items) if (!(CONSUMABLE[k] || MATERIAL[k]) || !num(S.items[k], 0, 1e6)) return false;
  for (const k of SLOTS) if (S.eq[k] && !S.bag.some(i => i.u === S.eq[k])) return false;
  if (!obj(S.vit) || !num(S.vit.hp, 0, 1e9 * MU) || !obj(S.rng) || !obj(S.pol) || !obj(S.stat) || !obj(S.mast) || !STYLE_IDS.every(k => S.mast[k] && num(S.mast[k].lv, 1, 50))) return false;
  if (S.run && (!NODE[S.run.node] || !['farm', 'boss', 'chal'].includes(S.run.kind))) return false; return true;
}
const nm = (n) => 'slot' + n;
export function saveSlot(n, S) { const str = encode(S); chain = chain.then(() => putPair(nm(n), nm(n) + '_bak', str)).catch(e => { store.lastError = String(e); return false; }); return chain; }
export function mirrorSlot(n, S) { if (!LS) return false; try { LS.setItem(PRE + nm(n) + '_m', encode(S)); return true; } catch (e) { return false; } }
export async function loadSlot(n) {
  const main = await get(nm(n)), bak = await get(nm(n) + '_bak'), mir = LS && LS.getItem(PRE + nm(n) + '_m'), c = [];
  for (const [src, s] of [['main', main], ['mirror', mir], ['backup', bak]]) if (s) { const S = decode(s); if (S) c.push({ S, src }); }
  c.sort((a, b) => b.S.txn - a.S.txn); const any = !!(main || bak || mir); if (!c.length) return { S: null, broken: any }; return { S: c[0].S, src: c[0].src, broken: !!main && !decode(main) };
}
export const flushSaves = () => chain;
export function deleteSlot(n) { chain = chain.then(() => del([nm(n), nm(n) + '_bak', nm(n) + '_m'])); return chain; }

// ---------- settings live apart from profiles
export const DEFAULTS = { lang: null, sfx: 70, music: 45, amb: 50, quality: 'high', reduce: false, numbers: true, speed: 1, slot: 0, last: -1 };
export function loadSettings() {
  let o = {}; try { o = JSON.parse((LS || window.localStorage).getItem(PRE + 'settings')) || {}; } catch (e) { o = {}; } const D = Object.assign({}, DEFAULTS), pct = (v, d) => (typeof v === 'number' && v >= 0 && v <= 100 ? Math.round(v) : d);
  D.lang = o.lang === 'tr' || o.lang === 'en' ? o.lang : null; for (const k of ['sfx', 'music', 'amb']) D[k] = pct(o[k], D[k]); if (['low', 'medium', 'high'].includes(o.quality)) D.quality = o.quality; D.reduce = typeof o.reduce === 'boolean' ? o.reduce : (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  D.numbers = o.numbers !== false; D.speed = o.speed === 2 ? 2 : 1; D.last = [0, 1, 2].includes(o.last) ? o.last : -1; return D;
}
export function saveSettings(o) { try { (LS || window.localStorage).setItem(PRE + 'settings', JSON.stringify(o)); } catch (e) { store.lastError = String(e); } }

// ---------- one writer per slot across tabs
const ME = Math.random().toString(36).slice(2) + Date.now().toString(36); let held = -1, beat = 0;
const lk = (n) => PRE + 'lock' + n;
const readLock = (n) => { try { return JSON.parse(LS.getItem(lk(n))) || null; } catch (e) { return null; } };
export function lockFree(n) { if (!LS) return true; const l = readLock(n); return !l || l.id === ME || Date.now() - l.t > 7000; }
export function takeLock(n) { held = n; if (!LS) return; try { LS.setItem(lk(n), JSON.stringify({ id: ME, t: Date.now() })); } catch (e) { store.lastError = String(e); } clearInterval(beat); beat = setInterval(() => { if (stillMine()) try { LS.setItem(lk(held), JSON.stringify({ id: ME, t: Date.now() })); } catch (e) { store.lastError = String(e); } }, 2000); }
export function stillMine() { if (held < 0 || !LS) return true; const l = readLock(held); return !l || l.id === ME; }
export function dropLock() { clearInterval(beat); if (held >= 0 && LS && stillMine()) LS.removeItem(lk(held)); held = -1; }
export function onLockLost(fn) { window.addEventListener('storage', (e) => { if (held >= 0 && e.key === lk(held) && !stillMine()) { clearInterval(beat); fn(); } }); }
