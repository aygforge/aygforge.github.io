// systems/GameModeController.js — Phase 10 Complete Endgame (Master Prompt §13).
// One authority for the five non-campaign modes: unlock rules, run start config (`spec` -> Game.start opts), the
// run chains (Endless / Boss Rush, resumable at delivery boundaries), modifiers, records and reward rules.
// Isolation: modes never write campaign progress (completed / stars / unlocked / bossClears / mysteries); every mode
// has its own save namespace (`Save.data.nm`, `Save.data.modes.*`) and its own one-time ledger keys:
//   nm:<runSeq> run coins · nmboss:<EP> · nmmast:<goal> · ta:<trial>:<grade> · daily:<date> · end:<chain>:<k>
//   endc:<chain>:<k> (coin support choice) · rush:<tier> · rushs:<chain>:<i>
import { Save } from '../core/SaveManager.js';
import { Clock } from '../core/Clock.js';
import { Meta } from './Meta.js';
import { deliveryReward } from '../data/economy.js';
import { RNG, hashStr } from '../core/util.js';
import { CHAPTERS, EPISODE_ORDER, epFirst, unlockCap, xpBase } from '../data/chapters.js';
import { CONFIG } from '../data/config.js';
import { chapterState, goalId, goalOk, goalText, popcount, runStarMask } from '../data/goals.js';
import { MODES, MODIFIERS, TIME_TRIALS, TRIAL_BY_ID, compatible, endlessCurve, mergeMM, modifierMM, nightmareMM } from '../data/modes.js';
import { ModeHook } from './ModeHook.js';
import { RewardLedger } from './RewardLedger.js';

const C = () => CONFIG.modes;

