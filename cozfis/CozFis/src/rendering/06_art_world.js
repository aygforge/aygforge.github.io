'use strict';
/* ---- 06_art_world.js ---- */
/* =====================================================================
   06_art_world.js : kasaba, 7 bölge × 3 av noktası, ev içi, deniz haritası, gökyüzü/su/hava
   ===================================================================== */
const RW = 1500, SPOT_X = [260, 750, 1240], SURF = 214;
const REGION_PAL = {
  sakin_liman: { sky: ['#6fbce6', '#b9e2f2', '#f4ecd6'], sea: ['#3aa4bc', '#1f6e8e', '#0e3a5a'], land: '#7aa85a', land2: '#5a8a48', rock: '#a89888' },
  yesil_koy: { sky: ['#7cc8e8', '#c0e8ee', '#eef2d8'], sea: ['#2fb4a2', '#1a7c7a', '#0c4450'], land: '#5aa04a', land2: '#3e7e3a', rock: '#a8a08a' },
  kayalik_adalar: { sky: ['#62b0e0', '#b0daf0', '#e8eadc'], sea: ['#2f90c2', '#1a5c90', '#0c2e58'], land: '#8a9a5a', land2: '#6a7a48', rock: '#9a8a7a' },
  serin_akintilar: { sky: ['#74a4c8', '#b0cade', '#dce4e6'], sea: ['#3a80a2', '#225c7c', '#10304a'], land: '#6a8a6a', land2: '#4a6a52', rock: '#7a8088' },
  sisli_kuzey: { sky: ['#8698ac', '#b4c0cc', '#d6dade'], sea: ['#3a6272', '#22424e', '#101e28'], land: '#3e5a4a', land2: '#2a4238', rock: '#5a626a' },
  gunes_adalari: { sky: ['#40b4f0', '#9cdef8', '#f8f0d0'], sea: ['#28d2c8', '#18a2ba', '#0a5a8a'], land: '#5ab84a', land2: '#3a8a3a', rock: '#c8b89a' },
  derin_mavi: { sky: ['#4a8ed8', '#96c6ec', '#e0ecf0'], sea: ['#1e5cb2', '#123c82', '#08164a'], land: '#4a7a5a', land2: '#3a5a48', rock: '#6a7480' }
};
const WX_TINT = { sunny: null, cloudy: ['#9aa6b4', 0.32], rain: ['#6a7686', 0.5], fog: ['#cfd5da', 0.55], wind: ['#a8bcc8', 0.18] };
const tint = (c, wx) => { const t = WX_TINT[wx]; return t ? mix(c, t[0], t[1]) : c; };

