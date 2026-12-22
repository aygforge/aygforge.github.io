/* Green Greens – a greenhouse that fights back. */
import { def, legs, arm, held, swing, ribbon, streaks, charge, puffs, drip, body, eye, eyes, mouth, dizzy, moodMouth, sin, cos, abs, lerp, min, max, TAU, clamp, hash, round } from "./rig.js";

def("AVO", {
  name: "Avocado Bandit", w: 88, h: 68, lean: 0.24, die: "split",
  draw(p, P) {
    const g = "#3f6b2c/r", fl = "#d4e07a/l"; legs(p, P, { h: 8, s: 3.4, st: 7, r: 1.7, m: "#2c4a22/l", shoe: "#8a5a2c/l", sz: 3.2, up: 5 }); body(p, P); arm(p, -9, -16, 2.4 - P.arm * 0.7, 9, g, { r: 1.6, hand: fl, hr: 2.2, t: -0.6 });
    const b = p.poly([-11, -12, -10, -20, -6, -30, 0, -37, 5, -36, 8, -29, 11, -20, 11.6, -12, 7, -5.6, -6, -5.6], g, { sm: 3, puff: 6 }); p.poly([-7, -12, -6.4, -20, -2.6, -29, 2, -33.6, 5, -31, 7, -24, 9.4, -14, 6, -8, -4, -8], fl, { on: b, sm: 3, t: 0.2 }); p.poly([-11, -27.6, 11, -28.4, 11, -22, -11, -21], "#2c2238/c", { on: b }); ribbon(p, P, -8, -25, 9, "#2c2238/c", { w: 1.5, a: Math.PI - 0.35 }); ribbon(p, P, -8, -24.6, 7, "#2c2238/c", { w: 1.3, a: Math.PI + 0.1, ph: 2 });
    eyes(p, 3, -25, 7.6, 4, P.mood, { h: 4, c: "#5fae46" }); mouth(p, 3.4, -19.4, 6, moodMouth(P)); if (P.s === "attack" || P.s === "windup") p.ell(2, -12.6, 4.4, 4.4, "#8a9a3a/l", { on: b, t: -1 });
    // the pit is a buckler
    const a = arm(p, 9, -17, swing(P, 0.5, -1.7, 0), 8, g, { r: 1.7, hand: fl, hr: 2.2 }); const s = p.ell(a[0] + 3, a[1], 6, 7, "#8a5028/g"); p.arc(a[0] + 3, a[1], 5, 0.9, 2.6, 4.6, "#b87a48", { on: s }); if (P.s === "attack") { streaks(p, P, -10, -8, 14, "#e4f0a8", 4); p.arc(a[0] + 5, a[1], 9, 1.4, -1, 1, "#fff6e0", { a: 0.7 }); } dizzy(p, P, 1, -43);
  },
});
def("SSP", {
  name: "Seed Swarm Pixie", w: 72, h: 60, gait: "fly", lean: 0.12, die: "poof",
  draw(p, P) {
    const w = P.s === "death" ? 0 : sin(P.a * 2) * 4; body(p, P); for (const s of [-1, 1]) { p.poly([s * 2, -17, s * 9, -27 - w, s * 16, -28 - w, s * 17, -21 - w * 0.6, s * 9, -14], "#a8dc5a/f", { sm: 2, puff: 2 }); p.line(s * 3, -17, s * 14, -25 - w, "#e4f8b0"); p.poly([s * 2, -14, s * 10, -13 + w * 0.4, s * 11, -7 + w * 0.5, s * 5, -9], "#7ec24a/f", { sm: 1, puff: 1.6 }); }
    for (let i = 0; i < 5; i++) { const a = P.a + (i * TAU) / 5; p.ell(cos(a) * 15, -14 + sin(a) * 5, 1.4, 1, "#f0dca0/l"); } p.limb(-1.6, -7, -2, -3 + sin(P.a), 0.9, 0.7, "#f0c08a/m"); p.limb(1.6, -7, 2.4, -3 - sin(P.a), 0.9, 0.7, "#f0c08a/m"); p.poly([-4, -13, 4, -13, 6, -6, 2, -7, 0, -5, -2, -7, -6, -6], "#f0b83a/f", { bv: 1.6 });
    const h = p.ell(0.6, -18, 6.6, 6.2, "#ffdcb0/m"); p.poly([-6.6, -18, -6, -24, 0, -29, 6, -24.6, 7.6, -19, 3, -22, -2, -21.6], "#4a3a2c/l", { sm: 2, puff: 3 }); for (const x of [-3, 0.4, 3.6]) p.line(x, -27 + abs(x) * 0.6, x, -22.6, "#f4ead0"); p.curve(0, -28, 1, -33, 5, -34 + w * 0.2, 0.7, 0.6, "#5fae46"); p.poly([4, -34, 9, -36, 7, -32], "#7ec24a/f"); eyes(p, 2.4, -17.6, 5, 3, P.mood, { h: 4, c: "#5fae46" }); p.px(-2, -15, "#ff9a8a"); p.px(6.6, -15, "#ff9a8a"); mouth(p, 2.6, -14, 4, moodMouth(P, "n"));
    const a = arm(p, 4, -12, swing(P, 0.4, -2, 0), 6, "#ffdcb0/m", { r: 1 }); held(p, a, -0.2, () => { p.line(0, 0, 8, 0, "#8a6a3a"); p.ell(9, 0, 2.4, 1.6, "#f0dca0/l"); }); dizzy(p, P, 1, -38, 8);
  },
});
def("CEL", {
  name: "Celery Stabber", w: 88, h: 76, lean: 0.36, amp: 0.8, die: "crumble",
  draw(p, P) {
    const g = "#a4d268/l", g2 = "#7eb044/l", lf = "#4f9a34/f"; legs(p, P, { h: 10, s: 2.8, st: 9, r: 1.5, m: g2, shoe: "#e0a83a/l", sz: 3, up: 6 }); body(p, P); arm(p, -5, -20, 2.6 - P.arm * 0.9, 11, g2, { r: 1.4, hand: g, hr: 1.9, t: -0.6 }); const w = sin(P.a) * 1.6;
    for (const [x, h, a, t] of [[-4, 30, -0.1, -0.6], [4.6, 29, 0.1, -0.2], [0, 33, 0, 0.2]]) { p.push().tr(x * 0.8, -6).rot(a); const s = p.poly([-3.4, 0, -3.6, -h + 6, -2.6, -h, 2.6, -h, 3.6, -h + 6, 3.4, 0], g, { bv: 2, t }); p.line(-1, -2, -1, -h + 2, "#d8f0a0", { on: s }); p.line(1.4, -2, 1.4, -h + 2, "#6f9f3a", { on: s }); p.pop(); }
    for (const [x, y, a] of [[-6, -35, -0.8], [6, -35, 0.8], [-2, -39, -0.3], [3, -39, 0.35], [0, -36, 0]]) { p.push().tr(x * 0.7, y + 2).rot(a + w * 0.04); p.poly([-3.4, 1, -5, -5, -1.6, -5, 0, -10, 1.8, -5, 5, -5, 3.4, 1], lf, { bv: 1.4 }); p.pop(); } p.box(0, -13, 15, 3, "#8a5a2c/l", { r: 1 }); p.box(1, -13, 3, 3, "#e0b84a/x"); p.box(0, -25.6, 14, 5, "#c2402a/c", { on: [p.n - 9, p.n - 8, p.n - 7, 5, 6, 7, 8, 9] });
    eyes(p, 2.4, -25.4, 6.6, 4, P.mood, { h: 4, c: "#3f7a24" }); mouth(p, 2.8, -19.6, 5, moodMouth(P)); const a = arm(p, 5, -18, swing(P, 0.25, -2.8, 0.02), 11, g2, { r: 1.5, hand: g, hr: 2 }); held(p, a, swing(P, -0.4, 0.2, 0.02), () => { p.box(-1, 0, 5, 2.4, "#8a5a2c/w", { r: 0.8 }); p.poly([1.6, -1.6, 16, 0, 1.6, 1.6], "#b8e07a/l", { bv: 1.4 }); p.line(3, 0, 13, 0, "#eaffc0"); }); if (P.s === "attack") streaks(p, P, -8, -8, 22, "#e4ffc0", 6); dizzy(p, P, 1, -52);
  },
});
def("SMO", {
  name: "Smoothie Slime", w: 84, h: 76, gait: "hop", amp: 0.6, die: "melt",
  draw(p, P) {
    const s = "#d85ac0/j", w = sin(P.a * (1 + P.ch * 2)) * (1.6 + P.ch * 2); p.ell(-1, -1.6, 13, 2.2, s); body(p, P); const b = p.poly([-11, -2, -12.6, -10, -10, -18, 10, -18, 12.6, -10, 11, -2, 4, -0.6, -4, -0.6], s, { sm: 2, puff: 5 });
    const j = p.poly([-9, -36, 9.4, -36, 7.6, -12, -7.6, -12], "#c8ecf2/g", { bv: 2 }); p.poly([-8.2, -30 + w * 0.6, -4, -31 - w * 0.6, 2, -29 + w * 0.6, 8.6, -31 - w * 0.6, 7.2, -13, -7.2, -13], s, { on: j, sh: 1 }); for (let i = 0; i < 6; i++) { const t = (P.t * (1 + P.ch) + i * 0.17) % 1; p.ell(-5 + hash(i, 1) * 11, -14 - t * 14, 1.2, 1.2, i % 3 ? "#ffb0ec" : "#ffe27a", { on: j, sh: 0 }); } p.line(-7.4, -34, -6.4, -15, "#ffffff", { on: j });
    p.box(0, -37, 21, 3.4, "#4a4560/l", { r: 1.4, cyl: "y" }); p.box(0, -39.6, 13, 3, "#6b6688/l", { r: 1.2 }); p.curve(3, -40, 5, -47, 12, -47, 1.5, 1.5, "#ffd23f/l", { band: 4 }); p.ell(-4, -42, 3, 3, "#e0283c/l"); p.poly([-6, -44, -3, -47, -1, -44], "#5fae46/f"); eyes(p, 3, -24, 9, 5, P.mood, { h: 6, c: "#8a2a9a" }); mouth(p, 3.6, -17.4, 7, moodMouth(P)); p.map(0, -8, ["#.#.#", ".#.#."], { "#": "#ff9ae0" });
    const u = P.arm; p.curve(-10, -12, -17, -14, -17, -8 - max(0, -u) * 12, 2.8, 2.6, s, { t: -0.4 }); p.curve(10, -12, 17, -15, 18 + max(0, u) * 7, -9 - max(0, -u) * 20, 3, 3, s); if (P.ch > 0.2) { p.ell(19, -34, 2 + P.ch * 3.6, 2 + P.ch * 3.4, s); p.glow(19, -34, 12, "#ff8ae8", P.ch * 0.6); } dizzy(p, P, 1, -53);
  },
});
def("KAL", {
  name: "Kale Crusader", w: 120, h: 84, gait: "heavy", lean: 0.1, die: "crumble",
  draw(p, P) {
    const g = "#3f7a2c/f", l = "#6fae3f/f", st = "#a4aec2/x"; ribbon(p, P, -7 + P.lx, -31 + P.bob, 18, "#f0e4c8/c", { w: 5, w1: 3.6, a: Math.PI - 0.9 }); legs(p, P, { h: 10, s: 4.6, st: 6, r: 2.6, m: st, shoe: "#6b7590/x", sz: 4.4, up: 4, fy: 2.6 }); body(p, P);
    const sa = swing(P, 0.4, -1.8, 0.1); const b = p.poly([-10, -31, 10, -31, 9, -10, -9, -10], "#f0e4c8/c", { bv: 3 }); p.box(0, -21, 3, 20, "#5a9a34", { on: b }); p.box(0, -22, 13, 3, "#5a9a34", { on: b }); p.box(0, -12.4, 20, 2.6, "#6b4426/l", { on: b });
    // frilled leaf ruff + bucket helm
    for (let i = 0; i < 9; i++) { const a = -Math.PI + (i * Math.PI) / 8; p.ell(1 + cos(a) * 13, -34 + sin(a) * 13, 4.4, 4.2, i & 1 ? g : l); } p.ell(1, -33, 13, 6, l, { t: -0.3 }); const h = p.box(2, -40, 16, 17, st, { r: 3, cyl: "x" }); p.box(2, -43, 17, 2, "#6b7590/x", { on: h }); p.box(4, -40.4, 13, 3, "#1c1420", { on: h }); p.box(5, -36, 2, 8, "#c8a24a/x", { on: h }); const m = P.mood === "h" || P.mood === "d" || P.mood === "s" ? P.mood : 0; if (m) eyes(p, 5, -40.4, 7, 3, m, { h: 4, k: "#c8ff6a" }); else { p.map(2, -40.4, ["yy"], { y: "#c8ff6a" }); p.map(8, -40.4, ["yy"], { y: "#c8ff6a" }); } for (let i = 0; i < 5; i++) p.poly([-3 + i * 2.4, -48, -6 + i * 3.4, -57 + abs(i - 2) * 1.6 + P.br, 0 + i * 2.6, -48], i & 1 ? l : g, { bv: 1 });
    const a = arm(p, 9, -27, sa, 13, st, { r: 2.6, hand: st, hr: 3.2, t: -0.3 }); held(p, a, swing(P, -1, -0.2, 0.05), () => { p.box(1.6, 0, 2, 9, "#c8a24a/x"); p.poly([2.6, -2, 20, -2.4, 24, 0, 20, 2.4, 2.6, 2], "#dfe7ef/x", { bv: 1.4 }); p.line(4, 0, 18, 0, "#8a94a8"); }); if (P.s === "attack" && P.f < 4) p.arc(8, -24, 28, 3, -1.2, 0.7, "#ffffff", { a: 0.5 });
    // cabbage shield
    const sx = -10 + (P.s === "idle" || P.s === "walk" ? 0 : P.ch * 4); p.poly([sx - 9, -30, sx, -33, sx + 9, -30, sx + 8, -17, sx, -8, sx - 8, -17], g, { sm: 2, puff: 4 }); const s = p.n; p.poly([sx - 6, -28, sx, -30, sx + 6, -28, sx + 5, -18, sx, -11.6, sx - 5, -18], l, { on: s }); p.line(sx, -30, sx, -11, "#d8f0a0", { on: s }); for (const k of [-1, 1]) { p.line(sx, -20, sx + k * 5, -25, "#d8f0a0", { on: s }); p.line(sx, -16, sx + k * 4, -20, "#d8f0a0", { on: s }); } dizzy(p, P, 3, -62, 12);
  },
});
def("BET", {
  name: "Beet Berserker", w: 116, h: 80, gait: "step", lean: 0.2, die: "crumble",
  draw(p, P) {
    const r = "#9a2350/l", v = "#e0507a", lf = "#4f9a34/f", rage = P.ch; legs(p, P, { h: 9, s: 5, st: 7.4, r: 2.6, m: r, shoe: "#6b4426/l", sz: 4.2, up: 5 }); body(p, P); const ax = (h, t) => held(p, h, t, () => { p.limb(-5, 0, 16, 0, 1.2, 1.2, "#8a5a2c/w"); p.poly([10, -1, 9, -8, 17, -9.4, 19, 0, 17, 5, 11, 4], "#b9c4d2/x", { bv: 2 }); p.line(17, -8, 18.4, 3, "#ffffff"); }); const a2 = arm(p, -12, -23, swing(P, 2.3, 3.9, 1.3), 13, r, { r: 2.6, hand: r, hr: 3.2, t: -0.6 }); ax(a2, swing(P, 0.9, 0.4, -0.6));
    const b = p.poly([-13, -19, -14, -27, -9, -35, 0, -37, 9, -35, 14, -27, 13, -18, 6, -9, 0, -6, -6, -9], r, { sm: 3, puff: 8 }); p.curve(-13, -24, -8, -21, -9, -14, 0.8, 0.5, v, { on: b }); p.curve(12, -16, 6, -14, 5, -9, 0.8, 0.5, v, { on: b }); p.curve(-4, -34, -8, -31, -11, -32, 0.7, 0.5, v, { on: b }); for (const [x, y] of [[-9, -28], [11, -22]]) p.line(x, y, x + 3, y + 4, "#e8a0b8", { on: b });
    for (const [x, a, h] of [[-4, -0.6, 13], [-1, -0.2, 17], [2, 0.12, 18], [5, 0.5, 14]]) { p.push().tr(x, -35).rot(a + sin(P.a) * 0.06); p.curve(0, 0, 0, -h / 2, 0, -h * 0.6, 1.3, 1, "#d8406a/l"); p.poly([-3.4, -h * 0.4, -4, -h * 0.8, 0, -h - 3, 4, -h * 0.8, 3.4, -h * 0.4, 0, -h * 0.3], lf, { sm: 2, puff: 2 }); p.line(0, -h * 0.4, 0, -h, "#d8406a"); p.pop(); }
    p.poly([-6, -30, 0, -26, 0, -22, -6, -25], "#fff1dc", { on: b }); p.poly([14, -30, 8, -26, 8, -22, 14, -25], "#fff1dc", { on: b }); eyes(p, 4, -25.4, 9.4, 5, rage > 0.4 && P.mood === "a" ? "t" : P.mood === "n" ? "a" : P.mood, { h: 5, c: "#e0342c", w: rage > 0.3 ? "#ffd8b0" : 0 }); mouth(p, 4.4, -17, 10, moodMouth(P, "k"), { sharp: 1, h: 5 }); if (rage > 0.3) { puffs(p, P, 4, -38, 4, { r: 2.6, h: 12, c: "#ff9ab0" }); p.glow(0, -22, 26, "#ff3a5a", rage * 0.5); }
    const a = arm(p, 12, -23, swing(P, 0.6, -2.3, 0.1), 14, r, { r: 2.8, hand: r, hr: 3.4 }); ax(a, swing(P, -1.1, -0.4, 0.3)); if (P.s === "attack" && P.f < 4) { p.arc(4, -20, 30, 4, -1.6, 1, "#ffd0dc", { a: 0.5 }); } dizzy(p, P, 2, -58, 13);
  },
});
def("TOF", {
  name: "Tofu Totem", w: 116, h: 100, gait: "heavy", die: "crumble", lean: 0.03,
  draw(p, P) {
    const f = "#f4ead2/m", w = sin(P.a) * 0.8, u = P.arm, up = max(0, -u), jit = P.s === "windup" ? (P.f & 1 ? 0.7 : -0.7) * P.ch : 0; for (const s of [-1, 1]) { const q = s < 0 ? P.L : P.R, l = s < 0 ? P.lL : P.lR; p.box(s * 9 + q * 3 + P.lx, -4 - l * 3, 12, 8, "#d8c8a4/m", { r: 2, bv: 2, t: s < 0 ? -0.5 : 0 }); } body(p, P);
    const blk = (y, wd, h, x, t) => { const id = p.box(x, y, wd, h, f, { r: 3, bv: 3, t }); p.box(x, y - h / 2 + 1.6, wd - 4, 2, "#fffaf0", { on: id, sh: 0 }); for (let i = 0; i < 8; i++) p.px(x - wd / 2 + 3 + hash(i, y) * (wd - 6), y - h / 2 + 4 + hash(i, y, 2) * (h - 7), "#d9c8a0"); return id; };
    p.curve(-17, -19, -27, -20, -26, -10 - up * 20, 4, 5, f, { t: -0.6 }); blk(-14, 36, 17, -w + jit, 0); const b1 = p.n; p.map(-w, -13, ["#..#..#", ".##.##.", "#..#..#"], { "#": "#5a8a3a" }); p.box(-w, -22.4, 34, 2.4, "#4a2a1c/g", { r: 1 }); blk(-32, 33, 18, w - jit, 0.1); p.box(w, -41.4, 31, 2.4, "#4a2a1c/g", { r: 1 }); drip(p, P, -9 + w, -40, "#4a2a1c/g", 0.2, 6); drip(p, P, 12 + w, -22, "#4a2a1c/g", 0.6, 5); blk(-51, 30, 18, w * 1.8 + jit, 0.2); const h = p.n;
    // carved faces; middle one is asleep until it attacks
    eyes(p, 3 + w * 1.8 + jit, -52.6, 12, 5, P.mood, { h: 5, c: "#3f7a24" }); mouth(p, 3.6 + w * 1.8, -45.6, 10, moodMouth(P, "f"), { h: 4 }); const mm = P.s === "attack" || P.s === "windup" ? "a" : "b"; eyes(p, 2 + w - jit, -33.4, 11, 4, P.mood === "s" ? "s" : mm, { h: 4, c: "#a8421c" }); mouth(p, 2.4 + w - jit, -27.4, 8, mm === "a" ? "g" : "n", { h: 3 }); p.box(w * 1.8, -61, 22, 4, "#5fae46/f", { r: 2 }); for (let i = 0; i < 6; i++) p.poly([-9 + i * 3.4 + w, -61, -8 + i * 3.4 + w * 2, -69 + (i % 3) * 2, -5.6 + i * 3.4 + w, -61], i & 1 ? "#7ec24a/f" : "#4f9a34/f", { bv: 1 }); p.ell(-8 + w * 2, -63, 2.6, 2.2, "#e0342c/g");
    p.curve(17, -19, 28, -21, 28 + max(0, u) * 8, -10 - up * 28, 4.4, 5.4, f); p.box(28 + max(0, u) * 8, -8 - up * 28, 12, 11, f, { r: 3, bv: 3 }); if (P.s === "attack" && P.f > 1) for (let i = 0; i < 5; i++) p.ell(24 + i * 5, -2 - hash(i, P.f) * 6, 3, 2.4, "#fffaf0", { a: 0.7 }); dizzy(p, P, 4, -74, 15);
  },
});
def("SLK", {
  name: "Salad Knight", w: 172, h: 108, elite: 1, gait: "heavy", lean: 0.06, die: "crumble",
  draw(p, P) {
    const g = "#4f9a34/f", l = "#86c44e/f", w = "#c98a4a/w", to = "#e0382c/l"; ribbon(p, P, -12 + P.lx, -46 + P.bob, 24, "#7a2c5a/c", { w: 6, w1: 4, a: Math.PI - 0.95, fl: 3 }); legs(p, P, { h: 16, s: 8, st: 6, r: 5, m: "#6fae3f/l", shoe: w, sz: 7.4, up: 4, fy: 3.4 }); body(p, P); arm(p, -18, -42, 2 - P.arm * 0.5, 19, "#6fae3f/l", { r: 4.4, hand: l, hr: 5, t: -0.7 }); p.ell(-18, -44, 9, 8, to, { t: -0.5 }); p.ell(-18, -44, 5, 4.4, "#ffb09a/g", { on: p.n, t: -0.6 });
    // salad bowl armour
    const b = p.poly([-22, -46, 22, -46, 19, -30, 11, -18, -11, -18, -19, -30], w, { sm: 0, puff: 10 }); for (const y of [-38, -30]) p.curve(-20, y, 0, y + 4, 20, y, 0.6, 0.6, "#8a5426", { on: b }); p.map(1, -31, ["..#..", ".###.", "#####", ".###.", "..#.."], { "#": "#f0d080" }); p.box(0, -46, 47, 4.4, "#e0a860/w", { r: 2, cyl: "y" }); for (let i = 0; i < 9; i++) p.ell(-19 + i * 4.8, -48.6 - (i % 2) * 2.4, 4.4, 4, i % 3 ? l : g); p.ell(-11, -50, 4, 3.6, to); p.ell(17, -50, 3.6, 3.4, to); p.ell(-17, -51, 3, 2.6, "#f0e8f4/l"); p.arc(-17, -51, 1.4, 0.8, 0, TAU, "#a85a9a");
    const h = p.ell(3, -60, 11.6, 11.4, "#a8d86a/f", { n: 2.3 }); p.poly([-9, -60, -11, -71, -3, -78, 4, -74, 11, -79, 17, -71, 15, -60, 9, -66, 3, -63.6, -4, -66], g, { sm: 2, puff: 5 }); for (const x of [-4, 3, 10]) p.line(x, -74, x * 0.7 + 1, -65, "#b8e87a"); p.box(4, -58.6, 19, 6, "#22361a", { on: h, sh: 0 }); const m = P.mood === "h" || P.mood === "d" || P.mood === "s" ? P.mood : 0; if (m) eyes(p, 6.6, -58.4, 8, 4, m, { h: 5, k: "#fff06a" }); else { p.map(3, -58.4, ["y..", "yyy", ".y."], { y: "#fff06a" }); p.map(10, -58.4, ["..y", "yyy", ".y."], { y: "#fff06a" }); p.glow(6.6, -58, 11, "#e8ff6a", 0.5); } mouth(p, 7, -52.6, 8, moodMouth(P, "f"), { h: 3 });
    p.ell(19, -44, 9.4, 8.4, to); p.ell(19, -44, 5.4, 4.8, "#ffb09a/g", { on: p.n }); for (let i = 0; i < 4; i++) p.px(17 + (i & 1) * 4, -46 + (i >> 1) * 4, "#ffe8a0"); const a = arm(p, 20, -41, swing(P, 0.9, -2.2, 0.5), 19, "#6fae3f/l", { r: 4.6, hand: l, hr: 5.4, bend: 0.4 }); held(p, a, swing(P, -1.3, -0.4, 0.2), () => { p.limb(-14, 0, 24, 0, 1.8, 1.8, w); p.poly([23, -2.4, 29, -3.6, 31, 3.6, 23, 2.4], w, { bv: 1.6 }); for (const y of [-6, -2, 2, 6]) p.poly([29, y - 1.2, 42, y * 0.9 - 0.4, 42, y * 0.9 + 0.4, 29, y + 1.2], "#e0a860/w", { bv: 1 }); p.box(30, 0, 4, 15, w, { r: 2 }); p.ell(38, -2, 3.4, 3.4, to); }); if (P.s === "attack" && P.f > 1) for (let i = 0; i < 6; i++) p.ell(a[0] + 4 + i * 6, -2 - hash(i, P.f) * 10, 3, 2.4, i & 1 ? l : to); dizzy(p, P, 4, -84, 15);
  },
});
def("KOM", {
  name: "Kombucha Warlock", w: 124, h: 104, elite: 1, gait: "glide", lean: 0.04, die: "poof",
  draw(p, P) {
    const rb = "#4a2c6b/c", am = "#e89a2a", w = sin(P.a) * 1.8, gl = P.ch; body(p, P); for (let i = 0; i < 6; i++) { const t = (P.t + i / 6) % 1; p.arc(-16 + hash(i, 1) * 34 + sin(P.a + i) * 2, -6 - t * 46, 1.4 + t * 1.4, 0.9, 0, TAU, "#ffc86a", { a: 0.8 * (1 - t) }); }
    const r = p.poly([-11, -44, 11, -44, 15, -24, 20 + w * 0.6, -3, 9, -1 - w * 0.3, 2, -4, -7, -1 + w * 0.3, -18 + w * 0.6, -3, -14, -24], rb, { sm: 2, puff: 7 }); p.poly([-4, -44, 6, -44, 9, -4, 2, -5, -6, -3], "#6b8a2c/c", { on: r }); for (let i = 0; i < 4; i++) p.map(1.6, -34 + i * 8, [".#.", "#.#", ".#."], { "#": "#ffd06a" }); p.line(-12, -26, -15, -5, "#2c1a44", { on: r }); p.line(13, -26, 16, -5, "#2c1a44", { on: r });
    // glass jar head with the living SCOBY inside
    const j = p.poly([-12, -50, -13, -60, -10, -70, 13, -70, 16, -60, 15, -50, 9, -46, -6, -46], "#d8eef0/g", { sm: 1, puff: 4 }); p.poly([-12, -52, -12.4, -61 + w * 0.3, 2, -62 - w * 0.4, 15, -61 + w * 0.3, 14.4, -52, 9, -47, -6, -47], am + "/g", { on: j, sh: 1 }); p.ell(1.6, -62, 12, 3.4, "#f6dcae/m", { on: j }); for (let i = 0; i < 5; i++) p.curve(-6 + i * 3.6, -60, -7 + i * 3.6 + w, -56, -6 + i * 3.6 - w, -52, 0.6, 0.5, "#b8641a", { on: j }); eyes(p, 5, -55, 9.4, 5, P.mood === "n" ? "a" : P.mood, { h: 5, c: "#7a2c9a", w: "#fffbe0" }); mouth(p, 5.4, -49.4, 8, moodMouth(P, "k"), { sharp: 1, h: 4 }); p.line(-9.6, -67, -10.4, -56, "#ffffff"); p.px(-8, -66, "#ffffff"); p.glow(2, -56, 17, "#ffb03a", 0.35 + gl * 0.4);
    // cloth-topped witch hat
    p.poly([-20, -69, -9, -73, 12, -73, 23, -69, 14, -66.6, -11, -66.6], rb, { sm: 1, puff: 2 }); p.poly([-10, -72, -4, -82, -1, -92 + P.br, -9, -96 + P.br, 4, -94, 10, -82, 14, -72], rb, { sm: 2, puff: 5 }); p.box(2, -73.4, 23, 3, "#d9a441/x", { r: 1 }); p.poly([-1, -76, 2, -79.6, 5, -76, 2, -72.6], "#8fe06a/g", { bv: 1.4 }); p.ell(-10, -96 + P.br, 2, 2, "#d9a441/x");
    const a2 = arm(p, -11, -39, 2.7 - P.arm * 0.9, 15, rb, { r: 3.4, hand: "#c8e07a/m", hr: 2.8, t: -0.6 }); p.ell(a2[0], a2[1] - 6, 2.4 + gl * 2.4, 2.4 + gl * 2.4, "#a8e04a/g"); p.glow(a2[0], a2[1] - 6, 10, "#b8ff5a", 0.4 + gl * 0.4); const a = arm(p, 12, -39, swing(P, 0.5, -1.7, -0.2), 16, rb, { r: 3.6, hand: "#c8e07a/m", hr: 3 }); p.push().tr(a[0] + 1, a[1]).rot(P.lean * 0.6 + (P.s === "attack" ? 0.3 : 0)); p.limb(0, 16, 0, -20, 1.3, 1.3, "#7a4a22/w"); p.curve(0, -20, -5, -26, 0, -29, 1.6, 1.2, "#7a4a22/w"); p.curve(0, -20, 6, -25, 3, -30, 1.6, 1.2, "#7a4a22/w"); p.ell(1, -25, 3.6 + gl, 3.6 + gl, am + "/g"); p.glow(1, -25, 12 + gl * 8, "#ffb03a", 0.5 + gl * 0.5); p.pop(); dizzy(p, P, 3, -101, 13);
  },
});
