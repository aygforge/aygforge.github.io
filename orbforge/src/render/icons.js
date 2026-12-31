// Icons for orbs, modules, passives, achievements and portraits. Everything is composed from the in-house glyph set.
import { EL, ELEMENTS } from '../data/elements.js';
import { ORB_BY_ID } from '../data/orbs.js';
import { MOD_BY_ID, FAMILY_C } from '../data/mods.js';
import { PASSIVE_BY_ID, PASSIVE_C } from '../data/passives.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { plate, flat, line, glow, gem, poly, circ, rr, lite, dark, mix, rgba, glyph, mk, P } from './gfx.js';
import { unitRig, unitPose } from './units.js';
import { enemyRig, enemyPose } from './foes.js';
import { drawRig } from './rig.js';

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

const FAM_SHAPE = { crystal: poly(20, 1, 37, 11, 37, 29, 20, 39, 3, 29, 3, 11), energy: circ(20, 20, 18.500), geometry: rr(2, 2, 36, 36, 5), cycle: poly(12, 1.500, 28, 1.500, 38.500, 12, 38.500, 28, 28, 38.500, 12, 38.500, 1.500, 28, 1.500, 12), fusion: 'M20 1C31 6 39 9 39 20 39 31 31 34 20 39 9 34 1 31 1 20 1 9 9 6 20 1Z', tactic: 'M3 4H37V22C37 31 29 36 20 39.500 11 36 3 31 3 22Z' };
const iconC = (n, fall) => EL[n] ? EL[n].c : fall;
function badge(g, n, c) { flat(g, circ(31, 31, 8.400), '#0B111B', 1.2); flat(g, circ(31, 31, 7.200), dark(c, 0.35)); glyph(g, n, 31, 31, 10.500, '#FFFFFF'); }
export function drawMod(g, id, tier = 1) { // 40x40 box
  const m = MOD_BY_ID[id], [a, b] = MOD_ICON[id], c = FAMILY_C[m.fam], ac = iconC(a, iconC(b, c)); plate(g, FAM_SHAPE[m.fam], mix('#2A3B4E', c, 0.22), [6, 2, 32, 38], { d: 0.4 }); line(g, FAM_SHAPE[m.fam], c, 1.6); if (tier > 1) { g.save(); g.translate(20, 20); g.scale(0.86, 0.86); g.translate(-20, -20); line(g, FAM_SHAPE[m.fam], tier > 2 ? '#FFE9A6' : lite(c, 0.45), tier > 2 ? 2 : 1.2); g.restore(); } glyph(g, a, 18.500, 18, 22, lite(ac, 0.35), { ink: 1.5 }); badge(g, b, iconC(b, c)); for (let i = 0; i < tier; i++) flat(g, poly(6 + i * 6, 36, 8.500 + i * 6, 32.500, 11 + i * 6, 36, 8.500 + i * 6, 39.500), '#FFE9A6', 0.8);
}
export function drawPassive(g, id) {
  const p = PASSIVE_BY_ID[id], [a, b] = PAS_ICON[id], c = PASSIVE_C[p.fam], ac = iconC(a, c); const s = p.fx && p.max === 1 ? 8 : 6; const pts = []; for (let i = 0; i < 24; i++) { const r = i % (24 / s) === 0 ? 19.500 : 17.500, t = i / 24 * 6.283 - 1.571; pts.push(20 + Math.cos(t) * r, 20 + Math.sin(t) * r); } plate(g, poly(...pts), '#C6A15B', [6, 4, 34, 38], { rim: 0.35 }); flat(g, circ(20, 20, 15), dark(c, 0.62), 1); const q = g.createRadialGradient(15, 12, 1, 20, 20, 16); q.addColorStop(0, rgba(c, 0.75)); q.addColorStop(1, rgba(c, 0.08)); g.fillStyle = q; g.fill(P(circ(20, 20, 14.500))); glyph(g, a, 19, 19, 19, lite(ac, 0.55), { ink: 1.4 }); badge(g, b, iconC(b, c));
}
export function drawAch(g, stat, lvl, on) { const [a, b] = ACH_ICON[stat], c = on ? ['#C08B5C', '#B9C6D2', '#E6B450', '#8FE3F0', '#D9A8FF'][Math.min(4, lvl)] : '#4A5868'; plate(g, 'M20 1L36 8V23C36 31 29 36 20 39 11 36 4 31 4 23V8Z', c, [6, 2, 34, 38]); flat(g, 'M20 5L32.500 10.500V22.500C32.500 28.500 27 32.500 20 35 13 32.500 7.500 28.500 7.500 22.500V10.500Z', '#152233', 1); glyph(g, a, 20, 19, 19, on ? lite(c, 0.4) : '#6F8093'); badge(g, b, c); }
export function drawOrb(g, id, r, t = 0) { // centred
  const o = ORB_BY_ID[id], c = o.c, k = o.key; if (k !== 'normal' && k !== 'heavy' && k !== 'anchor') glow(g, 0, 0, r * 2, c, 0.55);
  const q = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05); q.addColorStop(0, lite(c, 0.75)); q.addColorStop(0.45, c); q.addColorStop(1, dark(c, 0.55)); g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = q; g.globalAlpha *= k === 'ghost' ? 0.72 : 1; g.fill(); g.clip(); const s = r / 10;
  g.save(); g.scale(s, s); g.rotate(t);
  switch (k) {
    case 'normal': line(g, 'M-10 2C-4 6 4 6 10 2', '#6FA6B4', 1.4); break;
    case 'heavy': line(g, 'M-10-3H10M-10 4H10M0-10V-3M-5 4V10M5 4V10', '#46525F', 1.8); for (const [x, y] of [[-6, 0.5], [0, 0.5], [6, 0.5]]) flat(g, circ(x, y, 1.1), '#D7DEE6'); break;
    case 'echo': for (const q2 of [3, 6, 9]) line(g, circ(2, 2, q2), rgba('#0C4A40', 0.7), 1.2); break;
    case 'ghost': flat(g, circ(-3, -1, 1.7), '#2B2350'); flat(g, circ(3.500, -1, 1.7), '#2B2350'); line(g, 'M-3 4C-1 6 2 6 4 4', '#2B2350', 1.4); break;
    case 'magnetic': line(g, 'M-5-6V1C-5 7 5 7 5 1V-6', '#5E1F28', 4.6); line(g, 'M-5-6V-3M5-6V-3', '#F2E9EA', 4.6, 'butt'); line(g, 'M-9-3C-9 10 9 10 9-3', 'rgba(255,225,225,.45)', 1); break;
    case 'fire': flat(g, 'M-7 10C-9 2-3-1-1-8 4-4 3 0 6 0 8 4 8 8 6 10Z', '#FFD27A'); break;
    case 'prismatic': ['#FF7A3C', '#F2CF3B', '#77C455', '#86D8F7', '#B45CC9'].forEach((e, i) => { g.fillStyle = rgba(e, 0.75); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 11, i * 1.257, i * 1.257 + 1.257); g.fill(); }); break;
    case 'chaos': flat(g, 'M0-10C8-6 6 0 0 0-6 0-8 6 0 10-12 10-12-10 0-10Z', '#3B1650'); flat(g, circ(0, -5, 1.8), '#3B1650'); flat(g, circ(0, 5, 1.8), '#F4C9FF'); break;
    case 'frost': for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * 1.047); line(g, 'M0-8V8M-2.500-6L0-3.500 2.500-6M-2.500 6L0 3.500 2.500 6', '#FFFFFF', 1.3); g.restore(); } break;
    case 'surge': flat(g, 'M2-9L-6 1H-1L-3 9 6-2H1Z', '#6B4C00'); break;
    case 'anchor': line(g, 'M0-7V7M-4-3H4M-6 2C-5 7 5 7 6 2', '#4A3512', 1.9); line(g, circ(0, -7, 1.6), '#4A3512', 1.4); break;
    case 'twin': line(g, 'M-3-10C3-4-3 4 3 10', '#22551F', 1.8); flat(g, circ(-4.500, 0, 1.8), '#22551F'); flat(g, circ(4.500, 0, 1.8), '#22551F'); break;
  }
  g.restore(); g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.ellipse(-r * 0.36, -r * 0.48, r * 0.3, r * 0.16, -0.6, 0, 7); g.fill(); g.restore(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = Math.max(1, r * 0.12); g.strokeStyle = '#0A0F18'; g.stroke();
}
// ---------- cached canvases / data URLs for the DOM ----------
const cache = new Map();
function make(key, w, h, fn) { let c = cache.get(key); if (!c) { c = mk(w, h); fn(c.getContext('2d')); c.url = null; cache.set(key, c); if (cache.size > 900) cache.delete(cache.keys().next().value); } return c; }
const D = () => Math.min(2, Math.max(1, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)));
export const url = c => c.url || (c.url = c.toDataURL());
export function iconCanvas(kind, id, size = 40, x = 0) {
  const d = D(), k = `${kind}|${id}|${size}|${x}|${d}`; return make(k, size * d, size * d, g => {
    g.scale(size * d / 40, size * d / 40);
    if (kind === 'mod') drawMod(g, id, x || 1); else if (kind === 'passive') drawPassive(g, id); else if (kind === 'ach') drawAch(g, id, x & 15, x > 15); else if (kind === 'orb') { g.translate(20, 20); drawOrb(g, id, 14); }
    else if (kind === 'unit') { const star = x || 1; g.translate(20, 38.500); const s = 0.4; g.scale(s, s); const rig = unitRig(id, star, Math.max(0.6, s * size * d / 40)); drawRig(g, rig, { ...unitPose(id.split(':')[0], 'idle', 0.4, -1, 0, star, 1), sx: 1, sy: 1 }); }
    else if (kind === 'bust') { const star = x || 1, s = 0.68; g.beginPath(); g.rect(0, 0, 40, 40); g.clip(); g.translate(20, 67); g.scale(s, s); drawRig(g, unitRig(id, star, Math.max(0.6, s * size * d / 40)), { ...unitPose(id.split(':')[0], 'idle', 0.4, -1, 0, star, 1), sx: 1, sy: 1 }); }
    else if (kind === 'enemy') { const e = ENEMY_BY_ID[id], b = e.tier === 'boss', s = b ? 0.19 : e.plan === 'tower' || e.plan === 'robe' || e.plan === 'totem' ? 0.37 : 0.42; g.translate(20, 38); g.scale(s, s); const po = enemyPose(id, 'idle', 0.4, -1, 0, 1); if (!b) { po.sx = po.sy = 1; } drawRig(g, enemyRig(id, Math.max(0.5, s * size * d / 40 * (b ? 1 : 1.1)), 1), po); }
    else if (kind === 'glyph') glyph(g, id, 20, 20, 36, x || '#E8EEF2');
    else if (kind === 'gold') { plate(g, circ(20, 20, 16), '#E6B450', [8, 8, 32, 34]); line(g, circ(20, 20, 11.500), '#8A6420', 1.8); glyph(g, 'hammer', 20, 20, 15, '#7A5417'); }
    else if (kind === 'arkana') { glow(g, 20, 20, 19, '#9B72E8', 0.7); gem(g, 20, 20, 13.500, '#9B72E8', 6); }
    else if (kind === 'el') { const c = EL[id].c; plate(g, circ(20, 20, 17), dark(c, 0.35), [8, 6, 32, 36]); line(g, circ(20, 20, 16), c, 2); glyph(g, id, 20, 20, 22, lite(c, 0.45)); }
    else if (kind === 'role') { plate(g, 'M20 2L37 9V22C37 31 29 36 20 39 11 36 3 31 3 22V9Z', '#35506A', [8, 4, 32, 38]); glyph(g, id, 20, 20, 21, '#EAF2F7', { ink: 1.2 }); }
  });
}
export const hasIcon = (kind, id, size = 40, x = 0) => cache.has(`${kind}|${id}|${size}|${x}|${D()}`);
export const iconUrl = (kind, id, size, x) => url(iconCanvas(kind, id, size, x));
export const clearIcons = () => cache.clear();
