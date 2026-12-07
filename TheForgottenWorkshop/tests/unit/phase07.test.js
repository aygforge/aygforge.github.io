// Phase 07 production contracts: generic multi-biome runtime, Assembly Floor content + guided generator,
// Production Queue, the Assembly Foreman (3 phases, protection), AF events / cache / Blueprint
// availability, SH -> AF transition (idempotent, full carryover), AF completion (no auto transition),
// save integrity of multi-biome runs and the Bound Card draw-pile regression.
// Fixtures write HP / materials directly ONLY to exercise a service contract; never a gameplay path.
import { describe, it, expect } from 'vitest';
import { createRun, validateRun, runTopology, validateBiomeChain } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { getCharacter, getBiome, biomeInfo, BIOME_ORDER, isPlayableBiome } from '../../src/core/contentRegistry.js';
import { startCombat, endTurn, playCard } from '../../src/combat/combatService.js';
import { resolveEffects, disruptEnemy, dealAttack } from '../../src/combat/effectResolver.js';
import { enqueue, queueView, tickQueue } from '../../src/combat/productionQueue.js';
import { getEnemyDef, ENEMY_DEFS, ENCOUNTERS } from '../../src/enemies/enemyRegistry.js';
import { disabledCount, isMoveDisabled } from '../../src/salvage/mechanismRules.js';
import { buildSmartPreview, mechConsequences } from '../../src/combat/smartPreview.js';
import { generateDungeon, guideStats, validateTopology } from '../../src/dungeon/generator.js';
import { EVENT_DEFS, EVENT_SETS, eventBindings, openEvent, chooseEvent, eventOptionPreview } from '../../src/rooms/roomService.js';
import { CACHE_TABLES, rollCacheReward, blueprintCandidates } from '../../src/combat/rewardAuthority.js';
import { BLUEPRINTS, RECIPES, PRODUCTS, blueprintsFor } from '../../src/workshop/workshopData.js';
import * as WS from '../../src/workshop/workshopService.js';
import { MATERIAL_TYPES } from '../../src/inventory/materialPool.js';
import { validateContent } from '../../src/core/contentValidator.js';
import { transitionState, advanceToBiome, gateObjectiveKey } from '../../src/progression/biomeProgression.js';
import { tb } from '../../src/localization/i18n.js';
import { BANK_IDS } from '../../src/audio/bank.js';
import { CARD_DEFS } from '../../src/cards/cardRegistry.js';

const CH = (id) => getCharacter(id);
const AF = getBiome('assembly_floor');
function fight(charId, enc, seed = 'P07') {
  const run = createRun({ seed, character: charId, now: 1 });
  const events = new EventBus();
  const ctl = new GameController({ run, events });
  startCombat(run, CH(charId), { roomId: 'r_t', encounterId: enc, entryPose: { ...run.pose } });
  return { run, c: run.combat, ch: CH(charId), ctl, events };
}
const ctxOf = (s) => ({ run: s.run, combat: s.run.combat, ev: [], character: s.ch });
const foremanOf = (s) => s.c.enemies.find((e) => e.defId === 'assembly_foreman');
const fill = (run, n = 40) => { for (const m of MATERIAL_TYPES) run.materials[m] = n; };

/** A Storage Halls run whose Keeper was just beaten through the real reward flow. */
function shComplete(charId = 'tailor', seed = 'P07T') {
  const s = fight(charId, 'sh_boss_keeper', seed);
  const boss = s.c.enemies.find((e) => e.defId === 'grand_toy_keeper');
  for (const e of s.c.enemies) if (e !== boss) { e.alive = false; e.hp = 0; }
  boss.phase = 2; boss.hp = 1; boss.block = 0;
  s.c.player.energy = 3;
  const atk = s.c.piles.hand.find((u) => CARD_DEFS.get(s.c.cards[u].defId).type === 'attack') || s.c.piles.hand[0];
  s.ctl.dispatch(CMD.PLAY_CARD, { uid: atk, target: boss.uid });
  if (s.c.status !== 'victory') { // fallback: resolve a lethal hit through the real resolver
    const ctx = ctxOf(s); dealAttack(ctx, { id: 'player', side: 'player' }, boss, 99, 'impact');
  }
  if (!s.run.pending) RA.offerCombatReward(s.run, s.ch, 'r_t'); // same authority the controller calls on victory
  expect(s.run.combat.status).toBe('victory');
  expect(s.ctl.dispatch(CMD.SKIP_REWARD).ok).toBe(true);
  return s;
}

