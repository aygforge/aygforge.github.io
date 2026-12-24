// row: 0 = starting skill, n = needs chapter n. el: damage element ('w' = weapon element).
const S = (id, style, row, node, m, cost, cd, el, x) => Object.assign({ id, style, row, node, m, cost, cd, el }, x);
export const SKILLS = [
  S('W01', 'blade', 0, null, 1.65, { st: 12 }, 6, 'phys', {}),
  S('W02', 'blade', 1, 'BLD2', 1.1, { st: 14 }, 9, 'phys', { ward: 12 }),
  S('W03', 'blade', 2, 'ELM1', 1.45, { st: 15 }, 8, 'fire', { hit: [['burn', 1]] }),
  S('W04', 'blade', 3, 'OCC1', 1.35, { st: 16 }, 10, 'phys', { leech: 20 }),
  S('W05', 'blade', 4, 'ELM5', 0, { st: 20 }, 12, 'frost', { ward: 22, hit: [['slow', 1]], kind: 'ward' }),
  S('W06', 'blade', 5, 'ELM8', 1.85, { st: 20 }, 11, 'shock', { hit: [['shock', 1]] }),
  S('W07', 'blade', 6, 'BLD7', 1.1, { st: 22 }, 14, 'phys', { ward: 30 }),
  S('W08', 'blade', 7, 'BLD9', 2.0, { st: 25 }, 14, 'phys', { vsWard: 20 }),
  S('S01', 'bow', 0, null, 1.4, { st: 8, ar: 1 }, 5, 'phys', {}),
  S('S02', 'bow', 1, 'MRK2', 2.0, { st: 10, ar: 2 }, 9, 'phys', { shots: 2 }),
  S('S03', 'bow', 2, 'ELM1', 1.4, { st: 10, ar: 1 }, 8, 'fire', { hit: [['burn', 1]] }),
  S('S04', 'bow', 3, 'OCC1', 1.3, { st: 10, ar: 1 }, 9, 'venom', { hit: [['poison', 2]] }),
  S('S05', 'bow', 4, 'ELM5', 1.35, { st: 12, ar: 1 }, 9, 'frost', { hit: [['slow', 1]] }),
  S('S06', 'bow', 5, 'ELM8', 1.7, { st: 14, ar: 1 }, 10, 'shock', { hit: [['shock', 1]] }),
  S('S07', 'bow', 6, 'MRK7', 1.5, { st: 16, ar: 1 }, 13, 'phys', { evade: 10, evadeDur: 4 }),
  S('S08', 'bow', 7, 'MRK9', 2.0, { st: 18, ar: 1 }, 14, 'phys', { delay: 0.5 }),
  S('A01', 'staff', 0, null, 1.5, { mp: 9 }, 6, 'arcane', {}),
  S('A02', 'any', 1, 'RST1', 0, { mp: 12 }, 12, 'arcane', { heal: 15, kind: 'heal' }),
  S('A03', 'staff', 2, 'ELM1', 1.75, { mp: 13 }, 8, 'fire', { hit: [['burn', 1]] }),
  S('A04', 'staff', 3, 'OCC1', 1.1, { mp: 12 }, 8, 'venom', { hit: [['curse', 1], ['poison', 1]] }),
  S('A05', 'staff', 4, 'ELM5', 1.6, { mp: 15 }, 9, 'frost', { hit: [['slow', 1]] }),
  S('A06', 'staff', 5, 'ELM8', 1.9, { mp: 17 }, 10, 'shock', { hit: [['shock', 1]] }),
  S('A07', 'any', 6, 'OCC7', 1.6, { mp: 20 }, 14, 'arcane', { summon: 3, over: 3 }),
  S('A08', 'staff', 7, 'ARC9', 1.85, { mp: 23 }, 14, 'arcane', { ward: 15 }),
];
export const SKILL = {}; for (const s of SKILLS) SKILL[s.id] = s;
export const START_SKILLS = ['W01', 'S01', 'A01'];

