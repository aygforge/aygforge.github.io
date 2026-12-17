#!/usr/bin/env node
/* Logic test suite (no dependencies). usage: node tests/run.js
   Prints PASS/FAIL per test and writes tests/results.json. */
'use strict';
const fs = require('fs'), path = require('path');
const load = require('../tools/loadlogic');
const sim = require('../tools/sim');

const results = [];
function test(name, fn) {
  const t0 = Date.now();
  try { const note = fn(); results.push({ name, ok: true, note: note || '', ms: Date.now() - t0 }); console.log('PASS', name, note ? '— ' + note : ''); }
  catch (e) { results.push({ name, ok: false, note: String(e && e.message || e), ms: Date.now() - t0 }); console.log('FAIL', name, '—', e && e.message); }
}
function eq(a, b, msg) { if (a !== b) throw new Error((msg || 'expected equal') + `: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); }
function ok(c, msg) { if (!c) throw new Error(msg || 'assertion failed'); }

const CS = load();
const C = CS.Config, T = CS.i18n.tables;

/* ---------- content counts ---------- */
test('270 items: 6 eras x 40 + 30 Easter eggs, unique ids', () => {
  const all = CS.Items.all || CS.ERAS.flatMap((e) => CS.Items.ofEra(e)).concat(CS.Items.eggs());
  CS.ERAS.forEach((e) => eq(CS.Items.ofEra(e).length, 40, e));
  eq(CS.Items.eggs().length, 30, 'eggs');
  const ids = new Set(CS.ERAS.flatMap((e) => CS.Items.ofEra(e)).concat(CS.Items.eggs()).map((x) => x.id));
  eq(ids.size, 270, 'unique');
  return all.length + ' items';
});
test('rarity spread per era includes artifacts', () => {
  CS.ERAS.forEach((e) => { const r = {}; CS.Items.ofEra(e).forEach((x) => { r[x.rarity] = (r[x.rarity] || 0) + 1; }); ok(r.C && r.U && r.R && r.A, e + ' ' + JSON.stringify(r)); });
});
test('every item has EN+TR name and lore', () => {
  CS.ERAS.flatMap((e) => CS.Items.ofEra(e)).concat(CS.Items.eggs()).forEach((x) => {
    ['en', 'tr'].forEach((l) => { ok(T[l][x.nameKey], l + ' name ' + x.id); ok(T[l][x.loreKey], l + ' lore ' + x.id); });
  });
});
test('40 normal customers across 8 archetypes, 20 special customers', () => {
  eq(CS.Customers.normal.length, 40); eq(new Set(CS.Customers.normal.map((c) => c.arch)).size, 8); eq(CS.Customers.special.length, 20);
});
test('20 stories x 3 stages, 300+ story lines per language', () => {
  eq(CS.Stories.length, 20); CS.Stories.forEach((s) => eq(s.stages.length, 3, s.id));
  const count = (l) => Object.keys(T[l]).filter((k) => k.startsWith('story.')).reduce((a, k) => a + (Array.isArray(T[l][k]) ? T[l][k].length : 1), 0);
  ok(count('en') >= 300 && count('tr') >= 300, 'lines en ' + count('en') + ' tr ' + count('tr'));
  return 'EN ' + count('en') + ' / TR ' + count('tr') + ' lines';
});
test('Basil Crowe has 100+ lines per language', () => {
  const count = (l) => Object.keys(T[l]).filter((k) => k.startsWith('basil.')).reduce((a, k) => a + (Array.isArray(T[l][k]) ? T[l][k].length : 1), 0);
  ok(count('en') >= 100 && count('tr') >= 100, 'en ' + count('en') + ' tr ' + count('tr'));
  return 'EN ' + count('en') + ' / TR ' + count('tr');
});
test('60 world events, 17 rift modifiers, 8 in-rift events', () => {
  eq(CS.EventsData.list.length, 60); eq(CS.Mods.length, 17); eq(CS.RiftEvents.length, 8);
});
test('48 achievements, 24 daily goal templates', () => { eq(CS.Achievements.length, 48); eq(CS.Goals.length, 24); });

/* ---------- localisation ---------- */
test('EN and TR tables have identical key sets, no empty strings', () => {
  const en = Object.keys(T.en), tr = new Set(Object.keys(T.tr));
  const onlyEn = en.filter((k) => !tr.has(k)), onlyTr = [...tr].filter((k) => !(k in T.en));
  ok(!onlyEn.length && !onlyTr.length, 'onlyEn ' + onlyEn.slice(0, 5) + ' onlyTr ' + onlyTr.slice(0, 5));
  const empty = en.filter((k) => { const v = T.en[k], w = T.tr[k]; return [].concat(v, w).some((s) => typeof s !== 'string' || !s.trim()); });
  ok(!empty.length, 'empty: ' + empty.slice(0, 5));
  return en.length + ' keys';
});
test('placeholders match between EN and TR', () => {
  const ph = (s) => [...new Set([].concat(s).join(' ').match(/\{\w+\}/g) || [])].sort().join();
  const bad = Object.keys(T.en).filter((k) => ph(T.en[k]) !== ph(T.tr[k]));
  ok(!bad.length, bad.slice(0, 8).join(', '));
});
test('every CS.t key referenced in source exists', () => {
  const src = fs.readdirSync(path.join(__dirname, '../src/js'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8')).join('\n');
  const keys = [...src.matchAll(/\bt\('([a-zA-Z0-9_.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.'));
  const miss = [...new Set(keys)].filter((k) => !(k in T.en));
  ok(!miss.length, miss.join(', '));
  return new Set(keys).size + ' literal keys';
});

/* ---------- V2 config ---------- */
test('V2 start state: 40 coin, 2 crystals, Rusty Horseshoe 12 / Whisky Bottle 10 / Bar Chit 7', () => {
  const S = CS.Game.newState(1);
  eq(S.coin, 40); eq(S.crystal, 2); eq(S.inv.length, 3);
  eq(S.inv.map((x) => x.val).join(), '12,10,7');
});
test('V2 costs: research 180/500/850/1300/1900, upgrades + research total 11890', () => {
  eq(C.eras.slice(1).map((e) => e.cost).join(), '180,500,850,1300,1900');
  const total = C.shopLevels.reduce((a, l) => a + l.cost, 0) + C.clawLevels.reduce((a, l) => a + l.cost, 0) + C.eras.reduce((a, e) => a + e.cost, 0);
  eq(total, 11890);
});
test('crystal exchange and emergency rift are gone; rift types have no timer', () => {
  ok(!C.crystalExchange && !CS.Shop.buyCrystal && !CS.Shop.crystalPrice, 'exchange removed');
  ok(!C.rifts.emergency && !CS.Rift.emergencyAvailable, 'emergency removed');
  Object.values(C.rifts).forEach((r) => ok(r.time === undefined, 'no time'));
  CS.Mods.forEach((m) => ok(m.fx.timeAdd === undefined, 'mod ' + m.id + ' still uses time'));
  eq([C.rifts.stable.paradox, C.rifts.standard.paradox, C.rifts.unstable.paradox].join(), '0.03,0.1,0.22');
});

/* ---------- V2 rift: one crystal per pull ---------- */
function atNight(seed, crystals) {
  const X = load(); X.Shop.newCareer(seed);
  X.Shop.closeShop(); X.Shop.toNight();
  if (crystals !== undefined) X.Game.S.crystal = crystals;
  return X;
}
test('opening a rift is free; each pull costs exactly 1 crystal, misses included; no timer', () => {
  const X = atNight(21, 3);
  ok(X.Rift.open('ww', 'stable').ok); eq(X.Game.S.crystal, 3, 'open is free');
  const n0 = X.Rift.activeTargets(X.Game.S.rift).length; ok(n0 >= 5 && n0 <= 9, 'targets ' + n0);
  X.Game.S.rift.elapsed = 5000; // hours later: still allowed
  let r = X.Rift.press(X.Game.S.rift.plan.targets[0].tid, 0.5); ok(r.ok); eq(X.Game.S.crystal, 2); X.Rift.commit();
  r = X.Rift.press(X.Game.S.rift.plan.targets[1].tid, 0.0); ok(r.ok); eq(r.zone, 'red'); eq(X.Game.S.crystal, 1, 'a miss still costs');
  X.Rift.commit();
  r = X.Rift.press(X.Game.S.rift.plan.targets[2].tid, 0.5); ok(r.ok); X.Rift.commit(); eq(X.Game.S.crystal, 0);
  r = X.Rift.press(X.Game.S.rift.plan.targets[3].tid, 0.5); ok(!r.ok && r.err === 'crystal', 'blocked at 0 crystals');
  ok(!X.Rift.canPull(X.Game.S));
  ok(X.Rift.finish().ok); eq(X.Game.S.summary.pulls, 3); eq(X.Game.S.summary.spent, 3);
  return n0 + ' objects, 3 pulls';
});
test('cannot open a rift with 0 crystals; one rift per night', () => {
  const X = atNight(22, 0);
  eq(X.Rift.open('ww', 'stable').err, 'crystal');
  X.Game.S.crystal = 1; ok(X.Rift.open('ww', 'stable').ok); X.Rift.finish();
  X.Game.S.crystal = 5; X.Game.S.phase = 'night'; ok(!X.Rift.open('ww', 'stable').ok, 'second rift refused');
});
test('crystal fragments are free to grab; Second Chance refunds the first miss', () => {
  const X = atNight(23, 2); ok(X.Rift.open('ww', 'stable').ok);
  const R = X.Game.S.rift; R.extra.push({ tid: 'x0', itemId: 'crystal', bx: 200, by: 120, ph: 0, sp: 1, amp: 1 });
  ok(X.Rift.press('x0', 0.5).ok); eq(X.Game.S.crystal, 2, 'free'); X.Rift.commit(); eq(X.Game.S.crystal, 3, '+1 from fragment');
  X.Game.S.rift.plan.fx.refundRed = 1;
  ok(X.Rift.press(X.Game.S.rift.plan.targets[0].tid, 0).ok); const c = X.Rift.commit(); ok(c.refund, 'refund'); eq(X.Game.S.crystal, 3);
  X.Game.S.rift.elapsed += 5; ok(X.Rift.press(X.Game.S.rift.plan.targets[0].tid, 0).ok); eq(X.Rift.commit().refund, false); eq(X.Game.S.crystal, 2, 'only the first');
});
test('rift types: Stable widens green, Unstable narrows it; claw reduces slips', () => {
  const X = atNight(24, 5); ok(X.Rift.open('ww', 'stable').ok);
  const S = X.Game.S, R = S.rift, id = X.Items.ofEra('ww').find((x) => x.rarity === 'R').id;
  const g = (type, claw) => { R.plan.greenAdd = C.rifts[type].greenAdd; S.clawLv = claw; return X.Rift.bands(S, R, id)[0]; };
  ok(g('stable', 1) > g('standard', 1) && g('standard', 1) > g('unstable', 1), 'green order');
  ok(g('unstable', 6) > g('unstable', 1), 'claw widens green');
  S.clawLv = 1; const s1 = X.Rift.slipChance(S, id); S.clawLv = 6; const s6 = X.Rift.slipChance(S, id);
  ok(s1 > s6 && s6 > 0, `slip ${s1} -> ${s6}`);
  return `R green stable ${g('stable', 1).toFixed(0)} / unstable ${g('unstable', 1).toFixed(0)}, slip ${s1.toFixed(2)}→${s6.toFixed(2)}`;
});
test('in-rift events fire after the k-th pull, not on a clock', () => {
  let fired = 0;
  for (let seed = 1; seed < 60 && !fired; seed++) {
    const X = atNight(seed, 9); ok(X.Rift.open('ww', 'standard').ok || X.Rift.open('ww', 'stable').ok);
    const R = X.Game.S.rift; if (!R.plan.event) continue;
    R.elapsed = 9999; X.Rift.tick(X.Game.S, 0.1); ok(!X.Game.S.rift.eventFired, 'time must not fire it');
    for (let k = 0; k < R.plan.event.after; k++) {
      const t = X.Rift.activeTargets(X.Game.S.rift).filter((x) => x.itemId !== 'crystal')[0];
      ok(X.Rift.press(t.tid, 0.5).ok); const c = X.Rift.commit();
      if (k < R.plan.event.after - 1) ok(!c.event, 'too early'); else { eq(c.event, R.plan.event.id); fired++; }
    }
  }
  ok(fired, 'no event seen');
});

/* ---------- V2 crystals, ads, purchases ---------- */
test('2 free crystals each morning, only below the cap of 10', () => {
  const X = load(); X.Shop.newCareer(31);
  const next = (cr) => { X.Game.S.crystal = cr; X.Game.S.phase = 'night'; X.Game.S.day_.riftDone = true; const r = X.Shop.startNextDay(); ok(r.ok); return [X.Game.S.crystal, r.gift.free]; };
  eq(next(0).join(), '2,2'); eq(next(8).join(), '10,2'); eq(next(9).join(), '10,1'); eq(next(10).join(), '10,0'); eq(next(14).join(), '14,0');
});
test('Gold Pass adds +2 per morning on top of the cap while active', () => {
  const X = load(); X.Shop.newCareer(32); X.Monet.applyPurchase('cs_gold_pass_30', 'r1');
  ok(X.Monet.goldActive()); eq(X.Monet.goldDaysLeft(), 30);
  X.Game.S.crystal = 10; X.Game.S.phase = 'night'; const r = X.Shop.startNextDay(); eq(r.gift.gold, 2); eq(X.Game.S.crystal, 12);
  X.Monet.now = () => Date.now() + 31 * 864e5; ok(!X.Monet.goldActive(), 'expires');
});
test('reward ads: at most 3 crystals per in-game day, counter resets next morning', () => {
  const X = load(); X.Shop.newCareer(33); const c0 = X.Game.S.crystal;
  for (let i = 0; i < 3; i++) ok(X.Monet.grantAdCrystal().ok);
  eq(X.Monet.grantAdCrystal().err, 'adLimit'); eq(X.Game.S.crystal, c0 + 3); eq(X.Monet.adLeft(X.Game.S), 0);
  X.Game.S.phase = 'night'; X.Shop.startNextDay(); eq(X.Monet.adLeft(X.Game.S), 3);
});
test('end-of-day interstitial: every 3rd day, once, never with Remove Ads', () => {
  const X = load(); X.Shop.newCareer(34); const S = X.Game.S;
  const due = []; for (let d = 1; d <= 9; d++) { S.day = d; S.day_.interShown = false; due.push(X.Monet.interstitialDue(S) ? d : 0); }
  eq(due.filter(Boolean).join(), '3,6,9');
  S.day = 3; X.Monet.markInterstitial(); ok(!X.Monet.interstitialDue(X.Game.S), 'once per day');
  X.Game.S.day_.interShown = false; X.Monet.applyPurchase('cs_remove_ads', 'r2'); ok(!X.Monet.interstitialDue(X.Game.S), 'no ads');
});
test('purchases: crystals credited once per receipt; entitlements survive a save wipe', () => {
  const X = load(); X.Shop.newCareer(35); const c0 = X.Game.S.crystal;
  ok(X.Monet.applyPurchase('cs_crystals_35', 'tx1').ok); eq(X.Game.S.crystal, c0 + 35);
  ok(X.Monet.applyPurchase('cs_crystals_35', 'tx1').dup); eq(X.Game.S.crystal, c0 + 35, 'duplicate receipt ignored');
  X.Monet.applyPurchase('cs_remove_ads', 'tx2'); X.Game.wipe();
  X.Monet.ent = { noAds: false, goldUntil: 0, pendingCrystals: 0, receipts: [] }; X.Monet.loadEnt(); ok(X.Monet.ent.noAds, 'noAds kept after wipe');
  const S = X.Game.S; X.Game.S = null; X.Monet.applyPurchase('cs_crystals_10', 'tx3'); eq(X.Monet.ent.pendingCrystals, 10, 'held until a career is loaded');
  X.Game.S = S; eq(X.Monet.claimPending(), 10); eq(X.Monet.ent.pendingCrystals, 0);
});

/* ---------- V2 sellers ---------- */
function seller(seed, pred) {
  for (let s = seed; s < seed + 300; s++) {
    const X = load(); X.Shop.newCareer(s); X.Game.S.coin = 500;
    X.ERAS.forEach((e) => { X.Game.S.research[e] = 1; });
    for (let k = 0; k < 8; k++) {
      if (!X.Shop.arrive().ok) break;
      const v = X.Game.S.day_.visit;
      if (v.kind === 'seller' && (!pred || pred(v))) return X;
      if (v.kind === 'basil') X.World.basilDone(); else if (v.kind === 'special') X.World.storyLater(); else X.Shop.reject();
      X.Shop.dismissVisit();
    }
  }
  throw new Error('no seller found');
}
test('about half of ordinary visitors are sellers', () => {
  let sel = 0, all = 0;
  for (let seed = 1; seed <= 40; seed++) { const X = load(); X.Shop.newCareer(seed); X.Game.S.day = 5; for (let i = 0; i < 12; i++) X.Game.addItem(X.Game.S, 'ww_c01', 1); X.Shop.initDay(X.Game.S); X.Game.S.day_.queue.forEach((q) => { if (q.kind === 'normal') { all++; if (q.role === 'seller') sel++; } }); }
  const r = sel / all; ok(r > 0.38 && r < 0.62, 'ratio ' + r.toFixed(2)); return `${sel}/${all} sellers`;
});
test('day 1 always opens with a buyer and always includes a seller (200 seeds)', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const X = load(); X.Shop.newCareer(seed);
    const n = X.Game.S.day_.queue.filter((q) => q.kind === 'normal');
    ok(n[0].role === 'buyer', 'seed ' + seed + ' first'); ok(n.some((q) => q.role === 'seller'), 'seed ' + seed + ' no seller');
  }
});
test('seller haggling: low offers cost patience and lower the ask; a deal pays coin and stocks the item', () => {
  const X = seller(100, (v) => v.ask >= 8);
  let v = X.Game.S.day_.visit; const ask0 = v.ask, p0 = v.patience;
  const r = X.Shop.sellerOffer(Math.max(1, Math.floor(v.minAccept * 0.9)));
  ok(r.ok && !r.bought, 'below floor refused'); v = X.Game.S.day_.visit;
  ok(v.patience === p0 - 1 || v.patience === p0 - 2, 'patience'); ok(v.ask <= ask0, 'ask lowered');
  const coin0 = X.Game.S.coin, inv0 = X.Game.S.inv.length, price = v.minAccept;
  const b = X.Shop.sellerOffer(price); ok(b.bought, 'deal at floor'); eq(X.Game.S.coin, coin0 - price); eq(X.Game.S.inv.length, inv0 + 1);
  eq(X.Game.inst(X.Game.S, b.uid).paid, price);
});
test('seller: insulting lowball costs 2 patience; cannot offer more coin than you have', () => {
  const X = seller(200, (v) => v.ask >= 10 && v.patience >= 3);
  const p0 = X.Game.S.day_.visit.patience;
  X.Shop.sellerOffer(1); eq(X.Game.S.day_.visit.patience, p0 - 2);
  X.Game.S.coin = 3; eq(X.Shop.sellerOffer(50).err, 'coin');
});
test('inspection reveals layers in order, limited by shop level, and exposes exaggerated condition', () => {
  const X = seller(300, (v) => v.showCond > v.cond + 0.05 && v.patience >= 3);
  let v = X.Game.S.day_.visit; const ask0 = v.ask;
  eq(X.Game.S.shopLv, 1); ok(X.Shop.inspect().ok); v = X.Game.S.day_.visit; ok(v.revealed.cond && !v.revealed.fake);
  ok(v.ask < ask0, 'caught exaggerating: ask falls'); ok(!X.Shop.canInspect(X.Game.S, v), 'shop level 1 has one check');
  X.Game.S.shopLv = 3; v = X.Game.S.day_.visit; v.patience = 5;
  ok(X.Shop.inspect().ok); ok(X.Shop.inspect().ok); v = X.Game.S.day_.visit; ok(v.revealed.fake && v.revealed.hot); ok(!X.Shop.inspect().ok, 'nothing left');
});
test('replicas: worth little, look genuine until a buyer notices, never discovered/restored/delivered', () => {
  const X = seller(400, (v) => v.fake);
  const v = X.Game.S.day_.visit; const disc0 = !!X.Game.S.disc[v.itemId];
  const b = X.Shop.sellerAccept(); ok(b.ok);
  const inst = X.Game.inst(X.Game.S, b.uid), it = X.Items.get(inst.itemId);
  ok(inst.fake && !inst.known); ok(inst.val <= Math.round(it.base * C.sell.fakeVal) + 1, 'true value low');
  eq(X.Game.view(inst).val, inst.showVal, 'looks genuine'); eq(!!X.Game.S.disc[inst.itemId], disc0, 'no discovery from a replica');
  inst.known = true; X.Game.S.shopLv = 2; eq(X.Shop.restoreQuote(X.Game.S, inst.uid).blocked, 'fake', 'replicas cannot be restored');
  const m = X.World.storyMatch(X.Game.S, { type: 'item', item: inst.itemId }); ok(!m || !m.some((x) => x.uid === inst.uid), 'not deliverable');
  // a buyer who picks it up notices at once
  inst.known = false; X.Game.S.inv = [inst]; X.Shop.dismissVisit();
  X.Game.S.day_.queue.splice(X.Game.S.day_.qi, 0, { kind: 'normal', id: 'n01', role: 'buyer' });
  for (let k = 0; k < 8; k++) {
    if (!X.Shop.arrive().ok) break; const v = X.Game.S.day_.visit;
    if (v.kind === 'normal' && v.uid === inst.uid) { ok(v.fakeReveal && X.Game.inst(X.Game.S, inst.uid).known, 'revealed'); ok(v.offer <= inst.val * 2, 'priced as a replica'); return 'revealed by a buyer'; }
    if (v.kind === 'basil') X.World.basilDone(); else if (v.kind === 'special') X.World.storyLater(); else X.Shop.reject();
    X.Shop.dismissVisit();
  }
  throw new Error('buyer never picked the replica');
});
test('doubtful goods: reporting +1 rep; buying knowingly -1 rep; may be confiscated in the morning', () => {
  let X = seller(500, (v) => v.hot); X.Game.S.shopLv = 3; X.Game.S.day_.visit.patience = 6;
  X.Shop.inspect(); X.Shop.inspect(); X.Shop.inspect();
  let rep0 = X.Game.S.rep; ok(X.Shop.report().ok); eq(X.Game.S.rep, rep0 + 1);
  X = seller(500, (v) => v.hot); X.Game.S.shopLv = 3; X.Game.S.day_.visit.patience = 6;
  X.Shop.inspect(); X.Shop.inspect(); X.Shop.inspect();
  rep0 = X.Game.S.rep; ok(X.Shop.sellerAccept().ok); eq(X.Game.S.rep, rep0 - 1);
  for (let i = 0; i < 30; i++) X.Game.addItem(X.Game.S, 'ww_c01', 1, 'test', { hot: true });
  X.Shop.dismissVisit(); X.Shop.closeShop(); X.Shop.toNight(); const r = X.Shop.startNextDay();
  ok(r.confiscated.length > 0 && r.confiscated.length < 31, 'confiscated ' + r.confiscated.length);
});
test('migration: a schema-3 save in the middle of a timed rift loads into V2', () => {
  const X = atNight(41, 3); ok(X.Rift.open('ww', 'stable').ok);
  const old = JSON.parse(JSON.stringify(X.Game.S)); old.schemaVersion = 3; delete old.stats.pulls; delete old.rift.pulls; old.rift.plan.time = 45; old.rift.plan.event = { id: 'freeze', t: 12 };
  const m = X.Game.migrate(old); eq(m.schemaVersion, 4); eq(m.rift.pulls, 0); eq(m.rift.plan.event, null); eq(m.stats.pulls, 0);
  X.Game.S = m; ok(X.Rift.press(m.rift.plan.targets[0].tid, 0.5).ok); ok(X.Rift.commit().ok); ok(X.Rift.finish().ok);
});

test('"suggest another item": costs 1 patience, swaps the item when compatible, never repeats', () => {
  let swaps = 0, refusals = 0;
  for (let seed = 1; seed <= 40 && (swaps < 1 || refusals < 1); seed++) {
    const X = load(); X.Shop.newCareer(seed);
    X.ERAS.forEach((e) => X.Items.ofEra(e).slice(0, 2).forEach((it) => X.Game.addItem(X.Game.S, it.id, 1, 'test')));
    for (let k = 0; k < 6; k++) {
      if (!X.Shop.arrive().ok) break;
      const v = X.Game.S.day_.visit;
      if (v.kind === 'normal' && v.state === 'offer') {
        const alt = X.Shop.altCandidates(X.Game.S)[0], p0 = v.patience, u0 = v.uid;
        const r = X.Shop.suggest(alt.uid); ok(r.ok, 'suggest ok');
        const v2 = X.Game.S.day_.visit;
        if (r.left) refusals++;
        else { eq(v2.patience, Math.max(1, p0 - 1), 'patience'); if (r.compat) { swaps++; eq(v2.uid, alt.uid); } else { refusals++; eq(v2.uid, u0); } }
        ok(!X.Shop.suggest(alt.uid).ok, 'repeat suggestion must be refused');
        if (X.Game.S.day_.visit.state !== 'done') X.Shop.reject();
      } else if (v.kind === 'basil') X.World.basilDone(); else if (v.kind === 'special') X.World.storyLater(); else X.Shop.reject();
      X.Shop.dismissVisit();
    }
  }
  ok(swaps > 0 && refusals > 0, `swaps ${swaps} refusals ${refusals}`);
  return `${swaps} swaps, ${refusals} refusals seen`;
});

/* ---------- determinism & economy ---------- */
test('same seed gives identical 15-day run', () => {
  const a = sim(15, 4242, 0.5, 0, true).log, b = sim(15, 4242, 0.5, 0, true).log;
  eq(JSON.stringify(a), JSON.stringify(b));
});
let econ;
test('100-day economy run (no ads): no negative balances, V2 pacing targets', () => {
  const r = sim(100, 777, 0.5, 0, true); econ = r;
  r.log.forEach((l) => ok(l.coin >= 0 && l.cr >= 0 && Number.isFinite(l.coin), 'bad balance day ' + l.day));
  const f = r.firsts;
  ok(f.up && f.up <= 5, 'first upgrade day ' + f.up);
  ok(f.rome >= 4 && f.rome <= 10, 'rome day ' + f.rome);
  ok(f.future >= 70 && f.future <= 120, 'future day ' + f.future);
  ok(r.S.stats.bought > 30, 'bought from sellers ' + r.S.stats.bought);
  return `first upgrade day ${f.up}, Rome day ${f.rome}, Future day ${f.future}, bought ${r.S.stats.bought}, flips ${r.S.stats.flipProfit}`;
});
test('economy holds across seeds, skills and ad habits', () => {
  const out = [];
  [[101, 0.2, 0], [202, 0.8, 1], [303, 0.5, 3]].forEach(([seed, sk, ads]) => {
    const r = sim(40, seed, sk, ads, true);
    r.log.forEach((l) => ok(l.coin >= 0 && l.cr >= 0, 'balance'));
    ok(r.firsts.rome && r.firsts.rome <= 12, 'seed ' + seed + ' rome ' + r.firsts.rome);
    ok(!r.firsts.egypt || r.firsts.egypt > 20, 'seed ' + seed + ' too fast: egypt ' + r.firsts.egypt);
    out.push(`s${seed}/k${sk}/ads${ads}: Rome d${r.firsts.rome}, Viking ${r.firsts.viking ? 'd' + r.firsts.viking : '>40'}`);
  });
  return out.join('; ');
});

/* ---------- save system ---------- */
test('save round-trip preserves state exactly', () => {
  const X = load(); X.Shop.newCareer(9); X.Game.save();
  const back = X.Game.loadSlots().state; eq(JSON.stringify(back), JSON.stringify(X.Game.S));
});
test('A/B slots: corrupt newest slot falls back to previous save', () => {
  const X = load(); X.Shop.newCareer(9); X.Game.save(); const seqA = X.Game.S.saveSeq;
  X.Game.S.coin = 777; X.Game.save();
  const keys = Object.keys(X.Game.storage._mem); eq(keys.length, 2);
  const newest = X.Game.S.saveSeq % 2 ? 'chronoSmuggler.save.A' : 'chronoSmuggler.save.B';
  X.Game.storage._mem[newest] = X.Game.storage._mem[newest].slice(0, 200) + 'garbage';
  const r = X.Game.loadSlots(); ok(r.corrupt, 'corruption flagged'); eq(r.state.saveSeq, seqA); ok(r.state.coin !== 777);
});
test('checksum tamper is rejected; migration fills old schema', () => {
  const X = load(); X.Shop.newCareer(3);
  const raw = JSON.parse(X.Game.serialize(X.Game.S)); raw.body = raw.body.replace('"coin":', '"coin":9');
  eq(X.Game.parse(JSON.stringify(raw)), null);
  const old = JSON.parse(JSON.stringify(X.Game.S)); old.schemaVersion = 1; delete old.week; old.coin = -5;
  const m = X.Game.migrate(old); eq(m.schemaVersion, CS.SCHEMA); ok(m.week); eq(m.coin, 0);
});
test('export/import code round-trips', () => {
  const X = load(); X.Shop.newCareer(11);
  const ctxBtoa = (s) => Buffer.from(s, 'binary').toString('base64'), ctxAtob = (s) => Buffer.from(s, 'base64').toString('binary');
  const code = ctxBtoa(unescape(encodeURIComponent(X.Game.serialize(X.Game.S))));
  const S = X.Game.parse(decodeURIComponent(escape(ctxAtob(code)))); ok(S); eq(S.seed, X.Game.S.seed);
});
test('failed action rolls back state (no charge without success)', () => {
  const X = load(); X.Shop.newCareer(12); const before = JSON.stringify(X.Game.S);
  const r = X.Shop.upgradeShop(); ok(!r.ok, 'upgrade should fail at 40 coin'); eq(JSON.stringify(X.Game.S).replace(/"saveSeq":\d+/, ''), before.replace(/"saveSeq":\d+/, ''));
});

const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length} passed`);
fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify({ date: new Date().toISOString(), pass, total: results.length, results, econ: econ ? econ.log.filter((l, i) => i % 5 === 4) : null }, null, 1));
process.exit(pass === results.length ? 0 : 1);
