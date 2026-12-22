import { CHAPTERS, lt, qs, ss } from "../data/chapters.js";
import { CONFIG, Ct, EPISODES, EP_SLUG, Qt, Si, Xt, ei, os, pt, wa, yt } from "../data/world.js";
import { Ga } from "./util.js";
import { SKINS } from "../data/cosmetics.js";
import { ma, ms } from "../data/progress.js";
import { SKILLS, nt } from "../data/skills.js";
import { Save } from "./save.js";
import { Be, Meta } from "./meta.js";
import { Ai } from "./fx.js";

export const Progression = (() => {
    const e = (M, t) => Meta.addXp(M, t);
    function a(M, t) {
      return (M.stats[t.stat] || 0) >= t.target;
    }
    function s(M) {
      const t = Save.data,
        l = M.ch,
        h = l.n - 1,
        b = M.stats;
      if (t.settled.includes(M.id) || (M.seq != null && !(M.seq > t.ledger.runSeq))) return M.settled;
      const T = {
        success: M.success,
        reason: M.reason,
        n: l.n,
        coins: 0,
        base: 0,
        xp: 0,
        stars: 0,
        grade: "F",
        first: !1,
        firstBonus: 0,
        perfBonus: 0,
        killBonus: 0,
        unlockedNext: !1,
        newBest: !1,
        mastery: [],
        levelUps: 0,
        epComplete: !1,
        milestones: [],
        quests: [],
        consolation: 0,
        level: t.level,
      };
      if ((t.settled.push(M.id), t.settled.length > 40 && t.settled.splice(0, t.settled.length - 40), Be.claimRun(M.seq), M.reason === "quit"))
        return (Meta.commitRun(M, T), Save.write(), T);
      M.mysteryRule && t.mysteries && delete t.mysteries[Ai("campaign", l.ep, l.local)];
      const O = nt.filter((Z) => a(t, Z)).map((Z) => Z.id),
        V = l.coins;
      if (((T.base = V), M.success)) {
        const Z = os(l, b),
          ee = yt(Z);
        ((T.stars = ee), (T.grade = ["F", "B", "A", "S"][ee]), (T.first = !t.completed[h]), delete t.econ.fails["campaign:" + l.ep + ":" + l.local]);
        const ce = ss(V, { first: T.first, stars: ee, pkgReward: M.pkg && M.pkg.reward, risky: !!b.risky });
        ((T.firstBonus = ce.first), (T.perfBonus = ce.perf), (T.riskBonus = ce.risk), (T.killBonus = Math.min(b.kills * 2, Math.round(V * 0.1))));
        const Q = M.mods || {};
        let ne = Q.coinGold || 0;
        (Q.lucky && Ga((M.seed ^ 1374496523) >>> 0).next() < 0.25 && ((ne += 0.2), (T.lucky = !0)),
          Q.bonusContract && b.time <= l.fast && (ne += Q.bonusContract),
          Q.eliteBounty && (ne += Math.min(0.2, 0.05 * (b.eliteKills || 0))),
          (T.skillBonus = Math.round(V * Math.min(0.85, ne))),
          (T.pkgBonus = ce.pkg));
        const le = l.ep,
          be = "boss:" + le;
        (l.boss &&
          b.bossKill &&
          !t.bossClears[le] &&
          !Be.has(be) &&
          ((T.bossFirst = CONFIG.bossFirstClearCoins[le] || 0), Be.mark(be, T.bossFirst), (t.bossClears[le] = !0), le === "COF" && (t.legacyFinalClear = !1)),
          (T.coins = ce.total + T.killBonus + T.skillBonus + (T.bossFirst || 0)),
          (T.xp = Si(l)),
          T.first && (T.xp = Math.round(T.xp * 1.5)),
          ee === 3 && (T.xp += 10),
          (t.completed[h] = !0),
          (T.prevStars = t.stars[h]),
          (T.prevState = pt(t, l)),
          (t.starMask[h] |= Z),
          (t.stars[h] = Math.max(t.stars[h], yt(t.starMask[h]))),
          (T.totalStars = t.stars[h]),
          (T.starMask = t.starMask[h]),
          (!t.bestTime[h] || b.time < t.bestTime[h]) && ((T.newBest = !!t.bestTime[h]), (t.bestTime[h] = Math.round(b.time * 10) / 10)),
          l.n < CHAPTERS.length &&
            t.unlocked < l.n + 1 &&
            l.n + 1 <= Qt(t) &&
            ((t.unlocked = l.n + 1), (T.unlockedNext = !0), l.boss && (T.districtUnlocked = CHAPTERS[l.n].ep)),
          l.boss &&
            t.bossClears[le] &&
            !t.episodes[EP_SLUG[le]] &&
            ((t.episodes[EP_SLUG[le]] = !0), (T.epComplete = !0), EPISODES.every((U) => t.episodes[EP_SLUG[U]]) && (T.campaignComplete = !0)),
          b.bossKill && (t.stats.bossKills = (t.stats.bossKills || 0) + 1),
          t.stats.deliveries++,
          b.pkgPct >= 0.7 && t.stats.pkg70++);
        const Ae = M.pkg ? M.pkg.ruleId : l.pkg;
        (Ae === "FRAGILE_ORDER" && t.stats.fragileDone++,
          Ae === "HEAVY_PACKAGE" && t.stats.heavyDone++,
          ee === 3 && t.stats.threeStarRuns++,
          t.stars[h] >= 3 &&
            !M.revived &&
            l.masteryGoals.forEach((U) => {
              const H = wa(l, U);
              !t.mastery2[H] &&
                ei(l, U, b) &&
                Be.mark("mast:" + H, CONFIG.masteryCoins) &&
                ((t.mastery2[H] = !0), t.stats.mastery++, (T.coins += CONFIG.masteryCoins), T.mastery.push(Ct(l, U)));
            }),
          (T.state = pt(t, l)));
        const Pe = CHAPTERS.filter((U) => U.ep === le),
          Te = Pe.reduce((U, H) => U + t.stars[H.n - 1], 0);
        ((T.starRewardsReady = Xt.filter((U) => Te >= U && !t.starClaims[le + ":" + U])),
          !t.grandmaster[le] && Pe.every((U) => pt(t, U) === 3) && ((t.grandmaster[le] = !0), (T.grandmaster = le)));
      } else {
        t.stats.failures++;
        const Z = b.progress || 0,
          ee = "campaign:" + l.ep + ":" + l.local,
          ce = t.econ.fails[ee] || 0,
          Q = qs(ce);
        ((t.econ.fails[ee] = Math.min(9, ce + 1)),
          (T.failStreak = ce + 1),
          Z >= lt.minProgress &&
            b.time >= lt.minTime &&
            Q > 0 &&
            ((T.consolation = Math.round(Math.min(V * lt.pct * Z, V * lt.pct) * Q)),
            (T.coins = T.consolation),
            (T.xp = Math.round((Si(l) / 3 + 7) * Z * 0.5 * lt.xpDecay[Math.min(ce, 3)]))));
      }
      return (
        (t.stats.kills += b.kills),
        (t.stats.eliteKills += b.eliteKills),
        T.coins > 0 && Be.grant("run:" + (M.seq != null ? M.seq : M.id), T.coins),
        (T.levelUps = e(t, T.xp)),
        (T.level = t.level),
        Meta.commitRun(M, T),
        nt.forEach((Z) => {
          !O.includes(Z.id) && !t.quests.claimed[Z.id] && a(t, Z) && T.quests.push(Z.text);
        }),
        Save.write(),
        T
      );
    }
    function i(M) {
      return Save.transact((t) => {
        const l = nt.find((h) => h.id === M);
        if (!l || t.quests.claimed[M] || !a(t, l) || !Be.grant("quest:" + M, l.reward)) return !1;
        t.quests.claimed[M] = !0;
      });
    }
    function o(M, t) {
      return Save.transact((l) => {
        const h = CONFIG.starRewardCoins[t],
          b = M + ":" + t;
        if (
          !h ||
          !EPISODES.includes(M) ||
          l.starClaims[b] ||
          CHAPTERS.filter((O) => O.ep === M).reduce((O, V) => O + l.stars[V.n - 1], 0) < t ||
          !Be.grant("stars:" + b, h)
        )
          return !1;
        l.starClaims[b] = !0;
      });
    }
    function d(M) {
      return Save.transact((t) => {
        const l = Meta.milestone(M);
        if (!l || !t.milestones.unlocked[M] || t.milestones.claimed[M] || !Be.grant("ms:" + M, l.reward)) return !1;
        t.milestones.claimed[M] = !0;
      });
    }
    function m(M) {
      return Save.transact((t) => {
        if (!(M in t.garage)) return !1;
        const l = t.garage[M];
        if (l >= ma) return !1;
        const h = ms(M, l);
        if (t.coins < h) return !1;
        ((t.coins -= h), (t.garage[M] = l + 1), t.stats.upgrades++, Meta.onUpgrade(t));
      });
    }
    function R(M) {
      return Save.transact((t) => {
        const l = SKINS.find((h) => h.id === M);
        if (!l || t.cosmetics.owned.includes(M) || t.coins < l.price) return !1;
        ((t.coins -= l.price), t.cosmetics.owned.push(M), (t.cosmetics.selected = M), Meta.evalMilestones(t));
      });
    }
    function v(M) {
      return Save.transact((t) => {
        if (!t.cosmetics.owned.includes(M)) return !1;
        t.cosmetics.selected = M;
      });
    }
    function f() {
      const M = Save.data;
      return (
        nt.filter((t) => !M.quests.claimed[t.id] && a(M, t)).length +
        Object.keys(M.milestones.unlocked).filter((t) => !M.milestones.claimed[t]).length +
        Meta.claimable(M)
      );
    }
    function S() {
      const M = Save.data,
        t = [];
      for (const l of EPISODES) {
        const h = CHAPTERS.filter((b) => b.ep === l).reduce((b, T) => b + M.stars[T.n - 1], 0);
        for (const b of Xt) h >= b && !M.starClaims[l + ":" + b] && t.push([l, b]);
      }
      return t;
    }
    function y() {
      return Save.data.stars.reduce((M, t) => M + t, 0);
    }
    return {
      settle: s,
      claimQuest: i,
      claimMilestone: d,
      claimStarReward: o,
      buyUpgrade: m,
      buySkin: R,
      equipSkin: v,
      claimableCount: f,
      starRewardsOpen: S,
      totalStars: y,
      questDone: a,
    };
  })();
export const Xi = (e, a) => {
    let s = 0;
    for (const i of e) i === a && s++;
    return s;
  };
export const Ii = (e, a) => Xi(e, a) >= SKILLS[a].max;
export function xs(e) {
  const a = e.pkg ? e.pkg.id : "STANDARD_ORDER";
  return { checkpoint: !!e.ch.cp, boss: !!e.ch.boss, thermal: a === "HOT_ORDER" || a === "FROZEN_ORDER", fizzy: a === "FIZZY_ORDER" };
}
