import { CONFIG } from "../data/world.js";
import { PACKAGES, getPackage } from "../data/orders.js";
import { dist } from "./util.js";

export const OrderMeter = {
    effective(e, a) {
      const s = getPackage(e);
      if (s.rule === "mystery") {
        const i = PACKAGES[a] || PACKAGES.STANDARD_ORDER;
        return Object.assign({}, i, { id: s.id, shownAs: s.id, ruleId: i.id, rule: i.rule, reward: s.reward, color: s.color, icon: s.icon });
      }
      return Object.assign({}, s, { ruleId: s.id });
    },
    init(e) {
      e.pkgState = { temp: 1, cold: 1, pressure: 0, calmT: 0, turnCd: 0, heading: null, vipFail: !1 };
    },
    update(e, a, s, i) {
      if (!e.picked || e.ended) return null;
      const o = e.pkgState,
        d = e.pkg.rule,
        m = e.mods;
      if (d === "hot") {
        if (
          ((o.temp -= (s / (e.timer * CONFIG.hot.decayOverTimer)) * 0.75 * m.thermalDecayMul),
          i.nearSteam && (o.temp = Math.min(1, o.temp + ((s * CONFIG.hot.steamWarm) / 100) * m.heatExMul)),
          a.floorHaz === "ice" && (o.temp -= (s * CONFIG.floorHaz.ice.chill) / 100),
          o.temp < CONFIG.hot.failAt)
        )
          return "cold";
      } else if (d === "frozen") {
        if (
          ((o.cold -= (s / (e.timer * CONFIG.frozen.decayOverTimer)) * 0.8 * m.thermalDecayMul),
          i.nearSteam && (o.cold -= ((s * CONFIG.frozen.heatMelt) / 100) * m.heatExMul),
          a.floorHaz === "ice" && (o.cold = Math.min(1, o.cold + (s * CONFIG.floorHaz.ice.chill) / 100)),
          o.cold < CONFIG.frozen.failAt)
        )
          return "melt";
      } else if (d === "fizzy") {
        const R = CONFIG.fizzy;
        if (((o.calmT += s), (o.turnCd -= s), Math.hypot(a.vx, a.vy) > 60)) {
          const f = Math.atan2(a.vy, a.vx);
          if (o.heading != null) {
            let S = Math.abs(f - o.heading);
            (S > Math.PI && (S = 2 * Math.PI - S), S > 1.75 && o.turnCd <= 0 && this.event(e, "turn"));
          }
          o.heading = f;
        } else o.heading = null;
        if ((o.calmT > R.calmAfter && (o.pressure = Math.max(0, o.pressure - (R.calmRate * s) / 100)), o.pressure >= 1)) return ((o.pressure = 1), "burst");
      }
      return null;
    },
    event(e, a) {
      if (!e.picked || !e.pkgState) return;
      const s = e.pkgState,
        i = e.pkg.rule,
        o = e.mods;
      if (i === "fizzy" && a !== "steam") {
        const d = CONFIG.fizzy;
        ((s.pressure += (d[a] / 100) * o.fizzyMul), (s.calmT = 0), a === "turn" && (s.turnCd = d.turnCd));
      }
      (i === "frozen" && a === "steam" && (s.cold -= (CONFIG.frozen.steamMelt / 100) * o.heatExMul),
        i === "hot" && a === "steam" && (s.temp = Math.min(1, s.temp + (CONFIG.hot.steamWarm / 100) * o.heatExMul)));
    },
    deliveryCheck(e, a) {
      return e.pkg.rule === "vip" && a.pkgHp / a.pkgMax < (e.pkg.vipMin || 0.8) ? "vip" : null;
    },
    nearSteam(e, a) {
      const s = (i, o, d) => dist(i, o, a.x, a.y) < d;
      for (const i of e.jets) if (i.ph === "active" && Math.abs(i.y - a.y) < 40 && a.x > i.x0 - 30 && a.x < i.x1 + 30) return !0;
      for (const i of e.grates) if (i.ph === "active" && s(i.x, i.y, 48)) return !0;
      for (const i of e.zones) if (i.t > i.warn && s(i.x, i.y, i.r + 30)) return !0;
      return a.floorHaz === "hot";
    },
    meter(e) {
      const a = e.pkgState,
        s = e.pkg.rule;
      return a
        ? s === "hot"
          ? { key: "meter_hot", v: a.temp, fail: CONFIG.hot.failAt, c1: "#ffb06a", c2: "#e2531b" }
          : s === "frozen"
            ? { key: "meter_frozen", v: a.cold, fail: CONFIG.frozen.failAt, c1: "#bff4ff", c2: "#2bb3e8" }
            : s === "fizzy"
              ? { key: "meter_fizzy", v: a.pressure, fail: 1, rising: !0, c1: "#b6ff9a", c2: "#3fbf6a" }
              : s === "vip"
                ? { key: "meter_vip", v: null }
                : null
        : null;
    },
  };
