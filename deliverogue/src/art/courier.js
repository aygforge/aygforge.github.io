/*
 * CourierArt + CosmeticArt – rider, scooter, delivery box and POS terminal.
 * Six skins share one rig but have their own helmet, outfit, scooter bodywork and box construction.
 * Views: down (front), up (back), right, left. Left is NOT a mirrored right view: the POS terminal stays in the
 * rider's right hand, the exhaust stays on the scooter's right side and box logos never flip.
 */
import { Pix, cache, TAU, sin, cos, abs, max, min, lerp, clamp, ease, hash, round, floor } from "./engine.js";
import { eye, mouth } from "./anim.js";

export const COURIER_STATES = { idle: [6, 9], start: [4, 14], ride: [8, 14], fast: [8, 20], brake: [4, 12], turnL: [6, 14], turnR: [6, 14], skid: [6, 16], hurt: [3, 14], pickup: [6, 10], heal: [6, 10], success: [8, 10], critical: [8, 12], defeat: [8, 7] };
const K = {
  SKIN_DEFAULT: { jk: "#e2553f/c", jk2: "#b23a2c/c", tr: "#fff1dc", pt: "#3b3f58/c", gl: "#2c3350/l", sh: "#262b40/l", he: "#f4c542/l", he2: "#c9952a/l", vis: "#5cc4f2/g", mo: "#3b82c4/l", mo2: "#24578a/l", met: "#b9c4d2/x", bx: "#f08a2c/l", bx2: "#b5601a/l", seat: "#3a2c34/c", skin: "#f2b98a", ex: "#aab4c4/x" },
  SKIN_COFFEE: { jk: "#7b4a2e/l", jk2: "#55301b/l", tr: "#f3dfb8", pt: "#3a2a22/c", gl: "#4a2c1c/l", sh: "#2c1c16/l", he: "#6b3f26/l", he2: "#4a2a18/l", vis: "#ffc15a/g", mo: "#ead9b5/l", mo2: "#8a5a38/l", met: "#d9a441/x", bx: "#8a4f2c/w", bx2: "#d9a441/x", seat: "#5a3420/l", skin: "#e8ab7c", ex: "#d9a441/x" },
  SKIN_FARMER: { jk: "#c23f34/k", jk2: "#8f2a26/k", tr: "#f6e7b4", pt: "#41699c/c", gl: "#c79a5e/c", sh: "#6b4426/l", he: "#eac968/w", he2: "#c23f34/c", vis: "#e8f3d0/g", mo: "#4f9a3e/l", mo2: "#f2c83c/l", met: "#8d97a3/x", bx: "#b8834a/w", bx2: "#80552a/w", seat: "#e0b23a/l", skin: "#eeb084", ex: "#59606b/x" },
  SKIN_HAZARDOUS: { jk: "#f5c518/l", jk2: "#c79708/l", tr: "#2b2f3a", pt: "#f5c518/l", gl: "#2f8f5a/g", sh: "#2f8f5a/g", he: "#f5c518/l", he2: "#c79708/l", vis: "#9be86a/g", mo: "#5b6472/x", mo2: "#f5c518/l", met: "#9aa4b2/x", bx: "#8791a0/x", bx2: "#ff7a1a/l", seat: "#23262f/c", skin: "#e8b48c", ex: "#ff7a1a/l" },
  SKIN_MONSTERTR: { jk: "#7a49b8/h", jk2: "#57308c/h", tr: "#ffd23f", pt: "#3d2a5e/h", gl: "#54c46a/g", sh: "#54c46a/g", he: "#8e57d0/h", he2: "#5d3596/h", vis: "#ffd23f/g", mo: "#3fae5c/g", mo2: "#2a7a48/g", met: "#e9e2cf/l", bx: "#a83a6a/h", bx2: "#ffe9c8/l", seat: "#3d2a5e/h", skin: "#f0b68a", ex: "#e9e2cf/l" },
  SKIN_NEON: { jk: "#262b48/l", jk2: "#1a1d34/l", tr: "#27e0ff", pt: "#1c2038/l", gl: "#ff3fa4/l", sh: "#e8ecff/l", he: "#2e3560/x", he2: "#1a1f3a/x", vis: "#27e0ff/e", mo: "#3a2f78/x", mo2: "#ff3fa4/e", met: "#7f8ad0/x", bx: "#232a52/x", bx2: "#27e0ff/e", seat: "#14172a/c", skin: "#e8b48c", ex: "#ff3fa4/e" },
};
export const SKINS = Object.keys(K);
const plain = (m) => m.split("/")[0];