// ------------------------------------------------------------------ content targets
describe('Phase 07 content targets', () => {
  it('validator passes; counts match the Phase 07 targets (cards / BP / recipes / products / materials unchanged)', () => {
    const r = validateContent();
    expect(r.errors).toEqual([]);
    expect(r.counts).toMatchObject({ normalEnemies: 18, normalEncounters: 36, elites: 3, bosses: 2, supports: 8, materials: 6, decorStorageHalls: 25, decorAssemblyFloor: 25 });
    expect(r.cardAccounting.unique210).toBe(210);
    expect(r.counts.workshop).toMatchObject({ blueprints: 60, recipes: 60, products: 60 });
    expect(EVENT_DEFS.size).toBe(14);
    expect(EVENT_SETS.assembly_floor.events).toHaveLength(8);
    const af = [...ENCOUNTERS.values()].filter((e) => e.biome === 'assembly_floor');
    expect(af.filter((e) => e.tier === 'early')).toHaveLength(6);
    expect(af.filter((e) => e.tier === 'mid')).toHaveLength(8);
    expect(af.filter((e) => e.tier === 'late')).toHaveLength(6);
  });
  it('biome order: SH 1/4, AF 2/4 playable; Prototype Wing / Making Room are metadata only', () => {
    expect(BIOME_ORDER).toEqual(['storage_halls', 'assembly_floor', 'prototype_wing', 'making_room']);
    expect(biomeInfo('storage_halls')).toMatchObject({ index: 1, total: 4, playable: true });
    expect(biomeInfo('assembly_floor')).toMatchObject({ index: 2, total: 4, playable: true, next: 'prototype_wing' });
    expect(isPlayableBiome('prototype_wing')).toBe(false);
    expect(isPlayableBiome('making_room')).toBe(false);
    expect(() => getBiome('prototype_wing')).toThrow();
  });
  it('every biome audio id exists in the sound bank (3 AF music tracks + ambience + steps)', () => {
    for (const id of ['storage_halls', 'assembly_floor']) {
      const a = getBiome(id).audio;
      for (const k of ['music', 'combat', 'elite', 'boss']) expect(BANK_IDS.music, `${id}.${k}`).toContain(a[k]);
      expect(BANK_IDS.ambience).toContain(a.ambience);
      for (const k of ['footsteps', 'bossEntrance']) expect(BANK_IDS.sfx, `${id}.${k}`).toContain(a[k]);
      expect(BANK_IDS.sfx).toContain(a.bossEmitter.sound);
    }
    for (const d of ENEMY_DEFS.values()) if (d.biome === 'assembly_floor' && d.sfx) expect(BANK_IDS.sfx).toContain(`atk_${d.sfx}`);
    expect(BANK_IDS.music.filter((m) => m.startsWith('mus_assembly'))).toHaveLength(3);
  });
  it('biome-scoped text: AF overrides, everything else falls back to the shared key', () => {
    expect(tb('hud.objective.find_gate', 'assembly_floor')).not.toBe(tb('hud.objective.find_gate', 'storage_halls'));
    expect(tb('ui.close', 'assembly_floor')).toBe(tb('ui.close', 'storage_halls'));
  });
});

