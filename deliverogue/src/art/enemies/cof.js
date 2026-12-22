/* Coffee District – espresso machines, beans, cream and sugar come alive. */
import { def, legs, arm, held, swing, ribbon, streaks, charge, puffs, drip, body, eye, eyes, mouth, dizzy, moodMouth, sin, cos, abs, lerp, min, max, TAU, clamp } from "./rig.js";

def("BB", {
  name: "Bean Bandit", lean: 0.2, die: "crumble",
  draw(p, P) {
    const bean = "#8a4b2a/l", scarf = "#d9362e/c";
    ribbon(p, P, -5 + P.lx, -21 + P.bob, 15, scarf, { w: 2.2, a: Math.PI - 0.15, fl: 2.4 }); ribbon(p, P, -5 + P.lx, -20 + P.bob, 10, scarf, { w: 1.8, a: Math.PI + 0.25, ph: 2, t: -0.6 });
    legs(p, P, { h: 9, s: 3.6, st: 6, r: 2, m: "#5a2f1c", shoe: "#3b2a3a/l", sz: 3.6, sole: "#d8c9b0", up: 5 });
    body(p, P);
    // loot sack on the back
    const s = p.ell(-11, -22, 7.4, 8.2, "#c9a066/c", { n: 2.3 }); p.box(-8, -30, 5, 2.4, "#a87c44/c", { r: 1 }); p.map(-13, -21, [".k.", "kwk", ".k."], { k: "#7a5230", w: "#e6c58f" });
    // rear arm
    arm(p, -7, -19, 2.2 - P.arm * 0.7, 8, bean, { r: 2, hand: "#3b2a3a/l", hr: 2.4, t: -0.8 });
    const b = p.push().tr(0, -19).rot(0.2).ell(0, 0, 10.4, 13.4, bean, { n: 2.15 }); p.pop();
    p.curve(1.5, -32, -4.5, -21, 3, -6.5, 1.15, 0.8, "#4a2413", { on: b, sh: 0, t: -1 }); p.curve(3, -31.5, -2.8, -21, 4.6, -7, 0.6, 0.5, "#b8703f", { on: b, t: 0.6 });
    // bandit mask
    p.poly([-11, -26.5, 11.5, -25, 11, -18, -10.5, -20], "#2c2238/c", { on: b }); p.line(-9, -26, 10, -24.4, "#584a70", { on: b });
    ribbon(p, P, -9.5, -23.5, 8, "#2c2238/c", { w: 1.3, a: Math.PI - 0.5, ph: 1 });
    eyes(p, 4.2, -21.7, 7.6, 4, P.mood, { h: 4, c: "#e8842a" });
    p.arc(1, -15.5, 9.4, 3.4, 0.1, 3.05, scarf, { sh: 1 });
    mouth(p, 5.5, -12.6, P.open > 0.6 ? 5 : 5, moodMouth(P), { sharp: 1 });
    p.poly([0, -34.6, 4.6, -39, 5, -32.5], "#4f9a3e/f", { bv: 1 });
    // front arm with coffee-stirrer dagger
    const h = arm(p, 7, -18, swing(P, 0.75, -2.5, 0.1), 10, bean, { r: 2.1, hand: "#3b2a3a/l", hr: 2.7, bend: 0.45 });
    held(p, h, swing(P, -0.9, -0.5, 0.1), () => { p.box(2.6, 0, 2, 6, "#7a5230", { r: 0.5 }); p.poly([3, -2, 11.5, -1.2, 15, 0.2, 11, 2, 3, 2], "#dfe7ef/x", { bv: 1.4 }); });
    dizzy(p, P, 2, -38);
    if (P.s === "attack" && P.f < 4) p.arc(8, -17, 16, 2, -1.1, 0.7, "#fff4d8", { a: 0.5 });
  },
});

