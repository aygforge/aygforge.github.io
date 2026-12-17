/* Headless economy simulation: a scripted "average player" plays N days.
 * usage: node tools/sim.js [days] [seed] [skill 0..1] */
const load = require('./loadlogic');
function run(days, seed, skill, quiet) {
  const CS = load();
  const G = CS.Game;
  CS.Shop.newCareer(seed);
  const rnd = CS.rngFor(seed, 'simbot');
  const log = [];
  const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd.next(); return (s - 3) / 3; };
  let S;
  for (let d = 0; d < days; d++) {
    S = G.S;
    let dayRev = 0;
    while (S.day_.qi < S.day_.queue.length) {
      if (!CS.Shop.arrive().ok) throw new Error('arrive failed');
      S = G.S; const v = S.day_.visit;
      if (v.kind === 'basil') CS.World.basilDone();
      else if (v.kind === 'special') { if (!(v.canDeliver && CS.World.storyDeliver().ok)) CS.World.storyLater(); }
      else if (v.state === 'browse') CS.Shop.reject();
      else {
        // counter once at +20%, accept whatever comes back
        CS.Shop.counter(Math.round(v.offer * 1.2));
        if (G.S.day_.visit.state !== 'done') CS.Shop.accept();
      }
      S = G.S; if (S.day_.visit.soldPrice) dayRev += S.day_.visit.soldPrice;
      if (S.day_.visit.state !== 'done') throw new Error('visit stuck');
      CS.Shop.dismissVisit(); S = G.S;
    }
    S.orders.active.slice().forEach((o) => CS.World.deliverOrder(o.oid));
    G.S.goals.list.forEach((g, i) => { if (g.done && !g.claimed) CS.World.claimGoal(i); });
    // restore the best item if possible
    S = G.S;
    if (S.shopLv >= 2) { const best = S.inv.slice().sort((a, b) => b.val - a.val).find((x) => { const q = CS.Shop.restoreQuote(S, x.uid); return q && !q.blocked && q.cost < S.coin * 0.2; }); if (best) CS.Shop.restore(best.uid); }
    // dump surplus commons when inventory is huge
    S = G.S;
    if (S.inv.length > 40) S.inv.slice().sort((a, b) => a.val - b.val).slice(0, 6).forEach((x) => CS.Shop.clearance(x.uid));
    CS.Shop.closeShop(); CS.Shop.toNight();
    // spending priority: research > claw > shop, keep a reserve
    for (let k = 0; k < 3; k++) {
      S = G.S;
      for (const e of CS.ERAS) { const rs = CS.Shop.researchStatus(S, e); if (!rs.done && rs.ready) CS.Shop.research(e); }
      S = G.S;
      if (S.shopLv < 6 && S.coin >= CS.Config.shopLevels[S.shopLv].cost + 30) CS.Shop.upgradeShop();
      S = G.S;
      if (S.clawLv < 6 && S.coin >= CS.Config.clawLevels[S.clawLv].cost + 30) CS.Shop.upgradeClaw();
    }
    S = G.S;
    if (S.crystal < 2 && S.coin > 120) CS.Shop.buyCrystal ? null : null; // crystal exchange only in day; bot buys next morning
    const eras = CS.ERAS.filter((e) => S.research[e]);
    const era = eras[eras.length - 1 - (d % Math.min(2, eras.length))];
    const type = G.riftTypeUnlocked(S, 'unstable') && S.crystal >= CS.Rift.cost(S, era, 'unstable') + 2 ? 'unstable' : G.riftTypeUnlocked(S, 'standard') ? 'standard' : 'stable';
    let r = CS.Rift.open(era, type);
    if (!r.ok) r = CS.Rift.open(era, 'stable');
    if (!r.ok) r = CS.Rift.open('ww', 'stable');
    if (!r.ok && CS.Rift.emergencyAvailable(G.S)) r = CS.Rift.open('ww', 'emergency');
    if (!r.ok && !quiet) console.log('  rift fail day', G.S.day, r.err, 'cr', G.S.crystal, era, type);
    let grabs = 0, lootVal = 0;
    S = G.S;
    if (r.ok) {
      let t = 0, next = 0.8, state = 'idle';
      while (G.S.phase === 'rift') {
        S = G.S; const R = S.rift;
        CS.Rift.tick(S, 0.1); t += 0.1;
        if (t >= next) {
          if (!R.pending) {
            const act = CS.Rift.activeTargets(R).filter((x) => !(R.fails[x.tid] && R.elapsed - R.fails[x.tid] < CS.Config.failRecover));
            if (act.length && CS.Rift.timeLeft(R) > 1.5) {
              const pos = 0.5 + gauss() * (0.45 - 0.35 * skill);
              if (CS.Rift.press(act[0].tid, pos).ok) { grabs++; next = t + 1.4; }
              else next = t + 0.5;
            } else next = t + 0.5;
          } else { CS.Rift.commit(); next = t + 1.4; }
        }
        S = G.S;
        if (S.rift && CS.Rift.timeLeft(S.rift) <= 0) { if (S.rift.pending) CS.Rift.commit(); CS.Rift.finish(); }
      }
      lootVal = G.S.summary.value;
    }
    if (!CS.Shop.startNextDay().ok) throw new Error('next day failed');
    S = G.S;
    // morning: buy a crystal if short
    for (let k = 0; k < 4 && G.S.crystal < 4 && G.S.coin > 150 + CS.Shop.crystalPrice(G.S); k++) CS.Shop.buyCrystal();
    S = G.S;
    const prev = log[log.length - 1];
    if (!quiet && prev && (prev.shop !== S.shopLv || prev.claw !== S.clawLv || prev.eras !== Object.keys(S.research).length)) console.log('  day', S.day, 'shop', S.shopLv, 'claw', S.clawLv, 'eras', Object.keys(S.research).join(','));
    log.push({ day: S.day, coin: S.coin, cr: S.crystal, rep: S.rep, shop: S.shopLv, claw: S.clawLv, eras: Object.keys(S.research).length, inv: S.inv.length, disc: Object.keys(S.disc).length, dayRev, lootVal, grabs, type });
  }
  return { CS, S: G.S, log };
}
module.exports = run;
if (require.main === module) {
  const days = +process.argv[2] || 60, seed = +process.argv[3] || 777, skill = process.argv[4] !== undefined ? +process.argv[4] : 0.5;
  const { S, log } = run(days, seed, skill);
  log.forEach((l, i) => { if (i % 3 === 0 || i === log.length - 1) console.log(JSON.stringify(l)); });
  console.log('ach', Object.keys(S.ach).length, 'events', Object.keys(S.events.seen).length, 'stories', S.stats.storyStages, 'orders', S.stats.ordersDone, 'rivalWins', S.stats.rivalWins, '/', S.rival.history.length, 'endgame', S.flags.endgame);
}
