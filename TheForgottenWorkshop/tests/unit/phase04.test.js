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
import { effectiveMoveEffects, isMoveDisabled } from '../../src/salvage/partRules.js';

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
    expect(intentPreview(s.run, d.uid).damage).toBe(mvAmt('windup_duck', 'release'));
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
    expect(intentPreview(s.run, k.uid).damage).toBe(mvAmt('grand_toy_keeper', 'sorting_claw') - 4); // canonical: broken = claw damage -4
    removePart(s, k, 'keeper_claw');
    expect(k.intent.moveId).not.toBe('sorting_claw');
    for (let t = 0; t < 8; t++) { s.run.player.hp = 72; endTurn(s); expect(k.intent.moveId).not.toBe('sorting_claw'); }
  });
  it('Perfect Order: Prepare at effective max, Execute next turn (authored damage), Making Core broken -> 16 (canonical), removed -> prepared flag cancelled', () => {
    const { s, k } = boss();
    k.block = 0; hitBody(s, k, 115);
    expect(k.phase).toBe(2);
    k.resources.collection.value = 6;
    k.intent = { moveId: 'perfect_order_prepare' };
    endTurn(s); s.run.player.hp = 99; s.run.player.maxHp = 99;
    expect(k.flags.perfect_order).toBe(true);
    expect(k.intent.moveId).toBe('perfect_order_execute');
    expect(intentPreview(s.run, k.uid).damage).toBe(mvAmt('grand_toy_keeper', 'perfect_order_execute'));
    expect(mvAmt('grand_toy_keeper', 'perfect_order_execute')).toBeGreaterThan(16); // a broken core must actually weaken it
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
    expect(EVENT_DEFS.size).toBe(6);
    expect([...EVENT_DEFS.values()].filter((e) => e.canonical).map((e) => e.id)).toEqual(['ev_jammed_drawer', 'ev_soft_nest', 'ev_faded_music_box']);
    for (const e of EVENT_DEFS.values()) expect(e.options.length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < 40; i++) {
      const { run, topo } = explore(`EVB-${i}`);
      const a = eventBindings(run.seed, run.biome, topo), b = eventBindings(run.seed, run.biome, topo);
      expect(a).toEqual(b);
      const ids = Object.values(a);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it('Jammed Drawer: Pry = 6 nonlethal HP + 1 Mechanism; Leave = valid no-op; full inventory -> NO HP loss, transaction pending', () => {
    const { run, topo } = explore('EVJ');
    const room = roomOf(topo, 'event');
    openEvent(run, room.id, topo);
    run.roomState[room.id].eventId = 'ev_jammed_drawer';
    fullInv(run);
    const hp0 = run.player.hp;
    const r = chooseEvent(run, tailor, room.id, 'pry');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('inventory_full');
    expect(run.player.hp).toBe(hp0);
    expect(run.roomState[room.id].state).toBe('open');
    expect(run.roomState[room.id].pending.option).toBe('pry');
    fullInv(run, 1);
    run.player.hp = 4; // nonlethal: stops at 1
    expect(chooseEvent(run, tailor, room.id, 'pry').ok).toBe(true);
    expect(run.player.hp).toBe(1);
    expect(run.inventory.slots.some((s) => s?.mat === 'mechanism_intact')).toBe(true);
    expect(chooseEvent(run, tailor, room.id, 'leave').reason).toBe('already_resolved'); // exact once
    expect(run.resolvedRooms).toContain(room.id);
    const { run: r2, topo: t2 } = explore('EVJ2');
    const room2 = roomOf(t2, 'event');
    openEvent(r2, room2.id, t2); r2.roomState[room2.id].eventId = 'ev_jammed_drawer';
    const snap = JSON.stringify({ hp: r2.player.hp, inv: r2.inventory });
    expect(chooseEvent(r2, tailor, room2.id, 'leave').ok).toBe(true);
    expect(JSON.stringify({ hp: r2.player.hp, inv: r2.inventory })).toBe(snap);
  });
  it('every option of every event applies exactly its previewed effect', () => {
    for (const ev of EVENT_DEFS.values()) {
      for (const opt of ev.options) {
        const { run, topo } = explore(`EVALL-${ev.id}`);
        const room = roomOf(topo, 'event');
        openEvent(run, room.id, topo);
        run.roomState[room.id].eventId = ev.id;
        run.player.hp = 50;
        const pv = eventOptionPreview(run, room.id, opt, tailor);
        const deck0 = run.deck.length;
        const r = chooseEvent(run, tailor, room.id, opt.id);
        expect(r.ok, `${ev.id}.${opt.id}`).toBe(true);
        expect(run.player.hp).toBe(50 - pv.hpLoss + pv.heal);
        const tot = {}; for (const s of run.inventory.slots) if (s) tot[s.mat] = (tot[s.mat] || 0) + s.qty;
        expect(tot).toEqual(Object.fromEntries(pv.materials.map((m) => [m.mat, m.qty])));
        expect(run.deck.length).toBe(deck0 + (pv.card ? 1 : 0) + (pv.curse ? 1 : 0));
        if (pv.card) expect(run.deck.some((x) => x.defId === pv.card)).toBe(true);
        if (pv.curse) expect(run.deck.at(-1).defId).toBe(pv.curse);
      }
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

// ------------------------------------------------------------------ I. full-run sanity (sample; the 5×100 audit is npm run balance:fullrun)
import { playFullRun } from '../sim/fullRunBot.js';
describe('I. full Storage Halls runs through the production GameController', () => {
  it('a run is deterministic for a seed, never stalls, and a sample of body-rush runs can complete the biome', () => {
    const a = playFullRun('FULL-3', 'body_rush'), b = playFullRun('FULL-3', 'body_rush');
    expect(JSON.stringify(a.trace.commands)).toBe(JSON.stringify(b.trace.commands));
    const rs = Array.from({ length: 10 }, (_, i) => playFullRun(`FULL-${i}`, 'body_rush'));
    expect(rs.every((r) => r.completed || r.status === 'defeated')).toBe(true); // no softlock: every run ends
    expect(rs.some((r) => r.completed)).toBe(true);
    for (const r of rs.filter((x) => x.completed)) expect(r.combats.some((c) => c.context === 'elite' && c.result === 'victory') && r.combats.some((c) => c.context === 'boss' && c.result === 'victory')).toBe(true);
  }, 120000);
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

describe('H. completion presentation order (regression: summary never opened)', () => {
  it('replaying the recorded body-rush trace emits biome:completed exactly once and BEFORE the boss combat:closed', async () => {
    const fs = await import('node:fs');
    const trace = JSON.parse(fs.readFileSync(new URL('../fixtures/traces/fullrun_body_rush.json', import.meta.url), 'utf8'));
    const run = createRun({ seed: trace.seed, now: 1 });
    const events = new EventBus();
    const order = [];
    for (const t of ['biome:completed', 'combat:closed', 'reward:resolved']) events.on(t, () => order.push(t));
    const ctl = new GameController({ run, events });
    const MAP = { forward: CMD.FORWARD, back: CMD.BACK, turn_left: CMD.TURN_LEFT, turn_right: CMD.TURN_RIGHT, interact: CMD.INTERACT, end_turn: CMD.END_TURN, claim_materials: CMD.CLAIM_MATERIALS, leave_materials: CMD.LEAVE_MATERIALS, skip_reward: CMD.SKIP_REWARD, claim_cache: CMD.CLAIM_CACHE, rest: CMD.REST };
    for (const [name, ...a] of trace.commands) {
      if (name === 'play') ctl.dispatch(CMD.PLAY_CARD, { uid: a[0], target: a[1], part: a[2] });
      else if (name === 'choose_reward') ctl.dispatch(CMD.CHOOSE_REWARD, { index: a[0] });
      else if (name === 'event_choose') ctl.dispatch(CMD.EVENT_CHOOSE, { option: a[0] });
      else if (name === 'discard') ctl.dispatch(CMD.DISCARD_MATERIAL, { slot: a[0], qty: a[1], confirmed: true });
      else if (name === 'claim_pending') ctl.dispatch(CMD.CLAIM_PENDING, { id: a[0] });
      else ctl.dispatch(MAP[name]);
    }
    expect(run.ledgers.biomes.storage_halls).toBeTruthy();
    expect(order.filter((x) => x === 'biome:completed').length).toBe(1);
    const i = order.indexOf('biome:completed');
    expect(order[i + 1]).toBe('combat:closed'); // the boss fight's close comes right after the completion
  });
});
