import test from 'node:test'; import assert from 'node:assert/strict';
import { make, at, ticks, until, ok, err, give, onBar, openDoors, guestTo, place, allStations } from '../helpers.mjs';
import { CLOSE_TICK, SEASONS, seasonOf } from '../../src/core/util.js';
import { CROPS, ITEMS, RECIPES, FURNITURE, STATIONS, RANKS, REGULARS, UPGRADES, STAFF } from '../../src/content/data.js';
import { checkInvariants } from '../../src/domain/invariants.js';
import { stationsOf, slotFree, seatCap, cropReady, cropStage } from '../../src/domain/state.js';
import { activeSeats, canOpen } from '../../src/domain/service.js';
import { cookTicksFor } from '../../src/domain/kitchen.js';
import { weatherFor, festivalFor, eventFor, rollover } from '../../src/domain/day.js';
import { reliefAvailable } from '../../src/domain/economy.js';
import { checkPlace, surfaceSpots } from '../../src/domain/placement.js';
import { treeReady, fishLeft } from '../../src/domain/nature.js';

const slot = (G, id) => G.S.bar.slots.find((b) => b.recipeId === id);

test('yeni oyun: 120 G, 4 koltuk, sandıkta başlangıç malzemesi, bar boş', () => { const G = make(); assert.equal(G.S.gold, 120); assert.equal(activeSeats(G.S).length, 4); assert.deepEqual(G.S.crate, { potato: 2, carrot: 2, onion: 3, tomato: 2, wood: 6 }); assert.equal(canOpen(G.S), 'err.noMeal'); assert.equal(checkInvariants(G.S), null); });

test('posta siparişi: tek ödeme, ertesi sabah tek teslim, boş/geçersiz/pahalı sepet reddi', () => {
  const G = make(); err(G.cmd('order', { items: { potato: 1 } }), 'err.far'); at(G, 'mailbox');
  err(G.cmd('order', { items: {} }), 'err.emptyCart'); err(G.cmd('order', { items: { potato: -3 } }), 'err.invalid'); err(G.cmd('order', { items: { potato: 1.5 } }), 'err.invalid'); err(G.cmd('order', { items: { __proto__x: 1 } }), 'err.invalid'); err(G.cmd('order', { items: { potato: 90 } }), 'err.gold');
  err(G.cmd('order', { items: { trout: 1 } }), 'err.invalid'); // R3'e kilitli
  const g = G.S.gold; ok(G.cmd('order', { items: { potato: 5, wood: 2 } })); assert.equal(G.S.gold, g - 5 * ITEMS.potato.buyPrice - 2 * ITEMS.wood.buyPrice);
  const c0 = G.S.crate.potato; at(G, 'bed'); ok(G.cmd('sleep')); assert.equal(G.S.day, 2); assert.equal(G.S.crate.potato, c0 + 5); assert.equal(G.S.orders[0].status, 'delivered');
  at(G, 'delivery_crate'); ok(G.cmd('takeCrate')); err(G.cmd('takeCrate'), 'err.nothing'); assert.equal(G.S.player.bag.potato, c0 + 5); assert.equal(G.S.orders.length, 0); assert.equal(G.S.stats.orderCount, 1);
});

test('pişirme: kiler + çantadan tek seferde düşer, süre doğru, parti bara eksiksiz geçer', () => {
  const G = make(); at(G, 'delivery_crate'); ok(G.cmd('takeCrate')); at(G, 'pot0'); err(G.cmd('cook', { uid: 'pot0', recipeId: 'vegetable_soup' }), 'err.fuel'); ok(G.cmd('addFuel', { uid: 'pot0', n: 2 })); err(G.cmd('cook', { uid: 'pot0', recipeId: 'garden_salad' }), 'err.station'); err(G.cmd('cook', { uid: 'pot0', recipeId: 'chicken_stew' }), 'err.locked');
  ok(G.cmd('cook', { uid: 'pot0', recipeId: 'vegetable_soup' })); err(G.cmd('cook', { uid: 'pot0', recipeId: 'vegetable_soup' }), 'err.busy'); assert.equal(G.S.player.bag.potato, 1); assert.equal(G.S.player.bag.onion, 2);
  err(G.cmd('takeBatch', { uid: 'pot0' }), 'err.nothing'); assert.equal(until(G, (S) => S.furn.find((f) => f.uid === 'pot0').job.done), RECIPES.vegetable_soup.cookTicks); ok(G.cmd('takeBatch', { uid: 'pot0' })); err(G.cmd('takeBatch', { uid: 'pot0' }), 'err.nothing');
  at(G, 'bar'); ok(G.cmd('placeBatch')); err(G.cmd('placeBatch'), 'err.nothing'); assert.equal(slot(G, 'vegetable_soup').total, 4);
});

