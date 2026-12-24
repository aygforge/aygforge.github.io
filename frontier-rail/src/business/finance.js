// Loans, daily fixed costs, valuation, liquidity and the rescue / bankruptcy path.
import { LOANS, TRAINS, DEPOTS } from '../data/registries.js';
import { post, postR, diffOf, opProfit, window, sumCat, reconcile, pruneReceipts } from './ledger.js';
import { edgeUpkeep, nodeUpkeep } from '../rail/build.js';
import { saleValue, ageY, consistOf, newDay } from '../operations/ops.js';
import { DAY, dayOf } from '../core/util.js';
const fail = (err, x) => ({ ok: false, err, ...x });
export function fixedCosts(S, co) { // cents per day
  const c = S.cos[co], f = diffOf(S, co).fix, r = c.res; let infra = 0, station = 0, depot = 0, fleet = 0, act = 0; const infM = (r.I3 ? 0.94 : 1) * (r.I6 ? 0.92 : 1);
  for (const id in S.edges) if (S.edges[id].owner === co) infra += edgeUpkeep(S, S.edges[id]); for (const id in S.nodes) { const n = S.nodes[id]; if (n.owner === co) { if (n.t === 'st') station += nodeUpkeep(n); else infra += nodeUpkeep(n); } }
  for (const id in S.depots) if (S.depots[id].owner === co) depot += DEPOTS[S.depots[id].lvl].cost * 0.0012; for (const t of Object.values(S.trains)) if (t.co === co) { fleet += consistOf(t.model, t.wag).cost * 0.00045 * Math.min(1.6, 1 + 0.04 * ageY(S, t)); if (t.st !== 'park' && !t.paused) act++; }
  const k = v => Math.round(v * 100 * f); return { infra: k(infra * infM), station: k(station), depot: k(depot), fleet: k(fleet * (r.M3 ? 0.94 : 1)), staff: k(280 + 45 * act) };
}
export function dailyFinance(S) {
  const day = dayOf(S.tick) - 1;
  for (const co in S.cos) {
    const c = S.cos[co]; if (c.bust) continue; const f = fixedCosts(S, co); for (const k in f) post(S, co, k, -f[k], 'fx:' + k + ':' + day, null);
    const net = 0; for (const id in S.routes) { const r = S.routes[id]; if (r.co !== co) continue; }
    for (const id in S.edges) { const e = S.edges[id]; if (e.owner !== co) continue; e.cond = c.cash < 0 ? Math.max(20, Math.round((e.cond - 0.8) * 10) / 10) : Math.min(100, Math.round((e.cond + 1.5) * 10) / 10); e.wait = [0, e.wait[0]]; }
    c.h.push({ day, cash: c.cash, ...c.d }); if (c.h.length > 365) { const o = c.h.shift(); const m = 'M' + Math.floor(o.day / 30); const a = (c.arc[m] = c.arc[m] || {}); for (const k in o) if (k !== 'day' && k !== 'cash') a[k] = (a[k] || 0) + o[k]; } c.d = {}; c.dh.push(c.dd); if (c.dh.length > 90) c.dh.shift(); c.dd = compDay();
    c.neg = c.cash < 0 ? c.neg + 1 : 0; void net; if (c.neg === 7 && !c.ai) { S.news.push({ t: S.tick, k: 'rescue', co, a: {} }); S.ask = 'rescue'; } if (c.neg >= 30) bankrupt(S, co);
  }
  for (const id in S.routes) { const r = S.routes[id]; r.h.push(r.d); if (r.h.length > 90) r.h.shift(); r.d = newDay(); let on = 0, ot = 0; for (const d of r.h.slice(-7)) { on += d.on; ot += d.ot; } const rel = on ? Math.round(ot / on * 100) / 100 : r.rel; r.rel = rel; }
  for (const t of Object.values(S.trains)) t.cond = Math.max(5, Math.round((t.cond - 0.04) * 1e6) / 1e6);
  S.deals = S.deals.filter(d => d.until > S.tick || (S.news.push({ t: S.tick, k: 'dealEnd', co: d.user, a: { co: d.owner } }), false)); reconcile(S); pruneReceipts(S); S.rev++; S.svcRev++;
}
export const compDay = () => ({ pax: 0, pkm: 0, on: 0, ot: 0, kg: 0, tkm: 0, bon: 0, bot: 0 });
function bankrupt(S, co) { const c = S.cos[co]; if (c.ai) { liquidateAI(S, co); return; } if (S.over) return; c.bust = true; S.over = { why: 'bankrupt', t: S.tick }; }
function liquidateAI(S, co) { const c = S.cos[co]; c.frozen = true; for (const t of Object.values(S.trains)) if (t.co === co && t.route) t.leave = true; for (const id in S.routes) if (S.routes[id].co === co) S.routes[id].on = false; }
export function assets(S, co) { let v = 0; for (const id in S.edges) if (S.edges[id].owner === co) v += S.edges[id].capex * (0.55 + 0.45 * S.edges[id].cond / 100); for (const id in S.nodes) if (S.nodes[id].owner === co) v += (S.nodes[id].capex || 0) * 0.9; for (const id in S.depots) if (S.depots[id].owner === co) v += S.depots[id].capex * 0.9; for (const t of Object.values(S.trains)) if (t.co === co) v += saleValue(S, t) / 0.6 * 0.95; return Math.round(v); }
export const debt = (S, co) => S.cos[co].loans.reduce((a, l) => a + l.left, 0) / 100;
export const equity = (S, co) => Math.round(S.cos[co].cash / 100 + assets(S, co) + S.cos[co].esc / 100 - debt(S, co));
export const loanDef = id => LOANS.find(l => l.id === id);
export function loanOffer(S, co, id) {
  const c = S.cos[co], l = loanDef(id), eq = equity(S, co), d = debt(S, co), w = window(c, 30, false), pr = opProfit(w) / 100, inst = l.sum / l.months + l.sum * l.rate / 1200; let err = null;
  if (c.lic < l.lic) err = 'license'; else if (S.scn && S.scn.noLoan) err = 'locked'; else if (l.rescue ? c.neg < 7 : c.neg >= 7) err = l.rescue ? 'notNeeded' : 'negCash'; else if (l.rescue && c.rescued) err = 'once'; else if (c.loans.some(x => x.k === id)) err = 'active'; else if (!l.rescue && (d + l.sum > eq * 0.75 || d + l.sum > 3000000)) err = 'equity'; else if (id === 'L2' && !(w.days >= 30 && pr > 0)) err = 'profit30'; else if (id === 'L3' && !(w.days >= 30 && pr > inst * 1.5 && eq > 0)) err = 'profit30';
  let tot = 0, open = l.sum; for (let i = 0; i < l.months; i++) { tot += open * l.rate / 1200; open -= l.sum / l.months; } return { ...l, err, inst: Math.round(inst), interest: Math.round(tot) };
}
export function takeLoan(S, co, { id }) { const o = loanOffer(S, co, id); if (o.err) return fail(o.err); const k = 'l' + S.nid++; S.cos[co].loans.push({ id: k, k: id, sum: o.sum * 100, left: o.sum * 100, rate: o.rate, n: o.months, paid: 0, t: S.tick }); if (o.rescue) S.cos[co].rescued = true; postR(S, co, 'loan', o.sum, 'loan:' + k); if (S.ask === 'rescue') S.ask = null; return { ok: true, id: k }; }
export function repayLoan(S, co, { id }) { const c = S.cos[co], l = c.loans.find(x => x.id === id); if (!l) return fail('loan'); if (c.cash < l.left) return fail('cash', { cost: l.left / 100 }); post(S, co, 'repay', -l.left, 'loanc:' + id); c.k.repaid += l.left; c.loans.splice(c.loans.indexOf(l), 1); return { ok: true }; }
export function monthlyLoans(S) { const m = Math.floor(dayOf(S.tick) / 30); for (const co in S.cos) { const c = S.cos[co]; for (const l of c.loans.slice()) { const int = Math.round(l.left * l.rate / 1200), p = Math.min(l.left, Math.ceil(l.sum / l.n)); post(S, co, 'interest', -int, 'loani:' + l.id + ':' + m); post(S, co, 'repay', -p, 'loanp:' + l.id + ':' + m); l.left -= p; l.paid++; c.k.repaid += p; if (l.left <= 0) c.loans.splice(c.loans.indexOf(l), 1); } } }
export function opexPerDay(S, co) { const c = S.cos[co], n = Math.min(7, c.h.length); if (!n) { const f = fixedCosts(S, co); return Object.values(f).reduce((a, b) => a + b, 0) / 100; } return -sumCat(window(c, n, false), 'opex') / n / 100; }
export function liquidityWarn(S, co, cost) { return S.cos[co].cash / 100 - cost < opexPerDay(S, co) * 14; }
export { DAY, TRAINS };
