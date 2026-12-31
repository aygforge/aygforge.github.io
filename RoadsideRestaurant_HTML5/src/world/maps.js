// 6 alanın gerçek yerleşimi. Saf veri: hem domain (nav/etkileşim) hem renderer kullanır.
import { hash01, hash32 } from '../core/util.js';

// Prop ayak izleri (karo) ve katılık. Görseller art/props.js içinde aynı id ile bulunur.
export const PROP_DEFS = {
  tree_oak: [1, 1, 1], tree_pine: [1, 1, 1], tree_birch: [1, 1, 1], tree_maple: [1, 1, 1], palm: [1, 1, 1],
  bush: [1, 1, 1], bush_flower: [1, 1, 1], rock: [1, 1, 1], rock_big: [2, 1, 1], tall_grass: [1, 1, 0], flowers_a: [1, 1, 0], flowers_b: [1, 1, 0],
  fence_h: [1, 1, 1], fence_v: [1, 1, 1], fence_post: [1, 1, 1], lamp_post: [1, 1, 1], bench: [2, 1, 1], well: [2, 2, 1], cart: [3, 1, 1],
  hay: [1, 1, 1], scarecrow: [1, 1, 1], sawhorse: [2, 1, 1], woodpile: [2, 1, 1], beehive: [1, 1, 1], signpost: [1, 1, 1], flower_bed: [2, 1, 1],
  mailbox: [1, 1, 1], delivery_crate: [2, 1, 1], branch_pile: [1, 1, 1], open_sign: [1, 1, 1],
  house_a: [6, 4, 1], house_b: [5, 4, 1], house_c: [6, 4, 1], atelier: [7, 4, 1], hut: [5, 3, 1],
  stall_food: [4, 2, 1], fish_market: [4, 2, 1], fountain: [3, 2, 1], notice_board: [2, 1, 1], crate_stack: [1, 1, 1], barrel_prop: [1, 1, 1],
  picnic: [3, 2, 1], log: [2, 1, 1], reeds: [1, 1, 0], lily: [1, 1, 0], boat: [3, 2, 1], net_rack: [2, 1, 1], anchor: [1, 1, 1], lighthouse: [3, 3, 1],
  stage: [5, 2, 1], banner: [1, 1, 1], parasol: [2, 1, 1], stone_lantern: [1, 1, 1], driftwood: [2, 1, 1], starfish: [1, 1, 0], mooring: [1, 1, 1],
  bar: [6, 2, 1], pantry: [2, 1, 1], bed: [2, 3, 1], wardrobe: [2, 1, 1], bedside: [1, 1, 1], door_sign: [1, 1, 1], window_in: [2, 2, 1], shelf_in: [2, 1, 1],
  mushroom_spot: [1, 1, 1], berry_spot: [1, 1, 1], apple_spot: [1, 1, 1], mint_spot: [1, 1, 0], tea_spot: [1, 1, 1],
};
const WALK = new Set('gdrsakbftcvmeo'); // zemin kodları (yürünür)

