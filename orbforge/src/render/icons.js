// Icons for orbs, modules, passives, achievements and portraits, painted at their final pixel size.
import { EL, ELEMENTS } from '../data/elements.js';
import { ORB_BY_ID } from '../data/orbs.js';
import { MOD_BY_ID, FAMILY_C } from '../data/mods.js';
import { PASSIVE_BY_ID, PASSIVE_C } from '../data/passives.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { plate, flat, line, glow, gem, poly, circ, rr, lite, dark, mix, col } from './gfx.js';
import { Pix } from './pix.js';
import { COL, INK, WHITE, tone, snap } from './pal.js';
import { putGlyph, glyphBits } from './glyphs.js';
import { unitPix, enemyPix } from './sprites.js';

// [main glyph, badge glyph] - every pair is unique inside its table (checked by the registry test)
export const MOD_ICON = { M09: ['crystal', 'plus'], M10: ['crystal', 'ring'], M11: ['bolt', 'plus'], M12: ['wave', 'crystal'], M13: ['boot', 'bolt'], M14: ['hammer', 'bolt'], M15: ['gear', 'bolt'], M16: ['drop', 'bolt'], M17: ['battery', 'bolt'], M18: ['battery', 'plus'], M19: ['bag', 'bolt'], M20: ['tri', 'crystal'], M21: ['left', 'minus'], M22: ['right', 'minus'], M23: ['spring', 'up'], M24: ['wave', 'down'], M25: ['magnet', 'plus'], M26: ['magnet', 'minus'], M27: ['down', 'right'], M28: ['gear', 'right'], M29: ['wall', 'down'], M30: ['wall', 'minus'], M31: ['split', 'orb'], M32: ['split', 'swap'], M33: ['loop', 'up'], M34: ['up', 'orb'], M35: ['spring', 'loop'], M36: ['ring', 'split'], M37: ['chain', 'bolt'], M38: ['chain', 'orb'], M39: ['drop', 'loop'], M40: ['heart', 'orb'], M49: ['lens', 'plus'], M50: ['target', 'crystal'], M51: ['bag', 'gear'], M52: ['lock', 'star'], M53: ['eye', 'coin'], M54: ['hammer', 'arkana'], M55: ['key', 'guard'], M56: ['key', 'archer'], M57: ['key', 'mage'], M58: ['dots', 'swap'], M59: ['merge', 'bolt'], M60: ['crown', 'bolt'] };
ELEMENTS.forEach((e, i) => { MOD_ICON['M0' + (i + 1)] = ['crystal', e]; MOD_ICON['M' + (41 + i)] = [e, 'ring']; });
export const PAS_ICON = {
  P001: ['orb', 'coin'], P002: ['coin', 'up'], P003: ['skull', 'coin'], P004: ['crown', 'coin'], P005: ['bag', 'coin'], P006: ['guard', 'coin'], P007: ['bag', 'minus'], P008: ['refresh', 'coin'], P009: ['coin', 'plus'], P010: ['orb', 'minus'],
  P011: ['down', 'bolt'], P012: ['boot', 'bolt'], P013: ['hourglass', 'bolt'], P014: ['up', 'bolt'], P015: ['crystal', 'bolt'], P016: ['home', 'bolt'], P017: ['home', 'plus'], P018: ['orb', 'bolt'], P019: ['hammer', 'bolt'], P020: ['loop', 'bolt'],
  P021: ['target', 'orb'], P022: ['minus', 'plus'], P023: ['spring', 'orb'], P024: ['hammer', 'wing'], P025: ['wave', 'orb'], P026: ['magnet', 'orb'], P027: ['gear', 'right'], P028: ['heart', 'orb'], P029: ['split', 'bolt'], P030: ['loop', 'plus'],
  P031: ['fire', 'crystal'], P032: ['ice', 'crystal'], P033: ['volt', 'crystal'], P034: ['nature', 'crystal'], P035: ['earth', 'crystal'], P036: ['water', 'crystal'], P037: ['light', 'crystal'], P038: ['shadow', 'crystal'], P039: ['lens', 'crystal'], P040: ['diamond', 'up'],
  P041: ['bag', 'plus'], P042: ['merge', 'coin'], P043: ['merge', 'arkana'], P044: ['star', 'coin'], P045: ['star', 'heart'], P046: ['merge', 'bolt'], P047: ['swap', 'coin'], P048: ['flag', 'plus'], P049: ['hex', 'bag'], P050: ['star', 'plus'],
  P051: ['guard', 'heart'], P052: ['guard', 'guard'], P053: ['warrior', 'up'], P054: ['warrior', 'bolt'], P055: ['archer', 'right'], P056: ['archer', 'target'], P057: ['mage', 'hourglass'], P058: ['mage', 'ring'], P059: ['assassin', 'boot'], P060: ['support', 'heart'],
  P061: ['fire', 'up'], P062: ['ice', 'down'], P063: ['volt', 'chain'], P064: ['nature', 'skull'], P065: ['earth', 'guard'], P066: ['water', 'up'], P067: ['light', 'guard'], P068: ['shadow', 'heart'], P069: ['swap', 'hourglass'], P070: ['swap', 'bolt'],
  P071: ['heart', 'plus'], P072: ['heart', 'hammer'], P073: ['wall', 'guard'], P074: ['wall', 'close'], P075: ['heart', 'guard'], P076: ['crown', 'guard'], P077: ['skull', 'guard'], P078: ['support', 'refresh'], P079: ['flag', 'guard'], P080: ['hourglass', 'guard'],
  P081: ['skull', 'arkana'], P082: ['crown', 'arkana'], P083: ['gear', 'arkana'], P084: ['up', 'arkana'], P085: ['hex', 'arkana'], P086: ['bag', 'arkana'], P087: ['tri', 'bolt'], P088: ['square', 'bolt'], P089: ['gear', 'star'], P090: ['swap', 'gear'],
  P091: ['star', 'home'], P092: ['warrior', 'plus'], P093: ['hex', 'heart'], P094: ['boot', 'plus'], P095: ['flag', 'wall'], P096: ['trophy', 'coin'], P097: ['crown', 'heart'], P098: ['bolt', 'coin'], P099: ['heart', 'lock'], P100: ['swap', 'orb']
};
export const ACH_ICON = { bestWave: ['flag', 'up'], runsDone: ['play', 'check'], merges: ['merge', 'plus'], maxOrbsCast: ['orb', 'plus'], unitsFound: ['book', 'guard'], orbsTotal: ['orb', 'orb'], bossKinds: ['crown', 'skull'], tier3Kinds: ['gear', 'up'], star2Made: ['star', 'merge'], star3Made: ['star', 'up'], star4Made: ['star', 'plus'], star5Made: ['star', 'crown'], star4Kinds: ['star', 'book'], runStar4: ['star', 'play'], runStar5: ['crown', 'star'], star5Kinds: ['crown', 'book'], win_easy: ['trophy', 'drop'], win_normal: ['trophy', 'guard'], win_hard: ['trophy', 'warrior'], win_nightmare: ['trophy', 'skull'], win_cataclysm: ['trophy', 'fire'], forgeWins: ['hammer', 'trophy'], forgesOpen: ['hammer', 'key'], mastery: ['book', 'star'] };

