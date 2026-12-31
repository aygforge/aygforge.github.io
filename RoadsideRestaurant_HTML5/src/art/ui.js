// Arayüz ikonları (24×24), 64×64 portreler, 9-dilim çerçeveler, logo, efekt kareleri.
import { Px, PAL, SEASON_PAL, ramp, dk, lt, mix } from './px.js';
import { itemIcon, dishIcon, fishSprite } from './food.js';
import { furnSprite, INDOOR_ART, flame } from './furniture.js';
import { propSprite, roof, text, textW, steam } from './props.js';
import { lookFor } from './chars.js';

const W1 = ramp(PAL.wood), W2 = ramp(PAL.chestnut), CR = ramp(PAL.cream), BR = ramp('#e0a93f'), SL = ramp(PAL.steel), RD = ramp(PAL.red), GN = ramp('#6f9a52'), BL = ramp(PAL.blue), IR = ramp(PAL.iron), VI = ramp(PAL.violet), IN = PAL.ink;
const fin = (p) => p.outline(null, 0.66);
const ic = (fn) => { const p = new Px(24, 24); fn(p); return fin(p); };
export function fit(src, W = 24, H = 24) { const b = src.bbox(), p = new Px(W, H); if (!b) return p; const k = Math.min(1, W / b[2], H / b[3]), w = Math.max(1, Math.round(b[2] * k)), h = Math.max(1, Math.round(b[3] * k)), ox = (W - w) >> 1, oy = (H - h) >> 1; if (k >= 1) return p.draw(src.crop(b[0], b[1], b[2], b[3]), ox, oy); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let best = 0; const X0 = b[0] + Math.floor(x / k), Y0 = b[1] + Math.floor(y / k); best = src.get(X0, Y0); if (!(best >>> 24)) best = src.get(X0 + 1, Y0 + 1); p.d[(oy + y) * W + ox + x] = best; } return p; }
const mini = (p, src, x, y, w, h) => p.draw(fit(src, w, h), x, y);
const coin = (p, x, y, r = 5) => { p.ell(x, y, r, r, BR[1]).ell(x, y, r - 0.8, r - 0.8, BR[3]).ell(x, y, r - 2, r - 2, BR[2]); if (r > 3) p.vl(x, y - 1, 3, BR[4]).set(x - 1, y - 1, BR[4]); };
const star = (p, x, y, r, c = '#ecc452') => { const q = ramp(c), pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i & 1 ? r * 0.45 : r; pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } p.poly(pts, q[2]); p.line(x, y - r + 1, x - r * 0.4, y - 1, q[4]); };
const heart = (p, x, y, c = '#d9534f', s = 1) => { const r = ramp(c); p.ball(x - 3 * s, y - 1 * s, 3.4 * s, 3.2 * s, r).ball(x + 3 * s, y - 1 * s, 3.4 * s, 3.2 * s, r).poly([[x - 6 * s, y], [x + 6.6 * s, y], [x, y + 7 * s]], r[2]); };
const book = (p, x, y, w, h, c) => { const r = ramp(c); p.rect(x, y, w, h, r[2]).vl(x, y, h, r[1]).vl(x + 1, y, h, r[3]).rect(x + w - 2, y + 1, 2, h - 2, '#fbf3e0').hl(x, y + h - 1, w, r[0]); };
const cup = (p, c, sym) => { const g = ramp(c); p.rect(6, 3, 12, 8, g[2]).ell(11.6, 11, 6, 5, g[2]).vl(7, 3, 9, g[4]).vl(17, 3, 8, g[1]).hl(5, 2, 14, g[3]).box(2, 4, 5, 6, g[1]).box(17, 4, 5, 6, g[1]).rect(10, 15, 4, 4, g[1]).rect(7, 19, 10, 3, W2[2]).hl(7, 19, 10, W2[4]); sym(p); };
const medal = (p, c, rib, sym) => { const g = ramp(c), r = ramp(rib); p.poly([[6, 1], [11, 1], [13, 11], [9, 12]], r[2]).poly([[13, 1], [18, 1], [15, 12], [11, 11]], r[1]).ell(12, 15, 7.4, 7.4, g[1]).ell(12, 15, 6.6, 6.6, g[3]).ell(12, 15, 5.2, 5.2, g[2]); sym && sym(p); };
const plate = (p, c) => { const g = ramp(c); p.rect(3, 3, 18, 18, g[2]).box(3, 3, 18, 18, g[1]).hl(4, 4, 16, g[3]).pts(0, [3, 3, 20, 3, 3, 20, 20, 20]); };
const person = (p, x, y, c, s = 1) => { p.ball(x, y, 3 * s, 3 * s, PAL.skin1).ell(x, y - 1.6 * s, 3 * s, 1.8 * s, W2[2]); const r = ramp(c); p.ell(x, y + 7 * s, 4.6 * s, 4 * s, r[2]).rect(x - 4 * s, y + 7 * s, 9 * s, 3 * s, r[2]).vl(x - 4 * s, y + 7 * s, 3 * s, r[3]); };
const arrowUp = (p, x, y, c) => { const r = ramp(c); p.poly([[x, y], [x + 7, y + 7], [x - 7, y + 7]], r[2]).rect(x - 3, y + 7, 6, 6, r[2]).line(x, y, x - 6, y + 6, r[4]).vl(x - 3, y + 7, 6, r[3]); };

