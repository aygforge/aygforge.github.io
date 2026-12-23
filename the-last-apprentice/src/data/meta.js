import { REGIONS } from './world.js';
export const MAIN_QUESTS = REGIONS.map(R => ({ id: 'main_r0' + R.n, r: R.n, main: true, steps: ['a', 'e', 'f'].map(s => 'r0' + R.n + '_' + s) }));
const Q = (r, k, t, x) => Object.assign({ id: 'side_r0' + r + '_' + k, r, k, t }, x);
export const SIDE_QUESTS = [
  Q(1, 1, 'kill', { e: 'r01_bandit', n: 12 }), Q(1, 2, 'research', { e: 'r01_wolf', n: 10 }), Q(1, 3, 'styles', { n: 3 }),
  Q(2, 1, 'kill', { e: 'r02_charknight', n: 15 }), Q(2, 2, 'research', { e: 'r02_wisp', n: 25 }), Q(2, 3, 'mat', { mat: 'mat_ash_essence', n: 6 }),
  Q(3, 1, 'kill', { e: 'r03_walker', n: 15 }), Q(3, 2, 'research', { e: 'r03_toad', n: 25 }), Q(3, 3, 'rematch', { e: 'r03_mothermire', n: 2 }),
  Q(4, 1, 'kill', { e: 'r04_frostwolf', n: 15 }), Q(4, 2, 'research', { e: 'r04_wraith', n: 25 }), Q(4, 3, 'matup', { mat: 'mat_frost_shard', n: 4, rank: 2 }),
  Q(5, 1, 'kill', { e: 'r05_relaymage', n: 20 }), Q(5, 2, 'research', { e: 'r05_harpy', n: 25 }), Q(5, 3, 'shockboss', { n: 1 }),
  Q(6, 1, 'kill', { e: 'r06_ghoul', n: 20 }), Q(6, 2, 'research', { e: 'r06_scribe', n: 25 }), Q(6, 3, 'gear3', { n: 3 }),
  Q(7, 1, 'kill', { e: 'r07_fencer', n: 20 }), Q(7, 2, 'research', { e: 'r07_twin', n: 25 }), Q(7, 3, 'epic', { n: 1 }),
  Q(8, 1, 'kill', { e: 'r08_forbiddenkeeper', n: 25 }), Q(8, 2, 'research', { e: 'r08_inkleech', n: 50 }), Q(8, 3, 'namesink', { e: 'r08_keepernames', mat: 'mat_archive_ink', n: 8 }),
];
export const QUESTS = [...MAIN_QUESTS, ...SIDE_QUESTS];
export const QUEST = {}; for (const q of QUESTS) QUEST[q.id] = q;
export const QUEST_REWARD = { norm: { xp: 5, gold: 7 }, third: { xp: 8, gold: 10, mat: 3 }, main: { xp: 0, gold: 12 } };

const A = [];
for (const R of REGIONS) A.push({ id: 'J0' + R.n, g: 'journey', t: 'boss', r: R.n });
[1, 5, 10, 20, 30, 40].forEach((n, i) => A.push({ id: 'R0' + (i + 1), g: 'research', t: 'res100', n }));
A.push({ id: 'R07', g: 'research', t: 'minis10', n: 8 }, { id: 'R08', g: 'research', t: 'mains10', n: 8 });
['blade', 'bow', 'staff'].forEach((m, i) => { A.push({ id: 'M0' + (i * 2 + 1), g: 'mastery', t: 'mastery', m, n: 20 }, { id: 'M0' + (i * 2 + 2), g: 'mastery', t: 'mastery', m, n: 50 }); });
A.push({ id: 'M07', g: 'mastery', t: 'branch', n: 10 }, { id: 'M08', g: 'mastery', t: 'branches', n: 9 });
[15, 40, 88].forEach((n, i) => A.push({ id: 'C0' + (i + 1), g: 'collection', t: 'gear', n }));
[8, 16, 24].forEach((n, i) => A.push({ id: 'C0' + (i + 4), g: 'collection', t: 'imprint', n }));
A.push({ id: 'C07', g: 'collection', t: 'legendary', n: 1 }, { id: 'C08', g: 'collection', t: 'plus5', n: 1 });
[1, 2, 3, 4].forEach(n => A.push({ id: 'V0' + n, g: 'revision', t: 'edition', ed: n, n: 1 }));
A.push({ id: 'V05', g: 'revision', t: 'meta', n: 12 }, { id: 'V06', g: 'revision', t: 'chal', d: 0, n: 3 }, { id: 'V07', g: 'revision', t: 'chal', d: 2, n: 1 }, { id: 'V08', g: 'revision', t: 'all', n: 129 });
export const ACHIEVEMENTS = A;
export const ACH_GROUPS = ['journey', 'research', 'mastery', 'collection', 'revision'];

export const MEMORY = [
  { id: 'mem_sch1', b: 'sch', t: 1, dust: 3, fx: { xpPct: 5 } }, { id: 'mem_sch2', b: 'sch', t: 2, dust: 6, fx: { masteryPct: 12 } },
  { id: 'mem_sch3', b: 'sch', t: 3, dust: 10, fx: { startM5: 1 } }, { id: 'mem_sch4', b: 'sch', t: 4, dust: 16, fx: { xpPct: 10 } },
  { id: 'mem_exp1', b: 'exp', t: 1, dust: 3, fx: { bag: 12 } }, { id: 'mem_exp2', b: 'exp', t: 2, dust: 6, fx: { cap4: 1 } },
  { id: 'mem_exp3', b: 'exp', t: 3, dust: 10, fx: { researchBonus: 2 } }, { id: 'mem_exp4', b: 'exp', t: 4, dust: 16, ed: 3, fx: { cap24: 1 } },
  { id: 'mem_dis1', b: 'dis', t: 1, dust: 3, fx: { hpPct: 5 } }, { id: 'mem_dis2', b: 'dis', t: 2, dust: 6, fx: { mpPct: 8, stPct: 8 } },
  { id: 'mem_dis3', b: 'dis', t: 3, dust: 10, fx: { starterUnc: 1 } }, { id: 'mem_dis4', b: 'dis', t: 4, dust: 16, fx: { dmgPct: 8 } },
];
export const MEM = {}; for (const m of MEMORY) MEM[m.id] = m;
export const TUTORIALS = ['map', 'fight', 'equip', 'skill', 'page', 'study'];
