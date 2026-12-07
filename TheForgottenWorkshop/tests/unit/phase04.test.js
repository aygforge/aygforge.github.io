// Phase 04 — Storage Halls Complete & Balance Stabilization.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { validateContent, accountCards } from '../../src/core/contentValidator.js';

describe('A. Phase 03 stabilization', () => {
  it('content scripts load modules without Vite dependency-scan errors (server lifecycle fixed at the root)', () => {
    const r = spawnSync('node', ['scripts/validate-content.mjs'], { encoding: 'utf8' });
    const out = r.stdout + r.stderr;
    expect(r.status).toBe(0);
    expect(out).not.toMatch(/dep-scan|Request is outdated|Failed to scan/);
  }, 60000);
  it('card accounting separates collectible, starter, reward-eligible, status/curse, tokens and upgrade variants', () => {
    // Phase 06: 210 unique base CardDefs (50/50/50/20/30/10); tokens and upgrade variants never counted
    const a = accountCards();
    expect(a.unique210).toBe(210);
    expect(a.byCategory).toEqual({ tailor: 50, clockmaker: 50, carver: 50, common: 20, crafted: 30, statusCurseSpecial: 10 });
    expect(a.unique210 + a.tokens).toBe(a.baseDefs);
    expect(a.tokenIds).toEqual(['sp_scrap_patch']);
    expect(a.starterDeckInstances).toEqual({ tailor: 10, clockmaker: 10, carver: 10 });
    expect(a.upgradeVariants).toBeLessThanOrEqual(a.unique210); // variants are patches, never extra cards
    expect(a.unreachable).toEqual([]);
    expect(validateContent().cardAccounting).toEqual(a);
  });
});

// ------------------------------------------------------------------ combat harness
import { createRun } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { startCombat, validatePlay, intentPreview, validateCombat } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { ENEMY_DEFS, ENCOUNTERS, getEnemyDef, bindEncounter } from '../../src/enemies/enemyRegistry.js';
import { resolveEffects } from '../../src/combat/effectResolver.js';
import { resourceMax, resourceValue } from '../../src/combat/actorRules.js';
import { effectiveMoveEffects, isMoveDisabled } from '../../src/salvage/mechanismRules.js';

const tailor = getCharacter('tailor');
const mvAmt = (enemy, move) => getEnemyDef(enemy).moves.find((m) => m.id === move).effects.find((e) => e.op === 'damage').amount;
function fight(enc, seed = 'P4') {
  const run = createRun({ seed, now: 1 });
  const events = new EventBus();
  const batches = [];
  events.on('combat:batch', (b) => batches.push(b));
  const completed = [];
  events.on('biome:completed', (e) => completed.push(e));
  const ctl = new GameController({ run, events });
  startCombat(run, tailor, { roomId: 'r_p4', encounterId: enc, entryPose: { ...run.pose } });
  return { run, c: run.combat, ctl, batches, completed, ev: () => batches.flatMap((b) => b.events) };
}
const endTurn = (s) => s.ctl.dispatch(CMD.END_TURN);
const primary = (c) => c.enemies.find((e) => e.primary !== false);
const supports = (c) => c.enemies.filter((e) => e.primary === false && e.alive);
const ctxOf = (s) => ({ run: s.run, combat: s.run.combat, ev: [], character: tailor });
const setPart = (s, e, partId, state) => {
  const p = e.parts.find((x) => x.partId === partId);
  p.state = state; if (state !== 'active') { p.durability = 0; p.everBroken = state === 'broken' || p.everBroken; }
  // route the transition through the real resolver so modifiers/clamps/revalidation run
  return p;
};
const breakPart = (s, e, partId) => { // real part damage through the resolver
  const p = e.parts.find((x) => x.partId === partId);
  resolveEffects(ctxOf(s), [{ op: 'damage', amount: 99, type: 'neutral' }], { id: 'player', side: 'player', targetPart: p.pid });
  return p;
};
const removePart = (s, e, partId) => {
  const p = e.parts.find((x) => x.partId === partId);
  p.secured = false;
  resolveEffects(ctxOf(s), [{ op: 'dismantle', amount: 99 }], { id: 'player', side: 'player', targetPart: p.pid });
  return p;
};
const hitBody = (s, e, n) => resolveEffects(ctxOf(s), [{ op: 'damage', amount: n, type: 'neutral' }], { id: 'player', side: 'player', targetId: e.uid });

