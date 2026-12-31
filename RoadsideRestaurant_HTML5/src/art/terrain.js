// Zemin üretimi: piksel başına yumuşak köşe ağırlıkları + gürültü → düzenli kare hissi vermeyen organik kenarlar.
import { Px, PAL, SEASON_PAL, ramp, mix, hex, rgb } from './px.js';
import { TILE } from '../core/util.js';

function ih(x, y, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vn(x, y, s) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); const p = ih(X, Y, s), q = ih(X + 1, Y, s), r = ih(X, Y + 1, s), t = ih(X + 1, Y + 1, s); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b; }
const CLS = { g: 0, m: 0, X: 0, ' ': 9, d: 1, r: 2, s: 3, a: 4, w: 5, o: 6, k: 7, b: 8, f: 10, t: 11, c: 12, v: 13, '#': 14, F: 15, R: 16 };
const PRI = [0, 0.02, 0.05, 0.03, 0.01, 0, 0];

function palette(season) {
  const sp = SEASON_PAL[season], g = ramp(sp.grass), g2 = ramp(sp.grass2), W = season === 'winter';
  const dirt = ramp(sp.dirt), road = ramp(mix(sp.dirt, '#8d7f76', 0.42)), st = ramp(W ? '#aeb0b4' : '#b0a694'), sand = ramp(W ? '#e2dccb' : '#e5cf98');
  const water = W ? ['#4f7691', '#5c87a0', '#7fa9bb', '#b9d3dc'] : season === 'autumn' ? ['#44708a', '#517f95', '#73a0ab', '#b4d2cf'] : ['#457f96', '#5290a3', '#76b0b4', '#c3e0d6'];
  return { W, grass: [mix(g2[2], g2[1], 0.35), g2[2], g[2], mix(g[2], g[3], 0.7), g[4]], meadow: W ? g[2] : mix(sp.grass, PAL.leafD, 0.16), blade: W ? '#b4c3cd' : mix(sp.grass2, '#3f5a3c', 0.45), bladeL: mix(sp.grass, sp.dry, 0.75), dry: hex(sp.dry), edge: W ? hex('#b9c6cf') : mix(sp.grass2, '#4a5a34', 0.42), dirt, road, st, sand, water: water.map(hex), flower: sp.flower.map(hex) };
}
const pals = {};
const palOf = (s) => (pals[s] = pals[s] || palette(s));

// 12 tutam/çiçek deseni
const TUFT = [['b..b', 'b.b.', '.bb.'], ['.l..b', '.lb.b', '..bb.'], ['b.l', 'bbl', '.b.'], ['l.b.l', '.bbb.'], ['..b', 'b.b', '.b.'], ['b...b', 'bl.lb', '.blb.']];

