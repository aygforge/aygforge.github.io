/* COF – Latte Art Dragon: poured milk scales, espresso hide, a furnace of steam underneath. */
import { boss, bbody, reach, cracks, flames, legs, arm, held, ribbon, puffs, drip, eye, eyes, mouth, sin, cos, abs, lerp, min, max, TAU, clamp, hash, round } from "./rig.js";

boss("LD", {
  name: "Latte Art Dragon", w: 262, h: 200, die: "melt",
  draw(p, P) {
    const ph = P.ph, HD = ["#8a5230/l", "#74402a/l", "#43221c/l"][ph], HD2 = ["#6b3c24/l", "#572c20/l", "#2f1614/l"][ph], FO = ["#fff2dc/c", "#f6e0c0/c", "#d8a878/c"][ph], MB = ["#c98a56/l", "#b8683a/l", "#8a2f1c/l"][ph], HN = ["#f0dcc0/l", "#e8c49a/l", "#c8743a/l"][ph], HOT = ph === 2 ? "#ffb43a" : "#ff8a2a";
    const w = sin(P.a), wl = clamp((P.aL + P.aR) * -0.5, -0.5, 1) + 0.1 * w * (1 + ph), chest = 1 + (P.type === "cone" && P.s === "warn" ? 0.2 * P.ch : 0) + 0.02 * P.br;
    // tail
    p.push().tr(P.lx * 0.4, P.bob * 0.4); const sw = P.type === "sweep" ? w * 9 : w * (3 + ph * 2); p.tube([10, -14, -14, -9, -38, -8, -60, -13 + sw * 0.3, -74, -28 + sw * 0.7, -70, -46 + sw], 10, 2.6, HD, { band: 0 }); const tl = p.n; for (let i = 0; i < 6; i++) p.poly([-22 - i * 9, -15 - i * i * 0.5, -26 - i * 9, -23 - i * i * 0.7, -29 - i * 9, -14 - i * i * 0.5], HN, { bv: 1.2 }); p.poly([-76, -42 + sw, -80, -54 + sw, -72, -64 + sw, -70, -54 + sw, -62, -58 + sw, -65, -44 + sw], FO, { sm: 3, puff: 4 }); if (ph === 2) { flames(p, P, -76, -52 + sw, -66, -52 + sw, 3, 14); p.glow(-70, -56 + sw, 18, "#ff8a2a", 0.5); } p.pop();
    bbody(p, P);
    // wings with poured rosetta
    const wing = (s) => {
      const t = s < 0 ? -0.8 : -0.1, L = wl * 22, x0 = s * 15, y0 = -62, x1 = s * 42, y1 = -92 - L, tips = [[s * 94, -84 - L * 1.5], [s * 98, -58 - L], [s * 82, -36 - L * 0.5], [s * 56, -30 - L * 0.2]]; const mid = (a, b, k) => [lerp(a[0], b[0], 0.5) * k + (1 - k) * x0, lerp(a[1], b[1], 0.5) * k + (1 - k) * y0];
      const m1 = mid(tips[0], tips[1], 0.86), m2 = mid(tips[1], tips[2], 0.84), m3 = mid(tips[2], tips[3], 0.86); p.poly([x0, y0, x1, y1, ...tips[0], ...m1, ...tips[1], ...m2, ...tips[2], ...m3, ...tips[3], s * 20, -38], MB, { bv: 3, t }); const mb = p.n;
      const c = [lerp(x1, s * 84, 0.36), y1 * 0.42 + -56 * 0.58 - L * 0.4]; for (let i = 0; i < 5; i++) p.arc(c[0], c[1] + 6 - i * 2.4, 4.4 + i * 4.2, 1.3 + (4 - i) * 0.2, -2.7, -0.44, FO, { on: mb, sh: 0, t: 4 + t }); p.limb(c[0], c[1] + 12, c[0], c[1] - 18, 0.9, 0.5, FO, { on: mb, sh: 0, t: 4 + t });
      for (const q of tips) p.curve(x1, y1, lerp(x1, q[0], 0.6), lerp(y1, q[1], 0.4) - 3, q[0], q[1], 2.2, 0.9, HD2, { t: t + 0.2 }); p.limb(x0, y0, x1, y1, 5, 3.2, HD, { t }); p.ell(x1, y1, 3.6, 3.6, HD, { t }); p.poly([x1 - 1.6, y1 - 2, x1 + s * 2, y1 - 12, x1 + s * 4, y1 - 1], HN, { bv: 1.2, t });
      if (ph > 0) cracks(p, mb, [[s * 34, -76 - L, s * 44, -66 - L, s * 40, -56 - L], [s * 62, -80 - L, s * 70, -68 - L]], HOT); if (ph === 2) for (const q of tips) { flames(p, P, q[0] - 3, q[1] + 2, q[0] + 3, q[1] + 2, 2, 9); } };
    wing(-1); wing(1);
    // haunches
    for (const s of [-1, 1]) { const l = (s < 0 ? P.lL : P.lR) * 5, q = (s < 0 ? P.L : P.R) * 5; p.ell(s * 23 + q * 0.4, -16 - l * 0.4, 13, 14, HD, { t: s < 0 ? -0.6 : 0 }); p.ell(s * 27 + q, -4.4 - l, 12, 5.4, HD, { n: 2.4, t: s < 0 ? -0.6 : 0 }); for (let i = -1; i <= 1; i++) p.poly([s * 27 + q + i * 6 - 2, -3.4 - l, s * 27 + q + i * 6 + 2, -3.4 - l, s * 27 + q + i * 6 + s, 1 - l], HN, { bv: 1 }); }
    const b = p.poly([-22, -14, -27, -34, -21, -56, -9, -68, 9, -68, 21, -56, 27, -34, 22, -14, 8, -6, -8, -6].map((v, i) => (i & 1 ? v : v * chest)), HD, { sm: 3, puff: 15 });
    // layered milk-foam scales on the chest
    for (let r = 0; r < 6; r++) { const y = -16 - r * 8.6, n = [2, 3, 3, 3, 3, 2][r], wd = 7.2 * chest; for (let i = 0; i < n; i++) p.ell((i - (n - 1) / 2) * wd * 1.5 + 1, y, wd, 6.4, FO, { t: 0.2 - r * 0.05 }); }
    if (ph > 0) { const c0 = p.n; for (let r = 0; r < 4; r++) p.line(-5 + hash(r, 1) * 8, -58 + r * 12, -1 + hash(r, 2) * 8, -48 + r * 11, HOT); p.glow(1, -44, 26 + P.ch * 14, HOT, 0.3 + 0.25 * ph + P.ch * 0.3); } cracks(p, b, ph === 2 ? [[-22, -50, -17, -40, -20, -28, -15, -18], [22, -48, 17, -36, 21, -24], [-14, -62, -17, -54], [16, -60, 14, -52]] : ph === 1 ? [[-22, -44, -18, -34, -20, -26], [22, -40, 18, -30]] : [], HOT);
    if (P.type === "cone" && P.s === "warn") p.glow(1, -48, 20 + P.ch * 18, "#ffb060", 0.25 + P.ch * 0.6);
    // forelimbs
    for (const s of [-1, 1]) { const v = s < 0 ? P.aL : P.aR, an = reach(v, s < 0 ? 2.1 : 1.05, s < 0 ? 3.9 : -0.75, s < 0 ? 1.7 : 1.4), h = arm(p, s * 20, -56, an, 26, HD, { r: 5.6, bend: s * 0.55 * -1, hand: HD, hr: 6, t: s < 0 ? -0.6 : 0.1 }); for (let i = -1; i <= 1; i++) p.poly([h[0] + i * 4 - 1.6, h[1] + 3, h[0] + i * 4 + 1.8, h[1] + 3, h[0] + i * 4.6 + s, h[1] + 10], HN, { bv: 1 }); }
    // neck, mane, head
    const hx = 11 + P.look * 4 + (P.type === "sweep" && P.act ? w * 11 : 0), hy = -95 + (P.look < 0 ? P.look * -5 : P.look * 12) + (P.type === "cone" && P.s === "warn" ? 5 * P.ch : 0) + P.br * 0.8, op = P.open * 9;
    p.tube([-1, -58, -5, -70, 0, -82, hx - 3, hy + 2], 12, 9, HD); const nk = p.n; for (let i = 0; i < 5; i++) p.ell(lerp(4, hx + 1, i / 5), lerp(-64, hy + 8, i / 5), 6.4, 4.4, FO, { t: 0.1 }); for (let i = 0; i < 6; i++) { const q = i / 5, x = lerp(-13, hx - 13, q), y = lerp(-62, hy - 10, q); p.ell(x - 2 + sin(P.a + i) * 0.8, y, 6.4 - q * 1.4, 5.4, FO); }
    p.push().tr(hx, hy).rot(P.look * 0.16 + (P.act && P.type === "rain" ? -0.5 : 0));
    for (const s of [-1, 1]) { const t = s < 0 ? -0.5 : 0; p.tube([s * 8 - 2, -8, s * 14 - 3, -20, s * 20 - 4, -27, s * 17 - 4, -39 - ph * 3], 4.4, 0.8, HN, { band: 6, t }); if (ph === 2) p.glow(s * 17 - 4, -40, 9, "#ff8a2a", 0.5); p.poly([s * 12 - 1, -4, s * 25, -11 - P.br, s * 22, -1, s * 13, 3], HD2, { bv: 2, t }); }
    // lower jaw first, then maw glow, then skull and muzzle
    p.poly([-5, 7, 3, 9 + op * 0.7, 16, 10 + op, 24, 7 + op, 21, 13 + op, 11, 16 + op, 0, 13 + op * 0.5], HD2, { sm: 2, puff: 4 }); if (op > 1.4) { p.poly([-1, 6, 24, 4, 22, 9 + op, 8, 10 + op * 0.9], "#5a1420/m", { nl: 1 }); p.ell(11, 7 + op * 0.6, 8, op * 0.4, P.type === "cone" || ph === 2 ? "#ffb43a/e" : "#e0605a/g"); for (let i = 0; i < 4; i++) p.poly([3 + i * 5, 11 + op * (0.6 + i * 0.08), 6.4 + i * 5, 11 + op * (0.6 + i * 0.08), 5 + i * 5, 6 + op * (0.6 + i * 0.08)], "#fff6e4/l", { nl: 1 }); if (P.type === "cone" || P.type === "sweep" || ph === 2) p.glow(14, 8 + op * 0.5, 16 + P.ch * 8, "#ffb060", 0.7); }
    const sk = p.ell(0, -1, 15, 13, HD, { n: 2.3 }); p.poly([-4, -2, 6, -7, 18, -5, 28, 0, 29, 6, 20, 9, 6, 9, -6, 8], HD, { sm: 2, puff: 7 }); const mz = p.n; p.poly([2, 6, 28, 4, 27, 8, 14, 10, 0, 10], FO, { on: [mz, sk] }); p.ell(23, -0.4, 2, 1.3, "#2a1210", { on: mz, sh: 0 }); p.ell(16, -2, 1.6, 1.1, "#2a1210", { on: mz, sh: 0 }); if (P.k || ph > 0 || P.ch > 0.3) puffs(p, P, 26, -3, 2 + ph, { r: 2 + ph, h: 14, dx: 8 }); for (let i = 0; i < 5; i++) p.poly([4 + i * 5, 7.4, 7.6 + i * 5, 7.4, 6 + i * 5, 12.4], "#fff6e4/l", { nl: 1 });
    // heart-shaped latte mark on the brow
    p.ell(-3, -8, 3.4, 3, FO, { on: sk }); p.ell(3, -8, 3.4, 3, FO, { on: sk }); p.poly([-6, -7, 6, -7, 0, -1], FO, { on: sk }); p.poly([-9, -12, -4, -19, 0, -14, 4, -21, 8, -13], FO, { sm: 2, puff: 3 });
    const m = P.mood; p.poly([-11, -6, -1, -3, -1, -6, -10, -10], HD2, { bv: 1 }); p.poly([17, -9, 7, -4, 7, -7, 15, -12], HD2, { bv: 1 }); eye(p, -4, -1, 6, m === "n" ? "n" : m, 1, { h: 5, c: ph === 2 ? "#e0301c" : "#d98a1c", w: ph === 2 ? "#ffd84a" : "#fff3b8" }); eye(p, 9, -2, 6, m, -1, { h: 5, c: ph === 2 ? "#e0301c" : "#d98a1c", w: ph === 2 ? "#ffd84a" : "#fff3b8" }); if (ph) { p.glow(-4, -1, 8, HOT, 0.3 * ph); p.glow(9, -2, 8, HOT, 0.3 * ph); } p.pop();
    if (ph > 0) for (const x of [-20, 18]) puffs(p, P, x, -66, 3, { r: 3 + ph, h: 22, ph: x * 0.03, c: ph === 2 ? "#ffd0a0" : "#f4f0ff" }); if (P.d > 0.1) cracks(p, b, [[-10, -60, -4, -44, -12, -30, -6, -16], [12, -58, 6, -40, 14, -22]], "#fff0c0", "#ffffff");
  },
});
