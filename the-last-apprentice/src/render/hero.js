// The apprentice. One rig, inverse-kinematic limbs, layered equipment. Faces right, feet at (HX, HY).
import { Pix, ik, ease, easeOut, lerp, clamp01, hex } from './pix.js';
import { gait, hipBob, strideOf, boot, hand, face, shade, shadeHex } from './body.js';
import { drawBlade, drawBow, drawStaff, drawShield, drawFocus, bladeTip, staffTip } from './arms.js';
export const HERO_W = 112, HERO_H = 92, HX = 46, HY = 82;
const SKIN = '#e8b48c', HAIR = '#7a4527', SCARF = '#c8453f';
// body palettes per tier: main, trim, under
export const BODY = [null, ['#b08a5e', '#7a5636', '#e0cfa8'], ['#4d4650', '#d8632f', '#8c6d62'], ['#5f7a48', '#8f9c56', '#8a7350'], ['#6b7f9c', '#eef2f8', '#55647e'], ['#5b6a95', '#c98f3c', '#39435f'], ['#57497e', '#d3a951', '#cfc4a8'], ['#a9c3e2', '#e9b6da', '#7f8dbd'], ['#332b52', '#e0ad47', '#7a2435']];
export const LEGS = [null, ['#6f5a44', null], ['#3d3840', '#a34a2c'], ['#5b5f3a', '#7b8446'], ['#58708c', '#dfe8f2'], ['#485274', '#b9803a'], ['#40365f', '#a58d58'], ['#8fa3cf', '#e2f2fa'], ['#2a2444', '#c99a3e']];
export const BOOTS = [null, ['#6a4632', '#8d6446'], ['#2f2a2f', '#c9562d'], ['#4a5a4a', '#8aa07a'], ['#8d7a6a', '#f0f3f8'], ['#7a5530', '#9fd8ff'], ['#33294d', '#c8a75a'], ['#b7cfe8', '#f0c8e4'], ['#1f1a36', '#e0ad47']];

// Poses are authored for a 16 px hip; the body is drawn slightly taller, so hips and hands scale together.
const HIP = 1.12, REACH = 1.09, STEP = 8.4;
export const HERO_STRIDE = strideOf(STEP); // ground pixels per walk cycle, the stage drives the phase with it
function pose(o) {
  const P = Object.assign({ hx: 0, hy: 16, lean: 0, tilt: 0, fN: [-3.6, 0], fF: [4, 0], aN: 0, aF: 0, hN: [6, 20], hF: [9, 21], wa: 0.9, eye: 'open', sw: 0, pull: 0, arrow: null, smear: null, glow: 0, wave: 0, tw: 0 }, o);
  P.hy *= HIP; P.hN = [P.hN[0], P.hN[1] * REACH]; P.hF = [P.hF[0], P.hF[1] * REACH]; return P;
}
const W2 = Math.PI * 2;
export const HERO_ANIMS = { idle: 6, walk: 12, attack: 10, skill: 10, cast: 8, hit: 4, defeat: 8, victory: 6 };

