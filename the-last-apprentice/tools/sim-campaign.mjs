import { newBot, playEdition, spendMemory } from './bot.mjs';
import { beginRevision } from '../src/sim/state.js';
const [, , builds = 'blade,bow,staff', eds = '1', seeds = '1', verbose = ''] = process.argv;
for (const b of builds.split(',')) for (let s = 1; s <= +seeds; s++) {
  const B = newBot(b, 'seed' + s); let tot = 0;
  for (let e = 1; e <= +eds; e++) {
    const t0 = B.S.stat.ticks, marks = [], fin = playEdition(B, 120, marks), h = (B.S.stat.ticks - t0) / 72000; tot += h;
    console.log(b, 's' + s, 'ED' + e, fin ? 'WIN' : 'FAIL', h.toFixed(1) + 'h', 'lv' + B.S.lv, 'kills', B.S.stat.kills, 'deaths', B.S.stat.deaths, 'mast', B.S.mast[B.b.style].lv, 'gold', B.S.gold, 'gear', Object.keys(B.S.coll.gear).length, fin ? '' : JSON.stringify(B.lastLoss));
    if (verbose) console.log('  ' + marks.filter(m => verbose === 'all' || /_[ef]/.test(m.k)).map(m => `${m.k}@${m.h}h L${m.lv} P${m.pw}`).join('\n  '));
    if (!fin) break;
    if (e < +eds) { beginRevision(B.S, B.b.style); spendMemory(B); }
  }
  console.log('  total', tot.toFixed(1) + 'h');
}
