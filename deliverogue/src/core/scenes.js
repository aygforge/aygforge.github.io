const SCENE_MS = { hub: 280, back: 300, boot: 700, launch: 500, result: 600, fade: 260 };
export const SceneManager = (() => {
    const e = {},
      a = [];
    let s = null,
      i = null,
      o = null,
      d = null,
      m = null,
      R = null,
      v = !1,
      f = -1 / 0,
      S = () => !1,
      y = { onSceneChange: () => {} };
    function M(...ee) {
      ee.forEach((ce) => {
        e[ce.id] = ce;
      });
    }
    function t(ee, ce, Q = {}) {
      ((s = ee), (i = ce), Q.reducedMotion && (S = Q.reducedMotion), Q.onSceneChange && (y.onSceneChange = Q.onSceneChange));
    }
    function l(ee, ce) {
      const Q = [],
        ne = new Set(),
        le = new Set();
      let be = !1;
      return {
        id: ee,
        root: ce,
        params: {},
        get alive() {
          return !be;
        },
        on(Pe, Te, U, H) {
          (Pe.addEventListener(Te, U, H), Q.push(() => Pe.removeEventListener(Te, U, H)));
        },
        timeout(Pe, Te) {
          const U = setTimeout(() => {
            (ne.delete(U), be || Pe());
          }, Te);
          return (ne.add(U), U);
        },
        interval(Pe, Te) {
          const U = setInterval(() => {
            be || Pe();
          }, Te);
          return (le.add(U), U);
        },
        dispose() {
          ((be = !0), Q.splice(0).forEach((Pe) => Pe()), ne.forEach(clearTimeout), le.forEach(clearInterval), ne.clear(), le.clear());
        },
      };
    }
    function h(ee, ce, Q) {
      return Q.kind
        ? Q.kind
        : ee
          ? ce.id === "FightScene"
            ? "launch"
            : ce.id === "RunSummary"
              ? "result"
              : ee.hub && ce.hub
                ? (ce.navIndex ?? 0) >= (ee.navIndex ?? 0)
                  ? "hub"
                  : "back"
                : "fade"
          : "boot";
    }
    function b(ee) {
      i && i.classList.toggle("on", ee);
    }
    function T(ee, ce = {}, Q = {}) {
      const ne = e[ee];
      if (!ne) return (console.error("[SceneManager] unknown scene", ee), !1);
      if (v || (ee === m && !Q.force)) return !1;
      const le = performance.now();
      if (!Q.force && le - f < 180) return !1;
      f = le;
      const be = o,
        Ae = d,
        Pe = Ae && Ae.root,
        Te = h(be, ne, Q),
        U = S() ? 0 : SCENE_MS[Te] || SCENE_MS.fade,
        H = document.createElement("section");
      ((H.className = "scene scene-" + ee), (H.dataset.scene = ee), s.appendChild(H));
      const L = l(ee, H);
      ((L.params = ce), (v = !0), b(!0), (R = be ? be.canvas : null), (o = ne), (d = L), (m = ee));
      try {
        ne.enter(L, ce);
      } catch (x) {
        console.error("[SceneManager] enter failed", ee, x);
      }
      (y.onSceneChange(ne, be), a.forEach((x) => x(ee, be && be.id)));
      const F = () => {
        if (be) {
          try {
            be.exit && be.exit(Ae);
          } catch (x) {
            console.error("[SceneManager] exit failed", be.id, x);
          }
          (Ae.dispose(), Pe.remove());
        }
        (H.classList.remove("t-in", "t-" + Te), (R = null), (v = !1), b(!1));
      };
      return U <= 0
        ? (F(), !0)
        : (H.style.setProperty("--t", U + "ms"),
          H.classList.add("t-in", "t-" + Te),
          Pe && (Pe.style.setProperty("--t", U + "ms"), Pe.classList.add("t-out", "t-" + Te)),
          setTimeout(F, U + 20),
          !0);
    }
    function O() {
      return v || !o ? !1 : o.back && o.back(d) ? !0 : o.hub && m !== "MainMenu" ? T("MainMenu") : !1;
    }
    function V(ee) {
      o && o.update && o.update(ee, d);
    }
    function Z() {
      o && o.refresh && o.refresh(d);
    }
    return {
      register: M,
      init: t,
      go: T,
      back: O,
      update: V,
      refresh: Z,
      onChange(ee) {
        a.push(ee);
      },
      get current() {
        return m;
      },
      get scene() {
        return o;
      },
      get ctx() {
        return d;
      },
      get transitioning() {
        return v;
      },
      get ids() {
        return Object.keys(e);
      },
      get canvasModes() {
        const ee = new Set();
        return (o && o.canvas && ee.add(o.canvas), v && R && ee.add(R), ee);
      },
      DUR: SCENE_MS,
    };
  })();
