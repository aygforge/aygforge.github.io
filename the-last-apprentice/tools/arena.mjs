// Win-rate probe: a fixed-level, fixed-gear hero against one boss, 40 seeds.
import { newBot, manage, BUILDS } from './bot.mjs';
import * as St from '../src/sim/state.js'; import * as P from '../src/sim/progress.js';
import { advance } from '../src/sim/engine.js'; import { derive } from '../src/sim/stats.js';
import { REGIONS } from '../src/data/world.js';
export function probe(build, { lv = 80, ed = 4, T = 8, q = 2, k = 5, node = 'r08_f', N = 40, bar, off, noWard } = {}) {
  let w = 0, time = 0, left = 0;
  for (let s = 0; s < N; s++) {
    const B = newBot(build, 'ar' + s), S = B.S; S.ed = ed; S.lv = lv; S.bossSp = Math.min(8, T); S.mast[B.b.style].lv = Math.min(50, Math.round(lv * 0.65)); S.pol.auto = false;
    for (const R of REGIONS) { if (R.n > T) break; for (const x of 'abcdef') S.nodes['r0' + R.n + '_' + x] = { k: 99, c: x === node[4] && R.n === +node[2] ? 0 : 1 }; if (R.n < T || node[4] !== 'f') S.pages['page_r0' + R.n + '_f'] = 1; if (R.n < T) { S.pages['page_r0' + R.n + '_c'] = 1; S.pages['page_r0' + R.n + '_f'] = 1; } }
    S.pages['page_r0' + T + '_f'] = 1; S.bag = []; S.eq = {};
    const t = B.b.style; for (const y of [t, off || (t === 'blade' ? 'shield' : 'focus'), 'head', 'body', 'legs', 'boots', 'charm', 'ring']) { const it = P.makeItem(S, 'r0' + T + '_' + y, q, null, k); S.bag.push(it); St.equip(S, it.u); }
    if (bar) B.b = { ...B.b, bar, noMend: 1 };
    S.gold = 0; manage(B); const D = derive(S); S.vit = { hp: D.hp * 1000, mp: D.mp * 1000, st: D.st * 1000 };
    const t5 = T >= 5 ? 'g' : T >= 2 ? 'm' : 's'; S.items['potion_hp_' + t5] = 20; S.items['potion_mp_' + t5] = 20; S.items.arrow_steel = 500; S.items.potion_ward = noWard ? 0 : T >= 4 ? 3 : 0;
    St.startRun(S, node); const t0 = S.tick; while (S.run.phase !== 'done') advance(S, 40, null);
    w += S.run.wins; time += (S.tick - t0) / 20; if (!S.run.wins) left += S.run.last.left;
  }
  return `${build.padEnd(6)} win ${(w / N * 100).toFixed(0)}% t ${(time / N).toFixed(0)}s left ${(left / Math.max(1, N - w)).toFixed(0)}%`;
}
if ((process.argv[1] || '').endsWith('arena.mjs')) for (const [ed, q] of [[1, 2], [2, 2], [3, 2], [4, 2], [4, 3]]) console.log('ed' + ed, 'q' + q, Object.keys(BUILDS).map(b => probe(b, { ed, q, lv: ed === 1 ? 74 : 80 })).join(' | '));
