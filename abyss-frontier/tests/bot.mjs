// QA bot. It plays through the public engine only: every coin, block and quest comes from step()/economy actions.
import { DIRS, DT, step, useItem, openRuntime, returnGuide, returnFuel, modifiers, cellOf, wearRate } from '../src/sim/dive.js';
import { T, isOpen, isOre, isOil } from '../src/sim/mapgen.js';
import { ORES, TILE_M, orePrice, mapOf, MAP_IDS, QUESTS, STAT_IDS } from '../src/data/catalog.js';
import * as E from '../src/sim/economy.js';

const DAMAGING = (t) => t !== 'current';
class Heap { constructor() { this.a = []; } push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; } get size() { return this.a.length; } }

function field(d, rt, avoid = true) {
  const g = rt.g, m = modifiers(d), N = g.w * g.h, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), H = new Heap(), full = d.cargo.length >= d.cargoCap;
  if (!rt.dz) { rt.dz = new Uint8Array(N); for (const z of g.zones) if (DAMAGING(z.type)) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) rt.dz[y * g.w + x] = 1; }
  const s = d.y * g.w + d.x; dist[s] = 0; H.push(0, s);
  while (H.size) {
    const [c, i] = H.pop(); if (c > dist[i]) continue; const x = i % g.w, y = (i / g.w) | 0;
    for (const k in DIRS) {
      const nx = x + DIRS[k][0], ny = y + DIRS[k][1]; if (nx < 0 || nx >= g.w || ny < 0 || ny >= g.h) continue; const j = ny * g.w + nx, code = g.t[j];
      if (full && isOre(code)) continue;
      let w = m.burn / m.speed + (isOpen(code) ? 0 : (g.hp[j] / m.dps) * 1.25 * m.burn); if (avoid && rt.dz[j]) w += 6;
      if (c + w < dist[j]) { dist[j] = c + w; prev[j] = i; H.push(c + w, j); }
    }
  }
  return { dist, prev, s };
}
const trace = (f, w, goal) => { const p = []; for (let i = goal; i !== f.s && i >= 0; i = f.prev[i]) p.push([i % w, (i / w) | 0]); return p.reverse(); };

export function playDive(d, plan = {}, hooks = {}) {
  const rt = openRuntime(d), g = rt.g, ev = []; let guard = 0;
  const tick = (dir) => { ev.length = 0; step(d, rt, dir, ev); hooks.tick && hooks.tick(d, rt, ev); if (++guard > 40000) throw new Error('bot stuck ' + d.mapId + ' ' + d.seed); return d.status === 'active'; };
  const goto1 = (x, y) => { const k = Object.keys(DIRS).find((q) => DIRS[q][0] === x - d.x && DIRS[q][1] === y - d.y); while (d.status === 'active' && !(d.x === x && d.y === y && !d.mv)) { if (!tick(d.mv ? null : k)) return false; if (d.blocked === 'full') return false; } return d.status === 'active'; };
  const home = () => { while (d.status === 'active') { const gd = returnGuide(d, rt); if (!gd) return; if (!gd.len) { tick('u'); continue; } const [x, y] = gd.path[1]; if (!goto1(x, y)) return; } };
  const homeCost = () => returnFuel(d, returnGuide(d, rt));
  const margin = plan.margin ?? 0.06;
  const spare = () => d.fuel - homeCost() - d.fuelCap * margin;
  const minHp = plan.minHp ?? 0.3;
  const go = (path) => { for (const [x, y] of path) { if (d.status !== 'active') return false; if (spare() < 1.2) return false; if (!plan.lowHp && d.hp / d.hpMax < minHp) return false; if (!goto1(x, y)) return false; } return true; };
  const walkTo = (pick, avoid = true) => { const f = field(d, rt, avoid); let best = -1, bs = Infinity; for (let i = 0; i < f.dist.length; i++) if (f.dist[i] < bs && pick(i, i % g.w, (i / g.w) | 0)) { bs = f.dist[i]; best = i; } if (best < 0) return false; return go(trace(f, g.w, best)); };
  const hzTotal = () => Object.values(d.stats.hz).reduce((a, b) => a + b, 0);
  const soak = (until) => { for (let k = 0; k < 6 && !until() && d.status === 'active'; k++) { if (!walkTo((i, x, y) => rt.dz[i] && y * TILE_M <= (plan.hzDepth ?? 1e9), false)) return; while (d.status === 'active' && !until() && spare() > 1.5) if (!tick(null)) return; } };
  const has = (id) => d.cargo.filter((c) => c.o === id).length;
  const want = { ...(plan.want || {}) };
  const mineLoop = (stop) => {
    while (d.status === 'active' && d.cargo.length < d.cargoCap && !stop()) {
      const f = field(d, rt), back = homeCost(); let best = -1, bs = 0; const m = modifiers(d);
      for (let i = g.w; i < f.dist.length; i++) {
        const code = g.t[i]; if (f.dist[i] === Infinity || rt.dz[i]) continue; const ore = isOre(code), oil = isOil(code); if (!ore && !oil) continue;
        if (f.dist[i] * 1.12 + back + (Math.abs(((i / g.w) | 0) - d.y) * m.burn) / m.speed > d.fuel - d.fuelCap * margin) continue;
        let v; if (ore) { const id = ORES[code - T.ORE].id; v = orePrice(d.mapId, id); if (plan.cheap) v = 40; if (want[id] && has(id) < want[id]) v = v * 4 + 400; } else { const room = d.fuelCap - d.fuel; v = plan.oil && !Object.keys(d.stats.oil).length ? 3000 : !plan.burnOff && room > d.baseCap * 0.1 ? mapOf(d.mapId).fuel * d.baseCap * 0.1 * 4 : 0; }
        const s = v / (f.dist[i] + 0.4); if (s > bs) { bs = s; best = i; }
      }
      if (best < 0 || !go(trace(f, g.w, best))) break;
    }
  };
  // order: hazard/low-HP goals happen near the end so the rest of the run is healthy
  if (plan.oil || plan.oilAnt) walkTo((i) => (plan.oilAnt ? g.t[i] === T.OIL3 : isOil(g.t[i])) && d.fuel < d.fuelCap - 1);
  if (plan.depth) walkTo((i, x, y) => y * TILE_M >= plan.depth);
  for (const id in want) { let lim = 0; while (has(id) < want[id] && d.cargo.length < d.cargoCap && lim++ < 60 && spare() > 2) if (!walkTo((i) => g.t[i] === T.ORE + ORES.findIndex((o) => o.id === id) && !rt.dz[i])) break; }
  if (!plan.skipMine) mineLoop(() => (plan.keep ? d.cargo.length >= d.cargoCap - plan.keep : false));
  if (plan.hazard) soak(() => hzTotal() > 0.5);
  if (plan.lowHp) soak(() => d.hp / d.hpMax <= 0.19);
  if (plan.lowOre && d.hp / d.hpMax <= 0.2) walkTo((i) => g.t[i] === T.ORE + ORES.findIndex((o) => o.id === plan.lowOre) && !rt.dz[i]);
  home(); return d;
}

