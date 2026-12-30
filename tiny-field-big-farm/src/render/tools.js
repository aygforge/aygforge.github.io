// Seven harvest tools. Origin = the cutting point under the pointer; art spans about 70x70.
import { ell, line, lin, poly, rr, rad, TAU } from './draw.js';

const STEEL = ['#f4f6f3', '#c3ccd0', '#8a979e'];
function handle(c, x0, y0, x1, y1, w) { line(c, [[x0, y0], [x1, y1]], '#6b4226', w + 2); line(c, [[x0, y0], [x1, y1]], '#b27a45', w); line(c, [[x0 - 0.8, y0 - 0.8], [x1 - 0.8, y1 - 0.8]], 'rgba(255,225,170,.5)', w * 0.25); }
function crescent(c, R, thick, a0, a1) {
  c.beginPath(); c.arc(0, 0, R, a0, a1); c.arc(thick * 0.55, thick * 0.4, R - thick * 0.72, a1 - 0.05, a0 + 0.02, true); c.closePath();
  c.fillStyle = lin(c, -R, -R, R, R, ...STEEL); c.fill(); c.strokeStyle = '#5f6d74'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke();
}
function wheel(c, x, y, R, spin = 0) {
  ell(c, x, y, R, R, '#3b332d'); ell(c, x, y, R * 0.62, R * 0.62, '#f0cf6d'); ell(c, x, y, R * 0.24, R * 0.24, '#8a5a2c');
  for (let i = 0; i < 4; i++) { const a = spin + (i / 4) * TAU; line(c, [[x, y], [x + Math.cos(a) * R * 0.58, y + Math.sin(a) * R * 0.58]], '#a9782f', R * 0.13); }
}
function reel(c, x, y, w, R, spin) {
  rr(c, x - w / 2, y - R, w, R * 2, 4, 'rgba(70,40,25,.35)');
  for (let i = 0; i < 6; i++) { const yy = y + Math.sin(spin + (i / 6) * TAU) * R, z = Math.cos(spin + (i / 6) * TAU); if (z > -0.3) { line(c, [[x - w / 2, yy], [x + w / 2, yy]], z > 0.4 ? '#ffd766' : '#c98f2f', 2.6); } }
  for (const s of [-1, 1]) { ell(c, x + (s * w) / 2, y, 2.6, R + 1.5, '#8f3a30'); }
}
function cutterBar(c, w, y) {
  for (let i = 0; i < w / 6; i++) poly(c, [[-w / 2 + i * 6, y], [-w / 2 + i * 6 + 3, y - 7], [-w / 2 + i * 6 + 6, y]], '#e9eef0', '#7b8a91', 0.8);
  rr(c, -w / 2 - 2, y - 1, w + 4, 6, 2, lin(c, 0, y, 0, y + 6, '#cf5a4a', '#93352c'));
}

const PAINT = [
  (c) => { handle(c, 12, 14, 25, 28, 5.5); crescent(c, 19, 9, -2.75, 0.75); ell(c, 12.5, 14.5, 4, 4, '#d6a748'); },
  (c) => { handle(c, 17, 19, 32, 35, 6); crescent(c, 26, 12, -2.95, 0.8); ell(c, 17.5, 19.5, 5, 5, '#e6b64d'); line(c, [[13, 23], [22, 15]], '#b5443a', 2.6); },
  (c) => { handle(c, 22, -14, 34, 44, 4.6); handle(c, 26, 14, 14, 18, 3.4); handle(c, 30, 30, 18, 33, 3.4);
    c.beginPath(); c.moveTo(25, -17); c.quadraticCurveTo(-8, -30, -36, 2); c.quadraticCurveTo(-10, -16, 23, -7); c.closePath(); c.fillStyle = lin(c, 0, -26, 0, 2, ...STEEL); c.fill(); c.strokeStyle = '#5f6d74'; c.lineWidth = 1.3; c.stroke(); ell(c, 23, -12, 4.5, 5.5, '#b5443a'); },
  (c, spin) => { handle(c, -9, 14, -16, 42, 4); handle(c, 9, 14, 16, 42, 4); line(c, [[-18, 42], [18, 42]], '#b5443a', 6); rr(c, -17, 2, 34, 15, 5, lin(c, 0, 2, 0, 17, '#e0705c', '#a83e33')); wheel(c, -22, 9, 8, spin); wheel(c, 22, 9, 8, spin); reel(c, 0, -5, 38, 8, spin); },
  (c, spin) => { handle(c, 0, 20, 0, 44, 5); line(c, [[-12, 44], [12, 44]], '#7a4a2a', 6); rr(c, -13, 1, 26, 21, 6, lin(c, 0, 0, 0, 22, '#f6d169', '#cf922c')); rr(c, -8, 6, 16, 6, 3, '#6b4226'); ell(c, 0, 17, 2.6, 2.6, '#fff3c0');
    c.save(); c.translate(0, -7); ell(c, 0, 0, 33, 14, 'rgba(230,238,240,.38)'); for (let i = 0; i < 3; i++) { const a = spin * 1.4 + (i / 3) * Math.PI; const dx = Math.cos(a) * 33, dy = Math.sin(a) * 14; poly(c, [[-dx, -dy - 2], [dx, dy - 2], [dx, dy + 3], [-dx, -dy + 3]], i ? '#cfd8db' : '#f4f6f3', '#7b8a91', 1); } ell(c, 0, 0, 6, 4.4, '#b5443a'); c.restore(); },
  (c, spin) => { wheel(c, -21, 22, 10, spin); wheel(c, 21, 22, 10, spin); rr(c, -19, 2, 38, 28, 8, lin(c, 0, 0, 0, 30, '#e3705c', '#b5443a', '#86302b')); rr(c, -12, 8, 24, 7, 3, '#5d221e'); for (let i = -8; i <= 8; i += 4) line(c, [[i, 9.5], [i, 13.5]], '#f0b7a4', 1.2); rr(c, 10, -14, 6, 17, 2, '#6d6a66'); ell(c, 13, -14, 4, 2, '#45413c'); ell(c, -12, 23, 3, 3, '#ffe9a0'); ell(c, 12, 23, 3, 3, '#ffe9a0'); reel(c, 0, -8, 58, 9, spin); cutterBar(c, 62, 3); },
  (c, spin) => { wheel(c, -29, 24, 13, spin); wheel(c, 29, 24, 13, spin); rr(c, -26, -6, 52, 38, 8, lin(c, 0, -6, 0, 32, '#e3705c', '#b5443a', '#7f2d28')); rr(c, -26, 15, 52, 5, 0, '#f4cd66'); rr(c, -16, -30, 32, 30, 6, lin(c, 0, -30, 0, 0, '#f7ead0', '#dcc39a')); rr(c, -12, -25, 24, 16, 4, lin(c, -12, -25, 12, -9, '#dff1f5', '#8fbccb')); poly(c, [[-19, -29], [-14, -36], [14, -36], [19, -29]], '#a94d42'); line(c, [[24, -8], [36, -24], [46, -22]], '#d9a441', 6); rr(c, 20, -20, 5, 15, 2, '#5b5651'); for (const x of [-20, 20]) ell(c, x, 7, 3.6, 3.6, rad(c, x, 7, 4, '#ffffff', '#ffe38a')); reel(c, 0, -2, 84, 10, spin); cutterBar(c, 90, 11); },
];
/** Harvest rank -> art; `spin` animates reels and wheels. */
export function paintTool(c, rank, spin = 0.6) { PAINT[rank](c, spin); }
export const TOOL_BOX = Object.freeze({ x: -50, y: -42, w: 100, h: 92 });

