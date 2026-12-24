// Study Expedition: runs the very same engine, for a fraction of the time away, on a cloned save in small chunks and hands back a finished state.
import { TPS, OFFLINE } from '../data/balance.js';
import { advance, endCamp } from './engine.js';
import { offlineCapH } from './stats.js';
import { studyOpen } from './state.js';

export function newReport(S, elapsed, used, cap) { return { elapsed, used, cap, ran: 0, wins: 0, losses: 0, xp: 0, gold: 0, mats: {}, gear: [], sold: 0, soldGold: 0, kills: {}, ach: [], lv0: S.lv, lv1: S.lv, m0: { ...lvls(S) }, m1: null, pity0: { ...S.pity }, used0: { ...S.items }, node: S.run ? S.run.node : null, target: S.run ? S.run.target : null, why: null, clock: null }; }
const lvls = (S) => ({ blade: S.mast.blade.lv, bow: S.mast.bow.lv, staff: S.mast.staff.lv });

export function offlineEligible(S) { const R = S.run; return !!R && R.kind === 'farm' && !R.paused && R.phase !== 'stop' && studyOpen(S); }
export function offlineSpan(S, now) { // seconds, clamped, with the reason a clock looks wrong
  const raw = (now - S.seen) / 1000, cap = offlineCapH(S) * 3600; let clock = null, s = raw;
  if (!isFinite(raw)) { s = 0; clock = 'bad'; } else if (raw < 0) { s = 0; clock = 'back'; } else if (raw > 86400 * 60) clock = 'far';
  return { elapsed: Math.max(0, Math.round(s)), used: Math.floor(Math.min(s, cap)), cap, clock };
}
// Prepares a job. The live save is never touched until the caller commits job.S.
export function offlineJob(S, now) {
  const sp = offlineSpan(S, now), C = JSON.parse(JSON.stringify(S)); C.run.rep = newReport(C, sp.elapsed, sp.used, sp.cap); C.run.rep.clock = sp.clock; C.run.off = 1; C.run.loss = 0;
  const n = Math.floor(sp.used * TPS * OFFLINE.rate); return { S: C, left: n, total: n, now, done: n <= 0 };
}
export function offlineStep(job, budgetMs) {
  const C = job.S, t0 = nowMs(); 
  while (job.left > 0) {
    const n = Math.min(job.left, 2400); const b = C.tick; advance(C, n, null); job.left -= n; C.run.rep.ran += (C.tick - b) / TPS;
    if (C.run.phase === 'stop') { job.left = 0; break; }
    if (budgetMs && nowMs() - t0 > budgetMs) return false;
  }
  finish(job); return true;
}
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function finish(job) {
  if (job.done === 2) return; job.done = 2; const C = job.S, r = C.run.rep; if (C.run.phase === 'camp' && C.run.alone) endCamp(C, C.run, null); // the player is back and decides
  r.lv1 = C.lv; r.m1 = lvls(C); r.why = C.run.phase === 'stop' ? C.run.stop : r.elapsed > r.cap ? 'cap' : 'time';
  r.spent = {}; for (const id in r.used0) { const d = r.used0[id] - (C.items[id] || 0) + (r.mats[id] || 0); if (d > 0) r.spent[id] = d; } delete r.used0;
  r.pity1 = { ...C.pity }; C.stat.offline += r.ran; C.run.rep = null; C.run.off = 0; C.report = r; C.seen = job.now; C.updated = job.now;
}

