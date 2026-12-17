/* Day phase: customer queue, visits, deterministic negotiation, restoration,
 * crystal exchange, clearance, upgrades & research, day/night transitions. */
(function (G) {
  'use strict';
  const CS = G.CS, U = CS.U, C = CS.Config, Game = CS.Game;
  const Shop = CS.Shop = {};

  /* ---------------- day lifecycle ---------------- */
  Shop.initDay = function (S) {
    const lv = Game.shopCfg(S);
    const rng = CS.rngFor(S.seed, 'queue', S.day);
    const n = rng.int(lv.cust[0], lv.cust[1]);
    const queue = [];
    const planned = CS.World.plannedStory(S);
    const usedN = new Set();
    let specialUsed = planned ? 1 : 0;
    for (let i = 0; i < n; i++) {
      if (planned && i === Math.min(1, n - 1)) { queue.push({ kind: 'special', id: planned }); continue; }
      if (specialUsed < 2 && rng.chance(lv.special * 0.5)) {
        const extra = CS.World.randomStoryCandidate(S, rng, planned);
        if (extra) { queue.push({ kind: 'special', id: extra }); specialUsed++; continue; }
      }
      const pool = CS.Customers.normal.filter((c) => !usedN.has(c.id));
      const c = rng.weighted(pool, (c) => {
        let w = 1;
        if (c.eras && c.eras.some((e) => S.research[e])) w += 1.5;
        const mem = S.custMem[c.id]; if (mem) w += Math.min(2, mem.good * 0.4);
        return w;
      });
      usedN.add(c.id);
      queue.push({ kind: 'normal', id: c.id });
    }
    if (S.day > 2 && S.day % 7 === 4) queue.splice(Math.min(2, queue.length), 0, { kind: 'basil', id: 'basil' });
    S.day_ = { queue, qi: 0, visit: null, revenue: 0, sales: 0, restored: 0, crystalsBought: 0, clearance: 0, closed: false,
      riftDone: false, newsSeen: false, rejectedServe: 0, served: 0, repStart: S.rep, log: [] };
  };

  Shop.newCareer = function (seed) {
    const S = Game.newState(seed);
    Game.S = S;
    CS.World.init(S);
    CS.World.morning(S, true);
    Shop.initDay(S);
    Game.save();
    return S;
  };

  /* ---------------- visit generation ---------------- */
  function tolOf(S, v, item) {
    const A = CS.Archetypes[v.arch];
    const cfg = C.neg;
    const eraMatch = v.eras && v.eras.includes(item.era);
    let interest = v.interestR + (eraMatch ? cfg.interestMatch : 0) + ((A.rarity[item.rarity] || 1) >= 1.5 ? cfg.interestRarity : 0);
    const trust = Math.min(cfg.trustTolMax, (v.trust || 0) * cfg.trustTolStep);
    const t = A.tol + interest + Game.shopCfg(S).tol / 100 + cfg.repTol * S.rep / 100 + trust;
    return U.clamp(t, cfg.tolMin, cfg.tolMax);
  }
  function evaluate(S, v, inst) {
    const item = CS.Items.get(inst.itemId);
    const mkt = CS.World.marketMult(S, item.era);
    const tol = tolOf(S, v, item);
    const fair = inst.val * mkt;
    const maxPay = Math.max(1, Math.min(v.budget, Math.floor(fair * tol)));
    return { maxPay, fair: Math.round(fair), mkt, offer: Math.max(1, Math.round(maxPay * v.open)) };
  }
  Shop.fairPrice = (S, inst) => Math.round(inst.val * CS.World.marketMult(S, CS.Items.get(inst.itemId).era));

  function pickItem(S, v, rng) {
    const A = CS.Archetypes[v.arch];
    if (!S.inv.length) return null;
    const sorted = S.inv.slice().sort((a, b) => (a.uid < b.uid ? -1 : 1));
    return rng.weighted(sorted, (inst) => {
      const it = CS.Items.get(inst.itemId);
      let w = (A.rarity[it.rarity] || 1);
      if (v.eras && v.eras.includes(it.era)) w *= 3;
      if (A.era && A.era === it.era) w *= 3;
      if (v.arch === 'haggler' && inst.val > 60) w *= 0.4;
      w *= 0.6 + inst.cond * 0.6;
      // customers mostly look at what they can afford
      const price = inst.val * CS.World.marketMult(S, it.era);
      if (price > v.wallet) w *= Math.pow(v.wallet / price, 2);
      return w;
    });
  }

  Shop.arrive = function () {
    return Game.act('arrive', (S) => {
      const D = S.day_;
      if (S.phase !== 'day' || D.closed || D.visit || D.qi >= D.queue.length) return { ok: false, err: 'noarrive' };
      const q = D.queue[D.qi];
      const rng = CS.rngFor(S.seed, 'visit', S.day, D.qi);
      if (q.kind === 'basil') { D.visit = { kind: 'basil', id: 'basil', line: rng.int(0, 99), state: 'talk' }; return { ok: true }; }
      if (q.kind === 'special') { D.visit = CS.World.storyVisit(S, q.id, rng); return { ok: true }; }
      const cust = CS.Customers.get(q.id);
      const A = CS.Archetypes[cust.arch];
      const mem = S.custMem[q.id] || { visits: 0, good: 0, bad: 0 };
      const v = {
        kind: 'normal', id: q.id, arch: cust.arch, eras: cust.eras || (A.era ? [A.era] : null),
        patienceMax: rng.int(A.patience[0], A.patience[1]), open: rng.range(A.open[0], A.open[1]),
        budgetF: rng.range(A.budget[0], A.budget[1]), interestR: rng.range(0, 0.06), trust: mem.good - mem.bad,
        line: rng.int(0, 999), impulsiveRoll: rng.next(), counters: 0, alts: [], state: 'offer', mood: 'neutral', returning: mem.visits > 0,
      };
      v.patience = v.patienceMax;
      // wallet: grows with shop prestige and reputation
      v.wallet = A.cap * (1 + C.neg.walletShop * (S.shopLv - 1)) * (1 + S.rep / C.neg.walletRep) * rng.range(0.85, 1.15);
      const inst = pickItem(S, v, rng);
      if (!inst) { v.state = 'browse'; v.mood = 'doubt'; D.visit = v; return { ok: true }; }
      const mkt0 = CS.World.marketMult(S, CS.Items.get(inst.itemId).era);
      v.uid = inst.uid;
      v.budget = Math.max(1, Math.round(Math.min(inst.val * mkt0 * v.budgetF, v.wallet)));
      const ev2 = evaluate(S, v, inst);
      v.maxPay = ev2.maxPay; v.offer = ev2.offer; v.firstOffer = ev2.offer;
      v.mood = ev2.maxPay >= ev2.fair ? 'happy' : 'neutral';
      D.visit = v;
      return { ok: true };
    });
  };

  /* hint for UI: interest level without revealing maxPay */
  Shop.interestHint = function (v) {
    if (!v || !v.maxPay) return 'none';
    const room = (v.maxPay - v.offer) / Math.max(1, v.maxPay);
    if (v.offer >= v.maxPay * C.neg.finalRatio) return 'final';
    if (room > 0.25) return 'keen';
    if (room > 0.1) return 'open';
    return 'tight';
  };

  function finishVisit(S, result) {
    const D = S.day_, v = D.visit;
    v.state = 'done'; v.result = result;
    if (v.kind === 'normal') {
      const mem = S.custMem[v.id] = S.custMem[v.id] || { visits: 0, good: 0, bad: 0 };
      mem.visits++;
      if (result === 'sold') mem.good++; else if (result === 'angry') mem.bad++;
    }
    D.served++; S.stats.served++;
    CS.emit('serve', { result });
  }

  function commitSale(S, price, how) {
    const D = S.day_, v = D.visit;
    const inst = Game.inst(S, v.uid);
    if (!inst) throw new Error('sale: item missing');
    price = U.safeInt(price);
    if (price < 1) throw new Error('sale: bad price');
    const fair = Shop.fairPrice(S, inst);
    S.inv = S.inv.filter((x) => x.uid !== inst.uid);
    Game.earn(S, price, 0);
    D.revenue += price; D.sales++; S.week.revenue += price;
    S.stats.sold++; S.stats.revenue += price; S.stats.bestSale = Math.max(S.stats.bestSale, price);
    if (how === 'counter') S.stats.counterSales++;
    if (how === 'alt') S.stats.altSales++;
    const d = S.disc[inst.itemId]; if (d) { d.best = Math.max(d.best, price); d.sold++; }
    // fair dealing builds reputation slowly: +1 for every few fair sales
    if (price <= fair * C.neg.fairBand) {
      S.stats.fairSales = (S.stats.fairSales || 0) + 1;
      if (S.stats.fairSales % C.rep.fairEvery === 0) CS.World.addRep(S, C.rep.fair);
    }
    v.soldPrice = price; v.soldItem = inst.itemId;
    D.log.push({ t: 'sale', itemId: inst.itemId, price, cust: v.id });
    finishVisit(S, 'sold');
    CS.emit('sale', { price, fair, how, itemId: inst.itemId, rarity: CS.Items.get(inst.itemId).rarity, era: CS.Items.get(inst.itemId).era, cond: inst.cond });
  }

  Shop.accept = () => Game.act('accept', (S) => {
    const v = S.day_ && S.day_.visit;
    if (!v || v.kind !== 'normal' || v.state !== 'offer') return { ok: false, err: 'state' };
    commitSale(S, v.offer, v.alts.length ? 'alt' : 'accept');
    return { ok: true, price: v.soldPrice };
  });

  Shop.counter = (price) => Game.act('counter', (S) => {
    const v = S.day_ && S.day_.visit;
    if (!v || v.kind !== 'normal' || v.state !== 'offer') return { ok: false, err: 'state' };
    price = Math.round(+price);
    if (!U.isNum(price) || price < 1) return { ok: false, err: 'price' };
    v.counters++;
    if (price <= v.maxPay) {
      v.mood = 'happy';
      commitSale(S, Math.max(price, 1), 'counter');
      return { ok: true, sold: true, price };
    }
    const greedy = price > v.maxPay * C.neg.greedyRatio;
    v.patience -= greedy ? 2 : 1;
    if (v.patience <= 0) {
      v.patience = 0; v.mood = 'angry';
      S.stats.angry++; CS.World.addRep(S, C.rep.angry);
      finishVisit(S, 'angry');
      return { ok: true, left: true };
    }
    const before = v.offer;
    v.offer = Math.min(v.maxPay, v.offer + Math.ceil((v.maxPay - v.offer) * C.neg.raiseFactor));
    v.mood = greedy ? 'angry' : v.offer === before ? 'doubt' : 'think';
    v.lastAsk = price;
    return { ok: true, raised: v.offer > before, offer: v.offer };
  });

  Shop.reject = () => Game.act('reject', (S) => {
    const v = S.day_ && S.day_.visit;
    if (!v || v.state === 'done') return { ok: false, err: 'state' };
    S.stats.rejected++; v.mood = 'doubt';
    finishVisit(S, v.state === 'browse' ? 'browse' : 'rejected');
    return { ok: true };
  });

  Shop.altCandidates = function (S) {
    const v = S.day_ && S.day_.visit;
    if (!v || v.kind !== 'normal' || v.state !== 'offer') return [];
    return S.inv.filter((x) => x.uid !== v.uid && !v.alts.includes(x.uid));
  };
  Shop.suggest = (uid) => Game.act('suggest', (S) => {
    const v = S.day_ && S.day_.visit;
    if (!v || v.kind !== 'normal' || v.state !== 'offer' || v.patience <= 0) return { ok: false, err: 'state' };
    const inst = Game.inst(S, uid);
    if (!inst || uid === v.uid || v.alts.includes(uid)) return { ok: false, err: 'item' };
    v.alts.push(uid);
    const A = CS.Archetypes[v.arch], it = CS.Items.get(inst.itemId);
    const compat = (v.eras && v.eras.includes(it.era)) || (A.rarity[it.rarity] || 1) >= 1.2 || ((U.hashStr(uid + '|' + v.line) % 100) / 100) < A.impulsive;
    v.patience -= 1;
    if (!compat) {
      v.mood = 'doubt';
      if (v.patience <= 0) { v.patience = 0; finishVisit(S, 'rejected'); return { ok: true, left: true }; }
      return { ok: true, compat: false };
    }
    if (v.patience <= 0) v.patience = 1; // they still consider the new item once
    const ev = evaluate(S, v, inst);
    v.uid = uid; v.maxPay = ev.maxPay; v.offer = ev.offer; v.mood = 'happy';
    return { ok: true, compat: true, offer: v.offer };
  });

  Shop.dismissVisit = () => Game.act('dismiss', (S) => {
    const D = S.day_;
    if (!D.visit) return { ok: false };
    if (D.visit.state !== 'done') return { ok: false, err: 'unresolved' };
    D.visit = null; D.qi++;
    return { ok: true };
  });

  Shop.closeShop = () => Game.act('close', (S) => {
    if (S.phase !== 'day') return { ok: false };
    const D = S.day_;
    if (D.visit && D.visit.state !== 'done') finishVisit(S, 'closed');
    D.visit = null; D.closed = true;
    S.phase = 'dayClose';
    S.daySummary = { day: S.day, revenue: D.revenue, sales: D.sales, served: D.served, rep: S.rep - D.repStart, queueLeft: D.queue.length - D.qi };
    CS.emit('dayClose', S.daySummary);
    return { ok: true };
  });
  Shop.toNight = () => Game.act('toNight', (S) => {
    if (S.phase !== 'dayClose') return { ok: false };
    S.phase = 'night';
    return { ok: true };
  });

  Shop.startNextDay = () => Game.act('nextDay', (S) => {
    if (!(S.phase === 'riftSummary' || S.phase === 'night')) return { ok: false };
    S.day++;
    S.stats.daysPlayed++;
    S.phase = 'day'; S.summary = null; S.daySummary = null;
    if (S.day >= C.dailyFreeCrystalFromDay) Game.earn(S, 0, 1);
    CS.World.morning(S, false);
    Shop.initDay(S);
    return { ok: true };
  });

  /* ---------------- services ---------------- */
  Shop.restoreQuote = function (S, uid) {
    const lv = Game.shopCfg(S);
    const inst = Game.inst(S, uid);
    if (!inst || !lv.restore.n) return null;
    const it = CS.Items.get(inst.itemId);
    if (inst.cond >= lv.restore.cap - 1e-6) return { blocked: 'cap', cap: lv.restore.cap };
    const newVal = Math.min(it.base, Math.round(it.base * lv.restore.cap));
    const gain = newVal - inst.val;
    if (gain <= 0) return { blocked: 'cap', cap: lv.restore.cap };
    return { cost: Math.ceil(gain * C.restoreFactor), newCond: lv.restore.cap, newVal, gain, left: lv.restore.n - (S.day_ ? S.day_.restored : 0) };
  };
  Shop.restore = (uid) => Game.act('restore', (S) => {
    const q = Shop.restoreQuote(S, uid);
    if (!q || q.blocked) return { ok: false, err: 'cap' };
    if (q.left <= 0) return { ok: false, err: 'limit' };
    if (!Game.spend(S, q.cost, 0)) return { ok: false, err: 'coin' };
    const inst = Game.inst(S, uid);
    inst.cond = q.newCond; inst.val = q.newVal;
    S.day_.restored++; S.stats.restored++;
    if (q.newCond >= 0.999) { const d = S.disc[inst.itemId]; if (d) d.perfect++; }
    CS.emit('restore', { uid });
    return { ok: true };
  });

  Shop.crystalPrice = (S) => C.crystalExchange.base + C.crystalExchange.step * (S.day_ ? S.day_.crystalsBought : 0);
  Shop.buyCrystal = () => Game.act('buyCrystal', (S) => {
    const p = Shop.crystalPrice(S);
    if (!Game.spend(S, p, 0)) return { ok: false, err: 'coin' };
    S.crystal++; S.day_.crystalsBought++; S.stats.crystalsBought++;
    CS.emit('crystalBuy', {});
    return { ok: true, price: p };
  });

  Shop.clearanceValue = (inst) => Math.max(1, Math.floor(inst.val * C.clearance.ratio));
  Shop.clearance = (uid) => Game.act('clearance', (S) => {
    if (S.day_.clearance >= C.clearance.perDay) return { ok: false, err: 'limit' };
    const inst = Game.inst(S, uid);
    if (!inst) return { ok: false, err: 'item' };
    const p = Shop.clearanceValue(inst);
    S.inv = S.inv.filter((x) => x.uid !== uid);
    Game.earn(S, p, 0); S.day_.clearance++; S.stats.clearance++;
    return { ok: true, price: p };
  });

  Shop.upgradeShop = () => Game.act('upShop', (S) => {
    if (S.shopLv >= 6) return { ok: false, err: 'max' };
    if (S.phase === 'rift') return { ok: false, err: 'phase' };
    const cost = C.shopLevels[S.shopLv].cost;
    if (!Game.spend(S, cost, 0)) return { ok: false, err: 'coin' };
    S.shopLv++;
    CS.emit('upgrade', { kind: 'shop', lv: S.shopLv });
    return { ok: true };
  });
  Shop.upgradeClaw = () => Game.act('upClaw', (S) => {
    if (S.clawLv >= 6) return { ok: false, err: 'max' };
    if (S.phase === 'rift') return { ok: false, err: 'phase' };
    const cost = C.clawLevels[S.clawLv].cost;
    if (!Game.spend(S, cost, 0)) return { ok: false, err: 'coin' };
    S.clawLv++;
    CS.emit('upgrade', { kind: 'claw', lv: S.clawLv });
    return { ok: true };
  });

  Shop.researchStatus = function (S, era) {
    const i = Game.eraIdx(era), e = Game.eraCfg(era);
    if (S.research[era]) return { done: true };
    const prev = CS.ERAS[i - 1];
    const prevDisc = prev ? Game.eraDiscovered(S, prev) : 0;
    const r = {
      done: false, prevOk: !prev || !!S.research[prev], shopOk: S.shopLv >= e.shop, clawOk: S.clawLv >= e.claw,
      disc: prevDisc, discNeed: e.disc, discOk: prevDisc >= e.disc, cost: e.cost, coinOk: S.coin >= e.cost, prev,
    };
    r.ready = r.prevOk && r.shopOk && r.clawOk && r.discOk && r.coinOk;
    return r;
  };
  Shop.research = (era) => Game.act('research', (S) => {
    const r = Shop.researchStatus(S, era);
    if (r.done || !r.ready || S.phase === 'rift') return { ok: false, err: 'cond' };
    if (!Game.spend(S, r.cost, 0)) return { ok: false, err: 'coin' };
    S.research[era] = S.day;
    CS.emit('research', { era });
    return { ok: true };
  });
})(typeof window !== 'undefined' ? window : globalThis);