test('48 tarifin hepsi kendi istasyonunda pişer, bara iner ve kayıtlı porsiyonu verir', () => {
  const G = make({ rank: 5, gold: 9000, exp: 4 }); allStations(G);
  for (const r of Object.values(RECIPES)) {
    const st = stationsOf(G.S, r.stationId)[0]; give(G, Object.fromEntries(r.ingredients.map((i) => [i.itemId, i.qty]))); at(G, st.uid);
    if (STATIONS[st.fid].fuelCap) { give(G, { wood: 6 }); if (st.fuel < r.fuelUnits) ok(G.cmd('addFuel', { uid: st.uid, n: r.fuelUnits })); }
    ok(G.cmd('cook', { uid: st.uid, recipeId: r.id })); assert.equal(until(G, () => st.job.done), cookTicksFor(st, r)); ok(G.cmd('takeBatch', { uid: st.uid })); G.S.bar.slots = []; at(G, 'bar'); ok(G.cmd('placeBatch')); assert.equal(slot(G, r.id).total, r.portions); G.S.furn.forEach((f) => { if (f.fuel) f.fuel = 0; }); G.S.pantry = {};
  }
  assert.equal(Object.keys(G.S.stats.cooked).length, 48);
});

test('bar kapasitesi: fazlası elde kalır, yuva sınırı ve bağışla açma çalışır', () => {
  const G = make(); at(G, 'bar'); onBar(G, 'vegetable_soup', 18); G.S.player.batch = { recipeId: 'vegetable_soup', qty: 4, cost: 4000 }; const r = ok(G.cmd('placeBatch')); assert.deepEqual([r.n, r.left], [2, 2]); err(G.cmd('placeBatch'), 'err.barFull');
  for (const id of ['tomato_soup', 'garden_salad', 'pepper_salad']) onBar(G, id, 1); G.S.player.batch = { recipeId: 'corn_cheese_bowl', qty: 4, cost: 10 }; err(G.cmd('placeBatch'), 'err.barSlots'); ok(G.cmd('emptySlot', { recipeId: 'garden_salad' })); ok(G.cmd('placeBatch')); assert.equal(checkInvariants(G.S), null);
});

test('servis zinciri: oturt → sipariş → tepsi → servis → hesap; ödeme tek sefer', () => {
  const G = make(); onBar(G, 'vegetable_soup', 4); openDoors(G); let c = guestTo(G, 'BILL_READY'); const g = G.S.gold; at(G, c.id); const r = ok(G.cmd('pay', { customerId: c.id })); err(G.cmd('pay', { customerId: c.id }), 'err.noBill'); assert.equal(G.S.gold, g + r.total + r.tip); assert.equal(G.S.paid, 1); assert.equal(G.S.receiptCount, 1); assert.equal(r.total, 6);
});

test('yanlış masa: tabak kaybolmaz; iade porsiyonu rezerve olarak geri koyar', () => {
  const G = make({ rank: 1 }); onBar(G, 'vegetable_soup', 8); openDoors(G); const a = guestTo(G, 'WAIT_FOOD'), b = guestTo(G, 'WAIT_FOOD'); assert.notEqual(a.id, b.id); at(G, 'bar'); ok(G.cmd('pickup', { lineId: a.order.lines[0].id })); at(G, b.id); err(G.cmd('serve', { customerId: b.id }), 'err.wrongPlate'); assert.equal(G.S.player.tray.length, 1);
  const s = slot(G, 'vegetable_soup'); assert.deepEqual([s.total, s.credits, s.reserved], [7, 1, 1]); at(G, 'bar'); ok(G.cmd('returnLine', { lineId: a.order.lines[0].id })); assert.deepEqual([s.total, s.credits, s.reserved], [8, 0, 2]); err(G.cmd('returnLine', { lineId: a.order.lines[0].id }), 'err.nothing');
});

