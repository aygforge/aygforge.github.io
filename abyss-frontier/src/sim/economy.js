// Profile rules: coins, fuel, repair, upgrades, shop, quests, unlocks, loans, results.
// Each action validates first and mutates second, so a refused action changes nothing.
import { MAPS, MAP_IDS, mapOf, mapIndex, ORES, STATS, MAX_LEVEL, itemOf, ITEM_CAP, QUESTS, ALL_QUESTS, questOf, PERKS, ACHIEVEMENTS, SCRAP, orePrice } from '../data/catalog.js';
import { hashStr } from './rng.js';
import { DT, START_X } from './dive.js';

const no = (reason, extra) => ({ ok: false, reason, ...extra });
const yes = (extra) => ({ ok: true, ...extra });

export function newShip(owned) { return { owned, lv: { drill: 1, tank: 1, speed: 1, hull: 1 }, hp: 0, fuel: 0, items: {}, prep: [null, null], active: [null, null] }; }
export function newProfile(seedBase = 1) {
  const S = {
    schema: 1, coin: 240, seedBase, runSeq: 0, lastCommitted: 0, active: 'reef', ships: {}, quests: {}, ledger: {}, perks: { fuel: 0, repair: 0, drill: 0 }, perkUse: { fuel: false, drill: false }, pendingPerks: 0,
    counters: { dives: 0, success: 0, oil: 0, fullCargo: 0, sold: {}, first: {}, oils: {}, gross: 0, scrapRuns: 0, playTicks: 0 },
    records: {}, ach: {}, loan: null, dive: null, scrapDive: null, result: null, prepCost: 0, prepParts: { fuel: 0, repair: 0, items: 0 }, ad: { day: '', fuel: 0, sale: 0, repair: 0, receipts: {} },
    tutorial: 0, finale: 0, opts: { lang: 'tr', gfx: 'normal', shake: true, vibrate: true },
  };
  for (const m of MAP_IDS) { S.ships[m] = newShip(m === 'reef'); S.quests[m] = { done: [], prog: {} }; S.records[m] = { depth: 0, gross: 0, cargo: 0, runs: 0, net: 0 }; }
  S.ships.reef.hp = maxHp(S, 'reef');
  return S;
}

export const levelMult = (stat, lv) => STATS[stat].mult[lv - 1];
export const maxHp = (S, id, lv = S.ships[id].lv.hull) => Math.round(mapOf(id).hp * levelMult('hull', lv));
export const tankCap = (S, id, lv = S.ships[id].lv.tank) => mapOf(id).tank + STATS.tank.add * (lv - 1);
export const drillDps = (S, id, lv = S.ships[id].lv.drill) => mapOf(id).dps * levelMult('drill', lv);
export const shipSpeed = (S, id, lv = S.ships[id].lv.speed) => mapOf(id).speed * levelMult('speed', lv);
export const upgradeCost = (id, stat, lv) => (lv >= MAX_LEVEL ? null : Math.ceil(STATS[stat].cost[lv - 1] * mapOf(id).up));
export const itemPrice = (id, item) => Math.ceil(itemOf(item).price * mapOf(id).cost);

const inPort = (S) => !S.dive && !S.scrapDive;
function spend(S, n, part) { S.coin -= n; S.prepCost += n; if (part) S.prepParts[part] += n; }

