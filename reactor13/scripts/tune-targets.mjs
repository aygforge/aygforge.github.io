// Tuning aid: plays every contract to its pulse limit and prints cumulative Energy at chosen points of the pulse window.
// Used to propose targets; the accepted values are written by hand in src/data/contracts.js.
import { CONTRACTS } from '../src/data/contracts.js';
import { playContract, POLICIES } from './policies.mjs';
const only = process.argv[2]?.split(',');
const q = (a, f) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)];
for (const c of CONTRACTS) {
  if (only && !only.includes(c.id)) continue;
  for (const policy of Object.keys(POLICIES)) {
    const runs = Array.from({ length: 80 }, (_, k) => playContract({ contractId: c.id, seed: 5000 + k, policy }));
    const at = (f) => runs.map((r) => r.history.slice(0, Math.round(c.minPulses + f * (c.maxPulses - c.minPulses))).reduce((a, b) => a + b, 0));
    const dead = runs.filter((r) => r.integrity <= 0).length;
    console.log(c.id, policy.padEnd(6), 'heat', c.heat, 'E@50/65/80/100%:', [0.5, 0.65, 0.8, 1].map((f) => q(at(f), 0.5)).join(' '), 'p25@80:', q(at(0.8), 0.25), 'dead', dead, 'oh', (runs.reduce((a, r) => a + r.counters.overheats, 0) / 80).toFixed(1), 'int', q(runs.map((r) => r.integrity), 0.5), 'tiers', [0, 1, 2].map((k) => q(runs.map((r) => r.tierTurns[k] ?? 99), 0.5)).join('/'));
  }
}
