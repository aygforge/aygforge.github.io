// Oyunun kalbi: geliş → koltuk → rezervasyon → tepsi → servis → hesap. Tüm geçişler tek işlem.
import { RECIPES, RANKS, PROFILES, REGULARS, EVENTS, FURNITURE } from '../content/data.js';
import { rnd, rndInt, pickWeighted, clamp, hash01, minuteOf, seasonOf, CLOSE_TICK, addTo } from '../core/util.js';
import { getMap } from '../world/maps.js';
import { furnSize, seatCap, slotFree, freeMeals, priceOf, px, py, cellOf } from './state.js';
import { navGrid, around, setDest, stepActor, faceTo, walkable } from './nav.js';
import { money } from './economy.js';
import { ambience, onPaid, eventDef } from './progress.js';

export const NAMES = ['Elif', 'Kerem', 'Zeynep', 'Mert', 'Defne', 'Aras', 'Nehir', 'Onur', 'Ece', 'Bora', 'Lina', 'Emre', 'Selin', 'Tuna', 'Asya', 'Deha', 'Mila', 'Kaya', 'Ayla', 'Rüzgar', 'Nil', 'Baran', 'Esin', 'Doruk', 'Maya', 'Yaman', 'İdil', 'Ozan', 'Leyla', 'Sarp', 'Melis', 'Atlas', 'Derin', 'Koray', 'Suna', 'Alp', 'Beren', 'Polat', 'Yaren', 'Tan'];
const QUICK = 60 * 20, LATE = 90 * 20;

// ---- Koltuklar ----
export function tableSeats(f) { const d = FURNITURE[f.fid]; return f.rot % 2 && d.seatAnchorsR ? d.seatAnchorsR : d.seatAnchors; }
const seatCache = { S: null, rev: -1, key: '', list: [] };
export function allSeats(S) {
  const key = S.exp + '|' + S.rank;
  if (seatCache.S === S && seatCache.rev === S.layoutRev && seatCache.key === key) return seatCache.list;
  const chairs = new Map();
  for (const f of S.furn) if (FURNITURE[f.fid] && FURNITURE[f.fid].kind === 'seat') chairs.set(f.x + ',' + f.y, f);
  const g = navGrid(S, 'inn'), list = [], used = new Set(), cap = seatCap(S);
  for (const t of S.furn) {
    if (!FURNITURE[t.fid] || FURNITURE[t.fid].kind !== 'table') continue;
    const [w, h] = furnSize(t);
    for (const [ax, ay] of tableSeats(t)) {
      const c = chairs.get((t.x + ax) + ',' + (t.y + ay));
      if (!c || used.has(c.uid)) continue;
      used.add(c.uid);
      const dir = ax < 0 ? 'r' : ax >= w ? 'l' : ay < 0 ? 'd' : 'u';
      const near = around(g, c.x, c.y);
      const plate = [clamp(c.x, t.x, t.x + w - 1), clamp(c.y, t.y, t.y + h - 1)];
      list.push({ uid: c.uid, table: t.uid, x: c.x, y: c.y, dir, near, ok: near.length > 0, active: false, plate });
    }
  }
  let n = 0;
  for (const s of list) if (s.ok && n < cap) { s.active = true; n++; }
  Object.assign(seatCache, { S, rev: S.layoutRev, key, list });
  return list;
}
export const activeSeats = (S) => allSeats(S).filter((s) => s.active);
export const seatOwner = (S, uid) => S.customers.find((c) => c.seat === uid) || null;
export const freeSeats = (S) => activeSeats(S).filter((s) => !seatOwner(S, s.uid));

