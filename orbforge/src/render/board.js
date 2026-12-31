// Forge board, painted at half size (1 pixel = 2 board units). The still layer is one picture, the live layer is redrawn.
import { CFG } from '../core/config.js';
import { EL } from '../data/elements.js';
import { FORGE_BY_ID } from '../data/forges.js';
import { MOD_BY_ID, FAMILY_C } from '../data/mods.js';
import { plate, flat, line, glow, gem, poly, circ, rr, lite, dark, mix, col } from './gfx.js';
import { Pix } from './pix.js';
import { BAYER, INK, WHITE, blend, tone, snap } from './pal.js';
import { MOD_ICON, drawOrb } from './icons.js';
import { putGlyph } from './glyphs.js';
import { spr, put, hex, inkHex, icon, dith, disc, ring, light } from './live.js';
import { launchXs, PORTAL_W } from '../sim/physics.js';
const C = CFG.board, W = C.w, H = C.h, P0 = 8; // housing width in pixels
export const BOARD_W = W / 2 + P0 * 2;
export const BOARD_H = H / 2 + P0 * 2;
export const FORGE_THEME = {
  F01: { a: '#294570', b: '#141D2E', m: '#CE993F', g: '#3FD6C6' }, F02: { a: '#4A1620', b: '#160E1C', m: '#B05A3C', g: '#F0693A' }, F03: { a: '#2A3F86', b: '#141A3A', m: '#D8AE48', g: '#F2D95A' }, F04: { a: '#3C2470', b: '#160E2A', m: '#8E76C4', g: '#D46BE8' },
  F05: { a: '#235238', b: '#0F241E', m: '#A8824A', g: '#A4DE55' }, F06: { a: '#2C6090', b: '#142A48', m: '#BCDDEE', g: '#9DE6FA' }, F07: { a: '#6E4A20', b: '#2A1A10', m: '#EAC35E', g: '#FFE9A6' }, F08: { a: '#4E2258', b: '#1C0F26', m: '#D0875A', g: '#F27BD0' }
};
// engraving of the back plate: one quiet tone lighter or darker than the plate itself
const etch = (g, d, w, dt, thick) => { if (!g.strokeMask(d, w)) return; g.each((x, y, i) => { if (g.p[i]) g.p[i] = tone(g.p[i], dt); }); void thick; };
const etchFill = (g, d, dt) => { if (!g.mask(d)) return; g.each((x, y, i) => { g.p[i] = tone(g.p[i], dt); }); };
function motif(g, id, t) {
  switch (id) {
    case 'F01': for (const r of [44, 78, 118]) { etch(g, circ(140, 200, r), 5, -1); etch(g, circ(139, 199, r), 2, 1); } for (let i = 0; i < 12; i++) { const a = i * 0.5236; etch(g, `M${140 + Math.cos(a) * 82} ${200 + Math.sin(a) * 82}L${140 + Math.cos(a) * 114} ${200 + Math.sin(a) * 114}`, 2, 1); } line(g, 'M140 156L178 222H102ZM140 244L102 178H178Z', blend(col(t.a)[0], col(t.g)[0], 0.4), 2); break;
    case 'F02': for (const d of ['M0 90L40 120 30 170 70 210 50 270 90 320 80 420', 'M280 60L236 110 250 160 206 200 220 270 190 330 210 420', 'M140 0L128 50 150 96 134 150']) { line(g, d, '#5E1F28', 7); line(g, d, '#9A2A20', 2); } break;
    case 'F03': for (const x of [28, 252]) for (let i = 0; i < 12; i++) { etch(g, `M${x - 16} ${50 + i * 26}C${x - 8} ${42 + i * 26} ${x + 8} ${58 + i * 26} ${x + 16} ${50 + i * 26}`, 4, -1); etch(g, `M${x - 16} ${48 + i * 26}C${x - 8} ${40 + i * 26} ${x + 8} ${56 + i * 26} ${x + 16} ${48 + i * 26}`, 2, 1); } etchFill(g, 'M150 40L108 190H146L112 340 188 160H148L178 40Z', 1); etch(g, 'M150 40L108 190H146L112 340 188 160H148L178 40Z', 2, 1); break;
    case 'F04': for (const [x, y, r] of [[60, 90, 26], [214, 150, 34], [90, 260, 40], [226, 300, 22]]) { glow(g, x, y, r * 2, '#7B3FD0', 0.3); etch(g, circ(x, y, r), 2, 2); etch(g, circ(x, y, r * 0.6), 2, 1); } for (let i = 0; i < 60; i++) g.set(P0 + ((i * 97) % 280) / 2, P0 + ((i * 151) % 400) / 2, snap(i % 3 ? '#8E76C4' : '#E9DCFF')); break;
    case 'F05': for (const s of [1, -1]) { g.save(); g.translate(140, 0); g.scale(s, 1); etch(g, 'M0 390C10 300 90 290 84 200 80 130 120 110 112 30', 6, 1); etch(g, 'M2 392C12 302 92 292 86 202 82 132 122 112 114 32', 2, -1); for (const [x, y, r] of [[70, 280, 0.6], [88, 220, -0.5], [84, 160, 0.4], [106, 100, -0.6], [112, 50, 0.5]]) { g.save(); g.translate(x, y); g.rotate(r); flat(g, 'M0 0C10-14 26-16 34-8 26 6 10 8 0 0Z', blend(col(t.a)[0], col(t.g)[0], 0.35)); line(g, 'M2 0L30-8', blend(col(t.a)[0], col(t.g)[0], 0.6), 1.6); g.restore(); } g.restore(); } break;
    case 'F06': for (const p of [[0, 0, 80, 60, 30, 150], [80, 60, 180, 30, 140, 150], [180, 30, 280, 0, 250, 140], [30, 150, 140, 150, 80, 280], [140, 150, 250, 140, 200, 270], [80, 280, 200, 270, 140, 400], [0, 200, 30, 150, 80, 280], [280, 220, 250, 140, 200, 270]]) { if (p[0] % 80 === 0) etchFill(g, poly(...p), 1); etch(g, poly(...p), 2, 1); } break;
    case 'F07': glow(g, 140, 120, 190, '#EAC35E', 0.34); for (let i = 0; i < 20; i++) { const a = i * 0.314; etch(g, `M${140 + Math.cos(a) * 46} ${120 + Math.sin(a) * 46}L${140 + Math.cos(a) * (i % 2 ? 100 : 160)} ${120 + Math.sin(a) * (i % 2 ? 100 : 160)}`, 4, 1); } etch(g, circ(140, 120, 38), 4, 2); break;
    case 'F08': for (let i = 0; i < 15; i++) { const x = (i * 83) % 280, y = 40 + (i * 67) % 320, r = 14 + (i * 13) % 26, c = ['#F0693A', '#3FD6C6', '#D46BE8', '#EAC35E'][i % 4]; g.save(); g.translate(x, y); g.rotate(i * 1.3); const d = poly(-r, -r * 0.4, r * 0.7, -r, r, r * 0.6, -r * 0.5, r); if (g.mask(d)) g.each((a, b, q) => { g.p[q] = blend(g.p[q], snap(c), 0.24); }); etch(g, d, 2, 1); g.restore(); } break;
  }
}
const pics = new Map(), PEG = ['.###.', '#210#', '#100#', '#00d#', '.###.'];
function peg(g, x, y, c) { x = Math.floor(P0 + x / 2) - 2; y = Math.floor(P0 + y / 2) - 2; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const v = PEG[j][i]; if (g.get(x + i + 1, y + j + 2) && v !== '.') g.set(x + i + 1, y + j + 2, tone(g.get(x + i + 1, y + j + 2), -2)); } for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const v = PEG[j][i]; if (v === '.') continue; g.set(x + i, y + j, v === '#' ? INK : v === '2' ? WHITE : tone(c, v === '1' ? 1 : v === 'd' ? -1 : 0)); } }
export function boardPix(id) { // housing, back plate, rails, pegs, portals
  const f = FORGE_BY_ID[id], t = FORGE_THEME[id], g = new Pix(BOARD_W, BOARD_H), m = snap(t.m), BW = g.w, BH = g.h, A = snap(t.a), B = snap(t.b), a1 = blend(A, B, 0.5);
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const l = Math.min(x, y, BW - 1 - x, BH - 1 - y), lit = x === l || y === l; if (Math.min(x, BW - 1 - x) + Math.min(y, BH - 1 - y) < 3) continue; g.p[y * BW + x] = l === 0 ? INK : l === 1 ? tone(m, lit ? 2 : -2) : l < 5 ? tone(m, l === 4 ? (lit ? -2 : 1) : (y * 7 + x * 3) % 41 === 0 ? -1 : 0) : l === 5 ? INK : l === 6 ? snap('#24344C') : INK; }
  const x0 = P0, y0 = P0, w = W / 2, h = H / 2; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y / h * 1.15 + Math.pow(Math.hypot((x - w / 2) / w, (y - h * 0.45) / h) * 1.35, 2) * 0.55 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 0.18; g.p[(y + y0) * BW + x + x0] = k < 0.42 ? A : k < 0.86 ? a1 : B; }
  g.save(); g.translate(P0, P0).scale(0.5, 0.5); g.clip(poly(0, 0, W, 0, W, H, 0, H)); motif(g, id, t);
  if (f.soft) { const [a, b, r] = f.soft; for (let y = 0; y < 30; y++) for (let x = -r / 2; x < r / 2; x++) { const X = Math.round(P0 + a / 2 + x), Y = Math.round(P0 + b / 2 - y); if (BAYER[(Y & 3) * 4 + (X & 3)] < (1 - y / 30) * 0.5) g.set(X, Y, blend(g.get(X, Y), snap('#F0693A'), 0.45)); } }
  // launch rail with one notch per position
  flat(g, rr(18, 2, W - 36, 11, 0), INK); line(g, `M20 12H${W - 20}`, m, 2); line(g, `M20 3H${W - 20}`, tone(m, -2), 2);
  // portals: light rises from the floor
  const pg = snap(t.g); for (let i = 0; i < 6; i++) { const xa = Math.round(P0 + i * PORTAL_W / 2) + 2, xb = Math.round(P0 + (i + 1) * PORTAL_W / 2) - 2, ya = P0 + (C.divTop - 4) / 2 | 0; for (let y = ya; y < P0 + h; y++) for (let x = xa; x < xb; x++) { const k = (y - ya) / (P0 + h - ya); if (BAYER[(y & 3) * 4 + (x & 3)] < k * 0.7) g.set(x, y, blend(g.get(x, y), pg, 0.35)); } }
  for (let k = 1; k < 6; k++) { const x = Math.round(P0 + k * PORTAL_W / 2), ya = P0 + C.divTop / 2 | 0; for (let y = ya - 1; y < P0 + h; y++) { g.set(x - 2, y, INK); g.set(x + 1, y, INK); g.set(x - 1, y, y < ya + 1 ? tone(m, 2) : tone(m, 1)); g.set(x, y, y < ya + 1 ? tone(m, 1) : tone(m, -1)); } g.set(x - 1, ya - 2, INK); g.set(x, ya - 2, INK); g.set(x - 2, ya - 1, 0 || g.get(x - 3, ya - 1)); g.set(x + 1, ya - 1, g.get(x + 2, ya - 1)); }
  for (const [x1, y1, x2, y2] of f.segs) { g.save(); g.translate(2, 5); if (g.strokeMask(`M${x1} ${y1}L${x2} ${y2}`, 6)) g.each((x, y, i) => { g.p[i] = tone(g.p[i], -2); }); g.restore(); } for (const [x1, y1, x2, y2] of f.segs) line(g, `M${x1} ${y1}L${x2} ${y2}`, INK, 8); for (const [x1, y1, x2, y2] of f.segs) { line(g, `M${x1} ${y1}L${x2} ${y2}`, m, 4); line(g, `M${x1} ${y1 - 1}L${x2} ${y2 - 1}`, tone(m, 2), 2); }
  const pc = id === 'F06' ? snap('#BCDDEE') : id === 'F02' ? snap('#CE993F') : m; for (const [x, y] of f.pegs) peg(g, x, y, pc); g.restore();
  for (const [x, y] of [[3, 3], [BW - 4, 3], [3, BH - 4], [BW - 4, BH - 4]]) { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) g.set(x + i, y + j, i + j < 0 ? tone(m, 2) : i + j > 0 ? tone(m, -2) : INK); } return g;
}
export function boardPic(id) { let c = pics.get(id); if (!c) pics.set(id, c = boardPix(id).canvas()); return c; }
// ---------- modules on their sockets ----------
export function modPix(id, tier, right) { // 25x25, centred
  const g = new Pix(25, 25), m = MOD_BY_ID[id], c = FAMILY_C[m.fam], [a, b] = MOD_ICON[id], el = EL[a] ? EL[a].c : EL[b] ? EL[b].c : c, mini = (x = 12, y = 12) => putGlyph(g, a, x - 3, y - 3, lite(el, 0.6), { small: 1, ink: 1 }); g.save(); g.translate(12.5, 12.5).scale(0.5, 0.5);
  switch (m.shape) {
    case 'crystal': gem(g, 0, 0, 13, el, 6); putGlyph(g, b, 9, 9, WHITE, { small: 1, ink: 1 }); break;
    case 'node': plate(g, poly(-12, -5, -5, -12, 5, -12, 12, -5, 12, 5, 5, 12, -5, 12, -12, 5), c, 0, { ink: 0 }); flat(g, poly(-9, -4, -4, -9, 4, -9, 9, -4, 9, 4, 4, 9, -4, 9, -9, 4), dark(c, 0.8)); mini(); break;
    case 'bouncer': plate(g, circ(0, 0, 13), '#D8433A', 0, { ink: 0 }); line(g, circ(0, 0, 10), '#F5EBD0', 2.4); mini(); break;
    case 'field': { const cc = b === 'plus' ? '#E2473C' : '#3C7FD8'; plate(g, circ(0, 0, 12), cc, 0, { ink: 0 }); flat(g, circ(0, 0, 9), dark(cc, 0.8)); mini(); break; }
    case 'vaneL': case 'vaneR': { const s = m.shape === 'vaneL' ? -1 : 1; line(g, `M${-14 * s} -9L${14 * s} 9`, INK, 10); line(g, `M${-14 * s} -9L${14 * s} 9`, c, 6); line(g, `M${-13 * s} -10L${13 * s} 7`, lite(c, 0.55), 2); plate(g, circ(0, 0, 5), '#3C5878', 0); break; }
    case 'ramp': { const s = right ? -1 : 1; plate(g, poly(-17 * s, -10, 17 * s, 6, 17 * s, 13, -17 * s, 5), c, 0, { ink: 0 }); for (const k of [-8, 0, 8]) line(g, `M${(k - 3) * s} ${k * 0.5 - 3.5}L${k * s} ${k * 0.5 + 1}L${(k - 3) * s} ${k * 0.5 + 4}`, dark(c, 0.8), 2); break; }
    case 'gate': plate(g, rr(-17, -4, 34, 7, 1), c, 0, { ink: 0 }); for (const k of [-10, 0, 10]) flat(g, poly(k - 4, 3, k + 4, 3, k, 11), lite(c, 0.45)); break;
    case 'chip': for (const k of [-7, 0, 7]) line(g, `M-15 ${k}H15`, c, 2); plate(g, rr(-12, -12, 24, 24, 2), c, 0, { ink: 0 }); flat(g, rr(-9, -9, 18, 18, 1), dark(c, 0.8)); mini(); break;
    default: line(g, circ(0, 0, 15), el, 3); flat(g, circ(0, 0, 11), dark(el, 0.9)); mini(); break;
  } g.restore(); g.outline(); if (tier > 1) for (let i = 0; i < tier; i++) { const x = 12 - (tier - 1) * 2 + i * 4, y = 21; g.set(x, y - 1, tone(snap('#EAC35E'), 1), 1); g.set(x - 1, y, tone(snap('#EAC35E'), 1), 1); g.set(x, y, snap('#EAC35E'), 1); g.set(x + 1, y, snap('#EAC35E'), 1); g.set(x, y + 1, tone(snap('#EAC35E'), -1), 1); for (const [q, w] of [[0, -2], [-1, -1], [1, -1], [-2, 0], [2, 0], [-1, 1], [1, 1], [0, 2]]) if (!g.keepAt(x + q, y + w)) g.set(x + q, y + w, INK, 1); } return g;
}
const px = v => Math.floor(v / 2);
export function drawModule(g, id, tier, x, y, lit = 0) {
  const right = x > W / 2 ? 1 : 0, X = px(x), Y = px(y), m = MOD_BY_ID[id], [a, b] = MOD_ICON[id], el = EL[a] ? EL[a].c : EL[b] ? EL[b].c : FAMILY_C[m.fam]; if (m.shape === 'field') { const cc = b === 'plus' ? '#E2473C' : '#3C7FD8'; ring(g, X, Y, 18, 18, 1, dith(g, cc, 0.5)); ring(g, X, Y, 12, 12, 1, dith(g, cc, 0.5)); } if (lit > 0) light(g, el, X, Y, 10 + Math.round(lit * 6));
  put(g, spr(`mod${id}${tier}${right}`, 25, 25, 12, 12, p => { const q = modPix(id, tier, right); p.p.set(q.p); }), X, Y); if (lit > 0.55) { g.globalAlpha = 0.5; put(g, spr(`modw${id}${right}`, 25, 25, 12, 12, p => { const q = modPix(id, 1, right); for (let i = 0; i < q.p.length; i++) if (q.p[i]) p.p[i] = WHITE; }), X, Y); g.globalAlpha = 1; }
}
const orbSpr = (id, r) => spr(`orb${id}${r}`, r * 2 + 5, r * 2 + 5, r + 2, r + 2, p => { drawOrb(p, id, r + 2.5, r + 2.5, r + 0.45); p.outline(); });
const crystal = (el, aff, hot) => spr(`cry${el}${aff ? 1 : 0}${hot}`, 17, 17, 8, 8, p => { gem(p, 8.5, 8.5, 6.2, EL[el].c, 6); if (hot) for (let i = 0; i < p.p.length; i++) if (p.p[i]) p.p[i] = tone(p.p[i], 2); p.outline(aff ? snap('#FFE9A6') : 0); if (aff) p.outline(INK); putGlyph(p, el, 5, 5, WHITE, { small: 1 }); });
const stone = () => spr('stone', 13, 13, 6, 6, p => { p.translate(6.5, 6.5).scale(0.5, 0.5); plate(p, poly(-9, -3, -4, -9, 5, -8, 9, 0, 5, 8, -5, 8), '#7B8794', 0, { ink: 0 }); line(p, 'M-2-7L1-1L-2 4', '#2B333D', 1.6); p.outline(); });
const socket = (c, k) => spr(`sock${c}${k}`, 17, 17, 8, 8, p => { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (k < 2 && ((i + k * 2) >> 1) % 2) continue; const X = 8 + Math.round(Math.cos(a) * 6), Y = 8 + Math.round(Math.sin(a) * 6); p.set(X, Y, snap(c)); } });
const plusBig = c => spr('plusS' + c, 7, 7, 3, 3, p => putGlyph(p, 'plus', 0, 0, c, { small: 1 }));
const arrow = f => spr('aim' + f, 13, 10, 6, 9, p => { const y = f; for (let i = 0; i < 4; i++) for (let x = -3 + i; x <= 3 - i; x++) p.set(6 + x, 2 + i + y, tone(snap('#EAC35E'), i === 0 ? 2 : x < 0 ? 1 : 0)); p.outline(); });
// g: small canvas with its origin on the play field. view: { run, env, board, cast, alpha, t, aim, path, est, aiming, sel, fx, reduced }
export function drawBoard(g, v) {
  const { env, t } = v, f = FORGE_BY_ID[env.forge], th = FORGE_THEME[env.forge], cast = v.cast, tk = Math.floor(t * 4), h2 = H / 2; g.drawImage(boardPic(env.forge), -P0, -P0);
  f.slots.forEach(([x, y], i) => { const X = px(x), Y = px(y), open = i < env.slotsOpen; if (!open) { disc(g, X, Y, 6, 6, inkHex); ring(g, X, Y, 6, 6, 1, hex('#4A5C74')); icon(g, 'lock', X, Y, '#7F93AA', { small: 1 }); } else if (!env.mods[i]) { disc(g, X, Y, 5, 5, dith(g, INK, 0.5)); put(g, socket(th.g, tk & 1), X, Y); put(g, plusBig(th.g), X, Y); } if (v.slotSel !== undefined && v.slotSel !== null && open) { const on = v.slotSel === i; if (on || tk & 1) ring(g, X, Y, 10, 10, on ? 2 : 1, hex('#FFE9A6')); } });
  for (const b of v.board.circles) { const X = px(b.x), Y = px(b.y), broken = cast && cast.broken && cast.broken[b.i]; if (b.kind === 'stone' && !broken) put(g, stone(), X, Y); else if (b.kind === 'crystal') { const l = v.lit ? v.lit.get(b.i) || 0 : 0, c = EL[b.el].c; light(g, c, X, Y, 10 + Math.round(l * 7) + (tk & 1)); put(g, crystal(b.el, b.aff, l > 0.5 ? 1 : 0), X, Y); } }
  env.mods.forEach((m, i) => { if (m && i < env.slotsOpen) drawModule(g, m.id, m.tier, f.slots[i][0], f.slots[i][1], v.modLit ? v.modLit[i] || 0 : 0); });
  f.portals.forEach((role, i) => { const x = Math.round((i + 0.5) * PORTAL_W / 2), hot = v.portalLit ? v.portalLit[i] || 0 : 0, foc = role === env.focusRole, w = Math.round(PORTAL_W / 2) - 4; if (hot > 0) { const n = Math.round(45 * hot); for (let k = 0; k < 4; k++) { g.fillStyle = dith(g, th.g, 0.2 + k * 0.22); g.fillRect(x - (w >> 1), h2 - n + Math.round(n * k / 4), w, Math.ceil(n / 4)); } } icon(g, role, x, h2 - 9, foc ? '#EAC35E' : hot > 0.2 ? '#FFFFFF' : '#B9C9D8', { ink: 1, relief: 1 }); if (foc) { g.fillStyle = hex('#EAC35E', 1); g.fillRect(x - 6, h2 - 2, 13, 1); } });
  if (!cast) { // aim
    const xs = launchXs(env); xs.forEach((x, i) => { if (i !== v.aim) { g.fillStyle = hex(th.g); g.fillRect(px(x), 3, 1, 2); } }); const X = px(xs[v.aim]);
    if (v.path && v.path.length) { const n = v.path.length, sh = Math.floor(t * 8) % 3; for (let i = 0; i < n; i++) { const p = v.path[i], a = 1 - i / n, x = px(p.x === undefined ? p[0] : p.x), y = px(p.y === undefined ? p[1] : p.y); if (y < 11) continue; const big = a > 0.45; g.fillStyle = hex('#FFE9A6', (i + 30 - sh) % 3 === 0 ? 1 : a > 0.6 ? 0 : a > 0.3 ? -1 : -2); if (big) g.fillRect(x, y, 2, 2); else g.fillRect(x, y, 1, 1); } }
    put(g, arrow(tk & 1), X, 1); if (v.orb) put(g, orbSpr(v.orb, 4), X, 7);
  } else {
    if (!v.reduced && v.trails) for (const [, tr] of v.trails) for (let i = 1; i < tr.p.length; i++) { const a = i / tr.p.length, s = a > 0.75 ? 4 : a > 0.5 ? 3 : a > 0.25 ? 2 : 1; g.fillStyle = hex(tr.c, a > 0.75 ? 1 : a > 0.4 ? 0 : -1); const x = px(tr.p[i][0]), y = px(tr.p[i][1]); g.fillRect(x - (s >> 1), y - (s >> 1), s, s); const xm = px((tr.p[i][0] + tr.p[i - 1][0]) / 2), ym = px((tr.p[i][1] + tr.p[i - 1][1]) / 2); g.fillRect(xm - (s >> 1), ym - (s >> 1), s, s); }
    for (const o of cast.orbs) { if (o.state !== 'live' && o.state !== 'rescue') continue; const x = px(o.px + (o.x - o.px) * v.alpha), y = px(o.py + (o.y - o.py) * v.alpha), r = Math.max(2, Math.round(o.r / 2)); let best = -1, bi = 0; o.el.forEach((n, i) => { if (n > best) { best = n; bi = i; } }); if (best > 0) { const c = Object.values(EL)[bi].c; light(g, c, x, y, 7 + Math.min(6, Math.round(o.E * 0.12))); ring(g, x, y, r + 2, r + 2, 1, hex(c, 1)); } put(g, orbSpr(cast.orbDef.id, r), x, y); }
  }
  if (v.parts) v.parts.draw(g); if (v.over) v.over(g);
}
export const slotAt = (env, x, y) => { const f = FORGE_BY_ID[env.forge]; let b = -1, bd = 24; f.slots.forEach(([sx, sy], i) => { const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; b = i; } }); return b; };
export const themeGlow = id => FORGE_THEME[id].g;
export { mix };
let wall = null; // workshop wall behind the board
export function wallPattern(g) { if (!wall) { const p = new Pix(32, 24); for (let y = 0; y < 24; y++) for (let x = 0; x < 32; x++) { const X = (x + (y < 12 ? 0 : 16)) % 32, Y = y % 12; p.p[y * 32 + x] = Y === 11 || X === 31 ? INK : Y === 0 ? snap('#294570') : (X * 5 + Y * 11) % 47 === 0 ? INK : snap('#1A2B4A'); } wall = g.createPattern(p.canvas(), 'repeat'); } return wall; }
const thumbs = new Map();
export function boardThumb(id, w) { // the same board drawn small: frame, engraving, rails and one dot per peg
  const k = id + w; let c = thumbs.get(k); if (c) return c; const f = FORGE_BY_ID[id], t = FORGE_THEME[id], h = Math.round(w * 1.42), g = new Pix(w, h), m = snap(t.m), A = snap(t.a), B = snap(t.b), a1 = blend(A, B, 0.5), s = (w - 6) / W, sy = (h - 6) / H;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = Math.min(x, y, w - 1 - x, h - 1 - y), v = y / h * 1.1 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 0.2; if (l < 1 && Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y) < 1) continue; g.p[y * w + x] = l === 0 ? INK : l === 1 ? tone(m, x === 1 || y === 1 ? 1 : -1) : l === 2 ? INK : v < 0.4 ? A : v < 0.85 ? a1 : B; }
  g.save(); g.translate(3, 3).scale(s, sy); g.clip(poly(0, 0, W, 0, W, H, 0, H)); if (id !== 'F04') motif(g, id, t); else for (const [x, y, r] of [[60, 90, 26], [214, 150, 34], [90, 260, 40], [226, 300, 22]]) { etch(g, circ(x, y, r), 2, 2); } g.restore();
  const at = (x, y) => [3 + Math.floor(x * s), 3 + Math.floor(y * sy)]; for (const [x1, y1, x2, y2] of f.segs) { const [a, b] = at(x1, y1), [c2, d] = at(x2, y2), n = Math.max(1, Math.abs(c2 - a), Math.abs(d - b)); for (let i = 0; i <= n; i++) g.set(Math.max(3, Math.min(w - 4, a + (c2 - a) * i / n)), b + (d - b) * i / n, tone(m, 1)); }
  for (const [x, y] of f.pegs) { const [a, b] = at(x, y); g.set(a, b, tone(m, 1)); g.set(a, b + 1, INK); } for (const q of f.crystals) { const [a, b] = at(q[0], q[1]); g.set(a, b, WHITE); g.set(a + 1, b, snap(t.g)); g.set(a, b + 1, snap(t.g)); g.set(a + 1, b + 1, tone(snap(t.g), -1)); } for (let i = 1; i < 6; i++) { const [a] = at(i * PORTAL_W, 0); for (let y = h - 9; y < h - 3; y++) g.set(a, y, m); }
  c = g.canvas(); thumbs.set(k, c); return c;
}
