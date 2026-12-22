/* Asabi Sushi – tatami shadows, soy, wasabi and very sharp things. */
import { def, legs, arm, held, swing, ribbon, streaks, charge, puffs, drip, body, eye, eyes, mouth, dizzy, moodMouth, sin, cos, abs, lerp, min, max, TAU, clamp, hash, round } from "./rig.js";

def("GIN", {
  name: "Ginger Ninja", w: 84, h: 64, lean: 0.3, amp: 0.7, die: "split",
  draw(p, P) {
    const g = "#eab48a/l", c = "#4a3f8a/c";
    ribbon(p, P, -4 + P.lx, -29 + P.bob, 16, "#ff8fb0/c", { w: 1.5, a: Math.PI - 0.05, fl: 2.4 }); ribbon(p, P, -4 + P.lx, -28 + P.bob, 12, "#ff8fb0/c", { w: 1.3, a: Math.PI + 0.3, ph: 1.5 });
    legs(p, P, { h: 9, s: 3, st: 8, r: 1.9, m: c, shoe: "#2c2550/l", sz: 3, up: 5 }); body(p, P);
    const h2 = arm(p, -5, -18, 2.5 - P.arm * 0.9, 9, c, { r: 1.6, hand: g, hr: 1.9, t: -0.7 }); held(p, h2, -0.4, () => { p.poly([1, -1.4, 7, 0, 1, 1.4], "#dfe7ef/x", { bv: 1, t: -0.4 }); });
    // knobbly root body
    p.ell(-6.6, -23, 3.6, 3, g, { t: -0.4 }); const b = p.poly([-6.6, -7, -8, -14, -6, -20, -8, -27, -4, -34, 2, -36, 7, -31, 7, -24, 9.4, -19, 7.4, -9, 1, -6], g, { sm: 3, puff: 5 }); p.ell(8, -30, 3.8, 3, g); p.ell(-3, -37, 3, 3.4, g); for (const y of [-13, -24.6, -31]) p.curve(-7, y, 0, y + 2.4, 8, y - 0.6, 0.5, 0.5, "#b87850", { on: b });
    p.poly([-9, -20, 10, -19, 9, -8, -9, -7], c, { on: b }); p.line(-6, -19, 5, -9, "#6b5fb8", { on: b }); p.line(6, -19, -4, -10, "#2c2550", { on: b }); p.box(0, -10, 19, 2.6, "#ff8fb0/c", { on: b }); p.poly([-10, -33.6, 11, -32.6, 11, -28.4, -10, -30], c, { on: b }); p.poly([-10, -24.4, 11, -24.4, 11, -20, -10, -20], c, { on: b });
    eyes(p, 3, -26.8, 7, 4, P.mood, { h: 4, c: "#c24a7a" }); const h = arm(p, 6.4, -18, swing(P, 0.35, -2.6, 0), 10, c, { r: 1.7, hand: g, hr: 2 }); held(p, h, swing(P, -1, -0.2, 0.05), () => { p.arc(0, 0, 2, 1, 0, TAU, "#b9c4d2/x"); p.poly([2, -2, 11, 0, 2, 2], "#eef4fa/x", { bv: 1.2 }); }); if (P.s === "attack") { streaks(p, P, -8, -8, 20, "#ffd0e0", 5); if (P.f < 4) p.arc(7, -17, 17, 2, -1.1, 0.5, "#ffffff", { a: 0.6 }); } dizzy(p, P, 1, -43);
  },
});
def("TMP", {
  name: "Tempura Roach", w: 64, h: 52, gait: "glide", die: "crumble",
  draw(p, P) {
    const t = "#e8a840/b", k = P.k ? 1 : 0.2; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const ph = P.a * 2 + i * 2 + (s > 0 ? 3.1 : 0), x = -5 + i * 5; p.limb(x, -6 + P.bob, x + s * 3 + sin(ph) * 2.4 * k, -1 - max(0, cos(ph)) * 2 * k, 1, 0.7, "#8a4a1c/l", { t: s < 0 ? -0.8 : 0 }); }
    body(p, P); p.poly([-12, -9, -20, -13, -18.4, -8, -21, -4, -12, -6], "#f0563a/l", { bv: 1.4 }); p.line(-13, -8, -18, -10, "#ffd0b0");
    const b = p.poly([-13, -5, -13, -11, -7, -16, 2, -17, 8, -13, 9, -7, 4, -3.6, -8, -3.6], t, { sm: 3, puff: 5 }); for (let i = 0; i < 7; i++) p.poly([-12 + i * 3 - 1, -12 - (i % 3) * 1.6, -11 + i * 3, -16.4 - (i % 2) * 2, -9.6 + i * 3, -12 - (i % 3)], i & 1 ? "#ffd57a/b" : t, { id: b }); p.curve(-6, -16, -8, -10, -6, -4, 0.6, 0.6, "#b06a1c", { on: b }); p.curve(0, -17, -2, -10, 0, -4, 0.6, 0.6, "#b06a1c", { on: b });
    p.ell(9, -10, 6, 5.6, "#c9702a/l"); for (const s of [0, 1]) p.curve(11, -14, 14 + s * 3, -21, 19 + s * 2 + sin(P.a + s) * 2, -20 + s * 2, 0.6, 0.5, "#7a3a18"); eyes(p, 10.4, -10.8, 5, 3, P.mood, { h: 4, c: "#c22a24", w: "#fff3b8" }); p.poly([13, -7, 17, -6 + P.open * 2, 13.4, -4.6], "#fff1dc/l"); p.poly([10, -6.4, 13, -3.6 + P.open * 2, 9.6, -4], "#fff1dc/l"); dizzy(p, P, 8, -23, 7);
  },
});
def("CHP", {
  name: "Chopstick Bandit", w: 92, h: 72, lean: 0.08, die: "crumble",
  draw(p, P) {
    const cl = "#2f7f7a/c", wh = "#f6efe2/l"; p.push().tr(P.lx, P.bob).tr(-9, -22).rot(-0.5 + P.lean); p.box(0, 0, 5, 18, "#7a3a24/w", { r: 1.6 }); for (let i = -1; i <= 1; i++) p.box(i * 1.6, -11.4, 1.3, 7, i ? "#d9b06a/w" : "#c22a24/l", { r: 0.4 }); p.pop();
    legs(p, P, { h: 9, s: 3.6, st: 5.4, r: 1.8, m: "#3a3450/c", shoe: "#d9b06a/w", sz: 3, up: 4, sole: "#7a4a22" }); body(p, P);
    const b = p.poly([-7, -20, 7, -20, 8.4, -7, 0, -5.4, -8, -7], cl, { sm: 1, puff: 3 }); p.line(-5, -20, 2, -8, "#8fd0c4", { on: b }); p.box(0, -11, 18, 2.6, "#c22a24/c", { on: b });
    // takeout-box head with straw hat
    p.poly([-8.4, -32, 9.4, -33, 7.8, -20, -6.8, -19.4], wh, { bv: 2 }); const h = p.n; p.poly([-8.4, -32, 9.4, -33, 9.4, -27.4, -8.4, -26.8], wh, { on: h, t: 0 }); p.poly([-9, -25, 10, -25.6, 8, -19, -7, -18.4], "#c22a24/c", { on: h }); p.curve(-6, -33, 0, -30, 6, -33.4, 2, 2, "#f2cf6a/l", { band: 6 }); p.map(-4.4, -29, ["#.#", ".#.", "###"], { "#": "#d9362e" });
    p.poly([-15, -31.6, -2, -41, 3, -41.6, 17, -33, 1, -34.6], "#d9b06a/w", { bv: 2 }); const ht = p.n; p.line(-12, -33, 1, -40, "#a87a3a", { on: ht }); p.line(12, -34.4, 2, -40, "#a87a3a", { on: ht }); p.line(-5, -34, 1, -40.6, "#a87a3a", { on: ht }); ribbon(p, P, -7, -22, 8, "#c22a24/c", { w: 1.2, a: Math.PI - 0.4 });
    eyes(p, 3.8, -28.4, 7, 3, P.mood === "n" ? "t" : P.mood, { h: 4, c: "#2f7f7a" });
    // chopstick bow
    const s = swing(P, 0.15, -0.1, 0), a = arm(p, 7, -17, s, 12, cl, { r: 1.9, hand: wh, hr: 2.2, bend: 0.1 }), dr = P.s === "windup" ? P.ch : 0; p.push().tr(a[0], a[1]).rot(s); p.arc(-6, 0, 12, 1.8, -1.05, 1.05, "#a8623a/w"); const bx = 0, sx = -dr * 8; p.line(bx, -10, sx, 0, "#fff6e0"); p.line(bx, 10, sx, 0, "#fff6e0"); if (P.s !== "attack" || P.f < 1) { p.box(sx + 9, 0, 18, 1.4, "#e8c27a/w", { r: 0.5 }); p.box(sx + 15, 0, 4, 1.4, "#c22a24/l", { on: p.n }); } p.pop();
    arm(p, -6, -17, 0.35, 13 - dr * 7, cl, { r: 1.8, hand: wh, hr: 2.1, bend: 0.6 + dr * 0.5 }); dizzy(p, P, 1, -47);
  },
});
def("WAS", {
  name: "Wasabi Wisp", w: 80, h: 68, gait: "float", die: "poof", lean: 0.1,
  draw(p, P) {
    const g = "#8fd04a/j", g2 = "#5aa832/j", hot = P.ch > 0.3; body(p, P); const w = (i) => sin(P.a + i) * 2;
    p.poly([-9, -10, -12, -20, -9 + w(1), -30, -11 + w(2), -36, -4, -33, -1 + w(3), -43, 4, -35, 9 + w(4), -39, 9, -29, 12, -20, 9, -10, 5, -6 + w(1), 1 + w(2), -1, -3, -6 + w(3)], g2, { sm: 3, puff: 6 });
    const b = p.poly([-7.6, -12, -9, -20, -6, -28 + w(2) * 0.3, 0 + w(3) * 0.4, -34, 6, -28, 9, -20, 7.4, -12, 1, -8], g, { sm: 3, puff: 6, nl: 1 }); p.ell(1, -17, 5.4, 5, "#c8f07a/j", { on: b }); eyes(p, 3, -22.4, 8.4, 5, P.mood, { h: 5, c: "#d9362e", w: "#fdffe0" }); mouth(p, 3.4, -16.4, 7, moodMouth(P, "k"), { sharp: 1 });
    p.glow(1, -20, 20, "#a8ff5a", 0.35 + P.ch * 0.4); for (const s of [-1, 1]) { const x = s * (15 + max(0, P.arm) * (s > 0 ? 6 : 0)), y = -18 - max(0, -P.arm) * 12 + sin(P.a + s) * 1.4; p.ell(x, y, 3.6, 3.4, g); p.poly([x - 3, y + 1, x - s * 7, y + 5, x + 1, y + 3.4], g2, { nl: 1 }); } if (P.ch > 0.1) { p.ell(17, -34, 2 + P.ch * 4, 2 + P.ch * 3.6, "#b4e65a/g"); p.glow(17, -34, 12, "#a8ff5a", P.ch * 0.7); }
    for (let i = 0; i < 4; i++) { const t = (P.t + i / 4) % 1; p.ell(-8 + i * 5 + w(i), -36 - t * 12, 1.4 * (1 - t) + 0.5, 1.6 * (1 - t) + 0.5, hot ? "#ffd23f/e" : "#d8ff8a/e", { a: 0.9 }); } dizzy(p, P, 1, -44);
  },
});
def("SOY", {
  name: "Soy Sauce Slime", w: 88, h: 68, gait: "slime", amp: 0.8, die: "melt",
  draw(p, P) {
    const s = "#3a1512/g", w = sin(P.a) * 1.4; p.ell(-2 - w, -2, 18, 2.8, s); p.ell(-19 - w * 2, -1.6, 4, 1.7, s); p.ell(13 + w, -1.6, 5, 1.8, s); body(p, P);
    // leaking dispenser bottle: glass shoulders, dark sauce, red cap
    const b = p.poly([-12, -2.6, -12.6, -12, -9, -20, -4.6, -25, -4.4, -30, 5.4, -30, 5.8, -25, 10, -20, 13.6, -12, 13, -2.6], s, { sm: 0, puff: 6 }); p.poly([-4.4, -30, 5.4, -30, 5.8, -25, 7.4, -23, -6.4, -23, -4.6, -25], "#cfe4ea/g", { on: b, sh: 1, t: 1 }); p.poly([-10, -18, -8, -21, -9.6, -8, -11.4, -8], "#a86a5a", { on: b, sh: 0 }); p.px(-9, -19, "#ffffff"); p.box(1, -5.6, 27, 1.2, "#6b2a20", { on: b, sh: 0 });
    p.box(0.6, -32.6, 12, 6, "#d8302a/l", { r: 1.6, bv: 1.6 }); p.poly([6, -34, 13, -36.6, 13, -33.6, 6, -31], "#d8302a/l", { bv: 1 }); p.poly([-6, -34, -11, -35.6, -6, -31.6], "#d8302a/l"); for (let i = -1; i <= 1; i++) p.line(i * 3 + 0.6, -34, i * 3 + 0.6, -31, "#8a1c18");
    eyes(p, 3.6, -16, 10, 5, P.mood, { h: 6, c: "#f2a92a", w: "#ffeec8" }); mouth(p, 4.4, -8.8, 9, moodMouth(P, "g"), { r: "#a8281c", h: 4 + round(P.open * 2) });
    const u = P.arm; p.curve(11, -13, 19, -14, 21 + u * 6, -8 - max(0, -u) * 18, 2.8, 3, s); p.curve(-12, -12, -19, -12, -20, -6 - max(0, -u) * 12, 2.6, 2.6, s, { t: -0.4 }); drip(p, P, 21 + u * 6, -7 - max(0, -u) * 18, s, 0.2, 4); if (P.s === "attack" && P.f > 1) for (let i = 0; i < 6; i++) p.ell(24 + i * 2.6, -8 - i * 2.4 + i * i * 0.6, 2.4 - i * 0.2, 2.2 - i * 0.2, s); dizzy(p, P, 2, -43);
  },
});
def("MIS", {
  name: "Miso Monk", w: 88, h: 72, gait: "glide", die: "poof",
  draw(p, P) {
    const rb = "#d9822a/c", w = sin(P.a) * 1.4; body(p, P); const n = 4; const orb = (back) => { for (let i = 0; i < n; i++) { const a = P.a + (i * TAU) / n, z = sin(a); if (z > 0 === back) continue; const x = cos(a) * (17 + P.ch * 3), y = -22 + z * 5 - P.ch * 4; p.box(x, y, 5, 5, "#fdf3d8/m", { r: 0.8, bv: 1.4, t: back ? -0.8 : 0.2 }); if (P.ch > 0.3) p.glow(x, y, 7, "#ffd98a", 0.5 * P.ch); } }; orb(true);
    const r = p.poly([-7, -29, 7, -29, 10, -14, 12 + w * 0.4, -2.4, 4, -1, -2, -2.2, -12 + w * 0.4, -1.8, -10, -14], rb, { sm: 2, puff: 5 }); p.poly([-8, -29, -3, -29, 8, -8, 4, -5, -8, -22], "#8a3f22/c", { on: r }); p.line(-3, -12, -4, -3, "#a85a1c", { on: r }); p.line(4, -10, 5, -2.6, "#a85a1c", { on: r }); for (let i = 0; i < 7; i++) { const a = 0.4 + i * 0.39; p.ell(0.4 + cos(a) * 7, -24.4 + sin(a) * 5.4, 1.5, 1.5, "#5a2a1c/l", { nl: 1 }); }
    // soup-bowl hat: steam, seaweed, tofu
    const h = p.ell(2, -34, 8, 7.4, "#f0c08a/m", { n: 2.2 }); eyes(p, 4, -33.4, 6.6, 3, P.mood === "n" ? "b" : P.mood, { h: 3, c: "#5a2a1c" }); mouth(p, 4.6, -29.6, 5, moodMouth(P, "n")); p.px(3.4, -37, "#d9362e"); p.px(4.6, -37, "#d9362e"); p.poly([-10, -40, 14, -40, 11, -34.6, 6, -36.6, -2, -36.6, -7, -34.6], "#b4302a/l", { bv: 2 }); p.ell(2, -40.4, 12, 2.6, "#7a1f1c/l"); p.ell(2, -40.4, 10.6, 1.9, "#d9a24a/g"); p.box(-2, -42, 4, 3.4, "#fff6e0/m", { r: 0.6 }); p.box(4, -41.8, 3.6, 3, "#fff6e0/m", { r: 0.6 }); p.curve(7, -41, 9, -45, 12, -42, 0.9, 0.7, "#2f6b3a/f"); puffs(p, P, 1, -43, 3, { r: 2, h: 12 });
    const pray = P.s === "idle" || P.s === "walk", a = swing(P, 0.15, -1.3, -0.1); if (pray) { p.curve(-7, -25, -3, -17, 4, -20, 2.4, 1.8, rb); p.curve(8, -25, 10, -17, 4.6, -20, 2.4, 1.8, rb); p.box(4.4, -22.4, 2.6, 5, "#f0c08a/m", { r: 1 }); } else { arm(p, -7, -25, 2.7 - P.arm * 0.8, 10, rb, { r: 2.4, hand: "#f0c08a/m", hr: 2 }); arm(p, 8, -25, a, 11, rb, { r: 2.4, hand: "#f0c08a/m", hr: 2.2 }); } orb(false); dizzy(p, P, 2, -52);
  },
});
def("SRG", {
  name: "Sushi Roll Golem", w: 116, h: 84, gait: "heavy", die: "crumble", lean: 0.05,
  draw(p, P) {
    const no = "#27463a/r", ri = "#fbf6ea/s", sa = "#ff8a5a/l"; const maki = (x, y, r, t = 0) => { const i = p.ell(x, y, r, r * 0.92, no, { f: 0.3, t }); p.ell(x, y, r - 1.8, r * 0.92 - 1.8, ri, { on: i, t: 0.4 }); p.ell(x, y, r * 0.42, r * 0.4, sa, { on: i, t: 0.2 }); return i; };
    for (const s of [-1, 1]) { const q = s < 0 ? P.L : P.R, l = s < 0 ? P.lL : P.lR; p.box(s * 11 + q * 4 + P.lx, -4.6 - l * 3, 13, 9, no, { r: 3, cyl: "x", t: s < 0 ? -0.6 : 0 }); p.ell(s * 11 + q * 4 + P.lx, -8.6 - l * 3, 6, 2.4, ri); } body(p, P);
    const u = P.arm, ay = -18 - max(0, -u) * 20 + max(0, u) * 4; p.curve(-20, -32, -28, -28, -27, -17 - max(0, -u) * 14, 4.4, 4, ri, { t: -0.7 }); maki(-28, -13 - max(0, -u) * 14, 7, -0.5);
    // body: one huge roll standing upright
    p.box(0, -26, 44, 33, no, { r: 9, cyl: "x", bv: 0 }); const b = p.n; for (let i = 0; i < 26; i++) p.px(-20 + hash(i, 1) * 40, -12 - hash(i, 2) * 27, i & 1 ? "#3f6b56" : "#1a3028"); p.box(0, -14.6, 46, 2.4, "#1a3028", { on: b }); p.ell(0, -42, 21, 7, ri, { n: 2.3 }); const tp = p.n; for (let i = 0; i < 14; i++) p.px(-15 + hash(i, 4) * 30, -46 + hash(i, 5) * 6, "#d9cdb8"); p.ell(-5, -43, 6, 3, sa, { on: tp }); p.ell(4, -43.6, 5, 2.6, "#a8d25a/l", { on: tp }); p.ell(1, -40.6, 5, 2, "#ffd23f/l", { on: tp });
    p.ell(4, -27, 15, 10, ri, { n: 2.6 }); const f = p.n; eyes(p, 5, -30, 12, 6, P.mood, { h: 6, c: "#c2402a" }); mouth(p, 5.6, -23, 11, moodMouth(P, "f"), { h: 5 + round(P.open * 2) }); p.ell(-6, -24, 2, 1.2, "#ffb8a0", { on: f, sh: 0 }); p.ell(16, -24, 2, 1.2, "#ffb8a0", { on: f, sh: 0 });
    p.ell(-19, -37, 7, 5, ri, { t: -0.4 }); p.ell(-19, -40, 7.6, 3.6, sa); p.line(-23, -41, -20, -38, "#ffd0b4"); p.ell(20, -37, 7.6, 5.4, ri); p.ell(20, -40.4, 8.2, 3.8, sa); p.line(16, -41.6, 19, -38.4, "#ffd0b4"); p.line(20, -42, 23, -39, "#ffd0b4"); p.curve(21, -32, 30, -28, 29 + max(0, u) * 7, ay, 4.8, 4.4, ri); maki(30 + max(0, u) * 9, ay + 4, 8.4); p.poly([-2, -47, 3, -54 - P.br, 7, -47], "#7ec24a/f"); dizzy(p, P, 3, -56, 15);
  },
});
def("KAT", {
  name: "Katana Chef", w: 168, h: 112, elite: 1, lean: 0.16, die: "split",
  draw(p, P) {
    const jk = "#f4f1ec/c", hk = "#2c3558/c", sk = "#e8b48a/m", rd = "#c22a34/c"; ribbon(p, P, -8 + P.lx, -36 + P.bob, 22, rd, { w: 3, w1: 2, a: Math.PI - 0.35, fl: 3 }); ribbon(p, P, -8 + P.lx, -35 + P.bob, 18, rd, { w: 2.6, w1: 1.6, a: Math.PI - 0.05, ph: 1.5, fl: 3 });
    legs(p, P, { h: 20, s: 6.6, st: 10, r: 5.4, m: hk, shoe: "#d9b06a/w", sz: 5, up: 6, fy: 2.4, sole: "#7a4a22" }); body(p, P);
    const charging = P.s === "special" || P.s === "attack"; arm(p, -12, -42, 2.2 - P.arm * 0.7, 18, jk, { r: 4.2, hand: sk, hr: 3.4, t: -0.8 });
    p.push().tr(-9, -24).rot(-0.35); p.box(-5, 0, 32, 3.6, "#7a1f28/l", { r: 1.6, cyl: "y" }); p.pop();
    const b = p.poly([-14, -48, -5, -52, 6, -52, 15, -48, 13, -22, -11, -22], jk, { sm: 2, puff: 6 }); p.poly([-6, -53, 3, -36, 1, -22, -3, -22, -1, -34, -10, -50], hk, { on: b }); p.poly([8, -53, 2, -40, 5, -36, 12, -50], hk, { on: b }); p.box(0, -24.6, 30, 6, rd, { on: b }); p.ell(3, -24.6, 3.6, 3.2, "#d9a441/x"); p.map(8, -42, ["#.#", ".#.", "#.#"], { "#": "#c22a34" });
    const h = p.ell(3, -58, 10.4, 10, sk, { n: 2.4 }); p.poly([-8, -56, -9, -64, -4, -62, -5, -54], "#241c2c/h", { id: 0 }); p.box(3, -64, 22, 4.4, rd, { on: h }); ribbon(p, P, -7, -63, 11, rd, { w: 1.6, a: Math.PI - 0.5 }); p.poly([-2, -63.4, 6, -61.6, 6, -60, -2, -61.4], "#241c2c", { nl: 1 }); p.poly([14, -63.6, 8, -61.6, 8, -60, 14, -61.6], "#241c2c", { nl: 1 }); eyes(p, 6, -58.6, 8, 4, P.mood === "n" ? "a" : P.mood, { h: 4, c: "#c22a34" }); p.line(10.4, -56, 12.4, -52, "#b0503c", { on: h }); p.poly([0, -54, 6, -55.6, 12, -54, 14, -50, 6, -52.4, -1, -50], "#241c2c/h", { sm: 1 }); mouth(p, 6.4, -51.8, 6, moodMouth(P, "f"), { h: 3 }); p.poly([3, -50, 9, -50, 6, -44], "#241c2c/h");
    // tall chef hat
    p.box(3, -69.4, 19, 6, jk, { r: 1.6 }); p.poly([-8, -72, -11, -82 + P.br, -4, -88, 3, -85, 10, -89, 17, -83 - P.br, 14, -72], jk, { sm: 3, puff: 5 }); p.line(-1, -84, 0, -74, "#cfc4cc"); p.line(8, -85, 7, -74, "#cfc4cc"); p.map(3, -69.4, ["#.#.#"], { "#": "#c22a34" });
    p.ell(14, -46, 5.6, 5.4, jk); const s = swing(P, -0.4, -2.6, 0.02), a = arm(p, 14, -44, s, 17, jk, { r: 4.4, hand: sk, hr: 3.8, bend: 0.4 }); held(p, a, P.s === "windup" ? 2.2 : charging ? 0.02 : -0.75, () => { p.box(-3, 0, 12, 3, "#2c3558/k", { r: 1.2, cyl: "y" }); p.ell(4, 0, 1.6, 4.4, "#d9a441/x"); p.poly([5, -2, 34, -3.6, 43, -0.6, 34, 1.4, 5, 1.8], "#eef4fa/x", { bv: 1.6 }); p.line(7, 0.8, 38, 0, "#ffffff"); });
    if (P.s === "attack") p.arc(10, -40, 42, 5, -1.5, 0.35, "#e8f6ff", { a: 0.55 }); if (charging) streaks(p, P, -14, -14, 44, "#ffffff", 7); if (P.s === "windup" && P.f > 1) { p.map(a[0] - 26, a[1] - 14, ["..#..", "..#..", "#####", "..#..", "..#.."], { "#": "#ffffff" }); p.glow(a[0] - 26, a[1] - 14, 12, "#cfeaff", 0.9); } dizzy(p, P, 4, -94, 14);
  },
});
def("EEL", {
  name: "Eel Assassin", w: 124, h: 100, elite: 1, gait: "glide", die: "poof", lean: 0.12,
  draw(p, P) {
    const s = "#3a5a6e/g", be = "#a8d8c8/l", cl = "#54307a/c", vn = "#a8ff4a", w = (i) => sin(P.a + i) * 2.4; body(p, P, { k: 0.5 });
    // coiled serpent lower body
    p.tube([-22, -4 + w(0) * 0.3, -30, -8 + w(1), -27, -15 + w(2) * 0.6], 3, 0.8, s, { t: -0.4 }); p.tube([13, -7, 4, -3.6, -9, -3.8, -20, -5, -22, -4], 5, 3.4, s); p.tube([-12, -18, -16, -11, -8, -8, 4, -9, 13, -8], 6.4, 5.4, s); p.curve(-14, -13, -6, -4.4, 12, -4.6, 1.6, 1.4, be, { on: p.n }); p.tube([1, -46, -4, -38, 3 + w(1) * 0.4, -30, -2, -22, -12, -17], 6.4, 7, s); p.tube([4, -45, 0, -37, 7 + w(1) * 0.4, -29, 3, -22, -4, -17], 2.6, 3, be, { on: p.n }); p.poly([-5, -48, -13 + w(2) * 0.4, -40, -6, -36, -12 + w(1) * 0.4, -29, -6, -24, -5, -34], "#5fa8b8/g", { nl: 0, bv: 1.4 });
    const a2 = arm(p, -5, -42, 2.4 - P.arm * 0.9, 17, cl, { r: 2.8, hand: be, hr: 2.6, t: -0.7 }), blade = (t) => () => { p.limb(-3, 0, 6, 0, 1.3, 1.3, "#2c2038/l"); p.arc(6, 8, 9, 3, -1.7, 0.7, "#dfe7ef/x", { t }); p.arc(6, 8, 10, 1, -1.5, 0.6, vn + "/e", { nl: 1 }); }; held(p, a2, -0.7, blade(-0.4));
    // hood + head
    p.poly([-8, -40, -11, -52, -6, -63, 3, -67, 11, -62, 14, -52, 10, -43, 2, -38], cl, { sm: 3, puff: 5 }); ribbon(p, P, -8, -44, 16, cl, { w: 3.4, w1: 1.4, a: Math.PI - 0.4, fl: 3 }); p.ell(4.6, -52, 8, 8.4, "#1c1428/c", { f: 0.7 }); p.poly([-1, -48, 1, -55, 8, -57, 16, -52, 18, -48.6, 9, -44.6, 2, -44], s, { sm: 2, puff: 4 }); p.poly([3, -46, 17, -48.4, 10, -44, 4, -43.4], be, { on: p.n }); const m = P.mood === "h" || P.mood === "d" || P.mood === "s" ? P.mood : 0; if (m) eyes(p, 7, -52, 8, 4, m, { h: 4, k: "#e8ffb0" }); else { p.map(3.4, -52.6, ["y..", "yyy", ".yy"], { y: vn }); p.map(11, -52.6, ["..y", "yyy", "yy."], { y: vn }); } p.glow(7, -52, 13, vn, 0.55); for (let i = 0; i < 4; i++) p.px(9 + i * 2, -46.6 + (i & 1), "#fff6e0"); p.curve(10, -45, 15, -40, 19, -44 + w(3), 0.6, 0.5, be); p.poly([-2, -63, -6, -73 + P.br, 4, -66], "#5fa8b8/g", { bv: 1.2 });
    const s1 = swing(P, 0.3, -2.3, 0.1), a = arm(p, 8, -41, s1, 18, cl, { r: 3, hand: be, hr: 2.8 }); held(p, a, -0.5, blade(0)); if (P.s === "attack") p.arc(8, -36, 30, 4, -1.3, 0.6, vn, { a: 0.5 }); for (let i = 0; i < 3; i++) { const t = (P.t + i / 3) % 1; p.ell(a[0] + 12 - i * 3, a[1] + 8 + t * 14, 1.1, 1.6, vn + "/g", { a: 1 - t }); } if (P.s === "windup") { p.ell(0, -30, 22, 34, "#7a3fb8", { a: 0.18 + 0.2 * P.ch }); puffs(p, P, 0, -10, 6, { c: "#7a4fb0", r: 4, h: 34, sw: 6 }); } dizzy(p, P, 4, -76, 13);
  },
});