class MapBuilder {
  constructor(id, w, h, base) {
    this.id = id; this.w = w; this.h = h;
    this.g = Array.from({ length: h }, () => Array(w).fill(base));
    this.props = []; this.portals = []; this.points = []; this.ambient = []; this.reserved = new Set(); this.block = new Set();
  }
  rect(c, x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(c, i, j); return this; }
  set(c, x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = c; }
  at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.g[y][x] : ' '; }
  ell(c, cx, cy, rx, ry) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) this.g[j][i] = c; return this; }
  path(c, pts, width = 2) {
    for (let k = 0; k < pts.length - 1; k++) {
      let [x, y] = pts[k]; const [X, Y] = pts[k + 1];
      const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
      for (let i = 0; i <= n; i++) { const a = Math.round(x + ((X - x) * i) / n), b = Math.round(y + ((Y - y) * i) / n); for (let v = 0; v < width; v++) for (let u = 0; u < width; u++) if (!'rs'.includes(this.at(a + u, b + v))) this.set(c, a + u, b + v); }
    }
    return this;
  }
  prop(t, x, y, o = {}) { const p = { t, x, y, w: PROP_DEFS[t][0], h: PROP_DEFS[t][1], solid: !!PROP_DEFS[t][2], ...o }; this.props.push(p); return p; }
  many(t, list, o) { for (const [x, y] of list) this.prop(t, x, y, o); return this; }
  // Desen: yalnız boş çimde, yol ve nesnelerden uzak, sabit tohumlu serpme
  scatter(seed, region, dens, types, margin = 1) {
    const occ = this.occupancy();
    for (let y = region[1]; y < region[1] + region[3]; y++) for (let x = region[0]; x < region[0] + region[2]; x++) {
      if (hash01(seed, this.id, x, y) > dens) continue;
      let ok = true;
      for (let j = -margin; j <= margin && ok; j++) for (let i = -margin; i <= margin && ok; i++) {
        const c = this.at(x + i, y + j);
        if (!(c === 'g' || c === 'm') && !(c === ' ')) ok = false;
        if (occ.has((x + i) + ',' + (y + j))) ok = false;
      }
      if (!ok) continue;
      const t = types[hash32(seed, 't', x, y) % types.length];
      this.prop(t, x, y, { v: hash32(seed, 'v', x, y) % 4 });
      occ.add(x + ',' + y);
    }
    return this;
  }
  occupancy() {
    const s = new Set(this.reserved);
    for (const p of this.props) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) s.add((p.x + i) + ',' + (p.y + j));
    for (const p of this.points) s.add(p.x + ',' + p.y);
    return s;
  }
  portal(to, cells, dir) { this.portals.push({ to, cells, dir }); return this; }
  build(extra = {}) {
    const solid = new Uint8Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) solid[y * this.w + x] = WALK.has(this.g[y][x]) ? 0 : 1;
    for (const p of this.props) if (p.solid) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (p.x + i < this.w && p.y + j < this.h && p.x + i >= 0 && p.y + j >= 0) solid[(p.y + j) * this.w + p.x + i] = 1;
    return { id: this.id, w: this.w, h: this.h, ground: this.g.map((r) => r.join('')), solid, props: this.props, portals: this.portals, points: this.points, ambient: this.ambient, reserved: this.reserved, ...extra };
  }
}

// ------------------------------------------------------------------ INN
export function buildInn(exp) {
  const m = new MapBuilder('inn', 40, 30, ' ');
  const wallN = (x, w, y) => { m.rect('#', x, y, w, 1); m.rect('F', x, y + 1, w, 2); };
  // Temel yapı
  wallN(8, 24, 2);
  m.rect('#', 8, 2, 1, 20).rect('#', 23, 2, 1, 20).rect('#', 31, 2, 1, 10);
  m.rect('t', 9, 5, 14, 5);
  m.rect('#', 9, 10, 14, 1).rect('F', 9, 11, 14, 1);
  m.rect('f', 20, 10, 2, 2);
  m.rect('f', 9, 12, 14, 9);
  m.rect('c', 24, 5, 7, 6).rect('#', 24, 11, 7, 1);
  m.rect('t', 23, 8, 1, 2);
  m.rect('#', 8, 21, 16, 1).rect('f', 15, 21, 2, 1);
  if (exp >= 1) {
    m.rect('#', 0, 10, 1, 12).rect('#', 0, 10, 8, 1).rect('F', 1, 11, 7, 1).rect('f', 1, 12, 7, 9).rect('#', 0, 21, 8, 1).rect('f', 8, 15, 1, 3);
  }
  if (exp >= 2) {
    m.rect('F', 24, 12, 7, 1).rect('f', 24, 13, 7, 8).rect('#', 31, 11, 1, 11).rect('#', 24, 21, 7, 1).rect('f', 23, 16, 1, 2);
    wallN(1, 7, 2); m.rect('#', 0, 2, 1, 9).rect('t', 1, 5, 7, 5).rect('t', 8, 7, 1, 2);
  }
  if (exp >= 3) {
    m.rect('v', 9, 22, 14, 6).rect('R', 8, 22, 1, 7).rect('R', 23, 22, 1, 7).rect('R', 9, 28, 14, 1).rect('v', 15, 28, 2, 1);
  }
  if (exp >= 4) {
    wallN(32, 7, 2); m.rect('#', 39, 2, 1, 20).rect('#', 31, 2, 1, 20).rect('f', 32, 5, 7, 16).rect('#', 32, 21, 7, 1).rect('f', 31, 16, 1, 2);
    m.rect('v', 23, 22, 16, 6).rect('R', 39, 22, 1, 7).rect('R', 23, 28, 16, 1).rect('f', 34, 21, 2, 1);
  }
  const py = exp >= 3 ? 28 : 21;
  m.portal('homestead', [[15, py], [16, py]], 'd');
  m.prop('pantry', 13, 5); m.prop('bar', 13, 10); m.prop('bed', 28, 5); m.prop('wardrobe', 25, 5); m.prop('bedside', 27, 5);
  m.prop('door_sign', 14, 21);
  const win = [[17, 3], [21, 3]]; if (exp >= 2) win.push([4, 3]); if (exp >= 4) win.push([33, 3], [36, 3]);
  for (const [x, y] of win) if (x < 40) m.prop('window_in', x, y, { flat: 1 });
  for (let y = 17; y <= 21; y++) for (const x of [15, 16]) m.reserved.add(x + ',' + y);
  for (const x of [17, 18, 19]) m.reserved.add(x + ',19');
  for (const [x, y] of [[20, 9], [21, 9], [20, 10], [21, 10], [20, 11], [21, 11], [20, 12], [21, 12], [22, 8], [22, 9], [24, 8], [24, 9], [9, 15], [9, 16], [9, 17], [7, 15], [7, 16], [7, 17], [22, 16], [22, 17], [24, 16], [24, 17], [30, 16], [30, 17], [32, 16], [32, 17], [9, 7], [9, 8], [7, 7], [7, 8], [34, 20], [35, 20], [34, 22], [35, 22], [15, 22], [16, 22], [15, 27], [16, 27], [15, 28], [16, 28]]) m.reserved.add(x + ',' + y);
  const spawn = { homestead: exp >= 3 ? [15, 27] : [15, 20] };
  return m.build({ spawn, queueSpots: [[17, 19], [18, 19], [19, 19]], staffHome: { mina_host: [13, 20], oren_server: [12, 12], lale_cashier: [11, 12], teo_cook: [15, 8] }, exp, indoor: true });
}

