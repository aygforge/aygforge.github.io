// Deck & hand lifecycle contracts (from the Phase 03 suite; Phase 06.1 removed its part/Satchel sections,
// which are covered by phase061.test.js).
import { describe, it, expect } from 'vitest';
import { createRun, validateRun } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { startCombat, validatePlay, intentPreview, validateCombat } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { hashObject } from '../../src/core/hash.js';
import { getMove } from '../../src/enemies/enemyRegistry.js';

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

describe('A. dynamic deck & hand lifecycle', () => {
  it('playing cards never refills the hand; hand size is the real state (5 -> 4 -> 3)', () => {
    const { run, c, ctl } = setup('sh_e02');
    expect(c.piles.hand.length).toBe(5);
    c.player.energy = 9;
    const playable = () => c.piles.hand.find((u) => validatePlay(run, tailor, u, ['enemy', 'enemy_or_part'].includes(c.cards[u].defId === 'tl_pick_seam' ? 'x' : 'enemy') ? null : null).ok);
    let n = 5;
    for (const u of [...c.piles.hand]) {
      const def = c.cards[u].defId;
      const args = ['tl_pick_seam', 'tl_snip', 'tl_running_stitch'].includes(def) ? { target: c.enemies[0].uid } : {};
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
      const args = ['tl_pick_seam', 'tl_snip', 'tl_running_stitch'].includes(d) ? { target: c.enemies[0].uid } : {};
      ctl.dispatch(CMD.PLAY_CARD, { uid: u, ...args });
    }
    if (c.status === 'active') expect(c.piles.hand.length).toBe(0);
    while (c.piles.hand.length < 10) give(c, 'tl_patch');
    expect(validateCombat(run)).toEqual([]);
  });
});