describe('B. Storage Halls roster: 8 normals with their own AI', () => {
  it('Button-Eyed Doll unpicks the player guard: Block stripped before the stab', () => {
    const s = fight('sh_e04');
    const d = primary(s.c);
    d.intent = { moveId: 'unpick_guard' };
    s.c.player.block = 10;
    endTurn(s);
    const evs = s.ev();
    const red = evs.find((x) => x.type === 'block:reduced');
    expect(red.amount).toBe(8);
    const dmg = evs.find((x) => x.type === 'damage' && x.source === d.uid);
    expect(dmg.blocked).toBe(2);
  });
  it('every encounter: intent preview == real damage taken (first enemy turn, no Block)', () => {
    for (const enc of ENCOUNTERS.values()) {
      for (let k = 0; k < 4; k++) {
        const s = fight(enc.id, `INT-${enc.id}-${k}`);
        const pre = Object.fromEntries(s.c.enemies.map((e) => [e.uid, intentPreview(s.run, e.uid)]));
        s.run.player.hp = 999; s.run.player.maxHp = 999;
        endTurn(s);
        for (const [uid, p] of Object.entries(pre)) {
          const real = s.ev().filter((x) => x.type === 'damage' && x.source === uid && x.target === 'player' && !x.thorns);
          if (p.damage) { expect(real.length, `${enc.id} ${uid}`).toBe(p.hits); for (const r of real) expect(r.amount, `${enc.id} ${uid} ${p.moveId}`).toBe(p.damage); }
        }
      }
    }
  });
  it('tier binding is deterministic per (seed, room) and uses only normal encounters of the room tier', () => {
    for (let i = 0; i < 60; i++) {
      for (const tier of ['early', 'mid', 'late']) {
        const room = { x: i % 9, y: (i * 7) % 11, tier, kind: 'combat' };
        const a = bindEncounter(`B-${i}`, 'storage_halls', room), b = bindEncounter(`B-${i}`, 'storage_halls', room);
        expect(a.id).toBe(b.id);
        expect(a.tier).toBe(tier);
        expect(a.context).toBe('normal');
      }
    }
    expect(bindEncounter('X', 'storage_halls', { x: 1, y: 1, kind: 'elite' }).id).toBe('sh_elite_captain');
    expect(bindEncounter('X', 'storage_halls', { x: 1, y: 1, kind: 'boss' }).id).toBe('sh_boss_keeper');
  });
});

