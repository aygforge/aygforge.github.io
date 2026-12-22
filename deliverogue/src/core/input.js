import { VIEW_W } from "./util.js";
import { Save } from "./save.js";
import { View } from "./state.js";
import { Audio } from "./audio.js";

export const Input = (() => {
    const e = { active: !1, id: null, bx: 0, by: 0, kx: 0, ky: 0, dx: 0, dy: 0 },
      a = { active: !1, id: null, tap: !1, key: !1 },
      s = {};
    let i = !1,
      o = null;
    const d = 50,
      m = 36,
      R = () => {
        try {
          return Save.data.settings;
        } catch {
          return {};
        }
      },
      v = () => d * (R().joySize || 1),
      f = () => m * (R().fireSize || 1);
    function S() {
      const Q = v();
      return { x: R().leftHanded ? VIEW_W - Q - 26 : Q + 26, y: View.h - Q - 58 };
    }
    function y() {
      const Q = f();
      return { x: R().leftHanded ? Q + 30 : VIEW_W - Q - 30, y: View.h - Q - 66 };
    }
    function M(Q) {
      if ((Audio.init(), !i)) return;
      const ne = o(Q.clientX, Q.clientY),
        le = S(),
        be = y(),
        Ae = Math.hypot(ne.x - le.x, ne.y - le.y),
        Pe = Math.hypot(ne.x - be.x, ne.y - be.y);
      if (!a.active && Pe <= f() * 1.45 && (Pe < Ae || e.active)) {
        ((a.active = !0), (a.id = Q.pointerId), (a.tap = !0));
        try {
          Q.target.setPointerCapture(Q.pointerId);
        } catch {}
        Q.preventDefault();
        return;
      }
      if (!e.active && Ae <= v() * 1.7) {
        ((e.active = !0), (e.id = Q.pointerId), (e.bx = le.x), (e.by = le.y), (e.kx = ne.x), (e.ky = ne.y), (e.dx = e.dy = 0));
        try {
          Q.target.setPointerCapture(Q.pointerId);
        } catch {}
        (Q.preventDefault(), t(Q));
      }
    }
    function t(Q) {
      if (!e.active || Q.pointerId !== e.id) return;
      const ne = o(Q.clientX, Q.clientY),
        le = S(),
        be = v();
      ((e.bx = le.x), (e.by = le.y));
      const Ae = ne.x - e.bx,
        Pe = ne.y - e.by;
      ((e.kx = ne.x), (e.ky = ne.y));
      const Te = Math.hypot(Ae, Pe) / be,
        U = 0.12;
      if (Te < U) e.dx = e.dy = 0;
      else {
        const H = Math.atan2(Pe, Ae),
          L = Math.min(1, ((Te - U) / (1 - U)) * 1.15);
        ((e.dx = Math.cos(H) * L), (e.dy = Math.sin(H) * L));
      }
      Q.preventDefault();
    }
    function l(Q) {
      (e.active && Q.pointerId === e.id && h(), a.active && Q.pointerId === a.id && b());
    }
    function h() {
      ((e.active = !1), (e.id = null), (e.dx = e.dy = 0));
    }
    function b() {
      ((a.active = !1), (a.id = null), (a.tap = !1));
    }
    function T() {
      (h(), b(), (a.key = !1));
    }
    function O() {
      T();
      for (const Q in s) s[Q] = !1;
    }
    function V(Q, ne) {
      ((o = ne),
        Q.addEventListener("pointerdown", M, { passive: !1 }),
        Q.addEventListener("pointermove", t, { passive: !1 }),
        Q.addEventListener("pointerup", l),
        Q.addEventListener("pointercancel", l),
        Q.addEventListener("lostpointercapture", l),
        window.addEventListener("keydown", (le) => {
          const be = le.key.toLowerCase();
          ((s[be] = !0),
            ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(be) && le.preventDefault(),
            be === " " && i && !le.repeat && ((a.key = !0), (a.tap = !0)),
            be === "escape" && Input.onEscape && Input.onEscape(),
            Audio.init());
        }),
        window.addEventListener("keyup", (le) => {
          const be = le.key.toLowerCase();
          ((s[be] = !1), be === " " && (a.key = !1));
        }),
        window.addEventListener("blur", O));
    }
    function Z() {
      if (!i) return { x: 0, y: 0 };
      let Q = 0,
        ne = 0;
      if (((s.a || s.arrowleft) && (Q -= 1), (s.d || s.arrowright) && (Q += 1), (s.w || s.arrowup) && (ne -= 1), (s.s || s.arrowdown) && (ne += 1), Q || ne)) {
        const le = Math.hypot(Q, ne);
        return { x: Q / le, y: ne / le };
      }
      return { x: e.dx, y: e.dy };
    }
    function ee() {
      const Q = i && a.tap;
      return ((a.tap = !1), Q);
    }
    function ce() {
      return i && (a.active || a.key);
    }
    return {
      attach: V,
      vec: Z,
      reset: O,
      joy: e,
      fire: a,
      center: S,
      fireCenter: y,
      takeFireTap: ee,
      fireHeld: ce,
      onEscape: null,
      get R() {
        return v();
      },
      get FR() {
        return f();
      },
      get opacity() {
        return R().ctrlOpacity || 1;
      },
      set enabled(Q) {
        ((i = Q), Q || T());
      },
      get enabled() {
        return i;
      },
    };
  })();
