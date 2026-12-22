/* Ekşimaya – dough, fire and sharp crusts. */
import { def, legs, arm, held, swing, ribbon, streaks, charge, puffs, drip, body, eye, eyes, mouth, dizzy, moodMouth, sin, cos, abs, lerp, min, max, TAU, clamp, hash, round } from "./rig.js";

def("PEP", {
  name: "Pepperoni Piranha", w: 84, h: 64, gait: "hop", amp: 1, lean: 0.16, die: "crumble",
  draw(p, P) {
    const r = "#c23222/l", d = "#8a1c18/l"; body(p, P); const w = sin(P.a * 2) * 3; p.poly([-11, -17, -21, -26 + w, -19, -17, -22, -8 + w, -11, -14], d, { bv: 1.4 }); p.poly([-6, -27, -3, -36, 2, -33, 5, -28], d, { bv: 1.4 }); p.line(-2, -34, 0, -28, "#e86a4a"); p.poly([-3, -6, -8, -1, 0, -2.6, 4, -6], d, { bv: 1 });
    const o = p.ell(0, -17, 13, 12, r, { n: 2.1, f: 0.2 }); for (let i = 0; i < 15; i++) p.ell(-11 + hash(i, 1) * 20, -27 + hash(i, 2) * 20, 1 + hash(i, 3) * 0.8, 0.9, i % 3 ? "#f0a878" : "#7a1814", { on: o, sh: 0 }); p.arc(0, -17, 12, 1.4, 2, 4.6, "#8a1c18", { on: o });
    const g = 1.5 + P.open * 6; p.poly([1, -15, 15, -17 - g * 0.5, 14, -13 + g, 6, -10 + g * 0.6], "#3a0f14/l", { nl: 1 }); p.poly([2, -16, 6, -21, 14, -21 - g * 0.3, 17, -17 - g * 0.5, 10, -15.6 - g * 0.2], r, { sm: 1, puff: 2, t: 0.5 }); p.poly([2, -13, 8, -12 + g * 0.6, 15, -13 + g, 13, -7 + g * 0.7, 4, -7], r, { sm: 1, puff: 2.4, t: -0.2 }); for (let i = 0; i < 5; i++) { p.poly([4 + i * 2.5, -16.4 - g * 0.1 * i, 6.4 + i * 2.5, -16.6 - g * 0.1 * i, 5.4 + i * 2.5, -13 - g * 0.1 * i], "#fff6e4/l", { nl: 1 }); p.poly([4.6 + i * 2.3, -11.4 + g * 0.16 * i, 7 + i * 2.3, -11 + g * 0.16 * i, 5.6 + i * 2.3, -14.6 + g * 0.16 * i], "#fff6e4/l", { nl: 1 }); }
    eye(p, 5, -23.6, 6, P.mood, -1, { h: 6, c: "#ffb43a", w: "#fff6d0", lx: 0.8 }); p.curve(-2, -14, -8, -10, -10 - w * 0.4, -5, 1.6, 2.4, d); if (P.s === "attack") streaks(p, P, -14, -8, 18, "#ffc0a8", 5); dizzy(p, P, 2, -40);
  },
});
def("BAS", {
  name: "Basilisk Leaf", w: 68, h: 56, gait: "fly", lean: 0.1, die: "poof",
  draw(p, P) {
    const g = "#4f9a34/f", l = "#7ec24a/f"; body(p, P); const w = P.s === "death" ? 0 : sin(P.a * 2) * 5; for (const s of [1, -1]) { p.poly([-1, -15, -5, -23 - s * 2 - w * 0.8, -13, -27 - w, -17, -20 - w * 0.6, -9, -14], s > 0 ? g : l, { sm: 2, puff: 3, t: s > 0 ? -0.6 : 0.2 }); if (s < 0) p.line(-2, -15, -14, -23 - w * 0.8, "#c8f08a"); }
    p.tube([-3, -11, -10, -7, -15, -10 + w * 0.3, -20, -7 + w * 0.4], 3, 0.8, l); const b = p.poly([-5, -9, -4, -17, 2, -21, 9, -19, 15, -14, 9, -9, 1, -7], l, { sm: 3, puff: 4.4 }); p.line(-3, -13, 9, -14, "#c8f08a", { on: b }); p.line(1, -14, 4, -18, "#c8f08a", { on: b }); for (let i = 0; i < 3; i++) p.poly([-3 + i * 3.6, -19 - (i === 1 ? 1 : 0), -1 + i * 3.6, -25 - (i === 1 ? 2 : 0), 1 + i * 3.6, -19], g, { bv: 1 }); eyes(p, 7, -15.6, 5.4, 3, P.mood, { h: 4, c: "#c22a24", w: "#fff3a8" }); p.poly([9, -10, 16, -13 + P.open, 13, -8 + P.open * 2, 9, -8], g); p.line(15, -12, 19 + (P.f & 1), -11, "#e0342c"); p.px(20, -12 + (P.f & 1), "#e0342c"); p.px(20, -10, "#e0342c"); for (const x of [-1, 4]) p.limb(x, -8, x + 1, -4 + sin(P.a + x), 1, 0.8, g); dizzy(p, P, 6, -29, 7);
  },
});
def("SLC", {
  name: "Slice Shruken", w: 92, h: 76, gait: "hop", amp: 0.6, lean: 0.1, die: "split",
  draw(p, P) {
    const cr = "#c97a2c/b", ch = "#f7c548/l"; legs(p, P, { h: 7, s: 3, st: 5.6, r: 1.5, m: "#2c3558/l", shoe: "#1c1e30/l", sz: 3, up: 5 }); body(p, P); const sp = P.s === "attack" ? P.f * 0.5 : 0; const star = (x, y, a, r, t) => { p.push().tr(x, y).rot(a); for (let i = 0; i < 4; i++) { p.rot(Math.PI / 2); p.poly([-1.6, -1, 0, -r, 2, -1], "#dfe7ef/x", { bv: 1, t }); } p.ell(0, 0, 1.8, 1.8, "#c23222/l"); p.pop(); };
    const a2 = arm(p, -7, -20, 2.4 - P.arm * 0.7, 9, "#2c3558/c", { r: 1.7, hand: ch, hr: 2.2, t: -0.6 }); star(a2[0] - 2, a2[1] + 2, P.a * 0.4, 5, -0.4);
    const b = p.poly([-13, -37, 14, -38, 4, -7, -1, -5], ch, { bv: 1.6 }); p.poly([-7, -20, -5, -14, -3.4, -19], ch, { id: b }); p.tube([-14, -38, 0, -41, 15, -39], 4, 4, cr); for (const [x, y, r] of [[-5, -32, 3], [8, -33, 2.8], [2, -13, 2.4]]) { p.ell(x, y, r, r * 0.9, "#c23222/l", { on: b, t: 0 }); p.px(x - 1, y - 1, "#f0a878"); } p.ell(-8, -34, 1.4, 1, "#5a8a3a", { on: b }); p.ell(1, -34.6, 1.6, 1, "#5a8a3a", { on: b });
    p.poly([-12, -30, 12, -31, 10, -25, -9.6, -24.4], "#2c3558/c", { on: b }); ribbon(p, P, -10, -27, 10, "#2c3558/c", { w: 1.6, a: Math.PI - 0.4 }); ribbon(p, P, -10, -26.6, 8, "#2c3558/c", { w: 1.3, a: Math.PI + 0.1, ph: 2 }); eyes(p, 3, -27.6, 8, 4, P.mood, { h: 4, c: "#c23222" }); mouth(p, 2.6, -21.6, 6, moodMouth(P)); drip(p, P, -5, -17, ch, 0.3, 5); drip(p, P, 5, -13, ch, 0.8, 4);
    const a = arm(p, 7, -20, swing(P, 0.3, -2.4, 0), 10, "#2c3558/c", { r: 1.8, hand: ch, hr: 2.3 }); if (P.s !== "attack" || P.f < 2) star(a[0] + 3, a[1] - 2, P.a * 0.4 + P.ch * 3, 6, 0); else for (let i = -1; i <= 1; i++) star(18 + P.f * 3, -26 + i * 9, sp + i, 5.4, 0); dizzy(p, P, 1, -50);
  },
});
def("DGH", {
  name: "Dough Dodger", w: 80, h: 68, gait: "hop", amp: 1, die: "deflate",
  draw(p, P) {
    const d = "#f4dcb0/m", fl = "#ffffff"; if (P.x === 1) { p.ell(0, -1.4, 15, 2, "#fbf3e6/s"); const b = p.ell(0, -9, 13, 9.4 + P.br * 0.3, d, { n: 2.3 }); p.curve(-6, -14, -1, -11, 5, -15, 0.6, 0.6, "#c8a878", { on: b }); p.ell(-4, -15, 3.4, 1.4, fl, { on: b, sh: 0 }); for (let i = 0; i < 9; i++) p.px(-9 + hash(i, 1) * 18, -15 + hash(i, 2) * 12, "#fffaf0"); if (P.f === 4) { p.map(-2, -8, ["##"], { "#": "#1b1220" }); p.map(5, -8, ["##"], { "#": "#1b1220" }); } return; }
    for (const s of [-1, 1]) p.limb(s * 6 + P.lx, -9 + P.bob, s * 7 + (s < 0 ? P.L : P.R) * 4, -2 - (s < 0 ? P.lL : P.lR) * 4, 3, 2.8, d, { t: s < 0 ? -0.5 : 0 }); body(p, P); const st = 1 + P.jump * 0.16; const u = P.arm;
    p.curve(-9, -20, -18, -20, -18 - max(0, u) * 3, -12 - max(0, -u) * 16, 3.4, 3, d, { t: -0.5 }); const b = p.poly([-12, -8, -13, -18, -9, -27 * st, 0, -31 * st, 9, -27 * st, 13, -18, 12, -8, 5, -5, -5, -5], d, { sm: 3, puff: 7 }); p.curve(-10, -13, -2, -9, 9, -12, 0.7, 0.7, "#c8a878", { on: b }); p.ell(-4, -26, 3.6, 1.8, fl, { on: b, sh: 0 }); for (let i = 0; i < 6; i++) p.px(-9 + hash(i, 5) * 19, -25 + hash(i, 6) * 17, "#fffaf0"); p.curve(-1, -30 * st, -3, -37 * st, 3, -38 * st, 2.8, 1.2, d);
    eyes(p, 3.4, -21, 9.4, 5, P.mood, { h: 6, c: "#a8601c" }); mouth(p, 4, -14, 8, moodMouth(P), { h: 4 + round(P.open * 2) }); p.curve(9, -19, 18, -20, 19 + max(0, u) * 6, -12 - max(0, -u) * 18, 3.6, 3.4, d); if (P.s === "alert" || P.s === "attack") for (let i = 0; i < 7; i++) p.ell(cos(i * 0.9) * (12 + P.f * 2), -10 + sin(i * 0.9) * 8, 2.2, 2, "#fffaf0", { a: 0.6 }); dizzy(p, P, 1, -43);
  },
});
def("OLV", {
  name: "Olive Gremlin", w: 80, h: 64, lean: 0.3, amp: 0.8, die: "pop",
  draw(p, P) {
    const o = "#7a8a2a/g", d = "#5a6a1c/l"; legs(p, P, { h: 9, s: 3, st: 8.4, r: 1.3, m: d, shoe: "#c22a24/l", sz: 3.2, up: 6, sole: "#fff1dc" }); body(p, P); arm(p, -8, -17, 2.4 - P.arm * 0.9, 11, d, { r: 1.3, hand: d, hr: 2.2, t: -0.6 });
    p.poly([-7, -25, -15, -31 + P.br, -13, -23], o, { bv: 1.4 }); p.poly([9, -26, 17, -32 + P.br, 13.6, -23], o, { bv: 1.4 }); const b = p.ell(0, -19, 10.4, 11.4, o, { n: 2.1 }); p.ell(1, -29, 4.4, 2.6, "#4a5618/l"); p.ell(1, -29.6, 3, 2.2, "#e0342c/g"); p.curve(1, -30, 3, -36, -1, -37 + P.br, 1.4, 1, "#e0342c/g"); p.ell(-5, -24, 2, 2.6, "#d4e08a", { on: b, sh: 0 }); eyes(p, 3.4, -20.6, 8, 5, P.mood, { h: 5, c: "#c22a24", w: "#fff6b8" }); mouth(p, 4, -14, 8, moodMouth(P), { sharp: 1, h: 4 });
    const a = arm(p, 8.6, -17, swing(P, 0.7, -2.4, 0.05), 11, d, { r: 1.4, hand: d, hr: 2.4 }); for (let i = -1; i <= 1; i++) p.limb(a[0] + 1, a[1] + i * 1.4, a[0] + 5, a[1] + i * 2.8, 0.8, 0.4, "#fff1dc/l"); if (P.s === "attack") { streaks(p, P, -8, -9, 14, "#e8f0a8", 4); if (P.f < 4) for (let i = -1; i <= 1; i++) p.arc(6, -15 + i * 3, 17, 1.2, -0.9, 0.5, "#fff6e0", { a: 0.7 }); } dizzy(p, P, 1, -42);
  },
});
def("CHS", {
  name: "Cheese Stretch", w: 140, h: 76, gait: "slime", amp: 1.2, die: "melt",
  draw(p, P) {
    const c = "#f8c83a/g", c2 = "#e8a42a/g", u = P.arm, w = sin(P.a) * 1.4; p.ell(-1, -1.8, 15, 2.6, c2); body(p, P); const ext = P.s === "attack" ? max(0, u) * 24 : 0, up = max(0, -u);
    const string = (x0, y0, x1, y1, t) => { p.curve(x0, y0, (x0 + x1) / 2, max(y0, y1) + 6 - ext * 0.2, x1, y1, 3.6, ext > 6 ? 1.6 : 2.8, c, { t }); if (ext > 6) for (let i = 1; i < 4; i++) { const q = i / 4; drip(p, P, lerp(x0, x1, q), lerp(y0, y1, q) + 3, c, q, 5); } p.ell(x1, y1, 5, 4.6, c, { t }); for (let i = -1; i <= 1; i++) p.limb(x1, y1, x1 + (x1 > 0 ? 5 : -5), y1 + i * 3.4, 1.6, 1.2, c, { t }); };
    string(-9, -24, -21 - ext * 0.9, -14 - up * 18, -0.5); const b = p.poly([-13, -2, -12, -14, -10, -28, -8 + w, -40, 0 + w, -44, 8 + w, -41, 11, -28, 13, -14, 14, -2, 5, -0.8, -5, -0.8], c, { sm: 3, puff: 7 }); for (const [x, y, r] of [[-6, -13, 2.4], [7, -9, 2], [-4, -36, 2], [8, -34, 1.6], [0, -7, 1.6]]) { p.ell(x + w * 0.4, y, r, r * 0.9, "#c8841a/l", { on: b, t: -0.8 }); } p.ell(-7 + w, -38, 1.6, 2.6, "#fff6c0", { on: b, sh: 0 });
    eyes(p, 3.4 + w * 0.5, -28, 9.6, 5, P.mood, { h: 6, c: "#a8421c" }); mouth(p, 4 + w * 0.4, -20.6, 9, moodMouth(P, "k"), { h: 5, r: "#a8421c" }); p.line(3 + w * 0.4, -20, 3 + w * 0.4, -17, "#ffe27a"); string(10, -24, 22 + ext, -14 - up * 20, 0); drip(p, P, -10, -16, c2, 0.3, 6); drip(p, P, 11, -15, c2, 0.7, 6); dizzy(p, P, 1, -50);
  },
});
def("ANC", {
  name: "Anchovy Assassin", w: 96, h: 64, lean: 0.42, amp: 0.6, die: "split",
  draw(p, P) {
    const s = "#6f8fa8/x", bl = "#33506b/l", cl = "#5a2438/c"; ribbon(p, P, -4 + P.lx, -24 + P.bob, 19, cl, { w: 3.6, w1: 1.4, a: Math.PI - 0.15, fl: 2.6 }); legs(p, P, { h: 9, s: 2.6, st: 9, r: 1.4, m: "#2c2238/l", shoe: "#1c1626/l", sz: 3, up: 5 }); body(p, P); const w = sin(P.a) * 2;
    p.poly([-3, -8, -10, -4 + w, -12, 0 + w, -8, -8, -13, -10 + w, -4, -12], bl, { bv: 1.2 }); arm(p, -4, -19, 2.7 - P.arm * 0.8, 9, "#2c2238/c", { r: 1.4, hand: s, hr: 1.8, t: -0.6 }); const b = p.poly([-5, -8, -6.4, -18, -4, -28, 3, -37, 9, -41, 9.4, -36, 7, -26, 6, -15, 3, -7], s, { sm: 3, puff: 4 }); p.poly([-7, -10, -7, -22, -2, -32, 6, -42, 3, -30, -2, -20, -3, -9], bl, { on: b }); for (let i = 0; i < 4; i++) p.arc(2, -12 - i * 3.6, 2.4, 0.8, 0.4, 2.6, "#b8d0e0", { on: b });
    p.poly([-6, -22, -8, -31, -2, -38, 4, -38, 8, -31, 9, -22, 2, -18], cl, { sm: 2, puff: 4 }); p.poly([0, -31, 4, -34, 12, -34, 17, -30, 11, -25, 3, -24], s, { sm: 1, puff: 3 }); p.line(8, -28, 16, -30, "#22303f"); eye(p, 7, -30.6, 4, P.mood, -1, { h: 4, c: "#c22a34", w: "#fff6d0" }); p.ell(0.6, -20, 2.2, 2.2, "#d9a441/x"); const a = arm(p, 5, -18, swing(P, 0.2, -2.8, 0.02), 11, "#2c2238/c", { r: 1.5, hand: s, hr: 1.9 }); held(p, a, swing(P, -0.4, 0.3, 0.02), () => { p.box(2, 0, 1.4, 6, "#d9a441/x"); p.poly([3, -1.2, 12, -1, 19, 0, 12, 1, 3, 1.2], "#f4f8fc/x", { bv: 1 }); }); if (P.s === "attack") streaks(p, P, -10, -7, 24, "#dcecf8", 7); dizzy(p, P, 3, -46);
  },
});
def("PZK", {
  name: "Pizzacutter Knight", w: 176, h: 108, elite: 1, gait: "heavy", lean: 0.14, die: "shatter",
  draw(p, P) {
    const st = "#a4aec2/x", rd = "#b8302a/l", gd = "#e8b53a/x", spin = P.s === "special" || P.s === "attack" ? P.a : 0.3; ribbon(p, P, -10 + P.lx, -46 + P.bob, 24, "#2f7a3f/c", { w: 6, w1: 4.6, a: Math.PI - 0.85, fl: 3 }); ribbon(p, P, -13 + P.lx, -44 + P.bob, 22, "#f4efe6/c", { w: 3, w1: 2, a: Math.PI - 0.75, ph: 0.6, fl: 3 });
    legs(p, P, { h: 18, s: 7, st: 8, r: 4.4, m: "#5a5670/x", shoe: st, sz: 6.4, up: 5, fy: 3 }); body(p, P); arm(p, -14, -42, 2 - P.arm * 0.5, 17, "#5a5670/x", { r: 3.8, hand: st, hr: 4.2, t: -0.7 }); p.ell(-14.6, -45, 7.6, 7, rd, { t: -0.6 });
    const b = p.poly([-14, -48, 14, -48, 13, -30, 9, -19, -8, -19, -12, -30], st, { sm: 1, puff: 6 }); p.poly([-12, -47, 13, -47, 1, -22], "#f7c548/l", { on: b, t: 0 }); p.tube([-13, -47.6, 0, -49, 14, -47.6], 2, 2, "#c97a2c/b"); for (const [x, y] of [[-4, -41], [6, -42], [1, -33]]) p.ell(x, y, 2.4, 2.2, "#c23222/l", { on: b }); p.px(-1, -38, "#5a8a3a"); p.px(4, -36, "#5a8a3a"); p.poly([-11, -22, 11, -22, 13, -13, 6, -16, 0, -12, -6, -16, -12, -13], rd, { bv: 2 }); p.box(0, -22, 23, 3.4, gd, { r: 1.4 });
    const h = p.poly([-9, -52, -10, -64, -4, -72, 6, -73, 14, -66, 14, -53, 3, -50], st, { sm: 2, puff: 6 }); p.box(3, -52, 22, 3.4, gd, { r: 1.4, cyl: "y" }); p.poly([-3, -63, 14, -63, 14, -58.4, 5, -57, -3, -58.4], "#1c1420", { bv: 0 }); const m = P.mood === "h" || P.mood === "d" || P.mood === "s" ? P.mood : 0; if (m) eyes(p, 7, -61, 8, 4, m, { h: 4, k: "#ff8a2a" }); else { p.map(2, -61, ["y..", "yyy"], { y: "#ff8a2a" }); p.map(11, -61, ["..y", "yyy"], { y: "#ff8a2a" }); p.glow(7, -61, 11, "#ff8a2a", 0.5); } for (let i = 0; i < 3; i++) p.line(4 + i * 3, -56, 4 + i * 3, -54, "#3a3450"); for (let i = 0; i < 5; i++) p.poly([-7 + i * 3, -71 - (i % 3), -5 + i * 3 - 4, -83 + abs(i - 2) * 1.6 + P.br, -3 + i * 3, -71], i & 1 ? "#ff8a1e/f" : "#e0342c/f", { bv: 1 });
    p.ell(14.6, -45, 8.4, 7.6, rd); p.ell(14.6, -45, 3, 2.8, gd); const a = arm(p, 15, -42, swing(P, 0.4, -2.3, 0.1), 17, "#5a5670/x", { r: 4, hand: st, hr: 4.4, bend: 0.4 }); held(p, a, swing(P, -0.7, -0.2, 0.25), () => { p.limb(-12, 0, 16, 0, 2.2, 2.2, rd); p.box(-13, 0, 4, 6, gd, { r: 1.4 }); p.poly([14, -4, 20, -3, 32, -1, 32, 1, 20, 3, 14, 4], gd, { bv: 1.4 }); const c = p.ell(32, 0, 14.6, 14.6, st, { f: 0.7 }); p.ell(32, 0, 11, 11, "#c8d2e2/x", { on: c, t: -0.4 }); for (let i = 0; i < 6; i++) { const q = spin + (i * TAU) / 6; p.line(32 + cos(q) * 5, sin(q) * 5, 32 + cos(q) * 10, sin(q) * 10, "#6b7590", { on: c }); } p.ell(32, 0, 3.6, 3.6, gd); }); if (P.s === "special" || P.s === "attack") { streaks(p, P, -16, -14, 36, "#ffe2b0", 6); for (let i = 0; i < 6; i++) p.px(a[0] + 22 + hash(i, P.f) * 12, -2 - hash(i, P.f, 2) * 9, i & 1 ? "#ffe45a" : "#ff8a1e"); } dizzy(p, P, 4, -90, 14);
  },
});
def("OVB", {
  name: "Oven Brute", w: 160, h: 116, elite: 1, gait: "heavy", die: "shatter", lean: 0.04,
  draw(p, P) {
    const br = "#b0583a/r", st = "#8a8494/r", hot = P.ch, bricks = (id, x0, y0, x1, y1) => { for (let y = y0, r = 0; y < y1; y += 5, r++) { p.line(x0, y, x1, y, "#6b3226", { on: id }); for (let x = x0 + (r & 1) * 5; x < x1; x += 10) p.line(x, y, x, y + 4, "#6b3226", { on: id }); } }; for (const s of [-1, 1]) { const q = s < 0 ? P.L : P.R, l = s < 0 ? P.lL : P.lR; p.box(s * 12 + q * 4 + P.lx, -8 - l * 3, 16, 16, st, { r: 3, bv: 2.4, t: s < 0 ? -0.7 : 0 }); } body(p, P);
    p.box(-12, -76, 12, 22, br, { r: 1.4, cyl: "x" }); bricks(p.n, -18, -86, -6, -64); p.box(-12, -88, 16, 4, st, { r: 1.4, cyl: "y" }); puffs(p, P, -12, -91, 4, { r: 3.4 + hot * 2, h: 18, c: hot > 0.4 ? "#ffb06a" : "#d8d0dc" }); const a2 = arm(p, -25, -44, 2 - P.arm * 0.6, 22, st, { r: 6, t: -0.7 }); p.ell(a2[0], a2[1], 9, 8.4, br, { t: -0.6 });
    const b = p.poly([-27, -15, -28, -40, -22, -58, -8, -67, 8, -67, 22, -58, 28, -40, 27, -15], br, { sm: 0, puff: 11 }); bricks(b, -28, -65, 28, -14); p.box(0, -15, 58, 5, st, { r: 2, cyl: "y" });
    // oven mouth = face
    p.poly([-15, -17, -16, -31, -9, -41, 4, -44, 17, -41, 23, -31, 22, -17], st, { bv: 3 }); p.poly([-11, -18, -12, -30, -6, -37, 4, -39, 14, -37, 19, -30, 18, -18], "#2a0f14/m", { bv: 0 }); for (let i = 0; i < 8; i++) { const x = -9 + i * 3.7, h = 7 + hash(i, P.f) * 8 + hot * 6 + P.open * 3; p.poly([x - 2.6, -18, x + 2.6, -18, x + sin(P.a + i), -18 - h], (hot > 0.6 ? "#fff0a0" : i & 1 ? "#ffb02a" : "#ff7a1e") + "/e", { nl: 1 }); } p.glow(4, -26, 30, "#ff8a1e", 0.55 + hot * 0.45); p.poly([-11, -19, -8, -19, -9.4, -24], "#fff1dc/l"); p.poly([15, -19, 18, -19, 16.6, -24], "#fff1dc/l"); p.poly([1, -19, 4, -19, 2.6, -23], "#fff1dc/l"); p.poly([7, -19, 10, -19, 8.6, -23], "#fff1dc/l");
    const m = P.mood === "h" || P.mood === "d" || P.mood === "s" ? P.mood : 0; if (m) eyes(p, 5, -52, 16, 6, m, { h: 6, k: "#2a0f14", w: "#fff0c0" }); else for (const s of [-1, 1]) { p.ell(5 + s * 8, -51.4, 4.6, 4, "#2a0f14/m"); p.ell(5 + s * 8, -51, 3, 2.6, (hot > 0.4 ? "#ffe45a" : "#ff9a2a") + "/e"); p.poly([5 + s * 3, -51.6, 5 + s * 14, -58, 5 + s * 14, -54, 5 + s * 4, -49.6], st, { bv: 1.2 }); } p.glow(5, -51, 14, "#ff9a2a", 0.4);
    p.ell(25, -47, 9, 8, st); const a = arm(p, 27, -44, swing(P, 1.3, -1.7, 0.8), 23, st, { r: 6.4, bend: 0.3 }); p.ell(a[0], a[1], 10, 9.4, br); for (let i = -1; i <= 1; i++) p.ell(a[0] + 7, a[1] + i * 5, 3.2, 2.6, st); if (P.s === "attack" && P.f > 1) for (let i = 0; i < 8; i++) p.poly([a[0] - 18 + i * 5, -1, a[0] - 14 + i * 5, -1, a[0] - 16 + i * 5, -7 - hash(i, P.f) * 14], i & 1 ? "#ffd23f/e" : "#ff7a1e/e", { nl: 1 }); dizzy(p, P, 4, -76, 17);
  },
});