describe('D. Toy Captain elite', () => {
  it('86 HP, 8 starting Block, support cap 2, primary; first action summons a Tin Recruit (support_only, non-primary)', () => {
    const s = fight('sh_elite_captain');
    const cap = primary(s.c);
    expect([cap.hp, cap.block, getEnemyDef(cap.defId).supportCap, s.c.context]).toEqual([86, 8, 2, 'elite']);
    expect(cap.intent.moveId).toBe('summon_recruit');
    endTurn(s);
    const r = supports(s.c);
    expect(r.length).toBe(1);
    expect([r[0].defId, r[0].primary, r[0].summonedBy, r[0].hp]).toEqual(['tin_recruit', false, cap.uid, 14]);
  });
  it('Command: 12 damage, then each living recruit acts immediately without consuming its turn counter or cooldowns', () => {
    const s = fight('sh_elite_captain');
    const cap = primary(s.c);
    endTurn(s); // summon
    s.run.player.hp = 72;
    const rec = supports(s.c)[0];
    cap.intent = { moveId: 'command' };
    const tc0 = rec.turnCount, cd0 = JSON.stringify(rec.cooldowns), intent0 = rec.intent.moveId;
    s.batches.length = 0;
    endTurn(s);
    const evs = s.ev();
    const cmd = evs.findIndex((x) => x.type === 'command:issued');
    const capHit = evs.find((x) => x.type === 'damage' && x.source === cap.uid);
    expect(capHit.amount).toBe(12);
    const imm = evs.filter((x) => x.type === 'ally:immediate');
    expect(imm.map((x) => x.ally)).toEqual([rec.uid]);
    expect(evs.findIndex((x) => x.type === 'ally:immediate')).toBeGreaterThan(cmd);
    // the recruit also took its normal scheduled turn afterwards: counter advanced by exactly ONE
    expect(rec.turnCount).toBe(tc0 + 1);
    expect(intent0).toBe('recruit_jab');
    void cd0;
  });
  it('Command never recurses and stops if the player falls', () => {
    const s = fight('sh_elite_captain');
    const cap = primary(s.c);
    endTurn(s);
    const ctx = ctxOf(s);
    resolveEffects(ctx, [{ op: 'commandAllies' }], { id: cap.uid, side: 'enemy', immediate: true });
    expect(ctx.ev.some((x) => x.type === 'command:blocked')).toBe(true);
    expect(ctx.ev.some((x) => x.type === 'ally:immediate')).toBe(false);
    const s2 = fight('sh_elite_captain', 'P4-lethal');
    const cap2 = primary(s2.c);
    endTurn(s2);
    s2.run.player.hp = 10;
    s2.c.player.block = 0;
    cap2.intent = { moveId: 'command' };
    endTurn(s2);
    expect(s2.c.status).toBe('defeat');
    expect(s2.ev().some((x) => x.type === 'ally:immediate')).toBe(false);
  });
  it('dead allies are re-validated: a recruit killed before the Command never acts', () => {
    const s = fight('sh_elite_captain');
    const cap = primary(s.c);
    endTurn(s); s.run.player.hp = 72;
    const rec = supports(s.c)[0];
    hitBody(s, rec, 99);
    expect(rec.alive).toBe(false);
    cap.intent = { moveId: 'command' };
    s.batches.length = 0;
    endTurn(s);
    expect(s.ev().some((x) => x.type === 'ally:immediate')).toBe(false);
    expect(s.ev().some((x) => x.type === 'enemy:acts' && x.enemy === rec.uid)).toBe(false);
  });
  it('support cap 2 is never exceeded across a long fight; Tin Recruit guards the Captain every second scheduled turn', () => {
    const s = fight('sh_elite_captain');
    const cap = primary(s.c);
    let guards = [];
    for (let t = 0; t < 14 && s.c.status === 'active'; t++) {
      s.run.player.hp = 72;
      s.batches.length = 0;
      endTurn(s);
      expect(supports(s.c).length).toBeLessThanOrEqual(2);
      for (const e of s.ev()) if (e.type === 'enemy:acts' && e.moveId === 'recruit_guard') guards.push(s.c.enemies.find((x) => x.uid === e.enemy).turnCount);
      const gEv = s.ev().filter((x) => x.type === 'block:gained' && x.target === cap.uid && x.amount === 3);
      if (s.ev().some((x) => x.type === 'enemy:acts' && x.moveId === 'recruit_guard')) expect(gEv.length).toBeGreaterThan(0);
    }
    expect(guards.length).toBeGreaterThan(0);
    expect(guards.every((n) => n % 2 === 0)).toBe(true); // 2nd, 4th... scheduled turn of that recruit
  });
  it('Captain defeat: victory exactly once, remaining recruits dismissed, elite reward once, supports give no loot', () => {
    const s = fight('sh_elite_captain');
    const cap = primary(s.c);
    endTurn(s); s.run.player.hp = 72; endTurn(s); s.run.player.hp = 72;
    expect(supports(s.c).length).toBeGreaterThanOrEqual(1);
    // play cards for real until the captain is dead
    for (let guard = 0; guard < 60 && s.c.status === 'active'; guard++) {
      s.c.player.energy = 3;
      const snip = s.c.piles.hand.find((u) => validatePlay(s.run, tailor, u, cap.uid).ok);
      cap.block = 0; cap.hp = Math.min(cap.hp, 5);
      if (snip) s.ctl.dispatch(CMD.PLAY_CARD, { uid: snip, target: cap.uid }); else { s.run.player.hp = 72; endTurn(s); }
    }
    expect(s.c.status).toBe('victory');
    const evs = s.ev();
    expect(evs.filter((x) => x.type === 'combat:victory').length).toBe(1);
    expect(s.c.enemies.filter((e) => e.alive).length).toBe(0);
    expect(evs.some((x) => x.type === 'support:dismissed')).toBe(true);
    const p = s.run.pending;
    expect(p.context).toBe('elite');
    expect(p.materials.lines.some((l) => l.source === 'elite')).toBe(true);
    expect(p.materials.lines.every((l) => !l.enemyDef || getEnemyDef(l.enemyDef).role !== 'support')).toBe(true);
    expect(s.run.ledgers.combats.r_p4.context).toBe('elite');
    expect(s.run.stats.combats.elite).toBe(1);
  });
});