const U = {
  // HUD ve gezinme
  gold: (p) => { coin(p, 9, 15, 6); coin(p, 15, 9, 7); }, rep: (p) => star(p, 12, 12.5, 10), clock: (p) => { p.ell(12, 12, 10, 10, W2[2]).ell(12, 12, 8, 8, '#fbf3e0').line(12, 12, 12, 6, IN).line(12, 12, 16, 14, RD[2]).pts(W2[2], [12, 4, 20, 12, 12, 20, 4, 12]).rect(11, 11, 2, 2, IN); },
  pause: (p) => p.rect(6, 4, 4, 16, CR[2]).rect(14, 4, 4, 16, CR[2]).vl(6, 4, 16, CR[4]).vl(14, 4, 16, CR[4]).vl(9, 4, 16, CR[1]).vl(17, 4, 16, CR[1]), play: (p) => p.poly([[6, 3], [20, 12], [6, 21]], GN[2]).line(6, 3, 6, 20, GN[4]), close: (p) => p.poly([[4, 6], [6, 4], [20, 18], [18, 20]], RD[2]).poly([[18, 4], [20, 6], [6, 20], [4, 18]], RD[2]).line(5, 5, 11, 11, RD[4]),
  back: (p) => p.poly([[3, 12], [11, 4], [11, 9], [21, 9], [21, 15], [11, 15], [11, 20]], W1[2]).line(4, 12, 11, 5, W1[4]).hl(11, 9, 10, W1[4]), action: (p) => { p.rect(9, 3, 4, 10, PAL.skin1).vl(9, 3, 10, '#ffe2c4').rect(6, 11, 13, 7, PAL.skin1).rect(13, 8, 3, 5, PAL.skin1).rect(16, 9, 3, 5, '#e0ad86').rect(4, 10, 4, 5, PAL.skin1).rect(8, 18, 10, 3, BL[2]).hl(8, 18, 10, BL[3]); },
  bag: (p) => { const r = ramp('#a9743f'); p.ball(12, 14, 9, 8, r).rect(4, 11, 17, 4, r[1]).hl(4, 11, 17, r[3]).box(8, 2, 9, 6, r[1]).rect(10, 13, 4, 4, BR[2]).set(11, 14, IN); }, tray: (p) => { p.ell(12, 18, 10, 3, W1[1]).ell(12, 17, 10, 3, W1[3]); p.ball(12, 13, 7, 6, SL).rect(4, 14, 17, 2, 0).hl(5, 14, 15, SL[1]).rect(11, 5, 3, 2, BR[2]); }, box_hands: (p) => { p.rect(4, 6, 16, 12, W1[2]).hl(4, 6, 16, W1[4]).rect(10, 6, 4, 12, W1[3]).box(4, 6, 16, 12, W1[1]).rect(2, 13, 4, 6, PAL.skin1).rect(18, 13, 4, 6, PAL.skin1); },
  orders: (p) => { p.rect(5, 2, 14, 19, '#fbf3e0').vl(18, 2, 19, '#d9c79f').hl(5, 2, 14, W1[2]).hl(8, 6, 8, IN).hl(8, 9, 6, '#8d7f76').hl(8, 12, 8, '#8d7f76').hl(8, 15, 5, '#8d7f76').pts('#fbf3e0', [6, 21, 8, 21, 10, 21, 12, 21, 14, 21, 16, 21]); p.rect(14, 14, 4, 4, RD[2]); },
  customers: (p) => { person(p, 7, 8, '#5b83ab', 0.85); person(p, 17, 8, '#c4754a', 0.85); person(p, 12, 10, '#69815a'); }, chair: (p) => mini(p, furnSprite('chair', 1), 2, 1, 20, 22), table: (p) => mini(p, furnSprite('table_small'), 1, 1, 22, 22),
  open: (p) => { plate(p, '#69915a'); p.line(7, 12, 10, 16, '#fbf3e0').line(7, 11, 10, 15, '#fbf3e0').line(10, 16, 17, 8, '#fbf3e0').line(10, 15, 17, 7, '#fbf3e0'); }, closed: (p) => { plate(p, '#a8553f'); p.rect(8, 11, 8, 6, '#fbf3e0').box(9, 7, 6, 5, '#fbf3e0').rect(11, 13, 2, 2, '#a8553f'); },
  lock: (p) => { p.box(7, 3, 10, 10, SL[2]).box(8, 4, 8, 9, SL[1]).rect(5, 10, 14, 11, BR[2]).hl(5, 10, 14, BR[4]).vl(18, 10, 11, BR[1]).rect(11, 13, 2, 4, IN); }, check: (p) => p.poly([[3, 12], [6, 9], [10, 13], [18, 4], [21, 7], [10, 19]], GN[2]).line(4, 12, 10, 18, GN[4]).line(10, 14, 18, 5, GN[4]), warn: (p) => { p.poly([[12, 2], [22, 21], [2, 21]], BR[2]).line(12, 2, 3, 20, BR[4]).rect(11, 8, 2, 7, IN).rect(11, 17, 2, 2, IN); }, info: (p) => { p.ell(12, 12, 10, 10, BL[2]).ell(11, 11, 8, 8, BL[3]).rect(11, 10, 3, 8, '#fff').rect(11, 6, 3, 3, '#fff'); },
  plus: (p) => p.rect(9, 4, 6, 16, GN[2]).rect(4, 9, 16, 6, GN[2]).vl(9, 4, 16, GN[3]).hl(4, 9, 16, GN[4]), minus: (p) => p.rect(4, 9, 16, 6, RD[2]).hl(4, 9, 16, RD[4]).hl(4, 14, 16, RD[1]), trash: (p) => { p.rect(5, 7, 14, 14, SL[2]).vl(5, 7, 14, SL[4]).rect(3, 4, 18, 3, SL[3]).rect(9, 2, 6, 2, SL[2]); for (const x of [8, 11, 14]) p.vl(x, 10, 8, SL[0]); }, edit: (p) => { p.poly([[15, 3], [21, 9], [9, 21], [3, 21], [3, 15]], BR[2]).line(15, 4, 4, 15, BR[4]).poly([[17, 1], [23, 7], [20, 10], [14, 4]], RD[2]).poly([[3, 16], [8, 21], [3, 21]], CR[2]).set(3, 20, IN).set(4, 20, IN); },
  exportf: (p) => { p.rect(4, 12, 16, 9, W1[2]).box(4, 12, 16, 9, W1[1]).rect(7, 11, 10, 3, 0); arrowUp(p, 12, 1, '#6f9a52'); }, importf: (p) => { p.rect(4, 12, 16, 9, W1[2]).box(4, 12, 16, 9, W1[1]); p.rect(9, 2, 6, 8, BL[2]).poly([[5, 9], [19, 9], [12, 17]], BL[2]).vl(9, 2, 8, BL[4]); }, restore: (p) => { p.ell(12, 12, 9, 9, BL[2]).ell(12, 12, 6, 6, 0).rect(12, 2, 10, 7, 0).poly([[12, 1], [12, 11], [6, 6]], BL[3]); p.rect(11, 10, 2, 4, IN).rect(12, 13, 4, 2, IN); },
  up: (p) => p.poly([[12, 5], [21, 17], [3, 17]], W1[2]).line(12, 5, 4, 16, W1[4]), down: (p) => p.poly([[3, 7], [21, 7], [12, 19]], W1[2]).hl(4, 7, 17, W1[4]), left: (p) => p.poly([[5, 12], [17, 3], [17, 21]], W1[2]).line(6, 12, 17, 4, W1[4]), right: (p) => p.poly([[19, 12], [7, 3], [7, 21]], W1[2]).vl(7, 4, 16, W1[4]), rotate: (p) => { p.ell(12, 12, 9, 9, VI[2]).ell(12, 12, 6, 6, 0).rect(2, 2, 10, 8, 0).poly([[12, 1], [12, 11], [19, 6]], VI[3]); }, undo: (p) => { p.poly([[2, 9], [10, 2], [10, 16]], BL[2]).rect(10, 6, 7, 5, BL[2]).rect(16, 7, 5, 12, BL[2]).rect(11, 16, 9, 4, BL[2]).hl(10, 6, 9, BL[4]); }, tag: (p) => { p.poly([[3, 3], [12, 3], [21, 12], [12, 21], [3, 12]], BR[2]).line(3, 3, 12, 3, BR[4]).ell(7, 7, 1.8, 1.8, IN); },
  zoom: (p) => { p.ell(10, 10, 8, 8, SL[1]).ell(10, 10, 6, 6, '#bcdde2').line(7, 9, 10, 6, '#fff').line(15, 15, 21, 21, W2[2]).line(16, 15, 22, 21, W2[2]).line(15, 16, 21, 22, W2[1]); }, expand: (p) => { for (const [x, y, a, b] of [[3, 3, 1, 1], [20, 3, -1, 1], [3, 20, 1, -1], [20, 20, -1, -1]]) { for (let i = 0; i < 7; i++) p.set(x + a * i, y, CR[2]).set(x + a * i, y + b, CR[1]).set(x, y + b * i, CR[2]).set(x + a, y + b * i, CR[1]); } },
  // Sekmeler
  quests: (p) => { p.rect(4, 4, 16, 16, CR[2]).ell(12, 4, 9, 2.4, CR[3]).ell(12, 20, 9, 2.4, CR[1]).hl(4, 4, 16, CR[1]).rect(10, 7, 4, 7, RD[2]).rect(10, 16, 4, 3, RD[2]); }, goals: (p) => { p.ell(12, 12, 10, 10, '#fbf3e0').ell(12, 12, 8, 8, RD[2]).ell(12, 12, 5.6, 5.6, '#fbf3e0').ell(12, 12, 3.2, 3.2, RD[2]).line(12, 12, 21, 3, W2[2]).line(20, 1, 22, 4, GN[2]).line(19, 2, 22, 5, GN[2]); }, recipes: (p) => { book(p, 4, 3, 16, 18, '#a8453a'); p.ell(12, 11, 5, 4, '#fbf3e0').ell(12, 11, 3, 2.2, '#e0a94f'); }, book: (p) => { book(p, 4, 3, 16, 18, '#8a5a3a'); p.rect(9, 7, 6, 8, '#f3d27a').rect(10, 8, 4, 6, '#ffe9a8').hl(9, 6, 6, '#4a3026').hl(9, 15, 6, '#4a3026').rect(11, 4, 2, 2, '#4a3026').rect(11, 10, 2, 3, '#e08a3c'); }, collection: (p) => { book(p, 4, 3, 16, 18, '#4f8f88'); star(p, 12, 11, 5); }, staff: (p) => { person(p, 12, 9, '#fbf3e0', 1.25); p.rect(8, 1, 8, 5, '#fff').hl(8, 5, 8, '#cfd6dc').vl(12, 16, 6, RD[2]); }, upgrades: (p) => { arrowUp(p, 12, 2, '#e0a93f'); p.rect(5, 17, 14, 4, W1[2]).hl(5, 17, 14, W1[4]); }, furniture: (p) => mini(p, furnSprite('lamp'), 1, 1, 9, 22) && mini(p, furnSprite('chair', 3), 9, 2, 14, 21), map: (p) => { for (let i = 0; i < 3; i++) p.poly([[2 + i * 7, 5 + (i & 1) * 2], [9 + i * 7, 7 - (i & 1) * 2], [9 + i * 7, 20 - (i & 1) * 2], [2 + i * 7, 18 + (i & 1) * 2]], i & 1 ? '#d9c48f' : '#efdcab'); p.line(4, 15, 10, 11, '#c98a55').line(10, 11, 17, 14, '#c98a55').pts(RD[2], [17, 9, 18, 8, 19, 9, 18, 10, 17, 8, 19, 8]).ball(6, 9, 2, 2, '#7fa858'); }, road: (p) => { p.poly([[9, 3], [15, 3], [22, 21], [2, 21]], '#a3866a').pts('#fbf3e0', [12, 5, 12, 6, 12, 10, 12, 11, 12, 12, 12, 16, 12, 17, 12, 18, 11, 17]); p.ball(4, 8, 3, 3, '#7fa858').ball(20, 8, 3, 3, '#7fa858'); }, settings: (p) => { for (let a = 0; a < 8; a++) { const t = a * 0.785; p.rect(12 + Math.cos(t) * 8 - 2, 12 + Math.sin(t) * 8 - 2, 4, 4, SL[1]); } p.ell(12, 12, 8, 8, SL[2]).ell(11, 11, 6, 6, SL[3]).ell(12, 12, 3, 3, IN); }, shop: (p) => { for (let i = 0; i < 4; i++) p.rect(2 + i * 5, 3, 5, 7, i & 1 ? '#fbf3e0' : RD[2]).hl(3 + i * 5, 10, 3, i & 1 ? '#fbf3e0' : RD[2]); p.rect(4, 12, 16, 9, W1[2]).hl(4, 12, 16, W1[4]).rect(6, 14, 5, 7, W2[1]).rect(13, 14, 5, 4, '#9fc4d6'); }, cart: (p) => { p.line(1, 4, 5, 4, SL[1]).line(5, 4, 8, 15, SL[1]).poly([[6, 7], [22, 7], [19, 15], [8, 15]], BR[2]).hl(6, 7, 16, BR[4]).hl(8, 17, 12, SL[1]).ell(10, 20, 2, 2, IN).ell(18, 20, 2, 2, IN); }, pantry: (p) => mini(p, INDOOR_ART.pantry({}), 2, 0, 20, 24), menu: (p) => { book(p, 5, 2, 14, 19, '#69815a'); p.hl(9, 6, 6, '#fbf3e0').hl(9, 9, 7, '#fbf3e0').hl(9, 12, 5, '#fbf3e0').hl(9, 15, 6, '#ecc452'); }, sleep: (p) => { p.ell(11, 13, 9, 9, '#ecc452').ell(15, 10, 8, 8, 0).stamp(15, 3, ['aaaa', '..a.', '.a..', 'aaaa'], { a: BL[3] }); }, save: (p) => { p.rect(3, 3, 18, 18, BL[2]).box(3, 3, 18, 18, BL[1]).rect(7, 3, 10, 6, '#e6eef0').rect(13, 4, 2, 4, BL[1]).rect(6, 12, 12, 9, '#fbf3e0').hl(8, 15, 8, '#8d7f76').hl(8, 18, 6, '#8d7f76'); }, home: (p) => { roof(p, 1, 3, 22, 9, '#a8563f', 7); p.rect(4, 12, 16, 9, CR[2]).rect(10, 14, 5, 7, W2[2]).rect(6, 14, 3, 3, '#9fc4d6').rect(16, 14, 3, 3, '#9fc4d6'); }, exit: (p) => { p.rect(3, 2, 11, 20, W2[2]).rect(5, 4, 7, 16, '#3b2f3a').poly([[12, 9], [16, 9], [16, 5], [23, 12], [16, 19], [16, 15], [12, 15]], GN[2]).line(16, 6, 22, 12, GN[4]); }, language: (p) => { p.ell(12, 12, 10, 10, BL[2]).ell(12, 12, 9, 9, BL[3]).ell(9, 9, 4, 4, GN[2]).ell(16, 14, 3.6, 4.4, GN[2]).rect(5, 15, 4, 3, GN[2]); }, sound: (p) => { p.rect(3, 9, 5, 7, SL[2]).poly([[8, 9], [14, 3], [14, 21], [8, 16]], SL[3]); p.line(17, 9, 17, 15, BR[2]).line(20, 6, 20, 18, BR[2]).set(16, 8, BR[2]).set(16, 16, BR[2]).set(19, 5, BR[2]).set(19, 19, BR[2]); }, music: (p) => { p.ell(7, 18, 4, 3, VI[2]).ell(17, 16, 4, 3, VI[2]).rect(9, 5, 3, 13, VI[2]).rect(19, 3, 2, 13, VI[2]).poly([[9, 5], [21, 2], [21, 7], [9, 10]], VI[2]).line(9, 5, 20, 2, VI[4]); }, leafy: (p) => mini(p, propSprite('bush', { season: 'spring' }), 1, 1, 22, 22), ambience: (p) => { mini(p, furnSprite('vase'), 1, 2, 13, 21); heart(p, 16, 9, '#d9634a', 0.9); },
  tip: (p) => { p.poly([[7, 9], [17, 9], [19, 21], [5, 21]], '#cfe0e4').hl(6, 8, 12, '#a9c0ca').vl(7, 10, 10, '#fff'); coin(p, 9, 18, 3); coin(p, 14, 17, 3); coin(p, 12, 5, 4); }, broom: (p) => { p.line(18, 2, 11, 12, W1[2]).line(19, 2, 12, 12, W1[1]).poly([[8, 11], [14, 15], [10, 22], [2, 18]], BR[2]).line(7, 13, 4, 18, BR[1]).line(10, 14, 7, 20, BR[1]).line(9, 11, 14, 14, RD[2]); }, pay: (p) => { p.rect(2, 8, 20, 11, GN[2]).box(2, 8, 20, 11, GN[1]).ell(12, 13.4, 4, 3.6, GN[4]); coin(p, 18, 6, 4); }, hearts: (p) => heart(p, 12, 11, '#d9534f', 1.4), special: (p) => { star(p, 12, 13, 10, '#e2722f'); star(p, 12, 13.5, 5, '#fbe49a'); }, basket: (p) => mini(p, furnSprite('woven_basket'), 2, 1, 20, 22),
  // Araçlar ve eylemler
  hoe: (p) => p.line(5, 21, 17, 6, W1[2]).line(6, 21, 18, 6, W1[1]).poly([[14, 2], [22, 7], [19, 10], [12, 5]], SL[3]).line(13, 5, 19, 9, SL[1]), seedbag: (p) => p.draw(itemIcon('carrot_seed'), 0, 0), water: (p) => { const r = ramp('#5f93a8'); p.rect(7, 9, 11, 11, r[2]).vl(7, 9, 11, r[4]).vl(17, 9, 11, r[1]).hl(6, 8, 13, r[3]).line(7, 14, 1, 7, r[2]).line(7, 15, 1, 8, r[1]).rect(0, 5, 3, 3, r[3]).box(9, 3, 11, 9, r[1]).pts('#9fd0dc', [0, 11, 2, 12, 1, 14]); }, sickle: (p) => { p.ell(13, 10, 9, 9, SL[3]).ell(11, 12, 8, 8, 0).rect(4, 14, 4, 8, 0).line(6, 15, 3, 22, W2[2]).line(7, 15, 4, 22, W2[3]); }, axe: (p) => p.line(6, 22, 15, 5, W1[2]).line(7, 22, 16, 5, W1[1]).poly([[11, 2], [20, 5], [21, 13], [14, 9]], SL[3]).line(20, 5, 21, 12, SL[4]).rect(12, 3, 4, 5, SL[1]), rod: (p) => { p.line(3, 21, 18, 3, W1[2]).line(4, 21, 19, 3, W1[1]).vl(20, 4, 12, '#e8e4d8').ball(20, 17, 2, 2.4, RD).ball(8, 17, 2.4, 2.4, SL); }, pick: (p) => { p.draw(itemIcon('berry').crop(2, 3, 20, 20), 0, 4); p.rect(14, 1, 3, 8, PAL.skin1).rect(18, 2, 3, 7, PAL.skin1).hl(13, 1, 9, BL[2]).hl(13, 0, 9, BL[3]); }, talk: (p) => { p.ball(12, 10, 10, 7.6, ramp('#fbf3e0')).poly([[6, 15], [12, 16], [5, 22]], '#fbf3e0'); p.pts(IN, [7, 10, 8, 10, 11, 10, 12, 10, 15, 10, 16, 10, 7, 11, 8, 11, 11, 11, 12, 11, 15, 11, 16, 11]); }, door: (p) => { p.rect(5, 2, 14, 20, W2[1]).rect(7, 4, 10, 18, ramp('#4f8f88')[2]).vl(7, 4, 18, ramp('#4f8f88')[3]).rect(9, 6, 6, 6, '#9fc4d6').rect(14, 13, 2, 2, BR[3]); }, cook: (p) => { p.rect(4, 9, 15, 10, IR[2]).vl(5, 9, 10, IR[4]).hl(4, 8, 15, IR[3]).rect(1, 11, 3, 3, IR[2]).rect(19, 11, 3, 3, IR[1]).ell(11, 8, 7, 2, '#e0a04a'); steam(p, 12, 6); }, fuel: (p) => { mini(p, itemIcon('wood'), 1, 8, 20, 15); flame(p, 12, 12, 10, 11, 0); }, mail: (p) => mini(p, propSprite('mailbox', { mail: 1 }), 2, 0, 20, 24), crate: (p) => mini(p, propSprite('delivery_crate', { full: 1 }), 0, 1, 24, 22), seat: (p) => { mini(p, furnSprite('chair', 1), 0, 2, 13, 21); p.poly([[13, 8], [17, 8], [17, 4], [23, 11], [17, 18], [17, 14], [13, 14]], GN[2]); }, bell: (p) => { p.ball(12, 14, 9, 8, BR).rect(2, 16, 21, 3, BR[1]).hl(2, 16, 21, BR[4]).rect(1, 19, 23, 3, W2[2]).ball(12, 5, 2, 2, BR); }, hammer: (p) => p.line(5, 21, 14, 9, W1[2]).line(6, 21, 15, 9, W1[1]).poly([[8, 3], [13, 1], [21, 9], [18, 13]], SL[2]).line(9, 3, 20, 10, SL[4]), chapter: (p) => { book(p, 3, 3, 18, 18, '#806477'); p.rect(10, 3, 4, 10, RD[2]).pts(0, []).poly([[10, 13], [14, 13], [12, 10]], '#806477'); }, sparkle: (p) => { star(p, 9, 13, 7, '#fbe49a'); star(p, 18, 6, 4, '#fbe49a'); }, patience: (p) => { p.rect(5, 2, 14, 3, W2[2]).rect(5, 19, 14, 3, W2[2]).poly([[7, 5], [17, 5], [12, 12]], '#cfe0e4').poly([[12, 11], [17, 19], [7, 19]], '#cfe0e4').poly([[9, 7], [15, 7], [12, 11]], BR[2]).poly([[12, 15], [15, 19], [9, 19]], BR[2]); },
  // Hava
  w_sunny: (p) => { p.ell(12, 12, 6, 6, BR[2]).ell(11, 11, 4.6, 4.6, BR[4]); for (let a = 0; a < 8; a++) { const t = a * 0.785; p.line(12 + Math.cos(t) * 8, 12 + Math.sin(t) * 8, 12 + Math.cos(t) * 10.4, 12 + Math.sin(t) * 10.4, BR[2]); } }, w_cloudy: (p) => { p.ell(16, 8, 5, 5, BR[3]); cloud(p, 11, 13, '#dfe6e8'); }, w_rain: (p) => { cloud(p, 12, 8, '#a9b8c4'); for (const [x, y] of [[6, 16], [11, 18], [16, 16], [9, 21], [19, 20]]) p.line(x, y, x - 1, y + 2, BL[2]); }, w_fog: (p) => { cloud(p, 12, 7, '#cfd8dc'); for (const [x, y, w] of [[2, 14, 17], [5, 17, 17], [3, 20, 14]]) p.hl(x, y, w, '#b9c6cc').hl(x, y + 1, w, '#96a7b0'); }, w_snow: (p) => { cloud(p, 12, 8, '#cfdbe2'); for (const [x, y] of [[6, 17], [12, 19], [18, 17]]) p.pts('#fff', [x, y - 1, x, y + 1, x - 1, y, x + 1, y, x, y]); },
  // Mevsimler
  s_spring: (p) => { for (let a = 0; a < 5; a++) { const t = a * 1.257 - 1.57; p.ball(12 + Math.cos(t) * 5.4, 12 + Math.sin(t) * 5.4, 4, 4, '#ecaeb8'); } p.ell(12, 12, 2.6, 2.6, BR[3]); }, s_summer: (p) => { for (let a = 0; a < 12; a++) { const t = a * 0.5236; p.ball(12 + Math.cos(t) * 7.4, 12 + Math.sin(t) * 7.4, 2.4, 2.4, '#ecc452'); } p.ell(12, 12, 5, 5, W2[2]).ell(11, 11, 3, 3, W1[1]); }, s_autumn: (p) => { const r = ramp('#d0693a'); p.poly([[12, 1], [15, 7], [21, 5], [19, 11], [22, 14], [14, 17], [10, 17], [2, 14], [5, 11], [3, 5], [9, 7]], r[2]).vl(12, 6, 16, r[0]).line(12, 13, 6, 9, r[1]).line(12, 13, 18, 9, r[1]); }, s_winter: (p) => { for (let a = 0; a < 6; a++) { const t = a * 1.047 + 0.52; const x = 12 + Math.cos(t) * 10, y = 12 + Math.sin(t) * 10; p.line(12, 12, x, y, '#cfe3ee').line(12 + Math.cos(t) * 6, 12 + Math.sin(t) * 6, 12 + Math.cos(t + 0.4) * 9, 12 + Math.sin(t + 0.4) * 9, '#cfe3ee').line(12 + Math.cos(t) * 6, 12 + Math.sin(t) * 6, 12 + Math.cos(t - 0.4) * 9, 12 + Math.sin(t - 0.4) * 9, '#cfe3ee'); } p.rect(11, 11, 3, 3, '#fff'); },
  // Yükseltmeler
  upg_expansion: (p) => { roof(p, 1, 4, 14, 8, '#a8563f', 4); p.rect(3, 12, 10, 9, CR[2]).rect(6, 15, 4, 6, W2[2]); p.rect(14, 12, 8, 9, CR[1]); for (let i = 14; i < 22; i += 3) p.line(i, 20, i + 2, 13, BR[2]); arrowUp(p, 18, 1, '#6f9a52'); }, upg_bar: (p) => { p.rect(1, 12, 22, 9, W2[2]).rect(0, 9, 24, 4, W1[3]).hl(0, 9, 24, W1[4]); for (let i = 3; i < 22; i += 6) p.box(i, 14, 4, 6, W2[1]); p.ball(6, 7, 3, 2.4, '#e0a04a').ball(13, 7, 3, 2.4, '#9fbf6a').ball(19, 7, 2.6, 2.4, PAL.tomato); }, upg_garden: (p) => { const s = ramp('#8d6242'); p.rect(1, 11, 22, 11, s[2]); for (const y of [13, 17, 21]) p.hl(1, y, 22, s[0]).hl(1, y - 1, 22, s[3]); for (const [x, y] of [[4, 10], [11, 9], [18, 10], [7, 15], [15, 15]]) p.vl(x, y - 3, 5, GN[1]).ball(x - 2, y - 3, 2, 1.4, GN).ball(x + 2, y - 4, 2, 1.4, GN); }, upg_tray: (p) => { p.ell(12, 19, 11, 3, W1[1]).ell(12, 18, 11, 3, W1[3]); for (const [x, c] of [[4, '#c9452f'], [11, '#e0a04a'], [17, '#7fa858']]) p.ell(x + 1, 16, 3.4, 1.6, '#fbf3e0').ball(x + 1, 14, 2.6, 2, c); arrowUp(p, 12, 0, '#6f9a52'); }, upg_rod: (p) => { U.rod(p); star(p, 6, 7, 5); },
};
const cloud = (p, x, y, c) => { const r = ramp(c); p.ball(x - 4, y + 1, 5, 4, r).ball(x + 5, y + 1, 5, 4, r).ball(x, y - 2, 6, 5, r).rect(x - 7, y + 2, 15, 3, r[2]).hl(x - 7, y + 4, 15, r[1]); };

