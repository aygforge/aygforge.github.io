import { CHAPTERS } from "./chapters.js";
import { CONFIG, EPISODES, Mi, Vi, Xs, ar, bi, cs, ds, er, fs, tr } from "./world.js";

const $r = [3, 7, 10];
const Gr = ["double_order", "rapid_payment", "piercing_card"];
export const Lt = EPISODES.flatMap((e, a) =>
    $r.map((s, i) => {
      const o = CHAPTERS.find((m) => m.ep === e && m.local === s),
        d = CONFIG.modes.timeAttack.grades;
      return {
        id: `TA_${e}_${i + 1}`,
        ep: e,
        epIdx: a + 1,
        n: o.n,
        k: i,
        skill: Gr[i],
        seed: 2046820352 + a * 16 + i,
        t: d.map((m) => Math.min(o.timer - 1, Math.round(o.fast * m))),
      };
    }),
  );
export const Ri = Object.fromEntries(Lt.map((e) => [e.id, e]));
export const At = ["platinum", "gold", "silver", "bronze"];
export const Wt = ["mini", "adv", "grand"];
export const Ur = Object.freeze(
    Object.defineProperty(
      {
        __proto__: null,
        BOSS_RUSH_TIERS: Wt,
        GRADES: At,
        MM_BASE: bi,
        MODES: cs,
        MODIFIERS: ds,
        MODIFIER_BY_ID: Vi,
        MODIFIER_CONFLICTS: Xs,
        TIME_TRIALS: Lt,
        TRIAL_BY_ID: Ri,
        compatible: er,
        endlessCurve: fs,
        mergeMM: Mi,
        modifierMM: ar,
        nightmareMM: tr,
      },
      Symbol.toStringTag,
      { value: "Module" },
    ),
  );
const vs = typeof location < "u" && /[?&]debug=1\b/.test(location.search);
export const ia = {
    debug: vs,
    key: (e) => (vs ? "debug__" : "") + e,
    get(e) {
      try {
        return localStorage.getItem(e);
      } catch {
        return null;
      }
    },
    set(e, a) {
      try {
        return (localStorage.setItem(e, a), !0);
      } catch {
        return !1;
      }
    },
  };
export const PACKAGES = {
    STANDARD_ORDER: {
      id: "STANDARD_ORDER",
      hp: 100,
      speedMul: 1,
      hazardMul: 1,
      impactMul: 1,
      pkgDmgMul: 1,
      reward: 1,
      rule: null,
      color: "#f2a541",
      icon: "S",
    },
    HEAVY_PACKAGE: {
      id: "HEAVY_PACKAGE",
      hp: 120,
      speedMul: 0.9,
      hazardMul: 1,
      impactMul: 0.9,
      pkgDmgMul: 1,
      reward: 1,
      rule: null,
      color: "#8d6e63",
      icon: "A",
    },
    FRAGILE_ORDER: {
      id: "FRAGILE_ORDER",
      hp: 100,
      speedMul: 1,
      hazardMul: 1.5,
      impactMul: 1.5,
      pkgDmgMul: 1,
      reward: 1,
      rule: null,
      color: "#5aa9e6",
      icon: "K",
    },
    XL_ORDER: { id: "XL_ORDER", hp: 180, speedMul: 0.8, hazardMul: 1, impactMul: 1, pkgDmgMul: 1, reward: 1.25, rule: null, color: "#c0703a", icon: "X" },
    LIGHTWEIGHT_ORDER: {
      id: "LIGHTWEIGHT_ORDER",
      hp: 65,
      speedMul: 1.12,
      hazardMul: 1,
      impactMul: 1,
      pkgDmgMul: 1,
      reward: 1,
      rule: null,
      color: "#9be7c4",
      icon: "L",
    },
    REINFORCED_ORDER: {
      id: "REINFORCED_ORDER",
      hp: 130,
      speedMul: 0.95,
      hazardMul: 0.7,
      impactMul: 1,
      pkgDmgMul: 1,
      reward: 1,
      rule: null,
      color: "#7d8fb0",
      icon: "R",
    },
    PREMIUM_ORDER: {
      id: "PREMIUM_ORDER",
      hp: 80,
      speedMul: 1,
      hazardMul: 1,
      impactMul: 1,
      pkgDmgMul: 1.2,
      reward: 1.5,
      rule: null,
      color: "#ffd23f",
      icon: "P",
    },
    VIP_ORDER: {
      id: "VIP_ORDER",
      hp: 100,
      speedMul: 1,
      hazardMul: 1,
      impactMul: 1,
      pkgDmgMul: 1,
      reward: 1.75,
      rule: "vip",
      color: "#b78cff",
      icon: "V",
      vipMin: 0.8,
    },
    HOT_ORDER: {
      id: "HOT_ORDER",
      hp: 100,
      speedMul: 1,
      hazardMul: 1,
      impactMul: 1,
      pkgDmgMul: 1,
      reward: 1.2,
      rule: "hot",
      color: "#ff6b3a",
      icon: "H",
      failAt: 0.25,
    },
    FROZEN_ORDER: {
      id: "FROZEN_ORDER",
      hp: 100,
      speedMul: 1,
      hazardMul: 1,
      impactMul: 1,
      pkgDmgMul: 1,
      reward: 1,
      rule: "frozen",
      color: "#7fe1ff",
      icon: "F",
      failAt: 0.2,
    },
    FIZZY_ORDER: { id: "FIZZY_ORDER", hp: 90, speedMul: 1, hazardMul: 1, impactMul: 1, pkgDmgMul: 1, reward: 1, rule: "fizzy", color: "#6ee06a", icon: "Z" },
    MYSTERY_ORDER: {
      id: "MYSTERY_ORDER",
      hp: 100,
      speedMul: 1,
      hazardMul: 1,
      impactMul: 1,
      pkgDmgMul: 1,
      reward: 1.4,
      rule: "mystery",
      color: "#e07bd8",
      icon: "?",
    },
  };
export const _i = Object.keys(PACKAGES);
const Fr = { HEAVY_ORDER: "HEAVY_PACKAGE", RUSH_DELIVERY: "STANDARD_ORDER", FINAL_RUSH: "STANDARD_ORDER" };
export const getPackage = (e) => PACKAGES[e] || PACKAGES[Fr[e]] || PACKAGES.STANDARD_ORDER;
export const PACKAGE_ORDER = [
    "HEAVY_PACKAGE",
    "FRAGILE_ORDER",
    "XL_ORDER",
    "LIGHTWEIGHT_ORDER",
    "REINFORCED_ORDER",
    "PREMIUM_ORDER",
    "VIP_ORDER",
    "HOT_ORDER",
    "FROZEN_ORDER",
    "FIZZY_ORDER",
  ];
export const ir = ["HOT_ORDER", "FROZEN_ORDER", "FIZZY_ORDER", "MYSTERY_ORDER", "VIP_ORDER"];