/* ---------- gökyüzü ---------- */
function skyCanvas(key, pal, wx, h) {
  return Atlas.get('sky:' + key + ':' + wx + ':' + h, () => {
    const pb = new PB(LW, h);
    if (REGION_PAL[key.split(":")[0]] || /^(pier|town)(:|$)/.test(key)) Harbour.sky(pb,key,pal,wx);
    else bandGradient(pb, 0, 0, LW, h, [[0, tint(pal[0], wx)], [0.6, tint(pal[1], wx)], [1, tint(pal[2], wx)]]);
    return pb;
  });
}
function cloudPB(v, c1, c2) {
  const r = mulberry(v * 77 + 3); const w = 46 + v * 10, h = 18; const pb = new PB(w, h + 2);
  for (let i = 0; i < 6; i++) { const cx = 8 + r() * (w - 16), cy = 9 + r() * 4, rx = 6 + r() * 8, ry = 4 + r() * 4; pb.ellipse(cx, cy, rx, ry, c1, (x, y) => y > cy + ry * 0.3 ? c2 : c1); }
  pb.rect(4, h - 4, w - 8, 3, c2);
  return pb;
}
const cloudSprite = (v, wx) => Atlas.get('cloud:' + v + wx, () => wx === 'rain' ? cloudPB(v, '#9aa2ae', '#7a8290') : (wx === 'cloudy' || wx === 'fog') ? cloudPB(v, '#dfe3e8', '#bcc4cc') : cloudPB(v, '#ffffff', '#dfe8ef'));
const sunSprite = () => Atlas.get('sun', () => { const pb = new PB(30, 30); pb.ellipse(15, 15, 14, 14, '#fff2c0'); pb.ellipse(15, 15, 10, 10, '#ffe27a'); pb.ellipse(13, 13, 5, 5, '#fff8de'); return pb; });
/* ---------- su ---------- */
function waveFrame(seaKey, sea, f) {
  return Atlas.get('wave:' + seaKey + ':' + f, () => {
    const pb = new PB(128, 12); const top = light(sea[0], 0.45), body = sea[0], foam = '#f4fbff';
    for (let x = 0; x < 128; x++) {
      const a = (x / 128) * Math.PI * 2;
      const h = Math.round(1.4 * Math.sin(a * 2 + f / 8 * Math.PI * 2) + 0.8 * Math.sin(a * 5 - f / 8 * Math.PI * 4));
      const y0 = 4 + h;
      for (let y = y0; y < 12; y++) pb.set(x, y, y === y0 ? foam : (y === y0 + 1 ? top : body));
      if (h <= -1 && (x + f) % 7 === 0) pb.set(x, y0 + 2, light(body, 0.2));
    }
    return pb;
  });
}
function underwaterCanvas(key, sea, wx, h) {
  return Atlas.get('uw:' + key + wx + h, () => { const pb = new PB(LW, h); if (REGION_PAL[key.split(":")[0]] || /^pier(:|$)/.test(key)) Harbour.water(pb,sea,wx); else bandGradient(pb, 0, 0, LW, h, [[0, tint(sea[0], wx)], [0.35, tint(sea[1], wx)], [1, tint(sea[2], wx)]]); return pb; });
}
/* ---------- doğa yardımcıları ---------- */
function ridge(pb, x0, x1, base, top, amp, freq, seed, c, cTop, snowAt) {
  for (let x = x0; x < x1; x++) {
    const h = top + amp * fbm(x * freq, seed, 4); const yr = Math.round(base - h);
    for (let y = yr; y < base; y++) {
      let col = c;
      if (y < yr + 2) col = cTop;
      else if (snowAt != null && h > snowAt && y < yr + (h - snowAt) * 0.6 + 2) col = (ihash(x, y, 3) < 0.15) ? '#dfe8f0' : '#f4f8fb';
      else if (dith(x, y, (y - yr) / Math.max(1, base - yr) * 0.6)) col = dark(c, 0.08);
      pb.set(x, y, col);
    }
  }
}
function treeRound(pb, x, y, r, c1, c2, trunk) {
  pb.rect(x - 1, y - r, 2, r + 1, trunk || '#6a4a2a');
  const rr = mulberry(x * 13 + y);
  for (let i = 0; i < 5; i++) { const ox = (rr() - 0.5) * r * 1.2, oy = -r - rr() * r * 0.8; pb.ellipse(x + ox, y + oy, r * 0.6 + 1, r * 0.5 + 1, c1, (px, py) => py > y + oy + 1 ? c2 : (ihash(px, py, 1) < 0.12 ? light(c1, 0.2) : c1)); }
}
function pine(pb, x, y, h, c1, c2, snow) {
  pb.rect(x, y - 3, 1, 3, '#4a3020');
  for (let k = 0; k < 4; k++) { const ty = y - 3 - k * h / 4.5, w = (h / 3) * (1 - k / 5); pb.poly([[x - w, ty], [x + 0.5, ty - h / 3], [x + w + 1, ty]], c1, (px, py) => px > x ? c2 : c1); if (snow) for (let px = Math.round(x - w * 0.5); px <= x + w * 0.5; px++) pb.set(px, Math.round(ty - h / 6) + 1, '#f4f8fb'); }
}
function cypress(pb, x, y, h, c1, c2) { pb.ellipse(x, y - h / 2, 2.5, h / 2, c1, (px) => px > x ? c2 : c1); pb.rect(x, y - 1, 1, 2, '#4a3020'); }
function palm(pb, x, y, h, lean) {
  let px = x, py = y;
  for (let i = 0; i < h; i++) { const t = i / h; px = x + lean * t * t * h * 0.35; py = y - i; pb.set(Math.round(px), py, i % 3 ? '#9a7040' : '#7a5228'); pb.set(Math.round(px) + 1, py, '#b08850'); }
  const cx = Math.round(px), cy = py;
  for (const [dx, dy] of [[-9, 3], [-7, 6], [8, 3], [7, 6], [-3, -4], [4, -4], [0, 7]]) { for (let k = 0; k <= 10; k++) { const t = k / 10; const xx = cx + dx * t, yy = cy + dy * t + Math.sin(t * Math.PI) * -2 + t * t * 3; pb.set(Math.round(xx), Math.round(yy), k % 2 ? '#3a9a3a' : '#5ab84a'); pb.set(Math.round(xx), Math.round(yy) + 1, '#2a7a2a'); } }
  pb.ellipse(cx, cy + 1, 1.5, 1.5, '#7a5228'); pb.set(cx + 2, cy + 2, '#8a6030');
}
function rocks(pb, x, base, w, h, c, seed) {
  const r = mulberry(seed || x);
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const rx = w * (0.2 + r() * 0.3), ry = h * (0.4 + r() * 0.6), cx = x + (i + 0.5) / n * w + (r() - 0.5) * 6, cy = base - ry * 0.5;
    pb.ellipse(cx, cy, rx, ry, c, (px, py) => { const t = (py - (cy - ry)) / (2 * ry); if (t < 0.18) return light(c, 0.3); if (px < cx - rx * 0.4) return dark(c, 0.12); if (t > 0.75) return dark(c, 0.25); return ihash(px, py, 5) < 0.08 ? dark(c, 0.15) : c; });
  }
}
function cliff(pb, x0, x1, top, base, c, seed, cap) {
  const W = Math.max(1, x1 - x0), H = base - top;
  for (let x = x0; x < x1; x++) {
    const u = (x - x0) / W, ed = Math.min(u, 1 - u);
    const sh = ed < 0.3 ? Math.pow(1 - ed / 0.3, 1.7) * H * 0.6 : 0;
    const e = Math.round(top + sh + 14 * (fbm(x * 0.04, seed) - 0.5) + 4 * (vnoise(x * 0.35, seed + 7) - 0.5));
    for (let y = e; y < base; y++) {
      const d = y - e; let col = ((y + Math.round(fbm(x * 0.08, seed + 2) * 6)) % 9 === 0) ? dark(c, 0.16) : c;
      if (d < 2) col = light(c, 0.3); else if (cap && d < 4 + Math.round(vnoise(x * 0.5, seed) * 3)) col = (ihash(x, y, seed) < 0.2) ? dark(cap, 0.15) : cap;
      if (ihash(x, y, seed) < 0.05) col = dark(c, 0.22);
      if (u < 0.5 && dith(x, y, (0.5 - u) * 0.9)) col = mix(col, dark(c, 0.3), 0.35);
      pb.set(x, y, col);
    }
  }
}
function house(pb, x, y, w, h, wall, roof) {
  pb.rect(x, y - h, w, h, wall); pb.rect(x, y - h, 1, h, dark(wall, 0.15));
  pb.poly([[x - 2, y - h], [x + w / 2, y - h - h * 0.6], [x + w + 2, y - h]], roof);
  for (let wx = x + 2; wx < x + w - 2; wx += 4) pb.rect(wx, y - h + 3, 2, 2, '#4a6a8a');
  pb.rect(x + w / 2 - 1, y - 3, 2, 3, dark(roof, 0.2));
}
function lighthouse(pb, x, y, h, c1, c2) {
  for (let i = 0; i < h; i++) { const w = Math.round(lerp(5, 3, i / h)); pb.rect(x - w, y - i, w * 2, 1, Math.floor(i / 5) % 2 ? c1 : c2); pb.set(x - w, y - i, dark(Math.floor(i / 5) % 2 ? c1 : c2, 0.2)); }
  pb.rect(x - 4, y - h - 2, 8, 2, '#3a3a42'); pb.rect(x - 3, y - h - 6, 6, 4, '#f6e27a'); pb.rect(x - 3, y - h - 8, 6, 2, '#3a3a42'); pb.set(x, y - h - 9, '#3a3a42');
}
function island(pb, cx, base, w, h, land, sand, trees) {
  pb.ellipse(cx, base, w / 2, h, land, (x, y) => y > base - 2 ? sand : (y < base - h * 0.7 ? light(land, 0.15) : land));
  if (trees) for (let i = 0; i < trees; i++) palm(pb, cx - w / 4 + i * (w / 2 / Math.max(1, trees - 1)), base - h * 0.6, 10 + (i % 2) * 4, i % 2 ? 1 : -1);
}
function seagrass(pb, x, y, h, c) { for (let k = 0; k < 3; k++) { let px = x + k * 2; for (let i = 0; i < h - k * 2; i++) { px += Math.sin(i * 0.4 + k) * 0.3; pb.set(Math.round(px), y - i, i % 4 ? c : light(c, 0.2)); } } }
function kelp(pb, x, y, h, c) { let px = x; for (let i = 0; i < h; i++) { px += Math.sin(i * 0.15 + x) * 0.5; pb.set(Math.round(px), y - i, c); pb.set(Math.round(px) + 1, y - i, dark(c, 0.2)); if (i % 6 === 3) { pb.set(Math.round(px) + 2, y - i, light(c, 0.15)); pb.set(Math.round(px) + 3, y - i + 1, light(c, 0.15)); } } }
function coral(pb, x, y, s, c) {
  const br = (px, py, a, len, d) => { if (d > 4 || len < 2) return; const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len; pb.line(px, py, ex, ey, d % 2 ? c : light(c, 0.2)); pb.line(px + 1, py, ex + 1, ey, dark(c, 0.15)); br(ex, ey, a - 0.5, len * 0.7, d + 1); br(ex, ey, a + 0.5, len * 0.7, d + 1); };
  br(x, y, -Math.PI / 2, s, 0);
}
function seabed(pb, x0, x1, ybf, c1, c2, seed, amp) {
  const tops = new Int16Array(pb.w);
  for (let x = x0; x < x1; x++) { const top = Math.round(ybf(x) - (amp || 6) * fbm(x * 0.03, seed)); tops[x] = top; for (let y = top; y < pb.h; y++) pb.set(x, y, y < top + 1 ? light(c1, 0.25) : (dith(x, y, (y - top) / 20) ? c2 : c1)); if (x % 9 === 0) pb.set(x, top + 2, light(c1, 0.35)); }
  return tops;
}
/* ---------- bölge sahnesi üretimi ---------- */
function genRegion(rid, season) {
  const pal = REGION_PAL[rid]; const FW = 640 + Math.round((RW - 640) * 0.15), MW = 640 + Math.round((RW - 640) * 0.45);
  const far = new PB(FW, SURF), mid = new PB(MW, SURF), near = new PB(RW, SURF + 40), bed = new PB(RW, LH - SURF);
  const winter = season === 'winter', autumn = season === 'autumn';
  const leaf = autumn ? ['#c8843a', '#a8642a'] : (winter ? ['#7a8a7a', '#5a6a5e'] : [pal.land, pal.land2]);
  const midX = (sx, scr) => Math.round(scr + (sx - 180) * 0.45), farX = (sx, scr) => Math.round(scr + (sx - 180) * 0.15);
  const BH = LH - SURF; // seabed yüksekliği
  const DP = x => 62 * Math.pow(1 - x / RW, 1.25); const YB = x => BH - 6 - DP(x);
  const r = mulberry(hash32(rid, season));
  switch (rid) {
    case 'sakin_liman': {
      ridge(far, 0, FW, SURF, 34, 26, 0.012, 11, '#8aa8b8', '#a8c4d0');
      ridge(mid, 0, MW, SURF, 10, 18, 0.02, 12, leaf[1], leaf[0]);
      for (let i = 0; i < 26; i++) house(mid, 40 + i * 30 + Math.round(r() * 10), SURF - 14 - Math.round(r() * 10), 10 + Math.round(r() * 6), 8 + Math.round(r() * 5), ['#f2ead8', '#e8d8b8', '#d8e4ec'][i % 3], ['#c8643a', '#a84a3a', '#d8784a'][i % 3]);
      for (let i = 0; i < 18; i++) cypress(mid, 30 + i * 56 + r() * 20, SURF - 8, 16 + r() * 10, '#3a6a3a', '#2a5030');
      lighthouse(mid, midX(1240, 520), SURF - 6, 40, '#f4f0e4', '#c4473f');
      Harbour.coast(far,mid,season);
      const T = seabed(bed, 0, RW, YB, '#d8c890', '#c4b078', 1, 10);
      for (let x = 20; x < RW; x += 34 + Math.round(r() * 30)) seagrass(bed, x, T[x], 10 + Math.round(r() * 10), '#4a8a5a');
      for (let i = 0; i < 12; i++) { const rx = Math.round(100 + i * 120 + r() * 40); rocks(bed, rx, T[Math.min(RW - 1, rx + 9)] + 4, 18, 10, '#8a8a7a', 50 + i); }
      for (let i = 0; i < 16; i++) { const sx = Math.round(r() * RW); bed.set(sx, T[sx] + 1, '#f2c8b0'); bed.set(sx + 1, T[sx] + 1, '#e8a890'); }
      break;
    }
    case 'yesil_koy': {
      const T = seabed(bed, 0, RW, YB, '#c8c898', '#a8b080', 2, 12);
      for (let x = 10; x < RW; x += 10 + Math.round(r() * 12)) seagrass(bed, x, T[x], 14 + Math.round(r() * 14), r() < 0.5 ? '#3a8a4a' : '#2f7a42');
      for (let i = 0; i < 10; i++) { const rx = Math.round(80 + i * 140); rocks(bed, rx, T[rx + 13] + 6, 26, 16, '#8a8a7a', 90 + i); }
      break;
    }
    case 'kayalik_adalar': {
      const T = seabed(bed, 0, RW, YB, '#a89a88', '#8a7e70', 3, 16);
      for (let i = 0; i < 26; i++) { const rx = Math.round(i * 60 + r() * 30); rocks(bed, rx, T[Math.min(RW - 1, rx + 15)] + 8, 30, 22, '#7a7068', 120 + i); }
      for (let i = 0; i < 40; i++) { const x = Math.round(r() * RW), y = T[x] - 2 - Math.round(r() * 6); bed.set(x, y, '#2a1e2e'); bed.set(x + 1, y - 1, '#2a1e2e'); bed.set(x - 1, y - 1, '#2a1e2e'); bed.set(x, y - 2, '#3a2e3e'); }
      for (let i = 0; i < 14; i++) coral(bed, 40 + i * 110, T[40 + i * 110], 6, '#e8a070');
      break;
    }
    case 'serin_akintilar': {
      const T = seabed(bed, 0, RW, YB, '#b8b8a8', '#9a9a8c', 4, 8);
      for (let x = 0; x < RW; x += 3) { if (x % 12 < 6) bed.set(x, T[x] + 2, '#d8d8c8'); }
      for (let x = 20; x < RW; x += 28 + Math.round(r() * 20)) kelp(bed, x, T[x], 20 + Math.round(r() * 30), '#5a6a3a');
      break;
    }
    case 'sisli_kuzey': {
      const T = seabed(bed, 0, RW, YB, '#4a5258', '#3a4248', 5, 14);
      for (let x = 10; x < RW; x += 16 + Math.round(r() * 14)) kelp(bed, x, T[x], 30 + Math.round(r() * 50), '#4a5a2a');
      for (let i = 0; i < 18; i++) { const rx = Math.round(i * 84 + r() * 30); rocks(bed, rx, T[Math.min(RW - 1, rx + 14)] + 6, 28, 18, '#3a4048', 160 + i); }
      break;
    }
    case 'gunes_adalari': {
      const T = seabed(bed, 0, RW, x => BH - 6 - (x > 500 && x < 1000 ? 54 : DP(x)), '#f2e2b8', '#e2cfa0', 6, 10);
      const cc = ['#f26a8a', '#f2a030', '#8a5ad8', '#e8483a', '#f2d030', '#3ac8c8'];
      for (let i = 0; i < 70; i++) { const cx = Math.round(10 + i * 21 + r() * 10); coral(bed, cx, T[Math.min(RW - 1, cx)] + 1, 5 + r() * (cx > 500 && cx < 1000 ? 12 : 7), cc[i % cc.length]); }
      for (let i = 0; i < 20; i++) { const x = Math.round(r() * RW); bed.ellipse(x, T[x], 3, 2, '#f28a5a'); }
      break;
    }
    case 'derin_mavi': {
      const T = seabed(bed, 0, 520, x => BH - 50, '#7a8a9a', '#5a6a7a', 7, 10);
      for (let x = 520; x < 820; x++) { const top = Math.round(BH - 50 + (x - 520) * 0.2); for (let y = top; y < BH; y++) bed.set(x, y, y < top + 1 ? '#8a9aaa' : (dith(x, y, (y - top) / 30) ? '#3a4a5a' : '#4a5a6a')); }
      for (let x = 20; x < 520; x += 22) kelp(bed, x, T[x], 14 + Math.round(r() * 10), '#3a5a4a');
      for (let i = 0; i < 8; i++) coral(bed, 40 + i * 60, T[40 + i * 60], 5, '#c8a0b8');
      break;
    }
  }
  Islets.render(far,mid,near,bed,season,rid);
  near.outline(null, 0.4); mid.outline(null, 0.25);
  const out = { far: far.canvas(), mid: mid.canvas(), near: near.canvas(), bed: bed.canvas(), FW, MW };
  return out;
}
function evict(prefix, keep, max) { const ks = [...Atlas.cache.keys()].filter(k => k.startsWith(prefix) && k !== keep); while (ks.length >= max) Atlas.cache.delete(ks.shift()); }
const regionArt = (rid, season) => { const k = 'region:' + rid + ':' + season; let v = Atlas.cache.get(k); if (!v) { evict('region:', k, 2); v = genRegion(rid, season); Atlas.cache.set(k, v); } return v; };