// Rozet/etkinlik/görev ikonları: ortak çerçeve + kendine özgü sembol
const sym = { dish: (id) => (p) => mini(p, dishIcon(id), 4, 4, 16, 16), item: (id) => (p) => mini(p, itemIcon(id), 4, 4, 16, 16), furn: (id, r) => (p) => mini(p, furnSprite(id, r), 4, 4, 16, 16), prop: (id, o) => (p) => mini(p, propSprite(id, o || {}), 4, 4, 16, 16), ui: (id) => (p) => mini(p, icon(id), 4, 4, 16, 16) };
export const DYN = { event: {}, cup: {}, quest: {}, badge: {}, ach: {} };
const cache = new Map();
export function defineDyn(kind, id, spec) { DYN[kind][id] = spec; }
export function icon(name) {
  let p = cache.get(name); if (p) return p;
  if (U[name]) p = ic(U[name]); else {
    const m = /^(event|cup|quest|badge|ach)_(.+)$/.exec(name), sp = m && DYN[m[1]][m[2]];
    if (!sp) throw new Error('ikon yok: ' + name);
    const [c, k, arg, arg2] = sp; p = new Px(24, 24);
    if (m[1] === 'event') { plate(p, c); } else if (m[1] === 'quest') { p.rect(3, 2, 18, 20, CR[2]).box(3, 2, 18, 20, CR[1]).hl(3, 2, 18, c).hl(3, 3, 18, dk(c, 0.2)).hl(3, 21, 18, c); } else if (m[1] === 'cup') cup(p, c, () => {}); else if (m[1] === 'badge') { const g = ramp(c); p.poly([[3, 2], [21, 2], [21, 13], [12, 22], [3, 13]], g[2]).line(3, 2, 20, 2, g[4]).vl(3, 2, 11, g[3]).poly([[5, 4], [19, 4], [19, 12], [12, 19], [5, 12]], g[1]); } else medal(p, c, arg2 || '#5b83ab');
    const s = sym[k](arg), q = new Px(24, 24); s(q); const b = m[1] === 'ach' ? fit(q, 11, 11) : m[1] === 'cup' ? fit(q, 10, 10) : m[1] === 'badge' ? fit(q, 13, 13) : fit(q, 15, 15);
    p.draw(b, m[1] === 'ach' ? 7 : m[1] === 'cup' ? 7 : m[1] === 'badge' ? 6 : 5, m[1] === 'ach' ? 10 : m[1] === 'cup' ? 4 : m[1] === 'badge' ? 4 : m[1] === 'quest' ? 5 : 5); fin(p);
  }
  cache.set(name, p); return p;
}
export const UI_NAMES = Object.keys(U);
const D = (kind, rows) => rows.trim().split('\n').forEach((l) => { const [id, ...r] = l.trim().split(' '); DYN[kind][id] = r; });
D('event', `potato_cart #a9743f item potato
rainy_wayfarers #5b83ab ui w_rain
early_mail #c6503f ui mail
caravan_day #c98a3f prop cart
garden_walk #7fa858 ui upg_garden
wood_gift #77503a item wood
artisan_lunch #d59a55 dish mushroom_toast
sweet_tooth #dc8f95 dish berry_tart
tea_break #63a877 dish mint_tea
forest_basket #4d7547 item mushroom
travelers_note #e0a93f ui special
lantern_evening #3a4a6c furn lantern
fishing_story #4f8f97 item perch
coastal_market #5b83ab item sardine
craft_fair #b0604a ui hammer
cozy_table #7c6a9c furn table_small`);
D('cup', `spring_table #ecaeb8 ui s_spring
flower_road #b69bd0 prop bush_flower
cool_breeze #6fb0c0 dish strawberry_cooler
traveler_fair #e0a93f ui road
harvest_table #d98a3a item pumpkin
long_table #b8553a furn table_long
warm_hearth #a8604a furn hearth
lantern_night #5b6fa8 furn golden_lantern`);
D('quest', `serve4 #5b83ab ui customers
serve8 #69815a ui seat
serve12 #a8453a ui tray
soup6 #c4754a dish vegetable_soup
veggie6 #7fa858 item carrot
hearty6 #77503a dish beef_stew
variety4 #d9a441 ui menu
early_orders #7c6a9c ui special
home_cook #c6503f ui cook
wood16 #8f6238 item wood
new_decor #dc8f95 furn vase
efficient #4f8f88 ui clock
locals #b0604a ui hearts
harvest6 #6f9a52 item tomato
oven3 #b86b4c furn oven
sweet4 #dc8f95 dish honey_pudding
drinks4 #5f8f98 dish lemon_sherbet
cozy35 #e0a93f ui ambience
forest_meal #4d7547 dish mushroom_pot
fish6 #5b83ab item sea_bass
coastal3 #4f8f97 dish bass_citrus
big_table #77503a furn table_long
full_day #c98a3f ui rep
warm_night #3a4a6c ui sleep`);
D('badge', `ch1 #69815a ui door
ch2 #b0604a ui home
ch3 #5b83ab furn table_long
ch4 #4f8f97 prop lighthouse
ch5 #c99a30 furn golden_lantern`);
D('ach', `C1 #b98a5a ui customers #69815a
C2 #a9b2bd ui customers #5b83ab
C3 #a9b2bd ui tray #c6503f
C4 #e0a93f ui tray #69815a
C5 #e0a93f ui rep #7c6a9c
C6 #f0c860 ui rep #c6503f
K1 #b98a5a dish vegetable_soup #69815a
K2 #a9b2bd dish chicken_stew #5b83ab
K3 #a9b2bd dish garden_pie #c6503f
K4 #e0a93f dish grilled_trout #69815a
K5 #e0a93f dish berry_tart #7c6a9c
K6 #f0c860 dish hearth_feast #c6503f
M1 #b98a5a furn plant #69815a
M2 #a9b2bd furn rug #5b83ab
M3 #a9b2bd furn chair #c6503f
M4 #e0a93f furn table_small #69815a
M5 #e0a93f furn table_long #7c6a9c
M6 #f0c860 ui home #c6503f
F1 #b98a5a ui water #69815a
F2 #a9b2bd item carrot #5b83ab
F3 #a9b2bd ui sickle #c6503f
F4 #e0a93f item pumpkin #69815a
F5 #e0a93f item perch #7c6a9c
F6 #f0c860 item mackerel #c6503f
S1 #b98a5a ui talk #69815a
S2 #a9b2bd ui hearts #5b83ab
S3 #a9b2bd ui staff #c6503f
S4 #e0a93f ui hearts #69815a
S5 #e0a93f ui collection #7c6a9c
S6 #f0c860 furn lantern #c6503f
E1 #b98a5a ui mail #69815a
E2 #a9b2bd ui crate #5b83ab
E3 #a9b2bd ui bell #c6503f
E4 #e0a93f ui orders #69815a
E5 #e0a93f ui quests #7c6a9c
E6 #f0c860 furn golden_lantern #c6503f`);
export { U as UI_ART, star, heart, coin, mini, lookFor };

