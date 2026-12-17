/* Headless economy simulation (V2): a scripted "average player" plays N days of buy / sell / rift.
 * usage: node tools/sim.js [days] [seed] [skill 0..1] [adsPerDay 0..3] [--quiet] */
const load = require('./loadlogic');
function run(days, seed, skill, adsPerDay, quiet) {
  const CS = load();
  const G = CS.Game, C = CS.Config;
  CS.Shop.newCareer(seed);
  const rnd = CS.rngFor(seed, 'simbot');
  const log = [];
  const firsts = {};
  const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd.next(); return (s - 3) / 3; };
  let S;
  for (let d = 0; d < days; d++) {
    S = G.S;
    let dayRev = 0, daySpent = 0;
    while (S.day_.qi < S.day_.queue.length) {
      if (!CS.Shop.arrive().ok) throw new Error('arrive failed');
      S = G.S; const v = S.day_.visit;
      if (v.kind === 'basil') CS.World.basilDone();
      else if (v.kind === 'special') { if (!(v.canDeliver && CS.World.storyDeliver().ok)) CS.World.storyLater(); }
      else if (v.kind === 'seller') {
        // inspect what the shop can check (if patient enough), skip obvious traps, then haggle
        while (CS.Shop.canInspect(G.S, G.S.day_.visit) && rnd.chance(0.5 + 0.4 * skill)) CS.Shop.inspect();
        S = G.S; const sv = CS.Shop.sellerView(S, S.day_.visit), w = S.day_.visit;
        if (sv.isHot) { CS.Shop.report(); }
        else {
          const target = sv.fair * (0.55 + 0.2 * (1 - skill));
          const reserve = 25;
          let tries = 0;
          while (G.S.day_.visit.state === 'offer' && tries < 3) {
            const vv = G.S.day_.visit;
            if (vv.ask <= target && G.S.coin >= vv.ask + reserve) { CS.Shop.sellerAccept(); break; }
            const off = Math.round(Math.min(target, vv.ask * (0.6 + 0.12 * tries)));
            if (off < 1 || G.S.coin < off + reserve) break;
            CS.Shop.sellerOffer(off); tries++;
          }
          if (G.S.day_.visit.state === 'offer') CS.Shop.reject();
          if (G.S.day_.visit.result === 'bought') daySpent += G.S.day_.visit.boughtPrice;
        }
      } else if (v.state === 'browse') CS.Shop.reject();
      else {
        // counter once at +20%, accept whatever comes back
        CS.Shop.counter(Math.round(v.offer * 1.2));
        if (G.S.day_.visit.state !== 'done') CS.Shop.accept();
      }
      S = G.S; if (S.day_.visit.soldPrice) dayRev += S.day_.visit.soldPrice;
      if (S.day_.visit.state !== 'done') throw new Error('visit stuck ' + S.day_.visit.kind);
      CS.Shop.dismissVisit(); S = G.S;
    }
    S.orders.active.slice().forEach((o) => CS.World.deliverOrder(o.oid));
    G.S.goals.list.forEach((g, i) => { if (g.done && !g.claimed) CS.World.claimGoal(i); });
    S = G.S;
    if (S.shopLv >= 2) { const best = S.inv.slice().sort((a, b) => b.val - a.val).find((x) => { const q = CS.Shop.restoreQuote(S, x.uid); return q && !q.blocked && q.cost < S.coin * 0.2; }); if (best) CS.Shop.restore(best.uid); }
    S = G.S;
    // dump replicas and surplus commons
    S.inv.filter((x) => x.fake && x.known).forEach((x) => CS.Shop.clearance(x.uid));
    S = G.S;
    if (S.inv.length > 30) S.inv.slice().sort((a, b) => a.val - b.val).slice(0, 5).forEach((x) => CS.Shop.clearance(x.uid));
    CS.Shop.closeShop(); CS.Shop.toNight();
    // spending priority: research > shop > claw, keep a buying reserve
    for (let k = 0; k < 3; k++) {
      S = G.S;
      for (const e of CS.ERAS) { const rs = CS.Shop.researchStatus(S, e); if (!rs.done && rs.ready && S.coin >= rs.cost + 40) CS.Shop.research(e); }
      S = G.S;
      if (S.shopLv < 6 && S.coin >= C.shopLevels[S.shopLv].cost + 40) CS.Shop.upgradeShop();
      S = G.S;
      if (S.clawLv < 6 && S.coin >= C.clawLevels[S.clawLv].cost + 40) CS.Shop.upgradeClaw();
    }
    S = G.S;
    if (S.shopLv >= 2 && !firsts.up) firsts.up = S.day;
    if (S.clawLv >= 2 && !firsts.up) firsts.up = S.day;
    CS.ERAS.forEach((e) => { if (S.research[e] && firsts[e] === undefined) firsts[e] = S.day; });
    const eras = CS.ERAS.filter((e) => S.research[e]);
    // newest era most nights, the previous one sometimes (discoveries gate research)
    const era = eras[eras.length - 1 - (eras.length > 1 && Object.keys(S.disc).filter((id) => id.startsWith(eras[eras.length - 1])).length > 25 && d % 3 === 0 ? 1 : 0)];
    const type = G.riftTypeUnlocked(S, 'unstable') && S.clawLv >= 3 ? 'unstable' : G.riftTypeUnlocked(S, 'standard') ? 'standard' : 'stable';
    let grabs = 0, lootVal = 0, ads = 0;
    // watch reward ads (the bot's habit) before opening
    for (let a = 0; a < adsPerDay; a++) if (CS.Monet.grantAdCrystal().ok) ads++;
    let r = G.S.crystal ? CS.Rift.open(era, type) : { ok: false };
    S = G.S;
    if (r.ok) {
      while (G.S.phase === 'rift') {
        S = G.S; const R = S.rift;
        CS.Rift.tick(S, 2);
        const act = CS.Rift.activeTargets(R).filter((x) => !(R.fails[x.tid] !== undefined && R.elapsed - R.fails[x.tid] < C.failRecover));
        if (!act.length || !CS.Rift.canPull(S)) { CS.Rift.finish(); break; }
        // pick the most valuable target (free crystals first)
        act.sort((a, b) => (b.itemId === 'crystal' ? 1e9 : CS.Items.get(b.itemId).base) - (a.itemId === 'crystal' ? 1e9 : CS.Items.get(a.itemId).base));
        const pos = 0.5 + gauss() * (0.42 - 0.32 * skill);
        if (CS.Rift.press(act[0].tid, pos).ok) { grabs++; CS.Rift.commit(); } else { CS.Rift.finish(); break; }
      }
      lootVal = G.S.summary ? G.S.summary.value : 0;
    }
    if (!CS.Shop.startNextDay().ok) throw new Error('next day failed');
    S = G.S;
    const prev = log[log.length - 1];
    if (!quiet && prev && (prev.shop !== S.shopLv || prev.claw !== S.clawLv || prev.eras !== Object.keys(S.research).length)) console.log('  day', S.day, 'shop', S.shopLv, 'claw', S.clawLv, 'eras', Object.keys(S.research).join(','));
    log.push({ day: S.day, coin: S.coin, cr: S.crystal, rep: S.rep, shop: S.shopLv, claw: S.clawLv, eras: Object.keys(S.research).length, inv: S.inv.length, disc: Object.keys(S.disc).length, dayRev, daySpent, lootVal, grabs, ads, type });
  }
  return { CS, S: G.S, log, firsts };
}
module.exports = run;
if (require.main === module) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const quiet = process.argv.includes('--quiet');
  const days = +args[0] || 60, seed = +args[1] || 777, skill = args[2] !== undefined ? +args[2] : 0.5, ads = args[3] !== undefined ? +args[3] : 0;
  const { S, log, firsts } = run(days, seed, skill, ads, quiet);
  if (!quiet) log.forEach((l, i) => { if (i % 10 === 0 || i === log.length - 1) console.log(JSON.stringify(l)); });
  const net = log.length > 1 ? Math.round((log[log.length - 1].coin - log[0].coin + S.stats.coinSpent) / log.length) : 0;
  console.log('firsts', JSON.stringify(firsts), 'avgGross/day', net, 'bought', S.stats.bought, 'sold', S.stats.sold, 'flip', S.stats.flipProfit, 'fakes', S.stats.fakesBought, 'hotRep', S.stats.hotReported, 'conf', S.stats.confiscated, 'pulls', S.stats.crystalsSpent, 'rep', S.rep);
  console.log('ach', Object.keys(S.ach).length, 'events', Object.keys(S.events.seen).length, 'stories', S.stats.storyStages, 'orders', S.stats.ordersDone, 'rivalWins', S.stats.rivalWins, '/', S.rival.history.length, 'endgame', S.flags.endgame);
}
