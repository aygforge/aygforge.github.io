// Service contracts: offers from real unmet need, escrow, delivery tracking and one-time settlement.
import { CONTRACTS, conById, CITIES, FACILITIES, cityById, facById, siteById, RECIPES, CITY_USE, ROLE_USE } from '../data/registries.js';
import { post, canPay } from './ledger.js';
import { DAY, rnd, rndInt, clamp, hyp, dayOf } from '../core/util.js';
import { onScenario } from '../modes/scenarios.js';
const fail = (err, x) => ({ ok: false, err, ...x });
const near = (a, b) => hyp(siteById[a].x - siteById[b].x, siteById[a].y - siteById[b].y);
export const limitActive = S => (S.cos[S.me].lic >= 4 ? 6 : 4);
export function rollOffers(S) { // daily
  S.cons = S.cons.filter(k => !(k.st === 'open' && S.tick >= k.exp) && !(k.st === 'done' || k.st === 'fail' ? S.tick - k.end > 10 * DAY : false));
  if (S.scn && S.scn.noCon) return; for (let i = Math.ceil(S.open.length / 2); i > 0; i--) if (S.cons.filter(k => k.st === 'open').length < 12) rollOne(S); // a wider market brings more offers
}
function rollOne(S) { if (rnd(S.rng, 'eco') > 0.55) return;
  const L = []; const cs = CITIES.filter(c => S.open.includes(c.region)), fs = FACILITIES.filter(f => S.open.includes(f.region)), lic = Math.max(...Object.values(S.cos).map(c => c.lic)), ok = s => S.conLast[s] === undefined || dayOf(S.tick) - S.conLast[s] >= 7;
  const pair = (r, maxD) => { const a = cs.filter(c => ok(c.id) && (!r || c.role === r)); if (!a.length) return null; const o = a[rndInt(S.rng, 'eco', a.length)], b = cs.filter(c => c !== o && near(c.id, o.id) < maxD); return b.length ? [o.id, b[rndInt(S.rng, 'eco', b.length)].id] : null; };
  const chain = (src, g, to) => { const A = fs.filter(f => src(f)), B = to.filter(s => ok(s)); const P = []; for (const a of A) for (const b of B) if (a.id !== b && near(a.id, b) < 130 && near(a.id, b) > 5) P.push([a.id, b]); return P.length ? P[rndInt(S.rng, 'eco', P.length)] : null; };
  const mk = (g, f) => RECIPES[f.type].out[g];
  for (const d of CONTRACTS) {
    let x = null; if (d.id === 'K01') { const p = pair(null, 45); x = p && { o: p[0], d: p[1], site: p[1] }; } else if (d.id === 'K02') { const p = pair(rnd(S.rng, 'eco') < 0.5 ? 'P' : 'I', 60); x = p && { site: p[0], any: p[0] }; } else if (d.id === 'K03') { const p = pair('U', 80); x = p && { site: p[0], any: p[0] }; } else if (d.id === 'K04') { const p = pair('T', 80); x = p && { site: p[0], d: p[0] }; } else if (d.id === 'K11' && lic >= 2) { const p = pair(null, 90); x = p && { site: p[0], any: p[0] }; }
    else if (d.kind === 'fr') { const g = d.cargo[d.cargo.length === 1 ? 0 : rndInt(S.rng, 'eco', d.cargo.length)]; const to = d.to === 'city' ? cs.map(c => c.id) : d.to === 'H' ? [...cs.filter(c => c.role === 'H').map(c => c.id), ...fs.filter(f => f.type === 'PORT').map(f => f.id)] : d.to === 'any' ? cs.map(c => c.id) : fs.filter(f => f.type === d.to).map(f => f.id); const need = { RF: 2, CT: 2, AU: 3, EN: 3 }[g] || 1; if (lic < need || (d.cross && S.open.length < 2)) continue; const p = chain(f => mk(g, f), g, to); x = p && { site: p[1], src: p[0], cargo: d.cross ? d.cargo : [g] }; if (x && d.cross && siteById[p[0]].region === siteById[p[1]].region) x = null; if (x && d.cross) x.cross = 1; }
    if (x) L.push([d, x]);
  } if (!L.length) return; const [d, x] = L[rndInt(S.rng, 'eco', L.length)]; S.conLast[x.site] = dayOf(S.tick);
  let cap = d.target; if (d.kind === 'pax') { const p = cityById[x.site].pax * d.days * (d.id === 'K01' ? 0.16 : 0.22); cap = Math.min(cap, p); } else { const s = x.site, c0 = x.cargo[0]; let day = 0; if (cityById[s]) { const c = cityById[s]; for (const g of x.cargo) day += ((CITY_USE[g] || 0) + (ROLE_USE[c.role][g] || 0)) * Math.max(0.25, c.pop / 100); } else { const r = RECIPES[facById[s].type]; day = (r.in[c0] || 0) + ((r.exp || {})[c0] || 0); } const out = x.src ? RECIPES[facById[x.src].type].out[x.cargo[0]] || 60 : 60; cap = Math.min(cap, Math.min(day * (d.days + 2), out * d.days) * 0.6); }
  const f = clamp(cap / d.target, 0, 1); if (f < 0.12) return; const tg = Math.max(d.kind === 'pax' ? 50 : 20, Math.round(d.target * f / 10) * 10), k = Math.max(0.25, tg / d.target), rep = S.cos[S.me].rep;
  S.cons.push({ id: 'k' + S.nid++, k: d.id, st: 'open', t0: S.tick, exp: S.tick + 3 * DAY, days: d.days, target: tg, bonus: Math.round(d.bonus * k * (0.9 + rep / 500) / 100) * 100, dep: Math.round(d.dep * k / 100) * 100, got: 0, ot: 0, n: 0, el: 0, orig: {}, ...x });
}
export function acceptContract(S, co, { id }) { const k = S.cons.find(x => x.id === id); if (!k || k.st !== 'open') return fail('contract'); if (S.cons.filter(x => x.st === 'on' && x.co === co).length >= (S.cos[co].lic >= 4 ? 6 : 4)) return fail('conLimit'); if (!canPay(S, co, k.dep)) return fail('cash', { cost: k.dep }); post(S, co, 'escrow', -k.dep * 100, 'con:' + id + ':in'); S.cos[co].esc += k.dep * 100; k.st = 'on'; k.co = co; k.acc = S.tick; k.end = S.tick + k.days * DAY; return { ok: true }; }
export function declineContract(S, co, { id }) { const k = S.cons.find(x => x.id === id); if (!k || k.st !== 'open') return fail('contract'); S.cons.splice(S.cons.indexOf(k), 1); return { ok: true }; }
export function otPct(k) { return k.n ? Math.round(k.ot / k.n * 100) : 0; }
function check(S, k) { const d = conById[k.k]; if (k.got < k.target) return false; if (d.ot && otPct(k) < d.ot) return false; if (d.origins && Object.keys(k.orig).length < d.origins) return false; if (d.green && k.el / Math.max(1, k.got) * 100 < d.green) return false; return true; }
function finish(S, k, ok) { const c = S.cos[k.co], d = conById[k.k]; k.st = ok ? 'done' : 'fail'; k.fin = S.tick; const part = k.got / k.target, lose = ok ? 0 : part > 0.5 ? 0.5 : 1; const back = Math.round(k.dep * 100 * (1 - lose)); c.esc -= k.dep * 100; if (back) post(S, k.co, 'escrow', back, 'con:' + k.id + ':out'); if (ok) post(S, k.co, 'bonus', k.bonus * 100, 'con:' + k.id + ':bonus'); c.rep = clamp(c.rep + (ok ? 3 + Math.round(otPct(k) / 50) : -4 - Math.round((1 - part) * 4)), 0, 100); if (ok) { c.k.con++; if (d.kind === 'pax') c.k.conP++; else c.k.conF++; } else c.k.conX++; k.end = Math.max(k.end, S.tick); if (!c.ai) S.news.push({ t: S.tick, k: ok ? 'conDone' : 'conFail', co: k.co, a: { con: k.k, v: ok ? k.bonus : k.dep * lose } }); }
export function dailyContracts(S) { for (const k of S.cons) if (k.st === 'on') { if (check(S, k)) finish(S, k, true); else if (S.tick >= k.end) finish(S, k, false); } }
export function cancelContract(S, co, { id }) { const k = S.cons.find(x => x.id === id && x.co === co && x.st === 'on'); if (!k) return fail('contract'); finish(S, k, false); return { ok: true }; }
export function onPax(S, e) {
  for (const k of S.cons) { if (k.st !== 'on' || k.co !== e.co) continue; const d = conById[k.k]; if (d.kind !== 'pax') continue; if (d.svc && e.kind !== d.svc) continue; if (k.k === 'K01' && !((e.o === k.o && e.d === k.d) || (e.o === k.d && e.d === k.o))) continue; if (k.k === 'K03' ? cityById[e.o].role !== 'U' && cityById[e.d].role !== 'U' : k.any && e.o !== k.any && e.d !== k.any) continue; if (k.k === 'K04' && e.d !== k.d) continue; k.got += e.n; k.n += e.n; if (e.ot) k.ot += e.n; k.el += Math.round(e.el * e.n); if (d.origins) k.orig[e.o] = 1; if (check(S, k)) finish(S, k, true); }
  if (S.scn) onScenario(S, 'pax', e);
}
export function onFreight(S, e) {
  let left = e.kg / 1000; for (const k of S.cons) { if (left <= 0 || k.st !== 'on' || k.co !== e.co || !k.cargo || !k.cargo.includes(e.c)) continue; const d = conById[k.k]; if (k.site !== e.dst && !(d.to === 'any' && !k.src)) continue; if (k.cross && siteById[e.src].region === siteById[e.dst].region) continue; if (d.intact && !e.intact) continue; k.got = Math.round((k.got + left) * 1000) / 1000; k.n++; if (e.ot) k.ot++; left = 0; if (check(S, k)) finish(S, k, true); }
  if (S.scn) onScenario(S, 'fr', e);
}