// ------------------------------------------------------------------ AF generator (20 seeds)
describe('Assembly Floor guided generator (20 seeds)', () => {
  const SEEDS = Array.from({ length: 20 }, (_, i) => `AF-${String(i).padStart(3, '0')}`);
  const tops = SEEDS.map((seed) => ({ seed, topo: generateDungeon(seed, AF) }));
  it('every seed is valid, within the room budget, deterministic and separated from SH ids', () => {
    for (const { seed, topo } of tops) {
      expect(validateTopology(topo, AF).errors, seed).toEqual([]);
      const n = (k) => topo.rooms.filter((r) => r.kind === k).length;
      expect(n('combat'), seed).toBeGreaterThanOrEqual(7); expect(n('combat'), seed).toBeLessThanOrEqual(9);
      expect(n('elite'), seed).toBeGreaterThanOrEqual(1); expect(n('elite'), seed).toBeLessThanOrEqual(2);
      expect(n('workshop'), seed).toBe(2); expect(n('safe'), seed).toBe(2); expect(n('cache'), seed).toBe(3); expect(n('event'), seed).toBe(3); expect(n('boss'), seed).toBe(1);
      for (const r of topo.rooms) expect(r.id.startsWith('af_'), r.id).toBe(true);
      expect(JSON.stringify(generateDungeon(seed, AF))).toBe(JSON.stringify(topo));
    }
  });
  it('pacing: first Workshop early, last Workshop late (before elite/boss), objective elite on route, tiers from depth', () => {
    for (const { seed, topo } of tops) {
      const g = guideStats(topo);
      expect(g.tierOk, seed).toBe(true);
      expect(g.firstWorkshopRatio, seed).toBeLessThanOrEqual(0.45);
      expect(g.lastWorkshopRatio, seed).toBeGreaterThanOrEqual(0.55);
      expect(g.eliteOnRoute, seed).toBeGreaterThanOrEqual(1);
      expect(g.firstCombatTier, seed).toBe('early');
      const elites = topo.rooms.filter((r) => r.kind === 'elite');
      expect(elites.filter((r) => r.tier === 'objective')).toHaveLength(1);
    }
  });
  it('event rooms bind distinct AF events; SH generation and bindings are untouched by the AF stream', () => {
    for (const { seed, topo } of tops) {
      const b = Object.values(eventBindings(seed, 'assembly_floor', topo));
      expect(new Set(b).size).toBe(b.length);
      for (const id of b) expect(EVENT_DEFS.get(id).biome).toBe('assembly_floor');
    }
    const sh = createRun({ seed: 'ISO-1', now: 1 });
    const again = createRun({ seed: 'ISO-1', now: 1 });
    generateDungeon('ISO-1', AF); // consuming the AF stream does not change SH
    expect(again.topology).toEqual(sh.topology);
  });
});

