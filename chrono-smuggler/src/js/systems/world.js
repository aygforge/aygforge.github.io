/* World: market, TemporalEventSystem + Chrono Times, rival Basil Crowe, orders,
 * special customer stories, daily goals, achievements and milestones. */
(function (G) {
  'use strict';
  const CS = G.CS, U = CS.U, C = CS.Config, Game = CS.Game;
  const W = CS.World = {};

  W.init = function (S) {
    S.rival = { coin: 60, lv: 1, rep: 12, aggression: 0.5, relationship: 0, strategy: 'budget_deals', until: 3, weekRevenue: 0, weekOrders: 0, revenue: 0, wins: 0, losses: 0, streak: 0, history: [], lastLine: 0 };
    CS.Stories.forEach((st) => { S.stories[st.id] = { stage: 0, next: st.unlock.day || 1, met: false }; });
  };

  /* ---------------- market ---------------- */
  W.marketMult = function (S, era) {
    let ev = 0, rv = 0;
    (S.market.effects || []).forEach((e) => {
      if (e.until < S.day) return;
      if (e.era !== era && e.era !== '*') return;
      if (e.kind === 'rival') rv += e.amt; else ev += e.amt;
    });
    ev = U.clamp(ev, C.market.eventMin, C.market.eventMax);
    rv = U.clamp(rv, -C.market.rivalMaxNeg, 0.1);
    return U.clamp(1 + ev + rv, C.market.min, C.market.max);
  };
  W.marketTable = (S) => CS.ERAS.filter((e) => S.research[e]).map((e) => ({ era: e, mult: W.marketMult(S, e) }));
  function addEffect(S, era, amt, days, src, kind) {
    S.market.effects.push({ era, amt: U.clamp(amt, -0.3, 0.3), until: S.day + Math.max(1, Math.min(3, days)) - 1, src, kind: kind || 'event' });
  }
  function resolveEra(S, spec, rng, home) {
    if (spec === '*') return '*';
    if (spec === 'home' && home) return home;
    if (CS.ERAS.includes(spec)) return spec;
    const open = CS.ERAS.filter((e) => S.research[e]);
    return rng.pick(open.length ? open : ['ww']);
  }

  /* ---------------- events / news ---------------- */
  W.applyEvent = function (S, id, rng) {
    const ev = CS.EventsData.byId[id]; if (!ev) return null;
    const home = ev.trig && CS.Items.get(ev.trig) ? CS.Items.get(ev.trig).era : ev.home;
    const changes = [];
    (ev.fx || []).forEach((f) => {
      const era = resolveEra(S, f.era, rng, home);
      addEffect(S, era, f.amt, f.days, id, ev.type === 'rival' ? 'rival' : 'event');
      changes.push({ era, amt: f.amt, days: f.days });
    });
    if (!S.events.seen[id]) { S.events.seen[id] = S.day; S.stats.paradoxes++; CS.emit('eventSeen', { id }); }
    S.events.cooldown[id] = S.day + (ev.cd || 6);
    return { id, changes, vis: ev.vis };
  };
  W.queueArtifactEvents = function (S, itemIds) {
    const out = [];
    itemIds.forEach((iid) => {
      const ev = CS.EventsData.list.find((e) => e.type === 'artifact' && e.trig === iid);
      if (ev && !S.events.seen[ev.id] && !S.events.queue.some((q) => q.id === ev.id)) { S.events.queue.push({ id: ev.id, src: 'artifact' }); out.push(ev.id); }
    });
    return out;
  };
  W.queueAnomaly = function (S, roll) {
    const pool = CS.EventsData.list.filter((e) => e.type === 'anomaly' && !(S.events.cooldown[e.id] > S.day + 1) && !S.events.queue.some((q) => q.id === e.id));
    if (!pool.length) return null;
    const unseen = pool.filter((e) => !S.events.seen[e.id]);
    const src = unseen.length ? unseen : pool;
    const ev = src[Math.floor((roll * 9973) % 1 * src.length)];
    S.events.queue.push({ id: ev.id, src: 'paradox' });
    return ev.id;
  };
  W.visualKeys = function (S) {
    const keys = [];
    (S.market.effects || []).forEach((e) => { if (e.until >= S.day) { const ev = CS.EventsData.byId[e.src]; if (ev && ev.vis && !keys.includes(ev.vis)) keys.push(ev.vis); } });
    return keys;
  };

  W.morning = function (S, first) {
    const rng = CS.rngFor(S.seed, 'morning', S.day);
    S.market.effects = S.market.effects.filter((e) => e.until >= S.day);
    const news = { day: S.day, head: null, items: [], market: null, rival: null, hint: null, forecast: null, contest: null };
    // 1. queued paradox / artifact / story events (max 2 per morning, rest wait — no conflicts)
    const q = S.events.queue.splice(0, 2);
    q.forEach((e) => { const r = W.applyEvent(S, e.id, rng); if (r) { news.items.push(r); if (!news.head) news.head = e.id; } });
    if (!first) {
      // 2. market event
      const forecasted = S.events.forecast && S.events.forecast.day === S.day ? S.events.forecast.id : undefined;
      const mid = W.rollMarketEvent(S, S.day);
      if (mid) { const r = W.applyEvent(S, mid, rng); news.items.push(r); if (!news.head) news.head = mid; }
      if (forecasted !== undefined && forecasted !== mid) news.forecastBroken = true;
      // 3. rival
      const rv = W.rivalDaily(S, rng);
      if (rv) { news.rival = rv; if (rv.event) { const r = W.applyEvent(S, rv.event, rng); news.items.push(r); if (!news.head) news.head = rv.event; } }
      // 4. weekly contest
      if ((S.day - 1) % C.rival.week === 0 && S.day > 1) news.contest = W.weeklyContest(S);
    }
    news.rival = news.rival || { strategy: S.rival.strategy, line: U.hashStr(S.seed + 'r' + S.day) % 100 };
    W.ordersMorning(S, rng);
    W.storiesMorning(S);
    W.newGoals(S);
    const planned = W.plannedStory(S);
    if (planned) news.hint = planned;
    if (S.shopLv >= 5) {
      const fid = W.rollMarketEvent(S, S.day + 1, true);
      S.events.forecast = { day: S.day + 1, id: fid };
      news.forecast = fid || 'calm';
    }
    news.market = W.marketTable(S).map((m) => [m.era, Math.round((m.mult - 1) * 100)]);
    news.filler = U.hashStr(S.seed + 'f' + S.day) % 12;
    S.news.today = news;
    S.news.archive.push(news);
    if (S.news.archive.length > 80) S.news.archive.shift();
  };
  /* deterministic per day; peek=true doesn't mutate */
  W.rollMarketEvent = function (S, day, peek) {
    const rng = CS.rngFor(S.seed, 'market', day);
    if (!rng.chance(C.newsMarketEventChance)) return null;
    const pool = CS.EventsData.list.filter((e) => e.type === 'market' && !(S.events.cooldown[e.id] >= day));
    if (!pool.length) return null;
    return rng.pick(pool).id;
  };

  /* ---------------- rival: Basil Crowe ---------------- */
  W.rivalDaily = function (S, rng) {
    const R = S.rival;
    const strat = CS.RivalStrategies[R.strategy];
    let rev = Math.round((22 + 26 * R.lv) * rng.range(0.75, 1.25) * (strat.rev || 1));
    R.revenue += rev; R.weekRevenue += rev; R.coin += rev - 8 * R.lv;
    if (rng.chance(0.18 + R.lv * 0.04)) R.weekOrders++;
    R.rep = U.clamp(R.rep + (R.rep < 15 + R.lv * 13 ? 1 : 0) + (R.strategy === 'false_history' ? -1 : 0), 0, 100);
    let leveled = false;
    const upCost = 140 * R.lv * (R.strategy === 'research_investment' ? 0.8 : 1);
    if (R.lv < 6 && R.coin >= upCost) { R.coin -= upCost; R.lv++; leveled = true; }
    R.coin = Math.max(0, R.coin);
    let event = null, changed = false;
    if (S.day >= R.until) {
      const keys = Object.keys(CS.RivalStrategies).filter((k) => k !== R.strategy);
      const nk = rng.weighted(keys, (k) => {
        const s = CS.RivalStrategies[k];
        return k === 'friendly_truce' ? 0.6 + Math.max(0, R.relationship) * 0.1 : 1 + (s.aggr || 0) * R.aggression;
      });
      R.strategy = nk; R.until = S.day + rng.int(3, 5); changed = true;
      if (nk === 'friendly_truce') R.relationship = Math.min(10, R.relationship + 1);
      const st = CS.RivalStrategies[nk];
      if (st.event && !(S.events.cooldown[st.event] > S.day)) event = st.event;
      else if (rng.chance(0.25)) {
        const extra = CS.EventsData.list.filter((e) => e.type === 'rival' && e.free && !(S.events.cooldown[e.id] > S.day));
        if (extra.length) event = rng.pick(extra).id;
      }
    }
    return { strategy: R.strategy, changed, leveled, lv: R.lv, event, line: rng.int(0, 99) };
  };
  W.weeklyContest = function (S) {
    const R = S.rival;
    const share = (p, r, pts) => (p + r === 0 ? pts / 2 : pts * p / (p + r));
    const score = {
      sales: share(S.week.revenue, R.weekRevenue, 50), orders: share(S.week.orders, R.weekOrders, 25), rep: share(S.rep, R.rep, 25),
    };
    const total = Math.round(score.sales + score.orders + score.rep);
    const win = total > 50;
    const week = S.week.n;
    const res = { week, total, rival: 100 - total, win, p: { rev: S.week.revenue, orders: S.week.orders, rep: S.rep }, r: { rev: R.weekRevenue, orders: R.weekOrders, rep: R.rep }, reward: null };
    if (win) {
      R.losses++; S.stats.rivalWins++; R.streak = Math.max(0, R.streak) + 1;
      if (!S.week.claimed[week]) { S.week.claimed[week] = true; Game.earn(S, C.rival.winCoin, C.rival.winCrystal); W.addRep(S, C.rep.rivalWin); res.reward = { coin: C.rival.winCoin, crystal: C.rival.winCrystal }; }
      R.aggression = Math.min(1, R.aggression + 0.1);
    } else { R.wins++; R.streak = Math.min(0, R.streak) - 1; R.aggression = Math.max(0.2, R.aggression - 0.05); }
    R.history.push(res); if (R.history.length > 60) R.history.shift();
    S.week = { start: S.day, revenue: 0, orders: 0, n: week + 1, claimed: S.week.claimed };
    R.weekRevenue = 0; R.weekOrders = 0;
    CS.emit('contest', res);
    return res;
  };

  W.addRep = function (S, n) { if (!n) return; S.rep = U.clamp(S.rep + n, 0, C.rep.max); CS.emit('rep', { n }); };

  /* ---------------- orders ---------------- */
  W.orderCap = (S) => Game.shopCfg(S).orders;
  W.ordersMorning = function (S, rng0) {
    S.orders.active = S.orders.active.filter((o) => {
      if (o.deadline < S.day) { CS.emit('orderExpired', o); return false; }
      return true;
    });
    if (S.orders.active.length >= W.orderCap(S)) return;
    const rng = CS.rngFor(S.seed, 'order', S.day);
    if (S.day > 1 && !rng.chance(C.orders.newChance)) return;
    const o = W.makeOrder(S, rng);
    if (o) S.orders.active.push(o);
  };
  W.makeOrder = function (S, rng) {
    const eras = CS.ERAS.filter((e) => S.research[e]);
    const era = rng.pick(eras);
    const type = rng.weighted(['specific', 'collection', 'rarity', 'perfect', 'bulk', 'mystery'], (t) => ({ specific: 3, collection: 2, rarity: 2, perfect: S.shopLv >= 2 ? 1.5 : 0.6, bulk: 2, mystery: 1 }[t]));
    const o = { oid: 'o' + (S.orders.seq++), type, era, client: rng.pick(CS.Customers.normal).id, n: 1, minCond: 0, rarity: null, itemId: null, created: S.day };
    let diff = 'mid';
    if (type === 'specific') { const pool = CS.Items.ofEra(era).filter((x) => x.rarity === 'C' || x.rarity === 'U'); const known = pool.filter((x) => S.disc[x.id]); o.itemId = rng.pick(known.length && rng.chance(0.7) ? known : pool).id; diff = CS.Items.get(o.itemId).rarity === 'U' ? 'mid' : 'easy'; }
    if (type === 'collection') { o.n = 3; diff = 'mid'; }
    if (type === 'rarity') { o.rarity = rng.chance(0.65) ? 'U' : 'R'; diff = o.rarity === 'R' ? 'hard' : 'easy'; }
    if (type === 'perfect') { o.minCond = 1; diff = 'hard'; }
    if (type === 'bulk') { o.n = rng.int(3, 4); o.rarity = 'C'; diff = 'mid'; }
    if (type === 'mystery') { o.rarity = 'U+'; diff = 'hard'; }
    const days = { easy: C.orders.daysEasy, mid: C.orders.daysMid, hard: C.orders.daysHard }[diff];
    o.diff = diff; o.deadline = S.day + days - 1;
    o.bonus = { easy: 0.15, mid: 0.25, hard: 0.4 }[diff];
    o.crystals = diff === 'hard' ? rng.int(1, 2) : 0;
    o.rep = diff === 'hard' ? 2 : 1;
    return o;
  };
  const RANK = { C: 0, U: 1, R: 2, A: 3, E: 3 };
  W.orderMatches = function (o, inst) {
    const it = CS.Items.get(inst.itemId);
    if (o.type === 'specific') return inst.itemId === o.itemId;
    if (o.type === 'rarity') return it.rarity === o.rarity && CS.ERAS.includes(it.era);
    if (it.era !== o.era) return false;
    if (o.type === 'perfect') return inst.cond >= 0.999;
    if (o.type === 'bulk') return it.rarity === 'C';
    if (o.type === 'mystery') return RANK[it.rarity] >= 1;
    return true;
  };
  W.orderPick = function (S, o) {
    const cands = S.inv.filter((x) => !x.fake && W.orderMatches(o, x)).sort((a, b) => a.val - b.val);
    if (o.type === 'collection') {
      const seen = new Set(), pick = [];
      for (const c of cands) if (!seen.has(c.itemId)) { seen.add(c.itemId); pick.push(c); if (pick.length >= o.n) break; }
      return pick.length >= o.n ? pick : null;
    }
    return cands.length >= o.n ? cands.slice(0, o.n) : null;
  };
  W.orderReward = (S, o, pick) => Math.round(U.sum(pick, (x) => x.val * W.marketMult(S, CS.Items.get(x.itemId).era)) * (1 + o.bonus));
  W.deliverOrder = (oid) => Game.act('deliverOrder', (S) => {
    const o = S.orders.active.find((x) => x.oid === oid);
    if (!o || S.orders.done.includes(oid)) return { ok: false, err: 'order' };
    const pick = W.orderPick(S, o);
    if (!pick) return { ok: false, err: 'items' };
    const coin = W.orderReward(S, o, pick);
    const uids = new Set(pick.map((x) => x.uid));
    S.inv = S.inv.filter((x) => !uids.has(x.uid));
    Game.earn(S, coin, o.crystals); W.addRep(S, o.rep);
    S.orders.active = S.orders.active.filter((x) => x.oid !== oid);
    S.orders.done.push(oid); if (S.orders.done.length > 200) S.orders.done.shift();
    S.stats.ordersDone++; S.week.orders++;
    CS.emit('order', { o, coin });
    return { ok: true, coin, crystals: o.crystals };
  });

  /* ---------------- stories ---------------- */
  W.storyEligible = function (S, st) {
    const ss = S.stories[st.id]; if (!ss || ss.stage >= 3) return false;
    if (S.day < (st.unlock.day || 1) || ss.next > S.day) return false;
    if (st.unlock.era && !S.research[st.unlock.era]) return false;
    if (st.unlock.shop && S.shopLv < st.unlock.shop) return false;
    return true;
  };
  W.storiesMorning = function () { /* eligibility is derived; nothing to tick */ };
  W.plannedStory = function (S) {
    const el = CS.Stories.filter((st) => W.storyEligible(S, st) && S.stories[st.id].stage > 0);
    const fresh = CS.Stories.filter((st) => W.storyEligible(S, st) && S.stories[st.id].stage === 0);
    const list = el.concat(fresh);
    if (!list.length) return null;
    return list[U.hashStr(S.seed + 'plan' + S.day) % Math.min(list.length, el.length ? el.length : list.length)].id;
  };
  W.randomStoryCandidate = function (S, rng, exclude) {
    const list = CS.Stories.filter((st) => st.id !== exclude && W.storyEligible(S, st));
    return list.length ? rng.pick(list).id : null;
  };
  W.storyMatch = function (S, req) {
    if (!req || req.type === 'none') return [];
    const cands = S.inv.filter((x) => {
      const it = CS.Items.get(x.itemId);
      if (x.fake) return false;
      if (req.type === 'item') return x.itemId === req.item;
      if (req.type === 'era') return it.era === req.era && RANK[it.rarity] >= RANK[req.min || 'C'];
      if (req.type === 'rarity') return it.rarity === req.rarity;
      if (req.type === 'cond') return it.era === req.era && x.cond >= 0.95;
      if (req.type === 'artifact') return it.rarity === 'A' && (!req.era || it.era === req.era);
      if (req.type === 'egg') return it.rarity === 'E';
      return false;
    }).sort((a, b) => a.val - b.val);
    return cands.length ? [cands[0]] : null;
  };
  W.storyVisit = function (S, id) {
    const st = CS.Stories.find((x) => x.id === id), ss = S.stories[id];
    const stage = st.stages[ss.stage];
    const match = W.storyMatch(S, stage.req);
    return { kind: 'special', id, stage: ss.stage, state: 'talk', canDeliver: !!match, mood: match ? 'happy' : 'think', line: 0 };
  };
  W.storyDeliver = () => Game.act('storyDeliver', (S) => {
    const v = S.day_ && S.day_.visit;
    if (!v || v.kind !== 'special' || v.state !== 'talk') return { ok: false, err: 'state' };
    const st = CS.Stories.find((x) => x.id === v.id), ss = S.stories[v.id];
    if (ss.stage !== v.stage) return { ok: false, err: 'stale' };
    const stage = st.stages[ss.stage];
    const match = W.storyMatch(S, stage.req);
    if (!match) return { ok: false, err: 'items' };
    const uids = new Set(match.map((x) => x.uid));
    let coin = Math.round((stage.reward.coin || 0) * C.storyCoinMul);
    match.forEach((x) => { coin += Math.round(x.val * W.marketMult(S, CS.Items.get(x.itemId).era) * C.storyItemMul); });
    S.inv = S.inv.filter((x) => !uids.has(x.uid));
    const crys = Math.ceil((stage.reward.crystal || 0) / 2);
    Game.earn(S, coin, crys); W.addRep(S, ss.stage === 2 ? C.rep.storyFinal : C.rep.story);
    ss.stage++; ss.met = true; ss.next = S.day + 1 + (ss.stage % 2);
    S.stats.storyStages++;
    v.state = 'done'; v.result = 'story'; v.reward = { coin, crystal: crys };
    S.day_.served++;
    if (ss.stage >= 3) {
      S.stats.storiesDone++;
      const ev = CS.EventsData.list.find((e) => e.type === 'story' && e.trig === v.id);
      if (ev && !S.events.seen[ev.id]) S.events.queue.push({ id: ev.id, src: 'story' });
    }
    CS.emit('story', { id: v.id, stage: ss.stage });
    return { ok: true, coin };
  });
  W.storyLater = () => Game.act('storyLater', (S) => {
    const v = S.day_ && S.day_.visit;
    if (!v || v.kind !== 'special' || v.state !== 'talk') return { ok: false };
    const ss = S.stories[v.id]; ss.met = true; ss.next = S.day + C.specialCooldownDays;
    v.state = 'done'; v.result = 'later'; S.day_.served++;
    return { ok: true };
  });
  W.basilDone = () => Game.act('basilDone', (S) => {
    const v = S.day_ && S.day_.visit;
    if (!v || v.kind !== 'basil') return { ok: false };
    v.state = 'done'; v.result = 'basil'; S.rival.relationship += 0;
    return { ok: true };
  });

  /* ---------------- daily goals ---------------- */
  W.newGoals = function (S) {
    if (S.goals.day === S.day) return;
    const rng = CS.rngFor(S.seed, 'goals', S.day);
    const pool = CS.Goals.filter((g) => !g.req || g.req(S));
    const list = [];
    const used = new Set();
    while (list.length < 3 && used.size < pool.length) {
      const g = rng.pick(pool); if (used.has(g.id)) continue; used.add(g.id);
      const target = rng.int(g.n[0], g.n[1]);
      const era = g.era ? rng.pick(CS.ERAS.filter((e) => S.research[e])) : null;
      list.push({ id: g.id, target, era, prog: 0, done: false, claimed: false, coin: Math.round((g.coin + target * (g.per || 0)) * 0.6), crystal: g.crystal || 0 });
    }
    S.goals = { day: S.day, list };
  };
  W.goalEvent = function (S, ev, data) {
    if (!S || !S.goals || !S.goals.list) return;
    S.goals.list.forEach((g) => {
      if (g.done) return;
      const def = CS.Goals.find((x) => x.id === g.id);
      if (!def || def.ev !== ev) return;
      const inc = def.inc ? def.inc(data, g, S) : 1;
      if (inc > 0) { g.prog = Math.min(g.target, g.prog + inc); if (g.prog >= g.target) { g.done = true; CS.emit('goalDone', g); } }
    });
  };
  W.claimGoal = (i) => Game.act('claimGoal', (S) => {
    const g = S.goals.list[i];
    if (!g || !g.done || g.claimed) return { ok: false };
    g.claimed = true; Game.earn(S, g.coin, g.crystal);
    return { ok: true };
  });

  /* ---------------- achievements & milestones ---------------- */
  W.checkProgress = function (S) {
    const unlocked = [];
    CS.Achievements.forEach((a) => {
      if (S.ach[a.id]) return;
      let ok = false; try { ok = a.check(S); } catch (e) { ok = false; }
      if (ok) { S.ach[a.id] = S.day; Game.earn(S, a.coin || 0, a.crystal || 0); unlocked.push({ kind: 'ach', id: a.id }); }
    });
    const M = C.milestones;
    const give = (key, coin, cr) => { if (S.ms[key]) return; S.ms[key] = S.day; Game.earn(S, coin, cr); unlocked.push({ kind: 'ms', id: key, coin, cr }); };
    CS.ERAS.forEach((e) => { const n = Game.eraDiscovered(S, e); M.era.forEach((t, i) => { if (n >= t) give('era.' + e + '.' + t, M.eraCoin[i], M.eraCr[i]); }); });
    const arts = CS.Items.artifacts().filter((x) => S.disc[x.id]).length;
    M.art.forEach((t, i) => { if (arts >= t) give('art.' + t, M.artCoin[i], M.artCr[i]); });
    const eggs = CS.Items.eggs().filter((x) => S.disc[x.id]).length;
    M.egg.forEach((t, i) => { if (eggs >= t) give('egg.' + t, M.eggCoin[i], M.eggCr[i]); });
    const evs = Object.keys(S.events.seen).length;
    M.events.forEach((t, i) => { if (evs >= t) give('ev.' + t, M.eventCoin[i], M.eventCr[i]); });
    if (!S.flags.endgame && S.shopLv >= 6 && S.clawLv >= 6 && S.research.future) { S.flags.endgame = S.day; unlocked.push({ kind: 'endgame' }); }
    return unlocked;
  };

  /* event hooks feed goals (mutations happen inside the running act) */
  const hook = (ev) => CS.on(ev, (d) => W.goalEvent(Game.S, ev, d));
  CS.on('state', (d) => {
    if (!Game.S || d.action === 'progress') return;
    const r = Game.act('progress', (S) => { const u = W.checkProgress(S); return u.length ? { ok: true, unlocked: u } : { ok: false }; });
    if (r.ok) CS.emit('unlocks', r.unlocked);
  });
  ['sale', 'capture', 'restore', 'order', 'riftOpen', 'discover', 'story', 'serve', 'rep', 'purchase', 'upgrade', 'riftEnd'].forEach(hook);
})(typeof window !== 'undefined' ? window : globalThis);
