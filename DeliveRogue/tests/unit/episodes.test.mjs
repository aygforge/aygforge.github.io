// tests/unit/episodes.test.mjs — Phase 06 Episode Expansion I (BRG / SUS / DON): rosters, manifest mapping,
// 36 maps + variants, boss data, unlock gating incl. legacy saves (real modules).
import './_storage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHAPTERS, epOpen, unlockCap, xpBase } from '../../src/data/chapters.js';
import { ENEMY_DB, ENEMY_ORDER, ENEMY_SHORT } from '../../src/data/enemies.js';
import { ENEMY_CATALOG } from '../../src/data/enemyCatalog.js';
import { BOSSES } from '../../src/data/bosses.js';
import { DISTRICTS } from '../../src/data/districts.js';
import { PACKAGES, FINAL_FORBIDDEN } from '../../src/data/packages.js';
import { MapBuilder } from '../../src/systems/MapBuilder.js';
import { Save } from '../../src/core/SaveManager.js';

const NEW = ['BRG', 'SUS', 'DON'];
const manifest = JSON.parse(fs.readFileSync(new URL('../../reference/manifests/gdevelop_chapter_manifest.json', import.meta.url)));
const used = ch => ch.layout.flatMap(([, en]) => en.split(/\s+/).filter(Boolean));

test('canonical rosters: every BRG / SUS / DON catalog enemy is in the runtime DB with catalog identity', () => {
  for (const ep of NEW) {
    const cat = ENEMY_CATALOG.filter(e => e.districtCode === ep);
    assert.equal(cat.length, 10, ep);
    for (const c of cat) {
      const d = ENEMY_DB[c.enemyId]; assert.ok(d, c.enemyId);
      assert.equal(d.name, c.name, c.enemyId); assert.equal(d.role, c.role, c.enemyId); assert.equal(d.ep, ep);
      assert.ok(ENEMY_ORDER.includes(c.enemyId), 'courier book lists ' + c.enemyId);
    }
  }
  assert.equal(ENEMY_ORDER.length, 40, '4 playable districts × 10');
  assert.equal(new Set(Object.values(ENEMY_DB).map(d => d.short)).size, Object.keys(ENEMY_DB).length, 'unique shorts');
});

test('every new normal / elite enemy is used in its district, intro order respected, bosses only on finals', () => {
  for (const ep of NEW) {
    const chs = CHAPTERS.filter(c => c.ep === ep), all = new Set(chs.flatMap(used));
    for (const d of Object.values(ENEMY_DB).filter(x => x.ep === ep)) {
      if (d.role === 'Boss') { assert.equal(chs[11].boss, d.id); assert.ok(BOSSES[d.id]); continue; }
      assert.ok(all.has(d.short), `${d.id} appears in a ${ep} chapter`);
      const first = chs.find(c => used(c).includes(d.short)); assert.equal(first.local, d.intro, `${d.id} first appears in its intro chapter`);
      assert.ok(first.intro.includes(d.short), `${d.id} intro card`);
    }
    chs.forEach(c => used(c).forEach(sh => assert.equal(ENEMY_DB[ENEMY_SHORT[sh]].ep, ep, c.id + ' foreign enemy ' + sh)));
  }
});

test('GDevelop manifest mapping (BRG / SUS) and DON labelled as new design', () => {
  const THEME = { BRG: { 4: 'XL_ORDER', 7: 'FIZZY_ORDER', 10: 'XL_ORDER' }, SUS: { 4: 'VIP_ORDER', 7: 'VIP_ORDER', 10: 'VIP_ORDER' } };
  for (const c of CHAPTERS.filter(x => x.ep === 'BRG' || x.ep === 'SUS')) {
    const m = manifest[c.id]; assert.ok(m, c.id);
    assert.equal(c.source, 'gdevelop_manifest'); assert.equal(c.name, m.title); assert.equal(c.type, m.type); assert.equal(c.coins, m.coin);
    assert.equal(c.pkg, m.pkg === 'STANDARD_ORDER' && THEME[c.ep][c.local] ? THEME[c.ep][c.local] : m.pkg, c.id + ' package');
    assert.equal(c.sourceTimer, m.timer); assert.equal(c.cp, c.local >= 4 && m.checkpoints >= 2, c.id + ' checkpoint');
  }
  for (const c of CHAPTERS.filter(x => x.ep === 'DON')) { assert.equal(c.source, 'new_design'); assert.equal(c.sourceTimer, null); assert.ok(!manifest[c.id]); }
  for (const c of CHAPTERS.filter(x => x.ep !== 'COF')) { assert.ok(PACKAGES[c.pkg]); if (c.boss) assert.ok(!FINAL_FORBIDDEN.includes(c.pkg), c.id); }
  assert.ok(CHAPTERS.some(c => c.ep === 'BRG' && c.pkg === 'XL_ORDER') && CHAPTERS.some(c => c.ep === 'BRG' && c.pkg === 'FIZZY_ORDER'), 'BRG themes XL / Fizzy');
  assert.ok(CHAPTERS.some(c => c.ep === 'SUS' && c.pkg === 'VIP_ORDER'), 'SUS theme VIP');
  assert.ok(CHAPTERS.some(c => c.ep === 'DON' && c.pkg === 'HOT_ORDER') && CHAPTERS.some(c => c.ep === 'DON' && c.pkg === 'HEAVY_PACKAGE'), 'DON themes Hot / Heavy');
});

