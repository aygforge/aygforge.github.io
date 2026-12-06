import { describe, it, expect } from 'vitest';
import { createRun, validateRun } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { startCombat, validatePlay, intentPreview, validateCombat } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { hashObject } from '../../src/core/hash.js';
import { findPart, partDamageAmount, effectiveMoveEffects } from '../../src/salvage/partRules.js';
import { getMove } from '../../src/enemies/enemyRegistry.js';
import { createInventory, addBundleAtomic, canAddBundle, removeBundleAtomic, stackMerge, discardFromSlot, inspect, validateInventory, MATERIALS } from '../../src/inventory/inventoryService.js';
import { rollCacheReward, computeBattleLoot } from '../../src/combat/rewardAuthority.js';
import { SaveManager } from '../../src/save/saveManager.js';
import { MemoryBackend } from '../../src/save/backends.js';
import { createProfile, validateProfile } from '../../src/save/profile.js';
import { checksumOf } from '../../src/save/saveManager.js';

const tailor = getCharacter('tailor');
function setup(enc = 'sh_e01', seed = 'P3') {
  const run = createRun({ seed, now: 1 });
  const events = new EventBus();
  const batches = [], rejected = [], loot = [];
  events.on('combat:batch', (b) => batches.push(b));
  events.on('command:rejected', (r) => rejected.push(r));
  events.on('loot:changed', (r) => loot.push(r));
  const ctl = new GameController({ run, events });
  startCombat(run, tailor, { roomId: 'r_t', encounterId: enc, entryPose: { ...run.pose } });
  return { run, c: run.combat, ctl, batches, rejected, loot };
}
const give = (c, defId, extra = {}) => { const uid = 'k' + Object.keys(c.cards).length + defId; c.cards[uid] = { uid, defId, upgrade: 0, costMod: 0, ...extra }; c.piles.hand.push(uid); return uid; };
const zones = (c) => ['draw', 'hand', 'discard', 'exhaust', 'powers', 'resolving'].flatMap((z) => c.piles[z]);
const allUnique = (c) => new Set(zones(c)).size === zones(c).length;
const evs = (b) => b.flatMap((x) => x.events);
const part = (c, enemyIdx, partId) => c.enemies[enemyIdx].parts.find((p) => p.partId === partId);