def("CD", {
  name: "Cream Drifter", w: 104, h: 84, gait: "slime", die: "melt", lean: 0.05,
  draw(p, P) {
    const cr = "#fff3e0/c", k = P.s === "attack" ? P.arm : 0;
    body(p, P, { k: 0.7 });
    const w = sin(P.a) * 1.2, w2 = cos(P.a) * 1.4;
    // piped cream tiers, each lagging behind the one below
    const a = p.ell(0, -8, 24, 10.5, cr, { n: 2.5 }); for (let i = -2; i <= 2; i++) p.ell(i * 9.2, -4.4 + abs(i) * -0.5, 5.6, 4.8, cr, { id: 0 });
    p.ell(w * 0.5, -19, 18.5, 10, cr, { n: 2.4 }); p.curve(-17 + w * 0.5, -17, 0, -10.5, 17 + w * 0.5, -19, 0.8, 0.8, "#e2c8c4", { on: p.n, t: -0.4 });
    const f = p.ell(w, -30, 13, 9.6, cr, { n: 2.3 }); p.curve(-12 + w, -28, 0, -22, 12 + w, -30, 0.7, 0.7, "#e2c8c4", { on: f, t: -0.4 });
    p.ell(w + w2 * 0.6, -39.5, 8, 6.6, cr); p.curve(w + w2 * 0.6 - 3, -43, w2 * 1.3, -50, w2 * 2 + 4, -50.5, 4, 1, cr, { id: p.n });
    // caramel sauce and toppings
    const car = "#c8762a/g"; p.poly([-9 + w, -37, 0 + w, -40, 9 + w, -37, 11 + w, -31, 8 + w, -27.5, 5 + w, -33, 1 + w, -30, -3 + w, -34, -7 + w, -29, -11 + w, -32], car, { sm: 1, puff: 2.4 });
    drip(p, P, -8 + w, -30, car, 0.1, 5); drip(p, P, 8 + w, -28.5, car, 0.6, 4);
    p.ell(-13, -13, 1.6, 1.2, "#7a4328/l"); p.ell(16, -11, 1.6, 1.2, "#7a4328/l"); p.ell(-19, -5, 1.4, 1.1, "#7a4328/l"); p.ell(5, -5, 1.5, 1.2, "#7a4328/l");
    const wf = p.push().tr(-9 + w2, -45).rot(-0.45).box(0, 0, 5, 15, "#d79a4e/w", { r: 1 }); p.line(-2, -5, 2, -1, "#a4682c", { on: wf }); p.line(-2, 1, 2, 5, "#a4682c", { on: wf }); p.pop();
    p.ell(w2 * 2 + 4, -52.5, 3.4, 3.2, "#e0283c/g"); p.curve(w2 * 2 + 5, -55, 7 + w2 * 2, -59, 9 + w2 * 2, -58, 0.6, 0.6, "#5a8a3a");
    // face
    eyes(p, 4 + w * 0.6, -21, 13, 5, P.mood, { h: 6, c: "#8a4b2a" });
    p.ell(-7 + w, -15.5, 2.4, 1.4, "#ffb9b0", { on: p.I[0] ? 0 : [a, a + 6, a + 7, a + 8], a: 1 }); p.ell(15 + w, -16, 2.4, 1.4, "#ffb9b0", { a: 0.8 });
    mouth(p, 4.5 + w * 0.6, -14, 8 + round2(P.open * 3), P.s === "idle" ? "f" : moodMouth(P, "f"), { h: P.open > 0.7 ? 7 : 4, r: "#7a3a28" });
    // blobby arms
    const s = P.arm; p.curve(18, -17, 27 + s * 3, -20 - max(0, -s) * 12, 28 + s * 8, -12 - max(0, -s) * 18 + max(0, s) * 4, 5, 4.4, cr); p.curve(-18, -17, -27, -18 - max(0, -s) * 10, -26 - s * 2, -9 - max(0, -s) * 16, 5, 4.2, cr, { t: -0.5 });
    dizzy(p, P, 2, -52, 13);
  },
});
const round2 = Math.round;

