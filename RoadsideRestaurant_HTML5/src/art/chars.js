// Karakter üretici: 32×40 kare, ayak pivotu (16,37). Katmanlar: arka aksesuar → bacak → gövde → kol → baş → saç → şapka.
import { Px, PAL, ramp, dk, lt, mix, hex } from './px.js';

export const CW = 32, CH = 40, CPX = 16, CPY = 37;
export const ANIMS = { idle: 2, walk: 4, sit: 2, eat: 4, carry: 4, use: 2, greet: 2, chop: 3, till: 3, water: 2, plant: 2, fish: 2 };
export const ANIM_FPS = { idle: 1.6, walk: 8, sit: 1.2, eat: 3, carry: 8, use: 6, greet: 4, chop: 7, till: 7, water: 4, plant: 5, fish: 1.6 };
const EYE = '#2c2430', SK = [PAL.skin1, PAL.skin2, PAL.skin3];

// ---------------- Baş ----------------
function headFront(p, x, y, L) {
  const s = ramp(L.skin), b = mix(L.skin, '#d8604f', 0.35);
  p.stamp(x, y, ['..ssssssss..', '.ssssssssss.', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss', 'sssEssssEsss', 'sssEssssEsss', 'sbssssssssbS', 'SsssssssssSS', '.SsssmmsssS.', '..SSssssSS..'],
    { s: s[2], S: s[1], E: EYE, b, m: mix(s[1], '#8c3f3a', 0.45) });
  p.pts(s[3], [x + 2, y + 3, x + 3, y + 2, x + 4, y + 2, x + 5, y + 4]);
  p.set(x - 1, y + 6, s[2]).set(x - 1, y + 7, s[1]).set(x + 12, y + 6, s[1]).set(x + 12, y + 7, s[1]);
  if (L.blink) { p.set(x + 3, y + 6, s[2]).set(x + 8, y + 6, s[2]); }
  if (L.brow) p.hl(x + 2, y + 4, 2, dk(L.hair, 0.2)).hl(x + 8, y + 4, 2, dk(L.hair, 0.2));
  if (L.glasses) { const g = '#3d3a47'; p.box(x + 1, y + 5, 4, 4, g).box(x + 7, y + 5, 4, 4, g).hl(x + 5, y + 6, 2, g).set(x + 2, y + 6, '#dbe9ee').set(x + 8, y + 6, '#dbe9ee'); }
  if (L.beard) { const h = ramp(L.beardColor || L.hair); p.stamp(x, y + 8, ['h..........h', 'hh........hh', 'hhhhhhhhhhhh', '.HhhhmmhhhH.', '..HHhhhhHH..', '...HHHHHH...'], { h: h[2], H: h[1], m: mix(s[1], '#8c3f3a', 0.5) }); }
  if (L.stache) p.hl(x + 3, y + 9, 6, L.hair).set(x + 2, y + 10, L.hair).set(x + 9, y + 10, L.hair);
}
function headSide(p, x, y, L) { // sağa bakar
  const s = ramp(L.skin), b = mix(L.skin, '#d8604f', 0.35);
  p.stamp(x, y, ['..sssssss...', '.sssssssss..', 'ssssssssssS.', 'sssssssssss.', 'sssssssssss.', 'sssssssssss.', 'ssssSsssEsss', 'ssssSsssEssS', 'sssssssssbs.', 'Sssssssssss.', '.SssssssmS..', '..SSsssSS...'],
    { s: s[2], S: s[1], E: EYE, b, m: mix(s[1], '#8c3f3a', 0.45) });
  if (L.blink) p.set(x + 8, y + 6, s[2]);
  if (L.brow) p.hl(x + 7, y + 4, 3, dk(L.hair, 0.2));
  if (L.glasses) { const g = '#3d3a47'; p.box(x + 7, y + 5, 4, 4, g).hl(x + 4, y + 6, 3, g).set(x + 8, y + 6, '#dbe9ee'); }
  if (L.beard) { const h = ramp(L.beardColor || L.hair); p.stamp(x, y + 7, ['...hh.......', '...hhh......', '...hhhhhhhh.', '...hhhhhmhhh', '...Hhhhhhhh.', '....HHHHHH..'], { h: h[2], H: h[1], m: mix(s[1], '#8c3f3a', 0.5) }); }
  if (L.stache) p.hl(x + 7, y + 9, 4, L.hair);
}
function headBack(p, x, y, L) {
  const s = ramp(L.skin);
  p.stamp(x, y, ['..ssssssss..', '.ssssssssss.', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss', 'SssssssssssS', '.SssssssssS.', '..SSssssSS..'], { s: s[2], S: s[1] });
  p.set(x - 1, y + 6, s[2]).set(x - 1, y + 7, s[1]).set(x + 12, y + 6, s[1]).set(x + 12, y + 7, s[1]);
}

// ---------------- Saç ----------------
const HF = { // ön
  short: ['..hhhhhhhh..', '.hHhhhhhhhd.', 'hHHHhhhhhhdd', 'hHHhhhhhhhhd', 'hhhh.hhhhhdd', 'hh....hh.hhd', 'h..........d'],
  side: ['...hhhhhhh..', '.hhHHHhhhhd.', 'hhHHhhhhhhdd', 'hHhhhhhhhhhd', 'hhhhhhhh..dd', 'hhhhh.....dd', 'hh.........d'],
  bob: ['..hhhhhhhh..', '.hHHHhhhhhd.', 'hHHhhhhhhhdd', 'hHhhhhhhhhhd', 'hhhhhhhhhhdd', 'hhh.hhh..hdd', 'hh........dd', 'hh........dd', 'hh........dd', 'hh........dd', 'hhd......ddd', '.dd......dd.'],
  long: ['..hhhhhhhh..', '.hHHHhhhhhd.', 'hHHhhhhhhhdd', 'hHhhhhhhhhhd', 'hhhhhhhhhhdd', 'hhhh..hhhhdd', 'hh........dd', 'hh........dd', 'hh........dd', 'hh........dd', 'hh........dd', 'hh........dd', 'hhh......hdd', 'hhd......hdd', 'hdd......ddd', '.d........d.'],
  spiky: ['.h.hh.hh.h..', '.hhhhhhhhhh.', 'hHHhhhhhhhhd', 'hHHhhhhhhhdd', 'hhhhhhhhhhhd', 'h.hh.hh.h.hd', 'h..........d'],
  curly: ['.hhh.hhh.hh.', 'hhHHhhHhhhhd', 'hHHhhHhhhhhd', 'hhhhhhhhhhdd', 'hhhdhhhdhhhd', 'hh.dhh.d.hhd', 'hh........hd', 'hh........dd', 'hd........dd', '.h........d.'],
  bald: ['............', '............', '............', '............', 'h..........d', 'hh........dd', 'hh........dd', 'h..........d'],
};
const HS = { // yan (sağa bakar)
  short: ['..hhhhhhh...', '.hHHhhhhhh..', 'hhHHhhhhhhh.', 'hhHhhhhhhhh.', 'hhhhhhhhdhh.', 'hhhhhh...hh.', 'hhhh........', 'dhh.........', 'dd..........'],
  side: ['..hhhhhhh...', '.hHHHhhhhh..', 'hhHHhhhhhhh.', 'hhHhhhhhhhhh', 'hhhhhhhhhhh.', 'hhhhhhh.....', 'hhhh........', 'dhh.........', 'dd..........'],
  bob: ['..hhhhhhh...', '.hHHhhhhhh..', 'hhHHhhhhhhh.', 'hhHhhhhhhhh.', 'hhhhhhhhhhh.', 'hhhhhhh..h..', 'hhhhhh......', 'hhhhhh......', 'hhhhhh......', 'dhhhhd......', 'ddhhhd......', '.dddd.......'],
  long: ['..hhhhhhh...', '.hHHhhhhhh..', 'hhHHhhhhhhh.', 'hhHhhhhhhhh.', 'hhhhhhhhhhh.', 'hhhhhhh..h..', 'hhhhhh......', 'hhhhhh......', 'hhhhhh......', 'hhhhhh......', 'hhhhhh......', 'hhhhhd......', 'hhhhhd......', 'dhhhd.......', 'dhhdd.......', '.ddd........'],
  spiky: ['.hh.hh.hh...', 'hhhhhhhhhh..', 'hhHHhhhhhhh.', 'hhHhhhhhhhh.', 'hhhhhhhhhhh.', 'hhhhhh.hh.h.', 'hhhh........', 'dhh.........', 'dd..........'],
  curly: ['.hhh.hhh.h..', 'hhHHhhHhhhh.', 'hHHhhHhhhhhh', 'hhhhhhhhhhh.', 'hhhdhhhdhhh.', 'hhhdhhd.....', 'hhhhhh......', 'hdhhhd......', 'hhhhd.......', '.hdd........'],
  bald: ['............', '............', '............', '............', 'hhh.........', 'hhhh........', 'hhh.........', 'ddh.........', 'dd..........'],
};
const HB = { // arka
  short: ['..hhhhhhhh..', '.hHHHhhhhhd.', 'hHHhhhhhhhdd', 'hHhhhhhhhhhd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', '.dhhhhhhhdd.', '..ddddddd...'],
  long: ['..hhhhhhhh..', '.hHHHhhhhhd.', 'hHHhhhhhhhdd', 'hHhhhhhhhhhd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', 'hhhdhhhdhhdd', 'hhhdhhhdhhdd', 'hhhdhhhdhhdd', 'hhhhhhhhhhdd', 'hhhhdhhdhhdd', 'hdhhdhhdhddd', '.dhhdhhdhdd.', '..dddddddd..'],
  bob: ['..hhhhhhhh..', '.hHHHhhhhhd.', 'hHHhhhhhhhdd', 'hHhhhhhhhhhd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', 'hhhdhhhdhhdd', 'hhhdhhhdhhdd', 'hhhdhhhdhhdd', 'hdhhdhhdhddd', '.dddddddddd.'],
  bald: ['............', '............', '............', '............', 'hh........hd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', 'hhhhhhhhhhdd', '.ddddddddd..'],
};
function hair(p, dir, x, y, L) {
  const st = L.hs, r = ramp(L.hair), m = { h: r[2], H: r[3], d: r[1] };
  const base = { bun: 'side', pony: 'side', braids: 'bob', wavy: 'long' }[st] || st;
  if (dir === 'd') {
    p.stamp(x, y - 1, HF[base === 'bob' && st === 'braids' ? 'side' : base], m);
    if (st === 'bun') p.ball(x + 6, y - 4, 3.4, 2.8, r);
    if (st === 'braids') for (const [bx, k] of [[x - 1, 0], [x + 11, 1]]) { for (let i = 0; i < 5; i++) { p.rect(bx, y + 7 + i * 2, 2, 2, i % 2 ? r[1] : r[2]); p.set(bx + (i % 2), y + 7 + i * 2, r[3]); } p.hl(bx, y + 16, 2, L.tie || PAL.red); void k; }
    if (st === 'pony') { p.vl(x + 12, y + 3, 3, r[1]); }
  } else if (dir === 'r') {
    p.stamp(x, y - 1, HS[base === 'bob' && st === 'braids' ? 'side' : base], m);
    if (st === 'bun') p.ball(x, y - 3, 3, 2.8, r);
    if (st === 'pony') { p.set(x - 1, y + 3, L.tie || PAL.red); p.stamp(x - 5, y + 2, ['..hhh', '.hhhd', 'hHhd.', 'hHhd.', 'hhhd.', '.hhd.', '.hd..', '.d...'], m); }
    if (st === 'braids') { for (let i = 0; i < 5; i++) p.rect(x + 2, y + 7 + i * 2, 3, 2, i % 2 ? r[1] : r[2]); p.hl(x + 2, y + 16, 3, L.tie || PAL.red); }
  } else {
    p.stamp(x, y - 1, HB[base === 'long' ? 'long' : base === 'bald' ? 'bald' : base === 'bob' && st !== 'braids' ? 'bob' : 'short'], m);
    if (st === 'curly') { p.stamp(x, y - 1, ['.h..h..h.h..', 'h..........h', '............', 'd..h..d..h.d', '............', 'h.d..h.d..h.', '............', 'd..d.h..d..d'], { h: r[3], d: r[0] }); p.hl(x, y + 8, 12, r[1]); }
    if (st === 'spiky') p.pts(r[2], [x + 1, y - 2, x + 4, y - 2, x + 7, y - 2, x + 10, y - 2]);
    if (st === 'bun') p.ball(x + 6, y, 3.6, 3, r);
    if (st === 'pony') { p.hl(x + 5, y + 2, 2, L.tie || PAL.red); p.stamp(x + 4, y + 3, ['.hh.', 'hHhd', 'hHhd', 'hHhd', 'hhhd', 'hhdd', '.hd.', '.d..'], m); }
    if (st === 'braids') for (const bx of [x + 1, x + 9]) { for (let i = 0; i < 4; i++) p.rect(bx, y + 8 + i * 2, 2, 2, i % 2 ? r[1] : r[2]); p.hl(bx, y + 16, 2, L.tie || PAL.red); }
  }
}

// ---------------- Şapka ----------------
function hat(p, dir, x, y, L) {
  const h = L.hat; if (!h) return;
  const r = ramp(h.c), t = ramp(h.c2 || PAL.red), sd = dir === 'r', bk = dir === 'u';
  if (h.t === 'straw' || h.t === 'sunhat') {
    p.ball(x + 6, y - 2, 5.4, 4.2, r); p.hl(x + 1, y + 1, 10, t[2]); p.hl(x + 8, y + 1, 3, t[1]);
    p.ell(x + 6, y + 2.6, 9.4, 1.7, r[2]); p.hl(x - 2, y + 2, 7, r[3]); p.hl(x - 1, y + 4, 14, r[1]);
    if (h.t === 'straw') for (let i = 0; i < 5; i++) p.set(x + 2 + i * 2, y - 3 + (i % 2), r[1]); else { p.ball(x + (sd ? 3 : 9), y, 1.6, 1.5, '#f1c6cf'); p.set(x + (sd ? 3 : 9), y, PAL.yellow); }
  } else if (h.t === 'cap') {
    p.stamp(x, y - 3, ['...HHhhhhd..', '.HHHhhhhhhd.', 'hHHhhhhhhhdd', 'hHhhhhhhhhdd', 'hhhhhhhhhhdd'], { h: r[2], H: r[3], d: r[1] });
    if (sd) { p.hl(x + 7, y + 2, 8, r[1]); p.hl(x + 8, y + 3, 6, r[0]); } else if (!bk) { p.hl(x + 1, y + 2, 10, r[1]); p.hl(x + 2, y + 3, 8, r[0]); p.rect(x + 5, y - 1, 2, 2, t[3]); } else p.hl(x + 1, y + 2, 10, r[1]);
  } else if (h.t === 'beret') {
    p.ball(x + (sd ? 5 : 5), y - 1, 7.4, 3.2, r); p.hl(x, y + 2, 12, r[0]); p.set(x + 5, y - 5, r[1]).set(x + 5, y - 4, r[2]);
  } else if (h.t === 'sailor') {
    p.stamp(x, y - 3, ['..wwwwwwww..', '.WWwwwwwwws.', '.WwwwwwwwsS.', 'bbbbbbbbbbbb', 'bbbbbbbbbbBB'], { w: r[2], W: r[4], s: r[1], S: r[1], b: t[2], B: t[1] }); if (bk) p.vl(x + 5, y + 2, 4, t[2]).vl(x + 7, y + 2, 3, t[1]); if (!bk && !sd) p.rect(x + 5, y, 2, 2, PAL.brass);
  } else if (h.t === 'beanie') {
    p.stamp(x, y - 4, ['....hhhh....', '..HHhhhhdd..', '.HHhhhhhhdd.', 'hHhhhhhhhhdd', 'hhhhhhhhhhdd', 'fFfFfFfFfFfF', 'fFfFfFfFfFfF'], { h: r[2], H: r[3], d: r[1], f: t[2], F: t[1] }); p.ball(x + 6, y - 5, 1.8, 1.6, t);
  } else if (h.t === 'fancy') {
    p.stamp(x, y - 4, ['..hhhhhhhh..', '.HHhhhhhhdd.', '.HhhhhhhhhD.', '.bbbbbbbbbb.', '.bbbbbbbbbB.'], { h: r[2], H: r[3], d: r[1], D: r[1], b: t[2], B: t[1] }); p.ell(x + 6, y + 1.8, 8.4, 1.4, r[2]); p.hl(x, y + 3, 12, r[1]);
    const f = ramp('#e9e0c8'); p.stamp(x + (sd ? -3 : 9), y - 8, ['..ff', '.fFf', 'fFf.', 'Ff..', 'f...'], { f: f[2], F: f[4] }, sd);
  } else if (h.t === 'hood') {
    if (bk) p.stamp(x - 1, y - 2, ['...hhhhhhhh...', '..HHhhhhhhdd..', '.HHhhhhhhhhdd.', '.HhhhhhhhhhhD.', 'hHhhhhhhhhhhdd', 'hhhhhhhhhhhhdd', 'hhhhhhhhhhhhdd', 'hhhhhhhhhhhhdd', 'hhhhhhhhhhhhdd', '.hhhhhhhhhhdd.', '.dhhhhhhhhddd.', '..dddddddddd..'], { h: r[2], H: r[3], d: r[1], D: r[1] });
    else if (sd) p.stamp(x - 1, y - 2, ['...hhhhhhh....', '..HHhhhhhhh...', '.HHhhhhhhhhd..', '.HhhhhhhhhhdD.', 'hHhhhhhhhhd...', 'hhhhhhhhd.....', 'hhhhhhhd......', 'hhhhhhhd......', 'hhhhhhhd......', 'hhhhhhhd......', '.hhhhhhdd.....', '..hhhhhhhd....', '...ddddd......'], { h: r[2], H: r[3], d: r[1], D: r[0] });
    else p.stamp(x - 1, y - 2, ['...hhhhhhhh...', '..HHhhhhhhdd..', '.HHhhhhhhhhdd.', '.HhhddddddhhD.', 'hHhd......dhdd', 'hhd........ddd', 'hhd........ddd', 'hhd........ddd', 'hhd........ddd', '.hd........dd.', '.hhd......ddd.', '..hhd....ddd..', '...hhdddddd...'], { h: r[2], H: r[3], d: r[1], D: r[1] });
  } else if (h.t === 'kerchief') {
    p.stamp(x, y - 2, ['..hhhhhhhh..', '.HHHhhhhhhd.', 'hHwhhwhhwhdd', 'hhhhhhhhhhdd', bk ? 'hhhhhhhhhhdd' : 'hhhhhhhhhhdd', bk ? '.hhwhhwhhdd.' : 'd..........d'], { h: r[2], H: r[3], d: r[1], w: r[4] }); if (bk) { p.rect(x + 5, y + 4, 2, 2, r[1]); p.set(x + 4, y + 6, r[2]).set(x + 7, y + 6, r[2]); } if (sd) p.rect(x - 2, y + 2, 2, 3, r[1]);
  } else if (h.t === 'toque') {
    p.ball(x + 3, y - 5, 3.6, 3.2, r).ball(x + 8, y - 5, 3.8, 3.2, r).ball(x + 6, y - 7, 3.8, 2.8, r); p.rect(x + 1, y - 3, 10, 4, r[2]); p.vl(x + 3, y - 3, 3, r[1]).vl(x + 6, y - 3, 3, r[1]).vl(x + 9, y - 3, 3, r[1]); p.hl(x, y + 1, 12, r[3]).hl(x + 7, y + 1, 5, r[1]);
  } else if (h.t === 'flower') {
    p.ball(x + (sd ? 3 : 10), y + 1, 2, 2, r); p.set(x + (sd ? 3 : 10), y + 1, PAL.yellow);
  } else if (h.t === 'band') { p.hl(x, y + 1, 12, r[2]).hl(x, y + 2, 12, r[1]); if (sd) p.rect(x - 2, y + 2, 2, 3, r[2]); }
}

// ---------------- Gövde ----------------
function pattern(p, x, y, w, h, L) {
  const t = ramp(L.top.c), u = ramp(L.top.c2 || PAL.cream);
  if (L.top.p === 'stripe') for (let j = 1; j < h; j += 2) p.hl(x, y + j, w, u[2]);
  if (L.top.p === 'plaid') for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = i % 4 === 1, b = j % 4 === 1; if (a && b) p.set(x + i, y + j, u[1]); else if (a || b) p.set(x + i, y + j, mix(t[2], u[2], 0.45)); }
  if (L.top.p === 'dots') for (let j = 1; j < h; j += 3) for (let i = (j % 2) + 1; i < w; i += 3) p.set(x + i, y + j, u[3]);
}
function torsoFront(p, y, L, back) {
  const t = ramp(L.top.c), H = 9;
  p.rect(12, y, 8, 1, t[2]); p.rect(11, y + 1, 10, H - 1, t[2]);
  p.vl(11, y + 1, H - 1, t[3]); p.vl(20, y + 1, H - 1, t[1]); p.vl(19, y + 2, H - 2, t[1]); p.hl(12, y, 4, t[3]); pattern(p, 12, y + 1, 7, H - 2, L); p.hl(11, y + H - 1, 10, t[1]);
  if (!back) {
    if (L.top.collar) { p.stamp(13, y, ['c....c', '.c..c.', '..cc..'], { c: ramp(L.top.collar)[3] }); }
    if (L.top.buttons) for (let i = 2; i < H - 1; i += 2) p.set(16, y + i, ramp(L.top.buttons)[3]);
  }
  if (L.vest) { const v = ramp(L.vest); if (back) p.rect(11, y + 1, 10, H - 1, v[2]).vl(20, y + 1, H - 1, v[1]).vl(11, y + 1, H - 1, v[3]); else { p.rect(11, y + 1, 3, H - 1, v[2]).rect(18, y + 1, 3, H - 1, v[1]).vl(11, y + 1, H - 1, v[3]).set(14, y + 6, PAL.brass).set(17, y + 6, PAL.brass); } p.hl(11, y + H - 1, 10, v[1]); }
  if (L.belt) p.hl(11, y + H - 2, 10, dk(L.belt, 0.1)).rect(15, y + H - 2, 2, 1, back ? L.belt : PAL.brass);
  if (L.scarf) { const s = ramp(L.scarf); p.hl(12, y, 8, s[2]).hl(12, y + 1, 8, s[1]); if (L.scarfStripe) p.pts(PAL.cream, [13, y, 16, y, 19, y]); if (!back) p.rect(17, y + 2, 2, 5, s[2]).vl(18, y + 2, 5, s[1]).hl(17, y + 6, 2, s[3]); }
}
function bottomFront(p, y, L, lf, rf) {
  const b = ramp(L.bot.c), sh = ramp(L.shoes || '#5a3f33');
  if (L.bot.t === 'skirt') {
    const s = ramp(L.skin);
    p.rect(13, y + 5 - lf, 2, 3, s[2]).rect(17, y + 5 - rf, 2, 3, s[1]); p.rect(12, y + 7 - lf, 3, 2, sh[2]).rect(17, y + 7 - rf, 3, 2, sh[1]);
    for (let j = 0; j < 6; j++) { const w = 10 + Math.min(2, (j + 1) >> 1) * 2 - (j > 3 ? 0 : 0); p.hl(16 - w / 2, y + j, w, b[2]); p.set(16 - w / 2, y + j, b[3]); p.hl(16 + w / 2 - 2, y + j, 2, b[1]); }
    p.vl(14, y + 2, 4, b[1]).vl(18, y + 2, 4, b[1]); p.hl(9, y + 5, 14, L.bot.c2 ? ramp(L.bot.c2)[2] : b[1]);
  } else {
    p.rect(12, y, 8, 2, b[2]).hl(12, y, 8, b[1]); p.rect(12, y + 2, 4, 5 - lf, b[2]).vl(12, y + 1, 6 - lf, b[3]).vl(15, y + 2, 5 - lf, b[1]); p.rect(16, y + 2, 4, 5 - rf, b[2]).vl(19, y + 1, 6 - rf, b[1]).vl(16, y + 2, 5 - rf, b[1]);
    p.rect(12, y + 7 - lf, 4, 2, sh[2]).hl(12, y + 7 - lf, 3, sh[3]).rect(16, y + 7 - rf, 4, 2, sh[2]).hl(16, y + 8 - rf, 4, sh[1]).hl(12, y + 8 - lf, 4, sh[1]);
  }
}
function arm(p, x, y, len, L, right, hand = true) { const c = ramp(L.vest && !L.sleeve ? L.top.c : L.sleeve || L.top.c), s = ramp(L.skin); p.rect(x, y, 2, len, c[right ? 1 : 2]).vl(right ? x + 1 : x, y, len, right ? c[1] : c[3]); if (L.top.p === 'stripe') for (let j = 1; j < len; j += 2) p.hl(x, y + j, 2, ramp(L.top.c2)[right ? 1 : 2]); if (hand) p.rect(x, y + len, 2, 2, s[right ? 1 : 2]); }
function apronFront(p, y, L) { if (!L.apron) return; const a = ramp(L.apron); p.rect(13, y + 2, 6, 5, a[2]).vl(18, y + 2, 5, a[1]); p.pts(a[1], [13, y + 1, 18, y + 1]); p.rect(12, y + 6, 8, 7, a[2]).vl(12, y + 6, 7, a[3]).vl(19, y + 6, 7, a[1]).hl(12, y + 12, 8, a[1]).hl(12, y + 6, 8, a[1]); p.rect(14, y + 8, 4, 2, a[1]).hl(14, y + 8, 4, a[0]); }
function torsoSide(p, y, L) {
  const t = ramp(L.top.c), H = 9; p.rect(13, y, 6, 1, t[2]).rect(12, y + 1, 8, H - 1, t[2]).vl(12, y + 1, H - 1, t[1]).vl(19, y + 2, H - 2, t[3]); pattern(p, 13, y + 1, 6, H - 2, L); p.hl(12, y + H - 1, 8, t[1]);
  if (L.vest) { const v = ramp(L.vest); p.rect(12, y + 1, 6, H - 1, v[2]).vl(12, y + 1, H - 1, v[1]).hl(12, y + H - 1, 6, v[1]); }
  if (L.belt) p.hl(12, y + H - 2, 8, dk(L.belt, 0.1));
  if (L.apron) { const a = ramp(L.apron); p.rect(17, y + 2, 3, 5, a[2]).rect(15, y + 6, 5, 7, a[2]).vl(15, y + 7, 6, a[1]).hl(12, y + 6, 6, a[1]).hl(15, y + 12, 5, a[1]).vl(19, y + 6, 7, a[3]); }
  if (L.scarf) { const s = ramp(L.scarf); p.hl(12, y, 8, s[2]).hl(12, y + 1, 8, s[1]); p.rect(10, y + 1, 2, 5, s[2]).vl(10, y + 1, 5, s[1]); }
}
function bottomSide(p, y, L, f) { // f: -1 yok, 0..3 yürüyüş
  const b = ramp(L.bot.c), sh = ramp(L.shoes || '#5a3f33'), s = ramp(L.skin);
  const stride = f < 0 ? 0 : [3, 0, -3, 0][f], lift = f < 0 ? 0 : [0, 1, 0, 1][f];
  const leg = (dx, up, near) => { const c = L.bot.t === 'skirt' ? s : b, k = near ? 2 : 1; const top = L.bot.t === 'skirt' ? 4 : 1; for (let j = top; j < 7 - up; j++) p.hl(14 + Math.round((dx * (j - 1)) / 6), y + j, 4, c[k]); const fx = 14 + dx; p.rect(fx, y + 7 - up, 5, 2, sh[k]).hl(fx, y + 8 - up, 5, sh[near ? 1 : 0]); };
  if (L.bot.t !== 'skirt') p.rect(12, y, 8, 2, b[2]).hl(12, y, 8, b[1]);
  leg(-stride, stride < 0 ? 0 : stride > 0 ? 1 : lift, false); leg(stride, stride > 0 ? 0 : stride < 0 ? 1 : 0, true);
  if (L.bot.t === 'skirt') { for (let j = 0; j < 6; j++) { const w = 8 + Math.min(2, (j + 1) >> 1) * 2; p.hl(16 - w / 2, y + j, w, b[2]).hl(16 - w / 2, y + j, 2, b[1]).set(15 + w / 2, y + j, b[3]); } p.hl(10, y + 5, 12, L.bot.c2 ? ramp(L.bot.c2)[2] : b[1]); }
}
function backItems(p, dir, y, L) { // gövdenin arkasındaki çizimler
  if (L.pack) { const k = ramp(L.pack); if (dir === 'd') p.rect(8, y + 1, 16, 7, k[1]).hl(8, y + 1, 16, k[2]).ball(16, y - 0, 9, 2, ramp('#c7b28a')); if (dir === 'r') { p.ball(9.5, y + 4, 4, 5, k).hl(7, y + 3, 5, k[0]).ball(9.5, y - 1, 4, 1.8, ramp('#c7b28a')); } }
  if (L.cape && dir !== 'u') { const k = ramp(L.cape); if (dir === 'd') { p.poly([[10, y], [22, y], [25, y + 14], [7, y + 14]], k[1]); } else p.poly([[11, y], [15, y], [14, y + 14], [6, y + 14]], k[1]); }
}
function frontItems(p, dir, y, L) {
  if (L.pack && dir === 'u') { const k = ramp(L.pack); p.ball(16, y + 4, 5.5, 5.5, k).hl(11, y + 4, 11, k[0]).rect(15, y + 4, 2, 2, PAL.brass).ball(16, y - 1, 6, 1.9, ramp('#c7b28a')); }
  if (L.pack && dir === 'd') { const k = ramp(L.pack); p.vl(12, y + 1, 6, k[1]).vl(19, y + 1, 6, k[1]); }
  if (L.cape && dir === 'u') { const k = ramp(L.cape); p.poly([[11, y], [21, y], [24, y + 14], [8, y + 14]], k[2]); p.vl(12, y + 4, 9, k[1]).vl(16, y + 3, 11, k[1]).vl(20, y + 4, 9, k[1]).hl(8, y + 13, 16, k[1]).hl(11, y, 10, k[3]); }
  if (L.cape && dir === 'd') { const k = ramp(L.cape); p.hl(10, y, 12, k[2]).hl(9, y + 1, 4, k[2]).hl(19, y + 1, 4, k[1]).rect(15, y + 1, 2, 2, PAL.brass); }
  if (L.cape && dir === 'r') { const k = ramp(L.cape); p.rect(11, y, 6, 3, k[2]).hl(11, y + 2, 6, k[1]); }
  if (L.satchel) { const k = ramp(L.satchel); if (dir === 'd') { for (let i = 0; i < 9; i++) p.set(12 + i, y + i, k[0]); p.rect(19, y + 6, 6, 6, k[2]).hl(19, y + 6, 6, k[3]).hl(19, y + 8, 6, k[1]).rect(21, y + 8, 2, 2, PAL.brass).hl(19, y + 11, 6, k[1]); } else if (dir === 'u') { for (let i = 0; i < 9; i++) p.set(19 - i, y + i, k[0]); p.rect(8, y + 6, 5, 6, k[1]).hl(8, y + 6, 5, k[2]); } else { for (let i = 0; i < 6; i++) p.set(17 - i, y + i, k[0]); p.rect(9, y + 6, 7, 6, k[2]).hl(9, y + 6, 7, k[3]).hl(9, y + 8, 7, k[1]).rect(12, y + 8, 2, 2, PAL.brass).hl(9, y + 11, 7, k[1]); } }
  if (L.rodbag) { const k = ramp('#8a6a45'); if (dir === 'd') p.line(24, y - 13, 20, y + 4, k[2]).line(25, y - 13, 21, y + 4, k[1]); if (dir === 'u') { p.line(8, y - 12, 19, y + 8, k[2]).line(9, y - 12, 20, y + 8, k[1]).line(8, y - 13, 8, y - 15, PAL.cream); } if (dir === 'r') p.line(8, y - 13, 12, y + 6, k[2]).line(9, y - 13, 13, y + 6, k[1]); }
  if (L.lute && dir !== 'd') { const k = ramp('#b5713e'); if (dir === 'u') { p.line(20, y - 6, 16, y + 3, '#6b4331').line(21, y - 6, 17, y + 3, k[1]).ball(14, y + 6, 4.5, 4.5, k).ell(14, y + 6, 1.4, 1.4, k[0]); } else { p.line(8, y - 5, 10, y + 3, k[1]).ball(9.5, y + 6, 3.4, 4.4, k); } }
  if (L.book && dir !== 'u') { const k = ramp(L.book); const bx = dir === 'd' ? 21 : 18; p.rect(bx, y + 5, 5, 6, k[2]).vl(bx, y + 5, 6, k[1]).hl(bx + 1, y + 10, 4, PAL.cream).set(bx + 2, y + 7, PAL.brass); }
  if (L.pouch && dir !== 'u') { const k = ramp(L.pouch); const bx = dir === 'd' ? 12 : 17; p.ball(bx, y + 9, 2.2, 2.4, k).hl(bx - 1, y + 7, 3, k[0]); }
  if (L.towel && dir !== 'u') p.rect(dir === 'd' ? 10 : 14, y + 6, 3, 6, PAL.cream).vl(dir === 'd' ? 12 : 16, y + 6, 6, '#cbbd9b').hl(dir === 'd' ? 10 : 14, y + 9, 3, PAL.red);
}

// ---------------- Araçlar ----------------
function tool(p, kind, f, dir, oy) {
  const W = ramp('#a9743f'), S = ramp('#9aa3ad');
  if (kind === 'chop' || kind === 'till') {
    const g = dir === 'r' ? [[20, 21, 17, 6], [22, 22, 29, 13], [22, 25, 30, 30]][f] : dir === 'd' ? [[21, 20, 25, 5], [18, 22, 21, 24], [17, 26, 17, 36]][f] : [[21, 20, 23, 5], [20, 18, 22, 6], [19, 18, 18, 8]][f];
    const [x0, y0, x1, y1] = g; p.line(x0, y0 + oy, x1, y1 + oy, W[2]).line(x0 + 1, y0 + oy, x1 + 1, y1 + oy, W[1]);
    if (kind === 'chop') { const r = f === 0 ? 0 : 1; if (r && dir === 'r') p.stamp(x1 - 3, y1 - 1 + oy, ['.ss..', 'sSss.', 'sSsss', 'dsss.', '.dd..'], { s: S[2], S: S[4], d: S[1] }); else p.stamp(x1 - 1, y1 - 1 + oy, ['sss..', 'sSss.', 'sSssd', '.sdd.'], { s: S[2], S: S[4], d: S[1] }); } else p.stamp(x1 - 4, y1 - 1 + oy, ['ssssss', 'SSsssd', 's.....'], { s: S[2], S: S[4], d: S[1] });
  } else if (kind === 'water') {
    const C = ramp('#6f93a6'), x = dir === 'd' ? 13 : dir === 'u' ? 14 : 22, y = 24 + oy + (dir === 'd' ? 2 : 0);
    p.rect(x, y, 7, 6, C[2]).vl(x, y, 6, C[3]).vl(x + 6, y, 6, C[1]).hl(x, y + 5, 7, C[1]).hl(x + 1, y, 5, C[0]); p.line(x + 1, y - 1, x + 4, y - 3, C[1]).line(x + 4, y - 3, x + 6, y - 1, C[1]);
    if (dir === 'r') { p.line(x + 6, y + 3, x + 9, y, C[2]); if (f) p.pts('#a8cbd8', [x + 9, y + 2, x + 8, y + 5, x + 9, y + 8, x + 7, y + 9]); } else if (f) p.pts('#a8cbd8', [x + 1, y + 7, x + 3, y + 9, x + 5, y + 7, x + 2, y + 10, x + 6, y + 10]);
  } else if (kind === 'fish') {
    if (dir === 'r') p.line(20, 24 + oy, 31, 8 + oy + f, W[2]).line(20, 25 + oy, 30, 10 + oy + f, W[1]); else if (dir === 'd') p.line(19, 24 + oy, 27, 14 + oy + f, W[2]).line(20, 24 + oy, 28, 14 + oy + f, W[1]); else p.line(19, 20 + oy, 25, 3 + oy + f, W[2]).line(20, 20 + oy, 26, 3 + oy + f, W[1]);
  }
}

// ---------------- Kare ----------------
export function charFrame(L, anim, dir, f) {
  const p = new Px(CW, CH), left = dir === 'l', d = left ? 'r' : dir;
  const sit = anim === 'sit' || anim === 'eat', walk = anim === 'walk' || anim === 'carry';
  const bob = walk ? (f % 2 ? -1 : 0) : sit ? 3 : 0, nod = anim === 'idle' || anim === 'sit' ? (f ? 1 : 0) : anim === 'eat' ? (f === 1 ? 1 : 0) : 0;
  const act = ['chop', 'till', 'plant'].includes(anim), lean = act && f === (ANIMS[anim] - 1) ? 2 : 0;
  const ty = 20 + bob + lean, by = 28, hx = d === 'r' ? 11 : 10, hy = 8 + bob + nod + lean + (lean ? 1 : 0);
  const M = { ...L, blink: false };
  const behind = d === 'u' && (anim === 'chop' || anim === 'till' || anim === 'water' || anim === 'fish');
  if (behind) tool(p, anim, f, d, bob);
  backItems(p, d, ty, M);
  if (d === 'r') {
    const farArm = () => arm(p, 17, ty + 2, 4, M, true, false); if (!sit) farArm();
    if (sit) { const b = ramp(M.bot.t === 'skirt' ? M.bot.c : M.bot.c), s = ramp(M.shoes || '#5a3f33'); p.rect(13, 31, 10, 3, b[2]).hl(13, 33, 10, b[1]).hl(14, 31, 9, b[3]); p.rect(20, 34, 3, 1, M.bot.t === 'skirt' ? ramp(M.skin)[2] : b[1]); p.rect(20, 35, 5, 2, s[2]).hl(20, 36, 5, s[1]); } else bottomSide(p, by, M, walk ? f : -1);
    torsoSide(p, ty, M); frontItems(p, d, ty, M);
    if (anim === 'carry') { const c = ramp(M.sleeve || M.top.c), s = ramp(M.skin); p.rect(15, ty + 3, 6, 2, c[2]).hl(15, ty + 4, 6, c[1]).rect(21, ty + 3, 2, 2, s[2]); } else if (anim === 'eat') { const c = ramp(M.sleeve || M.top.c), s = ramp(M.skin); if (f === 0 || f === 3) p.rect(15, ty + 3, 6, 2, c[2]).hl(15, ty + 4, 6, c[1]).rect(21, ty + 3, 2, 2, s[2]).hl(22, ty + 2, 3, '#c9ced6'); else p.rect(16, ty + 1, 3, 4, c[2]).rect(19, ty - 1, 2, 2, s[2]).set(21, ty - 2, '#c9ced6').set(21, ty - 1, '#c9ced6'); } else if (anim === 'use' || anim === 'water' || anim === 'fish') { const c = ramp(M.sleeve || M.top.c), s = ramp(M.skin), k = anim === 'use' && f ? -1 : 0; p.rect(15, ty + 3 + k, 5, 2, c[2]).hl(15, ty + 4 + k, 5, c[1]).rect(20, ty + 3 + k, 2, 2, s[2]); } else if (anim === 'greet') { const c = ramp(M.sleeve || M.top.c), s = ramp(M.skin); p.rect(16, ty - 2, 2, 5, c[2]).rect(16 + f, ty - 5, 2, 3, s[2]); } else if (anim === 'chop' || anim === 'till') { const c = ramp(M.sleeve || M.top.c), s = ramp(M.skin); if (f === 0) p.rect(16, ty - 1, 3, 4, c[2]).rect(18, ty, 2, 2, s[2]); else p.rect(15, ty + 3, 5, 2, c[2]).rect(20, ty + 2 + f, 2, 2, s[2]); } else if (anim === 'plant') { const c = ramp(M.sleeve || M.top.c), s = ramp(M.skin); p.rect(17, ty + 3, 3, 5, c[2]).rect(18, ty + 8, 2, 2 + f, s[2]); } else { const sw = walk ? [-2, 0, 2, 0][f] : sit ? 1 : 0; const c = ramp(M.sleeve || M.top.c), s = ramp(M.skin); for (let j = 0; j < 5; j++) p.hl(15 + Math.round((sw * j) / 4), ty + 2 + j, 3, c[2]).set(15 + Math.round((sw * j) / 4), ty + 2 + j, c[1]); p.rect(15 + sw, ty + 7, 2, 2, s[2]); }
    if (!behind && ['chop', 'till', 'water', 'fish'].includes(anim)) tool(p, anim, f, d, bob);
    headSide(p, hx, hy, M); hair(p, d, hx, hy, M); hat(p, d, hx, hy, M);
  } else {
    const back = d === 'u', lf = walk ? [0, 2, 0, 0][f] : 0, rf = walk ? [0, 0, 0, 2][f] : 0;
    if (sit) { const b = ramp(M.bot.c), s = ramp(M.shoes || '#5a3f33'); if (!back) { p.rect(12, 30, 8, 5, b[2]).hl(12, 30, 8, b[3]).vl(16, 31, 4, b[1]).vl(19, 31, 4, b[1]); p.rect(12, 35, 3, 2, s[2]).rect(17, 35, 3, 2, s[1]); } else p.rect(12, 30, 8, 3, b[1]); } else bottomFront(p, by, M, lf, rf);
    torsoFront(p, ty, M, back);
    const c = ramp(M.sleeve || M.top.c), s = ramp(M.skin), sA = walk ? [0, 1, 0, -1][f] : 0;
    if (!back) apronFront(p, ty, M); else if (M.apron) { const a = ramp(M.apron); p.hl(11, ty + 6, 10, a[1]).rect(15, ty + 6, 2, 3, a[2]).vl(14, ty + 7, 3, a[2]).vl(17, ty + 7, 3, a[1]); }
    if (anim === 'carry') { if (back) { arm(p, 9, ty + 1, 4, M, false, false); arm(p, 21, ty + 1, 4, M, true, false); } else { arm(p, 9, ty + 1, 4, M, false, false); arm(p, 21, ty + 1, 4, M, true, false); p.rect(10, ty + 5, 3, 2, s[2]).rect(19, ty + 5, 3, 2, s[1]); } } else if (anim === 'eat') { arm(p, 9, ty + 1, 5, M, false); if (f === 0 || f === 3) { p.rect(20, ty + 2, 2, 4, c[1]).rect(18, ty + 5, 2, 2, s[2]); if (!back) p.hl(16, ty + 5, 2, '#c9ced6'); } else { p.rect(20, ty, 2, 4, c[1]).rect(18, ty - 1, 2, 2, s[2]); if (!back) p.set(17, ty - 2, '#c9ced6').set(17, ty - 1, '#c9ced6'); } } else if (anim === 'use') { arm(p, 9, ty + 1, 5, M, false); p.rect(20, ty + 2, 2, 3, c[1]).rect(19, ty + 5 - f, 2, 2, s[2]); } else if (anim === 'greet') { arm(p, 9, ty + 1, 5, M, false); p.rect(21, ty - 3, 2, 5, c[1]).rect(21 + f, ty - 6, 2, 3, s[2]); } else if (anim === 'chop' || anim === 'till') { if (f === 0) { p.rect(9, ty - 1, 2, 4, c[2]).rect(21, ty - 1, 2, 4, c[1]).rect(20, ty - 2, 2, 2, s[2]); } else { p.rect(10, ty + 2, 3, 4, c[2]).rect(19, ty + 2, 3, 4, c[1]).rect(15, ty + 5 + (f > 1 ? 1 : 0), 3, 2, s[2]); } } else if (anim === 'plant') { arm(p, 9, ty + 2, 5, M, false); arm(p, 20, ty + 3, 5 + f, M, true); } else if (anim === 'water' || anim === 'fish') { p.rect(9, ty + 1, 2, 4, c[2]).rect(21, ty + 1, 2, 4, c[1]).rect(17, ty + 4, 3, 2, s[2]); } else { arm(p, 9, ty + 1 + (sA > 0 ? 1 : 0), 5 - Math.abs(sA), M, false); arm(p, 21, ty + 1 + (sA < 0 ? 1 : 0), 5 - Math.abs(sA), M, true); }
    frontItems(p, d, ty, M);
    if (!behind && ['chop', 'till', 'water', 'fish'].includes(anim)) tool(p, anim, f, d, bob);
    if (back) headBack(p, hx, hy, M); else headFront(p, hx, hy, M); hair(p, d, hx, hy, M); hat(p, d, hx, hy, M);
  }
  p.outline(null, 0.72);
  return left ? p.flipX() : p;
}
// Tepsi/kap soketi: karakter kutusunda nesnenin merkez altı
export const SOCKET = { d: [16, 29, 1], u: [16, 26, 0], r: [23, 27, 1], l: [8, 27, 1] };

// ---------------- Görünümler ----------------
const T = (c, o = {}) => ({ c, ...o });
const FIX = {
  player: { skin: PAL.skin1, hs: 'side', hair: '#7a4a2c', brow: 1, top: T('#f0e2c4', { collar: '#fff6df' }), vest: '#4f7a6c', bot: T('#5a5470'), apron: '#d8894a', shoes: '#6a4632', scarf: null },
  ada: { skin: PAL.skin1, hs: 'bun', hair: '#b9b3ad', top: T('#8d5a6b'), bot: T('#6b4b5e', { t: 'skirt', c2: PAL.amber }), scarf: PAL.amber, shoes: '#5a3f33', glasses: 1 },
  cem: { skin: PAL.skin2, hs: 'short', hair: '#3b2b26', brow: 1, top: T('#cf6d3f', { collar: PAL.cream }), bot: T('#48566a'), satchel: '#9a6a3e', hat: { t: 'cap', c: '#cf6d3f', c2: PAL.cream }, shoes: '#3f3a41' },
  miray: { skin: PAL.skin2, hs: 'braids', hair: '#6a3a22', tie: PAL.yellow, top: T('#e9d39a', { p: 'dots', c2: PAL.leaf }), bot: T('#5f8a52', { t: 'skirt' }), apron: '#7fae66', hat: { t: 'straw', c: '#dfbd72', c2: PAL.leaf } },
  boran: { skin: PAL.skin1, hs: 'bald', hair: '#a86a3c', beard: 1, brow: 1, top: T('#8a5c3b'), vest: '#5d4a3a', bot: T('#5b5560'), belt: '#4a3428', pouch: '#c08a4e' },
  iris: { skin: PAL.skin3, hs: 'curly', hair: '#33232b', top: T('#4f8f88', { collar: PAL.cream }), bot: T('#7a6550'), cape: '#6c5a94', pack: '#94683d', scarf: null },
  nuri: { skin: PAL.skin2, hs: 'short', hair: '#4a3a33', beard: 1, brow: 1, top: T('#a8453a', { p: 'plaid', c2: '#33302f' }), bot: T('#4a5568'), hat: { t: 'beanie', c: '#56784f', c2: '#d7c9a5' }, belt: '#3f2d25' },
  sela: { skin: PAL.skin1, hs: 'bob', hair: '#1f2536', glasses: 1, top: T('#dcc9e2', { collar: PAL.cream, buttons: PAL.plum }), vest: '#6f5a86', bot: T('#46415c', { t: 'skirt' }), book: '#a8453a' },
  rami: { skin: PAL.skin3, hs: 'bald', hair: '#d9d3c8', beard: 1, beardColor: '#d9d3c8', top: T('#e2c14e'), bot: T('#4a6078'), hat: { t: 'beret', c: '#44607c' }, rodbag: 1, belt: '#4a3428' },
  deniz: { skin: PAL.skin2, hs: 'pony', hair: '#c98d43', tie: PAL.cream, top: T('#f3ecdb', { p: 'stripe', c2: '#3f5f8a' }), bot: T('#2f3f5c'), scarf: '#c6503f', hat: { t: 'sailor', c: '#f7f0e0', c2: '#3f5f8a' } },
  vera: { skin: PAL.skin1, hs: 'long', hair: '#c9543c', top: T('#efe3cd'), bot: T('#33435c'), scarf: '#4f8f88', hat: { t: 'beret', c: '#8f3f4f' }, satchel: '#7a5a4a' },
  mina_host: { skin: PAL.skin2, hs: 'bun', hair: '#2e2430', top: T('#f4e6c8', { collar: '#fff6df', buttons: PAL.brass }), vest: '#a8453a', bot: T('#4a3444', { t: 'skirt', c2: PAL.amber }), hat: { t: 'flower', c: '#e9a0a8' } },
  oren_server: { skin: PAL.skin1, hs: 'spiky', hair: '#d8a44f', brow: 1, top: T('#f4e6c8', { collar: '#a8453a' }), bot: T('#3f4358'), apron: '#4f7a8c', towel: 1 },
  lale_cashier: { skin: PAL.skin3, hs: 'bob', hair: '#4a2a26', top: T('#69815a', { buttons: PAL.brass, collar: PAL.cream }), bot: T('#77503a', { t: 'skirt' }), hat: { t: 'band', c: PAL.amber }, pouch: '#a8453a' },
  teo_cook: { skin: PAL.skin2, hs: 'short', hair: '#3a2f33', stache: 1, brow: 1, top: T('#fbf3e0', { buttons: PAL.iron }), bot: T('#56565f', { }), apron: '#f0e2c4', scarf: '#c6503f', hat: { t: 'toque', c: '#fbf3e0' } },
};
const HAIRC = ['#5a3826', '#2f2630', '#b9713a', '#d3a75c', '#8d8a8c', '#7a3426'];
const PAL3 = {
  farmer: [['#d9c08a', '#5f7fa3'], ['#c97f56', '#5b6b4c'], ['#8aa3b5', '#7a5a42']], courier: [['#5b83ab', '#4a4b5c'], ['#69815a', '#5b4a3c'], ['#a65a6a', '#40485c']], merchant: [['#efe0bd', '#5a4a5c'], ['#cfd6da', '#4b3a3a'], ['#e0c491', '#3f4a5c']],
  lumberer: [['#b84f3c', '#4a5568'], ['#5d8a62', '#4a4038'], ['#c58a3c', '#48465c']], fisher: [['#6d96a6', '#4b5a4f'], ['#d8b45a', '#44526b'], ['#8c7f9f', '#4d4a44']], sailor: [['#f0e8d6', '#33435f'], ['#d9e2e4', '#5b3f45'], ['#e9dcc0', '#3f5a58']],
  artisan: [['#b98a5a', '#5a5a6b'], ['#7f8f9f', '#6b4f3a'], ['#a86f6f', '#4f5a48']], scholar: [['#6b6f96', '#3f3d4c'], ['#7d8f6a', '#5a4636'], ['#9a5f5a', '#454a60']], traveler: [['#c9a56a', '#5f5346'], ['#8a9aa8', '#5a4a58'], ['#b87a5a', '#4a5648']],
  gardener: [['#e7dcae', '#7a6a48'], ['#c9d6a6', '#5a6a80'], ['#e8c4a8', '#5f7a52']], musician: [['#a35d86', '#3d3a56'], ['#4f8a8a', '#5a3a48'], ['#d08a45', '#40405a']], villager: [['#7fa4b0', '#8a5a4a'], ['#d49a5e', '#5a6a86'], ['#b77a94', '#5a7a5c']],
};
export function lookFor(kind, v = 0) {
  if (FIX[kind]) return FIX[kind];
  const pal = PAL3[kind][v % 3], hi = Math.floor(v / 3) % 4, sk = SK[Math.floor(v / 12) % 3], fem = hi >= 2;
  const L = { skin: sk, hs: ['short', 'spiky', 'bob', 'pony'][hi], hair: HAIRC[(v * 5 + kind.length) % 6], brow: !fem, top: T(pal[0]), bot: T(pal[1]), tie: PAL.amber };
  switch (kind) {
    case 'farmer': Object.assign(L, { apron: '#a9835a', hat: { t: 'straw', c: '#d9b466', c2: ['#a8453a', '#5b83ab', '#69815a'][v % 3] } }); break;
    case 'courier': Object.assign(L, { satchel: '#a06f42', hat: { t: 'cap', c: pal[0], c2: PAL.cream }, top: T(pal[0], { collar: PAL.cream }) }); break;
    case 'merchant': Object.assign(L, { vest: ['#7c3342', '#8d3f3a', '#5f3350'][v % 3], pouch: PAL.brass, belt: '#4a3428', hs: ['side', 'bald', 'bun', 'long'][hi], stache: !fem }); break;
    case 'lumberer': Object.assign(L, { top: T(pal[0], { p: 'plaid', c2: '#33302f' }), hat: { t: 'beanie', c: ['#4f6a86', '#8d5a3a', '#6b4a5c'][v % 3], c2: '#e0d2b0' }, beard: !fem, belt: '#3f2d25', hs: fem ? 'braids' : 'short' }); break;
    case 'fisher': Object.assign(L, { hat: { t: 'beret', c: ['#7a5a42', '#3f5a6a', '#5a6a4a'][v % 3] }, rodbag: 1, vest: ['#8a7a58', '#6b5a48', '#5a6a5c'][v % 3], beard: hi === 0 }); break;
    case 'sailor': Object.assign(L, { top: T(pal[0], { p: 'stripe', c2: ['#4a6a96', '#a8453a', '#4f8a7a'][v % 3] }), scarf: ['#c6503f', '#ecc452', '#5b83ab'][v % 3], scarfStripe: 1, hat: { t: 'sailor', c: '#f7f0e0', c2: ['#3f5f8a', '#8a3f45', '#3f6f68'][v % 3] } }); break;
    case 'artisan': Object.assign(L, { apron: ['#d9b27a', '#e3d3b2', '#94a28a'][v % 3], hat: { t: 'band', c: ['#c6503f', '#ecc452', '#5b83ab'][v % 3] }, sleeve: pal[0], pouch: '#e8dcc0', hs: ['short', 'curly', 'bun', 'bob'][hi] }); break;
    case 'scholar': Object.assign(L, { glasses: 1, book: ['#a8453a', '#4f7a6c', '#c58a3c'][v % 3], top: T(pal[0], { collar: PAL.cream, buttons: PAL.brass }), hs: ['side', 'curly', 'bun', 'long'][hi] }); break;
    case 'traveler': Object.assign(L, { cape: ['#5f7a58', '#8a4a44', '#4f648a'][v % 3], pack: '#8f6540', hat: hi % 2 ? { t: 'hood', c: ['#5f7a58', '#8a4a44', '#4f648a'][v % 3] } : null }); break;
    case 'gardener': Object.assign(L, { hat: { t: 'sunhat', c: ['#6f9a52', '#8fae5c', '#5d8a6e'][v % 3], c2: PAL.cream }, apron: ['#8fb06a', '#c98f5a', '#7f9fb0'][v % 3], bot: T(pal[1], fem ? { t: 'skirt' } : {}) }); break;
    case 'musician': Object.assign(L, { hat: { t: 'fancy', c: ['#5a3f6b', '#7a3340', '#2f5a5f'][v % 3], c2: PAL.amber }, lute: 1, top: T(pal[0], { collar: PAL.cream, buttons: PAL.brass }) }); break;
    case 'villager': Object.assign(L, { top: T(pal[0], { p: ['dots', null, 'stripe'][v % 3], c2: PAL.cream }), bot: T(pal[1], fem ? { t: 'skirt', c2: PAL.cream } : {}), hat: hi === 2 ? { t: 'kerchief', c: ['#c6503f', '#e0a24f', '#6f8fb0'][v % 3] } : null, hs: ['short', 'side', 'bob', 'long'][hi] }); break;
  }
  return L;
}
export const CHAR_IDS = ['player', 'ada', 'cem', 'miray', 'boran', 'iris', 'nuri', 'sela', 'rami', 'deniz', 'vera', 'mina_host', 'oren_server', 'lale_cashier', 'teo_cook', ...Object.keys(PAL3)];
export { lt, hex };