describe('A. dynamic deck & hand lifecycle', () => {
  it('playing cards never refills the hand; hand size is the real state (5 -> 4 -> 3)', () => {
    const { run, c, ctl } = setup('sh_e02');
    expect(c.piles.hand.length).toBe(5);
    c.player.energy = 9;
    const playable = () => c.piles.hand.find((u) => validatePlay(run, tailor, u, ['enemy', 'enemy_or_part'].includes(c.cards[u].defId === 'tl_pick_seam' ? 'x' : 'enemy') ? null : null).ok);
    let n = 5;
    for (const u of [...c.piles.hand]) {
      const def = c.cards[u].defId;
      const args = def === 'tl_pick_seam' ? { part: c.enemies[0].parts[0].pid } : ['tl_snip', 'tl_running_stitch'].includes(def) ? { target: c.enemies[0].uid } : {};
      if (ctl.dispatch(CMD.PLAY_CARD, { uid: u, ...args }).ok) { n--; expect(c.piles.hand.length).toBe(n); }
    }
    expect(allUnique(c)).toBe(true);
    void playable;
  });

  it('zone exclusivity + unique runtime UIDs hold across many turns', () => {
    const { run, c, ctl } = setup('sh_e03', 'ZONES');
    for (let t = 0; t < 8 && c.status === 'active'; t++) { run.player.hp = 72; ctl.dispatch(CMD.END_TURN); expect(allUnique(c)).toBe(true); expect(validateCombat(run)).toEqual([]); }
    expect(new Set(run.deck.map((d) => d.uid)).size).toBe(run.deck.length);
  });

  it('draw pile exhaustion triggers one deterministic discard reshuffle; exhaust pile never reshuffles', () => {
    const a = setup('sh_e03', 'RESH'), b = setup('sh_e03', 'RESH');
    for (const s of [a, b]) {
      s.c.cards.ex = { uid: 'ex', defId: 'tl_snip', upgrade: 0, costMod: 0 };
      s.c.piles.exhaust.push('ex');
      s.ctl.dispatch(CMD.END_TURN); // turn 2 draws the remaining 5 from the draw pile (no reshuffle yet)
      s.run.player.hp = 72;
      expect(evs(s.batches).some((e) => e.type === 'pile:reshuffled')).toBe(false);
      s.ctl.dispatch(CMD.END_TURN); // turn 3: draw pile empty -> discard reshuffled once
      s.run.player.hp = 72;
    }
    expect(a.c.piles.exhaust).toContain('ex');
    expect(a.c.piles.draw.concat(a.c.piles.hand)).not.toContain('ex');
    expect(evs(a.batches).some((e) => e.type === 'pile:reshuffled')).toBe(true);
    expect([...a.c.piles.hand, ...a.c.piles.draw]).toEqual([...b.c.piles.hand, ...b.c.piles.draw]);
  });

  it('Draw X, Draw Modifier +X and -X change the real number of cards drawn next turn', () => {
    const { c, ctl } = setup('sh_e03', 'DRAWMOD');
    const h0 = c.piles.hand.length;
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_measure_twice') }); // draw 1 now, +1 next turn
    expect(c.piles.hand.length).toBe(h0 + 1); // +1 card given, -1 played, +1 drawn
    expect(c.player.nextTurn.draw).toBe(1);
    ctl.dispatch(CMD.END_TURN);
    const retained = c.piles.hand.filter((u) => c.cards[u].defId === 'tl_measure_twice').length;
    expect(c.piles.hand.length).toBe(6 + retained);
    expect(c.player.nextTurn.draw).toBe(0);
    c.player.energy = 3;
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_overtime') }); // +2 energy now, draw -1 next turn
    expect(c.player.nextTurn.draw).toBe(-1);
    const keep = c.piles.hand.filter((u) => c.cards[u].defId === 'tl_measure_twice' || c.cards[u].defId === 'tl_basting' || c.cards[u].defId === 'tl_patient_hem');
    ctl.dispatch(CMD.END_TURN);
    expect(c.piles.hand.length).toBe(4 + keep.length);
  });

  it('Retain keeps the card across turns and normal draw still applies (up to hand cap)', () => {
    const { c, ctl } = setup('sh_e03', 'RETAIN');
    const r = give(c, 'tl_patient_hem');
    ctl.dispatch(CMD.END_TURN);
    expect(c.piles.hand).toContain(r);
    expect(c.piles.hand.length).toBe(6);
    const ev = evs(ctl.events ? [] : []);
    void ev;
  });

  it('Ethereal + Retain: Ethereal wins (exhausted at end of turn)', () => {
    const { c, ctl } = setup('sh_e03', 'ETH');
    const u = give(c, 'st_tangle', {});
    c.cards[u].forceRetain = true; // Tangle is ethereal; data rule says ethereal wins even if retained
    ctl.dispatch(CMD.END_TURN);
    expect(c.piles.exhaust).toContain(u);
  });

  it('Innate cards are in the opening hand deterministically; many innates grow the opening draw (cap 10)', () => {
    const run = createRun({ seed: 'INN', now: 1 });
    run.deck.push({ uid: 'cI1', defId: 'tl_spare_bobbin', upgrade: 0, costMod: 0 });
    startCombat(run, tailor, { roomId: 'r', encounterId: 'sh_e01', entryPose: run.pose });
    expect(run.combat.piles.hand).toContain('cI1');
    const run2 = createRun({ seed: 'INN2', now: 1 });
    for (let i = 0; i < 7; i++) run2.deck.push({ uid: `cI${i}`, defId: 'tl_spare_bobbin', upgrade: 0, costMod: 0 });
    startCombat(run2, tailor, { roomId: 'r', encounterId: 'sh_e01', entryPose: run2.pose });
    expect(run2.combat.piles.hand.length).toBe(7);
    expect(run2.combat.piles.hand).toEqual(['cI0', 'cI1', 'cI2', 'cI3', 'cI4', 'cI5', 'cI6']);
  });

  it('discard X (random, deterministic), cost modifier this turn, temporary cards to hand respect the cap', () => {
    const a = setup('sh_e03', 'DISC'), b = setup('sh_e03', 'DISC');
    for (const s of [a, b]) s.ctl.dispatch(CMD.PLAY_CARD, { uid: give(s.c, 'tl_cutting_table') });
    expect(a.c.piles.discard).toEqual(b.c.piles.discard);
    expect(a.c.piles.hand.length).toBe(5 - 1 + 2);
    const { c, ctl } = setup('sh_e03', 'COST');
    c.player.energy = 3;
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_quick_fix') });
    const cheap = Object.values(c.cards).filter((x) => x.tempCostMod === -1);
    expect(cheap.length).toBe(1);
    ctl.dispatch(CMD.END_TURN);
    expect(Object.values(c.cards).every((x) => !x.tempCostMod)).toBe(true);
    const s3 = setup('sh_e03', 'TEMP');
    while (s3.c.piles.hand.length < 9) give(s3.c, 'tl_patch');
    s3.c.player.energy = 3;
    s3.ctl.dispatch(CMD.PLAY_CARD, { uid: give(s3.c, 'tl_scrap_bin') });
    expect(s3.c.piles.hand.length).toBe(10);
    const scraps = Object.values(s3.c.cards).filter((x) => x.defId === 'sp_scrap_patch');
    expect(scraps.length).toBe(2);
    expect(s3.c.piles.discard.some((u) => s3.c.cards[u].defId === 'sp_scrap_patch')).toBe(true); // overflow went to discard, not lost
    expect(s3.run.deck.some((d) => d.defId === 'sp_scrap_patch')).toBe(false); // temporary: never enters the deck
  });

  it('hand size can be anything from 0 to 10', () => {
    const { run, c, ctl } = setup('sh_e01', 'ZERO');
    c.player.energy = 20;
    for (const u of [...c.piles.hand]) {
      const d = c.cards[u].defId;
      const args = d === 'tl_pick_seam' ? { part: c.enemies[0].parts[0].pid } : ['tl_snip', 'tl_running_stitch'].includes(d) ? { target: c.enemies[0].uid } : {};
      ctl.dispatch(CMD.PLAY_CARD, { uid: u, ...args });
    }
    if (c.status === 'active') expect(c.piles.hand.length).toBe(0);
    while (c.piles.hand.length < 10) give(c, 'tl_patch');
    expect(validateCombat(run)).toEqual([]);
  });
});

