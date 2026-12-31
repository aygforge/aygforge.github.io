// Ten groups of ten. stat = profile.stats key, or a named predicate evaluated in sim/meta.js.
const G = [
  ['bestWave', [3, 5, 10, 15, 20, 25, 30, 40, 60, 100]], ['runsDone', [1, 2, 3, 5, 8, 12, 20, 30, 50, 75]], ['merges', [1, 3, 10, 20, 40, 75, 120, 200, 350, 600]],
  ['maxOrbsCast', [1, 2, 3, 4, 5, 6, 7, 8, 10, 12]], ['unitsFound', [3, 6, 10, 16, 24, 32, 40, 44, 47, 48]], ['orbsTotal', [10, 25, 50, 100, 200, 400, 800, 1500, 3000, 6000]],
  ['bossKinds', [1, 2, 3, 4, 5, 6, 7, 8, 10, 12]], ['tier3Kinds', [1, 2, 3, 5, 8, 12, 18, 25, 40, 60]]
];
const out = [];
G.forEach(([stat, th]) => th.forEach(n => out.push({ stat, n, textKey: 'ach.' + stat })));
[['star2Made', 1], ['star3Made', 1], ['star4Made', 1], ['star5Made', 1], ['star4Kinds', 2], ['star4Kinds', 4], ['runStar4', 2], ['runStar5', 2], ['star5Kinds', 3], ['star5Kinds', 8],
  ['win_easy', 1], ['win_normal', 1], ['win_hard', 1], ['win_nightmare', 1], ['win_cataclysm', 1], ['forgeWins', 3], ['forgesOpen', 8], ['mastery', 10], ['mastery', 20], ['mastery', 30]]
  .forEach(([stat, n]) => out.push({ stat, n, textKey: 'ach.' + stat }));
export const ACHIEVEMENTS = out.map((a, i) => Object.freeze({ id: 'ACH' + String(i + 1).padStart(3, '0'), group: Math.floor(i / 10), ...a }));
export const achLvl = i => i < 80 ? Math.floor(i % 10 / 2) : i < 90 ? Math.min(4, i - 80 >> 1) : Math.min(4, (i - 90) >> 1);