export function heroPose(anim, t, style) {
  const s = Math.sin(t * W2), c = Math.cos(t * W2);
  const bow = style === 'bow', staff = style === 'staff';
  const rest = bow ? { hF: [11, 24], hN: [-3, 19], wa: 0.10 } : staff ? { hN: [12, 22], hF: [6, 20], wa: 0.05 } : { hN: [7, 18], hF: [7, 22], wa: 1.05 };
  switch (anim) {
    case 'idle': { const b = (1 - c) * 0.5; return pose({ ...rest, hy: 16 - b * 1, hN: [rest.hN[0], rest.hN[1] - b * (staff ? 0 : 1)], hF: [rest.hF[0], rest.hF[1] - b], tilt: s * 0.03, sw: s * 0.5, eye: t > 0.82 ? 'blink' : 'open', wa: rest.wa + (staff ? 0 : s * 0.04) }); }
    case 'walk': {
      const n = gait(t, STEP, 5.2), f = gait(t + 0.5, STEP, 5.2), b = hipBob(t, 1.5), k = Math.abs(c);
      const P = pose({ hy: 16.1 + b, lean: 0.09, fN: [n.x - 0.8, n.y], fF: [f.x + 0.8, f.y], aN: n.a, aF: f.a, tw: c * 0.9, tilt: -0.03 + 0.02 * Math.cos(t * W2 * 2), sw: 1.1 + 0.3 * Math.sin(t * W2 * 2), wave: t * W2 * 2,
        hN: staff ? [11 - c * 1.6, 21.6 + b] : bow ? [-1.5 - c * 6.5, 16.4 + b + k * 1.6] : [2.5 - c * 5.5, 15.6 + b + k * 1.6], hF: bow ? [6.5 + c * 3, 18.5 + b] : staff ? [3 + c * 5.5, 17 + b + k * 1.4] : [6 + c * 2.4, 19.6 + b], wa: staff ? 0.10 - c * 0.07 : bow ? 0.42 - c * 0.08 : 1.72 - c * 0.16 });
      return P;
    }
    case 'attack': case 'skill': {
      const big = anim === 'skill' ? 1 : 0;
      if (bow) { const d = clamp01((t - 0.08) / 0.42), rel = t >= 0.6, r = clamp01((t - 0.6) / 0.4); const pull = rel ? 0 : ease(d) * (10 + big * 1); return pose({ lean: rel ? -0.03 + 0.03 * r : -0.09 * ease(d), hy: 15.5, fN: [-7, 0], fF: [7, 0], hF: [15, 27], hN: rel ? [lerp(-3, -3, r), lerp(30, 21, ease(r))] : [8 - pull * 1.05, 27.5], wa: 0, pull, arrow: rel || t < 0.08 ? null : 'steel', sw: rel ? 1.4 - r : 0.2, eye: d > 0.5 && !rel ? 'aim' : 'open', tilt: -0.03, rel: rel ? 1 - r : 0 }); }
      if (staff) { const u = ease(t / 0.45), th = ease((t - 0.48) / 0.14), r = ease((t - 0.7) / 0.3); return pose({ lean: lerp(lerp(0, -0.16, u), lerp(0.24, 0, r), th), hy: 15.6, fN: [-5 - 2 * u, 0], fF: [5 + 4 * th * (1 - r), 0], hN: [lerp(lerp(12, 3, u), lerp(17, 12, r), th), lerp(lerp(22, 29 + big * 3, u), lerp(24, 22, r), th)], hF: [lerp(6, 12, u) * (1 - r * 0.4), lerp(20, 26, u)], wa: lerp(lerp(0.05, -0.42, u), lerp(1.0, 0.05, r), th), glow: t < 0.6 ? u * (1 + big * 0.5) : (1 - r) * 0.8, sw: 0.4 + th * 1.2 * (1 - r) }); }
      const up = ease(t / 0.44), st = clamp01((t - 0.5) / 0.14), r = ease((t - 0.72) / 0.28), S = easeOut(st);
      const a0 = 1.05, a1 = -0.95 - big * 0.25, a2 = 2.25 + big * 0.2;
      return pose({ lean: lerp(lerp(0, -0.20, up), lerp(0.30, 0, r), S), hy: lerp(lerp(16, 16.4, up), lerp(13.8, 16, r), S), fN: [lerp(-4, -7, up), 0], fF: [lerp(4, lerp(11, 4, r), S), 0], hN: [lerp(lerp(7, -5, up), lerp(16, 7, r), S), lerp(lerp(18, 33, up), lerp(17, 18, r), S)], hF: [lerp(8, 4, S), 22], wa: lerp(lerp(a0, a1, up), lerp(a2, a0, r), S), smear: st > 0 && t < 0.80 ? { a: a1, b: lerp(a1, a2, S), k: 1 - clamp01((t - 0.62) / 0.18), big } : null, sw: S * 1.6 * (1 - r), eye: st > 0 && r < 0.5 ? 'yell' : 'open' });
    }
    case 'cast': { const u = ease(t / 0.5), r = ease((t - 0.72) / 0.28), k = u * (1 - r); return pose({ ...rest, lean: -0.06 * k, hy: 16 + k, hN: staff ? [lerp(12, 13, k), lerp(22, 29, k)] : bow ? [lerp(-3, 8, k), lerp(19, 33, k)] : [lerp(7, 3, k), lerp(18, 15, k)], hF: bow ? [11, 24] : [lerp(7, 10, k), lerp(21, 34, k)], wa: staff ? 0.05 : bow ? 0.1 : 1.05 + k * 0.5, glow: k, eye: k > 0.4 ? 'blink' : 'open', sw: k * 1.1, cast: k }); }
    case 'hit': { const k = Math.sin(clamp01(t) * Math.PI); return pose({ ...rest, hx: -2 * k, lean: -0.30 * k, tilt: -0.18 * k, hy: 16 - 1.4 * k, hN: [rest.hN[0] - 3 * k, rest.hN[1] + 2 * k], hF: [rest.hF[0] - 2 * k, rest.hF[1] + 3 * k], fF: [4 + 2 * k, 1.5 * k], wa: rest.wa - 0.3 * k, eye: 'pain', sw: -1.2 * k }); }
    case 'defeat': { const a = ease(t / 0.35), b = ease((t - 0.35) / 0.4), z = clamp01((t - 0.75) / 0.25); return pose({ hy: lerp(lerp(16, 8.5, a), 5, b), lean: lerp(lerp(0, 0.35, a), 1.25, b), tilt: lerp(0, 0.35, a) + b * 0.15, fN: [lerp(-4, -10, a) - 5 * b, 0], fF: [lerp(4, 2, a) - 9 * b, 0], hN: [lerp(lerp(7, 11, a), 19, b), lerp(lerp(18, 7, a), 2.5, b)], hF: [lerp(lerp(8, 7, a), 14, b), lerp(lerp(21, 8, a), 2, b)], wa: lerp(lerp(rest.wa, 1.2, a), 1.57, b), eye: a > 0.6 ? 'shut' : 'pain', sw: -0.4 * z, drop: b }); }
    case 'victory': { const u = ease(t / 0.4), b = Math.sin(t * Math.PI * 3) * (t > 0.4 ? 1 : 0); return pose({ ...rest, hy: 16 + u * 1 + Math.abs(b) * 1.2, hN: bow ? [-3, 19] : [lerp(rest.hN[0], 11, u), lerp(rest.hN[1], 33, u)], hF: bow ? [lerp(11, 13, u), lerp(24, 33, u)] : [2, 17], wa: bow ? 0.3 * u : lerp(rest.wa, 0.16, u), lean: -0.05 * u, eye: u > 0.5 ? 'happy' : 'open', sw: 0.7 + b * 0.4 }); }
  }
  return pose(rest);
}

