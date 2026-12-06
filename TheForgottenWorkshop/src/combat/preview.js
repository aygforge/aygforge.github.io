// Damage/salvage preview for drag targeting. Plays the card on a deep CLONE of the run through the
// real CombatService/EffectResolver, then diffs. The real state and its RNG streams are untouched,
// and preview == resolution by construction (same code path).
import { playCard } from './combatService.js';
import { findPart } from '../salvage/partRules.js';
import { stacks } from './statusRules.js';

const marksOf = (p) => stacks(p?.statuses, 'carve_mark');

export function previewPlay(run, character, uid, targetId, partId = null) {
  if (!run?.combat) return null;
  const clone = JSON.parse(JSON.stringify(run));
  const r = playCard(clone, character, uid, targetId, partId);
  if (!r.ok) return { ok: false, reason: r.reason };
  const out = { ok: true, enemies: [], parts: [], player: {}, victory: clone.combat.status === 'victory' };
  for (const e0 of run.combat.enemies) {
    const e1 = clone.combat.enemies.find((x) => x.uid === e0.uid);
    if (e1.hp !== e0.hp || e1.block !== e0.block || e1.alive !== e0.alive) {
      out.enemies.push({ uid: e0.uid, hpLoss: e0.hp - e1.hp, blockLoss: e0.block - e1.block, lethal: e0.alive && !e1.alive });
    }
    for (const p0 of e0.parts || []) {
      const p1 = e1.parts.find((x) => x.pid === p0.pid);
      if (p1.durability !== p0.durability || p1.progress !== p0.progress || p1.state !== p0.state || p1.exposed !== p0.exposed || p1.loose !== p0.loose || p1.secured !== p0.secured || marksOf(p1) !== marksOf(p0)) {
        const hit = r.events.find((ev) => ev.type === 'part:damaged' && ev.pid === p0.pid);
        out.parts.push({
          pid: p0.pid, enemy: e0.uid, partId: p0.partId,
          durabilityLoss: p0.durability - p1.durability, durability: p1.durability, maxDurability: p1.maxDurability,
          progressGain: p1.progress - p0.progress, progress: p1.progress, resistance: p1.resistance,
          weak: !!hit?.weak, exposedBonus: !!(hit?.exposed || r.events.find((ev) => ev.type === 'part:dismantled' && ev.pid === p0.pid)?.exposed),
          breaks: p0.state === 'active' && p1.state === 'broken', removes: p0.state !== 'removed' && p1.state === 'removed',
          secureBlocked: r.events.some((ev) => ev.type === 'part:secure_blocked' && ev.pid === p0.pid),
          marks: marksOf(p0), marksAfter: marksOf(p1),
        });
      }
    }
  }
  // Phase 06: character resource / Program Queue / Mechanism deltas come from the same clone.
  const res = run.combat.rules.resource || 'thread';
  const q0 = new Set((run.combat.player.program || []).map((e) => e.id));
  out.player = {
    blockGain: clone.combat.player.block - run.combat.player.block, hpLoss: run.player.hp - clone.player.hp,
    threadDelta: (clone.combat.player.thread || 0) - (run.combat.player.thread || 0),
    res, resDelta: (clone.combat.player[res] || 0) - (run.combat.player[res] || 0), resAfter: clone.combat.player[res] || 0,
    programAdded: (clone.combat.player.program || []).filter((e) => !q0.has(e.id)).map((e) => ({ id: e.id, delay: e.delay, trigger: e.trigger, target: e.target })),
    programFired: r.events.filter((ev) => ev.type === 'program:executed').length,
    programFizzled: r.events.filter((ev) => ev.type === 'program:fizzled').length,
    programCancelled: r.events.filter((ev) => ev.type === 'program:cancelled').length,
    mechanism: run.combat.player.mechanism?.state !== clone.combat.player.mechanism?.state ? clone.combat.player.mechanism?.state || null : null,
  };
  return out;
}

export { findPart };
