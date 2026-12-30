// Denge ölçümü: bot N koşu oynar. node test/bot.mjs [koşu] [kilim] [kalıcı güç 0..1] [beceri 0..1]
import { readFileSync } from 'fs'; const src = ['data', 'loom', 'sim'].map(f => readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')).join('\n');
const X = new Function(src + ';return {Loom,Sim,U,FOE,REL,CORE,KILIM,SHOP,TYPES,TMUL,mulberry,waveSize};')(); const { Loom, Sim, KILIM, SHOP, mulberry } = X;
const N = +(process.argv[2] || 60), only = process.argv[3] && process.argv[3] !== '-' ? [process.argv[3]] : Object.keys(KILIM), mp = +(process.argv[4] || 0), skill = +(process.argv[5] ?? 1), LIM = +(process.argv[6] || 10), port = process.argv[7] !== 'yatay';
const [W, H] = port ? [130, 160] : [230, 104];
for (const kid of only) {
  const reach = [], per = {}; let wins = 0, time = 0, pulls = 0, lines = 0, wk = 0, wkMax = 0; const tierN = {}, dealt = {};
  for (let s = 0; s < N; s++) {
    const rng = mulberry(s * 7919 + 13); Loom.setRng(rng); const up = {}; for (const k in SHOP) up[k] = Math.round(SHOP[k].max * mp); const r = Loom.newRun(kid, { up, gear: {} });
    const weave = (live, sim) => { const { row } = Loom.roll(r); const max = Loom.shiftMax(r) - r.shiftUsed, b = rng() < skill ? Loom.bestShift(r, row, max) : { off: 0 }; const c = Loom.commit(r, row, b.off); for (const g of c.gains) { if (g.bundle) Loom.bundle(r, g.min); else { const ev = Loom.addUnit(r, g.type, g.tier); if (sim) { for (const t of [...r.ask]) Loom.setPath(r, t, rng() < 0.5 ? 'A' : 'B'); sim.syncArmy(ev); } } } for (const t of [...r.ask]) Loom.setPath(r, t, rng() < 0.5 ? 'A' : 'B'); };
    while (r.wave <= LIM) {
      while ((r.free > 0 || r.ip >= Loom.cost(r)) && r.wavePulls < 30) { Loom.pay(r); weave(); }
      const w0 = r.warp, sim = new Sim(r, W, H, rng); let k = 0; while (!sim.over && k++ < 30 * 240) { sim.step(1 / 30); if (sim.live > 0 && k % 15 === 0) { sim.live--; const m = 1 + Loom.rel(r, 'hizir'); for (let i = 0; i < m; i++) weave(true, sim); sim.beat(); } wk++; wkMax = Math.max(wkMax, sim.foes.length); }
      const q = per[r.wave] ||= { n: 0, t: 0, leak: 0, army: 0, ip: 0, lose: 0, pulls: 0, dead: 0, bun: 0, ln: 0, u: 0 }; q.n++; q.t += sim.t; q.leak += w0 - r.warp; q.army += Loom.power(r); q.ip += sim.ip; q.pulls += r.wavePulls; q.dead += sim.units.filter(u => u.dead).length / sim.units.length; q.bun += r.bundles.length; q.ln += (r.stats.lines - (r._l || 0)) / Math.max(1, r.wavePulls); r._l = r.stats.lines; q.u += r.army.length; time += sim.t; for (const t in sim.dealt) dealt[t] = (dealt[t] || 0) + sim.dealt[t];
      if (sim.over !== 'win') { q.lose++; if (!sim.over) q.stall = (q.stall || 0) + 1; break; }
      r.free += sim.live; r.ip += 22 + 5 * r.wave + Math.min(20 * Loom.rel(r, 'altin'), Math.round(r.ip * 0.1 * Loom.rel(r, 'altin'))); for (const b of r.bundles) { const o = Loom.open(r, b); if (o.k === 'motif' && r.basket[o.t]) Loom.addMotif(r, o.t, o.n); } r.bundles = [];
      if (r.wave % 2 === 1) { const o = Loom.coreOffer(r); if (o.length) Loom.takeCore(r, o[Math.floor(rng() * o.length)]); }
      Loom.endWave(r); for (const o of Loom.stock(r)) if (o.k === 'rel' && o.r >= 1 && r.ip > o.p + 40) Loom.buy(r, o); else if (o.k === 'warp' && r.warp < r.warpMax * 0.6 && r.ip > o.p) Loom.buy(r, o);
    }
    if (r.wave > LIM) wins++; reach.push(r.wave); pulls += r.pulls; lines += r.stats.lines; for (const u of r.army) tierN[u.tier] = (tierN[u.tier] || 0) + 1 / N;
  }
  reach.sort((a, b) => a - b); console.log(`\n${kid}: kazanma ${(wins / N * 100).toFixed(0)}%  medyan dalga ${reach[N >> 1]}  sıra/çekiliş ${(lines / pulls).toFixed(2)}  çekiliş/koşu ${(pulls / N).toFixed(0)}  savaş süresi ${(time / N / 60).toFixed(1)} dk  ekranda en çok ${wkMax}`); console.log('ordu', Object.entries(tierN).map(([k, v]) => k + ':' + v.toFixed(1)).join(' '), ' hasar', Object.entries(dealt).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / Object.values(dealt).reduce((a, b) => a + b) * 100).toFixed(0) + '%').join(' '));
  for (const w in per) { const q = per[w]; console.log(`D${w} n${q.n} süre ${(q.t / q.n).toFixed(0)}s sızan ${(q.leak / q.n).toFixed(1)} güç ${(q.army / q.n).toFixed(0)} ip ${(q.ip / q.n).toFixed(0)} birim ${(q.u / q.n).toFixed(0)} sıra ${(q.ln / q.n).toFixed(2)} çekiliş ${(q.pulls / q.n).toFixed(1)} ölen ${(q.dead / q.n * 100).toFixed(0)}% çıkın ${(q.bun / q.n).toFixed(1)} kayıp ${q.lose}${q.stall ? ' TAKILDI ' + q.stall : ''}`); }
}