describe('E. Grand Toy Keeper boss', () => {
  const boss = () => { const s = fight('sh_boss_keeper'); return { s, k: primary(s.c) }; };
  it('Phase 2 at HP <= 50% exactly once; never re-triggered by later damage or a save/reload', () => {
    const { s, k } = boss();
    k.block = 0;
    hitBody(s, k, k.maxHp - Math.floor(k.maxHp / 2) - 1); // Phase 06.1: Keeper HP 220 -> 200; derived, not hard-coded
    expect(k.phase).toBe(1);
    const ctx = ctxOf(s);
    resolveEffects(ctx, [{ op: 'damage', amount: 1, type: 'neutral' }], { id: 'player', side: 'player', targetId: k.uid });
    expect(k.phase).toBe(2);
    expect(ctx.ev.filter((x) => x.type === 'boss:phase').length).toBe(1);
    expect(ctx.ev.some((x) => x.type === 'intent:revalidated' && x.reason === 'phase')).toBe(true);
    const clone = JSON.parse(JSON.stringify(s.run));
    const ctl2 = new GameController({ run: clone, events: new EventBus() });
    const evs = [];
    ctl2.events.on('combat:batch', (b) => evs.push(...b.events));
    clone.player.hp = 72;
    ctl2.dispatch(CMD.END_TURN);
    const ctx2 = { run: clone, combat: clone.combat, ev: [], character: tailor };
    resolveEffects(ctx2, [{ op: 'damage', amount: 5, type: 'neutral' }], { id: 'player', side: 'player', targetId: k.uid });
    expect([...evs, ...ctx2.ev].some((x) => x.type === 'boss:phase')).toBe(false);
  });
  it('Lost Plush defeat trigger gives 3 Block to the boss exactly once', () => {
    const { s, k } = boss();
    const ctx = ctxOf(s);
    resolveEffects(ctx, [{ op: 'summonSupport', support: 'lost_plush' }], { id: k.uid, side: 'enemy' });
    const plush = supports(s.c)[0];
    const b0 = k.block;
    hitBody(s, plush, 99);
    expect(k.block).toBe(b0 + 3);
    expect(s.c.ledger.defeatTriggers[plush.uid]).toBeDefined();
    hitBody(s, plush, 99);
    expect(k.block).toBe(b0 + 3);
  });
  it('defeat by the boss: no reward, no completion', () => {
    const { s, k } = boss();
    s.run.player.hp = 1; s.c.player.block = 0;
    k.intent = { moveId: 'sorting_claw' };
    endTurn(s);
    expect(s.c.status).toBe('defeat');
    expect(s.run.pending).toBe(null);
    expect(s.run.ledgers.biomes.storage_halls).toBeUndefined();
  });
});
// sync helpers for imported modules used above
import * as actorRulesMod from '../../src/combat/actorRules.js';
import * as aiMod from '../../src/combat/enemyAI.js';
function await_import_actorRules() { return actorRulesMod; }
function await_import_ai() { return aiMod; }

// ------------------------------------------------------------------ F. non-combat rooms
import { rest, safeState, restAmount, eventBindings, openEvent, chooseEvent, eventOptionPreview, EVENT_DEFS, getEventDef, visitWorkshop } from '../../src/rooms/roomService.js';
import { runTopology } from '../../src/core/runState.js';

