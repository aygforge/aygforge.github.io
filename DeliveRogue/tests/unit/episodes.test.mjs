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

const NEW = ['BRG', 'SUS', 'DON', 'DES', 'PIZ', 'VEG', 'FSH', 'KUM', 'TAC']; // Phase 06–08 districts
const manifest = JSON.parse(fs.readFileSync(new URL('../../reference/manifests/gdevelop_chapter_manifest.json', import.meta.url)));
const used = ch => ch.layout.flatMap(([, en]) => en.split(/\s+/).filter(Boolean));

test('canonical rosters: every BRG … TAC catalog enemy is in the runtime DB with catalog identity', () => {
  for (const ep of NEW) {
    const cat = ENEMY_CATALOG.filter(e => e.districtCode === ep);
    assert.equal(cat.length, 10, ep);
    for (const c of cat) {
      const d = ENEMY_DB[c.enemyId]; assert.ok(d, c.enemyId);
      assert.equal(d.name, c.name, c.enemyId); assert.equal(d.role, c.role, c.enemyId); assert.equal(d.ep, ep);
      assert.ok(ENEMY_ORDER.includes(c.enemyId), 'courier book lists ' + c.enemyId);
    }
  }
  assert.equal(ENEMY_ORDER.length, 100, '10 playable districts × 10');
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

test('GDevelop manifest mapping (BRG / SUS) and DON / DES / PIZ / VEG labelled as new design', () => {
  const THEME = { BRG: { 4: 'XL_ORDER', 7: 'FIZZY_ORDER', 10: 'XL_ORDER' }, SUS: { 4: 'VIP_ORDER', 7: 'VIP_ORDER', 10: 'VIP_ORDER' } };
  for (const c of CHAPTERS.filter(x => x.ep === 'BRG' || x.ep === 'SUS')) {
    const m = manifest[c.id]; assert.ok(m, c.id);
    assert.equal(c.source, 'gdevelop_manifest'); assert.equal(c.name, m.title); assert.equal(c.type, m.type); assert.equal(c.legacyCoins, m.coin);
    assert.equal(c.pkg, m.pkg === 'STANDARD_ORDER' && THEME[c.ep][c.local] ? THEME[c.ep][c.local] : m.pkg, c.id + ' package');
    assert.equal(c.sourceTimer, m.timer); assert.equal(c.cp, c.local >= 4 && m.checkpoints >= 2, c.id + ' checkpoint');
  }
  for (const c of CHAPTERS.filter(x => ['DON', 'DES', 'PIZ', 'VEG', 'FSH', 'KUM', 'TAC'].includes(x.ep))) { assert.equal(c.source, 'new_design'); assert.equal(c.sourceTimer, null); assert.ok(!manifest[c.id]); }
  for (const c of CHAPTERS.filter(x => x.ep !== 'COF')) { assert.ok(PACKAGES[c.pkg]); if (c.boss) assert.ok(!FINAL_FORBIDDEN.includes(c.pkg), c.id); }
  assert.ok(CHAPTERS.some(c => c.ep === 'BRG' && c.pkg === 'XL_ORDER') && CHAPTERS.some(c => c.ep === 'BRG' && c.pkg === 'FIZZY_ORDER'), 'BRG themes XL / Fizzy');
  assert.ok(CHAPTERS.some(c => c.ep === 'SUS' && c.pkg === 'VIP_ORDER'), 'SUS theme VIP');
  assert.ok(CHAPTERS.some(c => c.ep === 'DON' && c.pkg === 'HOT_ORDER') && CHAPTERS.some(c => c.ep === 'DON' && c.pkg === 'HEAVY_PACKAGE'), 'DON themes Hot / Heavy');
});

test('72 new maps validate; multi-drop, arena gates, every combat-segment variant and 5 seeds', () => {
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
  assert.ok(CHAPTERS[12].enemies > CHAPTERS[0].enemies && CHAPTERS[47].enemies > CHAPTERS[35].enemies && CHAPTERS[83].enemies > CHAPTERS[47].enemies);
});

test('boss data: every pool entry resolves to a defined mechanic with telegraph timings and damage mask', () => {
  const TYPES = ['cone', 'sweep', 'circles', 'rain', 'summon', 'slam', 'ring', 'wave', 'dash', 'chase', 'disc', 'lines'];
  for (const ep of ['COF', ...NEW]) {
    const B = BOSSES[DISTRICTS[ep].boss]; assert.ok(B, ep); assert.deepEqual(B.phases, [1, 0.7, 0.3]); assert.equal(B.pools.length, 3);
    assert.equal(ENEMY_DB[B.id].role, 'Boss'); assert.ok(ENEMY_SHORT[B.helper.short], ep + ' helper exists'); assert.equal(ENEMY_DB[ENEMY_SHORT[B.helper.short]].ep, ep);
    for (const pool of B.pools) for (const combo of pool) for (const k of combo.split('+')) {
      const base = k.replace(/\d$/, ''), a = B.attacks[base]; assert.ok(a, `${ep} ${k}`); assert.ok(TYPES.includes(a.type));
      assert.ok(a.warn >= 0.8 * 0.7 - 1e-9 && a.recover > 0 && a.active > 0, `${ep} ${k} timings`);
      if (a.type !== 'summon') assert.ok(a.dmg > 0 && a.pkg >= 0, `${ep} ${k} mask`);
      if (['circles', 'rain', 'wave', 'disc', 'lines'].includes(a.type)) assert.equal(B.counts[base].length, 3, `${ep} ${k} counts`);
    }
  }
  for (const id in BOSSES) assert.equal(BOSSES[id].hp, ENEMY_DB[id].hp[0], id + ' runtime HP matches DB');
  const times = NEW.map(ep => BOSSES[DISTRICTS[ep].boss].time), hps = NEW.map(ep => BOSSES[DISTRICTS[ep].boss].hp);
  assert.ok(times.every((v, i) => !i || v > times[i - 1]), 'later districts: longer fights ' + times);
  assert.ok(hps.slice(3).every((v, i) => v > hps[2 + i]), 'Phase 07 bosses tougher than DON ' + hps);
});

test('district unlock: boss gates cap the linear unlock; forged / legacy saves cannot skip a district', () => {
  const coffeeDone = { completed: Array(12).fill(true), stars: Array(12).fill(2), unlocked: 12 };
  let d = Save.validate(coffeeDone); assert.equal(d.unlocked, 12, 'Coffee final replay needed without boss'); assert.ok(!epOpen(d, 'BRG'));
  d = Save.validate(Object.assign({}, coffeeDone, { bossClears: { COF: true } })); assert.equal(d.unlocked, 13); assert.ok(epOpen(d, 'BRG')); assert.equal(d.episodes.coffee, true);
  assert.equal(d.stars.length, 120); assert.equal(d.completed.length, 120);
  d = Save.validate({ unlocked: 84 }); assert.equal(d.unlocked, 12, 'forged unlock capped at the first boss gate');
  d = Save.validate({ unlocked: 40, bossClears: { COF: true, BRG: true } }); assert.equal(d.unlocked, 36); assert.ok(epOpen(d, 'SUS') && !epOpen(d, 'DON'));
  d = Save.validate({ unlocked: 48, bossClears: { COF: true, BRG: true, SUS: true } }); assert.equal(d.unlocked, 48); assert.equal(unlockCap(d), 48);
  d = Save.validate({ unlocked: 84, bossClears: { COF: true, BRG: true, SUS: true, DON: true, PIZ: true } }); assert.equal(d.unlocked, 60, 'PIZ clear without DES boss cannot open PIZ / VEG'); assert.ok(epOpen(d, 'DES') && !epOpen(d, 'PIZ') && !epOpen(d, 'VEG'));
  d = Save.validate({ unlocked: 84, bossClears: { COF: true, BRG: true, SUS: true, DON: true, DES: true, PIZ: true } }); assert.equal(d.unlocked, 84); assert.ok(epOpen(d, 'VEG'));
  const c = Array(120).fill(false); for (let i = 0; i < 24; i++) c[i] = true;
  d = Save.validate({ completed: c, bossClears: { COF: true } }); assert.equal(d.unlocked, 24, 'BRG final completed without the BRG boss does not open SUS');
  d = Save.validate({ mastery: { C01_0: true, BRG_C03_1: true, 'XX_C1_0': true } }); assert.deepEqual(Object.keys(d.mastery).sort(), ['BRG_C03_1', 'C01_0']);
  d = Save.validate({ bossClears: { COF: true, BRG: true } }); assert.equal(d.ledger.grants['boss:BRG'], 0, 'pre-ledger boss clears can never pay again');
  assert.equal(xpBase(CHAPTERS[0]), 55); assert.equal(xpBase(CHAPTERS[11]), 220, 'Coffee XP unchanged'); assert.equal(xpBase(CHAPTERS[12]), 85);
});

test('Phase 07 + 08 districts: new-design plans follow the chapter type pattern, package themes, restaurant hazards', async () => {
  const { CONFIG } = await import('../../src/data/config.js');
  const { SEGS } = await import('../../src/data/segments.js');
  const PATTERN = ['STANDARD', 'STANDARD', 'RUSH_DELIVERY', 'FRAGILE_RUN', 'HAZARD_CORRIDOR', 'STANDARD', 'MULTI_DROP_ROUTE', 'RUSH_DELIVERY', 'HAZARD_CORRIDOR', 'FRAGILE_RUN', 'MULTI_DROP_ROUTE', 'FINAL_RUSH'];
  const THEMES = { DES: ['FROZEN_ORDER', 'FRAGILE_ORDER'], PIZ: ['XL_ORDER', 'HOT_ORDER'], VEG: ['LIGHTWEIGHT_ORDER', 'PREMIUM_ORDER'], FSH: ['FROZEN_ORDER', 'VIP_ORDER'], KUM: ['HEAVY_PACKAGE', 'REINFORCED_ORDER'], TAC: ['PREMIUM_ORDER', 'MYSTERY_ORDER'] };
  const SPILL = { DES: 'sticky', PIZ: 'hot', VEG: 'mud', FSH: 'ice', KUM: 'butter', TAC: 'salsa' }, OWN = { DES: 'CARAMEL_FLOW', PIZ: 'CHEESE_LANE', VEG: 'MUD_BEDS', FSH: 'FISH_MARKET', KUM: 'BUTTER_LANE', TAC: 'SALSA_RIVER' };
  let prevCoins = Math.max(...CHAPTERS.filter(c => c.ep === 'DON').map(c => c.legacyCoins));
  for (const ep of ['DES', 'PIZ', 'VEG', 'FSH', 'KUM', 'TAC']) {
    const chs = CHAPTERS.filter(c => c.ep === ep);
    assert.deepEqual(chs.map(c => c.type), PATTERN, ep + ' type pattern');
    assert.ok(chs.every(c => c.source === 'new_design' && c.sourceTimer === null), ep + ' labelled new design');
    for (const t of THEMES[ep]) assert.ok(chs.filter(c => c.pkg === t).length >= 2, `${ep} theme ${t}`);
    assert.ok(chs.every(c => c.pkg === 'STANDARD_ORDER' || THEMES[ep].includes(c.pkg)), ep + ' only district themes');
    assert.ok(chs[0].legacyCoins > prevCoins - 200 && chs.every((c, i) => !i || c.legacyCoins > chs[i - 1].legacyCoins), ep + " coins rise"); prevCoins = chs[11].legacyCoins;
    const D = DISTRICTS[ep]; assert.equal(D.theme.spillMode, SPILL[ep]); assert.ok(CONFIG.floorHaz[SPILL[ep]], ep + ' floor hazard config');
    assert.ok(chs.filter(c => c.type === 'HAZARD_CORRIDOR').every(c => c.layout.some(([s]) => s === OWN[ep])), ep + ' hazard chapters use the own hazard segment');
    assert.ok(Object.values(D.hazards).every(k => typeof k === 'string' && k.startsWith('haz_' + ep)));
    assert.equal(CONFIG.bossFirstClearCoins[ep], D.bossCoins);
  }
  for (const k of ['CAKE_COUNTER', 'CARAMEL_FLOW', 'DISPLAY_CASE', 'PROOF_ROOM', 'OVEN_ROW', 'CHEESE_LANE', 'DOUGH_TABLES', 'LOADING_BAY', 'GREENHOUSE', 'MUD_BEDS', 'SPRINKLERS', 'COMPOST'])
    assert.ok(SEGS[k] && SEGS[k].every(r => r.length === 15), k);
  assert.ok(CONFIG.floorHaz.sticky.speed < CONFIG.floorHaz.mud.speed && CONFIG.floorHaz.hot.dps > 0);
});

test('Phase 08: 120 chapters, 100 enemies, 10 unique bosses, final unlock + campaign complete', async () => {
  const { SEGS } = await import('../../src/data/segments.js');
  const { CONFIG } = await import('../../src/data/config.js');
  assert.equal(CHAPTERS.length, 120); assert.equal(ENEMY_ORDER.length, 100);
  const bosses = ['COF', ...NEW].map(ep => CHAPTERS.filter(c => c.ep === ep)[11].boss);
  assert.equal(new Set(bosses).size, 10); assert.ok(bosses.every(b => BOSSES[b]));
  assert.deepEqual(['FSH', 'KUM', 'TAC'].map(ep => CONFIG.bossFirstClearCoins[ep]), [1100, 1200, 1500]);
  for (const k of ['FISH_MARKET', 'DOCK_PLANKS', 'TANK_ROW', 'FRYER_DECK', 'POTATO_BUNKER', 'BUTTER_LANE', 'TRENCH', 'MESS_HALL', 'SALSA_RIVER', 'CANTINA', 'CACTUS_GARDEN', 'FOOD_TRUCKS'])
    assert.ok(SEGS[k] && SEGS[k].every(r => r.length === 15), k);
  const FORBID = ['HOT_ORDER', 'FROZEN_ORDER', 'FIZZY_ORDER', 'MYSTERY_ORDER', 'VIP_ORDER'];
  for (const ep of ['FSH', 'KUM', 'TAC']) assert.ok(!FORBID.includes(CHAPTERS.find(c => c.ep === ep && c.local === 12).pkg), ep + ' final package allowed');
  assert.ok(BOSSES.KUM_B_KumpirGeneralIronSpud.armor[2] > 1 && BOSSES.KUM_B_KumpirGeneralIronSpud.armor[0] < 1, 'Iron Spud armor breaks in phase 3');
  const all = { COF: true, BRG: true, SUS: true, DON: true, DES: true, PIZ: true, VEG: true, FSH: true, KUM: true };
  let d = Save.validate({ unlocked: 120, bossClears: Object.assign({}, all, { KUM: false }) }); assert.equal(d.unlocked, 108, 'TAC locked until Iron Spud falls'); assert.ok(epOpen(d, 'KUM') && !epOpen(d, 'TAC'));
  d = Save.validate({ unlocked: 120, bossClears: all }); assert.equal(d.unlocked, 120); assert.ok(epOpen(d, 'TAC')); assert.equal(unlockCap(d), 120);
  d = Save.validate({ unlocked: 120, bossClears: Object.assign({}, all, { TAC: true }) }); assert.equal(unlockCap(d), 120, 'campaign fully open after the final boss');
});