def("GK", {
  name: "Grinder Knight", w: 160, h: 104, elite: 1, gait: "heavy", die: "shatter", lean: 0.1,
  draw(p, P) {
    const st = "#8f9bb0/x", dk = "#5c5470/x", br = "#e0a63c/x", wd = "#8a4f2c/w";
    ribbon(p, P, -11 + P.lx, -44 + P.bob, 26, "#a3262e/c", { w: 7, w1: 5, a: Math.PI - 0.95, fl: 2.5 });
    legs(p, P, { h: 17, s: 7, st: 8, r: 4, m: dk, shoe: st, sz: 6.4, up: 6, fy: 2.8 });
    body(p, P);
    const sh = swing(P, 1.35, 2.7, -0.15);
    // rear pauldron + shield arm (saucer shield)
    arm(p, -12, -36, 1.9, 13, dk, { r: 3.2, t: -0.6 });
    p.ell(-14, -39, 7.5, 6.6, st, { t: -0.6 });
    // hopper torso: glass bean hopper inside a brass cage
    const t = p.box(0, -28, 25, 24, st, { r: 6, bv: 4 }); p.box(0, -17.5, 26, 5, wd, { r: 2, cyl: "y" }); p.box(0, -17.5, 7, 6.5, br, { r: 1.4, bv: 1.4 });
    p.box(3, -30, 14, 11.5, "#3a2430", { r: 3, bv: 0 }); for (let i = 0; i < 9; i++) p.ell(-1.6 + (i % 4) * 3.1 + (i > 3 ? 1.4 : 0), -26.4 - floor3(i / 4) * 2.7 + (P.k ? sin(P.a + i) * 0.5 : 0), 1.9, 1.5, i % 3 ? "#9a5a30/l" : "#7a4022/l"); p.box(3, -30, 14, 11.5, "#bfe6ff", { r: 3, bv: 0, a: 0.2 }); p.line(-2, -34, 0, -29, "#f2fbff");
    p.map(-8.2, -31, ["yo", "oy", "yo"], { y: "#ffe08a", o: "#a86a1c" });
    // gorget
    p.box(1, -41.5, 20, 5, br, { r: 2.4, cyl: "y" });
    // grinder helm: funnel hopper lid, crank, visor
    const hy = -53, h = p.box(1.5, hy, 21, 18, st, { r: 6, bv: 4.5 }); p.box(1.5, hy - 8.6, 25, 4, br, { r: 2, cyl: "y" }); p.poly([-9, hy - 10, 12, hy - 10, 8, hy - 16, -5, hy - 16], st, { bv: 2 }); p.box(1.5, hy - 17, 7, 3, br, { r: 1.4 });
    const ca = P.k || P.ch ? P.a : 0.4; p.limb(1.5, hy - 18, 1.5 + cos(ca) * 12, hy - 20 + sin(ca) * 2, 1.2, 1.2, dk); p.ell(1.5 + cos(ca) * 13, hy - 22.5 + sin(ca) * 2, 2.6, 3.2, "#c23a2e/g");
    p.poly([-5, hy - 3.6, 12.6, hy - 3.6, 12.6, hy + 3, 8, hy + 4.6, -4, hy + 3], "#1c1420", { bv: 0 });
    const e = P.mood === "h" || P.mood === "d" ? P.mood : P.mood === "s" ? "s" : "a", gc = P.ch > 0.3 || P.s === "special" ? "#ff5a2a" : "#ffb52e"; if (e === "a") { p.map(0.6, hy, ["oy..", "yyyy", ".yy."], { y: gc, o: "#ffe9a8" }); p.map(9, hy, ["..yo", "yyyy", ".yy."], { y: gc, o: "#ffe9a8" }); p.glow(5, hy, 13, gc, 0.4 + P.ch * 0.4); } else eyes(p, 5, hy, 8, 4, e, { h: 4, k: "#ffb52e" });
    for (let i = 0; i < 4; i++) p.line(-1 + i * 3.6, hy + 5.6, -1 + i * 3.6, hy + 8, "#3c3a50");
    p.ell(-5.5, -49, 1.2, 1.2, br);
    // portafilter war hammer arm
    p.ell(14, -38.5, 7.8, 7, st); p.ell(14, -38.5, 3, 2.6, br);
    const hnd = arm(p, 14, -36, sh, 15, dk, { r: 3.4, hand: st, hr: 4, bend: 0.35 });
    held(p, hnd, swing(P, -2.4, -0.7, 0.15), () => { p.limb(-8, 0, 20, 0, 1.9, 1.9, wd); p.box(-9, 0, 4, 5, br, { r: 1.4 }); p.box(22, 0, 9, 19, st, { r: 2.5, bv: 3 }); p.box(22, -8, 10.4, 3.6, br, { r: 1.4, cyl: "y" }); p.box(22, 8, 10.4, 3.6, br, { r: 1.4, cyl: "y" }); p.poly([26, -4, 32, 0, 26, 4], dk, { bv: 1 }); });
    if (P.s === "windup" || P.s === "special") { puffs(p, P, -10, -60, 3, { h: 14, r: 3 }); p.glow(3, -30, 20, "#ff7a2a", 0.35 * P.ch); }
    dizzy(p, P, 2, -74, 15);
  },
});
const floor3 = Math.floor;

