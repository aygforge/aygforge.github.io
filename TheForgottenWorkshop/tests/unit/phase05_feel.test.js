// Phase 05 · B/A: smart target preview (data-driven tactical consequences, no mutation / RNG) and the
// salvage onboarding reducer.
import { describe, it, expect } from 'vitest';
import { createRun } from '../../src/core/runState.js';
import { createParts } from '../../src/salvage/partRules.js';
import { partConsequences, buildSmartPreview } from '../../src/combat/smartPreview.js';
import { previewPlay } from '../../src/combat/preview.js';
import { startCombat } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { advanceTutorial, shouldStartTutorial, TUTORIAL_STEPS } from '../../src/ui/salvageTutorial.js';

const enemyOf = (defId, over = {}) => ({ uid: 'e1', defId, alive: true, hp: 50, maxHp: 50, block: 0, flags: {}, parts: createParts(defId, 'e1'), ...over });

describe('Phase 05 smart preview — tactical consequences come from part data', () => {
  it('Making Core: breaking it drops Perfect Order to 16; removing it disables Perfect Order and interrupts it', () => {
    const k = enemyOf('grand_toy_keeper', { flags: { perfect_order: true } });
    const br = partConsequences(k, 'keeper_core', 'broken', { currentMove: 'perfect_order_execute' });
    expect(br).toContainEqual(expect.objectContaining({ move: 'perfect_order_execute', kind: 'damage', from: 20, to: 16, current: true }));
    const rm = partConsequences(k, 'keeper_core', 'removed');
    expect(rm.filter((c) => c.kind === 'disabled').map((c) => c.move).sort()).toEqual(['perfect_order_execute', 'perfect_order_prepare']);
    expect(rm).toContainEqual(expect.objectContaining({ kind: 'interrupt', current: true }));
  });
  it('Bell: breaking sets the summon cooldown; Wind-up Duck key removal interrupts the wind-up', () => {
    const k = enemyOf('grand_toy_keeper');
    expect(partConsequences(k, 'keeper_bell', 'broken')).toContainEqual(expect.objectContaining({ kind: 'cooldown', move: 'bell_summon', to: 4 }));
    expect(partConsequences(k, 'keeper_bell', 'removed')).toContainEqual(expect.objectContaining({ kind: 'disabled', move: 'bell_summon' }));
    const duck = enemyOf('windup_duck', { flags: { wound: true } });
    const rm = partConsequences(duck, 'duck_key', 'removed', { currentMove: 'release' });
    expect(rm).toContainEqual(expect.objectContaining({ kind: 'disabled', move: 'release', current: true }));
    expect(rm).toContainEqual(expect.objectContaining({ kind: 'interrupt', current: true }));
    expect(partConsequences(duck, 'duck_feet', 'broken')).toContainEqual(expect.objectContaining({ kind: 'hits', move: 'waddle', from: 2, to: 1 }));
  });
  it('already-applied modifiers are not repeated (a broken part only shows what removal adds)', () => {
    const s = enemyOf('wooden_sentry');
    s.parts.find((p) => p.partId === 'sentry_shield').state = 'broken';
    const rm = partConsequences(s, 'sentry_shield', 'removed');
    expect(rm).toContainEqual(expect.objectContaining({ kind: 'disabled', move: 'brace' }));
    expect(rm).toContainEqual(expect.objectContaining({ kind: 'loseStatus', status: 'splinters' }));
  });
  it('buildSmartPreview: body + part read-outs equal the real resolver result and mutate nothing', () => {
    const run = createRun({ seed: 'P05-SP', now: 1 });
    const tailor = getCharacter('tailor');
    startCombat(run, tailor, { roomId: 'x', encounterId: 'sh_e01', entryPose: run.pose });
    const c = run.combat;
    const snip = c.piles.hand.find((u) => c.cards[u].defId === 'tl_snip') || c.piles.draw.find((u) => c.cards[u].defId === 'tl_snip');
    if (!c.piles.hand.includes(snip)) { c.piles.draw.splice(c.piles.draw.indexOf(snip), 1); c.piles.hand.push(snip); }
    const e = c.enemies[0];
    const before = JSON.stringify(run);
    const pvb = previewPlay(run, tailor, snip, e.uid, null);
    const sb = buildSmartPreview(run, pvb, { kind: 'body', enemy: e.uid });
    expect(sb.body.hpLoss).toBeGreaterThan(0);
    expect(sb.body.hpAfter).toBe(e.hp - sb.body.hpLoss);
    const part = e.parts[0];
    const pvp = previewPlay(run, tailor, snip, e.uid, part.pid);
    const sp = buildSmartPreview(run, pvp, { kind: 'part', enemy: e.uid, part: part.pid }, { guidance: () => ({ broken: true, removed: false, pristine: false }) });
    expect(sp.part.partId).toBe(part.partId);
    expect(sp.part.durabilityLoss).toBe(part.durability - sp.part.durabilityAfter);
    expect(sp.body.hpLoss).toBe(0); // part-only hit: no body damage in the read-out
    expect(sp.part.tracked).toEqual({ broken: true, removed: false, pristine: false });
    expect(sp.part.lootBroken.length + sp.part.lootRemoved.length).toBeGreaterThan(0);
    expect(JSON.stringify(run)).toBe(before); // no mutation, RNG untouched, no rewards
  });
});

describe('Phase 05 salvage onboarding', () => {
  it('advances only on committed events of the active step, in order', () => {
    const dmg = { type: 'damage', source: 'player', target: 'e1' };
    expect(advanceTutorial(0, [{ type: 'part:damaged' }])).toBe(0); // must hit the body first
    expect(advanceTutorial(0, [dmg])).toBe(1);
    expect(advanceTutorial(1, [dmg])).toBe(1);
    expect(advanceTutorial(1, [{ type: 'part:damaged' }])).toBe(2);
    expect(advanceTutorial(2, [{ type: 'part:dismantled' }])).toBe(TUTORIAL_STEPS.length);
    expect(advanceTutorial(0, [dmg, { type: 'part:broken' }, { type: 'part:removed' }])).toBe(3);
    expect(advanceTutorial(0, [{ type: 'damage', source: 'player', target: 'player' }])).toBe(0);
  });
  it('starts only in the first normal combat and never again once completed/skipped', () => {
    expect(shouldStartTutorial({ tutorials: {} }, { context: 'normal' })).toBe(true);
    expect(shouldStartTutorial({ tutorials: {} }, { context: 'elite' })).toBe(false);
    expect(shouldStartTutorial({ tutorials: { salvage: { state: 'skipped' } } }, { context: 'normal' })).toBe(false);
    expect(shouldStartTutorial({ tutorials: { salvage: { state: 'completed' } } }, { context: 'normal' })).toBe(false);
  });
});
