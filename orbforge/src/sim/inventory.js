// Units, reserve, inbox and classic merge. Every mutation is all-or-nothing.
import { CFG } from '../core/config.js';
import { UNIT_BY_KEY } from '../data/units.js';
import { makeAgg } from './synergy.js';

export const agg = run => makeAgg(run.passives);
export const field = run => run.units.filter(u => u.loc === 'field');
export const reserve = run => run.units.filter(u => u.loc === 'reserve');
export const inbox = run => run.units.filter(u => u.loc === 'inbox');
export function fieldCap(run) {
  const base = CFG.eco.fieldBase + run.fieldPaid + (run.flags.roles3 ? agg(run)('roles3Field') : 0);
  const cap = Math.min(CFG.eco.fieldMax, base); return run.rules && run.rules.maxField ? Math.min(run.rules.maxField, cap) : cap;
}
// anchors that may be used: scenario limits reduce the unit count, not the choice of anchors
export function openSlots(run) { return Math.max(CFG.eco.fieldBase, Math.min(CFG.eco.fieldMax, CFG.eco.fieldBase + run.fieldPaid + (run.flags.roles3 ? agg(run)('roles3Field') : 0))); }
export function reserveCap(run) { const a = agg(run); return CFG.eco.reserveBase + run.reservePaid * 2 + a('reserveCap') + (run.flags.els6 ? a('els6Reserve') : 0); }
const fail = err => ({ ok: false, err });
export function addUnit(run, key, star, temp) {
  if (!UNIT_BY_KEY[key]) return null;
  const u = { iid: 'u' + (run.nextUid++), key, star, slot: null, loc: reserve(run).length < reserveCap(run) ? 'reserve' : 'inbox', temp: temp || null };
  run.units.push(u); return u;
}
export function drainInbox(run) { // inbox flows into free reserve places, never the other way round
  let n = 0; for (const u of inbox(run)) if (reserve(run).length < reserveCap(run)) { u.loc = 'reserve'; n++; } return n;
}
export function refreshFlags(run) {
  const f = field(run), a = agg(run);
  if (a('roles3Field') && new Set(f.map(u => u.key.split(':')[0])).size >= 3) run.flags.roles3 = true;
  if (a('els6Reserve') && new Set(f.map(u => u.key.split(':')[1])).size >= 6) run.flags.els6 = true;
}
export function moveUnit(run, iid, loc, slot = null) {
  const u = run.units.find(q => q.iid === iid); if (!u) return fail('gone');
  if (loc === 'field') {
    if (slot === null || slot < 0 || slot >= openSlots(run)) return fail('slot');
    const other = field(run).find(q => q.slot === slot);
    if (other && other.iid === iid) return { ok: true };
    if (!other && u.loc !== 'field' && field(run).length >= fieldCap(run)) return fail('fieldFull');
    if (other) { other.loc = u.loc; other.slot = u.slot; }
    u.loc = 'field'; u.slot = slot; refreshFlags(run); drainInbox(run); return { ok: true, swapped: !!other };
  }
  if (loc === 'reserve') {
    if (u.loc === 'reserve') return { ok: true };
    if (reserve(run).length >= reserveCap(run)) return fail('reserveFull');
    u.loc = 'reserve'; u.slot = null; drainInbox(run); return { ok: true };
  }
  return fail('loc');
}
export function mergeGroups(run, scope = 'all') { // groups of 3+ identical role+element+star
  const m = {}; for (const u of run.units) { if (scope === 'reserve' && u.loc === 'field') continue; if (u.star >= 5) continue; if (run.rules && run.rules.maxStar && u.star >= run.rules.maxStar) continue; (m[u.key + '*' + u.star] = m[u.key + '*' + u.star] || []).push(u); }
  return Object.values(m).filter(g => g.length >= 3).sort((a, b) => b[0].star - a[0].star || (a[0].key < b[0].key ? -1 : 1));
}
export function canMerge(run, ids) {
  if (!Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3) return fail('three');
  const us = ids.map(id => run.units.find(u => u.iid === id)); if (us.some(u => !u)) return fail('gone');
  if (us.some(u => u.key !== us[0].key || u.star !== us[0].star)) return fail('mismatch');
  if (us[0].star >= 5) return fail('max'); if (run.rules && run.rules.maxStar && us[0].star >= run.rules.maxStar) return fail('rule');
  return { ok: true, key: us[0].key, star: us[0].star + 1, us };
}
export function mergeUnits(run, ids, targetId) {
  const c = canMerge(run, ids); if (!c.ok) return c;
  const rank = u => u.loc === 'field' ? 0 : u.loc === 'reserve' ? 1 : 2;
  const t = c.us.find(u => u.iid === targetId) || c.us.slice().sort((a, b) => rank(a) - rank(b))[0];
  const place = { loc: t.loc, slot: t.slot };
  run.units = run.units.filter(u => !ids.includes(u.iid));
  const n = { iid: 'u' + (run.nextUid++), key: c.key, star: c.star, slot: place.slot, loc: place.loc, temp: null };
  run.units.push(n); drainInbox(run); return { ok: true, unit: n };
}
export function sellPrice(run, u) { return Math.floor(CFG.sell[u.star - 1] * (1 + agg(run)('sellPct') / 100)); }