test('son porsiyon yarışı: rezervasyon stoğu aşmaz, ikinci müşteri menü bekler', () => {
  const G = make({ rank: 1 }); onBar(G, 'vegetable_soup', 2); openDoors(G); const a = guestTo(G, 'WAIT_ENTRANCE'); const b = (until(G, (S) => S.customers.filter((c) => c.state === 'WAIT_ENTRANCE' && c.map === 'inn' && !c.dest).length >= 2), G.S.customers[1]);
  slot(G, 'vegetable_soup').total = 1; for (const c of [a, b]) { at(G, c.id); ok(G.cmd('seat', { customerId: c.id })); } until(G, () => [a, b].some((c) => c.state === 'WAIT_FOOD') && [a, b].some((c) => c.state === 'WAIT_MENU')); ticks(G, 400); assert.equal(slot(G, 'vegetable_soup').reserved, 1);
  const w = [a, b].find((c) => c.state === 'WAIT_MENU'); slot(G, 'vegetable_soup').total += 1; until(G, () => w.state === 'WAIT_FOOD', 60); // yeni parti gelince sipariş verir
});

test('sipariş iptali stoğu serbest bırakır, bar doluyken de değişmez bozulmaz', () => {
  const G = make({ rank: 1 }); onBar(G, 'vegetable_soup', 20); openDoors(G); const c = guestTo(G, 'WAIT_FOOD'); at(G, 'bar'); ok(G.cmd('pickup')); G.S.player.batch = null; ok(G.cmd('cancelOrder', { customerId: c.id })); const s = slot(G, 'vegetable_soup'); assert.equal(s.reserved, 0); assert.equal(s.credits, 1); ok(G.cmd('returnLine', { lineId: G.S.player.tray[0].lineId })); assert.equal(s.total, 20); assert.equal(checkInvariants(G.S), null); assert.equal(G.S.paid, RANKS[1].paid);
});

test('koltuk yarışı: aynı tabureye ikinci müşteri oturamaz', () => {
  const G = make({ rank: 1 }); onBar(G, 'vegetable_soup', 8); openDoors(G); until(G, (S) => S.customers.filter((c) => c.state === 'WAIT_ENTRANCE' && c.map === 'inn' && !c.dest).length >= 2); const [a, b] = G.S.customers, uid = activeSeats(G.S)[0].uid; at(G, a.id); ok(G.cmd('seat', { customerId: a.id, seatUid: uid })); at(G, b.id); err(G.cmd('seat', { customerId: b.id, seatUid: uid }), 'err.seatTaken'); ok(G.cmd('seat', { customerId: b.id }));
});

test('kapanış: 22.00’de kapı kendiliğinden kapanır, içerideki müşteri servisini tamamlar', () => {
  const G = make({ rank: 1 }); onBar(G, 'vegetable_soup', 8); G.S.clock = CLOSE_TICK - 1500; openDoors(G); const c = guestTo(G, 'WAIT_FOOD'); until(G, (S) => !S.open); assert.equal(G.S.clock, CLOSE_TICK); at(G, 'bed'); err(G.cmd('sleep'), 'err.guestsInside'); at(G, 'bar'); ok(G.cmd('pickup')); at(G, c.id); ok(G.cmd('serve', { customerId: c.id })); until(G, () => c.state === 'BILL_READY'); ok(G.cmd('pay', { customerId: c.id })); until(G, (S) => !S.customers.some((q) => q.map === 'inn')); at(G, 'bed'); ok(G.cmd('sleep')); at(G, 'door_sign'); assert.equal(G.S.clock, 0);
});