const STAT_ORDER = ['drill', 'tank', 'hull', 'speed'];
/** Chooses a preparation + dive plan from the currently active quests, as a player reading the quest cards would. */
export function planFor(S, id) {
  const act = E.activeQuests(S, id), P = { want: {}, fuel: 100, repairTo: 0.75, sources: [] };
  let fuelMax = 0, streak = false, low = false;
  for (const q of act) {
    const c = q.c || {};
    if (q.type === 'sell') P.want[q.ore] = Math.max(P.want[q.ore] || 0, Math.min(14, q.n - E.questProgress(S, q)));
    if (q.type === 'oil') P.oil = true; if (q.type === 'streak') streak = true;
    if (q.type !== 'run' && q.type !== 'dives') continue;
    if (c.low || c.exitMax) { low = true; }
  }
  // one "special" quest per dive keeps conditions from fighting each other
  const special = act.find((q) => (q.type === 'run' || q.type === 'dives') && (S.botTry?.[q.id] || 0) < 3) || act.find((q) => q.type === 'run' || q.type === 'dives');
  if (special) {
    const c = special.c; P.sources.push(special.id);
    if (c.fuelMax) fuelMax = c.fuelMax; if (c.depth) P.depth = c.depth; if (c.sold) for (const k in c.sold) P.want[k] = Math.max(P.want[k] || 0, c.sold[k]);
    if (c.oil) P.oil = true; if (c.oilAnt) P.oilAnt = true; if (c.full) { P.cheap = true; P.minHp = c.minHp / 100 + 0.08; P.repairTo = 1; } if (c.minHp) { P.minHp = c.minHp / 100 + 0.08; P.repairTo = Math.max(P.repairTo, 0.9); }
    if (c.hazard) P.hazard = true; if (c.exitMax || c.low) { P.lowHp = true; P.repairTo = 0; P.lowOre = c.low; P.keep = 4; P.margin = 0.12; }
  }
  if (fuelMax) P.fuel = fuelMax < 30 ? 25 : 50;
  if (fuelMax && P.fuel === 50) P.fuel = 51; if (fuelMax && P.fuel === 25) P.fuel = 26;
  if (streak && !P.lowHp) P.noRepair = true;
  return P;
}

function buyUpgrades(S, id, log, reserve) {
  const need = QUESTS[id].find((q) => q.type === 'level' && q.lv.drill === 10).lv;
  for (let k = 0; k < 40; k++) {
    let pick = null, pc = Infinity;
    for (const st of STAT_ORDER) { const lv = S.ships[id].lv[st]; if (lv >= (need[st] || 1)) continue; const c = E.upgradeCost(id, st, lv) * (st === 'drill' ? 0.6 : 1); if (c < pc) { pc = c; pick = st; } }
    if (!pick) return; const cost = E.upgradeCost(id, pick, S.ships[id].lv[pick]); if (S.coin - cost < reserve) return;
    const r = E.upgrade(S, id, pick); if (!r.ok) throw new Error('upgrade ' + r.reason); log && log.push({ up: pick, lv: S.ships[id].lv[pick], cost });
  }
}

