// Scenario 1 with the network of the winning plan, before any passenger has arrived.
import { writeFileSync } from 'fs'; import { newGame, serialize } from '../lib.mjs'; import { PLAN } from '../strategies.mjs';
const S = newGame({ seed: 1, scenario: 'S01' }); PLAN.S01.b(S); writeFileSync(new URL('./scenario.json', import.meta.url), serialize(S));
