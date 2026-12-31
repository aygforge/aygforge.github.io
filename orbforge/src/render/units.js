// Allied summons: 6 role silhouettes x 8 element kits x 5 star tiers, all painted from code.
import { EL } from '../data/elements.js';
import { snap } from './pal.js';
import { plate, flat, line, glow, gem, poly, circ, ell, rr, lite, dark, mix, rgba, TOK } from './gfx.js';

const KIT = {
  fire: { m: '#6A5450', c: '#8C2F18' }, ice: { m: '#6F92AC', c: '#2A5A84' }, volt: { m: '#5C6286', c: '#3B3672' }, nature: { m: '#6A7A4C', c: '#2F6238' },
  earth: { m: '#87705A', c: '#6A4426' }, water: { m: '#4A6E9E', c: '#1B4796' }, light: { m: '#CDBF98', c: '#EFE6CE' }, shadow: { m: '#544869', c: '#42205E' }
};
export function kit(el, star) { const k = KIT[el], e = EL[el]; return { el, star, m: k.m, c: k.c, a: e.c, l: e.l, d: e.d, trim: star >= 5 ? '#FFE7A8' : star >= 3 ? TOK.brass : star === 2 ? '#A8B4C0' : mix(k.m, '#20242E', 0.35), glow: e.c }; }

// --- element motifs, reused on helmets, staves and shoulders ---
function motif(g, k, x, y, s, r = 0) {
  g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); const a = k.a, L = [-6, -14, 6, 2];
  switch (k.el) {
    case 'fire': plate(g, 'M-6 1C-9-5-6-8-6-12-2-10-2-8-1-6 0-11-1-14 2-18 3-13 7-11 5-5 7-6 7-8 7-10 10-6 9-2 6 1Z', a, L, { l: 0.5 }); flat(g, 'M-3 1C-4-3-1-4 0-9 2-6 4-4 3 1Z', k.l); break;
    case 'ice': plate(g, poly(-8, 1, -7, -8, -4, 1), a, L); plate(g, poly(-4, 1, 0, -17, 4, 1), a, L, { l: 0.6 }); plate(g, poly(4, 1, 8, -9, 9, 1), a, L); break;
    case 'volt': plate(g, 'M-7 1L-5-7-1-4-3-14 5-6 1-5 4 1Z', a, L, { l: 0.5 }); break;
    case 'nature': line(g, 'M-3 1C-4-5-9-6-10-12M-6-6L-11-6M3 1C4-6 9-6 9-14M7-8L12-9', dark(a, 0.45), 3); plate(g, 'M0 1C-6-4-4-10 0-14 4-10 6-4 0 1Z', a, L); break;
    case 'earth': plate(g, poly(-9, 1, -11, -8, -5, -11, -2, 1), k.m, L); plate(g, poly(2, 1, 5, -12, 11, -8, 9, 1), k.m, L); gem(g, 0, -3, 4, a, 5); break;
    case 'water': plate(g, 'M-7 1C-8-8-1-15 8-15 3-11 3-8 6-6 3-6 3-2 6 1Z', a, L, { l: 0.5 }); line(g, 'M-3-1C-3-6 0-9 3-11', k.l, 1.4); break;
    case 'light': for (let i = -2; i <= 2; i++) { g.save(); g.rotate(i * 0.42); plate(g, poly(-1.7, -4, 0, i ? -13 : -17, 1.7, -4), k.trim === '#FFE7A8' ? a : TOK.brassL, L, { d: 0.25 }); g.restore(); } flat(g, circ(0, -2, 4), k.l, 1); break;
    case 'shadow': plate(g, 'M-3 1C-13-2-12-12-6-16-8-9-5-5 0-4 5-5 8-9 6-16 12-12 13-2 3 1Z', mix(a, '#1A1026', 0.35), L); gem(g, 0, -4, 3, a, 4); break;
  } g.restore();
}
const eyes = (g, k, x, y, d = 5) => { const c = k.el === 'light' ? '#EAC35E' : lite(k.a, 0.6), e = k.el === 'light' ? '#A66E2C' : k.a; for (const q of [x, x + d]) { const [X, Y] = g.at(q, y); g.set(X, Y, snap(c), 1); g.set(X, Y + 1, snap(e), 1); } };

