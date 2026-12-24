// 40 achievements evaluated from company counters only.
import { ACHIEVEMENTS, CARGO } from '../data/registries.js';
import { geo } from '../rail/graph.js';
import { window, opProfit } from '../business/ledger.js';
import { servedCities, servedSites, ontime, resCount } from '../business/progress.js';
export function achProgress(S, prof = {}) { // id -> current value
  const c = S.cos[S.me], k = c.k, o = {}; let km = 0, dbl = 0, wire = 0; for (const id in S.edges) { const e = S.edges[id]; if (e.owner !== S.me) continue; const L = geo(e).L; if (!e.free) km += L; if (e.lanes > 1) dbl += L; if (e.elec) wire += L; }
  const w7 = Object.values(S.routes).filter(r => r.co === S.me && r.on && r.h.length >= 7 && r.h.slice(-7).reduce((a, d) => a + d.rev - d.cost, 0) > 0).length, sc = servedCities(S, S.me), stg = Math.max(0, ...sc.map(i => S.city[i].st)), ot = ontime(S, S.me, 30, true), T = Object.values(S.trains).filter(t => t.co === S.me && t.st !== 'park'), w30 = window(c, 30, false), t = g => (k.cargo[g] || 0) / 1000, pr = w30.days >= 30 && opProfit(w30) > 0, med = prof.med || {}, mv = Object.values(med);
  o.A01 = km; o.A02 = k.pax; o.A03 = k.kg / 1000; o.A04 = w7; o.A05 = k.pass; o.A06 = dbl; o.A07 = k.elDel || k.ekm > 0 ? wire : Math.min(wire, 29); o.A08 = k.bridge; o.A09 = k.tunT; o.A10 = k.hs; o.A11 = k.commuter || 0; o.A12 = k.regional || 0; o.A13 = k.pax; o.A14 = k.kg / 1000; o.A15 = t('GR'); o.A16 = t('ST'); o.A17 = t('CT'); o.A18 = k.rfok / 1000; o.A19 = t('AU'); o.A20 = Object.keys(CARGO).filter(g => t(g) >= 100).length;
  o.A21 = stg; o.A22 = stg; o.A23 = ot.trips >= 100 ? ot.pct : Math.min(89, ot.pct); o.A24 = k.con; o.A25 = k.conP; o.A26 = k.conF; o.A27 = k.ekm; o.A28 = T.length && T.every(x => x.cond >= 45) ? T.length : 0; o.A29 = k.heavy; o.A30 = pr ? 1 : 0; o.A31 = c.loans.length ? 0 : k.repaid / 100; o.A32 = resCount(S, S.me); o.A33 = o.A32; o.A34 = S.mode === 'sandbox' ? c.regs.length : 0; o.A35 = S.mode === 'sandbox' ? c.lic : 0; o.A36 = sc.length;
  o.A37 = mv.filter(m => m >= 1).length; o.A38 = mv.filter(m => m >= 3).length; o.A39 = o.A38; o.A40 = (o.A35 >= 6) + (sc.length >= 36) + (servedSites(S, S.me).length >= 24) + (ot.trips >= 300 && ot.pct >= 90) + (pr ? 1 : 0); return o;
}
export function checkAch(S, prof) { const p = achProgress(S, prof), n = []; for (const a of ACHIEVEMENTS) if (S.ach[a.id] === undefined && p[a.id] >= a.goal) { S.ach[a.id] = S.tick; n.push(a.id); S.news.push({ t: S.tick, k: 'ach', a: { ach: a.id } }); } return n; }
