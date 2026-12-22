import { Oa, jt, ot, rs, rt } from "../data/chapters.js";
import { Pa, Save } from "./save.js";
import { Be } from "./meta.js";
import { Rr, al, tl } from "./modes.js";

let Kt = null;
const qi = () => Kt || Rr;
async function It(e, a, ...s) {
  const i = qi(),
    o = i && i[e];
  if (!o || typeof o[a] != "function") return al;
  try {
    const d = await o[a](...s);
    return d ?? { status: "failed" };
  } catch (d) {
    return { status: "failed", error: String((d && d.message) || d) };
  }
}
export const Adapters = {
    get kind() {
      return Kt ? "stub" : Rr ? "native" : "browser";
    },
    ads: {
      get available() {
        const e = qi();
        return !!(e && e.ads && e.ads.available !== !1);
      },
      showRewarded: (e) => It("ads", "showRewarded", e),
    },
    billing: {
      get available() {
        const e = qi();
        return !!(e && e.billing && e.billing.available !== !1);
      },
      async products() {
        const e = await It("billing", "products");
        return Array.isArray(e) ? e : [];
      },
      purchase: (e) => It("billing", "purchase", e),
      async restore() {
        const e = await It("billing", "restore");
        return e && Array.isArray(e.items) ? e : { status: e.status || "failed", items: [] };
      },
      finish: (e, a) => It("billing", "finish", e, a),
    },
    installStub(e) {
      return tl() ? ((Kt = e), !0) : !1;
    },
    removeStub() {
      Kt = null;
    },
    get testMode() {
      return !!Kt;
    },
  };
export const Zi = { offer: null };
const _r = /^[A-Za-z0-9_.:-]{1,120}$/;
const Ji = (e, a) => e + ":" + a.replace(/[^A-Za-z0-9_.:-]/g, "_");
const Pt = {};
function li(e) {
  const a = Pa.dateStr();
  let s = 0;
  for (; Be.has(e + ":" + a + ":" + s); ) s++;
  return s;
}
const Ms = (e, a) => !!e && (Oa[a].modes || []).includes(e.mode || "campaign");
export const Ads = {
    get available() {
      return Adapters.ads.available;
    },
    canDouble(e) {
      return Ads.available && !!e && e.success && e.seq != null && !Be.has("addbl:" + e.seq);
    },
    doubleAmount(e) {
      return e && e.ch ? e.ch.coins : 0;
    },
    canRevive(e, a) {
      return Ads.available && Ms(e, "emergency_revival") && rt.reasons.includes(a) && !e.reviveOffered && !e.revived;
    },
    canReroll(e) {
      return Ads.available && Ms(e, "extra_skill_reroll") && e.state === "pick" && e.rerolls <= 0 && !e.adReroll;
    },
    giftLeft() {
      return Ads.available ? Math.max(0, Oa.daily_gift.perDay - li("adgift")) : 0;
    },
    garageLeft() {
      return Ads.available ? Math.max(0, Oa.garage_bonus.perDay - li("adgar")) : 0;
    },
    async show(e, a, s) {
      if (!Oa[e] || Pt[e]) return { ok: !1, status: "busy" };
      if (!a()) return { ok: !1, status: "limit" };
      Pt[e] = !0;
      let i;
      try {
        i = await Adapters.ads.showRewarded(e);
      } finally {
        Pt[e] = !1;
      }
      if (!i || i.status !== "earned") return { ok: !1, status: (i && i.status) || "failed" };
      if (typeof i.token != "string" || !_r.test(i.token)) return { ok: !1, status: "invalid" };
      if (!a()) return { ok: !1, status: "limit" };
      const o = Save.transact((d) => (Be.mark(Ji("adtok", i.token), 0) ? s(d, i.token) : !1));
      return { ok: !!o, status: o ? "earned" : "duplicate" };
    },
    delivery(e) {
      return Ads.show(
        "delivery_double",
        () => Ads.canDouble(e),
        () => {
          if (!Be.grant("addbl:" + e.seq, Ads.doubleAmount(e))) return !1;
          e.adDoubled = Ads.doubleAmount(e);
        },
      );
    },
    dailyGift() {
      return Ads.show(
        "daily_gift",
        () => Ads.giftLeft() > 0,
        () => Be.grant("adgift:" + Pa.dateStr() + ":" + li("adgift"), Oa.daily_gift.coins) || !1,
      );
    },
    garageBonus() {
      return Ads.show(
        "garage_bonus",
        () => Ads.garageLeft() > 0,
        () => Be.grant("adgar:" + Pa.dateStr() + ":" + li("adgar"), Oa.garage_bonus.coins) || !1,
      );
    },
    revive(e, a) {
      let s = !1;
      return Ads.show(
        "emergency_revival",
        () => e.state === "revive" && !e.revived,
        () => {
          s = !0;
        },
      ).then((i) => (i.ok && s && a(), i));
    },
    reroll(e) {
      return Ads.show(
        "extra_skill_reroll",
        () => Ads.canReroll(e),
        () => {
          ((e.adReroll = !0), e.rerolls++);
        },
      );
    },
  };
