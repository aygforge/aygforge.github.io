/* GameState — the single authority. UI never writes economy fields directly:
 * every change goes through an action in CS.Game, which validates, mutates and commits a save. */
(function (G) {
  'use strict';
  const CS = G.CS, U = CS.U, C = CS.Config;

  const Game = CS.Game = {
    S: null,
    storage: null, // injected adapter {get,set,remove}
    lastSaveOk: true,
    saveError: null,
  };

  Game.freshStats = () => ({ sold: 0, revenue: 0, rifts: 0, normalRifts: 0, emergency: 0, captures: 0, green: 0, yellow: 0, red: 0, bestSale: 0, counterSales: 0, altSales: 0,
        ordersDone: 0, storyStages: 0, storiesDone: 0, paradoxes: 0, restored: 0, crystalsBought: 0, crystalsSpent: 0, coinEarned: 0, coinSpent: 0, angry: 0,
        served: 0, rejected: 0, clearance: 0, unstable: 0, perfectRifts: 0, artifacts: 0, eggs: 0, greenStreak: 0, bestGreenStreak: 0, rivalWins: 0, daysPlayed: 0, lootValue: 0, fairSales: 0,
        bought: 0, buySpent: 0, inspected: 0, fakesBought: 0, fakesSpotted: 0, hotBought: 0, hotReported: 0, confiscated: 0, flipProfit: 0, bestFlip: 0, adCrystals: 0, freeCrystals: 0, pulls: 0 });

  Game.newState = function (seed) {
    seed = (seed >>> 0) || (Math.floor(Math.random() * 0xffffffff) >>> 0) || 1;
    const S = {
      schemaVersion: CS.SCHEMA, seed, saveSeq: 0, created: Date.now(),
      day: 1, phase: 'day',
      coin: C.start.coin, crystal: C.start.crystal, rep: 10,
      shopLv: 1, clawLv: 1, research: { ww: true },
      uidSeq: 1, inv: [], disc: {},
      day_: null,
      stats: Game.freshStats(),
      custMem: {},
      orders: { active: [], seq: 1, done: [] },
      stories: {},
      rival: null,
      market: { effects: [] },
      events: { seen: {}, queue: [], cooldown: {}, forecast: null },
      news: { today: null, archive: [] },
      goals: { day: 0, list: [] },
      ach: {}, ms: {},
      flags: { tut: {}, endgame: false, tutorialOff: false, seenIntro: false },
      week: { start: 1, revenue: 0, orders: 0, n: 1, claimed: {} },
      rift: null, summary: null, daySummary: null,
    };
    C.start.items.forEach(([id, cond]) => Game.addItem(S, id, cond, 'start'));
    return S;
  };

  /* opts (V2): paid (purchase price), fake {showCond, known}, hot */
  Game.addItem = function (S, itemId, cond, src, opts) {
    const it = CS.Items.get(itemId);
    if (!it) throw new Error('unknown item ' + itemId);
    cond = U.clamp(cond, 0.05, 1);
    const inst = { uid: 'u' + (S.uidSeq++), itemId, cond: Math.round(cond * 100) / 100, val: Math.max(1, Math.round(it.base * cond)), day: S.day, src: src || '' };
    opts = opts || {};
    if (opts.paid !== undefined) inst.paid = opts.paid;
    if (opts.hot) inst.hot = true;
    if (opts.fake) {
      // a replica: worth little; until someone notices, it looks like the real thing
      inst.fake = true; inst.known = !!opts.fake.known;
      inst.showCond = Math.round(U.clamp(opts.fake.showCond, 0.05, 1) * 100) / 100;
      inst.showVal = Math.max(1, Math.round(it.base * inst.showCond));
      inst.val = Math.max(1, Math.round(it.base * C.sell.fakeVal * cond));
    }
    S.inv.push(inst);
    if (!inst.fake) Game.discover(S, itemId, cond >= 0.999);
    return inst;
  };
  /* what the player believes about an item (replicas look genuine until revealed) */
  Game.view = (inst) => (inst.fake && !inst.known ? { cond: inst.showCond, val: inst.showVal, fake: false } : { cond: inst.cond, val: inst.val, fake: !!inst.fake });
  Game.discover = function (S, itemId, perfect) {
    let d = S.disc[itemId];
    const isNew = !d;
    if (!d) d = S.disc[itemId] = { first: S.day, count: 0, perfect: 0, best: 0, sold: 0 };
    d.count++; if (perfect) d.perfect++;
    if (isNew) CS.emit('discover', { itemId });
    return isNew;
  };
  Game.inst = (S, uid) => S.inv.find((x) => x.uid === uid);

  /* ---------- derived getters ---------- */
  Game.shopCfg = (S) => C.shopLevels[(S || Game.S).shopLv - 1];
  Game.clawCfg = (S) => C.clawLevels[(S || Game.S).clawLv - 1];
  Game.eraCfg = (id) => C.eras.find((e) => e.id === id);
  Game.eraIdx = (id) => CS.ERAS.indexOf(id);
  Game.eraDiscovered = (S, era) => Object.keys(S.disc).filter((id) => CS.Items.get(id) && CS.Items.get(id).era === era).length;
  Game.riftTypeUnlocked = (S, type) => {
    if (type === 'stable') return true;
    if (type === 'standard') return S.stats.rifts >= 1;
    if (type === 'unstable') return S.clawLv >= C.unstableUnlock.claw && S.stats.rifts >= C.unstableUnlock.normalRifts;
    return false;
  };
  Game.repTitle = (rep) => { let t = 0; C.repTitles.forEach((v, i) => { if (rep >= v) t = i; }); return t; };
  Game.inventoryValue = (S) => U.sum(S.inv, (x) => x.val);

  /* ---------- save / load ---------- */
  const KEY_A = 'chronoSmuggler.save.A', KEY_B = 'chronoSmuggler.save.B';
  function checksum(str) { return U.hashStr(str).toString(36); }
  Game.serialize = function (S) {
    const body = JSON.stringify(S);
    return JSON.stringify({ v: CS.SCHEMA, seq: S.saveSeq, sum: checksum(body), body });
  };
  Game.parse = function (raw) {
    try {
      const w = JSON.parse(raw);
      if (!w || typeof w.body !== 'string' || checksum(w.body) !== w.sum) return null;
      const S = JSON.parse(w.body);
      if (!S || typeof S !== 'object' || !U.isNum(S.coin) || !Array.isArray(S.inv)) return null;
      return Game.migrate(S);
    } catch (e) { return null; }
  };
  Game.migrate = function (S) {
    if (!S.schemaVersion) S.schemaVersion = 1;
    if (S.schemaVersion < 2) { S.week = S.week || { start: 1, revenue: 0, orders: 0, n: 1, claimed: {} }; S.schemaVersion = 2; }
    if (S.schemaVersion < 3) { S.flags = Object.assign({ tut: {}, endgame: false }, S.flags); S.schemaVersion = 3; }
    if (S.schemaVersion < 4) {
      // V2: crystal-per-pull rifts, sellers, hidden value. Timed rifts in flight are closed with what was grabbed.
      const fresh = Game.freshStats();
      S.stats = Object.assign(fresh, S.stats);
      if (S.rift) Object.assign(S.rift, { pulls: 0, spent: 0, refunds: 0, slips: 0, bonusLoot: 0, police: 0 }, { pending: null });
      if (S.rift && C.rifts[S.rift.type] === undefined) S.rift.type = 'stable';
      if (S.rift) { S.rift.plan.event = null; S.rift.plan.greenAdd = S.rift.plan.greenAdd || 0; }
      if (S.day_) { S.day_.adCrystals = S.day_.adCrystals || 0; }
      S.schemaVersion = 4;
    }
    // sanity: never negative / NaN
    S.coin = U.safeInt(S.coin); S.crystal = U.safeInt(S.crystal); S.rep = U.clamp(U.safeInt(S.rep), 0, 100);
    S.inv = S.inv.filter((x) => x && CS.Items.get(x.itemId));
    return S;
  };
  /* A/B alternating slots: the newer valid one wins on load, so a torn write keeps the previous save. */
  Game.save = function () {
    const S = Game.S; if (!S || !Game.storage) return false;
    S.saveSeq = (S.saveSeq || 0) + 1;
    const data = Game.serialize(S);
    const key = S.saveSeq % 2 ? KEY_A : KEY_B;
    try { Game.storage.set(key, data); Game.lastSaveOk = true; Game.saveError = null; return true; }
    catch (e) { Game.lastSaveOk = false; Game.saveError = String(e && e.message || e); CS.emit('saveError', Game.saveError); return false; }
  };
  Game.loadSlots = function () {
    if (!Game.storage) return { state: null, corrupt: false };
    let best = null, corrupt = false;
    for (const k of [KEY_A, KEY_B]) {
      let raw = null;
      try { raw = Game.storage.get(k); } catch (e) { raw = null; }
      if (!raw) continue;
      const S = Game.parse(raw);
      if (!S) { corrupt = true; continue; }
      if (!best || S.saveSeq > best.saveSeq) best = S;
    }
    return { state: best, corrupt };
  };
  Game.hasSave = () => !!Game.loadSlots().state;
  Game.wipe = function () { try { Game.storage.remove(KEY_A); Game.storage.remove(KEY_B); } catch (e) { /* ignore */ } };
  Game.exportSave = () => (Game.S ? btoa(unescape(encodeURIComponent(Game.serialize(Game.S)))) : '');
  Game.importSave = function (txt) {
    try { const S = Game.parse(decodeURIComponent(escape(atob(txt.trim())))); if (!S) return false; Game.S = S; Game.save(); return true; } catch (e) { return false; }
  };

  /* atomic action wrapper: snapshot -> run -> on throw, roll back */
  Game.act = function (name, fn) {
    const S = Game.S; if (!S) return { ok: false, err: 'nostate' };
    const snap = JSON.stringify(S);
    try {
      const r = fn(S) || { ok: true };
      if (r.ok === false) { Game.S = JSON.parse(snap); return r; }
      if (!(U.isNum(S.coin) && S.coin >= 0 && U.isNum(S.crystal) && S.crystal >= 0)) throw new Error('invariant: negative/NaN balance in ' + name);
      Game.save();
      CS.emit('state', { action: name });
      return r;
    } catch (e) {
      Game.S = JSON.parse(snap);
      console.error('action failed', name, e);
      return { ok: false, err: String(e.message || e) };
    }
  };
  Game.spend = function (S, coin, crystal) {
    if (coin && S.coin < coin) return false;
    if (crystal && S.crystal < crystal) return false;
    S.coin -= coin || 0; S.crystal -= crystal || 0;
    S.stats.coinSpent += coin || 0; S.stats.crystalsSpent += crystal || 0;
    return true;
  };
  Game.earn = function (S, coin, crystal) {
    coin = U.safeInt(coin); crystal = U.safeInt(crystal);
    S.coin += coin; S.crystal += crystal; S.stats.coinEarned += coin;
  };
})(typeof window !== 'undefined' ? window : globalThis);
