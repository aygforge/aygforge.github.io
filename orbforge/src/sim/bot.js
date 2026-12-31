// Scripted player used by balance and progression tests. It only calls the same public actions the UI uses.
import { estimate, launchXs, buildBoard } from './physics.js';
import * as R from './run.js';
import { ROLE, ROLES, ELEMENTS } from '../data/elements.js';
import { MOD_BY_ID } from '../data/mods.js';
import { runBattleObj } from './botbattle.js';
import { CFG } from '../core/config.js';

const POW = [1, 1.75, 3.05, 5.15, 8.5], RV = { guard: 1.05, warrior: 1.15, archer: 1.05, mage: 1.2, assassin: 0.95, support: 0.8 };
const PAIR = { fire: 'nature', ice: 'water', volt: 'water', nature: 'fire', earth: 'ice', water: 'volt', light: 'fire', shadow: 'nature' };
export const STYLES = { // els: elements the plan is built on; the focus moves to the one that is behind, once per wave, exactly like the free switch in the game
  mono: { els: a => [a], w: 1 }, hybrid: { els: a => [a, PAIR[a]], w: 1 }, mixed: { els: a => { const i = ELEMENTS.indexOf(a); return [a, ELEMENTS[(i + 3) % 8], ELEMENTS[(i + 5) % 8]]; }, w: 1 }
};
function focus(run, style) {
  if (!run.home) run.home = run.affinity; const L = style.els(run.home); if (L.length < 2) return; const n = e => run.units.filter(u => u.key.endsWith(':' + e)).reduce((s, u) => s + Math.pow(3, u.star - 1), 0);
  const next = L.slice().sort((x, y) => n(x) * (x === run.affinity ? 0.7 : 1) - n(y) * (y === run.affinity ? 0.7 : 1))[0]; if (next !== run.affinity) R.setAffinity(run, next);
}
function want(run, style) { // value of receiving one more 1-star copy of a key
  const cnt = {}, eq = {}; for (const u of run.units) { cnt[u.key + u.star] = (cnt[u.key + u.star] || 0) + 1; eq[u.key] = (eq[u.key] || 0) + Math.pow(3, u.star - 1); }
  const roleEq = {}; for (const k in eq) { const r = k.split(':')[0]; roleEq[r] = (roleEq[r] || 0) + eq[k]; }
  return (role, el) => { const k = role + ':' + el, n1 = cnt[k + '1'] || 0, n = eq[k] || 0; let v = 0.35 + Math.min(1.2, n * 0.12) + (n1 % 3 === 2 ? 0.9 : n1 % 3 === 1 ? 0.35 : 0); v *= RV[role]; if (!roleEq[role]) v += 0.35; if (role === 'support' && (roleEq.support || 0) > 9) v *= 0.4; if (style.els(run.home || run.affinity).includes(el)) v *= 1 + 0.25 * style.w; return v; };
}
export function bestAim(run, item, style, n = 14) {
  const c = R.castable(run, item); if (!c.ok) return null; const env = R.castEnv(run, item), board = buildBoard(env), W = want(run, style); let best = 0, bs = -1;
  launchXs(env).forEach((x, i) => { const e = estimate(env, c.orb, i, n, 77 + run.castNo, board, c.chaos); let s = 0; const elTop = Object.entries(e.els); for (const r of ROLES) for (const [el, p] of elTop) s += e.roles[r] * p * W(r, el); s *= e.raw; if (s > bs) { bs = s; best = i; } });
  return best;
}
export function deploy(run) {
  const us = run.units.filter(u => u.loc !== 'inbox'), cap = R.fieldCap(run), slots = R.openSlots(run); const score = u => POW[u.star - 1] * RV[u.key.split(':')[0]];
  const sorted = us.slice().sort((a, b) => score(b) - score(a) || (a.iid < b.iid ? -1 : 1)), pick = []; const roleN = {};
  const top = sorted.find(u => u.key.startsWith('guard')), sup = sorted.find(u => u.key.startsWith('support')); if (top) pick.push(top); if (sup && cap >= 4) pick.push(sup);
  for (const u of sorted) { if (pick.length >= cap) break; if (pick.includes(u)) continue; const r = u.key.split(':')[0]; if (r === 'support' && pick.filter(q => q.key.startsWith('support')).length >= 2) continue; pick.push(u); } void roleN;
  const front = pick.filter(u => ROLE[u.key.split(':')[0]].front).sort((a, b) => (a.key.startsWith('guard') ? 0 : 1) - (b.key.startsWith('guard') ? 0 : 1)), back = pick.filter(u => !front.includes(u));
  const fs = [1, 0, 2, 6, 7].filter(s => s < slots), bs = [4, 3, 5, 8, 9].filter(s => s < slots), plan = {};
  for (const u of front) { const s = fs.length ? fs.shift() : bs.shift(); if (s !== undefined) plan[s] = u; } for (const u of back) { const s = bs.length ? bs.shift() : fs.pop(); if (s !== undefined) plan[s] = u; }
  for (const u of run.units) if (u.loc === 'field') { u.loc = 'tmp'; u.slot = null; } for (const s in plan) { plan[s].loc = 'field'; plan[s].slot = +s; } for (const u of run.units) if (u.loc === 'tmp') u.loc = 'reserve';
  while (run.units.filter(u => u.loc === 'reserve').length > R.reserveCap(run)) { const w = run.units.filter(u => u.loc === 'reserve').sort((a, b) => a.star - b.star)[0]; R.actSell(run, w.iid); }
}
const MODW = { M11: 9, M17: 8, M20: 6, M18: 7, M12: 6, M31: 5, M32: 5, M50: 6, M33: 7, M34: 7, M35: 6, M49: 4, M19: 4, M52: 4, M39: 4, M57: 3, M55: 4, M56: 4, M59: 6, M60: 3, M13: 5, M15: 5, M16: 5 };
const val = (run, id) => { const d = MOD_BY_ID[id]; if (d.fx === 'crystal') return d.params.el === run.affinity || STYLES[run._style || 'mono'].els(run.home || run.affinity).includes(d.params.el) ? 10 : 5; if (d.fx === 'infuse') return d.params.el === run.affinity ? 4 : 1; return MODW[id] || 1.5; };
export function resolveInbox(run) { let g = 0; while (R.inbox(run).length && g++ < 50) { R.autoMerge(run, 'all'); if (!R.inbox(run).length) break; const w = run.units.filter(u => u.loc !== 'field').sort((a, b) => a.star - b.star || run.units.filter(q => q.key === a.key).length - run.units.filter(q => q.key === b.key).length)[0]; R.actSell(run, w.iid); } }
const ORBW = { ORB12: 1.8, ORB03: 1.7, ORB07: 1.3, ORB10: 1.25, ORB02: 1.2, ORB08: 1.15, ORB06: 1.15, ORB09: 1.15, ORB04: 1.1, ORB05: 1.1, ORB11: 1.1 };
function pickOrb(run, keep) { // special orbs only when the gold would otherwise outlast the casts of this wave
  const left = R.paidCap(run) - run.paidCasts, each = (run.gold - keep) / Math.max(1, left); let best = 'ORB01', bv = 1;
  for (const id of run.shop.orbs) { const w = (ORBW[id] || 1) * (id === 'ORB02' && run.forge === 'F02' ? 1.3 : 1); if (R.orbPrice(run, id) <= each && w > bv) { bv = w; best = id; } } return best;
}
export function arcana(run) { // fill slots, then widen, then upgrade
  for (let i = 0; i < 8; i++) {
    const free = run.mods.findIndex((m, k) => !m && k < run.slotsOpen), offers = run.shop.mods.filter(m => !m.sold).sort((a, b) => val(run, b.mod) - val(run, a.mod)), best = offers[0];
    const worst = run.mods.map((m, k) => [m, k]).filter(x => x[0]).sort((a, b) => val(run, a[0].id) - val(run, b[0].id))[0];
    if (best && free >= 0 && val(run, best.mod) >= 3 && run.arkana >= R.modPrice(run, best.mod)) { R.buyModule(run, best.id); continue; }
    if (best && worst && free < 0 && val(run, best.mod) >= val(run, worst[0].id) + 4 && run.arkana >= R.modPrice(run, best.mod) && run.bag.length < 6) { const had = run.bag.length; const r = R.buyModule(run, best.id); if (r.ok && run.bag.length > had) { R.placeModule(run, { w: 'bag', i: run.bag.length - 1 }, { w: 'slot', i: worst[1] }); R.sellModule(run, 'bag', run.bag.length - 1); } continue; }
    const sp = R.slotPrice(run); if (free < 0 && sp !== null && run.arkana >= sp && run.slotsOpen < 6) { R.openModuleSlot(run); continue; }
    const up = run.mods.map((m, k) => [m, k]).filter(x => x[0] && x[0].tier < 3 && val(run, x[0].id) >= 5).sort((a, b) => val(run, b[0].id) - val(run, a[0].id))[0]; if (up && free < 0 && run.slotsOpen >= 5 && run.arkana >= R.upPrice(run, up[0].tier)) { R.upgradeModule(run, 'slot', up[1]); continue; }
    break;
  }
}
export function shopStep(run, keep = 0) { // one purchase: an orb to throw, true when something else was bought, null when the wave's shopping is done
  const fp = R.fieldPrice(run); if (fp !== null && run.gold >= fp && run.units.length > R.fieldCap(run) && run.wave > 3) { R.buyField(run); return true; }
  const need = {}; for (const u of run.units) need[u.key + u.star] = (need[u.key + u.star] || 0) + 1; const mk = run.shop.units.find(m => !m.sold && need[m.key + m.star] === 2 && run.gold >= m.price + keep); if (mk) { R.buyUnit(run, mk.id); R.autoMerge(run, 'all'); resolveInbox(run); return true; }
  const id = pickOrb(run, keep); if (run.gold - R.orbPrice(run, id) < keep) return null; const b = R.buyOrb(run, id); return b.ok ? b.item : null;
}
export function prepare(run, style = STYLES.mono) { R.autoMerge(run, 'all'); resolveInbox(run); focus(run, style); arcana(run); }
export function playPrep(run, style = STYLES.mono, o = {}) {
  prepare(run, style); let guard = 0;
  const doCast = item => { const aim = bestAim(run, item, style, o.trials || 12); if (aim === null) return false; const r = R.castInstant(run, item, aim); if (!r.ok) return false; if (o.onCast) o.onCast(r.cast, run); R.autoMerge(run, 'all'); resolveInbox(run); return true; };
  if (run.freeToken) doCast('free');
  while (guard++ < 12) { const x = shopStep(run, o.save || 0); if (!x) break; if (x !== true && !doCast(x.oid)) break; }
  if (run.units.length > 0) deploy(run);
}
export function playRun(run, o = {}) {
  const style = STYLES[o.style || 'mono'], log = []; run._style = o.style || 'mono'; let g = 0; const max = o.maxWave || 30;
  while (run.phase !== 'RUN_RESULT' && g++ < 2000) {
    if (run.phase === 'PREP') { if (run.wave > max) break; playPrep(run, style, o); const b = R.beginBattle(run, true); if (!b.ok) throw new Error('bot cannot fight: ' + b.err); runBattleObj(b.battle); R.finishBattle(run, b.battle); const L = run.lastResult; log.push({ w: L.w, win: L.win, why: L.why, t: +L.t.toFixed(1), core: run.core, g: run.gold, a: run.arkana, units: run.units.map(u => u.star).sort().reverse().join(''), field: run.units.filter(u => u.loc === 'field').length, spent: run.waveSpent, bt: L.bossTime, by: L.stats.map(s => [s.key, s.star, s.dealt, s.heal, s.taken]), raw: run.units.reduce((s, u) => s + Math.pow(3, u.star - 1), 0) }); }
    else if (run.phase === 'WAVE_RESULT') R.advance(run);
    else if (run.phase === 'UPGRADE_CHOICE') { const pr = { P011: 9, P018: 8, P002: 8, P053: 6, P051: 6, P057: 6, P015: 7, P014: 6, P048: 7, P092: 5, P050: 5, P056: 5, P016: 6, P001: 7, P091: 5, P071: 4 }; const ids = run.pending.ids; R.choosePassive(run, ids.slice().sort((a, b) => (pr[b] || 2) - (pr[a] || 2))[0]); }
    else if (run.phase === 'CHAPTER_CHOICE') { const i = run.pending.opts.findIndex(p => p.pact === (run.core < 60 ? 'repair' : 'forge')); R.chooseChapter(run, i < 0 ? 0 : i); }
  }
  return { log, run, win: run.outcome ? run.outcome.win : false, reached: log.length ? log[log.length - 1].w : 0 };
}
export { CFG };
