/* Çok Şeker Patisserie – sweet on the outside only. */
import { def, legs, arm, held, swing, ribbon, streaks, charge, puffs, drip, body, eye, eyes, mouth, dizzy, moodMouth, sin, cos, abs, lerp, min, max, TAU, clamp, hash, round } from "./rig.js";
const SPR = ["#ff5a8a", "#ffd23f", "#5fc8f2", "#8fe06a", "#fff6e4"];
const sprinkle = (p, on, n, x0, y0, w, h, s) => { for (let i = 0; i < n; i++) { const x = x0 + hash(i, s) * w, y = y0 + hash(i, s, 2) * h, c = SPR[i % 5]; p.line(x, y, x + (i & 1 ? 1 : 0), y + (i & 1 ? 0 : 1), c, { on }); } };

def("JLY", {
  name: "Jelly Jester", w: 80, h: 72, gait: "hop", amp: 1.3, die: "melt", lean: 0.1,
  draw(p, P) {
    const j = "#f04a7a/j", j2 = "#7a3fc0/l", w = sin(P.a) * 1.4; body(p, P); p.ell(0, -2.6, 13, 2.8, "#c22a5a/g");
    const b = p.poly([-13, -3, -12, -13, -8, -22, 0, -25, 8, -22, 12, -13, 13, -3, 6, -1.6, -6, -1.6], j, { sm: 2, puff: 6 }); for (let i = -2; i <= 2; i++) p.curve(i * 2, -24, i * 5.4, -14, i * 5.4, -2, 0.7, 0.7, i & 1 ? "#ff8fb0" : "#c22a5a", { on: b }); p.ell(-6, -17, 2, 3, "#ffd0e0", { on: b, sh: 0 }); p.ell(6, -6, 1.6, 1.6, "#ffd23f/g", { on: b }); p.ell(-4, -7, 1.6, 1.6, "#8fe06a/g", { on: b });
    p.ell(1, -25, 8.4, 3, "#fff1dc/c"); for (let i = -2; i <= 2; i++) p.poly([i * 3.8 - 1.4, -24, i * 3.8 + 3.4, -24, i * 3.8 + 1, -20], i & 1 ? "#ffd23f/c" : "#fff1dc/c", { bv: 1 });
    const h = p.ell(1, -31, 8, 7, "#ffe6d8/m", { n: 2.2 }); p.poly([-7, -34, -9, -39, -16 - w, -39 + w, -19 - w, -33 + w, -13, -34, -2, -37], j2, { sm: 2, puff: 3 }); p.poly([9, -34, 11, -39, 18 + w, -39 - w, 21 + w, -32 - w, 14, -34, 3, -37], "#ffd23f/c", { sm: 2, puff: 3 }); p.poly([-6, -35, -3, -42, 1 + w, -49, 5, -42, 8, -35, 1, -37], "#2fb8a8/c", { sm: 2, puff: 3 }); p.ell(-19 - w, -31.6 + w, 1.9, 1.9, "#ffd23f/x"); p.ell(21 + w, -30.6 - w, 1.9, 1.9, "#ff5a8a/g"); p.ell(1 + w, -50, 1.9, 1.9, "#ffd23f/x");
    eyes(p, 3.4, -31, 7, 3, P.mood, { h: 4, c: "#7a3fc0" }); p.px(7.4, -28.4, "#ff5a8a"); p.px(-0.6, -28.4, "#ff5a8a"); p.ell(4, -28.6, 1.2, 1.1, "#e0342c/g"); mouth(p, 4, -26.8, 6, P.s === "idle" ? "g" : moodMouth(P)); arm(p, -11, -16, 2.6 - P.arm * 0.8, 8, j, { r: 1.8, hand: "#fff1dc/l", hr: 2.4 }); const a = arm(p, 11, -16, swing(P, 0.3, -2.2, 0), 9, j, { r: 1.8, hand: "#fff1dc/l", hr: 2.5 }); held(p, a, -0.9 + max(0, P.arm) * 0.8, () => { p.box(4, 0, 9, 1.4, "#ffd23f/l"); p.ell(10, 0, 3.4, 3.4, "#7a3fc0/g"); p.poly([12, -2, 16, -4, 14, 0, 16, 4, 12, 2], "#ff5a8a/c"); }); dizzy(p, P, 1, -54);
  },
});
def("CGR", {
  name: "Candy Gremlin", w: 68, h: 54, gait: "hop", amp: 0.8, die: "shatter",
  draw(p, P) {
    const c = "#e83a6a/g"; legs(p, P, { h: 5, s: 2.8, st: 4, r: 1.2, m: "#5a3fb0/l", shoe: "#fff1dc/l", sz: 2.4, up: 3 }); body(p, P); const w = sin(P.a) * 1.2; for (const s of [-1, 1]) { p.poly([s * 7, -14, s * 13, -21 - w, s * 17, -19, s * 15, -15, s * 18, -12, s * 14, -8 + w, s * 7, -12], "#ffb0cc/c", { bv: 1.6 }); p.line(s * 8, -13.4, s * 15, -17, "#e86a94"); p.line(s * 8, -12.8, s * 15, -11, "#e86a94"); }
    const b = p.ell(0, -13, 9, 8.6, c); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.3; p.curve(0, -13, cos(a + 0.5) * 6, -13 + sin(a + 0.5) * 6, cos(a + 0.9) * 10, -13 + sin(a + 0.9) * 10, 0.6, 2.2, "#fff4ee", { on: b }); } p.ell(3, -12, 6, 5, "#ffd8e0/m", { on: b, t: 0.6 }); eyes(p, 3.4, -13.4, 6, 3, P.mood, { h: 4, c: "#5a3fb0" }); mouth(p, 3.6, -9.6, 6, moodMouth(P, "g"), { sharp: 1 }); p.poly([-5, -20, -4, -25, -1, -21], "#5a3fb0/l"); p.poly([1, -21.4, 4, -26, 5.6, -20.6], "#5a3fb0/l");
    const h = arm(p, 7, -9, swing(P, 0.5, -2.1, 0.1), 6, "#5a3fb0/l", { r: 1.2, hand: "#5a3fb0/l", hr: 1.6 }); held(p, h, -0.8 + max(0, P.arm) * 0.9, () => { p.box(4, 0, 9, 1.2, "#fff1dc/l"); p.ell(9, 0, 3.2, 3.2, "#5fc8f2/g"); p.arc(9, 0, 1.6, 0.8, 0, 4, "#ffffff"); }); arm(p, -7, -9, 2.4, 5, "#5a3fb0/l", { r: 1.2, t: -0.5 }); dizzy(p, P, 1, -30, 8);
  },
});
def("MAC", {
  name: "Macaron Bomber", w: 88, h: 72, gait: "step", die: "pop",
  draw(p, P) {
    const m = "#c39af0/l", cr = "#fff1dc/c", lt = P.ch > 0.1 || P.s === "attack"; legs(p, P, { h: 7, s: 3.8, st: 5, r: 1.7, m: "#6b4aa8/l", shoe: "#3a2a5e/l", sz: 3.2, up: 4 }); body(p, P); arm(p, -10, -18, 2.3 - P.arm * 0.4, 8, "#6b4aa8/l", { r: 1.7, hand: "#3a2a5e/l", hr: 2.4, t: -0.6 });
    p.ell(0, -12, 12.6, 6.6, m, { n: 2.4 }); for (let i = -4; i <= 4; i++) p.ell(i * 2.9, -15.8 + abs(i) * -0.1, 1.9, 1.6, "#a878dc/b"); p.ell(0, -18.6, 11.8, 3, cr); for (let i = -4; i <= 4; i++) p.ell(i * 2.9, -21, 1.9, 1.6, "#a878dc/b"); const b = p.ell(0, -26.6, 13, 8.4, m, { n: 2.4 }); p.ell(-5, -31, 3.4, 1.4, "#efdcff", { on: b, sh: 0 });
    // goggles + burning fuse
    p.box(1, -29, 25, 2.6, "#5a3a2a/l", { on: b }); p.curve(2, -34, 4, -40, 9, -40, 0.9, 0.8, "#e8d8b0/l"); if (P.s !== "death") { const f = P.f & 1; p.ell(9.6, -40.6, 1.6 + f * 0.6, 1.6 + f * 0.6, "#ffe45a/e"); p.px(9.6 + (f ? 2 : -2), -43, "#ff8a1e"); p.glow(9.6, -41, 8, "#ffb43a", 0.7); }
    for (const x of [-0.4, 9]) { p.ell(x, -27, 4.6, 4.4, "#d9a441/x"); if (P.mood === "h" || P.mood === "d" || P.mood === "s") eye(p, x, -27, 4, P.mood, x < 4 ? 1 : -1, { h: 5 }); else { p.ell(x, -27, 3.2, 3, "#8fe0f2/g"); p.box(x + 1, -26.6 + (P.mood === "a" ? 0.4 : 0), 2, 3, "#1b1220"); if (P.mood === "a") p.line(x - 3, -30 + (x < 4 ? 0 : 1.4), x + 3, -30 + (x < 4 ? 1.4 : 0), "#1b1220"); } } mouth(p, 4.6, -20.4, 7, moodMouth(P));
    const a = arm(p, 11, -18, swing(P, 0.3, -2.3, 0), 10, "#6b4aa8/l", { r: 1.8, hand: "#3a2a5e/l", hr: 2.6 }); if (P.s !== "attack" || P.f < 2) { p.push().tr(a[0] + 2, a[1] - 5); p.ell(0, 1.8, 5.6, 3, "#ff8fb0/l"); p.ell(0, 0, 5, 1.4, cr); p.ell(0, -2, 5.6, 3, "#ff8fb0/l"); p.line(1, -5, 3, -8, "#e8d8b0"); if (lt) { p.ell(3, -8.6, 1.6, 1.6, "#ffe45a/e"); p.glow(3, -8, 9, "#ffb43a", 0.8); } p.pop(); } dizzy(p, P, 1, -46);
  },
});
def("DNT", {
  name: "Donut Roller", w: 76, h: 60, gait: "hop", amp: 0.5, die: "crumble",
  draw(p, P) {
    const roll = P.s === "special", R = 13.6; if (!roll) legs(p, P, { h: 6, s: 4, st: 4.4, r: 1.6, m: "#d98a3a/b", shoe: "#5fc8f2/l", sz: 3.2, up: 4, sole: "#ffffff" }); if (roll) streaks(p, P, -12, -3, 22, "#ffd0e4", 5); else body(p, P);
    const cy = roll ? -14.4 - (P.f & 1) : -19, an = roll ? (P.f / 6) * TAU : P.s === "windup" ? -P.u * 0.8 : 0; p.push().tr(0, cy).rot(an); const o = p.ell(0, 0, R, R * 0.98, "#d9943f/b", { n: 2.1 }); p.poly([-12, 1, -11, -6, -6, -11.4, 0, -12.6, 6, -11.4, 11, -6, 12, 1, 9.6, 5, 7, 2.6, 4, 7.4, 0, 5, -4, 8, -7, 3.6, -9.6, 5.6], "#ff7fb4/g", { on: o, t: 0.2 }); sprinkle(p, o, 16, -10, -11, 20, 15, 3); if (roll) p.ell(0, 0, 3.6, 3.6, "#6b3a22/l", { nl: 0 }); p.pop();
    if (roll) return; eyes(p, 3.4, cy - 1.4, 9, 5, P.mood, { h: 5, c: "#3a9ad9" }); p.ell(3.8, cy + 5.4, 3.4 + P.open * 1.4, 2.6 + P.open * 1.8, "#5a1c2c/l"); p.ell(4, cy + 6.6, 1.9 + P.open, 1 + P.open, "#ff6a7a/g", { on: p.n }); p.box(4, cy + 3.6, 4, 1.4, "#fff6e4", { on: p.n });
    arm(p, -11.6, cy + 3, 2.3 - P.arm * 0.6, 7, "#d98a3a/b", { r: 1.6, hand: "#ffffff/l", hr: 2.4, t: -0.6 }); arm(p, 12, cy + 3, swing(P, 0.6, -2, 0), 7, "#d98a3a/b", { r: 1.6, hand: "#ffffff/l", hr: 2.5 }); dizzy(p, P, 1, cy - 19);
  },
});
def("CHD", {
  name: "Chocolate Dripper", w: 92, h: 76, gait: "slime", amp: 0.7, die: "melt",
  draw(p, P) {
    const c = "#5a2c1c/g", c2 = "#7a4028/g", w = sin(P.a) * 1.4; p.ell(-2, -1.8, 17, 2.8, c); p.ell(-19 - w, -1.6, 3.4, 1.5, c); body(p, P);
    // half-unwrapped chocolate bar whose top is melting
    p.poly([-11, -26, 11, -26, 11, -4, -11, -4], "#d9405a/l", { bv: 1.6 }); const wr = p.n; p.box(0, -12, 23, 8, "#ffd23f/l", { on: wr }); p.map(1, -12, ["#.#.#", "#####", ".###."], { "#": "#a8283c" }); p.poly([-12, -27, -8, -23.6, -4, -27, 0, -23.4, 4, -27, 8, -23.6, 12, -27, 11, -21, -11, -21], "#dfe6f2/x", { bv: 1.4 });
    p.poly([-9.6, -45, 10, -45, 10, -25, -9.6, -25], c2, { bv: 1.4 }); const b = p.n; for (const x of [-3.2, 3.6]) p.line(x, -44, x, -26, "#3a1a10", { on: b }); p.line(-9, -35, 9.6, -35, "#3a1a10", { on: b }); p.poly([-11, -44, -9, -48.6, 0, -50 - w * 0.4, 9, -48.6, 11.4, -44, 10.6, -38, 8, -42, 6, -34, 3, -41, -1, -37, -4, -42, -7, -33, -9.6, -41], c, { sm: 2, puff: 3 }); eyes(p, 3.4, -35.6, 9, 5, P.mood, { h: 5, c: "#e8842a", w: "#fff0dc" }); mouth(p, 4, -29.8, 7, moodMouth(P, "f"), { h: 3 });
    const u = P.arm; const h = [20 + max(0, u) * 7, -20 - max(0, -u) * 20]; p.curve(9, -31, 17, -32, h[0], h[1], 2.6, 3.6, c); p.curve(-9, -31, -17, -30, -18, -17 - max(0, -u) * 14, 2.4, 3.2, c, { t: -0.4 }); drip(p, P, h[0], h[1] + 2, c, 0, 6); drip(p, P, -18, -15 - max(0, -u) * 14, c, 0.5, 6); if (P.s === "attack" && P.f > 1) for (let i = 0; i < 7; i++) p.ell(h[0] + 3 + i * 2.4, h[1] - i * 1.6 + i * i * 0.6, 3 - i * 0.26, 2.6 - i * 0.2, c); dizzy(p, P, 1, -56);
  },
});
def("CUP", {
  name: "Cupcake Crab", w: 116, h: 72, gait: "glide", die: "crumble",
  draw(p, P) {
    const r = "#e8563a/l", fr = "#ffb0cc/c"; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const ph = P.a * 2 + i * 2.1 + (s > 0 ? 3.1 : 0), k = P.k ? 1 : 0.15, x = s * (6 + i * 3.4), fx = s * (12 + i * 4.4) + sin(ph) * 2.6 * k; p.tube([x + P.lx, -9 + P.bob, (x + fx) / 2 + s * 3, -10, fx, -1.4 - max(0, cos(ph)) * 3 * k], 1.8, 1, r, { t: s < 0 ? -0.7 : -0.1 }); } body(p, P);
    const claw = (x, y, a, s, t) => { p.push().tr(x, y).rot(a).sc(1, s); const op = P.s === "windup" ? 0.55 : P.s === "attack" ? (P.f < 3 ? 0.05 : 0.2) : 0.28; p.push().rot(-op); p.poly([-2, -1, 2, -6, 10, -7.4, 16, -2.4, 8, -2.6, 4, 1], r, { sm: 2, puff: 3.4, t }); p.pop(); p.push().rot(op); p.poly([-2, 1, 3, 5.4, 9, 5.6, 14.6, 1.6, 8, 1.4, 4, -1], r, { sm: 2, puff: 3, t }); p.pop(); p.ell(0, 0, 4, 4, r, { t }); p.pop(); };
    const u = P.arm, up = max(0, -u), dn = max(0, u); p.curve(-10, -13, -20, -13, -22, -21 - up * 12, 2.4, 2, r, { t: -0.6 }); claw(-22, -23 - up * 12, -2.1 + dn, -1, -0.5);
    p.poly([-14, -21, 14, -21, 10.6, -5, -10.6, -5], "#f7e3ba/c", { bv: 2 }); const c = p.n; for (let i = -3; i <= 3; i++) p.poly([i * 4 - 0.9, -21, i * 4 + 0.9, -21, i * 3.1 + 0.7, -5, i * 3.1 - 0.7, -5], "#e86a94", { on: c }); eyes(p, 3, -13.4, 11, 5, P.mood, { h: 5, c: "#2f8fd0" }); mouth(p, 3.6, -8.4, 7, moodMouth(P, "f"), { h: 3 });
    p.ell(0, -23.6, 16.4, 6, fr, { n: 2.4 }); p.ell(0.4, -29.4, 12, 5.4, fr, { n: 2.4 }); p.ell(1, -34.6, 7.6, 4.6, fr); p.curve(1, -37, 1, -42, 4.6, -42, 2.8, 0.9, fr); sprinkle(p, [p.n, p.n - 1, p.n - 2, p.n - 3], 20, -13, -36, 27, 15, 5); p.ell(-6, -39, 2.8, 2.8, "#e0283c/g"); p.curve(-6, -41, -7, -44, -4, -46, 0.5, 0.5, "#5a8a3a");
    p.curve(11, -13, 21, -12, 24 + dn * 6, -20 - up * 16 + dn * 8, 2.6, 2.2, r); claw(25 + dn * 6, -22 - up * 16 + dn * 8, -1 + dn * 1.1 - up * 0.4, 1.12, 0); dizzy(p, P, 1, -50);
  },
});
def("SGC", {
  name: "Sugarcube Golem", w: 116, h: 88, gait: "heavy", die: "shatter", lean: 0.04,
  draw(p, P) {
    const cube = (x, y, s, t = 0, o = {}) => { const h = s * 0.42; const id = p.poly([x - s, y - h, x, y - h * 2, x + s, y - h, x + s, y + s * 0.75, x, y + s * 0.75 + h, x - s, y + s * 0.75], "#f4eef6/s", { t, bv: 0.7 }); p.poly([x - s, y - h, x, y - h * 2, x + s, y - h, x, y], "#ffffff/s", { on: id, sh: 0, t: 4.9 + t * 0.4 }); p.poly([x, y, x + s, y - h, x + s, y + s * 0.75, x, y + s * 0.75 + h], "#cfc4e2/s", { on: id, sh: 0, t: 4 + t }); p.line(x, y, x, y + s * 0.75 + h - 1, "#ffffff", { on: id }); p.line(x - s, y - h, x, y, "#ffffff", { on: id }); return id; };
    for (const s of [-1, 1]) { const q = s < 0 ? P.L : P.R, l = s < 0 ? P.lL : P.lR; cube(s * 10 + q * 4 + P.lx, -7 - l * 3, 7, s < 0 ? -0.6 : 0); } body(p, P); const u = P.arm, up = max(0, -u), dn = max(0, u); cube(-23, -34 - up * 4, 7, -0.7); cube(-26 - dn, -20 - up * 20, 7.4, -0.6);
    cube(-9.6, -24, 11, -0.2); cube(10, -24, 11, -0.1); cube(0, -30, 12.4, 0.1); p.ell(-14, -18, 2.4, 1.6, "#ff8fb0/g"); p.poly([-4, -19, 0, -21, 4, -19, 2, -13, -2, -13], "#ff8fb0/g", { bv: 1.6 }); p.glow(0, -17, 9, "#ff8fd0", 0.4);
    const h = cube(3, -52, 11.6, 0.2); eyes(p, 5, -48.4, 10, 5, P.mood, { h: 5, c: "#e0508a", s2: 5 }); mouth(p, 5.4, -42.6, 9, moodMouth(P, "f"), { h: 4 }); p.curve(-8, -58, -14, -66, -8, -68, 2.2, 1.2, "#ff8fb0/g"); p.curve(12, -58, 19, -66, 13, -69, 2.2, 1.2, "#ff8fb0/g"); p.line(-6, -56, -3, -52, "#b8a8cc", { on: h }); cube(24, -35 - up * 4, 7.6, 0); cube(28 + dn * 7, -21 - up * 24 + dn * 3, 8.6, 0.2); for (let i = 0; i < 4; i++) { const t = (P.t + i / 4) % 1; p.px(-18 + i * 12, -12 + t * 11, "#ffffff"); } dizzy(p, P, 3, -72, 15);
  },
});
def("PDU", {
  name: "Pastry Duelist", w: 172, h: 108, elite: 1, lean: 0.18, die: "split",
  draw(p, P) {
    const cr = "#e0a050/b", bl = "#4a4fa8/c", gd = "#f0c050/x", wh = "#fff6ea/c"; ribbon(p, P, -9 + P.lx, -46 + P.bob, 30, "#c23a6a/c", { w: 7, w1: 5, a: Math.PI - 0.8, fl: 4 });
    legs(p, P, { h: 20, s: 6, st: 11, r: 4, m: wh, shoe: "#6b3a22/l", sz: 5.4, up: 6, fy: 3, sole: "#2c1c1a" }); body(p, P); for (const s of [-1, 1]) p.box(s * 6, -11, 9, 6, "#6b3a22/l", { r: 2, t: s < 0 ? -0.6 : 0 }); arm(p, -11, -43, 2.7 - P.arm * 0.6, 17, bl, { r: 3.6, hand: wh, hr: 3.4, t: -0.7, bend: -0.7 });
    const b = p.poly([-12, -48, -5, -52, 7, -52, 14, -48, 12, -32, 15, -18, 6, -20, 0, -17, -6, -20, -13, -18, -10, -32], bl, { sm: 2, puff: 5 }); p.poly([-3, -52, 5, -52, 4, -30, -1, -30], wh, { on: b }); for (let i = 0; i < 4; i++) p.px(1, -48 + i * 4.6, "#f0c050"); p.box(1, -29.6, 26, 3.4, "#6b3a22/l", { on: b }); p.ell(2, -29.6, 2.8, 2.6, gd); for (const s of [-1, 1]) { p.line(s * 7, -47, s * 3 + 1, -44, "#f0c050", { on: b }); p.line(s * 7, -42, s * 3 + 1, -40, "#f0c050", { on: b }); } p.poly([-4, -53, 1, -50, 7, -53, 5, -46, 1.4, -43, -2, -46], wh, { sm: 1, puff: 2 });
    // croissant face: curled horns of pastry
    const h = p.ell(2, -61, 10.6, 9.6, cr, { n: 2.2 }); for (const x of [-4, 1, 6, 10]) p.curve(x - 1, -71, x - 3, -62, x, -52, 0.7, 0.7, "#a8641e", { on: h }); p.tube([-8, -62, -15, -59, -17, -52], 5, 1.4, cr, { band: 4 }); p.tube([12, -62, 19, -59, 20, -52], 5, 1.4, cr, { band: 4 });
    p.poly([-14, -68, -8, -71, 1, -72.6, 14, -70, 22, -65, 12, -66.4, 0, -67, -9, -66], bl, { sm: 1, puff: 2 }); p.poly([-8, -70, -6, -79, 3, -81, 12, -78, 13, -69.6, 2, -71.6], bl, { sm: 2, puff: 4 }); p.box(3, -71.6, 20, 2.4, gd, { on: p.n }); p.tube([-4, -78, -14, -86 + P.br, -21, -80, -22, -72], 3.4, 1, "#ff8fb0/f"); eyes(p, 6, -61, 8, 4, P.mood === "n" ? "a" : P.mood, { h: 4, c: "#4a4fa8" }); p.curve(5, -55.6, 0, -53.6, -4, -57, 1, 0.5, "#5a2a14/h"); p.curve(7, -55.6, 12, -53.6, 16, -57, 1, 0.5, "#5a2a14/h"); mouth(p, 6.4, -53.8, 5, moodMouth(P, "n"), { h: 3 });
    p.ell(13, -46, 5, 4.8, gd); const a = arm(p, 13, -44, swing(P, 0.1, -2.4, 0.02), 18, bl, { r: 3.8, hand: wh, hr: 3.6, bend: P.arm > 0.4 ? 0.05 : 0.6 }); held(p, a, swing(P, -0.55, 0.9, 0.01), () => { p.arc(3, 0, 4.4, 2, 1.6, 4.7, gd); p.box(3, 0, 2, 8, gd, { r: 1 }); p.limb(5, 0, 38, 0, 2.2, 0.6, "#d9943f/b"); p.box(16, -0.4, 22, 1.6, "#5a2c1c/g", { on: p.n, sh: 1 }); p.poly([36, -1.2, 45, 0, 36, 1.2], "#eef4fa/x"); }); if (P.s === "attack" || P.s === "special") { streaks(p, P, -14, -14, 40, "#ffe2b0", 7); p.ell(a[0] + 44, a[1], 3, 2, "#ffffff/e"); } if (P.s === "windup" && P.f > 2) { p.map(a[0] - 12, a[1] + 8, ["..#..", "..#..", "#####", "..#..", "..#.."], { "#": "#ffffff" }); } dizzy(p, P, 3, -90, 14);
  },
});
def("CCR", {
  name: "Caramel Crusher", w: 160, h: 112, elite: 1, gait: "heavy", die: "melt", lean: 0.05,
  draw(p, P) {
    const c = "#d9862a/j", c2 = "#b8621a/g", hot = P.ch, w = sin(P.a) * 1.6; for (const s of [-1, 1]) { const q = s < 0 ? P.L : P.R, l = s < 0 ? P.lL : P.lR; p.limb(s * 11 + P.lx, -20, s * 12 + q * 5, -6 - l * 3, 7.4, 8, c, { t: s < 0 ? -0.6 : 0 }); p.ell(s * 12 + q * 5 + 2, -4 - l * 3, 9.4, 4.6, c2, { t: s < 0 ? -0.6 : 0 }); } body(p, P);
    p.curve(-21, -48, -34, -42, -31, -22 - max(0, -P.arm) * 16, 7, 6.6, c, { t: -0.7 }); p.ell(-31, -18 - max(0, -P.arm) * 16, 8.6, 8, c2, { t: -0.6 });
    const b = p.poly([-24, -22, -26, -42, -20, -58, -6, -64, 10, -64, 23, -57, 27, -42, 24, -22, 12, -15, -12, -15], c, { sm: 3, puff: 13 }); p.poly([-22, -54, -10, -62, 12, -62, 24, -53, 23, -43, 18, -50, 13, -40, 7, -51, 0, -44, -5, -52, -11, -38, -16, -50, -21, -44], c2, { on: b, t: 0 }); p.ell(-14, -52, 5, 2.6, "#fff0c0", { on: b, sh: 0 }); p.ell(-19, -45, 1.8, 2.4, "#fff0c0", { on: b, sh: 0 }); for (let i = 0; i < 7; i++) p.ell(-18 + hash(i, 1) * 36, -20 - hash(i, 2) * 18, 1.6, 1.2, "#fff6ea/s", { on: b, sh: 0 }); drip(p, P, -14, -20, c2, 0.2, 8); drip(p, P, 5, -17, c2, 0.6, 7); drip(p, P, 17, -21, c2, 0.9, 9);
    // copper pot crown
    p.push().tr(2 + w * 0.5, -64).rot(P.lean * 0.4); p.poly([-15, -2, 15, -2, 13, -13, -13, -13], "#c8743a/x", { bv: 3 }); p.box(0, -13, 33, 4, "#e8a060/x", { r: 2, cyl: "y" }); p.ell(0, -15, 13.4, 3, c2); for (let i = 0; i < 4; i++) { const t = (P.t + hash(i, 1)) % 1; p.ell(-8 + i * 5.4, -15 - t * 2, 1 + t * (2 + hot * 2), 1 + t * (1.6 + hot * 2), c2, { nl: 1 }); } p.arc(-18, -9, 4, 2, 1.4, 4.9, "#e8a060/x"); p.arc(18, -9, 4, 2, -1.7, 1.7, "#e8a060/x"); p.glow(0, -16, 18, "#ffb43a", 0.3 + hot * 0.5); p.pop();
    eyes(p, 5, -41, 14, 6, P.mood, { h: 7, c: "#8a2a1c", w: "#fff3c8" }); mouth(p, 5.6, -32, 14, moodMouth(P, "f"), { h: 5 + round(P.open * 3), r: "#7a2a14" }); const a = [31 + max(0, P.arm) * 5, -27 - max(0, -P.arm) * 38 + max(0, P.arm) * 5]; p.curve(23, -48, 36, -44, a[0], a[1], 7.4, 7, c); p.ell(a[0], a[1], 8.6, 8, c2);
    held(p, [a[0], a[1], swing(P, -1.25, -1.9, 0.5)], 0, () => { p.limb(-9, 0, 20, 0, 2.2, 2.2, "#fff6ea/l"); p.ell(29, 0, 12, 12, "#e83a6a/g"); const l = p.n; for (let i = 0; i < 6; i++) { const q = (i * TAU) / 6; p.curve(29, 0, 29 + cos(q + 0.5) * 8, sin(q + 0.5) * 8, 29 + cos(q + 1) * 13, sin(q + 1) * 13, 0.8, 3, "#fff6ea", { on: l }); } }); if (P.s === "windup") puffs(p, P, 2, -84, 4, { r: 3.6, h: 16 }); dizzy(p, P, 4, -90, 16);
  },
});