// look: {style, main, off:{type,T}, head, body, legs, boots, charm, ring} with tier numbers (0 = bare)
export function drawHero(look, anim, t) {
  const g = new Pix(HERO_W, HERO_H), P = heroPose(anim, t, look.style), an = {};
  g.push(HX + P.hx, HY, 0);
  const st = look.style, up = (p) => [p[0], -p[1]];
  const hip = [0, -P.hy], ca = Math.cos(P.lean), sa = Math.sin(P.lean), loc = (x, y) => [hip[0] + x * ca - y * sa, hip[1] + x * sa + y * ca];
  const neck = loc(0.4, -15), shN = loc(-3.6 - P.tw, -12.4), shF = loc(4 + P.tw, -12.4), head = loc(1, -22.4);
  const T = look.body || 1, B = BODY[T], L = LEGS[look.legs || 1], F = BOOTS[look.boots || 1], LT = look.legs || 1, FT = look.boots || 1;
  const hN = up(P.hN), hF = up(P.hF), sw = P.sw;
  const leg = (hx, foot, a, near) => {
    const h = loc(hx, 0.5), k = ik(h[0], h[1], foot[0], -foot[1] - 3, 7.9, 7.9, -1), b = near ? 0 : -1, an = a, c = L[0];
    g.cap(h[0], h[1], 3.4, k.jx, k.jy, 2.7, c, { b }); g.cap(k.jx, k.jy, 2.7, k.x, k.y - 1, 2.1, c, { b });
    if (near) { const mx = lerp(h[0], k.jx, 0.45), my = lerp(h[1], k.jy, 0.45); g.line(mx - 1, my, mx + 1, my + 1, shade(c, -0.3)); }
    const sx = k.x - k.jx, sy = k.y - k.jy; // shin direction for plates and wraps
    if (LT === 2 || LT === 5 || LT === 8) { g.cap(k.jx + 0.8 + sx * 0.18, k.jy + sy * 0.18, 1.9, k.jx + 0.8 + sx * 0.62, k.jy + sy * 0.62, 1.7, L[1], { b }); }
    if (LT === 3 || LT === 6) for (const q of [0.25, 0.5]) g.line(k.jx + sx * q - 2, k.jy + sy * q, k.jx + sx * q + 2, k.jy + sy * q - 1, shade(L[1], near ? 0 : -0.3));
    if (LT !== 1 && LT !== 3) { g.ell(k.jx + 0.8, k.jy, 2.2, 2.3, L[1], { b }); if (near) g.px(k.jx + 0.6, k.jy - 1, shade(L[1], 0.5)); }
    else if (LT === 1 && near) g.rect(k.jx - 0.4, k.jy - 1.4, 2.6, 2.8, shadeHex(c, -0.22), { bev: 0 });
    boot(g, k.x, k.y, an, 1, F[0], { b, shaft: FT === 7 ? 4.2 : 3.4, cuff: F[1], strap: FT % 2 ? shadeHex(F[0], -0.4) : F[1] });
    if (FT === 5) g.poly([[k.x - 2, k.y - 2], [k.x - 6, k.y - 5], [k.x - 2.4, k.y - 4.4]], F[1], { bev: 0.6, b }); if (FT === 7 && near) g.px(k.x + 1, k.y - 3, '#ffffff');
  };
  const arm = (s, h, near) => {
    const k = ik(s[0], s[1], h[0], h[1], 7.4, 7.6, 1), b = near ? 0 : -1, slim = T === 5 || T === 6 || T === 7 ? B[2] : null, fx = k.x - k.jx, fy = k.y - k.jy;
    g.cap(k.jx, k.jy, 2.3, k.x, k.y, 1.8, slim || (T === 1 ? B[2] : B[0]), { b }); g.cap(s[0], s[1], 3, k.jx, k.jy, 2.5, B[0], { b });
    if (near) g.line(k.jx - 1, k.jy - 2, k.jx + 1, k.jy - 1, shade(B[0], -0.32)); // elbow fold
    g.cap(k.jx + fx * 0.45, k.jy + fy * 0.45, 2.3, k.jx + fx * 0.78, k.jy + fy * 0.78, 2.1, T === 1 ? '#7a5636' : B[1], { b }); if (near) g.px(k.jx + fx * 0.55, k.jy + fy * 0.55 - 1, shade(B[1], 0.5));
    pauldron(g, T, B, s[0], s[1], b); return [k.x, k.y];
  };
  const offhand = (x, y, ang) => { if (!look.off) return; g.push(x, y, ang || 0); (look.off.type === 'shield' ? drawShield : drawFocus)(g, look.off.T); g.pop(); };
  const skin = T === 2 || T === 4 || T === 5 || T === 8 ? shadeHex(B[1], -0.2) : SKIN; // the heavier sets come with gloves
  // -- back layers: scarf tail, slung offhand for archers
  if (st === 'bow' && look.off) { const q = loc(-5, -6); offhand(q[0], q[1], -0.35 + P.lean); }
  scarfTail(g, loc(-3.4, -14.6), sw, P.wave);
  // -- far arm with bow or offhand
  leg(1.9, P.fF, P.aF, false);
  if (st === 'bow') { const h = arm(shF, hF, false); g.push(h[0], h[1], P.wa + P.lean * 0.3); drawBow(g, look.main || 1, { pull: P.pull, arrow: P.arrow && (look.arrow || P.arrow) }); an.tip = [g.X(18 - P.pull, 0), g.Y(18 - P.pull, 0)]; g.pop(); hand(g, h[0], h[1], 2.1, skin); an.handF = [g.X(h[0], h[1]), g.Y(h[0], h[1])]; }
  else { const h = arm(shF, hF, false); an.handF = [g.X(h[0], h[1]), g.Y(h[0], h[1])]; if (look.off && look.off.type === 'shield') { hand(g, h[0], h[1], 2.1, skin, { b: -1 }); offhand(h[0] + 1.5, h[1], P.lean * 0.6); } else { offhand(h[0] + 1, h[1] - 5 - (P.cast || 0) * 3, 0); hand(g, h[0], h[1], 2.1, skin, { b: look.off || P.cast ? 0 : -1 }); } }
  leg(-1.6, P.fN, P.aN, true);
  // -- neck, torso by body armour, scarf collar
  g.cap(neck[0], neck[1] - 1.6, 2.5, neck[0] - 0.2, neck[1] + 1.4, 2.7, SKIN, { b: -1.4 });
  g.push(hip[0], hip[1], P.lean, 1, 1.09); torso(g, T, B, sw, (P.fN[0] - P.fF[0]) * 0.12); if (look.charm) charm(g, look.charm); g.pop();
  g.push(neck[0], neck[1], P.lean); g.ell(-0.4, 0.4, 5.6, 2.7, SCARF, { b: -0.4 }); g.ell(1, 1.4, 4.8, 2.3, SCARF, { b: 0.3 }); g.line(-2, 1.4, 1, 2.6, shade(SCARF, -0.35)); g.line(2, 0.6, 5, 0.4, shade(SCARF, -0.3)); g.pop();
  // -- head
  g.push(head[0], head[1], P.lean * 0.55 + P.tilt); drawHead(g, look.head || 0, P); an.head = [g.X(0, 0), g.Y(0, 0)]; g.pop();
  // -- near arm with blade or staff
  if (st === 'bow') { const h = arm(shN, hN, true); hand(g, h[0], h[1], 2.1, skin); an.handN = [g.X(h[0], h[1]), g.Y(h[0], h[1])]; if (look.ring) g.px(h[0], h[1], RING[look.ring]); }
  else {
    const k = ik(shN[0], shN[1], hN[0], hN[1], 7.4, 7.6, 1), len = (st === 'staff' ? staffTip : bladeTip)[(look.main || 1) - 1];
    if (P.smear && st === 'blade') smear(g, k.x, k.y, P.smear, len, look.fx);
    if (P.drop) { g.push(k.x + 5 * P.drop, -2, P.wa); } else g.push(k.x, k.y, P.wa + P.lean * 0.4);
    (st === 'staff' ? drawStaff : drawBlade)(g, look.main || 1); an.tip = [g.X(0, -len), g.Y(0, -len)];
    if (P.glow > 0.05 && st === 'staff') g.light(1, -len, 6 + 9 * P.glow, look.fx || '#a9c8ff', P.glow); g.pop();
    const h = arm(shN, hN, true); hand(g, h[0], h[1], 2.2, skin); an.handN = [g.X(h[0], h[1]), g.Y(h[0], h[1])]; if (look.ring) g.px(h[0] + 1, h[1], RING[look.ring]);
  }
  if (P.cast > 0.05 && st !== 'staff') { const h = an.handF; g.lights.push([h[0], h[1] - 3, 6 + 8 * P.cast, look.fx || '#ffe2a0', P.cast]); }
  g.pop(); if (anim === 'defeat') g.erase((x, y) => y > HY + 1); g.finish({ rim: look.rim || null }); g.anchor = an; return g;
}
export const RING = [null, '#d08a50', '#ff9a45', '#8ddf59', '#bdeaff', '#8fdcff', '#d8d0f0', '#f4c7e4', '#ffd166'];
function charm(g, T) { const c = [null, '#c9b38a', '#ff9a45', '#8ddf59', '#eadfca', '#8fe4ff', '#ffd77a', '#d8e6ff', '#d23f50'][T]; g.px(2, -10, '#5b4630').px(3, -9, '#5b4630'); g.ell(3.6, -7, 1.6, 1.8, c); g.px(3, -8, '#ffffff'); }
// two cloth tails that stream behind: a wide upper one and a thinner one below
function scarfTail(g, n, sw, w) {
  const tail = (dy, len, r, ph, b) => { const p = [n]; for (let i = 1; i <= 4; i++) { const k = i / 4; p.push([n[0] - k * len - sw * k * 2.4, n[1] + dy * k + k * k * (9 - sw * 6.4) + Math.sin(w - k * 4 + ph) * k * 1.9]); } g.tube(p, r, r * 0.8, SCARF, { b }); const e = p[4], q = p[3], a = Math.atan2(e[1] - q[1], e[0] - q[0]); g.push(e[0], e[1], a); g.poly([[-1, -r], [3.4, -r - 0.4], [1.8, 0], [3.4, r + 0.4], [-1, r]], SCARF, { bev: 0.6, b }); g.pop(); };
  tail(4.4, 9.5, 1.5, 1.2, -1.4); tail(0, 13, 2.2, 0, -0.4);
}
function pauldron(g, T, B, x, y, b) {
  if (T === 2) { g.ell(x - 0.2, y - 0.4, 3.5, 2.9, B[1], { b }); g.px(x, y - 1, shade(B[1], b ? 0 : 0.5)); }
  else if (T === 3) { g.poly([[x - 3.8, y + 1.6], [x - 2.4, y - 3.2], [x + 2.4, y - 3], [x + 3.6, y + 0.6], [x + 0.6, y + 3]], '#7d9a52', { bev: 1.4, b }); g.line(x - 1, y - 2, x + 0.6, y + 2, shade('#7d9a52', -0.35)); }
  else if (T === 4) g.ell(x, y - 0.6, 3.9, 3.1, B[1], { b, tex: (X, Y) => ((X * 3 + Y * 5) % 5 === 0 ? -1 : 0) });
  else if (T === 5) { g.ell(x, y - 0.4, 3.7, 3.2, B[1], { b }); g.line(x - 2, y + 1, x + 2.6, y + 1, shade(B[1], -0.4)); if (!b) g.px(x - 1, y - 2, '#fff0c0'); }
  else if (T === 6) { g.ell(x, y - 0.4, 3.4, 2.8, B[0], { b }); g.line(x - 2.6, y + 1, x + 2.6, y + 1, shade(B[1], b ? -0.3 : 0)); }
  else if (T === 7) { g.poly([[x - 3.6, y + 1.6], [x - 1.6, y - 5], [x + 0.6, y - 2.4], [x + 2.4, y - 4], [x + 3.4, y + 1.6]], '#dff3fb', { bev: 1, b }); }
  else if (T === 8) { g.ell(x, y - 0.4, 3.8, 3.3, B[0], { b }); g.ell(x, y - 1, 2.6, 1.9, B[1], { b }); if (!b) g.px(x, y - 1, '#c8374a'); }
}

