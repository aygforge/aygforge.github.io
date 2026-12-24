import test from 'node:test'; import assert from 'node:assert/strict'; import { hero, St, advance, clone, until, facts } from './kit.mjs';
import { ARROWS, CONSUMABLE } from '../src/data/gear.js'; import { ENEMY } from '../src/data/enemies.js'; import { pickArrow, arrowWorth, arrowsLeft, enemyStats } from '../src/sim/engine.js'; import { decode, checkSave } from '../src/platform/save.js'; import { QUIVER } from '../src/data/balance.js'; import { hashStr } from '../src/sim/rng.js';
const none = Object.fromEntries(ARROWS.map(a => [a, 0])), bow = (items, o = {}) => hero({ style: 'bow', lv: 30, regions: 4, tier: 4, q: 2, seed: 'ar', items: { ...none, ...items }, ...o });
const at = (S, id, n = 1) => pickArrow(S, ENEMY[id], enemyStats(S, id, { id, lv: S.lv }), n);
test('every shot spends an arrow and part of them is found again', () => {
  const S = bow({ arrow_steel: 500 }), ev = []; St.startRun(S, 'r04_a'); advance(S, 20 * 180, ev); const back = ev.filter(e => e.k === 'arrback').reduce((a, e) => a + e.n, 0);
  assert.ok(S.stat.arrows > 30, 'spent ' + S.stat.arrows); assert.equal(500 - S.stat.arrows + back, S.items.arrow_steel); assert.ok(back / S.stat.arrows > 0.2 && back / S.stat.arrows <= QUIVER.back / 100, 'found ' + back);
});
test('the chosen arrow is used, then steel, then the cheapest', () => {
  const S = bow({ arrow_steel: 5, arrow_fire: 5, arrow_venom: 1, arrow_barbed: 9 }); assert.ok(St.setQuiver(S, 'arrow_venom').ok); assert.equal(at(S, 'r04_wraith'), 'arrow_venom'); assert.equal(at(S, 'r04_wraith', 2), 'arrow_steel');
  S.items.arrow_steel = S.items.arrow_venom = 0; assert.equal(at(S, 'r04_wraith'), 'arrow_barbed'); S.items = { ...none }; assert.equal(at(S, 'r04_wraith'), null); assert.equal(St.setQuiver(S, 'potion_hp_s').ok, false); assert.equal(St.setQuiver(S, 'nope').ok, false);
});
test('automatic: special arrows only where they beat steel', () => {
  const S = bow({ arrow_steel: 50, arrow_fire: 50, arrow_frost: 50, arrow_silver: 50 }); assert.equal(at(S, 'r02_ashrat'), 'arrow_frost', 'weak to frost'); assert.equal(at(S, 'r04_frostwolf'), 'arrow_fire', 'weak to fire'); assert.notEqual(at(S, 'r02_ashrat'), 'arrow_fire');
  for (const id in ENEMY) { const e = ENEMY[id], st = enemyStats(S, id, { id, lv: S.lv }), a = at(S, id); if (a !== 'arrow_steel') assert.ok(arrowWorth(a, e, st) >= QUIVER.edge * arrowWorth('arrow_steel', e, st), id + ' ' + a); }
});
test('each kind does what its text says', () => {
  for (const id of ARROWS) { const c = CONSUMABLE[id], S = bow({ [id]: 4000 }), ev = []; S.quiver = id; S.bar = [null, null, null]; St.startRun(S, 'r04_a'); advance(S, 20 * 300, ev);
    const hits = ev.filter(e => e.k === 'hit' && e.side === 'e' && !e.dot && !e.thorns), els = new Set(hits.map(e => e.el)); assert.ok(els.has(c.el || 'phys'), id + ' ' + [...els]); assert.ok(ev.some(e => e.k === 'release' && e.ammo === id), id + ' not shown'); if (c.hit) assert.ok(ev.some(e => e.st === c.hit[0]), id + ' never causes ' + c.hit[0]); }
  const S = bow({}), g = ENEMY.r04_wraith, st = enemyStats(S, g.id, { id: g.id, lv: 30 }); assert.ok(Math.abs(arrowWorth('arrow_silver', g, st) / arrowWorth('arrow_steel', g, st) - 1.2) < 1e-9); assert.ok(arrowWorth('arrow_pierce', g, st) > arrowWorth('arrow_steel', g, st));
});
test('running low and running out are announced once each', () => {
  const S = bow({ arrow_steel: 60 }), ev = []; St.startRun(S, 'r04_a'); until(S, s => arrowsLeft(s) === 0, 20 * 1200, ev); advance(S, 200, ev); const w = ev.filter(e => e.k === 'arrows'); assert.ok(w.length >= 2 && w.length <= 6, String(w.length)); assert.ok(w[0].n > 0 && w[0].n <= QUIVER.low); assert.ok(w.some(x => x.n === 0));
});
test('swords and staves spend no arrows', () => { for (const style of ['blade', 'staff']) { const S = bow({ arrow_steel: 100 }, { style }); St.startRun(S, 'r04_a'); advance(S, 2400, null); assert.equal(S.items.arrow_steel, 100); } });
test('shop: price, bundle, unlock by region, courier buys the chosen kind', () => {
  const S = bow({}, { gold: 1000, lv: 5, regions: 0, tier: 1 }); assert.ok(St.buyItem(S, 'arrow_barbed', 1).ok); assert.equal(S.items.arrow_barbed, 20); assert.equal(S.gold, 980); assert.equal(St.buyItem(S, 'arrow_storm', 1).ok, false);
  S.gold = 9000; S.pol.auto = true; St.setQuiver(S, 'arrow_barbed'); St.autoRestock(S); assert.equal(S.items.arrow_barbed, 200); assert.equal(S.items.arrow_steel, 0);
});
test('a save from 1.1.1 gets a quiver and keeps its arrows; nonsense is refused', () => {
  const S = clone(bow({ arrow_steel: 7, arrow_silver: 3 })); delete S.quiver; for (const a of ARROWS) if (!S.items[a]) delete S.items[a]; const data = JSON.stringify(S), R = decode(JSON.stringify({ v: 1, sum: hashStr(data), data })); assert.equal(R.quiver, 'auto'); assert.equal(R.items.arrow_steel, 207); assert.equal(R.items.arrow_silver, 3);
  R.quiver = 'potion_hp_s'; assert.equal(checkSave(R), false); St.setQuiver(R, 'arrow_steel'); assert.equal(checkSave(R), true); const U = clone(R); St.startRun(R, 'r04_a'); St.startRun(U, 'r04_a'); advance(R, 1200, null); advance(U, 1200, null); assert.deepEqual(facts(U), facts(R));
});