// ---- Geliş ----
export function demandFactor(S) {
  let d = 0;
  const e = eventDef(S); if (e && e.demand) d += e.demand;
  if (S.festival) d -= 0.12;
  if (S.weather === 'rain' || S.weather === 'snow') d += 0.08;
  if (S.weather === 'sunny') d -= 0.04;
  return 1 + clamp(d, -0.2, 0.2);
}
export function nextInterval(S) {
  const [a, b] = RANKS[S.rank].interval;
  const t = (a + (b - a) * rnd(S, 'spawn')) * demandFactor(S) * (S.pace === 'calm' ? 1.35 : 1);
  return Math.round(Math.max(8, t) * 20);
}
export function profileWeight(S, p) {
  const m = minuteOf(S.clock);
  let w = 1;
  if (p.time.includes('morning') && m < 720) w = 1.5;
  if (p.time.includes('noon') && m >= 720 && m < 1020) w = 1.5;
  if (p.time.includes('evening') && m >= 1020) w = 1.5;
  if (p.time.includes('coast')) w = S.rank >= 3 ? w * 1.3 : 0.35;
  const e = eventDef(S); if (e && e.profiles && e.profiles.includes(p.id)) w *= 2.5;
  return w;
}
const unseated = (S) => S.customers.filter((c) => c.state === 'APPROACH' || c.state === 'WAIT_ENTRANCE');
function spawnOne(G, opts = {}) {
  const S = G.S, m = getMap('homestead', S), id = 'c' + S.nextId++;
  const first = !S.flags.firstGuest; S.flags.firstGuest = 1;
  const p = opts.regular ? null : pickWeighted(Object.values(PROFILES), (q) => profileWeight(S, q), rnd(S, 'spawn'));
  const end = first ? m.firstSpawn : m.roadEnds[rnd(S, 'spawn') < 0.5 ? 0 : 1];
  const c = {
    id, profile: p ? p.id : null, regular: opts.regular || null, v: Math.floor(rnd(S, 'spawn') * 36), name: Math.floor(rnd(S, 'spawn') * NAMES.length),
    state: 'APPROACH', map: 'homestead', x: px(end[0]) + (opts.off || 0), y: py(end[1]), dir: 'u', path: null, dest: null, seat: null, order: null,
    wait: 0, eat: 0, eatMax: 0, bill: null, group: opts.group || null, lock: null, born: S.tick,
  };
  if (c.regular) S.regulars[c.regular].last = S.day;
  S.customers.push(c); S.queue.push(c.id); assignQueue(G);
  G.emit('spawn', { id });
  return c;
}
function queueSpot(S, i) {
  const inn = getMap('inn', S), hs = getMap('homestead', S);
  return i < inn.queueSpots.length ? ['inn', inn.queueSpots[i]] : ['homestead', hs.queueSpots[Math.min(i - inn.queueSpots.length, hs.queueSpots.length - 1)]];
}
export function assignQueue(G) {
  const S = G.S;
  S.queue.forEach((cid, i) => {
    const c = S.customers.find((x) => x.id === cid); if (!c || c.qi === i) return;
    c.qi = i; const [map, cell] = queueSpot(S, i); setDest(c, map, [cell]);
  });
}
function leaveQueue(G, c) { const S = G.S, i = S.queue.indexOf(c.id); if (i >= 0) S.queue.splice(i, 1); delete c.qi; assignQueue(G); }

export function canOpen(S) {
  if (S.clock >= CLOSE_TICK) return 'err.lateHour';
  if (!activeSeats(S).length) return 'err.noSeat';
  if (freeMeals(S) < 1) return 'err.noMeal';
  return null;
}
export function tickSpawn(G) {
  const S = G.S;
  if (!S.open) return;
  if (S.clock >= CLOSE_TICK) { closeDoors(G, true); return; }
  if (--S.spawnIn > 0) return;
  S.spawnIn = nextInterval(S);
  const wait = unseated(S).length, seats = freeSeats(S).length - wait, meals = freeMeals(S) - S.customers.filter((c) => ['APPROACH', 'WAIT_ENTRANCE', 'SEAT_RESERVED', 'WALK_TO_SEAT', 'SEATED', 'WAIT_MENU'].includes(c.state)).length;
  if (wait >= RANKS[S.rank].queue || seats < 1 || meals < 1) { S.spawnIn = Math.round(S.spawnIn / 2); return; }
  S.spawnsToday++;
  const plan = S.visitPlan;
  if (plan.used < plan.list.length && (S.spawnsToday === (S.day === 1 ? 1 : 2) || S.spawnsToday >= 5)) { spawnOne(G, { regular: plan.list[plan.used++] }); return; }
  const pair = S.rank >= 2 && seats >= 2 && meals >= 2 && wait + 2 <= RANKS[S.rank].queue && rnd(S, 'spawn') < 0.15;
  if (pair) { const g = 'g' + S.nextId++; spawnOne(G, { group: g }); spawnOne(G, { group: g, off: 10 }); } else spawnOne(G);
}
export function closeDoors(G, auto) {
  const S = G.S; if (!S.open) return;
  S.open = false; S.spawnIn = -1;
  for (const c of [...S.customers]) if (c.state === 'APPROACH' || c.state === 'WAIT_ENTRANCE') sendHome(G, c);
  G.emit('closed', { auto: !!auto });
}
export function sendHome(G, c) {
  const S = G.S;
  leaveQueue(G, c);
  if (c.sitting) stand(G, c);
  c.state = 'EXITING'; c.lock = null; c.seat = null;
  const ends = getMap('homestead', S).roadEnds, e = ends[hash01(c.id, 'exit') < 0.5 ? 0 : 1];
  setDest(c, 'homestead', [e]);
}
function stand(G, c) {
  const s = allSeats(G.S).find((q) => q.uid === c.seat);
  if (s && s.near[0]) { c.x = px(s.near[0][0]); c.y = py(s.near[0][1]); }
  c.sitting = false;
}

