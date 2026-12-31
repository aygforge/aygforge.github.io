// Güvenilmeyen kayıt verisi: beyaz liste + sınırlar + başvuru denetimi. Şema dışı alanlar atılır.
import { ITEMS, RECIPES, FURNITURE, CROPS, PROFILES, REGULARS, STAFF, EVENTS, FESTIVALS, QUESTS, ACHIEVEMENTS, UPGRADES, WEATHERS, MAP_IDS, FISH, GARDEN_LEVELS, BAR_LEVELS, CHAPTERS } from '../content/data.js';
import { newState, INCOME, EXPENSE, SCHEMA_VERSION, CONTENT_VERSION, cellOf, px, py, furnDef } from '../domain/state.js';
import { TREE_IDS, GATHER_IDS, FISH_SPOTS, getMap } from '../world/maps.js';
import { CLOSE_TICK, clone, has } from '../core/util.js';
import { checkInvariants } from '../domain/invariants.js';
import { navGrid, walkable } from '../domain/nav.js';
import { newProg } from '../domain/progress.js';

const MAXQ = 1e7, STATES = ['APPROACH', 'WAIT_ENTRANCE', 'SEAT_RESERVED', 'WALK_TO_SEAT', 'SEATED', 'WAIT_MENU', 'ORDER_RESERVED', 'WAIT_FOOD', 'EATING', 'BILL_READY', 'PAID', 'EXITING'];
class Bad extends Error {}
const need = (c, w) => { if (!c) throw new Bad(w); };
const int = (v, a, b, w) => { need(Number.isInteger(v) && v >= a && v <= b, w); return v; };
const num = (v, a, b, w) => { need(Number.isFinite(v) && v >= a && v <= b, w); return v; };
const str = (v, re, w) => { need(typeof v === 'string' && v.length <= 48 && re.test(v), w); return v; };
const ID = /^[A-Za-z0-9_:.-]{1,48}$/;
const oneOf = (v, l, w) => { need(l.includes(v), w); return v; };
const bool = (v) => !!v;
const obj = (v, w) => { need(v && typeof v === 'object' && !Array.isArray(v), w); return v; };
const arr = (v, n, w) => { need(Array.isArray(v) && v.length <= n, w); return v; };
const dir = (v) => (['d', 'u', 'l', 'r'].includes(v) ? v : 'd');
const bagOf = (o, dict, w, max = MAXQ, min = 1) => { const r = {}; for (const [k, v] of Object.entries(obj(o, w))) { need(has(dict, k), w + '.' + k); r[k] = int(v, min, max, w + '.' + k); } return r; };
const keySet = (ids) => Object.fromEntries(ids.map((i) => [i, 1]));
const TREES = keySet(TREE_IDS), GATHER = keySet(GATHER_IDS), MAPS = keySet(MAP_IDS);
const batch = (b, w) => (b ? { recipeId: oneOf(b.recipeId, Object.keys(RECIPES), w), qty: int(b.qty, 1, 12, w), cost: num(b.cost, 0, MAXQ, w) } : null);
const cells = (p, w) => (p ? arr(p, 400, w).map((c) => [int(c[0], 0, 99, w), int(c[1], 0, 99, w)]) : null);
const dest = (d, w) => (d ? { ...pickDest(d, w) } : null);
function pickDest(d, w) { const o = {}; for (const [k, v] of Object.entries(obj(d, w))) { if (k === 'map') o.map = oneOf(v, MAP_IDS, w); else if (k === 'cells') o.cells = cells(v, w); else if (/^(try|retry|fail|wait|n|i)$/.test(k)) o[k] = num(v, 0, 1e6, w); } need(o.map && o.cells, w); return o; }
const tray = (t, w) => arr(t, 4, w).map((x) => ({ lineId: str(x.lineId, ID, w), orderId: str(x.orderId, ID, w), customerId: str(x.customerId, ID, w), recipeId: oneOf(x.recipeId, Object.keys(RECIPES), w), cost: num(x.cost, 0, MAXQ, w) }));
const flat = (o, w, n = 400) => { const r = {}; const e = Object.entries(obj(o, w)); need(e.length <= n, w); for (const [k, v] of e) { need(/^[A-Za-z0-9_]{1,40}$/.test(k), w); r[k] = num(v, 0, 1e9, w); } return r; };
const prog = (goal, p, w) => { const base = newProg(goal); arr(p, 12, w); need(p.length === base.length, w); return p.map((q) => { const o = { n: int(q.n, 0, MAXQ, w), set: arr(q.set || [], 500, w).map((s) => (typeof s === 'number' ? int(s, 0, 1e6, w) : str(s, /^[A-Za-z0-9_]{0,40}$/, w))) }; if (q.day !== undefined) o.day = int(q.day, 0, 1e6, w); return o; }); };

