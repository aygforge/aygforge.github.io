// Balance audit (Phase 03): three automated strategies on all 7 encounters, two decks.
// Writes tests/output/balance.json (consumed by the QA report). Bots play through the real
// GameController command pipeline; no rule is re-implemented here.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { createRun } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { startCombat, validatePlay, intentPreview } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { effectiveDef } from '../../src/cards/cardRegistry.js';
import { ENCOUNTERS } from '../../src/enemies/enemyRegistry.js';
import { partDef } from '../../src/salvage/partRules.js';

const tailor = getCharacter('tailor');
const N = 40;
const SALVAGE_KIT = ['tl_tailors_chalk', 'tl_unpick', 'tl_careful_cut'];

function bodyTarget(c) { return [...c.enemies].filter((e) => e.alive).sort((a, b) => a.hp - b.hp)[0]; }
function liveParts(c, filter) { return c.enemies.filter((e) => e.alive).flatMap((e) => e.parts.filter((p) => p.state !== 'removed' && filter(p, e)).map((p) => ({ p, e }))); }

/** Returns {uid, target, part} or null. */
function choose(run, strategy) {
  const c = run.combat;
  const incoming = c.enemies.reduce((n, e) => { const p = intentPreview(run, e.uid); return n + (p ? p.damage * p.hits : 0); }, 0);
  const cand = [];
  for (const uid of c.piles.hand) {
    const def = effectiveDef(c.cards[uid].defId, c.cards[uid].upgrade);
    const ops = def.effects.map((e) => e.op);
    const isBlock = ops.includes('block') || def.id === 'tl_mend';
    const isPartTool = ops.some((o) => ['dismantle', 'exposePart', 'loosenPart'].includes(o));
    const isAttack = ops.includes('damage');
    let score = 0, target = null, part = null;
    if (def.type === 'power' || def.id === 'tl_stitch_doll' || def.id === 'tl_spare_bobbin') score = 3;
    else if (isBlock && incoming > c.player.block) score = 2.2;
    else if (def.target === 'part' || (def.target === 'enemy_or_part' && strategy === 'part_break' && isAttack)) {
      if (strategy === 'dismantle' && isPartTool) {
        const opts = liveParts(c, (p) => p.state !== 'removed').sort((a, b) => (a.p.resistance - a.p.progress) - (b.p.resistance - b.p.progress));
        if (opts[0]) { part = opts[0].p.pid; score = 1.8; }
      } else if (strategy === 'part_break' && isAttack) {
        const opts = liveParts(c, (p) => p.state === 'active').sort((a, b) => a.p.durability - b.p.durability);
        if (opts[0]) { part = opts[0].p.pid; score = 1.6; }
      } else if (strategy === 'part_break' && isPartTool) {
        const opts = liveParts(c, (p) => p.state === 'active');
        if (opts[0]) { part = opts[0].p.pid; score = 0.6; }
      }
      if (!part && def.target === 'enemy_or_part' && isAttack) { target = bodyTarget(c)?.uid; score = 1; }
    } else if (def.target === 'enemy' || def.target === 'enemy_or_part') { target = bodyTarget(c)?.uid; score = isAttack ? 1.2 : 0.7; }
    else if (def.target === 'all_enemies') score = 1.3;
    else if (!isBlock) score = 0.5;
    else score = 0.4;
    if (score <= 0) continue;
    const v = validatePlay(run, tailor, uid, target, part);
    if (v.ok) cand.push({ uid, target, part, score });
  }
  cand.sort((a, b) => b.score - a.score);
  return cand[0] || null;
}