def("LI", {
  name: "Latte Imp", gait: "hop", amp: 0.55, die: "pop",
  draw(p, P) {
    const sk = "#c98a5a/l", dk = "#8a4f2c/l", foam = "#fff4e2/c";
    p.push().tr(P.lx, P.bob); p.curve(-6, -10, -17, -6 + sin(P.a) * 2, -17, -17 + cos(P.a) * 2, 1.5, 1, dk); p.poly([-20, -17, -17, -22, -14, -17, -17, -15.4], "#fff4e2/l", { bv: 1 }); p.pop();
    legs(p, P, { h: 8, s: 3.4, st: 4, r: 1.8, m: dk, shoe: "#4a2a22/l", sz: 2.8, up: 5 });
    body(p, P);
    // little cup body
    p.poly([-9, -22, 9, -22, 6.4, -7.4, 3, -6, -3, -6, -6.4, -7.4], "#f1ebe6/l", { bv: 3, sm: 0 }); const cup = p.n; p.poly([-8, -17.6, 8, -17.6, 7, -12, -7, -12], "#b9402f/l", { on: cup }); p.ell(0, -14.8, 2.4, 1.8, "#ffe2b0", { on: cup, sh: 0 });
    p.arc(-10, -15, 3.6, 1.8, 0, TAU, "#f1ebe6/l", { t: -0.6 });
    // head rising out of the foam
    const h = p.ell(1, -28, 9.2, 8.2, sk, { n: 2.2 });
    for (const s of [-1, 1]) { const x = 1 + s * 5; p.curve(x, -34, x + s * 3, -41, x + s * 0.4, -43.5, 2.2, 0.6, "#5a2f1c/l"); } p.poly([-7, -28, -14, -33 - P.br, -8, -24], sk, { bv: 1.4 }); p.poly([9, -28, 15.4, -33 - P.br, 10, -24], sk, { bv: 1.4 });
    p.poly([-9, -23, -8, -20, -4.6, -22, -1, -19, 3, -22, 7, -19.6, 10, -23, 7, -25, -6, -25], foam, { sm: 1, puff: 2 }); p.ell(1, -36, 6, 2.6, foam); p.ell(-1, -38, 2.6, 2, foam);
    eyes(p, 4, -29.5, 7.4, 4, P.mood, { h: 4, c: "#4fae3a" }); mouth(p, 4.4, -25.4, 6, moodMouth(P), { sharp: 1 });
    // milk jug it splashes from
    const a = arm(p, 7, -17, swing(P, 0.35, -1.9, -0.2), 8, sk, { r: 1.7, hand: sk }); held(p, a, swing(P, -0.4, 0.2, 0.9), () => { p.poly([0, -5, 9, -5, 8, 5, 1, 5], "#b9c4d2/x", { bv: 2 }); p.poly([8, -5, 12, -6.6, 9, -2], "#b9c4d2/x"); p.ell(4.5, -5, 4, 1.4, foam); });
    arm(p, -7, -17, 2.4 - P.arm * 0.6, 7, sk, { r: 1.7, hand: sk, t: -0.6 });
    if (P.s === "attack" && P.f > 1) for (let i = 0; i < 5; i++) p.ell(17 + i * 2.6 + P.f, -22 + (i - 2) * 3 + i * i * 0.4, 2 - i * 0.2, 1.8 - i * 0.2, foam);
    dizzy(p, P, 1, -42);
  },
});

def("SS", {
  name: "Sugar Sprite", w: 64, h: 56, gait: "fly", die: "shatter", lean: 0.12,
  draw(p, P) {
    const flap = P.s === "death" ? 0.6 : sin(P.a * (P.k ? 2 : 1)), wing = "#cfeaff/g";
    body(p, P);
    for (const s of [-1, 1]) { const y = -20 - flap * 5; p.poly([s * 5, -17, s * 11, y - 6, s * 17, y - 5, s * 17.4, y + 1, s * 11, -14], wing, { sm: 1, a: 0.78 }); p.poly([s * 5, -14, s * 13, -12 - flap * 3, s * 12, -7 - flap * 2, s * 7, -9], wing, { sm: 1, a: 0.7 }); p.line(s * 6, -16, s * 15, y - 3, "#ffffff"); }
    const l = p.poly([-8.4, -21, 1.6, -24.4, 8.8, -21.4, 8.8, -9.4, -0.4, -5.6, -8.4, -9.2], "#f7f1f6/s", { bv: 0.8 }); p.poly([-8.4, -21, 1.6, -24.4, 8.8, -21.4, -0.6, -18], "#ffffff/s", { id: l, t: 1 }); p.poly([-8.4, -21, -0.6, -18, -0.4, -5.6, -8.4, -9.2], "#d8cfe6/s", { id: l, t: -0.2 });
    p.line(-0.6, -18, -0.4, -6, "#ffffff"); p.line(-8, -20.6, -0.6, -18, "#ffffff"); p.line(-0.6, -18, 8.6, -21.2, "#ffffff");
    eyes(p, 3.6, -14.4, 6.2, 3, P.mood, { h: 4, c: "#3aa6e0" }); p.px(-0.6, -11, "#ffb0c4"); p.px(8, -11.6, "#ffb0c4"); mouth(p, 3.8, -11.2, 4, moodMouth(P, "n"));
    // sugar-tong stinger arms and halo crystal
    const s = swing(P, 0.7, -1.9, 0); const h = arm(p, 7, -12, s, 6, "#e8dff2/l", { r: 1.3 }); held(p, h, 0, () => p.poly([0, -1.6, 6, 0, 0, 1.6], "#8fd8ff/g", { bv: 1 })); arm(p, -7, -11.5, 2.3, 5, "#d8cfe6/l", { r: 1.3 });
    p.limb(-3, -6, -3.6, -2.6 + P.br * 0.5, 1.2, 1, "#d8cfe6/l"); p.limb(3, -6.4, 3.8, -2.8 - P.br * 0.5, 1.2, 1, "#e8dff2/l");
    p.poly([1, -31 - P.br, 3.6, -28, 1, -25, -1.6, -28], "#8fd8ff/g", { bv: 1.4 }); p.glow(1, -28, 7, "#bfeaff", 0.35);
    dizzy(p, P, 1, -33, 8);
  },
});