// ---- fuel -----------------------------------------------------------------------------------
export function fuelQuote(S, id, targetL) {
  const cap = tankCap(S, id), cur = S.ships[id].fuel, t = Math.max(cur, Math.min(cap, targetL)), liters = Math.max(0, t - cur);
  const disc = S.perkUse.fuel && S.perks.fuel > 0 ? 0.75 : 1;
  return { target: t, liters, cost: Math.ceil(liters * mapOf(id).fuel * disc - 1e-9), disc: disc < 1 };
}
export function buyFuel(S, id, targetL) {
  if (!inPort(S)) return no('dive'); if (!S.ships[id].owned) return no('locked'); if (!Number.isFinite(targetL)) return no('bad');
  const q = fuelQuote(S, id, targetL); if (q.liters <= 1e-9) return no('nothing'); if (q.cost > S.coin) return no('coin');
  spend(S, q.cost, 'fuel'); S.ships[id].fuel = q.target; if (q.disc) { S.perks.fuel--; S.perkUse.fuel = false; }
  return yes(q);
}
// ---- repair ---------------------------------------------------------------------------------
export const repairCost = (id, hp) => Math.ceil(hp * 0.8 * mapOf(id).cost - 1e-9);
function afterRepair(S, id, hp, counts) { const c = S.quests[id]; if (counts) for (const q of activeQuests(S, id)) if (q.type === 'repair') c.prog[q.id] = Math.min(q.n, (c.prog[q.id] || 0) + hp); breakStreak(S, id); }
export function repair(S, id, hpAmount) {
  if (!inPort(S)) return no('dive'); const sh = S.ships[id]; if (!sh.owned) return no('locked'); if (!(hpAmount > 0)) return no('nothing');
  const hp = Math.min(hpAmount, maxHp(S, id) - sh.hp); if (hp <= 1e-9) return no('nothing');
  const cost = repairCost(id, hp); if (cost > S.coin) return no('coin');
  spend(S, cost, 'repair'); sh.hp += hp; afterRepair(S, id, hp, true); settleQuests(S, id); return yes({ hp, cost });
}
export const canFreePatch = (S, id) => S.ships[id].owned && inPort(S) && S.ships[id].hp <= maxHp(S, id) * 0.1 + 1e-6;
export function freePatch(S, id) { if (!canFreePatch(S, id)) return no('nothing'); S.ships[id].hp = maxHp(S, id) * 0.15; afterRepair(S, id, 0, false); return yes(); }
export function perkRepair(S, id) { const sh = S.ships[id]; if (!inPort(S)) return no('dive'); if (!sh.owned || !S.perks.repair) return no('none'); if (sh.hp >= maxHp(S, id) - 1e-6) return no('nothing'); S.perks.repair--; sh.hp = maxHp(S, id); afterRepair(S, id, 0, false); return yes(); }

// ---- upgrades, items, ships -----------------------------------------------------------------
export function upgrade(S, id, stat) {
  if (!inPort(S)) return no('dive'); const sh = S.ships[id]; if (!sh.owned) return no('locked');
  const cost = upgradeCost(id, stat, sh.lv[stat]); if (cost === null) return no('max'); if (cost > S.coin) return no('coin');
  const before = maxHp(S, id); S.coin -= cost; sh.lv[stat]++; if (stat === 'hull') sh.hp += maxHp(S, id) - before;
  settleQuests(S, id); checkAchievements(S); return yes({ cost });
}
export function buyItem(S, id, item) {
  if (!inPort(S)) return no('dive'); const sh = S.ships[id], it = itemOf(item); if (!sh.owned) return no('locked'); if (!it) return no('bad');
  if ((sh.items[item] || 0) >= ITEM_CAP) return no('cap'); const cost = itemPrice(id, item); if (cost > S.coin) return no('coin');
  spend(S, cost, 'items'); sh.items[item] = (sh.items[item] || 0) + 1; return yes({ cost });
}
export function equip(S, id, slotType, idx, item) {
  if (!inPort(S)) return no('dive'); const sh = S.ships[id], arr = sh[slotType]; if (!arr || idx < 0 || idx > 1) return no('bad');
  if (item === null) { arr[idx] = null; return yes(); }
  const it = itemOf(item); if (!it || it.slot !== slotType) return no('bad'); if (!(sh.items[item] > 0)) return no('none');
  if (arr[1 - idx] === item) return no('dup'); arr[idx] = item; return yes();
}
export function shipGate(S, id) {
  const i = mapIndex(id); if (S.ships[id].owned) return { state: 'owned' };
  const prev = MAPS[i - 1]; if (!S.ships[prev.id].owned) return { state: 'locked', prev: prev.id, done: 0 };
  const done = S.quests[prev.id].done.length, lv = S.ships[prev.id].lv, need = QUESTS[prev.id].find((q) => q.type === 'level' && q.lv.drill === 10).lv;
  if (done < 15 || Object.keys(need).some((k) => lv[k] < need[k])) return { state: 'locked', prev: prev.id, done };
  return { state: 'ready', cost: MAPS[i].price, afford: S.coin >= MAPS[i].price };
}
export function buyShip(S, id) {
  if (!inPort(S)) return no('dive'); if (!MAP_IDS.includes(id)) return no('bad'); const g = shipGate(S, id);
  if (g.state === 'owned') return no('owned'); if (g.state === 'locked') return no('locked'); if (!g.afford) return no('coin');
  S.coin -= g.cost; const sh = S.ships[id]; sh.owned = true; sh.hp = maxHp(S, id); sh.fuel = tankCap(S, id) * 0.25; S.active = id; checkAchievements(S); return yes({ cost: g.cost });
}
export function selectShip(S, id) { if (!inPort(S)) return no('dive'); if (!S.ships[id] || !S.ships[id].owned) return no('locked'); if (id !== S.active) { S.active = id; S.prepCost = 0; S.prepParts = { fuel: 0, repair: 0, items: 0 }; } return yes(); }

