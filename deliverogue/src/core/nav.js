import { TT } from "../render/facade.js";
import { COLS, TAU, TILE, dist } from "./util.js";

export const Nav = (() => {
    let e = null;
    const a = (t) => t >= TT.WALL && t <= TT.VENT;
    function s(t) {
      e = t;
    }
    function i(t, l) {
      if (t < 0 || t >= COLS || l < 0 || l >= e.rows) return TT.WALL;
      const h = l * COLS + t;
      return e.block && e.block[h] ? TT.WALL : e.tile[h];
    }
    function o(t, l, h) {
      const b = i(t, l);
      return a(b) || (h && b === TT.SAFE);
    }
    function d(t, l, h, b) {
      const T = Math.floor((t - h) / TILE),
        O = Math.floor((t + h - 0.001) / TILE),
        V = Math.floor((l - h) / TILE),
        Z = Math.floor((l + h - 0.001) / TILE);
      for (let ee = V; ee <= Z; ee++) for (let ce = T; ce <= O; ce++) if (o(ce, ee, b)) return !0;
      return !1;
    }
    function m(t, l, h, b, T) {
      let O = !1,
        V = !1;
      const Z = Math.max(1, Math.ceil(Math.max(Math.abs(l), Math.abs(h)) / 4)),
        ee = l / Z,
        ce = h / Z;
      for (let Q = 0; Q < Z; Q++) {
        if (ee) {
          const ne = t.x;
          if (((t.x += ee), d(t.x, t.y, t.half, b))) {
            if (ee > 0) {
              const le = Math.floor((t.x + t.half) / TILE);
              t.x = Math.max(ne, le * TILE - t.half - 0.01);
            } else {
              const le = Math.floor((t.x - t.half) / TILE);
              t.x = Math.min(ne, (le + 1) * TILE + t.half + 0.01);
            }
            (d(t.x, t.y, t.half, b) && (t.x = ne), (O = !0), T && Math.abs(ce) < Math.abs(ee) * 0.5 && R(t, ee, 0, b));
          }
        }
        if (ce) {
          const ne = t.y;
          if (((t.y += ce), d(t.x, t.y, t.half, b))) {
            if (ce > 0) {
              const le = Math.floor((t.y + t.half) / TILE);
              t.y = Math.max(ne, le * TILE - t.half - 0.01);
            } else {
              const le = Math.floor((t.y - t.half) / TILE);
              t.y = Math.min(ne, (le + 1) * TILE + t.half + 0.01);
            }
            (d(t.x, t.y, t.half, b) && (t.y = ne), (V = !0), T && Math.abs(ee) < Math.abs(ce) * 0.5 && R(t, 0, ce, b));
          }
        }
      }
      return (d(t.x, t.y, t.half, b) && v(t, b), { hx: O, hy: V });
    }
    function R(t, l, h, b) {
      for (let T = 1; T <= 7; T++)
        for (const O of [1, -1]) {
          const V = h ? O * T : 0,
            Z = l ? O * T : 0;
          if (!d(t.x + V + l, t.y + Z + h, t.half, b) && !d(t.x + V, t.y + Z, t.half, b)) {
            ((t.x += Math.sign(V) * Math.min(1.2, Math.abs(V))), (t.y += Math.sign(Z) * Math.min(1.2, Math.abs(Z))));
            return;
          }
        }
    }
    function v(t, l) {
      for (let h = 2; h <= 40; h += 2)
        for (let b = 0; b < 8; b++) {
          const T = t.x + Math.cos((b / 8) * TAU) * h,
            O = t.y + Math.sin((b / 8) * TAU) * h;
          if (!d(T, O, t.half, l)) {
            ((t.x = T), (t.y = O));
            return;
          }
        }
    }
    function f(t, l, h, b) {
      const T = dist(t, l, h, b),
        O = Math.ceil(T / 6);
      for (let V = 1; V < O; V++) {
        const Z = V / O,
          ee = t + (h - t) * Z,
          ce = l + (b - l) * Z;
        if (a(i(Math.floor(ee / TILE), Math.floor(ce / TILE)))) return !1;
      }
      return !0;
    }
    function S(t, l, h = 9999, b = null) {
      const T = e.rows * COLS,
        O = b || new Int16Array(T);
      O.fill(-1);
      const V = new Int32Array(T);
      let Z = 0,
        ee = 0;
      for (const [ce, Q] of t) {
        if (ce < 0 || ce >= COLS || Q < 0 || Q >= e.rows) continue;
        const ne = Q * COLS + ce;
        O[ne] === -1 && ((O[ne] = 0), (V[ee++] = ne));
      }
      for (; Z < ee; ) {
        const ce = V[Z++],
          Q = ce % COLS,
          ne = (ce - Q) / COLS,
          le = O[ce];
        le >= h ||
          (Q > 0 && O[ce - 1] === -1 && !o(Q - 1, ne, l) && ((O[ce - 1] = le + 1), (V[ee++] = ce - 1)),
          Q < COLS - 1 && O[ce + 1] === -1 && !o(Q + 1, ne, l) && ((O[ce + 1] = le + 1), (V[ee++] = ce + 1)),
          ne > 0 && O[ce - COLS] === -1 && !o(Q, ne - 1, l) && ((O[ce - COLS] = le + 1), (V[ee++] = ce - COLS)),
          ne < e.rows - 1 && O[ce + COLS] === -1 && !o(Q, ne + 1, l) && ((O[ce + COLS] = le + 1), (V[ee++] = ce + COLS)));
      }
      return O;
    }
    function y(t, l, h) {
      const b = Math.floor(l / TILE),
        T = Math.floor(h / TILE),
        O = T * COLS + b;
      if (b < 0 || b >= COLS || T < 0 || T >= e.rows) return null;
      let V = t[O] >= 0 ? t[O] : 9999,
        Z = 0,
        ee = 0,
        ce = !1;
      for (let be = -1; be <= 1; be++)
        for (let Ae = -1; Ae <= 1; Ae++) {
          if (!Ae && !be) continue;
          const Pe = b + Ae,
            Te = T + be;
          if (Pe < 0 || Pe >= COLS || Te < 0 || Te >= e.rows) continue;
          const U = t[Te * COLS + Pe];
          if (U < 0 || (Ae && be && (t[T * COLS + Pe] < 0 || t[Te * COLS + b] < 0))) continue;
          const H = U + (Ae && be ? 0.4 : 0);
          H < V && ((V = H), (Z = Ae), (ee = be), (ce = !0));
        }
      if (!ce) return null;
      const Q = (b + Z) * TILE + TILE / 2,
        ne = (T + ee) * TILE + TILE / 2,
        le = Math.hypot(Q - l, ne - h) || 1;
      return { x: (Q - l) / le, y: (ne - h) / le };
    }
    function M(t, l, h) {
      const b = Math.floor(l / TILE),
        T = Math.floor(h / TILE);
      return b < 0 || b >= COLS || T < 0 || T >= e.rows ? -1 : t[T * COLS + b];
    }
    return { setWorld: s, tileAt: i, solid: o, blocked: d, move: m, los: f, bfs: S, flowDir: y, fieldAt: M, unstick: v, isSolidT: a };
  })();