/* ---------- KASABA ---------- */
const TOWN_W = 2960, TOWN_GROUND = 296, TOWN_WATER_X = 2400;
const TOWN_DOORS = [
  { id: 'home', x: 128, get name() { return _t('world.ev'); }, set name(v) { _sv(this, "name", v); }, icon: 'home' },
  { id: 'shop', x: 338, get name() { return _t('world.zeynep_in_olta_dukkani'); }, set name(v) { _sv(this, "name", v); }, icon: 'shop', npc: 'zeynep' },
  { id: 'bakery', x: 520, get name() { return _t('world.fatma_teyze_nin_firini'); }, set name(v) { _sv(this, "name", v); }, icon: 'bakery', npc: 'fatma' },
  { id: 'market', x: 746, get name() { return _t('world.nihat_in_balik_hali'); }, set name(v) { _sv(this, "name", v); }, icon: 'market', npc: 'nihat' },
  { id: 'boutique', x: 970, get name() { return _t('world.selin_in_butigi'); }, set name(v) { _sv(this, "name", v); }, icon: 'boutique', npc: 'selin' },
  { id: 'yard', x: 1202, get name() { return _t('world.bora_nin_tekne_atolyesi'); }, set name(v) { _sv(this, "name", v); }, icon: 'yard', npc: 'bora' },
  { id: 'homegoods', x: 1475, get name() { return _t('world.kerem_in_ev_esyalari'); }, set name(v) { _sv(this, "name", v); }, icon: 'homegoods', npc: 'kerem' },
  { id: 'square', x: 1715, get name() { return _t('world.senlik_meydani_muhtarlik'); }, set name(v) { _sv(this, "name", v); }, icon: 'square', npc: 'hasan' },
  { id: 'teahouse', x: 1955, get name() { return _t('world.halil_usta_nin_cay_bahcesi'); }, set name(v) { _sv(this, "name", v); }, icon: 'teahouse', npc: 'halil' },
  { id: 'board', x: 2292, get name() { return _t('world.siparis_panosu_bahar_lokantasi'); }, set name(v) { _sv(this, "name", v); }, icon: 'order', npc: 'bahar' },
  { id: 'plan', x: 2450, get name() { return _t('world.sefer_plani_panosu'); }, set name(v) { _sv(this, "name", v); }, icon: 'plan' },
  { id: 'harbor', x: 2520, get name() { return _t('world.liman_teknen'); }, set name(v) { _sv(this, "name", v); }, icon: 'anchor' },
  { id: 'ali', x: 2600, get name() { return _t('core.ali_dayi'); }, set name(v) { _sv(this, "name", v); }, icon: 'help', npc: 'ali' },
  { id: 'efe', x: 2690, name: 'Efe', icon: 'help', npc: 'efe' },
  { id: 'mert', x: 2780, name: 'Mert', icon: 'help', npc: 'mert' },
  { id: 'elif', x: 2840, name: 'Elif', icon: 'help', npc: 'elif' },
  { id: 'pier', x: 2900, get name() { return _t('world.iskele_ucu_balik_tut'); }, set name(v) { _sv(this, "name", v); }, icon: 'cast' }
];
function bHouse(pb, x0, g, season) {
  const W = 140; const wall = '#f2ead8', roof = '#c8643a', roofD = '#a04a2a';
  for (let y = g - 14; y < g; y++) for (let x = x0; x < x0 + W; x++) pb.set(x, y, ((Math.floor((x - x0 + (Math.floor((y - g) / 5) % 2) * 6) / 12)) % 2) ? '#a8a090' : '#988f80');
  for (let y = g - 14; y < g; y += 5) pb.hline(x0, x0 + W - 1, y, '#7a7268');
  pb.rect(x0 + 6, g - 74, W - 12, 60, wall); pb.rect(x0 + 6, g - 74, 3, 60, dark(wall, 0.12));
  for (let y = g - 74; y < g - 14; y += 3) if (y % 6 === 0) pb.hline(x0 + 9, x0 + W - 7, y, mix(wall, '#e0d4b8', 0.4));
  // çatı
  for (let y = 0; y < 44; y++) { const half = 76 * (y / 44); for (let x = Math.round(x0 + 70 - half); x <= Math.round(x0 + 70 + half); x++) { let c = ((y % 5) === 4) ? roofD : roof; if (((x + (Math.floor(y / 5) % 2) * 3) % 6) === 0 && y % 5 !== 4) c = mix(roof, roofD, 0.5); if (x < x0 + 70 - half + 2) c = roofD; pb.set(x, g - 118 + y, c); } }
  if (season === 'winter') for (let y = 0; y < 44; y++) { const half = 76 * (y / 44); for (let x = Math.round(x0 + 70 - half); x <= Math.round(x0 + 70 + half); x++) if (y < 6 || (y % 5 < 2 && ihash(x, y, 3) < 0.5)) pb.set(x, g - 118 + y, y < 6 ? '#f4f8fb' : '#e4eef4'); }
  pb.rect(x0 + 100, g - 126, 12, 26, '#8a4a2a'); pb.rect(x0 + 98, g - 128, 16, 3, '#6a3a22');
  // kapı
  pb.rect(x0 + 58, g - 50, 24, 36, '#7a4a28'); pb.ellipse(x0 + 70, g - 50, 12, 6, '#7a4a28'); for (let x = x0 + 62; x < x0 + 80; x += 5) pb.vline(x, g - 52, g - 15, '#5a3418'); pb.set(x0 + 77, g - 32, '#e8c050'); pb.rect(x0 + 54, g - 15, 32, 2, '#8a8070');
  // pencereler
  for (const wx of [x0 + 16, x0 + 96]) {
    pb.rect(wx, g - 62, 28, 24, '#d8d0bc'); pb.rect(wx + 2, g - 60, 24, 20, '#7ab0d8'); pb.rect(wx + 13, g - 60, 2, 20, '#d8d0bc'); pb.rect(wx + 2, g - 51, 24, 2, '#d8d0bc'); pb.set(wx + 4, g - 58, '#e8f8ff'); pb.set(wx + 5, g - 58, '#e8f8ff'); pb.set(wx + 4, g - 57, '#e8f8ff');
    pb.rect(wx - 6, g - 62, 6, 24, '#3a6a9a'); pb.rect(wx + 28, g - 62, 6, 24, '#3a6a9a'); for (let y = g - 60; y < g - 38; y += 3) { pb.hline(wx - 5, wx - 1, y, '#2a4e74'); pb.hline(wx + 29, wx + 33, y, '#2a4e74'); }
    pb.rect(wx - 2, g - 38, 32, 5, '#8a5a2a');
    const fl = season === 'winter' ? ['#e8eef2', '#d8e0e8'] : season === 'autumn' ? ['#e8a03a', '#c8643a'] : ['#f26a8a', '#f2d030'];
    for (let x = wx; x < wx + 28; x += 3) { pb.set(x, g - 40, season === 'winter' ? '#c8d0d8' : '#4a8a3a'); pb.set(x + 1, g - 41, fl[(x / 3 | 0) % 2]); }
  }
  pb.rect(x0 + 120, g - 30, 8, 6, '#c4473f'); pb.rect(x0 + 123, g - 24, 2, 10, '#5a3a1e');
}
function bShop(pb, x0, g, season) { Waterfront.front(pb, x0, g, 156, season, Waterfront.outfitter); }
function bMarket(pb, x0, g, season) { Waterfront.front(pb, x0, g, 216, season, Waterfront.market); }
function bYard(pb, x0, g, season) { Waterfront.front(pb, x0, g, 232, season, Waterfront.yard); }
function bLokanta(pb, x0, g, season) { Waterfront.front(pb, x0, g, 150, season, Waterfront.restaurant); }
function bBoard(pb,x0,g,s){Quay.notices(pb,x0,g,68,'ilan',s);}
function bPier(pb,g,s){
  Quay.jetty(pb,g,s);
  // kıyı taş duvar
  for (let y = g - 2; y < LH; y++) for (let x = TOWN_WATER_X - 60; x < TOWN_WATER_X; x++) pb.set(x, y, ((x + Math.floor(y / 6) * 5) % 10 < 1 || y % 6 === 0) ? '#7a7268' : '#a8a090');
}