function build(r) {
  obj(r, 'root'); need(r.schemaVersion === SCHEMA_VERSION, 'schema');
  const S = newState(int(r.seed, 0, 4294967295, 'seed'), typeof r.name === 'string' ? r.name.slice(0, 24) : '');
  S.contentVersion = CONTENT_VERSION;
  for (const k of Object.keys(S.rng)) S.rng[k] = int(r.rng[k], 0, 4294967295, 'rng');
  for (const k of ['tick', 'playTicks', 'nextId', 'layoutRev', 'paid', 'revenue', 'receiptCount', 'spawnsToday', 'reliefDay', 'openTicks']) S[k] = int(r[k], 0, 1e9, k);
  S.day = int(r.day, 1, 100000, 'day'); S.clock = int(r.clock, 0, CLOSE_TICK, 'clock'); S.exp = int(r.exp, 0, 4, 'exp'); S.rank = int(r.rank, 0, 5, 'rank');
  S.pace = oneOf(r.pace, ['normal', 'calm'], 'pace'); S.autoCatch = bool(r.autoCatch); S.priceAdj = int(r.priceAdj, -10, 10, 'priceAdj');
  S.open = bool(r.open); S.openedToday = bool(r.openedToday); S.spawnIn = int(r.spawnIn, -1, 1e6, 'spawnIn'); S.weather = oneOf(r.weather, WEATHERS, 'weather');
  S.gold = int(r.gold, 0, 1e9, 'gold'); S.dayStartGold = int(r.dayStartGold, 0, 1e9, 'dayStartGold');
  for (const L of ['ledger', 'life']) for (const k of [...INCOME, ...EXPENSE, 'cogs']) S[L][k] = num(r[L][k], 0, 1e12, L);
  S.pantry = bagOf(r.pantry, ITEMS, 'pantry'); S.crate = bagOf(r.crate, ITEMS, 'crate'); S.crateFurn = bagOf(r.crateFurn, FURNITURE, 'crateFurn'); S.depot = bagOf(r.depot, FURNITURE, 'depot');
  S.cost = bagOf(r.cost, ITEMS, 'cost', 1e9, 0); S.shop = bagOf(r.shop, ITEMS, 'shop', 1000);
  const P = obj(r.player, 'player'), Q = S.player;
  Q.map = oneOf(P.map, MAP_IDS, 'player.map'); Q.x = num(P.x, 0, 1000, 'player.x'); Q.y = num(P.y, 0, 1000, 'player.y'); Q.dir = dir(P.dir); Q.bag = bagOf(P.bag, ITEMS, 'bag', 99 * 40); Q.batch = batch(P.batch, 'player.batch'); Q.tray = tray(P.tray, 'player.tray');
  Q.seed = has(ITEMS, P.seed) ? P.seed : 'carrot_seed';
  if (P.act) { const a = P.act; Q.act = { kind: oneOf(a.kind, ['till', 'plant', 'water', 'harvest', 'chop', 'gather'], 'act'), left: int(a.left, 0, 100, 'act'), total: int(a.total, 1, 100, 'act'), data: actData(a.data) }; }
  S.orders = arr(r.orders, 200, 'orders').map((o) => ({ id: str(o.id, ID, 'order'), day: int(o.day, 1, 1e5, 'order'), due: int(o.due, 1, 1e5, 'order'), items: bagOf(o.items, ITEMS, 'order'), furn: bagOf(o.furn, FURNITURE, 'order'), total: int(o.total, 0, 1e9, 'order'), status: oneOf(o.status, ['pending', 'delivered', 'claimed'], 'order') }));
  need(new Set(S.orders.map((o) => o.id)).size === S.orders.length, 'order.dup');
  S.crateOrders = arr(r.crateOrders, 200, 'crateOrders').map((o) => str(o, ID, 'crateOrders'));
  S.furn = arr(r.furn, 400, 'furn').map((f) => {
    const fid = f.fid === 'pot' ? 'pot' : oneOf(f.fid, Object.keys(FURNITURE), 'furn'), o = { uid: str(f.uid, ID, 'furn'), fid, x: int(f.x, 0, 39, 'furn'), y: int(f.y, 0, 29, 'furn'), rot: int(f.rot || 0, 0, 3, 'furn') };
    if (furnDef(fid).kind === 'station') { o.fuel = int(f.fuel, 0, 20, 'fuel'); if (f.fuelCost !== undefined) o.fuelCost = num(f.fuelCost, 0, 1e6, 'fuel'); o.lock = f.lock && has(STAFF, f.lock) ? f.lock : null; o.job = f.job ? { ...batch(f.job, 'job'), left: int(f.job.left, 0, 10000, 'job'), total: int(f.job.total, 1, 10000, 'job'), done: bool(f.job.done), by: String(f.job.by).slice(0, 16) } : null; }
    return o;
  });
  need(new Set(S.furn.map((f) => f.uid)).size === S.furn.length && S.furn.filter((f) => f.fid === 'pot').length === 1, 'furn.uid');
  if (r.undo) { const u = r.undo; S.undo = { k: oneOf(u.k, ['place', 'move', 'store'], 'undo'), uid: str(u.uid, ID, 'undo') }; if (u.fid) S.undo.fid = oneOf(u.fid, Object.keys(FURNITURE), 'undo'); for (const k of ['x', 'y', 'rot']) if (u[k] !== undefined) S.undo[k] = int(u[k], 0, 60, 'undo'); }
  S.craft = r.craft ? { fid: oneOf(r.craft.fid, Object.keys(FURNITURE), 'craft'), left: int(r.craft.left, 0, 10000, 'craft'), total: int(r.craft.total, 1, 10000, 'craft') } : null;
  S.hearthOn = bool(r.hearthOn);
  S.bar.level = int(r.bar.level, 0, BAR_LEVELS.length - 1, 'bar'); S.bar.special = r.bar.special && has(RECIPES, r.bar.special) ? r.bar.special : null;
  S.bar.slots = arr(r.bar.slots, 8, 'bar').map((b) => ({ recipeId: oneOf(b.recipeId, Object.keys(RECIPES), 'bar'), total: int(b.total, 0, 99, 'bar'), reserved: int(b.reserved, 0, 99, 'bar'), credits: int(b.credits, 0, 99, 'bar'), open: bool(b.open), cost: num(b.cost, 0, 1e9, 'bar') }));
  S.shelf = arr(r.shelf, 2, 'shelf').map((b) => batch(b, 'shelf'));
  S.upgrades = bagOf(r.upgrades, UPGRADES, 'upgrades', 1); S.builds = arr(r.builds, 20, 'builds').map((b) => ({ id: oneOf(b.id, Object.keys(UPGRADES), 'builds'), due: int(b.due, 1, 1e5, 'builds') }));
  S.trayCap = int(r.trayCap, 2, 4, 'trayCap'); S.rod = int(r.rod, 0, 1, 'rod');
  S.customers = arr(r.customers, 60, 'customers').map((c) => {
    need(c.regular ? has(REGULARS, c.regular) : has(PROFILES, c.profile), 'customer.kind');
    const o = { id: str(c.id, ID, 'customer'), profile: c.regular ? null : c.profile, regular: c.regular || null, v: int(c.v, 0, 99, 'customer'), name: int(c.name, 0, 99, 'customer'), state: oneOf(c.state, STATES, 'customer.state'), map: oneOf(c.map, MAP_IDS, 'customer.map'), x: num(c.x, -40, 1000, 'customer.x'), y: num(c.y, -40, 1000, 'customer.y'), dir: dir(c.dir), path: cells(c.path, 'customer.path'), dest: dest(c.dest, 'customer.dest'), seat: c.seat ? str(c.seat, ID, 'customer') : null, order: null, wait: int(c.wait, 0, 1e8, 'customer'), eat: int(c.eat, 0, 1e5, 'customer'), eatMax: int(c.eatMax, 0, 1e5, 'customer'), bill: null, group: c.group ? str(c.group, ID, 'customer') : null, lock: c.lock && has(STAFF, c.lock) ? c.lock : null, born: int(c.born, 0, 1e9, 'customer'), moving: bool(c.moving) };
    if (c.sitting !== undefined) o.sitting = bool(c.sitting);
    walker(o, c, 'customer');
    if (c.qi !== undefined) o.qi = int(c.qi, 0, 40, 'customer'); if (c.seatAt !== undefined) o.seatAt = int(c.seatAt, 0, 1e9, 'customer'); if (c.sat !== undefined) o.sat = int(c.sat, 0, 100, 'customer');
    if (c.bill) o.bill = { id: str(c.bill.id, ID, 'bill'), total: int(c.bill.total, 0, 1e6, 'bill'), tip: int(c.bill.tip, 0, 100, 'bill'), by: String(c.bill.by).slice(0, 16) };
    if (c.order) o.order = { id: str(c.order.id, ID, 'order'), at: int(c.order.at, 0, 1e9, 'order'), served: int(c.order.served, 0, 1e9, 'order'), lines: arr(c.order.lines, 3, 'order').map((l) => { const q = { id: str(l.id, ID, 'line'), recipeId: oneOf(l.recipeId, Object.keys(RECIPES), 'line'), price: int(l.price, 1, 1000, 'line'), status: oneOf(l.status, ['RESERVED', 'TRAY', 'SERVED', 'CANCELLED'], 'line'), cost: num(l.cost, 0, 1e9, 'line'), special: bool(l.special), lock: l.lock && has(STAFF, l.lock) ? l.lock : null }; if (l.min !== undefined) q.min = int(l.min, 0, 2000, 'line'); return q; }) };
    return o;
  });
  const cids = new Set(S.customers.map((c) => c.id)); need(cids.size === S.customers.length, 'customer.dup');
  S.queue = arr(r.queue, 40, 'queue').map((q) => str(q, ID, 'queue')); need(S.queue.every((q) => cids.has(q)), 'queue.ref');
  S.receipts = arr(r.receipts, 400, 'receipts').map((q) => str(q, ID, 'receipts'));
  for (const id of Object.keys(REGULARS)) { const q = obj(r.regulars[id], 'regulars'); S.regulars[id] = { rel: int(q.rel, 0, 1e6, 'rel'), last: int(q.last, 0, 1e6, 'rel'), visits: int(q.visits, 0, 1e6, 'rel'), seen: int(q.seen, 0, 3, 'rel'), reward: int(q.reward, 0, 1, 'rel') }; }
  S.visitPlan = { list: arr(r.visitPlan.list, 10, 'visit').map((i) => oneOf(i, Object.keys(REGULARS), 'visit')), used: int(r.visitPlan.used, 0, 10, 'visit') };
  S.stories = {}; for (const [k, v] of Object.entries(obj(r.stories, 'stories'))) { need(/^[a-z]+[123]$/.test(k) && has(REGULARS, k.slice(0, -1)), 'stories'); S.stories[k] = { choice: int(v.choice, 0, 1, 'stories'), day: int(v.day, 1, 1e5, 'stories') }; }
  for (const id of Object.keys(STAFF)) {
    const w = r.staff[id]; if (!w) { S.staff[id] = null; continue; }
    S.staff[id] = { id, map: 'inn', x: num(w.x, 0, 1000, 'staff'), y: num(w.y, 0, 1000, 'staff'), dir: dir(w.dir), path: cells(w.path, 'staff'), dest: dest(w.dest, 'staff'), tray: tray(w.tray, 'staff.tray'), batch: batch(w.batch, 'staff.batch'), task: task(w.task), on: bool(w.on), paidDay: int(w.paidDay, 0, 1e5, 'staff'), auto: bool(w.auto), rest: int(w.rest || 0, 0, 1e6, 'staff'), act: ['greet', 'use'].includes(w.act) ? w.act : null, moving: bool(w.moving) };
    walker(S.staff[id], w, 'staff'); if (w.carry !== undefined) S.staff[id].carry = w.carry === 'ingredients' ? w.carry : null;
  }
  S.cookPlan = arr(r.cookPlan, 3, 'cookPlan').map((p) => ({ recipeId: oneOf(p.recipeId, Object.keys(RECIPES), 'cookPlan'), target: int(p.target, 4, 40, 'cookPlan') }));
  S.garden.size = oneOf(r.garden.size, GARDEN_LEVELS, 'garden');
  S.garden.cells = arr(r.garden.cells, 36, 'garden').map((c) => { const o = { s: int(c.s, 0, 1, 'garden'), c: c.c ? oneOf(c.c, Object.keys(CROPS), 'garden') : null, n: int(c.n, 0, 99, 'garden'), w: int(c.w, 0, 1, 'garden'), k: num(c.k, 0, 1e6, 'garden') }; if (c.t) o.t = int(c.t, 0, 9, 'garden'); return o; }); need(S.garden.cells.length === 36, 'garden');
  S.trees = {}; for (const [k, v] of Object.entries(obj(r.trees, 'trees'))) { need(has(TREES, k), 'trees'); S.trees[k] = { hits: int(v.hits, 0, 3, 'trees'), cut: int(v.cut, 0, 1e5, 'trees') }; }
  S.gather = bagOf(r.gather, GATHER, 'gather', 1e5); S.branchDay = int(r.branchDay, 0, 1e5, 'branch');
  S.fishing = { counts: bagOf(r.fishing.counts, FISH_SPOTS, 'fishing', 3), first: int(r.fishing.first, 0, 1e5, 'fishing'), cast: r.fishing.cast ? { id: oneOf(r.fishing.cast.id, Object.keys(FISH_SPOTS), 'cast'), phase: oneOf(r.fishing.cast.phase, ['wait', 'bite'], 'cast'), left: int(r.fishing.cast.left, 0, 1000, 'cast') } : null };
  if (r.event) S.event = { id: oneOf(r.event.id, Object.keys(EVENTS), 'event'), occ: str(r.event.occ, ID, 'event'), prog: prog(EVENTS[r.event.id].goal, r.event.prog, 'event'), done: bool(r.event.done) };
  S.eventLog = arr(r.eventLog, 10, 'eventLog').map((e) => ({ id: oneOf(e.id, Object.keys(EVENTS), 'eventLog'), day: int(e.day, 1, 1e5, 'eventLog') }));
  if (r.festival) S.festival = { id: oneOf(r.festival.id, Object.keys(FESTIVALS), 'festival'), occ: str(r.festival.occ, ID, 'festival'), prog: prog(FESTIVALS[r.festival.id].goal, r.festival.prog, 'festival'), done: bool(r.festival.done) };
  S.cups = bagOf(r.cups, FESTIVALS, 'cups'); S.questKinds = bagOf(r.questKinds, QUESTS, 'questKinds'); S.badges = bagOf(r.badges, ACHIEVEMENTS, 'badges'); S.chapter = int(r.chapter, 0, CHAPTERS.length, 'chapter');
  S.quests = arr(r.quests, 3, 'quests').map((q) => ({ id: oneOf(q.id, Object.keys(QUESTS), 'quests'), occ: str(q.occ, ID, 'quests'), day: int(q.day, 1, 1e5, 'quests'), left: int(q.left, 0, 7, 'quests'), prog: prog(QUESTS[q.id].goal, q.prog, 'quests'), done: bool(q.done) }));
  S.offers = arr(r.offers, 3, 'offers').map((q) => oneOf(q, Object.keys(QUESTS), 'offers'));
  const D = { cooked: RECIPES, served: RECIPES, sold: RECIPES, planted: CROPS, harvested: CROPS, caught: FISH, bought: ITEMS, cookedFish: ITEMS, decor: FURNITURE, owned: FURNITURE, placed: FURNITURE };
  for (const k of Object.keys(D)) S.stats[k] = bagOf(r.stats[k], D[k], 'stats.' + k);
  for (const [k, v] of Object.entries(r.stats)) if (typeof v === 'number' && /^[a-zA-Z0-9]{1,24}$/.test(k)) S.stats[k] = num(v, 0, 1e12, 'stats');
  const T = r.today; S.today = { customers: int(T.customers, 0, 1e5, 'today'), portions: int(T.portions, 0, 1e5, 'today'), served: bagOf(T.served, RECIPES, 'today'), satSum: num(T.satSum, 0, 1e8, 'today'), satN: int(T.satN, 0, 1e5, 'today'), unlocked: arr(T.unlocked, 100, 'today').map((u) => str(u, ID, 'today')) };
  S.reports = arr(r.reports, 14, 'reports').map((p) => { const o = {}; for (const [k, v] of Object.entries(obj(p, 'reports'))) if (typeof v === 'number' && /^[a-zA-Z]{1,16}$/.test(k)) o[k] = num(v, -1e12, 1e12, 'reports'); o.top = arr(p.top, 3, 'reports').map(([i, n]) => [oneOf(i, Object.keys(RECIPES), 'reports'), int(n, 0, 1e5, 'reports')]); o.unlocked = arr(p.unlocked, 100, 'reports').map((u) => str(u, ID, 'reports')); return o; });
  S.tut = { step: int(r.tut.step, 0, 20, 'tut'), done: bool(r.tut.done) }; if (r.tut.did) S.tut.did = flat(r.tut.did, 'tut', 30);
  S.flags = flat(r.flags, 'flags'); S.visited = bagOf(r.visited, MAPS, 'visited', 1); S.log = [];
  // Güvenli konum: duvara gömülü oyuncu doğuş noktasına alınır
  const g = navGrid(S, Q.map), [cx, cy] = cellOf(Q); if (!walkable(g, cx, cy)) { const m = getMap(Q.map, S), sp = m.fast || Object.values(m.spawn)[0]; Q.x = px(sp[0]); Q.y = py(sp[1]); }
  const seatIds = new Set(S.furn.map((f) => f.uid)); for (const c of S.customers) need(!c.seat || seatIds.has(c.seat), 'seat.ref');
  for (const c of S.customers) if (['WAIT_FOOD', 'EATING', 'BILL_READY', 'PAID', 'ORDER_RESERVED'].includes(c.state)) need(c.order && c.seat, 'customer.order');
  return S;
}
const actData = (d) => { const o = {}; if (d.i !== undefined) o.i = int(d.i, 0, 35, 'act'); if (d.crop) o.crop = oneOf(d.crop, Object.keys(CROPS), 'act'); if (d.id) o.id = str(d.id, ID, 'act'); return o; };
const walker = (o, a, w) => { for (const k of ['stuck', 'warp']) if (a[k] !== undefined) o[k] = int(a[k], 0, 1e9, w); return o; };
function task(t) { if (!t) return null; const o = {}; for (const [k, v] of Object.entries(obj(t, 'task'))) { if (typeof v === 'number') o[k] = num(v, -1, 1e9, 'task'); else if (typeof v === 'string') o[k] = str(v, ID, 'task'); else if (Array.isArray(v)) o[k] = arr(v, 8, 'task').map((x) => str(x, ID, 'task')); else if (typeof v === 'boolean') o[k] = v; else if (v === null) o[k] = null; } return o; }
export function sanitizeState(raw) {
  try { const S = build(clone(raw)); const bad = checkInvariants(S); if (bad) return { ok: false, why: 'invariant:' + bad }; return { ok: true, state: S }; } catch (e) { return { ok: false, why: e instanceof Bad ? e.message : 'shape:' + (e && e.message) }; }
}