/* ---------- parts ---------- */
function wheel(p, S, k, x, y, r, a, o = {}) {
  const neon = S === "SKIN_NEON", mon = S === "SKIN_MONSTERTR";
  const id = p.ell(x, y, r, r, neon ? "#171a30/l" : "#2b2a35/c", { f: 0.4, t: 0.2 });
  p.ell(x, y, r - 1.9, r - 1.9, neon ? "#27e0ff/e" : mon ? "#ffd23f/l" : S === "SKIN_COFFEE" ? "#efe0c0/l" : S === "SKIN_FARMER" ? "#f2c83c/l" : k.met, { on: id, sh: 0 });
  if (r > 3.4) for (let i = 0; i < 2; i++) { const b = a + (i * Math.PI) / 2; p.line(x - cos(b) * (r - 2.4), y - sin(b) * (r - 2.4), x + cos(b) * (r - 2.4), y + sin(b) * (r - 2.4), neon ? "#e9fbff" : "#4a4654", { on: id }); }
  p.px(x - 0.4, y - 0.4, neon ? "#ffffff" : "#efe9f5");
  if (neon) p.glow(x, y, r * 2, "#27e0ff", 0.35);
}
const LOGO = { SKIN_DEFAULT: [["###.", "#..#", "#..#", "#..#", "###."], "#fff1dc"], SKIN_COFFEE: [[".....", "####.", "#####", "####.", ".##.."], "#3a2116"], SKIN_FARMER: [["..#..", ".###.", "#####", "..#..", "..#.."], "#4f9a3e"], SKIN_NEON: [["#...", ".#..", "..#.", ".#..", "#..."], "#eafcff"] };
function logo(p, S, x, y) { const L = LOGO[S]; if (!L) return; const [X, Y] = p.at(x, y); p.push(); p.m = [1, 0, 0, 1, X, Y]; p.map(0, 0, L[0], { "#": L[1] }); p.pop(); }
/** Delivery box. View side/back/front, centre x,y. dmg 0..3 shows the real package state. */
function box(p, S, k, view, x, y, Q) {
  if (Q.pkg < 0) { rack(p, k, x, y + 6, view); return; }
  const w = view === "side" ? 15 : 18, h = 14, d = Q.pkg, wob = d > 0 && Q.f & 1 ? 0.5 : 0;
  p.push().tr(x, y + wob).rot(d === 2 ? 0.05 : d === 3 ? 0.1 : 0);
  let id;
  switch (S) {
    case "SKIN_COFFEE": id = p.box(0, 0, w, h + 1, k.bx, { r: 3.5, cyl: "x" }); for (const yy of [-5, 4.5]) p.box(0, yy, w + 0.8, 2, k.bx2, { on: id, sh: 1 }); p.box(0, -7.5, w - 4, 2, "#5a3420/w", { r: 1 }); p.ell(0, -0.4, 4.4, 3.6, "#f3dfb8/c", { on: id }); break;
    case "SKIN_FARMER": id = p.box(0, 0.5, w + 1, h - 1, k.bx, { r: 0.6, bv: 1 }); for (const yy of [-2.2, 2]) p.line(-w / 2, yy, w / 2, yy, "#6b4522", { on: id }); for (const xx of [-w / 2 + 1.5, w / 2 - 1.5]) p.box(xx, 0.5, 2, h - 1, k.bx2, { on: id }); p.ell(-4.5, -7.2, 3, 2.8, "#e0402f/g"); p.ell(4.6, -7.4, 2.8, 2.6, "#f08a2c/l"); p.ell(0, -8.4, 3.2, 3, "#5fae46/f"); p.ell(0, 1, 4, 3.6, "#f6e7b4/c", { on: id }); break;
    case "SKIN_HAZARDOUS": id = p.box(0, 0, w + 1, h + 1, k.bx, { r: 2.4, bv: 2.2 }); p.box(0, 5, w, 2.6, "#23262f", { on: id, sh: 0 }); for (let i = -4; i < 5; i += 2) p.box(i * 2, 5, 2, 2.6, "#f5c518", { on: id, sh: 0 }); p.box(0, -8, 8, 2, k.bx2, { r: 1 }); p.poly([0, -5, 4.6, 2.2, -4.6, 2.2], "#ff9a1a/l", { on: id, sh: 0 }); p.map(0, -0.6, ["#", "#", ".", "#"], { "#": "#23262f" }); break;
    case "SKIN_MONSTERTR": { id = p.box(0, 0, w + 1, h + 1, k.bx, { r: 4, bv: 3.4 }); const op = Q.ride === "idle" ? 0 : (Q.f & 2) ? 1 : 0; p.box(0, 0.6, w - 1, 4 + op, "#3a1030", { on: id, sh: 0 }); for (let i = -3; i <= 3; i++) { p.poly([i * 2.4 - 1.2, -1.6, i * 2.4 + 1.2, -1.6, i * 2.4, 0.9], "#fff6e0", { on: id, sh: 0 }); p.poly([i * 2.4 - 1.2, 3, i * 2.4 + 1.2, 3, i * 2.4, 0.8 + op], "#fff6e0", { on: id, sh: 0 }); } eye(p, -3.4, -4.4, 3, "n", 1, { h: 3 }); eye(p, 3.6, -4.4, 3, "n", -1, { h: 3 }); p.poly([-6, -7, -8, -11, -3.6, -7.6], k.bx2); p.poly([6, -7, 8, -11, 3.6, -7.6], k.bx2); break; }
    case "SKIN_NEON": id = p.box(0, 0, w, h, k.bx, { r: 2, bv: 2 }); p.box(0, -5, w - 3, 1, k.bx2, { on: id, sh: 0 }); p.box(0, 5, w - 3, 1, "#ff3fa4/e", { on: id, sh: 0 }); p.box(-w / 2 + 1.5, 0, 1, h - 5, k.bx2, { on: id, sh: 0 }); p.box(w / 2 - 1.5, 0, 1, h - 5, k.bx2, { on: id, sh: 0 }); p.glow(0, 0, 12, "#27e0ff", 0.3); break;
    default: id = p.box(0, 0, w, h, k.bx, { r: 2, bv: 2 }); p.box(0, -5.4, w + 1, 3, k.bx2, { r: 1.2 }); p.box(0, 5.4, w, 1.4, "#fff1dc", { on: id, t: 0 }); if (view === "side") p.box(-6, 0, 1.4, 9, k.bx2, { on: id }); else { p.box(-7, 0.6, 1.4, 9, k.bx2, { on: id }); p.box(7, 0.6, 1.4, 9, k.bx2, { on: id }); }
  }
  if (S !== "SKIN_HAZARDOUS" && S !== "SKIN_MONSTERTR") logo(p, S, 0, 0.6);
  if (d > 0) { const c = "#2c1a1c"; p.line(-w / 2 + 2, -5, -1, -1, c, { on: id }); p.line(-1, -1, -3, 3, c, { on: id }); p.box(w / 2 - 4, -3, 5, 2, "#efe3c6", { on: id, sh: 0 }); }
  if (d > 1) { const c = "#2c1a1c"; p.line(w / 2 - 2, 5, 1, 1, c, { on: id }); p.line(1, 1, 3, -4, c, { on: id }); p.ell(-w / 2 + 3, 4.5, 2.6, 2, "#3a2220", { on: id, sh: 0 }); p.box(-3, 4, 6, 2, "#efe3c6", { on: id, sh: 0 }); }
  if (d > 2) { p.poly([w / 2 + 1, -h / 2 - 1, w / 2 - 5, -h / 2 - 1, w / 2 + 1, -h / 2 + 6], "#2a1716", { on: id, sh: 0 }); p.ell(w / 2 - 1, -h / 2 + 1, 1.6, 1.6, "#ffb43a/e"); }
  p.pop();
}
function rack(p, k, x, y, view) { p.box(x, y, view === "side" ? 13 : 14, 1.6, k.met, { r: 0.6 }); p.box(x - 5, y + 2, 1.4, 3, k.met); p.box(x + 5, y + 2, 1.4, 3, k.met); }