test('bahçe: 15 ürünün her evresi, sulanmayan ürün ölmez, yağmur sular, mevsim bonusu', () => {
  for (const c of Object.values(CROPS)) {
    const G = make({ rank: 5 }), i = 0; at(G, 'garden:0'); ok(G.cmd('till', { i })); ticks(G, 12); err(G.cmd('plant', { i, crop: c.id }), 'err.noSeed'); G.S.player.bag[c.seedId] = 1; ok(G.cmd('plant', { i, crop: c.id })); ticks(G, 12); const cell = () => G.S.garden.cells[0], seen = new Set([cropStage(cell())]); if (cell().w) cell().w = 0;
    const nap = () => { at(G, 'bed'); ok(G.cmd('sleep')); at(G, 'garden:0'); }; const n0 = cell().n; nap(); assert.equal(cell().n, n0, 'sulanmayınca büyümez ama ölmez');
    for (let k = 0; !cropReady(cell()); k++) { assert.ok(k < 12); if (!cell().w) { ok(G.cmd('water', { i })); ticks(G, 12); } err(G.cmd('water', { i }), 'err.invalid'); nap(); seen.add(cropStage(cell())); }
    assert.ok(seen.size >= 3 && seen.has(3), c.id + ' evre'); ok(G.cmd('harvest', { i })); ticks(G, 12); assert.equal(G.S.player.bag[c.harvestItemId], c.yield + (c.seasonBonus === seasonOf(G.S.day) ? 1 : 0), c.id); assert.equal(cell().c, null); err(G.cmd('harvest', { i }), 'err.invalid');
  }
});

test('ağaç 3 vuruşta 8 odun, 3 gece sonra yeniden; dal yığını günde bir', () => {
  const G = make({ rank: 2 }); at(G, 'ht1'); ok(G.cmd('chop', { id: 'ht1' })); until(G, () => !treeReady(G.S, 'ht1')); assert.equal(G.S.player.bag.wood, 8); err(G.cmd('chop', { id: 'ht1' }), 'err.treeStump'); at(G, 'branch_pile'); ok(G.cmd('branch')); err(G.cmd('branch'), 'err.nothingToday'); for (let d = 0; d < 3; d++) { assert.ok(!treeReady(G.S, 'ht1')); at(G, 'bed'); ok(G.cmd('sleep')); } assert.ok(treeReady(G.S, 'ht1')); at(G, 'branch_pile'); ok(G.cmd('branch'));
});

test('balık: günlük 3 av, 8 türün hepsi yerinde çıkar, erken çekme/hareket stok vermez', () => {
  const G = make({ rank: 3 }), seen = new Set(); at(G, 'fr1'); ok(G.cmd('cast', { id: 'fr1' })); ok(G.cmd('reel')); assert.equal(Object.keys(G.S.player.bag).length, 0); assert.equal(fishLeft(G.S, 'fr1'), 3);
  for (const id of ['fr1', 'fh1']) { at(G, id); for (let d = 0; d < 60; d++) { G.S.fishing.counts = {}; for (let k = 0; k < 3; k++) { ok(G.cmd('cast', { id })); until(G, (S) => S.fishing.cast.phase === 'bite'); const r = ok(G.cmd('reel')); assert.equal(r.caught in { trout: 1, perch: 1, carp: 1, catfish: 1 }, id === 'fr1'); seen.add(r.caught); } err(G.cmd('cast', { id }), 'err.fishRest'); G.S.player.bag = {}; } } assert.equal(seen.size, 8);
});

