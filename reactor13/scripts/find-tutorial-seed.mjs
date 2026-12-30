// Finds seeds whose untouched C1A opening teaches: scan 1 = safe power gate + coolant gate + weaker gate, scan 2 has coolant, a recipe by scan 5.
import { execute } from '../src/core/commands.js';
import { newState } from '../src/core/state.js';
import { projectAll } from '../src/core/solver.js';
const hits = [];
for (let seed = 1; seed < 400000 && hits.length < 8; seed += 1) {
  let s = execute(newState(), { type: 'NEW_RUN', contractId: 'C1A', seed, tutorial: true }).state;
  const scans = [];
  for (let k = 0; k < 6; k += 1) {
    s = execute(s, { type: 'SCAN' }).state;
    const o = projectAll(s.run);
    scans.push(o);
    if (k === 0) {
      const p = o.findIndex((x) => x.generated >= 9 && x.heatDelta <= 6 && !x.triple.includes('C'));
      const c = o.findIndex((x) => x.triple.filter((g) => g === 'C').length === 1 && x.generated >= 5 && x.heatDelta <= 0);
      const low = o.findIndex((x) => x.generated <= 2);
      if (p < 0 || c < 0 || low < 0) break;
    }
    const best = o.map((x) => x.generated).indexOf(Math.max(...o.map((x) => x.generated)));
    s = execute(s, { type: 'COMMIT_GATE', gate: best }).state;
  }
  if (scans.length < 6 || scans.some((o) => Math.max(...o.map((x) => x.generated)) < 5)) continue;
  if (!scans[1].some((x) => x.heatDelta <= -4)) continue;
  const at = scans.findIndex((o) => o.some((x) => ['clean_drive', 'hot_circuit', 'full_ignition'].includes(x.resonance)));
  if (at < 2 || at > 3) continue;
  hits.push({ seed, at, scans: scans.map((o) => o.map((x) => `${x.triple.join('')}:${x.generated}/${x.heatDelta}${x.resonance ? '*' : ''}`).join(' ')) });
}
console.log(JSON.stringify(hits, null, 1));