// --- heads ---
const HEAD = {
  guard(g, k) { const b = [-12, -28, 12, 2]; plate(g, 'M-12-3C-14-22-6-27 2-27 11-27 14-20 13-3L9 3H-8Z', k.m, b); flat(g, 'M-3-15H14L13-10H-3Z', '#0B1019'); eyes(g, k, 3, -12.6, 6); plate(g, 'M0-27H4L5 3H0Z', k.trim, [0, -27, 5, 3], { ink: 1 }); line(g, 'M-10-6H12', k.trim, 1.6); if (k.star >= 2) motif(g, k, 0, -26, 0.75 + k.star * 0.06); },
  warrior(g, k) { const b = [-12, -26, 12, 3]; flat(g, 'M-6-16H11V-1L6 3H-4Z', '#10151F', 1); eyes(g, k, 3, -10, 5); plate(g, 'M-12 1C-14-20-6-26 2-26 10-26 13-20 13-14L4-16 3-8 1 2-4 4Z', k.m, b); line(g, 'M13-14L4-16 3-8', k.trim, 1.5); motif(g, k, -1, -25, k.star >= 2 ? 0.93 + k.star * 0.06 : 0.72); },
  archer(g, k) { flat(g, 'M-5-16H10V-3L5 2H-3Z', '#10151F'); eyes(g, k, 3, -9.5, 5); plate(g, 'M-13 3C-16-14-13-24-22-29-8-31 6-29 12-14L4-17C2-10 2-4 4 3Z', k.c, [-14, -28, 10, 3]); line(g, 'M12-14L4-17C2-10 2-4 4 3', k.trim, 1.5); if (k.star >= 2) motif(g, k, -6, -24, 0.5 + k.star * 0.06, -0.5); },
  mage(g, k) { flat(g, 'M-7-14H10V-3L4 2H-4Z', '#10151F'); eyes(g, k, 2, -8, 5); plate(g, 'M-17-10C-8-15 8-16 18-10 12-8-6-6-17-10Z', k.c, [-16, -16, 14, -6], { d: 0.6 }); const h = 30 + k.star * 2; plate(g, `M-9-12C-6-24-8-${h} -14-${h + 5} -2-${h + 4} 8-26 10-13 4-15-4-15-9-12Z`, k.c, [-10, -34, 10, -12]); line(g, 'M-9-13C-3-16 5-16 10-14', k.trim, 2.4); gem(g, 1, -17.500, 3 + k.star * 0.3, k.a, 6); },
  assassin(g, k) { plate(g, 'M-12 2C-14-16-8-24 1-24 9-24 13-17 12-8L8 2Z', k.c, [-11, -24, 10, 2]); flat(g, 'M-1-16C5-17 11-15 12-10L10-6H0Z', '#0B1019'); eyes(g, k, 3.500, -11, 5); plate(g, 'M-1-6H11L8 3H-2Z', k.m, [0, -6, 10, 3], { l: 0.15 }); if (k.star >= 2) motif(g, k, -4, -22, 0.52 + k.star * 0.07, -0.35); },
  support(g, k) { flat(g, 'M-6-17H10V-2L4 3H-4Z', '#10151F'); eyes(g, k, 2.500, -9, 5); plate(g, 'M-13 6C-16-10-12-25 1-25 11-25 13-18 11-15 6-19-1-19-3-13-4-6-4 0-3 6Z', k.c, [-13, -25, 8, 6]); line(g, 'M11-15C6-19-1-19-3-13-4-6-4 0-3 6', k.trim, 2); line(g, ell(0, -28, 9 + k.star * 0.6, 3), k.star >= 3 ? k.trim : k.a, 2); if (k.star >= 4) motif(g, k, 0, -29, 0.6); }
};
// --- torsos ---
function belt(g, k, y, w) { plate(g, rr(-w, y, w * 2, 5, 1.5), dark(k.m, 0.3), [0, y, 0, y + 5], { rim: 0.3, ink: 1 }); flat(g, rr(-3, y - 0.8, 6.500, 6.600, 1.2), k.trim, 1); }
const TORSO = {
  guard(g, k) { const b = [-14, -30, 12, 4]; plate(g, 'M-14-26C-6-31 8-31 14-26L12-4C10 3-9 3-12-4Z', k.m, b); plate(g, 'M-11 -3L-13 9-3 12 0 4 4 12 13 8 11-3Z', k.c, [0, -3, 0, 12]); flat(g, 'M-7-24C-2-27 5-27 9-24L6-9H-4Z', dark(k.m, 0.25), 1); core(g, k, 1.500, -17, 4.500); belt(g, k, -5, 12); },
  warrior(g, k) { plate(g, 'M-12-26C-5-30 7-30 12-26L9-5H-9Z', k.c, [-11, -28, 9, 0]); plate(g, 'M-12-26C-5-30 7-30 12-26L9-14C4-11-4-11-9-14Z', k.m, [-11, -28, 8, -12]); plate(g, 'M-9 -3L-11 9-3 7 1 11 9 7 9-3Z', dark(k.c, 0.15), [0, -3, 0, 10]); core(g, k, 1, -18, 3.600); belt(g, k, -5, 9.500); line(g, 'M-10-24L8-8', k.trim, 2.4); },
  archer(g, k) { plate(g, 'M-10-26C-4-29 6-29 10-26L8-5H-8Z', k.c, [-9, -28, 8, 0]); plate(g, 'M-8 -4L-10 8-1 5 8 9 8-4Z', dark(k.c, 0.2), [0, -4, 0, 9]); line(g, 'M9-24L-7-7', mix(k.trim, '#5A4028', 0.4), 3.2); core(g, k, 1, -16, 3); belt(g, k, -6, 8.500); if (k.star >= 2) plate(g, 'M-9-26C-4-29 5-29 9-26L6-19H-6Z', k.m, [-8, -28, 6, -18]); },
  mage(g, k) { plate(g, 'M-9-27C-4-30 5-30 10-27L10-8 16 21C6 25-8 25-15 21L-9-8Z', k.c, [-13, -28, 12, 22]); plate(g, 'M-3-26H5L7 22C3 23-2 23-5 22Z', dark(k.c, 0.35), [0, -26, 2, 22], { ink: 1 }); line(g, 'M-14 17C-6 21 8 21 15 17', k.trim, 2.2); if (k.star >= 3) line(g, 'M-12 11C-5 15 7 15 13 11', k.a, 1.4); core(g, k, 1, -19, 3.600); belt(g, k, -9, 9.500); },
  assassin(g, k) { plate(g, 'M-9-25C-3-28 5-28 9-25L7-5H-7Z', dark(k.c, 0.15), [-9, -26, 7, 0]); plate(g, 'M-8-24L8-9 7-5H1L-9-17Z', k.m, [-8, -24, 6, -5]); plate(g, 'M-7-4L-9 8-2 4 4 9 7-4Z', k.c, [0, -4, 0, 9]); core(g, k, 3, -18, 2.600); belt(g, k, -6, 7.500); },
  support(g, k) { plate(g, 'M-9-27C-4-30 5-30 9-27L9-8 13 19C5 22-7 22-12 19L-9-8Z', mix(k.c, k.m, 0.15), [-12, -28, 10, 20]); plate(g, 'M-4-28H6L5 15 1 19-3 15Z', lite(k.m, 0.15), [-3, -28, 5, 18]); line(g, 'M-4-28L-3 15M6-28L5 15', k.trim, 1.5); core(g, k, 1, -18, 3.400); belt(g, k, -9, 9); if (k.star >= 3) line(g, 'M-11 14C-5 18 6 18 12 14', k.trim, 2); }
};
function core(g, k, x, y, r) { const s = r + k.star * 0.35; glow(g, x, y, s * 2.6, k.glow, 0.55 + k.star * 0.07); gem(g, x, y, s, k.a, k.star >= 4 ? 8 : 6); }
function leg(g, k, role, back) { const c = back ? dark(k.m, 0.35) : k.m; if (role === 'assassin' || role === 'archer') { plate(g, 'M-4-1H4L4 12 3 20H-3Z', dark(k.c, back ? 0.5 : 0.3), [-4, 0, 4, 20]); plate(g, 'M-4 13H4L8 23H-4Z', c, [-4, 13, 6, 23]); } else { const w = role === 'guard' ? 6 : 5; plate(g, `M-${w}-1H${w}L${w} 13H-${w}Z`, dark(k.c, back ? 0.5 : 0.25), [-w, 0, w, 13]); plate(g, `M-${w} 10H${w + 0.5}L${w + 4} 23H-${w}Z`, c, [-w, 10, w + 2, 23]); if (k.star >= 2) flat(g, circ(0.500, 10, 2.600), k.trim, 0.9); } }
function sleeve(g, k, role, back) { const c = back ? dark(k.c, 0.35) : k.c; plate(g, 'M-4.500-2C-5 6-4 12-3 17H4C5 11 5 4 4-2Z', c, [-4, 0, 4, 17]); plate(g, circ(0.500, 18.500, 4), back ? dark(k.m, 0.3) : k.m, [-3, 15, 4, 22]); }
function pauldron(g, k, role) { const s = role === 'guard' ? 1.35 : role === 'warrior' ? (k.star >= 2 ? 1.25 : 1) : 0.85; g.save(); g.scale(s, s); plate(g, 'M-8 5C-10-6-3-9 2-8 8-7 9 0 7 6 2 3-3 3-8 5Z', k.m, [-7, -8, 6, 6]); line(g, 'M-8 5C-3 3 2 3 7 6', k.trim, 1.6); if (k.star >= 3) motif(g, k, -1, -6, 0.42 + k.star * 0.05, -0.35); g.restore(); }
// --- weapons ---
const STEEL = '#B9C6D2';
const WAR = {
  fire(g, k) { line(g, 'M0 14V-34', '#5B3B26', 3.4); plate(g, 'M1-34C12-38 18-30 17-18 12-22 6-22 1-18Z', STEEL, [2, -36, 16, -18]); plate(g, 'M-1-32C-9-36-12-30-11-23-7-25-4-25-1-22Z', STEEL, [-11, -34, 0, -22]); line(g, 'M16-20C17-30 12-35 4-34', k.a, 2.2); motif(g, k, 0, -34, 0.6); },
  ice(g, k) { line(g, 'M0 14V-20', '#34506A', 3.4); plate(g, poly(-3, -16, -5, -40, 1, -54, 6, -36, 4, -16), k.a, [-4, -50, 5, -16], { l: 0.6 }); plate(g, poly(4, -18, 14, -34, 9, -14), k.a, [4, -34, 12, -14]); plate(g, poly(-4, -18, -12, -30, -8, -14), k.a, [-12, -30, -4, -14]); },
  volt(g, k) { line(g, 'M0 14V-8', '#3A3560', 3.6); plate(g, 'M-5-8L-7-27 0-25-3-48 9-26 3-27 6-8Z', STEEL, [-6, -44, 7, -8]); line(g, 'M1-10L-1-20 3-24 0-36', k.a, 2.4); plate(g, rr(-7, -10, 14, 4, 1.5), k.trim, [0, -10, 0, -6]); flat(g, circ(0, 13, 3), k.a, 1); },
  nature(g, k) { line(g, 'M0 14V-8', '#5B3B26', 3.6); plate(g, 'M-3-8C-6-22-2-36 4-50 6-34 6-20 3-8Z', mix(k.a, STEEL, 0.45), [-4, -48, 5, -8]); for (const y of [-16, -25, -34]) { flat(g, poly(-4, y, -10, y - 5, -3.500, y - 5), k.a, 1); flat(g, poly(5, y - 3, 10, y - 9, 4, y - 8), k.a, 1); } plate(g, ell(0, -8, 7, 3), '#6B4A2C', [0, -11, 0, -5]); },
  earth(g, k) { line(g, 'M0 14V-26', '#5B3B26', 4); plate(g, poly(-13, -28, -9, -44, 11, -46, 15, -30, 8, -22, -8, -22), k.m, [-10, -44, 12, -22]); line(g, 'M-6-40L0-33-4-26M6-42L8-32', dark(k.m, 0.45), 1.5); gem(g, 1, -34, 5, k.a, 6); },
  water(g, k) { line(g, 'M0 14V-8', '#274A7A', 3.6); plate(g, 'M-3-8C-4-24 0-38 14-46 10-32 10-18 4-8Z', mix(k.a, STEEL, 0.5), [-3, -44, 10, -8]); line(g, 'M0-10C0-24 4-34 12-43', k.l, 1.6); plate(g, 'M-7-9C-3-6 4-6 8-10L6-5H-6Z', k.trim, [0, -10, 0, -5]); },
  light(g, k) { line(g, 'M0 15V-8', '#7A5E2E', 3.6); plate(g, poly(-4, -8, -4, -42, 0, -52, 4, -42, 4, -8), '#F3EBD2', [-4, -50, 5, -8], { d: 0.3 }); line(g, 'M0-10V-44', k.a, 1.8); plate(g, 'M-11-11L0-7 11-11 9-5H-9Z', TOK.brass, [0, -11, 0, -5]); flat(g, circ(0, -8, 3), k.l, 1); },
  shadow(g, k) { line(g, 'M0 20V-40', '#3A2A4A', 3.2); plate(g, 'M-1-42C12-48 26-38 28-22 20-32 10-35-1-32Z', STEEL, [0, -46, 24, -26]); line(g, 'M27-24C20-36 10-42 0-40', k.a, 1.8); gem(g, 0, -38, 4, k.a, 4); }
};
const SHIELD = {
  fire: 'M0-22L16-15C17 4 10 16 0 24-10 16-17 4-16-15Z', ice: poly(0, -26, 13, -12, 16, 6, 0, 26, -16, 6, -13, -12), volt: poly(-13, -22, 13, -22, 17, 0, 10, 22, -10, 22, -17, 0), nature: 'M0-24C14-22 19-8 17 4 14 16 6 22 0 25-6 22-14 16-17 4-19-8-14-22 0-24Z',
  earth: poly(-16, -22, 16, -22, 18, 12, 9, 24, -9, 24, -18, 12), water: 'M-15-18C-6-26 8-26 15-18 20-4 14 14 0 25-14 14-20-4-15-18Z', light: 'M0-25L18-17 15 9 0 24-15 9-18-17Z', shadow: 'M-12-24C-4-18 4-18 12-24 20-10 16 12 0 26-16 12-20-10-12-24Z'
};
function shield(g, k) { const d = SHIELD[k.el], b = [-14, -22, 12, 22]; g.save(); const s = 0.92 + k.star * 0.045; g.scale(s, s); plate(g, d, k.star >= 3 ? k.trim : dark(k.m, 0.2), b); g.save(); g.scale(0.82, 0.82); plate(g, d, k.el === 'light' ? '#E8DCB8' : k.c, b, { ink: 1 }); g.restore(); if (k.star >= 2) { line(g, 'M0-19V20M-13-2H13', rgba(k.trim, 0.9), 2.2); } glow(g, 0, 0, 15, k.glow, 0.5); motif(g, k, 0, 7, 0.95); if (k.star >= 4) for (const [x, y] of [[-11, -13], [11, -13], [0, 19]]) gem(g, x, y, 2.600, k.a, 6); g.restore(); }
function mace(g, k) { line(g, 'M0 8V-22', '#5B4630', 3.2); plate(g, circ(0, -26, 6.500), k.m, [-5, -31, 5, -20]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; flat(g, poly(Math.cos(a - 0.3) * 6, -26 + Math.sin(a - 0.3) * 6, Math.cos(a) * 10.500, -26 + Math.sin(a) * 10.500, Math.cos(a + 0.3) * 6, -26 + Math.sin(a + 0.3) * 6), k.trim, 0.8); } gem(g, 0, -26, 3, k.a); }
const BOWTYPE = { fire: 'bow', ice: 'xbow', volt: 'jav', nature: 'tube', earth: 'sling', water: 'bow', light: 'tube', shadow: 'bow' };
function ranged(g, k) { // drawn pointing right, grip at origin
  const t = BOWTYPE[k.el], w = 1 + k.star * 0.04; g.save(); g.scale(w, w);
  if (t === 'bow') { line(g, 'M-3-26L-6 0-3 26', rgba(k.l, 0.75), 1); const d = k.el === 'water' ? 'M-3-28C6-26 6-14 11-8 12-3 12 3 11 8 6 14 6 26-3 28L1 22C2 12 6 8 6 0 6-8 2-12 1-22Z' : k.el === 'shadow' ? 'M-6-30C8-24 4-10 12-6L8 0 12 6C4 10 8 24-6 30 2 18 0 10 4 0 0-10 2-18-6-30Z' : 'M-3-28C8-22 13-10 12 0 13 10 8 22-3 28L0 21C6 14 8 8 7 0 8-8 6-14 0-21Z'; plate(g, d, k.star >= 3 ? k.trim : mix('#6B4A2C', k.m, 0.4), [-3, -26, 10, 20]); gem(g, 9, 0, 3.500, k.a); line(g, 'M-6 0H20', '#D8C9A0', 1.5); flat(g, poly(20, -3, 28, 0, 20, 3), k.a, 0.8); }
  if (t === 'xbow') { plate(g, rr(-12, -3, 34, 6, 2), k.m, [0, -3, 0, 3]); plate(g, 'M12-20C20-10 20 10 12 20L10 14C14 6 14-6 10-14Z', k.a, [10, -18, 18, 14], { l: 0.6 }); line(g, 'M11-17L-2 0 11 17', '#E2F8FF', 1); flat(g, poly(16, -2, 34, 0, 16, 2), k.l, 0.9); plate(g, poly(-10, 3, -4, 3, -7, 12), dark(k.m, 0.3), [0, 3, 0, 12]); }
  if (t === 'jav') { line(g, 'M-20 0H26', k.trim, 3); plate(g, poly(22, -5, 42, 0, 22, 5, 27, 0), k.a, [22, -5, 38, 5], { l: 0.5 }); line(g, 'M4-4L8 4M9-4L13 4', k.a, 2); plate(g, poly(-20, 0, -26, -5, -22, 0, -26, 5), k.a, [-26, -5, -20, 5]); }
  if (t === 'tube') { const c = k.el === 'light' ? '#E8DCB8' : '#7A5A38'; plate(g, 'M-14-5H16L22-8V8L16 5H-14Z', c, [0, -7, 0, 7]); line(g, 'M-6-5V5M4-5V5M12-5V5', k.trim, 2); flat(g, ell(22, 0, 3, 7.500), '#0D121C', 1); glow(g, 22, 0, 10, k.glow, 0.9); plate(g, poly(-8, 5, -2, 5, -6, 13), dark(c, 0.3), [0, 5, 0, 13]); if (k.el === 'nature') { motif(g, k, 2, -5, 0.7); } else gem(g, 4, -7, 3.500, k.a); }
  if (t === 'sling') { g.save(); g.translate(6, 9).scale(0.82, 0.82); g.rotate(0.35); plate(g, 'M-3 15L3 16 8-1 19-15 14-19 5-9 1-23-5-21-1-2Z', '#C08A4E', [-4, -20, 16, 14], { ink: 1 }); plate(g, circ(-1, -23, 3.600), k.m, [-5, -27, 3, -19]); plate(g, circ(18, -18, 3.600), k.m, [14, -22, 22, -14]); line(g, 'M-1-22L6-24 18-18', '#F1E2BC', 1.6); plate(g, poly(1, -31, 9, -33, 13, -26, 9, -19, 1, -20, -2, -26), '#A8BCCA', [0, -32, 12, -19], { ink: 1 }); g.restore(); }
  g.restore();
}
function staff(g, k) { const h = 40 + k.star * 2; line(g, `M0 26V-${h - 6}`, k.star >= 3 ? k.trim : mix('#5B4630', k.m, 0.3), 3.2); g.save(); g.translate(0, -h); plate(g, 'M-8 4C-11-3-7-9 0-10 7-9 11-3 8 4L5 1C6-4 3-6 0-6-3-6-6-4-5 1Z', k.star >= 3 ? k.trim : k.m, [-8, -10, 8, 4]); motif(g, k, 0, -5, 0.8 + k.star * 0.05); glow(g, 0, -1, 15, k.glow, 0.85); gem(g, 0, 0, 5 + k.star * 0.4, k.a, 8); g.restore(); }
function dagger(g, k, back) { // eight blades that still differ when one pixel is two units wide
  const t = {
    fire: 'M-3-5C-8-10-7-15-4-17-9-20-7-25-2-26-3-31 1-35 4-38 3-32 8-28 6-23 3-20 9-16 7-11 3-5Z', ice: poly(-4, -5, -9, -12, -4, -14, -8, -23, -3, -23, 1, -39, 4, -23, 8, -20, 4, -14, 7, -9, 3, -5),
    volt: 'M-4-5L1-15-7-14 0-27-5-27 6-41 4-29 9-30 3-18 8-18 3-5Z', nature: 'M-2-5C-12-11-11-24 1-35 11-26 11-13 3-5Z', earth: poly(-6, -5, -8, -27, 2, -32, 9, -26, 8, -5),
    water: 'M-3-5C-7-17-1-31 16-34 9-28 7-22 8-14 7-9 4-5Z', light: poly(-2.500, -5, -2.500, -34, 0, -41, 2.500, -34, 2.500, -5), shadow: 'M-3-5C-16-12-17-30 0-38-6-28-3-18 6-14 5-9 3-5Z'
  }[k.el];
  g.scale(k.el === 'light' ? 1 : 0.8, 1); plate(g, t, back ? dark(STEEL, 0.3) : mix(STEEL, k.a, 0.3), [-6, -34, 6, -5]); line(g, k.el === 'earth' ? 'M0-8V-25' : 'M0-7V-24', k.a, 1.6);
  if (k.el === 'light') { plate(g, 'M-10-8C-10-2-5-1 0-1 5-1 10-2 10-8L6-6H-6Z', k.trim, [-8, -8, 8, -1]); } else plate(g, rr(-5, -6, 10, 3, 1), k.trim, [0, -6, 0, -3], { ink: 0.9 });
  line(g, 'M0-3V6', '#3A2A20', 3);
}
function tool(g, k) { // support implements
  const pole = (h) => line(g, `M0 26V-${h}`, k.star >= 3 ? k.trim : '#6B5236', 3);
  switch (k.el) {
    case 'fire': pole(30); plate(g, 'M-9-34H9L6-22H-6Z', TOK.brassD, [-8, -34, 8, -22]); glow(g, 0, -38, 16, k.glow, 0.9); motif(g, k, 0, -33, 1); break;
    case 'ice': pole(26); for (let i = -2; i <= 2; i++) { g.save(); g.translate(0, -24); g.rotate(i * 0.42); plate(g, poly(-3, 0, -2, -20, 0, -25, 2, -20, 3, 0), k.a, [-3, -24, 3, 0], { l: 0.6 }); g.restore(); } gem(g, 0, -24, 4, k.a); break;
    case 'volt': pole(28); plate(g, 'M-8-44V-34L-3-28H3L8-34V-44L4-42V-36H-4V-42Z', k.m, [-8, -44, 8, -28]); line(g, 'M-6-46L0-42 6-46', k.a, 2.2); glow(g, 0, -44, 12, k.glow, 0.8); break;
    case 'nature': line(g, 'M0 26C3 6-4-6 0-30', '#6B4A2C', 3.4); plate(g, 'M0-30C-12-32-14-42-10-46-2-44 1-38 0-30Z', k.a, [-10, -44, 0, -30]); plate(g, 'M0-30C10-34 14-44 8-50 1-46-1-38 0-30Z', k.a, [0, -48, 9, -30], { l: 0.5 }); flat(g, circ(0, -31, 3), k.l, 1); break;
    case 'earth': pole(26); plate(g, rr(-12, -40, 24, 15, 3), k.m, [-10, -40, 10, -26]); line(g, 'M-5-36V-29M-5-33H1M5-36L1-29', k.a, 1.8); break;
    case 'water': pole(24); plate(g, 'M-4-46H4V-38C12-34 12-24 0-22-12-24-12-34-4-38Z', '#CFE4F5', [-9, -44, 8, -22], { l: 0.6, d: 0.3 }); flat(g, 'M-9-32C-3-35 3-29 9-32 8-25-8-25-9-32Z', k.a); line(g, 'M-4-46H4', k.trim, 3); break;
    case 'light': pole(36); line(g, 'M0-36H12', k.trim, 2.6); plate(g, 'M7-32H17L19-18 12-13 5-18Z', TOK.brass, [6, -32, 18, -14]); glow(g, 12, -23, 18, k.glow, 1); flat(g, rr(8.500, -29, 7, 11, 2), k.l, 0.8); break;
    case 'shadow': pole(34); plate(g, 'M-9-24C-9-36-5-41 0-41 5-41 9-36 9-24L12-20H-12Z', mix(k.m, TOK.brass, 0.35), [-9, -40, 9, -20]); gem(g, 0, -29, 4, k.a, 4); flat(g, circ(0, -18, 2.600), k.trim, 1); break;
  }
}
function cape(g, k) { const w = 12 + k.star * 1.4, h = 40 + k.star * 2; plate(g, `M-6-4C-14 4-${w + 6} ${h - 14}-${w + 8} ${h - 6}L-${w - 2} ${h - 9}-${w - 6} ${h}-6 ${h - 7} 0 ${h - 2}C4 20 6 6 6-4Z`, dark(k.c, 0.1), [-w, 0, 4, h], { d: 0.55 }); line(g, `M-${w + 8} ${h - 6}L-${w - 2} ${h - 9}-${w - 6} ${h}-6 ${h - 7} 0 ${h - 2}`, k.trim, 1.6); if (k.star >= 4) { g.save(); g.globalAlpha = 0.8; motif(g, k, -8, h * 0.55, 0.6, 0.2); g.restore(); } }
function halo(g, k) { g.save(); glow(g, 0, 0, 40, k.glow, 0.35); line(g, circ(0, 0, 28), k.trim, 2.200); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * 6.283); if (i % 2) flat(g, poly(-3, -29, 0, -38, 3, -29), k.a); else flat(g, poly(0, -34, 3.500, -29, 0, -24, -3.500, -29), k.a); g.restore(); } g.restore(); }
function quiver(g, k) { plate(g, poly(-5, -14, 5, -16, 4, 12, -4, 12), mix('#5B4630', k.c, 0.3), [-5, -14, 4, 12]); for (const x of [-3, 0, 3]) { line(g, `M${x}-14V-23`, '#D8C9A0', 1.4); flat(g, poly(x - 2, -22, x, -28, x + 2, -22), k.a, 0.7); } }
function scarf(g, k) { plate(g, 'M4-4C-4-8-12-6-20-1-26 2-31 0-36 3-28 7-20 7-13 5-7 4-2 4 4 3Z', k.a, [-20, -6, 0, 6]); }
export const UNIT_JOINTS = { hip: [0, -24] };
export function unitParts(key, star) {
  const [role, el] = key.split(':');
  {
    const k = kit(el, star), robe = role === 'mage' || role === 'support', L = []; const add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o });
    if (star >= 5) add('halo', [-2, -58], [-42, -42, 42, 42], g => halo(g, k));
    if (star >= 3) add('cape', [-4, -48], [-34, -8, 10, 56], g => cape(g, k)); else if (role === 'assassin') add('cape', [-4, -46], [-40, -12, 10, 12], g => scarf(g, k));
    if (role === 'archer') add('pack', [-10, -40], [-9, -32, 9, 16], g => { g.rotate(-0.35); quiver(g, k); });
    // far arm with its implement
    add('armB', [8, -45], [-16, -48, 34, 34], g => { if (role === 'guard') { g.save(); g.translate(2, 18); g.rotate(0.35); mace(g, k); g.restore(); } if (role === 'assassin') { g.save(); g.translate(1, 19); g.rotate(2.15); dagger(g, k, true); g.restore(); } sleeve(g, k, role, true); if (role === 'mage') { g.save(); g.translate(5, 20); g.rotate(-0.15); plate(g, 'M-7-6H5V6H-7Z', k.c, [-7, -6, 5, 6]); line(g, 'M-7-6V6', k.trim, 2); flat(g, circ(-1, 0, 2), k.a); g.restore(); } });
    if (!robe) { add('legB', [5, -24], [-9, -4, 14, 27], g => leg(g, k, role, true)); add('legF', [-5, -24], [-9, -4, 14, 27], g => leg(g, k, role, false)); }
    else { add('legB', [4, -8], [-9, -4, 14, 12], g => plate(g, 'M-4-2H4L8 8H-4Z', dark(k.m, 0.35), [-4, 0, 6, 8])); add('legF', [-4, -8], [-9, -4, 14, 12], g => plate(g, 'M-4-2H4L8 8H-4Z', dark(k.m, 0.1), [-4, 0, 6, 8])); }
    add('torso', [0, -24], [-22, -36, 22, 28], g => TORSO[role](g, k));
    add('head', [1, -51], [-32, -58, 28, 12], g => HEAD[role](g, k));
    const wz = 0.88 + star * 0.05; // the weapon grows with the stars
    add('armF', [-8, -45], [-34, -72, 58, 66], g => {
      if (role === 'warrior') { sleeve(g, k, role); g.save(); g.translate(2, 19); g.rotate(0.98); g.scale(wz, wz); WAR[el](g, k); g.restore(); plate(g, circ(1.500, 19, 4.200), k.m, [-2, 16, 5, 23]); }
      else if (role === 'guard') { sleeve(g, k, role); g.save(); g.translate(17, 14); g.scale(wz, wz); shield(g, k); g.restore(); }
      else if (role === 'archer') { g.save(); g.translate(14, 8); g.scale(wz, wz); ranged(g, k); g.restore(); plate(g, 'M-4-2C-3 5 3 9 13 10L14 5C8 4 4 1 4-3Z', k.c, [-4, -2, 12, 10]); plate(g, circ(14, 8, 3.800), k.m, [11, 5, 17, 11]); }
      else if (role === 'mage') { g.save(); g.translate(26, 13); g.rotate(0.13); g.scale(wz, wz); staff(g, k); g.restore(); sleeveF(g, k); }
      else if (role === 'support') { g.save(); g.translate(26, 13); g.rotate(0.1); g.scale(wz, wz); tool(g, k); g.restore(); sleeveF(g, k); }
      else { sleeve(g, k, role); g.save(); g.translate(2, 20); g.rotate(1.05); g.scale(wz, wz); dagger(g, k); g.restore(); }
      if (star >= 2 || role === 'guard' || role === 'warrior') pauldron(g, k, role);
    });
    if (star >= 4) for (let i = 0; i < star - 2; i++) add('sh' + i, [[-24, -66], [24, -72], [-30, -38]][i], [-7, -9, 7, 9], g => { glow(g, 0, 0, 7, k.glow, 0.6); gem(g, 0, 0, 4, k.a, 4); });
    return L;
  }
}
function sleeveF(g, k) { plate(g, 'M-5-3C-6 7 6 16 20 18L23 10C14 8 6 3 4-3Z', k.c, [-5, -2, 12, 18]); line(g, 'M20 18L23 10', k.trim, 2.2); plate(g, circ(26, 13, 4), k.m, [15, 10, 21, 17]); }
const E = { out: t => 1 - (1 - t) * (1 - t), io: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 };
export function unitPose(role, anim, t, a, walk, star, face) {
  const s = Math.sin(t * 2.3), P = {}, robe = role === 'mage' || role === 'support', R = { x: 0, y: 0, r: 0, sx: face, sy: 1, parts: P };
  P.torso = { y: s * 0.5 }; P.head = { y: s * 0.9, r: s * 0.015 }; P.armF = { y: s * 0.7, r: s * 0.03 }; P.armB = { y: s * 0.6, r: -s * 0.03 }; P.legF = {}; P.legB = {}; P.cape = { r: 0.04 + s * 0.05, y: s * 0.5 }; P.pack = { y: s * 0.5 }; P.halo = { r: t * 2.3 / 8, y: s };
  for (let i = 0; i < 3; i++) P['sh' + i] = { y: Math.sin(t * 2.3 + i * 2.1) * 4, r: Math.sin(t * 2.3 + i) * 0.4 + i };
  if (role === 'assassin') { P.torso.r = 0.12; P.head.x = 3; P.head.y += 2; P.armF.r += 0.1; }
  if (anim === 'walk' || anim === 'run') { const p = walk / (anim === 'run' ? 11 : 8.5), q = Math.sin(p); P.legF.r = q * (robe ? 0.25 : 0.55); P.legB.r = -q * (robe ? 0.25 : 0.55); if (robe) { P.legF.x = q * 3; P.legB.x = -q * 3; } R.y = -Math.abs(Math.cos(p)) * 2.6; P.torso.r = (P.torso.r || 0) + 0.07; P.head.r += 0.03; P.armF.r += -q * 0.16; P.armB.r += q * 0.3; P.cape.r += 0.22 + Math.abs(q) * 0.08; }
  if (anim === 'atk' && a >= 0) {
    if (role === 'warrior' || role === 'assassin') { const w = a < 0.45 ? E.out(a / 0.45) : 0, h = a >= 0.45 ? E.out(Math.min(1, (a - 0.45) / 0.18)) : 0, r = a > 0.63 ? 1 - (a - 0.63) / 0.37 : 1; const big = role === 'warrior' ? 1 : 0.7; P.armF.r = a < 0.45 ? -1.7 * w * big : (-1.7 + 2.7 * h) * big * r; P.torso.r = (a < 0.45 ? -0.16 * w : (-0.16 + 0.42 * h) * r); P.head.x = P.torso.r * 14; P.armF.x = P.torso.r * 10; R.x = face * (a < 0.45 ? -3 * w : (-3 + 13 * h) * r); if (role === 'assassin') P.armB.r = -P.armF.r * 0.9; }
    else if (role === 'guard') { const h = a < 0.45 ? -E.out(a / 0.45) * 0.4 : E.out(Math.min(1, (a - 0.45) / 0.15)) * (a > 0.6 ? 1 - (a - 0.6) / 0.4 : 1); R.x = face * h * 12; P.armB.r = -h * 1.6; P.torso.r = h * 0.12; P.armF.x = h * 5; }
    else if (role === 'archer') { const w = a < 0.45 ? E.out(a / 0.45) : Math.max(0, 1 - (a - 0.45) / 0.12), k = a >= 0.45 ? Math.max(0, 1 - (a - 0.45) / 0.35) : 0; P.armB.x = -10 * w; P.armB.r = 0.7 * w; P.torso.r = -0.08 * w; P.armF.x = -4 * k; P.armF.r = -0.1 * k; R.x = -face * 2 * k; }
    else { const w = a < 0.45 ? E.io(a / 0.45) : Math.max(0, 1 - (a - 0.45) / 0.5); P.armF.r = (a < 0.45 ? -0.35 * w : 0.45 * w); P.armF.y -= 5 * w; P.armB.r = -0.8 * w; P.torso.r = (a < 0.45 ? -0.06 : 0.08) * w; }
  }
  if (anim === 'skill' && a >= 0) { const w = a < 0.42 ? E.out(a / 0.42) : Math.max(0, 1 - (a - 0.42) / 0.55); R.y = -7 * w; P.armF.r = (a < 0.42 ? -1.1 : 0.9) * w * (robe || role === 'archer' ? 0.35 : 1); P.armB.r = -1.2 * w; P.torso.r = (a < 0.42 ? -0.14 : 0.12) * w; P.head.r -= 0.1 * w; P.legF.r = 0.25 * w; P.legB.r = -0.25 * w; P.cape.r += 0.3 * w; P.halo.s = 1 + 0.25 * w; if (role === 'guard') P.armF.x = 8 * w; }
  if (anim === 'stun') { R.r = Math.sin(t * 9) * 0.05; P.head.r = Math.sin(t * 9 + 1) * 0.14; P.armF.r = 0.25; P.armB.r = 0.2; }
  if (P.torso.r) { const r = P.torso.r; P.head.x = (P.head.x || 0) + r * 26; P.armF.x = (P.armF.x || 0) + r * 20; P.armB.x = (P.armB.x || 0) + r * 20; P.cape.x = r * 20; P.pack.x = r * 18; }
  return R;
}
export { motif };