const FAM_SHAPE = { crystal: poly(20, 1, 37, 11, 37, 29, 20, 39, 3, 29, 3, 11), energy: circ(20, 20, 18.5), geometry: rr(2, 2, 36, 36, 5), cycle: poly(12, 1.5, 28, 1.5, 38.5, 12, 38.5, 28, 28, 38.5, 12, 38.5, 1.5, 28, 1.5, 12), fusion: 'M20 1C31 6 39 9 39 20 39 31 31 34 20 39 9 34 1 31 1 20 1 9 9 6 20 1Z', tactic: 'M3 4H37V22C37 31 29 36 20 39.5 11 36 3 31 3 22Z' };
const iconC = (n, fall) => EL[n] ? EL[n].c : fall;
// glyph in the middle of a frame: 7, 12 or 24 pixels, never stretched. The large cut is the 12 pixel drawing with its corners rounded off
const twice = new Map();
function doubled(name) { let o = twice.get(name); if (o) return o; const b = glyphBits(name), at = (x, y) => x >= 0 && y >= 0 && x < 12 && y < 12 && b[y * 12 + x] ? 1 : 0; o = new Uint8Array(576); for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const p = at(x, y), u = at(x, y - 1), r = at(x + 1, y), l = at(x - 1, y), d = at(x, y + 1), Q = [p, p, p, p]; if (l === u && l !== d && u !== r) Q[0] = u; if (u === r && u !== l && r !== d) Q[1] = r; if (d === l && d !== r && l !== u) Q[2] = l; if (r === d && r !== u && d !== l) Q[3] = d; for (let i = 0; i < 4; i++) o[(y * 2 + (i >> 1)) * 24 + x * 2 + (i & 1)] = Q[i]; } twice.set(name, o); return o; }
export function midGlyph(g, name, cx, cy, c, room, o = {}) {
  if (room >= 26) { const b = doubled(name), v = snap(c), x0 = Math.round(cx) - 12, y0 = Math.round(cy) - 12, on = (x, y) => x >= 0 && y >= 0 && x < 24 && y < 24 && b[y * 24 + x]; for (let y = -1; y < 25; y++) for (let x = -1; x < 25; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.set(x0 + x, y0 + y, INK, 1); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (on(x, y)) { const t = !on(x, y - 1) || (!on(x - 1, y) && y < 16) ? 1 : !on(x, y + 1) || !on(x + 1, y) ? -1 : y > 15 ? -0 : 0; g.set(x0 + x, y0 + y, tone(v, t), 1); } return; }
  const small = room < 14; putGlyph(g, name, Math.round(cx - (small ? 3.5 : 6)), Math.round(cy - (small ? 3.5 : 6)), c, { small, ink: o.ink === undefined ? 1 : o.ink, relief: 1 });
}
function badge(g, n, c, size) { // small seal in the lower right corner
  const r = 6, x = size - r - 1, y = size - r - 1, d = snap(dark(c, 0.55)); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = i * i + j * j; if (q <= 38) g.set(x + i, y + j, q > 27 ? INK : i + j < -5 ? tone(d, 1) : d, 1); } putGlyph(g, n, x - 3, y - 3, lite(c, 0.7), { small: 1 });
}
const frameBox = (g, n, fn) => { g.save(); g.scale(n / 40, n / 40); fn(); g.restore(); };
function drawMod(g, id, n, tier) {
  const m = MOD_BY_ID[id], [a, b] = MOD_ICON[id], c = FAMILY_C[m.fam], ac = iconC(a, iconC(b, c)), S = FAM_SHAPE[m.fam], rim = tier > 2 ? '#EAC35E' : tier > 1 ? lite(c, 0.45) : c;
  frameBox(g, n, () => { plate(g, S, rim, 0, { ink: 0 }); g.translate(20, 20).scale(0.84, 0.84).translate(-20, -20); flat(g, S, dark(rim, 0.6)); g.translate(20, 20).scale(0.93, 0.93).translate(-20, -20); plate(g, S, mix('#24344C', c, 0.2), 0, { ink: 0, l: 0.2, d: 0.2 }); }); g.outline(); midGlyph(g, a, n / 2 - (n < 34 ? 1 : 2), n / 2 - (n < 34 ? 1 : 2), lite(ac, 0.3), n * 0.66); if (n >= 22) badge(g, b, iconC(b, c), n);
  for (let i = 0; i < tier; i++) { const x = 2 + i * 4, y = n - 3; for (const [q, w, t] of [[0, -1, 1], [-1, 0, 1], [0, 0, 0], [1, 0, 0], [0, 1, -1]]) g.set(x + q, y + w, tone(snap('#EAC35E'), t), 1); for (const [q, w] of [[0, -2], [-1, -1], [1, -1], [-2, 0], [2, 0], [-1, 1], [1, 1], [0, 2]]) if (!g.keepAt(x + q, y + w)) g.set(x + q, y + w, INK, 1); }
}
function drawPassive(g, id, n) {
  const p = PASSIVE_BY_ID[id], [a, b] = PAS_ICON[id], c = PASSIVE_C[p.fam], ac = iconC(a, c), k = p.fx && p.max === 1 ? 8 : 6, pts = []; for (let i = 0; i < 48; i++) { const t = i / 48 * 6.283 - 1.571, r = i % (48 / k) < 2 || i % (48 / k) === 48 / k - 1 ? 19.6 : 17.4; pts.push(20 + Math.cos(t) * r, 20 + Math.sin(t) * r); }
  frameBox(g, n, () => { plate(g, poly(...pts), k > 6 ? '#EAC35E' : '#CE993F', 0, { ink: 0 }); flat(g, circ(20, 20, 15.2), INK); flat(g, circ(20, 20, 14.2), dark(c, 0.75)); glow(g, 16, 14, 17, c, 0.5); }); g.outline(); midGlyph(g, a, n / 2 - (n < 34 ? 0.6 : 1), n / 2 - (n < 34 ? 0.6 : 1), lite(ac, 0.4), n * 0.64); badge(g, b, iconC(b, c), n);
}
function drawAch(g, stat, n, lvl, on) { const [a, b] = ACH_ICON[stat], c = on ? ['#B87D4A', '#B9C6D2', '#EAC35E', '#8FE3F0', '#D9A8FF'][Math.min(4, lvl)] : '#4A5868'; frameBox(g, n, () => { plate(g, 'M20 1L37 8V23C37 31 29 36 20 39 11 36 3 31 3 23V8Z', c, 0, { ink: 0 }); flat(g, 'M20 5.5L32.5 10.5V22.5C32.5 28.5 27 32.5 20 35 13 32.5 7.5 28.5 7.5 22.5V10.5Z', on ? '#1B2942' : '#151C2B'); }); g.outline(); midGlyph(g, a, n / 2, n / 2 - 1, on ? lite(c, 0.3) : '#6F8093', n * 0.62); if (n >= 20) badge(g, b, c, n); }
// ---------- orbs ----------
const FACE = { // what makes each orb unmistakable; painted on a ball of radius 10
  normal: g => line(g, 'M-10 2C-4 6 4 6 10 2', '#6FA6B4', 1.8), heavy: g => { line(g, 'M-10-3H10M-10 4H10M0-10V-3M-5 4V10M5 4V10', '#46525F', 1.8); for (const x of [-6, 0, 6]) flat(g, circ(x, 0.5, 1.2), '#D7DEE6'); }, echo: g => { for (const q of [3, 6, 9]) line(g, circ(2, 2, q), '#0C4A40', 1.2); },
  ghost: g => { flat(g, circ(-3, -1, 2), '#2B2350'); flat(g, circ(4, -1, 2), '#2B2350'); line(g, 'M-3 5H4', '#2B2350', 1.6); }, magnetic: g => { line(g, 'M-5-6V1C-5 7 5 7 5 1V-6', '#5E1F28', 4.4); line(g, 'M-5-6V-3M5-6V-3', '#F2E9EA', 4.4, 'butt'); }, fire: g => { flat(g, 'M-7 10C-9 2-3-1-1-8 4-4 3 0 6 0 8 4 8 8 6 10Z', '#FFD27A'); flat(g, 'M-3 10C-4 5 0 4 0 0 3 3 4 7 3 10Z', '#FFF3C9'); },
  prismatic: g => ['#FF7A3C', '#F2CF3B', '#77C455', '#7FC4F2', '#B45CC9'].forEach((e, i) => { const a = i * 1.257 - 1.2; flat(g, poly(0, 0, Math.cos(a) * 14, Math.sin(a) * 14, Math.cos(a + 0.63) * 14, Math.sin(a + 0.63) * 14, Math.cos(a + 1.257) * 14, Math.sin(a + 1.257) * 14), e); }), chaos: g => { flat(g, 'M0-10C8-6 6 0 0 0-6 0-8 6 0 10-12 10-12-10 0-10Z', '#3B1650'); flat(g, circ(0, -5, 1.8), '#3B1650'); flat(g, circ(0, 5, 1.8), '#F4C9FF'); },
  frost: g => { for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * 1.047); line(g, 'M0-8V8', '#FFFFFF', 1.4); g.restore(); } }, surge: g => flat(g, 'M2-9L-6 1H-1L-3 9 6-2H1Z', '#6B4C00'), anchor: g => { line(g, 'M0-7V7M-4-3H4M-6 2C-5 7 5 7 6 2', '#4A3512', 1.9); }, twin: g => { line(g, 'M-3-10C3-4-3 4 3 10', '#22551F', 1.8); flat(g, circ(-4.5, 0, 1.8), '#22551F'); flat(g, circ(4.5, 0, 1.8), '#22551F'); }
};
export function drawOrb(g, id, x, y, r) { // centre and radius in pixels
  const o = ORB_BY_ID[id], c = o.c; g.save(); g.translate(x, y); g.scale(r / 10, r / 10); plate(g, circ(0, 0, 10), c, 0, { ink: 0, l: 0.5, d: 0.35, round: 1 }); if (r >= 5.5 && FACE[o.key]) { g.clip(circ(0, 0, 9.6)); FACE[o.key](g); } else if (r >= 3 && o.key !== 'normal') flat(g, circ(1.5, 2, 3.4), dark(c, 0.55)); g.restore();
  const a = Math.round(x - r * 0.45), b = Math.round(y - r * 0.5); g.set(a, b, WHITE, 1); if (r >= 3) g.set(a - 1, b + 1, tone(snap(c), 2), 1), g.set(a + 1, b, r >= 5 ? WHITE : tone(snap(c), 2), 1);
}
// ---------- one entry for every kind of icon: n x n pixels ----------
export function iconPix(kind, id, n, x = 0) {
  const g = new Pix(n, n), m = n / 2; switch (kind) {
    case 'mod': drawMod(g, id, n, x || 1); break; case 'passive': drawPassive(g, id, n); break; case 'ach': drawAch(g, id, n, x & 15, x > 15); break; case 'orb': drawOrb(g, id, m, m, m - 2); g.outline(); break;
    case 'unit': case 'bust': return portrait(k => unitPix(id, x || 1, k), n, kind === 'bust' ? 0.5 : Math.min(0.54, n / 98), kind === 'bust'); case 'enemy': { const b = ENEMY_BY_ID[id].tier === 'boss', el = ENEMY_BY_ID[id].tier === 'elite'; return n < 34 && !b ? portrait(k => enemyPix(id, 1, k), n, el ? 0.4 : 0.46, true, true) : portrait(k => enemyPix(id, 1, k), n, Math.min(b ? 0.56 : 0.54, n / (b ? 205 : el ? 130 : 96)), false); }
    case 'glyph': if (n >= 24) midGlyph(g, id, m, m, x || '#E8EEF2', 26, { ink: 0 }); else { const small = n < 12, t = tone(snap(x || '#E8EEF2'), 0); putGlyph(g, id, small ? n - 7 >> 1 : n - 12 >> 1, small ? n - 7 >> 1 : n - 12 >> 1, t, { small, relief: 1 }); } break;
    case 'gold': frameBox(g, n, () => { plate(g, circ(20, 20, 17.5), '#EAC35E', 0, { ink: 0, l: 0.4 }); line(g, circ(20, 20, 11), '#A8742C', 3); flat(g, rr(17, 13, 6, 14, 1), '#A8742C'); }); g.outline(); break;
    case 'arkana': frameBox(g, n, () => gem(g, 20, 20, 18, '#9B70E6', 4)); g.outline(); break;
    case 'el': { const c = EL[id].c; frameBox(g, n, () => { plate(g, circ(20, 20, 18), c, 0, { ink: 0 }); flat(g, circ(20, 20, n > 17 ? 14.5 : 15), dark(c, 0.85)); }); g.outline(); midGlyph(g, id, m, m, lite(c, 0.45), n > 17 ? 14 : 10, { ink: 0 }); break; }
    case 'role': frameBox(g, n, () => { const S = 'M2 2H38V22C38 31 29 36 20 39 11 36 2 31 2 22Z'; plate(g, S, '#7FA9CC', 0, { ink: 0 }); g.translate(20, 19).scale(0.8, 0.8).translate(-20, -19); flat(g, S, '#24405F'); }); g.outline(); midGlyph(g, id, m, m - 0.5, '#EAF2F7', n > 17 ? 14 : 10, { ink: 0 }); break;
    default: throw new Error('icon ' + kind);
  } return g;
}
function portrait(make, n, k, head, foe) { // whole figure standing on the lower edge, or head and shoulders
  let r = make(k), p = r.pix; if (!head) { let i = 0; while ((p.w > n + 2 || p.h > n + 2) && i++ < 6) { k *= Math.min(n / p.w, n / p.h) * 0.99; r = make(k); p = r.pix; } } const g = new Pix(n, n); let X = Math.round(n / 2 - r.ox), Y = n - p.h; if (head) { Y = Math.max(0, Math.min(2, n - p.h)); let a = p.w, b = 0; for (let y = 0; y < Math.min(p.h, n * 0.62); y++) for (let x = 0; x < p.w; x++) if (p.p[y * p.w + x]) { a = Math.min(a, x); b = Math.max(b, x); } if (p.w > n) X = foe ? Math.round(Math.min(1, n / 2 - r.ox)) : Math.round(n / 2 - (a + b) / 2 * 0.5 - r.ox * 0.5); X = Math.max(n - p.w, Math.min(0, X)); if (p.w <= n) X = n - p.w >> 1; } else { X = Math.max(Math.min(0, n - p.w), Math.min(Math.max(0, n - p.w), X)); } g.stamp(p, X, Y); return g;
}
// final pixel size for a wanted size (in interface pixels, 8 to the rem)
export function iconN(kind, want) { const n = Math.round(want); if (kind === 'glyph') return n < 11 ? 7 : n < 21 ? 12 : 24; if (kind === 'el' || kind === 'role') return n < 13 ? 11 : n < 17 ? 13 : 18; if (kind === 'gold' || kind === 'arkana') return n < 12 ? 11 : 13; if (kind === 'mod' || kind === 'passive' || kind === 'ach') return n < 20 ? 18 : n < 40 ? Math.max(24, Math.min(30, n)) : n; return Math.max(12, n); }
const cache = new Map(), key = (kind, id, n, x) => `${kind}|${id}|${n}|${x}`;
export function iconCanvas(kind, id, n = 24, x = 0) { const k = key(kind, id, n, x); let c = cache.get(k); if (!c) { c = iconPix(kind, id, n, x).canvas(); c.url = null; cache.set(k, c); if (cache.size > 900) cache.delete(cache.keys().next().value); } return c; }
export const url = c => c.url || (c.url = c.toDataURL());
export const hasIcon = (kind, id, n = 24, x = 0) => cache.has(key(kind, id, n, x));
export const iconUrl = (kind, id, n, x) => url(iconCanvas(kind, id, n, x));
export const clearIcons = () => cache.clear();
export { COL, col };
