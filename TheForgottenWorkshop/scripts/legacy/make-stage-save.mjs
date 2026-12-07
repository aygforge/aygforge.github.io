// Dev/QA helper: replay a recorded full-run trace in Node with the production GameController until
// a chosen combat context starts, then export a real save envelope (no state is edited by hand).
// Usage: node scripts/make-stage-save.mjs <context:boss|elite> <outFile> [phase] [minSupports]  (TFW_TRACE = trace file)
// Prints one JSON line; traceIndex = number of trace commands replayed (continuation point when no
// passive turns were added).
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from './lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [ctxWanted = 'boss', outFile = 'tests/output/stage_save.json', phaseWanted = '1', minSupports = '0'] = process.argv.slice(2);
const trace = JSON.parse(fs.readFileSync(path.join(root, process.env.TFW_TRACE || 'tests/fixtures/traces/fullrun_body_rush.json'), 'utf8'));
await withViteNode(root, async (load) => {
  const { createRun } = await load('/src/core/runState.js');
  const { GameController, CMD } = await load('/src/core/commands.js');
  const { EventBus } = await load('/src/core/events.js');
  const { SaveManager } = await load('/src/save/saveManager.js');
  const { MemoryBackend } = await load('/src/save/backends.js');
  const { createProfile, validateProfile } = await load('/src/save/profile.js');
  const { SCHEMA_VERSION, CONTENT_VERSION } = await load('/src/core/contentRegistry.js');
  const run = createRun({ seed: trace.seed, now: 1 });
  const ctl = new GameController({ run, events: new EventBus() });
  const MAP = { forward: CMD.FORWARD, back: CMD.BACK, turn_left: CMD.TURN_LEFT, turn_right: CMD.TURN_RIGHT, interact: CMD.INTERACT, end_turn: CMD.END_TURN, claim_materials: CMD.CLAIM_MATERIALS, leave_materials: CMD.LEAVE_MATERIALS, skip_reward: CMD.SKIP_REWARD, claim_cache: CMD.CLAIM_CACHE, rest: CMD.REST };
  let n = 0;
  for (const [name, ...a] of trace.commands) {
    if (run.combat?.context === ctxWanted && run.combat.status === 'active' && String(run.combat.enemies[0].phase || 1) === phaseWanted) break;
    n++;
    if (name === 'play') ctl.dispatch(CMD.PLAY_CARD, { uid: a[0], target: a[1], part: a[2] });
    else if (name === 'choose_reward') ctl.dispatch(CMD.CHOOSE_REWARD, { index: a[0] });
    else if (name === 'event_choose') ctl.dispatch(CMD.EVENT_CHOOSE, { option: a[0] });
    else if (name === 'discard') ctl.dispatch(CMD.DISCARD_MATERIAL, { slot: a[0], qty: a[1], confirmed: true });
    else if (name === 'claim_pending') ctl.dispatch(CMD.CLAIM_PENDING, { id: a[0] });
    else ctl.dispatch(MAP[name]);
  }
  // For staging/perf captures with N living supports: once the fight is reached, keep ending turns
  // (a passive player — real commands only) until enough supports are on the field.
  let extra = 0;
  for (let k = 0; k < 20 && run.combat?.context === ctxWanted && run.combat.status === 'active' && run.combat.enemies.filter((e) => e.primary === false && e.alive).length < Number(minSupports); k++) { ctl.dispatch(CMD.END_TURN); extra++; }
  const sm = new SaveManager({ backends: [new MemoryBackend()], schemaVersion: SCHEMA_VERSION, contentVersion: CONTENT_VERSION, validatePayload: validateProfile });
  await sm.init();
  const profile = createProfile();
  profile.run = run;
  fs.writeFileSync(path.join(root, outFile), sm.exportText(profile));
  console.log(JSON.stringify({ traceIndex: n, passiveTurns: extra, context: run.combat?.context, turn: run.combat?.turn, phase: run.combat?.enemies[0].phase, supports: run.combat?.enemies.filter((e) => e.primary === false && e.alive).length }));
});
