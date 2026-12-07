// Phase 07 encounter pacing probe (both biomes) (NOT a full run): each encounter is started directly from a fresh
// run (starter deck, full HP, no equipment) and fought by the full-run bot's combat policy through the
// production CombatService. Measures turns-to-kill and HP lost per encounter context so pacing targets
// (easy 2-4, standard 3-6, multi 4-8, elite 7-12, boss 10-18 turns) can be checked without spending
// the full-run budget. A starter deck is weaker than a mid-run deck, so elite/boss numbers here are an
// upper bound on turns. Output: tests/output/p07_encounter_probe.json
// Run: node scripts/p07/encounter-probe.mjs [seedsPerEncounter=3]
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from '../lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const N = Number(process.argv[2] || 3);
const ONLY = process.argv[3] || null; // e.g. assembly_floor
await withViteNode(root, async (load) => {
  const { createRun } = await load('/src/core/runState.js');
  const { startCombat } = await load('/src/combat/combatService.js');
  const { getCharacter } = await load('/src/core/contentRegistry.js');
  const { ENCOUNTERS } = await load('/src/enemies/enemyRegistry.js');
  const { GameController } = await load('/src/core/commands.js');
  const { EventBus } = await load('/src/core/events.js');
  const { fightCombat } = await load('/tests/sim/fullRunBot.js');
  const rows = [];
  for (const ch of ['tailor', 'clockmaker', 'carver']) {
    for (const enc of ENCOUNTERS.values()) {
      if (ONLY && enc.biome !== ONLY) continue;
      for (let i = 0; i < N; i++) {
        const run = createRun({ seed: `PROBE-${i}`, character: ch, now: 1 });
        const ctl = new GameController({ run, events: new EventBus() });
        const room = ctl.topology.rooms.find((r) => r.kind === (enc.context === 'normal' ? 'combat' : enc.context)) || ctl.topology.rooms[1];
        startCombat(run, getCharacter(ch), { roomId: room.id, encounterId: enc.id, entryPose: { ...run.pose } });
        const hp0 = run.player.hp;
        const st = fightCombat(ctl, 'adaptive_hybrid', { commands: [] });
        const prim = run.combat.enemies.filter((e) => e.primary !== false);
        rows.push({ ch, biome: enc.biome, enc: enc.id, context: enc.context, tier: enc.tier || null, size: enc.enemies.length, result: st, turns: run.combat.turn, hpLost: hp0 - run.player.hp,
          disruptions: prim.reduce((n, e) => n + (e.disruptions || 0), 0), disabled: prim.reduce((n, e) => n + e.mechs.filter((m) => m.state === 'disabled').length, 0), salvage: prim.reduce((n, e) => n + (e.salvage || 0), 0) });
      }
    }
  }
  const avg = (xs) => (xs.length ? +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : 0);
  const cls = (r) => `${r.biome === 'assembly_floor' ? 'AF' : 'SH'}:` + (r.context !== 'normal' ? r.context : r.size > 1 ? 'multi' : r.tier === 'early' ? 'easy' : 'standard');
  const groups = {};
  for (const r of rows) (groups[cls(r)] = groups[cls(r)] || []).push(r);
  const summary = Object.fromEntries(Object.entries(groups).map(([k, rs]) => [k, { n: rs.length, wins: rs.filter((r) => r.result === 'victory').length, avgTurns: avg(rs.filter((r) => r.result === 'victory').map((r) => r.turns)), minTurns: Math.min(...rs.map((r) => r.turns)), maxTurns: Math.max(...rs.map((r) => r.turns)), avgHpLost: avg(rs.map((r) => r.hpLost)), avgDisrupt: avg(rs.map((r) => r.disruptions)), avgSalvage: avg(rs.map((r) => r.salvage)) }]));
  const byEnc = {};
  for (const r of rows) { const e = (byEnc[r.enc] = byEnc[r.enc] || { cls: cls(r), turns: [], hp: [], wins: 0, n: 0 }); e.n++; e.wins += r.result === 'victory'; e.turns.push(r.turns); e.hp.push(r.hpLost); }
  for (const e of Object.values(byEnc)) { e.avgTurns = avg(e.turns); e.avgHp = avg(e.hp); delete e.turns; delete e.hp; }
  fs.mkdirSync(path.join(root, 'tests/output'), { recursive: true });
  fs.writeFileSync(path.join(root, 'tests/output/p07_encounter_probe.json'), JSON.stringify({ note: 'Encounter probes (not full runs): starter deck, full HP, no equipment, adaptive_hybrid combat policy.', seedsPerEncounter: N, summary, byEncounter: byEnc, rows }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
  for (const [k, e] of Object.entries(byEnc)) console.log(k.padEnd(28), e.cls.padEnd(8), `win ${e.wins}/${e.n}`, 'turns', e.avgTurns, 'hp', e.avgHp);
});