test('36 mobilyanın hepsi: yerleştir, taşı ya da döndür, depola, geri al', () => {
  for (const f of Object.values(FURNITURE)) {
    const G = make({ rank: 5, exp: 4, gold: 9999 }), S = G.S; S.depot = { [f.id]: 1 }; let spot = null;
    if (f.kind === 'seat') { S.depot.table_small = 1; place(G, 'table_small'); }
    for (let y = 0; y < 30 && !spot; y++) for (let x = 0; x < 40; x++) if (!checkPlace(S, f.id, x, y, 0)) { spot = [x, y]; break; }
    assert.ok(spot, f.id + ' için yer'); const { uid } = ok(G.cmd('place', { fid: f.id, x: spot[0], y: spot[1], rot: 0 })); assert.equal(S.depot[f.id], undefined); err(G.cmd('place', { fid: f.id, x: spot[0], y: spot[1], rot: 0 }), 'err.notOwned'); ok(G.cmd('storeFurn', { uid })); assert.equal(S.depot[f.id], 1); ok(G.cmd('undoPlace')); assert.ok(!S.depot[f.id]); assert.equal(S.furn.filter((q) => q.fid === f.id && q.x === spot[0] && q.y === spot[1]).length, 1); assert.equal(checkInvariants(S), null);
  }
});

test('yerleşim: çakışma, duvar, kapı önü ve yolu kapatma reddedilir; açıkken düzenlenmez', () => {
  const G = make({ rank: 5, gold: 999 }), S = G.S; S.depot = { table_small: 40, plant: 40 }; err(G.cmd('place', { fid: 'table_small', x: 11, y: 15 }), 'err.overlap'); err(G.cmd('place', { fid: 'plant', x: 0, y: 0 })); let placed = 0; for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) if (G.cmd('place', { fid: 'table_small', x, y, rot: 0 }).ok) placed++; assert.ok(placed > 2); // ne kadar dolarsa dolsun yollar açık kalır
  for (const id of ['bar', 'pantry', 'bed', 'door_sign', 'pot0']) assert.ok(G.S.player.map && at(G, id)); onBar(G, 'vegetable_soup', 4); openDoors(G); err(G.cmd('place', { fid: 'plant', x: 12, y: 20 }), 'err.closeFirst');
});

test('tabure yığarak kapasite aşılamaz; koltuk sınırı derece ve genişlemeyle belirlenir', () => {
  const G = make({ rank: 5, exp: 0, gold: 999 }), S = G.S; assert.equal(seatCap(S), 4); S.depot = { table_small: 6, stool: 24 }; for (let k = 0; k < 6; k++) place(G, 'table_small'); for (let k = 0; k < 24; k++) if (!place(G, 'stool')) break; assert.equal(activeSeats(S).length, 4); assert.deepEqual([0, 1, 2, 3, 4].map((e) => seatCap({ ...S, exp: e })), [4, 8, 12, 16, 24]); assert.equal(seatCap({ ...S, rank: 0, exp: 4 }), 4);
});

test('yatırımlar: sıra ve derece şartı, tek ödeme, ertesi sabah tamamlanır', () => {
  const G = make({ rank: 0, gold: 5000 }); err(G.cmd('buyUpgrade', { id: 'exp1' }), 'err.rank'); G.S.rank = 5; err(G.cmd('buyUpgrade', { id: 'exp2' }), 'err.needPrev'); ok(G.cmd('buyUpgrade', { id: 'exp1' })); err(G.cmd('buyUpgrade', { id: 'exp1' }), 'err.owned'); assert.equal(G.S.exp, 0); at(G, 'bed'); ok(G.cmd('sleep')); assert.equal(G.S.exp, 1);
  for (const id of Object.keys(UPGRADES)) for (let k = 0; k < 6 && !G.S.upgrades[id]; k++) { const u = UPGRADES[id]; if (u.needs && !G.S.upgrades[u.needs]) G.cmd('buyUpgrade', { id: u.needs }); G.S.gold += 3000; G.S.dayStartGold += 3000; G.cmd('buyUpgrade', { id }); at(G, 'bed'); ok(G.cmd('sleep')); } assert.equal(Object.keys(G.S.upgrades).length, Object.keys(UPGRADES).length); assert.equal(G.S.exp, 4);
});

