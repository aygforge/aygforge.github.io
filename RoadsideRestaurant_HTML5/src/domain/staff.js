// Personel: gerçek yürüyen NPC'ler. Görev = {kind, ...hedef, phase}; kilit hedef üzerinde owner kimliğiyle durur.
import { STAFF, RECIPES, STATIONS } from '../content/data.js';
import { getMap } from '../world/maps.js';
import { px, py, stationsOf, recipeUnlocked, slotRoom, barSpec, cellOf, kitchenStock, furnSize } from './state.js';
import { navGrid, around, setDest, stepActor, faceTo } from './nav.js';
import { allSeats, freeSeats, seatCustomer, waitingLines, pickupLine, serveCustomer, payCustomer, returnTray, findLine } from './service.js';
import { cookCheck, startJob, fuelUp, pourToBar, SHELF_CAP } from './kitchen.js';
import { money, missingFor } from './economy.js';
import { CLOSE_TICK } from '../core/util.js';

const SPD = 3.1, ACT = 10;
export const staffHome = (S, id) => getMap('inn', S).staffHome[id];
const barCells = (S, side) => { const g = navGrid(S, 'inn'); const c = around(g, 13, 10, 6, 2); const f = c.filter(([, y]) => (side === 'n' ? y < 10 : y > 11)); return f.length ? f : c; };
const seatCells = (S, uid) => { const s = allSeats(S).find((q) => q.uid === uid); return s ? s.near : []; };
const furnCells = (S, f) => { const [w, h] = furnSize(f); return around(navGrid(S, 'inn'), f.x, f.y, w, h); };
const cust = (S, id) => S.customers.find((c) => c.id === id);

