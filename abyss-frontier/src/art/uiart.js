// UI art: icons, frames, portraits and the logo. All drawn in code; data URLs are created at runtime only.
import { Buf, ramp, mk, LRU, tone, mix } from './px.js';
import { oreIcon, orePlate, oilIcon } from './ores.js';
import { shipSprite } from './ships.js';
import { paintTiles, silhouette, THEME } from './terrain.js';
import { generate } from '../sim/mapgen.js';
import { signBuf } from './hazards.js';

const G = ramp('#7c4316', '#bb7418', '#eaa92b', '#ffd759', '#fff6b8'), S = ramp('#2b344e', '#4a5a78', '#7a8ea6', '#b4c8d2', '#f0faf6'), RD = ramp('#6a1430', '#b82a3c', '#f0565a', '#ffa49a'), BL = ramp('#143a72', '#2470b8', '#45b0e8', '#a8ecff'), GR = ramp('#14503a', '#2a9458', '#62d272', '#ccffb0'), OR = ramp('#7a2c18', '#cc5a22', '#ff9a3a', '#ffdc8a'), WD = ramp('#4a2a26', '#84502f', '#bd8248', '#ecc07c'), PU = ramp('#3a1d6a', '#6a3cae', '#a070e0', '#dcc0ff'), W = ramp('#c8d4e8', '#ffffff'), K = ramp('#141428', '#1e2038');
const ln = (l, a, r, w = 3, t = 0.5) => l.line(a[0], a[1], a[2], a[3], w, r, t);
const I = {
  coin: (l) => { l.ball(12, 12, 9.5, 9.5, G); l.ball(12, 12, 6.6, 6.6, G, { b: -0.16 }); ln(l, [8, 14, 12, 9], G, 2, 0.8); ln(l, [12, 9, 16, 14], G, 2, 0.7); l.ball(12, 15, 1.4, 1.4, G, { b: 0.3 }); },
  fuel: (l) => { l.rrect(11, 13.5, 7, 8.5, 2, RD, { bev: 3 }); l.rrect(11, 4, 4, 1.8, 0.8, S); ln(l, [16, 4.6, 20, 8], S, 2.4); l.poly([[11, 8.4], [7.8, 14.4], [14.2, 14.4]], W, 0.8); l.ball(11, 15, 3.3, 3.2, W); },
  hull: (l) => { l.poly([[12, 2], [20.5, 5], [20, 13], [12, 22], [4, 13], [3.5, 5]], S, 0.6, { g: [1, 0.6, -0.3] }); l.poly([[12, 5], [17.6, 7], [17.2, 12.4], [12, 18.4], [6.8, 12.4], [6.4, 7]], RD, 0.62, { g: [1, 1, -0.3] }); l.rect(10.6, 7.6, 2.8, 8, W, 0.8); l.rect(8, 10.2, 8, 2.8, W, 0.8); },
  cargo: (l) => { l.rrect(12, 13, 9.5, 8.5, 1.4, WD, { bev: 2 }); ln(l, [4, 6, 20, 20], WD, 2.6, 0.75); l.rect(3, 5, 18, 2.4, WD, 0.85); l.rect(3, 18.6, 18, 2.4, WD, 0.3); l.rrect(12, 13, 2.6, 3, 0.8, S); },
  depth: (l) => { l.rect(4, 3, 3, 18, S, 0.6); for (let i = 0; i < 5; i++) l.rect(7, 4 + i * 3.8, i % 2 ? 3 : 5, 1.6, S, 0.8); l.poly([[17, 21], [12.4, 14], [15.4, 14], [15.4, 4], [18.6, 4], [18.6, 14], [21.6, 14]], BL, 0.62, { g: [1, 0, -0.2] }); },
  drill: (l) => { l.poly([[2, 8], [7, 4], [22, 12], [7, 20], [2, 16]], S, 0.56, { g: [0, 1, -0.4] }); for (let i = 0; i < 4; i++) ln(l, [7 + i * 3.6, 4.6 + i * 1.8, 5.4 + i * 3.6, 19 - i * 1.9], S, 1.4, 0.15); l.rrect(4, 12, 2.6, 6, 1, OR); },
  tank: (l) => { l.rrect(12, 12, 9.6, 6.6, 6, RD, { cyl: 1 }); for (const x of [7, 17]) l.rrect(x, 12, 1.2, 7.4, 0.6, S, { cyl: 1 }); l.rrect(12, 4.2, 2.6, 1.6, 0.6, S); },
  speed: (l) => { for (const a of [0.4, 2.5, 4.6]) l.ball(12 + Math.cos(a) * 5.4, 12 + Math.sin(a) * 5.4, 4.6, 4.2, BL); l.ball(12, 12, 3.2, 3.2, G); },
  gear: (l) => { for (let i = 0; i < 8; i++) { const a = i * 0.785; ln(l, [12, 12, 12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9], S, 4); } l.ball(12, 12, 7, 7, S); l.ball(12, 12, 2.8, 2.8, K); },
  quest: (l) => { l.rrect(12, 12.6, 8, 9.4, 1.4, WD); l.rect(6, 6, 12, 14, W, 0.6); for (const y of [9, 12.4, 15.8]) l.rect(9.6, y, 7, 1.4, S, 0.4); for (const y of [9, 12.4, 15.8]) l.rect(7, y, 1.6, 1.6, GR, 0.6); l.rrect(12, 4, 4, 2, 1, G); },
  book: (l) => { l.poly([[3, 5], [12, 7], [12, 21], [3, 19]], BL, 0.55); l.poly([[21, 5], [12, 7], [12, 21], [21, 19]], BL, 0.4); l.poly([[4.6, 4], [12, 6], [12, 18.6], [4.6, 17]], W, 0.9); l.poly([[19.4, 4], [12, 6], [12, 18.6], [19.4, 17]], W, 0.3); l.ball(8.4, 10.6, 2.2, 2.4, OR); ln(l, [14, 10, 17.4, 9.2], S, 1.3, 0.5); ln(l, [14, 13, 17.4, 12.2], S, 1.3, 0.5); },
  map: (l) => { l.poly([[2, 5], [8.6, 3], [15.4, 6], [22, 3.6], [22, 19], [15.4, 21], [8.6, 18.4], [2, 20.4]], ramp('#8a6a42', '#c9a468', '#efd39a', '#fff2cc'), 0.62, { g: [1, 0.4, -0.2] }); l.poly([[9, 3.4], [15, 6], [15, 20.6], [9, 18.2]], ramp('#8a6a42', '#c9a468', '#efd39a', '#fff2cc'), 0.35); ln(l, [5, 15, 10, 11], RD, 1.6, 0.6); ln(l, [10, 11, 14, 14], RD, 1.6, 0.6); ln(l, [16.4, 8.4, 19.6, 12], RD, 1.8, 0.6); ln(l, [19.6, 8.4, 16.4, 12], RD, 1.8, 0.6); },
  shop: (l) => { l.rrect(12, 15, 8.6, 7, 1, WD); l.rect(9, 13, 6, 9, K, 0.4); for (let i = 0; i < 4; i++) l.poly([[2 + i * 5, 4], [7 + i * 5, 4], [7 + i * 5, 10], [4.5 + i * 5, 12], [2 + i * 5, 10]], i % 2 ? W : RD, 0.6); },
  lock: (l) => { l.ball(12, 9, 6, 6.6, S); l.ball(12, 9, 3.2, 3.8, K); l.rrect(12, 15.4, 7.6, 6.2, 1.6, G); l.ball(12, 14.4, 1.7, 1.7, K); l.rect(11.2, 14.6, 1.7, 4, K, 0.4); },
  check: (l) => { ln(l, [4, 12.6, 9.6, 18.4], GR, 4.4, 0.6); ln(l, [9.6, 18.4, 20, 5.6], GR, 4.4, 0.7); }, star: (l) => { const p = []; for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, r = i % 2 ? 4.4 : 10.4; p.push([12 + Math.cos(a) * r, 12.6 + Math.sin(a) * r]); } l.poly(p, G, 0.66, { g: [0.7, 1, -0.3] }); },
  pause: (l) => { l.rrect(8, 12, 2.6, 8, 1, W); l.rrect(16, 12, 2.6, 8, 1, W); }, play: (l) => l.poly([[6, 3], [20, 12], [6, 21]], W, 0.8), arrow: (l) => { l.poly([[12, 3], [21, 13], [15.6, 13], [15.6, 21], [8.4, 21], [8.4, 13], [3, 13]], W, 0.75, { g: [0, 1, -0.3] }); },
  home: (l) => { ln(l, [4, 20, 20, 20], BL, 2, 0.6); l.poly([[12, 2.6], [19.6, 10.6], [14.8, 10.6], [14.8, 17], [9.2, 17], [9.2, 10.6], [4.4, 10.6]], GR, 0.66, { g: [0, 1, -0.25] }); ln(l, [6, 22.4, 18, 22.4], BL, 1.6, 0.4); },
  wrench: (l) => { ln(l, [6, 18.4, 15, 9], S, 4.4); l.ball(16.6, 7, 5.2, 5.2, S); l.poly([[16.4, 7.4], [18, 0], [24, 5.4]], K, 0, { a: 255 }); l.ball(5.8, 18.6, 3.4, 3.4, S); l.ball(5.8, 18.6, 1.2, 1.2, K); }, warn: (l) => { l.poly([[12, 2], [22.4, 21], [1.6, 21]], G, 0.66, { g: [0.4, 1, -0.3] }); l.rect(10.8, 8, 2.6, 7, K, 0.3); l.rect(10.8, 16.4, 2.6, 2.6, K, 0.3); },
  aux_tank: (l) => { l.rrect(8, 13, 4.6, 8.4, 4, RD, { bev: 3 }); l.rrect(17, 14, 4, 7, 3.6, OR, { bev: 3 }); l.rrect(8, 4, 2, 1.4, 0.6, S); l.rrect(17, 6.4, 1.8, 1.2, 0.6, S); ln(l, [9, 4, 16, 6], S, 1.4); }, cargo_rack: (l) => { for (const [x, y] of [[7, 16.4], [17, 16.4], [12, 7.4]]) l.rrect(x, y, 4.6, 4.2, 0.8, WD, { bev: 2 }); l.rect(1.6, 20.6, 21, 2, S, 0.6); l.rect(1.6, 11.6, 21, 1.6, S, 0.75); }, sharp_tip: (l) => { l.poly([[12, 1], [18.4, 13], [5.6, 13]], ramp('#17407c', '#2b86c4', '#4fd4e8', '#b0fff2', '#ffffff'), 0.6, { g: [1, 0.2, -0.45] }); l.rrect(12, 15, 7, 2.2, 1, G); l.rrect(12, 19.6, 4, 3, 1, S); },
  coating: (l) => { l.poly([[12, 1.6], [21, 5], [20.4, 13.4], [12, 22.4], [3.6, 13.4], [3, 5]], BL, 0.6, { g: [1, 0.8, -0.35] }); ln(l, [7, 8, 7.6, 13.6], W, 2, 0.8); l.ball(16, 15, 3, 3.6, BL, { b: 0.2 }); }, repair_kit: (l) => { l.rrect(12, 14, 9.8, 7.4, 1.6, RD, { bev: 2.6 }); l.rrect(12, 5.8, 4.4, 2.2, 1, S); l.rect(10.4, 9.6, 3.2, 9, W, 0.8); l.rect(7.4, 12.4, 9.2, 3.2, W, 0.8); }, turbo: (l) => { l.poly([[13.6, 1], [4, 13.4], [10.6, 13.4], [8.4, 23], [20, 9.4], [12.8, 9.4]], ramp('#c4701c', '#f8b42c', '#ffe35c', '#fffbd0'), 0.66, { g: [0.6, 1, -0.3] }); },
  drill_burst: (l) => { for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; l.poly([[12 + Math.cos(a - 0.3) * 4, 12 + Math.sin(a - 0.3) * 4], [12 + Math.cos(a) * 11, 12 + Math.sin(a) * 11], [12 + Math.cos(a + 0.3) * 4, 12 + Math.sin(a + 0.3) * 4]], OR, 0.6); } l.ball(12, 12, 5.4, 5.4, OR, { b: 0.24 }); l.poly([[12, 8], [15, 14.4], [9, 14.4]], S, 0.8); }, tow: (l) => { ln(l, [12, 1, 12, 11], S, 2, 0.6); l.ball(12, 15.4, 5.4, 5.6, S); l.ball(12, 15, 2.6, 2.8, K); l.rect(4, 8, 7.4, 7, K, 0, { a: 0 }); l.poly([[5, 14], [9, 11], [9.6, 16]], S, 0.8); l.ball(12, 5, 2.6, 2.6, OR); },
  perk_fuel: (l) => { I.fuel(l); l.ball(18, 18, 4.6, 4.6, GR); l.rect(15.6, 17.2, 5, 1.8, W, 0.8); }, perk_repair: (l) => { I.wrench(l); l.ball(18, 18, 4.6, 4.6, GR); l.rect(15.6, 17.2, 5, 1.8, W, 0.8); l.rect(17.2, 15.6, 1.8, 5, W, 0.8); }, perk_drill: (l) => { I.drill(l); l.ball(18, 18, 4.6, 4.6, GR); l.rect(15.6, 17.2, 5, 1.8, W, 0.8); l.rect(17.2, 15.6, 1.8, 5, W, 0.8); },
};
const cache = new LRU(300), urls = {};
export function icon(id) { return cache.get('ic' + id, () => { const b = new Buf(24, 24); b.layer((l) => I[id](l), 0.8); return b.canvas(); }); }
const url = (k, f) => (urls[k] = urls[k] || f().toDataURL());
// Icons are background images on a neutral element: on an <img>, Android's long press opens a copy/download menu.
export const ic = (id, cls = '') => `<x-i class="ic ${cls}" style="background-image:url(${url('ic' + id, () => icon(id))})"></x-i>`;
export const oreImg = (id, cls = '') => `<x-i class="ic ${cls}" style="background-image:url(${url('o' + id, () => (id.endsWith('_oil') ? oilIcon(id) : id === 'scrap' ? icon('gear') : oreIcon(id)))})"></x-i>`;
export const plateImg = (id, dim) => `<x-i class="plate${dim ? ' dim' : ''}" style="background-image:url(${url('p' + id, () => orePlate(id))})"></x-i>`;
export const signImg = (id) => `<x-i class="ic" style="background-image:url(${url('s' + id, () => signBuf(id))})"></x-i>`;
export const shipImg = (id, lv, cls = '', dim) => `<x-i class="shipimg ${cls}${dim ? ' dim' : ''}" style="background-image:url(${url('sh' + id + [lv.drill >= 10, lv.drill >= 7, lv.drill >= 4, lv.tank > 4, lv.hull > 4, lv.speed > 4], () => shipSprite(id, { scale: 2, lv }))})"></x-i>`;

