/* MegaBoyBurger – fryers, buns, trays and sauces. */
import { def, legs, arm, held, swing, ribbon, streaks, charge, puffs, drip, body, eye, eyes, mouth, dizzy, moodMouth, sin, cos, abs, lerp, min, max, TAU, clamp, hash, round } from "./rig.js";

def("FRY", {
  name: "Fry Thief", lean: 0.22, die: "crumble",
  draw(p, P) {
    const box = "#d8342c/l", fr = "#f6c64a/b", sk = "#f0b83a/b";
    legs(p, P, { h: 8, s: 3.4, st: 6.5, r: 1.6, m: "#f6c64a/b", shoe: "#2c2238/l", sz: 3.2, up: 5, sole: "#f4efe2" });
    body(p, P);
    arm(p, -7, -14, 2.4 - P.arm * 0.7, 8, sk, { r: 1.5, hand: "#2c2238/l", hr: 2.1, t: -0.6 });
    // fries burst out of the carton like wild hair
    const F = [[-8, 13, -0.35], [-5, 17, -0.18], [-1.6, 14, -0.05], [1.4, 19, 0.03], [4.6, 15, 0.14], [7.6, 16.5, 0.28], [-3.4, 11, -0.28], [3, 12, 0.2]];
    F.forEach(([x, h, a], i) => { p.push().tr(x, -22).rot(a + sin(P.a + i) * 0.05 * (1 + P.k)); p.box(0, -h / 2, 3.2, h, i % 3 ? fr : "#e9a93a/b", { r: 0.5, bv: 1.1 }); p.box(0, -h + 0.8, 3, 1.4, "#fff0b8", { on: p.n, sh: 0 }); p.pop(); });
    const b = p.poly([-10, -25, -6, -23, 0, -22.4, 6, -23, 10.6, -25.4, 8, -6, -7.6, -6], box, { bv: 2.6 }); p.box(-6, -15, 3, 20, "#fff1dc", { on: b }); p.box(7.8, -15, 2.4, 20, "#fff1dc", { on: b });
    p.poly([-12, -21.4, 12, -21, 12, -14.4, -12, -15.4], "#2c2238/c", { on: b }); ribbon(p, P, -9, -18.6, 9, "#2c2238/c", { w: 1.4, a: Math.PI - 0.3 }); ribbon(p, P, -9, -18, 7, "#2c2238/c", { w: 1.2, a: Math.PI + 0.2, ph: 2 });
    eyes(p, 3.4, -18, 7.4, 4, P.mood, { h: 4, c: "#e8842a" }); p.map(-1, -8.6, ["#...#", ".###."], { "#": "#fff1dc" }); mouth(p, 4, -12.4, 6, moodMouth(P), { sharp: 1 });
    const h = arm(p, 7.6, -14, swing(P, 0.5, -2.4, 0), 9, sk, { r: 1.6, hand: "#2c2238/l", hr: 2.3 }); held(p, h, swing(P, -0.7, -0.3, 0.1), () => { p.box(6, 0, 12, 3, "#fbd766/b", { r: 0.6 }); p.box(11, 0, 3, 3, "#c22a24/g", { on: p.n }); p.poly([11, -1.6, 15.4, 0, 11, 1.6], "#c22a24/g"); });
    if (P.s === "attack") streaks(p, P, -8, -8, 14, "#ffe9a8", 4); dizzy(p, P, 1, -44);
  },
});
def("CHR", {
  name: "Cheese Raider", w: 64, h: 56, gait: "hop", amp: 0.7, die: "split",
  draw(p, P) {
    const ch = "#ffc93a/l";
    legs(p, P, { h: 5, s: 3, st: 3.4, r: 1.3, m: "#d9902a/l", shoe: "#6b3a22/l", sz: 2.3, up: 3 });
    body(p, P); arm(p, -7, -10, 2.4, 5, "#e8a92e/l", { r: 1.3, t: -0.6 }); p.ell(-9.6, -9, 3.6, 4.2, "#8a4f2c/w", { nl: 0 }); p.ell(-9.6, -9, 1.2, 1.4, "#b9c4d2/x");
    const b = p.poly([-9, -14, 9.4, -20.6, 9.4, -5, -9, -4], ch, { bv: 1.6 }); p.poly([-9, -14, 9.4, -20.6, 4, -22.8, -9, -15.8], "#ffe27a/l", { id: b }); for (const [x, y, r] of [[-4, -8, 1.6], [6.8, -8, 1.5], [-6.4, -12, 1]]) { p.ell(x, y, r, r, "#d98f1e/l", { on: b, t: -1 }); p.px(x, y + r - 0.6, "#ffe9a0"); }
    // horned raider helm
    p.push().tr(3, -20).rot(-0.18); p.ell(0, -0.4, 7.4, 5.8, "#9aa4b8/x", { top: 1.4 }); p.box(0, 0.6, 16, 2.4, "#c98a3a/x", { r: 1 }); p.curve(-7, -1, -12, -2, -11.4, -8, 1.9, 0.6, "#fff1dc/l"); p.curve(7, -1, 12, -2, 11.8, -8, 1.9, 0.6, "#fff1dc/l"); p.box(0, -3.4, 2, 6, "#c98a3a/x"); p.pop();
    eyes(p, 3.6, -14, 6, 3, P.mood, { h: 4, c: "#7a3a1c" }); mouth(p, 3.6, -9.6, 5, moodMouth(P));
    const h = arm(p, 7.6, -10, swing(P, 0.5, -2.1, 0.1), 5.6, ch, { r: 1.4 }); held(p, h, -0.9 + max(0, P.arm) * 0.9, () => { p.limb(-1, 0, 8, 0, 0.9, 0.9, "#8a4f2c/w"); p.poly([5, 0, 5.6, -5, 11, -3.6, 9.4, 0, 11, 3], "#b9c4d2/x", { bv: 1.4 }); }); dizzy(p, P, 2, -31, 8);
  },
});
def("SOD", {
  name: "Soda Sprayer", w: 88, h: 76, gait: "step", die: "pop", lean: 0.05,
  draw(p, P) {
    const pr = P.s === "windup" ? P.ch : P.s === "attack" ? 1 - P.u : 0, bul = 1 + pr * 0.16, cup = "#e6352f/l";
    legs(p, P, { h: 7, s: 3.8, st: 4.5, r: 1.7, m: "#4a3a5a/l", shoe: "#fff1dc/l", sz: 3.2, up: 4, sole: "#c22a24" });
    body(p, P); arm(p, -8.6, -18, 2.3 - P.arm * 0.4, 9, "#fff1dc/l", { r: 1.8, hand: "#fff1dc/l", hr: 2.4, t: -0.6 });
    p.push().tr(0, -6).sc(bul, 1 + pr * 0.05).tr(0, 6); const b = p.poly([-10, -30, 10, -30, 7, -6, -7, -6], cup, { bv: 3.4 }); for (const x of [-6.4, 0, 6.4]) p.poly([x * 1.1 - 1.4, -30, x * 1.1 + 1.4, -30, x * 0.8 + 1, -6, x * 0.8 - 1, -6], "#fff1dc", { on: b }); p.pop();
    p.ell(0.6, -13, 4.6, 4, "#ffd23f/l", { on: b, sh: 1 }); p.map(1, -13, ["#.#", "###", "#.#"], { "#": "#c22a24" });
    // lid, straw hose; the lid rattles as pressure builds
    const lj = pr > 0.3 ? (P.f & 1 ? -1.6 : -0.4) - pr * 1.6 : 0; if (pr > 0.2) for (let i = -2; i <= 2; i++) p.ell(i * 4, -31, 3, 2.2 + hash(i, P.f) * 2, "#fff4e2/c", { nl: 1 });
    p.push().tr(0, lj).rot(pr > 0.4 ? (P.f & 1 ? 0.06 : -0.06) : 0); p.box(0, -31, 23, 3, "#dfe9f2/g", { r: 1.4, cyl: "y" }); p.ell(0, -33, 9, 3.4, "#eef6fb/g", { top: -32 }); p.pop();
    const s = swing(P, -0.25, -0.75, 0.05), tx = 6 + cos(s) * 17, ty = -30 + sin(s) * 12; p.curve(-1, -33 + lj, 0, -45 + lj, 9, -41 + lj, 1.7, 1.7, "#ff8fb0/l", { band: 5 }); p.curve(9, -41 + lj, tx - 2, -44, tx, ty, 1.7, 1.9, "#ff8fb0/l", { band: 5 });
    p.ell(tx, ty + 0.6, 2.3, 2.3, "#fff1dc/l"); arm(p, 8.4, -18, s + 0.4, 10, "#fff1dc/l", { r: 1.9, hand: "#fff1dc/l", hr: 2.6 });
    eyes(p, 3, -23.4, 8.4, 4, P.mood, { h: 5, c: "#3a9ad9" }); mouth(p, 3.6, -18.4, 6, moodMouth(P, "n")); if (pr > 0.4) { p.px(-3, -19, "#ffb0a8"); p.px(9, -19, "#ffb0a8"); }
    if (P.s === "attack" && P.f > 0) for (let i = 0; i < 9; i++) { const d = i * 2.4 + P.f * 2; p.ell(tx + d, ty + (hash(i, P.f) - 0.5) * d * 0.7, 2.6 - i * 0.16, 2.4 - i * 0.16, i % 3 ? "#fff4e2/c" : "#e8a27a/g", { a: 0.9 }); }
    dizzy(p, P, 1, -47);
  },
});
def("PCK", {
  name: "Pickle Roller", w: 76, h: 60, gait: "hop", amp: 0.5, die: "split",
  draw(p, P) {
    const roll = P.s === "special", R = 13, sk = "#6fae3a/l";
    if (!roll) legs(p, P, { h: 6, s: 4, st: 4, r: 1.5, m: "#4a7a2a/l", shoe: "#c23a2e/l", sz: 3, up: 4, sole: "#fff1dc" });
    if (roll) streaks(p, P, -12, -3, 22, "#dff0b0", 5); else body(p, P);
    const cy = roll ? -14 + (P.f & 1) * -1 : -18, an = roll ? (P.f / 6) * TAU : P.s === "windup" ? -P.u * 0.7 : P.lean * 0.6;
    p.push().tr(0, cy).rot(an); const o = p.ell(0, 0, R, R, sk, { f: 0.35 }); for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; p.ell(cos(a) * R * 0.98, sin(a) * R * 0.98, 1.7, 1.7, sk, { id: o }); }
    const f = p.ell(0, 0, R - 2.6, R - 2.6, "#c9dd7e/g", { nl: 1, f: 0.8 }); p.ell(0, 0, R - 4, R - 4, "#b4cf62/g", { on: f }); for (let i = 0; i < 9; i++) { const a = (i * TAU) / 9 + 0.2; p.push().tr(cos(a) * 7.6, sin(a) * 7.6).rot(a); p.ell(0, 0, 1.9, 0.9, "#eef5c4/g", { on: f, sh: 0 }); p.pop(); }
    if (roll) { eyes(p, 0, -1.6, 7, 3, "h", { h: 4 }); p.map(0, 3.6, ["####", ".##."], { "#": "#3a2030" }); p.pop(); return; } p.pop();
    p.box(0, cy - 7.6, 21, 3.6, "#d9362e/c", { on: [o, f] }); ribbon(p, P, -10, cy - 7, 8, "#d9362e/c", { w: 1.5, a: Math.PI - 0.4 });
    eyes(p, 3, cy - 1.8, 8, 4, P.mood, { h: 5, c: "#7a5a1c" }); mouth(p, 3.4, cy + 3.8, 7, moodMouth(P));
    arm(p, -11, cy + 2, 2.3 - P.arm * 0.6, 7, sk, { r: 1.6, hand: "#fff1dc/l", hr: 2.3, t: -0.6 }); arm(p, 11, cy + 2, swing(P, 0.7, -1.9, 0), 7, sk, { r: 1.6, hand: "#fff1dc/l", hr: 2.4 }); dizzy(p, P, 0, cy - 19);
  },
});
def("TRY", {
  name: "Tray Troll", w: 100, h: 76, gait: "heavy", die: "crumble", lean: 0.1,
  draw(p, P) {
    const sk = "#6f8fb8/r", sk2 = "#53709a/r", ap = "#d9362e/c";
    p.push().tr(P.lx, P.bob); for (let i = 0; i < 4; i++) p.box(-13 - i * 1.6, -22 - i * 1.2, 3, 20, i & 1 ? "#c98a3a/l" : "#a8462e/l", { r: 1.4, cyl: "x" }); p.pop();
    legs(p, P, { h: 9, s: 4.6, st: 5, r: 2.8, m: "#5a4a3a/c", shoe: sk2, sz: 4.6, up: 4 });
    body(p, P); arm(p, -10, -24, 2.1 - P.arm * 0.5, 15, sk2, { r: 2.8, hand: sk2, hr: 3.8 });
    const b = p.ell(0, -18, 11.6, 11, sk, { n: 2.4 }); p.poly([-7, -26, 9, -26, 10, -9, -8, -9], ap, { on: b }); p.map(1, -16.6, ["#...#", "#...#", ".###."], { "#": "#ffd23f" });
    const h = p.ell(4, -34, 10.4, 9.4, sk, { n: 2.5 }); p.ell(8, -29.6, 7, 4.8, sk, { id: h }); p.poly([-4, -35, -12, -41, -3, -39], sk2, { bv: 1.6 }); p.curve(-1, -41, -3, -48 + P.br, -7, -49, 1.6, 1.2, "#3a2a4a/h"); p.curve(3, -42, 3, -49 + P.br, 0, -51, 1.8, 1.2, "#3a2a4a/h");
    p.poly([-4, -40, 0, -45, 10, -45, 14, -40.6], ap, { sm: 2, puff: 2.6 }); p.poly([6, -41, 14, -41, 19, -38.4, 8, -38.6], "#b0281f/c", { bv: 1 }); p.ell(11.4, -33, 3.2, 2.8, sk, { t: 0.8 });
    eyes(p, 6, -36, 7.6, 3, P.mood, { h: 4, c: "#e0a020", w: "#fff3c4" }); mouth(p, 7.4, -29, 9, moodMouth(P, "f"), { h: 4 }); p.poly([3, -28, 5, -28, 4, -32], "#fff1dc/l", { nl: 1 }); p.poly([11, -28, 13, -28, 12.2, -32.4], "#fff1dc/l", { nl: 1 });
    p.ell(10, -24, 4.4, 4, sk); const a = arm(p, 10.4, -23.6, swing(P, 0.55, -1.9, 0.05), 15, sk, { r: 2.9, hand: sk, hr: 4 });
    held(p, a, swing(P, -1.2, 0.3, 0), () => { p.push().tr(8, 0).rot(P.s === "attack" ? P.f * 0.5 : 0); p.box(0, 0, 19, 13, "#c98a3a/l", { r: 3, bv: 2 }); p.box(0, 0, 14, 8, "#e0a75a/l", { r: 2, on: p.n, t: -0.4 }); p.ell(-3, -1, 3, 2, "#f6d060/g", { on: p.n }); p.line(1, 2, 5, -1, "#fff4d0"); p.pop(); }); dizzy(p, P, 4, -54);
  },
});
def("MAY", {
  name: "Mayo Blop", w: 80, h: 72, gait: "slime", amp: 0.7, die: "melt",
  draw(p, P) {
    const m = "#fff6dc/g", w = sin(P.a) * 1.2; body(p, P);
    const b = p.poly([-12, -2, -13, -9, -10, -16, -9, -25, -5, -33, 1 + w, -39, 7, -33, 10, -25, 11, -16, 14, -9, 13, -2, 6, -0.6, -4, -0.6], m, { sm: 3, puff: 6 }); p.ell(-14, -2.6, 5, 2.4, m); p.ell(13, -2.2, 6, 2.2, m); p.curve(-10, -11, 0, -6, 11, -12, 0.8, 0.8, "#e8d3b4", { on: b });
    // squeeze-bottle cap crown
    p.push().tr(1 + w * 0.6, -36).rot(P.lean * 0.6); p.poly([-6, 1, 6, 1, 4.4, -5, -4.4, -5], "#3f7fd0/l", { bv: 2 }); for (let i = -1; i <= 1; i++) p.line(i * 3, 0, i * 2.4, -4, "#2a5aa0"); p.poly([-2.6, -5, 2.6, -5, 1, -12, -1, -12], "#3f7fd0/l", { bv: 1.6 }); if (P.ch > 0.2) p.ell(0, -13 - P.ch, 1.6 + P.ch * 2.6, 1.6 + P.ch * 2.4, m); p.pop();
    eyes(p, 4 + w * 0.4, -24, 9, 5, P.mood, { h: 6, c: "#3f7fd0" }); p.ell(-4, -17.6, 1.8, 1.1, "#ffc0a8", { on: b, sh: 0 }); p.ell(11, -17.6, 1.8, 1.1, "#ffc0a8", { on: b, sh: 0 }); mouth(p, 4.4, -17, 7, moodMouth(P, "f"), { r: "#a8603c" });
    const s = P.arm, h = [15 + max(0, s) * 7, -14 - max(0, -s) * 15]; p.curve(9, -16, 15, -18, h[0], h[1], 3.4, 3, m); p.curve(-9, -15, -16, -15, -15 - s * 2, -8 - max(0, -s) * 12, 3.2, 2.8, m, { t: -0.6 });
    held(p, [h[0], h[1], swing(P, -1.2, -1.9, -0.1)], 0, () => { p.box(4, 0, 12, 2, "#b9c4d2/x", { r: 0.8 }); p.ell(12, 0, 4, 3, "#dfe7ef/x"); p.ell(12, -1.4, 3.2 + P.ch * 1.6, 2.6 + P.ch * 1.6, m); }); drip(p, P, -9, -13, m, 0.3, 5); dizzy(p, P, 2, -53);
  },
});
def("NUG", {
  name: "Nugget Ninja", w: 84, h: 64, lean: 0.34, amp: 0.7, die: "split",
  draw(p, P) {
    const n = "#d98a2c/b", w = "#2b2f4a/c";
    ribbon(p, P, -7 + P.lx, -25 + P.bob, 17, "#e0342c/c", { w: 1.6, w1: 1.1, a: Math.PI - 0.1, fl: 2.2 }); ribbon(p, P, -7 + P.lx, -24 + P.bob, 14, "#e0342c/c", { w: 1.4, w1: 0.9, a: Math.PI + 0.22, ph: 1.6 });
    legs(p, P, { h: 9, s: 3.4, st: 8, r: 1.8, m: w, shoe: "#1c1e30/l", sz: 3, up: 5 }); body(p, P);
    if (P.s === "attack" || P.s === "walk") streaks(p, P, -10, -8, 16, "#ffe2a8", P.s === "attack" ? 5 : 2);
    p.push().tr(-5, -20).rot(-0.75); p.box(0, 0, 2, 22, "#6b4426/w", { r: 0.6 }); p.box(0, -9.6, 5, 2, "#d9a441/x"); p.pop();
    arm(p, -7, -16, 2.6 - P.arm * 0.8, 8, w, { r: 1.7, hand: n, hr: 2, t: -0.6 });
    const b = p.poly([-9, -9, -10.6, -17, -8, -26, -2, -30, 5, -29, 10, -23, 9.6, -14, 7, -7, 0, -5.6], n, { sm: 3, puff: 5 }); for (let i = 0; i < 9; i++) p.px(-7 + hash(i, 1) * 15, -8 - hash(i, 2) * 6, i & 1 ? "#ffd98a" : "#9a5618");
    p.box(0, -24.4, 24, 4.4, "#e0342c/c", { on: b }); p.box(4, -24.4, 7, 3, "#b9c4d2/x", { r: 0.6, nl: 1 }); p.px(4, -24.6, "#5a6478"); p.poly([-12, -15, 12, -16, 12, -11, 0, -8, -12, -10], w, { on: b }); p.box(0, -19.6, 24, 4.6, "#f0bd7c/m", { on: b });
    eyes(p, 4, -19.6, 7.4, 4, P.mood, { h: 4, c: "#c22a24" });
    const h = arm(p, 7, -15, swing(P, 0.35, -2.7, 0.02), 10, w, { r: 1.8, hand: n, hr: 2.2 }); held(p, h, swing(P, -1.4, 0.4, 0.04), () => { p.box(1.6, 0, 1.6, 5, "#d9a441/x"); p.poly([2, -1.2, 16, -1.6, 20, 0.4, 16, 1, 2, 1.2], "#eef4fa/x", { bv: 1 }); }); if (P.s === "attack" && P.f < 4) p.arc(6, -14, 22, 2, -1.2, 0.5, "#ffffff", { a: 0.6 }); dizzy(p, P, 1, -36);
  },
});
def("SES", {
  name: "Sesame Bruiser", w: 156, h: 104, elite: 1, gait: "heavy", die: "crumble", lean: 0.12,
  draw(p, P) {
    const bn = "#dc9440/l", bn2 = "#f0c07a/b", gl = "#d8302a/l", pt = "#e8b730/c";
    legs(p, P, { h: 17, s: 8, st: 8, r: 5, m: pt, shoe: "#c2281f/l", sz: 6.6, up: 6, fy: 3, sole: "#fff1dc" }); body(p, P);
    const a2 = arm(p, -17, -40, 1.2 - P.arm * 0.9, 17, bn, { r: 5, t: -0.7, bend: 0.9 }); p.ell(a2[0], a2[1], 8, 7.4, gl, { t: -0.5 });
    // slab torso with patty belt and lettuce frill
    const b = p.poly([-18, -46, -8, -50, 8, -50, 19, -46, 17, -30, 13, -19, -12, -19, -16, -30], bn2, { sm: 2, puff: 7 }); p.line(0, -45, 0, -28, "#b87a38", { on: b }); p.curve(-12, -36, -5, -32, -1, -36, 0.7, 0.7, "#b87a38", { on: b }); p.curve(1, -36, 6, -32, 13, -36, 0.7, 0.7, "#b87a38", { on: b }); p.line(-6, -29, 6, -29, "#c98a48", { on: b });
    p.poly([-16, -22, -12, -26, -8, -22, -4, -26, 0, -22, 4, -26, 8, -22, 12, -26, 16, -21, 13, -18, -13, -18], "#7ec24a/f", { sm: 1, puff: 1.6 }); p.box(0, -17.6, 31, 6, "#6b3a22/r", { r: 2.8, cyl: "y" }); p.ell(1, -17.6, 6.4, 5, "#ffd23f/x"); p.map(1.4, -17.4, [".#.", "###", "#.#"], { "#": "#a8231c" });
    // bun head
    p.box(4, -52, 14, 5, bn2, { r: 2 }); const h = p.poly([-10, -54, -11, -63, -5, -72, 5, -74.6, 15, -72, 20, -63, 19, -54, 4, -51.6], bn, { sm: 3, puff: 8 }); p.poly([-10, -57.4, 19.4, -57.4, 19, -53, 4, -51, -10, -53], bn2, { on: h }); p.line(-10, -57.6, 19, -57.6, "#8a4a1c", { on: h }); for (const [x, y] of [[-5, -66], [1, -70], [7, -71], [12, -68], [-1, -65], [15, -64], [-7, -61], [6, -67]]) p.ell(x, y, 1.4, 1, "#fff0c0/l", { nl: 1 });
    p.poly([-4, -65.4, 5, -62.4, 5, -60.6, -4, -63], "#7a3a14/h"); p.poly([19, -65.6, 9, -62.4, 9, -60.6, 19, -63.4], "#7a3a14/h"); eyes(p, 7, -60.4, 9.6, 5, P.mood === "n" ? "a" : P.mood, { h: 5, c: "#c22a24" }); mouth(p, 7.6, -55.6, 11, moodMouth(P, "g"), { h: 4 }); p.box(14, -53, 4, 2, "#fff1dc", { nl: 1 });
    p.ell(18.6, -43, 8, 7.4, bn2); const a = arm(p, 19, -41, swing(P, 0.5, -2.7, 0.02), 20, bn, { r: 5.2, bend: P.arm > 0.5 ? 0.05 : 0.8 }); p.ell(a[0] + 2, a[1], 10, 9, gl); p.ell(a[0] + 1, a[1] - 6.6, 4, 3.4, gl); p.box(a[0] - 6.6, a[1] + 1, 4, 10, "#fff1dc/l", { r: 1.4 }); p.map(a[0] + 4, a[1] + 1, [".#.", "###", ".#."], { "#": "#ffd23f" });
    if (P.s === "windup") puffs(p, P, 18, -60, 3, { r: 2.4, h: 10, dx: 5 }); if (P.s === "attack" || P.s === "special") streaks(p, P, -18, -20, 34, "#ffe2a8", 6); dizzy(p, P, 5, -80, 15);
  },
});
def("DFJ", {
  name: "Deep Fry Juggernaut", w: 150, h: 112, elite: 1, gait: "heavy", die: "melt", lean: 0.05,
  draw(p, P) {
    const st = "#9aa3b4/x", dk = "#4c4660/x", oil = "#f2a92a/g", hot = P.ch;
    legs(p, P, { h: 14, s: 10, st: 6, r: 5.4, m: dk, shoe: st, sz: 8, up: 4, fy: 3.4 }); body(p, P);
    const bk = (hd, t) => { p.poly([hd[0] - 8, hd[1] - 4, hd[0] + 9, hd[1] - 4, hd[0] + 6.6, hd[1] + 9, hd[0] - 6, hd[1] + 9], "#c4ccd8/x", { bv: 2, t }); const i = p.n; for (let k = 0; k < 3; k++) { p.line(hd[0] - 7, hd[1] - 1 + k * 3.4, hd[0] + 8, hd[1] - 1 + k * 3.4, "#5a5670", { on: i }); p.line(hd[0] - 4 + k * 4, hd[1] - 4, hd[0] - 3.4 + k * 3.6, hd[1] + 9, "#5a5670", { on: i }); } for (let k = 0; k < 4; k++) p.box(hd[0] - 5 + k * 3.4, hd[1] - 7 - (k & 1) * 2, 2.8, 9, "#f6c64a/b", { r: 0.5, bv: 1, t }); };
    const a2 = arm(p, -23, -40, 2 - P.arm * 0.7, 21, dk, { r: 4.6, t: -0.6 }); bk(a2, -0.5);
    const b = p.poly([-24, -52, 24, -52, 21, -16, 14, -12, -14, -12, -21, -16], st, { bv: 5 }); p.box(0, -52, 54, 6, "#d8302a/l", { r: 2.4, cyl: "y" }); p.ell(0, -55, 23, 5, dk, { f: 0.6 }); p.ell(0, -55, 20.6, 3.8, oil, { f: 0.5 }); for (let i = 0; i < 7; i++) { const t = (P.t + hash(i, 1)) % 1; p.ell(-16 + i * 5.4, -55 - t * 2 * (1 + hot * 2), 1 + t * (1.6 + hot * 2), 1 + t * (1.4 + hot * 2), t > 0.8 ? "#fff0b0/g" : oil, { nl: 1 }); } p.glow(0, -56, 26, "#ffb43a", 0.3 + hot * 0.5);
    for (let i = 0; i < 6; i++) { p.push().tr(-13 + i * 5, -55).rot((i - 2.5) * 0.16 + sin(P.a + i) * 0.05); p.box(0, -7, 3.4, 13 + (i % 3) * 3, "#f6c64a/b", { r: 0.6, bv: 1.2 }); p.pop(); } drip(p, P, -19, -50, oil, 0.1, 9); drip(p, P, 14, -50, oil, 0.55, 12); drip(p, P, 21, -50, oil, 0.8, 6);
    // control-panel face
    p.box(4, -37, 32, 17, dk, { r: 4, bv: 2 }); const m = P.mood === "h" || P.mood === "d" || P.mood === "s" ? P.mood : 0; if (m) eyes(p, 5, -39, 13, 6, m, { h: 6, k: "#ffb43a", w: "#fff0c0" }); else for (const s of [-1, 1]) { p.poly([5 + s * 3, -36.4, 5 + s * 3.4, -40, 5 + s * 11, -43, 5 + s * 11, -37], (hot > 0.4 ? "#ff6a2a" : "#ffc23a") + "/e"); p.px(5 + s * 6, -39, "#fff8d8"); } p.glow(5, -39, 16, "#ff9a2a", 0.5); p.box(5, -31.6, 20, 4, "#2a1424", { r: 1.4, bv: 0 }); for (let i = 0; i < 6; i++) p.poly([-3.4 + i * 3.3, -33.6, -0.4 + i * 3.3, -33.6, -1.9 + i * 3.3, -30.4 - P.open], "#dfe6f2/x", { nl: 1 });
    p.ell(-15, -22, 3.6, 3.6, "#d8302a/l"); p.line(-15, -22, -15 + cos(P.a * 0.5) * 2, -24, "#fff1dc"); p.box(9, -21, 14, 5, "#2a1424", { r: 1, bv: 0 }); p.map(9, -21, hot > 0.5 ? ["#.##.##", "#.#..#.", "#.##.##"] : ["##.#.#.", ".#.#.##", "##.#.#."], { "#": "#ff5a3a" });
    p.ell(-23, -44, 7.6, 7, "#d8302a/l", { t: -0.4 }); p.ell(24, -44, 8.4, 7.6, "#d8302a/l"); const a = arm(p, 25, -40, swing(P, 1.4, -1.5, 0.7), 22, dk, { r: 4.8, bend: 0.3 }); bk(a, 0); if (P.s === "windup") puffs(p, P, 0, -62, 5, { r: 4, h: 18, sw: 3 }); if (P.s === "attack" && P.f > 1) for (let i = 0; i < 7; i++) p.ell(a[0] - 16 + i * 6, a[1] + 8 - hash(i, P.f) * 14, 2.4, 2.4, oil); dizzy(p, P, 3, -82, 17);
  },
});
