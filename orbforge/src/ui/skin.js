// Interface skin: frames, logo and marks are painted by the same code that paints the world.
import { mk, plate, flat, line, glow, gem, poly, circ, rr, rgba, lite, dark, mix, TOK, P } from '../render/gfx.js';
const oct = (a, b, c) => poly(a + c, a, b - c, a, b, a + c, b, b - c, b - c, b, a + c, b, a, b - c, a, a + c);
function frame(fn) { const c = mk(96, 96), g = c.getContext('2d'); fn(g); return `url(${c.toDataURL()})`; }
const fill = (g, d, stops, y0 = 0, y1 = 96) => { const q = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, c]) => q.addColorStop(p, c)); g.fillStyle = q; g.fill(P(d)); };
function button(top, mid, low, rim, ink = '#070B12') {
  return frame(g => { const d = oct(5, 91, 13); flat(g, oct(5, 94, 13), ink); fill(g, d, [[0, top], [0.33, mid], [0.67, mid], [1, low]]); g.save(); g.clip(P(d)); line(g, oct(7.5, 88.5, 12), rim, 3); line(g, 'M20 9H76', 'rgba(255,255,255,.55)', 3); g.restore(); line(g, d, ink, 3.4); });
}
export function installSkin(root) {
  const S = root.style, set = (k, v) => S.setProperty('--f-' + k, v);
  set('panel', frame(g => { // forged plate: brass outer edge, steel body, corner rivets
    const d = oct(4, 92, 17); flat(g, oct(3, 95, 17), '#05080E'); fill(g, d, [[0, '#D9BC7C'], [0.3, '#9C7C42'], [0.7, '#80632F'], [1, '#4E3B1B']]); line(g, oct(5.5, 90.5, 16.5), 'rgba(255,238,196,.55)', 1.6); const e = oct(10, 86, 14.5); flat(g, e, '#0A101A'); fill(g, oct(12, 84, 13.5), [[0, '#1D2C40'], [0.34, '#141F30'], [0.66, '#141F30'], [1, '#101A29']]); line(g, oct(13.5, 82.5, 13), 'rgba(140,176,208,.22)', 1.6);
    for (const [x, y] of [[17.5, 17.5], [78.5, 17.5], [17.5, 78.5], [78.5, 78.5]]) { flat(g, circ(x, y, 3.4), '#05080E'); plate(g, circ(x, y, 2.7), '#C6A15B', [x - 2, y - 2, x + 2, y + 3], { ink: 0.6 }); }
  }));
  set('card', frame(g => { const d = oct(5, 91, 12); flat(g, oct(4, 93, 12), '#05080E'); fill(g, d, [[0, '#4A6580'], [1, '#22344A']]); fill(g, oct(8, 88, 10.5), [[0, '#22344A'], [0.34, '#1A2839'], [0.66, '#1A2839'], [1, '#152131']]); line(g, 'M22 10.500H74', 'rgba(255,255,255,.22)', 2); }));
  set('cardon', frame(g => { const d = oct(5, 91, 12); flat(g, oct(4, 93, 12), '#05080E'); fill(g, d, [[0, '#A6FFF6'], [1, '#22958F']]); fill(g, oct(9, 87, 10), [[0, '#234B5A'], [0.34, '#1B3646'], [0.66, '#1B3646'], [1, '#142A38']]); }));
  set('cardgold', frame(g => { const d = oct(5, 91, 12); flat(g, oct(4, 93, 12), '#05080E'); fill(g, d, [[0, '#FFE9A6'], [1, '#A47A2E']]); fill(g, oct(9, 87, 10), [[0, '#4A3B20'], [0.34, '#332A1B'], [0.66, '#332A1B'], [1, '#282116']]); }));
  set('well', frame(g => { const d = oct(5, 91, 11); fill(g, d, [[0, '#05080E'], [0.9, '#1B2A3C'], [1, '#3A526A']]); fill(g, oct(7.5, 88.5, 10), [[0, '#070C14'], [0.34, '#0C1420'], [0.66, '#0C1420'], [1, '#0F1927']]); }));
  set('btn', button('#4B6681', '#2E445B', '#1D2D3F', 'rgba(150,184,212,.35)')); set('go', button('#9CFFF6', '#2FC2BE', '#137A7C', 'rgba(220,255,252,.55)')); set('gold', button('#FFE6A8', '#D2A64E', '#8A6526', 'rgba(255,244,214,.5)')); set('bad', button('#F09A8C', '#B8483F', '#6E2320', 'rgba(255,220,214,.35)')); set('off', button('#35424F', '#26313D', '#1C2530', 'rgba(255,255,255,.06)'));
  set('ribbon', frame(g => { const d = 'M2 20H94L84 48 94 76H2L12 48Z'; flat(g, d, '#05080E'); fill(g, 'M8 24H86L78 48 86 72H8L17 48Z', [[0.2, '#C6A15B'], [0.8, '#6E5226']]); }));
}
// ORBFORGE lettering, built from strokes; the O letters hold two orbs
const LET = {
  O: [66, 'M17 10H49L59 20V60L49 70H17L7 60V20Z'], R: [60, 'M9 74V10H42L52 20V34L42 43H9M34 43L53 73'], B: [59, 'M9 10H40L49 18V30L41 38H9M41 38L52 47V61L42 70H9V10'], F: [52, 'M9 74V10H48M9 40H40'], G: [64, 'M57 24L45 10H17L7 20V60L17 70H47L57 60V43H36'], E: [53, 'M49 10H9V70H49M9 40H41']
};
export function drawLogo(g, w, t = 0, sub = 'AETHERFALL') {
  const word = 'ORBFORGE', tot = [...word].reduce((a, c) => a + LET[c][0] + 5, -5), s = w / tot; g.save(); g.scale(s, s); let x = 0, oi = 0;
  const all = []; for (const c of word) { all.push([x, c]); x += LET[c][0] + 5; }
  for (const [px, c] of all) { g.save(); g.translate(px, 4); line(g, LET[c][1], 'rgba(3,6,12,.75)', 24, 'butt'); g.translate(0, -4); line(g, LET[c][1], '#070B12', 22, 'butt'); g.restore(); }
  for (const [px, c] of all) { g.save(); g.translate(px, 0); const q = g.createLinearGradient(0, 0, 0, 80); q.addColorStop(0, '#FFF1C8'); q.addColorStop(0.28, '#E3BF74'); q.addColorStop(0.52, '#A9803C'); q.addColorStop(0.56, '#D8B062'); q.addColorStop(1, '#5E431B'); line(g, LET[c][1], q, 15, 'butt'); line(g, LET[c][1], 'rgba(255,250,228,.5)', 2, 'butt');
    if (c === 'O') { const cl = oi++ ? TOK.arkana : TOK.aether, k = 0.75 + 0.25 * Math.sin(t * 2 + oi * 2); glow(g, 33, 40, 30, cl, 0.8 * k); const r = g.createRadialGradient(28, 33, 1, 33, 40, 14); r.addColorStop(0, '#FFFFFF'); r.addColorStop(0.4, lite(cl, 0.25)); r.addColorStop(1, dark(cl, 0.5)); g.fillStyle = r; g.fill(P(circ(33, 40, 12.5))); line(g, circ(33, 40, 12.5), '#070B12', 2); flat(g, 'M25 34C27 30 32 29 35 30 31 32 28 34 26 37Z', 'rgba(255,255,255,.8)'); } g.restore(); }
  if (sub) { g.font = '800 21px system-ui, "Segoe UI", Roboto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = [...sub], W = 23, x0 = tot / 2 - (L.length - 1) * W / 2; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#070B12'; L.forEach((c, i) => g.strokeText(c, x0 + i * W, 104)); g.fillStyle = '#C9F7F3'; L.forEach((c, i) => g.fillText(c, x0 + i * W, 104)); for (const d of [-1, 1]) { const a = tot / 2 + d * (L.length * W / 2 + 8); line(g, `M${a} 104H${tot / 2 + d * (tot / 2 - 8)}`, '#070B12', 7); line(g, `M${a} 104H${tot / 2 + d * (tot / 2 - 8)}`, TOK.brass, 3); gem(g, a + d * 4, 104, 6, TOK.aether, 4); } }
  g.restore(); return { w, h: s * (sub ? 120 : 84) };
}
export function logoCanvas(w, dpr = 2, sub) { const r = 509 / 120, c = mk(w * dpr, w / (sub === '' ? 509 / 84 : r) * dpr), g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(w * 0.02, w * 0.02); drawLogo(g, w * 0.96, 1, sub === undefined ? 'AETHERFALL' : sub); return c; }
// app icon: orb caught in a forge ring
export function drawAppIcon(g, s) {
  g.save(); g.scale(s / 100, s / 100); const b = g.createRadialGradient(50, 40, 6, 50, 50, 74); b.addColorStop(0, '#2C4A66'); b.addColorStop(1, '#0A101B'); g.fillStyle = b; g.fillRect(0, 0, 100, 100); plate(g, oct(12, 88, 22), TOK.brass, [20, 12, 80, 88], { ink: 2.4 }); flat(g, oct(23, 77, 16), '#0C1420', 2); glow(g, 50, 50, 40, TOK.aether, 0.9); const r = g.createRadialGradient(43, 41, 2, 50, 50, 21); r.addColorStop(0, '#FFFFFF'); r.addColorStop(0.45, lite(TOK.aether, 0.2)); r.addColorStop(1, dark(TOK.aether, 0.55)); g.fillStyle = r; g.fill(P(circ(50, 50, 19))); line(g, circ(50, 50, 19), '#070B12', 2.4); line(g, 'M34 55C42 44 58 60 66 46', mix(TOK.arkana, '#FFFFFF', 0.35), 4); flat(g, 'M39 41C42 36 49 34 54 36 48 38 44 41 41 46Z', 'rgba(255,255,255,.85)'); for (const [x, y] of [[50, 17.500], [82.500, 50], [50, 82.500], [17.500, 50]]) gem(g, x, y, 5, TOK.arkana, 4); g.restore();
}
export { rr, rgba };
