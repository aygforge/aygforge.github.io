// Phase 07 full-run balance: two-biome runs (Storage Halls -> transition -> Assembly Floor) through the
// production GameController. This is the ONLY full-run script of Phase 07. Every execution of a run is
// appended to a persistent budget ledger (tests/output/p07_fullrun_budget.json); the script refuses to
// start a run once the absolute budget of 12 executions is spent (crashed / aborted runs count too).
// No debug HP, no free equipment, no free materials, no extra energy.
// Plan: per artisan 1 balanced (adaptive_hybrid) + 1 specialty (artisan_build) run = 6; at most 3
// targeted re-runs afterwards (pass them as a filter, e.g. `targeted tailor:adaptive_hybrid`).
// From the SAME executions it exports real save envelopes (SH boss, SH complete, AF entrance, AF elite,
// AF boss) for the browser suite and the boss probes; no extra runs.
// Usage: node scripts/balance-p07.mjs [label=matrix] [char:strategy[@seed],...]
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from './lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BUDGET = 12;
const ledgerPath = path.join(root, 'tests/output/p07_fullrun_budget.json');
const [label = 'matrix', filter = ''] = process.argv.slice(2);
const MATRIX = [];
for (const ch of ['tailor', 'clockmaker', 'carver']) { MATRIX.push([ch, 'adaptive_hybrid', 'P07-A']); MATRIX.push([ch, 'artisan_build', 'P07-B']); }
const plan = filter
  ? filter.split(',').map((x) => { const [cs, seed] = x.split('@'); const [ch, st] = cs.split(':'); return [ch, st, seed || 'P07-C']; })
  : MATRIX;

fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
const ledger = fs.existsSync(ledgerPath) ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8')) : { budget: BUDGET, executions: [] };
if (ledger.executions.length + plan.length > BUDGET) {
  console.error(`REFUSED: ${ledger.executions.length} of ${BUDGET} full-run executions already used; this plan needs ${plan.length}.`);
  process.exit(2);
}

await withViteNode(root, async (load) => {
  const { GameController } = await load('/src/core/commands.js');
  const { playFullRun } = await load('/tests/sim/fullRunBot.js');
  const { SaveManager } = await load('/src/save/saveManager.js');
  const { MemoryBackend } = await load('/src/save/backends.js');
  const { createProfile, validateProfile } = await load('/src/save/profile.js');
  const { SCHEMA_VERSION, CONTENT_VERSION } = await load('/src/core/contentRegistry.js');
  const sm = new SaveManager({ backends: [new MemoryBackend()], schemaVersion: SCHEMA_VERSION, contentVersion: CONTENT_VERSION, validatePayload: validateProfile });
  await sm.init();
  let snaps = {};
  const snap = (key, run) => { if (!snaps[key]) snaps[key] = JSON.parse(JSON.stringify(run)); };
  const orig = GameController.prototype.dispatch;
  GameController.prototype.dispatch = function (...a) {
    const r = orig.apply(this, a);
    const c = this.run.combat;
    if (c && c.status === 'active' && c.turn === 1 && (c.context === 'boss' || c.context === 'elite')) snap(`${this.run.biome}_${c.context}`, this.run);
    return r;
  };
  const runs = [];
  const t0 = Date.now();
  for (const [ch, strategy, seed] of plan) {
    // count the execution BEFORE it runs: a crash still spends budget
    ledger.executions.push({ n: ledger.executions.length + 1, label, character: ch, strategy, seed, at: new Date().toISOString(), result: 'started' });
    fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 1));
    const entry = ledger.executions[ledger.executions.length - 1];
    snaps = {};
    const t = Date.now();
    let r;
    try {
      r = playFullRun(seed, strategy, ch, { biomes: 2, onBiome: (run, what) => snap(what === 'entered' ? `${run.biome}_entrance` : `${run.biome}_${what}`, run) });
    } catch (e) {
      entry.result = 'crash: ' + e.message;
      fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 1));
      console.log(`${ch} ${strategy} CRASH ${e.stack}`);
      continue;
    }
    const ms = Date.now() - t;
    const done = r.biomesCompleted;
    entry.result = done.length === 2 ? 'both biomes complete' : r.status === 'defeated' || r.status === 'defeat' ? `defeat in ${r.biome} (${r.defeatBy})` : `stopped in ${r.biome}`;
    fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 1));
    const row = {
      character: ch, seed, strategy, biomesCompleted: done, status: r.status, defeatBy: r.defeatBy, finalBiome: r.biome, hp: r.hp, maxHp: r.workshop?.maxHp,
      perBiome: r.perBiome, transitionError: r.transitionError || null, doubleContinueRejected: r.doubleContinueRejected ?? null, prepVisits: r.prepVisits || 0,
      encounters: r.combats.map((x) => [x.biome, x.enc, x.result, x.turns, x.hpLost, x.disruptions, x.disabled, x.salvage]),
      materialsLeft: r.materialsLeft, workshopVisits: r.workshopVisits, workshopOps: r.workshopOps, workshop: r.workshop, events: r.events, mech: r.mech, steps: r.steps, commands: r.commands, ms,
    };
    runs.push(row);
    for (const [key, run] of Object.entries(snaps)) {
      const prof = createProfile(1); prof.run = run; prof.selectedCharacter = ch;
      fs.writeFileSync(path.join(root, `tests/output/p07_${label}_${key}_${ch}_${strategy}.json`), sm.exportText(prof));
    }
    const pb = r.perBiome.map((b) => `${b.biome === 'storage_halls' ? 'SH' : 'AF'}:${b.completed ? 'ok' : 'x'} hp ${b.hpIn}->${b.hpOut}/${b.maxHp} boss ${b.bossTurns ?? '-'}t(${b.bossResult ?? '-'}) mats ${b.materialsEarned}`).join(' | ');
    console.log(`${ch.padEnd(10)} ${strategy.padEnd(16)} ${seed} ${entry.result} :: ${pb} ${Math.round(ms / 1000)}s`);
  }
  const outPath = path.join(root, `tests/output/p07_balance_${label}.json`);
  fs.writeFileSync(outPath, JSON.stringify({ label, generatedAt: new Date().toISOString(), executions: runs.length, budgetUsed: ledger.executions.length, budget: BUDGET, note: 'Bot runs through the production GameController. Turn counts are bot turns, not human play time.', runs }, null, 1));
  console.log(`executions ${runs.length} in ${Math.round((Date.now() - t0) / 1000)} s; budget used ${ledger.executions.length}/${BUDGET}`);
});
