// Double-buffered local save. Two slots are written alternately; the newest slot with a valid checksum wins.
import { MAPS, MAP_IDS, ORE_IDX, ITEMS, ITEM_CAP, STAT_IDS, QUESTS, PERKS, ACHIEVEMENTS, OILS } from '../data/catalog.js';
import { hashStr } from './rng.js';
import { newProfile, maxHp, tankCap } from './economy.js';

export const KEY = 'af_v1';
const num = (v, lo, hi, def) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def);
const int = (v, lo, hi, def) => Math.floor(num(v, lo, hi, def));

export function encode(S, seq) { const data = JSON.stringify(S); return JSON.stringify({ seq, sum: hashStr(data), data }); }
export function decode(raw) { try { const b = JSON.parse(raw); if (!b || typeof b.data !== 'string' || hashStr(b.data) !== b.sum) return null; const S = migrate(JSON.parse(b.data)); return S ? { seq: int(b.seq, 0, 1e15, 0), S } : null; } catch { return null; } }

/** Repairs or rejects a raw profile: unknown ids dropped, numbers finite and non-negative, levels in range. */
export function migrate(p) {
  if (!p || typeof p !== 'object' || p.schema !== 1) return null;
  const S = newProfile(int(p.seedBase, 0, 2 ** 32, 1)), oreMap = (o) => { const r = {}; for (const k in o || {}) if (k in ORE_IDX) r[k] = int(o[k], 0, 1e9, 0); return r; };
  S.coin = int(p.coin, 0, 1e9, 0); S.runSeq = int(p.runSeq, 0, 1e9, 0); S.lastCommitted = int(p.lastCommitted, 0, S.runSeq, 0);
  for (const m of MAP_IDS) {
    const a = S.ships[m], b = (p.ships || {})[m] || {}; a.owned = m === 'reef' || b.owned === true;
    for (const k of STAT_IDS) a.lv[k] = int((b.lv || {})[k], 1, 10, 1);
    a.hp = a.owned ? num(b.hp, 0, maxHp(S, m), maxHp(S, m) * 0.1) : 0; a.fuel = num(b.fuel, 0, tankCap(S, m), 0);
    for (const it of ITEMS) { const n = int((b.items || {})[it.id], 0, ITEM_CAP, 0); if (n) a.items[it.id] = n; }
    for (const k of ['prep', 'active']) { const v = Array.isArray(b[k]) ? b[k] : []; for (let i = 0; i < 2; i++) { const it = ITEMS.find((x) => x.id === v[i] && x.slot === k); a[k][i] = it && a.items[it.id] && a[k][0] !== it.id ? it.id : null; } }
    const ids = QUESTS[m].map((q) => q.id), q = (p.quests || {})[m] || {}; S.quests[m].done = [...new Set(q.done || [])].filter((x) => ids.includes(x));
    for (const id of ids) if (q.prog && id in q.prog) S.quests[m].prog[id] = num(q.prog[id], 0, 1e6, 0);
    for (const id of S.quests[m].done) S.ledger[id] = int((p.ledger || {})[id], 0, 1e5, 0) || QUESTS[m].find((x) => x.id === id).coin;
    const r = (p.records || {})[m] || {}; for (const k in S.records[m]) S.records[m][k] = int(r[k], 0, 1e9, 0);
  }
  for (const k of PERKS) S.perks[k] = int((p.perks || {})[k], 0, 1, 0);
  for (const k in S.perkUse) S.perkUse[k] = !!(p.perkUse || {})[k] && S.perks[k] > 0;
  S.pendingPerks = int(p.pendingPerks, 0, 15, 0); S.active = MAP_IDS.includes(p.active) && S.ships[p.active].owned ? p.active : 'reef';
  const c = p.counters || {}; for (const k of ['dives', 'success', 'oil', 'fullCargo', 'gross', 'scrapRuns', 'playTicks', 'loansPaid']) S.counters[k] = int(c[k], 0, 1e12, 0);
  S.counters.sold = oreMap(c.sold); for (const k in c.first || {}) if (k in ORE_IDX) S.counters.first[k] = c.first[k]; for (const o of OILS) if ((c.oils || {})[o.id]) S.counters.oils[o.id] = int(c.oils[o.id], 0, 1e9, 0);
  for (const a of ACHIEVEMENTS) if ((p.ach || {})[a.id]) S.ach[a.id] = int(p.ach[a.id], 1, 1e9, 1);
  if (p.loan && MAP_IDS.includes(p.loan.mapId)) { const total = 20 * MAPS[MAP_IDS.indexOf(p.loan.mapId)].fuel, left = int(p.loan.left, 0, total, total); if (left > 0) S.loan = { mapId: p.loan.mapId, total, left, tries: int(p.loan.tries, 0, 1e6, 0) }; }
  S.prepCost = int(p.prepCost, 0, 1e9, 0); for (const k in S.prepParts) S.prepParts[k] = int((p.prepParts || {})[k], 0, 1e9, 0);
  const ad = p.ad || {}; S.ad = { day: typeof ad.day === 'string' ? ad.day : '', fuel: int(ad.fuel, 0, 9, 0), sale: int(ad.sale, 0, 9, 0), repair: int(ad.repair, 0, 9, 0), receipts: ad.receipts && typeof ad.receipts === 'object' ? ad.receipts : {} };
  S.tutorial = int(p.tutorial, 0, 99, 0); S.finale = int(p.finale, 0, 2, 0);
  const op = p.opts || {}; S.opts = { lang: op.lang === 'en' ? 'en' : 'tr', gfx: op.gfx === 'low' ? 'low' : 'normal', shake: op.shake !== false, vibrate: op.vibrate !== false };
  if (validDive(p.dive, S, false)) S.dive = p.dive; if (!S.dive && S.loan && validDive(p.scrapDive, S, true)) S.scrapDive = p.scrapDive;
  if (p.result && typeof p.result === 'object' && typeof p.result.runId === 'string') S.result = p.result;
  return S;
}
function validDive(d, S, scrap) {
  if (!d || typeof d !== 'object' || !!d.scrap !== scrap || !MAP_IDS.includes(d.mapId) || !S.ships[d.mapId].owned) return false;
  if (!(d.seq > S.lastCommitted && d.seq <= S.runSeq)) return false;
  if (![d.x, d.y, d.fuel, d.hp, d.hpMax, d.fuelCap, d.baseCap, d.tick, d.seed, d.cargoCap, d.dps, d.speed, d.burn].every(Number.isFinite)) return false;
  if (!Array.isArray(d.dug) || !Array.isArray(d.cargo) || d.cargo.length > d.cargoCap || !d.stats || !d.part) return false;
  if (d.cargo.some((c) => !(scrap ? c.o === 'scrap' : c.o in ORE_IDX))) return false;
  d.fuel = num(d.fuel, 0, d.fuelCap, 0); d.hp = num(d.hp, 0, d.hpMax, 0); return true;
}

export function createStore(storage) {
  let seq = 0, mem = {}, persistent = true;
  const get = (k) => { try { return storage ? storage.getItem(k) : mem[k] ?? null; } catch { return mem[k] ?? null; } };
  const set = (k, v) => { mem[k] = v; if (!storage) { persistent = false; return; } try { storage.setItem(k, v); persistent = true; } catch { persistent = false; } };
  return {
    load() { const a = decode(get(KEY + '_a')), b = decode(get(KEY + '_b')); const best = !a ? b : !b ? a : a.seq >= b.seq ? a : b; if (best) seq = best.seq; return best ? best.S : null; },
    save(S) { seq++; set(KEY + (seq % 2 ? '_a' : '_b'), encode(S, seq)); return persistent; },
    wipe() { mem = {}; try { storage && (storage.removeItem(KEY + '_a'), storage.removeItem(KEY + '_b')); } catch { /* storage blocked */ } seq = 0; },
    get persistent() { return persistent; },
  };
}