/** Head + helmet around local (0,0). */
function head(p, S, k, view, Q) {
  const hurt = Q.ride === "hurt" || Q.ride === "defeat", face = Q.face, side = view === "side", front = view === "front";
  // face
  if (view !== "back") { const fx = side ? 3.2 : 0; p.ell(fx, 1.4, side ? 5.8 : 6.6, 6, k.skin + "/m", { f: 0.35 }); }
  const lid = view === "back";
  switch (S) {
    case "SKIN_COFFEE": {
      const h = side ? p.poly([-8, 4.5, -8.6, -2, -5.5, -7.6, 0.5, -8.8, 6.4, -6.6, 7.6, -2.6, 2.6, -2.8, 0.4, 1, 0.2, 5.6, -4, 7], k.he, { sm: 1, puff: 4 }) : front ? p.poly([-8.4, 5, -8.8, -2, -5.6, -7.8, 0, -9, 5.6, -7.8, 8.8, -2, 8.4, 5, 6, 6, 5.8, -1.6, 0, -3.2, -5.8, -1.6, -6, 6], k.he, { sm: 1, puff: 3.4 }) : p.ell(0, -1, 8.8, 8.8, k.he, { n: 2.3 });
      p.curve(side ? -1 : 0, -8.6, side ? -4 : 0, -4, side ? -4 : 0, 6, 0.6, 0.6, k.he2, { on: h });
      if (!lid) { p.box(side ? 1 : 0, -4.4, side ? 14 : 17, 1.6, "#3a2116/l"); const gx = side ? [4.6] : [-3.6, 3.6]; for (const x of gx) { p.ell(x, -4.2, 3.6, 3.2, "#d9a441/x"); p.ell(x, -4.2, 2.3, 2, k.vis); } } else { p.box(0, -3, 17, 1.8, "#3a2116/l"); p.box(0, -3, 4, 3, "#d9a441/x", { r: 0.6 }); }
      p.ell(side ? -3.6 : -8, 4.4, 2.6, 3, "#f3dfb8/s"); if (!side) p.ell(8, 4.4, 2.6, 3, "#f3dfb8/s"); break;
    }
    case "SKIN_FARMER": {
      if (view === "back") p.ell(0, 1, 7, 7, "#6b3f22/h");
      if (view !== "back") p.curve(side ? 4 : -5.8, 5, side ? 4 : 0, 9, side ? 8 : 5.8, 4, 0.7, 0.7, "#c23f34");
      const c = p.ell(side ? -0.6 : 0, -5.4, side ? 7.4 : 7.8, 5.6, k.he, { n: 2.6 }); p.box(side ? -0.6 : 0, -3, 15, 2.6, k.he2, { on: c }); p.ell(side ? 0 : 0, -1.8, side ? 12.6 : 13, 3, k.he, { n: 2.2, f: 0.4 }); p.ell(side ? 0 : 0, -0.6, side ? 10.5 : 11, 1.6, plain(k.he) + "/w", { t: -1.6, on: p.n }); p.poly([side ? -6 : 6, -5, side ? -9 : 9, -9.5, side ? -4.6 : 5, -7.6], "#4f9a3e/f"); break;
    }
    case "SKIN_HAZARDOUS": {
      const h = p.ell(side ? -0.4 : 0, -0.6, side ? 9 : 9.2, 9.4, k.he, { n: 2.5 }); p.curve(side ? -3 : -4, -9.4, side ? -2 : 0, -11.4, side ? 1 : 4, -9.4, 1, 1, k.he2);
      if (view !== "back") { const v = p.box(side ? 4 : 0, -1.4, side ? 9 : 13, 7, "#23262f/l", { r: 3 }); p.box(side ? 4.3 : 0, -1.4, side ? 7 : 11, 5, k.vis, { on: v, sh: 0, r: 2 }); p.line(side ? 1.5 : -4, -3, side ? 4 : -1, -3, "#eaffd8"); const cx = side ? 6.6 : 0; p.ell(cx, 5, 3.4, 2.8, "#3a3f4c/x"); p.ell(cx + (side ? 1.4 : 0), 5.2, 1.7, 1.6, "#8b94a4/x"); if (!side) { p.ell(-6, 5.6, 2, 2, "#3a3f4c/x"); p.ell(6, 5.6, 2, 2, "#3a3f4c/x"); } } else { p.box(0, 1, 7, 9, "#23262f/l", { r: 2, on: h }); p.map(0, 0.6, ["#.#", ".#.", "#.#"], { "#": "#f5c518" }); }
      break;
    }
    case "SKIN_MONSTERTR": {
      const h = p.ell(side ? -0.8 : 0, -1.6, side ? 8.8 : 9.2, 8.8, k.he, { n: 2.3, top: view === "back" ? 9 : 2.6 });
      for (const s of side ? [-1, 0.55] : [-1, 1]) p.poly([s * 4 - 1.6, -8, s * 9, -14.6, s * 8 - s * 0.6, -7.2, s * 5, -5], "#ffe9c8/l", { bv: 1.6 });
      if (view !== "back") { const w = side ? 9 : 14, ox = side ? 3.6 : 0; for (let i = 0; i < (side ? 4 : 5); i++) { const x = ox - w / 2 + 1.4 + i * (side ? 2.4 : 2.9); p.poly([x - 1.3, -1.2, x + 1.3, -1.2, x, 1.8], "#fff6e0/l", { nl: 1 }); } eye(p, side ? 2.4 : -3.6, -5, 4, Q.f === 4 && Q.ride === "idle" ? "b" : "w", 1, { h: 4, c: "#e0402f", w: "#fff3a8" }); if (!side) eye(p, 3.8, -5, 4, Q.f === 4 && Q.ride === "idle" ? "b" : "w", -1, { h: 4, c: "#e0402f", w: "#fff3a8" }); } else { p.curve(0, -9, 0, -3, 0, 6, 1.6, 0.8, "#ffd23f/h", { on: h }); for (let i = 0; i < 3; i++) p.poly([-1.6, -8 + i * 4.4, 1.6, -8 + i * 4.4, 0, -11.6 + i * 4.4], "#54c46a/g"); }
      break;
    }
    case "SKIN_NEON": {
      const h = p.ell(side ? -0.4 : 0, -0.4, side ? 8.8 : 9, 9, k.he, { n: 2.5 });
      if (view !== "back") { const v = side ? p.box(3.6, 0, 9.4, 7, "#0d1024/l", { r: 3 }) : p.box(0, 0, 14.6, 7.4, "#0d1024/l", { r: 3.2 }); const m = hurt ? ["#.#.#", ".#.#.", "#.#.#"] : Q.ride === "success" ? [".#.#.", "#.#.#", "....."] : Q.f === 4 && Q.ride === "idle" ? [".....", "#...#", "....."] : ["#...#", "#...#", "....."]; p.map(side ? 4.4 : 0, 0.4, m, { "#": "#27e0ff" }); p.box(side ? 4 : 0, -3.6, side ? 8 : 12, 0.8, "#27e0ff/e", { on: v, sh: 0 }); p.glow(side ? 5 : 0, 0, 11, "#27e0ff", 0.4); }
      p.curve(side ? -7 : -4.5, 3, side ? -8 : -6, -7, side ? 0 : -1, -8.8, 0.5, 0.5, "#ff3fa4/e", { on: h }); if (!side) p.curve(4.5, 3, 6, -7, 1, -8.8, 0.5, 0.5, "#ff3fa4/e", { on: h }); p.box(side ? -6.6 : -8.6, -8.6, 1.2, 5, "#7f8ad0/x"); p.px(side ? -6.6 : -8.6, -11.6, "#ff3fa4"); if (view === "back") { p.box(0, 2, 8, 0.9, "#ff3fa4/e", { on: h, sh: 0 }); p.box(0, -2, 5, 0.9, "#27e0ff/e", { on: h, sh: 0 }); } break;
    }
    default: {
      const h = side ? p.poly([-8.4, 5, -9, -2, -6, -8, 0, -9.6, 6, -7.6, 8, -3.4, 8.4, -2, 1.6, -2, 0, 1.4, 0.4, 6, -4, 7.2], k.he, { sm: 1, puff: 4.4 }) : front ? p.poly([-8.8, 5.6, -9.2, -2, -6, -8.4, 0, -10, 6, -8.4, 9.2, -2, 8.8, 5.6, 6.2, 6.4, 6, -1, 0, -2.2, -6, -1, -6.2, 6.4], k.he, { sm: 1, puff: 3.6 }) : p.ell(0, -1.4, 9.2, 9.2, k.he, { n: 2.3 });
      if (side) { p.curve(-7, -5, -1, -9, 5, -7.4, 0.9, 0.9, "#e2553f", { on: h }); p.poly([1.4, -3.6, 8.8, -4.4, 10.6, -1.4, 9.4, 0.2, 2.4, 0], k.vis, { bv: 1.4 }); p.line(4, -3, 7, -3.2, "#eafaff"); p.ell(-0.4, -1.6, 1.7, 1.7, "#b9c4d2/x"); }
      else if (front) { p.box(0, -7.4, 4, 5.4, "#e2553f", { on: h }); p.poly([-7, -4, 0, -5.4, 7, -4, 7.2, -0.6, 0, 0.2, -7.2, -0.6], k.vis, { bv: 1.4 }); p.line(-5, -2.6, -2, -3.4, "#eafaff"); }
      else { p.box(0, -5, 4.4, 9, "#e2553f", { on: h }); p.box(0, 3.4, 10, 2, k.he2, { on: h }); p.map(0, -0.4, ["##.", "#.#", "##."], { "#": "#fff1dc" }); }
    }
  }
  if (view === "back" || S === "SKIN_HAZARDOUS" || S === "SKIN_NEON") return;
  const m = hurt ? "h" : Q.ride === "success" ? "y" : Q.ride === "idle" && Q.f === 4 ? "b" : Q.atk ? "a" : "n", ey = S === "SKIN_MONSTERTR" ? 3.2 : S === "SKIN_FARMER" ? 1.6 : 1.8, o = { h: 3, k: "#2a1a24", w: "#ffffff" };
  if (side) { eye(p, 5.8, ey, 2, m, 1, o); mouth(p, 6.4, ey + 3.4, 3, hurt ? "z" : Q.ride === "success" ? "o" : "n"); p.px(3, ey + 3, "#e8937a"); }
  else { eye(p, -2.6, ey, 2, m, 1, o); eye(p, 2.8, ey, 2, m, -1, o); mouth(p, 0.2, ey + 3.4, 3, hurt ? "z" : Q.ride === "success" ? "o" : "n"); p.px(-4.6, ey + 2.4, "#e8937a"); p.px(4.8, ey + 2.4, "#e8937a"); }
}
/** POS terminal; ang: aim direction, r recoil */
function pos(p, x, y, ang, S, atk) {
  const neon = S === "SKIN_NEON"; p.push().tr(x, y).rot(ang);
  p.box(3, 0, 8, 5, neon ? "#e8ecff/l" : "#3a4256/l", { r: 1 }); p.box(2, -0.6, 3.4, 2, neon ? "#ff3fa4/e" : "#7df0b0/e", { r: 0.4 }); for (let i = 0; i < 2; i++) p.px(5, i * 1.6 - 1, "#dfe6f2"); p.box(7.4, 0, 1.4, 4, "#11151f");
  if (atk === 2) { p.box(10, 0, 4.4, 3, "#fff3c0/e", { r: 1 }); p.glow(10, 0, 12, "#ffe08a", 0.9); } else if (atk === 1 || atk === 3) p.box(8.6, 0, 2, 3, "#5fd3b4", { r: 0.4 });
  p.pop();
}
function dust(p, Q, x, y, n, col = "#d9cdbd") { for (let i = 0; i < n; i++) { const t = (Q.t + i / n) % 1; p.ell(x - t * 11, y - t * 5 - hash(i, 4) * 2, 1.4 + t * 2.4, 1.2 + t * 2, col, { a: 0.6 * (1 - t) }); } }

