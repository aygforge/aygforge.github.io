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
async function putPair(main, bak, str, n) { // the previous good record becomes the backup in the same transaction
  if (DB) { try { const ok = await idb('readwrite', (s, r) => { const l = s.get(dk(n)); l.onsuccess = () => { if (held === n && alien(n, l.result)) { r(false); return; } r(true); const q = s.get(main); q.onsuccess = () => { if (q.result && decode(q.result)) s.put(q.result, bak); s.put(str, main); }; }; }); if (!ok) lose(); return ok; } catch (e) { store.lastError = String(e); } }
  if (LS) { try { const old = LS.getItem(PRE + main); if (old && decode(old)) LS.setItem(PRE + bak, old); LS.setItem(PRE + main, str); return true; } catch (e) { store.lastError = String(e); return false; } }
  if (mem.get(main)) mem.set(bak, mem.get(main)); mem.set(main, str); return true;
}
async function del(ks) { if (DB) { try { await idb('readwrite', (s) => { for (const k of ks) s.delete(k); }); } catch (e) { store.lastError = String(e); } } for (const k of ks) { if (LS) LS.removeItem(PRE + k); mem.delete(k); } }
export function encode(S) { const data = JSON.stringify(S); return JSON.stringify({ v: 1, txn: S.txn, at: S.updated, sum: hashStr(data), data }); }
export function decode(str) { try { const e = JSON.parse(str); if (!e || e.v !== 1 || typeof e.data !== 'string' || hashStr(e.data) !== e.sum) return null; const S = migrate(JSON.parse(e.data)); return checkSave(S) ? S : null; } catch (x) { return null; } }

// Schema 1 (up to 1.0.2) knew one-point tree nodes, resting between fights and a merchant without a town. Nothing earned is taken away.
export function migrate(S) {
  if (S && S.pol) delete S.pol.rest; // up to 1.2.0 camps could be made automatically
  if (S && S.quiver === undefined && S.items) { S.quiver = 'auto'; S.items.arrow_steel = Math.min(9999, (S.items.arrow_steel || 0) + 200); } // up to 1.1.1 arrows ran out without a word: a full quiver to start again
  if (!S || S.schema !== 1 || !S.pol || !S.stat) return S; S.schema = 2; S.seenShop = {}; S.mealT = 0; S.ped = null; S.respecs = 0; S.stat.camp = 0; S.mig = 1;
  const R = S.run; if (R && R.phase !== 'stop' && R.phase !== 'done') { R.f = null; R.next = null; R.phase = 'walk'; R.until = S.tick + 64; } return S;
}