describe('B/C. targets and enemy parts', () => {
  it('target validation: body-only, part-only, either, removed part, wrong actor, dead enemy, no-target', () => {
    const { run, c, ctl } = setup('sh_m01', 'TGT');
    const [rabbit, mouse] = c.enemies;
    const snip = give(c, 'tl_snip'), pick = give(c, 'tl_pick_seam'), slash = give(c, 'tl_hemline_slash'), patch = give(c, 'tl_patch');
    const v = (uid, t, p) => validatePlay(run, tailor, uid, t, p).reason || 'ok';
    expect(v(slash, rabbit.uid, rabbit.parts[0].pid)).toBe('body_only');
    expect(v(pick, rabbit.uid, null)).toBe('needs_part');
    expect(v(pick, null, rabbit.parts[0].pid)).toBe('ok');
    expect(v(pick, mouse.uid, rabbit.parts[0].pid)).toBe('part_actor_mismatch');
    expect(v(snip, rabbit.uid, null)).toBe('ok');
    expect(v(snip, null, mouse.parts[1].pid)).toBe('ok');
    expect(v(patch, rabbit.uid, null)).toBe('no_target_needed');
    expect(v(pick, null, 'e999.nope')).toBe('invalid_part');
    rabbit.parts[2].state = 'removed';
    expect(v(pick, null, rabbit.parts[2].pid)).toBe('part_removed');
    rabbit.alive = false; rabbit.hp = 0; rabbit.intent = null;
    expect(v(snip, rabbit.uid, null)).toBe('invalid_target');
    expect(v(pick, null, rabbit.parts[0].pid)).toBe('invalid_target');
    const before = JSON.stringify(run);
    ctl.dispatch(CMD.PLAY_CARD, { uid: pick, part: rabbit.parts[0].pid });
    expect(JSON.stringify(run)).toBe(before);
  });

  it('body HP and part durability are separate; weakness = floor(base x 1.25) on part damage only', () => {
    const { c, ctl } = setup('sh_e01', 'SEP');
    const rabbit = c.enemies[0];
    const arm = part(c, 0, 'rabbit_arm'); // weak cut
    const eye = part(c, 0, 'rabbit_eye'); // weak impact
    c.player.energy = 9;
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_snip'), part: arm.pid });
    expect(arm.durability).toBe(9 - Math.floor(6 * 1.25)); // 7
    expect(rabbit.hp).toBe(32);
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_snip'), part: eye.pid });
    expect(eye.durability).toBe(0); // 5 - 6 (not weak) -> broken
    expect(eye.state).toBe('broken');
    expect(rabbit.hp).toBe(32);
    // [enemy, part (its weakness), base, damage type, expected]
    for (const [en, pid, base, ty, exp] of [
      ['patched_rabbit', 'rabbit_arm', 6, 'cut', 7], ['patched_rabbit', 'rabbit_arm', 6, 'impact', 6],
      ['patched_rabbit', 'rabbit_eye', 7, 'impact', 8], ['tin_mouse', 'mouse_key', 5, 'mechanical', 6],
      ['wooden_sentry', 'sentry_spear', 9, 'neutral', 9], ['wooden_sentry', 'sentry_spear', 9, 'cut', 11],
    ]) expect(partDamageAmount(en, { partId: pid, exposed: false }, base, ty).amount).toBe(exp);
    expect(partDamageAmount('tin_mouse', { partId: 'mouse_key', exposed: false }, 5, 'mechanical').amount).toBe(6);
  });

  it('Active -> Broken -> Removed transitions are one-way and recorded exactly once', () => {
    const { c, ctl, batches } = setup('sh_e01', 'LIFE');
    const arm = part(c, 0, 'rabbit_arm');
    c.player.energy = 20;
    for (let i = 0; i < 3; i++) ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_snip'), part: arm.pid });
    expect(arm.state).toBe('broken');
    expect(c.salvage.filter((s) => s.pid === arm.pid && s.outcome === 'broken').length).toBe(1);
    for (let i = 0; i < 3; i++) ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_pick_seam'), part: arm.pid });
    expect(arm.state).toBe('removed');
    expect(c.salvage.filter((s) => s.pid === arm.pid).map((s) => s.outcome)).toEqual(['broken', 'removed']);
    expect(evs(batches).filter((e) => e.type === 'part:removed').length).toBe(1);
  });

  it('Exposed (x1.5, consumed), Loose (adds to every dismantle), Secured (negates one dismantle)', () => {
    const { c, ctl } = setup('sh_e02', 'STATES');
    const shield = part(c, 0, 'sentry_shield');
    c.player.energy = 20;
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_tailors_chalk'), part: shield.pid });
    expect(shield.exposed).toBe(true);
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_pick_seam'), part: shield.pid }); // (4+0)*1.5 = 6 then +1 loose
    expect(shield.progress).toBe(6);
    expect(shield.exposed).toBe(false);
    expect(shield.loose).toBe(1);
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_pick_seam'), part: shield.pid }); // 4 + 1 loose = 5
    expect(shield.progress).toBe(11);
    shield.secured = true;
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_pick_seam'), part: shield.pid });
    expect(shield.progress).toBe(11);
    expect(shield.secured).toBe(false);
    // Brace secures the shield (enemy effect)
    c.enemies[0].intent = { moveId: 'brace' };
    ctl.dispatch(CMD.END_TURN);
    expect(shield.secured).toBe(true);
  });

  it('part modifiers change real enemy behaviour and intents are recalculated (disabled move replanned)', () => {
    const { run, c, ctl, batches } = setup('sh_e01', 'MOD');
    const rabbit = c.enemies[0];
    rabbit.intent = { moveId: 'hop_flurry' };
    const arm = part(c, 0, 'rabbit_arm');
    c.player.energy = 30;
    for (let i = 0; i < 2; i++) ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_snip'), part: arm.pid });
    expect(arm.state).toBe('broken');
    expect(intentPreview(run, rabbit.uid).hits).toBe(1); // hitsDelta -1
    for (let i = 0; i < 2; i++) ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_unpick'), part: arm.pid });
    expect(arm.state).toBe('removed');
    expect(rabbit.intent.moveId).not.toBe('hop_flurry');
    expect(evs(batches).some((e) => e.type === 'intent:revalidated')).toBe(true);
    const eye = part(c, 0, 'rabbit_eye');
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_snip'), part: eye.pid });
    const nib = effectiveMoveEffects(rabbit, getMove('patched_rabbit', 'nibble'));
    expect(nib[0].amount).toBe(getMove('patched_rabbit', 'nibble').effects[0].amount - 1); // broken eye: -1 (base retuned in Phase 04)
    // sentry: shield removed -> loses Splinters; mouse: shell removed -> body takes x1.5
    const s2 = setup('sh_m02', 'MOD2');
    const mouse = s2.c.enemies[0];
    const shell = part(s2.c, 0, 'mouse_shell');
    shell.state = 'removed';
    mouse.block = 0;
    s2.c.player.energy = 5;
    s2.ctl.dispatch(CMD.PLAY_CARD, { uid: give(s2.c, 'tl_hemline_slash'), target: mouse.uid });
    expect(24 - mouse.hp).toBe(Math.floor(9 * 1.5));
  });

  it('an enemy whose parts are all removed still acts with its fallback move', () => {
    const { c, ctl, batches } = setup('sh_e02', 'FALLBACK');
    for (const p of c.enemies[0].parts) p.state = 'removed';
    c.enemies[0].intent = { moveId: 'shove' };
    ctl.dispatch(CMD.END_TURN);
    expect(evs(batches).some((e) => e.type === 'enemy:acts' && e.moveId === 'shove')).toBe(true);
    expect(c.enemies[0].intent.moveId).toBe('shove');
  });

  it('multi-enemy parts are independent (same partId on two mice)', () => {
    const { c, ctl } = setup('sh_e03', 'INDEP');
    const t0 = part(c, 0, 'mouse_tail'), t1 = part(c, 1, 'mouse_tail');
    expect(t0.pid).not.toBe(t1.pid);
    c.player.energy = 5;
    ctl.dispatch(CMD.PLAY_CARD, { uid: give(c, 'tl_snip'), part: t0.pid });
    expect(t0.durability).toBeLessThan(t0.maxDurability);
    expect(t1.durability).toBe(t1.maxDurability);
  });
});

