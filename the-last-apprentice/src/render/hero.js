// The apprentice. One rig, inverse-kinematic limbs, layered equipment. Faces right, feet at (HX, HY).
import { Pix, ik, key, ease, easeOut, lerp, clamp01, hex } from './pix.js';
import { drawBlade, drawBow, drawStaff, drawShield, drawFocus, bladeTip, staffTip } from './arms.js';
export const HERO_W = 112, HERO_H = 92, HX = 46, HY = 82;
const SKIN = '#e8b48c', HAIR = '#7a4527', SCARF = '#c8453f', PANT = '#4c4a63';
// body palettes per tier: main, trim, under
export const BODY = [null, ['#b08a5e', '#7a5636', '#e0cfa8'], ['#4d4650', '#d8632f', '#8c6d62'], ['#5f7a48', '#8f9c56', '#8a7350'], ['#6b7f9c', '#eef2f8', '#55647e'], ['#5b6a95', '#c98f3c', '#39435f'], ['#57497e', '#d3a951', '#cfc4a8'], ['#a9c3e2', '#e9b6da', '#7f8dbd'], ['#332b52', '#e0ad47', '#7a2435']];
export const LEGS = [null, ['#6f5a44', null], ['#3d3840', '#a34a2c'], ['#5b5f3a', '#7b8446'], ['#58708c', '#dfe8f2'], ['#485274', '#b9803a'], ['#40365f', '#a58d58'], ['#8fa3cf', '#e2f2fa'], ['#2a2444', '#c99a3e']];
export const BOOTS = [null, ['#6a4632', '#8d6446'], ['#2f2a2f', '#c9562d'], ['#4a5a4a', '#8aa07a'], ['#8d7a6a', '#f0f3f8'], ['#7a5530', '#9fd8ff'], ['#33294d', '#c8a75a'], ['#b7cfe8', '#f0c8e4'], ['#1f1a36', '#e0ad47']];

function pose(o) { return Object.assign({ hx: 0, hy: 16, lean: 0, tilt: 0, fN: [-4, 0], fF: [4, 0], hN: [6, 20], hF: [9, 21], wa: 0.9, eye: 'open', sw: 0, pull: 0, arrow: null, rot: 0, px: 0, py: 0, smear: null, glow: 0, off: 0, mouth: 0 }, o); }
const W2 = Math.PI * 2;
export const HERO_ANIMS = { idle: 6, walk: 8, attack: 10, skill: 10, cast: 8, hit: 4, defeat: 8, victory: 6 };

