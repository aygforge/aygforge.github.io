// Hostile machines and spirits: 12 body plans x feature kit x biome material. 60 normals + 24 elites come from data, not from recolours.
import { ENEMY_BY_ID } from '../data/enemies.js';
import { EL } from '../data/elements.js';
import { plate, flat, line, glow, gem, poly, circ, ell, rr, lite, dark, mix, rgba, TOK } from './gfx.js';
import { bossParts, bossPose } from './bosses.js';

export const MAT = {
  garden: { a: '#667F3C', b: '#6E4E32', c: '#D6C594', g: '#D8F25E', k: 'nature' }, ash: { a: '#5A5660', b: '#38323A', c: '#B98545', g: '#FF7A3C', k: 'fire' }, frost: { a: '#6A94B6', b: '#37526F', c: '#DDEFF8', g: '#A9ECFF', k: 'ice' },
  storm: { a: '#5B6996', b: '#363D66', c: '#C9A94E', g: '#FFE25A', k: 'volt' }, void: { a: '#584878', b: '#2C2340', c: '#A59CC2', g: '#EE84FF', k: 'shadow' }, core: { a: '#3A7E88', b: '#1D4350', c: '#D8C58A', g: '#5FF5E8', k: 'light' }
};
const ey = (g, m, x, y, r = 2.2, d = 0) => { glow(g, x, y, r * 4, m.g, 0.8); flat(g, circ(x, y, r), lite(m.g, 0.4)); if (d) { flat(g, circ(x + d, y, r * 0.9), lite(m.g, 0.4)); } };
const H = f => (k => f.includes(k));
// all plans face LEFT (towards the core) so no mirroring artefacts on asymmetric gear
function crown(g, m, x, y, s) { plate(g, poly(x - 9 * s, y, x - 11 * s, y - 9 * s, x - 5 * s, y - 5 * s, x, y - 13 * s, x + 5 * s, y - 5 * s, x + 11 * s, y - 9 * s, x + 9 * s, y), TOK.brass, [x - 9 * s, y - 12 * s, x + 9 * s, y]); gem(g, x, y - 3.500 * s, 2.600 * s, m.g, 5); }
function weapon(g, m, has) { // held at origin, pointing up
  if (has('club')) { plate(g, 'M-3 10L-7-20C-8-28 6-30 6-20L3 10Z', m.b, [-7, -26, 5, 8]); flat(g, poly(-7, -18, -13, -22, -7, -24), m.c, 0.9); flat(g, poly(6, -16, 12, -20, 5, -22), m.c, 0.9); }
  else if (has('hammer')) { line(g, 'M0 12V-18', '#5B4630', 3.6); plate(g, rr(-11, -30, 22, 13, 2), m.a, [-10, -30, 10, -17]); line(g, 'M-11-24H11', m.c, 1.6); }
  else if (has('spear')) { line(g, 'M0 22V-34', '#5B4630', 2.8); plate(g, poly(-4.500, -32, 0, -48, 4.500, -32, 0, -28), m.c, [-4, -46, 4, -30]); }
  else if (has('sword')) { plate(g, poly(-3.500, 0, -4.500, -30, 0, -38, 4, -30, 3.500, 0), m.c, [-4, -36, 4, 0]); line(g, 'M-7 1H7', m.b, 3.500); line(g, 'M0 2V9', '#4A382A', 3); }
  else if (has('whip')) { line(g, 'M0 8V-4C-4-20-18-14-20-26-22-36-10-38-6-32', dark(m.a, 0.4), 4); line(g, 'M0 8V-4C-4-20-18-14-20-26-22-36-10-38-6-32', m.a, 2); for (const [x, y] of [[-12, -17], [-20, -26], [-14, -36]]) flat(g, poly(x, y, x - 6, y - 4, x - 1, y - 6), m.c, 0.7); }
  else if (has('blades')) { plate(g, 'M-2 2C-14-2-18-16-14-28-10-18-4-12 3-10Z', mix(m.c, m.g, 0.25), [-14, -26, 2, 0]); }
}
const PLAN = {
  grunt(m, f, has, s) { // hunched biped
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o }); const skin = has('hood') || has('blades') ? m.b : m.a;
    if (has('cape')) add('cape', [5, -46], [-12, -8, 34, 54], g => { plate(g, 'M-6-4C14 2 26 30 30 46L22 42 17 50 8 44 2 49C-6 24-8 8-6-4Z', dark(m.a, 0.35), [-4, 0, 26, 48]); line(g, 'M30 46L22 42 17 50 8 44 2 49', m.c, 1.5); });
    add('armB', [-8, -40], [-22, -52, 22, 30], g => { if (has('shield') || has('blades')) { g.save(); g.translate(-3, 17); if (has('blades')) { g.rotate(-0.5); weapon(g, m, has); } g.restore(); } plate(g, 'M-4-2C-6 6-4 12-3 18H4C5 10 5 4 4-2Z', dark(skin, 0.35), [-4, 0, 4, 18]); });
    add('legB', [-4, -20], [-14, -4, 10, 24], g => { plate(g, 'M-4-2H4L3 14 3 20H-9L-3 14Z', dark(m.b, 0.35), [-4, 0, 4, 20]); }); add('legF', [6, -20], [-14, -4, 10, 24], g => { plate(g, 'M-5-2H5L4 14 4 20H-10L-4 14Z', m.b, [-5, 0, 5, 20]); });
    add('torso', [2, -20], [-20, -36, 24, 10], g => { plate(g, 'M-13-22C-10-31 8-34 16-24 20-14 14 2 8 4H-8C-13-4-16-12-13-22Z', skin, [-12, -30, 14, 4]); if (has('apron')) plate(g, 'M-12-16L4-18 6 4-9 6Z', '#4E3826', [-12, -18, 6, 6]); if (has('aether') || has('coil')) { gem(g, -4, -12, 4.500, m.g, 6); } if (has('coil')) { for (let i = 0; i < 3; i++) line(g, ell(12, -24 - i * 5, 5 - i, 2), m.c, 1.8); } line(g, 'M-11-2H9', m.c, 2.6); if (has('moss')) flat(g, 'M-6-30C-2-37 4-32 8-35 14-34 18-27 18-20 12-24 8-22 4-26 0-23-4-26-6-30Z', '#8FB34A', 1); if (has('fur')) flat(g, 'M-14-22L-9-28-6-24-1-31 2-26 8-32 10-25 17-26 15-18C6-22-6-22-14-22Z', '#EAF4F9', 1); if (has('vine')) line(g, 'M-13-18C-4-12 6-20 15-10M-10-6C-2-2 6-8 12-2', '#9CCB4E', 2.2); });
    add('head', [-4, -43], [-24, -34, 20, 12], g => {
      if (has('helm')) { plate(g, 'M-15-2C-18-20-8-28 2-27 13-26 16-14 13-1L5 4H-8Z', m.c, [-14, -26, 12, 3]); flat(g, 'M-15-13H0L-1-7H-15Z', '#0B1019'); ey(g, m, -11, -10, 1.8, 6); line(g, 'M-2-27V4', dark(m.c, 0.4), 1.5); plate(g, poly(-10, -24, -14, -36, -4, -27), m.a, [-14, -34, -4, -24]); plate(g, poly(8, -24, 15, -34, 13, -20), m.a, [8, -34, 15, -20]); }
      else if (has('hood')) { plate(g, 'M-14 3C-17-16-6-26 6-25 16-22 20-10 13 3Z', m.b, [-13, -25, 12, 2]); flat(g, 'M-14-14C-8-17-3-15-2-8L-4 2H-12Z', '#07060C'); ey(g, m, -11, -8, 1.8, 5.500); }
      else { plate(g, 'M-14 0C-18-12-10-22 1-22 11-22 14-12 11-2L2 4H-8Z', skin, [-13, -22, 10, 3]); plate(g, 'M-14 0L-16 5-6 6 2 4-8-1Z', m.c, [-14, 0, 2, 6]); ey(g, m, -10, -9, 2, 6); if (has('moss')) { plate(g, poly(2, -20, 5, -33, 10, -18), m.b, [2, -32, 8, -18]); plate(g, poly(-7, -20, -10, -30, -1, -21), m.b, [-10, -30, -2, -20]); } if (has('apron')) { plate(g, 'M-13-13C-10-24 8-24 11-12Z', m.c, [-12, -22, 8, -12]); } if (has('coil')) { plate(g, 'M-12-14C-10-24 8-25 11-13Z', m.b, [-12, -23, 8, -13]); line(g, 'M0-23V-33', m.c, 2); flat(g, circ(0, -34, 3), m.g, 1); } if (has('fur')) plate(g, 'M-14-12C-10-26 10-26 12-11L8-15H-9Z', m.b, [-12, -25, 8, -12]); if (has('aether')) { plate(g, 'M-13-12C-6-28 8-26 11-11L0-15Z', m.c, [-12, -25, 8, -12]); if (!has('crown')) plate(g, 'M-4-22C0-34 10-34 17-28 12-27 10-24 8-18Z', m.g, [-3, -32, 14, -20]); } if (has('vine')) { for (const x of [-6, 0, 6]) plate(g, `M${x}-20C${x - 5}-28 ${x + 1}-34 ${x + 3}-32 ${x + 5}-28 ${x + 4}-24 ${x + 3}-19Z`, '#9CCB4E', [x - 4, -32, x + 4, -20]); } if (has('rivet')) { plate(g, 'M-15-2V-20C-6-27 6-27 12-20V-2Z', m.a, [-14, -24, 10, -2]); flat(g, 'M-15-13H1V-8H-15Z', '#0B1019'); ey(g, m, -11, -10.500, 1.8, 6); for (const x of [-9, -2, 5]) flat(g, circ(x, -19, 1.4), m.c, 0.6); } }
      if (has('crown')) crown(g, m, 0, -24, 0.95);
    });
    add('armF', [10, -40], [-58, -52, 26, 42], g => {
      if (has('shield')) { plate(g, 'M-3-3C-5 4-9 10-14 13L-10 19C-3 15 4 8 5-2Z', skin, [-4, 0, 4, 18]); g.save(); g.translate(-18, 14); plate(g, rr(-10, -24, 20, 44, 4), m.a, [-9, -22, 9, 20]); plate(g, rr(-7, -20, 14, 36, 3), dark(m.a, 0.25), [-7, -20, 7, 16], { ink: 1 }); for (const [x, y] of [[-7, -20], [7, -20], [-7, 16], [7, 16], [0, -2]]) flat(g, circ(x, y, 1.8), m.c, 0.7); g.restore(); }
      else { g.save(); g.translate(-24, 13); g.rotate(-0.42); weapon(g, m, has); g.restore(); plate(g, 'M-4-3C-9 3-15 6-22 7L-21 15C-11 17 2 11 5-2Z', skin, [-18, 0, 4, 14]); plate(g, circ(-23, 11.500, 4.200), dark(m.b, 0.15), [-26, 8, -20, 15]); }
      if (has('helm') || has('aether') || has('crown')) plate(g, 'M-8 4C-10-6-2-9 4-7 9-5 9 2 7 6 2 3-3 2-8 4Z', m.c, [-7, -7, 7, 5]);
    }); void s; return L;
  },
  brute(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o }); const st = has('slag') ? '#4C454C' : has('crack') ? '#8FA6B6' : has('iceplate') ? m.a : m.b, pl = has('fusion') ? '#7A4C46' : m.a;
    const fist = (g, back) => { plate(g, 'M-7-4C-11 8-10 20-8 28H7C9 18 9 6 7-4Z', back ? dark(st, 0.35) : st, [-8, -2, 7, 28]); plate(g, 'M-11 24C-13 34-9 41 0 41 9 41 13 34 10 24Z', back ? dark(pl, 0.3) : pl, [-10, 24, 9, 40]); if (has('iceplate')) for (const x of [-7, 0, 6]) flat(g, poly(x - 3, 24, x, 14, x + 3, 24), m.c, 0.8); };
    add('armB', [-16, -52], [-18, -40, 22, 46], g => fist(g, true));
    add('legB', [-8, -20], [-14, -4, 14, 24], g => plate(g, 'M-7-2H7L8 20H-11Z', dark(st, 0.4), [-7, 0, 7, 20])); add('legF', [9, -20], [-14, -4, 14, 24], g => plate(g, 'M-8-2H8L9 20H-12Z', st, [-8, 0, 8, 20]));
    if (has('crack') || has('fusion') || (has('slag') && has('hammer')) || has('mask')) add('back', [2, -20], [-34, -92, 52, 12], g => {
      if (has('crack')) for (const [x, y, h, r] of [[12, -44, 26, 0.25], [24, -36, 24, 0.75], [30, -22, 18, 1.2]]) { g.save(); g.translate(x, y); g.rotate(r); plate(g, poly(-7, 6, -8, -h * 0.6, -2, -h, 2, -h * 0.7, 6, -h * 0.85, 7, 6), dark(st, 0.12), [-6, -h, 6, 4]); g.restore(); }
      if (has('fusion')) for (const [x, y, c, l] of [[10, -46, '#5E90B0', '#86D8F7'], [25, -38, '#7A4C46', '#FF7A3C']]) { plate(g, rr(x - 5, y - 24, 10, 28, 2), c, [x - 5, y - 24, x + 5, y]); plate(g, rr(x - 7, y - 28, 14, 6, 1), m.c, [x - 6, y - 28, x + 6, y - 22]); flat(g, ell(x, y - 29, 4, 2), l, 1); }
      if (has('slag') && has('hammer')) { plate(g, poly(8, -40, 10, -70, 28, -70, 32, -36), '#6B5560', [9, -70, 30, -38]); plate(g, rr(6, -75, 26, 7, 1), m.c, [7, -75, 31, -68]); flat(g, 'M9-75C8-82 13-84 14-91 19-87 19-82 23-85 27-81 28-78 28-75Z', m.g, 1); flat(g, 'M13-75C13-79 16-80 17-84 20-81 23-79 24-75Z', '#FFE9A6'); }
      if (has('mask')) for (const [x, y, r] of [[6, -48, 0], [22, -40, 0.6]]) { g.save(); g.translate(x, y); g.rotate(r); plate(g, poly(-5, 4, -7, -12, 3, -30, 1, -12, 6, 4), m.c, [-6, -28, 5, 3]); g.restore(); }
    });
    add('torso', [2, -20], [-34, -56, 38, 12], g => {
      plate(g, 'M-24-34C-22-52 18-56 28-38 33-22 22-2 14 4H-13C-22-6-28-20-24-34Z', st, [-22, -50, 24, 4]); plate(g, 'M-22-36C-10-46 10-46 22-38L14-16C4-10-8-10-16-18Z', pl, [-20, -44, 16, -12]);
      if (has('slag')) { line(g, 'M-14-30L-6-22-10-14M6-38L2-26 12-18', m.g, 2.4); glow(g, -4, -22, 18, m.g, 0.5); } if (has('crack')) line(g, 'M-12-42L-6-30-13-20-4-8M10-40L6-28 14-16', '#2D4154', 2);
      if (has('rods')) for (const x of [-6, 8, 20]) { line(g, `M${x}-46V-64`, m.c, 2.6); flat(g, circ(x, -56, 0), m.g); flat(g, circ(x, -65 + (x > 15 ? 6 : 0), 3.200), m.g, 1); } if (has('fusion')) { plate(g, 'M4-46C18-46 30-38 28-22 24-6 16 2 8 4Z', '#5E90B0', [4, -44, 26, 2]); glow(g, -8, -26, 13, '#FF7A3C', 0.8); glow(g, 15, -26, 13, '#86D8F7', 0.8); gem(g, 2, -26, 6, '#FFE9A6', 8); } else gem(g, -3, -27, 5.500, m.g, 6);
      if (has('moss')) flat(g, 'M-20-42C-14-54-4-50 2-55 12-56 24-48 28-38 20-44 14-40 8-45 0-40-8-46-20-42Z', '#8FB34A', 1.1); if (has('iceplate')) for (const [x, y, h] of [[-10, -46, 14], [2, -50, 20], [14, -47, 16], [24, -40, 12]]) plate(g, poly(x - 5, y + 2, x + 1, y - h, x + 6, y + 2), m.c, [x - 4, y - h, x + 5, y]); line(g, 'M-18-2H18', m.c, 3);
    });
    add('head', [-11, -60], [-22, -32, 18, 12], g => { plate(g, 'M-14 4C-17-8-10-16 0-16 10-16 13-6 11 4L4 8H-9Z', has('mask') ? '#D9D2E6' : st, [-13, -15, 9, 6]); flat(g, 'M-14-4H2L0 2H-13Z', '#0B1019'); ey(g, m, -10, -1, 2, 7); if (has('crown')) crown(g, m, -1, -15, 0.9); else if (!has('mask')) { plate(g, 'M-14 4L-15 9-3 11 4 8Z', m.c, [-14, 4, 3, 10]); } });
    add('armF', [18, -52], [-46, -50, 58, 50], g => {
      if (has('log')) { g.save(); g.translate(2, 30); g.rotate(0.55); plate(g, rr(-9, -64, 18, 78, 6), '#7A5A3C', [-8, -60, 8, 12]); line(g, 'M-3-56V8M4-50V2', '#4E3826', 1.4); plate(g, ell(0, -63, 9, 4), '#CDAE7E', [-8, -66, 8, -60]); flat(g, poly(-9, -36, -18, -42, -9, -46), '#7A5A3C', 1); g.restore(); }
      if (has('hammer')) { g.save(); g.translate(2, 34); g.rotate(0.62); line(g, 'M0 12V-34', '#4A3A2C', 4.4); plate(g, rr(-15, -54, 30, 21, 3), pl, [-14, -52, 13, -34]); line(g, 'M-15-44H15', m.c, 2); if (has('slag') || has('fusion')) glow(g, 0, -44, 18, m.g, 0.6); g.restore(); }
      fist(g); if (has('rootshield')) { g.save(); g.translate(-17, 20); plate(g, 'M0-30C16-26 20-4 14 16 8 28-8 28-14 16-20-4-16-26 0-30Z', '#7A5A3C', [-14, -28, 12, 24]); line(g, 'M-10-18C-2-8 6-14 10-4M-12 2C-4 8 6 2 12 10M0-28V24', '#4E3826', 2); flat(g, circ(0, -2, 5), '#9CCB4E', 1); g.restore(); }
      plate(g, 'M-13 8C-16-8-4-15 6-12 15-9 15 4 11 10 3 5-5 4-13 8Z', pl, [-12, -12, 12, 8]); if (has('crown') || has('slag')) { flat(g, poly(-6, -10, -3, -22, 2, -11), m.c, 1); flat(g, poly(4, -11, 10, -20, 11, -8), m.c, 1); }
    }); return L;
  },
  beast(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o }); const mech = has('gear'), body = has('fox') ? '#C8DEEA' : has('panther') ? '#2A2138' : has('wind') ? '#6E7FB4' : mech ? m.a : has('flow') ? '#2E8C93' : has('sled') ? '#7C8FA0' : m.b;
    const leg = (g, b) => { plate(g, 'M-5-3C-6 5-2 9-4 14L-7 21H1L4 13C6 6 5 2 4-3Z', b ? dark(body, 0.4) : body, [-5, -2, 4, 20]); };
    add('tail', [22, -28], [-4, -26, 34, 10], g => { if (has('fox')) plate(g, 'M-2-2C8-14 22-22 30-20 28-8 14 4 0 5Z', '#EAF4F9', [0, -18, 26, 4]); else if (has('wind') || has('flow')) { for (const y of [-8, -2, 4]) line(g, `M0 ${y * 0.4}C10 ${y - 6} 20 ${y + 2} 30 ${y - 8}`, m.g, 2.4); } else line(g, mech ? 'M0 0L12-6 20-2 28-10' : 'M0 0C12-2 16-14 28-14', mech ? m.c : dark(body, 0.2), 4); });
    add('l1', [-10, -18], [-12, -6, 10, 24], g => leg(g, 1)); add('l3', [16, -18], [-12, -6, 10, 24], g => leg(g, 1));
    add('torso', [2, -28], [-30, -34, 32, 18], g => { plate(g, 'M-22-6C-16-16 12-16 22-8 27 0 22 10 12 10-2 6-10 12-18 10-25 6-26 0-22-6Z', body, [-20, -14, 18, 10]); if (has('thorns')) for (const [x, h] of [[-12, 12], [-3, 16], [7, 14], [16, 10]]) plate(g, poly(x - 4, -9, x + 2, -10 - h, x + 5, -8), m.c, [x - 4, -10 - h, x + 5, -8]); if (mech) { plate(g, circ(4, -3, 9), m.c, [-4, -11, 12, 6]); flat(g, circ(4, -3, 4), m.b, 1); glow(g, 4, -3, 10, m.g, 0.7); for (let i = 0; i < 8; i++) { const a = i * 0.785; flat(g, circ(4 + Math.cos(a) * 9.500, -3 + Math.sin(a) * 9.500, 1.8), m.c, 0.6); } } if (has('panther')) { line(g, 'M-14-8C-6-4 4-10 12-5M-10 2C0 5 8 0 16 3', m.g, 1.8); } if (has('flow')) { line(g, 'M-18-2C-6-8 4 4 18-3', m.g, 2.4); gem(g, 2, -3, 4, m.g, 6); } if (has('sled')) { plate(g, 'M-16-14H14L20-6H-18Z', '#7A5A3C', [-14, -14, 16, -6]); plate(g, rr(-8, -26, 18, 13, 3), m.b, [-8, -26, 10, -14]); flat(g, circ(1, -20, 4), m.g, 1); } if (has('wind')) flat(g, 'M-14-10C-6-24 8-26 18-22 10-18 8-12 14-8Z', '#A8B8E8', 1); if (has('fox')) flat(g, 'M-18 6C-10 0 4 2 12 8 2 11-12 12-18 6Z', '#EAF4F9'); });
    add('l2', [-15, -18], [-12, -6, 10, 24], g => leg(g)); add('l4', [11, -18], [-12, -6, 10, 24], g => leg(g));
    add('head', [-19, -34], [-26, -26, 16, 14], g => { plate(g, 'M8-9C2-15-8-12-12-6L-22 1C-22 5-14 8-6 7 4 8 10 2 8-9Z', body, [-18, -11, 7, 7]); plate(g, has('fox') || has('panther') || has('wind') || has('flow') ? poly(-3, -11, 2, -23, 6, -8) : poly(-2, -10, 6, -20, 7, -7), has('fox') ? '#EAF4F9' : has('thorns') ? m.c : body, [-3, -22, 6, -8]); ey(g, m, -8, -3, 2.200); flat(g, poly(-18, 4, -16, 9, -13, 5), '#EDE6D2', 0.6); flat(g, poly(-12, 5, -10, 10, -7, 5.500), '#EDE6D2', 0.6); if (mech) plate(g, 'M-20 1C-14-8-4-12 6-10L4-3C-4-4-12-2-20 1Z', m.c, [-18, -9, 5, 0]); if (has('sled')) line(g, 'M2-10C-2-22 6-26 12-24', '#D6C594', 3); if (has('crown')) crown(g, m, 1, -12, 0.8); });
    return L;
  },
  robe(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o }); const c = has('mask') ? '#352A52' : has('veil') ? '#3E6C92' : m.a;
    if (has('cape')) add('cape', [6, -50], [-10, -8, 36, 52], g => plate(g, 'M-6-4C16 0 30 26 32 44L22 38 14 46 4 40C-6 20-8 8-6-4Z', dark(m.a, 0.45), [-4, 0, 28, 44]));
    add('armB', [-8, -44], [-26, -10, 12, 26], g => { plate(g, 'M4-4C-6 0-14 6-20 14L-13 20C-6 14 4 8 7 0Z', dark(c, 0.35), [-16, 0, 4, 18]); flat(g, circ(-18, 18, 3.600), m.c, 1); });
    add('torso', [0, -24], [-26, -38, 26, 28], g => { plate(g, 'M-9-28C-4-32 6-32 11-27L13-6C15 6 19 12 22 20L14 17 10 24 3 18-4 24-9 18-17 21C-12 8-13-8-9-28Z', c, [-12, -30, 14, 22]); plate(g, 'M-6-28L4-28 2 17-4 18Z', dark(c, 0.4), [-6, -28, 3, 18], { ink: 1 }); gem(g, -2, -16, 4.500, m.g, 6); line(g, 'M-11-6C-4-3 6-3 13-6', m.c, 2.6); if (has('veil')) line(g, 'M-14 12L-8 6-2 12 6 5 14 12', m.c, 1.6); });
    add('head', [-1, -53], [-32, -36, 30, 14], g => {
      if (has('shroomhat')) { flat(g, 'M-9-10H8V2H-7Z', '#EADFC0', 1); ey(g, m, -6, -4, 2, 6); plate(g, 'M-26-8C-24-26-8-34 2-33 18-32 27-20 26-8 16-3-14-3-26-8Z', '#A8553E', [-22, -30, 20, -6]); for (const [x, y, r] of [[-12, -18, 4], [4, -25, 5], [15, -14, 3.500]]) flat(g, circ(x, y, r), '#EADFC0', 0.8); }
      else if (has('mask')) { plate(g, 'M-13 8C-17-12-8-26 4-25 15-23 17-8 12 6Z', c, [-13, -24, 12, 6]); plate(g, 'M-14-14C-8-20 0-19 3-14L1 2C-3 7-8 7-11 2Z', '#E8E0F0', [-13, -18, 2, 5], { d: 0.35 }); flat(g, 'M-11-9L-6-7-10-4ZM-2-9L-5-6-1-4Z', '#160D22'); glow(g, -6, -6, 9, m.g, 0.55); line(g, 'M-10 1C-7 3-4 3-2 1', '#160D22', 1.2); }
      else { plate(g, 'M-14 9C-18-10-9-26 3-26 14-25 18-8 12 6L4-6-6-10-9 6Z', has('veil') ? '#DDEFF8' : c, [-13, -25, 12, 8]); flat(g, 'M-9-12H3V2L-3 5-8 1Z', '#0B1019'); ey(g, m, -7, -5, 1.900, 6); if (has('veil')) for (const x of [-8, 0, 8]) plate(g, poly(x - 3, -23, x, -36, x + 4, -22), m.g, [x - 3, -35, x + 4, -22]); }
      if (has('crown')) crown(g, m, 0, has('shroomhat') ? -31 : has('veil') ? -26 : -24, 0.9);
    });
    add('armF', [8, -44], [-28, -44, 18, 58], g => { if (has('staff')) { g.save(); g.translate(-14, 14); g.rotate(-0.08); line(g, 'M0 34V-26', has('veil') ? '#A9C6D8' : '#5B4630', 3); plate(g, 'M-7-24C-9-32 0-36 3-32 9-31 9-22 5-20', m.c, [-7, -34, 6, -20]); glow(g, 0, -28, 13, m.g, 0.9); gem(g, 0, -28, 5, m.g, 6); g.restore(); } plate(g, 'M-5-4C-8 4-14 9-19 11L-15 19C-6 17 5 10 6-2Z', c, [-14, 0, 5, 18]); flat(g, circ(-15, 15, 3.800), m.c, 1); }); return L;
  },
  shooter(m, f, has) {
    const L = PLAN.grunt(m, [], H(['x', has('hood') ? 'hood' : has('leaf') ? 'vine' : has('sling') ? 'apron' : has('needle') ? 'fur' : has('coilgun') ? 'coil' : 'aether'])).filter(p => p.n !== 'armF' && p.n !== 'armB');
    L.splice(0, 0, { n: 'armB', j: [-8, -40], box: [-26, -10, 10, 14], draw: g => plate(g, 'M4-4C-6-2-14 2-20 4L-18 10C-8 10 2 6 6 1Z', dark(m.b, 0.3), [-18, 0, 4, 8]) });
    L.push({ n: 'armF', j: [8, -40], box: [-52, -34, 20, 34], draw: g => { g.save(); g.translate(-16, 6);
      if (has('coilgun')) { plate(g, rr(-24, -5, 34, 10, 3), m.a, [0, -5, 0, 5]); for (const x of [-18, -11, -4]) line(g, `M${x}-6V6`, m.c, 3); flat(g, circ(-25, 0, 4), m.g, 1); glow(g, -25, 0, 12, m.g, 0.8); } else if (has('prism')) { plate(g, rr(-10, -4, 22, 8, 2), m.a, [0, -4, 0, 4]); gem(g, -18, 0, 10, m.g, 3, Math.PI); line(g, 'M-10-4L-2-9 8-6', m.c, 2); } else if (has('sling')) { line(g, 'M2 14L-2 0-12-10M-2 0L6-12', '#6B4A2C', 4); line(g, 'M-12-10C-4-2 12 0 14 4 14-2 10-8 6-12', '#D8C9A0', 1.3); glow(g, 14, 3, 12, m.g, 0.9); flat(g, circ(14, 3, 4.500), lite(m.g, 0.2), 1); } else if (has('needle')) { plate(g, rr(-14, -4, 28, 8, 2), m.b, [0, -4, 0, 4]); plate(g, poly(-14, -3, -36, 0, -14, 3), m.c, [-34, -3, -14, 3]); plate(g, poly(-6, -4, -10, -14, 0, -4), m.g, [-10, -14, 0, -4]); } else { line(g, 'M2-26L6 0 2 26', '#D8C9A0', 1); plate(g, 'M2-28C-9-20-14-10-13 0-14 10-9 20 2 28L0 21C-7 12-8 6-8 0-8-6-7-12 0-21Z', has('leaf') ? '#6B8F3A' : m.a, [-12, -26, 0, 24]); line(g, 'M6 0H-24', '#D8C9A0', 1.5); flat(g, poly(-22, -3, -31, 0, -22, 3), m.g, 0.8); if (has('leaf')) flat(g, 'M2-28C10-32 10-22 2-24Z', '#9CCB4E', 1); }
      g.restore(); plate(g, 'M-4-4C-8 0-12 2-18 2L-17 9C-8 10 4 6 6-2Z', has('hood') ? m.b : m.a, [-14, -2, 5, 8]); flat(g, circ(-17, 5.500, 3.700), m.b, 1); } }); return L;
  },
  totem(m, f, has) {
    const L = PLAN.robe(m, [], H(['x'])).filter(p => p.n !== 'armF'); const h = L.find(p => p.n === 'head'), hd = h.draw;
    h.draw = g => { hd(g); if (has('antler')) line(g, 'M-6-22C-12-28-10-36-16-38M-9-29L-18-30M6-22C12-28 10-36 16-38M9-29L18-30', '#D6C594', 3); if (has('crown')) crown(g, m, 0, -24, 0.9); h.box = [-32, -46, 30, 14]; }; h.box = [-32, -46, 30, 14];
    L.push({ n: 'armF', j: [8, -44], box: [-38, -62, 18, 58], draw: g => { g.save(); g.translate(-14, 14); line(g, 'M0 34V-42', has('torch') ? '#4A3A2C' : '#5B4630', 3.200);
      if (has('lantern')) { line(g, 'M0-42H-14', m.c, 2.6); plate(g, poly(-20, -38, -8, -38, -6, -22, -14, -17, -22, -22), m.a, [-20, -38, -8, -18]); glow(g, -14, -29, 18, m.g, 1); flat(g, rr(-18, -35, 8, 12, 2), lite(m.g, 0.4), 1); } else if (has('torch')) { plate(g, poly(-8, -40, 8, -40, 5, -28, -5, -28), m.c, [-8, -40, 7, -28]); glow(g, 0, -48, 16, m.g, 0.9); flat(g, 'M-7-39C-10-48-2-52-1-60 6-54 10-48 7-39Z', m.g, 1); flat(g, 'M-3-39C-4-45 0-47 1-52 4-47 5-43 3-39Z', '#FFE2A0'); } else if (has('chain')) { plate(g, circ(0, -46, 9), m.a, [-8, -54, 7, -38]); flat(g, circ(0, -46, 4.500), '#0D0916', 1); glow(g, 0, -46, 14, m.g, 0.9); for (let i = 0; i < 4; i++) line(g, ell(-9 - i * 1.5, -34 + i * 7, 2.200, 3.600), m.c, 1.6); } else { plate(g, 'M-9-36C-14-46-6-56 0-56 6-56 14-46 9-36Z', '#8A6A46', [-10, -54, 9, -36]); glow(g, 0, -45, 14, m.g, 0.8); gem(g, 0, -45, 5, m.g, 6); flat(g, 'M-9-37C-18-36-20-28-16-26-12-28-10-32-9-37Z', '#9CCB4E', 1); }
      g.restore(); plate(g, 'M-5-4C-8 4-14 9-19 11L-15 19C-6 17 5 10 6-2Z', m.a, [-14, 0, 5, 18]); flat(g, circ(-15, 15, 3.800), m.c, 1); } }); return L;
  },
  bug(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o }); const c = has('shard') ? '#7FB6D8' : has('boiler') ? m.a : has('leech') ? '#3A6A78' : has('glow') ? '#4A5486' : m.b, tall = has('legs') ? 1.5 : 1;
    const lg = (g, b) => line(g, `M0 0L-9 ${-7 * tall} -14 ${17 * tall}`, b ? dark(c, 0.55) : dark(c, 0.15), b ? 3.2 : 4); const by = -14 * tall - 4;
    for (const [n, x, b] of [['l1', -9, 1], ['l3', 14, 1]]) add(n, [x, -16 * tall], [-18, -14, 8, 30], g => lg(g, b));
    add('torso', [2, by], [-32, -42, 34, 20], g => {
      plate(g, 'M-22 2C-22-10-8-16 6-15 20-14 27-5 25 5 18 13-14 13-22 2Z', c, [-20, -14, 22, 10]);
      if (has('shell')) { plate(g, 'M-17 1C-16-20 0-30 10-28 24-25 31-9 28 5 14-1-4-2-17 1Z', has('aether') ? m.a : has('wind') ? '#8794C4' : m.a, [-14, -26, 24, 4]); line(g, 'M6-28C2-16 2-8 4-1M18-24C14-14 15-6 17 2', dark(m.a, 0.5), 1.8); if (has('aether')) { gem(g, 6, -14, 6, m.g, 6); } if (has('wind')) line(g, 'M-6-18C2-26 14-20 10-13 6-9 1-14 5-16', m.g, 2.200); }
      if (has('shell') && has('wind')) for (const [x, y, h, r] of [[2, -26, 15, 0.5], [13, -25, 17, 0.8], [23, -17, 15, 1.15]]) { g.save(); g.translate(x, y); g.rotate(r); plate(g, `M-4 3C-5-6-2-${h - 3} 3-${h} 1-${h - 7} 3-4 4 3Z`, m.c, [-4, -h, 4, 3]); g.restore(); }
      if (has('shell') && has('aether')) for (const [x, y, h, r] of [[4, -25, 18, -0.15], [15, -23, 13, 0.4]]) { g.save(); g.translate(x, y); g.rotate(r); plate(g, poly(-4, 3, -4, -h * 0.6, 0, -h, 4, -h * 0.6, 4, 3), m.g, [-4, -h, 4, 2], { l: 0.6 }); g.restore(); }
      if (has('shard')) for (const [x, h, r] of [[-10, 20, -0.3], [0, 30, 0], [11, 26, 0.25], [20, 16, 0.5]]) { g.save(); g.translate(x, -8); g.rotate(r); plate(g, poly(-6, 4, -4, -h * 0.7, 0, -h, 5, -h * 0.6, 6, 4), m.g, [-5, -h, 6, 4], { l: 0.6 }); g.restore(); }
      if (has('boiler')) { plate(g, rr(-10, -34, 28, 28, 9), m.c, [-8, -32, 16, -8]); line(g, 'M-10-20H18M4-34V-6', dark(m.c, 0.45), 1.8); flat(g, circ(4, -20, 5.500), '#1A1216', 1); glow(g, 4, -20, 12, m.g, 0.9); line(g, 'M12-34V-41', m.a, 4); }
      if (has('glow')) { glow(g, 14, -4, 20, m.g, 1); plate(g, ell(14, -4, 11, 10), m.g, [5, -13, 24, 5]); plate(g, 'M-6-12C2-26 14-28 18-24 12-16 4-10-6-12Z', '#CBD6F5', [-4, -24, 14, -12], { d: 0.2 }); }
      if (has('leech')) { for (const x of [-10, 0, 10, 19]) line(g, `M${x}-13C${x + 4}-4 ${x + 4} 4 ${x} 10`, dark(c, 0.45), 2); for (const x of [-5, 5, 15]) flat(g, circ(x, -5, 2.600), m.g, 0.7); }
    });
    for (const [n, x] of [['l2', -13], ['l4', 10], ['l5', 0]]) add(n, [x, -16 * tall], [-18, -14, 8, 30], g => lg(g, 0));
    add('head', [-18, by + 2], [-24, -26, 14, 14], g => { plate(g, 'M8-8C2-13-9-11-13-3-14 5-6 10 3 8Z', has('shard') ? m.b : c, [-12, -10, 7, 8]); ey(g, m, -7, -3, 2.600); ey(g, m, -1, -6, 1.700); if (has('leech')) { plate(g, circ(-11, 3, 6), '#1E4450', [-16, -2, -6, 8]); for (let i = 0; i < 6; i++) flat(g, circ(-11 + Math.cos(i) * 4, 3 + Math.sin(i) * 4, 1), '#EDE6D2'); } else line(g, 'M-11 4L-18 8M-8 7L-14 12', m.c, 2.4); if (has('shell') || has('glow')) line(g, 'M-6-9C-10-18-16-18-19-22M-2-10C-4-20-8-22-9-25', m.c, 1.8); if (has('crown')) crown(g, m, 0, -9, 0.75); }); return L;
  },
  shroom(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o });
    add('legB', [-5, -8], [-10, -4, 8, 12], g => plate(g, ell(-1, 4, 7, 4.500), '#B9A680', [-6, 0, 4, 8])); add('legF', [6, -8], [-10, -4, 8, 12], g => plate(g, ell(-1, 4, 7.500, 4.500), '#D8C9A0', [-6, 0, 4, 8]));
    if (has('staff')) add('armF', [-14, -26], [-18, -44, 12, 30], g => { line(g, 'M-6 24V-26', '#5B4630', 3); plate(g, 'M-16-28C-16-38 4-38 4-28L0-22H-12Z', '#7A5A3C', [-14, -36, 2, -24]); glow(g, -6, -32, 14, m.g, 1); flat(g, ell(-6, -29, 8, 3), m.g, 1); flat(g, circ(-4, 0, 4), '#EADFC0', 1); });
    add('torso', [0, -10], [-16, -26, 18, 8], g => { plate(g, 'M-11 2C-14-12-9-22 0-22 10-22 14-12 12 2 4 6-6 6-11 2Z', '#EADFC0', [-10, -20, 10, 4]); ey(g, m, -7, -9, 2.400, 8); flat(g, 'M-7-2C-4 1-1 1 1-2-1 3-5 3-7-2Z', '#4A2A20'); });
    add('head', [0, -28], [-34, -32, 34, 12], g => { plate(g, 'M-28 2C-28-16-12-27 1-27 16-27 29-16 28 2 16 9-16 9-28 2Z', has('crown') ? '#7E4A8E' : '#C4573C', [-24, -24, 22, 5]); flat(g, 'M-25 3C-14 7 14 7 25 3 14 11-14 11-25 3Z', '#EADFC0', 0.8); for (const [x, y, r] of [[-15, -8, 4.500], [-1, -18, 5.500], [14, -11, 4.500], [21, -2, 3], [-21, 0, 2.600]]) flat(g, circ(x, y, r), has('crown') ? m.g : '#F4E9CC', 0.8); if (has('crown')) crown(g, m, 0, -24, 1); }); return L;
  },
  ghost(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o }); const c = has('flame') ? '#D8552A' : has('cloud') ? '#8D9CC9' : has('orb') ? '#3A2A5C' : '#7C6CA6';
    add('tail', [2, -26], [-18, -6, 24, 30], g => plate(g, 'M-14-4C-10 8-4 12-6 22 2 20 4 14 8 18 14 26 20 24 18 16 20 8 18 2 14-4Z', dark(c, 0.15), [-12, -2, 14, 22], { rim: 0.4 }));
    add('armB', [-10, -38], [-24, -8, 10, 16], g => plate(g, 'M4-4C-6-4-14 0-20 8-12 10-2 10 6 4Z', dark(c, 0.3), [-16, -2, 4, 8]));
    add('torso', [0, -34], [-28, -34, 30, 16], g => {
      if (has('cloud')) { plate(g, 'M-22 6C-30-2-24-14-15-14-14-26 4-30 9-19 20-24 28-12 22-4 28 4 20 12 10 9 2 15-14 13-22 6Z', c, [-20, -24, 20, 10], { d: 0.35 }); flat(g, 'M-14 2C-8-3 8-3 14 2 8 6-8 7-14 2Z', '#232B4C'); ey(g, m, -8, 0, 2.600, 9); glow(g, 4, 6, 16, m.g, 0.5); }
      else { plate(g, 'M-16 10C-20-10-12-28 2-28 16-28 21-10 17 10 8 14-6 14-16 10Z', c, [-14, -26, 15, 10], { d: 0.35 }); if (has('flame')) { plate(g, 'M-10-22C-16-34-4-38-4-44M-10-22', c, [0, 0, 1, 1], { ink: 0 }); flat(g, 'M-12-20C-18-30-8-33-8-34 0-30 0-34 3-34 8-30 6-28 11-26 14-22 12-18 8-16Z', m.g, 1); flat(g, 'M-6 8C-9-6-2-14 1-22 6-14 12-4 7 8Z', '#FFC48A'); } if (has('broken')) { line(g, 'M-14-12L-4-6-10 4M12-18L4-8 12 2', '#0D0916', 2); flat(g, poly(16, -14, 25, -20, 22, -8), c, 1); flat(g, poly(-18, -2, -27, 2, -19, 8), c, 1); } if (has('orb')) { glow(g, 0, -4, 24, m.g, 0.8); gem(g, 0, 0, 8, m.g, 8); } flat(g, 'M-12-14C-9-18-5-17-4-12-7-9-10-9-12-14ZM-1-13C1-17 5-17 7-12 5-9 1-9-1-13Z', '#0B0713'); ey(g, m, -8, -13, 1.900, 10); }
      if (has('crown')) crown(g, m, 0, has('cloud') ? -24 : -27, 0.95);
    });
    add('armF', [8, -36], [-26, -8, 12, 16], g => plate(g, 'M5-4C-6-5-16 0-22 9-14 12-2 11 7 4Z', c, [-18, -2, 5, 9])); return L;
  },
  drone(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o });
    add('rotor', [2, -58], [-26, -6, 26, 6], g => { flat(g, ell(-12, 0, 12, 2.600), rgba(m.c, 0.75), 0.9); flat(g, ell(12, 0, 12, 2.600), rgba(m.c, 0.75), 0.9); flat(g, circ(0, 0, 3), m.c, 1); });
    add('armB', [-6, -26], [-20, -4, 10, 22], g => line(g, 'M0 0L-8 8-5 17', dark(m.a, 0.4), 3.4));
    add('torso', [2, -38], [-28, -26, 28, 20], g => {
      line(g, 'M0-14V-20', m.c, 3.4);
      if (has('arm') && has('aether')) { for (const s of [-1, 1]) { plate(g, rr(s * 18 - 4.500, -9, 9, 19, 3), m.c, [s * 18 - 4, -9, s * 18 + 4, 9]); line(g, `M${s * 18} -3V4M${s * 18 - 2.500} 0.500H${s * 18 + 2.500}`, m.g, 1.8); } } else if (has('arm')) { line(g, 'M10-8L22-16', dark(m.a, 0.3), 3.4); for (let i = 0; i < 3; i++) plate(g, ell(23, -15 - i * 4.500, 6 - i, 2.200), m.c, [17, -17 - i * 4.500, 28, -13 - i * 4.500]); flat(g, circ(23, -28, 3), m.g, 1); }
      if (has('mirror')) { plate(g, 'M0-24L16-10 14 10 0 20-14 10-16-10Z', m.c, [-14, -22, 13, 16]); plate(g, 'M0-18L11-8 10 7 0 14-10 7-11-8Z', has('aether') ? '#BFF7F2' : '#CFC4E8', [-10, -16, 9, 12], { l: 0.8, d: 0.45 }); line(g, 'M-6-8L3-13M-6 0L7-9', '#FFFFFF', 1.6); ey(g, m, 0, 0, 3); }
      else if (has('prism')) { glow(g, 0, -2, 28, m.g, 0.6); gem(g, 0, -2, 18, m.g, 6); line(g, ell(0, -2, 23, 7), m.c, 2.400); ey(g, { g: '#E2574C' }, -6, -3, 2.800); }
      else { plate(g, 'M-17-4C-16-15-6-17 2-16 14-15 19-6 17 3 12 12-10 12-16 5Z', m.a, [-15, -14, 14, 8]); plate(g, circ(-7, -3, 7.500), m.b, [-13, -9, -1, 4]); ey(g, m, -8, -3, 3.400); line(g, 'M4-14C8-4 8 2 5 10', m.c, 2); if (has('aether')) gem(g, 11, -3, 3.600, m.g, 6); } if (has('crown')) crown(g, m, 0, -21, 0.85);
    });
    add('armF', [6, -26], [-22, -4, 10, 26], g => { if (has('arm') || has('mirror')) { line(g, 'M0 0L-9 9-6 18', m.a, 4); line(g, 'M-6 18L-12 22M-6 18L-2 23', m.c, 3); } }); return L;
  },
  bird(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o }); const c = has('blade') ? m.a : '#D5DCEF';
    const wing = (g, b) => { const q = b ? dark(c, 0.35) : c; if (has('blade')) { for (let i = 0; i < 4; i++) plate(g, poly(i * 6, 0, 8 + i * 10, -30 + i * 7, 13 + i * 9, -8 + i * 3), i % 2 ? m.c : q, [i * 6, -28, 12 + i * 9, 0]); } else { plate(g, 'M-4 4C2-18 18-32 40-34 34-26 38-22 30-19 34-14 24-10 26-6 16-2 8 6-4 4Z', q, [0, -30, 30, 0], { d: 0.35 }); line(g, 'M2 0C10-14 20-22 32-28', m.g, 1.8); } };
    add('wingB', [-2, -46], [-8, -38, 44, 10], g => wing(g, true)); add('tail', [16, -40], [-4, -10, 26, 12], g => plate(g, poly(-2, -3, 22, -8, 16, 0, 22, 7, -2, 4), c, [0, -6, 18, 5]));
    add('torso', [0, -42], [-22, -14, 22, 16], g => { plate(g, 'M-16-4C-8-12 12-10 19-2 12 10-6 12-16 5Z', c, [-14, -10, 14, 8], { d: 0.4 }); if (has('blade')) gem(g, 2, 0, 4.500, m.g, 6); else line(g, 'M-8 4C0 7 6 5 11 1', m.a, 2.4); });
    add('head', [-15, -47], [-24, -22, 12, 12], g => { plate(g, 'M8 4C6-10-4-13-9-7-11 0-4 7 8 4Z', c, [-8, -10, 6, 5]); plate(g, poly(-8, -6, -22, 0, -7, 1), m.c, [-20, -4, -7, 1]); ey(g, m, -4, -4, 2.200); if (!has('blade')) flat(g, poly(0, -10, 6, -19, 7, -7), m.g, 1); if (has('crown')) crown(g, m, 1, -9, 0.7); });
    add('wingF', [2, -44], [-8, -38, 44, 10], g => wing(g)); return L;
  },
  tower(m, f, has) {
    const L = [], add = (n, j, box, draw, o = {}) => L.push({ n, j, box, draw, ...o }); const c = has('obelisk') ? '#3A2E58' : has('bell') ? '#4A5688' : m.a;
    add('legB', [-12, -12], [-12, -4, 12, 16], g => plate(g, poly(-6, -2, 6, -2, 9, 12, -10, 12), dark(c, 0.45), [-6, 0, 7, 12])); add('legF', [13, -12], [-12, -4, 12, 16], g => plate(g, poly(-7, -2, 7, -2, 10, 12, -11, 12), dark(c, 0.15), [-7, 0, 8, 12]));
    if (has('crane')) add('armB', [10, -62], [-52, -32, 12, 60], g => { line(g, 'M4 6L-34-22', m.c, 6); line(g, 'M4 6L-34-22', dark(m.c, 0.4), 1.5); line(g, 'M-34-22V14', '#C9C2B4', 1.6); plate(g, 'M-42 14H-26V26C-26 34-42 34-42 26Z', m.b, [-42, 14, -26, 32]); line(g, 'M-34 32C-34 44-46 42-44 36', m.c, 3.4); });
    add('torso', [0, -12], [-32, -72, 34, 8], g => {
      if (has('obelisk')) { plate(g, poly(-18, 2, -13, -52, 0, -68, 13, -52, 19, 2), c, [-14, -60, 16, 2]); line(g, 'M-6-46H6M-8-36L0-30 8-36M-9-20H9M0-14V-4', m.g, 2.2); glow(g, 0, -30, 26, m.g, 0.5); ey(g, m, -4, -46, 3); }
      else if (has('bell')) { line(g, 'M-22 2L-16-58H16L22 2', m.b, 6); line(g, 'M-20-58H20', m.c, 6); plate(g, 'M-14-46C-14-56 14-56 14-46L18-18C20-12-20-12-18-18Z', TOK.brass, [-14, -52, 14, -12]); line(g, 'M-16-26H16', TOK.brassD, 2.4); flat(g, circ(0, -8, 5), m.g, 1.2); glow(g, 0, -8, 14, m.g, 0.8); ey(g, m, -7, -36, 2.400, 10); }
      else { plate(g, 'M-22 2L-20-40C-18-56 18-58 21-40L24 2Z', c, [-18, -50, 20, 2]); if (has('furnace')) { plate(g, 'M-15-6V-26C-15-38 9-38 9-26V-6Z', '#1B1418', [-14, -34, 8, -6], { rim: 0.2 }); glow(g, -3, -18, 22, m.g, 1); flat(g, 'M-11-7C-14-18-6-20-5-28 1-22 7-18 4-7Z', m.g); flat(g, 'M-7-7C-8-14-3-15-2-20 2-14 3-11 1-7Z', '#FFE2A0'); } if (has('eye')) { plate(g, circ(-2, -46, 13), m.c, [-12, -56, 8, -36]); flat(g, circ(-4, -46, 8), '#150D10', 1); ey(g, m, -5, -46, 4.500); } else if (!has('furnace')) ey(g, m, -9, -34, 2.600, 11); if (has('reson')) { for (const y of [-14, -26, -38]) line(g, ell(0, y, 26 - (y + 38) * 0.1, 6), m.g, 2.2); gem(g, -1, -50, 9, m.g, 8); } line(g, 'M-21-2H23M-20-40C-8-44 10-44 21-40', m.c, 2.600); if (has('shield')) plate(g, 'M-26-4V-44L-16-50V2Z', m.c, [-26, -46, -16, 0]); }
      if (has('crown')) crown(g, m, 0, has('obelisk') ? -64 : has('bell') ? -60 : has('eye') ? -58 : -51, 1);
    });
    if (has('reson') || has('furnace')) add('armF', [18, -46], [-24, -8, 14, 44], g => { plate(g, 'M-5-4C-10 6-12 16-11 26H1C4 16 7 6 6-2Z', c, [-7, 0, 5, 26]); plate(g, rr(-16, 22, 18, 16, 5), m.c, [-15, 22, 2, 37]); });
    return L;
  }
};
const PLAN_POSE = {
  walk2(P, w, amp = 0.5) { const q = Math.sin(w / 8); P.legF.r = q * amp; P.legB.r = -q * amp; return Math.abs(Math.cos(w / 8)); }
};
export function enemyParts(id, phase = 1) {
  const d = ENEMY_BY_ID[id]; if (d.tier === 'boss') return bossParts(id, phase); return PLAN[d.plan](MAT[d.biome], d.feats, H(d.feats), d.scale);
}
export function enemyPose(id, anim, t, a, walk, ph = 1) {
  const d = ENEMY_BY_ID[id]; if (d.tier === 'boss') return bossPose(id, anim, t, a, walk, ph);
  const P = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = {})) }), s = Math.sin(t * 2.4 + d.scale * 9), R = { x: 0, y: 0, r: 0, sx: d.scale, sy: d.scale, parts: P }; const mv = anim === 'walk' || anim === 'run';
  P.torso.y = s * 0.5; P.head.y = s * 0.9; P.armF.y = s * 0.6; P.armB.y = s * 0.6; P.cape.r = -0.04 - s * 0.04;
  const w = a < 0 ? 0 : a < 0.45 ? a / 0.45 : 0, h = a >= 0.45 ? Math.max(0, 1 - (a - 0.45) / 0.5) : 0; // windup, hit
  switch (d.plan) {
    case 'grunt': case 'brute': case 'shooter': if (mv) { R.y = -PLAN_POSE.walk2(P, walk, d.plan === 'brute' ? 0.32 : 0.5) * 2.4; P.torso.r = -0.05; P.armF.r = Math.sin(walk / 8) * 0.22; P.armB.r = -Math.sin(walk / 8) * 0.3; P.cape.r -= 0.2; } if (d.plan === 'shooter') { P.armF.x = h * 6; P.armF.r = -h * 0.12 + w * 0.05; P.torso.r = h * 0.08; } else { P.armF.r = (P.armF.r || 0) + w * 1.5 - h * 1.1; P.torso.r = (P.torso.r || 0) + w * 0.16 - h * 0.22; P.armB.r = (P.armB.r || 0) + (d.plan === 'brute' ? w * 0.9 - h * 0.8 : 0); R.x = w * 3 - h * 10; } break;
    case 'beast': { const p = walk / 9; if (mv) { P.l1.r = Math.sin(p) * 0.6; P.l2.r = Math.sin(p + 0.7) * 0.6; P.l3.r = Math.sin(p + 3.1) * 0.6; P.l4.r = Math.sin(p + 3.8) * 0.6; R.y = -Math.abs(Math.sin(p)) * 3; R.r = Math.sin(p) * 0.04; } P.tail.r = Math.sin(t * 4.8) * 0.14; P.head.r = w * 0.4 - h * 0.35; P.head.x = w * 4 - h * 8; R.x += w * 4 - h * 12; break; }
    case 'robe': case 'totem': case 'ghost': case 'drone': R.y = -5 + Math.sin(t * 2.4 + d.scale * 5) * 2.6; if (mv) R.r = -0.06; P.armF.r = (P.armF.r || 0) + w * 0.5 - h * 0.45; P.armF.y -= (w + h) * 5; P.armB.r = w * 0.6 - h * 0.3; P.tail.r = Math.sin(t * 2.4 + 1) * 0.12; P.tail.sy = 1 + Math.sin(t * 4.8) * 0.06; P.tail.s = 1; P.rotor.s = 1; P.rotor.sy = 0.8 + Math.sin(t * 9.6) * 0.25; P.rotor.x = Math.sin(t * 9.6 + 1) * 1.5; break;
    case 'bug': { const p = walk / 5; for (let i = 1; i < 6; i++) P['l' + i].r = mv ? Math.sin(p + i * 1.9) * 0.4 : Math.sin(t * 2.4 + i) * 0.03; if (mv) R.y = -Math.abs(Math.sin(p)) * 1.4; P.head.r = w * 0.35 - h * 0.3; R.x = w * 3 - h * 9; break; }
    case 'shroom': if (mv) { const p = Math.abs(Math.sin(walk / 10)); R.y = -p * 7; R.sy = d.scale * (0.94 + p * 0.1); R.sx = d.scale * (1.05 - p * 0.08); } P.head.r = s * 0.04 + w * 0.14 - h * 0.24; P.armF.r = w * 0.4 - h * 0.5; R.x = -h * 7; break;
    case 'bird': { const q = Math.sin(t * 9.6); P.wingF.r = q * 0.5 - 0.1; P.wingB.r = q * 0.5; R.y = -8 - q * 3; R.r = mv ? -0.06 : 0; P.head.x = -h * 7; R.x = w * 5 - h * 10; break; }
    case 'tower': if (mv) { const p = Math.sin(walk / 9); P.legF.y = Math.min(0, p) * 5; P.legB.y = Math.min(0, -p) * 5; R.r = p * 0.045; } P.armB.r = w * 0.4 - h * 0.9; P.armF.r = w * 1.2 - h * 0.9; R.r += w * 0.06 - h * 0.09; break;
  }
  if (anim === 'stun') { R.r += Math.sin(t * 9) * 0.05; P.head.r = Math.sin(t * 9 + 1) * 0.12; }
  if (anim === 'skill' && a >= 0) { R.y -= 6 * (w + h); R.sx *= 1 + 0.06 * (w + h); R.sy *= 1 + 0.08 * (w + h); }
  return R;
}
export const elColor = id => EL[ENEMY_BY_ID[id].el].c;
