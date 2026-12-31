export const MODES = [
  { id: 'campaign', unlock: null, demo: true }, { id: 'endless', unlock: 'win1', demo: false }, { id: 'daily', unlock: null, demo: false },
  { id: 'mastery', unlock: null, demo: false }, { id: 'sandbox', unlock: null, demo: false }
].map(m => Object.freeze({ ...m, nameKey: 'mode.' + m.id + '.n', descKey: 'mode.' + m.id + '.d' }));
export const DIFFICULTIES = ['easy', 'normal', 'hard', 'nightmare', 'cataclysm'];
// w: [first, last] wave. goal types are validated in sim/meta.js from run statistics, never from UI state.
const S = [
  ['garden', [1, 5], { t: 'win' }], ['garden', [1, 6], { t: 'merges', n: 3 }], ['garden', [1, 6], { t: 'elSyn', n: 2 }], ['garden', [1, 5], { t: 'noLeak' }], ['garden', [6, 10], { t: 'boss' }, { maxField: 4 }],
  ['ash', [1, 8], { t: 'synOf', el: 'fire', n: 4 }, { aff: 'fire' }], ['ash', [1, 6], { t: 'orbUse', orb: 'ORB02', n: 5 }], ['ash', [1, 8], { t: 'reaction', r: 'steam', n: 3 }], ['ash', [1, 8], { t: 'tier3', n: 1 }], ['ash', [6, 10], { t: 'bossTime', n: 60 }],
  ['frost', [1, 7], { t: 'synOf', el: 'ice', n: 2 }, { aff: 'ice' }], ['frost', [1, 8], { t: 'reaction', r: 'shatter', n: 5 }], ['frost', [1, 6], { t: 'heals', n: 3 }], ['frost', [1, 5], { t: 'coreMin', n: 80 }], ['frost', [6, 10], { t: 'boss' }, { maxStar: 2 }],
  ['storm', [1, 8], { t: 'orbsCast', n: 6 }, { E: 18 }], ['storm', [1, 8], { t: 'reaction', r: 'conduct', n: 5 }], ['storm', [1, 7], { t: 'roleCount', role: 'archer', n: 4 }], ['storm', [1, 6], { t: 'families', n: 3 }], ['storm', [6, 10], { t: 'cleanLanes', n: 2 }],
  ['void', [1, 7], { t: 'returns', n: 5 }], ['void', [1, 6], { t: 'curses', n: 4 }, { aff: 'shadow' }], ['void', [1, 8], { t: 'reaction', r: 'eclipse', n: 3 }], ['void', [1, 6], { t: 'spendMax', n: 100 }], ['void', [6, 10], { t: 'mixBoss', a: ['shadow', 3], b: ['light', 2] }],
  ['core', [1, 10], { t: 'roleSyn', n: 4 }], ['core', [1, 7], { t: 'elems', n: 5 }], ['core', [1, 10], { t: 'mergeStar', n: 4 }], ['core', [1, 10], { t: 'energy', n: 50 }, { E: 18 }], ['core', [6, 10], { t: 'boss' }, { maxField: 4 }]
];
export const SCENARIOS = S.map(([biome, waves, goal, rules], i) => {
  const id = 'S' + String(i + 1).padStart(2, '0');
  return Object.freeze({ id, biome, waves, goal, rules: rules || {}, unlock: i < 5 ? null : i, nameKey: 's.' + id + '.n', descKey: 's.' + id + '.d', assetId: 'scenario/' + id });
});
export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));
export const GOALS = [...new Set(S.map(s => s[2].t))];
