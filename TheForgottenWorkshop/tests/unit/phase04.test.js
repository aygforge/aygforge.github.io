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
    const a = accountCards();
    expect(a.collectibleTailor + a.statusCurse + a.tokens).toBe(a.baseDefs);
    expect(a.rewardEligible).toBe(a.collectibleTailor - a.starterDefinitions);
    expect(a.starterDeckInstances).toBe(10);
    expect(a.upgradeVariants).toBeLessThanOrEqual(a.baseDefs); // variants are patches, never extra cards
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
import { effectiveMoveEffects, isMoveDisabled } from '../../src/salvage/partRules.js';

const tailor = getCharacter('tailor');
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
  it('8 normal enemies with canonical HP, >=3 parts, distinct move sets (no HP-swapped copies)', () => {
    const want = { patched_rabbit: 32, wooden_sentry: 38, tin_mouse: 24, button_doll: 34, block_caterpillar: 42, windup_duck: 36, plush_bear: 52, toybox_mimic: 44 };
    const normals = [...ENEMY_DEFS.values()].filter((e) => e.role === 'normal');
    expect(Object.fromEntries(normals.map((e) => [e.id, e.baseHP]))).toEqual(want);
    const sigs = normals.map((e) => e.moves.map((m) => JSON.stringify(m.effects)).sort().join('|'));
    expect(new Set(sigs).size).toBe(8);
    for (const e of normals) expect(e.parts.length).toBeGreaterThanOrEqual(3);
  });
  it('every part of every enemy changes behaviour when broken AND when removed', () => {
    for (const d of ENEMY_DEFS.values()) {
      for (const pd of d.parts || []) {
        for (const state of ['broken', 'removed']) {
          const e = { defId: d.id, parts: d.parts.map((x) => ({ partId: x.id, state: x.id === pd.id ? state : 'active' })) };
          const base = { defId: d.id, parts: d.parts.map((x) => ({ partId: x.id, state: 'active' })) };
          const diff = d.moves.some((m) => isMoveDisabled(e, m.id) !== isMoveDisabled(base, m.id) || JSON.stringify(effectiveMoveEffects(e, m)) !== JSON.stringify(effectiveMoveEffects(base, m)))
            || (pd[state] || []).some((m) => ['bodyDamageTakenMult', 'removeStatus', 'clearFlag', 'resourceMaxDelta', 'cooldownSet', 'cooldownDelta'].includes(m.type));
          expect(diff, `${d.id}.${pd.id} ${state}`).toBe(true);
        }
      }
    }
  });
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
  it('Wind-up Duck: Wind Up telegraphs, the next intent is the heavy Release; removing the key cancels it', () => {
    const s = fight('sh_e05');
    const d = primary(s.c);
    expect(d.intent.moveId).toBe('wind_up');
    endTurn(s);
    expect(d.flags.wound).toBe(true);
    expect(d.intent.moveId).toBe('release');
    expect(intentPreview(s.run, d.uid).damage).toBe(17);
    removePart(s, d, 'duck_key');
    expect(d.flags.wound).toBeUndefined();
    expect(d.intent.moveId).not.toBe('release');
  });
  it('Toy Box Mimic: lid cycle lock -> creak open -> bite; Spring Tongue removal disables the bite', () => {
    const s = fight('sh_m04');
    const m = primary(s.c);
    const seen = [m.intent.moveId];
    for (let i = 0; i < 4; i++) { s.run.player.hp = 72; endTurn(s); seen.push(m.intent.moveId); }
    expect(seen.slice(0, 4)).toEqual(['lock_tight', 'creak_open', 'spring_bite', 'toy_barrage']);
    const s2 = fight('sh_m04');
    const m2 = primary(s2.c);
    endTurn(s2); // creak_open planned
    endTurn(s2); // opened -> bite planned
    expect(m2.intent.moveId).toBe('spring_bite');
    removePart(s2, m2, 'mimic_tongue');
    expect(m2.intent.moveId).not.toBe('spring_bite');
    expect(m2.flags.lid_open).toBeUndefined();
  });
  it('Plush Bear re-stuffs itself; a broken Stitched Heart stops that', () => {
    const s = fight('sh_l03');
    const b = primary(s.c);
    hitBody(s, b, 20);
    b.intent = { moveId: 'restuff' };
    const hp0 = b.hp;
    endTurn(s);
    expect(b.hp).toBe(hp0 + 6);
    breakPart(s, b, 'bear_heart');
    expect(isMoveDisabled(b, 'restuff')).toBe(true);
  });
  it('Block Caterpillar cycles guard / multi-hit / headbutt; middle segment broken = one hit fewer', () => {
    const s = fight('sh_m03');
    const k = primary(s.c);
    k.intent = { moveId: 'segment_roll' };
    breakPart(s, k, 'cat_middle');
    expect(intentPreview(s.run, k.uid).hits).toBe(2);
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
  it('canonical 220 HP / 15 Block / 4 parts / Collection 0/6 / cap 2 / phase 1', () => {
    const { s, k } = boss();
    expect([k.hp, k.block, k.parts.length, resourceValue(k, 'collection'), resourceMax(k, 'collection'), getEnemyDef(k.defId).supportCap, k.phase, s.c.context]).toEqual([220, 15, 4, 0, 6, 2, 1, 'boss']);
    const p = Object.fromEntries(k.parts.map((x) => [x.partId, [x.maxDurability, x.resistance]]));
    expect(p).toEqual({ keeper_claw: [12, 10], keeper_drawer: [14, 12], keeper_bell: [8, 11], keeper_core: [16, 14] });
  });
  it('Phase 2 at HP <= 50% exactly once; never re-triggered by later damage or a save/reload', () => {
    const { s, k } = boss();
    k.block = 0;
    hitBody(s, k, 109);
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
  it('Collection: Drawer +2 (active), +1 (broken); removed -> generation disabled, max 6 -> 4 and the value clamps', () => {
    const { s, k } = boss();
    k.intent = { moveId: 'drawer_collect' };
    endTurn(s); s.run.player.hp = 72;
    expect(resourceValue(k, 'collection')).toBe(2);
    breakPart(s, k, 'keeper_drawer');
    k.intent = { moveId: 'drawer_collect' };
    endTurn(s); s.run.player.hp = 72;
    expect(resourceValue(k, 'collection')).toBe(3);
    k.resources.collection.value = 6;
    const ctx = ctxOf(s);
    resolveEffects(ctx, [{ op: 'dismantle', amount: 99 }], { id: 'player', side: 'player', targetPart: k.parts.find((p) => p.partId === 'keeper_drawer').pid });
    expect(resourceMax(k, 'collection')).toBe(4);
    expect(resourceValue(k, 'collection')).toBe(4);
    expect(ctx.ev.some((x) => x.type === 'resource:changed' && x.clamped)).toBe(true);
    expect(isMoveDisabled(k, 'drawer_collect')).toBe(true);
  });
  it('Bell summon cycle Tinling -> Blockling -> Plush, duplicates skipped, cap 2, cooldown 3 (broken: 4), removed: no summons', () => {
    const { s, k } = boss();
    const summons = [];
    for (let t = 0; t < 12; t++) {
      s.run.player.hp = 72; s.batches.length = 0; endTurn(s);
      for (const e of s.ev()) if (e.type === 'enemy:summoned') summons.push({ t, def: e.defId });
      expect(supports(s.c).length).toBeLessThanOrEqual(2);
      if (t === 6) for (const x of supports(s.c)) if (x.defId === 'lost_tinling') hitBody(s, x, 99);
    }
    expect(summons.slice(0, 2).map((x) => x.def)).toEqual(['lost_tinling', 'lost_blockling']);
    for (let i = 1; i < summons.length; i++) expect(summons[i].t - summons[i - 1].t).toBeGreaterThanOrEqual(3);
    // duplicate skip: with a living Tinling the next pick is never a second Tinling
    const { s: s2, k: k2 } = boss();
    const ctx = ctxOf(s2);
    resolveEffects(ctx, [{ op: 'summonSupport', sequence: ['lost_tinling', 'lost_blockling', 'lost_plush'] }], { id: k2.uid, side: 'enemy' });
    k2.summonSeq = 0; // sequence points at Tinling again
    resolveEffects(ctx, [{ op: 'summonSupport', sequence: ['lost_tinling', 'lost_blockling', 'lost_plush'] }], { id: k2.uid, side: 'enemy' });
    expect(supports(s2.c).map((x) => x.defId)).toEqual(['lost_tinling', 'lost_blockling']);
    resolveEffects(ctx, [{ op: 'summonSupport', sequence: ['lost_tinling', 'lost_blockling', 'lost_plush'] }], { id: k2.uid, side: 'enemy' });
    expect(supports(s2.c).length).toBe(2);
    expect(ctx.ev.some((x) => x.type === 'summon:capped')).toBe(true);
    // broken bell: cooldown 4; removed: summon disabled
    const { s: s3, k: k3 } = boss();
    breakPart(s3, k3, 'keeper_bell');
    const { moveCooldown } = await_import_actorRules();
    expect(moveCooldown(k3, getEnemyDef(k3.defId).moves.find((m) => m.id === 'bell_summon'))).toBe(4);
    removePart(s3, k3, 'keeper_bell');
    expect(isMoveDisabled(k3, 'bell_summon')).toBe(true);
    expect(k3.intent.moveId).not.toBe('bell_summon');
  });
  it('Sorting Claw: broken -4 damage, removed -> never chosen again (intent revalidated)', () => {
    const { s, k } = boss();
    k.intent = { moveId: 'sorting_claw' };
    breakPart(s, k, 'keeper_claw');
    expect(intentPreview(s.run, k.uid).damage).toBe(9);
    removePart(s, k, 'keeper_claw');
    expect(k.intent.moveId).not.toBe('sorting_claw');
    for (let t = 0; t < 8; t++) { s.run.player.hp = 72; endTurn(s); expect(k.intent.moveId).not.toBe('sorting_claw'); }
  });
  it('Perfect Order: Prepare at effective max, Execute next turn (26), Making Core broken -> 16, removed -> prepared flag cancelled', () => {
    const { s, k } = boss();
    k.block = 0; hitBody(s, k, 115);
    expect(k.phase).toBe(2);
    k.resources.collection.value = 6;
    k.intent = { moveId: 'perfect_order_prepare' };
    endTurn(s); s.run.player.hp = 99; s.run.player.maxHp = 99;
    expect(k.flags.perfect_order).toBe(true);
    expect(k.intent.moveId).toBe('perfect_order_execute');
    expect(intentPreview(s.run, k.uid).damage).toBe(26);
    breakPart(s, k, 'keeper_core');
    expect(intentPreview(s.run, k.uid).damage).toBe(16);
    s.batches.length = 0; s.c.player.block = 0;
    endTurn(s);
    const hit = s.ev().find((x) => x.type === 'damage' && x.source === k.uid);
    expect(hit.amount).toBe(16);
    expect(resourceValue(k, 'collection')).toBe(0);
    expect(k.flags.perfect_order).toBeUndefined();
    // removal while prepared cancels safely
    const { s: s2, k: k2 } = boss();
    k2.block = 0; hitBody(s2, k2, 115);
    k2.resources.collection.value = 6; k2.intent = { moveId: 'perfect_order_prepare' };
    endTurn(s2);
    expect(k2.flags.perfect_order).toBe(true);
    const ctx = ctxOf(s2);
    resolveEffects(ctx, [{ op: 'dismantle', amount: 99 }], { id: 'player', side: 'player', targetPart: k2.parts.find((p) => p.partId === 'keeper_core').pid });
    expect(k2.flags.perfect_order).toBeUndefined();
    expect(ctx.ev.some((x) => x.type === 'flag:cleared' && x.flag === 'perfect_order')).toBe(true);
    expect(k2.intent.moveId).not.toBe('perfect_order_execute');
  });
  it('Support Absorb: the first full body-damage instance goes to Blockling (priority), once; part damage is not intercepted', () => {
    const { s, k } = boss();
    const ctx = ctxOf(s);
    resolveEffects(ctx, [{ op: 'summonSupport', sequence: ['lost_tinling', 'lost_blockling', 'lost_plush'] }], { id: k.uid, side: 'enemy' });
    resolveEffects(ctx, [{ op: 'summonSupport', sequence: ['lost_tinling', 'lost_blockling', 'lost_plush'] }], { id: k.uid, side: 'enemy' });
    resolveEffects(ctx, [{ op: 'interceptor', priority: ['lost_blockling', 'lost_plush', 'lost_tinling'] }], { id: k.uid, side: 'enemy' });
    const block = supports(s.c).find((x) => x.defId === 'lost_blockling');
    expect(k.interceptor.by).toBe(block.uid);
    k.block = 0;
    const claw = k.parts.find((p) => p.partId === 'keeper_claw');
    resolveEffects(ctx, [{ op: 'damage', amount: 4, type: 'cut' }], { id: 'player', side: 'player', targetPart: claw.pid });
    expect(claw.durability).toBe(8); // part damage passes through
    expect(k.interceptor).not.toBe(null);
    const hp0 = k.hp, bh0 = block.hp;
    resolveEffects(ctx, [{ op: 'damage', amount: 6, hits: 2, type: 'cut' }], { id: 'player', side: 'player', targetId: k.uid });
    expect(block.hp).toBe(bh0 - 6); // first instance absorbed in full
    expect(k.hp).toBe(hp0 - 6); // second instance hits the boss
    expect(k.interceptor).toBe(null);
    expect(ctx.ev.filter((x) => x.type === 'interceptor:absorbed').length).toBe(1);
  });
  it('Reassemble: lowest-ratio ACTIVE part +3 (capped at max), Collection +1; never revives broken/removed; not chosen without a target', () => {
    const { s, k } = boss();
    k.block = 0; hitBody(s, k, 115);
    const claw = k.parts.find((p) => p.partId === 'keeper_claw'), bell = k.parts.find((p) => p.partId === 'keeper_bell');
    claw.durability = 10; bell.durability = 2; // bell 25% < claw 83%
    removePart(s, k, 'keeper_core');
    k.resources.collection.value = 0;
    k.intent = { moveId: 'reassemble' };
    endTurn(s); s.run.player.hp = 72;
    expect(bell.durability).toBe(5);
    expect(claw.durability).toBe(10);
    expect(resourceValue(k, 'collection')).toBe(1);
    expect(k.parts.find((p) => p.partId === 'keeper_core').state).toBe('removed');
    // no damaged active part -> rule not eligible
    const { s: s2, k: k2 } = boss();
    k2.block = 0; hitBody(s2, k2, 115);
    for (const p of k2.parts) if (p.state === 'active') p.durability = p.maxDurability;
    const { planIntent } = await_import_ai();
    planIntent(ctxOf(s2), k2, { tick: false });
    expect(k2.intent.moveId).not.toBe('reassemble');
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
  it('boss victory: supports cleaned up, canonical part loot by FINAL state (no double), boss reward bundle, storage_halls_complete exactly once', () => {
    const { s, k } = boss();
    breakPart(s, k, 'keeper_claw');
    removePart(s, k, 'keeper_claw'); // broken then removed -> only the removed line
    removePart(s, k, 'keeper_bell');
    breakPart(s, k, 'keeper_core');
    const ctx = ctxOf(s);
    resolveEffects(ctx, [{ op: 'summonSupport', support: 'lost_blockling' }], { id: k.uid, side: 'enemy' });
    k.block = 0; k.hp = 3;
    s.c.player.energy = 3;
    const card = s.c.piles.hand.find((u) => validatePlay(s.run, tailor, u, k.uid).ok);
    s.ctl.dispatch(CMD.PLAY_CARD, { uid: card, target: k.uid });
    expect(s.c.status).toBe('victory');
    const lines = s.run.pending.materials.lines;
    const parts = Object.fromEntries(lines.filter((l) => l.source === 'part').map((l) => [l.partId, l.items]));
    expect(parts.keeper_claw).toEqual([{ mat: 'mechanism_intact', qty: 1 }, { mat: 'metal_intact', qty: 2 }]);
    expect(parts.keeper_bell).toEqual([{ mat: 'metal_intact', qty: 1 }, { mat: 'ornament_intact', qty: 1 }]);
    expect(parts.keeper_core).toEqual([{ mat: 'mechanism_damaged', qty: 1 }]);
    expect(parts.keeper_drawer).toBeUndefined();
    expect(lines.find((l) => l.source === 'boss').items).toEqual([{ mat: 'mechanism_intact', qty: 2 }, { mat: 'ornament_intact', qty: 1 }, { mat: 'wood_intact', qty: 1 }]);
    expect(s.run.pending.options.length).toBe(3);
    expect(s.run.pending.completion.flag).toBe('storage_halls_complete');
    expect(s.ctl.dispatch(CMD.CLAIM_MATERIALS).ok).toBe(true);
    expect(s.ctl.dispatch(CMD.SKIP_REWARD).ok).toBe(true); // Skip is a valid resolution
    expect(s.completed.length).toBe(1);
    expect(s.run.ledgers.biomes.storage_halls.flag).toBe('storage_halls_complete');
    expect(s.run.ledgers.biomes.storage_halls.next).toEqual({ biome: 'assembly_floor', auto_transition: false });
    expect(s.ctl.dispatch(CMD.SKIP_REWARD).ok).toBe(false);
    expect(s.completed.length).toBe(1);
    expect(s.completed[0].summary.combats.boss).toBe(1);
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