// ------------------------------------------------------------------ HOMESTEAD
export const GARDEN_ORIGIN = [4, 19];
export const gardenCell = (i) => [GARDEN_ORIGIN[0] + (i % 6), GARDEN_ORIGIN[1] + Math.floor(i / 6)];
// Avludaki restoranın katı hücreleri (cephe + çatı alanı + veranda); harita ve varlık görüntüleyici aynı listeyi kullanır.
export function restaurantBody(exp) {
  const b = [[14, 5, 16, 9]];
  if (exp >= 1) b.push([9, 7, 5, 7]);
  if (exp >= 2) b.push([30, 7, 5, 7]);
  if (exp >= 4) b.push([35, 5, 7, 9]);
  if (exp >= 3) b.push([15, 14, 14, 3]);
  if (exp >= 4) b.push([29, 14, 13, 3]);
  return b;
}
export function buildHomestead(exp, gardenSize) {
  const m = new MapBuilder('homestead', 48, 36, 'g');
  m.rect('r', 0, 28, 48, 3);
  m.path('d', [[21, 13], [21, 28]], 2);
  m.path('d', [[11, 21], [21, 21]], 2);
  m.path('d', [[0, 16], [5, 16], [12, 17], [20, 18]], 2);
  m.path('d', [[23, 19], [30, 21], [36, 24]], 2);
  for (const [x, y, w, h] of restaurantBody(exp)) m.rect('X', x, y, w, h);
  const dy = exp >= 3 ? 16 : 13;
  m.rect('d', 21, dy, 2, 1);
  m.portal('inn', [[21, dy], [22, dy]], 'u');
  m.portal('village', [[47, 28], [47, 29], [47, 30]], 'r');
  m.portal('woodland', [[0, 16], [0, 17]], 'l');
  // Bahçe
  const rows = gardenSize / 6;
  m.rect('o', 4, 19, 6, rows);
  for (let x = 3; x <= 10; x++) { m.prop('fence_h', x, 18, { e: x === 3 ? 'l' : x === 10 ? 'r' : '' }); m.prop('fence_h', x, 25, { e: x === 3 ? 'l' : x === 10 ? 'r' : '' }); }
  for (let y = 19; y <= 24; y++) { m.prop('fence_v', 3, y); if (y !== 21 && y !== 22) m.prop('fence_v', 10, y); }
  m.rect('d', 10, 21, 1, 2);
  // İşlevli nesneler
  m.prop('mailbox', 19, 19); m.prop('delivery_crate', 24, 18); m.prop('open_sign', 20, 24);
  m.points.push({ t: 'branch', id: 'branch_pile', x: 33, y: 22 });
  for (const [id, x, y] of [['ht1', 38, 20], ['ht2', 42, 22], ['ht3', 45, 18]]) m.points.push({ t: 'tree', id, x, y, sp: id === 'ht2' ? 'tree_birch' : 'tree_oak' });
  // Marangoz köşesi ve avlu
  m.prop('sawhorse', 28, 24); m.prop('woodpile', 31, 25); m.prop('well', 12, 20 - 1 + 4); m.prop('scarecrow', 11, 19);
  m.prop('hay', 2, 26); m.prop('beehive', 14, 26); m.prop('bench', 25, 22); m.prop('flower_bed', 17, 23); m.prop('cart', 34, 26);
  m.prop('lamp_post', 23, 26); m.prop('lamp_post', 20, 26); m.prop('lamp_post', 8, 27); m.prop('lamp_post', 38, 27);
  m.prop('signpost', 44, 26); m.prop('signpost', 2, 15); m.prop('barrel_prop', 27, 18); m.prop('crate_stack', 28, 18);
  m.scatter('hs-n', [0, 0, 48, 5], 0.62, ['tree_oak', 'tree_pine', 'tree_pine', 'tree_birch', 'bush'], 0);
  m.scatter('hs-w', [0, 5, 8, 10], 0.4, ['tree_oak', 'tree_pine', 'bush', 'bush_flower'], 1);
  m.scatter('hs-e', [43, 4, 5, 13], 0.45, ['tree_pine', 'tree_oak', 'bush'], 1);
  m.scatter('hs-s', [0, 32, 48, 4], 0.55, ['tree_oak', 'bush', 'tree_maple', 'bush_flower', 'tree_pine'], 0);
  m.scatter('hs-f', [0, 14, 48, 14], 0.16, ['flowers_a', 'flowers_b', 'tall_grass', 'tall_grass', 'rock'], 1);
  return m.build({
    spawn: { inn: [21, dy + 1], village: [45, 29], woodland: [2, 16] }, exp, gardenSize,
    queueSpots: [[20, dy + 1], [19, dy + 1], [18, dy + 1]],
    roadEnds: [[0, 29], [46, 29]], firstSpawn: [21, dy + 9],
  });
}

