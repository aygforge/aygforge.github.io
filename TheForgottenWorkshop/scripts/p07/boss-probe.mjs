// Phase 07 elite/boss probe (NOT a full run): loads the real save envelopes exported at turn 1 of the
// elite/boss fight by the balance matrix (tests/output/p07_{matrix|targeted}_{biome}_{ctx}_{char}_{strategy}.json) and re-fights
// ONLY that encounter with the same bot policy, K times with different combat shuffles (the combat RNG
// streams are re-derived per variant; variant 0 is the original). Used to test a tuning change before spending targeted full runs.
// Run: node scripts/p07/boss-probe.mjs [boss|elite] [variants=5] [biome=assembly_floor]
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from '../lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const ctx = process.argv[2] || 'boss';
const K = Number(process.argv[3] || 5);
const biome = process.argv[4] || 'assembly_floor';
const LABELS = ['matrix', 'targeted'];
await withViteNode(root, async (load) => {
  const { GameController } = await load('/src/core/commands.js');
  const { EventBus } = await load('/src/core/events.js');
  const { fightCombat } = await load('/tests/sim/fullRunBot.js');
  const { SaveManager } = await load('/src/save/saveManager.js');
  const { MemoryBackend } = await load('/src/save/backends.js');
  const { validateProfile } = await load('/src/save/profile.js');
  const { SCHEMA_VERSION, CONTENT_VERSION } = await load('/src/core/contentRegistry.js');
  const { Rng, deriveSeed } = await load('/src/core/rng.js');
  const { getEnemyDef: getEnemy } = await load('/src/enemies/enemyRegistry.js');
  const sm = new SaveManager({ backends: [new MemoryBackend()], schemaVersion: SCHEMA_VERSION, contentVersion: CONTENT_VERSION, validatePayload: validateProfile });
  await sm.init();
  const rows = [];
  for (const label of LABELS) for (const f of fs.readdirSync(path.join(root, 'tests/output')).filter((x) => x.startsWith(`p07_${label}_${biome}_${ctx}_`))) {
    const [ch, ...rest] = f.replace('.json', '').slice(`p07_${label}_${biome}_${ctx}_`.length).split('_');
    const strategy = rest.join('_') + (label === 'matrix' ? '' : `@${label}`);
    const text = fs.readFileSync(path.join(root, 'tests/output', f), 'utf8');
    for (let v = 0; v < K; v++) {
      const imp = sm.parseImport(text);
      if (!imp.ok) throw new Error(`${f}: ${imp.error}`);
      const run = imp.payload.run;
      if (v > 0) for (const k of Object.keys(run.combat.rng)) run.combat.rng[k] = new Rng(deriveSeed(`${run.seed}#probe${v}`, k)).getState();
      // What-if (probe only): PROBE_PRIMARY_HP overrides the primary enemy's HP to test an HP change
      // before editing data; the shipped value comes from data/enemies/*.json.
      if (process.env.PROBE_PRIMARY_HP) { const e = run.combat.enemies.find((x) => x.primary !== false); e.maxHp = e.hp = Number(process.env.PROBE_PRIMARY_HP); }
      // The snapshot froze the enemies' HP at turn 1; re-apply the CURRENT data HP so a data change is probed.
      else for (const e of run.combat.enemies) { const d = getEnemy(e.defId); if (d && e.hp === e.maxHp) e.maxHp = e.hp = d.baseHP; }
      const ctl = new GameController({ run, events: new EventBus() });
      const hp0 = run.player.hp;
      const st = fightCombat(ctl, strategy, { commands: [] });
      const boss = run.combat.enemies.find((x) => x.primary !== false);
      rows.push({ ch, strategy, v, result: st, bossHpLeft: boss ? boss.hp : null, phase: boss?.phase ?? null, turns: run.combat.turn, hp0, hpLost: hp0 - run.player.hp, maxHp: run.player.maxHp });
    }
  }
  const by = {};
  for (const r of rows) (by[`${r.ch}:${r.strategy}`] = by[`${r.ch}:${r.strategy}`] || []).push(r);
  for (const [k, rs] of Object.entries(by)) {
    const w = rs.filter((r) => r.result === 'victory');
    console.log(k.padEnd(30), `hp0 ${rs[0].hp0}/${rs[0].maxHp}`, `win ${w.length}/${rs.length}`, 'turns', rs.map((r) => r.turns).join(','), 'hpLost', rs.map((r) => r.hpLost).join(','), 'bossLeft', rs.map((r) => r.bossHpLeft).join(','));
  }
  fs.writeFileSync(path.join(root, `tests/output/p07_probe_${biome}_${ctx}.json`), JSON.stringify({ note: `${ctx} probe from exported saves (not full runs)`, K, rows }, null, 1));
});