describe('C. battle salvage & rewards', () => {
  function win(s) {
    s.c.player.energy = 99;
    for (const e of s.c.enemies) { e.hp = 1; e.block = 0; }
    s.ctl.dispatch(CMD.PLAY_CARD, { uid: give(s.c, 'tl_snip_snip') });
  }
  it('victory: body + part loot by FINAL state (no double loot), Pristine only by the explicit rule', () => {
    const s = setup('sh_e01', 'LOOT');
    const [arm, patch, eye] = s.c.enemies[0].parts;
    arm.state = 'broken'; arm.everBroken = true;
    patch.state = 'removed'; patch.everBroken = true;   // broken then removed -> removal loot only
    eye.state = 'removed'; eye.removedExposed = true;    // removed while exposed, never broken -> pristine
    win(s);
    const lines = s.run.pending.materials.lines;
    expect(lines.filter((l) => l.source === 'part').map((l) => [l.partId, l.outcome, l.pristine])).toEqual([['rabbit_arm', 'broken', false], ['rabbit_patch', 'removed', false], ['rabbit_eye', 'removed', true]]);
    expect(lines.filter((l) => l.source === 'body').length).toBe(1);
    // every loot line is a canonical bundle (what the salvage overlay renders), summing to the merged bundle
    for (const l of lines) for (const it of l.items) expect(MATERIALS.has(it.mat) && Number.isInteger(it.qty)).toBe(true);
    const sum = {};
    for (const l of lines) for (const it of l.items) sum[it.mat] = (sum[it.mat] || 0) + it.qty;
    expect(Object.fromEntries(s.run.pending.materials.bundle.map((x) => [x.mat, x.qty]))).toEqual(sum);
    const b = Object.fromEntries(s.run.pending.materials.bundle.map((x) => [x.mat, x.qty]));
    expect(b.cloth_damaged >= 1 && b.stuffing_intact === 2 && b.ornament_pristine === 1).toBe(true);
    expect(b.ornament_intact).toBeUndefined();
  });

  it('loot is deterministic and not re-rolled', () => {
    const a = setup('sh_m01', 'DET'), b = setup('sh_m01', 'DET');
    win(a); win(b);
    expect(a.run.pending.materials.bundle).toEqual(b.run.pending.materials.bundle);
    expect(computeBattleLoot(a.run).bundle).toEqual(a.run.pending.materials.bundle);
  });

  it('claim is atomic and exact-once; full inventory -> pending, nothing lost; claim after freeing space', () => {
    const s = setup('sh_e01', 'CLAIM');
    win(s);
    const bundle = s.run.pending.materials.bundle;
    // fill all 8 slots with full stacks of a different material
    s.run.inventory.slots = Array(8).fill(0).map(() => ({ mat: 'ornament_damaged', qty: 20 }));
    const snap = JSON.stringify(s.run.inventory);
    expect(s.ctl.dispatch(CMD.CLAIM_MATERIALS).reason).toBe('inventory_full');
    expect(JSON.stringify(s.run.inventory)).toBe(snap);
    expect(s.ctl.dispatch(CMD.LEAVE_MATERIALS).ok).toBe(true);
    expect(s.run.pendingLoot.length).toBe(1);
    expect(s.ctl.dispatch(CMD.SKIP_REWARD).ok).toBe(true);
    expect(s.run.combat).toBe(null);
    expect(s.ctl.dispatch(CMD.CLAIM_PENDING, { id: 'rw_r_t:materials' }).reason).toBe('inventory_full');
    expect(s.ctl.dispatch(CMD.DISCARD_MATERIAL, { slot: 0, qty: 20 }).reason).toBe('not_confirmed');
    for (let i = 0; i < bundle.length; i++) expect(s.ctl.dispatch(CMD.DISCARD_MATERIAL, { slot: i, qty: 20, confirmed: true }).ok).toBe(true);
    expect(s.ctl.dispatch(CMD.CLAIM_PENDING, { id: 'rw_r_t:materials' }).ok).toBe(true);
    expect(s.run.pendingLoot).toEqual([]);
    expect(s.ctl.dispatch(CMD.CLAIM_PENDING, { id: 'rw_r_t:materials' }).ok).toBe(false);
    const totals = inspect(s.run.inventory).totals;
    for (const { mat, qty } of bundle) expect(totals[mat]).toBe(qty);
  });

  it('defeat gives no salvage and no reward', () => {
    const s = setup('sh_e02', 'DEF');
    s.c.enemies[0].parts[0].state = 'broken';
    s.run.player.hp = 1;
    s.c.enemies[0].intent = { moveId: 'spear_thrust' };
    s.ctl.dispatch(CMD.END_TURN);
    expect(s.c.status).toBe('defeat');
    expect(s.run.pending).toBe(null);
    expect(s.run.inventory.slots.every((x) => x === null)).toBe(true);
  });
});