// ---------------- 9-dilim çerçeveler ----------------
export const FRAMES = {
  wood(p) { const r = W2; p.rect(0, 0, 24, 24, r[2]).box(0, 0, 24, 24, r[0]).hl(1, 1, 22, r[4]).vl(1, 1, 22, r[3]).hl(1, 22, 22, r[1]).vl(22, 1, 22, r[1]); for (const y of [8, 15]) p.hl(2, y, 20, mix(r[2], r[1], 0.45)); p.box(4, 4, 16, 16, r[1]); p.pts(0, [0, 0, 23, 0, 0, 23, 23, 23]).pts(BR[3], [2, 2, 21, 2, 2, 21, 21, 21]); },
  paper(p) { const r = ramp('#f4e2ba'); p.rect(0, 0, 24, 24, r[2]).box(0, 0, 24, 24, '#8d6a48').box(1, 1, 22, 22, '#d9bd88').hl(2, 2, 20, '#fff6da').vl(2, 2, 20, '#fbeecb').pts(0, [0, 0, 23, 0, 0, 23, 23, 23]).pts('#8d6a48', [1, 1, 22, 1, 1, 22, 22, 22]); },
  inset(p) { p.rect(0, 0, 24, 24, '#e6cf9f').box(0, 0, 24, 24, '#b08d5e').hl(1, 1, 22, '#cbb07c').vl(1, 1, 22, '#cbb07c').hl(1, 22, 22, '#f6e8c4').pts(0, [0, 0, 23, 0, 0, 23, 23, 23]); },
  btn(p) { btn(p, '#e5ab55'); }, btn_green(p) { btn(p, '#86a95c'); }, btn_red(p) { btn(p, '#cf6a52'); }, btn_dim(p) { btn(p, '#c9b48d'); }, btn_blue(p) { btn(p, '#7fa3bd'); },
  dark(p) { p.rect(0, 0, 24, 24, '#2f2a38').box(0, 0, 24, 24, '#1c1822').box(1, 1, 22, 22, '#5d4a48').hl(2, 2, 20, '#7a6054').pts(0, [0, 0, 23, 0, 0, 23, 23, 23]); },
  slot(p) { p.rect(0, 0, 24, 24, '#dcc193').box(0, 0, 24, 24, '#93724c').hl(1, 1, 22, '#b89766').vl(1, 1, 22, '#b89766').hl(1, 22, 22, '#f0dcb0').vl(22, 1, 22, '#f0dcb0').pts(0, [0, 0, 23, 0, 0, 23, 23, 23]); },
  tab(p) { const r = ramp('#c79a62'); p.rect(0, 0, 24, 24, r[2]).box(0, 0, 24, 24, r[0]).hl(1, 1, 22, r[4]).vl(1, 1, 22, r[3]).pts(0, [0, 0, 23, 0]); },
  bubble(p) { p.rect(0, 0, 24, 24, '#fbf3e0').box(0, 0, 24, 24, '#4a3a42').pts(0, [0, 0, 1, 0, 0, 1, 23, 0, 22, 0, 23, 1, 0, 23, 1, 23, 0, 22, 23, 23, 22, 23, 23, 22]).pts('#4a3a42', [1, 1, 22, 1, 1, 22, 22, 22]).hl(2, 22, 20, '#d9c79f'); },
};
function btn(p, c) { const r = ramp(c); p.rect(0, 0, 24, 24, r[2]).box(0, 0, 24, 24, mix(c, '#2b2338', 0.72)).hl(1, 1, 22, r[4]).vl(1, 1, 20, r[3]).rect(1, 20, 22, 3, r[1]).hl(1, 19, 22, mix(r[2], r[1], 0.5)).vl(22, 1, 20, mix(r[2], r[1], 0.5)).pts(0, [0, 0, 23, 0, 0, 23, 23, 23]).pts(mix(c, '#2b2338', 0.72), [1, 1, 22, 1, 1, 22, 22, 22]); }
export const FRAME_IDS = Object.keys(FRAMES);
export const frame = (id) => { const p = new Px(24, 24); FRAMES[id](p); return p; };

