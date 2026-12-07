// Target preview for drag/tap targeting. Plays the card (or Belt mechanism) on a deep CLONE of the
// run through the real CombatService/EffectResolver, then diffs. The real state and its RNG streams
// are untouched, and preview == resolution by construction (same code path, same target UID).
import { playCard, useConsumable } from './combatService.js';
import { stacks } from './statusRules.js';

const marksOf = (e) => stacks(e?.statuses, 'carve_mark');

function diff(run, clone, r) {
  const out = { ok: true, enemies: [], player: {}, victory: clone.combat.status === 'victory' };
  for (const e0 of run.combat.enemies) {
    const e1 = clone.combat.enemies.find((x) => x.uid === e0.uid);
    const mechs = (e0.mechs || []).map((m0) => { const m1 = e1.mechs.find((x) => x.mid === m0.mid); return m1 && m1.state !== m0.state ? { mid: m0.mid, mechId: m0.mechId, from: m0.state, to: m1.state, turns: m1.turns } : null; }).filter(Boolean);
    const salvage = (e1.salvage || 0) - (e0.salvage || 0);
    const marks = marksOf(e1) - marksOf(e0);
    const intentTo = e1.intent?.moveId !== e0.intent?.moveId ? e1.intent?.moveId || null : null;
    if (e1.hp !== e0.hp || e1.block !== e0.block || e1.alive !== e0.alive || mechs.length || salvage || marks || intentTo) {
      out.enemies.push({ uid: e0.uid, hpLoss: e0.hp - e1.hp, blockLoss: e0.block - e1.block, lethal: e0.alive && !e1.alive, mechs, salvage, salvageAfter: e1.salvage || 0, marks, marksAfter: marksOf(e1), intentTo,
        noMechanism: r.events.some((ev) => ev.type === 'mechanism:none' && ev.enemy === e0.uid), blockedNoHit: r.events.some((ev) => ev.type === 'mechanism:blocked' && ev.enemy === e0.uid) });
    }
  }
  // Phase 06: character resource / Program Queue / Mechanism deltas come from the same clone.
  const res = run.combat.rules.resource || 'thread';
  const q0 = new Set((run.combat.player.program || []).map((e) => e.id));
  out.player = {
    blockGain: clone.combat.player.block - run.combat.player.block, hpLoss: run.player.hp - clone.player.hp,
    threadDelta: (clone.combat.player.thread || 0) - (run.combat.player.thread || 0),
    res, resDelta: (clone.combat.player[res] || 0) - (run.combat.player[res] || 0), resAfter: clone.combat.player[res] || 0,
    energyDelta: clone.combat.player.energy - run.combat.player.energy,
    programAdded: (clone.combat.player.program || []).filter((e) => !q0.has(e.id)).map((e) => ({ id: e.id, delay: e.delay, trigger: e.trigger, target: e.target })),
    programFired: r.events.filter((ev) => ev.type === 'program:executed').length,
    programFizzled: r.events.filter((ev) => ev.type === 'program:fizzled').length,
    programCancelled: r.events.filter((ev) => ev.type === 'program:cancelled').length,
    mechanism: run.combat.player.mechanism?.state !== clone.combat.player.mechanism?.state ? clone.combat.player.mechanism?.state || null : null,
  };
  return out;
}

export function previewPlay(run, character, uid, targetId) {
  if (!run?.combat) return null;
  const clone = JSON.parse(JSON.stringify(run));
  const r = playCard(clone, character, uid, targetId);
  if (!r.ok) return { ok: false, reason: r.reason };
  return diff(run, clone, r);
}

/** Belt mechanism preview: same clone pipeline as cards. */
export function previewBelt(run, character, uid, targetId) {
  if (!run?.combat) return null;
  const clone = JSON.parse(JSON.stringify(run));
  const r = useConsumable(clone, character, uid, targetId);
  if (!r.ok) return { ok: false, reason: r.reason };
  return diff(run, clone, r);
}