export const Modes = (() => {
  const S = () => Save.data;
  /** Campaign district k (1..10) boss beaten. Districts open in order, so this also means 1..k are done. */
  const epDone = k => k <= 0 || !!S().bossClears[EPISODE_ORDER[k - 1]];
  const beatenBosses = () => EPISODE_ORDER.filter(ep => S().bossClears[ep]);
  function unlocked(id) { const m = MODES.find(x => x.id === id); return !!m && epDone(m.unlockEp); }
  const rushUnlocked = tier => !!C().bossRush.tiers[tier] && epDone(C().bossRush.tiers[tier].ep);

  /* ------------------------------ shared settlement ------------------------------ */
  /** Run settlement guard shared with the campaign (run id list + monotonic run sequence). */
  function guard(run) {
    const s = S(); if (s.settled.includes(run.id) || (run.seq != null && !(run.seq > s.ledger.runSeq))) return false;
    s.settled.push(run.id); if (s.settled.length > 40) s.settled.splice(0, s.settled.length - 40);
    RewardLedger.claimRun(run.seq); return true;
  }
  /** Coins a successful mode run earns before mode rules (base + kills, then modifier reward / fast / clean goals). */
  function runCoins(run, base) {
    const st = run.stats, ch = run.ch, mm = run.mm;
    const kill = Math.min(st.kills * 2 * mm.killMul, Math.round(ch.coins * 0.1 * mm.killMul));
    let pct = mm.reward - 1; const goals = [];
    if (mm.fastBonus && st.time <= ch.fast) { pct += mm.fastBonus; goals.push('fast'); }
    if (mm.cleanBonus && st.playerDmg === 0) { pct += mm.cleanBonus; goals.push('clean'); }
    return { coins: Math.max(0, Math.round((base + kill) * (1 + pct))), kill: Math.round(kill), goals };
  }
  function globalStats(run) { const s = S(), st = run.stats; s.stats.kills += st.kills; s.stats.eliteKills += st.eliteKills; if (st.bossKill) s.stats.bossKills = (s.stats.bossKills || 0) + 1; }
  /** Build snapshot carried between chain deliveries. */
  const carryOf = run => ({ skills: run.skills.slice(), evos: run.evos.slice(), level: run.level, xp: run.xp, pending: run.pendingPicks || 0,
    hpFrac: Math.max(0.05, Math.min(1, run.stats.hp / Math.max(1, run.stats.maxHp))) });

  /* ------------------------------ Nightmare ------------------------------ */
  // Separate namespace: 120 chapters, 360 stars, 240 mastery; same linear unlock + mandatory boss gate as the campaign.
  function nmOpen(n) { const nm = S().nm; return unlocked('nightmare') && n >= 1 && n <= Math.min(nm.unlocked, unlockCap(nm)); }
  function nmSettle(run) {
    const s = S(), nm = s.nm, ch = run.ch, i = ch.n - 1, st = run.stats, mul = C().nightmare.reward;
    const res = { mode: 'nightmare', success: run.success, reason: run.reason, n: ch.n, coins: 0, xp: 0, stars: 0, grade: 'F', mastery: [], first: false };
    if (!guard(run)) return run.settled;
    if (run.reason === 'quit') { Save.write(); return res; }
    if (run.success) {
      const mask = runStarMask(ch, st), stars = popcount(mask); res.stars = stars; res.grade = ['F', 'B', 'A', 'S'][stars];
      res.first = !nm.completed[i];
      // Phase 12: same delivery formula as the campaign (first / performance / package / risk); run.mm.reward carries the ×2
      const base = deliveryReward(ch.coins, { first: res.first, stars, pkgReward: run.pkg && run.pkg.reward, risky: !!st.risky }).total;
      const rc = runCoins(run, base); res.coins = rc.coins; res.killBonus = rc.kill; res.base = ch.coins * mul;
      const ep = ch.ep;
      if (ch.boss && st.bossKill && !nm.bossClears[ep] && RewardLedger.mark('nmboss:' + ep, 0)) { res.bossFirst = (CONFIG.bossFirstClearCoins[ep] || 0) * mul; nm.bossClears[ep] = true; res.coins += res.bossFirst; }
      nm.completed[i] = true; res.prevState = nmState(ch);
      nm.starMask[i] |= mask; nm.stars[i] = Math.max(nm.stars[i], popcount(nm.starMask[i])); res.totalStars = nm.stars[i];
      if (!nm.bestTime[i] || st.time < nm.bestTime[i]) { res.newBest = !!nm.bestTime[i]; nm.bestTime[i] = Math.round(st.time * 10) / 10; }
      if (ch.n < CHAPTERS.length && nm.unlocked < ch.n + 1 && ch.n + 1 <= unlockCap(nm)) { nm.unlocked = ch.n + 1; res.unlockedNext = true; }
      if (nm.stars[i] >= 3 && !run.revived) ch.masteryGoals.forEach(g => {
        const id = goalId(ch, g); if (!nm.mastery2[id] && goalOk(ch, g, st) && RewardLedger.mark('nmmast:' + id, CONFIG.masteryCoins * mul)) { nm.mastery2[id] = true; res.coins += CONFIG.masteryCoins * mul; res.mastery.push(goalText(ch, g)); }
      });
      res.state = nmState(ch); res.xp = Math.round(xpBase(ch) * (res.first ? 1.5 : 1));
    }
    globalStats(run);
    if (res.coins > 0) RewardLedger.grant('nm:' + run.seq, res.coins);
    res.levelUps = addCourierXp(res.xp); Save.write(); return res;
  }
  function nmState(ch) { const nm = S().nm; return chapterState({ completed: nm.completed, stars: nm.stars, mastery2: nm.mastery2 }, ch); }
  function addCourierXp(v) { return Meta.addXp(S(), v); } // Phase 11: level-100 cap

  /* ------------------------------ Time Attack ------------------------------ */
  // 30 trials, fixed seed / base stats (no garage) / one fixed skill, no level-up picks; Mystery resolves from the seed.
  const trialOpen = t => unlocked('timeAttack') && epDone(t.epIdx - 1) && S().unlocked >= t.n;
  function gradeOf(t, time) { for (let g = 0; g < 4; g++) if (time <= t.t[g]) return g; return -1; } // 0 platinum … 3 bronze
  function taSettle(run) {
    const s = S(), ta = s.modes.ta, t = TRIAL_BY_ID[run.ctx.trial], st = run.stats;
    const res = { mode: 'timeAttack', success: run.success, reason: run.reason, n: run.ch.n, trial: t.id, coins: 0, grade: -1, grades: [] };
    if (!guard(run)) return run.settled;
    if (run.success) { // a failed run is never a record
      const time = Math.round(st.time * 10) / 10, g = gradeOf(t, time); res.time = time; res.grade = g;
      if (!ta.best[t.id] || time < ta.best[t.id]) { res.newBest = !!ta.best[t.id]; res.prevBest = ta.best[t.id] || 0; ta.best[t.id] = time; }
      if (g >= 0) for (let k = 3; k >= g; k--) { const key = `ta:${t.id}:${k}`; if (RewardLedger.grant(key, C().timeAttack.coins[k])) { res.coins += C().timeAttack.coins[k]; res.grades.push(k); } }
      if (g >= 0 && (ta.grades[t.id] == null || g < ta.grades[t.id])) ta.grades[t.id] = g;
    }
    globalStats(run); Save.write(); return res;
  }
  const taRewardsClaimed = () => TIME_TRIALS.reduce((a, t) => a + [0, 1, 2, 3].filter(k => RewardLedger.has(`ta:${t.id}:${k}`)).length, 0);

  /* ------------------------------ Daily ------------------------------ */
  /** Monotonic day: a clock set back never reopens an earlier day or its reward (the last seen date wins). */
  function dayKey() { const d = S().modes.daily, now = Clock.dateStr(); return now > d.lastSeen ? now : d.lastSeen; }
  /** Today's challenge: deterministic from date + config version + cohort, fixed in the save on first entry. */
  function dailyInfo() {
    const s = S(), d = s.modes.daily, date = dayKey();
    if (d.lastSeen !== date) { d.lastSeen = date; Save.write(); }
    if (!d.day || d.day.date !== date) {
      const seed = hashStr(`daily#${date}#${CONFIG.version}#${C().daily.cohort}`) >>> 0, rng = RNG(seed);
      const pool = CHAPTERS.filter(c => !c.boss && c.n <= s.unlocked);
      const n = pool[Math.floor(rng.next() * pool.length)].n, mods = [], count = Math.floor(rng.next() * (C().daily.maxMods + 1));
      const ids = rng.shuffle(MODIFIERS.map(m => m.id));
      for (const id of ids) { if (mods.length >= count) break; if (mods.every(x => compatible(x, id))) mods.push(id); }
      d.day = { date, n, mods, seed }; Save.write();
    }
    return Object.assign({ claimed: RewardLedger.has('daily:' + date), best: d.best[date] || 0 }, d.day);
  }
  function dailySettle(run) {
    const s = S(), d = s.modes.daily, date = run.ctx.date;
    const res = { mode: 'daily', success: run.success, reason: run.reason, n: run.ch.n, date, coins: 0, mods: run.ctx.mods };
    if (!guard(run)) return run.settled;
    d.played++;
    if (run.success) {
      const rc = runCoins(run, C().daily.coins), score = Math.round(1000 + rc.coins + Math.max(0, run.timer - run.stats.time) * 10);
      res.score = score; res.goals = rc.goals;
      if (score > (d.best[date] || 0)) { res.newBest = true; d.best[date] = score; }
      if (RewardLedger.grant('daily:' + date, rc.coins)) { res.coins = rc.coins; res.special = true; d.tokens++; }
      const keys = Object.keys(d.best).sort(); while (keys.length > 14) delete d.best[keys.shift()];
    }
    globalStats(run); Save.write(); return res;
  }

  /* ------------------------------ Endless ------------------------------ */
  // Chain of deliveries; HP / run XP / skills persist; every 5th delivery is a boss delivery (beaten bosses only).
  // State is saved at every delivery boundary (resume after reload). Death or quitting ends the chain (record).
  function endlessChapter(chain, k) {
    const s = S();
    if (k % C().endless.bossEvery === 0) { const b = beatenBosses(); const ep = b[(k / C().endless.bossEvery - 1) % b.length]; return epFirst(ep) + 11; }
    const pool = CHAPTERS.filter(c => !c.boss && c.n <= s.unlocked), rng = RNG((chain.seed ^ Math.imul(k, 0x9E3779B1)) >>> 0);
    return pool[Math.floor(rng.next() * pool.length)].n;
  }
  function endlessNew() {
    const s = S(), e = s.modes.endless; if (!unlocked('endless')) return null;
    const seed = hashStr('endless#' + s.runCounter + '#' + e.runs) >>> 0;
    e.chain = { id: 'E' + (e.runs + 1) + '_' + seed.toString(36), seed, idx: 0, score: 0, bosses: 0, kills: 0, coins: 0, pending: false, extraPick: 0, carry: null };
    e.runs++; Save.write(); return e.chain;
  }
  function endlessSettle(run) {
    const s = S(), e = s.modes.endless, ch = e.chain, k = run.ctx.k, st = run.stats;
    const res = { mode: 'endless', success: run.success, reason: run.reason, n: run.ch.n, k, coins: 0 };
    if (!guard(run)) return run.settled;
    if (!ch || ch.id !== run.ctx.chain || ch.idx !== k - 1) { Save.write(); return res; } // stale chain: nothing pays
    ch.kills += st.kills;
    if (run.success) {
      const sc = C().endless.score, boss = !!st.bossKill;
      const pts = sc.delivery * k + sc.kill * st.kills + (boss ? sc.boss : 0) + Math.round(sc.timeLeft * Math.max(0, run.timer - st.time));
      ch.idx = k; ch.score += pts; if (boss) ch.bosses++; ch.pending = true; ch.carry = carryOf(run);
      const coins = Math.round(C().endless.deliveryCoins * (1 + C().endless.deliveryCoinsGrowth * (k - 1)) * (boss ? 3 : 1));
      if (RewardLedger.grant(`end:${ch.id}:${k}`, coins)) { res.coins = coins; ch.coins += coins; }
      Object.assign(res, { score: ch.score, pts, deliveries: ch.idx, bosses: ch.bosses, chainAlive: true });
    } else { Object.assign(res, endlessEnd()); }
    globalStats(run); Save.write(); return res;
  }
  /** Close the chain and record it (longest chain, best score, most bosses + build snapshot of the best run). */
  function endlessEnd() {
    const e = S().modes.endless, ch = e.chain; if (!ch) return {};
    const out = { deliveries: ch.idx, score: ch.score, bosses: ch.bosses, chainAlive: false, record: false };
    if (ch.idx > e.best.deliveries || (ch.idx === e.best.deliveries && ch.score > e.best.score)) out.record = true;
    if (out.record) e.best.build = ch.carry ? ch.carry.skills.concat(ch.carry.evos) : [];
    e.best.deliveries = Math.max(e.best.deliveries, ch.idx); e.best.score = Math.max(e.best.score, ch.score); e.best.bosses = Math.max(e.best.bosses, ch.bosses);
    e.chain = null; return out;
  }
  /** Support choice between deliveries: heal (+15 % max HP) / +1 skill pick at the next start / +150 coins. */
  function endlessChoice(kind) {
    return Save.transact(s => { const ch = s.modes.endless.chain; if (!ch || !ch.pending) return false;
      if (kind === 'heal') ch.carry.hpFrac = Math.min(1, ch.carry.hpFrac + C().endless.heal);
      else if (kind === 'skill') ch.extraPick = 1;
      else if (kind === 'coins') { if (!RewardLedger.grant(`endc:${ch.id}:${ch.idx}`, C().endless.coins)) return false; ch.coins += C().endless.coins; }
      else return false;
      ch.pending = false; ch.lastChoice = kind; });
  }

  /* ------------------------------ Boss Rush ------------------------------ */
  // Mini 3 / Advanced 5 / Grand 10 beaten bosses in campaign order; each arena is followed by its short delivery;
  // one support choice between arenas (heal 25 % or +1 skill); death ends the chain; tier reward once.
  function rushNew(tier) {
    const s = S(), r = s.modes.rush, T = C().bossRush.tiers[tier]; if (!rushUnlocked(tier)) return null;
    const list = beatenBosses().slice(0, T.n); if (list.length < T.n) return null;
    const id = 'R' + tier + '_' + s.ledger.runSeq.toString(36) + '_' + (hashStr(tier + '#' + s.runCounter + '#' + s.ledger.runSeq) >>> 0).toString(36); // unique per chain (run sequence is monotonic)
    r.chain = { id, tier, list, idx: 0, time: 0, pending: false, extraPick: 0, carry: null }; Save.write(); return r.chain;
  }
  function rushSettle(run) {
    const s = S(), r = s.modes.rush, ch = r.chain, i = run.ctx.i, st = run.stats;
    const res = { mode: 'bossRush', success: run.success, reason: run.reason, n: run.ch.n, i, coins: 0 };
    if (!guard(run)) return run.settled;
    if (!ch || ch.id !== run.ctx.chain || ch.idx !== i) { Save.write(); return res; }
    res.tier = ch.tier; res.of = ch.list.length;
    if (run.success) {
      ch.idx = i + 1; ch.time = Math.round((ch.time + st.time + (run.boss ? run.boss.t : 0)) * 10) / 10; ch.carry = carryOf(run);
      if (RewardLedger.grant(`rushs:${ch.id}:${i}`, C().bossRush.stepCoins)) res.coins += C().bossRush.stepCoins;
      if (ch.idx >= ch.list.length) { // tier cleared
        res.cleared = true; res.time = ch.time; const b = r.best[ch.tier];
        if (!b || ch.time < b) { res.newBest = !!b; r.best[ch.tier] = ch.time; }
        if (!r.clears[ch.tier] && RewardLedger.grant('rush:' + ch.tier, C().bossRush.tiers[ch.tier].coins)) { res.tierReward = C().bossRush.tiers[ch.tier].coins; res.coins += res.tierReward; }
        r.clears[ch.tier] = true; r.chain = null;
      } else ch.pending = true;
      res.chainAlive = !!r.chain;
    } else { res.chainAlive = false; res.reached = ch.idx; r.chain = null; }
    globalStats(run); Save.write(); return res;
  }
  function rushChoice(kind) {
    return Save.transact(s => { const ch = s.modes.rush.chain; if (!ch || !ch.pending) return false;
      if (kind === 'heal') ch.carry.hpFrac = Math.min(1, ch.carry.hpFrac + C().bossRush.heal); else if (kind === 'skill') ch.extraPick = 1; else return false;
      ch.pending = false; ch.lastChoice = kind; });
  }

  /* ------------------------------ start specs ------------------------------ */
  /** Resolve a FightScene request into { n, opts } for Game.start, or null if locked / invalid. */
  function spec(p) {
    const s = S();
    switch (p.mode) {
      case 'nightmare': {
        const n = p.chapter | 0; if (!nmOpen(n)) return null;
        return { n, opts: { mode: 'nightmare', nm: true, mm: nightmareMM(), ctx: { n } } };
      }
      case 'timeAttack': {
        const t = TRIAL_BY_ID[p.trial]; if (!t || !trialOpen(t)) return null;
        return { n: t.n, opts: { mode: 'timeAttack', seed: t.seed, noGarage: true, picks: 0, noLevelPicks: true, skills: [t.skill], ctx: { trial: t.id } } };
      }
      case 'daily': {
        if (!unlocked('daily')) return null; const d = dailyInfo();
        return { n: d.n, opts: { mode: 'daily', seed: d.seed, mm: modifierMM(d.mods), ctx: { date: d.date, mods: d.mods.slice() } } };
      }
      case 'endless': {
        if (!unlocked('endless')) return null; const e = s.modes.endless;
        let ch = e.chain; if (!ch || p.fresh) ch = endlessNew(); if (!ch) return null;
        if (ch.pending) return null; // support choice first
        const k = ch.idx + 1, n = endlessChapter(ch, k), cur = endlessCurve(k);
        const picks = ch.carry ? ch.extraPick + (ch.carry.pending || 0) : CHAPTERS[n - 1].picks;
        return { n, opts: { mode: 'endless', seed: (ch.seed ^ Math.imul(k, 0x85EBCA6B)) >>> 0, mm: mergeMM({ ehp: cur.hp, edmg: cur.dmg }), carry: ch.carry, picks, ctx: { chain: ch.id, k, curve: cur } } };
      }
      case 'bossRush': {
        const r = s.modes.rush; let ch = r.chain;
        if (p.tier && (!ch || ch.tier !== p.tier || p.fresh)) ch = rushNew(p.tier);
        if (!ch || ch.pending) return null;
        const ep = ch.list[ch.idx], n = epFirst(ep) + 11;
        const picks = ch.carry ? ch.extraPick + (ch.carry.pending || 0) : CHAPTERS[n - 1].picks;
        return { n, opts: { mode: 'bossRush', startAt: 'arena', carry: ch.carry, picks, ctx: { chain: ch.id, i: ch.idx, tier: ch.tier } } };
      }
    }
    return null;
  }
  /** Consume the one-shot +1 skill choice once a chain delivery has actually started. */
  function started(run) {
    const s = S(), ch = run.mode === 'endless' ? s.modes.endless.chain : run.mode === 'bossRush' ? s.modes.rush.chain : null;
    if (ch && (ch.extraPick || (ch.carry && ch.carry.pending))) { ch.extraPick = 0; if (ch.carry) ch.carry.pending = 0; Save.write(); }
  }
  /** Explicit quit: a chain mode ends (no free escape from a losing delivery); single-run modes just abandon. */
  function quit(run) {
    if (!run || run.mode === 'campaign') return;
    if (run.mode === 'endless') { const e = S().modes.endless; if (e.chain && e.chain.id === run.ctx.chain) { endlessEnd(); Save.write(); } }
    if (run.mode === 'bossRush') { const r = S().modes.rush; if (r.chain && r.chain.id === run.ctx.chain) { r.chain = null; Save.write(); } }
  }
  function settle(run) { const r = settleMode(run); if (r && r !== run.settled) { Meta.commitRun(run, r); Save.write(); } return r; }
  function settleMode(run) {
    switch (run.mode) {
      case 'nightmare': return nmSettle(run);
      case 'timeAttack': return taSettle(run);
      case 'daily': return dailySettle(run);
      case 'endless': return endlessSettle(run);
      case 'bossRush': return rushSettle(run);
    }
    return null;
  }
  ModeHook.bind(settle);

  /** Totals across both namespaces (§13 acceptance: 720 stars / 480 mastery). */
  function totals() {
    const s = S(), nm = s.nm, mastery = CHAPTERS.reduce((a, c) => a + c.masteryGoals.length, 0);
    return { stars: s.stars.reduce((a, b) => a + b, 0) + nm.stars.reduce((a, b) => a + b, 0), starsMax: CHAPTERS.length * 3 * 2,
      mastery: Object.keys(s.mastery2).length + Object.keys(nm.mastery2).length, masteryMax: mastery * 2,
      nmStars: nm.stars.reduce((a, b) => a + b, 0), nmMastery: Object.keys(nm.mastery2).length };
  }
  return { unlocked, rushUnlocked, epDone, beatenBosses, spec, settle, started, quit, nmOpen, nmState, trialOpen, gradeOf, dailyInfo, dayKey,
    endlessNew, endlessChoice, endlessEnd, endlessChapter, rushNew, rushChoice, totals, taRewardsClaimed,
    setClock: Clock.setClock };
})();