/* ---------- views ---------- */
function side(p, S, k, Q, rightView) {
  const { bob, rb, a } = Q, near = rightView;
  const pitch = Q.pitch; p.push().tr(0, 0);
  if (Q.speed) dust(p, Q, -17, -2, Q.ride === "skid" || Q.ride === "brake" ? 5 : Q.ride === "fast" ? 4 : 2);
  const lift = Q.wheelie; p.tr(-11, -5).rot(-lift + pitch).tr(11, 5);
  // far leg + far arm
  const ax = 9.5, ay = -23;
  if (near) p.limb(1, -25 + rb, ax, ay, 1.8, 1.5, k.jk2, { t: -0.8 });
  // front fork + wheel
  wheel(p, S, k, 13.5, -5 - max(0, bob) * 0.3, S === "SKIN_FARMER" ? 4.6 : 5.2, a); p.limb(9.8, -20 + bob, 13.5, -6, 1.3, 1.3, k.met);
  // rear wheel
  wheel(p, S, k, -11, S === "SKIN_FARMER" ? -6.6 : -5.2, S === "SKIN_FARMER" ? 6.8 : 5.4, a);
  p.tr(0, bob);
  if (near) { p.limb(-4, -5, -17, -4.4, 1.2, 1.6, k.ex); if (S === "SKIN_NEON") p.glow(-18, -4, 9, "#ff3fa4", 0.5); if (Q.speed || Q.ride === "idle" || Q.ride === "critical") { const n = Q.ride === "critical" ? 5 : 2; for (let i = 0; i < n; i++) { const t = (Q.t + i / n) % 1; p.ell(-20 - t * 9, -5 - t * (Q.ride === "critical" ? 14 : 4), 1.2 + t * 2.2, 1.1 + t * 2, Q.ride === "critical" ? "#4a4450" : "#e4def0", { a: 0.55 * (1 - t) }); } } }
  if (S === "SKIN_FARMER") { p.box(-15.5, -24, 2.4, 12, k.ex, { r: 1, cyl: "x" }); p.box(-15.5, -30.5, 3.6, 1.6, k.ex); }
  // bodywork
  p.poly([-18, -10, -16.6, -15.6, -9, -17, -1, -15.4, 0.4, -9, 3, -7.4, 9, -7.6, 10.4, -11, 9.6, -21.6, 12.2, -22, 14.6, -12, 12.6, -5.8, 4, -4.2, -7, -4.4, -8.6, -8.4, -12, -10.6, -15.6, -9], k.mo, { sm: 2, puff: 2.6 });
  const bodyId = p.n;
  p.curve(-16.5, -13.4, -9, -15, -2, -12.4, 0.7, 0.7, k.mo2, { on: bodyId, sh: S === "SKIN_NEON" ? 0 : 1 }); p.curve(12, -20, 13.4, -13, 11.4, -7, 0.8, 0.8, k.mo2, { on: bodyId, sh: S === "SKIN_NEON" ? 0 : 1 });
  if (S === "SKIN_HAZARDOUS") { for (let i = 0; i < 4; i++) p.poly([-15 + i * 3.4, -15.6, -13.4 + i * 3.4, -15.8, -15 + i * 3.4, -11.4, -16.6 + i * 3.4, -11.4], "#f5c518", { on: bodyId, sh: 1 }); p.box(-12, -9, 8, 4, "#ff7a1a/l", { r: 2, cyl: "y" }); }
  if (S === "SKIN_MONSTERTR") { p.map(12.6, -12, ["yk", "yk", "yy"], { y: "#fff3a8", k: "#2a1030" }); p.poly([9.6, -8, 11, -4.4, 12.2, -7.6], "#fff6e0"); for (let i = 0; i < 4; i++) p.ell(-14 + i * 3.6, -10.6 - (i & 1) * 3, 1.1, 1, "#ffd23f", { on: bodyId }); p.curve(-17, -10, -23, -12, -22, -18 + sin(Q.a2) * 2, 1.8, 0.9, k.mo); }
  if (S === "SKIN_COFFEE") p.ell(-10, -12.2, 2.4, 2, "#d9a441/x", { nl: 1 });
  p.box(3.4, -7.4, 9, 1.4, "#2a2630", { r: 0.5, nl: 1 });
  p.ell(14.4, -19.6, 2.3, 2.6, S === "SKIN_NEON" ? "#ff3fa4/e" : "#ffe9a0/e"); p.glow(16, -19.6, 9, S === "SKIN_NEON" ? "#ff3fa4" : "#ffe08a", 0.35); p.ell(-17.6, -12.4, 1.3, 1.6, Q.ride === "brake" || Q.ride === "skid" ? "#ff4a3a/e" : "#c22a34/g"); if (Q.ride === "brake") p.glow(-18, -12, 9, "#ff4a3a", 0.7);
  p.poly([-9.6, -17, 0.6, -17.2, 1.6, -15.4, -10, -14.8], k.seat, { bv: 1.6 });
  box(p, S, k, "side", -14.4, -24.5, Q);
  p.tr(0, rb - bob * 0.4).tr(-3, -16).rot(Q.lean).tr(3, 16);
  // near leg
  const lg = p.limb(-3, -17, 4.6, -14.6, 3, 2.5, k.pt); p.limb(4.6, -14.6, 4.4, -9, 2.4, 1.9, k.pt, { id: lg }); p.ell(6, -8.2, 3.6, 2, k.sh, { n: 2.6 });
  // torso
  const t = p.poly([-8, -17, -8, -24, -4.6, -28.4, 1.6, -28.6, 4, -25, 3.4, -17.4, -2, -15.6], k.jk, { sm: 2, puff: 3.4 }); torsoDeco(p, S, k, "side", t);
  p.curve(-7.6, -27, -8.6, -22, -10.4, -20, 0.8, 0.8, k.seat);
  // head
  p.push().tr(-0.6 + Q.hx, -35.5 + Q.hy).rot(Q.hr); head(p, S, k, "side", Q); p.pop();
  // far-hand POS (left view)
  const up = Q.arm; const drawArm = (toPos, m) => {
    if (toPos && (Q.atk || Q.ride === "success")) { const an = Q.ride === "success" && !Q.atk ? -1.9 : -0.12, rc = Q.atk === 2 ? -2.2 : 0, hx = 1 + cos(an) * 12 + rc, hy = -24.6 + sin(an) * 12; const id = p.limb(0, -24.6, (hx) / 2 + 0.6, (hy - 24.6) / 2 + 1.4, 2.1, 2, m); p.limb(hx / 2 + 0.6, (hy - 24.6) / 2 + 1.4, hx, hy, 2, 1.8, m, { id }); p.ell(hx + 0.6, hy, 2.1, 2.1, k.gl); pos(p, hx + 1.4, hy - 1.6, an + (Q.atk === 2 ? -0.25 : 0), S, Q.atk); }
    else { const id = p.limb(0, -24.6, 3.6, -20.6, 2.1, 1.9, m); p.limb(3.6, -20.6, ax - 0.6, ay - 0.4, 1.9, 1.7, m, { id }); p.ell(ax, ay - 0.6, 2, 1.9, k.gl); }
  };
  p.limb(8.6, -23.4, 11.8, -21.4, 1.1, 1.1, "#2a2630/l"); p.limb(9.4, -23.6, 11, -27.4, 0.6, 0.6, k.met); p.ell(11.6, -28.4, 1.8, 1.6, k.met);
  if (!near && (Q.atk || Q.ride === "success")) { drawArm(true, k.jk2); const id = p.limb(-1, -24.6, 2.6, -20.6, 2.1, 1.9, k.jk); p.limb(2.6, -20.6, ax - 0.6, ay - 0.4, 1.9, 1.7, k.jk, { id }); p.ell(ax, ay - 0.6, 2, 1.9, k.gl); }
  else drawArm(near, k.jk);
  p.pop();
}
function torsoDeco(p, S, k, view, id) {
  const s = view === "side";
  switch (S) {
    case "SKIN_COFFEE": if (view === "front") { p.poly([-4, -29, 0, -23, 4, -29, 6, -28, 0.6, -21, -0.6, -21, -6, -28], "#f3dfb8/s", { on: id }); p.line(0, -21, 0, -16, "#3a2116", { on: id }); p.px(-3, -19, "#d9a441"); p.px(3, -19, "#d9a441"); } else p.ell(s ? -1 : 0, -28, s ? 5 : 7, 1.9, "#f3dfb8/s"); break;
    case "SKIN_FARMER": if (view !== "back") { p.box(s ? 0.6 : 0, -19, s ? 6 : 9, 7, "#41699c/c", { on: id }); p.box(s ? -1 : -3.4, -25, 1.6, 7, "#41699c/c", { on: id }); if (!s) p.box(3.4, -25, 1.6, 7, "#41699c/c", { on: id }); p.px(s ? -1 : -3.4, -22.6, "#ffd23f"); if (!s) p.px(3.4, -22.6, "#ffd23f"); } else { p.line(-5, -28, 4, -18, "#41699c", { on: id }); p.line(5, -28, -4, -18, "#41699c", { on: id }); } break;
    case "SKIN_HAZARDOUS": p.box(0, -20.4, 20, 1.6, "#2b2f3a", { on: id, sh: 0 }); p.box(0, -24.6, 20, 1.2, "#eef3f7", { on: id, sh: 0 }); if (view === "front") p.map(0, -22.6, ["#.#", ".#.", "#.#"], { "#": "#2b2f3a" }); break;
    case "SKIN_MONSTERTR": if (view !== "back") p.ell(s ? 1.6 : 0, -20.4, s ? 3 : 5, 4.8, "#d9b8f5/h", { on: id }); break;
    case "SKIN_NEON": p.line(s ? -5 : -6, -27, s ? -2 : -3, -17, "#27e0ff", { on: id }); p.line(s ? 2 : 6, -27, s ? 2 : 3, -17, "#ff3fa4", { on: id }); break;
    default: p.box(0, -20.2, 20, 1.8, k.tr, { on: id, sh: 1 }); if (view === "front") { p.line(0, -28, 0, -16, "#8a2a20", { on: id }); p.box(-3.4, -24.6, 2.4, 2, k.tr, { on: id }); } else if (s) p.poly([-3, -28.6, 2, -28.6, 0, -25], k.jk2, { on: id });
  }
}
function frontBack(p, S, k, Q, back) {
  const { bob, rb } = Q; p.push().rot(Q.roll); if (Q.speed) for (const s of [-1, 1]) dust(p, Q, s * 6, back ? 0 : -8, Q.ride === "skid" ? 3 : 1);
  const v = back ? "back" : "front", neon = S === "SKIN_NEON", spin = floor(Q.f) % 2;
  p.sc(1, 1);
  const tire = (y, r, h) => { const id = p.box(0, y, r, h, neon ? "#171a30/l" : "#2b2a35/c", { r: 2.4, cyl: "x" }); for (let i = 0; i < 4; i++) { const yy = y - h / 2 + ((i * 3 + spin * 1.5) % h); p.line(-r / 2 + 1, yy, r / 2 - 1, yy, neon ? "#27e0ff" : "#4a4654", { on: id }); } if (neon) p.glow(0, y, 10, "#27e0ff", 0.35); };
  const armPose = () => {
    const posArm = back ? 1 : -1; // rider's right hand: screen right when seen from behind, screen left from the front
    for (const s of [-1, 1]) {
      const hx = s * 11, hy = -24.5 + bob, sx = s * 6.4, sy = -26 + rb;
      if (s === posArm && (Q.atk || Q.ride === "success")) {
        const rc = Q.atk === 2 ? 1.6 : 0;
        if (back) { p.limb(sx, sy, s * 9.6, -31 + rb, 2.1, 2, k.jk); p.limb(s * 9.6, -31 + rb, s * 9, -39 + rb + rc, 2, 1.8, k.jk, { id: p.n }); p.ell(s * 9, -40 + rb + rc, 2.1, 2.1, k.gl); pos(p, s * 9, -41 + rb + rc, -Math.PI / 2, S, Q.atk); }
        else { p.limb(sx, sy, s * 9.4, -20 + rb, 2.1, 2, k.jk); p.limb(s * 9.4, -20 + rb, s * 8, -15 + rb - rc, 2, 1.8, k.jk, { id: p.n }); p.ell(s * 8, -14 + rb - rc, 2.2, 2.2, k.gl); pos(p, s * 8, -13 + rb - rc, Math.PI / 2, S, Q.atk); }
      } else { const id = p.limb(sx, sy, s * 10.4, -22 + rb, 2.1, 1.9, s === 1 && !back ? k.jk2 : k.jk); p.limb(s * 10.4, -22 + rb, hx, hy, 1.9, 1.7, k.jk, { id }); p.ell(hx, hy - 0.4, 2, 2, k.gl); }
    }
  };
  if (back) {
    tire(-5.5, S === "SKIN_FARMER" ? 8 : 6, S === "SKIN_FARMER" ? 13 : 11);
    p.tr(0, 0); p.limb(-13, -25 + bob, 13, -25 + bob, 1.2, 1.2, "#2a2630/l"); for (const s of [-1, 1]) { p.limb(s * 11, -26 + bob, s * 13, -31 + bob, 0.6, 0.6, k.met); p.ell(s * 13.4, -32 + bob, 2, 1.7, k.met); }
    // legs on the board
    for (const s of [-1, 1]) { p.limb(s * 5, -18 + rb, s * 8.4, -13, 2.7, 2.3, k.pt); p.limb(s * 8.4, -13, s * 7.6, -7.4, 2.2, 1.9, k.pt, { id: p.n }); p.ell(s * 7.8, -6.6, 2.4, 1.9, k.sh); }
    const b = p.poly([-7.6, -8 + bob, -8.4, -15 + bob, -5, -18.4 + bob, 5, -18.4 + bob, 8.4, -15 + bob, 7.6, -8 + bob, 4, -6 + bob, -4, -6 + bob], k.mo, { sm: 2, puff: 3.4 });
    p.box(0, -8.6 + bob, 7, 3.4, "#f4efe2/m", { r: 0.8, bv: 0.6 }); p.line(-2, -8.6 + bob, 2, -8.6 + bob, "#3a3550"); p.box(0, -12.6 + bob, 6, 2.6, Q.ride === "brake" || Q.ride === "skid" ? "#ff4a3a/e" : "#c22a34/g", { r: 1.2 }); p.glow(0, -12.6 + bob, 9, "#ff4a3a", Q.ride === "brake" || Q.ride === "skid" ? 0.8 : 0.25);
    for (const s of [-1, 1]) p.ell(s * 6.2, -13.4 + bob, 1.3, 1.3, neon ? "#27e0ff/e" : "#ffa52e/g"); p.box(6.4, -5 + bob, 3, 3, k.ex, { r: 1.4 }); if (S === "SKIN_HAZARDOUS") for (let i = -2; i < 3; i++) p.box(i * 3, -16 + bob, 1.6, 2.4, "#f5c518", { on: b, sh: 1 }); if (S === "SKIN_MONSTERTR") p.curve(0, -9 + bob, 9, -4 + bob, 11 + sin(Q.a2) * 2, -12 + bob, 1.7, 0.8, k.mo);
    const t = p.poly([-8, -17 + rb, -8.4, -25 + rb, -5, -29 + rb, 5, -29 + rb, 8.4, -25 + rb, 8, -17 + rb], k.jk, { sm: 2, puff: 3.6 }); torsoDeco(p, S, k, "back", t);
    armPose(); if (S === "SKIN_FARMER") { p.box(-10.5, -28 + bob, 2.4, 11, k.ex, { r: 1, cyl: "x" }); }
    p.push().tr(Q.hx * 0.4, -37.4 + rb + Q.hy).rot(Q.hr); head(p, S, k, "back", Q); p.pop();
    box(p, S, k, "back", 0, -23.5 + rb * 0.7, Q);
  } else {
    if (Q.pkg >= 0) box(p, S, k, "back", 0, -28.5 + rb * 0.6, Q); else rack(p, k, 0, -20, "back");
    p.box(0, -12 + bob, 15, 9, k.mo, { r: 4, bv: 3, t: -0.8 });
    const t = p.poly([-8, -15 + rb, -8.4, -24 + rb, -5, -28.6 + rb, 5, -28.6 + rb, 8.4, -24 + rb, 8, -15 + rb], k.jk, { sm: 2, puff: 3.6 }); torsoDeco(p, S, k, "front", t);
    for (const s of [-1, 1]) { p.limb(s * 4.6, -16 + rb, s * 8.4, -14, 2.8, 2.5, k.pt); p.limb(s * 8.4, -14, s * 8, -7, 2.3, 2, k.pt, { id: p.n }); p.ell(s * 8.2, -5.8, 2.7, 2.1, k.sh); }
    tire(-4.6, S === "SKIN_FARMER" ? 6 : 5.4, 10);
    const b = p.poly([-6.8, -7 + bob, -7.6, -17 + bob, -4.6, -22.6 + bob, 4.6, -22.6 + bob, 7.6, -17 + bob, 6.8, -7 + bob, 3, -5 + bob, -3, -5 + bob], k.mo, { sm: 2, puff: 3.4 });
    p.curve(0, -21 + bob, 0, -14 + bob, 0, -6 + bob, 1.1, 1.1, k.mo2, { on: b, sh: neon ? 0 : 1 });
    if (S === "SKIN_MONSTERTR") { eye(p, -3.4, -12 + bob, 4, "a", 1, { h: 4, c: "#c22a34", w: "#fff3a8" }); eye(p, 3.8, -12 + bob, 4, "a", -1, { h: 4, c: "#c22a34", w: "#fff3a8" }); for (let i = -2; i <= 2; i++) p.poly([i * 2.2 - 1.1, -8 + bob, i * 2.2 + 1.1, -8 + bob, i * 2.2, -5 + bob], "#fff6e0", { nl: 1 }); }
    if (S === "SKIN_HAZARDOUS") for (let i = -3; i < 4; i++) p.poly([i * 3, -10 + bob, i * 3 + 1.6, -10 + bob, i * 3 - 0.4, -6 + bob, i * 3 - 2, -6 + bob], "#f5c518", { on: b, sh: 1 });
    if (S === "SKIN_COFFEE") p.ell(0, -11.6 + bob, 2.6, 2.4, "#d9a441/x");
    p.limb(-13, -23.6 + bob, 13, -23.6 + bob, 1.2, 1.2, "#2a2630/l"); for (const s of [-1, 1]) { p.limb(s * 10.6, -24.6 + bob, s * 13.4, -30 + bob, 0.6, 0.6, k.met); p.ell(s * 13.8, -31 + bob, 2, 1.7, k.met); p.px(s * 13.6, -31.4 + bob, "#eafaff"); }
    p.ell(0, -20 + bob, 3.6, 3.2, k.met); p.ell(0, -20 + bob, 2.4, 2.1, neon ? "#ff3fa4/e" : "#fff0b0/e"); p.glow(0, -19 + bob, 12, neon ? "#ff3fa4" : "#ffe08a", 0.4);
    p.push().tr(Q.hx * 0.4, -35.6 + rb + Q.hy).rot(Q.hr); head(p, S, k, "front", Q); p.pop();
    armPose();
  }
  p.pop();
}

