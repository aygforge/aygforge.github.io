// systems/Progression.js — migrated verbatim from DeliveRogue.html (Phase 01 Core Migration).
import { RNG } from '../core/util.js';
import { RewardLedger } from './RewardLedger.js';
import { CONFIG } from '../data/config.js';
import { chapterKey } from '../data/ids.js';
import { Save } from '../core/SaveManager.js';
import { CHAPTERS, EPISODE_KEY, EPISODE_ORDER, unlockCap, xpBase } from '../data/chapters.js';
import { STAR_TIERS, chapterState, goalId, goalOk, goalText, popcount, runStarMask } from '../data/goals.js';
import { COSMETICS } from '../data/cosmetics.js';
import { GARAGE_MAX, garageCost } from '../data/garage.js';
import { QUESTS } from '../data/quests.js';
import { Meta } from './Meta.js';
import { deliveryReward, failDecay, FAIL } from '../data/economy.js';

/* ========================= Progression =========================
   Reward settlement runs EXACTLY once per run id (guarded by
   Save.data.settled). Everything is committed to localStorage at once.
   =============================================================== */
export const Progression = (() => {
  const addXp = (s, v) => Meta.addXp(s, v); // Phase 11: level-100 cap
  function questDone(s, q) { return (s.stats[q.stat] || 0) >= q.target; }
  function settle(run) {
    const s = Save.data, ch = run.ch, i = ch.n - 1, st = run.stats;
    // duplicate guard: run id list + ledger run-sequence high-water mark (survives reloads)
    if (s.settled.includes(run.id) || (run.seq != null && !(run.seq > s.ledger.runSeq))) return run.settled;
    const res = { success: run.success, reason: run.reason, n: ch.n, coins: 0, base: 0, xp: 0, stars: 0, grade: 'F', first: false, firstBonus: 0, perfBonus: 0, killBonus: 0,
      unlockedNext: false, newBest: false, mastery: [], levelUps: 0, epComplete: false, milestones: [], quests: [], consolation: 0, level: s.level };
    s.settled.push(run.id); if (s.settled.length > 40) s.settled.splice(0, s.settled.length - 40);
    RewardLedger.claimRun(run.seq);
    if (run.reason === 'quit') { Meta.commitRun(run, res); Save.write(); return res; } // abort: Mystery rule stays fixed (no free reroll)
    if (run.mysteryRule && s.mysteries) delete s.mysteries[chapterKey('campaign', ch.ep, ch.local)]; // real terminal result -> new Mystery next attempt
    const qBefore = QUESTS.filter(q => questDone(s, q)).map(q => q.id);
    const base = ch.coins; res.base = base;
    if (run.success) {
      const runMask = runStarMask(ch, st), stars = popcount(runMask); // this run's stars (grade / performance bonus)
      res.stars = stars; res.grade = ['F', 'B', 'A', 'S'][stars];
      res.first = !s.completed[i]; delete s.econ.fails['campaign:' + ch.ep + ':' + ch.local];
      // Phase 12 (§15): round(base × (1 + first + performance + package + risk)); kill / skill / boss coins are separate items
      const dr = deliveryReward(base, { first: res.first, stars, pkgReward: run.pkg && run.pkg.reward, risky: !!st.risky });
      res.firstBonus = dr.first; res.perfBonus = dr.perf; res.riskBonus = dr.risk;
      res.killBonus = Math.min(st.kills * 2, Math.round(base * 0.1));
      // Phase 03 economy skills: applied only on successful settlement, once (inside the settled guard).
      const m = run.mods || {}; let pct = m.coinGold || 0;
      if (m.lucky && RNG((run.seed ^ 0x51ED270B) >>> 0).next() < 0.25) { pct += 0.2; res.lucky = true; }
      if (m.bonusContract && st.time <= ch.fast) pct += m.bonusContract;
      if (m.eliteBounty) pct += Math.min(0.2, 0.05 * (st.eliteKills || 0));
      res.skillBonus = Math.round(base * Math.min(0.85, pct));
      res.pkgBonus = dr.pkg; // package reward (Mystery: +40 % once)
      const ep = ch.ep, bk = 'boss:' + ep;
      if (ch.boss && st.bossKill && !s.bossClears[ep] && !RewardLedger.has(bk)) { res.bossFirst = CONFIG.bossFirstClearCoins[ep] || 0; RewardLedger.mark(bk, res.bossFirst); s.bossClears[ep] = true; if (ep === 'COF') s.legacyFinalClear = false; }
      res.coins = dr.total + res.killBonus + res.skillBonus + (res.bossFirst || 0);
      res.xp = xpBase(ch); if (res.first) res.xp = Math.round(res.xp * 1.5); if (stars === 3) res.xp += 10;
      s.completed[i] = true; res.prevStars = s.stars[i]; res.prevState = chapterState(s, ch);
      // Phase 09 star bitmask: goals earned in different runs add up and never drop
      s.starMask[i] |= runMask; s.stars[i] = Math.max(s.stars[i], popcount(s.starMask[i])); res.totalStars = s.stars[i]; res.starMask = s.starMask[i];
      if (!s.bestTime[i] || st.time < s.bestTime[i]) { res.newBest = !!s.bestTime[i]; s.bestTime[i] = Math.round(st.time * 10) / 10; }
      // linear unlock inside a district; a district final opens the next district only after its boss is beaten
      if (ch.n < CHAPTERS.length && s.unlocked < ch.n + 1 && ch.n + 1 <= unlockCap(s)) { s.unlocked = ch.n + 1; res.unlockedNext = true; if (ch.boss) res.districtUnlocked = CHAPTERS[ch.n].ep; }
      if (ch.boss && s.bossClears[ep] && !s.episodes[EPISODE_KEY[ep]]) { s.episodes[EPISODE_KEY[ep]] = true; res.epComplete = true; if (EPISODE_ORDER.every(x => s.episodes[EPISODE_KEY[x]])) res.campaignComplete = true; }
      if (st.bossKill) s.stats.bossKills = (s.stats.bossKills || 0) + 1;
      s.stats.deliveries++; if (st.pkgPct >= 0.7) s.stats.pkg70++;
      const rid = run.pkg ? run.pkg.ruleId : ch.pkg; if (rid === 'FRAGILE_ORDER') s.stats.fragileDone++; if (rid === 'HEAVY_PACKAGE') s.stats.heavyDone++; if (stars === 3) s.stats.threeStarRuns++;
      // Phase 09 mastery: 2 chapter goals, evaluated once the chapter has 3 stars (this run's stars count); revived runs never earn mastery
      if (s.stars[i] >= 3 && !run.revived) ch.masteryGoals.forEach(g => {
        const id = goalId(ch, g);
        if (!s.mastery2[id] && goalOk(ch, g, st) && RewardLedger.mark('mast:' + id, CONFIG.masteryCoins)) { s.mastery2[id] = true; s.stats.mastery++; res.coins += CONFIG.masteryCoins; res.mastery.push(goalText(ch, g)); }
      });
      res.state = chapterState(s, ch);
      const epCh = CHAPTERS.filter(c => c.ep === ep), epStars = epCh.reduce((a, c) => a + s.stars[c.n - 1], 0);
      res.starRewardsReady = STAR_TIERS.filter(t => epStars >= t && !s.starClaims[ep + ':' + t]);
      if (!s.grandmaster[ep] && epCh.every(c => chapterState(s, c) === 3)) { s.grandmaster[ep] = true; res.grandmaster = ep; } // all 36 stars + 24 mastery (stars alone never)
    } else {
      s.stats.failures++;
      // Phase 12: small consolation with real progress; repeated fails on the same chapter decay to 0 (anti fail-farming)
      const pr = st.progress || 0, fk = 'campaign:' + ch.ep + ':' + ch.local, streak = s.econ.fails[fk] || 0, k = failDecay(streak);
      s.econ.fails[fk] = Math.min(9, streak + 1); res.failStreak = streak + 1;
      if (pr >= FAIL.minProgress && st.time >= FAIL.minTime && k > 0) { res.consolation = Math.round(Math.min(base * FAIL.pct * pr, base * FAIL.pct) * k); res.coins = res.consolation; res.xp = Math.round((xpBase(ch) / 3 + 7) * pr * 0.5 * FAIL.xpDecay[Math.min(streak, 3)]); }
    }
    s.stats.kills += st.kills; s.stats.eliteKills += st.eliteKills;
    if (res.coins > 0) RewardLedger.grant('run:' + (run.seq != null ? run.seq : run.id), res.coins);
    res.levelUps = addXp(s, res.xp); res.level = s.level;
    Meta.commitRun(run, res); // Phase 11 telemetry, event bonus, level rewards, milestones (res.milestones)
    QUESTS.forEach(q => { if (!qBefore.includes(q.id) && !s.quests.claimed[q.id] && questDone(s, q)) res.quests.push(q.text); });
    Save.write();
    return res;
  }
  // All wallet changes below are transactions: validated, applied, saved — or fully rolled back if the save fails.
  function claimQuest(id) {
    return Save.transact(s => { const q = QUESTS.find(x => x.id === id); if (!q || s.quests.claimed[id] || !questDone(s, q)) return false; if (!RewardLedger.grant('quest:' + id, q.reward)) return false; s.quests.claimed[id] = true; });
  }
  /** Phase 09: per-episode star reward (12 / 24 / 36 stars), claimable once. */
  function claimStarReward(ep, tier) {
    return Save.transact(s => { const c = CONFIG.starRewardCoins[tier], key = ep + ':' + tier; if (!c || !EPISODE_ORDER.includes(ep) || s.starClaims[key]) return false;
      const have = CHAPTERS.filter(x => x.ep === ep).reduce((a, x) => a + s.stars[x.n - 1], 0); if (have < tier) return false;
      if (!RewardLedger.grant('stars:' + key, c)) return false; s.starClaims[key] = true; });
  }
  function claimMilestone(id) {
    return Save.transact(s => { const m = Meta.milestone(id); if (!m || !s.milestones.unlocked[id] || s.milestones.claimed[id]) return false; if (!RewardLedger.grant('ms:' + id, m.reward)) return false; s.milestones.claimed[id] = true; });
  }
  /** Linear garage upgrade: affordability + max level checked, level and wallet change atomically. */
  function buyUpgrade(id) {
    return Save.transact(s => { if (!(id in s.garage)) return false; const l = s.garage[id]; if (l >= GARAGE_MAX) return false; const c = garageCost(id, l); if (s.coins < c) return false; s.coins -= c; s.garage[id] = l + 1; s.stats.upgrades++; Meta.onUpgrade(s); });
  }
  /** Original skin purchase (no level gate); buying also equips. Re-equipping an owned skin is free (equipSkin). */
  function buySkin(id) {
    return Save.transact(s => { const c = COSMETICS.find(x => x.id === id); if (!c || s.cosmetics.owned.includes(id) || s.coins < c.price) return false; s.coins -= c.price; s.cosmetics.owned.push(id); s.cosmetics.selected = id; Meta.evalMilestones(s); });
  }
  function equipSkin(id) { return Save.transact(s => { if (!s.cosmetics.owned.includes(id)) return false; s.cosmetics.selected = id; }); }
  function claimableCount() { const s = Save.data; return QUESTS.filter(q => !s.quests.claimed[q.id] && questDone(s, q)).length + Object.keys(s.milestones.unlocked).filter(id => !s.milestones.claimed[id]).length + Meta.claimable(s); }
  /** Phase 09: star rewards reached but not claimed yet, as [ep, tier]. */
  function starRewardsOpen() { const s = Save.data, out = []; for (const ep of EPISODE_ORDER) { const have = CHAPTERS.filter(x => x.ep === ep).reduce((a, x) => a + s.stars[x.n - 1], 0); for (const t of STAR_TIERS) if (have >= t && !s.starClaims[ep + ':' + t]) out.push([ep, t]); } return out; }
  function totalStars() { return Save.data.stars.reduce((a, b) => a + b, 0); }
  return { settle, claimQuest, claimMilestone, claimStarReward, buyUpgrade, buySkin, equipSkin, claimableCount, starRewardsOpen, totalStars, questDone };
})();