def("BG", {
  name: "Barista Goblin", w: 128, h: 76, gait: "heavy", die: "crumble", lean: 0.12,
  draw(p, P) {
    const sk = "#7fae4a/l", sk2 = "#5d8a38/l", ap = "#3a2a26/c", st = "#aab4c4/x";
    legs(p, P, { h: 10, s: 5, st: 6, r: 2.8, m: "#4a3a5a/c", shoe: "#6b4426/l", sz: 4.4, up: 5, sole: "#2c1c16" });
    body(p, P);
    arm(p, -10, -26, 2.1 - P.arm * 0.5, 13, sk2, { r: 2.8, hand: sk2, hr: 3.4 });
    const b = p.ell(0, -19, 13, 11.5, "#f0e6d6/c", { n: 2.5 }); p.poly([-8, -27, 8, -27, 11, -12, 6, -7.6, -6, -7.6, -11, -12], ap, { on: b }); p.line(-7, -27, -9, -31, "#231916"); p.line(7, -27, 9, -31, "#231916"); p.map(1, -17, [".##..", "#####", "####.", ".##.."], { "#": "#e8c79a" }); p.box(0, -11.4, 9, 1, "#5a443c", { on: b, sh: 0 });
    // broad head, long ears, flat cap
    const h = p.ell(3, -37, 12.6, 9.6, sk, { n: 2.4 }); p.ell(5, -31, 9, 4.6, sk, { id: h });
    p.poly([-8, -38, -21, -44 + P.br, -19, -37, -8, -32.6], sk2, { bv: 2 }); p.poly([-9.6, -37.6, -17.6, -41 + P.br, -16.6, -37.4], "#d98a7a"); p.poly([14, -38, 25, -44 + P.br, 23.6, -37, 14, -32.6], sk, { bv: 2 });
    p.poly([-9.6, -41, -7, -48.6, 4, -51, 13, -48, 15.4, -41.4, 4, -43.4], "#8a4f2c/c", { sm: 2, puff: 3 }); p.poly([3, -43.6, 15.4, -42.4, 19, -39.6, 6, -40.6], "#6b3a20/c", { bv: 1 }); p.map(4.6, -46, [".#.", "###"], { "#": "#ffd98a" });
    p.ell(7.4, -34.4, 3.4, 2.8, sk, { t: 0.6 }); eyes(p, 5.6, -38, 9.6, 4, P.mood, { h: 4, c: "#e0a020", w: "#fff6c8" });
    p.poly([-2, -31.8, 5, -33, 14, -31.6, 13, -29.4, 5, -30.6, 0, -29.4], "#5a3a22/h", { sm: 1 }); mouth(p, 6, -29.4, 8, moodMouth(P, "k"), { h: 4 });
    // portafilter swung as a hammer
    p.ell(12, -26, 4.6, 4.2, "#f0e6d6/c"); const a = arm(p, 12, -25, swing(P, 0.75, -2.2, 0.25), 14, sk, { r: 2.9, hand: sk, hr: 3.8, bend: 0.35 });
    held(p, a, swing(P, -0.9, -0.5, 0.2), () => { p.limb(-3, 0, 12, 0, 1.8, 2.2, "#2c2230/l"); p.box(13, 0, 3, 5, st, { r: 1 }); p.ell(19, 0, 6.6, 6.6, st); p.ell(19, 0, 4.2, 4.2, "#4a2a1c/r"); p.poly([24, -2.4, 29, -1.4, 29, 1.4, 24, 2.4], st, { bv: 1 }); });
    if (P.s === "windup") charge(p, P, a[0], a[1], "#ffb43a", 14); if (P.s === "attack" && P.f < 4) p.arc(8, -24, 30, 3, -1.2, 0.9, "#ffe2b0", { a: 0.45 });
    dizzy(p, P, 3, -55, 13);
  },
});

