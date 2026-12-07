// Phase 06.1 full-run balance matrix: 3 artisans x 4 strategies = 12 Storage Halls runs through the
// production GameController (the ONLY full-run script of this phase; every execution counts toward the
// 12–18 full-run budget). Shared representative seeds: every artisan plays the same (seed, strategy)
// pairs. From the SAME executions it also exports real save envelopes at the start of the elite and
// the boss fight (used by the browser suite; no extra runs).
// Usage: node scripts/balance-p061.mjs [label] [onlyChar:strategy,...]
//   label    output suffix (default 'matrix'); the targeted re-runs use e.g. 'targeted'
//   filter   e.g. carver:body_rush,carver:artisan_build  (targeted runs; still counted)
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from './lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [label = 'matrix', filter = ''] = process.argv.slice(2);
const PLAN = [['P061-A', 'body_rush'], ['P061-B', 'adaptive_hybrid'], ['P061-A', 'disrupt_salvage'], ['P061-B', 'artisan_build']];
const CHARS = ['tailor', 'clockmaker', 'carver'];
const want = filter ? new Set(filter.split(',')) : null;

await withViteNode(root, async (load) => {
  const { GameController } = await load('/src/core/commands.js');
  const { playFullRun } = await load('/tests/sim/fullRunBot.js');
  const { SaveManager } = await load('/src/save/saveManager.js');
  const { MemoryBackend } = await load('/src/save/backends.js');
  const { createProfile, validateProfile } = await load('/src/save/profile.js');
  const { SCHEMA_VERSION, CONTENT_VERSION } = await load('/src/core/contentRegistry.js');
  const sm = new SaveManager({ backends: [new MemoryBackend()], schemaVersion: SCHEMA_VERSION, contentVersion: CONTENT_VERSION, validatePayload: validateProfile });
  await sm.init();
  // Snapshot hook (read-only): the first state of each elite/boss fight of the current run.
  let snaps = {};
  const orig = GameController.prototype.dispatch;
  GameController.prototype.dispatch = function (...a) {
    const r = orig.apply(this, a);
    const c = this.run.combat;
    if (c && c.status === 'active' && c.turn === 1 && (c.context === 'boss' || c.context === 'elite') && !snaps[c.context]) snaps[c.context] = JSON.parse(JSON.stringify(this.run));
    return r;
  };
  const runs = [];
  const t0 = Date.now();
  for (const ch of CHARS) {
    for (const [seed, strategy] of PLAN) {
      if (want && !want.has(`${ch}:${strategy}`)) continue;
      snaps = {};
      const t = Date.now();
      const r = playFullRun(seed, strategy, ch);
      const ms = Date.now() - t;
      const combats = r.combats;
      const boss = combats.find((x) => x.context === 'boss');
      const elite = combats.find((x) => x.context === 'elite');
      const row = {
        character: ch, seed, strategy, completed: r.completed, status: r.status, defeatBy: r.defeatBy, hp: r.hp, maxHp: r.workshop?.maxHp,
        combats: combats.length, bossTurns: boss?.turns ?? null, bossResult: boss?.result ?? null, bossReachedHp: r.bossReachedHp, eliteTurns: elite?.turns ?? null, eliteResult: elite?.result ?? null,
        normalTurns: combats.filter((x) => x.context === 'normal').map((x) => x.turns), encounters: combats.map((x) => [x.enc, x.result, x.turns, x.hpLost, x.disruptions, x.disabled, x.salvage]),
        disruptions: combats.reduce((n, x) => n + (x.disruptions || 0), 0), disabled: combats.reduce((n, x) => n + (x.disabled || 0), 0), salvage: combats.reduce((n, x) => n + (x.salvage || 0), 0),
        materialsEarned: r.materials, materialsLeft: r.materialsLeft, workshopVisits: r.workshopVisits, workshopOps: r.workshopOps, workshop: r.workshop, mech: r.mech,
        steps: r.steps, commands: r.commands, ms,
      };
      runs.push(row);
      for (const [ctx, run] of Object.entries(snaps)) {
        const prof = createProfile(1); prof.run = run; prof.selectedCharacter = ch;
        const f = path.join(root, label === "matrix" ? `tests/output/p061_${ctx}_${ch}_${strategy}.json` : `tests/output/p061_${label}_${ctx}_${ch}_${strategy}.json`);
        fs.writeFileSync(f, sm.exportText(prof));
      }
      console.log(`${ch.padEnd(10)} ${strategy.padEnd(16)} ${seed} ${r.completed ? 'COMPLETE' : 'defeat@' + r.defeatBy} hp ${r.hp} combats ${combats.length} elite ${row.eliteTurns} boss ${row.bossTurns} (${row.bossResult}) disrupt ${row.disruptions} salvage ${row.salvage} ws ${r.workshopVisits} ${ms}ms`);
    }
  }
  const out = { label, generatedAt: new Date().toISOString(), executions: runs.length, plan: PLAN, note: 'Bot runs through the production GameController. Turn counts are bot turns, not human play time.', runs };
  fs.writeFileSync(path.join(root, `tests/output/p061_balance_${label}.json`), JSON.stringify(out, null, 1));
  console.log(`executions ${runs.length} in ${Math.round((Date.now() - t0) / 1000)} s`);
});