// ------------------------------------------------------------------ VILLAGE
function buildVillage() {
  const m = new MapBuilder('village', 48, 36, 'g');
  m.rect('r', 0, 17, 48, 3).rect('r', 22, 19, 3, 17);
  m.rect('s', 15, 12, 18, 12);
  m.ell('s', 23.5, 17.5, 11, 7.5);
  m.path('d', [[8, 10], [8, 17]], 2).path('d', [[18, 8], [18, 12]], 2).path('d', [[36, 13], [36, 17]], 2).path('d', [[9, 19], [9, 25]], 2).path('d', [[36, 19], [36, 27]], 2);
  m.portal('homestead', [[0, 17], [0, 18], [0, 19]], 'l');
  m.portal('riverbank', [[47, 17], [47, 18], [47, 19]], 'r');
  m.portal('harbor', [[22, 35], [23, 35], [24, 35]], 'd');
  m.prop('house_a', 5, 6); m.prop('house_b', 16, 4); m.prop('atelier', 33, 9); m.prop('house_c', 6, 25); m.prop('house_b', 34, 27, { v: 1 });
  m.prop('house_a', 25, 3, { v: 1 });
  m.prop('fountain', 22, 15); m.prop('notice_board', 17, 12); m.prop('stall_food', 27, 12);
  m.prop('lamp_post', 15, 16); m.prop('lamp_post', 32, 20); m.prop('lamp_post', 20, 24); m.prop('lamp_post', 26, 24);
  m.prop('bench', 18, 22); m.prop('bench', 28, 22); m.prop('flower_bed', 20, 20); m.prop('flower_bed', 26, 20); m.prop('barrel_prop', 31, 14); m.prop('crate_stack', 32, 13);
  m.prop('cart', 12, 21); m.prop('banner', 15, 21); m.prop('banner', 32, 15); m.prop('signpost', 3, 21); m.prop('signpost', 44, 21); m.prop('signpost', 26, 32); m.prop('well', 13, 9); m.prop('hay', 13, 28);
  m.scatter('v-n', [0, 0, 48, 3], 0.6, ['tree_oak', 'tree_maple', 'tree_birch', 'bush'], 0);
  m.scatter('v-s', [0, 31, 48, 5], 0.45, ['tree_oak', 'tree_maple', 'bush', 'bush_flower'], 1);
  m.scatter('v-a', [0, 3, 48, 30], 0.13, ['bush_flower', 'bush', 'flowers_a', 'flowers_b', 'tall_grass', 'tree_maple'], 1);
  m.ambient.push(
    { id: 'v1', look: 'villager', v: 3, a: [17, 14], b: [29, 14.5], sp: 0.9 }, { id: 'v2', look: 'farmer', v: 5, a: [12, 18], b: [4, 18], sp: 0.8 },
    { id: 'v3', look: 'scholar', v: 2, a: [19, 23.3], b: [19, 23.3], sp: 0 }, { id: 'v4', look: 'villager', v: 8, a: [30, 21], b: [40, 18], sp: 0.7 },
    { id: 'v5', look: 'musician', v: 1, a: [26, 17], b: [26, 17], sp: 0 }, { id: 'v6', look: 'artisan', v: 4, a: [37, 14.6], b: [40, 14.6], sp: 0.5 });
  return m.build({ spawn: { homestead: [2, 18], riverbank: [45, 18], harbor: [23, 33] }, fast: [23, 20] });
}

