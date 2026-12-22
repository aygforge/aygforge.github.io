import { ot } from "../data/chapters.js";
import { CONFIG, EPISODES, Ja } from "../data/world.js";
import { _i } from "../data/orders.js";
import { Ga, ct } from "./util.js";
import { zt } from "../data/cosmetics.js";
import { ht } from "../data/enemies.js";
import { Ba, Di, EQUIP_IDS, MILESTONES, Ni, Nt, Ot, St, Ti, Wa, _t, bt, cr, dr, fr, hr, hs, nr, pi, qt, rankIndex, ur } from "../data/progress.js";
import { EVOLUTIONS, EVO_LIST, SKILLS, SKILL_LIST, Zt } from "../data/skills.js";
import { Pa, Save, Wi } from "./save.js";
import { Bus } from "./state.js";

export const Be = {
    has: (e) => Save.data.ledger.grants[e] != null,
    grant(e, a) {
      const s = Save.data,
        i = s.ledger;
      return i.grants[e] != null
        ? !1
        : ((a = Math.max(0, Math.floor(a))),
          (i.grants[e] = a),
          (s.coins += a),
          i.log.push({ k: e, a, t: Date.now() }),
          i.log.length > 60 && i.log.splice(0, i.log.length - 60),
          !0);
    },
    mark(e, a) {
      const s = Save.data.ledger;
      return s.grants[e] != null ? !1 : ((s.grants[e] = Math.floor(a)), !0);
    },
    claimRun(e) {
      const a = Save.data.ledger;
      return e == null ? !0 : e > a.runSeq ? ((a.runSeq = e), !0) : !1;
    },
  };