def("DC", {
  name: "Drip Cultist", w: 84, h: 72, gait: "glide", die: "poof", lean: 0.05,
  draw(p, P) {
    const rb = "#5a3520/c", rb2 = "#3d2216/c", pp = "#f3e6cd/c", w = sin(P.a) * 1.6;
    body(p, P);
    // robe with a rolling hem
    const r = p.poly([-7, -32, 7, -32, 11, -14, 13 + w * 0.4, -3, 8, -1 - max(0, w) * 0.6, 3, -3, -2, -0.6 - max(0, -w) * 0.6, -7, -3, -13 + w * 0.4, -2, -11, -14], rb, { sm: 2, puff: 5 }); p.line(0, -28, 1 + w * 0.4, -4, "#2c1710", { on: r }); p.line(-6, -18, -8 + w * 0.3, -5, "#42261a", { on: r }); p.line(7, -18, 9 + w * 0.3, -5, "#42261a", { on: r });
    p.box(0, -21, 17, 2.4, "#d9a441/x", { on: r, sh: 1 }); p.map(0.5, -14, ["..#..", ".#.#.", "#...#", ".#.#.", "..#.."], { "#": "#e0b45a" }); drip(p, P, -8, -20, "#3a1c10/g", 0.2, 5);
    // paper filter hood
    p.poly([-11, -30, -9.6, -42, -3, -52, 3, -54, 8, -47, 11.6, -36, 10, -29.4, 0, -26.6], pp, { sm: 2, puff: 4 }); const hd = p.n; for (let i = -2; i <= 3; i++) p.line(i * 1.4 + 1, -51, i * 4.2 - 1, -29, "#d8c4a4", { on: hd }); p.poly([-9, -32, -6, -35, 9, -35, 10, -31, 0, -27], "#7a4422/g", { on: hd, sh: 1 });
    p.ell(3.4, -36.6, 7, 7.4, "#22121a/c", { f: 0.6 }); const ec = P.s === "special" || P.ch > 0.5 ? "#ff5a2a" : "#ffc24a";
    if (P.mood === "h" || P.mood === "d" || P.mood === "s" || P.mood === "b") eyes(p, 4.4, -37, 6.4, 3, P.mood, { h: 3, k: ec, w: "#ffe9a8", c: ec }); else { p.map(1.2, -37.4, ["o..", "yyy", ".yy"], { y: ec, o: "#fff3c8" }); p.map(7.6, -37.4, ["..o", "yyy", "yy."], { y: ec, o: "#fff3c8" }); } p.glow(4, -37, 11, ec, 0.5); if (P.open > 0.4) p.map(4.6, -32.6, ["yyy", ".y."], { y: ec });
    // floating kettle hand / staff arm
    const s = swing(P, 0.5, -1.4, -0.35), a = arm(p, 8, -26, s, 11, rb, { r: 3.2, bend: 0.3, hand: "#c98a5a/l", hr: 2 }); held(p, a, -s * 0.8, () => { p.poly([1, -5, 9, -5, 11, 4, -1, 4], "#8792a4/x", { bv: 2 }); p.curve(10, 1, 15, -1, 16.5, -6, 1.2, 0.8, "#8792a4/x"); p.box(5, -6.4, 4, 1.6, "#2c2230/l"); p.arc(-1.6, -1, 3.2, 1.4, 1.2, 5, "#2c2230/l"); });
    const a2 = arm(p, -8, -26, 2.5 - P.arm * 0.7, 10, rb2, { r: 3, bend: -0.2, hand: "#c98a5a/l", hr: 2 }); 
    if (P.s === "windup" || P.s === "special") { p.ell(a[0] + 9, a[1] - 13, 2 + P.ch * 3.4, 2 + P.ch * 3.4, "#5a2f1c/g"); p.glow(a[0] + 9, a[1] - 13, 8 + 8 * P.ch, "#ff9a3a", 0.6 * P.ch); } puffs(p, P, a[0] + 8, a[1] - 8, 2, { r: 1.6, h: 9 });
    dizzy(p, P, 1, -56, 11);
  },
});

