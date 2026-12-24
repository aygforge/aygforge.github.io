// Autoplayer used by balance runs and by campaign tests. It only uses the public player actions.
import * as St from '../src/sim/state.js';
import * as P from '../src/sim/progress.js';
import { advance } from '../src/sim/engine.js';
import { derive, equipped, itemScore, powerScore, nodeCleared, nodeOpen, styleOf, skillUsable } from '../src/sim/stats.js';
import { TREE_NODE } from '../src/data/skills.js'; import { MU } from '../src/data/balance.js'; import { shopping } from './shopping.mjs';
import { GEARS, MP_POTS } from '../src/data/gear.js';
import { NODES, NODE } from '../src/data/world.js';
import { SIDE_QUESTS, QUESTS, MEMORY } from '../src/data/meta.js';

export const BUILDS = {
  blade: { style: 'blade', tree: 'BLD1 BOD1 BLD2 BLD3 RST1 BLD4 BLD5 BOD2 BOD4 BLD6 BLD7 BLD8 BOD3 BOD5 BOD6 BLD9 ELM1 BLD10 BOD7 BOD8 ELM2 ELM3 ELM5 ELM4 ELM6 ELM8 BOD9 BOD10 OCC1 OCC2 OCC4 OCC3 RST2 RST3 RST5 RST6 RST7 RST8 MOB1 MOB2 MOB4 MOB3 MOB5 ELM7 ELM9 ELM10', bar: ['W08', 'W07', 'W06', 'W04', 'W03', 'W02', 'W01'] },
  bow:   { style: 'bow', tree: 'MRK1 MRK2 BOD1 MRK3 MRK4 MRK5 RST1 MOB1 MOB2 MRK6 MRK7 MRK8 MOB3 MOB4 MOB5 MRK9 ELM1 MRK10 ELM2 ELM3 ELM5 MOB6 MOB7 ELM4 ELM6 ELM8 BOD2 BOD4 OCC1 OCC2 MOB8 MOB9 BOD6 ELM7 ELM9 ELM10 RST2 RST3 OCC4 MOB10', bar: ['S08', 'S06', 'S07', 'S05', 'S04', 'S03', 'S02', 'S01'] },
  staff: { style: 'staff', tree: 'ARC1 ARC3 ARC2 RST1 ARC4 ARC5 BOD1 ARC6 ARC8 ARC7 RST2 RST4 RST3 ELM1 ELM2 ELM3 ELM5 ELM4 ELM6 ELM8 RST5 RST6 BOD2 ELM7 ELM9 ELM10 ARC9 ARC10 OCC1 OCC2 OCC4 OCC6 OCC7 BOD4 BOD6 RST7', bar: ['A08', 'A06', 'A05', 'A03', 'A04', 'A01'] },
  hybrid:{ style: 'staff', tree: 'ARC1 ARC3 RST1 BLD1 BLD2 BLD3 BLD4 BLD5 ARC2 ARC4 ARC5 BOD1 ELM1 ELM2 ELM3 ELM5 ELM4 BLD6 ELM6 ELM8 OCC1 OCC2 OCC4 OCC6 OCC7 OCC5 BOD2 BOD4 BOD6 RST2 RST4 RST6 BLD8', bar: ['A07', 'A06', 'A02', 'A05', 'A03', 'A01'] },
};
export function newBot(build, seed) {
  const b = BUILDS[build], S = St.newProfile(0, build, b.style, seed);
  S.pol.thr = 35; S.pol.sell = 2; S.pol.reserve = 60;
  return { S, b, build, log: [], fails: {}, farm: 0 };
}
const ok = (r) => r && r.ok;
// An attentive player: looks once a second and makes camp when hurt between fights, or before a boss.
export function play(S, n) {
  for (let left = n; left > 0; left -= 20) {
    advance(S, Math.min(20, left), null); const R = S.run; if (!R || R.phase !== 'walk') continue; const D = R.D, hp = S.vit.hp * 100 / (D.hp * MU), mp = S.vit.mp * 100 / (D.mp * MU), st = S.vit.st * 100 / (D.st * MU);
    if (hp < (R.kind === 'farm' ? 30 : 90) || (D.style !== 'staff' && st < (R.kind === 'farm' ? 15 : 60)) || (D.style === 'staff' && mp < 12 && !MP_POTS.some(id => S.items[id] > 0))) St.camp(S);
  }
}
export function manage(B, ev) { // spend points, wear upgrades, shop
  const { S, b } = B; St.syncMain(S);
  for (const q of SIDE_QUESTS) if (!S.quests[q.id]) St.acceptQuest(S, q.id);
  for (const q of QUESTS) P.claimQuest(S, q.id, ev);
  const order = (b.tree + ' BOD1 BOD2 BOD3 BOD4 BOD5 BOD6 BOD7 BOD8 BOD9 BOD10 RST1 RST2 RST3 RST4 RST5 RST6 RST7 RST8 RST9 RST10 MOB1 MOB2 MOB3 MOB4 MOB5 MOB6 ELM1 ELM2 ELM4 OCC1 OCC2 OCC4 OCC3').split(' ');
  spend: for (const share of [0.5, 1]) for (const id of order) { const want = Math.ceil(TREE_NODE[id].max * share); while (St.rankOf(S, id) < want) { const st = St.nodeState(S, id); if (st === 'open') St.allocNode(S, id, ev); else if (st === 'sp') break spend; else break; } }
  const style = b.style;
  while (S.inbox.length && ok(St.takeInbox(S, S.inbox[0].u)));
  const best = {}, base = powerScore(derive(S));
  for (const it of S.bag) { const g = GEARS[it.b]; if (g.slot === 'main' && g.type !== style) continue; const sc = itemScore(S, it, base); if (!best[g.slot] || sc > best[g.slot][1]) best[g.slot] = [it, sc]; }
  for (const s in best) if (S.eq[s] !== best[s][0].u && best[s][1] > 0) St.equip(S, best[s][0].u);
  St.sellMany(S, S.bag.filter(i => !Object.values(S.eq).includes(i.u) && !(GEARS[i.b].slot === 'main' && i.b.startsWith('r01') && i.q === 0)).map(i => i.u));
  const r = St.shopRegion(S); // fill holes with merchant commons
  for (const t of [style, style === 'blade' ? 'shield' : 'focus', 'head', 'body', 'legs', 'boots', 'charm', 'ring']) {
    const slot = GEARS['r01_' + t].slot, cur = equipped(S)[slot];
    if ((!cur || GEARS[cur.b].T < r - (slot === 'main' ? 0 : 1)) && S.gold > 2.2 * 100 * Math.pow(r, 1.4)) { const x = St.buyGear(S, 'r0' + r + '_' + t, ev); if (ok(x) && itemScore(S, x.it) > 0) St.equip(S, x.it.u); }
  }
  for (let k = 0; k < 6; k++) { // upgrades: weapon first
    const eq = equipped(S), order = ['main', 'body', 'off', 'head', 'legs', 'charm', 'boots', 'ring']; let did = false;
    for (const s of order) { const it = eq[s]; if (!it || it.k >= 5 || GEARS[it.b].T < r - 1) continue; const c = St.upgradeCost(it); if (S.gold - c.gold > 60 * r && it.k <= Math.min(...order.filter(o => eq[o]).map(o => eq[o].k)) + (s === 'main' ? 1 : 0) && ok(St.upgrade(S, it.u, ev))) { did = true; break; } }
    if (!did) break;
  }
  const slots = S.ed >= 3 ? 3 : 2, bar = b.bar.filter(id => skillUsable(S, id, styleOf(S))).slice(0, slots);
  if (skillUsable(S, 'A02', style) && !bar.includes('A02') && style !== 'bow' && !b.noMend) bar[slots - 1] = 'A02';
  S.bar = [null, null, null]; bar.forEach((id, i) => { S.bar[i] = id; });
  shopping(S, style);
}
// How a place feels right now: HP share lost per win, seconds per fight, wins out of 12 without potions or rest between them being counted.
export function probe(S0, n) {
  if (n.kind !== 'normal') return null; const S = JSON.parse(JSON.stringify(S0)); let hp = 0, tk = 0, w = 0, l = 0; S.pol.hp = false; S.pol.fallback = null; St.retreat(S); if (!ok(St.startRun(S, n.id))) return null;
  for (let i = 0; i < 12 && S.run.phase !== 'stop'; i++) { const D = derive(S); S.vit = { hp: D.hp * MU, mp: D.mp * MU, st: D.st * MU }; let g = 0; while (S.run.phase !== 'fight' && g++ < 2000) advance(S, 1, null); const f = S.run.f, t0 = S.tick; while (S.run.phase === 'fight' && g++ < 8000) advance(S, 1, null); hp += f.taken / (D.hp * MU); tk += (S.tick - t0) / 20; S.run.phase === 'win' ? w++ : l++; S.run.loss = 0; }
  return { hp: +(hp / (w + l)).toFixed(2), s: +(tk / (w + l)).toFixed(1), l };
}
export function runFor(B, seconds) { let left = seconds * 20; while (left > 0) { const n = Math.min(left, 6000); play(B.S, n); left -= n; if (B.S.run && B.S.run.phase === 'stop') return B.S.run.stop; } return null; }
export const frontier = (S) => NODES.find(n => !nodeCleared(S, n.id) && nodeOpen(S, n.id));
// Plays until the edition's final boss falls or the time budget ends.
export function playEdition(B, maxHours, marks) {
  const S = B.S, t0 = S.stat.ticks, lim = maxHours * 72000; let lastFarm = null, stuck = 0;
  const mark = (k) => marks && marks.push({ k, p: probe(S, NODE[k.split(' ')[0]]), h: +((S.stat.ticks - t0) / 72000).toFixed(2), lv: S.lv, pw: powerScore(derive(S)) });
  manage(B);
  while (!S.fin && S.stat.ticks - t0 < lim) {
    const n = frontier(S); if (!n) throw new Error('no frontier');
    if (n.kind === 'normal') {
      if (!ok(St.startRun(S, n.id))) { S.pending = []; continue; }
      const d0 = S.stat.deaths; let guard = 0;
      while (!nodeCleared(S, n.id) && guard++ < 400) { play(S, 1200); if (S.run.phase === 'stop') { St.retreat(S); manage(B); farmBack(B, n, 600); break; } if (guard % 10 === 0) { St.retreat(S); manage(B); advance(S, 400, null); if (nodeCleared(S, n.id)) break; St.startRun(S, n.id); } }
      St.retreat(S); manage(B); if (nodeCleared(S, n.id)) { mark(n.id); B.deaths = S.stat.deaths - d0; }
    } else {
      St.startRun(S, n.id); let g = 0; while (S.run.phase !== 'done' && g++ < 4000) play(S, 200);
      const won = S.run.wins > 0, last = S.run.last; St.retreat(S); manage(B);
      if (won) { mark(n.id + (B.fails[n.id + S.ed] ? ' x' + B.fails[n.id + S.ed] : '')); }
      else { B.fails[n.id + S.ed] = (B.fails[n.id + S.ed] || 0) + 1; B.lastLoss = last; farmBack(B, n, 900); }
    }
  }
  return S.fin;
}
function farmBack(B, n, secs) { const S = B.S; let id = 'r0' + n.r + '_d'; const seq = ['d', 'c', 'b', 'a']; for (const k of seq) { id = 'r0' + n.r + '_' + k; if (nodeCleared(S, id)) break; id = n.r > 1 ? 'r0' + (n.r - 1) + '_d' : 'r01_a'; } St.startRun(S, id); runFor(B, secs); St.retreat(S); manage(B); }
export function spendMemory(B) { let any = true; while (any) { any = false; for (const id of ['mem_dis1', 'mem_sch1', 'mem_dis2', 'mem_sch2', 'mem_dis3', 'mem_dis4', ...MEMORY.map(m => m.id)]) if (ok(St.buyMem(B.S, id))) any = true; } }
