/* Night phase: seeded rift plans, Hybrid Temporal Claw timing, atomic loot. */
(function (G) {
  'use strict';
  const CS = G.CS, U = CS.U, C = CS.Config, Game = CS.Game;
  const Rift = CS.Rift = {};
  Rift.AREA = { x0: 40, x1: 440, y0: 70, y1: 206 };
  Rift.ERA_FX = {
    ww: { moveMul: 1, label: 'dust' }, rome: { moveMul: 0.72, label: 'heavy' }, viking: { moveMul: 1.1, label: 'drift' },
    egypt: { moveMul: 0.95, condPenalty: 0.05, label: 'fragile' }, japan: { moveMul: 1, label: 'waves' }, future: { moveMul: 1.1, label: 'glitch' },
  };

  /* V2: a rift is free to open; every pull costs one crystal (crystal fragments are free to grab). */
  Rift.pullCost = (R, tid) => {
    const t = R && Rift.allTargets(R).find((x) => x.tid === tid);
    return t && t.itemId === 'crystal' ? 0 : C.pullCost;
  };
  Rift.canPull = (S) => !!S.rift && (S.crystal >= C.pullCost || Rift.activeTargets(S.rift).some((x) => x.itemId === 'crystal'));

  function combineMods(mods) {
    const fx = { sweepMul: 1, yellowBonus: 0, extraU: 0, retractMul: 1, crystalEnd: 0, greenAdd: 0, moveMul: 1, artMul: 1, valueBonus: 0, extraR: 0,
      paradoxAdd: 0, eggMul: 1, refundRed: 0, countAdd: 0, heavyGreen: 0 };
    mods.forEach((id) => {
      const m = CS.Mods.find((x) => x.id === id); if (!m) return;
      for (const k in m.fx) { if (k.endsWith('Mul')) fx[k] *= m.fx[k]; else fx[k] += m.fx[k]; }
    });
    fx.sweepMul = U.clamp(fx.sweepMul, 0.6, 1.6); fx.retractMul = U.clamp(fx.retractMul, 0.5, 1.6); fx.moveMul = U.clamp(fx.moveMul, 0.6, 1.6);
    fx.yellowBonus = U.clamp(fx.yellowBonus, -0.15, 0.15); fx.valueBonus = U.clamp(fx.valueBonus, 0, 0.4);
    return fx;
  }
  Rift.combineMods = combineMods;

  /* deterministic plan: same day + era + type => same rift, even after reload */
  Rift.plan = function (S, era, type) {
    const cfg = C.rifts[type];
    const rng = CS.rngFor(S.seed, 'rift', S.day, era, type);
    // modifiers
    const mods = [];
    let nMods = 0;
    if (type === 'unstable') nMods = rng.int(cfg.mods[0], cfg.mods[1]);
    else nMods = rng.chance(C.modChance[type]) ? 1 : 0;
    const pool = CS.Mods.slice();
    for (let i = 0; i < nMods; i++) {
      const cand = pool.filter((m) => !mods.includes(m.id) && !mods.some((o) => CS.Mods.find((x) => x.id === o).x === m.id || m.x === o) &&
        (type !== 'stable' || m.kind !== 'risk'));
      if (!cand.length) break;
      mods.push(rng.pick(cand).id);
    }
    const fx = combineMods(mods);
    // composition: a handful of objects, you will never afford them all
    const count = U.clamp(rng.int(cfg.count[0], cfg.count[1]) + fx.countAdd, 5, 9);
    const slots = [];
    const artRoll = rng.next(), eggRoll = rng.next();
    if (artRoll < cfg.art * fx.artMul) slots.push('A');
    if (eggRoll < cfg.egg * fx.eggMul) slots.push('E');
    cfg.base.forEach((r) => slots.push(r));
    for (let i = 0; i < fx.extraU; i++) slots.push('U');
    for (let i = 0; i < fx.extraR; i++) slots.push('R');
    while (slots.length < count) {
      const r = rng.next(), m = cfg.mix;
      slots.push(r < m[0] ? 'C' : r < m[0] + m[1] ? 'U' : 'R');
    }
    // never exceed capacity: specials eat Common slots first
    while (slots.length > count) { const i = slots.lastIndexOf('C'); if (i < 0) break; slots.splice(i, 1); }
    while (slots.length > count) slots.pop();
    const eraItems = CS.Items.ofEra(era), eggs = CS.Items.eggs();
    const targets = [];
    const n = slots.length, cols = 3, rows = Math.ceil(n / cols);
    const cellW = (Rift.AREA.x1 - Rift.AREA.x0) / cols, cellH = (Rift.AREA.y1 - Rift.AREA.y0) / rows;
    const cells = []; for (let i = 0; i < cols * rows; i++) cells.push(i);
    rng.shuffle(cells);
    const used = new Set();
    slots.forEach((rar, i) => {
      let pool = rar === 'E' ? eggs : eraItems.filter((x) => x.rarity === rar);
      if (pool.some((x) => !used.has(x.id))) pool = pool.filter((x) => !used.has(x.id));
      const it = rng.weighted(pool, (x) => (S.disc[x.id] ? 1 : (rar === 'A' || rar === 'E' ? 3 : 1.6)));
      used.add(it.id);
      const cell = cells[i], cx = cell % cols, cy = Math.floor(cell / cols);
      targets.push({
        tid: 't' + i, itemId: it.id,
        bx: Rift.AREA.x0 + cellW * (cx + 0.5) + rng.range(-cellW * 0.18, cellW * 0.18),
        by: Rift.AREA.y0 + cellH * (cy + 0.5) + rng.range(-cellH * 0.15, cellH * 0.15),
        ph: rng.range(0, 6.28), sp: rng.range(0.7, 1.2), amp: rng.range(0.7, 1),
      });
    });
    // optional in-rift event, fired after the k-th pull
    const evChance = { stable: 0.18, standard: 0.24, unstable: 0.32 }[type];
    let event = null;
    if (rng.chance(evChance)) event = { id: rng.pick(CS.RiftEvents).id, after: rng.int(C.riftEventAfter[0], C.riftEventAfter[1]) };
    return {
      era, type, mods, fx, targets, event, paradoxRoll: rng.next(), seedTag: S.day + ':' + era + ':' + type,
      gauge: cfg.gauge, greenAdd: cfg.greenAdd,
    };
  };

  Rift.open = (era, type) => Game.act('openRift', (S) => {
    if (S.phase !== 'night' || (S.day_ && S.day_.riftDone)) return { ok: false, err: 'phase' };
    if (!C.rifts[type]) return { ok: false, err: 'type' };
    if (!S.research[era]) return { ok: false, err: 'era' };
    if (!Game.riftTypeUnlocked(S, type)) return { ok: false, err: 'type' };
    if (S.crystal < C.pullCost) return { ok: false, err: 'crystal' };
    const plan = Rift.plan(S, era, type);
    S.rift = { era, type, plan, elapsed: 0, captured: [], fails: {}, pending: null, loot: [], bonusCoin: 0, crystals: 0,
      eventFired: false, golden: false, frozenUntil: -1, gravUntil: -1, police: 0, extra: [], glitchTid: null, attempts: 0, greens: 0, yellows: 0, reds: 0,
      pulls: 0, spent: 0, refunds: 0, slips: 0, bonusLoot: 0 };
    S.day_.riftDone = true;
    S.phase = 'rift';
    S.stats.rifts++; S.stats.normalRifts++;
    if (type === 'unstable') S.stats.unstable++;
    CS.emit('riftOpen', { era, type });
    return { ok: true };
  });

  Rift.allTargets = (R) => R.plan.targets.concat(R.extra);
  Rift.activeTargets = (R) => Rift.allTargets(R).filter((t) => !R.captured.includes(t.tid));

  Rift.targetPos = function (R, t, time) {
    const fxm = R.plan.fx.moveMul * Rift.ERA_FX[R.era].moveMul;
    const ft = R.freezeAt != null && time >= R.freezeAt ? (time < R.frozenUntil ? R.freezeAt : time - (R.frozenUntil - R.freezeAt)) : time;
    const tt = ft * fxm * t.sp;
    const item = t.itemId === 'crystal' ? { move: 'orbit' } : CS.Items.get(t.itemId);
    let x = t.bx, y = t.by; const a = t.amp;
    switch (item.move) {
      case 'bob': x += Math.sin(tt * 0.3 + t.ph) * 8 * a; y += Math.sin(tt * 1.6 + t.ph) * 11 * a; break;
      case 'zig': { const f = (tt * 0.35 + t.ph) % 2; x += (f < 1 ? f : 2 - f) * 40 * a - 20 * a; y += Math.sin(tt * 2.6 + t.ph) * 5; break; }
      case 'orbit': x += Math.cos(tt * 0.9 + t.ph) * 18 * a; y += Math.sin(tt * 0.9 + t.ph) * 10 * a; break;
      case 'sway': x += Math.sin(tt * 1.1 + t.ph) * 22 * a; y -= Math.abs(Math.sin(tt * 1.1 + t.ph)) * 6; break;
      case 'dash': { const k = (tt * 0.4 + t.ph) % 2, s = k < 1 ? 0 : (k - 1); const e = s * s * (3 - 2 * s); x += (Math.floor((tt * 0.4 + t.ph) / 2) % 2 ? 1 - e : e) * 36 * a - 18 * a; y += Math.sin(tt * 0.8 + t.ph) * 5; break; }
      default: x += Math.sin(tt * 0.55 + t.ph) * 18 * a; y += Math.sin(tt * 0.41 + t.ph * 1.3) * 10 * a;
    }
    const era = R.era;
    if (era === 'ww') x += Math.sin(time * 0.7 + t.by * 0.05) * 8;
    if (era === 'viking') x += Math.sin(time * 0.23 + t.ph) * 12;
    if (era === 'japan') y += Math.sin(time * 2.1 + t.bx * 0.02) * 5;
    if (era === 'future' && t.ph * 10 % 1 < 0.5) { const g = (time + t.ph) % 3.2; if (g < 0.18) x += (t.ph > 3 ? 7 : -7); }
    if (R.glitchTid === t.tid) { const g = Math.floor(time / 1.4); x += ((U.hashStr(t.tid + g) % 40) - 20); y += ((U.hashStr(g + t.tid) % 20) - 10); }
    if (R.gravUntil > time) y -= Math.min(26, (6 - (R.gravUntil - time)) * 9);
    return { x: U.clamp(x, Rift.AREA.x0 - 8, Rift.AREA.x1 + 8), y: U.clamp(y, Rift.AREA.y0 - 14, Rift.AREA.y1 + 4) };
  };

  Rift.bands = function (S, R, itemId) {
    if (itemId === 'crystal') return [40, 40, 20];
    const it = CS.Items.get(itemId);
    let [g, y, r] = C.bands[it.rarity];
    let add = Game.clawCfg(S).green + R.plan.fx.greenAdd + (R.plan.greenAdd || 0) + (it.weight >= 2 ? R.plan.fx.heavyGreen : 0);
    if (add > 0) { const fromR = Math.min(add, r - C.redMin); r -= fromR; add -= fromR; y -= add; g += fromR + add; }
    else if (add < 0) { g += add; r -= add; }
    if (g > C.greenMax) { const over = g - C.greenMax; g = C.greenMax; y += over; }
    g = Math.max(6, g); y = Math.max(8, y); r = Math.max(C.redMin, 100 - g - y);
    const tot = g + y + r; return [g * 100 / tot, y * 100 / tot, r * 100 / tot];
  };
  Rift.zoneAt = function (pos, bands) {
    const d = Math.abs(pos - 0.5) * 200;
    if (d <= bands[0]) return 'green';
    if (d <= bands[0] + bands[1]) return 'yellow';
    return 'red';
  };
  /* sweeps per second of the sync indicator for a target */
  Rift.sweepSpeed = function (S, R, itemId, time) {
    const ins = itemId === 'crystal' ? 0 : CS.Items.get(itemId).instability;
    let sp = C.sweepBase * R.plan.gauge * (1 + C.sweepInstab[ins]) * R.plan.fx.sweepMul;
    if (R.police) sp *= 1.25;
    return sp;
  };
  /* indicator position 0..1 (ping-pong), purely a function of time since lock */
  Rift.indicator = (speed, sinceLock) => { const p = (sinceLock * speed) % 2; return p < 1 ? p : 2 - p; };
  Rift.motor = (S) => 1 + Game.clawCfg(S).motor;
  Rift.extendTime = (S) => C.clawExtend / Rift.motor(S);
  Rift.retractTime = (S, R, itemId) => {
    const w = itemId === 'crystal' ? 1 : CS.Items.get(itemId).weight;
    return C.clawRetract[w - 1] * R.plan.fx.retractMul * (R.era === 'rome' ? 1.15 : 1) / Rift.motor(S);
  };

  Rift.condFor = function (R, itemId, zone) {
    if (zone === 'green') return 1;
    if (zone === 'red') return 0;
    const it = CS.Items.get(itemId);
    let c = C.yellowCond[it.fragility] + R.plan.fx.yellowBonus - (Rift.ERA_FX[R.era].condPenalty || 0);
    return U.clamp(Math.round(c * 100) / 100, 0.35, 0.95);
  };

  /* slip chance of a yellow grab on a valuable object, after the claw's grip */
  Rift.slipChance = (S, itemId) => (itemId === 'crystal' ? 0 : (C.slip[CS.Items.get(itemId).rarity] || 0) * Game.clawCfg(S).slip);

  /* press: spend the pull, decide the outcome instantly and persist it as pending (recovery-safe) */
  Rift.press = (tid, pos) => Game.act('press', (S) => {
    const R = S.rift;
    if (!R || S.phase !== 'rift' || R.pending) return { ok: false, err: 'busy' };
    const t = Rift.activeTargets(R).find((x) => x.tid === tid);
    if (!t) return { ok: false, err: 'target' };
    if (R.fails[tid] !== undefined && R.elapsed - R.fails[tid] < C.failRecover) return { ok: false, err: 'recover' };
    const cost = Rift.pullCost(R, tid);
    if (cost && !Game.spend(S, 0, cost)) return { ok: false, err: 'crystal' };
    R.spent += cost;
    pos = U.clamp(+pos, 0, 1);
    let zone = Rift.zoneAt(pos, Rift.bands(S, R, t.itemId));
    const rng = CS.rngFor(S.seed, 'pull', S.day, R.attempts);
    let slipped = false, extra = null;
    if (zone === 'yellow' && rng.next() < Rift.slipChance(S, t.itemId)) { zone = 'red'; slipped = true; }
    const cond = t.itemId === 'crystal' ? (zone === 'red' ? 0 : 1) : Rift.condFor(R, t.itemId, zone);
    if (zone !== 'red' && t.itemId !== 'crystal' && rng.next() < Game.clawCfg(S).extra) extra = rng.pick(CS.Items.ofEra(R.era).filter((x) => x.rarity === 'C')).id;
    R.police = 0;
    R.pending = { tid, zone, cond, slipped, extra, cost, at: R.elapsed, token: (R.attempts++) };
    return { ok: true, zone, cond, slipped };
  });

  function afterPull(S, R, res) {
    if (R.plan.event && !R.eventFired && R.pulls >= R.plan.event.after) {
      R.eventFired = true;
      Rift.applyEvent(S, R, R.plan.event.id);
      res.event = R.plan.event.id;
    }
    return res;
  }

  Rift.commit = () => Game.act('commit', (S) => {
    const R = S.rift;
    if (!R || !R.pending) return { ok: false, err: 'nopending' };
    const p = R.pending; R.pending = null;
    const t = Rift.allTargets(R).find((x) => x.tid === p.tid);
    if (!t || R.captured.includes(p.tid)) return { ok: true, dup: true };
    if (p.cost) R.pulls++;
    if (p.zone === 'red') {
      R.fails[p.tid] = R.elapsed; R.reds++; S.stats.red++; S.stats.greenStreak = 0;
      if (p.slipped) R.slips++;
      let refund = false;
      if (p.cost && R.plan.fx.refundRed && R.refunds < R.plan.fx.refundRed) { R.refunds++; Game.earn(S, 0, p.cost); R.spent -= p.cost; refund = true; }
      CS.emit('capture', { zone: 'red' });
      return afterPull(S, R, { ok: true, zone: 'red', slipped: p.slipped, refund });
    }
    R.captured.push(p.tid);
    if (t.itemId === 'crystal') { R.crystals++; Game.earn(S, 0, 1); CS.emit('capture', { zone: p.zone, crystal: true }); return afterPull(S, R, { ok: true, crystal: true }); }
    const isNew = !S.disc[t.itemId];
    const src = 'rift:' + R.era + ':' + R.type;
    const inst = Game.addItem(S, t.itemId, p.cond, src);
    R.loot.push({ uid: inst.uid, itemId: inst.itemId, cond: inst.cond, val: inst.val, isNew, zone: p.zone });
    S.stats.captures++; S.stats.lootValue += inst.val;
    let bonus = null;
    if (p.extra) {
      const bNew = !S.disc[p.extra];
      const b = Game.addItem(S, p.extra, 1, src);
      R.loot.push({ uid: b.uid, itemId: b.itemId, cond: b.cond, val: b.val, isNew: bNew, zone: 'bonus' });
      R.bonusLoot++; S.stats.lootValue += b.val;
      bonus = b.itemId;
    }
    if (p.zone === 'green') {
      R.greens++; S.stats.green++; S.stats.greenStreak++; S.stats.bestGreenStreak = Math.max(S.stats.bestGreenStreak, S.stats.greenStreak);
      if (R.golden) { R.bonusCoin += Math.round(inst.val * 0.5); R.golden = false; }
    } else { R.yellows++; S.stats.yellow++; S.stats.greenStreak = 0; }
    if (R.glitchTid === t.tid) R.bonusCoin += Math.round(inst.val * 0.3);
    const it = CS.Items.get(t.itemId);
    if (it.rarity === 'A') S.stats.artifacts++;
    if (it.rarity === 'E') S.stats.eggs++;
    CS.emit('capture', { zone: p.zone, itemId: t.itemId, rarity: it.rarity, isNew, era: R.era });
    return afterPull(S, R, { ok: true, zone: p.zone, uid: inst.uid, isNew, bonus });
  });

  /* time advance: not an act (no save per frame). Only animation clocks; there is no rift timer in V2. */
  Rift.tick = function (S, dt) {
    const R = S.rift; if (!R) return null;
    R.elapsed += Math.min(dt, 0.25);
    return null;
  };
  Rift.applyEvent = function (S, R, id) {
    const rng = CS.rngFor(S.seed, 'rev', S.day, R.era, R.type);
    const spot = () => ({ bx: rng.range(Rift.AREA.x0 + 30, Rift.AREA.x1 - 30), by: rng.range(Rift.AREA.y0 + 20, Rift.AREA.y1 - 20), ph: rng.range(0, 6), sp: 1, amp: 0.8 });
    const t0 = R.elapsed;
    if (id === 'relic') { const it = rng.pick(CS.Items.ofEra(R.era).filter((x) => x.rarity === 'R')); R.extra.push(Object.assign({ tid: 'x' + R.extra.length, itemId: it.id }, spot())); }
    if (id === 'freeze') { R.frozenUntil = t0 + 6; R.freezeAt = t0; }
    if (id === 'fragment') R.extra.push(Object.assign({ tid: 'x' + R.extra.length, itemId: 'crystal' }, spot()));
    if (id === 'echo') { const act = Rift.activeTargets(R).filter((x) => x.itemId !== 'crystal'); if (act.length) { const src = rng.pick(act); R.extra.push(Object.assign({ tid: 'x' + R.extra.length, itemId: src.itemId }, spot())); } }
    if (id === 'reverse') R.gravUntil = t0 + 6;
    if (id === 'police') R.police = 1;
    if (id === 'glitch') { const act = Rift.activeTargets(R).filter((x) => x.itemId !== 'crystal'); if (act.length) R.glitchTid = rng.pick(act).tid; }
    if (id === 'goldenop') R.golden = true;
    CS.emit('riftEvent', { id });
  };

  Rift.finish = () => Game.act('finishRift', (S) => {
    const R = S.rift;
    if (!R || S.phase !== 'rift') return { ok: false, err: 'phase' };
    if (R.pending) return { ok: false, err: 'pending' };
    const fx = R.plan.fx;
    const value = U.sum(R.loot, (l) => l.val);
    let bonus = R.bonusCoin + Math.round(value * fx.valueBonus);
    let crystals = 0;
    if (fx.crystalEnd && R.greens >= 3) crystals += fx.crystalEnd;
    Game.earn(S, bonus, crystals);
    const greens = R.greens, perfect = R.greens >= 3 && R.reds === 0 && R.yellows === 0;
    if (perfect) S.stats.perfectRifts++;
    // paradox chances: artifact first discoveries are guaranteed & separate
    const newArtifacts = R.loot.filter((l) => l.isNew && CS.Items.get(l.itemId).rarity === 'A').map((l) => l.itemId);
    const firstEvents = CS.World.queueArtifactEvents(S, newArtifacts);
    let paradox = null;
    const chance = C.rifts[R.type].paradox + fx.paradoxAdd;
    if (R.loot.length && R.plan.paradoxRoll < chance) paradox = CS.World.queueAnomaly(S, R.plan.paradoxRoll);
    S.summary = {
      day: S.day, era: R.era, type: R.type, loot: R.loot, value, bonus, crystals: crystals + R.crystals, greens, yellows: R.yellows, reds: R.reds,
      newDisc: R.loot.filter((l) => l.isNew).map((l) => l.itemId), paradox, firstEvents, perfect, mods: R.plan.mods,
      pulls: R.pulls, spent: R.spent, slips: R.slips, refunds: R.refunds, bonusLoot: R.bonusLoot,
    };
    S.rift = null;
    S.phase = 'riftSummary';
    CS.emit('riftEnd', S.summary);
    return { ok: true };
  });
})(typeof window !== 'undefined' ? window : globalThis);