// Shape and bounds. Unknown ids mean the record is not ours or is damaged, so the backup is preferred over guessing.
export function checkSave(S) {
  const num = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b, obj = (o) => o && typeof o === 'object' && !Array.isArray(o), keys = (o, D) => obj(o) && Object.keys(o).every(k => D[k] !== undefined);
  if (!obj(S) || S.schema !== SCHEMA || typeof S.name !== 'string' || S.name.length > 16) return false;
  if (!num(S.lv, 1, MAX_LEVEL) || !num(S.xp, 0, 1e9) || !num(S.gold, 0, 1e12) || !num(S.dust, 0, 1e6) || !num(S.ed, 1, 1e4) || !num(S.tick, 0, 1e13) || !num(S.seen, 0, 1e14)) return false;
  if (!STYLE_IDS.includes(S.path) || !Array.isArray(S.bag) || !Array.isArray(S.inbox) || !Array.isArray(S.pending) || S.bag.length > 400 || !Array.isArray(S.bar) || S.bar.length !== 3) return false;
  if (!S.bar.every(b => b === null || SKILL[b]) || !keys(S.tree, TREE_NODE) || !Object.keys(S.tree).every(k => Number.isInteger(S.tree[k]) && num(S.tree[k], 1, TREE_NODE[k].max)) || !keys(S.pages, PAGE) || !keys(S.nodes, NODE) || !keys(S.quests, QUEST) || !keys(S.mem, MEM) || !keys(S.res, ENEMY)) return false;
  const it = (i) => obj(i) && GEARS[i.b] && num(i.u, 1, 1e9) && num(i.q, 0, 4) && num(i.k, 0, 5) && (i.im === null || IMPRINT[i.im]); if (![...S.bag, ...S.inbox, ...S.pending].every(it)) return false;
  if (new Set([...S.bag, ...S.inbox, ...S.pending].map(i => i.u)).size !== S.bag.length + S.inbox.length + S.pending.length) return false;
  for (const k in S.items) if (!(CONSUMABLE[k] || MATERIAL[k]) || !num(S.items[k], 0, 1e6)) return false;
  if (S.quiver !== 'auto' && !(CONSUMABLE[S.quiver] && CONSUMABLE[S.quiver].kind === 'arrow')) return false;
  for (const k of SLOTS) if (S.eq[k] && !S.bag.some(i => i.u === S.eq[k])) return false;
  if (!obj(S.vit) || !num(S.vit.hp, 0, 1e9 * MU) || !obj(S.rng) || !obj(S.pol) || !obj(S.stat) || !obj(S.mast) || !STYLE_IDS.every(k => S.mast[k] && num(S.mast[k].lv, 1, 50))) return false;
  if (S.run && (!NODE[S.run.node] || !['farm', 'boss', 'chal'].includes(S.run.kind))) return false;
  if (S.ped && (!Array.isArray(S.ped.list) || !S.ped.list.every(i => i === null || it(i)))) return false; return true;
}
const nm = (n) => 'slot' + n;
export function saveSlot(n, S) { const str = encode(S); chain = chain.then(() => putPair(nm(n), nm(n) + '_bak', str, n)).catch(e => { store.lastError = String(e); return false; }); return chain; }
// Last words of a closing page: one step without reading first, so it still lands. localStorage alone can arrive too late for a quick reload.
export function mirrorSlot(n, S) {
  const str = encode(S), k = nm(n) + '_m'; let ok = false; try { if (LS) { LS.setItem(PRE + k, str); ok = true; } } catch (e) { store.lastError = String(e); }
  if (DB && stillMine()) try { const t = DB.transaction('kv', 'readwrite'); t.objectStore('kv').put(str, k); if (t.commit) t.commit(); ok = true; } catch (e) { store.lastError = String(e); } return ok;
}
export async function loadSlot(n) {
  const main = await get(nm(n)), bak = await get(nm(n) + '_bak'), mir = LS && LS.getItem(PRE + nm(n) + '_m'), mdb = DB ? await get(nm(n) + '_m') : null, c = [];
  for (const [src, s] of [['main', main], ['mirror', mir], ['mirror', mdb], ['backup', bak]]) if (s) { const S = decode(s); if (S) c.push({ S, src }); }
  c.sort((a, b) => b.S.txn - a.S.txn); const any = !!(main || bak || mir || mdb); if (!c.length) return { S: null, broken: any }; return { S: c[0].S, src: c[0].src, broken: !!main && !decode(main) };
}
export const flushSaves = () => chain;
export function deleteSlot(n) { chain = chain.then(() => del([nm(n), nm(n) + '_bak', nm(n) + '_m'])); return chain; }

