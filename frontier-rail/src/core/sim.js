// Game state factory, fixed-tick loop and the validated command surface.
import { REGIONS, RIVALS, LIVERIES, DIFF, CORRIDORS } from '../data/registries.js';
import { START_TICK, DAY, dayOf, hash32, hashInt } from './util.js';
import { dispatch } from '../rail/dispatch.js';
import * as B from '../rail/build.js';
import * as O from '../operations/ops.js';
import { hourlyPax, expirePax } from '../operations/pax.js';
import { spoil, disposeStock } from '../operations/freight.js';
import { initWorld, hourlyIndustry, dailyWorld, monthlyGrowth } from '../world/city.js';
import { foldEvents, tickEvents, rollEvent } from '../world/events.js';
import { dailyFinance, monthlyLoans, takeLoan, repayLoan, compDay } from '../business/finance.js';
import { rollOffers, dailyContracts, acceptContract, declineContract, cancelContract } from '../business/contracts.js';
import { buyLicense, buyResearch } from '../business/progress.js';
import { aiDaily, aiOffers, makeDeal, answerDeal } from '../business/ai.js';
import { checkAch } from '../modes/achievements.js';
import { tickTutorial } from '../modes/tutorial.js';
import { setupScenario, checkScenario } from '../modes/scenarios.js';
export const SCHEMA = 1;
export function company(id, name, x) { return { id, name, ai: null, c1: LIVERIES[0][0], c2: LIVERIES[0][1], crest: 0, lic: 1, regs: [], cash: 0, open: 0, sum: 0, d: {}, h: [], arc: {}, dd: compDay(), dh: [], loans: [], esc: 0, res: {}, rep: 50, neg: 0, rn: 0, tn: 0, log: [], acts: [], k: { pax: 0, kg: 0, cargo: {}, con: 0, conP: 0, conF: 0, conX: 0, pass: 0, ekm: 0, hs: 0, bridge: 0, tunT: 0, tunP: 0, heavy: 0, repaid: 0, rfok: 0, degKg: 0, spoil: 0, elDel: 0 }, ...x }; }
const hourStat = () => ({ gen: 0, rail: 0, road: 0, over: 0, lost: 0, done: 0, trips: 0 });
export function hydrate(S) { Object.defineProperty(S, 'tl', { value: Object.values(S.trains), enumerable: false, writable: true, configurable: true }); return S; }
export function newGame(o = {}) {
  const seed = (o.seed === undefined ? 1 : o.seed) | 0, region = o.region || 'C01', diff = o.diff || 'normal', mode = o.scenario ? 'scenario' : 'sandbox';
  const S = { v: SCHEMA, seed, tick: START_TICK, nid: 1, rev: 1, svcRev: 1, popRev: 1, day0: 0, mode, diff, me: 'me', start: region, open: [region], rng: { world: hashInt(seed, 1), eco: hashInt(seed, 2), events: hashInt(seed, 3), ai: hashInt(seed, 4) }, nodes: {}, edges: {}, depots: {}, routes: {}, trains: {}, coh: {}, batch: {}, jobs: [], cos: {}, city: {}, fac: {}, cons: [], conLast: {}, ev: [], evLast: {}, evReg: {}, deals: [], rcpt: {}, news: [], ach: {}, seen: {}, hour: hourStat(), tot: hourStat(), stat: { resolved: 0, xfer: 0, frx: 0, delKg: {}, lostKg: {} }, tut: null, scn: null, over: null, ask: null, askDeal: null, wx: null };
  hydrate(S); foldEvents(S); initWorld(S); const cash = DIFF[diff].cash * 100, lv = LIVERIES[o.liv || 0];
  S.cos.me = company('me', (o.name || 'Frontier Rail').slice(0, 24), { cash, open: cash, c1: lv[0], c2: lv[1], crest: o.crest || 0, regs: [region], hq: 1 });
  const nR = o.rivals === undefined ? 2 : o.rivals; for (let i = 0; i < nR; i++) { const r = RIVALS[(i + (nR < 4 ? Math.abs(seed) : 0)) % 4]; S.cos[r.id] = company(r.id, r.name, { ai: r.id, cash: 240000000, open: 240000000, c1: r.c1, c2: r.c2, crest: r.crest, regs: [region] }); }
  if (o.tutorial && region === 'C01' && !o.scenario) S.tut = { on: true, i: 0 };
  if (o.scenario) setupScenario(S, o.scenario); S.day0 = dayOf(S.tick); return S;
}
export function tick(S) {
  if (S.over) return; S.tick++; const t = S.tick; tickEvents(S); dispatch(S); O.operate(S); if (t % 10 === 0) expirePax(S);
  if (t % 60 === 0) {
    spoil(S); O.hourlyCosts(S); hourlyIndustry(S); hourlyPax(S); for (const k in S.hour) S.tot[k] += S.hour[k]; S.hour = hourStat();
    if (t % DAY === 0) daily(S); if (t % 180 === 0) checkAch(S, S.prof); tickTutorial(S); if (S.scn) checkScenario(S); if (S.news.length > 120) S.news.splice(0, S.news.length - 120);
  }
}
function daily(S) { const d = dayOf(S.tick); dailyContracts(S); dailyWorld(S); dailyFinance(S); if (d % 30 === 0) { monthlyGrowth(S); monthlyLoans(S); } if (d % 2 === 0) rollEvent(S); rollOffers(S); aiDaily(S); aiOffers(S); }
export const CMD = {
  station: (S, c, a) => { const r = B.buildStation(S, c, a); if (r.ok && S.cos[c].hq) { S.cos[c].hq = 0; B.buildDepot(S, c, { n: r.id }, true); } return r; },
  track: B.buildTrack, siding: B.buildSiding, upTrack: B.upgradeEdges, upStation: B.upgradeStation, sellTrack: B.sellEdges, sellStation: B.sellStation, corridor: B.buildCorridor, depot: B.buildDepot, cancelJob: (S, c, a) => B.cancelJob(S, c, a.id),
  buy: O.buyTrain, wagons: O.setWagons, sell: O.sellTrain, assign: O.assignTrain, pause: O.pauseTrain, service: O.orderService, auto: (S, c, { id, on }) => { const t = S.trains[id]; if (!t || t.co !== c) return { ok: false, err: 'train' }; t.auto = !!on; return { ok: true }; },
  route: O.createRoute, editRoute: O.editRoute, delRoute: O.deleteRoute, dispose: disposeStock, loan: takeLoan, repay: repayLoan, accept: acceptContract, decline: declineContract, cancelCon: cancelContract, license: buyLicense, research: buyResearch, deal: makeDeal, answerDeal,
  livery: (S, c, { liv, crest, name }) => { const q = S.cos[c]; if (liv !== undefined) [q.c1, q.c2] = LIVERIES[liv]; if (crest !== undefined) q.crest = crest; if (name) q.name = String(name).slice(0, 24); return { ok: true }; },
  tutorial: (S, c, { on }) => { if (on && S.start !== 'C01') return { ok: false, err: 'locked' }; S.tut = on ? { on: true, i: 0 } : null; tickTutorial(S); return { ok: true }; }, seen: (S, c, { k }) => { S.seen[k] = 1; tickTutorial(S); return { ok: true }; },
  dismissAsk: S => { S.ask = null; return { ok: true }; }, finishScn: S => { if (!S.scn || S.scn.res) return { ok: false, err: 'locked' }; checkScenario(S, true); return { ok: true }; }, freeplay: S => { if (S.scn && S.scn.res) { S.scn.free = true; S.over = null; return { ok: true }; } return { ok: false, err: 'locked' }; },
};
export function cmd(S, name, a = {}, co = 'me') { const f = CMD[name]; if (!f) throw new Error('unknown command ' + name); if (S.over && name !== 'freeplay' && name !== 'finishScn') return { ok: false, err: 'over' }; const r = f(S, co, a); if (r.ok) tickTutorial(S); return r; }
export const serialize = S => { const p = S.prof; delete S.prof; const s = JSON.stringify(S); if (p) S.prof = p; return s; };
export const stateHash = S => { const s = serialize(S); return hash32(s).toString(16).padStart(8, '0') + hash32(s.length + s.slice(s.length >> 1) + s.slice(0, s.length >> 1)).toString(16).padStart(8, '0'); };
export { REGIONS, CORRIDORS };