export function renderGround(map, season, x0, y0, w, h) {
  const p = new Px(w, h), P = palOf(season), d = p.d, mw = map.w, mh = map.h, G = map.ground;
  const code = (cx, cy) => { cx = cx < 0 ? 0 : cx >= mw ? mw - 1 : cx; cy = cy < 0 ? 0 : cy >= mh ? mh - 1 : cy; return G[cy].charCodeAt(cx); };
  const cc = new Int8Array(128); for (const k in CLS) cc[k.charCodeAt(0)] = CLS[k];
  const raw = (cx, cy) => (cx < 0 || cy < 0 || cx >= mw || cy >= mh ? 9 : cc[G[cy].charCodeAt(cx)]);
  const M = 'm'.charCodeAt(0), indoor = map.indoor;
  const cls = new Uint8Array((w + 4) * (h + 4)), wt = new Float32Array((w + 4) * (h + 4)), W4 = w + 4;
  const ws = new Float32Array(20);
  for (let j = -2; j < h + 2; j++) for (let i = -2; i < w + 2; i++) {
    const X = x0 + i, Y = y0 + j, own = cc[code(Math.floor(X / 16), Math.floor(Y / 16))];
    const k = (j + 2) * W4 + i + 2;
    if (indoor || own >= 7) { cls[k] = own; wt[k] = 1; continue; }
    const fx = X / 16 - 0.5, fy = Y / 16 - 0.5, ax = Math.floor(fx), ay = Math.floor(fy), u = fx - ax, v = fy - ay;
    ws.fill(0);
    const add = (cx, cy, q) => { let c = cc[code(cx, cy)]; if (c === 7 || c === 8) c = 5; if (c > 8) c = 0; ws[c] += q; };
    add(ax, ay, (1 - u) * (1 - v)); add(ax + 1, ay, u * (1 - v)); add(ax, ay + 1, (1 - u) * v); add(ax + 1, ay + 1, u * v);
    const nz = (vn(X / 7, Y / 7, 5) - 0.5) * 0.34 + (vn(X / 3, Y / 3, 9) - 0.5) * 0.14;
    let best = 0, bw = ws[0] + nz; for (let c = 1; c < 7; c++) if (ws[c] > 0 && ws[c] + PRI[c] - nz * 0.4 > bw) { bw = ws[c] + PRI[c] - nz * 0.4; best = c; }
    cls[k] = best; wt[k] = ws[best];
  }
  const at = (i, j) => cls[(j + 2) * W4 + i + 2];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x0 + i, Y = y0 + j, c = at(i, j), tx = X & 15, ty = Y & 15; let col;
    if (c === 0) {
      const mead = code(Math.floor(X / 16), Math.floor(Y / 16)) === M, n = vn(X / 26, Y / 22, 1) * 0.65 + vn(X / 9, Y / 8, 2) * 0.35, dt = ((X + Y) & 1) * 0.05;
      const q = n + dt + (ih(X, Y, 3) - 0.5) * 0.07;
      col = q < 0.3 ? P.grass[0] : q < 0.44 ? P.grass[1] : q < 0.63 ? P.grass[2] : P.grass[3];
      if (mead) col = mix(col, P.meadow, 0.4);
      if (!P.W && n > 0.72 && ((X + Y * 3) % 5 === 0)) col = P.dry;
      if (at(i, j + 1) !== 0 || at(i, j - 1) !== 0 || at(i - 1, j) !== 0 || at(i + 1, j) !== 0) col = P.edge; else if (at(i, j - 2) !== 0 && at(i, j - 2) !== 9) col = P.grass[3];
    } else if (c === 1 || c === 2) {
      const r = c === 1 ? P.dirt : P.road, n = vn(X / 14, Y / 9, 4) * 0.6 + vn(X / 4, Y / 4, 6) * 0.4;
      col = n < 0.36 ? mix(r[2], r[1], 0.45) : n > 0.66 ? r[3] : r[2];
      if (c === 2) { const ry = vn(X / 40, 0, 8) * 3, yy = (Y - ry) % 48; if (yy > 13 && yy < 17 && ih(X >> 2, Y, 2) > 0.25) col = mix(r[2], r[1], 0.6); if (yy > 31 && yy < 35 && ih(X >> 2, Y, 2) > 0.25) col = mix(r[2], r[1], 0.6); }
      const pb = ih(X >> 1, Y >> 1, 12); if (pb > 0.985) col = (X & 1) && (Y & 1) ? r[1] : r[4]; 
      if (at(i, j - 1) === 0 || at(i, j - 2) === 0) col = mix(r[1], r[0], 0.12); else if (at(i, j + 1) === 0) col = r[3];
      if (P.W && n > 0.6 && c === 1) col = mix(col, '#e4e9ea', 0.55);
    } else if (c === 3) {
      const row = Math.floor(Y / 8), ox = (row & 1) * 6 + Math.floor(ih(0, row, 7) * 5), cx = Math.floor((X + ox) / 12), lx = (X + ox) - cx * 12, ly = Y - row * 8, tone = ih(cx, row, 11);
      const r = P.st; col = tone < 0.25 ? mix(r[2], r[1], 0.35) : tone > 0.8 ? mix(r[2], '#c79a74', 0.3) : tone > 0.55 ? mix(r[2], r[3], 0.5) : r[2];
      if (lx === 0 || ly === 0 || ((lx === 1 || lx === 11) && (ly === 1 || ly === 7))) col = mix(r[1], r[2], 0.2); else if (ly === 1 || lx === 1) col = r[3]; else if (ly === 7) col = mix(col, r[1], 0.4);
      if (ih(X, Y, 13) > 0.985) col = mix(col, r[1], 0.4);
      if (at(i, j - 1) === 0 || at(i, j + 1) === 0 || at(i + 1, j) === 0 || at(i - 1, j) === 0) col = r[1];
      if (P.W && vn(X / 12, Y / 10, 21) > 0.7) col = mix(col, '#eef2f2', 0.6);
    } else if (c === 4) {
      const n = vn(X / 16, Y / 5, 14) * 0.7 + vn(X / 5, Y / 4, 15) * 0.3, r = P.sand; col = n < 0.35 ? mix(r[2], r[1], 0.3) : n > 0.68 ? r[3] : r[2]; if (ih(X, Y, 16) > 0.988) col = r[4]; else if (ih(X, Y, 17) > 0.992) col = r[1];
      if (at(i, j - 1) === 0) col = mix(r[1], r[2], 0.4);
      if (at(i, j + 1) === 5 || at(i, j + 2) === 5 || at(i, j - 1) === 5 || at(i + 2, j) === 5 || at(i - 2, j) === 5) col = mix(r[1], r[2], 0.35);
    } else if (c === 5) {
      const q = wt[(j + 2) * W4 + i + 2], n = vn(X / 18, Y / 7, 18), r = P.water; col = q < 0.78 ? r[2] : q < 0.93 + (n - 0.5) * 0.3 ? r[1] : n > 0.56 ? r[1] : r[0];
      if (((Y + Math.floor(vn(X / 9, Y / 3, 19) * 6)) % 9) === 0 && vn(X / 11, Y / 5, 20) > 0.6) col = mix(col, r[2], 0.75);
      if (at(i, j - 1) !== 5 && at(i, j - 1) < 7) col = r[3]; else if (at(i, j - 2) !== 5 && at(i, j - 2) < 7) col = mix(r[0], '#2f4a5e', 0.35); else if (at(i, j + 1) !== 5 && at(i, j + 1) < 7) col = r[3]; else if ((at(i - 1, j) !== 5 && at(i - 1, j) < 7) || (at(i + 1, j) !== 5 && at(i + 1, j) < 7)) col = r[3];
    } else if (c === 6) {
      const s = ramp('#8d6242'); col = s[2]; if (ih(X, Y, 22) > 0.9) col = s[1]; if (ih(X >> 1, Y >> 1, 23) > 0.95) col = s[3]; if (tx === 0 || ty === 0) col = mix(s[2], s[1], 0.5); if (at(i, j - 1) === 0 || at(i, j - 2) === 0) col = s[1];
    } else if (c === 7) { // iskele: yatay tahtalar
      const r = ramp('#b98d5c'), pl = Math.floor(Y / 5), t = ih(Math.floor(X / 32), pl, 24), left = code(Math.floor(X / 16) - 1, Math.floor(Y / 16)), right = code(Math.floor(X / 16) + 1, Math.floor(Y / 16)), K = 'k'.charCodeAt(0);
      col = t < 0.3 ? mix(r[2], r[1], 0.3) : t > 0.7 ? mix(r[2], r[3], 0.5) : r[2]; const py = Y - pl * 5; if (py === 4) col = r[0]; else if (py === 0) col = r[3]; if (ih(X >> 3, pl, 25) > 0.9 && py === 2) col = r[1];
      if (left !== K && tx < 2) col = tx ? r[1] : r[0]; if (right !== K && tx > 13) col = tx === 15 ? r[0] : r[1]; if ((left !== K && tx === 4) || (right !== K && tx === 11)) if (py === 2) col = r[0];
      if (code(Math.floor(X / 16), Math.floor(Y / 16) + 1) !== K && ty > 12) col = ty > 13 ? r[0] : r[1];
      if (P.W && vn(X / 9, Y / 7, 26) > 0.66 && py !== 4) col = '#e6edee' && hex('#e6edee');
    } else if (c === 8) { // köprü: yatay tahta + yan korkuluk
      const r = ramp('#a97a4c'), pl = Math.floor(Y / 4), py = Y - pl * 4, bx = X - 23 * 16; col = ih(0, pl, 27) > 0.5 ? r[2] : mix(r[2], r[3], 0.45); if (py === 3) col = r[0]; else if (py === 0) col = r[3];
      if (bx < 4 || bx > 27) { col = bx === 0 || bx === 31 ? r[0] : bx === 1 || bx === 28 ? r[4] : r[1]; if ((Y % 16) < 4) col = (Y % 16) === 0 ? r[4] : bx === 0 || bx === 31 ? r[0] : r[2]; }
      if (P.W && bx > 5 && bx < 27 && vn(X / 9, Y / 7, 26) > 0.62 && py !== 3) col = hex('#e6edee');
    } else if (c === 10) { // salon parkesi
      const r = FL, pl = Math.floor(Y / 8), py = Y - pl * 8, off = Math.floor(ih(pl, 3, 28) * 40), sg = Math.floor((X + off) / 40), t = ih(sg, pl, 29); col = t < 0.33 ? mix(r[2], r[1], 0.2) : t > 0.7 ? mix(r[2], r[3], 0.45) : r[2]; if (py === 7) col = mix(r[1], r[2], 0.25); else if (py === 0) col = mix(col, r[3], 0.4); if ((X + off) % 40 === 0 && py !== 7) col = r[1]; if (ih(X >> 3, Y, 30) > 0.965 && py > 1 && py < 6) col = mix(col, r[1], 0.3);
    } else if (c === 11) { const a = KT[0], b = KT[1], ck = ((X >> 3) + (Y >> 3)) & 1; col = ck ? a[2] : b[2]; const lx = X & 7, ly = Y & 7; if (lx === 0 || ly === 0) col = ck ? a[3] : b[3]; if (lx === 7 || ly === 7) col = ck ? a[1] : mix(b[1], b[2], 0.4); if (ih(X, Y, 31) > 0.985) col = mix(col, '#6d5a50', 0.25);
    } else if (c === 12) { const r = BF, pl = Math.floor(X / 7), px = X - pl * 7, t = ih(pl, Math.floor((Y + pl * 13) / 48), 32); col = t < 0.4 ? mix(r[2], r[1], 0.22) : t > 0.75 ? mix(r[2], r[3], 0.4) : r[2]; if (px === 6) col = mix(r[1], r[2], 0.2); else if (px === 0) col = mix(col, r[3], 0.35); if ((Y + pl * 13) % 48 === 0) col = r[1];
    } else if (c === 13) { const r = VD, pl = Math.floor(X / 6), px = X - pl * 6, t = ih(pl, 1, 33); col = t < 0.4 ? mix(r[2], r[1], 0.22) : r[2]; if (px === 5) col = r[0]; else if (px === 0) col = r[3]; if ((Y % 48) === 0) col = r[1]; if (((Y % 48) === 4 || (Y % 48) === 44) && px === 2) col = r[0]; if (P.W && vn(X / 14, Y / 12, 34) > 0.72 && px !== 5) col = hex('#e6edee');
    } else if (c === 14) { const r = WC; const U = cc[code(Math.floor(X / 16), Math.floor((Y - 1) / 16))], D = cc[code(Math.floor(X / 16), Math.floor((Y + 1) / 16))], L = cc[code(Math.floor((X - 1) / 16), Math.floor(Y / 16))], Rr = cc[code(Math.floor((X + 1) / 16), Math.floor(Y / 16))]; col = r[2]; if (((X >> 2) + (Y >> 2)) % 7 === 0) col = mix(r[2], r[1], 0.25); if (tx === 7 && ty < 15) col = mix(r[2], r[1], 0.3); if (L !== 14 && (tx < 2)) col = tx ? r[3] : r[0]; if (Rr !== 14 && tx > 13) col = tx === 15 ? r[0] : r[1]; if (U !== 14 && ty < 2) col = ty ? r[3] : r[0]; if (D !== 14 && ty > 12) col = ty === 15 ? r[0] : r[1];
    } else if (c === 15) col = wallFace(X, Y, cc, code, at, i, j);
    else if (c === 16) {
      const cx = Math.floor(X / 16), cy = Math.floor(Y / 16), side = raw(cx - 1, cy) === 16 || raw(cx + 1, cy) === 16, vert = !side || (raw(cx, cy - 1) === 16 && raw(cx, cy + 1) === 16 && !side), w3 = WD, r = VD;
      if (vert && (tx < 5 || tx > 10)) continue; if (vert) col = tx < 5 || tx > 10 ? hex('#1c1a24') : tx === 5 ? w3[4] : tx === 10 ? w3[0] : ty < 3 ? w3[3] : w3[2];
      else col = ty < 2 ? w3[4] : ty < 5 ? w3[2] : ty === 5 ? w3[0] : tx % 5 === 2 ? w3[2] : tx % 5 === 3 ? w3[1] : ty < 13 ? mix(r[1], '#1c1a24', 0.55) : ty < 15 ? w3[1] : w3[0];
    } else { if (indoor) continue; col = hex('#1c1a24'); }
    d[j * w + i] = hex(col);
  }
  if (!indoor) decorate(p, map, P, at, x0, y0, w, h);
  return p;
}
const FL = ramp('#c08a58'), BF = ramp('#a9714c'), VD = ramp('#b99163'), KT = [ramp('#dfc9a4'), ramp('#b9775a')], WC = ramp('#6a4636'), PL = ramp('#ecd6ab'), PK = ramp('#dfe0cd'), WD = ramp('#8b5d40');
function wallFace(X, Y, cc, code, at, i, j) { // iki karo yükseklikte duvar: sıva + ahşap lambri
  const cx = Math.floor(X / 16), cy = Math.floor(Y / 16), up = cc[code(cx, cy - 1)] === 15, dn = cc[code(cx, cy + 1)], two = dn === 15 || up, kitchen = (cc[code(cx, cy + (up ? 1 : dn === 15 ? 2 : 1))] === 11), ty = Y & 15, ly = up ? 16 + ty : two ? ty : 8 + ty, H = two ? 32 : 24, r = kitchen ? PK : PL;
  if (ly < 3) return WC[ly === 0 ? 0 : 1]; if (ly < 5) return mix(r[1], r[2], 0.45);
  const wy = H - ly;
  if (wy <= 11) { if (wy === 11) return WD[4]; if (wy === 10) return WD[1]; if (wy <= 2) return wy === 2 ? WD[3] : WD[0]; if (kitchen) { const tx = X & 7, t = (Math.floor(X / 8) + (wy > 6 ? 1 : 0)) & 1; if (tx === 0 || wy === 6) return hex('#cfd3c4'); return t ? hex('#8fb0a6') : hex('#a5c2b6'); } const px = X % 10; return px === 0 ? WD[0] : px === 1 ? WD[3] : ih(X >> 2, Y, 35) > 0.9 ? mix(WD[2], WD[1], 0.5) : WD[2]; }
  const n = vn(X / 9, Y / 6, 36); if (n > 0.72) return mix(r[2], r[3], 0.4); if (n < 0.24) return mix(r[2], r[1], 0.12);
  return r[2];
}
function decorate(p, map, P, at, x0, y0, w, h) { // sabit tohumlu çim tutamı, çiçek, taş
  const c0 = Math.floor((x0 - 8) / 11), c1 = Math.floor((x0 + w + 8) / 11), r0 = Math.floor((y0 - 8) / 11), r1 = Math.floor((y0 + h + 8) / 11), sd = map.id.length * 7 + map.w;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const q = ih(c, r, 40 + sd); if (q > 0.46) continue;
    const X = c * 11 + Math.floor(ih(c, r, 41) * 8) - x0, Y = r * 11 + Math.floor(ih(c, r, 42) * 8) - y0;
    if (X < -6 || Y < -6 || X >= w + 2 || Y >= h + 2) continue;
    const ok = (a, b) => a >= -2 && b >= -2 && a < w + 2 && b < h + 2 ? at(a, b) === 0 : code0(map, a + x0, b + y0);
    if (!ok(X, Y) || !ok(X + 5, Y + 3) || !ok(X - 1, Y + 4)) continue;
    if (q < 0.045) { const f = P.flower[Math.floor(ih(c, r, 43) * 4)]; p.set(X, Y, f).set(X + 2, Y, f).set(X + 1, Y - 1, f).set(X + 1, Y + 1, f).set(X + 1, Y, '#f6dc7a').set(X + 1, Y + 2, P.blade).set(X + 1, Y + 3, P.blade); if (ih(c, r, 44) > 0.5) p.set(X + 5, Y + 2, f).set(X + 6, Y + 3, f).set(X + 4, Y + 3, f).set(X + 5, Y + 4, f).set(X + 5, Y + 3, '#f6dc7a'); } else if (q < 0.065) { const s = P.st; p.rect(X, Y, 4, 2, s[2]).hl(X, Y, 3, s[4]).hl(X + 1, Y + 2, 3, s[1]).set(X + 4, Y + 1, s[1]); } else p.stamp(X, Y, TUFT[Math.floor(ih(c, r, 45) * TUFT.length)], { b: P.blade, l: P.bladeL });
  }
}
const code0 = (map, X, Y) => { const cx = Math.floor(X / 16), cy = Math.floor(Y / 16); if (cx < 0 || cy < 0 || cx >= map.w || cy >= map.h) return true; const c = map.ground[cy][cx]; return c === 'g' || c === 'm'; };

