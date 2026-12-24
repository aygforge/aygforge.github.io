// Double-checked cash journal. All amounts are integer cents; every receipt key is unique per company.
import { DIFF } from '../data/registries.js';
export const CATS = {
  rev: ['pax', 'freight', 'bonus', 'access'], opex: ['energy', 'wait', 'fleet', 'infra', 'station', 'depot', 'staff', 'service', 'handling', 'toll', 'penalty'],
  inv: ['capex', 'sale', 'license', 'research'], fin: ['loan', 'repay', 'interest', 'escrow', 'setup'],
};
export const diffOf = (S, co) => (S.cos[co].ai || S.mode !== 'sandbox' ? DIFF.normal : DIFF[S.diff]);
export const infraMul = (S, co) => diffOf(S, co).infra;
export function post(S, co, cat, cents, src, ref) {
  cents = Math.round(cents); const c = S.cos[co]; if (!Number.isFinite(cents)) throw new Error('ledger: non-finite ' + cat);
  if (src) { const k = co + '|' + cat + '|' + src; if (S.rcpt[k] !== undefined) return false; S.rcpt[k] = S.tick; }
  if (!cents) return true; c.cash += cents; c.sum += cents; c.d[cat] = (c.d[cat] || 0) + cents;
  if (ref && ref.route && S.routes[ref.route]) { const r = S.routes[ref.route]; if (CATS.rev.includes(cat)) r.d.rev += cents; else if (CATS.opex.includes(cat)) r.d.cost -= cents; }
  if (!c.ai && Math.abs(cents) >= 500000 || cat === 'bonus' || cat === 'penalty') { c.log.push([S.tick, cat, cents]); if (c.log.length > 60) c.log.shift(); }
  return true;
}
export const postR = (S, co, cat, r, src, ref) => post(S, co, cat, Math.round(r) * 100, src, ref);
export const canPay = (S, co, r) => S.cos[co].cash >= r * 100 && S.cos[co].cash > 0;
export const sumCat = (d, k) => CATS[k].reduce((a, c) => a + (d[c] || 0), 0);
export const opProfit = d => sumCat(d, 'rev') + sumCat(d, 'opex');
export function window(c, n, incToday = true) { // aggregated categories over the last n closed days (+today)
  const o = {}; const hs = c.h.slice(-n); if (incToday) hs.push(c.d); for (const d of hs) for (const k in d) if (k !== 'day' && k !== 'cash') o[k] = (o[k] || 0) + d[k]; o.days = hs.length; return o;
}
export function pruneReceipts(S) { const lim = S.tick - 2880; for (const k in S.rcpt) if (S.rcpt[k] < lim && !/\|(con|lic|res|loan|st|dep|ach)/.test(k)) delete S.rcpt[k]; }
export function reconcile(S) { for (const id in S.cos) { const c = S.cos[id]; if (c.open + c.sum !== c.cash) throw new Error('ledger mismatch ' + id); } return true; }
