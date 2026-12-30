// Developer helper: plays a legitimate career with the COMBO bot through the real reducer and writes a save file.
// node scripts/make-save.mjs <out.json> <contract to stop in|end> [turn] [prep|select|result] [lang]
import { writeFileSync } from 'node:fs';
import { newState } from '../src/core/state.js';
import { execute } from '../src/core/commands.js';
import { serializeSave } from '../src/core/saveSchema.js';
import { blueprintStatus } from '../src/core/progression.js';
import { BLUEPRINTS } from '../src/data/blueprints.js';
import { CONTRACTS } from '../src/data/contracts.js';
import { playState } from './policies.mjs';

export function makeSave(stopAt, turn = 0, phase = 'prep', lang = 'en') {
  let s = newState(); s.settings.lang = lang;
  const go = (cmd) => { const r = execute(s, cmd); if (!r.ok) throw new Error(r.error); s = r.state; };
  for (const [i, c] of CONTRACTS.entries()) {
    const here = c.id === stopAt;
    for (let seed = 100 + i; ; seed += 50) {
      const until = here && phase !== 'result' ? (x) => x.run.turn === turn && x.run.phase === phase.toUpperCase() : undefined;
      s = playState(s, { contractId: c.id, seed, policy: 'COMBO', until });
      if ((here && phase !== 'result') || s.run.result?.success) break;
    }
    if (here) return s;
    if (s.run.result?.endingPending) go({ type: 'CHOOSE_ENDING', ending: 'grid' });
    for (const n of BLUEPRINTS) if (blueprintStatus(s.career, n.id) === 'available') go({ type: 'UNLOCK_BLUEPRINT', id: n.id });
  }
  return s;
}
if (process.argv[1]?.endsWith('make-save.mjs')) { const [out, at, turn, phase, lang] = process.argv.slice(2); writeFileSync(out, serializeSave(makeSave(at, Number(turn ?? 0), phase, lang))); }