export const Store = {
    get available() {
      return Adapters.billing.available;
    },
    products: rs,
    owned(e) {
      return Be.has("iapnc:" + e);
    },
    hasBadge(e) {
      return Save.data.econ.badges.includes(e);
    },
    async prices() {
      const e = await Adapters.billing.products();
      return Object.fromEntries(e.filter((a) => a && jt[a.id]).map((a) => [a.id, String(a.price)]));
    },
    async purchase(e) {
      const a = jt[e];
      if (!a) return { ok: !1, status: "unknown" };
      if (a.type === "once" && Store.owned(e)) return { ok: !1, status: "owned" };
      if (Pt.iap) return { ok: !1, status: "busy" };
      Pt.iap = !0;
      let s;
      try {
        s = await Adapters.billing.purchase(e);
      } finally {
        Pt.iap = !1;
      }
      return Store.onTransaction(s, e);
    },
    onTransaction(e, a) {
      if (!e || !e.status) return { ok: !1, status: "failed" };
      if (e.status === "unavailable") return { ok: !1, status: "unavailable" };
      const s = jt[e.productId || a];
      if (e.status === "canceled" || e.status === "failed") return { ok: !1, status: e.status };
      if (!s || typeof e.token != "string" || !_r.test(e.token) || (a && e.productId && e.productId !== a)) return { ok: !1, status: "invalid" };
      const i = e.token;
      if (e.status === "pending")
        return (
          Save.transact((m) => {
            const R = m.econ.iap[i];
            if (R && R.s !== "pending") return !1;
            m.econ.iap[i] = { p: s.id, s: "pending" };
          }),
          { ok: !1, status: "pending" }
        );
      if (e.status === "refunded")
        return (
          Save.transact((m) => {
            ((m.econ.iap[i] = { p: s.id, s: "refunded" }), s.badge && (m.econ.badges = m.econ.badges.filter((R) => R !== s.badge)));
          }),
          { ok: !1, status: "refunded" }
        );
      if (e.status !== "purchased") return { ok: !1, status: "failed" };
      if (e.verified !== !0) return { ok: !1, status: "unverified" };
      let o = 0;
      const d = Save.transact((m) => {
        if (!Be.mark(Ji("iaptok", i), 0)) return !1;
        if (s.type === "once" && !Be.mark("iapnc:" + s.id, 0)) {
          m.econ.iap[i] = { p: s.id, s: "granted" };
          return;
        }
        (Be.grant(Ji("iap", i), s.coins) && (o = s.coins),
          s.badge && !m.econ.badges.includes(s.badge) && m.econ.badges.push(s.badge),
          (m.econ.iap[i] = { p: s.id, s: "granted" }));
      });
      return (d && Adapters.billing.finish(i, s.type === "consumable"), { ok: !!d, status: d ? "granted" : "duplicate", coins: o });
    },
    async restore() {
      const e = await Adapters.billing.restore();
      if (!e || !Array.isArray(e.items)) return { ok: !1, n: 0 };
      let a = 0;
      for (const s of e.items)
        Store.onTransaction({ status: s.state === "refunded" ? "refunded" : "purchased", token: s.token, productId: s.productId, verified: s.verified !== !1 })
          .ok && a++;
      return { ok: e.status !== "failed" && e.status !== "unavailable", n: a };
    },
  };
export const kt = {
    rerollCost(e) {
      const a = e.coinRerolls || 0;
      return a < ot.reroll.costs.length && ot.reroll.modes.includes(e.mode || "campaign") ? ot.reroll.costs[a] : null;
    },
    canReroll(e) {
      const a = kt.rerollCost(e);
      return e && e.state === "pick" && e.rerolls <= 0 && a != null && Save.data.coins >= a;
    },
    reroll(e) {
      if (!kt.canReroll(e)) return !1;
      const a = kt.rerollCost(e),
        s = Save.transact((i) => {
          if (i.coins < a) return !1;
          ((i.coins -= a), i.ledger.log.push({ k: "sink:reroll", a: -a, t: Date.now() }));
        });
      return (s && ((e.coinRerolls = (e.coinRerolls || 0) + 1), e.rerolls++), s);
    },
  };
Zi.offer = (e, a) => Ads.canRevive(e, a);
typeof window < "u" && (window.DeliveRogueOnPurchase = (e) => Store.onTransaction(e));