function sign(pb, x, y, w, txt, wood, paper) { pb.rect(x, y, w, 14, wood || '#7a4a28'); pb.rect(x + 2, y + 2, w - 4, 10, paper || '#f2e2b8'); drawText(pb, txt, Math.round(x + w / 2 - textWidth(txt) / 2), y + 4, '#3a2414'); }
function bBakery(pb, x0, g, season) { Waterfront.front(pb, x0, g, 130, season, Waterfront.bakery); }
function bBoutique(pb, x0, g, season) { Waterfront.front(pb, x0, g, 140, season, Waterfront.boutique); }
function bHomeGoods(pb, x0, g, season) { Waterfront.front(pb, x0, g, 150, season, Waterfront.goods); }
function bTeahouse(pb, x0, g, season) { Waterfront.front(pb, x0, g, 156, season, Waterfront.cafe); }
function genTown(season) {
  const winter = season === 'winter', autumn = season === 'autumn', summer = season === 'summer';
  const FW = 640 + Math.round((TOWN_W - 640) * 0.15), MW = 640 + Math.round((TOWN_W - 640) * 0.45);
  const far = new PB(FW, 260), mid = new PB(MW, 280), main = new PB(TOWN_W, LH);
  const leaf = autumn ? ['#d8843a', '#b0602a'] : winter ? ['#8a9a8a', '#6a7a6e'] : summer ? ['#7ab84a', '#5a983a'] : ['#6ab05a', '#4a8a48'];
  Islets.mountains(far,250,118,'#80aaba',32,winter);
  ridge(mid,0,MW,280,46,30,.012,4,leaf[1],leaf[0]);
  const r=mulberry(99);
  for(let i=0;i<56;i++){
    const x=13+i*30,y=248-Math.round(r()*22);
    if(i%3!==0)Islets.pine(mid,x-11,y+2,32+i%5*6,season,true);
    if(i%4!==0)Islets.cottage(mid,x,y,28,i%2?'#e5b076':'#ffe7c0',winter);
    Harbour.leaves(mid,x,253,17,season,x);
  }
  Harbour.beacon(mid,MW-60,252,56);
  // ana katman: yol & zemin
  const g = TOWN_GROUND;
  for (let y = g; y < LH; y++) for (let x = 0; x < TOWN_WATER_X - 60; x++) {
    let c;
    if (y < g + 22) { const bx = Math.floor((x + (Math.floor((y - g) / 5) % 2) * 4) / 8), by = Math.floor((y - g) / 5); c = ((x + (by % 2) * 4) % 8 === 0 || (y - g) % 5 === 0) ? '#8a8070' : (ihash(bx, by, 6) < 0.5 ? '#b8ae9a' : '#a89e8a'); }
    else c = winter ? (ihash(x, y, 3) < 0.1 ? '#dfe8f0' : '#f0f4f8') : (ihash(x, y, 3) < 0.12 ? leaf[1] : leaf[0]);
    main.set(x, y, c);
  }
  if (!winter) for (let x = 6; x < TOWN_WATER_X - 70; x += 7 + Math.round(r() * 9)) { const y = g + 26 + Math.round(r() * 30); main.set(x, y, season === 'spring' ? ['#f2a0c0', '#f2f2f2', '#f2d030'][x % 3] : summer ? '#f2d030' : '#c8643a'); main.set(x, y + 1, '#3a6a2a'); }
  harbourGarden(main,season);
  bHouse(main, 58, g, season); bShop(main, 262, g, season); bBakery(main, 456, g, season); bMarket(main, 640, g, season); bBoutique(main, 900, g, season); bYard(main, 1088, g, season); bHomeGoods(main, 1400, g, season); Quay.square(main,season); bTeahouse(main, 1876, g, season); bLokanta(main, 2080, g, season); bBoard(main, 2258, g, season); bPier(main, g, season);
  // sokak lambaları & çit
  for (let x = 2; x < 50; x += 6) { main.rect(x, g - 14, 2, 14, '#f4f0e4'); } main.rect(0, g - 10, 52, 2, '#f4f0e4');
  harbourStreet(main,season);
  if (winter) for (const [bx, bw] of [[262, 156], [456, 130], [640, 216], [900, 140], [1088, 232], [1400, 150], [1876, 156], [2080, 150]]) for (let x = bx - 4; x < bx + bw + 4; x++) { const top = (() => { for (let y = 120; y < g; y++) if (main.has(x, y)) return y; return null; })(); if (top != null) { main.set(x, top - 1, '#f4f8fb'); main.set(x, top, '#f4f8fb'); } }
  far.outline(null, 0.15); mid.outline(null, 0.25);
  return { far: far.canvas(), mid: mid.canvas(), main: main.canvas(), FW, MW };
}
const townArt = season => { const pm = (typeof Projects !== 'undefined' && S) ? Projects.mask() : '0000'; const k = 'town:' + season + ':' + pm; let v = Atlas.cache.get(k); if (!v) { evict('town:', k, 1); v = genTown(season); if (typeof decorateTown === 'function') decorateTown(v, season, pm); Atlas.cache.set(k, v); } return v; };

