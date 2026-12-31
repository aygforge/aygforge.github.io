// Para ve stok: her hareket deftere işlenir, negatif değere izin yok.
import { ITEMS, SHOP_MARKUP, SHOP_DAILY, RECIPES, STATIONS, FURNITURE, RELIEF, CROPS } from '../content/data.js';
import { addTo } from '../core/util.js';
import { bagRoom, owned, INCOME, itemUnlocked, kitchenStock, recipeUnlocked, stationsOf } from './state.js';

export function money(G, cat, amount) { // amount>0 daima; yön kategoriden gelir
  const S = G.S;
  if (!Number.isInteger(amount) || amount < 0) throw new Error('money:' + cat + ':' + amount);
  const inc = INCOME.includes(cat);
  if (!inc && S.gold < amount) throw new Error('money:negative');
  S.gold += inc ? amount : -amount;
  S.ledger[cat] += amount; S.life[cat] += amount;
  G.emit('gold', { cat, amount: inc ? amount : -amount });
}
// Stok maliyeti: ağırlıklı ortalama, tamsayı mili-G
export function acquire(G, where, id, qty, milli) {
  const S = G.S, before = owned(S, id);
  S.cost[id] = before + qty > 0 ? Math.round(((S.cost[id] || 0) * before + milli) / (before + qty)) : 0;
  addTo(where === 'bag' ? S.player.bag : where === 'crate' ? S.crate : S.pantry, id, qty);
}
export function consume(G, id, qty) { // önce kiler, sonra çanta
  const S = G.S, a = Math.min(S.pantry[id] || 0, qty);
  if (a) addTo(S.pantry, id, -a);
  if (qty - a) addTo(S.player.bag, id, -(qty - a));
  return (S.cost[id] || 0) * qty;
}
export function missingFor(S, rid) {
  return RECIPES[rid].ingredients.map((i) => ({ id: i.itemId, need: i.qty, have: kitchenStock(S, i.itemId) })).filter((m) => m.have < m.need);
}
export const cartTotal = (items, furn) => Object.entries(items || {}).reduce((s, [id, q]) => s + ITEMS[id].buyPrice * q, 0) + Object.entries(furn || {}).reduce((s, [id, q]) => s + FURNITURE[id].price * q, 0);
export const shopPrice = (id) => Math.ceil(ITEMS[id].buyPrice * SHOP_MARKUP - 1e-9);
export const furnShopPrice = (id) => Math.ceil(FURNITURE[id].price * SHOP_MARKUP - 1e-9);

