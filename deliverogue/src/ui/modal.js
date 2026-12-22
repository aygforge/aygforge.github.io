import { Save } from "../core/save.js";
import { Audio } from "../core/audio.js";
import { txt } from "../core/i18n.js";
import { Er } from "../core/fx.js";
import { icon } from "./icons.js";

export const Modal = (() => {
    let e,
      a,
      s = null,
      i = null,
      o = null,
      d = null,
      m = 0;
    function R(h, b) {
      ((e = h), (a = b), e.addEventListener("click", t));
    }
    function v(h, b, T = "") {
      ((e.innerHTML = `<div class="mbox ${T}">${h}</div>`), e.classList.add("open"), (s = b));
    }
    function f() {
      (e.classList.remove("open"), (e.innerHTML = ""), (s = null), (i = null), (o = null));
    }
    function S(h, b, T, { onCancel: O = null, danger: V = !0, sub: Z = "" } = {}) {
      (v(
        `<h2 class="ask">${icon(V ? "warn" : "info")}<span>${h}</span></h2>${Z ? `<div class="sub">${Z}</div>` : ""}<div class="row"><button class="btn alt" data-a="cancel">${txt("s_cancel")}</button><button class="btn ${V ? "red" : "mint"}" data-a="confirm">${b}</button></div>`,
        "confirm",
        "ask-box",
      ),
        (i = T),
        (o = O));
    }
    function y(h, ic) {
      for (; a.children.length >= 3; ) a.firstChild.remove();
      const b = document.createElement("div");
      ((b.className = "toast"), (b.textContent = h), ic && b.insertAdjacentHTML("afterbegin", icon(ic)), a.appendChild(b), setTimeout(() => b.remove(), 3200));
    }
    function M(h, b) {
      const T = Save.data;
      return (
        (T.settings[h] = !T.settings[h]),
        Save.write(),
        Audio.apply(),
        h === "vibe" && T.settings.vibe && Er.buzz(30),
        b && b.classList.toggle("on", T.settings[h]),
        T.settings[h]
      );
    }
    function t(h) {
      const b = h.target.closest("[data-a]");
      if (!b || b.disabled) return;
      const T = performance.now();
      if (T - m < 250) return;
      ((m = T), Audio.init(), Audio.play("click"));
      const O = b.dataset.a;
      if (O === "confirm") {
        const V = i;
        (f(), V && V());
        return;
      }
      if (O === "cancel") {
        const V = o;
        (f(), V && V());
        return;
      }
      if (O === "tog") {
        M(b.dataset.k, b);
        return;
      }
      d && d(O, b);
    }
    function l() {
      if (!s) return !1;
      if (s === "confirm") {
        const h = o;
        return (f(), h && h(), !0);
      }
      return d ? d("__back", null) !== !1 : !0;
    }
    return {
      init: R,
      open: v,
      close: f,
      confirm: S,
      toast: y,
      toggleSetting: M,
      back: l,
      setHandler(h) {
        d = h;
      },
      get kind() {
        return s;
      },
    };
  })();