// ---- quests ---------------------------------------------------------------------------------
export function activeQuests(S, id) { const done = S.quests[id].done; return QUESTS[id].filter((q) => !done.includes(q.id)).slice(0, 3); }
export function questProgress(S, q) {
  const p = S.quests[q.map]; if (p.done.includes(q.id)) return q.n;
  if (q.type === 'level') { const lv = S.ships[q.map].lv; return Object.keys(q.lv).filter((k) => lv[k] >= q.lv[k]).length; }
  return p.prog[q.id] || 0;
}
function breakStreak(S, id) { for (const q of QUESTS[id]) if (q.type === 'streak' && !S.quests[id].done.includes(q.id)) S.quests[id].prog[q.id] = 0; }
/** Completes every active quest whose target is met, pays each reward exactly once, and opens the next ones. */
export function settleQuests(S, id, out = []) {
  const Q = S.quests[id];
  for (let again = true; again;) {
    again = false;
    for (const q of activeQuests(S, id)) {
      if (!S.ships[id].owned || questProgress(S, q) < q.n) continue;
      Q.done.push(q.id); Q.prog[q.id] = q.n;
      if (!S.ledger[q.id]) { S.ledger[q.id] = q.coin; S.coin += q.coin; if (Q.done.length % 5 === 0) S.pendingPerks++; }
      out.push(q.id); again = true; break;
    }
  }
  if (out.length) { checkAchievements(S); if (S.finale === 0 && ALL_QUESTS.every((q) => S.ledger[q.id])) S.finale = 1; }
  return out;
}
/** Does one run satisfy a condition object? `r` is the immutable result record. */
export function runMeets(c, r) {
  if (!r.success) return false;
  if (c.fuelMax && r.startPct > c.fuelMax + 1e-6) return false;
  if (c.depth && r.depth < c.depth) return false;
  if (c.gross && r.gross < c.gross) return false;
  if (c.count && r.count < c.count) return false;
  if (c.sold) for (const k in c.sold) if ((r.sold[k] || 0) < c.sold[k]) return false;
  if (c.oil && r.oilCount < c.oil) return false;
  if (c.oilAnt && (r.oils.antique_oil || 0) < c.oilAnt) return false;
  if (c.full && !r.full) return false;
  if (c.minHp && r.minPct < c.minHp - 1e-6) return false;
  if (c.exitMax && !(r.exitPct <= c.exitMax + 1e-6 && r.exitPct > 0)) return false;
  if (c.hazard && !(r.hazard > 0)) return false;
  if (c.low && !(r.low[c.low] > 0)) return false;
  return true;
}
/** Minimum effort for a return to count as a "successful dive": 20 m reached. */
export const SUCCESS_DEPTH = 20;
function applyRunToQuests(S, r) {
  const Q = S.quests[r.mapId];
  for (const qid of r.snapshot) {
    const q = questOf(qid); if (!q || Q.done.includes(qid)) continue; const cur = Q.prog[qid] || 0;
    if (q.type === 'streak') { Q.prog[qid] = r.success && r.depth >= SUCCESS_DEPTH ? (r.repaired ? 0 : cur + 1) : 0; continue; }
    if (!r.success) continue;
    if (q.type === 'run' && runMeets(q.c, r)) Q.prog[qid] = 1;
    else if (q.type === 'dives' && r.depth >= SUCCESS_DEPTH && runMeets(q.c, r)) Q.prog[qid] = Math.min(q.n, cur + 1);
    else if (q.type === 'sell') Q.prog[qid] = Math.min(q.n, cur + (r.sold[q.ore] || 0));
    else if (q.type === 'oil') Q.prog[qid] = Math.min(q.n, cur + r.oilCount);
    else if (q.type === 'repair' && r.repaired) Q.prog[qid] = Math.min(q.n, cur + r.repaired);
  }
}
export function choosePerk(S, p) { if (S.pendingPerks <= 0 || !PERKS.includes(p)) return no('none'); if (S.perks[p] >= 1) return no('cap'); S.pendingPerks--; S.perks[p] = 1; return yes(); }
export function togglePerk(S, p) { if (!(S.perks[p] > 0) || !(p in S.perkUse)) return no('none'); S.perkUse[p] = !S.perkUse[p]; return yes(); }