// ---- Koltuk ataması ----
export function seatCustomer(G, c, seat) {
  const S = G.S;
  if (!seat || !seat.active || seatOwner(S, seat.uid)) return G.err('err.seatTaken');
  if (c.state !== 'WAIT_ENTRANCE') return G.err('err.invalid');
  leaveQueue(G, c);
  c.seat = seat.uid; c.state = 'SEAT_RESERVED'; c.lock = null; c.seatAt = S.tick;
  G.tut('seat'); G.emit('seated', { id: c.id, seat: seat.uid });
  if (c.group) { // iki kişilik grup: eşine en yakın boş koltuk
    const mate = S.customers.find((o) => o.group === c.group && o.id !== c.id && o.state === 'WAIT_ENTRANCE');
    if (mate) {
      const best = freeSeats(S).sort((a, b) => (a.table === seat.table ? 0 : 1) - (b.table === seat.table ? 0 : 1) || Math.abs(a.x - seat.x) + Math.abs(a.y - seat.y) - Math.abs(b.x - seat.x) - Math.abs(b.y - seat.y))[0];
      if (best) { mate.group = null; c.group = null; seatCustomer(G, mate, best); }
    }
  }
  return G.ok();
}

// ---- Sipariş ----
export function mealWeight(S, c, r) {
  let w = 1;
  const prefs = c.regular ? REGULARS[c.regular].favorite : PROFILES[c.profile].preferences;
  if (prefs.some((t) => r.tags.includes(t))) w *= 2;
  if (prefs.includes('variety')) { const min = Math.min(...S.bar.slots.map((b) => S.today.served[b.recipeId] || 0)); if ((S.today.served[r.id] || 0) === min) w *= 2; }
  const e = eventDef(S);
  if (S.bar.special === r.id) { w *= 1.25 * (e && e.specialBoost ? e.specialBoost : 1); if (prefs.includes('special')) w *= 2; }
  const sea = seasonOf(S.day);
  if (r.weather === 'warm' && (S.weather === 'rain' || S.weather === 'snow' || sea === 'winter')) w *= 1.4;
  if (r.weather === 'fresh' && (sea === 'summer' || S.weather === 'sunny')) w *= 1.4;
  if (e && e.tagBoost === r.weather) w *= 1.4;
  return w;
}
function tryOrder(G, c) {
  const S = G.S;
  const meals = S.bar.slots.filter((b) => b.open && slotFree(b) > 0 && RECIPES[b.recipeId].role === 'meal');
  if (!meals.length) return false;
  const lines = [], oid = 'q' + S.nextId++;
  const add = (b) => { b.reserved++; lines.push({ id: oid + '-' + lines.length, recipeId: b.recipeId, price: priceOf(S, b.recipeId), status: 'RESERVED', cost: 0, special: S.bar.special === b.recipeId, lock: null }); };
  add(pickWeighted(meals, (b) => mealWeight(S, c, RECIPES[b.recipeId]), rnd(S, 'order')));
  if (S.rank >= 2) {
    const e = eventDef(S) || {};
    const wantDrink = hash01(S.seed, c.id, 'drink') < Math.min(0.5, 0.25 + (e.drinkBonus || 0)), wantSweet = hash01(S.seed, c.id, 'sweet') < Math.min(0.5, 0.15 + (e.dessertBonus || 0));
    let role = wantDrink && wantSweet ? (hash01(S.seed, c.id, 'pick') < 0.5 ? 'drink' : 'dessert') : wantDrink ? 'drink' : wantSweet ? 'dessert' : null;
    if (role) {
      const ex = S.bar.slots.filter((b) => b.open && slotFree(b) > 0 && RECIPES[b.recipeId].role === role);
      if (ex.length) add(pickWeighted(ex, (b) => mealWeight(S, c, RECIPES[b.recipeId]), rnd(S, 'order')));
    }
  }
  c.order = { id: oid, lines, at: S.tick, served: 0 };
  c.state = 'ORDER_RESERVED'; c.wait = 0;
  G.emit('ordered_meal', { id: c.id });
  return true;
}
export const findLine = (S, lineId) => { for (const c of S.customers) if (c.order) { const l = c.order.lines.find((x) => x.id === lineId); if (l) return [c, l]; } return [null, null]; };
export const waitingLines = (S) => {
  const out = [];
  for (const c of S.customers) if (c.order && (c.state === 'WAIT_FOOD' || c.state === 'ORDER_RESERVED')) for (const l of c.order.lines) if (l.status === 'RESERVED') out.push({ c, l });
  return out.sort((a, b) => a.c.order.at - b.c.order.at);
};
// Bar → tepsi. actor.tray ortak biçim: oyuncu ve garson aynı komutu kullanır.
export function pickupLine(G, actor, lineId) {
  const S = G.S, [c, l] = findLine(S, lineId);
  if (!l || l.status !== 'RESERVED') return G.err('err.lineTaken');
  const b = S.bar.slots.find((x) => x.recipeId === l.recipeId);
  if (!b || b.total < 1 || b.reserved < 1) return G.err('err.nothing');
  const unit = Math.round(b.cost / b.total);
  b.total--; b.reserved--; b.credits++; b.cost -= unit;
  l.status = 'TRAY'; l.cost = unit; l.lock = null;
  actor.tray.push({ lineId: l.id, orderId: c.order.id, customerId: c.id, recipeId: l.recipeId, cost: unit });
  G.emit('trayUp', { recipeId: l.recipeId });
  return G.ok();
}
export function returnTray(G, actor, lineId) {
  const S = G.S, i = actor.tray.findIndex((t) => t.lineId === lineId);
  if (i < 0) return G.err('err.nothing');
  const t = actor.tray[i], b = S.bar.slots.find((x) => x.recipeId === t.recipeId), [, l] = findLine(S, lineId);
  actor.tray.splice(i, 1);
  b.total++; b.credits--; b.cost += t.cost;
  if (l && l.status === 'TRAY') { l.status = 'RESERVED'; l.cost = 0; b.reserved++; }
  G.emit('trayBack', { recipeId: t.recipeId });
  return G.ok();
}
export function serveCustomer(G, actor, c) {
  const S = G.S, mine = actor.tray.filter((t) => t.customerId === c.id && c.order && t.orderId === c.order.id);
  if (!mine.length) return G.err(actor.tray.length ? 'err.wrongPlate' : 'err.trayEmpty');
  for (const t of mine) {
    const l = c.order.lines.find((x) => x.id === t.lineId);
    if (!l || l.status !== 'TRAY') continue;
    actor.tray.splice(actor.tray.indexOf(t), 1);
    S.bar.slots.find((x) => x.recipeId === t.recipeId).credits--;
    l.status = 'SERVED';
    l.min = minuteOf(S.clock);
  }
  G.tut('serve'); G.emit('served', { id: c.id });
  if (c.order.lines.every((l) => l.status === 'SERVED')) {
    c.state = 'EATING'; c.order.served = S.tick; c.eatMax = c.eat = rndInt(S, 'eat', 18 * 20, 28 * 20); c.lock = null;
  }
  return G.ok();
}
export function tipFor(S, c) {
  const el = c.order.served - c.order.at;
  if (el > LATE) return 0;
  if (S.rank === 0) return 1;
  if (S.priceAdj > 0 && hash01(S.seed, c.id, 'tip') < S.priceAdj * 0.05) return 0;
  const total = c.order.lines.reduce((s, l) => s + l.price, 0);
  return clamp(Math.floor(total * 0.1 + ambience(S) / 35 + (isFavorite(c) ? 1 : 0)), 1, 6);
}
export function isFavorite(c) {
  const prefs = c.regular ? REGULARS[c.regular].favorite : PROFILES[c.profile].preferences;
  return c.order.lines.some((l) => prefs.some((t) => RECIPES[l.recipeId].tags.includes(t) || (t === 'special' && l.special)));
}
// Tek sefer ödeme: receiptId kaydı + kasa + defter + itibar + ilişki tek commit
export function payCustomer(G, c, by) {
  const S = G.S;
  if (!c || c.state !== 'BILL_READY' || c.bill) return G.err('err.noBill');
  if (!c.order.lines.every((l) => l.status === 'SERVED')) return G.err('err.noBill');
  const rid = 'r' + c.order.id;
  if (S.receipts.includes(rid)) return G.err('err.noBill');
  const total = c.order.lines.reduce((s, l) => s + l.price, 0), tip = tipFor(S, c), fav = isFavorite(c), el = c.order.served - c.order.at;
  const quick = el <= QUICK, late = el > LATE, amb = ambience(S);
  const sat = clamp(Math.round(55 + 0.25 * amb + (fav ? 10 : 0) + (quick ? 10 : 0) - (late ? 10 : 0)), 0, 100);
  S.receipts.push(rid); if (S.receipts.length > 300) S.receipts.shift(); S.receiptCount++;
  c.bill = { id: rid, total, tip, by }; c.state = 'PAID'; c.wait = 0; c.lock = null; c.sat = sat;
  money(G, 'sales', total); if (tip) money(G, 'tips', tip);
  S.revenue += total + tip;
  const cogs = c.order.lines.reduce((s, l) => s + l.cost, 0); S.ledger.cogs += cogs; S.life.cogs += cogs;
  onPaid(G, c, { quick, fav, amb, sat });
  G.tut('pay'); G.emit('paid', { id: c.id, total, tip, by, sat });
  return G.ok({ total, tip });
}
export function cancelOrder(G, c) { // onaylı teknik iptal: rezervasyon serbest, tepsideki kalem iadeye döner
  const S = G.S;
  if (c.order) for (const l of c.order.lines) {
    if (l.status === 'RESERVED') S.bar.slots.find((b) => b.recipeId === l.recipeId).reserved--;
    if (l.status !== 'SERVED') l.status = 'CANCELLED';
  }
  c.order = null; sendHome(G, c);
}

