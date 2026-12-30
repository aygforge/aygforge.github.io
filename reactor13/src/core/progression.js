// Objectives, medals, rewards, career unlocks, achievements. Pure functions over run and career.
import { CONTRACTS, contractOrder, CONTRACT_BY_ID } from '../data/contracts.js';
import { BLUEPRINT_BY_ID } from '../data/blueprints.js';
import { MODIFIERS } from '../data/modifiers.js';
import { contractOf } from './contractView.js';

export const MEDALS = Object.freeze({ bronze: 50, silver: 70, gold: 85 });
const RANK = { null: 0, bronze: 1, silver: 2, gold: 3 };
export const medalRank = (m) => RANK[m ?? 'null'];

const READ = {
  telemetry: (r) => r.telemetry, integrity: (r) => r.integrity, reserve: (r) => r.reserve, shield: (r) => r.shield,
  coolantRoutes: (r) => r.counters.coolantRoutes, moduleRanks: (r) => r.counters.ranksBought,
  resonances: (r) => r.counters.resonances, trims: (r) => r.counters.trims,
};
export const readObjective = (run, type) => READ[type](run);

/** Every mandatory objective with live progress. Energy and minimum pulses come first. */
export function objectiveStatus(run) {
  const c = contractOf(run);
  const list = [];
  if (c.target) list.push({ type: 'energy', value: c.target, current: run.generated });
  list.push({ type: 'pulses', value: c.minPulses, current: run.turn });
  for (const o of c.objectives) list.push({ ...o, current: READ[o.type](run) });
  return list.map((o) => ({ ...o, done: o.current >= o.value }));
}
export const objectivesMet = (run) => objectiveStatus(run).every((o) => o.done);

export function medalScore(run) {
  const c = contractOf(run);
  const parts = {
    success: 50,
    integrity: Math.floor((20 * run.integrity) / run.maxIntegrity),
    speed: Math.min(15, Math.max(0, Math.floor((15 * (c.maxPulses - run.turn)) / Math.max(1, c.maxPulses - c.minPulses)))),
    resonance: Math.min(15, 3 * run.counters.resonances),
  };
  const score = parts.success + parts.integrity + parts.speed + parts.resonance;
  return { score, parts, medal: score >= MEDALS.gold ? 'gold' : score >= MEDALS.silver ? 'silver' : 'bronze' };
}

/** BP owed by this successful run given already-paid flags. */
export function rewardFor(career, run, medal) {
  const rec = career.contracts[run.contractId] ?? {};
  const parts = [];
  if (run.mode !== 'career') return { bp: 0, parts };
  if (!rec.cleared) parts.push({ flag: 'cleared', bp: contractOf(run).reward });
  if (!rec.telemetryBonus && run.telemetry >= 3) parts.push({ flag: 'telemetryBonus', bp: 1 });
  if (!rec.goldBonus && medal === 'gold') parts.push({ flag: 'goldBonus', bp: 1 });
  return { bp: parts.reduce((a, p) => a + p.bp, 0), parts };
}

export const isUnlocked = (career, id) => {
  const k = contractOrder(id);
  return k === 0 || Boolean(career.contracts[CONTRACTS[k - 1].id]?.cleared);
};
/** Index of the furthest contract the career may play. Governs module and tool availability in replays. */
export function highestUnlocked(career) {
  let k = 0;
  while (k < CONTRACTS.length - 1 && career.contracts[CONTRACTS[k].id]?.cleared) k += 1;
  return k;
}
export const campaignComplete = (career) => CONTRACTS.every((c) => career.contracts[c.id]?.cleared);
export const chapterCleared = (career, ch) => Boolean(career.contracts[`C${ch}C`]?.cleared);
export const goldChapters = (career) => [1, 2, 3, 4, 5, 6].filter((ch) => 'ABC'.split('').some((s) => career.contracts[`C${ch}${s}`]?.medal === 'gold'));

export function blueprintStatus(career, id) {
  const node = BLUEPRINT_BY_ID[id];
  if (career.tech.includes(id)) return 'owned';
  if (!Object.keys(career.contracts).length) return 'noClear';
  if (node.requires && !career.tech.includes(node.requires)) return 'requires';
  return career.bp >= node.cost ? 'available' : 'bp';
}

export function modifierAvailable(career, contractId, modifierId) {
  const def = MODIFIERS.find((m) => m.id === modifierId);
  if (!def) return false;
  if (def.applies === 'telemetryObjective') return CONTRACT_BY_ID[contractId].objectives.some((o) => o.type === 'telemetry');
  if (def.applies === 'xFit') return career.tech.includes('B6');
  return true;
}

/** Logs granted by a first clear: slot A 2, slot B 3, slot C 3 = 8 per district. */
export function logsFor(contractId) {
  const c = CONTRACT_BY_ID[contractId];
  const [from, count] = [[1, 2], [3, 3], [6, 3]][c.slot];
  return Array.from({ length: count }, (_, k) => `L${c.chapter}_${from + k}`);
}