// ---------- settings live apart from profiles
export const DEFAULTS = { lang: null, sfx: 70, music: 45, amb: 50, quality: 'high', reduce: false, numbers: true, speed: 1, slot: 0, last: -1 };
export function loadSettings() { let o = {}; try { o = JSON.parse((LS || window.localStorage).getItem(PRE + 'settings')) || {}; } catch (e) { o = {}; } return cleanSettings(o); }
// The database copy is read once it is open and replaces the first one if it is newer.
export async function newerSettings(cur) { if (!DB) return null; try { const o = JSON.parse(await get('settings')); return o && o.at > (cur.at || 0) ? cleanSettings(o) : null; } catch (e) { return null; } }
function cleanSettings(o) {
  const D = Object.assign({}, DEFAULTS), pct = (v, d) => (typeof v === 'number' && v >= 0 && v <= 100 ? Math.round(v) : d);
  D.lang = o.lang === 'tr' || o.lang === 'en' ? o.lang : null; for (const k of ['sfx', 'music', 'amb']) D[k] = pct(o[k], D[k]); if (['low', 'medium', 'high'].includes(o.quality)) D.quality = o.quality; D.reduce = typeof o.reduce === 'boolean' ? o.reduce : (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  D.numbers = o.numbers !== false; D.speed = o.speed === 2 ? 2 : 1; D.last = [0, 1, 2].includes(o.last) ? o.last : -1; D.at = Number.isFinite(o.at) ? o.at : 0; return D;
}
export function saveSettings(o) {
  o.at = Date.now(); if (DB) idb('readwrite', (s) => { s.put(JSON.stringify(o), 'settings'); }).catch(e => { store.lastError = String(e); }); try { (LS || window.localStorage).setItem(PRE + 'settings', JSON.stringify(o)); } catch (e) { store.lastError = String(e); } }

// ---------- one writer per slot across tabs
const ME = Math.random().toString(36).slice(2) + Date.now().toString(36); let held = -1, beat = 0;
const lk = (n) => PRE + 'lock' + n;
const readLock = (n) => { try { return JSON.parse(LS.getItem(lk(n))) || null; } catch (e) { return null; } };
// localStorage reaches other tabs a moment late, so the binding copy of the lock lives in IndexedDB, whose transactions are ordered across tabs.
// A closing page cannot rely on an asynchronous delete; it leaves a "released" note in localStorage instead.
const rl = (n) => PRE + 'rel' + n, dk = (n) => 'lock' + n, stamp = () => JSON.stringify({ id: ME, t: Date.now() });
const SS = () => { try { return window.sessionStorage; } catch (e) { return null; } }; // survives a reload of the same tab without delay
const gone = (n, id) => { try { return !!((LS && LS.getItem(rl(n)) === id) || (SS() && SS().getItem(rl(n)) === id)); } catch (e) { return false; } };
let onLost = null; const lose = () => { clearInterval(beat); if (held >= 0 && onLost) onLost(); };
const alien = (n, raw) => { let l = null; try { l = JSON.parse(raw); } catch (e) { l = null; } return !!l && l.id !== ME && Date.now() - l.t <= 7000 && !gone(n, l.id); };
export function lockFree(n) { if (!LS) return true; const l = readLock(n); return !l || l.id === ME || Date.now() - l.t > 7000 || gone(n, l.id); }
// A reloaded page may ask before the old page's release has arrived, so a refusal is only final after a short wait.
export async function claimLock(n) { for (let i = 0; ; i++) { if (await tryClaim(n)) return true; if (i >= 10) return false; await new Promise(ok => setTimeout(ok, 90)); } }
async function tryClaim(n) {
  if (!DB) return lockFree(n);
  try { return await idb('readwrite', (s, r) => { const q = s.get(dk(n)); q.onsuccess = () => { if (alien(n, q.result)) r(false); else { s.put(stamp(), dk(n)); r(true); } }; }); } catch (e) { store.lastError = String(e); return true; }
}
function pulse() {
  if (!stillMine()) return; const n = held; try { if (LS) LS.setItem(lk(n), stamp()); } catch (e) { store.lastError = String(e); }
  if (DB) idb('readwrite', (s, r) => { const q = s.get(dk(n)); q.onsuccess = () => { if (alien(n, q.result)) r(false); else { if (held === n) s.put(stamp(), dk(n)); r(true); } }; }).then(ok => { if (!ok && held === n) lose(); }).catch(e => { store.lastError = String(e); });
}
export function takeLock(n) {
  held = n; try { if (LS) { if (gone(n, ME)) { LS.removeItem(rl(n)); if (SS()) SS().removeItem(rl(n)); } LS.setItem(lk(n), stamp()); } } catch (e) { store.lastError = String(e); }
  if (DB) idb('readwrite', (s) => { s.put(stamp(), dk(n)); }).catch(e => { store.lastError = String(e); }); clearInterval(beat); if (LS || DB) beat = setInterval(pulse, 2000);
}
export function stillMine() { if (held < 0 || !LS) return true; const l = readLock(held); return !l || l.id === ME; }
export function dropLock() {
  clearInterval(beat); const n = held, mine = stillMine(); held = -1; if (n < 0 || !mine) return;
  try { if (LS) { LS.removeItem(lk(n)); LS.setItem(rl(n), ME); } } catch (e) { store.lastError = String(e); } try { if (SS()) SS().setItem(rl(n), ME); } catch (e) { store.lastError = String(e); }
  if (DB) try { const t = DB.transaction('kv', 'readwrite'); t.objectStore('kv').delete(dk(n)); if (t.commit) t.commit(); } catch (e) { store.lastError = String(e); } // one step, so it still lands while the page closes
}
export function onLockLost(fn) { onLost = fn; window.addEventListener('storage', (e) => { if (held >= 0 && e.key === lk(held) && !stillMine()) lose(); }); }
