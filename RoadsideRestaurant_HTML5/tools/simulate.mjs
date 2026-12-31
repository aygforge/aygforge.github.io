// Tohumlu denge simülasyonu. Kullanım: node tools/simulate.mjs [tohumSayısı=20] [gün=100] [stratejiler|all] [çıktı.json]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

export const STRATEGIES = {
  buyOnly: { o: { staff: false }, note: 'yalnız posta siparişi, çalışan yok' },
  farmGather: { o: { staff: false, farm: true, wood: true, gather: true, fish: true }, note: 'bahçe, odun, toplama, balık; çalışan yok' },
  staff: { o: { staff: true }, note: 'dört çalışanla' },
  earlyClose: { o: { staff: false, closeTick: 3600 }, note: 'her gün 14.00’te kapatır' },
  casual: { o: { staff: true, reaction: 60, openAt: 1200, closeTick: 6600, quests: false, target: 6 }, note: 'ağır elli oyuncu: 3 sn tepki, 10.00–19.00 açık, ilan almaz' },
  collector: { o: { staff: true, farm: true, wood: true, gather: true, fish: true, collect: true }, note: 'her sistemi kullanan koleksiyoncu; içerik kapsamı için' },
  broke: { o: { staff: false }, broke: true, note: '2. gün kasa ve kiler sıfırlanır; destek sepetiyle toparlanma' },
};
if (!isMainThread) {
  const { Bot, Game } = await import('../tests/bot.mjs'); const { checkInvariants } = await import('../src/domain/invariants.js'); const { activeSeats } = await import('../src/domain/service.js');
  parentPort.on('message', ({ strat, seed, days }) => {
    const t0 = performance.now(), st = STRATEGIES[strat], G = Game.create(seed, 'sim'), b = new Bot(G, st.o), S = G.S, out = { strat, seed, snaps: {}, ranks: {}, ch: {}, bad: null, minGold: 1e9, relief: 0, daily: [], ev: {} };
    // Hizmet ölçümü: geliş → oturma → servis → hesap (gerçek saniye, 20 tik), dereceye göre toplanır.
    const at = new Map(), m = (out.svc = {}), lap = (id, k) => { const q = at.get(id); if (!q) return; const r = (m[S.rank] ??= { n: {}, s: {} }); r.n[k] = (r.n[k] || 0) + 1; r.s[k] = (r.s[k] || 0) + (S.tick - q.t) / 20; q.t = S.tick; };
    out.paid = 0; out.unpaid = 0; out.noMenu = 0; out.barIn = 0; out.apology = 0;
    G.bus.on('arrived', (e) => at.set(e.id, { t: S.tick })); G.bus.on('seated', (e) => { if (!at.has(e.id)) at.set(e.id, { t: S.tick }); lap(e.id, 'seat'); }); G.bus.on('served', (e) => lap(e.id, 'serve')); G.bus.on('paid', (e) => { lap(e.id, 'bill'); at.delete(e.id); out.paid++; });
    G.bus.on('exited', (e) => { if (at.delete(e.id)) out.unpaid++; }); G.bus.on('noMenu', () => out.noMenu++); G.bus.on('apology', () => out.apology++); G.bus.on('barFill', (e) => { out.barIn += e.n; }); G.bus.on('relief', () => out.relief++);
    G.bus.on('eventDone', (e) => { out.ev[e.id] = (out.ev[e.id] || 0) + 1; });
    b.onDay = (r) => {
      const bad = checkInvariants(S); if (bad && !out.bad) out.bad = `gün ${S.day}: ${bad}`; out.minGold = Math.min(out.minGold, S.gold);
      for (let k = 1; k <= S.rank; k++) if (!out.ranks[k]) out.ranks[k] = S.day - 1; for (let k = 1; k <= Math.min(5, S.chapter); k++) if (!out.ch[k]) out.ch[k] = S.day - 1;
      out.daily.push([r.customers, r.sales + r.tips, r.end, r.sat]);
      if (st.broke && S.day === 2) { const d = S.gold; S.gold = 0; S.dayStartGold = -Object.entries(S.ledger).reduce((s, [k, v]) => s + (['supplies', 'furniture', 'wages', 'invest'].includes(k) ? -v : v), 0); S.pantry = {}; S.player.bag = {}; S.crate = {}; S.orders = []; S.crateOrders = []; S.bar.slots = []; for (const f of S.furn) { if (f.fuel !== undefined) f.fuel = 0; if (f.job) f.job = null; } void d; }
      if ([30, 56, 100].includes(S.day - 1)) out.snaps[S.day - 1] = { gold: S.gold, paid: S.paid, rank: S.rank, chapter: S.chapter, revenue: S.revenue, sold: Object.keys(S.stats.sold).length, seats: activeSeats(S).length, stories: Object.values(S.regulars).filter((q) => q.seen >= 3).length, badges: Object.keys(S.badges || {}).length };
    };
    const ok = b.runDays(days); out.cover = { quests: Object.keys(S.questKinds), cups: Object.keys(S.cups), badges: Object.keys(S.badges), cooked: Object.keys(S.stats.cooked).length, sold: Object.keys(S.stats.sold).length, crops: Object.keys(S.stats.harvested).length, fish: Object.keys(S.stats.caught).length, stories: Object.values(S.regulars).reduce((q, x) => q + x.seen, 0), shifts: S.stats.shifts }; out.done = ok; out.day = S.day - 1; out.errors = b.errors; out.log = b.log.slice(0, 8); out.barLeft = S.bar.slots.reduce((q, x) => q + x.total, 0); out.portions = S.stats.portions; out.ms = Math.round(performance.now() - t0); parentPort.postMessage(out);
  });
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const n = +process.argv[2] || 20, days = +process.argv[3] || 100, names = !process.argv[4] || process.argv[4] === 'all' ? Object.keys(STRATEGIES) : process.argv[4].split(','), file = process.argv[5];
  const jobs = []; for (let s = 1; s <= n; s++) for (const strat of names) jobs.push({ strat, seed: 1000 + s * 37, days }); const res = []; const t0 = Date.now(), total = jobs.length;
  await Promise.all(Array.from({ length: Math.min(os.cpus().length, total) }, () => new Promise((done) => {
    const w = new Worker(fileURLToPath(import.meta.url)); const next = () => { const j = jobs.shift(); if (!j) { w.terminate(); done(); return; } w.postMessage(j); };
    w.on('message', (r) => { res.push(r); if (file) writeFileSync(file, JSON.stringify(res)); if (res.length % 10 === 0 || res.length === total) console.log(`${res.length}/${total} ${((Date.now() - t0) / 1000).toFixed(0)}s`); next(); }); w.on('error', (e) => { console.error(e); process.exitCode = 1; done(); }); next();
  })));
  const med = (a) => { a = a.filter((x) => x !== undefined).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : '-'; };
  for (const s of names) { const R = res.filter((r) => r.strat === s); console.log(s.padEnd(11), 'bitti', R.filter((r) => r.done).length + '/' + R.length, 'bozulma', R.filter((r) => r.bad).length, '| R1..R5 gün', [1, 2, 3, 4, 5].map((k) => med(R.map((r) => r.ranks[k]))).join(','), '| bölüm', [2, 3, 4, 5].map((k) => med(R.map((r) => r.ch[k]))).join(','), '| en az kasa', Math.min(...R.map((r) => r.minGold)), '| kasa', [30, 56, 100].map((d) => med(R.map((r) => (r.snaps[d] || {}).gold))).join('/')); }
  const U = (f) => new Set(res.flatMap(f)).size; console.log('kapsam (tüm koşular): görev', U((r) => r.cover.quests) + '/24', 'olay', U((r) => Object.keys(r.ev)) + '/16', 'kupa', U((r) => r.cover.cups) + '/8', 'başarı', U((r) => r.cover.badges) + '/36', 'en çok tarif', Math.max(...res.map((r) => r.cover.sold)) + '/48', 'ürün', Math.max(...res.map((r) => r.cover.crops)) + '/15', 'balık', Math.max(...res.map((r) => r.cover.fish)) + '/8', 'öykü', Math.max(...res.map((r) => r.cover.stories)) + '/30');
}
