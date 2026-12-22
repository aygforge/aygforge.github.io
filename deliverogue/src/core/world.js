import { Art, TT } from "../render/facade.js";
import { CONFIG } from "../data/world.js";
import { COLS, Ga, TILE, clamp } from "./util.js";
import { Nav } from "./nav.js";
import { SEGMENTS } from "../data/maps.js";

export const MapBuilder = (() => {
    const e = {
        "#": TT.WALL,
        C: TT.COUNTER,
        M: TT.MACHINE,
        T: TT.TABLE,
        B: TT.BOX,
        P: TT.PLANT,
        V: TT.VENT,
        s: TT.SPILL,
        z: TT.SAFE,
        g: TT.GRATE,
        D: TT.DROP,
        K: TT.SAFE,
        H: TT.SAFE,
      },
      a = (v) => !/^(START|END_|CHECK|CUSTOMER|BOSS_)/.test(v);
    function s(v, f) {
      return f === 1 ? v.map((S) => S.split("").reverse().join("")) : f === 2 ? v.slice().reverse() : v;
    }
    function i(v, f, S) {
      if (S && f != null) {
        const M = Ga((f ^ 1313689165) >>> 0);
        return v.layout.map(([t, l]) => (l && a(t) ? 1 + Math.floor(M.next() * 2) : 0));
      }
      if (f == null || !CONFIG.routeVariants || (v.local || v.n) < CONFIG.variantFromChapter) return v.layout.map(() => 0);
      const y = Ga((f ^ 2779115533) >>> 0);
      return v.layout.map(([M, t]) => (t && a(M) ? Math.floor(y.next() * 3) : 0));
    }
    function o(v, f = {}) {
      const S = f.variants || i(v, f.seed, f.nm);
      if (f.seed != null && !f.variants && S.some(Boolean)) {
        try {
          const O = o(v, { variants: S }),
            V = d(O);
          if (V.ok) return O;
          console.warn("[MapBuilder] variant layout failed validation, using canonical", v.id, V.errors);
        } catch (O) {
          console.warn("[MapBuilder] variant build failed, using canonical", v.id, O.message);
        }
        return o(v, { variants: v.layout.map(() => 0) });
      }
      const y = [],
        M = [];
      v.layout.forEach(([O, V], Z) => {
        const ee = SEGMENTS[O];
        if (!ee) throw new Error("Unknown segment " + O);
        const ce = s(ee, S[Z] || 0),
          Q = y.length;
        (ce.forEach((ne) => {
          if (ne.length !== COLS) throw new Error(`Segment ${O} row width ${ne.length}`);
          y.push(ne);
        }),
          M.push({ name: O, idx: Z, r0: Q, r1: y.length, variant: S[Z] || 0, enemies: V.split(/\s+/).filter(Boolean), slots: [], eslots: [], floor: [] }));
      });
      const t = y.length,
        l = {
          ch: v,
          rows: t,
          h: t * TILE,
          tile: new Uint8Array(t * COLS),
          flag: new Uint8Array(t * COLS),
          ventDir: new Int8Array(t * COLS),
          block: new Uint8Array(t * COLS),
          rowStyle: new Uint8Array(t),
          rowSeg: new Int16Array(t),
          segs: M,
          variants: S,
          jets: [],
          grates: [],
          carts: [],
          heals: [],
          pickup: null,
          start: null,
          drop: null,
          drops: [],
          checkpoint: null,
          gates: { entry: [], exit: [], entryRow: -1, exitRow: -1 },
          arena: null,
          chunks: new Map(),
        };
      M.forEach((O) => {
        for (let V = O.r0; V < O.r1; V++) ((l.rowSeg[V] = O.idx), (l.rowStyle[V] = (O.idx + v.n) % 3));
      });
      const h = {};
      for (let O = 0; O < t; O++)
        for (let V = 0; V < COLS; V++) {
          const Z = y[O][V],
            ee = O * COLS + V,
            ce = V * TILE + TILE / 2,
            Q = O * TILE + TILE / 2,
            ne = M[l.rowSeg[O]];
          switch (((l.tile[ee] = e[Z] !== void 0 ? e[Z] : TT.FLOOR), Z)) {
            case "U":
              l.pickup = { x: ce, y: Q };
              break;
            case "@":
              l.start = { x: ce, y: Q };
              break;
            case "H":
              l.heals.push({ x: ce, y: Q, used: !1 });
              break;
            case "K":
              l.checkpoint = { x: ce, y: Q, row: O, used: !1 };
              break;
            case "e":
              ne.slots.push({ x: ce, y: Q });
              break;
            case "E":
              ne.eslots.push({ x: ce, y: Q });
              break;
            case "m":
              l.carts.push({ x: ce, y: Q, row: O });
              break;
            case "r":
              l.flag[ee] |= 1;
              break;
            case "q":
              l.flag[ee] |= 2;
              break;
            case "g":
              l.grates.push({ x: ce, y: Q, r: 22 });
              break;
            case "x":
              (l.gates.exit.push(ee), (l.gates.exitRow = O));
              break;
            case "y":
              (l.gates.entry.push(ee), (l.gates.entryRow = O));
              break;
            case "D": {
              const le = (h[ne.idx] = h[ne.idx] || { c0: 99, r0: 1e9, c1: -1, r1: -1, seg: ne.idx });
              ((le.c0 = Math.min(le.c0, V)), (le.r0 = Math.min(le.r0, O)), (le.c1 = Math.max(le.c1, V)), (le.r1 = Math.max(le.r1, O)));
              break;
            }
          }
          l.tile[ee] === TT.FLOOR && Z !== "@" && Z !== "U" && Z !== "x" && Z !== "y" && ne.floor.push({ x: ce, y: Q, c: V, r: O });
        }
      const b = Object.values(h).sort((O, V) => V.r0 - O.r0);
      if (!l.pickup || !l.start || !b.length) throw new Error("Chapter " + v.n + " missing pickup/start/drop");
      if (
        ((l.drops = b.map((O, V) => ({
          x0: O.c0 * TILE,
          y0: O.r0 * TILE,
          x1: (O.c1 + 1) * TILE,
          y1: (O.r1 + 1) * TILE,
          cx: ((O.c0 + O.c1 + 1) * TILE) / 2,
          cy: ((O.r0 + O.r1 + 1) * TILE) / 2,
          c0: O.c0,
          c1: O.c1,
          r0: O.r0,
          r1: O.r1,
          seg: O.seg,
          idx: V,
          final: V === b.length - 1,
          done: !1,
        }))),
        (l.drop = l.drops[0]),
        l.gates.entry.length)
      ) {
        const O = M[l.rowSeg[l.gates.entryRow]];
        l.arena = { seg: O.idx, top: (l.gates.exitRow + 1) * TILE, bottom: l.gates.entryRow * TILE, left: 2 * TILE, right: (COLS - 2) * TILE, cx: (COLS * TILE) / 2 };
      }
      Nav.setWorld(l);
      for (let O = 0; O < t; O++)
        for (let V = 0; V < COLS; V++) {
          if (l.tile[O * COLS + V] !== TT.VENT) continue;
          const Z = Nav.isSolidT(Nav.tileAt(V + 1, O)) ? -1 : 1;
          l.ventDir[O * COLS + V] = Z;
          let ee = V + Z;
          for (; !Nav.isSolidT(Nav.tileAt(ee, O)) && ee >= 0 && ee < COLS; ) ee += Z;
          const ce = Z > 0 ? (V + 1) * TILE : (ee + 1) * TILE,
            Q = Z > 0 ? ee * TILE : V * TILE;
          l.jets.push({ x0: ce, x1: Q, y: O * TILE + TILE / 2, dir: Z, vx: Z > 0 ? (V + 1) * TILE : V * TILE });
        }
      (l.carts.forEach((O) => {
        const V = Math.floor(O.x / TILE);
        let Z = V,
          ee = V;
        for (; !Nav.isSolidT(Nav.tileAt(Z - 1, O.row)); ) Z--;
        for (; !Nav.isSolidT(Nav.tileAt(ee + 1, O.row)); ) ee++;
        ((O.minX = Z * TILE + 21), (O.maxX = (ee + 1) * TILE - 21), (O.x = clamp(O.x, O.minX, O.maxX)));
      }),
        l.drops.forEach((O) => {
          const V = [];
          for (let Z = O.r0; Z <= O.r1; Z++) for (let ee = O.c0; ee <= O.c1; ee++) V.push([ee, Z]);
          O.field = Nav.bfs(V, !1);
        }),
        (l.dropField = l.drops[0].field),
        (l.pickField = Nav.bfs([[Math.floor(l.pickup.x / TILE), Math.floor(l.pickup.y / TILE)]], !1)));
      let T = Nav.fieldAt(l.drops[0].field, l.pickup.x, l.pickup.y);
      for (let O = 1; O < l.drops.length; O++) T += Nav.fieldAt(l.drops[O].field, l.drops[O - 1].cx, l.drops[O - 1].cy);
      return (
        (l.pathLen = T),
        l.gates.exit.forEach((O) => {
          l.block[O] = 1;
        }),
        l
      );
    }
    function d(v) {
      const f = [],
        S = (y, M, t) => Nav.fieldAt(y, M, t);
      (S(v.pickField, v.start.x, v.start.y) >= 0 || f.push("pickup unreachable"),
        S(v.drops[0].field, v.pickup.x, v.pickup.y) > 0 || f.push("drop 1 unreachable"));
      for (let y = 1; y < v.drops.length; y++) S(v.drops[y].field, v.drops[y - 1].cx, v.drops[y - 1].cy) > 0 || f.push("drop " + (y + 1) + " unreachable");
      return (
        v.checkpoint && !(S(v.drops[v.drops.length - 1].field, v.checkpoint.x, v.checkpoint.y) >= 0) && f.push("checkpoint unreachable"),
        v.segs.forEach((y) => {
          y.enemies.length && y.slots.length + y.eslots.length + y.floor.length < y.enemies.length && f.push("spawn clearance " + y.name);
        }),
        v.arena && !(v.gates.entry.length && v.gates.exit.length) && f.push("arena gates"),
        { ok: !f.length, errors: f }
      );
    }
    const m = 16;
    function R(v, f) {
      let S = v.chunks.get(f);
      return (S || ((S = Art.renderChunk(v, f * m, Math.min(v.rows, (f + 1) * m))), v.chunks.set(f, S)), S);
    }
    return { build: o, chunk: R, CH_ROWS: m, validateWorld: d, chooseVariants: i, variantRows: s };
  })();