// ---------------- Logo ----------------
export function logo(lang = 'tr') {
  const p = new Px(260, 112), A = lang === 'en' ? 'ROADSIDE' : 'YOL ÜSTÜ', B = lang === 'en' ? 'RESTAURANT' : 'RESTORAN';
  for (const x of [58, 198]) p.rect(x, 0, 4, 26, IR[2]).vl(x, 0, 26, IR[3]);
  const r = W1; p.rect(14, 24, 232, 74, W2[1]); for (let j = 0; j < 70; j++) for (let i = 0; i < 228; i++) { const row = Math.floor(j / 14), jj = j % 14; p.set(16 + i, 26 + j, jj === 13 ? r[0] : jj === 0 ? r[3] : ((i * 7 + row * 31 + (jj >> 1) * 13) % 53) < 5 ? mix(r[2], r[1], 0.5) : r[2]); }
  p.box(14, 24, 232, 74, W2[0]).box(15, 25, 230, 72, W2[2]).hl(16, 26, 228, W1[4]); for (const [x, y] of [[20, 30], [238, 30], [20, 90], [238, 90]]) p.rect(x, y, 3, 3, BR[2]).set(x, y, BR[4]);
  text(p, A, 130, 36, '#fff3d2', W2[0], 3); for (let y = 30; y < 58; y++) for (let x = 20; x < 240; x++) { const c = p.get(x, y); if (c === lt('#fff3d2', 0)) p.set(x, y, y > 50 ? '#f3cf86' : y > 44 ? '#fae3ae' : '#fff3d2'); }
  text(p, B, 130, 70, '#f6c56a', W2[0], 2);
  p.hl(40, 63, 60, W2[0]).hl(160, 63, 60, W2[0]).hl(40, 62, 60, W1[4]).hl(160, 62, 60, W1[4]).ball(130, 63, 3, 3, BR);
  // Sağ altta küçük fener + sol altta buharlı kâse
  p.draw(furnSprite('golden_lantern'), 226, 74); const b = dishIcon('hearth_feast'); p.draw(dishIcon('tomato_soup'), 14, 82); steam(p, 26, 88); void b;
  p.outline('#2b2028'); return p;
}

