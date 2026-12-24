// Reachability + capture proof: every campaign level is cleaned to 100% by the scripted driver with real physics.
// node tests/sweep.mjs [zero]   'zero' = untouched stats and first machine; default = a modest legal build.
import fs from 'node:fs'; import os from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { buildLevel, navGrid, approachable } from '../src/content/levels.js'; import { Sim, equipment } from '../src/game/sim.js'; import { autoplay } from '../src/game/bot.js';
if (!isMainThread) {
  const { ids, zero } = workerData; for (const id of ids) {
    const l = buildLevel(id), nav = navGrid(l), far = l.objs.filter((o) => !approachable(l, nav, o.x, o.y, 44)).length, k = Math.round(id * 0.5), s = new Sim(l, equipment(zero ? { power: 0, range: 0, speed: 0 } : { power: k, range: k, speed: k }, zero ? 0 : Math.floor((id - 1) / 20))), at = autoplay(s, 'direct', 1, 60 * 60 * 60);
    parentPort.postMessage({ id, total: s.total, got: s.captured, far, flags: l.flags.length, props: l.props.length, secs: Math.round(s.tick / 60), s80: Math.round(at.s80 / 60), s90: Math.round(at.s90 / 60) });
  }
} else {
  const zero = process.argv[2] === 'zero', n = Math.min(4, os.cpus().length), rows = []; const t0 = Date.now();
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { zero, ids: Array.from({ length: 200 }, (_, k) => k + 1).filter((k) => k % n === i) } }); w.on('message', (r) => rows.push(r)); w.on('error', no); w.on('exit', ok); })));
  rows.sort((a, b) => a.id - b.id); const bad = rows.filter((r) => r.got !== r.total || r.far || r.flags); fs.mkdirSync('docs/data', { recursive: true }); fs.writeFileSync(`docs/data/sweep-${zero ? 'zero' : 'normal'}.json`, JSON.stringify(rows));
  const slow = rows.reduce((a, b) => (a.secs > b.secs ? a : b)); console.log(`${zero ? 'zero-stat M01' : 'modest build'}: ${rows.length} levels, ${rows.reduce((a, r) => a + r.got, 0)}/${rows.reduce((a, r) => a + r.total, 0)} pieces captured, failures ${bad.length}, longest L${slow.id} ${slow.secs} s, ran in ${((Date.now() - t0) / 1000).toFixed(0)} s`); if (bad.length) { console.log(bad.slice(0, 20)); process.exitCode = 1; }
}
