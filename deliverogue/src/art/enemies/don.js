/* Dönerse Senindir – embers, spice, copper and a lot of attitude. */
import { def, legs, arm, held, swing, ribbon, streaks, charge, puffs, drip, body, eye, eyes, mouth, dizzy, moodMouth, sin, cos, abs, lerp, min, max, TAU, clamp, hash, round } from "./rig.js";

def("SUM", {
  name: "Sumac Sneak", w: 84, h: 68, lean: 0.3, die: "poof",
  draw(p, P) {
    const r = "#9a1f3a/l", hd = "#3a4a3a/c"; ribbon(p, P, -6 + P.lx, -20 + P.bob, 18, hd, { w: 4.4, w1: 1.6, a: Math.PI - 0.45, fl: 2.4 });
    legs(p, P, { h: 8, s: 3.2, st: 7, r: 1.5, m: "#6b4a2a/l", shoe: "#c98a3a/l", sz: 3.2, up: 5 }); body(p, P);
    if (P.k || P.s === "attack") for (let i = 0; i < 6; i++) { const t = (P.t + i / 6) % 1; p.ell(-10 - t * 13, -10 - hash(i, 2) * 14, 1 + t * 1.4, 1 + t * 1.2, "#c23a52", { a: 0.7 * (1 - t) }); }
    arm(p, -6, -15, 2.5 - P.arm * 0.7, 8, "#6b4a2a/l", { r: 1.4, hand: "#6b4a2a/l", hr: 1.9, t: -0.6 });
    // cone of berries
    const rows = [[-7, 5], [-11.6, 5], [-16, 4], [-20.6, 4], [-25, 3], [-29, 2], [-32.6, 1]]; rows.forEach(([y, n], j) => { for (let i = 0; i < n; i++) p.ell((i - (n - 1) / 2) * 4.1 + (j & 1) * 0.6, y, 2.9, 2.7, (i + j) % 3 ? r : "#c2384f/l"); });
    p.poly([-9, -18, -10.6, -27, -5, -35, 1, -41, 5, -35, 10, -27, 10, -18.6, 6, -25, -3, -25], hd, { sm: 2, puff: 3 }); p.poly([-6, -25.6, 9, -25.6, 9.6, -18.6, 4, -16.6, -5, -18], "#4a0f20/l", { sm: 1 }); eyes(p, 3.4, -21.6, 7.4, 4, P.mood, { h: 4, c: "#f0b83a", w: "#fff3c8" }); mouth(p, 4, -17.8, 5, moodMouth(P), { sharp: 1 });
    const h = arm(p, 6.4, -14, swing(P, 0.5, -2.5, 0), 9, "#6b4a2a/l", { r: 1.5, hand: "#6b4a2a/l", hr: 2 }); held(p, h, swing(P, -0.8, -0.2, 0.05), () => { p.box(1, 0, 2, 5, "#d9a441/x"); p.poly([2, -1.6, 7, -3, 12, -1.6, 15, 2, 9, 1.4, 2, 1.6], "#dfe7ef/x", { bv: 1.2 }); }); if (P.s === "attack") streaks(p, P, -8, -9, 12, "#ff8fa0", 4); dizzy(p, P, 1, -46);
  },
});
def("PIT", {
  name: "Pita Pirate", w: 64, h: 56, gait: "hop", amp: 0.7, die: "deflate",
  draw(p, P) {
    const b = "#f0cd92/b"; legs(p, P, { h: 5, s: 3, st: 3.4, r: 1.2, m: "#4a3a5a/l", shoe: "#2c2230/l", sz: 2.4, up: 3 }); p.box(3 + P.lx, -2.4, 1.6, 4.8, "#8a5a2c/w"); body(p, P); arm(p, -8, -12, 2.4, 5, "#d9a866/b", { r: 1.3, t: -0.6 });
    const o = p.ell(0, -13, 10, 9.4, b, { n: 2.2, f: 0.3 }); for (const [x, y] of [[-5, -8], [1, -6.4], [6, -9], [-7, -13], [-2, -8.6]]) p.ell(x, y, 1.3, 0.8, "#b8803a", { on: o });
    p.poly([-11, -17, -8, -22, 0, -20.4, 8, -22.6, 12, -17.4, 0, -16.4], "#c2282f/c", { sm: 1, puff: 2 }); for (const [x, y] of [[-6, -19], [0, -18.4], [6, -19.4]]) p.px(x, y, "#fff1dc"); ribbon(p, P, -9, -18, 7, "#c2282f/c", { w: 1.6, a: Math.PI - 0.3 }); p.poly([-8, -20.6, -4, -26, 4, -27, 9, -21.4, 1, -23], "#2c2238/c", { bv: 1.6 }); p.map(1, -23.6, ["#.#", "###", ".#."], { "#": "#fff1dc" });
    eye(p, 6.6, -12.6, 3, P.mood, -1, { h: 4, c: "#7a3a1c" }); p.ell(0, -12.4, 2.4, 2.4, "#1b1220"); p.line(-3, -14.6, 3, -11, "#1b1220", { on: o }); p.line(-8, -16, -1, -13, "#1b1220", { on: o }); mouth(p, 3.6, -8.4, 5, moodMouth(P)); p.px(4, -7.6, "#ffd23f");
    const h = arm(p, 8.4, -11, swing(P, 0.4, -2.2, 0.1), 5.4, b, { r: 1.4 }); held(p, h, -0.8 + max(0, P.arm) * 0.8, () => { p.box(1, 0, 1.6, 4, "#d9a441/x"); p.poly([1.6, -1, 7, -2.6, 11, -5, 10, -0.6, 5, 1.6, 1.6, 1.4], "#dfe7ef/x", { bv: 1 }); }); dizzy(p, P, 1, -31, 8);
  },
});
def("AYR", {
  name: "Ayran Slosher", w: 104, h: 76, gait: "heavy", die: "pop", lean: 0.05,
  draw(p, P) {
    const cu = "#c8743a/x", fo = "#fffaf0/c", sl = P.s === "attack" ? P.arm * 3 : sin(P.a) * 1.4; legs(p, P, { h: 7, s: 5, st: 4.4, r: 2.4, m: "#8a4a22/x", shoe: "#7a3a1c/l", sz: 4.2, up: 4 }); body(p, P);
    p.arc(-14, -20, 7, 3.4, 1.4, 4.9, cu, { t: -0.5 }); p.poly([-13, -32, 13, -32, 11.6, -12, 12.6, -5.6, -12.6, -5.6, -11.6, -12], cu, { bv: 4.6 }); const c = p.n; p.box(0, -30.4, 28, 3, "#e8a060/x", { on: c, sh: 1 }); p.box(0, -8.6, 28, 2, "#8a4a22/x", { on: c, sh: 1 }); for (let i = 0; i < 6; i++) p.map(-11 + i * 4.6, -11.6, ["#.", ".#"], { "#": "#f6c690" });
    p.ell(sl * 0.4, -33, 13, 4.6, fo); for (let i = 0; i < 5; i++) p.ell(-9 + i * 4.6 + sl * (0.3 + i * 0.1), -35 - (i % 2) * 2.4 - abs(sl) * 0.4, 4, 3.6, fo); p.px(-4, -36, "#d8e4e8"); p.px(5, -38, "#d8e4e8"); p.poly([1, -39, 5, -45, 7.6, -43.4, 5, -38], "#5fae46/f", { bv: 1 }); p.poly([5, -39, 11, -43, 11.6, -40.4], "#7ec24a/f"); drip(p, P, -8, -31, fo, 0.2, 5); drip(p, P, 9, -31, fo, 0.7, 7);
    eyes(p, 3.4, -23.4, 10, 5, P.mood, { h: 5, c: "#7a3a1c" }); mouth(p, 4, -17, 9, moodMouth(P, "g"), { h: 4 }); p.poly([-2, -18.8, 4, -20.4, 11, -18.6, 13, -16.6, 4, -18, -4, -16.6], "#3a2018/h");
    arm(p, -11, -17, 2.2 - P.arm * 0.4, 10, cu, { r: 2.4, hand: cu, hr: 3.2, t: -0.6 }); const h = arm(p, 12, -19, swing(P, 0.4, -2, 0.05), 11, cu, { r: 2.5, hand: cu, hr: 3.2 }); held(p, h, swing(P, -0.9, 0.2, 0.1), () => { p.box(6, 0, 14, 1.8, "#e8a060/x", { r: 0.8 }); p.ell(15, 0, 5, 4.4, cu); p.ell(15, -1.6, 4 + P.ch, 3 + P.ch, fo); }); if (P.s === "attack" && P.f > 1) for (let i = 0; i < 8; i++) p.ell(26 + i * 2.6, -24 + sin(i * 0.8 + P.f) * 4 + i * 0.8, 3.6 - i * 0.3, 3 - i * 0.2, fo); dizzy(p, P, 0, -49);
  },
});
def("LAV", {
  name: "Lava Lahmacun Imp", w: 84, h: 72, gait: "hop", amp: 0.6, die: "crumble",
  draw(p, P) {
    const cr = "#d98a3a/b", me = "#a8301c/r", lv = P.ch > 0.5 ? "#ffe45a" : "#ff8a1e"; legs(p, P, { h: 7, s: 3.4, st: 4.6, r: 1.7, m: "#5a1c18/l", shoe: "#3a1216/l", sz: 3, up: 5 }); p.push().tr(P.lx, P.bob); p.curve(-9, -12, -18, -8, -20, -18 + sin(P.a) * 3, 1.4, 0.9, "#5a1c18/l"); p.poly([-23, -18, -20, -25, -17, -18, -20, -16], lv + "/e"); p.pop(); body(p, P);
    arm(p, -11, -17, 2.3 - P.arm * 0.6, 8, "#7a2018/l", { r: 1.7, hand: "#7a2018/l", hr: 2.2, t: -0.6 });
    const o = p.ell(0, -21, 14, 13.4, cr, { n: 2.2, f: 0.3 }); p.ell(0, -21, 11.4, 10.8, me, { on: o, t: 0 }); const inn = p.n; for (const [a, b, c, d, e, f] of [[-9, -26, -4, -21, -8, -14], [9, -28, 6, -24, 10, -18], [-3, -30, 0, -28, 4, -31], [-2, -12, 3, -14, 7, -11]]) p.curve(a, b, c, d, e, f, 0.9, 0.7, lv + "/e", { on: o, sh: 0 }); for (let i = 0; i < 8; i++) p.px(-9 + hash(i, 1) * 18, -29 + hash(i, 2) * 17, i & 1 ? "#5fae46" : "#f0d8b0"); p.glow(0, -21, 20, "#ff7a1e", 0.35 + P.ch * 0.4);
    for (const s of [-1, 1]) p.curve(s * 7, -32, s * 12, -36, s * 10, -42, 2.2, 0.6, "#3a1216/l"); eyes(p, 3.2, -23, 9.4, 5, P.mood, { h: 5, c: "#d8301c", w: "#fff0a8" }); mouth(p, 3.8, -16.4, 8, moodMouth(P, "g"), { sharp: 1, h: 4 });
    const h = arm(p, 11.4, -17, swing(P, 0.4, -2.1, 0), 9, "#7a2018/l", { r: 1.8, hand: "#7a2018/l", hr: 2.4 }); if (P.s !== "attack" || P.f < 2) held(p, h, 0.3, () => { p.ell(5, -1, 6.6, 3, cr, { f: 0.4 }); p.ell(5, -1.4, 5, 2, me); p.px(3, -2, lv); p.px(6, -1.4, lv); }); for (let i = 0; i < 3; i++) { const t = (P.t + i / 3) % 1; p.px(-6 + i * 6, -34 - t * 9, t < 0.5 ? "#ffe45a" : "#ff7a1e"); } dizzy(p, P, 1, -44);
  },
});
def("ONY", {
  name: "Onion Djinn", w: 92, h: 76, gait: "float", die: "poof",
  draw(p, P) {
    const o = "#d9a0c4/l", gd = "#e8b53a/x"; body(p, P); const w = sin(P.a) * 2; for (let i = 0; i < 6; i++) { const t = (P.t + i / 6) % 1; p.ell(-6 + sin(i * 2 + P.a) * 6 * t, -4 - t * 3, 4 * (1 - t) + 1, 2.6 * (1 - t) + 1, "#e8d8f4", { a: 0.55 }); }
    p.tube([1, -18, 5 + w * 0.4, -11, -2 + w, -6, -8 + w, -3], 6, 1, "#b98ad0/j");
    arm(p, -11, -25, 2.6 - P.arm * 0.7, 11, o, { r: 2.4, hand: o, hr: 3, t: -0.6 }); const b = p.poly([-12, -27, -9, -17, 1, -14, 11, -17, 14, -27, 11, -36, 4, -42, 2, -47, 0, -47, -2, -42, -9, -36], o, { sm: 3, puff: 8 }); for (const x of [-7, -3, 5, 9]) p.curve(1, -45, x * 1.8, -30, x * 0.8, -15, 0.6, 0.6, "#a8628f", { on: b });
    for (const [a, l] of [[-0.5, 10], [0, 13], [0.45, 10]]) { p.push().tr(1, -45).rot(a + w * 0.03); p.poly([-1.6, 0, 1.6, 0, 0.4, -l], "#7ec24a/f", { bv: 1 }); p.pop(); } p.box(1, -37.6, 17, 3.4, "#3f6fb0/c", { on: b }); p.ell(4, -37.6, 2.4, 2.6, "#e0342c/g"); p.ell(4, -37.6, 3.4, 3.4, gd, { id: 0 }); p.ell(4, -37.6, 2, 2.1, "#e0342c/g");
    eyes(p, 4, -29.4, 9.4, 5, P.mood, { h: 5, c: "#7a3fb0" }); p.px(-2, -26, "#8fd8ff"); p.px(-2, -25, "#cfeeff"); mouth(p, 4.6, -22.6, 8, moodMouth(P, "k"), { h: 4 }); p.poly([2, -19.6, 7, -19.6, 5, -14], "#3a2a4a/h"); p.arc(-11.6, -28, 1.8, 1, 0, TAU, gd);
    const h = arm(p, 12, -25, swing(P, 0.2, -2, -0.1), 12, o, { r: 2.6, hand: o, hr: 3.2 }); p.box(h[0] - 1, h[1], 3, 5.4, gd, { r: 1 }); if (P.ch > 0.1) for (let i = 0; i < 5; i++) p.ell(h[0] + 4 + cos(i * 1.3 + P.a) * 5 * P.ch, h[1] - 5 + sin(i * 1.3 + P.a) * 4 * P.ch, 1.4 + P.ch * 2.4, 1.4 + P.ch * 2, "#f0e4fa", { a: 0.85 }); dizzy(p, P, 1, -60);
  },
});
def("YOG", {
  name: "Yogurt Splash", w: 88, h: 72, gait: "hop", amp: 0.5, die: "shatter",
  draw(p, P) {
    const cl = "#b8623a/r", yo = "#fdfaf4/c", w = sin(P.a) * 1.4; legs(p, P, { h: 5, s: 4.4, st: 3.6, r: 1.9, m: cl, shoe: "#8a4226/r", sz: 3.6, up: 4 }); body(p, P);
    p.poly([-8, -5, -13, -12, -12.6, -19, -9, -24, 9, -24, 12.6, -19, 13, -12, 8, -5], cl, { sm: 2, puff: 5 }); const c = p.n; p.box(0, -14, 30, 3.6, "#fff1dc", { on: c }); for (let i = -4; i <= 4; i++) p.map(i * 3.2, -14, ["#.", ".#", "#."], { "#": "#2f6fa8" }); p.box(0, -24, 22, 3.4, cl, { r: 1.6, cyl: "y" });
    // living splash crown
    p.ell(0, -26, 10, 3.4, yo); p.poly([-10, -26, -13 - w, -33, -10 - w, -36, -6, -30, -3, -36, 0 + w, -41, 3, -35, 6, -30, 10 + w, -37, 13 + w, -34, 10, -26], yo, { sm: 2, puff: 4 }); p.ell(-13 - w, -39 + w, 1.8, 2, yo); p.ell(14 + w, -40 - w, 1.6, 1.8, yo); p.ell(1 + w, -45 - w, 2, 2.2, yo); eyes(p, 3, -29, 8, 4, P.mood, { h: 5, c: "#2f6fa8" }); mouth(p, 3.6, -20.4, 7, moodMouth(P, "n"));
    const u = P.arm; for (const s of [-1, 1]) { const x = s * 15 + (s > 0 ? max(0, u) * 6 : 0), y = -18 - max(0, -u) * 15 + sin(P.a + s) * 1.2; p.curve(s * 9, -25, s * 14, -26, x, y, 1.6, 2, yo, { t: s < 0 ? -0.4 : 0 }); p.ell(x + s, y, 3.4 + P.ch, 3.4 + P.ch, yo, { t: s < 0 ? -0.4 : 0 }); } drip(p, P, -8, -22, yo, 0.4, 5); if (P.s === "attack" && P.f > 1) { p.ell(26 + P.f * 2, -18, 3.4, 2.8, yo); p.ell(23 + P.f * 2, -25, 3, 2.4, yo); } dizzy(p, P, 1, -49);
  },
});
def("GRL", {
  name: "Garlic Vampire", w: 88, h: 72, gait: "float", amp: 0.6, die: "poof",
  draw(p, P) {
    const g = "#f6eee6/l", cp = "#2c1c38/c", ln = "#a8283c/c"; const bulb = (x, y, r, t) => { const b = p.poly([x - r, y - r * 0.7, x - r * 0.75, y - r * 0.05, x, y + r * 0.1, x + r * 0.75, y - r * 0.05, x + r, y - r * 0.7, x + r * 0.5, y - r * 1.5, x + 1.2, y - r * 2.1, x - 1.2, y - r * 2.1, x - r * 0.5, y - r * 1.5], g, { sm: 3, puff: r * 0.7, t }); for (const q of [-0.45, 0.4]) p.curve(x, y - r * 2, x + q * r * 1.8, y - r * 0.8, x + q * r * 0.7, y, 0.6, 0.6, "#c8a8c4", { on: b }); return b; };
    if (P.x === 1) { bulb(-9, -1, 7, -0.5); bulb(9, -1, 7.4, -0.2); const b = bulb(0, -1, 9.4, 0); p.box(0, -20.6, 3, 2, "#8a6a3a/w"); if (P.f === 4) { p.map(-3, -8, ["#"], { "#": "#e0342c" }); p.map(3, -8, ["#"], { "#": "#e0342c" }); p.px(3, -7, "#ffb0a0"); } return b; }
    body(p, P); const w = sin(P.a) * 2, sp = P.s === "attack" || P.s === "special" ? 1.5 : P.s === "windup" ? 0.7 : 1;
    p.poly([-3, -27, -14 * sp, -30 - w, -19 * sp, -22 - w, -17 * sp, -10 - w * 0.4, -11 * sp, -12, -8 * sp, -5, -3, -10, 0, -4, 4, -10, 9 * sp, -5, 11 * sp, -12, 17 * sp, -10 - w * 0.4, 19 * sp, -22 - w, 14 * sp, -30 - w, 4, -27], cp, { bv: 2 }); const c = p.n; p.poly([-2, -24, -13 * sp, -25 - w, -14 * sp, -14, -6, -11, 0, -8, 7, -11, 14 * sp, -14, 13 * sp, -25 - w, 4, -24], ln, { on: c, t: -0.6 });
    const b = bulb(0.6, -7, 11.4, 0); p.poly([-10, -14, 0, -10, 12, -14, 10, -7, 0, -4.6, -9, -7], cp, { on: b }); p.poly([-3, -8.6, 0.6, -10.6, 4, -8.6, 4, -6, 0.6, -8, -3, -6], "#e0342c/c"); p.poly([-8, -23, 1, -19, 10, -23, 6, -28, -4, -28], "#d9c8d8", { on: b }); p.poly([-9, -22, 1, -27, 11, -22, 7, -30, 2, -33, -1, -33, -6, -30], "#3a2648/h", { on: b });
    eyes(p, 4, -18.6, 8.6, 4, P.mood, { h: 5, c: "#e0342c", w: "#fff0c0" }); mouth(p, 4.6, -13.6, 7, moodMouth(P, "k"), { h: 4 }); p.px(2, -11.4, "#ffffff"); p.px(7, -11.4, "#ffffff"); p.curve(1, -29, 4, -36, -1, -37 + w * 0.4, 1.4, 0.8, "#c9b088/l");
    if (P.s === "windup" || P.s === "attack") for (const s of [-1, 1]) p.map(s * 17 * sp, -28 - w, ["#.#", "###", ".#."], { "#": "#f6eee6" }); dizzy(p, P, 1, -42);
  },
});
def("UST", {
  name: "Usta Ocakbaşı", w: 172, h: 104, elite: 1, gait: "heavy", die: "crumble", lean: 0.12,
  draw(p, P) {
    const sk = "#d99a68/m", sh = "#f4efe6/c", ap = "#6b3a22/l", hot = P.ch; legs(p, P, { h: 16, s: 8, st: 8, r: 5.2, m: "#3a3450/c", shoe: "#2c1c1a/l", sz: 6.8, up: 5, fy: 3, sole: "#8a5a3a" }); body(p, P);
    const sk1 = (h, t) => held(p, h, t, () => { p.limb(-5, 0, 34, 0, 0.9, 0.9, "#c4ccd8/x"); p.poly([33, -1.6, 40, 0, 33, 1.6], "#eef4fa/x"); p.arc(-7, 0, 2.6, 1.2, 0, TAU, "#c4ccd8/x"); for (let i = 0; i < 5; i++) p.ell(8 + i * 5, 0, 3, 3.8, i % 2 ? "#8a4a2a/r" : i === 2 ? "#5fae46/l" : "#c2402a/l"); if (hot > 0.15) for (let i = 0; i < 6; i++) p.poly([6 + i * 5 - 2, -2, 6 + i * 5 + 2, -2, 6 + i * 5 + hash(i, P.f) * 2 - 1, -6 - hash(i, P.f, 2) * 8 * hot], i & 1 ? "#ffd23f/e" : "#ff8a1e/e", { nl: 1 }); p.glow(22, -3, 18, "#ff8a1e", hot * 0.8); });
    const a2 = arm(p, -17, -40, 2 - P.arm * 0.5, 19, sk, { r: 5, hand: sk, hr: 4.8, t: -0.7 }); p.ell(-17, -42, 7, 6.6, sh, { t: -0.5 }); sk1(a2, -1.9 - P.arm * 0.6);
    const b = p.poly([-18, -44, -8, -50, 9, -50, 19, -44, 19, -26, 14, -16, -13, -16, -18, -26], sh, { sm: 2, puff: 8 }); p.poly([-11, -48, -7, -48, -5, -38, 8, -38, 9, -48, 13, -47, 14, -17, -12, -17], ap, { on: b }); p.box(1, -27, 18, 8, ap, { on: b, t: -0.8 }); p.box(1, -31, 18, 1, "#c98a4a", { on: b, sh: 0 }); for (const x of [-3, 2, 6]) p.box(x, -32.6, 2, 6, "#dfe7ef/x", { nl: 1 }); p.map(1, -42, [".#.", "#.#", ".#."], { "#": "#e8b53a" });
    const h = p.ell(3, -60, 12, 11, sk, { n: 2.4 }); p.poly([-10, -62, -10, -70, 2, -75, 14, -71, 16, -63, 3, -66], "#c2282f/c", { sm: 2, puff: 3 }); for (const [x, y] of [[-6, -67], [0, -70], [6, -69], [11, -67]]) p.map(x, y, [".#.", "#.#", ".#."], { "#": "#fff1dc" }); ribbon(p, P, -10, -63, 9, "#c2282f/c", { w: 2, a: Math.PI - 0.5 }); p.poly([-3, -64.6, 5, -63, 5, -60.6, -3, -62.6], "#2c1c1a/h"); p.poly([17, -65, 9, -63, 9, -60.6, 17, -63], "#2c1c1a/h"); eyes(p, 7, -59.6, 9, 4, P.mood === "n" ? "a" : P.mood, { h: 4, c: "#5a2a1c" }); p.ell(9, -56, 2.8, 2.2, sk, { t: 0.6 });
    p.poly([-6, -55, 0, -56.4, 7, -54.6, 14, -56.6, 20, -56, 18, -51, 12, -51.6, 7, -52.6, 1, -51, -4, -51.4], "#2c1c1a/h", { sm: 2, puff: 2 }); mouth(p, 7.6, -50.8, 8, moodMouth(P, "n"), { h: 3 });
    p.ell(18.6, -42, 7.6, 7, sh); const a = arm(p, 19, -40, swing(P, 0.7, -2.5, 0.02), 20, sk, { r: 5.2, hand: sk, hr: 5.2, bend: 0.4 }); sk1(a, swing(P, -1.5, -0.2, 0.02)); if (P.s === "special" || P.s === "attack") streaks(p, P, -20, -16, 34, "#ffcf7a", 6); if (P.s === "windup") puffs(p, P, 5, -74, 4, { r: 3, h: 14 }); dizzy(p, P, 4, -80, 15);
  },
});
def("SPC", {
  name: "Spice Enforcer", w: 124, h: 100, elite: 1, gait: "glide", die: "poof", lean: 0.1,
  draw(p, P) {
    const cl = "#7a2c5a/c", gd = "#e8b53a/x", tq = "#2f9a98/c", w = sin(P.a) * 2, col = ["#e0482a", "#f0b02a", "#8a9a2a", "#a8283c"]; if (P.k || P.ch) for (let i = 0; i < 9; i++) { const t = (P.t + i / 9) % 1; p.ell(-10 + sin(i * 3) * 14, -4 - t * 26 * (0.4 + P.ch), 1.6 + t * 2.6, 1.4 + t * 2.4, col[i % 4], { a: 0.6 * (1 - t) }); } body(p, P);
    const a2 = arm(p, -11, -46, 2.4 - P.arm * 0.8, 17, cl, { r: 3.6, hand: "#b8784a/m", hr: 3, t: -0.7 }); held(p, a2, 0, () => { p.ell(3, 0, 4, 4, "#e0482a/r"); });
    const b = p.poly([-11, -50, 11, -50, 14, -28, 18 + w * 0.5, -3, 8, -1, 2, -4, -5, -1, -15 + w * 0.6, -3, -14, -28], cl, { sm: 2, puff: 7 }); p.line(1, -30, 2, -5, "#4a1838", { on: b }); p.line(-7, -28, -10, -4, "#4a1838", { on: b }); p.line(9, -28, 12, -4, "#4a1838", { on: b }); p.poly([-11, -48, -5, -50, 13, -26, 12, -20, 6, -24], "#8a5a34/l", { on: b }); for (let i = 0; i < 4; i++) { const x = -6 + i * 4.6, y = -45 + i * 6; p.box(x, y, 5, 6.4, "#e4eef2/g", { r: 1.6 }); p.box(x, y + 1, 4, 3.6, col[i] + "/r", { on: p.n, sh: 0 }); p.box(x, y - 3.4, 4, 1.6, "#8a5a34/w", { r: 0.5 }); } p.box(0, -30, 28, 3.4, gd, { on: b }); p.poly([-14, -8, 0, -6, 17, -9, 18, -4, 2, -3, -15, -3], gd, { on: b });
    const h = p.ell(2, -58, 9, 9, "#b8784a/m"); p.poly([-8, -57, 12, -57, 11, -48, 3, -45, -6, -48], tq, { sm: 1, puff: 3 }); p.line(-4, -53, 9, -52, "#1f6b6a"); p.poly([-10, -60, -11, -69, -3, -76, 7, -76, 14, -69, 13, -60, 2, -63], "#f0dcb0/c", { sm: 3, puff: 5 }); const t = p.n; p.curve(-10, -63, 2, -76, 13, -66, 0.7, 0.7, "#c8a870", { on: t }); p.curve(-10, -68, 2, -62, 13, -71, 0.7, 0.7, "#c8a870", { on: t }); p.ell(3, -68, 3, 3.4, gd); p.ell(3, -68, 1.7, 2, "#2fd0a0/g"); p.poly([2, -72, 4, -85 + w * 0.4, 8, -80, 5, -72], "#e0482a/f", { bv: 1.2 });
    const m = P.mood === "h" || P.mood === "d" || P.mood === "s" ? P.mood : 0; eyes(p, 5, -58.6, 8, 4, m || "a", { h: 3, c: "#f0b02a" }); const a = arm(p, 12, -46, swing(P, 0.35, -2.2, -0.05), 18, cl, { r: 3.8, hand: "#b8784a/m", hr: 3.4, bend: 0.35 }); held(p, a, -0.3, () => { p.limb(0, 0, 9, 0, 1.4, 1.4, "#8a5a34/w"); p.ell(14, 0, 6.6, 5.4, gd); p.ell(14, -1.6, 5, 3.4, col[(P.f + 1) % 4] + "/r"); if (P.ch > 0.2) p.glow(14, 0, 14, "#ffb03a", P.ch * 0.7); }); if (P.s === "attack") for (let i = 0; i < 14; i++) p.ell(20 + i * 2.2 + P.f, -44 + (hash(i, 3) - 0.5) * i * 3, 3.2 - i * 0.1, 2.8 - i * 0.1, col[i % 4], { a: 0.8 }); dizzy(p, P, 3, -88, 13);
  },
});