/** Derive the riding pose. */
function ridePose(ride, f, atk, pkg, tilt) {
  const n = (COURIER_STATES[ride] || COURIER_STATES.idle)[0], t = f / n, a = TAU * t, Q = { ride, f, t, a: 0, a2: a, atk, pkg, bob: 0, rb: 0, lean: 0, pitch: 0, roll: 0, wheelie: 0, hx: 0, hy: 0, hr: 0, arm: 0, speed: 0 };
  const roll = 0.8;
  switch (ride) {
    case "idle": Q.bob = f & 1 ? -0.5 : 0; Q.rb = sin(a) * 0.6; Q.hy = sin(a - 0.6) * 0.5; Q.a = 0.4; break;
    case "start": Q.bob = -0.4; Q.pitch = -0.08 * (1 - t); Q.lean = 0.05; Q.hx = -1; Q.a = a * roll; Q.speed = 1; break;
    case "ride": Q.bob = -abs(sin(a)) * 1.1; Q.rb = -abs(sin(a - 0.7)) * 1.2; Q.lean = 0.05; Q.hy = sin(2 * a) * 0.4; Q.a = a * 2; Q.speed = 1; break;
    case "fast": Q.bob = -abs(sin(a * 2)) * 0.8; Q.rb = -abs(sin(a * 2 - 0.7)) * 0.9; Q.lean = 0.2; Q.hx = 1.4; Q.hy = 0.6; Q.a = a * 3; Q.speed = 2; break;
    case "brake": Q.pitch = 0.09 * (1 - t * 0.6); Q.lean = -0.12; Q.hx = 1; Q.a = 0.3; Q.speed = 1; break;
    case "turnL": case "turnR": Q.roll = (ride === "turnL" ? -1 : 1) * 0.15; Q.lean = 0.06; Q.bob = -abs(sin(a)) * 0.7; Q.hr = -Q.roll * 0.5; Q.a = a * 2; Q.speed = 1; break;
    case "skid": Q.roll = 0.13 * sin(a); Q.pitch = 0.05 * sin(a); Q.lean = -0.08; Q.hr = 0.08 * sin(a + 1); Q.a = a; Q.speed = 2; Q.rb = -abs(sin(a)); break;
    case "hurt": Q.pitch = -0.05; Q.lean = -0.24 + 0.08 * f; Q.hr = -0.2 + 0.06 * f; Q.roll = 0.07; Q.hx = -1.4; Q.bob = -1.5 + f * 0.7; break;
    case "pickup": Q.bob = -1.8 * ease.bump(t); Q.rb = -2.2 * ease.bump(t); break;
    case "heal": Q.rb = -1.4 * ease.bump(t); Q.hy = -0.6; break;
    case "success": Q.wheelie = 0.12 * ease.bump(t); Q.rb = -2 * abs(sin(a)); Q.bob = -abs(sin(a)); Q.hr = 0.08 * sin(a); break;
    case "critical": Q.bob = f & 1 ? -0.7 : 0; Q.rb = 0.6 + sin(a) * 0.5; Q.lean = 0.14; Q.hy = 1.2; Q.hr = 0.12; Q.a = a * 2; Q.speed = 1; break;
    case "defeat": { const u = f / (n - 1), e = ease.in(min(1, u * 1.25)); Q.roll = 1.25 * e; Q.pitch = 0; Q.lean = -0.2 * u; Q.fall = e; Q.hr = -0.25 * u; Q.rb = -2 * ease.bump(u); break; }
  }
  if (atk === 2) { Q.rb += 0.5; Q.lean -= 0.05; }
  if (tilt) Q.roll += tilt * 0.12;
  return Q;
}
/**
 * dir 0 down/front, 1 up/back, 2 left, 3 right. atk 0 none, 1 aim, 2 fire, 3 follow through.
 * pkg -1 none, 0 intact, 1 light, 2 medium, 3 heavy damage.
 */