const Rt = { daily: Ot, weekly: Di };
const Ht = { daily: [cr, "dqs"], weekly: [dr, "wqs"] };
const el = { daily: 3, weekly: 5 };
const Ps = { daily: "dq", weekly: "wq" };
const Li = { daily: fr, weekly: ur };
const et = (e, a) => (e.tele && e.tele[a]) || 0;
const Da = (e) => (e.meta || (e.meta = Ni()), e.meta);
export const Meta = (() => {
    function e(U, H) {
      let L = 0;
      if (!(H > 0)) return 0;
      for (U.xp += H; U.level < _t && U.xp >= Zt(U.level); ) ((U.xp -= Zt(U.level)), U.level++, L++);
      return (U.level >= _t && ((U.level = _t), (U.xp = 0)), L);
    }
    function a(U) {
      let H = 0;
      for (let L = 2; L <= U.level; L++) {
        const F = nr(L);
        Be.grant("lvl:" + L, F) && (H += F);
      }
      return H;
    }
    function s(U = Save.data) {
      const H = rankIndex(U.level),
        L = Nt.indexOf(H),
        F = Nt[L + 1];
      return {
        level: U.level,
        max: _t,
        xp: U.xp,
        need: U.level >= _t ? 0 : Zt(U.level),
        rank: H.id,
        rankIdx: L,
        nextRank: F ? F.id : null,
        nextAt: F ? F.from : null,
      };
    }
    const i = (U, H, L) => et(U, L.m) - (H.base[L.m] || 0) >= L.n;
    function o(U, H, L) {
      const F = Da(U),
        x = F[H];
      if (x.key === L || (x.key && L < x.key)) return !1;
      if (x.key) {
        const _ = Rt[H];
        for (const B of x.ids) {
          const Y = _.find((r) => r.id === B);
          if (!Y) continue;
          i(U, x, Y) && !x.claimed[B] && d(F, Ps[H] + ":" + x.key + ":" + B, Y.r, Li[H], H + ":" + B);
        }
        x.ids.length > 0 &&
          x.ids.every((B) => {
            const Y = _.find((te) => te.id === B);
            return Y && i(U, x, Y);
          }) &&
          !x.set &&
          d(F, Ht[H][1] + ":" + x.key, Ht[H][0], 0, H + ":set");
      }
      const J = Rt[H].filter((_) => _.avail(U)),
        E = Ga(ct(H + ":" + L))
          .shuffle(J.map((_) => _.id))
          .slice(0, el[H]);
      ((x.key = L), (x.ids = E), (x.claimed = {}), (x.set = !1), (x.base = {}));
      for (const _ of E) {
        const P = Rt[H].find((B) => B.id === _);
        x.base[P.m] = et(U, P.m);
      }
      return !0;
    }
    function d(U, H, L, F, x) {
      Be.has(H) || U.pending.some((J) => J.k === H) || (U.pending.push({ k: H, r: L, xp: F, t: x }), U.pending.length > 40 && U.pending.shift());
    }
    function m(U, H) {
      for (let L = 0; L < Ba.length; L++) {
        const F = Ba[(H + L) % Ba.length];
        if (F.open(U)) return F;
      }
      return Ba[0];
    }
    function R(U, H) {
      const L = Da(U),
        F = L.event;
      if (F.key === H || (F.key && H < F.key)) return !1;
      if (F.key) {
        const J = Ba.find(($) => $.id === F.id);
        if (J) for (let $ = F.claimed; $ < 3; $++) et(U, J.m) - F.base >= J.t[$] && d(L, "ev:" + F.key + ":" + J.id + ":" + $, pi[$], 0, "event:" + J.id);
      }
      const x = m(U, Pa.weekNo());
      return ((L.event = { key: H, id: x.id, base: et(U, x.m), claimed: 0 }), !0);
    }
    function v(U = Save.data) {
      Da(U);
      const H = o(U, "daily", Pa.dateStr()),
        L = o(U, "weekly", Pa.weekStr()),
        F = R(U, Pa.weekStr());
      return H || L || F;
    }
    function f() {
      const U = Save.data,
        H = v(U),
        L = Q(U),
        F = ee(U).length;
      (H || L || F) && Save.write();
    }
    function S(U, H = Save.data) {
      const L = Da(H)[U];
      return L.ids.map((F) => {
        const x = Rt[U].find(($) => $.id === F),
          J = Math.max(0, Math.min(x.n, et(H, x.m) - (L.base[x.m] || 0)));
        return { id: F, m: x.m, n: x.n, r: x.r, xp: Li[U], v: J, done: J >= x.n, claimed: !!L.claimed[F] };
      });
    }
    function y(U, H = Save.data) {
      const L = Da(H)[U],
        F = S(U, H);
      return {
        bonus: Ht[U][0],
        ready: F.length > 0 && F.every((x) => x.claimed) && !L.set,
        claimed: L.set,
        n: F.filter((x) => x.claimed).length,
        of: F.length,
      };
    }
    function M(U, H) {
      return Save.transact((L) => {
        v(L);
        const F = L.meta[U],
          x = Rt[U] && Rt[U].find((J) => J.id === H);
        if (!x || !F.ids.includes(H) || F.claimed[H] || !i(L, F, x) || !Be.grant(Ps[U] + ":" + F.key + ":" + H, x.r)) return !1;
        ((F.claimed[H] = !0), e(L, Li[U]), a(L), ee(L), Bus.emitTyped(Wi.REWARD_CLAIMED, null, { kind: U, id: H, coins: x.r }));
      });
    }
    function t(U) {
      return Save.transact((H) => {
        v(H);
        const L = H.meta[U];
        if (!L.ids.length || L.set || !L.ids.every((F) => L.claimed[F]) || !Be.grant(Ht[U][1] + ":" + L.key, Ht[U][0])) return !1;
        L.set = !0;
      });
    }
    function l(U = Save.data) {
      return Math.max(0, ot.dailyRefresh.perDay - ((U.econ && U.econ.refresh[Da(U).daily.key]) || 0));
    }
    function h(U) {
      return Save.transact((H) => {
        v(H);
        const L = H.meta.daily,
          F = Ot.find((E) => E.id === U),
          x = ot.dailyRefresh.cost;
        if (!F || !L.ids.includes(U) || L.claimed[U] || i(H, L, F) || l(H) <= 0 || H.coins < x) return !1;
        const J = Ot.filter((E) => E.avail(H) && !L.ids.includes(E.id));
        if (!J.length) return !1;
        const $ = J[ct(L.key + ":" + U + ":r") % J.length];
        return (
          (L.ids[L.ids.indexOf(U)] = $.id),
          L.base[$.m] == null && (L.base[$.m] = et(H, $.m)),
          (H.coins -= x),
          (H.econ.refresh = { [L.key]: (H.econ.refresh[L.key] || 0) + 1 }),
          H.ledger.log.push({ k: "sink:refresh", a: -x, t: Date.now() }),
          $.id
        );
      });
    }
    function b(U) {
      return Save.transact((H) => {
        const L = H.meta,
          F = L.pending.findIndex((J) => J.k === U);
        if (F < 0) return !1;
        const x = L.pending[F];
        (L.pending.splice(F, 1), Be.grant(x.k, x.r) && (e(H, x.xp), a(H)));
      });
    }
    function T(U = Save.data) {
      const H = Da(U).event,
        L = Ba.find((x) => x.id === H.id);
      if (!L) return null;
      const F = Math.max(0, et(U, L.m) - H.base);
      return {
        id: L.id,
        bonus: L.bonus,
        m: L.m,
        t: L.t,
        r: pi,
        v: F,
        claimed: H.claimed,
        ready: H.claimed < 3 && F >= L.t[H.claimed],
        key: H.key,
        ends: H.key,
      };
    }
    function O() {
      return Save.transact((U) => {
        v(U);
        const H = U.meta.event,
          L = Ba.find((F) => F.id === H.id);
        if (!L || H.claimed >= 3 || et(U, L.m) - H.base < L.t[H.claimed] || !Be.grant("ev:" + H.key + ":" + L.id + ":" + H.claimed, pi[H.claimed])) return !1;
        H.claimed++;
      });
    }
    function V(U = Save.data) {
      return Ti.map((H) => {
        const L = Da(U).contracts[H.id] || 0,
          F = H.v(U);
        return { id: H.id, tier: L, v: F, t: H.t, r: H.r, next: L < 5 ? H.t[L] : null, ready: L < 5 && F >= H.t[L] };
      });
    }
    function Z(U) {
      return Save.transact((H) => {
        const L = Ti.find((x) => x.id === U);
        if (!L) return !1;
        const F = H.meta.contracts[U] || 0;
        if (F >= 5 || L.v(H) < L.t[F] || !Be.grant("contract:" + U + ":" + F, L.r[F])) return !1;
        ((H.meta.contracts[U] = F + 1), ee(H));
      });
    }
    function ee(U = Save.data) {
      const H = [];
      for (const L of MILESTONES) !U.milestones.unlocked[L.id] && L.check(U) && ((U.milestones.unlocked[L.id] = !0), H.push(L.name));
      return H;
    }
    function ce(U = Save.data) {
      const H = Da(U).codex,
        L = {
          district: EPISODES.filter(($) => U.unlocked >= Ja($)),
          monster: ht.filter(($) => U.book[$] && U.book[$].seen),
          upgrade: EQUIP_IDS.filter(($) => U.garage[$] >= 1),
          skill: SKILL_LIST.map(($) => $.id).filter(($) => H.skill[$]),
          evo: EVO_LIST.map(($) => $.id).filter(($) => H.evo[$]),
          package: _i.filter(($) => H.pkg[$]),
          skin: zt.filter(($) => U.cosmetics.owned.includes($)),
        },
        F = {};
      let x = 0,
        J = 0;
      for (const $ in qt) ((F[$] = [L[$].length, qt[$]]), (x += L[$].length), (J += qt[$]));
      return { parts: L, counts: F, have: x, total: J };
    }
    function Q(U) {
      if (U.meta.bookFull) return !1;
      const H = ce(U);
      return H.have >= H.total ? ((U.meta.bookFull = !0), !0) : !1;
    }
    function ne(U = Save.data) {
      return hr.map((H) => ({ id: H.id, cat: H.cat, ep: H.ep || null, ok: !!H.ok(U), badge: H.badge ? !!H.badge(U) : !1 }));
    }
    const le = (U, H, L = 1) => {
      L > 0 && (U.tele[H] = (U.tele[H] || 0) + L);
    };
    function be(U, H) {
      const L = Save.data;
      if (!U || !H) return H;
      const F = Da(L);
      if (U.seq != null ? !(U.seq > F.seq) : F.ids.includes(U.id)) return H;
      (U.seq != null && (F.seq = U.seq), F.ids.push(U.id), F.ids.length > 40 && F.ids.splice(0, F.ids.length - 40), L.tele || (L.tele = {}), v(L));
      for (const B of U.skills || []) SKILLS[B] && (F.codex.skill[B] = 1);
      for (const B of U.evos || []) EVOLUTIONS[B] && (F.codex.evo[B] = 1);
      const x = U.stats || {},
        J = U.ch,
        $ = !!U.success,
        E = U.mode || "campaign";
      if (U.reason !== "quit") {
        if (
          (le(L, "run"),
          $ || le(L, "fail"),
          le(L, "kill", x.kills | 0),
          le(L, "elite", x.eliteKills | 0),
          le(L, "drops", x.drops | 0),
          le(L, "skillPick", U.pickN | 0),
          (x.kills | 0) > F.runMax.kills && (F.runMax.kills = x.kills | 0),
          $)
        ) {
          const D = (U.pkg && (U.pkg.shownAs || U.pkg.id)) || J.pkg;
          (le(L, "del"), le(L, "del:mode:" + E), J.ep && le(L, "del:ep:" + J.ep), D && (le(L, "del:pkg:" + D), _i.includes(D) && (F.codex.pkg[D] = 1)));
          const w = x.pkgPct != null ? x.pkgPct : 1;
          if (
            (w >= 0.7 && le(L, "pkg70"),
            w >= 0.9 && le(L, "pkg90"),
            w >= 0.999 && le(L, "pkg100"),
            J.fast && x.time <= J.fast && le(L, "fast"),
            (J.type === "HAZARD_CORRIDOR" || J.steam) && le(L, "hazardClear"),
            !(x.playerDmg > 0) && !U.revived && le(L, "nodmg"),
            (x.dropsTotal | 0) > 1 && le(L, "multi"),
            x.risky && le(L, "risky"),
            x.bossKill)
          ) {
            le(L, "boss");
            const N = U.boss && U.boss.e && U.boss.e.id;
            if (N && x.bossTime > 0) {
              const A = Math.round(x.bossTime * 10) / 10;
              (!F.codex.bossBest[N] || A < F.codex.bossBest[N]) && (F.codex.bossBest[N] = A);
            }
          }
          (le(L, "evoGot", (U.evos || []).length),
            hs(U) && le(L, "elemRun"),
            U.timer && U.timer - x.time <= 3 && U.timer - x.time >= 0 && !U.revived && le(L, "clutch"),
            x.maxHp && x.hp / x.maxHp < 0.1 && !U.revived && le(L, "lastHp"),
            x.bossKill && Wa(L) === 0 && le(L, "nakedBoss"),
            !(x.kills > 0) && J.local >= 4 && le(L, "pacifist4"),
            E === "daily" && H.special && le(L, "dailyClear"),
            E === "bossRush" && le(L, "rushStep"));
        }
        const B = St(L),
          Y = bt(L);
        (B > F.hw.stars && le(L, "star", B - F.hw.stars),
          (F.hw.stars = Math.max(F.hw.stars, B)),
          Y > F.hw.mastery && le(L, "mastery", Y - F.hw.mastery),
          (F.hw.mastery = Math.max(F.hw.mastery, Y)));
        const te = Ba.find((D) => D.id === F.event.id);
        if ($ && te && te.match(U) && H.coins > 0) {
          const D = Math.round(H.coins * te.bonus),
            w = "evb:" + (U.seq != null ? U.seq : U.id.replace(/[^A-Za-z0-9_]/g, ""));
          D > 0 && Be.grant(w, D) && ((H.eventBonus = D), (H.eventId = te.id), (H.coins += D));
        }
        le(L, "coinsRun", H.coins | 0);
        const r = $ && CONFIG.meta.modeXp[E];
        r && ((H.xp = (H.xp || 0) + r), (H.levelUps = (H.levelUps || 0) + e(L, r)), (H.level = L.level));
      }
      const _ = a(L);
      (_ && (H.levelCoins = (H.levelCoins || 0) + _), Q(L));
      const P = ee(L);
      return (
        (H.milestones = (H.milestones || []).concat(P)),
        Bus.emitTyped(
          Wi.RUN_SETTLED,
          { runId: U.id, mode: E, episode: J && J.ep, chapter: J && J.n },
          { success: $, reason: U.reason || null, coins: H.coins | 0 },
        ),
        H
      );
    }
    function Ae(U) {
      (le(U, "upgrade"), Q(U), ee(U));
    }
    function Pe(U = Save.data) {
      let H = Da(U).pending.length;
      for (const F of ["daily", "weekly"]) ((H += S(F, U).filter((x) => x.done && !x.claimed).length), y(F, U).ready && H++);
      const L = T(U);
      return (L && L.ready && H++, (H += V(U).filter((F) => F.ready).length), H);
    }
    return {
      milestone: (U) => MILESTONES.find((H) => H.id === U),
      refreshLeft: l,
      refreshTask: h,
      addXp: e,
      levelRewards: a,
      career: s,
      refresh: v,
      tick: f,
      tasks: S,
      setInfo: y,
      claimTask: M,
      claimSet: t,
      claimPending: b,
      event: T,
      claimEvent: O,
      contracts: V,
      claimContract: Z,
      evalMilestones: ee,
      book: ce,
      trophies: ne,
      commitRun: be,
      onUpgrade: Ae,
      claimable: Pe,
    };
  })();