test('kasaba tezgâhı: +%15, günlük 10 sınırı, çanta dolu reddi', () => { const G = make({ rank: 1, gold: 900 }); at(G, 'stall_food'); const g = G.S.gold; ok(G.cmd('shopBuy', { shop: 'food', items: { potato: 10 } })); assert.equal(g - G.S.gold, Math.ceil(3 * 1.15) * 10); err(G.cmd('shopBuy', { shop: 'food', items: { potato: 1 } }), 'err.shopStock'); G.S.player.bag = Object.fromEntries(Object.keys(ITEMS).slice(0, 24).map((k) => [k, 99])); err(G.cmd('shopBuy', { shop: 'food', items: { carrot: 1 } }), 'err.bagFull'); });

test('destek sepeti: yalnız gerçekten çıkmazda, günde bir kez', () => { const G = make(); assert.ok(!reliefAvailable(G.S)); err(G.cmd('relief'), 'err.relief'); G.S.gold = 0; G.S.dayStartGold = 0; assert.ok(!reliefAvailable(G.S), 'malzeme varken verilmez'); G.S.crate = {}; ok(G.cmd('relief')); err(G.cmd('relief'), 'err.relief'); G.S.crate = {}; err(G.cmd('relief'), 'err.relief'); at(G, 'bed'); ok(G.cmd('sleep')); ok(G.cmd('relief')); });

test('mevsim 56 → 57 döner; 8 festival yerinde; hava ve olay tohumdan, yeniden hesap aynı', () => {
  assert.deepEqual([1, 15, 29, 43, 57].map(seasonOf), [...SEASONS, 'spring']); const days = []; for (let d = 1; d <= 112; d++) if (festivalFor(d, 5)) days.push(festivalFor(d, 5).id); assert.equal(days.length, 16); assert.equal(new Set(days).size, 8);
  const S = make({ rank: 5, exp: 4 }).S, a = [], b = [], ev = new Set(); for (let d = 2; d < 400; d++) { a.push(weatherFor(S, d) + (eventFor(S, d) || {}).id); b.push(weatherFor(S, d) + (eventFor(S, d) || {}).id); const e = eventFor(S, d); if (e) ev.add(e.id); } assert.deepEqual(a, b); assert.ok(ev.size >= 10); for (const d of [43, 50, 56]) assert.ok(['sunny', 'cloudy', 'rain', 'fog', 'snow'].includes(weatherFor(S, d)));
});

test('çalışanlar: derece/ücret şartı, vardiya ücreti günde bir, dördü de tanımlı işini yapar', () => {
  const G = make({ rank: 5, exp: 4, gold: 3000 }); for (const id of Object.keys(STAFF)) { ok(G.cmd('hire', { id })); err(G.cmd('hire', { id }), 'err.invalid'); } err(G.cmd('cookPlan', { plan: [{ recipeId: 'vegetable_soup', target: 400 }] }), 'err.invalid'); ok(G.cmd('cookPlan', { plan: [{ recipeId: 'vegetable_soup', target: 12 }] })); give(G, { potato: 40, carrot: 40, onion: 40, wood: 40 }); onBar(G, 'vegetable_soup', 8); const g = G.S.gold;
  for (const id of Object.keys(STAFF)) ok(G.cmd('shift', { id, on: true })); assert.equal(g - G.S.gold, Object.values(STAFF).reduce((s, x) => s + x.wage, 0)); ok(G.cmd('shift', { id: 'mina_host', on: false })); ok(G.cmd('shift', { id: 'mina_host', on: true })); assert.equal(g - G.S.gold, Object.values(STAFF).reduce((s, x) => s + x.wage, 0));
  openDoors(G); at(G, 'bed'); until(G, (S) => S.today.customers >= 6, 12000); assert.ok(G.S.stats.cooked.vegetable_soup >= 1); // oyuncu yatağın yanında durdu, işi ekip yaptı
});

test('müdavim öyküsü ve ana bölümler yalnız koşul sağlanınca, tek ödül', () => { const G = make(); err(G.cmd('readStory', { id: 'ada' }), 'err.invalid'); err(G.cmd('claimChapter'), 'err.invalid'); for (const r of Object.values(REGULARS)) { G.S.regulars[r.id].rel = r.storyAt[2]; for (let k = 0; k < 3; k++) ok(G.cmd('readStory', { id: r.id, choice: k % 2 })); err(G.cmd('readStory', { id: r.id }), 'err.invalid'); } assert.equal(G.S.ledger.quests, 250); assert.equal(checkInvariants(G.S), null); });