/* ---------- İSKELE AVI (3 sahne) ---------- */
const PIER_SPOTS = ['liman_kiyi', 'liman_iskele', 'liman_dalgakiran'];
const PIER_SURF = 236;
function genPier(spotIdx, season) {
  const pb = new PB(LW, LH); const leaf = season === 'autumn' ? ['#d8843a', '#b0602a'] : season === 'winter' ? ['#8a9a8a', '#6a7a6e'] : ['#6ab05a', '#4a8a48'];
  const S0 = PIER_SURF;
  if (spotIdx === 0) {
    for (let x = 0; x < 470; x++) { const y = x < 300 ? Math.round(S0 - 30 + Math.pow(x / 300, 1.6) * 36) : Math.round(S0 + 6 + (x - 300) * 0.85); for (let yy = y; yy < LH; yy++) pb.set(x, yy, yy < y + 2 ? (yy < S0 ? '#fff4d0' : '#e8d8a8') : (ihash(x, yy, 2) < 0.1 ? '#d8c088' : (yy > S0 + 8 ? (dith(x, yy, (yy - S0) / 90) ? '#b8a070' : '#c8b080') : '#ead6a4'))); }
    for (let i = 0; i < 3; i++) treeRound(pb, 20 + i * 50, S0 - 34, 12, leaf[0], leaf[1]);
    pb.rect(60, S0 - 66, 2, 34, '#8a6a4a'); pb.poly([[40, S0 - 64], [61, S0 - 80], [84, S0 - 64]], '#c4473f', (x) => Math.floor(x / 7) % 2 ? '#f4f0e4' : '#c4473f');
    for (let i = 0; i < 6; i++) { const x = 30 + i * 40, y = S0 - 14 + i * 2; pb.set(x, y, '#f2c8b0'); pb.set(x + 1, y, '#e8b090'); }
  } else if (spotIdx === 1) {
    for (let x = 0; x < 190; x++) { pb.set(x, S0 - 33, '#5a3a1e'); for (let y = S0 - 32; y < S0 - 24; y++) pb.set(x, y, (x % 14 === 0) ? '#6a4628' : (y === S0 - 32 ? '#c8925a' : '#a8743e')); pb.set(x, S0 - 24, '#5a3a1e'); }
    for (let x = 4; x < 190; x += 30) { pb.rect(x, S0 - 24, 6, LH - S0 + 24, '#5a3a1e'); pb.rect(x + 1, S0 - 24, 2, LH - S0 + 24, '#7a5228'); }
    pb.rect(170, S0 - 42, 8, 9, '#3a3a42'); pb.rect(169, S0 - 44, 10, 2, '#5a5a62'); pb.rect(60, S0 - 92, 2, 60, '#3a3a42'); pb.rect(57, S0 - 98, 8, 6, '#f6e27a'); pb.rect(56, S0 - 100, 10, 2, '#3a3a42');
    Harbour.dock(pb,S0);
    for (let y = S0 - 41; y < S0 - 33; y++) pb.set(176 + (y % 2), y + 6, '#c8b090');
  } else {
    for (let i = 0; i < 7; i++) rocks(pb, -20 + i * 34, S0 + 18, 46, 40 + (i % 3) * 12, '#9a948a', 500 + i);
    for (let x = 0; x < 210; x++) for (let y = S0 - 30; y < S0 - 22; y++) pb.set(x, y, (x % 12 === 0 || y === S0 - 30) ? '#8a8478' : '#b0a898');
    lighthouse(pb, 80, S0 - 30, 64, '#f4f0e4', '#c4473f');
  }
  pb.outline(null, 0.4);
  return pb;
}
const pierArt = (i, season) => { const pm = (typeof Projects !== 'undefined' && S) ? Projects.mask() : '0000'; return Atlas.get('pier:' + i + season + ':' + pm, () => { const pb = genPier(i, season); if (typeof decoratePier === 'function') decoratePier(pb, i, season, pm); return pb; }); };
const PIER_STAND = [[262, PIER_SURF - 2], [182, PIER_SURF - 32], [200, PIER_SURF - 30]];