// ------------------------------------------------------------------ WOODLAND
function buildWoodland() {
  const m = new MapBuilder('woodland', 48, 40, 'm');
  m.path('d', [[46, 19], [38, 20], [32, 17], [24, 19], [16, 16], [10, 20], [9, 28], [18, 32], [28, 30], [33, 24], [32, 17]], 2);
  m.path('d', [[24, 19], [25, 9], [33, 7]], 2);
  m.ell('g', 24, 24, 8, 5).ell('g', 11, 11, 6, 4).ell('g', 37, 30, 6, 5).ell('g', 34, 8, 5, 3);
  m.path('d', [[24, 19], [24, 22]], 2);
  m.ell('w', 15, 25, 3.2, 2.2);
  m.portal('homestead', [[47, 19], [47, 20]], 'r');
  m.prop('picnic', 23, 25); m.prop('log', 20, 28); m.prop('log', 35, 27); m.prop('signpost', 43, 22); m.prop('stone_lantern', 28, 24); m.prop('rock_big', 30, 27);
  m.prop('lily', 14, 25); m.prop('lily', 16, 24, { v: 1 }); m.prop('reeds', 12, 27); m.prop('reeds', 18, 27);
  for (const [id, x, y, sp] of [['wt1', 9, 12, 'tree_oak'], ['wt2', 13, 9, 'tree_pine'], ['wt3', 36, 32, 'tree_oak'], ['wt4', 40, 29, 'tree_pine'], ['wt5', 31, 10, 'tree_birch']]) m.points.push({ t: 'tree', id, x, y, sp });
  for (const [id, x, y, k] of [['wm1', 20, 14, 'mushroom'], ['wm2', 7, 24, 'mushroom'], ['wm3', 30, 33, 'mushroom'], ['wb1', 36, 14, 'berry'], ['wb2', 13, 32, 'berry'], ['wa1', 37, 9, 'apple'], ['wa2', 27, 21, 'apple']]) m.points.push({ t: 'gather', id, x, y, item: k });
  m.scatter('w-1', [0, 0, 48, 40], 0.5, ['tree_pine', 'tree_oak', 'tree_pine', 'tree_birch', 'tree_oak', 'bush'], 1);
  m.scatter('w-2', [0, 0, 48, 40], 0.3, ['bush', 'tall_grass', 'flowers_b', 'rock', 'tall_grass', 'flowers_a'], 0);
  m.ambient.push({ id: 'w1', look: 'lumberer', v: 2, a: [26, 28], b: [31, 29.4], sp: 0.5 });
  return m.build({ spawn: { homestead: [45, 19] }, fast: [44, 20] });
}