export function tickCustomers(G) {
  const S = G.S, spd = 3.3;
  for (const c of [...S.customers]) {
    switch (c.state) {
      case 'APPROACH': if (stepActor(G, c, c.map === 'homestead' ? spd * 1.35 : spd) === 'arrive') { c.state = 'WAIT_ENTRANCE'; c.dir = c.map === 'inn' ? 'u' : 'r'; c.wait = 0; G.emit('arrived', { id: c.id }); } break;
      case 'WAIT_ENTRANCE': c.wait++; if (c.dest) { if (stepActor(G, c, spd) === 'arrive') c.dir = c.map === 'inn' ? 'u' : 'r'; } else c.moving = false; break;
      case 'SEAT_RESERVED': { const s = allSeats(S).find((q) => q.uid === c.seat); setDest(c, 'inn', s.near); c.state = 'WALK_TO_SEAT'; break; }
      case 'WALK_TO_SEAT': if (stepActor(G, c, spd) === 'arrive') { const s = allSeats(S).find((q) => q.uid === c.seat); c.x = px(s.x); c.y = py(s.y); c.dir = s.dir; c.sitting = true; c.state = 'SEATED'; c.wait = 0; G.emit('sat', { id: c.id }); } break;
      case 'SEATED': if (++c.wait >= 20 && !tryOrder(G, c)) { c.state = 'WAIT_MENU'; c.wait = 0; G.emit('noMenu', { id: c.id }); } break;
      case 'WAIT_MENU': if (++c.wait % 20 === 0) tryOrder(G, c); break;
      case 'ORDER_RESERVED': if (++c.wait >= 12) { c.state = 'WAIT_FOOD'; } break;
      case 'WAIT_FOOD': if (++c.wait === 60 * 20) G.emit('reminder', { id: c.id }); break;
      case 'EATING': if (--c.eat <= 0) { c.eat = 0; c.state = 'BILL_READY'; c.wait = 0; G.emit('bill', { id: c.id }); } break;
      case 'BILL_READY': c.wait++; break;
      case 'PAID': if (++c.wait >= 24) sendHome(G, c); break;
      case 'EXITING': if (stepActor(G, c, spd * (c.map === 'inn' ? 1.1 : 1.4)) === 'arrive') { c.state = 'EXITED'; S.customers.splice(S.customers.indexOf(c), 1); G.emit('exited', { id: c.id }); } break;
    }
  }
}
const inService = (c) => ['SEATED', 'WAIT_MENU', 'ORDER_RESERVED', 'WAIT_FOOD', 'EATING', 'BILL_READY', 'PAID', 'WALK_TO_SEAT', 'SEAT_RESERVED'].includes(c.state);
export const guestsInside = (S) => S.customers.filter((c) => c.map === 'inn' || inService(c) || c.state === 'WAIT_ENTRANCE' || c.state === 'APPROACH');