describe('D. inventory service', () => {
  it('8 slots, stack limit 20, stack merge, quality separation', () => {
    const inv = createInventory();
    expect(inv.slots.length).toBe(8);
    expect(addBundleAtomic(inv, [{ mat: 'cloth_intact', qty: 25 }, { mat: 'cloth_damaged', qty: 3 }]).ok).toBe(true);
    expect(inv.slots.filter(Boolean)).toEqual([{ mat: 'cloth_damaged', qty: 3 }, { mat: 'cloth_intact', qty: 20 }, { mat: 'cloth_intact', qty: 5 }]);
    expect(addBundleAtomic(inv, [{ mat: 'cloth_intact', qty: 15 }]).ok).toBe(true);
    expect(inv.slots.filter((s) => s?.mat === 'cloth_intact').map((s) => s.qty)).toEqual([20, 20]);
    inv.slots = [{ mat: 'wood_intact', qty: 5 }, null, { mat: 'wood_intact', qty: 7 }, null, null, null, null, null];
    expect(stackMerge(inv).ok).toBe(true);
    expect(inv.slots[0]).toEqual({ mat: 'wood_intact', qty: 12 });
    expect(validateInventory(inv)).toEqual([]);
    expect(MATERIALS.size).toBe(18);
  });
  it('atomic bundles: all or nothing (no partial insertion), removeBundleAtomic likewise', () => {
    const inv = createInventory();
    expect(addBundleAtomic(inv, Array.from({ length: 7 }, (_, i) => ({ mat: ['cloth', 'stuffing', 'wood', 'metal', 'mechanism', 'ornament', 'cloth'][i] + (i === 6 ? '_pristine' : '_damaged'), qty: 1 }))).ok).toBe(true);
    const snap = JSON.stringify(inv);
    const r = addBundleAtomic(inv, [{ mat: 'metal_intact', qty: 1 }, { mat: 'wood_intact', qty: 1 }]);
    expect(r.ok).toBe(false);
    expect(r.missingSlots).toBe(1);
    expect(JSON.stringify(inv)).toBe(snap);
    expect(canAddBundle(inv, [{ mat: 'cloth_damaged', qty: 19 }])).toBe(true); // fits the existing stack
    expect(removeBundleAtomic(inv, [{ mat: 'cloth_damaged', qty: 1 }, { mat: 'wood_intact', qty: 1 }]).ok).toBe(false);
    expect(JSON.stringify(inv)).toBe(snap);
    expect(discardFromSlot(inv, 0, 1, false).ok).toBe(false);
    expect(discardFromSlot(inv, 0, 1, true).ok).toBe(true);
  });
});