/* ---------- EV İÇİ ---------- */
const HOME_SPOTS = {
  bed: { x: 520, w: 110, get name() { return _t('world.yatak_uyu'); }, set name(v) { _sv(this, "name", v); }, icon: 'sleep' }, wardrobe: { x: 60, w: 60, get name() { return _t('world.gardirop'); }, set name(v) { _sv(this, "name", v); }, icon: 'wardrobe' }, chest: { x: 150, w: 50, get name() { return _t('world.balik_sandigi'); }, set name(v) { _sv(this, "name", v); }, icon: 'chest' },
  door: { x: 240, w: 40, get name() { return _t('world.kasabaya_cik'); }, set name(v) { _sv(this, "name", v); }, icon: 'exit' }, trophy: { x: 330, w: 50, get name() { return _t('world.kupa_dolabi'); }, set name(v) { _sv(this, "name", v); }, icon: 'cup_1' }, desk: { x: 420, w: 60, get name() { return _t('world.istatistikler_ansiklopedi'); }, set name(v) { _sv(this, "name", v); }, icon: 'book' }
};
const DECOR_POS = { wall: [298, 97], shelf: [350, 125], table: [435, 190], window: [457, 130], board: [138, 113] };
const HOME_W = 960;
function genHome(season) { return Waterfront.home(season); }
const homeArt = season => Atlas.get('home:' + season, () => genHome(season));