export function staffOnDuty(S, id) { const w = S.staff[id]; return !!(w && w.on && w.paidDay === S.day); }
function release(S, w) {
  const t = w.task; w.task = null; w.dest = null; w.path = null;
  if (!t) return;
  if (t.cid) { const c = cust(S, t.cid); if (c && c.lock === w.id) c.lock = null; }
  if (t.lines) for (const id of t.lines) { const [, l] = findLine(S, id); if (l && l.lock === w.id) l.lock = null; }
  if (t.uid) { const f = S.furn.find((x) => x.uid === t.uid); if (f && f.lock === w.id) f.lock = null; }
}
function claim(G, w) {
  const S = G.S, r = STAFF[w.id].role;
  const near = (list, pos) => list.sort((a, b) => a.age - b.age || Math.hypot(pos(a)[0] - w.x, pos(a)[1] - w.y) - Math.hypot(pos(b)[0] - w.x, pos(b)[1] - w.y))[0];
  if (r === 'host') {
    if (!freeSeats(S).length) return;
    const l = S.customers.filter((c) => c.state === 'WAIT_ENTRANCE' && c.map === 'inn' && !c.lock && !c.dest).map((c) => ({ c, age: S.queue.indexOf(c.id) }));
    const n = near(l, (o) => [o.c.x, o.c.y]); if (!n) return;
    n.c.lock = w.id; w.task = { kind: 'seat', cid: n.c.id, phase: 0 };
    setDest(w, 'inn', around(navGrid(S, 'inn'), ...cellOf(n.c)));
  } else if (r === 'server') {
    const free = waitingLines(S).filter((o) => !o.l.lock); if (!free.length) return;
    const pick = [free[0]]; const second = free.slice(1).find((o) => o.c.id === free[0].c.id) || free.slice(1).find((o) => o.l.recipeId === free[0].l.recipeId) || free[1];
    if (second) pick.push(second);
    for (const o of pick) o.l.lock = w.id;
    w.task = { kind: 'serve', lines: pick.map((o) => o.l.id), phase: 0 }; setDest(w, 'inn', barCells(S, 's'));
  } else if (r === 'cashier') {
    const l = S.customers.filter((c) => c.state === 'BILL_READY' && !c.lock).map((c) => ({ c, age: -Math.floor(c.wait / 200) }));
    const n = near(l, (o) => [o.c.x, o.c.y]); if (!n) return;
    n.c.lock = w.id; w.task = { kind: 'bill', cid: n.c.id, phase: 0 }; setDest(w, 'inn', seatCells(S, n.c.seat));
  } else claimCook(G, w);
}
// Hedef stok: bar toplamı + iade hakkı + pişen + raftaki; asla aşılmaz
export function planStock(S, rid) {
  const b = S.bar.slots.find((x) => x.recipeId === rid);
  let n = b ? b.total - b.reserved : 0;
  for (const f of S.furn) if (f.job && f.job.recipeId === rid) n += f.job.qty;
  for (const q of S.shelf) if (q.recipeId === rid) n += q.qty;
  for (const w of Object.values(S.staff)) if (w && w.batch && w.batch.recipeId === rid) n += w.batch.qty;
  if (S.player.batch && S.player.batch.recipeId === rid) n += S.player.batch.qty;
  return n;
}
const barAccepts = (S, rid) => { const b = S.bar.slots.find((x) => x.recipeId === rid); return b ? slotRoom(S, b) : S.bar.slots.length < barSpec(S).slots || S.bar.slots.some((x) => x.total + x.reserved + x.credits === 0) ? barSpec(S).cap : 0; };
function claimCook(G, w) {
  const S = G.S;
  // 1) bitmiş kendi partisi
  for (const f of S.furn) if (f.job && f.job.done && f.job.by === w.id && !f.lock && barAccepts(S, f.job.recipeId) > 0) { f.lock = w.id; w.task = { kind: 'fetch', uid: f.uid, phase: 0 }; setDest(w, 'inn', furnCells(S, f)); return; }
  if (S.clock >= CLOSE_TICK) return;
  // 2) yeni parti
  for (const p of S.cookPlan) {
    const r = RECIPES[p.recipeId]; if (!r || !recipeUnlocked(S, r.id)) continue;
    if (planStock(S, r.id) + r.portions > p.target || barAccepts(S, r.id) < r.portions) continue;
    if (missingFor(S, r.id).length) continue;
    const st = stationsOf(S, r.stationId).filter((f) => !f.job && !f.lock && f.fuel + kitchenStock(S, 'wood') >= r.fuelUnits).sort((a, b) => STATIONS[a.fid].speed - STATIONS[b.fid].speed)[0];
    if (!st) continue;
    st.lock = w.id; w.task = { kind: 'cook', uid: st.uid, recipeId: r.id, phase: 0 };
    setDest(w, 'inn', around(navGrid(S, 'inn'), 13, 5, 2, 1)); return;
  }
}
function work(G, w) {
  const S = G.S, t = w.task;
  if (t.wait > 0) { t.wait--; w.moving = false; return; }
  const arrived = () => stepActor(G, w, SPD) === 'arrive';
  if (t.kind === 'seat') {
    const c = cust(S, t.cid);
    if (!c || c.state !== 'WAIT_ENTRANCE' || c.lock !== w.id) return release(S, w);
    if (!arrived()) return;
    faceTo(w, c.x, c.y);
    if (!t.phase) { t.phase = 1; t.wait = ACT; w.act = 'greet'; return; }
    const free = freeSeats(S), all = allSeats(S), load = (q) => all.filter((o) => o.table === q.table && !free.some((f) => f.uid === o.uid)).length; // boş masayı doldurmadan önce dağıt
    const s = free.map((q, i) => [load(q), i, q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2])[0]; w.act = null;
    if (s) seatCustomer(G, c, s);
    release(S, w);
  } else if (t.kind === 'serve') {
    if (t.phase === 0) {
      t.lines = t.lines.filter((id) => { const [, l] = findLine(S, id); return l && l.status === 'RESERVED' && l.lock === w.id; });
      if (!t.lines.length) return release(S, w);
      if (!arrived()) return;
      w.dir = 'u';
      for (const id of t.lines) pickupLine(G, w, id);
      t.phase = 1; t.wait = ACT; w.act = 'use'; t.lines = [];
      return;
    }
    w.act = null;
    if (!w.tray.length) return release(S, w);
    const it = w.tray[0], c = cust(S, it.customerId), ok = c && c.order && c.order.id === it.orderId;
    if (!ok) { // müşteri iptal: bara iade
      if (t.go !== 'bar') { t.go = 'bar'; setDest(w, 'inn', barCells(S, 's')); }
      if (!arrived()) return;
      returnTray(G, w, it.lineId); t.go = null; return;
    }
    if (t.go !== c.id) { t.go = c.id; setDest(w, 'inn', seatCells(S, c.seat)); }
    if (!arrived()) return;
    faceTo(w, c.x, c.y); serveCustomer(G, w, c); t.go = null; t.wait = ACT; w.act = 'use';
  } else if (t.kind === 'bill') {
    const c = cust(S, t.cid);
    if (!c || c.state !== 'BILL_READY' || c.lock !== w.id) return release(S, w);
    if (!arrived()) return;
    faceTo(w, c.x, c.y);
    if (!t.phase) { t.phase = 1; t.wait = ACT; w.act = 'use'; return; }
    w.act = null; payCustomer(G, c, w.id); release(S, w);
  } else if (t.kind === 'cook') {
    const f = S.furn.find((x) => x.uid === t.uid);
    if (!f || f.lock !== w.id || f.job) return release(S, w);
    if (!arrived()) return;
    if (t.phase === 0) { t.phase = 1; t.wait = ACT; w.act = 'use'; w.carry = 'ingredients'; setDest(w, 'inn', furnCells(S, f)); return; }
    w.act = null; w.carry = null; faceTo(w, px(f.x), py(f.y));
    const r = RECIPES[t.recipeId];
    if (f.fuel < r.fuelUnits) fuelUp(G, f, Math.max(r.fuelUnits - f.fuel, 4));
    if (!cookCheck(S, f, r.id)) startJob(G, f, r.id, w.id);
    w.rest = ACT; release(S, w);
  } else if (t.kind === 'fetch') {
    const f = S.furn.find((x) => x.uid === t.uid);
    if (t.phase === 0) {
      if (!f || !f.job || !f.job.done || f.lock !== w.id) return release(S, w);
      if (!arrived()) return;
      w.batch = { recipeId: f.job.recipeId, qty: f.job.qty, cost: f.job.cost }; f.job = null; f.lock = null;
      G.emit('batchTake', { recipeId: w.batch.recipeId, by: w.id });
      t.phase = 1; t.uid = null; t.wait = ACT; setDest(w, 'inn', barCells(S, 'n')); return;
    }
    if (!w.batch) return release(S, w);
    if (!arrived()) return;
    if (t.phase === 2) { // boş ocağa geri bırak: kap güvende, yer açılınca yeniden alınır
      const st = S.furn.find((x) => x.uid === t.uid);
      if (st && !st.job && st.lock === w.id) { st.job = { recipeId: w.batch.recipeId, left: 0, total: 1, done: true, qty: w.batch.qty, cost: w.batch.cost, by: w.id }; w.batch = null; return release(S, w); }
      if (st && st.lock === w.id) st.lock = null;
      t.phase = 1; t.uid = null; setDest(w, 'inn', barCells(S, 'n')); return;
    }
    w.dir = 'd'; pourToBar(G, w.batch);
    if (!w.batch.qty) { w.batch = null; return release(S, w); }
    const type = RECIPES[w.batch.recipeId].stationId, st = stationsOf(S, type).find((x) => !x.job && !x.lock);
    if (st) { st.lock = w.id; t.uid = st.uid; t.phase = 2; t.hold = false; setDest(w, 'inn', furnCells(S, st)); return; }
    t.hold = true; t.wait = 40; // ne barda ne ocakta yer var: kap elde korunur, gün bitirmeyi engellemez
  }
}
export function tickStaff(G) {
  const S = G.S;
  for (const id of Object.keys(S.staff)) {
    const w = S.staff[id]; if (!w) continue;
    const duty = staffOnDuty(S, id);
    if (w.task) { work(G, w); continue; }
    if (w.batch || w.tray.length) { w.task = w.batch ? { kind: 'fetch', phase: 1 } : { kind: 'serve', lines: [], phase: 1 }; if (w.batch) setDest(w, 'inn', barCells(S, 'n')); continue; }
    if (w.rest > 0) { w.rest--; w.moving = false; continue; }
    const mayWork = duty && (STAFF[id].role === 'cook' || S.customers.length > 0);
    if (mayWork && (S.tick + id.length) % 4 === 0) claim(G, w);
    if (w.task) continue;
    const h = staffHome(S, id), [cx, cy] = cellOf(w);
    if (cx !== h[0] || cy !== h[1]) {
      if (!w.dest) { const g = navGrid(S, 'inn'); setDest(w, 'inn', g.solid[h[1] * g.w + h[0]] ? around(g, h[0], h[1]) : [h]); }
      if (stepActor(G, w, SPD) === 'arrive') w.dir = 'd';
    } else { w.moving = false; w.dest = null; w.path = null; }
  }
}
const holding = (w) => w.batch && w.task && w.task.kind === 'fetch' && w.task.phase === 1 && w.task.hold;
export const staffIdle = (S) => Object.values(S.staff).every((w) => !w || holding(w) || (!w.task && !w.batch && !w.tray.length));
export function startShift(G, id) {
  const S = G.S, w = S.staff[id], d = STAFF[id];
  if (!w) return G.err('err.invalid');
  if (w.paidDay !== S.day) {
    if (S.gold < d.wage) return G.err('err.gold', { n: d.wage - S.gold });
    money(G, 'wages', d.wage); w.paidDay = S.day; S.stats.shifts++;
    G.fact({ k: 'shift' });
  }
  w.on = true; G.emit('shift', { id, on: true });
  return G.ok();
}
export const commands = {
  hire(G, { id }) {
    const S = G.S, d = STAFF[id];
    if (!d || S.staff[id]) return G.err('err.invalid');
    if (S.rank < d.rank) return G.err('err.rank', { r: d.rank });
    if (S.gold < d.hire) return G.err('err.gold', { n: d.hire - S.gold });
    money(G, 'invest', d.hire);
    const h = staffHome(S, id);
    S.staff[id] = { id, map: 'inn', x: px(h[0]), y: py(h[1]), dir: 'd', path: null, dest: null, tray: [], batch: null, task: null, on: false, paidDay: 0, auto: true, rest: 0, act: null, moving: false };
    G.emit('hired', { id });
    return G.ok();
  },
  shift(G, { id, on }) {
    const w = G.S.staff[id]; if (!w) return G.err('err.invalid');
    if (on) return startShift(G, id);
    w.on = false; G.emit('shift', { id, on: false });
    return G.ok();
  },
  autoShift(G, { id, on }) { const w = G.S.staff[id]; if (!w) return G.err('err.invalid'); w.auto = !!on; return G.ok(); },
  cookPlan(G, { plan }) {
    const S = G.S;
    if (!Array.isArray(plan) || plan.length > 3) return G.err('err.invalid');
    const seen = new Set();
    for (const p of plan) { if (!RECIPES[p.recipeId] || !recipeUnlocked(S, p.recipeId) || seen.has(p.recipeId) || !Number.isInteger(p.target) || p.target < 4 || p.target > 40) return G.err('err.invalid'); seen.add(p.recipeId); }
    S.cookPlan = plan.map((p) => ({ recipeId: p.recipeId, target: p.target }));
    return G.ok();
  },
};
export { SHELF_CAP, py };
