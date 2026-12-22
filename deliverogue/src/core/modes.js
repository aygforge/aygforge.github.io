import { CHAPTERS, ss } from "../data/chapters.js";
import { CONFIG, Ct, EPISODES, Ja, Mi, Qt, Si, ar, cs, ds, ei, er, fs, os, pt, tr, wa, yt } from "../data/world.js";
import { Lt, Ri, ia } from "../data/orders.js";
import { Ga, ct } from "./util.js";
import { Pa, Save } from "./save.js";
import { Be, Meta } from "./meta.js";

let wi = null;
export const br = {
    bind(e) {
      wi = e;
    },
    settle(e) {
      return wi ? wi(e) : null;
    },
  };
const ta = () => CONFIG.modes;
export const Modes = (() => {
    const e = () => Save.data,
      a = (x) => x <= 0 || !!e().bossClears[EPISODES[x - 1]],
      s = () => EPISODES.filter((x) => e().bossClears[x]);
    function i(x) {
      const J = cs.find(($) => $.id === x);
      return !!J && a(J.unlockEp);
    }
    const o = (x) => !!ta().bossRush.tiers[x] && a(ta().bossRush.tiers[x].ep);
    function d(x) {
      const J = e();
      return J.settled.includes(x.id) || (x.seq != null && !(x.seq > J.ledger.runSeq))
        ? !1
        : (J.settled.push(x.id), J.settled.length > 40 && J.settled.splice(0, J.settled.length - 40), Be.claimRun(x.seq), !0);
    }
    function m(x, J) {
      const $ = x.stats,
        E = x.ch,
        _ = x.mm,
        P = Math.min($.kills * 2 * _.killMul, Math.round(E.coins * 0.1 * _.killMul));
      let B = _.reward - 1;
      const Y = [];
      return (
        _.fastBonus && $.time <= E.fast && ((B += _.fastBonus), Y.push("fast")),
        _.cleanBonus && $.playerDmg === 0 && ((B += _.cleanBonus), Y.push("clean")),
        { coins: Math.max(0, Math.round((J + P) * (1 + B))), kill: Math.round(P), goals: Y }
      );
    }
    function R(x) {
      const J = e(),
        $ = x.stats;
      ((J.stats.kills += $.kills), (J.stats.eliteKills += $.eliteKills), $.bossKill && (J.stats.bossKills = (J.stats.bossKills || 0) + 1));
    }
    const v = (x) => ({
      skills: x.skills.slice(),
      evos: x.evos.slice(),
      level: x.level,
      xp: x.xp,
      pending: x.pendingPicks || 0,
      hpFrac: Math.max(0.05, Math.min(1, x.stats.hp / Math.max(1, x.stats.maxHp))),
    });
    function f(x) {
      const J = e().nm;
      return i("nightmare") && x >= 1 && x <= Math.min(J.unlocked, Qt(J));
    }
    function S(x) {
      const J = e(),
        $ = J.nm,
        E = x.ch,
        _ = E.n - 1,
        P = x.stats,
        B = ta().nightmare.reward,
        Y = { mode: "nightmare", success: x.success, reason: x.reason, n: E.n, coins: 0, xp: 0, stars: 0, grade: "F", mastery: [], first: !1 };
      if (!d(x)) return x.settled;
      if (x.reason === "quit") return (Save.write(), Y);
      if (x.success) {
        const te = os(E, P),
          r = yt(te);
        ((Y.stars = r), (Y.grade = ["F", "B", "A", "S"][r]), (Y.first = !$.completed[_]));
        const D = ss(E.coins, { first: Y.first, stars: r, pkgReward: x.pkg && x.pkg.reward, risky: !!P.risky }).total,
          w = m(x, D);
        ((Y.coins = w.coins), (Y.killBonus = w.kill), (Y.base = E.coins * B));
        const N = E.ep;
        (E.boss &&
          P.bossKill &&
          !$.bossClears[N] &&
          Be.mark("nmboss:" + N, 0) &&
          ((Y.bossFirst = (CONFIG.bossFirstClearCoins[N] || 0) * B), ($.bossClears[N] = !0), (Y.coins += Y.bossFirst)),
          ($.completed[_] = !0),
          (Y.prevState = y(E)),
          ($.starMask[_] |= te),
          ($.stars[_] = Math.max($.stars[_], yt($.starMask[_]))),
          (Y.totalStars = $.stars[_]),
          (!$.bestTime[_] || P.time < $.bestTime[_]) && ((Y.newBest = !!$.bestTime[_]), ($.bestTime[_] = Math.round(P.time * 10) / 10)),
          E.n < CHAPTERS.length && $.unlocked < E.n + 1 && E.n + 1 <= Qt($) && (($.unlocked = E.n + 1), (Y.unlockedNext = !0)),
          $.stars[_] >= 3 &&
            !x.revived &&
            E.masteryGoals.forEach((A) => {
              const q = wa(E, A);
              !$.mastery2[q] &&
                ei(E, A, P) &&
                Be.mark("nmmast:" + q, CONFIG.masteryCoins * B) &&
                (($.mastery2[q] = !0), (Y.coins += CONFIG.masteryCoins * B), Y.mastery.push(Ct(E, A)));
            }),
          (Y.state = y(E)),
          (Y.xp = Math.round(Si(E) * (Y.first ? 1.5 : 1))));
      }
      return (R(x), Y.coins > 0 && Be.grant("nm:" + x.seq, Y.coins), (Y.levelUps = M(Y.xp)), Save.write(), Y);
    }
    function y(x) {
      const J = e().nm;
      return pt({ completed: J.completed, stars: J.stars, mastery2: J.mastery2 }, x);
    }
    function M(x) {
      return Meta.addXp(e(), x);
    }
    const t = (x) => i("timeAttack") && a(x.epIdx - 1) && e().unlocked >= x.n;
    function l(x, J) {
      for (let $ = 0; $ < 4; $++) if (J <= x.t[$]) return $;
      return -1;
    }
    function h(x) {
      const J = e(),
        $ = J.modes.ta,
        E = Ri[x.ctx.trial],
        _ = x.stats,
        P = { mode: "timeAttack", success: x.success, reason: x.reason, n: x.ch.n, trial: E.id, coins: 0, grade: -1, grades: [] };
      if (!d(x)) return x.settled;
      if (x.success) {
        const B = Math.round(_.time * 10) / 10,
          Y = l(E, B);
        if (
          ((P.time = B),
          (P.grade = Y),
          (!$.best[E.id] || B < $.best[E.id]) && ((P.newBest = !!$.best[E.id]), (P.prevBest = $.best[E.id] || 0), ($.best[E.id] = B)),
          Y >= 0)
        )
          for (let te = 3; te >= Y; te--) {
            const r = `ta:${E.id}:${te}`;
            Be.grant(r, ta().timeAttack.coins[te]) && ((P.coins += ta().timeAttack.coins[te]), P.grades.push(te));
          }
        Y >= 0 && ($.grades[E.id] == null || Y < $.grades[E.id]) && ($.grades[E.id] = Y);
      }
      return (R(x), Save.write(), P);
    }
    const b = () => Lt.reduce((x, J) => x + [0, 1, 2, 3].filter(($) => Be.has(`ta:${J.id}:${$}`)).length, 0);
    function T() {
      const x = e().modes.daily,
        J = Pa.dateStr();
      return J > x.lastSeen ? J : x.lastSeen;
    }
    function O() {
      const x = e(),
        J = x.modes.daily,
        $ = T();
      if ((J.lastSeen !== $ && ((J.lastSeen = $), Save.write()), !J.day || J.day.date !== $)) {
        const E = ct(`daily#${$}#${CONFIG.version}#${ta().daily.cohort}`) >>> 0,
          _ = Ga(E),
          P = CHAPTERS.filter((D) => !D.boss && D.n <= x.unlocked),
          B = P[Math.floor(_.next() * P.length)].n,
          Y = [],
          te = Math.floor(_.next() * (ta().daily.maxMods + 1)),
          r = _.shuffle(ds.map((D) => D.id));
        for (const D of r) {
          if (Y.length >= te) break;
          Y.every((w) => er(w, D)) && Y.push(D);
        }
        ((J.day = { date: $, n: B, mods: Y, seed: E }), Save.write());
      }
      return Object.assign({ claimed: Be.has("daily:" + $), best: J.best[$] || 0 }, J.day);
    }
    function V(x) {
      const J = e(),
        $ = J.modes.daily,
        E = x.ctx.date,
        _ = { mode: "daily", success: x.success, reason: x.reason, n: x.ch.n, date: E, coins: 0, mods: x.ctx.mods };
      if (!d(x)) return x.settled;
      if (($.played++, x.success)) {
        const P = m(x, ta().daily.coins),
          B = Math.round(1e3 + P.coins + Math.max(0, x.timer - x.stats.time) * 10);
        ((_.score = B),
          (_.goals = P.goals),
          B > ($.best[E] || 0) && ((_.newBest = !0), ($.best[E] = B)),
          Be.grant("daily:" + E, P.coins) && ((_.coins = P.coins), (_.special = !0), $.tokens++));
        const Y = Object.keys($.best).sort();
        for (; Y.length > 14; ) delete $.best[Y.shift()];
      }
      return (R(x), Save.write(), _);
    }
    function Z(x, J) {
      const $ = e();
      if (J % ta().endless.bossEvery === 0) {
        const P = s(),
          B = P[(J / ta().endless.bossEvery - 1) % P.length];
        return Ja(B) + 11;
      }
      const E = CHAPTERS.filter((P) => !P.boss && P.n <= $.unlocked),
        _ = Ga((x.seed ^ Math.imul(J, 2654435761)) >>> 0);
      return E[Math.floor(_.next() * E.length)].n;
    }
    function ee() {
      const x = e(),
        J = x.modes.endless;
      if (!i("endless")) return null;
      const $ = ct("endless#" + x.runCounter + "#" + J.runs) >>> 0;
      return (
        (J.chain = {
          id: "E" + (J.runs + 1) + "_" + $.toString(36),
          seed: $,
          idx: 0,
          score: 0,
          bosses: 0,
          kills: 0,
          coins: 0,
          pending: !1,
          extraPick: 0,
          carry: null,
        }),
        J.runs++,
        Save.write(),
        J.chain
      );
    }
    function ce(x) {
      const J = e(),
        $ = J.modes.endless,
        E = $.chain,
        _ = x.ctx.k,
        P = x.stats,
        B = { mode: "endless", success: x.success, reason: x.reason, n: x.ch.n, k: _, coins: 0 };
      if (!d(x)) return x.settled;
      if (!E || E.id !== x.ctx.chain || E.idx !== _ - 1) return (Save.write(), B);
      if (((E.kills += P.kills), x.success)) {
        const Y = ta().endless.score,
          te = !!P.bossKill,
          r = Y.delivery * _ + Y.kill * P.kills + (te ? Y.boss : 0) + Math.round(Y.timeLeft * Math.max(0, x.timer - P.time));
        ((E.idx = _), (E.score += r), te && E.bosses++, (E.pending = !0), (E.carry = v(x)));
        const D = Math.round(ta().endless.deliveryCoins * (1 + ta().endless.deliveryCoinsGrowth * (_ - 1)) * (te ? 3 : 1));
        (Be.grant(`end:${E.id}:${_}`, D) && ((B.coins = D), (E.coins += D)),
          Object.assign(B, { score: E.score, pts: r, deliveries: E.idx, bosses: E.bosses, chainAlive: !0 }));
      } else Object.assign(B, Q());
      return (R(x), Save.write(), B);
    }
    function Q() {
      const x = e().modes.endless,
        J = x.chain;
      if (!J) return {};
      const $ = { deliveries: J.idx, score: J.score, bosses: J.bosses, chainAlive: !1, record: !1 };
      return (
        (J.idx > x.best.deliveries || (J.idx === x.best.deliveries && J.score > x.best.score)) && ($.record = !0),
        $.record && (x.best.build = J.carry ? J.carry.skills.concat(J.carry.evos) : []),
        (x.best.deliveries = Math.max(x.best.deliveries, J.idx)),
        (x.best.score = Math.max(x.best.score, J.score)),
        (x.best.bosses = Math.max(x.best.bosses, J.bosses)),
        (x.chain = null),
        $
      );
    }
    function ne(x) {
      return Save.transact((J) => {
        const $ = J.modes.endless.chain;
        if (!$ || !$.pending) return !1;
        if (x === "heal") $.carry.hpFrac = Math.min(1, $.carry.hpFrac + ta().endless.heal);
        else if (x === "skill") $.extraPick = 1;
        else if (x === "coins") {
          if (!Be.grant(`endc:${$.id}:${$.idx}`, ta().endless.coins)) return !1;
          $.coins += ta().endless.coins;
        } else return !1;
        (($.pending = !1), ($.lastChoice = x));
      });
    }
    function le(x) {
      const J = e(),
        $ = J.modes.rush,
        E = ta().bossRush.tiers[x];
      if (!o(x)) return null;
      const _ = s().slice(0, E.n);
      if (_.length < E.n) return null;
      const P = "R" + x + "_" + J.ledger.runSeq.toString(36) + "_" + (ct(x + "#" + J.runCounter + "#" + J.ledger.runSeq) >>> 0).toString(36);
      return (($.chain = { id: P, tier: x, list: _, idx: 0, time: 0, pending: !1, extraPick: 0, carry: null }), Save.write(), $.chain);
    }
    function be(x) {
      const J = e(),
        $ = J.modes.rush,
        E = $.chain,
        _ = x.ctx.i,
        P = x.stats,
        B = { mode: "bossRush", success: x.success, reason: x.reason, n: x.ch.n, i: _, coins: 0 };
      if (!d(x)) return x.settled;
      if (!E || E.id !== x.ctx.chain || E.idx !== _) return (Save.write(), B);
      if (((B.tier = E.tier), (B.of = E.list.length), x.success)) {
        if (
          ((E.idx = _ + 1),
          (E.time = Math.round((E.time + P.time + (x.boss ? x.boss.t : 0)) * 10) / 10),
          (E.carry = v(x)),
          Be.grant(`rushs:${E.id}:${_}`, ta().bossRush.stepCoins) && (B.coins += ta().bossRush.stepCoins),
          E.idx >= E.list.length)
        ) {
          ((B.cleared = !0), (B.time = E.time));
          const Y = $.best[E.tier];
          ((!Y || E.time < Y) && ((B.newBest = !!Y), ($.best[E.tier] = E.time)),
            !$.clears[E.tier] &&
              Be.grant("rush:" + E.tier, ta().bossRush.tiers[E.tier].coins) &&
              ((B.tierReward = ta().bossRush.tiers[E.tier].coins), (B.coins += B.tierReward)),
            ($.clears[E.tier] = !0),
            ($.chain = null));
        } else E.pending = !0;
        B.chainAlive = !!$.chain;
      } else ((B.chainAlive = !1), (B.reached = E.idx), ($.chain = null));
      return (R(x), Save.write(), B);
    }
    function Ae(x) {
      return Save.transact((J) => {
        const $ = J.modes.rush.chain;
        if (!$ || !$.pending) return !1;
        if (x === "heal") $.carry.hpFrac = Math.min(1, $.carry.hpFrac + ta().bossRush.heal);
        else if (x === "skill") $.extraPick = 1;
        else return !1;
        (($.pending = !1), ($.lastChoice = x));
      });
    }
    function Pe(x) {
      const J = e();
      switch (x.mode) {
        case "nightmare": {
          const $ = x.chapter | 0;
          return f($) ? { n: $, opts: { mode: "nightmare", nm: !0, mm: tr(), ctx: { n: $ } } } : null;
        }
        case "timeAttack": {
          const $ = Ri[x.trial];
          return !$ || !t($)
            ? null
            : { n: $.n, opts: { mode: "timeAttack", seed: $.seed, noGarage: !0, picks: 0, noLevelPicks: !0, skills: [$.skill], ctx: { trial: $.id } } };
        }
        case "daily": {
          if (!i("daily")) return null;
          const $ = O();
          return { n: $.n, opts: { mode: "daily", seed: $.seed, mm: ar($.mods), ctx: { date: $.date, mods: $.mods.slice() } } };
        }
        case "endless": {
          if (!i("endless")) return null;
          let E = J.modes.endless.chain;
          if (((!E || x.fresh) && (E = ee()), !E || E.pending)) return null;
          const _ = E.idx + 1,
            P = Z(E, _),
            B = fs(_),
            Y = E.carry ? E.extraPick + (E.carry.pending || 0) : CHAPTERS[P - 1].picks;
          return {
            n: P,
            opts: {
              mode: "endless",
              seed: (E.seed ^ Math.imul(_, 2246822507)) >>> 0,
              mm: Mi({ ehp: B.hp, edmg: B.dmg }),
              carry: E.carry,
              picks: Y,
              ctx: { chain: E.id, k: _, curve: B },
            },
          };
        }
        case "bossRush": {
          let E = J.modes.rush.chain;
          if ((x.tier && (!E || E.tier !== x.tier || x.fresh) && (E = le(x.tier)), !E || E.pending)) return null;
          const _ = E.list[E.idx],
            P = Ja(_) + 11,
            B = E.carry ? E.extraPick + (E.carry.pending || 0) : CHAPTERS[P - 1].picks;
          return { n: P, opts: { mode: "bossRush", startAt: "arena", carry: E.carry, picks: B, ctx: { chain: E.id, i: E.idx, tier: E.tier } } };
        }
      }
      return null;
    }
    function Te(x) {
      const J = e(),
        $ = x.mode === "endless" ? J.modes.endless.chain : x.mode === "bossRush" ? J.modes.rush.chain : null;
      $ && ($.extraPick || ($.carry && $.carry.pending)) && (($.extraPick = 0), $.carry && ($.carry.pending = 0), Save.write());
    }
    function U(x) {
      if (!(!x || x.mode === "campaign")) {
        if (x.mode === "endless") {
          const J = e().modes.endless;
          J.chain && J.chain.id === x.ctx.chain && (Q(), Save.write());
        }
        if (x.mode === "bossRush") {
          const J = e().modes.rush;
          J.chain && J.chain.id === x.ctx.chain && ((J.chain = null), Save.write());
        }
      }
    }
    function H(x) {
      const J = L(x);
      return (J && J !== x.settled && (Meta.commitRun(x, J), Save.write()), J);
    }
    function L(x) {
      switch (x.mode) {
        case "nightmare":
          return S(x);
        case "timeAttack":
          return h(x);
        case "daily":
          return V(x);
        case "endless":
          return ce(x);
        case "bossRush":
          return be(x);
      }
      return null;
    }
    br.bind(H);
    function F() {
      const x = e(),
        J = x.nm,
        $ = CHAPTERS.reduce((E, _) => E + _.masteryGoals.length, 0);
      return {
        stars: x.stars.reduce((E, _) => E + _, 0) + J.stars.reduce((E, _) => E + _, 0),
        starsMax: CHAPTERS.length * 3 * 2,
        mastery: Object.keys(x.mastery2).length + Object.keys(J.mastery2).length,
        masteryMax: $ * 2,
        nmStars: J.stars.reduce((E, _) => E + _, 0),
        nmMastery: Object.keys(J.mastery2).length,
      };
    }
    return {
      unlocked: i,
      rushUnlocked: o,
      epDone: a,
      beatenBosses: s,
      spec: Pe,
      settle: H,
      started: Te,
      quit: U,
      nmOpen: f,
      nmState: y,
      trialOpen: t,
      gradeOf: l,
      dailyInfo: O,
      dayKey: T,
      endlessNew: ee,
      endlessChoice: ne,
      endlessEnd: Q,
      endlessChapter: Z,
      rushNew: le,
      rushChoice: Ae,
      totals: F,
      taRewardsClaimed: b,
      setClock: Pa.setClock,
    };
  })();
export const Rr = typeof window < "u" && window.DeliveRogueNative ? window.DeliveRogueNative : null;
export const al = { status: "unavailable" };
export const tl = () => ia.debug || globalThis.__DR_TEST__ === !0;
