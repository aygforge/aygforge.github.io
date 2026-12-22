import { CHAPTERS, jt } from "../data/chapters.js";
import { EPISODES, EP_SLUG, Qs, Qt, Xt, wa, yt } from "../data/world.js";
import { Lt, PACKAGE_ORDER, Wt, _i, ia } from "../data/orders.js";
import { clamp, ct } from "./util.js";
import { Es, si, zt } from "../data/cosmetics.js";
import { ht } from "../data/enemies.js";
import { EQUIP_IDS, MILESTONES, Ni, Sr, ma, yr } from "../data/progress.js";
import { EVOLUTIONS, SKILLS, nt } from "../data/skills.js";

export const Ci = { id: "field_repair", name: "Field Repair", desc: "Kurye HP'si %20, paket HP'si %10 onarılır." };
const Cs = "deliverogue";
const ri = 2;
export const Save = (() => {
    const e = {
        a: ia.key("dr2_slot_a"),
        b: ia.key("dr2_slot_b"),
        ptr: ia.key("dr2_ptr"),
        legacy: ia.key("deliverogue_save"),
        gdev: ia.key("DR_SAVE_V1"),
        corrupt: ia.key("dr2_corrupt_backup"),
        v1Backup: ia.key("deliverogue_save_v1_backup"),
        gdevBackup: ia.key("DR_SAVE_V1_backup"),
        importBackup: ia.key("dr2_import_backup"),
      },
      a = CHAPTERS.length;
    function s() {
      const H = {};
      ht.forEach((F) => (H[F] = { seen: !1, enc: 0, def: 0 }));
      const L = {};
      return (
        EQUIP_IDS.forEach((F) => (L[F] = 0)),
        {
          v: ri,
          level: 1,
          xp: 0,
          coins: 0,
          garage: L,
          unlocked: 1,
          stars: Array(a).fill(0),
          starMask: Array(a).fill(0),
          mastery2: {},
          starClaims: {},
          grandmaster: {},
          bestTime: Array(a).fill(0),
          completed: Array(a).fill(!1),
          episodes: { coffee: !1, burger: !1, sushi: !1, doner: !1, dessert: !1, pizza: !1, veg: !1, fish: !1, kumpir: !1, taco: !1 },
          stats: {
            deliveries: 0,
            failures: 0,
            kills: 0,
            eliteKills: 0,
            pkg70: 0,
            fragileDone: 0,
            heavyDone: 0,
            threeStarRuns: 0,
            runs: 0,
            mastery: 0,
            bossKills: 0,
            upgrades: 0,
          },
          book: H,
          quests: { claimed: {} },
          milestones: { unlocked: {}, claimed: {} },
          mastery: {},
          cosmetics: { owned: [si], selected: si },
          settings: {
            master: !0,
            music: !0,
            sfx: !0,
            shake: !0,
            vibe: !0,
            reducedMotion: !1,
            lowGfx: !1,
            leftHanded: !1,
            joySize: 1,
            fireSize: 1,
            ctrlOpacity: 1,
          },
          tutorial: {},
          settled: [],
          runCounter: 0,
          bossClears: { COF: !1, BRG: !1, SUS: !1, DON: !1, DES: !1, PIZ: !1, VEG: !1, FSH: !1, KUM: !1, TAC: !1 },
          legacyFinalClear: !1,
          mysteries: {},
          mysteryAttempts: 0,
          ledger: { grants: {}, runSeq: 0, log: [] },
          tele: {},
          meta: Ni(),
          econ: f(),
          nm: i(),
          modes: {
            endless: { chain: null, runs: 0, best: { deliveries: 0, score: 0, bosses: 0, build: [] } },
            ta: { best: {}, grades: {} },
            daily: { lastSeen: "", day: null, best: {}, played: 0, tokens: 0 },
            rush: { chain: null, best: {}, clears: {} },
          },
          legacy: { source: null, gdevelopDetected: !1, cosmetics: [], refunded: {}, migratedAt: null },
        }
      );
    }
    function i() {
      return {
        unlocked: 1,
        completed: Array(a).fill(!1),
        stars: Array(a).fill(0),
        starMask: Array(a).fill(0),
        mastery2: {},
        bestTime: Array(a).fill(0),
        bossClears: Object.fromEntries(EPISODES.map((H) => [H, !1])),
      };
    }
    const o = (H, L, F = -1 / 0, x = 1 / 0) => (typeof H == "number" && isFinite(H) ? clamp(H, F, x) : L),
      d = (H, L) => (typeof H == "boolean" ? H : L),
      m = (H) => (H && typeof H == "object" && !Array.isArray(H) ? H : {}),
      R = (H, L) => (typeof H == "string" ? H : L);
    function v(H) {
      const L = s(),
        F = m(H);
      ((L.level = Math.floor(o(F.level, 1, 1, 999))), (L.xp = Math.floor(o(F.xp, 0, 0, 1e9))), (L.coins = Math.floor(o(F.coins, 0, 0, 1e9))));
      const x = m(F.garage);
      (EQUIP_IDS.forEach((C) => (L.garage[C] = Math.floor(o(x[C], 0, 0, ma)))), (L.unlocked = Math.floor(o(F.unlocked, 1, 1, a))));
      for (let C = 0; C < a; C++)
        ((L.stars[C] = Math.floor(o(Array.isArray(F.stars) ? F.stars[C] : 0, 0, 0, 3))),
          (L.bestTime[C] = o(Array.isArray(F.bestTime) ? F.bestTime[C] : 0, 0, 0, 9999)),
          (L.completed[C] = d(Array.isArray(F.completed) ? F.completed[C] : !1, !1)),
          L.completed[C] && C + 2 > L.unlocked && (L.unlocked = Math.min(a, C + 2)));
      const J = m(F.bossClears);
      (EPISODES.forEach((C) => {
        L.bossClears[C] = d(J[C], !1);
      }),
        (L.unlocked = Math.min(L.unlocked, Qt(L))));
      const $ = d(m(F.episodes).coffee, !1) || L.completed[11];
      ((L.legacyFinalClear = d(F.legacyFinalClear, !1) || (!L.bossClears.COF && $ && !("bossClears" in F))),
        EPISODES.forEach((C) => {
          L.episodes[EP_SLUG[C]] = L.bossClears[C];
        }));
      const E = m(F.mysteries);
      for (const C in E) {
        const I = m(E[C]);
        /^campaign:[A-Z]{3}:C\d\d$/.test(C) && PACKAGE_ORDER.includes(I.rule) && (L.mysteries[C] = { rule: I.rule, attempt: Math.floor(o(I.attempt, 1, 1, 1e9)) });
      }
      L.mysteryAttempts = Math.floor(o(F.mysteryAttempts, 0, 0, 1e9));
      const _ = m(F.stats);
      for (const C in L.stats) L.stats[C] = Math.floor(o(_[C], 0, 0, 1e9));
      const P = m(F.book);
      ht.forEach((C) => {
        const I = m(P[C]);
        L.book[C] = { seen: d(I.seen, !1), enc: Math.floor(o(I.enc, 0, 0, 1e9)), def: Math.floor(o(I.def, 0, 0, 1e9)) };
      });
      const B = m(m(F.quests).claimed);
      nt.forEach((C) => {
        B[C.id] === !0 && (L.quests.claimed[C.id] = !0);
      });
      const Y = m(F.milestones),
        te = m(Y.unlocked),
        r = m(Y.claimed);
      MILESTONES.forEach((C) => {
        (te[C.id] === !0 && (L.milestones.unlocked[C.id] = !0), r[C.id] === !0 && (L.milestones.claimed[C.id] = !0));
      });
      const D = m(F.mastery);
      for (const C in D) D[C] === !0 && /^([A-Z]{3}_)?C\d\d_\d$/.test(C) && (L.mastery[C] = !0);
      const w = Array.isArray(F.starMask) ? F.starMask : null;
      for (let C = 0; C < a; C++)
        ((L.starMask[C] = w ? Math.floor(o(w[C], 0, 0, 7)) : L.stars[C] >= 3 ? 7 : L.stars[C] >= 1 ? 1 : 0),
          L.starMask[C] && !L.completed[C] && (L.starMask[C] = 0),
          (L.stars[C] = Math.max(L.stars[C], yt(L.starMask[C]))));
      const N = m(F.mastery2);
      CHAPTERS.forEach((C) =>
        C.masteryGoals.forEach((I) => {
          N[wa(C, I)] === !0 && L.completed[C.n - 1] && (L.mastery2[wa(C, I)] = !0);
        }),
      );
      for (const C in L.mastery) {
        const I = C.slice(0, C.lastIndexOf("_")),
          G = CHAPTERS.find((W) => W.id === I),
          K = G && Qs(G, C);
        K && (L.mastery2[wa(G, K)] = !0);
      }
      const A = m(F.starClaims);
      EPISODES.forEach((C) =>
        Xt.forEach((I) => {
          A[C + ":" + I] === !0 && (L.starClaims[C + ":" + I] = !0);
        }),
      );
      const q = m(F.grandmaster);
      EPISODES.forEach((C) => {
        q[C] === !0 && (L.grandmaster[C] = !0);
      });
      const he = m(F.cosmetics);
      ((L.cosmetics.owned = Array.from(new Set([si].concat(Array.isArray(he.owned) ? he.owned.filter((C) => zt.includes(C)) : []))).sort(
        (C, I) => zt.indexOf(C) - zt.indexOf(I),
      )),
        (L.cosmetics.selected = L.cosmetics.owned.includes(he.selected) ? he.selected : si));
      const z = m(F.settings),
        ie = { joySize: [0.8, 1.3], fireSize: [0.8, 1.3], ctrlOpacity: [0.4, 1] };
      for (const C in L.settings) L.settings[C] = typeof L.settings[C] == "number" ? o(z[C], L.settings[C], ie[C][0], ie[C][1]) : d(z[C], L.settings[C]);
      const de = m(F.tutorial);
      for (const C in de) de[C] === !0 && (L.tutorial[C] = !0);
      ((L.settled = Array.isArray(F.settled) ? F.settled.filter((C) => typeof C == "string").slice(-40) : []),
        (L.runCounter = Math.floor(o(F.runCounter, 0, 0, 1e12))));
      const n = m(F.ledger),
        c = m(n.grants);
      for (const C in c) /^[a-z]+:[A-Za-z0-9_:#.-]+$/.test(C) && typeof c[C] == "number" && isFinite(c[C]) && (L.ledger.grants[C] = Math.floor(c[C]));
      ((L.ledger.runSeq = Math.floor(o(n.runSeq, 0, 0, 1e12))),
        (L.ledger.log = Array.isArray(n.log)
          ? n.log
              .filter((C) => C && typeof C.k == "string")
              .slice(-60)
              .map((C) => ({ k: C.k, a: Math.floor(o(C.a, 0, -1e9, 1e9)), t: Math.floor(o(C.t, 0, 0, 1e13)) }))
          : []),
        nt.forEach((C) => {
          L.quests.claimed[C.id] && L.ledger.grants["quest:" + C.id] == null && (L.ledger.grants["quest:" + C.id] = C.reward);
        }),
        MILESTONES.forEach((C) => {
          L.milestones.claimed[C.id] && L.ledger.grants["ms:" + C.id] == null && (L.ledger.grants["ms:" + C.id] = C.reward);
        }),
        EPISODES.forEach((C) => {
          L.bossClears[C] && L.ledger.grants["boss:" + C] == null && (L.ledger.grants["boss:" + C] = 0);
        }));
      for (const C in L.mastery2) L.ledger.grants["mast:" + C] == null && (L.ledger.grants["mast:" + C] = 0);
      for (const C in L.starClaims) L.ledger.grants["stars:" + C] == null && (L.ledger.grants["stars:" + C] = 0);
      (L.runCounter > L.ledger.runSeq && L.settled.length && (L.ledger.runSeq = L.runCounter),
        y(L, F),
        (L.tele = yr(F, L.stats)),
        (L.econ = S(F.econ)),
        (L.meta = Sr(F.meta, L, { skill: new Set(Object.keys(SKILLS)), evo: new Set(Object.keys(EVOLUTIONS)), pkg: new Set(_i) })));
      const u = m(F.legacy);
      ((L.legacy.source = ["html5_v1", "gdevelop_v1"].includes(u.source) ? u.source : null),
        (L.legacy.gdevelopDetected = d(u.gdevelopDetected, !1)),
        (L.legacy.cosmetics = Array.isArray(u.cosmetics) ? u.cosmetics.filter((C) => typeof C == "string" && C.length < 32).slice(0, 10) : []));
      const k = m(u.refunded);
      for (const C in k) Es[C] && typeof k[C] == "number" && (L.legacy.refunded[C] = Math.floor(k[C]));
      return ((L.legacy.migratedAt = R(u.migratedAt, null)), L);
    }
    function f() {
      return { fails: {}, refresh: {}, iap: {}, badges: [] };
    }
    function S(H) {
      const L = f(),
        F = m(H),
        x = m(F.fails);
      for (const E in x)
        if (/^[a-z]+:[A-Z]{3}:\d{1,2}$/.test(E)) {
          const _ = Math.floor(o(x[E], 0, 0, 9));
          _ && (L.fails[E] = _);
        }
      const J = m(F.refresh);
      for (const E in J) /^\d{4}-\d{2}-\d{2}$/.test(E) && (L.refresh[E] = Math.floor(o(J[E], 0, 0, 9)));
      const $ = m(F.iap);
      for (const E in $) {
        const _ = m($[E]);
        /^[A-Za-z0-9_.:-]{1,120}$/.test(E) && jt[_.p] && ["pending", "granted", "refunded", "canceled"].includes(_.s) && (L.iap[E] = { p: _.p, s: _.s });
      }
      return ((L.badges = Array.isArray(F.badges) ? F.badges.filter((E) => E === "supporter").slice(0, 1) : []), L);
    }
    function y(H, L) {
      const F = m(L.nm),
        x = H.nm,
        J = m(F.bossClears);
      EPISODES.forEach((k) => {
        x.bossClears[k] = d(J[k], !1);
      });
      for (let k = 0; k < a; k++) {
        const C = (I, G) => (Array.isArray(F[I]) ? F[I][k] : G);
        ((x.completed[k] = d(C("completed"), !1)),
          (x.starMask[k] = x.completed[k] ? Math.floor(o(C("starMask"), 0, 0, 7)) : 0),
          (x.stars[k] = x.completed[k] ? Math.max(Math.floor(o(C("stars"), 0, 0, 3)), yt(x.starMask[k])) : 0),
          (x.bestTime[k] = x.completed[k] ? o(C("bestTime"), 0, 0, 9999) : 0));
      }
      x.unlocked = Math.min(Math.floor(o(F.unlocked, 1, 1, a)), Qt(x));
      const $ = m(F.mastery2);
      CHAPTERS.forEach((k) =>
        k.masteryGoals.forEach((C) => {
          const I = wa(k, C);
          $[I] === !0 && x.completed[k.n - 1] && (x.mastery2[I] = !0);
        }),
      );
      const E = m(L.modes),
        _ = H.modes,
        P = (k) => (Array.isArray(k) ? k.filter((C) => SKILLS[C]).slice(0, 80) : []),
        B = (k) => (Array.isArray(k) ? k.filter((C) => EVOLUTIONS[C]).slice(0, 20) : []),
        Y = (k) => (
          (k = m(k)),
          {
            skills: P(k.skills),
            evos: B(k.evos),
            level: Math.floor(o(k.level, 1, 1, 999)),
            xp: o(k.xp, 0, 0, 1e6),
            pending: Math.floor(o(k.pending, 0, 0, 20)),
            hpFrac: o(k.hpFrac, 1, 0.05, 1),
          }
        ),
        te = m(E.endless),
        r = m(te.best);
      ((_.endless.runs = Math.floor(o(te.runs, 0, 0, 1e9))),
        (_.endless.best = {
          deliveries: Math.floor(o(r.deliveries, 0, 0, 1e6)),
          score: Math.floor(o(r.score, 0, 0, 1e12)),
          bosses: Math.floor(o(r.bosses, 0, 0, 1e6)),
          build: P(r.build).concat(B(r.build)),
        }));
      const D = te.chain && m(te.chain);
      (D &&
        typeof D.id == "string" &&
        typeof D.seed == "number" &&
        (_.endless.chain = {
          id: D.id.slice(0, 40),
          seed: Math.floor(o(D.seed, 0, 0, 4294967295)),
          idx: Math.floor(o(D.idx, 0, 0, 1e6)),
          score: Math.floor(o(D.score, 0, 0, 1e12)),
          bosses: Math.floor(o(D.bosses, 0, 0, 1e6)),
          kills: Math.floor(o(D.kills, 0, 0, 1e9)),
          coins: Math.floor(o(D.coins, 0, 0, 1e9)),
          pending: d(D.pending, !1),
          extraPick: Math.floor(o(D.extraPick, 0, 0, 1)),
          carry: D.carry ? Y(D.carry) : null,
          lastChoice: R(D.lastChoice, null),
        }),
        _.endless.chain && _.endless.chain.pending && !_.endless.chain.carry && (_.endless.chain = null));
      const w = m(E.ta),
        N = m(w.best),
        A = m(w.grades);
      Lt.forEach((k) => {
        (o(N[k.id], 0, 0, 9999) > 0 && (_.ta.best[k.id] = o(N[k.id], 0, 0, 9999)), A[k.id] != null && (_.ta.grades[k.id] = Math.floor(o(A[k.id], 3, 0, 3))));
      });
      const q = m(E.daily),
        he = /^\d{4}-\d{2}-\d{2}$/;
      ((_.daily.lastSeen = he.test(q.lastSeen) ? q.lastSeen : ""),
        (_.daily.played = Math.floor(o(q.played, 0, 0, 1e9))),
        (_.daily.tokens = Math.floor(o(q.tokens, 0, 0, 1e9))));
      const z = m(q.best);
      for (const k in z) he.test(k) && (_.daily.best[k] = Math.floor(o(z[k], 0, 0, 1e9)));
      const ie = m(q.day);
      he.test(ie.date) &&
        ie.n >= 1 &&
        ie.n <= a &&
        Array.isArray(ie.mods) &&
        (_.daily.day = {
          date: ie.date,
          n: Math.floor(ie.n),
          mods: ie.mods.filter((k) => typeof k == "string").slice(0, 2),
          seed: Math.floor(o(ie.seed, 0, 0, 4294967295)),
        });
      const de = m(E.rush),
        n = m(de.best),
        c = m(de.clears);
      Wt.forEach((k) => {
        (o(n[k], 0, 0, 1e5) > 0 && (_.rush.best[k] = o(n[k], 0, 0, 1e5)), c[k] === !0 && (_.rush.clears[k] = !0));
      });
      const u = de.chain && m(de.chain);
      (u &&
        Wt.includes(u.tier) &&
        Array.isArray(u.list) &&
        u.list.every((k) => EPISODES.includes(k)) &&
        typeof u.id == "string" &&
        (_.rush.chain = {
          id: u.id.slice(0, 40),
          tier: u.tier,
          list: u.list.slice(0, 10),
          idx: Math.floor(o(u.idx, 0, 0, 9)),
          time: o(u.time, 0, 0, 1e5),
          pending: d(u.pending, !1),
          extraPick: Math.floor(o(u.extraPick, 0, 0, 1)),
          carry: u.carry ? Y(u.carry) : null,
          lastChoice: R(u.lastChoice, null),
        }),
        _.rush.chain && (_.rush.chain.idx >= _.rush.chain.list.length || (_.rush.chain.pending && !_.rush.chain.carry)) && (_.rush.chain = null));
      for (const k of Wt) _.rush.clears[k] && H.ledger.grants["rush:" + k] == null && (H.ledger.grants["rush:" + k] = 0);
      EPISODES.forEach((k) => {
        x.bossClears[k] && H.ledger.grants["nmboss:" + k] == null && (H.ledger.grants["nmboss:" + k] = 0);
      });
      for (const k in x.mastery2) H.ledger.grants["nmmast:" + k] == null && (H.ledger.grants["nmmast:" + k] = 0);
    }
    function M(H) {
      const L = m(H),
        F = m(L.cosmetics),
        x = Array.isArray(F.owned) ? F.owned.filter(($) => typeof $ == "string") : [],
        J = v(Object.assign({}, L, { cosmetics: { owned: x.filter(($) => zt.includes($)), selected: F.selected } }));
      ((J.legacy.source = "html5_v1"), (J.legacy.cosmetics = x.slice(0, 10)), (J.legacy.migratedAt = new Date().toISOString()));
      for (const $ of x) {
        const E = Es[$];
        if (!E || !E.price || J.legacy.refunded[$] != null) continue;
        const _ = "legacySkin:" + $;
        J.ledger.grants[_] == null &&
          ((J.legacy.refunded[$] = E.price), (J.ledger.grants[_] = E.price), (J.coins += E.price), J.ledger.log.push({ k: _, a: E.price, t: Date.now() }));
      }
      return J;
    }
    function t(H) {
      const L = m(H);
      let F = [];
      try {
        F = JSON.parse(R(L.OwnedSkinsJson, "[]"));
      } catch {
        F = [];
      }
      const x = v({ level: L.PlayerLevel, xp: L.PlayerXP, coins: L.Coin, cosmetics: { owned: Array.isArray(F) ? F : [], selected: L.EquippedSkinId } });
      return ((x.legacy.source = "gdevelop_v1"), (x.legacy.migratedAt = new Date().toISOString()), x);
    }
    const l = (H) => ct(JSON.stringify(H)).toString(16),
      h = (H, L) => ({ schema: Cs, v: ri, rev: L, ts: Date.now(), checksum: l(H), data: H });
    function b(H) {
      const L = ia.get(H);
      if (L == null) return { raw: null, ok: !1 };
      try {
        const F = JSON.parse(L),
          x = F && F.schema === Cs && F.v === ri && typeof F.rev == "number" && m(F.data) === F.data && l(F.data) === F.checksum;
        return { raw: L, ok: x, env: F };
      } catch {
        return { raw: L, ok: !1 };
      }
    }
    let T = s(),
      O = !0,
      V = "new",
      Z = 0,
      ee = null,
      ce = {},
      Q = null;
    function ne() {
      ce = {};
      try {
        localStorage.getItem("__probe__");
      } catch {
        return ((T = s()), (V = "unavailable"), T);
      }
      let H = null;
      try {
        H = JSON.parse(ia.get(e.ptr) || "null");
      } catch {
        H = null;
      }
      const L = b(e.a),
        F = b(e.b),
        x = [
          ["a", L],
          ["b", F],
        ]
          .filter(([, _]) => _.ok)
          .sort((_, P) => P[1].env.rev - _[1].env.rev);
      if (x.length) {
        const _ = H && x.find(([r]) => r === H.slot),
          [P, B] = _ && _[1].env.rev >= x[0][1].env.rev ? _ : x[0];
        ((T = v(B.env.data)), (Z = B.env.rev), (ee = P));
        const Y = H && H.slot === P && H.rev === Z,
          te = [
            ["a", L],
            ["b", F],
          ].filter(([, r]) => r.raw != null && !r.ok);
        return (
          te.length && (ia.set(e.corrupt, JSON.stringify(te.map(([r, D]) => ({ slot: r, raw: D.raw })))), (ce.corruptSlots = te.map(([r]) => r))),
          (V = !Y || te.some(([r]) => r === (H && H.slot)) ? "recovered" : "loaded"),
          V === "recovered" && le(),
          T
        );
      }
      const J = L.raw != null || F.raw != null;
      J &&
        ia.set(
          e.corrupt,
          JSON.stringify([
            { slot: "a", raw: L.raw },
            { slot: "b", raw: F.raw },
          ]),
        );
      const $ = ia.get(e.legacy),
        E = ia.get(e.gdev);
      if ($ != null || E != null) {
        let _ = null;
        if ($ != null) {
          ia.set(e.v1Backup, $);
          try {
            _ = M(JSON.parse($));
          } catch {
            _ = null;
          }
        }
        if (!_ && E != null) {
          ia.set(e.gdevBackup, E);
          try {
            _ = t(JSON.parse(E));
          } catch {
            _ = null;
          }
        }
        return _
          ? ($ != null && E != null && ((_.legacy.gdevelopDetected = !0), ia.set(e.gdevBackup, E)),
            (T = _),
            (Z = 0),
            (ee = null),
            (V = "migrated"),
            (ce.source = _.legacy.source),
            le(),
            T)
          : ((T = s()), (V = "recovered"), (ce.legacyCorrupt = !0), T);
      }
      return ((T = s()), (Z = 0), (ee = null), (V = J ? "recovered" : "new"), T);
    }
    function le() {
      const H = ee === "a" ? "b" : "a",
        L = Z + 1,
        F = h(T, L),
        x = JSON.stringify(F);
      let J = ia.set(e[H], x);
      if (J) {
        const $ = b(e[H]);
        J = $.ok && $.env.rev === L;
      }
      if ((J && (J = ia.set(e.ptr, JSON.stringify({ slot: H, rev: L }))), J)) ((Z = L), (ee = H), (O = !0));
      else if (((O = !1), Q))
        try {
          Q();
        } catch {}
      return J;
    }
    function be(H) {
      const L = JSON.stringify(T);
      let F;
      try {
        F = H(T);
      } catch (x) {
        throw ((T = JSON.parse(L)), x);
      }
      return F === !1 || !le() ? ((T = JSON.parse(L)), !1) : F === void 0 ? !0 : F;
    }
    function Ae() {
      return ((T = s()), le(), T);
    }
    function Pe() {
      const H = JSON.parse(JSON.stringify(T));
      return { schema: "deliverogue_save", v: ri, exportedAt: new Date().toISOString(), checksum: l(H), data: H };
    }
    function Te(H) {
      let L;
      try {
        L = JSON.parse(H);
      } catch {
        return { ok: !1, reason: "parse" };
      }
      if (!L || L.schema !== "deliverogue_save" || typeof L.data != "object" || !L.data) return { ok: !1, reason: "schema" };
      const F = L.v === 1 || (L.data.cosmetics && Array.isArray(L.data.cosmetics.owned) && L.data.cosmetics.owned.includes("classic"));
      return { ok: !0, checksumOk: l(L.data) === L.checksum, data: F ? M(L.data) : v(L.data), migrated: !!F };
    }
    function U(H) {
      ia.set(e.importBackup, JSON.stringify(T));
      const L = T;
      return ((T = v(H)), le() ? !0 : ((T = L), !1));
    }
    return {
      load: ne,
      write: le,
      transact: be,
      reset: Ae,
      defaults: s,
      validate: v,
      migrateHtml5: M,
      migrateGdevelop: t,
      exportBundle: Pe,
      inspectBundle: Te,
      applyImport: U,
      KEYS: e,
      set onError(H) {
        Q = H;
      },
      get data() {
        return T;
      },
      get ok() {
        return O;
      },
      get loadStatus() {
        return V;
      },
      get meta() {
        return { rev: Z, slot: ee, ...ce, source: T.legacy.source, gdevelopDetected: T.legacy.gdevelopDetected };
      },
    };
  })();
let saveTimer = () => new Date();
const As = (e) => String(e).padStart(2, "0");
export const Pa = {
    now: () => saveTimer(),
    setClock(e) {
      saveTimer = e || (() => new Date());
    },
    dateStr(e = saveTimer()) {
      return `${e.getFullYear()}-${As(e.getMonth() + 1)}-${As(e.getDate())}`;
    },
    weekStr(e = saveTimer()) {
      const a = new Date(e.getFullYear(), e.getMonth(), e.getDate());
      return (a.setDate(a.getDate() - ((a.getDay() + 6) % 7)), Pa.dateStr(a));
    },
    weekNo(e = saveTimer()) {
      const [a, s, i] = Pa.weekStr(e).split("-").map(Number);
      return Math.round((Date.UTC(a, s - 1, i) - Date.UTC(2024, 0, 1)) / 6048e5);
    },
  };
export const Wi = Object.freeze({
    PICKUP: "PICKUP",
    SEGMENT_ENTER: "SEGMENT_ENTER",
    ENEMY_ENCOUNTER: "ENEMY_ENCOUNTER",
    ENEMY_DEFEATED: "ENEMY_DEFEATED",
    BOSS_DEFEATED: "BOSS_DEFEATED",
    DROP_COMPLETED: "DROP_COMPLETED",
    RUN_SETTLED: "RUN_SETTLED",
    SKILL_PICKED: "SKILL_PICKED",
    EVOLUTION_UNLOCKED: "EVOLUTION_UNLOCKED",
    STAR_EARNED: "STAR_EARNED",
    MASTERY_EARNED: "MASTERY_EARNED",
    GARAGE_UPGRADED: "GARAGE_UPGRADED",
    REWARD_CLAIMED: "REWARD_CLAIMED",
  });
const Qr = new Set([...Object.values(Wi), "pick", "resume", "end", "discover", "revive"]);
export function Xr() {
  const e = {};
  let a = 0;
  const s = {
    on(i, o) {
      return ((e[i] = e[i] || []).push(o), () => s.off(i, o));
    },
    off(i, o) {
      const d = e[i];
      if (!d) return;
      const m = d.indexOf(o);
      m >= 0 && d.splice(m, 1);
    },
    emit(i, o) {
      Qr.has(i) || console.warn("[EventBus] unknown event", i);
      for (const d of (e[i] || []).slice())
        try {
          d(o);
        } catch (m) {
          console.error("[EventBus]", i, m);
        }
    },
    emitTyped(i, o, d) {
      const m = {
        type: i,
        eventId: (o && o.runId ? o.runId : "meta") + ":" + ++a,
        runId: (o && o.runId) || null,
        mode: (o && o.mode) || "campaign",
        episode: (o && o.episode) || null,
        chapter: (o && o.chapter) || null,
        payload: d,
      };
      return (s.emit(i, m), m);
    },
    listenerCount(i) {
      return (e[i] || []).length;
    },
  };
  return s;
}
