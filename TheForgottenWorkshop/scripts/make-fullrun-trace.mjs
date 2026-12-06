// Produce a successful full-biome command trace with the production GameController (Node), for the
// browser runtime replays. Searches seeds deterministically and writes the first completing run.
//   TFW_STRATEGY  bot strategy (default body_rush)
//   TFW_TRACE_OUT output file (default tests/output/fullrun_trace.json)
//   TFW_REQUIRE   comma-separated persistence checkpoints (tests/fixtures/replayCheckpoints.js) that
//                 the trace must pass through, e.g. boss_part_removed,boss_perfect_order_pending
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from './lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const strategy = process.env.TFW_STRATEGY || 'body_rush';
const outFile = process.env.TFW_TRACE_OUT || 'tests/output/fullrun_trace.json';
const required = (process.env.TFW_REQUIRE || '').split(',').filter(Boolean);
const prefix = process.env.TFW_SEED_PREFIX || 'RPL';
const start = +(process.env.TFW_SEED_START || 0); // resume the deterministic search at a known seed (fewer bot runs)
let tried = 0;
await withViteNode(root, async (load) => {
  const { playFullRun } = await load('/tests/sim/fullRunBot.js');
  const { createRun } = await load('/src/core/runState.js');
  const { GameController, CMD } = await load('/src/core/commands.js');
  const { EventBus } = await load('/src/core/events.js');
  const { checkpointsOf } = await load('/tests/fixtures/replayCheckpoints.js');
  // independent re-execution of the recorded commands: proves the trace alone reproduces the run
  const replay = (seed, commands) => {
    const run = createRun({ seed, now: 1 });
    const ctl = new GameController({ run, events: new EventBus() });
    const MAP = { forward: CMD.FORWARD, back: CMD.BACK, turn_left: CMD.TURN_LEFT, turn_right: CMD.TURN_RIGHT, interact: CMD.INTERACT, end_turn: CMD.END_TURN, claim_materials: CMD.CLAIM_MATERIALS, leave_materials: CMD.LEAVE_MATERIALS, skip_reward: CMD.SKIP_REWARD, claim_cache: CMD.CLAIM_CACHE, rest: CMD.REST };
    const seen = {};
    commands.forEach(([name, ...a], i) => {
      if (name === 'play') ctl.dispatch(CMD.PLAY_CARD, { uid: a[0], target: a[1], part: a[2] });
      else if (name === 'choose_reward') ctl.dispatch(CMD.CHOOSE_REWARD, { index: a[0] });
      else if (name === 'event_choose') ctl.dispatch(CMD.EVENT_CHOOSE, { option: a[0] });
      else if (name === 'discard') ctl.dispatch(CMD.DISCARD_MATERIAL, { slot: a[0], qty: a[1], confirmed: true });
      else if (name === 'claim_pending') ctl.dispatch(CMD.CLAIM_PENDING, { id: a[0] });
      else ctl.dispatch(MAP[name]);
      for (const k of checkpointsOf(run)) if (!(k in seen)) seen[k] = i + 1;
    });
    return { run, seen };
  };
  for (let i = start; i < start + 400; i++) {
    const seed = `${prefix}-${i}`;
    const r = playFullRun(seed, strategy);
    tried++;
    if (!r.completed) continue;
    const { run, seen } = replay(seed, r.trace.commands);
    if (!run.ledgers.biomes.storage_halls) throw new Error(`trace for ${seed} does not reproduce the completion`);
    if (process.env.TFW_DIAG) console.log(seed, Object.keys(seen).filter((k) => k.startsWith("boss")).join(","));
    if (required.some((k) => !(k in seen))) continue;
    const out = { seed, strategy, commands: r.trace.commands, checkpoints: seen, summary: { hp: r.hp, deck: r.deck, combats: r.combats.map((c) => `${c.enc}:${c.result}`), steps: r.steps } };
    fs.mkdirSync(path.dirname(path.join(root, outFile)), { recursive: true });
    fs.writeFileSync(path.join(root, outFile), JSON.stringify(out));
    console.log(JSON.stringify({ seed, strategy, botRunsTried: tried, commands: out.commands.length, checkpoints: seen, hp: r.hp }));
    return;
  }
  throw new Error('no completing seed found');
});