export const commands = {
  setOpen(G, { open }) {
    const S = G.S;
    if (!G.near('door_sign') && !G.near('open_sign')) return G.err('err.far');
    if (!!open === S.open) return G.ok();
    if (open) {
      const e = canOpen(S); if (e) return G.err(e);
      S.open = true; S.spawnIn = !S.flags.firstGuest ? rndInt(S, 'spawn', 60, 90) : S.openedToday ? nextInterval(S) : rndInt(S, 'spawn', 60, 140);
      if (!S.openedToday) { S.openedToday = true; S.stats.openDays = (S.stats.openDays || 0) + 1; }
      G.tut('open'); G.emit('opened', {});
    } else closeDoors(G, false);
    return G.ok();
  },
  seat(G, { customerId, seatUid = null }) {
    const S = G.S, c = S.customers.find((x) => x.id === customerId);
    if (!c || c.state !== 'WAIT_ENTRANCE') return G.err('err.invalid');
    if (!G.near(customerId, 26)) return G.err('err.far');
    const free = freeSeats(S);
    const s = seatUid ? free.find((q) => q.uid === seatUid) : free[0];
    if (!s) return G.err(free.length ? 'err.seatTaken' : 'err.noSeatFree');
    return seatCustomer(G, c, s);
  },
  pickup(G, { lineId = null } = {}) {
    const S = G.S, P = S.player;
    if (!G.near('bar')) return G.err('err.far');
    if (P.batch) return G.err('err.handsBatch');
    if (P.tray.length >= S.trayCap) return G.err('err.trayFull');
    let id = lineId;
    if (!id) { // sıradaki: tepsideki masayla aynı müşteri, sonra en eski
      const w = waitingLines(S), same = w.find((o) => P.tray.some((t) => t.customerId === o.c.id)), n = same || w.find((o) => !o.l.lock) || w[0];
      if (!n) return G.err('err.noOrder');
      id = n.l.id;
    }
    const r = pickupLine(G, P, id);
    if (r.ok) G.tut('tray');
    return r;
  },
  returnLine(G, { lineId }) { if (!G.near('bar')) return G.err('err.far'); return returnTray(G, G.S.player, lineId); },
  serve(G, { customerId }) {
    const S = G.S, c = S.customers.find((x) => x.id === customerId);
    if (!c) return G.err('err.invalid');
    if (!G.near(customerId)) return G.err('err.far');
    return serveCustomer(G, S.player, c);
  },
  pay(G, { customerId }) {
    const S = G.S, c = S.customers.find((x) => x.id === customerId);
    if (!c) return G.err('err.noBill');
    if (c.state === 'BILL_READY' && !G.near(customerId)) return G.err('err.far');
    return payCustomer(G, c, 'player');
  },
  apologize(G, { customerId }) {
    const c = G.S.customers.find((x) => x.id === customerId);
    if (!c || c.state !== 'WAIT_MENU') return G.err('err.invalid');
    sendHome(G, c); G.emit('apology', { id: c.id });
    return G.ok();
  },
  cancelOrder(G, { customerId }) {
    const c = G.S.customers.find((x) => x.id === customerId);
    if (!c || !c.order || !['ORDER_RESERVED', 'WAIT_FOOD'].includes(c.state) || c.order.lines.some((l) => l.status === 'SERVED')) return G.err('err.invalid');
    cancelOrder(G, c); G.emit('apology', { id: c.id });
    return G.ok();
  },
};
export { EVENTS, addTo, faceTo, walkable, cellOf };