// ------------------------------------------------------------------ Production Queue
describe('Production Queue (Assembly Foreman)', () => {
  it('cap 2, no duplicates, fresh jobs wait one action, removed before resolving, exactly once', () => {
    const s = fight('tailor', 'af_boss_foreman');
    const f = foremanOf(s);
    const ctx = ctxOf(s);
    expect(enqueue(ctx, f, { move: 'heavy_press', countdown: 2 })).toBeTruthy();
    expect(enqueue(ctx, f, { move: 'heavy_press', countdown: 2 })).toBeNull(); // duplicate
    expect(enqueue(ctx, f, { move: 'coordinated_strike', countdown: 1 })).toBeTruthy();
    expect(enqueue(ctx, f, { move: 'support_assembly', countdown: 2 })).toBeNull(); // full
    expect(ctx.ev.filter((e) => e.type === 'queue:duplicate' || e.type === 'queue:full')).toHaveLength(2);
    const resolved = [];
    const fake = (c2, effects, src) => resolved.push(src);
    tickQueue(ctx, f, fake); // both fresh: nothing moves
    expect(f.queue.map((q) => q.left)).toEqual([2, 1]);
    tickQueue(ctx, f, fake);
    expect(f.queue.map((q) => q.move)).toEqual(['heavy_press']);
    expect(resolved).toHaveLength(1);
    tickQueue(ctx, f, fake);
    expect(f.queue).toHaveLength(0);
    expect(resolved).toHaveLength(2);
    tickQueue(ctx, f, fake);
    expect(resolved).toHaveLength(2);
  });
  it('a queued job survives save/reload with the same countdown and resolves identically', () => {
    const s = fight('clockmaker', 'af_boss_foreman', 'PQ-SAVE');
    const f = foremanOf(s);
    enqueue(ctxOf(s), f, { move: 'heavy_press', countdown: 2 });
    delete f.queue[0].fresh;
    const copy = JSON.parse(JSON.stringify(s.run));
    expect(validateRun(copy)).toEqual([]);
    const a = endTurn(s.run, s.ch).events.filter((e) => e.type.startsWith('queue:') || e.type === 'player:damaged').map((e) => e.type);
    const b = endTurn(copy, CH('clockmaker')).events.filter((e) => e.type.startsWith('queue:') || e.type === 'player:damaged').map((e) => e.type);
    expect(a).toEqual(b);
    expect(s.run.player.hp).toBe(copy.player.hp);
  });
  it('a disrupted Pressure Chamber holds (delays) a queued Heavy Press and the Smart Preview says so', () => {
    const s = fight('tailor', 'af_boss_foreman');
    const f = foremanOf(s);
    const ctx = ctxOf(s);
    enqueue(ctx, f, { move: 'heavy_press', countdown: 1 });
    delete f.queue[0].fresh;
    const cons = mechConsequences(f, 'pressure_chamber', 'disrupted');
    expect(cons[0]).toMatchObject({ kind: 'queueDelay', move: 'heavy_press' });
    expect(cons.some((c) => c.kind === 'queueDowngrade' && c.move === 'heavy_press')).toBe(true);
    f.mechs.find((m) => m.mechId === 'pressure_chamber').state = 'disrupted';
    f.mechs.find((m) => m.mechId === 'pressure_chamber').turns = 1;
    expect(queueView(f)[0]).toMatchObject({ move: 'heavy_press', held: true, left: 1 });
    const resolved = [];
    tickQueue(ctx, f, (c2, eff, src) => resolved.push(src));
    expect(resolved).toHaveLength(0);
    expect(ctx.ev.some((e) => e.type === 'queue:held')).toBe(true);
    expect(f.queue).toHaveLength(1);
  });
  it('disabling the mechanism behind a queued job cancels it once (phase 2+), and death clears the queue', () => {
    const s = fight('tailor', 'af_boss_foreman');
    const f = foremanOf(s);
    const ctx = ctxOf(s);
    f.phase = 2;
    enqueue(ctx, f, { move: 'support_assembly', countdown: 2 });
    const mech = f.mechs.find((m) => m.mechId === 'production_conveyor');
    expect(mechConsequences(f, 'production_conveyor', 'disabled')[0]).toMatchObject({ kind: 'queueCancel', move: 'support_assembly' });
    mech.state = 'disrupted'; mech.turns = 1; // a second disruption of a disrupted mechanism disables it (phase 2+)
    const r = disruptEnemy(ctx, f, { families: [getEnemyDef('assembly_foreman').mechanisms.find((m) => m.id === 'production_conveyor').family] });
    expect(r.outcome).toBe('disabled');
    expect(isMoveDisabled(f, 'support_assembly')).toBe(true);
    expect(f.queue).toHaveLength(0);
    expect(ctx.ev.filter((e) => e.type === 'queue:cancelled')).toHaveLength(1);
    enqueue(ctx, f, { move: 'heavy_press', countdown: 2 });
    f.hp = 1; f.block = 0;
    dealAttack(ctx, { id: 'player', side: 'player' }, f, 50, 'impact');
    expect(f.alive).toBe(false);
    expect(f.queue).toHaveLength(0);
  });
});

