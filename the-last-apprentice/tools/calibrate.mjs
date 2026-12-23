// Finds boss multipliers so three builds beat each boss near its recommended level. Prints a table for balance.js.
import { TUNE } from '../src/data/balance.js';
import { newBot, playEdition } from './bot.mjs';
const seeds = +(process.argv[2] || 2), iters = +(process.argv[3] || 14);
const want = { e: [0, 7.5, 15.5, 24.5, 33.5, 42.5, 51.5, 61, 72], f: [0, 9.5, 17.5, 26.5, 35.5, 44.5, 53.5, 63.5, 75] };
for (let it = 0; it < iters; it++) {
  const lv = { e: Array(9).fill(0).map(() => []), f: Array(9).fill(0).map(() => []) }; const out = [];
  for (const b of ['blade', 'bow', 'staff']) for (let s = 1; s <= seeds; s++) {
    const B = newBot(b, 'cal' + s), marks = []; const fin = playEdition(B, 80, marks);
    for (const m of marks) { const x = m.k.match(/^r0(\d)_([ef])/); if (x) lv[x[2]][+x[1]].push(m.lv); }
    out.push(b + s + ':' + (fin ? '' : 'FAIL ') + (B.S.stat.ticks / 72000).toFixed(1) + 'h L' + B.S.lv + ' d' + B.S.stat.deaths);
  }
  console.log(it, out.join(' | '));
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const gain = 0.6 * Math.pow(0.88, it);
  for (const k of ['e', 'f']) for (let r = 1; r <= 8; r++) { const a = avg(lv[k][r]); if (a == null) TUNE[k][r] *= 0.93; else TUNE[k][r] = Math.min(3, Math.max(0.5, TUNE[k][r] * Math.pow(want[k][r] / a, gain * 1.6))); }
  console.log('   lvE', lv.e.slice(1).map(a => avg(a)?.toFixed(0)).join(' '), ' lvF', lv.f.slice(1).map(a => avg(a)?.toFixed(0)).join(' '));
  console.log('   e', TUNE.e.map(x => +x.toFixed(2)).join(','), ' f', TUNE.f.map(x => +x.toFixed(2)).join(','));
}
