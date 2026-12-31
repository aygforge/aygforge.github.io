// Gerçek komut API'si üzerinden oynayan bot: yürür, pişirir, oturtur, servis eder, öder, sipariş verir.
import { Game } from '../src/domain/game.js';
import { getMap, gardenCell } from '../src/world/maps.js';
import { nextMap } from '../src/domain/nav.js';
import { RECIPES, STATIONS, FURNITURE, UPGRADES, STAFF, CROPS, ITEMS, CHAPTERS } from '../src/content/data.js';
import { waitingLines, freeSeats, guestsInside, activeSeats, canOpen } from '../src/domain/service.js';
import { recipeUnlocked, canMake, freeMeals, stationsOf, kitchenStock, upgradeState, seatCap, owned, bagRoom, cropReady, slotFree } from '../src/domain/state.js';
import { cookCheck } from '../src/domain/kitchen.js';
import { staffOnDuty, staffIdle } from '../src/domain/staff.js';
import { checkPlace } from '../src/domain/placement.js';
import { sleepCheck } from '../src/domain/day.js';
import { chapterReady, pendingStory, goalDone } from '../src/domain/progress.js';
import { treeReady, gatherReady, fishLeft } from '../src/domain/nature.js';
import { reliefAvailable } from '../src/domain/economy.js';
import { CLOSE_TICK, SEASONS } from '../src/core/util.js';