// ---- dives ----------------------------------------------------------------------------------
export function startCheck(S, id = S.active) { if (S.loan) return no('loan'); if (!inPort(S)) return no('dive'); const sh = S.ships[id]; if (!sh.owned) return no('locked'); if (sh.hp < 1) return no('hp'); if (sh.fuel <= 0.05) return no('fuel'); return yes(); }
export function startPct(S, id = S.active) { const sh = S.ships[id]; const aux = sh.prep.includes('aux_tank') && sh.items.aux_tank > 0 ? 10 : 0; return (100 * (sh.fuel + aux)) / tankCap(S, id); }
/** Starts a dive: prep items are consumed here, atomically with the dive record. */
export function startDive(S, seed) {
  const id = S.active, chk = startCheck(S, id); if (!chk.ok) return chk; const sh = S.ships[id], M = mapOf(id);
  const prep = sh.prep.filter((x) => x && sh.items[x] > 0), active = sh.active.map((x) => (x && sh.items[x] > 0 ? { id: x, used: 0 } : null));
  for (const p of prep) sh.items[p]--;
  const baseCap = tankCap(S, id), fuelCap = baseCap * (prep.includes('aux_tank') ? 1.2 : 1), fuel = Math.min(fuelCap, sh.fuel + (prep.includes('aux_tank') ? 10 : 0));
  const buff = S.perkUse.drill && S.perks.drill > 0; if (buff) { S.perks.drill--; S.perkUse.drill = false; }
  const n = ++S.runSeq, first = S.records[id].runs === 0;
  const hpMax = maxHp(S, id);
  S.dive = {
    runId: 'r' + n, seq: n, mapId: id, seed: seed ?? (first && id === 'reef' ? 1001 : hashStr(S.seedBase + ':' + n + ':' + id)), tick: 0, status: 'active',
    x: START_X, y: 0, mv: null, heading: 'd', mode: 'idle', fuel, fuelCap, baseCap, hp: sh.hp, hpMax, lv: { ...sh.lv },
    dps: drillDps(S, id), speed: shipSpeed(S, id), burn: M.burn, cargo: [], cargoCap: M.cargo + (prep.includes('cargo_rack') ? 6 : 0), baseCargo: M.cargo, prep, active, buff, turbo: 0, zt: {}, dug: [], part: {}, first,
    stats: { startPct: (100 * fuel) / baseCap, startHp: sh.hp, minHp: sh.hp / hpMax, maxDepth: 0, oil: {}, hz: {}, mined: 0, fuelUsed: 0, kit: 0 }, snapshot: activeQuests(S, id).map((q) => q.id),
  };
  return yes({ dive: S.dive });
}
export const RECOVERY = { surface: 1, tow: 0.75, fuel: 0.5, hp: 0.2, abort: 0 };
/** Turns a finished dive into coins, quest progress and a saved result - once per runId, whatever happens. */
export function settleDive(S) {
  const d = S.dive; if (!d) return no('none'); if (d.status === 'active') return no('running');
  if (d.seq <= S.lastCommitted) { S.dive = null; return no('committed'); }
  const id = d.mapId, sh = S.ships[id], success = d.status === 'surface', rate = RECOVERY[d.status];
  const sold = {}, low = {}; let gross = 0;
  for (const c of d.cargo) { sold[c.o] = (sold[c.o] || 0) + 1; if (c.l) low[c.o] = (low[c.o] || 0) + 1; gross += orePrice(id, c.o); }
  const payout = Math.floor(gross * rate + 1e-9); let hp = d.hp; if (d.status === 'hp') hp = maxHp(S, id) * 0.1;
  const oilCount = Object.values(d.stats.oil).reduce((a, b) => a + b, 0);
  const r = {
    runId: d.runId, seq: d.seq, mapId: id, outcome: d.status, success, rate, sold, low, count: d.cargo.length, gross, payout, prepCost: S.prepCost, prepParts: S.prepParts, startPct: d.stats.startPct, depth: d.stats.maxDepth,
    minPct: 100 * d.stats.minHp, exitPct: (100 * d.hp) / d.hpMax, hp, hpMax: d.hpMax, fuel: Math.min(d.baseCap, d.fuel), cap: d.baseCap, oils: d.stats.oil, oilCount, hazard: Object.values(d.stats.hz).reduce((a, b) => a + b, 0),
    full: d.cargo.length >= d.baseCargo, repaired: d.stats.kit, time: d.tick * DT, snapshot: d.snapshot, quests: [], questCoin: 0, newOres: [], bonus: 0,
  };
  // commit
  S.lastCommitted = d.seq; S.dive = null; S.coin += payout; sh.hp = hp; sh.fuel = r.fuel; S.prepCost = 0; S.prepParts = { fuel: 0, repair: 0, items: 0 };
  for (const a of d.active) if (a && a.used) sh.items[a.id] = Math.max(0, (sh.items[a.id] || 0) - 1);
  for (const k of ['prep', 'active']) sh[k] = sh[k].map((x) => (x && sh.items[x] > 0 ? x : null));
  const C = S.counters, rec = S.records[id]; C.dives++; C.playTicks += d.tick; rec.runs++;
  if (success) {
    if (r.depth >= SUCCESS_DEPTH) C.success++; C.oil += oilCount; if (r.full) C.fullCargo++; C.gross += gross;
    for (const k in sold) { if (!C.sold[k]) { C.first[k] = { map: id, run: d.seq }; r.newOres.push(k); } C.sold[k] = (C.sold[k] || 0) + sold[k]; }
    for (const k in d.stats.oil) C.oils[k] = (C.oils[k] || 0) + d.stats.oil[k];
    rec.depth = Math.max(rec.depth, r.depth); rec.gross = Math.max(rec.gross, gross); rec.cargo = Math.max(rec.cargo, r.count);
  }
  applyRunToQuests(S, r); if (r.repaired) breakStreak(S, id);
  r.quests = settleQuests(S, id); r.questCoin = r.quests.reduce((a, q) => a + S.ledger[q], 0); r.net = payout + r.questCoin - r.prepCost;
  if (success) rec.net = Math.max(rec.net, r.net);
  S.result = r; r.ach = checkAchievements(S, r); return yes({ result: r });
}