def("MM", {
  name: "Mug Mimic", w: 76, h: 72, gait: "hop", die: "shatter",
  fx(P) { if (P.x) return; },
  draw(p, P) {
    const cer = "#e9e2ea/l", band = "#3f7fb8/l", hid = P.x === 1, sq = P.x === 1 ? 0 : P.open;
    if (hid) { // closed: an innocent cup on a saucer, one eye peeking on a slow blink
      p.ell(0, -2.4, 13, 3.2, "#d9ccd8/l"); p.ell(0, -3, 8, 1.8, "#b9a9c0/l", { on: p.n }); p.poly([-8, -18, 8, -18, 6.6, -4, 3, -2.6, -3, -2.6, -6.6, -4], cer, { bv: 3 }); const c = p.n; p.box(0, -11, 20, 4, band, { on: c }); p.map(0, -11, ["#.#.#"], { "#": "#ffffff" }); p.arc(10, -11, 4, 2, -1.8, 1.8, cer); p.ell(0, -18, 8, 2.6, cer, { f: 0.5 }); p.ell(0, -17.8, 6.4, 1.8, "#4a2a1c/g"); puffs(p, P, 0, -20, 3, { h: 14, r: 1.8, al: 0.6 }); if (P.f === 4) { p.map(-2.6, -17.2, ["yk"], { y: "#ffd23f", k: "#1b1220" }); p.map(3.4, -17.2, ["yk"], { y: "#ffd23f", k: "#1b1220" }); } return;
    }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = s * (3 + i * 3.6), sw = (i ? P.L : P.R) * s; p.limb(x + P.lx, -7 + P.bob, x * 1.35 + sw * 3.4, -1.4 - max(0, sw * s) * 3 * P.k + P.bob * 0.7, 1.4, 1, "#7a3a4a/l", { t: s < 0 ? -0.6 : 0 }); }
    body(p, P);
    const g = 3 + sq * 6;
    // lower cup jaw
    p.arc(-12, -13, 5, 2.6, 1.2, 5.2, cer, { t: -0.6 }); p.poly([-10.5, -18, 10.5, -18, 8.6, -6, 4, -3.6, -4, -3.6, -8.6, -6], cer, { bv: 3.4 }); const c = p.n; p.box(0, -11, 26, 4.4, band, { on: c }); p.map(1, -11, ["#.#.#.#"], { "#": "#ffffff" }); p.line(5, -17, 7.6, -13, "#a89ab0", { on: c }); p.line(7.6, -13, 5.6, -9, "#a89ab0", { on: c });
    p.ell(0, -18.4, 10.6, 3.6, "#5a1c2c/g", { f: 0.5 }); p.curve(1, -18, 8 + sq * 4, -20, 13 + sq * 6, -14 + sq * 3 + P.br, 2.8, 1.8, "#e0566a/g"); for (let i = -2; i <= 2; i++) p.poly([i * 4 - 1.5, -16, i * 4 + 1.5, -16, i * 4 + 0.2, -20.4], "#fff6e0/l", { nl: 1 });
    // upper jaw: lid of coffee with eyes
    p.push().tr(-8, -19).rot(-0.1 - sq * 0.5).tr(8, 19 - g * 0.5); p.poly([-10.6, -20, 10.6, -20, 9.4, -28, 5, -31, -5, -31, -9.4, -28], "#6b3a22/g", { sm: 0, bv: 3 }); p.ell(-3, -31, 5, 3, "#fff1dc/c"); p.ell(4, -31, 4.4, 2.6, "#fff1dc/c"); p.ell(0, -33.4, 3.6, 2.4, "#fff1dc/c"); for (let i = -2; i <= 2; i++) p.poly([i * 4 - 1.6, -20.4, i * 4 + 1.6, -20.4, i * 4, -15.8], "#fff6e0/l", { nl: 1 }); eyes(p, 2.6, -25, 8.6, 4, P.mood, { h: 5, w: "#ffe98a", c: "#c22a34" }); p.pop();
    dizzy(p, P, 0, -42, 10);
  },
});

