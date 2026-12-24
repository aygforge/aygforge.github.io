// Licences, regions and research.
import { LICENSES, REGIONS, RESEARCH, resById, regById, CITIES, FACILITIES } from '../data/registries.js';
import { postR, canPay, window, opProfit } from './ledger.js';
const fail = (err, x) => ({ ok: false, err, ...x });
export function servedCities(S, co) { const o = []; for (const c of CITIES) { let p = 0, k = 0; const q = S.city[c.id]; for (const d of [...q.h, q.d]) { p += d.by[co] || 0; k += d.fby[co] || 0; } if (p >= 30 || k >= 30000) o.push(c.id); } return o; }
export const servedSites = (S, co) => FACILITIES.filter(f => (S.fac[f.id].by[co] || 0) >= 10000).map(f => f.id);
export function ontime(S, co, days, trips) { let on = 0, ot = 0; for (const d of [...S.cos[co].dh.slice(-days), S.cos[co].dd]) { on += d.on + d.bon * 10; ot += d.ot + d.bot * 10; } let tr = 0; if (trips) for (const r of Object.values(S.routes)) if (r.co === co) for (const d of [...r.h.slice(-days), r.d]) tr += d.trips; return { pct: on ? ot / on * 100 : 0, n: on, trips: tr }; }
export function nextLicense(S, co) { const c = S.cos[co]; return c.lic >= 6 ? null : c.lic + 1; }
export function licenseList(S, co) { // checklist with real counters
  const l = nextLicense(S, co); if (!l) return []; const d = LICENSES[l], c = S.cos[co], o = []; const add = (k, v, g) => o.push({ k, v, g, ok: v >= g });
  add('pax', c.k.pax, d.pax); add('t', Math.floor(c.k.kg / 1000), d.t); if (d.routes) add('routes', Object.values(S.routes).filter(r => r.co === co && r.on && r.h.concat(r.d).some(x => x.trips > 1)).length, d.routes); if (d.contracts) add('contracts', c.k.con, d.contracts); if (d.good7) { const w = window(c, 7, false); add('good7', w.days >= 7 && opProfit(w) > 0 ? 1 : 0, 1); } if (d.cities) add('cities', servedCities(S, co).length, d.cities);
  if (d.ot7) add('ot7', Math.round(ontime(S, co, 7).pct), d.ot7); if (d.ot30) add('ot30', Math.round(ontime(S, co, 30).pct), d.ot30); if (d.profit30) { const w = window(c, 30, false); add('profit30', w.days >= 30 && opProfit(w) > 0 ? 1 : 0, 1); } add('cash', Math.floor(c.cash / 100), d.cost); return o;
}
export function frontier(S, co) { // lockable neighbour regions, C01 order first, BFS adjacency
  const own = S.cos[co].regs; return REGIONS.filter(r => !own.includes(r.id) && own.some(o => regById[o].adj.includes(r.id))).map(r => r.id); }
export function buyLicense(S, co, { region }) {
  const l = nextLicense(S, co); if (!l) return fail('already'); if (!licenseList(S, co).every(x => x.ok)) return fail('notReady'); const f = frontier(S, co); if (!region) region = f[0]; if (!f.includes(region)) return fail('notAdjacent'); if (S.cos[co].ai && !S.open.includes(region)) return fail('regionLocked');
  postR(S, co, 'license', -LICENSES[l].cost, 'lic:' + l); const c = S.cos[co]; c.lic = l; c.regs.push(region); if (!c.ai && !S.open.includes(region)) { S.open.push(region); S.popRev++; S.svcRev++; } if (!c.ai) S.news.push({ t: S.tick, k: 'license', co, a: { lic: l, reg: region } }); return { ok: true };
}
export function resState(S, co, id) { const r = resById[id], c = S.cos[co]; if (c.res[id]) return 'owned'; if (c.lic < r.lic) return 'license'; if (r.n > 1 && !c.res[r.br + (r.n - 1)]) return 'prev'; return canPay(S, co, r.cost) ? 'ready' : 'cash'; }
export function buyResearch(S, co, { id }) { if (!resById[id]) return fail('anchor'); const s = resState(S, co, id); if (s !== 'ready') return fail(s === 'owned' ? 'already' : s, { cost: resById[id].cost }); postR(S, co, 'research', -resById[id].cost, 'res:' + id); S.cos[co].res[id] = S.tick; S.svcRev++; return { ok: true }; }
export const resCount = (S, co) => Object.keys(S.cos[co].res).length;
export { RESEARCH, canPay };
