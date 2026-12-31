// Forge board view in board coordinates (280 x 420). Static layer is cached, live layer is redrawn.
import { CFG } from '../core/config.js';
import { EL } from '../data/elements.js';
import { FORGE_BY_ID } from '../data/forges.js';
import { MOD_BY_ID, FAMILY_C } from '../data/mods.js';
import { plate, flat, line, glow, gem, poly, circ, rr, lite, dark, mix, rgba, glyph, mk, TOK } from './gfx.js';
import { MOD_ICON, drawOrb } from './icons.js';
import { launchXs, PORTAL_W } from '../sim/physics.js';
const C = CFG.board, W = C.w, H = C.h;
export const FORGE_THEME = {
  F01: { a: '#22384A', b: '#101B28', m: '#C6A15B', g: '#39D5D1' }, F02: { a: '#43252A', b: '#170E14', m: '#B4694A', g: '#FF7A3C' }, F03: { a: '#28356A', b: '#10162E', m: '#D0B050', g: '#FFE25A' }, F04: { a: '#33225A', b: '#110A20', m: '#8E7BC0', g: '#D77BFF' },
  F05: { a: '#28472F', b: '#0F1D16', m: '#A98A52', g: '#A4E267' }, F06: { a: '#24567A', b: '#0D2134', m: '#BFDDEC', g: '#9DEBFF' }, F07: { a: '#5A4524', b: '#211709', m: '#F0C862', g: '#FFE9A6' }, F08: { a: '#4A2450', b: '#170E1E', m: '#D08A5C', g: '#FF6FD0' }
};
function motif(g, id, t) { // forge specific back plate engraving
  const L = (d, a = 0.5, w = 2) => line(g, d, rgba(t.g, a * 0.32), w), M = (d, a = 0.5, w = 2) => line(g, d, rgba(t.m, a * 0.4), w);
  switch (id) {
    case 'F01': for (const r of [44, 78, 118]) M(circ(140, 200, r), 0.7, 1.6); for (let i = 0; i < 12; i++) { const a = i * 0.5236; M(`M${140 + Math.cos(a) * 78} ${200 + Math.sin(a) * 78}L${140 + Math.cos(a) * 118} ${200 + Math.sin(a) * 118}`, 0.6, 1.4); } L('M140 156L178 222H102ZM140 244L102 178H178Z', 0.9, 1.6); break;
    case 'F02': for (const d of ['M0 90L40 120 30 170 70 210 50 270 90 320 80 420', 'M280 60L236 110 250 160 206 200 220 270 190 330 210 420', 'M140 0L128 50 150 96 134 150']) { line(g, d, rgba('#FF5A2C', 0.16), 9); L(d, 1.4, 2.2); } break;
    case 'F03': for (const x of [28, 252]) for (let i = 0; i < 12; i++) M(`M${x - 16} ${50 + i * 26}C${x - 8} ${42 + i * 26} ${x + 8} ${58 + i * 26} ${x + 16} ${50 + i * 26}`, 1, 2.4); L('M150 40L108 190H146L112 340 188 160H148L178 40Z', 0.8, 2); break;
    case 'F04': for (const [x, y, r] of [[60, 90, 26], [214, 150, 34], [90, 260, 40], [226, 300, 22]]) { glow(g, x, y, r * 1.7, '#7B3FD0', 0.22); L(circ(x, y, r), 0.9, 1.5); L(circ(x, y, r * 0.6), 0.6, 1.2); } for (let i = 0; i < 46; i++) flat(g, circ((i * 97) % 280, (i * 151) % 370, 0.7 + (i % 3) * 0.4), rgba('#E9DCFF', 0.4)); break;
    case 'F05': for (const s of [1, -1]) { g.save(); g.translate(140, 0); g.scale(s, 1); M('M0 390C10 300 90 290 84 200 80 130 120 110 112 30', 1, 5); for (const [x, y, r] of [[70, 280, 0.6], [88, 220, -0.5], [84, 160, 0.4], [106, 100, -0.6], [112, 50, 0.5]]) { g.save(); g.translate(x, y); g.rotate(r); flat(g, 'M0 0C10-14 26-16 34-8 26 6 10 8 0 0Z', rgba(t.g, 0.16)); g.restore(); } g.restore(); } break;
    case 'F06': for (const p of [[0, 0, 80, 60, 30, 150], [80, 60, 180, 30, 140, 150], [180, 30, 280, 0, 250, 140], [30, 150, 140, 150, 80, 280], [140, 150, 250, 140, 200, 270], [80, 280, 200, 270, 140, 400], [0, 200, 30, 150, 80, 280], [280, 220, 250, 140, 200, 270]]) { flat(g, poly(...p), rgba('#BFEFFF', 0.035 + (p[0] % 7) * 0.006)); L(poly(...p), 0.7, 1); } break;
    case 'F07': glow(g, 140, 120, 150, '#FFD36A', 0.22); for (let i = 0; i < 20; i++) { const a = i * 0.314; M(`M${140 + Math.cos(a) * 46} ${120 + Math.sin(a) * 46}L${140 + Math.cos(a) * (i % 2 ? 100 : 160)} ${120 + Math.sin(a) * (i % 2 ? 100 : 160)}`, 0.8, 3); } M(circ(140, 120, 40), 1, 3); break;
    case 'F08': for (let i = 0; i < 15; i++) { const x = (i * 83) % 280, y = 40 + (i * 67) % 320, r = 14 + (i * 13) % 26; g.save(); g.translate(x, y); g.rotate(i * 1.3); flat(g, poly(-r, -r * 0.4, r * 0.7, -r, r, r * 0.6, -r * 0.5, r), rgba(['#FF7A3C', '#39D5D1', '#D77BFF', '#F2CF3B'][i % 4], 0.07)); L(poly(-r, -r * 0.4, r * 0.7, -r, r, r * 0.6, -r * 0.5, r), 0.6, 1); g.restore(); } break;
  }
}
const st = { key: '', c: null };
const pics = new Map();
export function boardPic(id) { let c = pics.get(id); if (!c) pics.set(id, c = paintBoard(id, 1)); return c; }
export function staticBoard(forgeId, scale) { const key = forgeId + scale.toFixed(3); if (st.key !== key) { st.c = paintBoard(forgeId, scale); st.key = key; } return st.c; }
function paintBoard(forgeId, scale) {
  const f = FORGE_BY_ID[forgeId], t = FORGE_THEME[forgeId], P0 = 16, c = mk((W + P0 * 2) * scale, (H + P0 * 2) * scale), g = c.getContext('2d'); g.scale(scale, scale); g.translate(P0, P0);
  // housing
  plate(g, rr(-14, -14, W + 28, H + 28, 14), t.m, [-10, -10, W, H], { d: 0.6, l: 0.25 }); plate(g, rr(-8, -8, W + 16, H + 16, 9), '#1A2636', [0, 0, W, H], { rim: 0.2 });
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, t.a); bg.addColorStop(1, t.b); g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 5); g.fillStyle = bg; g.fill(); g.clip(); motif(g, forgeId, t);
  const v = g.createRadialGradient(140, 190, 90, 140, 210, 290); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H); if (f.soft) { const [a, b, q] = [f.soft[0], f.soft[1], f.soft[2]]; const sg = g.createLinearGradient(0, b - 60, 0, b); sg.addColorStop(0, 'rgba(255,122,60,0)'); sg.addColorStop(1, 'rgba(255,122,60,.18)'); g.fillStyle = sg; g.fillRect(a - q, b - 60, q * 2, 60); }
  // launch rail
  flat(g, rr(20, 3, W - 40, 9, 4), 'rgba(0,0,0,.5)'); line(g, 'M24 12H256', rgba(t.m, 0.7), 1.4);
  // portals
  for (let i = 0; i < 6; i++) { const x = i * PORTAL_W; const pg = g.createLinearGradient(0, C.divTop - 6, 0, H); pg.addColorStop(0, 'rgba(57,213,209,0)'); pg.addColorStop(0.5, rgba(t.g, 0.16)); pg.addColorStop(1, rgba(t.g, 0.4)); g.fillStyle = pg; g.fillRect(x + 2, C.divTop - 6, PORTAL_W - 4, 60); }
  for (let k = 1; k < 6; k++) { const x = k * PORTAL_W; plate(g, `M${x - 2.6} ${H + 6}V${C.divTop + 2}C${x - 2.6} ${C.divTop - 4} ${x + 2.6} ${C.divTop - 4} ${x + 2.6} ${C.divTop + 2}V${H + 6}Z`, t.m, [x - 3, C.divTop, x + 3, H]); }
  // rails, pegs
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 3 * scale; g.shadowOffsetX = 1.5 * scale; g.shadowOffsetY = 2.5 * scale;
  for (const [x1, y1, x2, y2] of f.segs) { line(g, `M${x1} ${y1}L${x2} ${y2}`, '#0A0F18', 7); } g.shadowColor = 'transparent';
  for (const [x1, y1, x2, y2] of f.segs) { line(g, `M${x1} ${y1}L${x2} ${y2}`, t.m, 4.6); line(g, `M${x1} ${y1 - 1.1}L${x2} ${y2 - 1.1}`, lite(t.m, 0.5), 1.2); }
  for (const [x, y] of f.pegs) { flat(g, circ(x + 1.5, y + 2.5, 5.4), 'rgba(0,0,0,.5)'); plate(g, circ(x, y, 5), forgeId === 'F06' ? '#BFE4F2' : t.m, [x - 4, y - 4, x + 4, y + 5], { l: 0.5 }); flat(g, circ(x - 1.4, y - 1.6, 1.3), 'rgba(255,255,255,.8)'); }
  g.restore(); // glass edge
  line(g, rr(0.5, 0.5, W - 1, H - 1, 5), 'rgba(0,0,0,.7)', 2); for (const [x, y] of [[-7, -7], [W + 7, -7], [-7, H + 7], [W + 7, H + 7]]) { plate(g, circ(x, y, 4.5), lite(t.m, 0.1), [x - 3, y - 3, x + 3, y + 4]); line(g, `M${x - 2.4} ${y - 2.4}L${x + 2.4} ${y + 2.4}`, dark(t.m, 0.6), 1.2); }
  return c;
}
export function drawModule(g, id, tier, x, y, lit = 0, off = false) {
  const m = MOD_BY_ID[id], c = FAMILY_C[m.fam], [a, b] = MOD_ICON[id], el = EL[a] ? EL[a].c : EL[b] ? EL[b].c : c; g.save(); g.translate(x, y); if (off) g.globalAlpha *= 0.42; if (lit > 0) glow(g, 0, 0, 30, el, lit);
  const mini = (s = 15, dx = 0, dy = 0) => glyph(g, a, dx, dy, s, lite(el, 0.55), { ink: 1.2 });
  switch (m.shape) {
    case 'crystal': gem(g, 0, 0, 10.500, el, 6); glyph(g, b, 0, 0, 10, '#FFFFFF', { ink: 1 }); break;
    case 'node': plate(g, poly(-10, -4.200, -4.200, -10, 4.200, -10, 10, -4.200, 10, 4.200, 4.200, 10, -4.200, 10, -10, 4.200), mix('#33485E', c, 0.35), [-8, -8, 8, 8]); mini(14); break;
    case 'bouncer': plate(g, circ(0, 0, 10), '#C65C4E', [-8, -8, 8, 9]); line(g, circ(0, 0, 7.400), '#F3E6CF', 2); mini(11); break;
    case 'field': { const cc = b === 'plus' ? '#E06F6F' : '#6FA6E0'; for (const r of [36, 25]) { g.setLineDash([5, 5]); line(g, circ(0, 0, r), rgba(cc, 0.4), 1.2); g.setLineDash([]); } plate(g, circ(0, 0, 9), cc, [-7, -7, 7, 8]); mini(12); break; }
    case 'vaneL': case 'vaneR': { const s = m.shape === 'vaneL' ? -1 : 1; line(g, `M${-13 * s} -9L${13 * s} 9`, '#0A0F18', 8); line(g, `M${-13 * s} -9L${13 * s} 9`, c, 5.400); line(g, `M${-12 * s} -9.500L${12 * s} 7`, lite(c, 0.55), 1.4); plate(g, circ(0, 0, 4.500), '#33485E', [-3, -3, 3, 4]); break; }
    case 'ramp': { const s = x < W / 2 ? 1 : -1; plate(g, poly(-15 * s, -9, 15 * s, 6, 15 * s, 11, -15 * s, 4), c, [-10, -9, 10, 10]); for (const q of [-7, 0, 7]) line(g, `M${(q - 3) * s} ${q * 0.5 - 3.500}L${q * s} ${q * 0.5 + 1}L${(q - 3) * s} ${q * 0.5 + 3}`, dark(c, 0.6), 1.5); break; }
    case 'gate': line(g, 'M-15 0H15', '#0A0F18', 7); line(g, 'M-15 0H15', c, 4.400); for (const q of [-9, 0, 9]) flat(g, poly(q - 3.500, 2, q + 3.500, 2, q, 8), lite(c, 0.4), 0.8); break;
    case 'chip': plate(g, rr(-11, -11, 22, 22, 4), mix('#1F2F42', c, 0.3), [-9, -9, 9, 10]); for (const q of [-6, 0, 6]) line(g, `M-13 ${q}H-11M11 ${q}H13`, c, 1.6); mini(14, -1, -1); glyph(g, b, 6.500, 6.500, 8, '#FFFFFF', { ink: 1.2 }); break;
    default: g.globalAlpha *= 0.95; flat(g, circ(0, 0, 15), rgba(el, 0.16)); line(g, circ(0, 0, 14.500), el, 2); line(g, circ(0, 0, 11.500), rgba(el, 0.4), 1); mini(16); break;
  }
  for (let i = 0; i < tier && tier > 1; i++) flat(g, poly(-6 + i * 6, 15, -3.500 + i * 6, 12, -1 + i * 6, 15, -3.500 + i * 6, 18), '#FFE9A6', 0.8);
  g.restore();
}
// view: { run, env, board, cast, alpha, t, aim, path, est, aiming, sel, fx, reduced }
export function drawBoard(g, v, scale) {
  const { env, t } = v, f = FORGE_BY_ID[env.forge], th = FORGE_THEME[env.forge]; const sc = staticBoard(env.forge, scale); g.drawImage(sc, -16, -16, W + 32, H + 32); const cast = v.cast, pulse = 0.5 + 0.5 * Math.sin(t * 3);
  // sockets
  f.slots.forEach(([x, y], i) => { if (i >= env.slotsOpen) { flat(g, circ(x, y, 9), 'rgba(6,10,17,.55)'); g.setLineDash([2, 3]); line(g, circ(x, y, 9), rgba('#8CA0B4', 0.45), 1); g.setLineDash([]); glyph(g, 'lock', x, y, 9, 'rgba(160,178,196,.6)'); } else if (!env.mods[i]) { g.setLineDash([4, 3]); line(g, circ(x, y, 11), rgba(th.g, 0.4 + pulse * 0.25), 1.4); g.setLineDash([]); glyph(g, 'plus', x, y, 10, rgba(th.g, 0.6)); } if (v.slotSel !== undefined && v.slotSel !== null && i < env.slotsOpen) { line(g, circ(x, y, 17), v.slotSel === i ? '#FFE9A6' : rgba('#FFE9A6', 0.35 + pulse * 0.35), v.slotSel === i ? 2.4 : 1.6); } });
  for (const b of v.board.circles) { const broken = cast && cast.broken && cast.broken[b.i]; if (b.kind === 'stone' && !broken) { flat(g, circ(b.x + 1.500, b.y + 2.500, 7.400), 'rgba(0,0,0,.45)'); plate(g, poly(b.x - 7, b.y - 2, b.x - 3, b.y - 7, b.x + 4, b.y - 6.500, b.x + 7.500, b.y, b.x + 4, b.y + 6.500, b.x - 4, b.y + 6.500), '#7B8794', [b.x - 6, b.y - 6, b.x + 6, b.y + 7]); line(g, `M${b.x - 2} ${b.y - 6}L${b.x + 1} ${b.y - 1}L${b.x - 2} ${b.y + 3}`, '#2B333D', 1.3); } else if (b.kind === 'crystal') { const l = v.lit ? v.lit.get(b.i) || 0 : 0, c = EL[b.el].c; glow(g, b.x, b.y, 17 + l * 12, c, 0.35 + pulse * 0.12 + l * 0.5); gem(g, b.x, b.y, 9.500, c, 6); glyph(g, b.el, b.x, b.y, 9.500, '#FFFFFF', { ink: 1 }); if (b.aff) line(g, circ(b.x, b.y, 12.200), rgba('#FFE9A6', 0.55), 1); } }
  env.mods.forEach((m, i) => { if (m && i < env.slotsOpen) drawModule(g, m.id, m.tier, f.slots[i][0], f.slots[i][1], v.modLit ? v.modLit[i] || 0 : 0); });
  // portals
  f.portals.forEach((role, i) => { const x = (i + 0.5) * PORTAL_W, hot = v.portalLit ? v.portalLit[i] || 0 : 0, foc = role === env.focusRole; if (hot > 0) { const q = g.createLinearGradient(0, H - 90 * hot, 0, H); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, rgba(th.g, 0.75 * hot)); g.fillStyle = q; g.fillRect(x - PORTAL_W / 2 + 3, H - 90 * hot, PORTAL_W - 6, 90 * hot); } glyph(g, role, x, H - 16, foc ? 25 : 22, foc ? '#FFE9A6' : hot ? '#FFFFFF' : '#BFD0DE', { ink: 2 }); if (foc) line(g, `M${x - 13} ${H - 2.500}H${x + 13}`, '#FFE9A6', 2.6); });
  if (!cast) { // aim
    const xs = launchXs(env); xs.forEach((x, i) => { const on = i === v.aim; flat(g, circ(x, 7.500, on ? 0 : 2.600), rgba(th.g, 0.55)); if (on) { flat(g, poly(x - 7, -5, x + 7, -5, x, 4), '#FFE9A6', 1.2); } });
    if (v.orb) { g.save(); g.translate(xs[v.aim], 13); drawOrb(g, v.orb, 7.500, 0); g.restore(); }
    if (v.path && v.path.length) for (let i = 0; i < v.path.length; i++) { const p = v.path[i], a = 1 - i / v.path.length; flat(g, circ(p.x === undefined ? p[0] : p.x, p.y === undefined ? p[1] : p.y, 1.200 + a * 1.300), rgba('#FFE9A6', 0.25 + a * 0.65)); }
  } else {
    if (!v.reduced && v.trails) for (const [, tr] of v.trails) for (let i = 1; i < tr.p.length; i++) { const a = i / tr.p.length; line(g, `M${tr.p[i - 1][0].toFixed(1)} ${tr.p[i - 1][1].toFixed(1)}L${tr.p[i][0].toFixed(1)} ${tr.p[i][1].toFixed(1)}`, rgba(tr.c, a * 0.5), a * 9); }
    for (const o of cast.orbs) { if (o.state !== 'live' && o.state !== 'rescue') continue; const x = o.px + (o.x - o.px) * v.alpha, y = o.py + (o.y - o.py) * v.alpha; g.save(); g.translate(x, y); let best = -1, bi = 0; o.el.forEach((n, i) => { if (n > best) { best = n; bi = i; } }); if (best > 0) { const c = Object.values(EL)[bi].c; glow(g, 0, 0, 13 + Math.min(12, o.E * 0.25), c, 0.75); } drawOrb(g, cast.orbDef.id, o.r, o.x * 0.09); if (best > 0) line(g, circ(0, 0, o.r + 1.600), Object.values(EL)[bi].c, 1.800); g.restore(); }
  }
  if (v.parts) v.parts.draw(g); if (v.over) v.over(g);
}
export const slotAt = (env, x, y) => { const f = FORGE_BY_ID[env.forge]; let b = -1, bd = 24; f.slots.forEach(([sx, sy], i) => { const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; b = i; } }); return b; };
export const themeGlow = id => FORGE_THEME[id].g || TOK.aether;