/* ---------- DENİZ HARİTASI ---------- */
function genMap() {
  const pb = new PB(LW, LH);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const n = vnoise2(x / 40, y / 40, 3); pb.set(x, y, n > 0.7 ? '#9ac8d8' : (n > 0.4 ? '#8abccc' : '#7ab0c4')); }
  for (let y = 4; y < LH; y += 9) for (let x = (y * 7) % 23; x < LW; x += 23) { pb.set(x, y, '#c8e4ec'); pb.set(x + 1, y - 1, '#c8e4ec'); pb.set(x + 2, y, '#c8e4ec'); }
  const isl = { sakin_liman: [60, 30, '#8ab85a'], yesil_koy: [40, 24, '#5aa04a'], kayalik_adalar: [34, 20, '#a89070'], serin_akintilar: [36, 22, '#6a8a6a'], sisli_kuzey: [50, 22, '#5a6a6a'], gunes_adalari: [44, 22, '#6ac85a'], derin_mavi: [0, 0, null] };
  for (const rid in isl) {
    const [cx, cy] = MAP_POS[rid]; const [w, h, c] = isl[rid]; if (!c) continue;
    const r = mulberry(hash32(rid));
    for (let k = 0; k < 4; k++) { const ox = (r() - 0.5) * w * 0.8, oy = (r() - 0.5) * h * 0.6 + 10; pb.ellipse(cx + ox, cy + oy, w / 2.4 + r() * 6, h / 2.4 + r() * 4, '#f2e2b0'); pb.ellipse(cx + ox, cy + oy - 1, w / 2.4 + r() * 6 - 3, h / 2.4 + r() * 4 - 3, c, (x, y) => ihash(x, y, 4) < 0.08 ? dark(c, 0.15) : c); }
    if (rid === 'sisli_kuzey') for (let k = 0; k < 6; k++) { const x = cx - 20 + k * 8; pb.poly([[x - 4, cy + 10], [x, cy], [x + 4, cy + 10]], '#e8eef2'); }
    if (rid === 'gunes_adalari') for (let k = 0; k < 3; k++) palm(pb, cx - 10 + k * 10, cy + 12, 10, 1);
    if (rid === 'sakin_liman') { for (let k = 0; k < 5; k++) house(pb, cx - 22 + k * 9, cy + 14, 7, 5, '#f2ead8', '#c8643a'); lighthouse(pb, cx + 26, cy + 14, 14, '#f4f0e4', '#c4473f'); }
  }
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const e = Math.min(x, y, LW - 1 - x, LH - 1 - y); if (e < 6) pb.set(x, y, e < 2 ? '#5a3a1e' : (e < 4 ? '#c8a870' : '#e8d8a8')); }
  // pusula gülü
  const cx = 30, cy = 52; pb.ellipse(cx, cy, 16, 16, '#e8d8a8'); pb.ellipse(cx, cy, 14, 14, '#f6ecd2'); pb.poly([[cx, cy - 14], [cx + 3, cy], [cx, cy + 14], [cx - 3, cy]], '#c4473f'); pb.poly([[cx - 14, cy], [cx, cy - 3], [cx + 14, cy], [cx, cy + 3]], '#3a6a9a'); drawText(pb, _t('i18n.compass_north'), cx - 1, cy - 25, '#3a2414');
  pb.outline(null, 0.3);
  return pb;
}
const mapArt = () => Atlas.get('seamap', genMap);