// ------------------------------------------------------------------ RIVERBANK
function buildRiverbank() {
  const m = new MapBuilder('riverbank', 48, 32, 'g');
  for (let x = 0; x < 48; x++) {
    const c = 17 + Math.round(2.2 * Math.sin(x / 7) + 1.1 * Math.sin(x / 3.1 + 1));
    for (let y = c - 3; y <= c + 3; y++) m.set('w', x, y);
    m.set('a', x, c - 4); m.set('a', x, c + 4);
  }
  m.path('d', [[0, 9], [9, 9], [16, 10], [23, 9], [34, 8], [44, 6]], 2);
  m.path('d', [[23, 9], [23, 13]], 2).path('d', [[23, 22], [23, 26], [34, 25], [42, 27]], 2).path('d', [[23, 25], [10, 26]], 2);
  for (let y = 11; y <= 24; y++) for (const x of [23, 24]) if (m.at(x, y) === 'w' || m.at(x, y) === 'a') m.set('b', x, y);
  m.portal('village', [[0, 9], [0, 10]], 'l');
  const top = (x) => { let y = 0; while (m.at(x, y) !== 'w') y++; return y; };
  const bot = (x) => { let y = 31; while (m.at(x, y) !== 'w') y--; return y; };
  const t1 = top(12); m.rect('k', 11, t1 - 1, 2, 3);
  m.points.push({ t: 'fish', id: 'fr1', x: 12, y: t1 + 2, from: [12, t1 + 1] });
  const b1 = bot(36); m.rect('k', 35, b1 - 1, 2, 3);
  m.points.push({ t: 'fish', id: 'fr2', x: 36, y: b1 - 2, from: [36, b1 - 1] });
  m.points.push({ t: 'gather', id: 'rg1', x: 30, y: 6, item: 'mint' }, { t: 'gather', id: 'rg2', x: 16, y: 27, item: 'tea' });
  m.prop('hut', 37, 1); m.prop('net_rack', 34, 5); m.prop('barrel_prop', 43, 4); m.prop('log', 7, 12 - 5); m.prop('bench', 19, 7); m.prop('signpost', 3, 7); m.prop('driftwood', 17, 24 + 1);
  m.prop('rock_big', 28, 12 - 1); m.prop('stone_lantern', 26, 24); m.prop('stone_lantern', 21, 8 - 1);
  for (let x = 2; x < 46; x += 1) { if (Math.abs(x - 23.5) < 3 || Math.abs(x - 12) < 2.5 || Math.abs(x - 36) < 2.5) continue; if (hash01('reed', x) < 0.45) { const y = hash01('rs', x) < 0.5 ? top(x) : bot(x); if (m.at(x, y) === 'w') m.prop('reeds', x, y, { v: x % 3 }); } }
  for (const [x, y] of [[6, 18], [18, 19], [29, 16], [41, 15]]) if (m.at(x, y) === 'w') m.prop('lily', x, y, { v: x % 2 });
  m.scatter('r-n', [0, 0, 36, 5], 0.4, ['tree_birch', 'tree_oak', 'bush', 'tree_birch'], 1);
  m.scatter('r-s', [0, 28, 48, 4], 0.55, ['tree_birch', 'tree_pine', 'bush', 'tree_oak'], 0);
  m.scatter('r-a', [0, 0, 48, 32], 0.18, ['tall_grass', 'flowers_a', 'flowers_b', 'bush', 'rock', 'tall_grass'], 1);
  m.ambient.push({ id: 'r1', look: 'fisher', v: 3, a: [38, 6], b: [33, 7], sp: 0.4 });
  return m.build({ spawn: { village: [2, 9] }, fast: [3, 10] });
}