// ---------------- Portreler 64×64 ----------------
const PORT_BG = { ada: '#d9a07a', cem: '#8fa9b8', miray: '#c9c07a', boran: '#8fa883', iris: '#b7a3cf', nuri: '#c79a6a', sela: '#9fa8cf', rami: '#7fb0b8', deniz: '#e0b98a', vera: '#a9b98f', mina_host: '#e0b98a', oren_server: '#93b3a3', lale_cashier: '#d8a9b4', teo_cook: '#c9a98a' };
export function portrait(id, look, mood = 0) {
  const K = look || lookFor(id, 0), hc = K.hat ? K.hat.c : null, p = new Px(64, 64), L = { ...K, shirt: K.top.c, style: { wavy: 'long', braids: 'side' }[K.hs] || K.hs, fem: !K.brow && !K.beard && !K.stache, hat: K.hat ? K.hat.t : null, hatColor: hc, hat2: K.hat && K.hat.c2 }, bg = ramp(PORT_BG[id] || '#c9b48d'), s0 = ramp(L.skin), s = [s0[0], mix(s0[2], s0[1], 0.62), s0[2], s0[3], s0[4]], h = [dk(L.hair, 0.55), dk(L.hair, 0.26), mix(L.hair, L.hair, 0), lt(L.hair, 0.1), lt(L.hair, 0.24)], sh = ramp(L.shirt || L.top || '#69815a');
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const d = Math.hypot(x - 26, y - 22) / 52 + ((x + y) & 1) * 0.03; p.set(x, y, d < 0.42 ? bg[4] : d < 0.75 ? bg[3] : d < 1.02 ? bg[2] : mix(bg[2], bg[1], 0.5)); }
  const f = new Px(64, 64), cx = 32, cy = 29;
  // Arka saç
  const style = L.style || 'short';
  if (style === 'long') f.ball(cx, 33, 18, 22, h).rect(15, 32, 34, 20, h[1]).vl(16, 32, 18, h[2]).vl(17, 32, 18, h[3]); if (style === 'bob') f.ball(cx, 32, 17.4, 17, h).rect(15, 32, 34, 12, h[1]).vl(16, 32, 11, h[2]); if (style === 'bun') f.ball(cx, 9, 8, 7, h); if (style === 'curly') for (const [x, y] of [[17, 24], [47, 24], [16, 33], [48, 33], [20, 41], [44, 41]]) f.ball(x, y, 6, 6, h); if (style === 'pony') f.ball(48, 34, 6, 13, h);
  if (K.hs === 'braids') for (const x of [13, 46]) for (let i = 0; i < 5; i++) f.ball(x + 2.5, 38 + i * 4, 3.4, 2.8, h).hl(x, 58, 6, K.tie);
  // Boyun + omuz
  f.rect(26, 42, 12, 10, s[1]).rect(27, 42, 9, 8, mix(s[2], s[1], 0.45)); f.ell(cx, 62, 25, 14, sh[2]).ell(24, 60, 14, 10, sh[2]); for (let y = 48; y < 64; y++) for (let x = 0; x < 64; x++) if (f.get(x, y) === sh[2]) { if (x > 46 - (y - 50) * 0.1) f.set(x, y, sh[1]); else if (x < 18 && y < 58) f.set(x, y, sh[3]); }
  f.poly([[25, 48], [39, 48], [32, 57]], s[2]).line(25, 48, 32, 57, sh[1]).line(39, 48, 32, 57, sh[1]).line(24, 48, 31, 57, sh[4]);
  if (K.vest) { const v = ramp(K.vest); f.poly([[8, 56], [18, 49], [27, 64], [6, 64]], v[2]).poly([[56, 56], [46, 49], [37, 64], [58, 64]], v[1]).line(18, 49, 26, 63, v[4]); }
  if (K.cape) { const v = ramp(K.cape); f.poly([[4, 60], [14, 49], [27, 49], [22, 64], [4, 64]], v[2]).poly([[60, 60], [50, 49], [37, 49], [42, 64], [60, 64]], v[1]).ell(32, 50, 3, 3, BR[3]); }
  if (K.top.p === 'stripe') for (let y = 51; y < 64; y += 4) for (let x = 8; x < 57; x++) if (f.get(x, y) >>> 24 && Math.abs(x - 32) > (57 - y)) f.set(x, y, K.top.c2).set(x, y + 1, K.top.c2);
  if (K.top.p === 'plaid') for (let y = 49; y < 64; y++) for (let x = 6; x < 58; x++) if (f.get(x, y) >>> 24 && Math.abs(x - 32) > (57 - y) && (y % 6 < 2 || x % 6 < 2)) f.set(x, y, mix(f.get(x, y), K.top.c2, 0.55));
  if (K.top.p === 'dots') for (let y = 51; y < 64; y += 4) for (let x = 8 + (y % 8 ? 0 : 3); x < 57; x += 6) if (f.get(x, y) >>> 24 && Math.abs(x - 32) > (57 - y)) f.set(x, y, K.top.c2);
  if (K.top.collar) { const c = ramp(K.top.collar); f.poly([[23, 47], [31, 57], [24, 58], [18, 50]], c[2]).poly([[41, 47], [33, 57], [40, 58], [46, 50]], c[1]).line(23, 47, 30, 56, c[4]); }
  if (K.satchel || K.pack) f.line(14, 52, 34, 63, '#7a5a3a').line(14, 53, 34, 64, '#5a4030').line(15, 52, 35, 63, '#a9835a');
  if (L.apron) { const a = ramp(L.apron); f.rect(21, 56, 22, 8, a[2]).hl(21, 56, 22, a[4]).line(21, 56, 17, 50, a[2]).line(22, 56, 18, 50, a[2]).line(42, 56, 46, 50, a[1]).line(43, 56, 47, 50, a[1]); }
  if (L.scarf) { const a = ramp(L.scarf); f.ell(cx, 49, 12, 4.4, a[2]).hl(22, 47, 14, a[3]).hl(23, 51, 18, a[1]).rect(36, 50, 6, 12, a[2]).vl(36, 50, 12, a[3]).vl(41, 50, 12, a[1]); for (let y = 53; y < 62; y += 3) f.hl(36, y, 6, a[4]); }
  // Yüz
  f.ball(cx, cy + 2, 14.6, 16, [s[1], s[1], s[2], s[2], s[3]], { dither: false }); f.ell(17.6, 32, 3, 4, s[2]).ell(46.6, 32, 3, 4, s[1]).pts(s[1], [17, 32, 18, 33]); f.ell(cx, 42, 9, 4, s[2]).hl(28, 46, 9, s[1]);
  const bl = mix(L.skin, '#d8604f', 0.38); f.ell(22, 36, 3.2, 2, bl).ell(42, 36, 3.2, 2, bl);
  // Gözler
  const eye = '#2c2430', ec = L.eye || '#5a4030'; for (const x of [24, 38]) { f.rect(x - 1, 29, 5, 6, '#fdf8ee').hl(x - 1, 28, 5, eye).rect(x + 1, 29, 3, 5, ec).rect(x + 1, 30, 2, 3, eye).set(x + 1, 29, '#fff').set(x + 2, 29, '#fff').hl(x, 35, 3, s[1]); }
  f.hl(22, 25 - (mood === 2 ? 1 : 0), 7, h[1]).hl(23, 24 - (mood === 2 ? 1 : 0), 5, h[1]).hl(37, 25 - (mood === 2 ? 1 : 0), 7, h[1]).hl(38, 24 - (mood === 2 ? 1 : 0), 5, h[1]);
  f.pts(s[1], [32, 35, 33, 36, 32, 37, 31, 37, 33, 34]).pts(s[3], [31, 34, 31, 35]);
  const m = mix(s[1], '#8c3f3a', 0.55); if (mood === 1) { f.hl(28, 41, 9, m).rect(29, 42, 7, 2, '#8c3f3a').hl(29, 42, 7, '#fdf8ee').hl(30, 44, 5, m); } else f.hl(29, 42, 7, m).set(28, 41, m).set(36, 41, m).hl(30, 43, 5, mix(s[2], s[1], 0.4));
  if (L.fem) f.pts(eye, [22, 28, 22, 27, 42, 28, 43, 27]);
  if (id === 'miray') f.pts(s[1], [20, 34, 23, 35, 25, 34, 39, 34, 41, 35, 44, 34]);
  if (L.beard) { const b = ramp(L.beardColor || L.hair); for (let y = 36; y < 52; y++) for (let x = 17; x < 48; x++) { const d = ((x - 32) / 14.6) ** 2 + ((y - 34) / 16) ** 2; if (d < 1.02 && (y > 39 || Math.abs(x - 32) > 11) && !(y > 40 && y < 44 && Math.abs(x - 32) < 5)) f.set(x, y, (x * 3 + y * 5) % 7 === 0 ? b[1] : x < 27 ? b[3] : x > 40 ? b[1] : b[2]); } } if (L.stache || L.beard) { const b = ramp(L.beardColor || L.hair); f.rect(26, 38, 13, 3, b[2]).hl(26, 38, 13, b[3]).pts(b[1], [25, 40, 25, 41, 39, 40, 39, 41]); }
  // Ön saç
  const top = (yy, k) => { for (let y = 10; y < yy; y++) for (let x = 14; x < 51; x++) { const d = ((x - 32) / 16.4) ** 2 + ((y - 27) / 17) ** 2; if (d < 1 && k(x, y)) { const q = (x + y * 2) % 9; f.set(x, y, d > 0.86 && x > 36 ? h[0] : y < 17 && x < 30 && q < 5 ? h[4] : x < 30 ? (q === 0 ? h[2] : h[3]) : q < 2 ? h[1] : h[2]); } } };
  if (style === 'short') top(27, (x, y) => y < 21 + Math.sin(x * 0.9) * 2 || Math.abs(x - 32) > 13); else if (style === 'side') top(30, (x, y) => y < 17 + (x - 16) * 0.32 || x < 18 || x > 46); else if (style === 'spiky') { top(26, (x, y) => y < 20 + ((x * 3) % 7) * 0.8 || Math.abs(x - 32) > 13); for (let i = 0; i < 7; i++) f.poly([[14 + i * 5, 20 - Math.sin(i / 6 * 3.14) * 6], [21 + i * 5, 20 - Math.sin(i / 6 * 3.14) * 6], [15 + i * 5.6, 12 - Math.sin(i / 6 * 3.14) * 8 + (i % 2) * 2]], h[2 + (i < 3 ? 1 : 0)]); } else if (style === 'curly') { for (let i = 0; i < 8; i++) f.ball(17 + i * 4.3, 17 - Math.sin((i / 7) * 3.14) * 6, 5, 5, h); for (let i = 0; i < 6; i++) f.ball(20 + i * 5, 21 - Math.sin((i / 5) * 3.14) * 3, 3.4, 3, h); } else if (style === 'bald') { f.rect(16, 27, 3, 8, h[2]).rect(46, 27, 3, 8, h[1]).ell(17, 26, 2, 3, h[2]).ell(47, 26, 2, 3, h[1]).pts(s[4] || s[3], [24, 18, 25, 17, 26, 17]); } else top(31, (x, y) => y < 20 + Math.abs(x - 28) * 0.28 || Math.abs(x - 32) > 13);
  if (style === 'long' || style === 'bob') { const n = style === 'long' ? 22 : 14; f.rect(15, 28, 4, n, h[2]).vl(15, 28, n, h[3]).vl(18, 30, n - 3, h[1]).rect(46, 28, 4, n, h[1]).vl(49, 28, n, h[0]); }
  if (L.glasses) { const g = '#3d3a47'; for (const x of [21, 35]) f.box(x, 27, 9, 9, g).set(x, 27, s[2]).set(x + 8, 27, s[2]).set(x, 35, s[2]).set(x + 8, 35, s[2]).pts('#fff', [x + 1, 33, x + 2, 32]); f.hl(30, 30, 5, g).hl(17, 30, 4, g).hl(44, 30, 4, g); }
  if (L.earring) f.rect(17, 37, 2, 3, BR[3]).rect(46, 37, 2, 3, BR[2]);
  hat(f, L, h);
  f.outline(null, 0.7); p.draw(f, 0, 0);
  // Çerçeve
  p.box(0, 0, 64, 64, W2[0]).box(1, 1, 62, 62, W1[2]).hl(1, 1, 62, W1[4]).hl(1, 62, 62, W1[1]).box(2, 2, 60, 60, W2[1]); for (const [x, y] of [[1, 1], [61, 1], [1, 61], [61, 61]]) p.rect(x, y, 2, 2, BR[3]);
  return p;
}
function hat(f, L) {
  const t = L.hat; if (!t) return; const c = ramp(L.hatColor || '#c99a62'), b = ramp(L.hat2 || PAL.red);
  if (t === 'straw' || t === 'sunhat') { f.ell(32, 17, 25, 6, c[1]).ell(32, 15.6, 25, 5.6, c[3]).ball(32, 11, 14, 10, c).rect(18, 13, 29, 3, b[2]).hl(18, 13, 29, b[3]); for (let i = 10; i < 55; i += 4) f.set(i, 16, c[1]).set(i + 1, 18, c[1]); } else if (t === 'cap') { f.ball(32, 15, 16.6, 11, c).rect(15, 16, 35, 5, c[2]).hl(15, 20, 35, c[1]).ell(24, 21, 15, 3.4, c[1]).ell(24, 20, 14, 2.4, c[3]); } else if (t === 'beanie') { f.ball(32, 15, 17, 12, c).rect(15, 16, 35, 6, c[1]).hl(15, 16, 35, c[3]); for (let i = 16; i < 50; i += 3) f.vl(i, 17, 5, c[2]); f.ball(32, 4, 4, 4, b); } else if (t === 'beret') { f.ball(28, 13, 19, 8, c).rect(16, 17, 33, 3, c[1]).rect(28, 3, 2, 4, c[1]); } else if (t === 'toque') { const w = ramp('#f7f1e4'); f.ball(22, 9, 9, 8, w).ball(42, 9, 9, 8, w).ball(32, 7, 10, 7, w).rect(17, 12, 31, 9, w[2]).vl(46, 12, 9, w[1]).hl(17, 20, 31, w[1]); for (let i = 22; i < 46; i += 6) f.vl(i, 11, 7, w[1]); } else if (t === 'band' || t === 'kerchief') { for (let y = 12; y < 22; y++) for (let x = 14; x < 51; x++) if (((x - 32) / 16.8) ** 2 + ((y - 27) / 17.4) ** 2 < 1 && (t !== 'band' || y > 16)) f.set(x, y, x < 26 ? c[3] : x > 42 ? c[1] : c[2]); f.poly([[46, 18], [54, 14], [53, 20]], c[2]).poly([[46, 20], [54, 24], [48, 25]], c[1]); } else if (t === 'sailor') { f.ball(32, 13, 17, 8, ramp('#f7f1e4')).rect(16, 15, 33, 5, b[2]).hl(16, 15, 33, b[3]).rect(30, 9, 5, 5, BR[2]).set(32, 8, BR[4]); } else if (t === 'flower') { for (const [x, y] of [[43, 14], [47, 18], [41, 19]]) { for (let a = 0; a < 5; a++) f.ball(x + Math.cos(a * 1.257) * 2.6, y + Math.sin(a * 1.257) * 2.6, 1.8, 1.8, c); f.rect(x, y, 2, 2, BR[3]); } } else { f.ball(32, 14, 15, 9, c).ell(32, 18, 23, 4, c[1]).ell(32, 17, 23, 3.4, c[2]).hl(18, 14, 28, c[0]); }
}