// ------------------------------------------------------------------ Foreman phases + protection
describe('Assembly Foreman', () => {
  it('boss with 4 mechanisms, queue cap 2, phases 70/35, Blueprint alternative; HP tuned (240) above the Keeper', () => {
    const d = getEnemyDef('assembly_foreman');
    expect(d.role).toBe('boss');
    // brief: ~340, tuned to 240 from boss probes (Balance Report §3); must stay a step above the Storage Halls boss
    expect(d.baseHP).toBeGreaterThan(getEnemyDef('grand_toy_keeper').baseHP);
    expect(d.mechanisms).toHaveLength(4);
    expect(d.queue.cap).toBe(2);
    expect(d.phases.map((p) => p.when.hpPctLte)).toEqual([70, 35]);
    expect(d.mechanismRules.maxDisabled).toBe(2);
    expect(d.loot.blueprint.known.length).toBeGreaterThan(0); // alternative if already known
  });
  it('one huge hit crossing 70% and 35% enters phase 2 then 3, each onEnter exactly once', () => {
    const s = fight('carver', 'af_boss_foreman', 'PH');
    const f = foremanOf(s);
    const ctx = ctxOf(s);
    f.block = 0;
    const p0 = f.resources.pressure.value;
    dealAttack(ctx, { id: 'player', side: 'player' }, f, Math.ceil(f.maxHp * 0.7), 'impact');
    expect(f.phase).toBe(3);
    expect(ctx.ev.filter((e) => e.type === 'boss:phase').map((e) => e.phase)).toEqual([2, 3]);
    expect(f.resources.pressure.value).toBe(Math.min(f.resources.pressure.max ?? 3, p0 + 1));
  });
  it('phase 1 mechanisms can only be disrupted; from phase 2 at most 2 are disabled; there is always a legal move', () => {
    const s = fight('tailor', 'af_boss_foreman', 'PROT');
    const f = foremanOf(s);
    const ctx = ctxOf(s);
    for (let i = 0; i < 8; i++) disruptEnemy(ctx, f, {});
    expect(disabledCount(f)).toBe(0);
    f.phase = 2;
    for (let i = 0; i < 24; i++) { for (const m of f.mechs) if (m.state === 'guarded') { m.state = 'active'; m.turns = 0; } disruptEnemy(ctx, f, {}); }
    expect(disabledCount(f)).toBeLessThanOrEqual(2);
    for (let t = 0; t < 6 && s.c.status === 'active'; t++) {
      s.run.player.hp = s.run.player.maxHp;
      const r = endTurn(s.run, s.ch);
      expect(r.ok).toBe(true);
      expect(f.intent?.moveId).toBeTruthy();
      expect(isMoveDisabled(f, f.intent.moveId)).toBe(false);
    }
  });
});