// ------------------------------------------------------------------ HARBOR
function buildHarbor() {
  const m = new MapBuilder('harbor', 56, 36, 'g');
  for (let x = 0; x < 56; x++) { const c = 20 + Math.round(1.2 * Math.sin(x / 6)); for (let y = c - 3; y < c; y++) m.set('a', x, y); for (let y = c; y < 36; y++) m.set('w', x, y); }
  m.rect('s', 20, 7, 16, 10); m.ell('s', 27.5, 11.5, 10, 6);
  m.rect('r', 26, 0, 3, 8); m.rect('r', 4, 13, 48, 2);
  for (const [px, len] of [[10, 9], [27, 11], [44, 9]]) m.rect('k', px, 17, 2, len);
  m.rect('k', 25, 26, 6, 2);
  m.portal('village', [[26, 0], [27, 0], [28, 0]], 'u');
  m.points.push({ t: 'fish', id: 'fh1', x: 10, y: 26, from: [10, 25] }, { t: 'fish', id: 'fh2', x: 27, y: 28, from: [27, 27] }, { t: 'fish', id: 'fh3', x: 45, y: 26, from: [45, 25] });
  m.prop('fish_market', 13, 10); m.prop('lighthouse', 49, 8); m.prop('stage', 25, 7); m.prop('house_c', 5, 6, { v: 1 }); m.prop('hut', 40, 8);
  m.prop('boat', 13, 23); m.prop('boat', 40, 24, { v: 1 }); m.prop('boat', 32, 28, { v: 2 }); m.prop('net_rack', 17, 16); m.prop('anchor', 23, 17); m.prop('parasol', 34, 17); m.prop('parasol', 6, 17, { v: 1 });
  m.prop('mooring', 12, 21); m.prop('mooring', 29, 22); m.prop('mooring', 43, 22); m.prop('starfish', 20, 18); m.prop('starfish', 38, 18); m.prop('driftwood', 48, 17);
  m.prop('banner', 21, 8); m.prop('banner', 34, 8); m.prop('lamp_post', 24, 15); m.prop('lamp_post', 31, 15); m.prop('lamp_post', 9, 16); m.prop('lamp_post', 46, 16);
  m.prop('crate_stack', 18, 11); m.prop('barrel_prop', 12, 11); m.prop('barrel_prop', 39, 10); m.prop('bench', 22, 14); m.prop('bench', 32, 13 - 1); m.prop('signpost', 30, 3); m.prop('rock_big', 52, 15); m.prop('rock', 51, 17);
  m.many('palm', [[3, 16], [16, 17], [36, 16], [47, 11], [54, 13], [2, 11], [38, 15], [21, 16]]);
  m.scatter('h-n', [0, 0, 56, 5], 0.45, ['palm', 'tree_oak', 'bush', 'bush_flower'], 1);
  m.scatter('h-a', [0, 3, 56, 13], 0.16, ['tall_grass', 'flowers_b', 'bush_flower', 'rock', 'palm'], 1);
  m.ambient.push({ id: 'h1', look: 'sailor', v: 2, a: [15, 15.5], b: [21, 15.5], sp: 0.7 }, { id: 'h2', look: 'fisher', v: 6, a: [28, 24], b: [28, 24], sp: 0 }, { id: 'h3', look: 'villager', v: 11, a: [24, 12], b: [33, 11], sp: 0.8 });
  return m.build({ spawn: { village: [27, 2] }, fast: [27, 4] });
}

const cache = new Map();
export function getMap(id, S) {
  const exp = S ? S.exp : 0, gs = S ? S.garden.size : 12;
  const key = id === 'inn' ? 'inn' + exp : id === 'homestead' ? `hs${exp}_${gs}` : id;
  let m = cache.get(key);
  if (!m) {
    m = id === 'inn' ? buildInn(exp) : id === 'homestead' ? buildHomestead(exp, gs) : id === 'village' ? buildVillage() : id === 'woodland' ? buildWoodland() : id === 'riverbank' ? buildRiverbank() : buildHarbor();
    m.key = key; cache.set(key, m);
  }
  return m;
}
export const TREE_IDS = ['ht1', 'ht2', 'ht3', 'wt1', 'wt2', 'wt3', 'wt4', 'wt5'];
export const GATHER_IDS = ['wm1', 'wm2', 'wm3', 'wb1', 'wb2', 'wa1', 'wa2', 'rg1', 'rg2'];
export const FISH_SPOTS = { fr1: 'riverbank', fr2: 'riverbank', fh1: 'harbor', fh2: 'harbor', fh3: 'harbor' };
export function findPoint(id) {
  for (const mid of ['homestead', 'woodland', 'riverbank', 'harbor']) { const p = getMap(mid).points.find((q) => q.id === id); if (p) return { map: mid, ...p }; }
  return null;
}