def("SJ", {
  name: "Steam Jugger", w: 140, h: 112, elite: 1, gait: "heavy", die: "shatter", lean: 0.05,
  draw(p, P) {
    const br = "#c98a3a/x", st = "#8b94a8/x", ir = "#4a4560/x", hot = P.ch > 0.2 ? (P.ch > 0.7 ? "#ffd23f" : "#ff8a2a") : "#e0562a";
    legs(p, P, { h: 16, s: 9, st: 6, r: 5, m: ir, shoe: st, sz: 8, up: 4, fy: 3.4 });
    body(p, P);
    // exhaust stacks
    for (const [x, h, t] of [[-15, 24, -0.6], [-8, 30, 0]]) { p.box(x, -50 - h / 2 + 8, 6, h, ir, { r: 1.5, cyl: "x", t }); p.box(x, -50 - h + 9, 8.4, 3.4, br, { r: 1.2, cyl: "y" }); puffs(p, P, x, -52 - h + 8, 3, { r: 2.6 + P.ch * 2, h: 14 + P.ch * 8, ph: x * 0.07 }); }
    arm(p, -22, -38, 2 - P.arm * 0.6, 22, ir, { r: 4.4, hand: st, hr: 7, t: -0.6 }); p.ell(-21, -41, 8.6, 8, br, { t: -0.6 });
    // boiler body
    const b = p.ell(0, -32, 23, 22, br, { n: 2.7 }); for (const y of [-43, -20]) { p.box(0, y, 50, 3.6, st, { on: b, sh: 1 }); for (let i = -4; i <= 4; i++) p.px(i * 5, y, "#eef2fa"); }
    p.box(4, -30, 22, 15, ir, { r: 4, bv: 2 }); p.box(4, -30, 17, 10.4, "#2a1424", { r: 2.4, bv: 0 }); for (let i = 0; i < 6; i++) { const f = 3.4 + hash2(i, P.f) * 4 + P.ch * 3; p.poly([-3.6 + i * 2.9, -25.4, -1.8 + i * 2.9, -25.4 - f, 0 + i * 2.9, -25.4], hot + "/e", { nl: 1 }); } for (let i = 0; i < 4; i++) p.line(-1.6 + i * 4, -35, -1.6 + i * 4, -25, "#4a4560"); p.glow(4, -29, 26, "#ff8a2a", 0.4 + 0.5 * P.ch);
    // pressure gauge
    p.ell(-14, -31, 5.6, 5.6, st); p.ell(-14, -31, 4, 4, "#fff6e4/m", { f: 1 }); const ga = 2.4 + P.ch * 3.6 + (P.ch > 0.6 ? (P.f & 1) * 0.3 : 0); p.line(-14, -31, -14 + cos(ga) * 3.4, -31 + sin(ga) * 3.4, "#d9362e"); p.box(0, -11.6, 30, 4, ir, { r: 2, cyl: "y" });
    // pipes
    p.curve(-16, -48, -24, -58, -16, -62, 2.2, 2.2, br); p.curve(19, -44, 29, -50, 23, -58, 2.4, 2.4, br); p.ell(23, -58.6, 3.6, 2.4, st); if (P.ch > 0.2) puffs(p, P, 23, -61, 4, { r: 3, h: 16, dx: 6 });
    // small armoured head with goggles
    const h = p.ell(5, -57, 11, 10, st, { n: 2.6 }); p.box(5, -50.6, 18, 5, ir, { r: 2.4 }); for (let i = 0; i < 5; i++) p.line(-0.6 + i * 3, -52, -0.6 + i * 3, -49.6, "#c8d0e0"); p.poly([-3, -65, 5, -70, 13, -65, 10, -62, 0, -62], br, { bv: 2 }); const m = P.mood === "h" || P.mood === "d" || P.mood === "s" ? P.mood : 0;
    for (const x of [1, 10]) { p.ell(x, -57.6, 4.6, 4.4, br); if (m) eye(p, x, -57.6, 5, m, x < 5 ? 1 : -1, { h: 5, k: "#ff8a2a" }); else { p.ell(x, -57.6, 3, 2.9, hot + "/e"); p.px(x - 1, -58.6, "#fff6d8"); p.glow(x, -57.6, 8, hot, 0.5); } } p.line(-4, -62.4, 14, -61.4, "#3a3450");
    p.ell(22, -41, 9.4, 8.6, br); p.ell(22, -41, 3, 2.6, st);
    const a = arm(p, 23, -38, swing(P, 1.35, -1.6, 0.9), 23, ir, { r: 4.8, bend: 0.3 }); p.ell(a[0], a[1] + 2, 8.6, 8, st, { n: 2.8 }); for (let i = -1; i <= 1; i++) p.ell(a[0] + 5 + (i ? 0 : 1), a[1] + 2 + i * 4.6, 2.8, 2.4, br);
    if (P.s === "attack" && P.f > 1) for (let i = 0; i < 6; i++) p.ell(a[0] - 14 + i * 7, -2 - hash2(i, P.f) * 7, 4 - P.f * 0.3, 3, "#f4f0ff", { a: 0.7 });
    dizzy(p, P, 5, -76, 16);
  },
});
const hash2 = (a, b) => { const v = Math.sin(a * 12.9 + b * 78.2) * 43758.5; return v - Math.floor(v); };
