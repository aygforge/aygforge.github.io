// npm run balance:p06 — Phase 06 full-run balance matrix through the PRODUCTION GameController.
// Budget (Phase 06 brief): 18 full runs = 3 artisans × (2 Body Rush + 2 Defensive + 2 artisan build).
// TFW_TARGETED="carver:artisan_build:FULL-7,..." runs at most 6 extra targeted runs (appended, tagged).
// No debug HP, free materials, infinite energy or fake equipment: bots issue only player commands.
// Output: tests/output/fullrun_balance_p06.json (raw per-run + per-character aggregates).
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from './lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = process.env.TFW_OUT || 'fullrun_balance_p06.json';
const CHARS = ['tailor', 'clockmaker', 'carver'];
const PLAN = [['body_rush', 'FULL-0'], ['body_rush', 'FULL-1'], ['defensive', 'FULL-0'], ['defensive', 'FULL-1'], ['artisan_build', 'FULL-0'], ['artisan_build', 'FULL-1']];
const targeted = (process.env.TFW_TARGETED || '').split(',').filter(Boolean).map((x) => x.split(':'));
if (targeted.length > 6) throw new Error('Phase 06 budget: at most 6 targeted runs');

const avg = (xs) => (xs.length ? +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : 0);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

await withViteNode(root, async (load) => {
  const { playFullRun } = await load('/tests/sim/fullRunBot.js');
  const t0 = Date.now();
  const runs = [];
  let prevNote = null;
  const one = (ch, strat, seed, tag) => {
    const r = playFullRun(seed, strat, ch);
    delete r.trace;
    r.tag = tag;
    runs.push(r);
    console.log(`${tag.padEnd(8)} ${ch.padEnd(10)} ${strat.padEnd(14)} ${seed}  ${r.completed ? 'COMPLETE' : 'defeat@' + r.defeatBy}  hp ${r.hp}  combats ${r.combats.length}  pristine ${r.quality.pristine || 0}  convP ${r.workshopOps.convertPristine || 0}  expand ${r.workshopOps.expand || 0}`);
  };
  if (process.env.TFW_APPEND === '1') {
    // targeted runs only: keep the already-executed matrix (never re-run it to stay inside the budget)
    const prev = JSON.parse(fs.readFileSync(path.join(root, 'tests/output', OUT), 'utf8'));
    prevNote = prev.note || null;
    for (const r of prev.runs) runs.push({ ...r, reachedBoss: r.reachedBoss ?? r.bossReachedHp != null, workshop: { equipped: r.equipped || [] }, mech: r.tag === 'matrix' && prev.matrixMechMeasured === false ? null : r.mech });
    if (runs.filter((r) => r.tag === 'targeted').length + targeted.length > 6) throw new Error('Phase 06 budget: at most 6 targeted runs in total');
  } else for (const ch of CHARS) for (const [strat, seed] of PLAN) one(ch, strat, seed, 'matrix');
  for (const [ch, strat, seed] of targeted) one(ch, strat, seed, 'targeted');

  const agg = (rs) => {
    const combats = rs.flatMap((r) => r.combats);
    const boss = combats.filter((c) => c.context === 'boss');
    const elite = combats.filter((c) => c.context === 'elite');
    const mm = rs.filter((r) => r.mech);
    const m = (k) => (mm.length ? avg(mm.map((r) => r.mech[k] || 0)) : 'n/a');
    return {
      runs: rs.length,
      completed: rs.filter((r) => r.completed).length,
      completionRate: +(rs.filter((r) => r.completed).length / (rs.length || 1)).toFixed(3),
      bossReached: rs.filter((r) => r.reachedBoss).length,
      bossWins: boss.filter((c) => c.result === 'victory').length,
      eliteWins: `${elite.filter((c) => c.result === 'victory').length}/${elite.length}`,
      avgHpAtBoss: avg(rs.filter((r) => r.reachedBoss).map((r) => r.bossReachedHp)),
      avgBossTurns: avg(boss.map((c) => c.turns)),
      avgCombatTurns: avg(combats.map((c) => c.turns)),
      avgHpLostPerCombat: avg(combats.map((c) => c.hpLost)),
      defeats: rs.filter((r) => r.defeatBy).map((r) => r.defeatBy),
      partsPerRun: { broken: avg(rs.map((r) => r.parts.broken || 0)), removed: avg(rs.map((r) => r.parts.removed || 0)) },
      qualityPerRun: { damaged: avg(rs.map((r) => r.quality.damaged || 0)), intact: avg(rs.map((r) => r.quality.intact || 0)), pristine: avg(rs.map((r) => r.quality.pristine || 0)) },
      pristine: { fromPrecisionDismantle: sum(rs.map((r) => r.quality.pristine || 0)), fromConversion: sum(rs.map((r) => r.workshopOps.convertPristine || 0)) },
      workshop: {
        visitsPerRun: avg(rs.map((r) => r.workshopVisits || 0)),
        convertsPerRun: avg(rs.map((r) => r.workshopOps.convert || 0)),
        expansionsPerRun: avg(rs.map((r) => r.workshopOps.expand || 0)),
        craftsPerRun: avg(rs.map((r) => r.workshopOps.craft || 0)),
        upgradesPerRun: avg(rs.map((r) => r.workshopOps.upgrade || 0)),
        modulesPerRun: avg(rs.map((r) => r.workshopOps.install || 0)),
        cardUpgradesPerRun: avg(rs.map((r) => r.workshopOps.card_upgrade || 0)),
        finalSatchel: avg(rs.map((r) => r.invCap)),
        equipped: rs.flatMap((r) => (r.workshop?.equipped || []).map((e) => e.defId)).reduce((o, k) => ((o[k] = (o[k] || 0) + 1), o), {}),
      },
      stepsPerRun: avg(rs.map((r) => r.steps)),
      lootLeftPerRun: avg(rs.map((r) => r.lootLeft || 0)),
      finalDeck: avg(rs.map((r) => r.deck)),
      mechanics: {
        programsSet: m('program:added'), programsFired: m('program:executed'), programsFizzled: m('program:fizzled'),
        jams: m('jams'), jamsPrevented: m('mechanism:guarded'), resourceGained: m('resGained'), resourceOverflow: m('resOverflow'),
        marksPlaced: m('part:marked'), marksSpent: m('part:marks_cleared'), keenPlays: m('keenPlays'), helpersSummoned: m('helper:summoned'),
      },
      cardPicks: Object.entries(rs.reduce((o, r) => { for (const [k, v] of Object.entries(r.cardPicks)) o[k] = (o[k] || 0) + v; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 12),
    };
  };
  const matrix = runs.filter((r) => r.tag === 'matrix');
  const out = {
    generatedAt: new Date().toISOString(),
    method: 'Greedy bots issuing only player commands through GameController (traversal, combat, rewards, salvage, caches, Safe Rooms, events, Workshop on their own salvage). No debug HP/cards/energy/materials/equipment. Turns are bot counts, not human play time.',
    budget: { matrixRuns: matrix.length, targetedRuns: runs.length - matrix.length, limit: '18 + max 6' },
    matrixMechMeasured: process.env.TFW_APPEND === '1' ? false : true,
    note: prevNote,
    wallMs: Date.now() - t0,
    byCharacter: Object.fromEntries(CHARS.map((ch) => [ch, { all: agg(matrix.filter((r) => r.character === ch)), byStrategy: Object.fromEntries(['body_rush', 'defensive', 'artisan_build'].map((s) => [s, agg(matrix.filter((r) => r.character === ch && r.strategy === s))])) }])),
    targeted: agg(runs.filter((r) => r.tag === 'targeted')),
    targetedByCharacter: Object.fromEntries(CHARS.map((ch) => [ch, agg(runs.filter((r) => r.tag === 'targeted' && r.character === ch))])),
    runs: runs.map((r) => ({ tag: r.tag, reachedBoss: r.reachedBoss, lootLeft: r.lootLeft || 0, character: r.character, strategy: r.strategy, seed: r.seed, completed: r.completed, status: r.status, hp: r.hp, defeatBy: r.defeatBy, combats: r.combats, quality: r.quality, parts: r.parts, workshopOps: r.workshopOps, workshopVisits: r.workshopVisits, steps: r.steps, invCap: r.invCap, deck: r.deck, mech: r.mech, bossReachedHp: r.bossReachedHp, cardPicks: r.cardPicks, equipped: r.workshop?.equipped || r.equipped || [] })),
  };
  fs.mkdirSync(path.join(root, 'tests/output'), { recursive: true });
  fs.writeFileSync(path.join(root, 'tests/output', OUT), JSON.stringify(out, null, 1));
  for (const ch of CHARS) { const a = out.byCharacter[ch].all; console.log(ch.padEnd(10), 'complete', `${a.completed}/${a.runs}`, 'boss', `${a.bossWins}/${a.bossReached}`, 'elite', a.eliteWins, 'hp@boss', a.avgHpAtBoss, 'pristine', JSON.stringify(a.pristine), 'mech', JSON.stringify(a.mechanics)); }
  console.log('wall', Math.round(out.wallMs / 1000), 's');
});
