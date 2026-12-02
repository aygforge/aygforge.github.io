// Produce a successful full-biome command trace with the production GameController (Node), for the
// browser runtime replay. Searches seeds deterministically; writes tests/output/fullrun_trace.json.
import fs from 'node:fs';
import path from 'node:path';
import { withViteNode } from './lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const strategy = process.env.TFW_STRATEGY || 'body_rush';
await withViteNode(root, async (load) => {
  const { playFullRun } = await load('/tests/sim/fullRunBot.js');
  for (let i = 0; i < 200; i++) {
    const seed = `RPL-${i}`;
    const r = playFullRun(seed, strategy);
    if (!r.completed) continue;
    const out = { seed, strategy, commands: r.trace.commands, summary: { hp: r.hp, deck: r.deck, combats: r.combats.map((c) => `${c.enc}:${c.result}`), steps: r.steps } };
    fs.mkdirSync(path.join(root, 'tests/output'), { recursive: true });
    fs.writeFileSync(path.join(root, 'tests/output/fullrun_trace.json'), JSON.stringify(out));
    console.log(JSON.stringify({ seed, commands: out.commands.length, ...out.summary }));
    return;
  }
  throw new Error('no completing seed found');
});