function checkQty(o, okId) {
  if (!o || typeof o !== 'object') return false;
  for (const [id, q] of Object.entries(o)) if (!okId(id) || !Number.isInteger(q) || q <= 0 || q > 999) return false;
  return true;
}
export const commands = {
  // Posta siparişi: tek işlem, benzersiz sipariş kimliği, ertesi sabah teslim
  order(G, { items = {}, furn = {} }) {
    const S = G.S;
    if (!G.near('mailbox')) return G.err('err.far');
    if (!checkQty(items, (id) => ITEMS[id] && itemUnlocked(S, id)) || !checkQty(furn, (id) => FURNITURE[id] && !FURNITURE[id].rewardOnly && S.rank >= FURNITURE[id].unlockRank)) return G.err('err.invalid');
    const a = cartTotal(items, {}), b = cartTotal({}, furn);
    if (a + b <= 0) return G.err('err.emptyCart');
    if (S.gold < a + b) return G.err('err.gold', { n: a + b - S.gold });
    if (a) money(G, 'supplies', a);
    if (b) money(G, 'furniture', b);
    const o = { id: 'o' + S.nextId++, day: S.day, due: S.day + 1, items: { ...items }, furn: { ...furn }, total: a + b, status: 'pending' };
    S.orders.push(o);
    for (const [id, q] of Object.entries(items)) addTo(S.stats.bought, id, q);
    boughtFacts(G, items);
    S.flags.firstOrder = 1; G.tut('order');
    G.emit('ordered', { id: o.id, total: o.total });
    return G.ok({ order: o.id, total: o.total });
  },
  // Kasaba/liman tezgâhı: anında, sınırlı, +%15
  shopBuy(G, { shop, items = {}, furn = {} }) {
    const S = G.S, tgt = { food: 'stall_food', fish: 'fish_market', decor: 'atelier' }[shop];
    if (!tgt) return G.err('err.invalid');
    if (!G.near(tgt)) return G.err('err.far');
    const cat = (id) => (shop === 'fish' ? ITEMS[id].category === 'fish' : shop === 'food' ? ITEMS[id].category !== 'fish' : false);
    if (!checkQty(items, (id) => ITEMS[id] && itemUnlocked(S, id) && cat(id)) || !checkQty(furn, (id) => shop === 'decor' && FURNITURE[id] && !FURNITURE[id].rewardOnly && S.rank >= FURNITURE[id].unlockRank)) return G.err('err.invalid');
    let a = 0, b = 0;
    for (const [id, q] of Object.entries(items)) { if ((S.shop[id] || 0) + q > SHOP_DAILY) return G.err('err.shopStock'); a += shopPrice(id) * q; }
    for (const [id, q] of Object.entries(furn)) b += furnShopPrice(id) * q;
    if (a + b <= 0) return G.err('err.emptyCart');
    if (S.gold < a + b) return G.err('err.gold', { n: a + b - S.gold });
    if (!fitsBag(S, items)) return G.err('err.bagFull');
    if (a) money(G, 'supplies', a);
    if (b) money(G, 'furniture', b);
    for (const [id, q] of Object.entries(items)) { acquire(G, 'bag', id, q, shopPrice(id) * q * 1000); addTo(S.shop, id, q); addTo(S.stats.bought, id, q); }
    for (const [id, q] of Object.entries(furn)) gainFurn(S, id, q);
    boughtFacts(G, items);
    G.emit('shopped', { total: a + b });
    return G.ok({ total: a + b });
  },
  // Teslimat sandığı → çanta (sığmayan sandıkta kalır), mobilya → depo
  takeCrate(G, { id = null } = {}) {
    const S = G.S;
    if (!G.near('delivery_crate')) return G.err('err.far');
    const ids = id ? [id] : Object.keys(S.crate);
    let moved = 0, left = 0;
    for (const i of ids) { const q = S.crate[i] || 0, n = Math.min(q, bagRoom(S, i)); if (n) { addTo(S.crate, i, -n); addTo(S.player.bag, i, n); moved += n; } left += q - n; }
    if (!id) {
      for (const [f, q] of Object.entries(S.crateFurn)) { gainFurn(S, f, q); moved += q; }
      S.crateFurn = {};
      if (S.crateOrders.length) {
        for (const oid of S.crateOrders) { const o = S.orders.find((x) => x.id === oid); if (o && o.status === 'delivered') { o.status = 'claimed'; S.stats.orderCount++; G.fact({ k: 'order', day: S.day }); } }
        S.crateOrders = []; S.orders = S.orders.filter((o) => o.status !== 'claimed');
      }
    }
    if (!moved) return G.err(left ? 'err.bagFull' : 'err.nothing');
    G.tut('crate'); G.emit('pickup', { n: moved, left });
    return G.ok({ moved, left });
  },
  deposit(G, { id = null, qty = null } = {}) {
    const S = G.S;
    if (!G.near('pantry')) return G.err('err.far');
    let n = 0;
    for (const i of id ? [id] : Object.keys(S.player.bag)) {
      if (!id && ITEMS[i].category === 'seed') continue; // tohum çantada kalır
      const q = Math.min(S.player.bag[i] || 0, qty == null ? Infinity : qty);
      if (q > 0) { addTo(S.player.bag, i, -q); addTo(S.pantry, i, q); n += q; }
    }
    if (!n) return G.err('err.nothing');
    G.emit('stored', { n });
    return G.ok({ n });
  },
  withdraw(G, { id, qty = null }) {
    const S = G.S;
    if (!G.near('pantry')) return G.err('err.far');
    const q = Math.min(S.pantry[id] || 0, qty == null ? Infinity : qty, bagRoom(S, id));
    if (!(q > 0)) return G.err(S.pantry[id] ? 'err.bagFull' : 'err.nothing');
    addTo(S.pantry, id, -q); addTo(S.player.bag, id, q);
    G.emit('stored', { n: -q });
    return G.ok({ n: q });
  },
  // Toparlanma paketi (GDD §9)
  relief(G) {
    const S = G.S;
    if (!reliefAvailable(S)) return G.err('err.relief');
    S.reliefDay = S.day;
    for (const [id, q] of Object.entries(RELIEF)) acquire(G, 'crate', id, q, 0);
    G.emit('relief', {});
    return G.ok();
  },
};
function boughtFacts(G, items) {
  let veg = 0;
  for (const [id, q] of Object.entries(items)) { if (ITEMS[id].category === 'veg') veg += q; if (id === 'wood') G.fact({ k: 'wood', qty: q }); }
  if (veg) G.fact({ k: 'veg', qty: veg });
}
export function gainFurn(S, fid, q = 1) { addTo(S.depot, fid, q); addTo(S.stats.owned, fid, q); }
export function fitsBag(S, items) {
  const bag = { ...S.player.bag };
  for (const [id, q] of Object.entries(items)) bag[id] = (bag[id] || 0) + q;
  return Object.values(bag).reduce((s, q) => s + Math.ceil(q / 99), 0) <= (S.rank >= 4 ? 36 : S.rank >= 2 ? 30 : 24);
}
export function reliefAvailable(S) {
  if (S.gold >= 10 || S.reliefDay === S.day) return false;
  if (S.orders.some((o) => o.status !== 'claimed')) return false;
  if (S.bar.slots.some((b) => b.total + b.credits > 0) || S.player.tray.length || S.player.batch || S.shelf.length) return false;
  if (S.furn.some((f) => f.job) || S.customers.some((c) => c.order && c.state !== 'EXITING' && c.state !== 'PAID')) return false;
  const have = (id) => owned(S, id);
  // tarladaki olgun ürün de toparlanma sayılır; exploit değil, sadece pakete gerek olmadığını gösterir
  for (const r of Object.values(RECIPES)) {
    if (r.role !== 'meal' || !recipeUnlocked(S, r.id) || !stationsOf(S, r.stationId).length) continue;
    const fuel = Math.max(0, ...stationsOf(S, r.stationId).map((f) => f.fuel));
    if (r.ingredients.every((i) => have(i.itemId) >= i.qty) && have('wood') + fuel >= r.fuelUnits) return false;
  }
  return true;
}
export { CROPS, STATIONS };
