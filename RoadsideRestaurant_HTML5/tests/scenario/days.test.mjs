// Uçtan uca oyun senaryoları: bot yalnız oyuncunun da kullandığı komutları çağırır; dev kipinde değişmezler her tikte denetlenir.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Bot } from '../bot.mjs';
import { make, ok, at, ticks, place, allStations, give, err } from '../helpers.mjs';
import { Game } from '../../src/domain/game.js'; import { decode, encode } from '../../src/platform/store.js';
import { activeSeats, guestsInside } from '../../src/domain/service.js'; import { STAFF, RECIPES, MAP_IDS, MAP_RANK } from '../../src/content/data.js';
import { nextMap } from '../../src/domain/nav.js'; import { getMap } from '../../src/world/maps.js';

test('6 gün boş başlangıçtan: ilk gün servis ve ödeme, 2. gün teslimat, 1. bölüm', () => {
  const G = Game.create(7, 'Bot', { dev: true }), b = new Bot(G, { staff: false }); let first = null; G.bus.on('paid', () => { first ??= G.S.playTicks; }); assert.ok(b.runDays(6)); assert.ok(first / 20 < 300, 'ilk ödeme 5 dakikadan önce: ' + first / 20 + ' sn'); assert.ok(G.S.stats.orderCount >= 1); assert.ok(G.S.chapter >= 1); assert.ok(G.S.rank >= 1); assert.equal(G.diags.length, 0);
});
test('R0 → R5 → final → serbest oyun: 45 gün, çalışanlı, hata günlüğü boş', () => {
  const G = Game.create(7, 'Bot', { dev: true }), b = new Bot(G); assert.ok(b.runDays(45)); assert.equal(G.S.rank, 5); assert.equal(G.S.chapter, 5); assert.ok(G.S.flags.final); assert.ok(G.S.day - 1 > G.S.flags.final, 'final sonrası oyun sürer'); assert.ok((G.S.depot.golden_lantern || 0) + G.S.furn.filter((f) => f.fid === 'golden_lantern').length >= 1); assert.equal(G.diags.length, 0);
});
test('her sabah kaydedip yeniden yükleyen oyun, kesintisiz oynayanla aynı sonuca varır', () => {
  const run = (reload) => { let G = Game.create(21, 'Bot', { dev: true }); let b = new Bot(G, { staff: false }); for (let d = 0; d < 12; d++) { b.runDays(1); if (reload) { const S = decode(encode(G.S, { revision: 1, savedAt: 1 })).state; b.G = G = new Game(S, { dev: true }); b.cookAt = 0; } } return [G.S.gold, G.S.paid, G.S.rank, G.S.weather, Object.keys(G.S.stats.sold).length]; }; assert.deepEqual(run(true), run(false));
});
test('24 koltuk, 4 çalışan, 6 gün yük: kimse takılmaz, stok/para değişmezleri bozulmaz', () => {
  const G = make({ rank: 5, exp: 4, gold: 6000, seed: 3 }), S = G.S; allStations(G); S.bar.level = 2; S.upgrades = { exp1: 1, exp2: 1, exp3: 1, exp4: 1, bar1: 1, bar2: 1, tray3: 1, tray4: 1 }; S.trayCap = 4; const b = new Bot(G, { target: 30 }); S.depot = { table_small: 5, stool: 20 }; b.furnish(); assert.equal(activeSeats(S).length, 24);
  for (const id of Object.keys(STAFF)) ok(G.cmd('hire', { id })); let peak = 0, longest = 0; const t0 = S.playTicks; for (let d = 0; d < 6; d++) { const day = S.day; give(G, Object.fromEntries(['potato', 'carrot', 'onion', 'tomato', 'wood', 'chicken', 'beef', 'cabbage', 'mushroom', 'milk'].map((k) => [k, 60]))); for (let i = 0; S.day === day; i++) { assert.ok(i < 60000, 'gün bitmedi'); if (S.open && S.spawnIn > 30) S.spawnIn = 30; b.step(); G.tick(); // akış 1,5 sn'ye sıkıştırılır 
    if (i % 40 === 0) { peak = Math.max(peak, guestsInside(S).length); for (const c of S.customers) longest = Math.max(longest, c.wait || 0); } } } assert.ok(peak >= 14, 'aynı anda ' + peak); assert.ok(longest < 6000, 'en uzun bekleme ' + longest / 20); assert.ok(S.playTicks > t0); assert.equal(G.diags.length, 0);
});
test('yürüyerek 6 harita gezilir; kilitli yollar dereceyle açılır', () => {
  const G = make({ rank: 3 }), P = G.S.player; at(G, 'bar'); for (const to of ['homestead', 'village', 'riverbank', 'village', 'harbor', 'village', 'homestead', 'woodland', 'homestead', 'inn']) { let n = 0; while (P.map !== to) { assert.ok(n++ < 4000, 'varılamadı ' + to); if (!P.path) ok(G.cmd('walkTo', { cells: getMap(P.map, G.S).portals.find((p) => p.to === nextMap(P.map, to)).cells })); G.tick(); } } assert.equal(Object.keys(G.S.visited).length, MAP_IDS.length);
  const H = make({ rank: 0 }), Q = H.S.player; at(H, 'mailbox'); const p = getMap('homestead', H.S).portals.find((x) => MAP_RANK[x.to] > 0); H.cmd('walkTo', { cells: p.cells }); ticks(H, 1500); assert.equal(Q.map, 'homestead');
});
test('48 tarifin 48’i de gerçek müşteriye satılır', () => {
  const G = make({ rank: 5, exp: 4, gold: 9000, seed: 11 }), S = G.S; allStations(G); S.bar.level = 2; const ids = Object.keys(RECIPES), b = new Bot(G, { staff: false, quests: false, invest: false }); for (let k = 0; k < 60 && Object.keys(S.stats.sold).length < 48; k++) { const left = ids.filter((id) => !S.stats.sold[id]), m = left.filter((id) => RECIPES[id].role === 'meal').slice(0, 5), x = left.filter((id) => RECIPES[id].role !== 'meal').slice(0, 3); if (!m.length) m.push('vegetable_soup'); S.bar.slots = S.bar.slots.filter((q) => q.reserved || q.credits); const today = [...m, ...x].map((id) => RECIPES[id]); for (const r of today) give(G, Object.fromEntries(r.ingredients.map((i) => [i.itemId, i.qty * 2]))); give(G, { wood: 30 }); b.menu = () => today; b.recipes = (role) => today.filter((r) => r.role === (role || 'meal')); assert.ok(b.runDays(1)); } assert.equal(Object.keys(S.stats.sold).length, 48, 'satılmayan: ' + ids.filter((i) => !S.stats.sold[i])); err(G.cmd('claimQuest', { id: 'yok' }));
});