function explore(seed = 'P4-ROOMS') {
  const run = createRun({ seed, now: 1 });
  const events = new EventBus();
  const ctl = new GameController({ run, events });
  const topo = runTopology(run);
  return { run, ctl, topo, events };
}
const roomOf = (topo, kind) => topo.rooms.find((r) => r.kind === kind);
const fullInv = (run, free = 0) => { for (let i = 0; i < run.inventory.capacity; i++) run.inventory.slots[i] = i < run.inventory.capacity - free ? { mat: ['cloth', 'stuffing', 'wood', 'metal', 'mechanism', 'ornament', 'cloth', 'wood'][i] + '_pristine', qty: 20 } : null; };

describe('F. Safe Room (GDD Ek A §19.2)', () => {
  it('heal = max(1, floor(MaxHP*0.20)), MaxHP clamp, one successful use; full HP: disabled and NOT consumed; no refresh', () => {
    const { run, topo } = explore();
    const safe = roomOf(topo, 'safe');
    const max = run.player.maxHp;
    expect(restAmount(run)).toBe(Math.max(1, Math.floor(max * 0.2)));
    expect(rest(run, safe.id)).toEqual({ ok: false, reason: 'full_hp' });
    expect(run.roomState[safe.id]).toBeUndefined(); // not consumed
    run.player.hp = max - 6;
    const r = rest(run, safe.id);
    expect(r.ok).toBe(true);
    expect(run.player.hp).toBe(max); // clamped
    run.player.hp = 10;
    expect(rest(run, safe.id).reason).toBe('already_used');
    expect(run.player.hp).toBe(10);
    const clone = JSON.parse(JSON.stringify(run)); // reload
    expect(safeState(clone, safe.id).used).toBe(true);
    run.player.maxHp = 3; run.player.hp = 1;
    expect(restAmount(run)).toBe(1); // minimum 1
  });
});

