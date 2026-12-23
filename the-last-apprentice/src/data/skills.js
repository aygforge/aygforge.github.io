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
// Effect records. Keys are consumed by sim/stats.js or by the engine; every key is exercised in tests.
const FX = {
  BOD: [{ hpPct: 8 }, { defPct: 10 }, { resPct: 10 }, { hpRegen: 0.3 }, { thrOpt: 10 }, { hpPct: 10 }, { block: 8 }, { lastStand: 20 }, { fastRec: 1 }, { unbroken: 1 }],
  BLD: [{ powPct: 8 }, { stPct: 10 }, { crit: 3 }, { bladeCharge: 5 }, { meleeArc: 0.20 }, { third: 20 }, { block: 10 }, { meleeBleed: 20 }, { vsWard: 30 }, { oath: 15 }],
  MRK: [{ aimPct: 8 }, { arrowSave: 15 }, { range: 0.5 }, { crit: 6 }, { spectral: 2 }, { pin: 20 }, { pierce: 15 }, { fourth: 30 }, { critDelay: 0.5 }, { critDmg: 0.35 }],
  ARC: [{ arcPct: 8 }, { mpPct: 15 }, { mpRegen: 0.5 }, { mpCost: 10 }, { spellPct: 10 }, { echo: 12 }, { manaWard: 15 }, { vsShockSpell: 15 }, { fifthFree: 1 }, { slot1Cd: 20 }],
  RST: [{ healPct: 10 }, { hpRegen: 0.2 }, { potPct: 10 }, { healCd: 10 }, { poisonDur: 25 }, { wardPct: 20 }, { killHeal: 3 }, { cleanse: 1 }, { grace: 25 }, { everlight: 12 }],
  ELM: [{ burnPct: 10 }, { procBurn: 15 }, { burnTaken: 20 }, { vsBurn: 10 }, { critSlow: 8 }, { iceShell: 8 }, { slowDur: 2 }, { vsShock: 10 }, { procShock: 20 }, { twoElem: 15 }],
  OCC: [{ poisonPct: 10 }, { procPoison: 15 }, { curseDur: 25 }, { leech: 3 }, { meleeCurse: 10 }, { bloodPrice: 1 }, { summonPct: 20 }, { dmgPct: 15, resPct: -10 }, { poisonCap: 1 }, { curseKill: 5 }],
  MOB: [{ movePct: 10 }, { chargePct: 4 }, { evade: 3 }, { retreatCd: 10 }, { haste: 10 }, { evade: 6 }, { recovery: 20 }, { flow: 8 }, { momentum: 10 }, { untouch: 8 }],
  FBD: [{ masteryPct: 5 }, { researchPct: 15 }, { miniXp: 10 }, { bossDmg: 6 }, { bag: 12 }, { eliteLoot: 10 }, { offPot: 10 }, { dustPct: 10 }, { bossGold: 15 }, { unboundDmg: 10 }],
};
const PRE = [[], [1], [1], [2], [3], [4, 5], [6], [6], [7, 8], [9]]; // any-of
const COST = [1, 1, 1, 1, 1, 2, 2, 2, 3, 3];
const PAGE_REQ = { ELM1: ['page_r02_f'], OCC1: ['page_r03_f'], ELM7: ['page_r04_c'], ELM9: ['page_r05_c'], RST7: ['page_r06_f'], ARC9: ['page_r07_f'], FBD1: ['page_r08_f', 'page_r08_c'] };
const BRIDGE = { OCC6: ['BLD5', 'ARC5'], MOB8: ['MRK5', 'ARC5'] }; // any-of, on top of the normal prerequisite
const ED_REQ = { FBD10: 3 };
export const TREE = []; export const TREE_NODE = {};
for (const b of BRANCHES) for (let i = 1; i <= 10; i++) {
  const id = b + i;
  const n = { id, b, i, cost: COST[i - 1], pre: PRE[i - 1].map(k => b + k), bridge: BRIDGE[id] || null, pages: PAGE_REQ[id] || [], ed: ED_REQ[id] || 0, fx: FX[b][i - 1] };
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
