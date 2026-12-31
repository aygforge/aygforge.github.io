// Can every mastery scenario be won and its goal met? The scripted player tries each one with a simple goal plan.
// node tools/scenarios.mjs [seeds=12] [difficulty=normal] [--json out.json]
import fs from 'node:fs'; import os from 'node:os'; import { fileURLToPath } from 'node:url'; import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import * as R from '../src/sim/run.js'; import { prepare, bestAim, deploy, shopStep, resolveInbox, STYLES } from '../src/sim/bot.js'; import { runCast, launchXs, buildBoard } from '../src/sim/physics.js'; import { runBattleObj } from '../src/sim/botbattle.js'; import { SCENARIOS } from '../src/data/modes.js'; import { ELEMENTS } from '../src/data/elements.js'; import { MOD_BY_ID } from '../src/data/mods.js';
const PAIR = { steam: ['fire', 'water'], shatter: ['ice', 'earth'], conduct: ['water', 'volt'], eclipse: ['light', 'shadow'] };
const el = u => u.key.split(':')[1], role = u => u.key.split(':')[0];
function plan(sc, seed) { // elements the player rotates through, one free switch per wave
  const g = sc.goal, any = ELEMENTS[seed % 8]; if (g.t === 'reaction') return PAIR[g.r]; if (g.t === 'mixBoss') return [g.a[0], g.b[0]]; if (g.t === 'elSyn') return [any, ELEMENTS[(seed + 3) % 8]]; if (g.t === 'elems') return [0, 1, 2, 3, 4].map(i => ELEMENTS[(seed + i) % 8]); if (g.t === 'synOf') return [g.el]; if (g.t === 'roleSyn') return [any, ELEMENTS[(seed + 3) % 8], ELEMENTS[(seed + 5) % 8]]; if (g.t === 'curses') return ['shadow']; return [any];
}
const need = { synOf: (sc, F) => u => el(u) === sc.goal.el && !F.some(q => q.key === u.key), roleCount: sc => u => role(u) === sc.goal.role, elems: (sc, F) => u => !F.some(q => el(q) === el(u)), elSyn: (sc, F) => u => !F.some(q => q.key === u.key), mixBoss: (sc, F) => u => !F.some(q => q.key === u.key) && [sc.goal.a, sc.goal.b].some(([e, n]) => el(u) === e && F.filter(q => el(q) === e).length < n), roleSyn: (sc, F) => u => !F.some(q => q.key === u.key) && F.filter(q => role(q) === role(u)).length < 2 };
function fieldForGoal(run, sc) { // swap reserve units that help the goal in for the weakest that do not
  if (sc.goal.t === 'roleSyn') { // two different units of the four roles that have them
    const by = {}; for (const u of run.units.slice().sort((a, b) => b.star - a.star)) { const L = by[role(u)] = by[role(u)] || []; if (!L.some(q => q.key === u.key)) L.push(u); } const four = Object.values(by).filter(L => L.length >= 2).slice(0, 4); if (four.length < 4) return;
    const pick = four.flatMap(L => L.slice(0, 2)); for (const u of run.units.filter(q => q.loc === 'field' && !pick.includes(q))) R.actMove(run, u.iid, 'reserve'); for (const u of pick) if (u.loc !== 'field') for (let s = 0; s < 10; s++) if (!run.units.some(q => q.loc === 'field' && q.slot === s) && R.actMove(run, u.iid, 'field', s).ok) break; return;
  }
  const f = need[sc.goal.t]; if (!f) return; const F = () => run.units.filter(u => u.loc === 'field'); const helps = u => f(sc, F().filter(q => q !== u))(u);
  for (let g = 0; g < 12; g++) { const inn = run.units.filter(u => u.loc === 'reserve' && helps(u)).sort((a, b) => b.star - a.star)[0]; if (!inn) return; const out = F().filter(u => !helps(u)).sort((a, b) => a.star - b.star)[0]; if (F().length < R.fieldCap(run)) { let s = 0; while (F().some(u => u.slot === s)) s++; if (!R.actMove(run, inn.iid, 'field', s).ok) return; } else if (out) { if (!R.actMove(run, inn.iid, 'field', out.slot).ok) return; } else return; }
}
function modsForGoal(run, sc) {
  if (sc.goal.t === 'tier3') { const i = run.mods.findIndex(Boolean); while (run.mods[i].tier < 3 && R.upgradeModule(run, 'slot', i).ok); return run.mods[i].tier < 3; }
  if (sc.goal.t === 'families') { const fam = () => new Set(run.mods.filter(Boolean).map(m => MOD_BY_ID[m.id].fam)); for (const o of run.shop.mods.filter(m => !m.sold && !fam().has(MOD_BY_ID[m.mod].fam))) if (fam().size < 3) { const n = run.bag.length; if (R.buyModule(run, o.id).ok && run.bag.length > n) { const dup = run.mods.findIndex((m, i) => m && run.mods.some((q, k) => q && k !== i && MOD_BY_ID[q.id].fam === MOD_BY_ID[m.id].fam)); R.placeModule(run, { w: 'bag', i: n }, { w: 'slot', i: dup < 0 ? 0 : dup }); } } return fam().size < 3; }
  return false;
}
const aimFor = { // goal score of one simulated cast; the player looks at the same preview odds
  orbsCast: c => c.results.length ** 2, returns: c => c.returns, energy: c => Math.max(...c.results.map(r => r.E)), roleCount: (c, sc) => c.results.filter(r => r.role === sc.goal.role).length,
  roleSyn: (c, sc, run) => c.results.filter(r => !run.units.some(u => u.key === r.role + ':' + r.el)).length, mergeStar: (c, sc, run) => c.results.reduce((a, r) => a + (r.role + ':' + r.el === run.units.slice().sort((x, y) => y.star - x.star)[0].key ? r.units.reduce((q, u) => q + u.n * 3 ** (u.star - 1), 0) : 0), 0)
};
function goalAim(run, item, sc) { const f = aimFor[sc.goal.t], c = R.castable(run, item); if (!f || !c.ok) return null; const env = R.castEnv(run, item), board = buildBoard(env); let best = 0, bs = -1; launchXs(env).forEach((x, i) => { let v = 0; for (let k = 0; k < 14; k++) v += f(runCast(env, c.orb, i, 9901 * (k + 1) + run.castNo * 77 + i, { board, chaos: c.chaos }), sc, run); if (v > bs) { bs = v; best = i; } }); return bs > 0 ? best : null; }
export function attempt(sc, seed, difficulty) {
  const els = plan(sc, seed), run = R.newRun({ seed: seed * 977 + 5, mode: 'mastery', scenario: sc.id, difficulty, affinity: els[0], focusRole: sc.goal.role === 'archer' ? 'archer' : ['warrior', 'mage', 'archer'][seed % 3] });
  const style = { els: () => els, w: 1 }; let g = 0; STYLES.goal = style; run._style = 'goal';
  const cast = item => { const met = R.goalState(run).done, a = (met ? null : goalAim(run, item, sc)) ?? bestAim(run, item, style, 10); if (a === null || !R.castInstant(run, item, a).ok) return false; R.autoMerge(run, 'all'); resolveInbox(run); return true; };
  while (run.phase !== 'RUN_RESULT' && g++ < 400) {
    if (run.phase === 'PREP') {
      const wait = modsForGoal(run, sc), G = sc.goal; if (G.t === 'spendMax') { R.autoMerge(run, 'all'); resolveInbox(run); if (run.freeToken) cast('free'); if (run.wave >= 3 && run.stats.spent + R.orbPrice(run, 'ORB01') <= G.n) { const b = R.buyOrb(run, 'ORB01'); if (b.ok) cast(b.item.oid); } deploy(run); }
      else {
        if (els.length > 1) { const n = e => run.units.filter(u => el(u) === e).reduce((s, u) => s + (G.t === 'elems' ? 1 : 3 ** (u.star - 1)), 0), next = els.slice().sort((a, b) => n(a) - n(b))[0]; if (next !== run.affinity) R.setAffinity(run, next); }
        if (!wait && G.t !== 'tier3') prepare(run, style); else { R.autoMerge(run, 'all'); resolveInbox(run); }
        for (const it of run.orbInv.slice()) cast(it.oid);
        if (G.t === 'orbUse' && (run.stats.orbUse[G.orb] || 0) < G.n) for (let k = 0; k < 3; k++) { while (run.shop.orbs.includes(G.orb) && (run.stats.orbUse[G.orb] || 0) < G.n) { const b = R.buyOrb(run, G.orb); if (!b.ok || !cast(b.item.oid)) break; } if (run.shop.orbs.includes(G.orb) || !R.refreshShop(run).ok) break; }
        if (['roleCount', 'roleSyn'].includes(G.t) && !R.goalState(run).done) { if (G.role) R.setRoleFilter(run, G.role); for (const o of run.shop.units) if (!run.units.some(u => u.key === o.key) && R.buyUnit(run, o.id).ok) { R.autoMerge(run, 'all'); resolveInbox(run); } }
        if (G.t === 'energy') { let i; while ((i = run.mods.findIndex(m => m && m.tier < 3)) >= 0 && R.upgradeModule(run, 'slot', i).ok); }
        if (run.freeToken) cast('free'); for (let k = 0; k < 14; k++) { const x = shopStep(run, 0); if (!x || (x !== true && !cast(x.oid))) break; } deploy(run); fieldForGoal(run, sc); resolveInbox(run);
      }
      const b = R.beginBattle(run, true); if (!b.ok) throw new Error(sc.id + ': ' + b.err); runBattleObj(b.battle); R.finishBattle(run, b.battle);
    } else if (run.phase === 'WAVE_RESULT') R.advance(run); else if (run.phase === 'UPGRADE_CHOICE') R.choosePassive(run, run.pending.ids[0]); else R.chooseChapter(run, 0);
  }
  const s = R.goalState(run); return { seed, win: run.outcome.win, goal: s.done, v: s.v, n: s.n, wave: run.wave };
}
if (!isMainThread) parentPort.on('message', ([id, k, d]) => parentPort.postMessage([id, attempt(SCENARIOS.find(s => s.id === id), k, d)]));
else {
  const args = process.argv.slice(2), n = +(args[0] || 12), diff = args[1] && !args[1].startsWith('--') ? args[1] : 'normal', arg = k => args.includes(k) ? args[args.indexOf(k) + 1] : null, only = arg('--only') && arg('--only').split(','), t0 = Date.now();
  const list = SCENARIOS.filter(s => !only || only.includes(s.id)), jobs = list.flatMap(s => Array.from({ length: n }, (_, i) => [s.id, i + 1, diff])), got = {}; let i = 0;
  await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, () => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url)), next = () => i < jobs.length ? w.postMessage(jobs[i++]) : w.terminate().then(res); w.on('message', ([id, r]) => { (got[id] = got[id] || []).push(r); next(); }); w.on('error', rej); next(); })));
  const out = list.map(s => { const L = got[s.id].sort((a, b) => a.seed - b.seed); return { id: s.id, goal: s.goal, rules: s.rules, waves: s.waves, win: L.filter(r => r.win).length, met: L.filter(r => r.goal).length, both: L.filter(r => r.win && r.goal).length, v: L.map(r => r.v) }; });
  for (const o of out) console.log(o.id, JSON.stringify(o.goal), `finished ${o.win}/${n} goal ${o.met}/${n} passed ${o.both}/${n}`, o.both < n / 2 ? 'v=' + o.v.join(',') : '');
  console.log(((Date.now() - t0) / 1000).toFixed(0) + 's, never passed: ' + (out.filter(o => !o.both).map(o => o.id).join(', ') || 'none')); if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ when: new Date().toISOString(), diff, n, out }));
}
