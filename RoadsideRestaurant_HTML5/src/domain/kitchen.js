// İstasyonlar, partiler, bar yuvaları.
import { RECIPES, STATIONS, ITEMS } from '../content/data.js';
import { addTo } from '../core/util.js';
import { barSpec, kitchenStock, recipeUnlocked, slotFree, slotRoom } from './state.js';
import { consume, missingFor } from './economy.js';

export const station = (S, uid) => S.furn.find((f) => f.uid === uid && STATIONS[f.fid]);
export const cookTicksFor = (st, r) => Math.max(80, Math.round(r.cookTicks * STATIONS[st.fid].speed));
export const SHELF_CAP = 2;

export function cookCheck(S, st, rid) {
  const r = RECIPES[rid];
  if (!r || !st || STATIONS[st.fid].type !== r.stationId) return 'err.station';
  if (!recipeUnlocked(S, rid)) return 'err.locked';
  if (st.job) return 'err.busy';
  if (missingFor(S, rid).length) return 'err.ingredients';
  if (st.fuel < r.fuelUnits) return 'err.fuel';
  return null;
}
export function startJob(G, st, rid, by) {
  const S = G.S, r = RECIPES[rid];
  let cost = 0;
  for (const i of r.ingredients) { cost += consume(G, i.itemId, i.qty); if (ITEMS[i.itemId].category === 'fish') S.stats.cookedFish[i.itemId] = 1; }
  st.fuel -= r.fuelUnits; cost += r.fuelUnits * (st.fuelCost || 0);
  const t = cookTicksFor(st, r);
  st.job = { recipeId: rid, left: t, total: t, done: false, qty: r.portions, cost, by };
  S.stats.cooked[rid] = (S.stats.cooked[rid] || 0) + 1;
  G.fact({ k: 'batch', recipeId: rid, station: r.stationId, wood: r.fuelUnits });
  G.tut('cook');
  G.emit('cookStart', { uid: st.uid, recipeId: rid });
}
export function fuelUp(G, st, n) {
  const S = G.S, cap = STATIONS[st.fid].fuelCap;
  const q = Math.min(n, cap - st.fuel, kitchenStock(S, 'wood'));
  if (q <= 0) return 0;
  const c = consume(G, 'wood', q);
  st.fuelCost = Math.round(((st.fuelCost || 0) * st.fuel + c) / (st.fuel + q)); st.fuel += q;
  G.tut('fuel'); G.emit('fuel', { uid: st.uid, n: q });
  return q;
}
// Bar'a partiyi (kısmen) boşalt. Dönen: konan adet
export function pourToBar(G, batch) {
  const S = G.S;
  let b = S.bar.slots.find((x) => x.recipeId === batch.recipeId);
  if (!b) {
    if (S.bar.slots.length >= barSpec(S).slots) {
      const i = S.bar.slots.findIndex((x) => x.total + x.reserved + x.credits === 0);
      if (i < 0) return 0;
      if (S.bar.special === S.bar.slots[i].recipeId) S.bar.special = null;
      S.bar.slots.splice(i, 1);
    }
    b = { recipeId: batch.recipeId, total: 0, reserved: 0, credits: 0, open: true, cost: 0 };
    S.bar.slots.push(b);
  }
  const n = Math.min(batch.qty, slotRoom(S, b));
  if (n <= 0) return 0;
  const c = Math.round((batch.cost * n) / batch.qty);
  b.total += n; b.cost += c; batch.cost -= c; batch.qty -= n;
  G.tut('bar'); G.emit('barFill', { recipeId: b.recipeId, n });
  return n;
}
export const commands = {
  addFuel(G, { uid, n = 1 }) {
    const st = station(G.S, uid);
    if (!st || !STATIONS[st.fid].fuelCap) return G.err('err.invalid');
    if (!G.near(uid)) return G.err('err.far');
    if (st.fuel >= STATIONS[st.fid].fuelCap) return G.err('err.fuelFull');
    const q = fuelUp(G, st, Math.max(1, n | 0));
    return q ? G.ok({ n: q }) : G.err('err.noWood');
  },
  cook(G, { uid, recipeId }) {
    const st = station(G.S, uid), e = cookCheck(G.S, st, recipeId);
    if (e) return G.err(e);
    if (!G.near(uid)) return G.err('err.far');
    if (st.lock) return G.err('err.staffBusy');
    startJob(G, st, recipeId, 'player');
    return G.ok();
  },
  takeBatch(G, { uid }) {
    const S = G.S, st = station(S, uid), P = S.player;
    if (!st || !st.job || !st.job.done) return G.err('err.nothing');
    if (!G.near(uid)) return G.err('err.far');
    if (P.batch) return G.err('err.handsBatch');
    if (P.tray.length) return G.err('err.handsTray');
    P.batch = { recipeId: st.job.recipeId, qty: st.job.qty, cost: st.job.cost };
    st.job = null; if (st.lock) st.lock = null;
    G.tut('take'); G.emit('batchTake', { recipeId: P.batch.recipeId });
    return G.ok();
  },
  placeBatch(G) {
    const S = G.S, P = S.player;
    if (!P.batch) return G.err('err.nothing');
    if (!G.near('bar')) return G.err('err.far');
    const n = pourToBar(G, P.batch);
    if (!n) return G.err(S.bar.slots.some((b) => b.recipeId === P.batch.recipeId) ? 'err.barFull' : 'err.barSlots');
    const left = P.batch.qty;
    if (!left) P.batch = null;
    return G.ok({ n, left });
  },
  returnBatch(G, { uid }) { // boş istasyona veya servis rafına güvenle bırak
    const S = G.S, P = S.player, f = S.furn.find((x) => x.uid === uid);
    if (!P.batch || !f) return G.err('err.nothing');
    if (!G.near(uid)) return G.err('err.far');
    if (f.fid === 'service_shelf') {
      if (S.shelf.length >= SHELF_CAP) return G.err('err.shelfFull');
      S.shelf.push(P.batch); P.batch = null; G.emit('stored', { n: 1 });
      return G.ok();
    }
    if (!STATIONS[f.fid] || STATIONS[f.fid].type !== RECIPES[P.batch.recipeId].stationId) return G.err('err.station');
    if (f.job || f.lock) return G.err('err.busy');
    f.job = { recipeId: P.batch.recipeId, left: 0, total: 1, done: true, qty: P.batch.qty, cost: P.batch.cost, by: 'player' };
    P.batch = null; G.emit('stored', { n: 1 });
    return G.ok();
  },
  shelfTake(G, { uid, i = 0 }) {
    const S = G.S, P = S.player;
    if (!S.shelf[i]) return G.err('err.nothing');
    if (!G.near(uid)) return G.err('err.far');
    if (P.batch) return G.err('err.handsBatch');
    if (P.tray.length) return G.err('err.handsTray');
    P.batch = S.shelf.splice(i, 1)[0]; G.emit('batchTake', { recipeId: P.batch.recipeId });
    return G.ok();
  },
  toggleMenu(G, { recipeId }) {
    const b = G.S.bar.slots.find((x) => x.recipeId === recipeId);
    if (!b) return G.err('err.invalid');
    b.open = !b.open; G.emit('menu', {});
    return G.ok({ open: b.open });
  },
  setSpecial(G, { recipeId }) {
    const S = G.S;
    if (recipeId && !S.bar.slots.some((b) => b.recipeId === recipeId)) return G.err('err.invalid');
    S.bar.special = S.bar.special === recipeId ? null : recipeId; G.emit('menu', {});
    return G.ok();
  },
  emptySlot(G, { recipeId }) { // ayrılmamış porsiyonları komşulara bağışla: ücret yok
    const S = G.S, b = S.bar.slots.find((x) => x.recipeId === recipeId);
    if (!b) return G.err('err.invalid');
    if (!G.near('bar')) return G.err('err.far');
    const n = slotFree(b);
    if (n > 0) { b.cost -= Math.round((b.cost * n) / b.total); b.total -= n; }
    if (b.total + b.reserved + b.credits === 0) { S.bar.slots.splice(S.bar.slots.indexOf(b), 1); if (S.bar.special === recipeId) S.bar.special = null; }
    G.emit('menu', {});
    return G.ok({ n });
  },
};
export function tickKitchen(G) {
  for (const f of G.S.furn) if (f.job && !f.job.done && --f.job.left <= 0) { f.job.left = 0; f.job.done = true; G.emit('cookDone', { uid: f.uid, recipeId: f.job.recipeId }); }
}
export { addTo };