describe('Material Cache', () => {
  it('deterministic per seed+room (GDD table, Intact); open binds once; claim exhausts only on success', () => {
    expect(rollCacheReward('S', 'storage_halls', 'r_1_1')).toEqual(rollCacheReward('S', 'storage_halls', 'r_1_1'));
    const counts = {};
    for (let i = 0; i < 1400; i++) { const [{ mat, qty }] = rollCacheReward('W' + i, 'storage_halls', 'r'); counts[mat] = (counts[mat] || 0) + 1; expect(mat.endsWith('_intact')).toBe(true); expect(qty).toBe(/mechanism|ornament/.test(mat) ? 1 : 2); }
    expect(counts.mechanism_intact / 1400).toBeGreaterThan(0.04); expect(counts.mechanism_intact / 1400).toBeLessThan(0.11); // weight 1/14
    const run = createRun({ seed: 'CACHE', now: 1 });
    const ev = new EventBus();
    const ctl = new GameController({ run, events: ev });
    const cache = ctl.topology.rooms.find((r) => r.kind === 'cache');
    run.pose = { x: cache.x, y: cache.y, facing: 0 };
    const r1 = ctl.dispatch(CMD.INTERACT);
    expect(r1.type).toBe('cache');
    const bundle = JSON.stringify(run.caches[cache.id].bundle);
    expect(ctl.dispatch(CMD.INTERACT).record.bundle).toEqual(JSON.parse(bundle)); // re-open never re-rolls
    run.inventory.slots = Array(8).fill(0).map(() => ({ mat: 'ornament_damaged', qty: 20 }));
    expect(ctl.dispatch(CMD.CLAIM_CACHE).reason).toBe('inventory_full');
    expect(run.resolvedRooms).not.toContain(cache.id);
    run.inventory.slots[7] = null;
    expect(ctl.dispatch(CMD.CLAIM_CACHE).ok).toBe(true);
    expect(run.resolvedRooms).toContain(cache.id);
    expect(ctl.dispatch(CMD.CLAIM_CACHE).ok).toBe(false);
    expect(validateRun(run)).toEqual([]);
  });
});