test('36 new maps validate; multi-drop, arena gates, every combat-segment variant and 5 seeds', () => {
  for (const ch of CHAPTERS.filter(c => c.ep !== 'COF')) {
    const w = MapBuilder.build(ch); assert.ok(MapBuilder.validateWorld(w).ok, ch.id);
    if (ch.type === 'MULTI_DROP_ROUTE') assert.ok(w.drops.length >= 2 && w.drops.length <= 3, ch.id); else assert.equal(w.drops.length, 1, ch.id);
    assert.equal(!!w.arena, !!ch.boss, ch.id);
    assert.equal(used(ch).length, ch.enemies, ch.id + ' enemy count');
    assert.ok(ch.timer >= 60 && ch.timer >= w.pathLen * 0.3, ch.id + ' timer covers the route');
    ch.layout.forEach(([, en], i) => { if (!en) return; for (const v of [1, 2]) { const vs = ch.layout.map(() => 0); vs[i] = v; assert.ok(MapBuilder.validateWorld(MapBuilder.build(ch, { variants: vs })).ok, `${ch.id} seg ${i} v${v}`); } });
    for (let sd = 1; sd <= 5; sd++) { const ws = MapBuilder.build(ch, { seed: sd * 7919 }); assert.ok(MapBuilder.validateWorld(ws).ok); assert.equal(ws.segs.reduce((a, s) => a + s.enemies.length, 0), ch.enemies); }
    if (ch.local < 4) assert.deepEqual(MapBuilder.chooseVariants(ch, 99), ch.layout.map(() => 0), ch.id + ' tutorial chapters canonical');
  }
  // difficulty ladder: enemies grow inside each district and per district
  for (const ep of NEW) { const e = CHAPTERS.filter(c => c.ep === ep).map(c => c.enemies); assert.ok(e.every((v, i) => !i || v > e[i - 1]), ep); }
  assert.ok(CHAPTERS[12].enemies > CHAPTERS[0].enemies && CHAPTERS[47].enemies > CHAPTERS[35].enemies);
});

test('boss data: every pool entry resolves to a defined mechanic with telegraph timings and damage mask', () => {
  const TYPES = ['cone', 'sweep', 'circles', 'rain', 'summon', 'slam', 'ring', 'wave', 'dash', 'chase'];
  for (const ep of ['COF', ...NEW]) {
    const B = BOSSES[DISTRICTS[ep].boss]; assert.ok(B, ep); assert.deepEqual(B.phases, [1, 0.7, 0.3]); assert.equal(B.pools.length, 3);
    assert.equal(ENEMY_DB[B.id].role, 'Boss'); assert.ok(ENEMY_SHORT[B.helper.short], ep + ' helper exists'); assert.equal(ENEMY_DB[ENEMY_SHORT[B.helper.short]].ep, ep);
    for (const pool of B.pools) for (const combo of pool) for (const k of combo.split('+')) {
      const base = k.replace(/\d$/, ''), a = B.attacks[base]; assert.ok(a, `${ep} ${k}`); assert.ok(TYPES.includes(a.type));
      assert.ok(a.warn >= 0.8 * 0.7 - 1e-9 && a.recover > 0 && a.active > 0, `${ep} ${k} timings`);
      if (a.type !== 'summon') assert.ok(a.dmg > 0 && a.pkg >= 0, `${ep} ${k} mask`);
      if (['circles', 'rain', 'wave'].includes(a.type)) assert.equal(B.counts[base].length, 3, `${ep} ${k} counts`);
    }
  }
  for (const id in BOSSES) assert.equal(BOSSES[id].hp, ENEMY_DB[id].hp[0], id + ' runtime HP matches DB');
  assert.ok(BOSSES.BRG_B_MegaboyburgerTitan.time < BOSSES.SUS_B_AsabiOniRoll.time && BOSSES.SUS_B_AsabiOniRoll.time < BOSSES.DON_B_DonerTornadoTitan.time, 'later districts: longer, harder fights');
});

test('district unlock: boss gates cap the linear unlock; forged / legacy saves cannot skip a district', () => {
  const coffeeDone = { completed: Array(12).fill(true), stars: Array(12).fill(2), unlocked: 12 };
  let d = Save.validate(coffeeDone); assert.equal(d.unlocked, 12, 'Coffee final replay needed without boss'); assert.ok(!epOpen(d, 'BRG'));
  d = Save.validate(Object.assign({}, coffeeDone, { bossClears: { COF: true } })); assert.equal(d.unlocked, 13); assert.ok(epOpen(d, 'BRG')); assert.equal(d.episodes.coffee, true);
  assert.equal(d.stars.length, 48); assert.equal(d.completed.length, 48);
  d = Save.validate({ unlocked: 48 }); assert.equal(d.unlocked, 12, 'forged unlock capped at the first boss gate');
  d = Save.validate({ unlocked: 40, bossClears: { COF: true, BRG: true } }); assert.equal(d.unlocked, 36); assert.ok(epOpen(d, 'SUS') && !epOpen(d, 'DON'));
  d = Save.validate({ unlocked: 48, bossClears: { COF: true, BRG: true, SUS: true } }); assert.equal(d.unlocked, 48); assert.equal(unlockCap(d), 48);
  const c = Array(48).fill(false); for (let i = 0; i < 24; i++) c[i] = true;
  d = Save.validate({ completed: c, bossClears: { COF: true } }); assert.equal(d.unlocked, 24, 'BRG final completed without the BRG boss does not open SUS');
  d = Save.validate({ mastery: { C01_0: true, BRG_C03_1: true, 'XX_C1_0': true } }); assert.deepEqual(Object.keys(d.mastery).sort(), ['BRG_C03_1', 'C01_0']);
  d = Save.validate({ bossClears: { COF: true, BRG: true } }); assert.equal(d.ledger.grants['boss:BRG'], 0, 'pre-ledger boss clears can never pay again');
  assert.equal(xpBase(CHAPTERS[0]), 55); assert.equal(xpBase(CHAPTERS[11]), 220, 'Coffee XP unchanged'); assert.equal(xpBase(CHAPTERS[12]), 85);
});