export class Bot {
  constructor(G, o = {}) {
    this.G = G; this.o = { reaction: 10, staff: true, farm: false, fish: false, wood: false, gather: false, closeTick: CLOSE_TICK, invest: true, quests: true, decor: true, ...o };
    this.cool = 0; this.phase = 'morning'; this.stall = 0; this.log = []; this.errors = {}; this.stuckDays = 0; this.wood = 0;
  }
  c(name, args) { const r = this.G.cmd(name, args); if (!r.ok) this.errors[name + ':' + r.err] = (this.errors[name + ':' + r.err] || 0) + 1; else this.cool = this.o.reaction; return r; }
  // hedefe git (gerekirse kapılardan), varınca fn çalıştır
  go(map, id, fn) {
    const G = this.G, S = G.S, P = S.player;
    if (P.map !== map) {
      if (P.path) return true;
      const to = nextMap(P.map, map), por = getMap(P.map, S).portals.find((p) => p.to === to);
      G.cmd('walkTo', { cells: por.cells }); return true;
    }
    if (G.near(id)) { if (P.path) G.cmd('stop'); fn(); return true; }
    if (P.path) return true;
    const cells = G.approach(id); if (!cells.length) return false;
    const r = G.cmd('walkTo', { cells }); if (!r.ok) return false;
    if (!S.player.path) fn();
    return true;
  }
  recipes(role = 'meal') {
    const S = this.G.S;
    return Object.values(RECIPES).filter((r) => r.role === role && canMake(S, r.id)).sort((a, b) => (b.price * b.portions - b.cost) - (a.price * a.portions - a.cost));
  }
  // ertesi gün menüsü: kârlı + çeşitli
  menu() {
    const S = this.G.S, slots = [4, 6, 8][S.bar.level], out = [];
    const meals = this.recipes('meal'), fresh = meals.filter((r) => !S.stats.sold[r.id]);
    const nm = S.rank >= 2 ? Math.max(3, slots - 2) : Math.min(slots, 4);
    for (const r of [...fresh.slice(0, 1), ...meals]) if (out.length < nm && !out.includes(r)) out.push(r);
    if (S.rank >= 2 && !this.o.mealsOnly) for (const role of ['drink', 'dessert']) { const x = this.recipes(role), f = x.find((r) => !S.stats.sold[r.id]) || x[0]; if (f && out.length < slots) out.push(f); }
    return out;
  }
  step() {
    const G = this.G, S = G.S, P = S.player;
    if (this.cool > 0) { this.cool--; return; }
    if (P.act || S.fishing.cast) { if (S.fishing.cast && S.fishing.cast.phase === 'bite') this.c('reel'); return; }
    if (!P.path) this.stall++; else this.stall = 0;
    if (chapterReady(S)) this.c('claimChapter');
    for (const id of Object.keys(S.regulars)) if (pendingStory(S, id)) this.c('readStory', { id, choice: 0 });
    for (const q of [...S.quests]) if (q.done) this.c('claimQuest', { id: q.id });
    if (this.o.quests && S.quests.length < 3 && S.offers.length) this.c('acceptQuest', { id: this.o.collect ? [...S.offers].sort((a, b) => (S.questKinds[a] || 0) - (S.questKinds[b] || 0))[0] : S.offers[0] });
    if (this.o.collect && S.bar.slots.length && !S.bar.slots.some((b) => b.recipeId === S.bar.special)) this.c('setSpecial', { recipeId: S.bar.slots[0].recipeId });
    if (this.phase === 'morning') return this.morning();
    if (this.phase === 'service') return this.service();
    return this.evening();
  }
  hands() {
    const S = this.G.S, P = S.player;
    if (P.batch) {
      const b = S.bar.slots.find((x) => x.recipeId === P.batch.recipeId), cap = [20, 30, 40][S.bar.level];
      const room = b ? cap - b.total - b.credits : (S.bar.slots.length < [4, 6, 8][S.bar.level] || S.bar.slots.some((x) => !(x.total + x.reserved + x.credits))) ? cap : 0;
      if (room > 0) return this.go('inn', 'bar', () => this.c('placeBatch'));
      const v = S.bar.slots.filter((x) => !x.reserved && !x.credits).sort((a, q) => a.total - q.total)[0];
      if (!b && v) return this.go('inn', 'bar', () => this.c('emptySlot', { recipeId: v.recipeId }));
      const st = stationsOf(S, RECIPES[P.batch.recipeId].stationId).find((f) => !f.job && !f.lock);
      if (st) return this.go('inn', st.uid, () => this.c('returnBatch', { uid: st.uid }));
      return true;
    }
    if (P.tray.length) {
      const t = P.tray[0], c = S.customers.find((x) => x.id === t.customerId);
      if (!c || !c.order) return this.go('inn', 'bar', () => this.c('returnLine', { lineId: t.lineId }));
      return this.go('inn', c.id, () => this.c('serve', { customerId: c.id }));
    }
    return false;
  }
  cookSome(target) { // karar taraması pahalı: sonuçsuzsa 12 tik bekle
    if (this.phase === 'service' && this.G.S.tick < (this.cookAt || 0)) return false; const r = this.cookScan(target); if (!r) this.cookAt = this.G.S.tick + 12; return r;
  }
  cookScan(target) {
    const S = this.G.S, G = this.G, menu = this.today || this.menu();
    if (staffOnDuty(S, 'teo_cook') && S.cookPlan.length && this.o.staff) target = Math.min(target, 4);
    for (const f of S.furn) if (f.job && f.job.done && !f.lock && !P0(S)) {
      const b = S.bar.slots.find((x) => x.recipeId === f.job.recipeId), cap = [20, 30, 40][S.bar.level];
      if (!b || cap - b.total - b.credits >= f.job.qty) return this.go('inn', f.uid, () => this.c('takeBatch', { uid: f.uid }));
    }
    const stock = (id) => { const b = S.bar.slots.find((x) => x.recipeId === id); let n = b ? slotFree(b) : 0; for (const f of S.furn) if (f.job && f.job.recipeId === id) n += f.job.qty; return n; };
    const slotsFree = S.bar.slots.filter((b) => b.total + b.reserved + b.credits > 0).length < [4, 6, 8][S.bar.level];
    const cand = [...new Set([...menu, ...this.recipes('meal'), ...this.recipes('drink'), ...this.recipes('dessert')])]
      .filter((r) => (r.role === 'meal' || S.rank >= 2) && (slotsFree || S.bar.slots.some((b) => b.recipeId === r.id)))
      .map((r) => ({ r, n: stock(r.id) })).filter((x) => x.n + x.r.portions <= (x.r.role === 'meal' ? Math.max(target, x.r.portions) : Math.max(4, x.r.portions))).sort((a, b) => a.n - b.n);
    for (const { r } of cand) for (const st of stationsOf(S, r.stationId)) {
      if (st.job || st.lock) continue;
      const e = cookCheck(S, st, r.id);
      if (e === 'err.fuel' && kitchenStock(S, 'wood') + st.fuel >= r.fuelUnits) return this.go('inn', st.uid, () => this.c('addFuel', { uid: st.uid, n: 12 }));
      if (!e) return this.go('inn', st.uid, () => this.c('cook', { uid: st.uid, recipeId: r.id }));
    }
    return false;
  }
  morning() {
    const G = this.G, S = G.S, P = S.player;
    if (!this.today || this.todayDay !== S.day) { this.today = this.menu(); this.todayDay = S.day; this.tried = 0; }
    if (this.hands()) return;
    if (reliefAvailable(S)) this.c('relief');
    if (Object.keys(S.crate).length || Object.keys(S.crateFurn).length || S.crateOrders.length) {
      const can = S.crateOrders.length || Object.keys(S.crateFurn).length || Object.keys(S.crate).some((id) => bagRoom(S, id) > 0);
      if (can) return void this.go('homestead', 'delivery_crate', () => this.c('takeCrate'));
    }
    if (this.nature()) return;
    if (Object.keys(P.bag).some((id) => ITEMS[id].category !== 'seed')) return void this.go('inn', 'pantry', () => this.c('deposit'));
    if (this.furnish()) return;
    const want = Math.min(12, 4 + activeSeats(S).length);
    if (freeMeals(S) < want && this.cookSome(this.o.target || 12)) return;
    if (S.furn.some((f) => f.job && !f.job.done) && freeMeals(S) < want) return;
    if (this.o.openAt && S.clock < this.o.openAt) return;
    if (S.clock >= CLOSE_TICK || freeMeals(S) < 1) { this.phase = 'evening'; return; }
    const e = canOpen(S); if (e) { this.log.push([S.day, 'cannot open', e]); this.phase = 'evening'; return; }
    this.go('inn', 'door_sign', () => { if (this.o.staff) for (const id of Object.keys(S.staff)) if (S.staff[id] && !staffOnDuty(S, id) && S.gold >= STAFF[id].wage + 30) { if (id === 'teo_cook') this.c('cookPlan', { plan: this.today.filter((r) => r.role === 'meal').slice(0, 3).map((r) => ({ recipeId: r.id, target: 12 })) }); this.c('shift', { id, on: true }); } this.c('setOpen', { open: true }); this.phase = 'service'; });
  }
  service() {
    const G = this.G, S = G.S;
    if (!S.open && !guestsInside(S).length) { this.phase = 'evening'; return; }
    if (S.open && S.clock >= this.o.closeTick) return void this.go('inn', 'door_sign', () => this.c('setOpen', { open: false }));
    if (this.hands()) return;
    const by = (id) => this.o.staff && staffOnDuty(S, id);
    const pay = S.customers.filter((c) => c.state === 'BILL_READY' && !c.lock && (!by('lale_cashier') || c.wait > 300)).sort((a, b) => b.wait - a.wait)[0];
    if (pay) return void this.go('inn', pay.id, () => this.c('pay', { customerId: pay.id }));
    const ent = S.customers.find((c) => c.state === 'WAIT_ENTRANCE' && c.map === 'inn' && !c.dest && !c.lock && (!by('mina_host') || c.wait > 300));
    if (ent && freeSeats(S).length) return void this.go('inn', ent.id, () => this.c('seat', { customerId: ent.id }));
    const w = waitingLines(S).filter((o) => !o.l.lock);
    if (w.length && (!by('oren_server') || w.length > 3)) return void this.go('inn', 'bar', () => { this.c('pickup'); while (S.player.tray.length < S.trayCap && waitingLines(S).some((o) => !o.l.lock)) if (!this.c('pickup').ok) break; });
    if (S.customers.some((c) => c.state === 'WAIT_MENU') && !S.open) { const c = S.customers.find((q) => q.state === 'WAIT_MENU'); if (freeMeals(S) < 1 && !S.furn.some((f) => f.job) && !this.cookable()) return void this.go('inn', c.id, () => this.c('apologize', { customerId: c.id })); }
    if (S.open || S.customers.some((c) => c.state === 'WAIT_MENU')) { if (this.cookSome(S.open ? (this.o.target || 12) : 4)) return; }
    if (S.open && freeMeals(S) < 1 && !this.cookable() && !S.furn.some((f) => f.job) && !S.customers.some((c) => c.state !== 'EXITING')) return void this.go('inn', 'door_sign', () => this.c('setOpen', { open: false }));
  }
  cookable() { const S = this.G.S; return this.recipes('meal').some((r) => stationsOf(S, r.stationId).some((st) => { const e = cookCheck(S, st, r.id); return !e || (e === 'err.fuel' && kitchenStock(S, 'wood') + st.fuel >= r.fuelUnits); })); }
  evening() {
    const G = this.G, S = G.S, P = S.player;
    if (this.hands()) return;
    if (this.orderDay !== S.day) { this.orderDay = S.day; this.cart = this.plan(); }
    if (this.o.invest && this.investDay !== S.day) { this.investDay = S.day; this.invest(); this.cart = this.plan(); }
    if (this.cart && (Object.keys(this.cart.items).length || Object.keys(this.cart.furn).length)) return void this.go('homestead', 'mailbox', () => { const r = this.c('order', this.cart); this.cart = null; if (!r.ok) this.log.push([S.day, 'order', r.err]); });
    const done = S.furn.find((f) => f.job && f.job.done && !f.lock); // bitmiş parti istasyonda güvende kalabilir
    void done;
    const e = sleepCheck(S);
    if (e) { this.stuckDays++; if (this.stuckDays > 4000) { this.log.push([S.day, 'sleep blocked', e]); this.stuckDays = 0; } return; }
    this.stuckDays = 0;
    this.go('inn', 'bed', () => { const r = this.c('sleep'); if (r.ok) { this.phase = 'morning'; this.onDay && this.onDay(r.report); } });
  }
  plan() {
    const S = this.G.S, items = {}, furn = {}; let g = S.gold;
    const last = S.reports.slice(-3).map((r) => r.customers), exp = Math.max(8, Math.ceil((last.length ? Math.max(...last, S.today.customers) : S.today.customers) * 1.25));
    const have = {}; const H = (id) => (have[id] === undefined ? (have[id] = owned(S, id)) : have[id]);
    const buy = (id, q) => { if (q <= 0) return true; if (S.rank < ITEMS[id].unlockRank) return false; const c = ITEMS[id].buyPrice * q; if (c > g) return false; items[id] = (items[id] || 0) + q; g -= c; return true; };
    const M = this.menu(); let left = exp + 4 - freeMeals(S);
    const meals = M.filter((r) => r.role === 'meal'), extra = M.filter((r) => r.role !== 'meal');
    for (let k = 0; left > 0 && k < 40 && meals.length; k++) {
      const r = meals[k % meals.length], need = r.ingredients.map((i) => [i.itemId, i.qty]); if (r.fuelUnits) need.push(['wood', r.fuelUnits]);
      let ok = true, cost = 0; for (const [id, q] of need) { const b = Math.max(0, q - H(id)); if (S.rank < ITEMS[id].unlockRank) ok = false; cost += b * ITEMS[id].buyPrice; }
      if (!ok || cost > g) { if (k > 8 && cost > g) { const v = RECIPES.vegetable_soup; if (meals.includes(v)) break; meals.push(v); } continue; }
      for (const [id, q] of need) { const b = Math.max(0, q - H(id)); if (b) buy(id, b); have[id] = Math.max(0, H(id) - q) ; if (b) have[id] = 0; }
      left -= r.portions;
    }
    for (const r of extra) if (S.gold > 120) for (const i of r.ingredients) { const b = Math.max(0, i.qty * 2 - H(i.itemId)); buy(i.itemId, b); have[i.itemId] = Math.max(0, H(i.itemId) - i.qty * 2); }
    if (this.o.farm) for (const s of this.seedPlan()) buy(s, 6);
    for (const [f, q] of Object.entries(this.wish || {})) for (let i = 0; i < q; i++) { if (FURNITURE[f].price + 35 <= g) { furn[f] = (furn[f] || 0) + 1; g -= FURNITURE[f].price; } }
    this.wish = {};
    return { items, furn };
  }
  seedPlan() { const S = this.G.S, l = Object.values(CROPS).filter((c) => S.rank >= c.unlockRank && !(owned(S, c.seedId) > 3)); const un = l.filter((c) => !S.stats.harvested[c.id]); return (un.length ? un : l).slice(0, 2).map((c) => c.seedId); }
  invest() {
    const S = this.G.S, reserve = 50 + Math.min(200, S.today.customers * 5); this.wish = {};
    const need = (f, n = 1) => { const have = (S.depot[f] || 0) + S.furn.filter((x) => x.fid === f).length + S.orders.reduce((s, o) => s + (o.status !== 'claimed' ? o.furn[f] || 0 : 0), 0); return Math.max(0, n - have); };
    const cash = () => S.gold - reserve;
    const seq = ['exp1', 'bar1', 'exp2', 'exp3', 'tray3', 'bar2', 'exp4', 'tray4']; if (this.o.farm) seq.push('garden1', 'garden2'); if (this.o.fish) seq.push('rod2');
    for (const id of seq) if (upgradeState(S, id) === 'ready' && cash() >= UPGRADES[id].price) this.c('buyUpgrade', { id });
    const cap = seatCap(S) + (S.builds.some((b) => b.id.startsWith('exp')) ? 4 : 0), have = S.furn.filter((f) => FURNITURE[f.fid] && FURNITURE[f.fid].kind === 'seat').length + (S.depot.stool || 0) + S.orders.reduce((s, o) => s + (o.furn.stool || 0), 0);
    if (S.rank >= 1 && have < cap && cash() >= 68) { this.wish.table_small = 1; this.wish.stool = 4; }
    let g = cash() - (this.wish.table_small ? 68 : 0);
    for (const [f, r] of [['prep', 1], ['oven', 2], ['drinks', 1], ['grill', 3], ['advanced_pot', 4], ['workbench', 1]]) if (S.rank >= r && need(f) && g >= FURNITURE[f].price) { this.wish[f] = 1; g -= FURNITURE[f].price; }
    if (this.o.staff) for (const s of Object.values(STAFF)) if (S.rank >= s.rank && !S.staff[s.id] && cash() >= s.hire + 40) this.c('hire', { id: s.id });
    if (this.o.decor && S.rank >= 1) for (const f of Object.values(FURNITURE)) if (f.kind === 'decor' && !f.rewardOnly && S.rank >= f.unlockRank && need(f.id) && g > 90 + f.price) { this.wish[f.id] = 1; g -= f.price; if (g < 120) break; }
  }
  furnish() { // depodakileri geçerli yerlere koy (düzenleme komutları)
    const G = this.G, S = G.S; if (S.open || this.furnDay === S.day + ':' + JSON.stringify(S.depot) + S.exp) return false;
    this.furnDay = S.day + ':' + JSON.stringify(S.depot) + S.exp;
    const order = Object.keys(S.depot).sort((a, b) => (FURNITURE[b].w * FURNITURE[b].h) - (FURNITURE[a].w * FURNITURE[a].h));
    for (const fid of order) {
      const d = FURNITURE[fid]; if (['station', 'work', 'shelf'].includes(d.kind) && S.furn.some((f) => f.fid === fid)) continue;
      for (let n = S.depot[fid] || 0; n > 0; n--) { const s = this.findSpot(fid); if (!s) break; if (!this.c('place', { fid, ...s }).ok) break; }
    }
    return false;
  }
  findSpot(fid) {
    const S = this.G.S, d = FURNITURE[fid], m = getMap('inn', S);
    if (d.kind === 'seat') {
      for (const t of S.furn) if (FURNITURE[t.fid] && FURNITURE[t.fid].kind === 'table') for (const [ax, ay] of FURNITURE[t.fid].seatAnchors) { const x = t.x + ax, y = t.y + ay; if (!checkPlace(S, fid, x, y, 0)) return { x, y, rot: 0 }; }
      return null;
    }
    if (d.kind === 'table') { // salonlarda aralıklı ızgara
      for (const [x, y] of TABLE_SPOTS) { if (m.ground[y][x] === ' ') continue; if (S.furn.some((f) => FURNITURE[f.fid] && FURNITURE[f.fid].kind === 'table' && Math.abs(f.x - x) < 5 && Math.abs(f.y - y) < 3)) continue; if (!checkPlace(S, fid, x, y, 0) && ![0, 1].some((k) => checkPlace(S, 'stool', x - 1, y + k, 0) || checkPlace(S, 'stool', x + 2, y + k, 0))) return { x, y, rot: 0 }; }
      return null;
    }
    const kitchen = d.kind === 'station' || d.kind === 'work' || d.kind === 'shelf';
    const ys = kitchen ? [5, 6, 7, 8, 12, 13] : Array.from({ length: 28 }, (_, i) => i);
    for (const y of ys) for (let x = 1; x < 39; x++) { if (kitchen && y < 10 && x > 22) continue; if (!checkPlace(S, fid, x, y, 0)) { if (!kitchen && d.mount === 'floor' && !(x === 9 || x === 22 || x === 1 || x === 24 || x === 38 || y === 27 || y === 12 || y === 13)) continue; return { x, y, rot: 0 }; } }
    return null;
  }
  nature() {
    const G = this.G, S = G.S;
    if (this.o.wood && owned(S, 'wood') < 20) {
      if (S.branchDay !== S.day) return this.go('homestead', 'branch_pile', () => this.c('branch'));
      for (const id of ['ht1', 'ht2', 'ht3']) if (treeReady(S, id)) return this.go('homestead', id, () => this.c('chop', { id }));
    }
    if (this.o.farm) {
      for (let i = 0; i < S.garden.size; i++) {
        const c = S.garden.cells[i], id = 'garden:' + i;
        if (cropReady(c)) return this.go('homestead', id, () => this.c('harvest', { i }));
        if (!c.s) return this.go('homestead', id, () => this.c('till', { i }));
        if (!c.c) { const cr = Object.values(CROPS).filter((q) => S.player.bag[q.seedId] > 0).sort((a, b) => (S.stats.harvested[a.id] || 0) - (S.stats.harvested[b.id] || 0))[0]; if (cr) return this.go('homestead', id, () => this.c('plant', { i, crop: cr.id })); }
        if (c.c && !c.w && !cropReady(c)) return this.go('homestead', id, () => this.c('water', { i }));
      }
    }
    if (this.o.gather && S.rank >= 2) for (const id of ['wa2', 'wb1', 'wm1', 'wa1']) if (gatherReady(S, id)) return this.go('woodland', id, () => this.c('gather', { id }));
    if (this.o.fish && S.rank >= 3) for (const [id, m] of [['fr1', 'riverbank'], ['fr2', 'riverbank'], ['fh1', 'harbor'], ['fh2', 'harbor'], ['fh3', 'harbor']]) { if (S.day % 2 === (m === 'harbor' ? 0 : 1)) continue; if (fishLeft(S, id) > 0) return this.go(m, id, () => this.c('cast', { id })); }
    return false;
  }
  runDays(n, maxTicks = 60000) { const end = this.G.S.day + n; let t = 0; while (this.G.S.day < end) { this.step(); this.G.tick(); if (++t > maxTicks * n) { this.log.push([this.G.S.day, 'TIMEOUT', this.phase]); return false; } } return true; }
}
const P0 = (S) => S.player.batch || S.player.tray.length;
const TABLE_SPOTS = [[18, 14], [11, 15], [3, 13], [3, 17], [18, 17], [11, 18], [26, 14], [26, 18], [11, 23], [19, 23], [34, 7], [34, 11], [34, 15], [27, 23], [33, 24], [11, 26], [19, 25]];
export { Game, gardenCell, SEASONS, goalDone, staffIdle, CHAPTERS };