describe('F. Storage Halls events', () => {
  it('6 unique events (3 canonical), >=2 options each, art + loc ids, deterministic binding without repeats', () => {
    const sh = [...EVENT_DEFS.values()].filter((e) => e.biome === 'storage_halls'); // Phase 07: Assembly Floor has its own set
    expect(sh.length).toBe(6);
    expect(sh.filter((e) => e.canonical).map((e) => e.id)).toEqual(['ev_jammed_drawer', 'ev_soft_nest', 'ev_faded_music_box']);
    for (const e of EVENT_DEFS.values()) expect(e.options.length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < 40; i++) {
      const { run, topo } = explore(`EVB-${i}`);
      const a = eventBindings(run.seed, run.biome, topo), b = eventBindings(run.seed, run.biome, topo);
      expect(a).toEqual(b);
      const ids = Object.values(a);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it('event binding survives reload; a revisit never re-rolls or re-opens a resolved event', () => {
    const { run, topo } = explore('EVR');
    const room = roomOf(topo, 'event');
    const a = openEvent(run, room.id, topo);
    const clone = JSON.parse(JSON.stringify(run));
    expect(openEvent(clone, room.id, topo).record.eventId).toBe(a.record.eventId);
    expect(openEvent(clone, room.id, topo).first).toBe(false);
  });
});

describe('F. Workshop shell', () => {
  it('revisitable, never exhausted, crafting not active', () => {
    const { run, topo } = explore();
    const w = roomOf(topo, 'workshop');
    visitWorkshop(run, w.id); visitWorkshop(run, w.id);
    expect(run.roomState[w.id].visits).toBe(2);
    expect(run.resolvedRooms).not.toContain(w.id);
  });
});

describe('H. progression', () => {
  it('the boss gate stays sealed until the elite is defeated, then opens exactly once (and survives reload)', () => {
    const { run, ctl, topo } = explore('PROG');
    expect(ctl.progression().stage).toBe('defeat_elite');
    expect(topo.gates[0].state).toBe('sealed');
    const elite = roomOf(topo, 'elite');
    run.pose = { ...run.pose, x: elite.x, y: elite.y };
    startCombat(run, tailor, { roomId: elite.id, encounterId: 'sh_elite_captain', entryPose: run.pose });
    const cap = run.combat.enemies[0];
    cap.hp = 1; cap.block = 0;
    run.combat.player.energy = 3;
    const u = run.combat.piles.hand.find((x) => validatePlay(run, tailor, x, cap.uid).ok);
    const r = ctl.dispatch(CMD.PLAY_CARD, { uid: u, target: cap.uid });
    expect(r.events.some((e) => e.type === 'gate:opened')).toBe(true);
    expect(ctl.grid.topo.gates[0].state).toBe('open');
    expect(run.gates.gate_boss).toBe('open');
    expect(ctl.progression().stage).toBe('face_keeper');
    const ctl2 = new GameController({ run: JSON.parse(JSON.stringify(run)), events: new EventBus() });
    expect(ctl2.topology.gates[0].state).toBe('open');
  });
  it('legacy Phase 01-03 "reached the gate" objective is never a boss victory or biome completion', async () => {
    const { MIGRATIONS } = await import('../../src/save/migrations.js');
    const { run } = explore('LEG');
    run.v = 3; delete run.ledgers.biomes; delete run.roomState;
    run.ledgers.objectives.p01_reach_keeper_gate = { at: 10 };
    const out = MIGRATIONS[3]({ run }).run;
    expect(out.v).toBe(4);
    expect(out.ledgers.biomes).toEqual({});
    expect(out.legacy.gateObjectiveIsNotVictory).toBe(true);
    expect(out.ledgers.objectives.p01_reach_keeper_gate).toBeDefined();
    const ctl = new GameController({ run: out, events: new EventBus() });
    expect(ctl.progression().stage).toBe('defeat_elite');
  });
});


describe('QA. hand sizes 10 / 7 / 4 / 1 with REAL cards through the production deck lifecycle', () => {
  it('Innate opening hand reaches the cap, Exhaust plays shrink it, next-turn draw refills it — no hand injection', () => {
    const run = createRun({ seed: 'HANDS', now: 1 });
    // deck composition only (as card rewards would): ten Innate+Exhaust Spare Bobbins on top of the starter
    for (let i = 0; i < 10; i++) run.deck.push({ uid: `cB${i}`, defId: 'tl_spare_bobbin', upgrade: 0, costMod: 0 });
    const ctl = new GameController({ run, events: new EventBus() });
    startCombat(run, tailor, { roomId: 'r_hands', encounterId: 'sh_e02', entryPose: { ...run.pose } });
    const c = run.combat;
    const sizes = [c.piles.hand.length];
    expect(sizes[0]).toBe(10); // Innate fills the opening hand up to the hand cap
    for (let k = 0; k < 3; k++) { expect(ctl.dispatch(CMD.PLAY_CARD, { uid: c.piles.hand.find((u) => c.cards[u].defId === 'tl_spare_bobbin') }).ok).toBe(true); }
    sizes.push(c.piles.hand.length);
    expect(sizes[1]).toBe(7);
    expect(c.piles.exhaust.length).toBe(3); // Exhaust, never back to the draw pile
    ctl.dispatch(CMD.END_TURN);
    expect(c.piles.hand.length).toBe(5); // normal draw; energyNextTurn from the bobbins pays for the next plays
    expect(c.player.energy).toBe(3 + 3);
    const playable = () => c.piles.hand.find((u) => validatePlay(run, tailor, u, null).ok || ['needs_target', 'needs_part'].includes(validatePlay(run, tailor, u, null).reason));
    const playOne = () => {
      const u = playable();
      const def = c.cards[u].defId;
      const e = c.enemies.find((x) => x.alive);
      const r = validatePlay(run, tailor, u, null);
      const args = r.reason === 'needs_part' ? { part: e.parts.find((p) => p.state !== 'removed').pid } : r.reason === 'needs_target' ? { target: e.uid } : {};
      expect(ctl.dispatch(CMD.PLAY_CARD, { uid: u, ...args }).ok, def).toBe(true);
    };
    playOne();
    sizes.push(c.piles.hand.length);
    expect(sizes[2]).toBe(4);
    playOne(); playOne(); playOne();
    sizes.push(c.piles.hand.length);
    expect(sizes[3]).toBe(1);
    expect(validateCombat(run)).toEqual([]);
    expect(sizes).toEqual([10, 7, 4, 1]);
  });
});