// ---- 9-slice frames
function frame(fill, edge, hi, lo, o = {}) { const n = 24, b = new Buf(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = Math.min(x, n - 1 - x), dy = Math.min(y, n - 1 - y), r = 5; let d = Math.min(dx, dy); if (dx < r && dy < r) d = r - Math.hypot(r - dx, r - dy) + 0.2; if (d < 0) continue; let c; if (d < 1) c = [12, 14, 34]; else if (d < 2.2) c = edge; else if (d < 3.2) c = y < n / 2 ? hi : lo; else { c = fill; if (o.grad) c = mix(fill, y < n / 2 ? hi : lo, y < 9 ? 0.16 : y > 15 ? 0.2 : 0); } if (o.foot && y >= n - 5 && d >= 1) c = mix(lo, [10, 10, 28], y >= n - 3 ? 0.35 : 0.1); b.set(x, y, c); } if (o.rivet) for (const [x, y] of [[4, 4], [19, 4], [4, 19], [19, 19]]) { b.set(x, y, hi); b.set(x + 1, y, edge); b.set(x, y + 1, edge); b.set(x + 1, y + 1, lo); } return b.canvas(); }
const H = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4), 16)];
export function installFrames() {
  const F = { panel: frame(H('1b2752'), H('b98a4a'), H('f0c97c'), H('6d4a35'), { rivet: 1 }), card: frame(H('263569'), H('3f559a'), H('5a75bf'), H('1c2852')), inset: frame(H('121b3e'), H('0c1230'), H('0f1737'), H('34487f')), amber: frame(H('f0982c'), H('ffce62'), H('ffe39a'), H('b85a1e'), { foot: 1, grad: 1 }), blue: frame(H('2f7fc0'), H('6cc4ee'), H('a4e6ff'), H('1d4c88'), { foot: 1, grad: 1 }), red: frame(H('c43c48'), H('f4808a'), H('ffb0b0'), H('7c1e38'), { foot: 1, grad: 1 }), green: frame(H('2f9a62'), H('7ce09a'), H('b8ffc4'), H('1a5a48'), { foot: 1, grad: 1 }), grey: frame(H('4a5272'), H('6a7396'), H('7f88aa'), H('323a58'), { foot: 1 }) };
  for (const k in F) document.documentElement.style.setProperty('--f-' + k, `url(${F[k].toDataURL()})`);
}