export function heroPose(anim, t, style) {
  const s = Math.sin(t * W2), c = Math.cos(t * W2);
  const bow = style === 'bow', staff = style === 'staff';
  const rest = bow ? { hF: [11, 24], hN: [-3, 19], wa: 0.10 } : staff ? { hN: [12, 22], hF: [6, 20], wa: 0.05 } : { hN: [7, 18], hF: [7, 22], wa: 1.05 };
  switch (anim) {
    case 'idle': { const b = (1 - c) * 0.5; return pose({ ...rest, hy: 16 - b * 1, hN: [rest.hN[0], rest.hN[1] - b * (staff ? 0 : 1)], hF: [rest.hF[0], rest.hF[1] - b], tilt: s * 0.03, sw: s * 0.5, eye: t > 0.82 ? 'blink' : 'open', wa: rest.wa + (staff ? 0 : s * 0.04) }); }
    case 'walk': { const ph = t * W2, f = (p) => [Math.cos(p) * 7, Math.max(0, Math.sin(p)) * 5]; const bob = Math.abs(Math.sin(ph)) * 1.4; return pose({ hy: 15.4 + bob, lean: 0.12, fN: f(ph), fF: f(ph + Math.PI), hN: staff ? [12 + c * 1.5, 22 + bob] : bow ? [-c * 6, 19 + bob] : [4 - c * 4, 18 + bob], hF: bow ? [9 + c * 1, 21 + bob] : [5 + c * 4, 19 + bob], wa: staff ? 0.14 : bow ? 0.5 : 1.15 - c * 0.12, sw: 1.2 + s * 0.5, tilt: -0.04 }); }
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
  const g = new Pix(HERO_W, HERO_H), P = heroPose(anim, t, look.style), an = { };
  g.push(HX + P.hx, HY, 0);
  const st = look.style, up = (x, y) => [x, -y];
  const hip = [P.px, -P.hy], ca = Math.cos(P.lean), sa = Math.sin(P.lean), loc = (x, y) => [hip[0] + x * ca - y * sa, hip[1] + x * sa + y * ca];
  const neck = loc(0, -14), shN = loc(-3, -11.5), shF = loc(3.4, -11.5), head = loc(1.4, -21.5);
  const B = BODY[look.body || 1], L = LEGS[look.legs || 1], F = BOOTS[look.boots || 1], T = look.body || 1;
  const hN = up(P.hN[0], P.hN[1]), hF = up(P.hF[0], P.hF[1]);
  const leg = (hx, foot, near) => {
    const h = loc(hx, 0), f = up(foot[0], foot[1] + 2.6), k = ik(h[0], h[1], f[0], f[1], 7.4, 7.6, -1), b = near ? 0 : -1;
    g.cap(h[0], h[1], 3.3, k.jx, k.jy, 2.7, L[0], { b }); g.cap(k.jx, k.jy, 2.6, k.x, k.y, 2.3, L[0], { b });
    if (look.legs > 1) { if (look.legs % 2 === 0) { g.ell(k.jx + 0.6, k.jy, 2.2, 2.6, L[1], { b }); } else g.cap(k.jx, k.jy + 1, 2.3, lerp(k.jx, k.x, 0.6), lerp(k.jy, k.y, 0.6), 2.2, L[1], { b, lo: 1 }); }
    const lift = foot[1] > 0.6 ? -0.25 : 0; g.push(k.x, k.y, lift + (P.rot || 0) * 0); g.cap(0, -2.4, 2.7, 0, 0.4, 2.7, F[0], { b }); g.ell(1.8, 1.2, 4, 1.9, F[0], { b }); g.line(-2, -4, 2, -4, hex(near ? F[1] : F[0])); if (look.boots >= 4) g.px(-3, -1, F[1]).px(-4, -2, F[1]); g.pop();
  };
  const hand = (x, y) => { g.ell(x, y, 2.1, 2.1, SKIN); };
  const arm = (s, h, near) => {
    const k = ik(s[0], s[1], h[0], h[1], 7.2, 7.4, near ? 1 : 1), b = near ? 0 : -1;
    g.cap(s[0], s[1], 2.9, k.jx, k.jy, 2.4, B[0], { b }); g.cap(k.jx, k.jy, 2.3, k.x, k.y, 1.9, T >= 5 ? B[2] : B[0], { b });
    g.ell(lerp(k.jx, k.x, 0.72), lerp(k.jy, k.y, 0.72), 2.2, 2.2, B[1], { b }); if (near && T === 4) g.ell(s[0], s[1] - 0.6, 3.8, 3, B[1]); if (T === 5) g.ell(s[0], s[1] - 0.4, 3.6, 3, B[1], { b }); if (T === 7) g.poly([[s[0] - 3, s[1] + 1], [s[0] - 1, s[1] - 5], [s[0] + 3, s[1] + 1]], '#dff3fb', { bev: 1, b }); if (T === 8) g.ell(s[0], s[1], 3.4, 3, B[1], { b });
    return [k.x, k.y];
  };
  const offhand = (x, y, ang) => { if (!look.off) return; g.push(x, y, ang || 0); (look.off.type === 'shield' ? drawShield : drawFocus)(g, look.off.T); g.pop(); };
  // -- back layers: scarf tail, satchel, slung offhand for archers
  const sw = P.sw, nb = loc(-3, -13.5);
  if (st === 'bow' && look.off) { const q = loc(-5, -6); offhand(q[0], q[1], -0.35 + P.lean); }
  g.tube([nb, [nb[0] - 6 - sw, nb[1] + 2 - sw * 1.4], [nb[0] - 11 - sw * 2, nb[1] + 6 - sw * 3.4], [nb[0] - 15 - sw * 2.6, nb[1] + 8 - sw * 5]], 2.3, 1.2, SCARF, { b: -0.6 });
  // -- far arm with bow or offhand
  const bowHand = () => { const h = arm(shF, hF, false); g.push(h[0], h[1], P.wa + P.lean * 0.3); drawBow(g, look.main || 1, { pull: P.pull, arrow: P.arrow && (look.arrow || P.arrow) }); an.tip = [g.X(18 - P.pull, 0), g.Y(18 - P.pull, 0)]; g.pop(); hand(h[0], h[1]); an.handF = [g.X(h[0], h[1]), g.Y(h[0], h[1])]; };
  leg(2.2, P.fF, false);
  if (st === 'bow') bowHand(); else { const h = arm(shF, hF, false); an.handF = [g.X(h[0], h[1]), g.Y(h[0], h[1])]; if (look.off && look.off.type === 'shield') { hand(h[0], h[1]); offhand(h[0] + 1.5, h[1], P.lean * 0.6); } else { offhand(h[0] + 1, h[1] - 5 - (P.cast || 0) * 3, 0); hand(h[0], h[1]); } }
  leg(-1.8, P.fN, true);
  // -- torso by body armour
  g.push(hip[0], hip[1], P.lean); torso(g, T, B, sw); if (look.charm) charm(g, look.charm); g.pop();
  // -- scarf collar
  g.push(neck[0], neck[1], P.lean); g.ell(0.4, 0.6, 5.6, 2.9, SCARF); g.ell(1.6, 1.8, 3.4, 2, SCARF, { b: 0.6 }); g.pop();
  // -- head
  g.push(head[0], head[1], P.lean * 0.55 + P.tilt); drawHead(g, look.head || 0, P); an.head = [g.X(0, 0), g.Y(0, 0)]; g.pop();
  // -- near arm with blade or staff
  if (st === 'bow') { const h = arm(shN, hN, true); hand(h[0], h[1]); an.handN = [g.X(h[0], h[1]), g.Y(h[0], h[1])]; if (look.ring) g.px(h[0], h[1], RING[look.ring]); }
  else {
    const k = ik(shN[0], shN[1], hN[0], hN[1], 7.2, 7.4, 1), len = (st === 'staff' ? staffTip : bladeTip)[(look.main || 1) - 1];
    if (P.smear && st === 'blade') smear(g, k.x, k.y, P.smear, len, look.fx);
    if (P.drop) { g.push(k.x + 5 * P.drop, -2, P.wa); } else g.push(k.x, k.y, P.wa + P.lean * 0.4);
    (st === 'staff' ? drawStaff : drawBlade)(g, look.main || 1); an.tip = [g.X(0, -len), g.Y(0, -len)];
    if (P.glow > 0.05 && st === 'staff') g.light(st === 'staff' ? 1 : 0, -len, 6 + 9 * P.glow, look.fx || '#a9c8ff', P.glow); g.pop();
    const h = arm(shN, hN, true); hand(h[0], h[1]); an.handN = [g.X(h[0], h[1]), g.Y(h[0], h[1])]; if (look.ring) g.px(h[0] + 1, h[1], RING[look.ring]);
  }
  if (P.cast > 0.05 && st !== 'staff') { const h = an.handF; g.lights.push([h[0], h[1] - 3, 6 + 8 * P.cast, look.fx || '#ffe2a0', P.cast]); }
  g.pop(); g.finish({ rim: look.rim || null }); g.anchor = an; return g;
}
export const RING = [null, '#d08a50', '#ff9a45', '#8ddf59', '#bdeaff', '#8fdcff', '#d8d0f0', '#f4c7e4', '#ffd166'];
function charm(g, T) { const c = [null, '#c9b38a', '#ff9a45', '#8ddf59', '#eadfca', '#8fe4ff', '#ffd77a', '#d8e6ff', '#d23f50'][T]; g.px(2, -10, '#5b4630').px(3, -9, '#5b4630'); g.ell(3.6, -7, 1.6, 1.8, c); }

function torso(g, T, B, sw) {
  const f = sw * 0.8;
  switch (T) {
    case 1: g.poly([[-5.5, -13], [5.5, -13], [6, -3], [7, 4 - f * 0.2], [-7 - f, 4], [-6, -3]], B[0], { bev: 3 }); g.poly([[0.5, -13], [4, -13], [3.6, 3], [1, 3]], B[2], { bev: 1 }); g.rect(-6, -3, 12.4, 2, B[1], { bev: 0.8 }); g.px(2, -3, '#e8c46a'); break;
    case 2: g.poly([[-5.8, -13], [5.8, -13], [6.6, -2], [5.6, 2], [-6, 2], [-6.4, -3]], B[0], { bev: 2.6 }); g.path([[2, -12], [2, 1]], B[1]); for (const y of [-10, -7, -4]) g.px(4, y, '#ffb24a'); g.rect(-6, -2.6, 12.4, 2, '#2c262c', { bev: 0.8 }); g.poly([[-6, 1], [-7 - f, 5], [-3, 3], [0, 5.4], [3, 3], [6, 4.6], [5.6, 1]], '#6d3a30', { bev: 1.2 }); break;
    case 3: g.poly([[-6, -13], [6, -13], [6.6, -2], [8, 5], [3, 4], [1, 6], [-3, 4.4], [-8 - f, 6], [-6.6, -2]], B[0], { bev: 3, tex: (x, y) => ((x * 7 + y * 3) % 5 === 0 ? 1 : (x * 5 + y * 11) % 7 === 0 ? -1 : 0) }); g.rect(-6.4, -3.4, 13, 2, B[2], { bev: 0.8 }); g.px(-3, -9, '#c9e07a').px(4, -6, '#c9e07a').px(-1, 2, '#c9e07a'); break;
    case 4: g.poly([[-5.6, -12], [5.6, -12], [6.4, -2], [7, 4], [-7 - f, 4], [-6.2, -2]], B[0], { bev: 3 }); g.rect(-6.2, -3, 12.8, 2.2, '#5d4330', { bev: 0.8 }); g.ell(0, -11, 7.6, 3.6, B[1], { tex: (x, y) => ((x * 3 + y) % 4 === 0 ? -1 : 0) }); g.poly([[-7 - f, 3], [7, 3], [7.4, 5.6], [-7.4 - f, 5.6]], B[1], { bev: 1 }); break;
    case 5: g.poly([[-6, -13], [6, -13], [6.6, -3], [6, 3], [-6.4, 3], [-6.6, -3]], B[0], { bev: 2.6 }); g.poly([[-4.4, -12], [5, -12], [4.6, -5], [0.6, -3], [-4, -5]], B[1], { bev: 1.6 }); g.path([[1, -11], [0, -9], [2, -8], [0, -5]], '#fff0a0'); for (let i = -5; i < 6; i += 2) g.px(i, 1, '#8994bd'); g.rect(-6.4, -3, 13, 1.8, '#2f3850', { bev: 0.7 }); break;
    case 6: g.poly([[-5.6, -13], [5.6, -13], [6.4, -3], [8, 8], [-8 - f, 8], [-6.4, -3]], B[0], { bev: 3 }); g.poly([[0.4, -13], [3.8, -13], [4.4, 8], [0, 8]], B[2], { bev: 1 }); g.px(2, -8, '#7a5a2a').px(2, -5, '#7a5a2a').px(2, 3, '#7a5a2a'); g.rect(-6.2, -3, 12.6, 1.8, B[1], { bev: 0.8 }); g.ell(-4.6, 1, 1.5, 1.8, B[1]); break;
    case 7: g.poly([[-5.6, -13], [5.6, -13], [6.4, -3], [8, 7], [4, 5], [1, 8], [-3, 5], [-8 - f, 8], [-6.4, -3]], B[0], { bev: 2.6, hi: 5 }); g.poly([[1, -12], [5, -8], [1, -3], [-2, -8]], '#e4f8ff', { bev: 0.8, hi: 5 }); g.poly([[-5, -1], [-1, -1], [-3, 6]], B[1], { bev: 0.8 }); g.rect(-6.2, -3, 12.8, 1.8, '#d5dcf0', { bev: 0.7 }); break;
    case 8: g.poly([[-6, -13], [6, -13], [6.6, -3], [8.4, 9], [-9 - f, 9], [-6.6, -3]], B[0], { bev: 3 }); g.poly([[0.4, -13], [4, -13], [4.6, 9], [0.6, 9]], B[2], { bev: 1 }); g.path([[-4, -11], [-5, 7]], B[1]); g.path([[0, -12], [0, 8]], B[1]); g.path([[5, -12], [5, 8]], B[1]); g.rect(-6.4, -3, 13, 2, B[1], { bev: 0.8 }); g.ell(2.4, -2, 2, 2, '#c8374a'); break;
  }
  // the empty book cover always hangs at the hip
  g.push(-5, 2, 0.1 + sw * 0.05); g.rect(-3, -2, 6, 7, '#5b2f4a', { bev: 1.1 }); g.rect(-1.6, -0.6, 3, 4, '#d9a545', { bev: 0.6 }); g.pop();
}
function drawHead(g, T, P) {
  const eye = P.eye;
  // hair behind
  g.ell(-2, -1, 8.4, 8.2, HAIR, { b: -0.6 }); g.poly([[-9, 0], [-11, 5], [-6, 5]], HAIR, { bev: 1.4, b: -0.6 });
  g.ell(0.8, 0.6, 7.6, 7.4, SKIN, { lo: 1 }); g.ell(-4.6, 1.6, 1.8, 2.2, SKIN, { lo: 1 });
  // face
  const e1 = 2, e2 = 6, ey = 0, dk = '#2b1c33';
  if (eye === 'blink' || eye === 'shut') { g.line(e1 - 1, ey + 2, e1 + 0.6, ey + 2, dk); g.line(e2 - 0.4, ey + 2, e2 + 0.8, ey + 2, dk); }
  else if (eye === 'happy') { g.px(e1 - 1, ey + 1, dk).px(e1, ey, dk).px(e1 + 1, ey + 1, dk).px(e2 - 1, ey + 1, dk).px(e2, ey, dk).px(e2 + 1, ey + 1, dk); }
  else if (eye === 'pain') { g.line(e1 - 1, ey, e1 + 1, ey + 1.4, dk); g.line(e1 - 1, ey + 2.6, e1 + 1, ey + 1.4, dk); g.line(e2 + 1, ey, e2 - 0.4, ey + 1.4, dk); }
  else { const n = eye === 'aim' ? 2 : 3; for (let i = 0; i < n; i++) { g.px(e1, ey + 3 - n + i, dk).px(e1 + 1, ey + 3 - n + i, dk).px(e2, ey + 3 - n + i, dk); } g.px(e1, ey, eye === 'aim' ? '#e8b48c' : '#ffffff').px(e2, ey, eye === 'aim' ? '#e8b48c' : '#ffffff'); g.line(e1 - 1, ey - 2, e1 + 1, ey - (eye === 'yell' ? 1 : 2), '#5d331f'); g.line(e2, ey - 2, e2 + 1, ey - 2, '#5d331f'); }
  if (eye === 'yell') { g.px(4, 5, '#7a2a35').px(5, 5, '#7a2a35').px(4, 6, '#7a2a35').px(5, 6, '#7a2a35'); } else if (eye === 'happy') g.line(3, 5, 5, 5, '#8a4338'); else g.px(4, 5, '#a8604a').px(5, 5, '#a8604a');
  g.px(1, 4, '#ea9a80').px(0, 4, '#ea9a80');
  // hair in front: a swept fringe with a stubborn cowlick
  const fringe = () => { g.poly([[-7, -1], [-7, -7], [-1, -10], [6, -8], [8, -3], [5, -4.6], [3, -2.6], [0.6, -4.6], [-2, -1.6], [-4, -3], [-5, 2]], HAIR, { bev: 2.4 }); };
  const low = () => { g.poly([[-7, 1], [-6, -4], [2, -4], [-1, -1.4], [-4, -2], [-5, 3]], HAIR, { bev: 1.6 }); g.poly([[5, -4], [8, -4], [8, -1]], HAIR, { bev: 1 }); };
  switch (T) {
    case 0: fringe(); g.poly([[-2, -9], [-4, -13], [1, -10]], HAIR, { bev: 1 }); break;
    case 1: low(); g.poly([[-9.5, 3], [-10, -5], [-5, -11], [3, -11.4], [8.6, -7], [8, -3.6], [2, -5.4], [-4, -3.4], [-6, 1], [-5.6, 6], [-8, 7]], '#c9b083', { bev: 3 }); g.poly([[-9, -4], [-13, -3], [-9.6, 1]], '#c9b083', { bev: 1.4 }); g.px(7, -5, '#8d7348').px(5, -6, '#8d7348'); break;
    case 2: low(); g.ell(-0.6, -4.6, 9, 7.4, '#4a444e'); g.rect(-9, -4, 18, 3, '#6b5f66', { bev: 1.2 }); g.poly([[-2, -12], [0, -16], [2, -12]], '#d8632f', { bev: 1 }); g.px(-6, -3, '#ff9a45').px(0, -3, '#ff9a45').px(6, -3, '#ff9a45'); break;
    case 3: fringe(); g.poly([[-8, -9], [0, -12.5], [8, -9], [9, -5], [-9, -5]], '#6c7f47', { bev: 2, tex: (x, y) => ((x * 5 + y * 3) % 6 === 0 ? -1 : 0) }); g.poly([[-6, -8], [-10, -13], [-3, -11]], '#93a052', { bev: 1.2 }); g.poly([[1, 3], [9, 3], [7, 8], [3, 8.6]], '#8a7a52', { bev: 1.2 }); g.px(4, 5, '#4a4430').px(6, 5, '#4a4430'); break;
    case 4: low(); g.ell(-0.6, -5, 8.8, 7, '#4f7a5c'); g.poly([[-2, -11], [0, -17], [3, -11]], '#3f6a4d', { bev: 1.2 }); g.ell(-0.4, -3.4, 9.4, 2.5, '#eef2f8', { tex: (x, y) => ((x * 3 + y) % 4 === 0 ? -1 : 0) }); g.ell(-6.4, 2.6, 2.4, 3.8, '#eef2f8'); break;
    case 5: low(); g.ell(-0.6, -4.8, 8.8, 7.2, '#b9743a'); g.poly([[1, -5], [9.6, -5], [9, 0], [2, -1]], '#7fd8ff', { bev: 1, lo: 2, hi: 5 }); g.rect(-9, -5.6, 18.6, 2, '#e0b45a', { bev: 0.9 }); g.cap(-7, -6, 1.4, -11, -13, 0.8, '#e0b45a'); g.ell(-11, -13.6, 1.4, 1.4, '#fff0a0'); break;
    case 6: low(); g.poly([[-9.6, 7], [-10, -4], [-4, -12], [4, -11], [9, -5], [7.6, -4], [2, -6], [-4, -4], [-6, 2], [-5, 8]], '#514476', { bev: 3 }); g.path([[-8, 5], [-8.4, -3], [-3, -9], [4, -9]], '#d3a951'); g.poly([[-10, -2], [-14, 3], [-9, 5]], '#514476', { bev: 1.6 }); g.poly([[4, -10], [10, -18], [7, -9]], '#eee3c4', { bev: 0.8 }); break;
    case 7: fringe(); g.poly([[-8, -4], [-9, -11], [-5, -8], [-3, -15], [0.6, -8.6], [4, -14], [5, -8], [9, -10], [8.4, -4]], '#cdeaf6', { bev: 1.2, hi: 5 }); g.ell(0.6, -6, 1.5, 1.8, '#f0a6d6'); g.px(-3, -11, '#ffffff').px(4, -11, '#ffffff'); break;
    case 8: fringe(); g.poly([[-8.6, -3], [-9.6, -12], [-5, -8.6], [0, -16], [4.8, -8.6], [9.6, -12], [8.8, -3]], '#2f2850', { bev: 1.4 }); g.path([[-8, -4], [8, -4]], '#e0ad47'); g.px(-9, -12, '#e0ad47').px(0, -15, '#e0ad47').px(9, -12, '#e0ad47'); g.ell(0, -7, 1.7, 1.9, '#d23f50'); g.px(-6, -1, '#2f2850').px(-6, 0, '#2f2850'); break;
  }
}
function smear(g, x, y, s, len, col) {
  if (s.k <= 0) return; const n = 14, out = [], inn = []; const a0 = lerp(s.b, s.a, 0.35 + 0.6 * s.k);
  for (let i = 0; i <= n; i++) { const a = lerp(a0, s.b, i / n), w = i / n; out.push([x + Math.sin(a) * (len + 4 + s.big * 3), y - Math.cos(a) * (len + 4 + s.big * 3)]); inn.unshift([x + Math.sin(a) * (len + 3 - w * 11 * s.k), y - Math.cos(a) * (len + 3 - w * 11 * s.k)]); }
  g.poly([...out, ...inn], col || '#dfe9ff', { bev: 3, lo: 3, noedge: 1 });
}