/** Plays one full port cycle + dive. Returns the settled result. */
export function cycle(S, opts = {}) {
  const id = S.active, M = mapOf(id), log = []; S.botTry = S.botTry || {};
  while (S.pendingPerks > 0) { const p = ['drill', 'fuel', 'repair'].find((x) => !S.perks[x]); if (!p) break; E.choosePerk(S, p); }
  const cap = () => E.tankCap(S, id), sh = S.ships[id];
  buyUpgrades(S, id, log, cap() * M.fuel * 0.6 + 40 * M.cost);
  const P = planFor(S, id);
  if (E.canFreePatch(S, id)) E.freePatch(S, id);
  const repQ = E.activeQuests(S, id).some((q) => q.type === 'repair');
  if (repQ && E.maxHp(S, id) - sh.hp >= 5) E.repair(S, id, 6);
  let scraps = 0;
  while (E.inCrisis(S)) { const r = E.startScrap(S); if (!r.ok) throw new Error('scrap ' + r.reason); playScrap(S.scrapDive); E.settleScrap(S); if (++scraps > 8) throw new Error('scrap loop'); }
  if (!P.noRepair && P.repairTo) { const wantHp = E.maxHp(S, id) * P.repairTo - sh.hp; if (wantHp > 1) { const budget = Math.max(0, S.coin - E.quarterCost(S, id)); E.repair(S, id, Math.min(wantHp, budget / (0.8 * M.cost) - 1)); } }
  if (P.noRepair && sh.hp < E.maxHp(S, id) * 0.35) E.repair(S, id, Math.min(E.maxHp(S, id) - sh.hp, S.coin / (0.8 * M.cost) / 2));
  let target = (cap() * P.fuel) / 100; const q = E.fuelQuote(S, id, target); if (q.cost > S.coin) target = sh.fuel + S.coin / M.fuel - 0.02;
  if (P.fuel < 100 && sh.fuel > (cap() * (P.fuel + 1)) / 100) { target = sh.fuel; P.burnOff = true; P.want = {}; P.depth = 0; S.botTry[P.sources[0]]--; } // too much fuel left over: do a normal run without refuelling and without chasing oil
  E.buyFuel(S, id, target);
  const s = E.startDive(S, opts.seed); if (!s.ok) throw new Error('start ' + s.reason + ' ' + JSON.stringify({ coin: S.coin, fuel: sh.fuel, hp: sh.hp }));
  for (const x of P.sources) S.botTry[x] = (S.botTry[x] || 0) + 1;
  playDive(S.dive, P, opts.hooks); const r = E.settleDive(S); if (!r.ok) throw new Error('settle ' + r.reason);
  return { r: r.result, plan: P, log, scraps };
}
export function playScrap(d, limit = 99) {
  const rt = openRuntime(d), g = rt.g; let n = 0;
  while (d.status === 'active' && n++ < 5000) {
    if (d.cargo.length >= limit) { d.status = 'surface'; break; }
    const f = field(d, rt); let b = -1, bs = Infinity; for (let i = 0; i < f.dist.length; i++) if (g.t[i] === T.SCRAP && f.dist[i] < bs) { bs = f.dist[i]; b = i; } if (b < 0) { d.status = 'surface'; break; }
    for (const [x, y] of trace(f, g.w, b)) { const k = Object.keys(DIRS).find((q) => DIRS[q][0] === x - d.x && DIRS[q][1] === y - d.y); while (d.status === 'active' && !(d.x === x && d.y === y && !d.mv)) step(d, rt, d.mv ? null : k); }
  }
  return d;
}
export function campaign(seed, { maxCycles = 400, onCycle } = {}) {
  const S = E.newProfile(seed), per = {}; let n = 0;
  while (S.finale === 0 && n++ < maxCycles) {
    const id = S.active, p = (per[id] = per[id] || { dives: 0, min: 0, scraps: 0, fails: 0, quests: 0 });
    const c = cycle(S); p.dives++; p.min += c.r.time / 60; p.scraps += c.scraps; if (!c.r.success) p.fails++; p.quests = S.quests[id].done.length;
    onCycle && onCycle(S, c, n);
    const next = MAP_IDS[MAP_IDS.indexOf(id) + 1]; if (next && E.shipGate(S, next).state === 'ready' && E.shipGate(S, next).afford) { p.coinAtUnlock = S.coin; const b = E.buyShip(S, next); if (!b.ok) throw new Error(b.reason); }
  }
  return { S, per, cycles: n };
}
