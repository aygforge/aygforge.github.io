// GameState: tamamı düz JSON. Görsel/rota önbellekleri burada tutulmaz.
import { RANKS, START, UPGRADES, BAR_LEVELS, RECIPES, REGULARS, STAFF, EXPANSION_SEATS, FURNITURE, STATIONS, CROPS, ITEMS } from '../content/data.js';
import { TILE, hash32 } from '../core/util.js';

export const SCHEMA_VERSION = 1;
export const CONTENT_VERSION = 'gdd-2.0';
export const px = (c) => c * TILE + 8;       // hücre → ayak noktası x
export const py = (c) => c * TILE + 11;      // hücre → ayak noktası y
export const cellOf = (a) => [Math.floor(a.x / TILE), Math.floor(a.y / TILE)];

export const emptyLedger = () => ({ sales: 0, tips: 0, quests: 0, festivals: 0, chapters: 0, supplies: 0, furniture: 0, invest: 0, wages: 0, cogs: 0 });
export const INCOME = ['sales', 'tips', 'quests', 'festivals', 'chapters'];
export const EXPENSE = ['supplies', 'furniture', 'invest', 'wages'];

export function newState(seed = 12345, name = '') {
  seed = seed >>> 0;
  const S = {
    schemaVersion: SCHEMA_VERSION, contentVersion: CONTENT_VERSION, name, seed,
    rng: { spawn: hash32(seed, 'spawn'), order: hash32(seed, 'order'), eat: hash32(seed, 'eat'), fish: hash32(seed, 'fish'), tip: hash32(seed, 'tip') },
    tick: 0, day: 1, clock: 0, nextId: 100, layoutRev: 1, exp: 0, pace: 'normal', autoCatch: false, priceAdj: 0,
    open: false, openedToday: false, openTicks: 0, spawnIn: -1, spawnsToday: 0, weather: 'sunny',
    gold: START.gold, rank: 0, paid: 0, revenue: 0,
    ledger: emptyLedger(), life: emptyLedger(), dayStartGold: START.gold,
    player: { map: 'inn', x: px(26), y: py(9), dir: 'd', path: null, input: [0, 0], bag: {}, tray: [], batch: null, act: null, seed: 'carrot_seed', moving: false },
    pantry: {}, crate: { ...START.crate }, crateFurn: {}, crateOrders: [], depot: {}, cost: {},
    orders: [], shop: {}, reliefDay: 0,
    furn: [], undo: null, craft: null, hearthOn: true,
    bar: { level: 0, slots: [], special: null }, shelf: [],
    upgrades: {}, builds: [], trayCap: 2, rod: 0,
    customers: [], queue: [], receipts: [], receiptCount: 0,
    regulars: {}, visitPlan: { list: [], used: 0 }, stories: {},
    staff: {}, cookPlan: [],
    garden: { size: 12, cells: [] }, trees: {}, gather: {}, branchDay: 0, fishing: { counts: {}, first: 0, cast: null },
    event: null, eventLog: [], festival: null, cups: {}, quests: [], offers: [], questKinds: {}, badges: {}, chapter: 0,
    stats: { cooked: {}, served: {}, sold: {}, planted: {}, harvested: {}, caught: {}, bought: {}, cookedFish: {}, decor: {}, owned: {}, placed: {}, orderDays: 0, orderCount: 0, watered: 0, harvestTotal: 0, caughtTotal: 0, quick: 0, portions: 0, r3Portions: 0, shifts: 0, reports: 0, satSum: 0, satN: 0, customers: 0, wood: 0 },
    today: { customers: 0, portions: 0, served: {}, satSum: 0, satN: 0, unlocked: [] },
    reports: [], tut: { step: 0, done: false }, flags: {}, visited: { inn: 1 }, log: [], playTicks: 0,
  };
  for (const id of Object.keys(ITEMS)) if (START.crate[id]) S.cost[id] = 0;
  addFurn(S, 'pot', 10, 5, 0, 'pot0');
  addFurn(S, 'table_small', 11, 15, 0);
  for (const [x, y, r] of [[10, 15, 0], [10, 16, 0], [13, 15, 1], [13, 16, 1]]) addFurn(S, 'stool', x, y, r);
  S.stats.owned = { table_small: 1, stool: 4 }; S.stats.placed = { table_small: 1, stool: 1 };
  for (let i = 0; i < 36; i++) S.garden.cells.push({ s: 0, c: null, n: 0, w: 0, k: 0 });
  for (const id of Object.keys(REGULARS)) S.regulars[id] = { rel: 0, last: 0, visits: 0, seen: 0, reward: 0 };
  for (const id of Object.keys(STAFF)) S.staff[id] = null;
  return S;
}
export function addFurn(S, fid, x, y, rot = 0, uid = null) {
  const f = { uid: uid || 'f' + S.nextId++, fid, x, y, rot };
  if (STATIONS[fid]) { f.fuel = 0; f.job = null; f.lock = null; }
  S.furn.push(f); S.layoutRev++;
  return f;
}
export const furnDef = (fid) => (fid === 'pot' ? { id: 'pot', w: 2, h: 2, mount: 'floor', kind: 'station', solid: true, fixed: true } : FURNITURE[fid]);
export function furnSize(f) {
  const d = furnDef(f.fid);
  return d.kind === 'table' && f.rot % 2 && d.w !== d.h ? [d.h, d.w] : [d.w, d.h];
}
export const bagSlots = (S) => RANKS[S.rank].bag;
export const slotsUsed = (bag) => Object.values(bag).reduce((s, q) => s + Math.ceil(q / 99), 0);
export function bagRoom(S, id) {
  const bag = S.player.bag, q = bag[id] || 0;
  const free = bagSlots(S) - slotsUsed(bag);
  return free * 99 + (q % 99 ? 99 - (q % 99) : 0);
}
export const barSpec = (S) => BAR_LEVELS[S.bar.level];
export const slotFree = (b) => b.total - b.reserved;
export const slotRoom = (S, b) => barSpec(S).cap - b.total - b.credits;
export const recipeUnlocked = (S, id) => S.rank >= RECIPES[id].unlock.rank && S.paid >= RECIPES[id].unlock.minPaid;
export const stationsOf = (S, type) => S.furn.filter((f) => STATIONS[f.fid] && STATIONS[f.fid].type === type);
export const hasStation = (S, type) => S.furn.some((f) => STATIONS[f.fid] && STATIONS[f.fid].type === type);
export const canMake = (S, id) => recipeUnlocked(S, id) && hasStation(S, RECIPES[id].stationId);
export const itemUnlocked = (S, id) => S.rank >= ITEMS[id].unlockRank;
export const seatCap = (S) => Math.min(RANKS[S.rank].seats, EXPANSION_SEATS[S.exp]);
export const owned = (S, id) => (S.player.bag[id] || 0) + (S.pantry[id] || 0) + (S.crate[id] || 0);
export const kitchenStock = (S, id) => (S.pantry[id] || 0) + (S.player.bag[id] || 0);
export const priceOf = (S, id) => Math.max(1, Math.round(RECIPES[id].price * (1 + S.priceAdj / 100)));
export const freeMeals = (S) => S.bar.slots.reduce((s, b) => s + (b.open && RECIPES[b.recipeId].role === 'meal' ? slotFree(b) : 0), 0);
export const upgradeOwned = (S, id) => !!S.upgrades[id];
export const upgradeState = (S, id) => {
  const u = UPGRADES[id];
  if (S.upgrades[id]) return 'owned';
  if (S.builds.some((b) => b.id === id)) return 'building';
  if (S.rank < u.unlockRank) return 'rank';
  if (u.needs && !S.upgrades[u.needs]) return 'needs';
  return 'ready';
};
export const cropReady = (c) => !!c.c && c.n >= CROPS[c.c].wateredNights;
export function cropStage(c) {
  if (!c.c) return -1;
  const need = CROPS[c.c].wateredNights;
  if (c.n >= need) return 3;
  if (c.n <= 0) return 0;
  return need <= 2 ? 1 + (c.n > 1 ? 1 : 0) : Math.min(2, Math.ceil((c.n / (need - 1)) * 2));
}