export function courierFrame(skin, dir, ride = "idle", f = 0, atk = 0, pkg = 0) {
  const S = K[skin] ? skin : "SKIN_DEFAULT", n = (COURIER_STATES[ride] || COURIER_STATES.idle)[0]; f = ((f % n) + n) % n;
  return cache.get(`c:${S}:${dir}:${ride}:${f}:${atk}:${pkg}`, () => {
    const p = new Pix(84, 76, 42, 68), k = K[S], Q = ridePose(ride, f, atk, pkg);
    if (dir > 1) {
      if (dir === 2) p.sc(-1, 1);
      if (Q.fall) p.tr(-2, -6 * Q.fall).rot(-Q.roll * 0.9);
      else if (Q.roll) p.rot(Q.roll * 0.4);
      side(p, S, k, Q, dir === 3);
    } else { if (Q.fall) p.tr(-8 * Q.fall, -5 * Q.fall); frontBack(p, S, k, Q, dir === 1); }
    if (Q.fall > 0.8) for (let i = 0; i < 3; i++) { const a = f * 0.9 + (i * TAU) / 3; p.m = [1, 0, 0, 1, p.ax, p.ay]; p.px(cos(a) * 9 + 12, -26 + sin(a) * 3, "#ffd23f"); p.px(cos(a) * 9 + 12, -26 + sin(a) * 3, "#fff3b0", 1, 0); }
    return p.sprite();
  });
}
/** The same rig sculpted larger with native pixels: garage turntable, main menu, result screens. */
export function courierHero(skin, dir = 3, ride = "idle", f = 0, k = 1.6, pkg = 0) {
  const S = K[skin] ? skin : "SKIN_DEFAULT", n = (COURIER_STATES[ride] || COURIER_STATES.idle)[0]; f = ((f % n) + n) % n;
  return cache.get(`ch:${S}:${dir}:${ride}:${f}:${k}:${pkg}`, () => {
    const w = ride === "defeat" ? 120 : 84, p = new Pix(Math.ceil(w * k), Math.ceil(76 * k), Math.round((w / 2) * k), Math.round(68 * k)), c = K[S], Q = ridePose(ride, f, 0, pkg); p.sc(k);
    if (dir > 1) { if (dir === 2) p.sc(-1, 1); if (Q.fall) p.tr(-2, -6 * Q.fall).rot(-Q.roll * 0.9); else if (Q.roll) p.rot(Q.roll * 0.4); side(p, S, c, Q, dir === 3); } else { if (Q.fall) p.tr(-8 * Q.fall, -5 * Q.fall); frontBack(p, S, c, Q, dir === 1); }
    return p.sprite();
  });
}
/** Bust portrait used by the garage, top bar and Courier Book (same helmet/outfit code as the ride rig, sculpted larger). */
export function courierPortrait(skin) {
  const S = K[skin] ? skin : "SKIN_DEFAULT", k = K[S];
  return cache.get(`cp:${S}`, () => {
    const p = new Pix(44, 60, 22, 58), Q = ridePose("ride", 1, 0, 0); Q.f = 0;
    p.push().tr(0, 11.5).sc(1.18); const t = p.poly([-9, -16, -10, -24, -6, -29, 6, -29, 10, -24, 9, -16], k.jk, { sm: 2, puff: 3.6 }); torsoDeco(p, S, k, "front", t); p.limb(-8, -26, -11, -17, 2.6, 2.4, k.jk); p.limb(8, -26, 11, -17, 2.6, 2.4, k.jk2);
    p.push().tr(0, -35.6); head(p, S, k, "front", Q); p.pop().pop();
    return p.sprite();
  });
}
