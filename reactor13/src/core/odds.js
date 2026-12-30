// Exact resonance odds for the next scan (blueprint D1). Enumerates all step combinations; never touches the RNG.
import { GATES, NOISE_STEPS, SECTORS, STEPS } from '../data/glyphs.js';
import { findResonance } from '../data/resonances.js';
import { activeIncident } from './incidents.js';

/** @returns {{id:string,p:number}[]} chance that at least one gate shows the recipe, highest first */
export function resonanceOdds(run) {
  const steps = activeIncident(run)?.noise ? NOISE_STEPS : STEPS;
  const opts = run.rings.map((_, i) => (run.held?.ring === i ? [0] : steps));
  const hits = {}; let total = 0;
  for (const a of opts[0]) for (const b of opts[1]) for (const c of opts[2]) {
    total += 1; const seen = new Set();
    for (const g of GATES) { const r = findResonance([a, b, c].map((k, i) => run.rings[i].tiles[(((g - run.rings[i].offset - k) % SECTORS) + SECTORS) % SECTORS])); if (r) seen.add(r.id); }
    for (const id of seen) hits[id] = (hits[id] ?? 0) + 1;
  }
  return Object.entries(hits).map(([id, n]) => ({ id, p: n / total })).sort((x, y) => y.p - x.p || x.id.localeCompare(y.id));
}