export const BRANCHES = ['BOD', 'BLD', 'MRK', 'ARC', 'RST', 'ELM', 'OCC', 'MOB', 'FBD'];
// Effect of ONE rank and how many ranks can be bought. Keys are consumed by sim/stats.js or by the engine; every key is exercised in tests.
const FX = {
  BOD: [[{ hpPct: 4 }, 5], [{ defPct: 5 }, 5], [{ resPct: 5 }, 5], [{ hpRegen: 0.08 }, 4], [{ thrOpt: 10 }, 1], [{ hpPct: 4 }, 5], [{ block: 3 }, 4], [{ lastStand: 12 }, 3], [{ fastRec: 1 }, 1], [{ unbroken: 1 }, 1]],
  BLD: [[{ powPct: 4 }, 5], [{ stPct: 8 }, 3], [{ crit: 2 }, 4], [{ bladeCharge: 2 }, 5], [{ meleeArc: 0.10 }, 3], [{ third: 10 }, 4], [{ block: 4 }, 4], [{ meleeBleed: 10 }, 3], [{ vsWard: 15 }, 3], [{ oath: 8 }, 3]],
  MRK: [[{ aimPct: 4 }, 5], [{ arrowSave: 10 }, 3], [{ range: 0.25 }, 3], [{ crit: 2 }, 5], [{ spectral: 2 }, 1], [{ pin: 10 }, 3], [{ pierce: 6 }, 5], [{ fourth: 12 }, 4], [{ critDelay: 0.5 }, 1], [{ critDmg: 0.12 }, 4]],
  ARC: [[{ arcPct: 4 }, 5], [{ mpPct: 8 }, 5], [{ mpRegen: 0.25 }, 4], [{ mpCost: 4 }, 5], [{ spellPct: 4 }, 5], [{ echo: 5 }, 3], [{ manaWard: 6 }, 4], [{ vsShockSpell: 6 }, 4], [{ fifthFree: 1 }, 1], [{ slot1Cd: 8 }, 3]],
  RST: [[{ healPct: 8 }, 5], [{ hpRegen: 0.05, campPct: 15 }, 4], [{ potPct: 6 }, 5], [{ healCd: 6 }, 4], [{ poisonDur: 15 }, 3], [{ wardPct: 8 }, 4], [{ killHeal: 1 }, 3], [{ cleanse: 1 }, 1], [{ grace: 12 }, 3], [{ everlight: 5 }, 3]],
  ELM: [[{ burnPct: 8 }, 4], [{ procBurn: 6 }, 4], [{ burnTaken: 12 }, 3], [{ vsBurn: 4 }, 4], [{ critSlow: 4 }, 4], [{ iceShell: 4 }, 3], [{ slowDur: 1 }, 3], [{ vsShock: 4 }, 4], [{ procShock: 7 }, 4], [{ twoElem: 7 }, 3]],
  OCC: [[{ poisonPct: 8 }, 4], [{ procPoison: 6 }, 4], [{ curseDur: 15 }, 3], [{ leech: 1 }, 4], [{ meleeCurse: 5 }, 3], [{ bloodPrice: 1 }, 1], [{ summonPct: 10 }, 4], [{ dmgPct: 6, resPct: -4 }, 3], [{ poisonCap: 1 }, 2], [{ curseKill: 2 }, 3]],
  MOB: [[{ movePct: 8 }, 3], [{ chargePct: 2 }, 5], [{ evade: 1.5 }, 4], [{ retreatCd: 8 }, 3], [{ haste: 3 }, 5], [{ evade: 2 }, 4], [{ recovery: 8 }, 3], [{ flow: 4 }, 3], [{ momentum: 5 }, 3], [{ untouch: 4 }, 3]],
  FBD: [[{ masteryPct: 5 }, 4], [{ researchPct: 10 }, 3], [{ miniXp: 10 }, 3], [{ bossDmg: 3 }, 5], [{ bag: 12 }, 3], [{ eliteLoot: 10 }, 1], [{ offPot: 10 }, 3], [{ dustPct: 10 }, 1], [{ bossGold: 15 }, 3], [{ unboundDmg: 5 }, 4]],
};
// Total effect of a node at a rank.
export const fxAt = (n, k) => { if (k === 1) return n.fx; const o = {}; for (const i in n.fx) o[i] = Math.round(n.fx[i] * k * 1000) / 1000; return o; };
const PRE = [[], [1], [1], [2], [3], [4, 5], [6], [6], [7, 8], [9]]; // any-of
const COST = [1, 1, 1, 1, 1, 2, 2, 2, 3, 3];
const PAGE_REQ = { ELM1: ['page_r02_f'], OCC1: ['page_r03_f'], ELM7: ['page_r04_c'], ELM9: ['page_r05_c'], RST7: ['page_r06_f'], ARC9: ['page_r07_f'], FBD1: ['page_r08_f', 'page_r08_c'] };
const BRIDGE = { OCC6: ['BLD5', 'ARC5'], MOB8: ['MRK5', 'ARC5'] }; // any-of, on top of the normal prerequisite
const ED_REQ = { FBD10: 3 };
export const TREE = []; export const TREE_NODE = {};
for (const b of BRANCHES) for (let i = 1; i <= 10; i++) {
  const id = b + i;
  const n = { id, b, i, cost: COST[i - 1], pre: PRE[i - 1].map(k => b + k), bridge: BRIDGE[id] || null, pages: PAGE_REQ[id] || [], ed: ED_REQ[id] || 0, fx: FX[b][i - 1][0], max: FX[b][i - 1][1] };
  TREE.push(n); TREE_NODE[id] = n;
}
export const MASTERIES = ['blade', 'bow', 'staff'];
export const NOTE_LEVELS = [5, 10, 20, 35, 50];
const NF = {
  blade: [{ powPct: 3 }, { bladeCharge: 5 }, { third: 10 }, { block: 5 }, { vsWard: 15 }],
  bow:   [{ aimPct: 3 }, { bowCharge: 5 }, { arrowSave: 10 }, { bowVsSlow: 10 }, { critDmg: 0.15 }],
  staff: [{ arcPct: 3 }, { mpCost: 5 }, { mpRegen: 0.3 }, { echo: 5 }, { arcPct: 10 }],
};
export const NOTES = [];
for (const m of MASTERIES) NOTE_LEVELS.forEach((lv, k) => NOTES.push({ id: 'note_' + m + '_' + lv, m, lv, fx: NF[m][k] }));
export const SKILL_XP_LONG = 8; // cooldown seconds from which an action is worth 2 mastery XP