// ------------------------------------------------------------------ AF events + cache + Blueprints
describe('Assembly Floor events, cache and Blueprint availability', () => {
  const setup = (seed) => {
    const run = createRun({ seed, now: 1 });
    const topo = runTopology(run);
    const room = topo.rooms.find((x) => x.kind === 'event');
    run.biome = 'assembly_floor'; // fixture: the event service only reads the binding biome
    openEvent(run, room.id, topo);
    return { run, room };
  };
  it('every option is either resolvable or disabled with a reason; costs are atomic; HP costs never kill', () => {
    for (const ev of EVENT_SETS.assembly_floor.events) {
      for (const opt of ev.options) {
        const { run, room } = setup(`AFE-${ev.id}`);
        run.roomState[room.id].eventId = ev.id;
        run.player.hp = 3;
        fill(run, 20);
        const pv = eventOptionPreview(run, room.id, opt, CH('tailor'));
        if (pv.disabled) { expect(['no_blueprint', 'no_upgradable_card']).toContain(pv.disabled.reason); continue; }
        const before = { ...run.materials };
        const res = chooseEvent(run, CH('tailor'), room.id, opt.id);
        expect(res.ok, `${ev.id}.${opt.id}`).toBe(true);
        expect(run.player.hp).toBeGreaterThanOrEqual(1);
        for (const c of pv.cost) expect(run.materials[c.material]).toBe(before[c.material] - c.qty + (pv.materials.find((m) => m.material === c.material)?.qty || 0));
        expect(chooseEvent(run, CH('tailor'), room.id, opt.id).ok).toBe(false); // exactly once
      }
    }
  });
  it('an unaffordable cost disables the option with the missing materials and changes nothing', () => {
    const { run, room } = setup('AFE-POOR');
    run.roomState[room.id].eventId = 'ev_af_parts_exchange';
    for (const m of MATERIAL_TYPES) run.materials[m] = 0;
    const opt = EVENT_DEFS.get('ev_af_parts_exchange').options[0];
    const pv = eventOptionPreview(run, room.id, opt, CH('tailor'));
    expect(pv.disabled).toMatchObject({ reason: 'need_materials' });
    expect(pv.disabled.missing[0].material).toBe('mechanism');
    const snap = JSON.stringify(run);
    expect(chooseEvent(run, CH('tailor'), room.id, opt.id)).toMatchObject({ ok: false, reason: 'need_materials' });
    expect(JSON.stringify(run)).toBe(snap);
    expect(chooseEvent(run, CH('tailor'), room.id, 'leave').ok).toBe(true); // a free option always exists
  });
  it('Blueprint options give an unknown Blueprint once, or are disabled when nothing is left; upgrades are deterministic', () => {
    const { run, room } = setup('AFE-BP');
    run.roomState[room.id].eventId = 'ev_af_blueprint_cabinet';
    const opt = EVENT_DEFS.get('ev_af_blueprint_cabinet').options[0];
    const known = run.workshop.blueprints.length;
    const res = chooseEvent(run, CH('tailor'), room.id, opt.id);
    expect(res.ok).toBe(true);
    expect(res.result.blueprints).toHaveLength(1);
    expect(run.workshop.blueprints.length).toBe(known + 1);
    const b = setup('AFE-BP2');
    for (const bp of blueprintsFor('tailor')) if (!b.run.workshop.blueprints.includes(bp.id)) b.run.workshop.blueprints.push(bp.id);
    b.run.roomState[b.room.id].eventId = 'ev_af_blueprint_cabinet';
    expect(eventOptionPreview(b.run, b.room.id, opt, CH('tailor')).disabled).toMatchObject({ reason: 'no_blueprint' });
    const u1 = setup('AFE-UP'), u2 = setup('AFE-UP');
    for (const u of [u1, u2]) { u.run.roomState[u.room.id].eventId = 'ev_af_inspection_bench'; fill(u.run, 5); }
    const up = EVENT_DEFS.get('ev_af_inspection_bench').options[0];
    const r1 = chooseEvent(u1.run, CH('tailor'), u1.room.id, up.id), r2 = chooseEvent(u2.run, CH('tailor'), u2.room.id, up.id);
    expect(r1.result.upgraded).toBeTruthy();
    expect(r1.result.upgraded).toBe(r2.result.upgraded);
    expect(u1.run.deck.filter((c) => c.upgrade > 0)).toHaveLength(1);
  });
  it('AF cache rolls only plain materials, weights total 14, Cloth favoured over Mechanism (06.1 imbalance)', () => {
    const t = CACHE_TABLES.assembly_floor;
    expect(t.entries.reduce((n, e) => n + e.weight, 0)).toBe(14);
    const w = (m) => t.entries.find((e) => e.material === m).weight;
    expect(w('cloth')).toBeGreaterThan(w('mechanism'));
    for (let i = 0; i < 30; i++) for (const l of rollCacheReward(`C${i}`, 'assembly_floor', 'af_r1')) expect(MATERIAL_TYPES).toContain(l.material);
  });
  it('Blueprint availability metadata: every Blueprint lists its biomes and sources; counts stay 60/60/60', () => {
    expect(BLUEPRINTS.size).toBe(60); expect(RECIPES.size).toBe(60); expect(PRODUCTS.size).toBe(60);
    for (const b of BLUEPRINTS.values()) {
      expect(b.availability.biomes.length, b.id).toBeGreaterThan(0);
      for (const biome of b.availability.biomes) expect(b.availability.sources[biome].length).toBeGreaterThan(0);
    }
    const run = createRun({ seed: 'BPA', now: 1 });
    run.biome = 'assembly_floor';
    for (const b of blueprintCandidates(run, 'eventFind')) expect([2, 3]).toContain(b.tier);
  });
});