// ---- portraits
const skin = ramp('#7a3c34', '#b86a4c', '#e39a6c', '#f8c696'), skin2 = ramp('#5a2e2c', '#8c4f3c', '#bd7a54', '#e6aa7c'), beard = ramp('#8a93ac', '#bcc6d6', '#e6edf2', '#ffffff'), cap = ramp('#1c3a5e', '#2c6088', '#4a92b0', '#8cd0d4');
export function portrait(who, fr) {
  return cache.get('po' + who + fr, () => {
    const b = new Buf(56, 56), talk = fr & 1, blink = fr & 2;
    if (who === 'seller') b.layer((l) => {
      l.rrect(28, 52, 21, 10, 7, ramp('#33405c', '#4d6288', '#7690b0', '#a8c0cc')); l.line(15, 44, 20, 56, 4, WD, 0.6); l.line(41, 44, 36, 56, 4, WD, 0.6); l.ball(13, 28, 3.6, 5, skin); l.ball(43, 28, 3.6, 5, skin); l.ball(28, 27, 15, 16, skin);
      l.ball(28, 41, 14, 10, beard); l.ball(18, 36, 6, 7, beard); l.ball(38, 36, 6, 7, beard); l.ball(28, 31, 4.4, 4, skin, { b: 0.1 }); l.ball(28, talk ? 39.6 : 39, talk ? 4 : 3.4, talk ? 2.8 : 1, K); if (talk) l.ball(28, 41, 2.4, 1, RD); l.ball(22, 35.6, 6, 2.4, beard, { b: 0.1 }); l.ball(34, 35.6, 6, 2.4, beard, { b: 0.1 });
      for (const x of [21.5, 34.5]) { if (blink) l.line(x - 2.4, 26, x + 2.4, 26, 1.4, skin, 0.1, { flat: 1 }); else { l.ball(x, 26, 2.8, 2.8, W); l.ball(x + 0.4, 26.3, 1.4, 1.7, K); } l.line(x - 3.6, 21.6 + (x < 28 ? 0.8 : 0), x + 3.6, 21.6 + (x < 28 ? 0 : 0.8), 2.4, beard, 0.6); }
      l.ball(28, 14, 15.6, 9.5, cap); l.rrect(28, 18.4, 16.6, 2.8, 2.2, cap, { b: -0.14 }); l.ball(28, 12, 4, 4, G); l.ball(28, 12, 1.6, 1.6, K);
    }, 0.78); else b.layer((l) => {
      l.rrect(28, 53, 19, 10, 7, OR); l.rrect(28, 45, 9, 3, 2, S); l.ball(28, 28, 13.4, 14.4, skin2); l.ball(15.4, 28, 2.8, 4, skin2); l.ball(40.6, 28, 2.8, 4, skin2);
      l.ball(28, 16, 15, 10.4, ramp('#3a1c22', '#6a3428', '#9c5434', '#cc8248')); l.poly([[13, 16], [20, 26], [24, 17], [30, 24], [34, 17], [40, 25], [43, 15], [28, 8]], ramp('#3a1c22', '#6a3428', '#9c5434', '#cc8248'), 0.5);
      for (const x of [22.6, 33.4]) { if (blink) l.line(x - 2, 29, x + 2, 29, 1.4, skin2, 0.05, { flat: 1 }); else { l.ball(x, 29, 2.4, 3, W); l.ball(x + 0.3, 29.4, 1.4, 2, K); } } l.ball(28, 33, 1.7, 1.3, skin2, { b: 0.16 }); if (talk) l.ball(28, 37.4, 2.8, 2, K); else l.line(25, 37, 31, 37, 1.3, skin2, 0.02, { flat: 1 });
      l.rrect(28, 14, 14.6, 4.2, 3, S); for (const x of [21, 35]) { l.ball(x, 14, 5.4, 4.6, G); l.ball(x, 14, 3.8, 3.1, BL); }
    }, 0.78);
    return b.canvas();
  });
}
// ---- logo (own 7x8 letterforms)
const GL = { A: ['..XXX..', '.XX.XX.', 'XX...XX', 'XX...XX', 'XXXXXXX', 'XX...XX', 'XX...XX', 'XX...XX'], B: ['XXXXXX.', 'XX...XX', 'XX...XX', 'XXXXXX.', 'XX...XX', 'XX...XX', 'XX...XX', 'XXXXXX.'], Y: ['XX...XX', 'XX...XX', '.XX.XX.', '.XXXXX.', '..XXX..', '..XX...', '..XX...', '.XX....'], S: ['.XXXXXX', 'XX....X', 'XX.....', '.XXXXX.', '.....XX', '.....XX', 'X....XX', 'XXXXXX.'], F: ['XXXXXXX', 'XX....X', 'XX.....', 'XXXXX..', 'XX.....', 'XX.....', 'XX.....', 'XX.....'], R: ['XXXXXX.', 'XX...XX', 'XX...XX', 'XXXXXX.', 'XX.XX..', 'XX..XX.', 'XX...XX', 'XX...XX'], O: ['.XXXXX.', 'XX...XX', 'XX...XX', 'XX...XX', 'XX...XX', 'XX...XX', 'XX...XX', '.XXXXX.'], N: ['XX...XX', 'XXX..XX', 'XXXX.XX', 'XX.XXXX', 'XX..XXX', 'XX...XX', 'XX...XX', 'XX...XX'], T: ['XXXXXXX', 'X.XXX.X', '..XXX..', '..XXX..', '..XXX..', '..XXX..', '..XXX..', '.XXXXX.'], I: ['XXXX', '.XX.', '.XX.', '.XX.', '.XX.', '.XX.', '.XX.', 'XXXX'], E: ['XXXXXXX', 'XX....X', 'XX.....', 'XXXXX..', 'XX.....', 'XX.....', 'XX....X', 'XXXXXXX'] };
export function logo() {
  return cache.get('logo', () => {
    const b = new Buf(214, 86), word = (l, s, y0, k, r) => { let w = 0; for (const c of s) w += GL[c][0].length + 1; let x0 = Math.round((214 - (w - 1) * k) / 2); for (const c of s) { const g = GL[c]; for (let j = 0; j < 8 * k; j++) for (let i = 0; i < g[0].length * k; i++) { const u = (i / k) | 0, v = (j / k) | 0; if (g[v][u] !== 'X') continue; const at = (a, q) => g[q] && g[q][a] === 'X', cu = i % k, cv = j % k; const cut = (dx, dy, m) => !at(u + dx, v) && !at(u, v + dy) && m; if (cut(-1, -1, cu + cv < k * 0.45) || cut(1, -1, k - 1 - cu + cv < k * 0.45) || cut(-1, 1, cu + k - 1 - cv < k * 0.45) || cut(1, 1, 2 * k - 2 - cu - cv < k * 0.45)) continue; let t = 0.84 - (j / (8 * k)) * 0.62; if (!at(u, v - 1) && cv < 1) t = 0.99; if (!at(u - 1, v) && cu < 1) t += 0.18; if (!at(u, v + 1) && cv >= k - 1) t -= 0.25; l.set(x0 + i, y0 + j, tone(r, t, x0 + i, y0 + j, 0.3)); } x0 += (g[0].length + 1) * k; } };
    const A = ramp('#1a5f96', '#2f9ccc', '#5cd8e6', '#b8fff0', '#ffffff'), F = ramp('#8a3a1c', '#d87424', '#ffb43c', '#ffe48c', '#fffbe0');
    b.layer((l) => { word(l, 'ABYSS', 8, 4, A); word(l, 'FRONTIER', 48, 3, F); }, 0.9); b.outline(0.9);
    // drop face for depth + drill dividing rule
    const s = new Buf(214, 86); for (let y = 0; y < 82; y++) for (let x = 0; x < 214; x++) if (b.a(x, y) > 128) for (let q = 1; q <= 3; q++) s.set(x, y + q, [10, 16, 44]); s.draw(b, 0, 0);
    s.layer((l) => { for (const m of [-1, 1]) { const c = 107 + m * 12; l.poly([[c, 77], [c + m * 78, 79], [c, 81]], F, 0.6); } l.poly([[101, 74], [113, 74], [107, 85]], S, 0.6, { g: [1, 0, -0.4] }); l.rect(100, 72, 14, 3, G, 0.7); }, 0.85);
    return s.canvas();
  });
}
// ---- region card + bay scenes
export function regionCard(id) {
  return url('rc' + id, () => { const c = mk(160, 96), g = c.getContext('2d'), G2 = generate(id, 77), th = THEME[id], q = g.createLinearGradient(0, 0, 0, 96); th.deep.forEach((s, i) => q.addColorStop(i / 3, s)); g.fillStyle = q; g.fillRect(0, 0, 160, 96); g.globalAlpha = 0.4; g.drawImage(silhouette(id), -20, -30); g.globalAlpha = 1; const y0 = Math.floor(G2.h * 0.52); for (let x = 9; x < 14; x++) { G2.t[(y0 + 1) * 30 + x] = 0; if (x > 9 && x < 13) G2.t[y0 * 30 + x] = 0; } const t = mk(160, 96); t.getContext('2d').putImageData(paintTiles(G2, id, 9, y0, 5, 3), 0, 0); g.drawImage(t, 0, 0); const v = g.createLinearGradient(0, 0, 160, 0); v.addColorStop(0, 'rgba(8,12,34,0)'); v.addColorStop(1, 'rgba(8,12,34,.35)'); g.fillStyle = v; g.fillRect(0, 0, 160, 96); return c; });
}
export function drawBay(cv, id, lv, t, hp = 1) {
  const W = cv.width, H2 = cv.height, c = cv.getContext('2d'), th = THEME[id], q = c.createLinearGradient(0, 0, 0, H2); c.imageSmoothingEnabled = false; q.addColorStop(0, th.deep[0]); q.addColorStop(0.45, th.deep[1]); q.addColorStop(1, th.deep[2]); c.fillStyle = q; c.fillRect(0, 0, W, H2);
  c.globalAlpha = 0.4; const s = silhouette(id); for (let x = -((t * 3) % 256); x < W; x += 256) c.drawImage(s, x | 0, H2 - 210); c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,235,.12)'; for (let i = 0; i < 4; i++) { const x = i * W * 0.3 + Math.sin(t * 0.4 + i) * 8; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 26, 0); c.lineTo(x - 24, H2); c.lineTo(x - 70, H2); c.fill(); }
  // dock cradle: rails, clamps and a warm work light
  c.fillStyle = '#141a38'; c.fillRect(0, H2 - 15, W, 15); c.fillStyle = '#3a4774'; c.fillRect(0, H2 - 15, W, 3); c.fillStyle = '#5f74ae'; c.fillRect(0, H2 - 15, W, 1); c.fillStyle = '#c98a3a'; for (let x = 6; x < W; x += 22) { c.fillRect(x, H2 - 9, 11, 3); c.fillStyle = '#c98a3a'; }
  const sc = Math.max(1, Math.min(3, Math.floor(Math.min(H2 / 42, W / 60) * 2) / 2)), sp = shipSprite(id, { scale: sc, lv, frame: Math.floor(t * 5) % 4 }), bob = Math.sin(t * 1.6) * 2.4, x = Math.round(W / 2 - sp.width / 2), y = Math.round((H2 - 14) / 2 - sp.height / 2 + bob);
  for (const k of [-1, 1]) { const px = W / 2 + k * sc * 11; c.fillStyle = '#141a38'; const cy = Math.min(H2 - 20, Math.round(y - bob + sp.height * 0.7)); c.fillRect(px - 5, cy, 10, H2 - 14 - cy); c.fillStyle = '#6f82b4'; c.fillRect(px - 4, cy, 3, H2 - 14 - cy); c.fillStyle = '#a4b6de'; c.fillRect(px - 7, cy - 2, 14, 3); }
  c.fillStyle = 'rgba(6,10,30,.28)'; c.beginPath(); c.ellipse(W / 2, H2 - 14, sc * 19, 4, 0, 0, 7); c.fill(); c.drawImage(sp, x, y);
  for (let i = 0; i < 9; i++) { const k = (t * 0.35 + i * 0.137) % 1, bx = W / 2 - sc * 17 - k * 22 + Math.sin(t * 2 + i * 3) * 3, by = y + sp.height * 0.52 - k * H2 * 0.6; c.fillStyle = `rgba(220,250,255,${0.7 * (1 - k)})`; const z = 1 + (i % 3); c.fillRect(bx | 0, by | 0, z, z); }
  if (hp < 0.4) for (let i = 0; i < 5; i++) { const k = (t * 0.5 + i * 0.2) % 1; c.fillStyle = `rgba(50,46,62,${0.6 * (1 - k)})`; c.beginPath(); c.arc(W / 2 + Math.sin(i * 9 + t) * 5, y + sp.height * 0.36 - k * 34, 3 + k * 5, 0, 7); c.fill(); }
}