// ---- loan + scrap yard ----------------------------------------------------------------------
export function quarterCost(S, id = S.active) { const need = Math.max(0, tankCap(S, id) * 0.25 - S.ships[id].fuel); return Math.ceil(need * mapOf(id).fuel - 1e-9); }
export function inCrisis(S, id = S.active) { return !!S.loan || (S.ships[id].owned && S.ships[id].fuel < tankCap(S, id) * 0.1 && S.coin < quarterCost(S, id)); }
export function startScrap(S, seed) {
  if (!inPort(S)) return no('dive'); if (!inCrisis(S)) return no('nocrisis');
  if (!S.loan) S.loan = { mapId: S.active, total: SCRAP.liters * mapOf(S.active).fuel, left: SCRAP.liters * mapOf(S.active).fuel, tries: 0 };
  S.loan.tries++; const n = ++S.runSeq;
  S.scrapDive = {
    scrap: true, runId: 's' + n, seq: n, mapId: S.loan.mapId, seed: seed ?? hashStr(S.seedBase + ':s' + n), tick: 0, status: 'active', x: 6, y: 0, mv: null, heading: 'd', mode: 'idle', fuel: SCRAP.liters, fuelCap: SCRAP.liters, baseCap: SCRAP.liters,
    hp: 100, hpMax: 100, lv: { drill: 1, tank: 1, speed: 1, hull: 1 }, dps: SCRAP.dps, speed: SCRAP.speed, burn: SCRAP.burn, cargo: [], cargoCap: SCRAP.count, baseCargo: SCRAP.count, prep: [], active: [null, null], buff: false, turbo: 0, zt: {}, dug: [], part: {},
    stats: { startPct: 100, startHp: 100, minHp: 1, maxDepth: 0, oil: {}, hz: {}, mined: 0, fuelUsed: 0, kit: 0 }, snapshot: [],
  };
  return yes({ dive: S.scrapDive });
}
export function settleScrap(S) {
  const d = S.scrapDive; if (!d) return no('none'); if (d.status === 'active') return no('running'); if (d.seq <= S.lastCommitted || !S.loan) { S.scrapDive = null; return no('committed'); }
  const per = Math.ceil(mapOf(d.mapId).fuel * SCRAP.perScrap), gross = d.cargo.length * per, paid = Math.min(S.loan.left, gross), net = gross - paid;
  const before = S.loan.left; S.loan.left -= paid; S.lastCommitted = d.seq; S.scrapDive = null; S.coin += net; S.counters.scrapRuns++;
  const r = { scrap: true, runId: d.runId, mapId: d.mapId, count: d.cargo.length, per, gross, before, paid, left: S.loan.left, net, cleared: S.loan.left <= 0 };
  if (r.cleared) { S.loan = null; S.counters.loansPaid = (S.counters.loansPaid || 0) + 1; }
  S.result = r; r.ach = checkAchievements(S); return yes({ result: r });
}