// ------------------------------------------------------------------ SH -> AF transition
describe('Storage Halls -> Assembly Floor transition', () => {
  it('order: victory -> rewards -> 30% heal -> completion -> (prep) -> one transition; full carryover; idempotent', () => {
    const s = shComplete('tailor', 'TR-1');
    const run = s.run;
    expect(run.ledgers.biomes.storage_halls).toBeTruthy();
    const st = transitionState(run);
    expect(st).toMatchObject({ from: 'storage_halls', next: 'assembly_floor', available: true, nextPlayable: true });
    const before = JSON.parse(JSON.stringify({ deck: run.deck, materials: run.materials, workshop: run.workshop, player: run.player, rng: run.rngStates, rewards: run.ledgers.rewards, character: run.character, stats: run.stats.steps }));
    const entered = [];
    s.events.on('biome:entered', (e) => entered.push(e));
    const r = s.ctl.dispatch(CMD.ADVANCE_BIOME);
    expect(r.ok).toBe(true);
    expect(run.biome).toBe('assembly_floor');
    expect(entered).toHaveLength(1);
    expect(s.ctl.dispatch(CMD.ADVANCE_BIOME).ok).toBe(false); // double Continue
    expect(entered).toHaveLength(1);
    // carryover: nothing the player owns changes, nothing is granted, HP not healed again
    expect(run.deck).toEqual(before.deck);
    expect(run.materials).toEqual(before.materials);
    expect(run.workshop).toEqual(before.workshop);
    expect(run.player).toEqual(before.player);
    expect(run.rngStates).toEqual(before.rng);
    expect(run.ledgers.rewards).toEqual(before.rewards);
    expect(run.character).toBe('tailor');
    // new biome state
    const topo = runTopology(run);
    expect(topo.rooms.every((r2) => r2.id.startsWith('af_'))).toBe(true);
    expect(run.pose).toMatchObject({ x: topo.rooms.find((r2) => r2.id === topo.entrance).x });
    expect(run.resolvedRooms).toEqual([]);
    expect(run.biomeArchive.storage_halls.summary).toBeTruthy();
    expect(validateRun(run)).toEqual([]);
    expect(validateRun(JSON.parse(JSON.stringify(run)))).toEqual([]);
    expect(s.ctl.progression().biome).toBe('assembly_floor');
    expect(gateObjectiveKey('assembly_floor')).not.toBe(gateObjectiveKey('storage_halls'));
  });
  it('cannot transition before completion, during combat or a pending reward', () => {
    const run = createRun({ seed: 'TR-NO', now: 1 });
    expect(advanceToBiome(run)).toMatchObject({ ok: false, reason: 'biome_incomplete' });
    const s = shComplete('carver', 'TR-2');
    s.run.pending = { id: 'x' };
    expect(advanceToBiome(s.run).ok).toBe(false);
    s.run.pending = null;
    expect(advanceToBiome(s.run).ok).toBe(true);
  });
  it('a 06.1 save that already completed Storage Halls continues into AF without refight or regrant', () => {
    const s = shComplete('clockmaker', 'LEGACY');
    const legacy = JSON.parse(JSON.stringify(s.run));
    delete legacy.biomeArchive; delete legacy.ledgers.transitions; // 06.1 shape (schema 7, no Phase 07 fields)
    expect(validateRun(legacy)).toEqual([]);
    const ctl = new GameController({ run: legacy, events: new EventBus() });
    const hp = legacy.player.hp, mats = { ...legacy.materials }, rewards = JSON.stringify(legacy.ledgers.rewards);
    const adv = ctl.dispatch(CMD.ADVANCE_BIOME);
    expect(adv, JSON.stringify(adv)).toMatchObject({ ok: true });
    expect(legacy.player.hp).toBe(hp);
    expect(legacy.materials).toEqual(mats);
    expect(JSON.stringify(legacy.ledgers.rewards)).toBe(rewards);
    expect(legacy.ledgers.biomes.storage_halls).toBeTruthy(); // not re-completed / no refight
  });
  it('save integrity: a run cannot claim AF without completing, transitioning and archiving SH', () => {
    const s = shComplete('tailor', 'TR-INT');
    s.ctl.dispatch(CMD.ADVANCE_BIOME);
    const bad1 = JSON.parse(JSON.stringify(s.run)); delete bad1.ledgers.biomes.storage_halls;
    expect(validateBiomeChain(bad1).length).toBeGreaterThan(0);
    const bad2 = JSON.parse(JSON.stringify(s.run)); delete bad2.biomeArchive;
    expect(validateBiomeChain(bad2).length).toBeGreaterThan(0);
    const bad3 = JSON.parse(JSON.stringify(s.run)); bad3.biome = 'prototype_wing';
    expect(validateBiomeChain(bad3)).toEqual(['biome prototype_wing not playable']);
  });
});

