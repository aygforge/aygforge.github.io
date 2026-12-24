// 12 authored scenarios: opening network, deadline, medal goals. Counters only move on real deliveries.
import { cityById, REGIONS } from '../data/registries.js';
import { buildStation, previewTrack, buildTrack, buildDepot, buildCorridor, upgradeEdges } from '../rail/build.js';
import { buyTrain } from '../operations/ops.js';
import { DAY, dayOf } from '../core/util.js';
import { geo, findPath } from '../rail/graph.js';
import { window, opProfit, sumCat } from '../business/ledger.js';
import { servedCities } from '../business/progress.js';
const G = (k, g) => ({ k, g });
export const SCENARIOS = [
  { id: 'S01', reg: 'C01', lic: 1, cash: 1.4, days: 10, tr: 'İlk Ray', en: 'First Rail', btr: 'Merkezova ile Çınarlı arasına ilk hattı kurun ve yolcu taşıyın.', ben: 'Build the first line between Central Vale and Plane Grove and carry passengers.', hint: ['C01A', 'C01B'], b: [G('link:C01A:C01B', 1), G('pax', 450)], s: [G('pax', 800)], g: [G('pax', 1100), G('cash', 500000)] },
  { id: 'S02', reg: 'C01', lic: 1, cash: 1.5, days: 12, tr: 'Tahıl Hattı', en: 'Grain Line', btr: 'Silo ve gıda tesisi terminalleri hazır. Rayı döşeyin, tahılı taşıyın.', ben: 'Silo and food plant terminals are ready. Lay track and move the grain.', hint: ['F01A', 'F01B'], b: [G('t:GR:F01B', 600)], s: [G('t:GR:F01B', 950)], g: [G('t:GR:F01B', 1300), G('rmargin', 1)] },
  { id: 'S03', reg: 'C02', lic: 3, cash: 2, days: 18, tr: 'Konteyner Köprüsü', en: 'Container Bridge', btr: 'Kuzey rıhtımından dağıtım merkezine konteyner akışı kurun.', ben: 'Set up a container flow from the north quay to the distribution centre.', hint: ['F02A', 'F02B'], b: [G('t:CT:F02B', 1000)], s: [G('t:CT:F02B', 1600)], g: [G('t:CT:F02B', 2200), G('ot', 80)] },
  { id: 'S04', reg: 'C02', lic: 3, cash: 1.7, days: 14, tr: 'Tatil Ekspresi', en: 'Holiday Express', btr: 'Mavikıyı ve Fener hattı hazır, ama tatilciler tüm bölgeden geliyor.', ben: 'The Blue Coast to Beacon line is ready, but holidaymakers come from the whole region.', hint: ['C02B', 'C02D'], b: [G('role:T', 1800)], s: [G('role:T', 2650)], g: [G('role:T', 3650), G('ot', 85)] },
  { id: 'S05', reg: 'C03', lic: 3, cash: 2.6, days: 20, tr: 'Geçitler', en: 'The Passes', btr: 'Cevher ocağını çelikhaneye bağlayın. Eğime ve tünellere dikkat.', ben: 'Connect the ore mine to the steelworks. Watch the grades and tunnels.', hint: ['F03A', 'F03B'], b: [G('t:OR:', 1400)], s: [G('t:OR:', 2100)], g: [G('t:OR:', 2800), G('solvent', 1)] },
  { id: 'S06', reg: 'C03', lic: 3, cash: 2, days: 18, tr: 'Kar Işığı', en: 'Snowlight', btr: 'Kış turizmini Karçam ile buluşturun; kar hızları düşürebilir.', ben: 'Bring winter tourism to Snowpine; snow may slow the trains.', hint: ['C03B', 'C03F'], b: [G('role:T', 1450), G('ot', 70)], s: [G('role:T', 2050), G('ot', 80)], g: [G('role:T', 2600), G('ot', 85)] },
  { id: 'S07', reg: 'C04', lic: 3, cash: 2.1, days: 20, tr: 'Hasat Dağıtımı', en: 'Harvest Distribution', btr: 'Tahılı paketlemeye, gıdayı Güneşkent’e ulaştırın.', ben: 'Move grain to the packing plant and food on to Suncity.', hint: ['F04A', 'F04C', 'C04C'], b: [G('t:GR:', 1400), G('t:FD:city', 500)], s: [G('t:GR:', 2100), G('t:FD:city', 850)], g: [G('t:GR:', 2700), G('t:FD:city', 1200), G('nospoil', 1)] },
  { id: 'S08', reg: 'C04', lic: 3, cash: 1.8, days: 18, tr: 'Soğuk Zincir', en: 'Cold Chain', btr: 'Soğuk depodan şehirlere bozulmadan teslimat. Lokomotif elektriklidir.', ben: 'Deliver from the cold store to cities intact. The locomotive is electric.', hint: ['F04C', 'F04D', 'C04C'], b: [G('t:RF:city', 450)], s: [G('t:RF:city', 700)], g: [G('t:RF:city', 950), G('ot', 85)] },
  { id: 'S09', reg: 'C05', lic: 4, cash: 2.2, days: 15, tr: 'Yoğun Saat', en: 'Rush Hour', btr: 'Batıgar ile Bilimkent arasında pik saat banliyösü işletin.', ben: 'Run rush-hour commuter trains between West Central and Science City.', hint: ['C05A', 'C05B'], b: [G('pax', 4900), G('ot', 70)], s: [G('pax', 6700), G('ot', 80)], g: [G('pax', 8100), G('ot', 90)] },
  { id: 'S10', reg: 'C05', lic: 5, cash: 4, days: 30, tr: 'Ulusal Ekspres', en: 'National Express', btr: 'Konvansiyonel koridoru yüksek hızlı hatta çevirin ve H1 Horizon işletin.', ben: 'Convert the conventional corridor to high speed and run the H1 Horizon.', hint: ['C05A', 'C05F'], b: [G('hslink:C05A:C05F', 1), G('model:P08', 6700)], s: [G('model:P08', 8950)], g: [G('model:P08', 11200), G('margin', 1)] },
  { id: 'S11', reg: 'C06', lic: 4, cash: 3, days: 25, tr: 'Sıcak Lojistik', en: 'Hot Logistics', btr: 'Limandan gelen çelik ve elektronikle enerji ekipmanı üretimini besleyin, ürünü ihraç edin.', ben: 'Feed the energy plant with steel and electronics from the port and export the product.', hint: ['F06D', 'F06C', 'C06C'], b: [G('t:EN:', 1000)], s: [G('t:EN:', 1500)], g: [G('t:EN:', 2000), G('cond', 45)] },
  { id: 'S12', reg: 'C01', lic: 6, cash: 7, days: 40, all: 1, tr: 'Frontier Ulusal Ağ', en: 'Frontier National Network', btr: 'Altı bölge açık. Ülke çapında şehirlere hizmet verin.', ben: 'All six regions are open. Serve cities across the country.', hint: ['C05A', 'C05F', 'C06F'], b: [G('cities', 12), G('pax', 11200), G('tons', 2000)], s: [G('cities', 15), G('pax', 14550), G('tons', 3000)], g: [G('cities', 18), G('pax', 17900), G('tons', 4000), G('marginp', 10)] },
];
export const scnById = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));
export function setupScenario(S, id) {
  const d = scnById[id], c = S.cos.me; S.start = d.reg; S.open = d.all ? REGIONS.map(r => r.id) : [d.reg]; c.regs = S.open.slice(); c.lic = d.lic; c.cash = c.open = 1e12; c.hq = 0; if (['S04', 'S06'].includes(id)) c.hq = 0;
  const st = (site, fam, lvl = 1) => { const r = buildStation(S, 'me', { site, fam, lvl }, true); if (!r.ok) throw new Error(id + ' ' + site + ' ' + r.err); return r.id; };
  const tr = (a, b, o = {}) => { const p = previewTrack(S, 'me', { a: { n: a }, b: { n: b }, ...o }); if (!p.ok) throw new Error(id + ' track ' + p.err); const { hsReady, ...oo } = o; const q = p.opts.filter(x => x.grade <= (hsReady ? 14 : 24) && (!hsReady || x.minR >= 3.95)).sort((x, y) => x.cost - y.cost)[0] || p.opts.slice().sort((x, y) => x.grade - y.grade)[0]; const r = buildTrack(S, 'me', { a: { n: a }, b: { n: b }, mode: q.mode, ...oo }, true); if (!r.ok) throw new Error(id + ' track ' + r.err); const e = S.edges[r.id]; e.free = 1; e.capex = Math.round(geo(e).L * 12000); return r.id; };
  const buy = (model, at, wag) => { const r = buyTrain(S, 'me', { model, at, wag }, true); if (!r.ok) throw new Error(id + ' train ' + r.err); return r.id; };
  const dep = (n, l = 1) => { for (let i = 0; i < l; i++) buildDepot(S, 'me', { n }, true); };
  S.scn = { id, end: S.tick + d.days * DAY, c: { pax: 0, ot: 0, on: 0, t: {}, role: {}, model: {}, minCond: 100 }, medal: 0, at: {}, res: null, free: false };
  if (id === 'S01') c.hq = 1;
  if (id === 'S02') { const a = st('F01A', 'F'); st('F01B', 'F'); dep(a); S.fac.F01B.loc = 1; }
  if (id === 'S03') { const a = st('F02A', 'F', 2); st('F02B', 'F', 2); dep(a); }
  if (id === 'S04') { const a = st('C02B', 'P', 2), b = st('C02D', 'P', 2); tr(a, b); dep(a); buy('P03', a); }
  if (id === 'S05') { const a = st('F03A', 'F', 2); st('F03B', 'F', 2); dep(a, 2); buy('F03', a, [['HOP', 4]]); const f = S.fac.F03B; f.xin = { FU: 37500 }; f.loc = 1; }
  if (id === 'S06') { const a = st('C03B', 'P', 2); st('C03F', 'P', 2); dep(a, 2); buy('P05', a); }
  if (id === 'S07') { const a = st('F04A', 'F', 2); st('F04C', 'F', 2); st('C04C', 'F', 2); st('C04C', 'P', 1); dep(a); }
  if (id === 'S08') { const a = st('F04C', 'F', 2), b = st('F04D', 'F', 2); tr(a, b, { elec: true }); dep(b, 2); buy('F04', b, [['REF', 4]]); S.fac.F04C.xin = { GR: 200000 }; }
  if (id === 'S09') { const a = st('C05A', 'P', 3), b = st('C05B', 'P', 3); tr(a, b, { elec: true }); dep(a, 2); buy('P06', a); buy('P06', b); }
  if (id === 'S10') { const a = st('C05A', 'P', 3), b = st('C05F', 'P', 3); tr(a, b, { elec: true, hsReady: 1 }); dep(a, 2); }
  if (id === 'S11') { st('F06A', 'F', 2); const b = st('F06D', 'F', 2); st('C06C', 'F', 2); dep(b, 2); buy('F06', b, [['FLAT', 4]]); const e = S.fac.F06D; e.inp.ST = 1000000; e.inp.EL = 300000; e.out.EN = 120000; S.fac.F06C.xout = { ST: 100000, EL: 37500 }; S.fac.F06C.out.ST = 100000; S.fac.F06C.out.EL = 37500; }
  if (id === 'S12') { const a = st('C05A', 'M', 3), b = st('C05F', 'M', 3), f = st('C06F', 'M', 2), x = buildCorridor(S, 'me', { id: 'XC05C06' }, true), y = buildCorridor(S, 'me', { id: 'XC04C05' }, true), g = st('C04C', 'M', 2); tr(a, b, { elec: true, lanes: 2 }); tr(b, x.a, { elec: true }); tr(x.b, f, { elec: true }); tr(g, y.a, { elec: true }); tr(y.b, a, { elec: true }); upgradeEdges(S, 'me', { edges: [x.id, y.id], up: { elec: true } }, true); for (const e of [x.id, y.id]) S.edges[e].free = 1; dep(a, 3); dep(f, 1); buy('P07', a); buy('F07', a, [['BOX', 5]]); }
  c.cash = c.open = Math.round(d.cash * 1e8); c.sum = 0; c.d = {}; S.rcpt = {}; S.news = [];
}
export function onScenario(S, k, e) {
  const x = S.scn; if (x.res || e.co !== S.me) return; const c = x.c;
  if (k === 'pax') { c.pax += e.n; const r = cityById[e.d].role; c.role[r] = (c.role[r] || 0) + e.n; c.model[e.t.model] = (c.model[e.t.model] || 0) + e.n; c.on += e.n; if (e.ot) c.ot += e.n; }
  else { const t = e.kg / 1000, a = [':', ':' + e.dst]; if (cityById[e.dst]) a.push(':city'); if (e.c === 'RF' && !e.intact) return; for (const q of a) { const key = e.c + q; c.t[key] = Math.round(((c.t[key] || 0) + t) * 1000) / 1000; } c.t.all = (c.t.all || 0) + t; c.on += 20; if (e.ot) c.ot += 20; }
}
export function goalVal(S, k) {
  const x = S.scn, c = x.c, C = S.cos.me, p = k.split(':'); switch (p[0]) {
    case 'pax': return c.pax; case 't': return Math.floor(c.t[p[1] + ':' + p[2]] || 0); case 'tons': return Math.floor(c.t.all || 0); case 'role': return c.role[p[1]] || 0; case 'model': return c.model[p[1]] || 0; case 'ot': return c.on ? Math.floor(c.ot / c.on * 100) : 0; case 'cash': return Math.floor(C.cash / 100); case 'solvent': return C.neg === 0 && C.cash >= 0 && !C.bust ? 1 : 0; case 'nospoil': return C.k.degKg === 0 && C.k.spoil === 0 ? 1 : 0; case 'cond': return Math.floor(c.minCond); case 'cities': return servedCities(S, 'me').length;
    case 'rmargin': { let v = 0; for (const r of Object.values(S.routes)) if (r.co === 'me') for (const q of [...r.h, r.d]) v += q.rev - q.cost; return v > 0 ? 1 : 0; }
    case 'margin': return opProfit(window(C, 60)) > 0 ? 1 : 0; case 'marginp': { const w = window(C, 60), r = sumCat(w, 'rev'); return r > 0 ? Math.floor(opProfit(w) / r * 100) : 0; }
    case 'link': case 'hslink': { const n = s => Object.values(S.nodes).filter(q => q.t === 'st' && q.owner === 'me' && q.site === s && q.fam !== 'F'); for (const a of n(p[1])) for (const b of n(p[2])) { const f = findPath(S, a.id, b.id, { co: 'me', pw: 'D', v: 120, grade: 45, len: 0 }); if (f && (p[0] === 'link' || f.steps.every(q => S.edges[q.e].hs))) return 1; } return 0; }
  } return 0;
}
export const goalsOf = (d, m) => { const o = {}; for (const l of [d.b, d.s, d.g].slice(0, m)) for (const x of l) { o[x.k] = Math.max(o[x.k] || 0, x.g); } return Object.entries(o).map(([k, g]) => ({ k, g })); };
export function checkScenario(S, force) {
  const x = S.scn; if (x.res) return; const d = scnById[x.id]; for (const t of S.tl) if (t.co === 'me') x.c.minCond = Math.min(x.c.minCond, t.cond);
  let m = 0; for (const l of [1, 2, 3]) if (goalsOf(d, l).every(q => goalVal(S, q.k) >= q.g)) m = l; else break; if (m > x.medal) { x.medal = m; x.at[m] = S.tick; S.news.push({ t: S.tick, k: 'medal', a: { m } }); }
  if (m === 3 || S.tick >= x.end || force) { x.res = { medal: x.medal, t: S.tick, ok: x.medal > 0, vals: goalsOf(d, 3).map(q => [q.k, goalVal(S, q.k), q.g]) }; S.over = { why: x.medal ? 'scnWin' : 'scnFail', t: S.tick }; }
}
export { dayOf };