// ---- achievements ---------------------------------------------------------------------------
export function checkAchievements(S, r) {
  const C = S.counters, s = C.sold, any = (k) => MAP_IDS.some((m) => S.ships[m].owned && S.ships[m].lv[k] >= 10), all = (m) => S.quests[m].done.length >= 15;
  const test = {
    first_dive: C.success >= 1, copper_20: (s.copper || 0) >= 20, iron_50: (s.iron || 0) + (s.hard_iron || 0) >= 50, fuel_saver: !!(r && r.success && r.startPct <= 27 && r.payout - r.prepCost > 0),
    oil_10: C.oil >= 10, safe_return_10: C.success >= 10, full_cargo_5: C.fullCargo >= 5, close_call: !!(r && r.success && r.exitPct <= 10 && r.depth >= SUCCESS_DEPTH), stone_100: (s.stone || 0) >= 100, drill_master: any('drill'), tank_master: any('tank'),
    reef_master: all('reef'), rock_master: all('rock'), toxic_master: all('toxic'), lava_master: all('lava'), ancient_master: all('ancient'), salvage_recovery: (C.loansPaid || 0) > 0,
    collector_25: ORES.every((o) => s[o.id] > 0), full_fleet: MAP_IDS.every((m) => S.ships[m].owned), ocean_master: MAP_IDS.every(all),
  };
  const got = []; for (const a of ACHIEVEMENTS) if (test[a.id] && !S.ach[a.id]) { S.ach[a.id] = S.runSeq || 1; got.push(a.id); } return got;
}

// ---- rewarded-ad effects --------------------------------------------------------------------
// The release build ships without an ad SDK (see ui/ads.js). These reducers only run for a verified native receipt.
export function adReward(S, receipt, day) {
  if (!receipt || receipt.verified !== true || !receipt.id || S.ad.receipts[receipt.id]) return no('receipt');
  if (!/^\d{4}-\d\d-\d\d$/.test(day || '')) return no('bad');
  if (day > S.ad.day) S.ad = { ...S.ad, day, fuel: 0, sale: 0, repair: 0 }; else if (day < S.ad.day) return no('clock'); // a rolled-back clock never refreshes limits
  if (receipt.kind === 'fuel') { if (S.ad.fuel >= 1) return no('limit'); if (!inPort(S)) return no('dive'); const id = S.active, cap = tankCap(S, id); S.ad.fuel++; S.ships[id].fuel = Math.min(cap, S.ships[id].fuel + cap * 0.3); }
  else if (receipt.kind === 'sale') { const r = S.result; if (S.ad.sale >= 2) return no('limit'); if (!r || r.scrap || !r.success || r.bonus || r.runId !== receipt.runId) return no('run'); S.ad.sale++; r.bonus = Math.floor(r.payout * 0.5); S.coin += r.bonus; }
  else if (receipt.kind === 'repair') { const d = S.dive; if (S.ad.repair >= 2) return no('limit'); if (!d || d.status !== 'active' || d.hp >= d.hpMax * 0.25 || d.adRepair) return no('run'); S.ad.repair++; d.adRepair = 1; d.hp = Math.min(d.hpMax, d.hp + d.hpMax * 0.25); d.stats.kit += d.hpMax * 0.25; }
  else return no('bad');
  S.ad.receipts[receipt.id] = 1; return yes();
}
