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

/* ---------- config tables from the brief ---------- */
test('start state: 50 coin, 3 crystals, Rusty Horseshoe 12 / Whisky Bottle 10 / Bar Chit 7', () => {
  const S = CS.Game.newState(1);
  eq(S.coin, 50); eq(S.crystal, 3); eq(S.inv.length, 3);
  eq(S.inv.map((x) => x.val).join(), '12,10,7');
});
test('research costs 100/250/500/900/1500, upgrades + research total 6550', () => {
  eq(C.eras.slice(1).map((e) => e.cost).join(), '100,250,500,900,1500');
  const total = C.shopLevels.reduce((a, l) => a + l.cost, 0) + C.clawLevels.reduce((a, l) => a + l.cost, 0) + C.eras.reduce((a, e) => a + e.cost, 0);
  eq(total, 6550);
});
test('rift crystal costs per era (normal/unstable) 1/2,1/2,2/4,2/4,3/6,3/6', () => {
  eq(C.eras.map((e) => e.cr.join('/')).join(), '1/2,1/2,2/4,2/4,3/6,3/6');
  const S = CS.Game.newState(1); CS.ERAS.forEach((e) => { S.research[e] = 1; });
  CS.ERAS.forEach((e, i) => { eq(CS.Rift.cost(S, e, 'stable'), C.eras[i].cr[0]); eq(CS.Rift.cost(S, e, 'unstable'), C.eras[i].cr[1]); eq(CS.Rift.cost(S, e, 'emergency'), 0); });
});
test('crystal exchange 25 +5 per purchase that day', () => {
  eq(C.crystalExchange.base, 25); eq(C.crystalExchange.step, 5);
  const X = load(); X.Shop.newCareer(5); X.Game.S.coin = 500;
  const p = []; for (let i = 0; i < 3; i++) { p.push(X.Shop.crystalPrice(X.Game.S)); ok(X.Shop.buyCrystal().ok); }
  eq(p.join(), '25,30,35');
});
test('paradox chances 5/12/25%', () => { eq([C.rifts.stable.paradox, C.rifts.standard.paradox, C.rifts.unstable.paradox].join(), '0.05,0.12,0.25'); });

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
  const a = sim(15, 4242, 0.5, true).log, b = sim(15, 4242, 0.5, true).log;
  eq(JSON.stringify(a), JSON.stringify(b));
});
let econ;
test('60-day economy run: no negative balances, progression reached', () => {
  const r = sim(60, 777, 0.5, true); econ = r;
  r.log.forEach((l) => ok(l.coin >= 0 && l.cr >= 0 && Number.isFinite(l.coin), 'bad balance day ' + l.day));
  const firstUp = r.log.find((l) => l.shop > 1 || l.claw > 1), rome = r.log.find((l) => l.eras >= 2), fut = r.log.find((l) => l.eras >= 6);
  ok(firstUp && firstUp.day <= 6, 'first upgrade day ' + (firstUp && firstUp.day));
  ok(rome && rome.day >= 3 && rome.day <= 10, 'rome day ' + (rome && rome.day));
  ok(fut, 'future not reached in 60 days');
  return `first upgrade day ${firstUp.day}, Rome day ${rome.day}, Future day ${fut.day}, endgame ${r.S.flags.endgame}`;
});
test('economy holds across seeds and skill levels', () => {
  const out = [];
  [[101, 0.2], [202, 0.8], [303, 0.5]].forEach(([seed, sk]) => {
    const r = sim(45, seed, sk, true);
    const fut = r.log.find((l) => l.eras >= 6), rome = r.log.find((l) => l.eras >= 2);
    ok(rome && rome.day <= 12, 'seed ' + seed + ' rome ' + (rome && rome.day));
    out.push(`s${seed}/k${sk}: Rome d${rome.day}, Future ${fut ? 'd' + fut.day : '>45'}`);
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
  const r = X.Shop.upgradeShop(); ok(!r.ok, 'upgrade should fail at 50 coin'); eq(JSON.stringify(X.Game.S).replace(/"saveSeq":\d+/, ''), before.replace(/"saveSeq":\d+/, ''));
});

const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length} passed`);
fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify({ date: new Date().toISOString(), pass, total: results.length, results, econ: econ ? econ.log.filter((l, i) => i % 5 === 4) : null }, null, 1));
process.exit(pass === results.length ? 0 : 1);