function simulate(encounterId, seed, strategy, extraCards) {
  const run = createRun({ seed, now: 1 });
  for (const [i, id] of extraCards.entries()) run.deck.push({ uid: `cx${i}`, defId: id, upgrade: 0, costMod: 0 });
  const ctl = new GameController({ run, events: new EventBus() });
  startCombat(run, tailor, { roomId: 'r_bal', encounterId, entryPose: run.pose });
  let energy = 0, actions = 0, guard = 0;
  while (run.combat.status === 'active' && guard++ < 80) {
    let pick;
    while (run.combat.status === 'active' && (pick = choose(run, strategy))) {
      const e0 = run.combat.player.energy;
      if (!ctl.dispatch(CMD.PLAY_CARD, { uid: pick.uid, target: pick.target, part: pick.part }).ok) break;
      energy += Math.max(0, e0 - run.combat.player.energy);
      actions++;
    }
    if (run.combat.status === 'active') ctl.dispatch(CMD.END_TURN);
  }
  const c = run.combat;
  const parts = c.enemies.flatMap((e) => e.parts);
  const out = { win: c.status === 'victory', turns: c.turn, hpLost: 72 - run.player.hp, energy, actions, broken: parts.filter((p) => p.state === 'broken').length, removed: parts.filter((p) => p.state === 'removed').length, mats: {}, q: { damaged: 0, intact: 0, pristine: 0 } };
  if (out.win) for (const { mat, qty } of run.pending.materials.bundle) { out.mats[mat] = (out.mats[mat] || 0) + qty; out.q[mat.split('_')[1]] += qty; }
  return out;
}

describe('balance audit: Body Rush vs Part Break vs Dismantle', () => {
  it('runs all strategies on all encounters and keeps Body Rush viable while salvage pays more', () => {
    const report = { method: `Greedy bots through GameController, ${N} seeds per encounter, full HP, deck = Tailor starter (+ salvage kit variant). Time = turns/actions; wall-clock not simulated.`, decks: {} };
    for (const [deckName, extra] of [['starter', []], ['starter+salvage_kit', SALVAGE_KIT]]) {
      report.decks[deckName] = {};
      for (const strategy of ['body_rush', 'part_break', 'dismantle']) {
        const per = {};
        for (const enc of [...ENCOUNTERS.values()].filter((e) => e.context === 'normal')) { // elite/boss: full-run sims (phase04)
          const rs = Array.from({ length: N }, (_, i) => simulate(enc.id, `BAL3-${enc.id}-${i}`, strategy, extra));
          const wins = rs.filter((r) => r.win);
          const avg = (k, set = rs) => +(set.reduce((n, r) => n + r[k], 0) / Math.max(1, set.length)).toFixed(2);
          const q = { damaged: 0, intact: 0, pristine: 0 };
          for (const r of wins) for (const k of Object.keys(q)) q[k] += r.q[k];
          per[enc.id] = {
            tier: enc.tier, enemies: enc.enemies.join('+'), winRate: +(wins.length / N).toFixed(3), avgTurns: avg('turns', wins), avgActions: avg('actions', wins), avgHpLost: avg('hpLost', wins), avgEnergy: avg('energy', wins),
            avgBroken: avg('broken', wins), avgRemoved: avg('removed', wins), avgMaterials: +(wins.reduce((n, r) => n + Object.values(r.mats).reduce((a, b) => a + b, 0), 0) / Math.max(1, wins.length)).toFixed(2),
            qualityPerWin: Object.fromEntries(Object.entries(q).map(([k, v]) => [k, +(v / Math.max(1, wins.length)).toFixed(2)])),
          };
        }
        report.decks[deckName][strategy] = per;
      }
    }
    fs.mkdirSync('tests/output', { recursive: true });
    fs.writeFileSync('tests/output/balance.json', JSON.stringify(report, null, 1));
    const S = report.decks.starter;
    const K = report.decks['starter+salvage_kit'];
    for (const r of Object.values(S.body_rush)) expect(r.winRate).toBeGreaterThanOrEqual(r.tier === 'late' ? 0.6 : 0.9); // Body Rush stays valid
    const mean = (set, k) => Object.values(set).reduce((n, r) => n + r[k], 0) / Object.values(set).length;
    // salvage yields more materials but costs time and HP/risk
    for (const deck of [S, K]) {
      expect(mean(deck.dismantle, 'avgMaterials')).toBeGreaterThan(mean(deck.body_rush, 'avgMaterials'));
      expect(mean(deck.part_break, 'avgMaterials')).toBeGreaterThan(mean(deck.body_rush, 'avgMaterials'));
      expect(mean(deck.dismantle, 'avgTurns')).toBeGreaterThanOrEqual(mean(deck.body_rush, 'avgTurns'));
    }
    expect(mean(K.dismantle, 'avgRemoved')).toBeGreaterThan(mean(K.body_rush, 'avgRemoved'));
    void partDef;
  }, 240000);
});
