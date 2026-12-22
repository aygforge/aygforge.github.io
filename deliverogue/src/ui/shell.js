import { Art } from "../render/facade.js";
import { icon } from "./icons.js";
import { Zt } from "../data/skills.js";
import { Save } from "../core/save.js";
import { Adapters } from "../core/platform.js";
import { txt } from "../core/i18n.js";
import { Cl, Dl, Ml, Nl, fmt } from "./widgets.js";

export const Shell = (() => {
    let e,
      a,
      s = null,
      i = 0,
      o = null,
      d = !1,
      m = null,
      R = () => {};
    function v(t, l, h) {
      ((e = t),
        (a = l),
        (R = h),
        (a.innerHTML = Dl.map(
          (b, T) =>
            `<button class="p-tab" data-nav="${b.id}" data-i="${T}" aria-label="${txt(b.key)}"><span class="p-tab-ic">${icon(b.icon)}</span><span class="p-tab-l">${txt(b.key)}</span><span class="p-badge" hidden></span></button>`,
        ).join("")),
        a.addEventListener("click", (b) => {
          const T = b.target.closest("[data-nav]");
          T && R(T.dataset.nav);
        }),
        e.addEventListener("click", (b) => {
          b.target.closest("[data-store]") && Ml.open(() => S());
        }),
        f());
    }
    function f() {
      const t = Save.data,
        l = Zt(t.level),
        h = Cl(t.level),
        b = Adapters.billing.available;
      ((e.innerHTML = `<div class="p-prof"><div class="p-avatar"><img alt="" src="${Art.url(Art.courierPortrait(t.cosmetics.selected))}"></div><div class="p-lvl">${t.level}</div>${t.econ && t.econ.badges.includes("supporter") ? `<span class="p-sup" title="${txt("badge_supporter")}">${icon("supporter")}</span>` : ""}</div>
      <div class="p-pinfo"><div class="p-rank">${txt("rank_" + h)}</div><div class="p-xpbar"><i style="width:${Math.min(100, (t.xp / l) * 100)}%"></i><span>${t.xp}/${l} XP</span></div></div>
      <div class="p-coins" data-coins>${icon("coin")}<b>${fmt(s ?? t.coins)}</b>${b ? `<button class="p-plus" data-store aria-label="${txt("store")}">${icon("plus")}</button>` : ""}</div>`),
        (o = e.querySelector("[data-coins] b")));
    }
    function S() {
      const t = Save.data;
      ((i = t.coins), s === null && (s = t.coins), f());
      const l = Nl();
      a.querySelectorAll("[data-nav]").forEach((h) => {
        const b = l[h.dataset.nav] || 0,
          T = h.querySelector(".p-badge");
        ((T.hidden = !b), (T.textContent = b > 9 ? "9+" : b), h.classList.toggle("on", h.dataset.nav === m));
      });
    }
    function y(t) {
      ((d = !!t.hub), (m = t.hub ? t.id : null), e.classList.toggle("show", d), a.classList.toggle("show", d), d && S());
    }
    function M(t, l) {
      if (!(s === null || s === i || !o)) {
        if (l) s = i;
        else {
          const h = i - s,
            b = Math.max(1, Math.abs(h) * Math.min(1, t * 6));
          s = Math.abs(h) <= b ? i : s + Math.sign(h) * b;
        }
        o.textContent = fmt(Math.round(s));
      }
    }
    return {
      init: v,
      refresh: S,
      show: y,
      update: M,
      get visible() {
        return d;
      },
    };
  })();