test('derece eşikleri ödeme yapan müşteriyle artar', () => { for (let k = 1; k < 6; k++) { const G = make({ rank: k - 1 }); G.S.paid = G.S.receiptCount = RANKS[k].paid - 1; onBar(G, 'vegetable_soup', 4); openDoors(G); guestTo(G, 'PAID'); assert.equal(G.S.rank, k); } });

test('uyku atomik: açıkken, elde parti varken, ocak çalışırken reddedilir; geçersiz komut durumu değiştirmez', () => { const G = make(); at(G, 'bed'); G.S.player.batch = { recipeId: 'vegetable_soup', qty: 1, cost: 1 }; err(G.cmd('sleep'), 'err.handsBusy'); G.S.player.batch = null; const a = JSON.stringify(G.S); for (const [c, x] of [['yok', {}], ['place', { fid: 'x' }], ['buyUpgrade', { id: '__proto__' }], ['hire', { id: 'constructor' }], ['cook', { uid: 'pot0', recipeId: 'toString' }], ['pay', {}], ['serve', null], ['order', null], ['seat', { customerId: 'c' }]]) { assert.equal(G.cmd(c, x).ok, false, c); } assert.equal(JSON.stringify(G.S), a); rollover(G); assert.equal(G.S.day, 2); });

test('yüzey dekoru: masa başına bir, bar iki uç', () => { const G = make({ rank: 5 }); const id = Object.values(FURNITURE).find((f) => f.mount === 'surface').id; G.S.depot = { [id]: 9 }; let n = 0; for (const p of surfaceSpots(G.S)) if (G.cmd('place', { fid: id, x: p.x, y: p.y, rot: 0 }).ok) n++; assert.equal(n, 3); assert.ok(slotFree({ total: 2, reserved: 1 }) === 1); });

test('hedef karenin kenarında duran oyuncu tıklayınca ortaya yanaşır ve işi yapabilir', () => { const G = make(), P = G.S.player; at(G, 'bar'); for (const [dx, dy] of [[0, -9], [0, 3], [-7, 0], [7, -9]]) { at(G, 'bar'); P.x += dx; P.y += dy; const c = G.approach('bar'); ok(G.cmd('walkTo', { cells: c })); until(G, () => !P.path, 200); assert.ok(G.near('bar')); } });

test('aşçı: barda yer kalmazsa partiyi boş ocağa geri koyar; ocak da doluysa elde tutar ama günü kilitlemez', () => {
  for (const full of [false, true]) {
    const G = make({ rank: 5, exp: 2, gold: 900 }), S = G.S, pot = S.furn.find((f) => f.uid === 'pot0'); ok(G.cmd('hire', { id: 'teo_cook' })); ok(G.cmd('shift', { id: 'teo_cook', on: true })); at(G, 'bed'); pot.job = { recipeId: 'tomato_soup', left: 0, total: 1, done: true, qty: 4, cost: 100, by: 'teo_cook' }; until(G, () => S.staff.teo_cook.batch, 400);
    for (const id of ['vegetable_soup', 'garden_salad', 'pepper_salad', 'corn_cheese_bowl']) onBar(G, id, 4); if (full) pot.job = { recipeId: 'vegetable_soup', left: 0, total: 1, done: true, qty: 4, cost: 100, by: 'player' };
    ticks(G, 700); if (full) { assert.equal(S.staff.teo_cook.batch.qty, 4); } else { assert.equal(pot.job.qty, 4); assert.equal(S.staff.teo_cook.batch, null); } ok(G.cmd('sleep')); assert.equal(S.day, 2); ticks(G, 100); S.bar.slots.pop(); until(G, () => S.bar.slots.some((b) => b.recipeId === 'tomato_soup' && b.total === 4) || (!full && !S.staff.teo_cook.on), 900);
  }
});