// torso space: hip at 0,0, shoulders at -13. h = hem swing from the legs, f = cloth drag from speed
function torso(g, T, B, sw, h) {
  const f = sw * 0.8, dk = (c, k) => shade(c, -(k || 0.34)), fold = (pts, c) => g.path(pts, dk(c));
  switch (T) {
    case 1: // travelling coat over a linen shirt
      g.poly([[-6, -13], [6, -13], [6, -3], [7.4 + h, 5], [0.6 + h * 0.5, 4.4], [-1, 5.6], [-7.6 - f, 5], [-5.8, -3]], B[0], { bev: 2.6 });
      g.poly([[0, -13.4], [4.4, -13.4], [3.8, 3.6], [1, 3.6]], B[2], { bev: 1 }); for (const y of [-9, -6, -1, 2]) g.px(2, y, dk(B[2], 0.4));
      g.poly([[-3, -13.4], [0.4, -13.4], [1.4, -7]], B[1], { bev: 0.8 }); g.poly([[4, -13.4], [6, -13], [4.2, -8]], B[1], { bev: 0.6 });
      fold([[-4, -8], [-2, -5]], B[0]); fold([[-4, 0], [-5, 4]], B[0]); fold([[-2, 1], [-2, 4]], B[0]);
      g.rect(-6, -3.4, 12.2, 2.2, '#5a3b26', { bev: 0.8 }); g.rect(1.2, -3.6, 2.4, 2.6, '#e8c46a', { bev: 0.6 }); g.path([[-6, -11], [3, -4]], '#5a3b26'); break;
    case 2: // ember-forged brigandine
      g.poly([[-6.2, -13], [6.2, -13], [6.6, -7], [5.6, -2], [6, 2], [-6.2, 2], [-5.8, -3], [-6.8, -8]], B[0], { bev: 2.6 }); fold([[-6, -9], [5, -9]], B[0]); fold([[-6, -5.6], [5, -5.6]], B[0]);
      for (const y of [-11, -7.4, -4]) for (const x of [-4, -1, 4]) g.px(x, y, '#ffb24a'); g.poly([[1, -13], [3, -13], [2.6, -3], [1.4, -3]], B[1], { bev: 0.6 }); g.light(2, -8, 6, '#ff9a45', 0.35);
      g.poly([[-6.4, 1], [-7.6 - f, 6], [-3.4 + h * 0.4, 4.6], [0, 7], [3 + h * 0.6, 4.6], [6.6 + h, 6], [6, 1]], '#6d3a30', { bev: 1.2 }); g.path([[-7 - f, 5], [-3.4, 3.6], [0, 6], [3, 3.6], [6, 5]], '#d8632f'); g.rect(-6.2, -2.8, 12.6, 2.4, '#2c262c', { bev: 0.8 }); g.rect(0.6, -3, 3, 2.8, B[1], { bev: 0.7 }); break;
    case 3: // ranger tunic of leaves
      g.poly([[-6, -13], [6, -13], [6, -3], [8 + h, 5], [4, 4], [1.4, 6.6], [-2.4, 4.4], [-8 - f, 6.4], [-5.8, -3]], B[0], { bev: 3 });
      for (const [x, y] of [[-4, -10], [0, -11], [3, -8], [-2, -6], [-5, 1], [-1, 1], [4, 1], [2, 3]]) { g.px(x, y, '#93ad56').px(x + 1, y + 1, '#93ad56').px(x, y + 1, dk(B[0])); }
      g.path([[-5, -12], [4, -4]], '#6d5232', 2); g.px(-1, -9, '#c9e07a').px(0, -8, '#c9e07a'); g.rect(-6, -3.4, 12.2, 2.2, B[2], { bev: 0.8 }); g.ell(2.4, -2.4, 1.6, 1.5, '#c9e07a'); g.poly([[-7 - f, 4], [-4, 2], [-5, 6.6]], '#8fa85c', { bev: 0.8 }); g.poly([[5, 1.6], [8 + h, 5], [4.6, 5]], '#8fa85c', { bev: 0.8 }); break;
    case 4: // frost parka
      g.poly([[-6.2, -12], [6.2, -12], [6.2, -3], [7.2 + h, 4.4], [-7.2 - f, 4.4], [-6, -3]], B[0], { bev: 3 }); fold([[-6, -6], [5, -6]], B[0]); fold([[-3, 0], [-4, 3]], B[0]); fold([[4, -11], [4, 3]], B[0]);
      for (const y of [-8, -4.6, 1]) { g.line(3, y, 5, y, '#d9c08a'); } g.ell(0, -12, 7.4, 3.2, B[1], { tex: (x, y) => ((x * 3 + y * 5) % 5 === 0 ? -1 : 0) }); g.rect(-6, -3.2, 12.2, 2.2, '#5d4330', { bev: 0.8 }); g.rect(0.8, -3.4, 2.4, 2.6, '#cfd8e6', { bev: 0.6 });
      g.poly([[-7.2 - f, 3], [7.2 + h, 3], [7.6 + h, 6], [-7.8 - f, 6]], B[1], { bev: 1, tex: (x, y) => ((x * 3 + y * 5) % 5 === 0 ? -1 : 0) }); break;
    case 5: // storm engineer's cuirass
      g.poly([[-6.2, -13], [6.2, -13], [6.4, -4], [6, 3], [-6.4, 3], [-6.2, -4]], B[0], { bev: 2.6 }); g.poly([[-5.4, -12.6], [5.8, -12.6], [6, -7], [3.6, -4], [-3, -4], [-5.6, -7]], B[1], { bev: 2 }); g.line(-5, -7, 5, -7, dk(B[1])); g.px(-4, -11, '#fff0c0').px(4, -11, '#fff0c0').px(-4, -8, '#7a5530').px(4, -8, '#7a5530');
      g.ell(1.4, -9, 2.4, 2.4, '#2f3850'); g.ell(1.4, -9, 1.5, 1.5, '#9fe6ff', { lo: 2 }); g.light(1.4, -9, 6, '#8fdcff', 0.5); for (let i = -5; i < 6; i += 2) { g.px(i, 0, '#a3aed6').px(i + 1, 1, '#8994bd').px(i, 2, '#6d78a4'); } g.rect(-6.2, -3.6, 12.6, 2.2, '#2f3850', { bev: 0.7 }); g.rect(3, -3.6, 3.4, 4, '#7a5530', { bev: 0.8 }); g.poly([[-6.4, 2.4], [6, 2.4], [6.6 + h, 5], [-7 - f, 5]], B[2], { bev: 1 }); break;
    case 6: // vestment of the veil
      g.poly([[-6, -13], [6, -13], [5.8, -4], [8.4 + h, 9], [-8.4 - f, 9], [-5.8, -4]], B[0], { bev: 3 }); fold([[-3, 0], [-5 - f * 0.5, 8]], B[0]); fold([[-1, 1], [-2, 8]], B[0]); g.path([[-8 - f, 8], [8 + h, 8]], B[1]);
      g.poly([[0, -13.4], [4.6, -13.4], [5 + h * 0.7, 9], [0.4 + h * 0.4, 9]], B[2], { bev: 1 }); for (const y of [-10, -7, 1, 4]) { g.px(2, y, B[1]).px(1, y + 1, B[1]).px(3, y + 1, B[1]).px(2, y + 2, B[1]); } g.poly([[-6, -13.4], [0.4, -13.4], [-1, -9], [-6, -10]], shadeHex(B[0], 0.16), { bev: 1 }); g.path([[-6, -10], [-1, -9]], B[1]); g.rect(-6, -3.4, 12, 2, B[1], { bev: 0.8 }); g.ell(-4.8, 1, 1.5, 1.8, B[1]); g.px(-5, 3, B[1]); break;
    case 7: // prism mail
      g.poly([[-6, -13], [6, -13], [6, -4], [8.4 + h, 7], [4.4, 5], [1.4, 9], [-3, 5], [-8.4 - f, 8.4], [-6, -4]], B[0], { bev: 2.6, hi: 5 }); g.poly([[-5, -12], [0, -13], [-1.6, -6.4], [-5.6, -7]], '#c9def2', { bev: 1, hi: 5 }); g.poly([[1, -12.6], [5.6, -9], [2, -4.6], [-1.6, -8.6]], '#e4f8ff', { bev: 0.9, hi: 5 }); g.line(0, -10, 2, -8, '#ffffff');
      g.poly([[-6, -1], [-1.6, -1], [-3.4, 6]], B[1], { bev: 0.8 }); g.poly([[1, -1], [5, -1], [3.6 + h * 0.5, 6]], '#c8f0ec', { bev: 0.8, hi: 5 }); g.px(-4, 1, '#ffffff').px(3, 1, '#ffffff'); g.rect(-6, -3.4, 12.2, 2.2, '#d5dcf0', { bev: 0.7 }); g.ell(2, -2.4, 1.6, 1.6, '#f0a6d6', { lo: 2 }); break;
    case 8: // the archivist's regalia
      g.poly([[-6.2, -13], [6.2, -13], [6, -4], [8.8 + h, 10], [-9.2 - f, 10], [-6, -4]], B[0], { bev: 3 }); g.poly([[0, -13.4], [4.8, -13.4], [5.4 + h * 0.7, 10], [0.4 + h * 0.4, 10]], B[2], { bev: 1 }); g.path([[-9 - f, 9], [0, 9]], B[1]); g.path([[5, 9], [8.4 + h, 9]], B[1]); fold([[-4, 1], [-6 - f * 0.6, 8]], B[0]); fold([[-2, 1], [-3, 8]], B[0]);
      g.path([[-5, -12], [-4, -4]], B[1]); g.path([[0, -13], [0.4, 9]], B[1]); g.path([[5, -13], [5, 9]], B[1]); for (const y of [-10, 2, 6]) g.px(2.4, y, '#ffd98a').px(3.4, y + 1, '#ffd98a').px(1.6, y + 1, '#ffd98a'); g.rect(-6.2, -3.6, 12.6, 2.4, B[1], { bev: 0.8 }); g.ell(2.4, -2.4, 2.1, 2.1, '#c8374a'); g.px(2, -3, '#ffd0c8'); break;
  }
  // the empty book cover always hangs at the hip
  g.push(-5.4, 1.6, 0.1 + sw * 0.05 + h * 0.05); g.line(-1, -4, 0, -1, '#3a2418'); g.rect(-3, -2, 6, 7, '#6b3450', { bev: 1.1 }); g.line(-3, 4, 2, 4, '#e8dcc0'); g.rect(-1.6, -0.6, 3, 3, '#d9a545', { bev: 0.6 }); g.pop();
}
function drawHead(g, T, P) {
  // hair behind: a full mass with loose strands at the nape
  g.ell(-1.4, -1.6, 7.6, 7.4, HAIR, { b: -0.8 }); g.poly([[-8.8, -1], [-10, 4.6], [-7, 3.6], [-7.4, 7], [-3, 5.4], [-2, 0]], HAIR, { bev: 1.6, b: -0.8 });
  face(g, 1, { skin: SKIN, mood: P.eye, iris: '#5b7a46', brow: '#5d331f' });
  const hl = shade(HAIR, 0.32), hd = shade(HAIR, -0.35);
  // hair in front: swept locks and a stubborn cowlick
  const fringe = () => { g.poly([[-7.6, 2.4], [-8.2, -5], [-3, -9.6], [3.4, -9.4], [7.8, -5.6], [8.4, -1.6], [6.4, -3.6], [5.4, -1.4], [3.2, -4.2], [1, -2], [-0.8, -3.4], [-2.6, 0], [-3.8, -1.6], [-4.4, 3.4], [-5.8, 1]], HAIR, { bev: 2.6 }); g.path([[-5, -7], [-1, -8.4], [3, -7.6]], hl); g.path([[-6, -4], [-4, -6]], hl); g.path([[0, -5], [1, -3]], hd); g.path([[4, -6], [5, -3]], hd); g.path([[-4, -4], [-4, -1]], hd); };
  const low = () => { g.poly([[-7.4, 3], [-7.4, -4], [3, -5], [-0.6, -2], [-2.8, -0.6], [-4, -1.4], [-4.6, 4]], HAIR, { bev: 1.6 }); g.poly([[4.4, -5], [8.2, -5], [8, -1.6], [6.4, -3]], HAIR, { bev: 1 }); g.px(-6, -1, hl).px(-6, 0, hl); };
  switch (T) {
    case 0: fringe(); g.poly([[-3.6, -8.4], [-6.4, -11], [-7.4, -13.4], [-3, -12.2], [1.4, -9]], HAIR, { bev: 1 }); g.line(-5, -12, -2, -10, hl); break;
    case 1: low(); g.poly([[-9, 3.6], [-9.8, -4], [-6, -10], [1.6, -11.2], [7.8, -7.6], [8.6, -4], [2, -5.4], [-3.6, -3.4], [-5.2, 1], [-4.8, 6.4], [-7.4, 7.4]], '#c9b083', { bev: 2.8 }); g.path([[7.6, -5], [2, -6.6], [-4.2, -4.4], [-6.2, 1]], '#8d7348'); g.poly([[-8.6, -4], [-12.6, -2], [-9.4, 1.6]], '#c9b083', { bev: 1.2 }); g.path([[-5, -9], [0, -10]], '#ead8ac'); break;
    case 2: low(); g.poly([[-8.6, 1.6], [-9, -5], [-5.4, -10.8], [1.6, -11.8], [7.4, -8.4], [9, -3.4], [5, -4], [-3.6, -3.6], [-5, 2.4]], '#4a444e', { bev: 3 }); g.poly([[-9, -4.6], [9, -4.6], [9.2, -2.4], [-9.2, -2]], '#6b5f66', { bev: 0.9 }); for (const x of [-7, -2, 3, 8]) g.px(x, -4, '#ffb24a'); g.poly([[-6, -9.6], [-8, -15], [-2, -15.4], [3, -13], [1.4, -10.6]], '#d8632f', { bev: 1.4 }); g.path([[-6, -13], [-1, -13]], '#ffb24a'); g.poly([[-6, -2.4], [-3, -2.4], [-3.4, 4], [-5.4, 4.6]], '#6b5f66', { bev: 0.8 }); break;
    case 3: fringe(); g.poly([[-8.6, -4.4], [-7, -9.6], [0, -12.6], [6.6, -9.8], [10.6, -5.2], [4, -6.2], [-3, -5.4]], '#6c7f47', { bev: 2 }); g.path([[-7, -6], [0, -7.4], [7, -6.6]], '#4f5f33'); g.poly([[-5, -8], [-10.6, -13.6], [-8, -14], [-2, -10.6]], '#93a052', { bev: 1 }); g.path([[-3, -9], [-9, -13]], '#c9d88a'); g.poly([[0.4, 3], [8.4, 2.6], [7, 7], [3.4, 8.4], [-0.6, 6]], '#8a7a52', { bev: 1.2 }); g.path([[1, 5], [6, 4.6]], '#6a5c3a'); break;
    case 4: low(); g.poly([[-8, -3], [-7, -10], [-1, -13], [5.6, -10.6], [8.4, -4]], '#4f7a5c', { bev: 3 }); g.path([[-3, -11.6], [-4, -6]], '#3a5d46'); g.path([[3, -11], [4, -6]], '#3a5d46'); g.ell(-0.6, -14, 2.4, 2.2, '#eef2f8'); g.ell(0, -4.6, 9, 2.3, '#eef2f8', { tex: (x, y) => ((x * 3 + y * 5) % 5 === 0 ? -1 : 0) }); g.poly([[-7.4, -3], [-3, -3], [-3, 4], [-5.4, 7], [-7.6, 4]], '#4f7a5c', { bev: 1.2 }); g.ell(-5, 5, 2.2, 1.9, '#eef2f8'); break;
    case 5: low(); g.poly([[-8.6, -2.6], [-8, -8.6], [-2, -12.2], [4, -11.4], [8.4, -7], [9, -3.2]], '#b9743a', { bev: 3 }); g.path([[0, -12], [1, -5]], '#e0b45a'); g.rect(-9, -5, 18.4, 2.2, '#8a5228', { bev: 0.8 }); g.ell(2, -7.4, 2.8, 2.4, '#e0b45a'); g.ell(2, -7.4, 1.7, 1.4, '#7fd8ff', { lo: 2 }); g.ell(7, -7.2, 2, 2.3, '#e0b45a'); g.px(7, -8, '#7fd8ff').px(7, -7, '#7fd8ff').px(1, -8, '#ffffff'); g.cap(-7, -6, 1.3, -10, -12.6, 0.8, '#e0b45a'); g.ell(-10, -13.6, 1.4, 1.4, '#fff0a0'); g.poly([[-7, -3], [-3.4, -3], [-3.8, 4], [-6, 4.6]], '#b9743a', { bev: 0.9 }); break;
    case 6: low(); g.poly([[-8.8, 6.6], [-10, -3], [-6, -10.8], [2, -12.8], [8, -8.6], [8.8, -4], [2, -6.6], [-3.6, -4.4], [-5, 1], [-3.6, 7.4], [-6, 9]], '#514476', { bev: 2.8 }); g.path([[8, -5], [2, -7.8], [-4.4, -5.4], [-6.2, 1], [-5, 7]], '#d3a951'); g.poly([[-9.4, -2], [-13.6, 2], [-9, 5]], '#514476', { bev: 1.4 }); g.poly([[2, -11.6], [8, -18.4], [5.6, -10.4]], '#eee3c4', { bev: 0.8 }); g.px(-6, -8, '#7a6aa8').px(-5, -9, '#7a6aa8'); break;
    case 7: fringe(); g.poly([[-8.2, -4.4], [-9.4, -11.4], [-5.4, -8.6], [-3, -15.6], [0.4, -9.2], [4, -14.6], [5.2, -8.4], [9.4, -10.6], [8.4, -4.4], [0, -5.6]], '#cdeaf6', { bev: 1.2, hi: 5 }); g.path([[-8, -5], [0, -6.4], [8, -5]], '#8fb4dc'); g.ell(0.6, -7.6, 1.5, 1.8, '#f0a6d6', { lo: 2 }); g.px(-3, -13, '#ffffff').px(4, -12, '#ffffff'); break;
    case 8: fringe(); g.poly([[-8.4, -4], [-9.6, -12.4], [-5, -9], [0, -16.6], [4.8, -9], [9.4, -12.4], [8.6, -4], [0, -5.4]], '#2f2850', { bev: 1.4 }); g.path([[-8, -5], [0, -6.4], [8, -5]], '#e0ad47'); g.path([[-9, -11], [-5, -8], [0, -15]], '#e0ad47'); g.path([[0, -15], [4.6, -8], [9, -11]], '#e0ad47'); g.ell(0.4, -8.4, 1.7, 2, '#d23f50'); g.px(0, -9, '#ffd0c8'); break;
  }
}
function smear(g, x, y, s, len, col) {
  if (s.k <= 0) return; const n = 14, out = [], inn = []; const a0 = lerp(s.b, s.a, 0.35 + 0.6 * s.k);
  for (let i = 0; i <= n; i++) { const a = lerp(a0, s.b, i / n), w = i / n; out.push([x + Math.sin(a) * (len + 4 + s.big * 3), y - Math.cos(a) * (len + 4 + s.big * 3)]); inn.unshift([x + Math.sin(a) * (len + 3 - w * 11 * s.k), y - Math.cos(a) * (len + 3 - w * 11 * s.k)]); }
  g.poly([...out, ...inn], col || '#dfe9ff', { bev: 3, lo: 3, noedge: 1 });
}