// Sürülmüş toprak karosu (kuru/ıslak) — komşuya göre kenar
export function soilTile(wet, v = 0) { const p = new Px(TILE, TILE), s = ramp(wet ? '#5f4334' : '#94673f'); p.rect(0, 1, 16, 14, s[2]); for (const y of [2, 7, 12]) { p.hl(1, y, 14, s[3]).hl(0, y + 1, 16, s[2]).hl(1, y + 2, 14, s[1]).hl(0, y + 3, 16, s[0]); for (let x = 1; x < 15; x += 3) if (ih(x, y, 50 + v) > 0.45) p.set(x, y + 1, s[ih(x, y, 51 + v) > 0.5 ? 4 : 1]); } if (wet) for (let k = 0; k < 4; k++) p.set(2 + ((k * 5 + v * 3) % 12), 3 + k * 3, '#8fa9b0'); p.set(0, 1, 0).set(15, 1, 0).set(0, 14, 0).set(15, 14, 0); return p; }
// Su parıltısı: 4 kare
export function waterGlint(f, v, season) { const p = new Px(16, 16), c = palOf(season).water, y = 4 + (v * 5) % 8, x = 2 + (v * 7) % 7, n = [2, 5, 7, 4][f]; p.hl(x + [2, 1, 0, 2][f], y, n, c[3]); if (f === 1 || f === 2) p.hl(x + 3, y + 1, 3, c[2]); if (f === 2) p.set(x - 1, y, c[2]).set(x + 7, y, c[2]); p.hl((x + 6) % 11, (y + 7) % 15, [3, 2, 0, 1][f], c[2]); return p; }
export { vn, ih, palOf, rgb };