describe('save schema 3 + Phase 02 migration', () => {
  it('a Phase 02 active-combat save migrates: HP/turn/intent/piles kept, parts initialised fresh, no retroactive loot', async () => {
    const s = setup('sh_m01', 'MIG2');
    s.ctl.dispatch(CMD.PLAY_CARD, { uid: s.c.piles.hand.find((u) => s.c.cards[u].defId === 'tl_patch') || give(s.c, 'tl_patch') });
    // Build the exact Phase 02 (schema 2) shape from this run.
    const p = createProfile(1);
    const r2 = JSON.parse(JSON.stringify(s.run));
    delete r2.inventory; delete r2.pendingLoot; delete r2.caches; r2.v = 2;
    for (const e of r2.combat.enemies) delete e.parts;
    delete r2.combat.salvage; delete r2.combat.rng.card; delete r2.combat.player.nextTurn; delete r2.combat.openingDraw;
    p.run = r2;
    const be = new MemoryBackend();
    await be.set('profile:slotA', JSON.stringify({ magic: 'TFW-SAVE', schema: 2, content: 'p02.1', revision: 7, savedAt: 0, checksum: checksumOf(p), payload: p }));
    const sm = new SaveManager({ backends: [be], schemaVersion: 5, contentVersion: 't', validatePayload: validateProfile });
    await sm.init();
    const l = await sm.load();
    expect(l.status).toBe('ok');
    expect(l.migratedFrom).toBe(2);
    const m = l.payload.run;
    expect(m.combat.turn).toBe(s.c.turn);
    expect(m.combat.enemies.map((e) => [e.hp, e.intent])).toEqual(s.c.enemies.map((e) => [e.hp, e.intent]));
    expect(m.combat.piles).toEqual(s.c.piles);
    expect(m.combat.enemies.every((e) => e.parts.length === 3 && e.parts.every((pp) => pp.state === 'active' && pp.durability === pp.maxDurability))).toBe(true);
    expect(m.combat.salvage).toEqual([]);
    expect(m.inventory.slots.every((x) => x === null)).toBe(true);
    // and it plays on
    const ctl = new GameController({ run: m, events: new EventBus() });
    expect(ctl.dispatch(CMD.END_TURN).ok).toBe(true);
  });

  it('same deterministic state hash after a save/load round trip mid-combat', async () => {
    const s = setup('sh_l02', 'HASH');
    const p = createProfile(1); p.run = s.run;
    const sm = new SaveManager({ backends: [new MemoryBackend()], schemaVersion: 5, contentVersion: 't', validatePayload: validateProfile });
    await sm.init();
    s.c.player.energy = 9;
    s.ctl.dispatch(CMD.PLAY_CARD, { uid: give(s.c, 'tl_pick_seam'), part: s.c.enemies[1].parts[0].pid });
    await sm.save(p);
    const l = await sm.load();
    expect(hashObject(l.payload.run)).toBe(hashObject(s.run));
    const a = new GameController({ run: l.payload.run, events: new EventBus() });
    a.dispatch(CMD.END_TURN);
    s.ctl.dispatch(CMD.END_TURN);
    expect(hashObject(l.payload.run)).toBe(hashObject(s.run));
  });
});

void findPart;