// ------------------------------------------------------------------ AF completion
describe('Assembly Floor completion', () => {
  it('sets assembly_floor_complete once, Prototype Wing stays locked, no auto transition, not a final victory, resumable', () => {
    const s = shComplete('carver', 'AFC');
    s.ctl.dispatch(CMD.ADVANCE_BIOME);
    const run = s.run;
    startCombat(run, s.ch, { roomId: 'af_r_t', encounterId: 'af_boss_foreman', entryPose: { ...run.pose } });
    const f = run.combat.enemies.find((e) => e.defId === 'assembly_foreman');
    for (const e of run.combat.enemies) if (e !== f) { e.alive = false; e.hp = 0; }
    run.player.hp = Math.floor(run.player.maxHp / 2);
    const missing = run.player.maxHp - run.player.hp;
    const ctx = { run, combat: run.combat, ev: [], character: s.ch };
    f.block = 0;
    dealAttack(ctx, { id: 'player', side: 'player' }, f, f.hp + 50, 'impact');
    expect(run.combat.status).toBe('victory');
    // the victory reward is offered by the same authority the controller uses
    const { offerCombatReward } = awaitImport();
    offerCombatReward(run, s.ch, 'af_r_t');
    expect(run.pending.heal.amount).toBe(Math.max(1, Math.floor(missing * 0.3)));
    const done = [];
    s.events.on('biome:completed', (e) => done.push(e));
    expect(s.ctl.dispatch(CMD.SKIP_REWARD).ok).toBe(true);
    expect(done).toHaveLength(1);
    expect(run.ledgers.biomes.assembly_floor.flag).toBe('assembly_floor_complete');
    expect(run.biome).toBe('assembly_floor');
    expect(run.status).toBe('active');
    expect(transitionState(run)).toMatchObject({ next: 'prototype_wing', available: false, lockedReason: 'next_locked' });
    expect(s.ctl.dispatch(CMD.ADVANCE_BIOME).ok).toBe(false);
    expect(validateRun(JSON.parse(JSON.stringify(run)))).toEqual([]);
  });
});

// ------------------------------------------------------------------ Bound Card regression (06.1 QA text corrected)
describe('Bound Cards (regression)', () => {
  it('an equipped product\'s Bound Card is in the deck and enters the combat draw pile like any card', () => {
    for (const ch of ['tailor', 'clockmaker', 'carver']) {
      const run = createRun({ seed: `BOUND-${ch}`, character: ch, now: 1 });
      fill(run, 200);
      const ws = runTopology(run).rooms.find((r) => r.kind === 'workshop');
      run.pose = { x: ws.x, y: ws.y, facing: 0 };
      for (const b of blueprintsFor(ch)) if (!run.workshop.blueprints.includes(b.id)) run.workshop.blueprints.push(b.id);
      const p = [...PRODUCTS.values()].find((x) => x.kind === 'equipment' && x.boundCard && (!x.character || x.character === ch));
      const rc = [...RECIPES.values()].find((r) => r.product === p.id);
      const cr = WS.craft(run, rc.id, { replace: true });
      expect(cr.ok, JSON.stringify(cr)).toBe(true);
      const bound = run.deck.find((c) => c.bound);
      expect(bound, `${ch} ${p.id} ${JSON.stringify(run.workshop.equipment)}`).toBeTruthy();
      startCombat(run, CH(ch), { roomId: 'r_t', encounterId: 'sh_e01', entryPose: { ...run.pose } });
      const c = run.combat;
      expect(c.cards[bound.uid]).toBeTruthy(); // combat instances keep the deck uid
      const uid = bound.uid;
      expect([...c.piles.draw, ...c.piles.hand]).toContain(uid);
    }
  });
});

// lazy import helper (keeps the import list above readable)
import * as RA from '../../src/combat/rewardAuthority.js';
function awaitImport() { return RA; }

// ------------------------------------------------------------------ presenter -> stage wiring (found by the Phase 07 browser suite)
import fs from 'node:fs';
describe('Phase 07 · presenter stage adapter', () => {
  it('every stage method the combat presenter calls is wired in the App adapter (no silent ?. no-ops)', () => {
    const pres = fs.readFileSync(new URL('../../src/ui/combatPresenter.js', import.meta.url), 'utf8');
    const app = fs.readFileSync(new URL('../../src/core/app.js', import.meta.url), 'utf8');
    const called = new Set([...pres.matchAll(/this\.stage\.([a-zA-Z]+)\??\.?\(/g)].map((m) => m[1]));
    const adapter = app.match(/stage: \{([^\n]*)\},\n\s*audio: this\.audio/);
    expect(adapter).not.toBeNull();
    const wired = new Set([...adapter[1].matchAll(/([a-zA-Z]+): \(/g)].map((m) => m[1]));
    expect([...called].filter((k) => !wired.has(k))).toEqual([]);
    expect(called.has('setPartDisrupted') && called.has('windup')).toBe(true);
  });
});
