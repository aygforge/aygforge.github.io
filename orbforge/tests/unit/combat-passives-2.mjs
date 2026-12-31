import { test, ok, eq, run } from '../harness.mjs'; import { team, mk, go, sig } from '../battle-lib.mjs'; import { planWave } from '../../src/sim/waves.js'; import { PASSIVES } from '../../src/data/passives.js'; import { ECONOMY_LIST } from '../economy-list.mjs';
const WARLIST = PASSIVES.filter(p => !ECONOMY_LIST.includes(p.fx)), PART = 1;
const teams = [team([['guard:earth', 3], ['warrior:fire', 3], ['assassin:shadow', 3], ['archer:nature', 3], ['mage:ice', 3], ['support:water', 3]]), team([['guard:water', 2], ['guard:volt', 2], null, ['mage:volt', 2], ['archer:light', 2], ['support:light', 2]]), team([['warrior:earth', 1], null, null, ['support:fire', 1]]), team([['guard:fire', 1], ['guard:ice', 1], null, ['archer:shadow', 1], ['support:ice', 1]])];
const plans = [planWave({ seed: 5, w: 12, biome: 'ash', diff: 'normal' }), planWave({ seed: 9, w: 15, biome: 'frost', diff: 'normal' }), planWave({ seed: 4, w: 10, biome: 'void', diff: 'normal' }), planWave({ seed: 4, w: 14, biome: 'void', diff: 'hard' })];
const cases = []; for (const u of teams) for (const q of plans) for (const core of [100, 30]) cases.push([u, q, { w: q.w, core, seed: 4 + cases.length }]);
const base = cases.map(([u, q, o]) => sig(go(mk(u, q, o))));
for (const [i, p] of WARLIST.entries()) if (i % 3 === PART) test('PAS', `${p.id} ${p.fx} changes the battle`, () => { const d = cases.filter(([u, q, o], k) => sig(go(mk(u, q, { ...o, passives: { [p.id]: 1 } }))) !== base[k]).length; ok(d > 0, 'no battle changed in ' + cases.length); return `${d}/${cases.length}`; });
if (PART === 0) test('PAS', 'the two probe lists cover all 100 passives', () => { eq(ECONOMY_LIST.length + WARLIST.length, 100); ok(WARLIST.length >= 30); });
await run();
