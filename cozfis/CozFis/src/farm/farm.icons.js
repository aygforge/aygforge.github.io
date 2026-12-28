'use strict';
/* =====================================================================
   Başak Kasabası — İKONLAR: malzemeler, yemekler, içecekler, dekor, şapkalar, göl balıkları (hepsi prosedürel piksel çizim)
   ===================================================================== */
(() => {
  const C = FARM_CFG;
  const R = (p, x, y, w, h, c) => p.rect(x, y, w, h, c), E = (p, x, y, a, b, c, f) => p.ellipse(x, y, a, b, c, f), Q = (p, pts, c) => p.poly(pts, c), L = (p, a, b, c, d, k) => p.line(a, b, c, d, k);
  const ball = (p, x, y, r, c, r2) => { E(p, x, y, r, r2 || r, dark(c, .2)); E(p, x - .5, y - .5, r - .8, (r2 || r) - .8, c); R(p, x - r * .5 | 0, y - (r2 || r) * .6 | 0, 2, 1, light(c, .55)); };
  const leaf = (p, x, y) => { R(p, x, y, 3, 1, '#4a8a3a'); R(p, x + 1, y - 1, 1, 3, '#6aae4a'); };

  /* ---------- malzemeler ---------- */
  const ING = {
    tomato(p) { ball(p, 8, 9, 6, '#dc4632', 5.4); leaf(p, 6, 4); leaf(p, 8, 3); },
    potato(p) { E(p, 8, 9, 6.4, 4.6, '#a87c44'); E(p, 7.5, 8.5, 5.4, 3.7, '#cfa468'); for (const [x, y] of [[5, 8], [10, 7], [8, 11], [11, 10]]) p.set(x, y, '#8a6232'); R(p, 5, 6, 3, 1, '#e6c690'); },
    onion(p) { E(p, 8, 10, 5.5, 4.8, '#a85a48'); E(p, 7.5, 9.7, 4.6, 4.2, '#d08a68'); Q(p, [[6, 6], [8, 1], [10, 6]], '#c8a060'); L(p, 6, 7, 5, 11, '#e8b898'); L(p, 9, 6, 11, 11, '#a85a48'); R(p, 6, 14, 4, 1, '#e8dcc0'); },
    pepper(p) { Q(p, [[3, 5], [12, 5], [13, 9], [10, 14], [5, 14], [2, 9]], '#3f8f3a'); Q(p, [[4, 6], [7, 6], [7, 13], [5, 12], [3, 9]], '#69b84c'); R(p, 9, 6, 1, 7, '#2c6e2c'); R(p, 7, 2, 2, 4, '#5a7a2a'); },
    carrot(p) { Q(p, [[9, 4], [12, 7], [3, 15], [1, 14]], '#e67a26'); L(p, 8, 6, 3, 13, '#f8a850'); p.set(8, 10, '#b8561a'); p.set(6, 11, '#b8561a'); L(p, 11, 5, 13, 1, '#4a9a3a'); L(p, 11, 5, 15, 3, '#6aba4a'); L(p, 11, 5, 15, 6, '#3a7a2a'); },
    eggplant(p) { Q(p, [[9, 4], [13, 6], [12, 11], [7, 15], [2, 13], [3, 9]], '#4a2a6a'); L(p, 9, 6, 5, 10, '#8a5ab0'); L(p, 10, 6, 6, 10, '#6a3f90'); Q(p, [[9, 5], [11, 2], [14, 4], [13, 7]], '#5a9a3a'); p.set(13, 2, '#3a6a2a'); },
    spinach(p) { for (const [x, y, r] of [[5, 6, 4], [10, 5, 4], [8, 8, 4]]) { E(p, x, y, r, r, '#2e7434'); E(p, x - .5, y - .5, r - 1, r - 1, '#4ea04a'); } L(p, 8, 14, 8, 5, '#a8d880'); L(p, 8, 14, 5, 7, '#a8d880'); L(p, 8, 14, 11, 6, '#a8d880'); },
    garlic(p) { E(p, 8, 10, 5.5, 4.6, '#d8cfc0'); E(p, 7.5, 9.7, 4.6, 4, '#f6f0e4'); Q(p, [[6, 7], [8, 1], [10, 7]], '#e8dfcc'); L(p, 6, 7, 5, 13, '#c8b8b0'); L(p, 10, 7, 11, 13, '#c8b8b0'); R(p, 6, 14, 4, 1, '#a89878'); },
    mushroom(p) { E(p, 8, 7, 6.5, 5, '#a8743e'); E(p, 7.5, 6, 5, 3.4, '#c89458'); for (let i = 8 * 16; i < 16 * 16; i++) p.d[i] = 0; R(p, 2, 7, 12, 2, '#8a5a2e'); R(p, 6, 9, 4, 6, '#f0e4cc'); R(p, 9, 9, 1, 6, '#c8b490'); },
    lemon(p) { E(p, 8, 8, 6.2, 4.8, '#d8a820'); E(p, 7.5, 7.6, 5.4, 4, '#f6d83a'); R(p, 1, 7, 2, 2, '#d8a820'); R(p, 13, 7, 2, 2, '#d8a820'); R(p, 5, 5, 3, 1, '#fff6a8'); leaf(p, 11, 4); },
    apple(p) { ball(p, 6, 9, 4.6, '#d23a34', 5.2); ball(p, 10, 9, 4.6, '#d23a34', 5.2); R(p, 5, 6, 2, 2, '#ff9a88'); L(p, 8, 5, 9, 1, '#6a4420'); leaf(p, 10, 3); },
    strawberry(p) { Q(p, [[2, 5], [14, 5], [13, 10], [8, 15], [3, 10]], '#d8303e'); R(p, 4, 6, 3, 2, '#f2606a'); for (const [x, y] of [[5, 9], [8, 7], [11, 9], [8, 11], [7, 13], [11, 7]]) p.set(x, y, '#ffe890'); R(p, 4, 3, 8, 2, '#4a9a3a'); R(p, 7, 1, 2, 3, '#3a7a2a'); },
    pumpkin(p) { E(p, 8, 9, 7, 5.4, '#c8641a'); E(p, 4.5, 9, 3, 4.6, '#e8842a'); E(p, 11.5, 9, 3, 4.6, '#e8842a'); E(p, 8, 9, 2.8, 5, '#f6a040'); R(p, 7, 1, 2, 4, '#5a8a3a'); R(p, 9, 1, 2, 1, '#5a8a3a'); },
    corn(p) { Q(p, [[8, 1], [11, 5], [10, 13], [6, 13], [5, 5]], '#f2c230'); for (let y = 3; y < 13; y += 2) for (let x = 6; x < 11; x += 2) p.set(x, y, '#c8901a'); Q(p, [[3, 6], [7, 14], [5, 15]], '#4a9a3a'); Q(p, [[13, 6], [9, 14], [12, 15]], '#6aba4a'); R(p, 6, 13, 4, 2, '#4a9a3a'); },
    milk(p) { R(p, 5, 5, 6, 10, '#f4f8fc'); R(p, 6, 1, 4, 5, '#dce8f2'); R(p, 5, 1, 6, 2, '#4f86c6'); R(p, 5, 9, 6, 3, '#6ab0e0'); R(p, 10, 5, 1, 10, '#b8cce0'); },
    egg(p) { E(p, 5, 10, 3.6, 4.4, '#e8c8a0'); E(p, 11, 10, 3.6, 4.4, '#f8f0e0'); E(p, 8, 9, 3.8, 4.8, '#f2d8b4'); R(p, 6, 6, 2, 2, '#fff8ea'); },
    cheese(p) { Q(p, [[1, 9], [13, 3], [15, 8], [15, 9]], '#ffe27a'); R(p, 1, 9, 14, 5, '#f2b830'); R(p, 1, 13, 14, 1, '#c8881a'); E(p, 5, 11, 1.5, 1.2, '#c8881a'); E(p, 11, 11.5, 2, 1.4, '#c8881a'); p.set(9, 6, '#d8a020'); },
    butter(p) { R(p, 1, 12, 14, 2, '#c8d8e4'); R(p, 3, 7, 10, 5, '#f6d85a'); R(p, 3, 6, 10, 2, '#fff0a0'); R(p, 10, 7, 1, 5, '#d8b030'); R(p, 11, 8, 2, 4, '#f8e88a'); },
    yogurt(p) { Q(p, [[2, 6], [14, 6], [12, 15], [4, 15]], '#c87848'); Q(p, [[3, 7], [6, 7], [6, 14], [5, 14]], '#e09a68'); E(p, 8, 6, 6, 2, '#fdfaf2'); R(p, 5, 5, 4, 1, '#ffffff'); },
    honey(p) { R(p, 3, 5, 10, 10, '#e89a1a'); R(p, 4, 6, 3, 8, '#f8c04a'); R(p, 3, 2, 10, 3, '#8a5a2a'); R(p, 3, 8, 10, 4, '#fff0c0'); R(p, 6, 9, 4, 2, '#e8a020'); },
    flour(p) { Q(p, [[3, 5], [13, 5], [14, 15], [2, 15]], '#e8dcc0'); R(p, 4, 2, 8, 3, '#d0bc94'); R(p, 4, 4, 8, 1, '#a8743e'); L(p, 8, 13, 8, 7, '#c8901a'); for (let y = 7; y < 12; y += 2) { p.set(6, y, '#e8b030'); p.set(10, y, '#e8b030'); p.set(7, y + 1, '#e8b030'); p.set(9, y + 1, '#e8b030'); } },
    rice(p) { Q(p, [[2, 8], [14, 8], [12, 14], [4, 14]], '#4f86a6'); R(p, 5, 14, 6, 1, '#3a6a88'); E(p, 8, 7, 6, 3.4, '#fbf8ee'); for (const [x, y] of [[5, 6], [8, 5], [11, 7], [7, 8]]) R(p, x, y, 2, 1, '#d8d0ba'); },
    pasta(p) { R(p, 5, 1, 6, 14, '#f0cc6a'); for (let x = 5; x < 11; x += 2) R(p, x, 1, 1, 14, '#d0a03a'); R(p, 4, 7, 8, 3, '#c8423a'); R(p, 4, 7, 8, 1, '#e87a6a'); },
    sugar(p) { R(p, 2, 6, 12, 9, '#e8eef4'); R(p, 2, 6, 12, 2, '#ffffff'); R(p, 2, 11, 12, 2, '#6ab0e0'); for (const [x, y] of [[4, 3], [8, 2], [9, 5]]) { R(p, x, y, 3, 3, '#ffffff'); R(p, x, y + 2, 3, 1, '#c0ccd8'); } },
    oil(p) { R(p, 5, 6, 6, 9, '#8a9a2a'); R(p, 6, 7, 2, 7, '#c0cc4a'); R(p, 7, 2, 2, 4, '#6a7a1a'); R(p, 6, 1, 4, 2, '#8a5a2a'); R(p, 5, 9, 6, 3, '#f4ecc8'); E(p, 8, 10.5, 1.4, 1.2, '#4a7a2a'); },
    spice(p) { R(p, 4, 5, 8, 10, '#dce8ea'); R(p, 5, 8, 6, 6, '#c8501e'); R(p, 5, 7, 6, 1, '#e87a3a'); R(p, 4, 2, 8, 3, '#8a94a0'); p.set(6, 3, '#2a2a34'); p.set(8, 3, '#2a2a34'); p.set(10, 3, '#2a2a34'); },
    chocolate(p) { R(p, 3, 1, 10, 13, '#5a3220'); for (let y = 2; y < 9; y += 3) for (let x = 4; x < 12; x += 3) { R(p, x, y, 2, 2, '#7e4a2e'); p.set(x, y, '#a86e4a'); } R(p, 2, 9, 12, 6, '#c8423a'); R(p, 2, 9, 12, 1, '#e8d0a0'); R(p, 5, 11, 6, 2, '#f2d468'); }
  };
  for (const k in ING) ic('ing_' + k, ING[k]);

  /* ---------- yemekler: tabak / kâse / tava / turta / dilim üstüne renkler ---------- */
  const plate = p => { E(p, 8, 11, 7.6, 3.6, '#b8c4d0'); E(p, 8, 10.4, 7, 3, '#f8fafc'); };
  const bowl = (c, s, t) => p => { Q(p, [[1, 7], [15, 7], [12, 14], [4, 14]], c); Q(p, [[2, 8], [5, 8], [6, 13], [4, 13]], light(c, .25)); R(p, 5, 14, 6, 1, dark(c, .3)); E(p, 8, 7, 7, 2.6, dark(c, .2)); E(p, 8, 7, 6, 2, s); t.forEach((k, i) => R(p, 4 + i * 3, 6 + i % 2, 2, 1, k)); R(p, 6, 2, 1, 2, '#e8eef4'); R(p, 9, 1, 1, 3, '#e8eef4'); };
  const pan = (s, t) => p => { E(p, 7, 9, 6.6, 4.4, '#2e323c'); E(p, 7, 8.6, 5.6, 3.4, s); R(p, 13, 8, 3, 2, '#7a4a2a'); t.forEach((k, i) => E(p, 4 + (i * 3) % 8, 7.6 + (i % 3), 1.6, 1.2, k)); };
  const pie = (crust, fill, top) => p => { Q(p, [[1, 8], [15, 8], [13, 13], [3, 13]], dark(crust, .2)); for (let x = 2; x < 14; x += 3) R(p, x, 9, 1, 4, crust); E(p, 8, 8, 7.2, 3.6, crust); E(p, 8, 7.6, 5.8, 2.5, fill); for (let i = 0; i < 4; i++) R(p, 4 + i * 2, 6 + i % 2 * 2, 2, 1, top); };
  const fishDish = (c, side) => p => { plate(p); Q(p, [[2, 9], [5, 6], [10, 6], [12, 8], [15, 6], [15, 11], [12, 9], [9, 11], [5, 11]], c); R(p, 5, 7, 5, 1, light(c, .4)); p.set(4, 8, '#1a1426'); R(p, 7, 12, 3, 1, side); R(p, 4, 12, 2, 1, '#5aa04a'); };
  const cake = (body, layer, top) => p => { plate(p); Q(p, [[3, 7], [11, 4], [14, 7], [14, 11], [3, 11]], body); R(p, 3, 9, 11, 1, layer); Q(p, [[3, 7], [11, 4], [14, 7]], layer); ball(p, 9, 4, 2, top); };
  const DISH = {
    menemen: pan('#e2603a', ['#f6d84a', '#5aa04a', '#f6d84a', '#fff0b0', '#c83a2a']), tomato_soup: bowl('#f0e4cc', '#d8462e', ['#5aa04a', '#f8d8c0', '#5aa04a']),
    fries(p) { for (let i = 0; i < 6; i++) R(p, 3 + i * 2 - (i > 2 ? 1 : 0), 2 + (i * 5) % 4, 2, 9, i % 2 ? '#f6cc4a' : '#e8b030'); Q(p, [[2, 8], [13, 8], [12, 15], [3, 15]], '#d8423a'); R(p, 5, 10, 5, 3, '#fff0d0'); },
    omelette(p) { plate(p); Q(p, [[2, 9], [6, 5], [12, 6], [14, 10], [8, 12]], '#f2c03a'); L(p, 3, 9, 12, 7, '#ffe48a'); for (const [x, y] of [[6, 8], [9, 9], [11, 8]]) p.set(x, y, '#4a9a3a'); },
    pilaf(p) { plate(p); E(p, 8, 8, 5, 4, '#f6ecca'); for (const [x, y] of [[5, 7], [8, 5], [10, 8], [7, 9], [11, 6]]) R(p, x, y, 2, 1, '#d8b870'); R(p, 7, 3, 2, 2, '#f6d85a'); },
    compote: bowl('#a8d8e8', '#f0b040', ['#d8483a', '#f8e0a0', '#d8483a']),
    baked_potato(p) { plate(p); E(p, 8, 8.5, 6, 3.6, '#a8743a'); Q(p, [[4, 7], [12, 7], [10, 10], [6, 10]], '#fbeeb8'); R(p, 7, 6, 3, 2, '#f6cc3a'); p.set(6, 8, '#4a9a3a'); p.set(10, 8, '#4a9a3a'); },
    baked_fish: fishDish('#c89058', '#f6d83a'), yogurt_eggplant: bowl('#c87848', '#fbf8ee', ['#6a3f90', '#5a9a3a', '#6a3f90']),
    stuffed_pepper(p) { plate(p); for (const x of [2, 8]) { R(p, x, 5, 6, 6, '#4a9a3f'); R(p, x + 1, 5, 1, 6, '#7ac45a'); R(p, x, 4, 6, 2, '#f0dcae'); R(p, x + 2, 3, 2, 2, '#c84a34'); } },
    pumpkin_soup: bowl('#7a9a5a', '#f0902a', ['#fff0d0', '#f8d08a', '#fff0d0']),
    imam(p) { plate(p); Q(p, [[1, 9], [4, 6], [12, 6], [15, 8], [12, 11], [4, 11]], '#4a2a6a'); Q(p, [[4, 8], [12, 7], [12, 9], [5, 10]], '#d85a34'); R(p, 7, 8, 2, 1, '#5aa04a'); p.set(10, 8, '#f8e0a0'); },
    mushroom_pasta(p) { plate(p); E(p, 8, 8, 5.4, 3.6, '#f0cc6a'); for (let i = 0; i < 4; i++) L(p, 4 + i * 2, 10, 6 + i * 2, 5, '#c89a3a'); R(p, 5, 6, 3, 2, '#a8743e'); R(p, 9, 7, 3, 2, '#a8743e'); },
    spinach_pie: pie('#d89a4a', '#4a8a3a', '#e8c06a'),
    pizza(p) { E(p, 8, 8, 7.4, 6.4, '#d0924a'); E(p, 8, 7.8, 6, 5, '#f6cc4a'); for (const [x, y] of [[5, 6], [10, 5], [8, 9], [11, 10], [5, 11]]) E(p, x, y, 1.5, 1.3, '#d0402e'); for (const [x, y] of [[8, 5], [6, 9], [11, 7]]) p.set(x, y, '#3f8f3a'); },
    perch_pan: fishDish('#d8a83a', '#f6d83a'), fish_soup: bowl('#4a7a9a', '#f0d89a', ['#e67a26', '#a8b8c0', '#5aa04a']), trout_butter: fishDish('#b0848a', '#f6d85a'), carp_bake: fishDish('#a87030', '#d8462e'),
    pike_cakes(p) { plate(p); for (const [x, y] of [[5, 9], [11, 9], [8, 6]]) { E(p, x, y, 3.2, 2.2, '#a8682a'); E(p, x, y - .6, 2.6, 1.5, '#d8984a'); } leaf(p, 12, 6); },
    wels_stew: bowl('#8a4a34', '#c8502a', ['#f6e8d0', '#4a9a3a', '#f6e8d0']),
    pancakes(p) { plate(p); for (let i = 0; i < 3; i++) { E(p, 8, 10 - i * 2, 5.6, 2, '#b8783a'); E(p, 8, 9.4 - i * 2, 5.2, 1.5, '#e8b46a'); } R(p, 6, 4, 3, 2, '#f6d85a'); R(p, 11, 5, 1, 5, '#e89a1a'); },
    rice_pudding: bowl('#c87848', '#e8b860', ['#8a4a1e', '#a8602a', '#8a4a1e']),
    corn_bread(p) { plate(p); R(p, 3, 6, 10, 5, '#d89a2a'); R(p, 3, 4, 10, 3, '#f6cc4a'); R(p, 8, 4, 1, 7, '#b87a1a'); p.set(5, 5, '#fff0a0'); p.set(11, 5, '#fff0a0'); },
    apple_pie: pie('#d89a4a', '#e8b050', '#f8dc9a'), strawberry_cake: cake('#fff0dc', '#f28a9a', '#d8303e'),
    souffle(p) { Q(p, [[3, 7], [13, 7], [12, 14], [4, 14]], '#f4f0e8'); for (let x = 4; x < 13; x += 2) R(p, x, 8, 1, 6, '#c8ccd4'); E(p, 8, 6, 5.6, 3.4, '#5a3220'); E(p, 7.5, 5, 3.6, 1.8, '#8a5434'); p.set(6, 4, '#fff'); p.set(9, 5, '#fff'); }
  };
  for (const r of C.recipes) ic('dish_' + r.id, DISH[r.id]);

  /* ---------- içecek ve cafe ---------- */
  const cup = (c, s) => p => { R(p, 3, 6, 8, 7, c); R(p, 4, 7, 2, 5, light(c, .3)); R(p, 11, 7, 3, 1, c); R(p, 13, 8, 1, 3, c); R(p, 11, 11, 3, 1, c); R(p, 3, 5, 8, 2, s); R(p, 1, 13, 12, 2, dark(c, .12)); R(p, 5, 1, 1, 3, '#dfe6ec'); R(p, 8, 0, 1, 4, '#dfe6ec'); };
  ic('drink_tea', p => { Q(p, [[4, 3], [12, 3], [10, 8], [12, 13], [4, 13], [6, 8]], '#c8421e'); R(p, 4, 2, 8, 2, '#f0e8e0'); R(p, 6, 4, 1, 8, '#f08a50'); R(p, 2, 13, 12, 2, '#f4f4f4'); });
  ic('drink_coffee', cup('#f4ece0', '#6a3a1e')); ic('drink_hotchoc', cup('#c8423a', '#f8efe4'));
  ic('drink_lemonade', p => { Q(p, [[4, 4], [12, 4], [11, 15], [5, 15]], '#f6e07a'); R(p, 5, 5, 2, 9, '#fff6c0'); R(p, 9, 0, 2, 7, '#e8483a'); E(p, 12, 5, 2.6, 2.6, '#f2c230'); E(p, 12, 5, 1.4, 1.4, '#fff0a0'); R(p, 7, 8, 2, 2, '#ffffff'); });
  ic('drink_muffin', p => { Q(p, [[4, 9], [12, 9], [11, 15], [5, 15]], '#d8b080'); for (let x = 5; x < 12; x += 2) R(p, x, 9, 1, 6, '#a87a4a'); E(p, 8, 7, 5.6, 4, '#a86a34'); E(p, 7, 6, 3.6, 2, '#c88a4a'); for (const [x, y] of [[5, 7], [9, 5], [10, 8]]) R(p, x, y, 2, 1, '#4a2a5a'); });
  ic('drink_cheesecake', DISH.strawberry_cake);
  ic('farm_coffee', cup('#8a5a3a', '#3a2014'));

  /* ---------- mutfak ---------- */
  ic('farm_stove', p => { R(p, 2, 4, 12, 11, '#d8dce4'); R(p, 2, 4, 12, 2, '#3a404c'); R(p, 3, 8, 10, 6, '#4a5260'); R(p, 4, 9, 8, 3, '#f0903a'); R(p, 4, 6, 2, 1, '#c8423a'); R(p, 10, 6, 2, 1, '#c8423a'); R(p, 5, 1, 6, 3, '#6a7484'); R(p, 11, 2, 3, 1, '#7a4a2a'); });
  ic('farm_oven', p => { R(p, 2, 1, 12, 14, '#b8482e'); for (let y = 2; y < 14; y += 3) R(p, 2, y, 12, 1, '#8a3220'); E(p, 8, 9, 4.6, 4.6, '#2a1a1a'); R(p, 3, 11, 10, 3, '#8a94a0'); E(p, 8, 10, 3, 2.2, '#f0801e'); E(p, 8, 10.6, 1.6, 1.4, '#ffe070'); R(p, 1, 0, 14, 2, '#8a5a2a'); });
  ic('farm_fridge', p => { R(p, 3, 1, 10, 14, '#7ec0c4'); R(p, 4, 2, 3, 12, '#a8dcdc'); R(p, 3, 6, 10, 1, '#3e7c84'); R(p, 10, 3, 1, 2, '#f4f8f8'); R(p, 10, 8, 1, 4, '#f4f8f8'); R(p, 4, 15, 2, 1, '#3a404c'); R(p, 10, 15, 2, 1, '#3a404c'); });
  ic('farm_pans', p => { E(p, 6, 6, 4.8, 4.8, '#2e323c'); E(p, 6, 6, 3.4, 3.4, '#4a5060'); L(p, 9, 9, 14, 14, '#8a5a2a'); L(p, 10, 9, 15, 14, '#6a4420'); R(p, 10, 1, 5, 5, '#8a94a0'); R(p, 9, 1, 7, 1, '#c0c8d0'); });

  /* ---------- kasaba ---------- */
  ic('farm_town', p => { for (const [x, l] of [[4, -2], [8, 0], [12, 2]]) { L(p, 8, 15, x, 5, '#b8842a'); for (let i = 0; i < 4; i++) { R(p, x - 2 + (i % 2), 2 + i * 2, 2, 2, '#f2c23a'); R(p, x + 1 - (i % 2), 2 + i * 2, 2, 2, '#e0a020'); } R(p, x, 0, 1, 3, '#ffe48a'); } R(p, 5, 11, 7, 2, '#c8423a'); });
  ic('farm_bus', p => { R(p, 1, 3, 14, 9, '#e8a83a'); R(p, 1, 3, 14, 1, '#fff0c0'); R(p, 1, 9, 14, 1, '#f4f0e4'); for (const x of [2, 6, 10]) R(p, x, 5, 3, 3, '#a8dcf0'); E(p, 4, 13, 2, 2, '#2a2a34'); E(p, 12, 13, 2, 2, '#2a2a34'); p.set(4, 13, '#c0c8d0'); p.set(12, 13, '#c0c8d0'); });
  ic('farm_basket', p => { L(p, 2, 8, 5, 2, '#8a5a2a'); L(p, 13, 8, 10, 2, '#8a5a2a'); R(p, 5, 1, 6, 1, '#8a5a2a'); ball(p, 5, 7, 2.6, '#dc4632'); ball(p, 11, 7, 2.6, '#6aae4a'); ball(p, 8, 6, 2.6, '#f2b830'); Q(p, [[1, 8], [15, 8], [13, 15], [3, 15]], '#c89050'); for (let x = 3; x < 14; x += 3) R(p, x, 9, 1, 6, '#8a5a2a'); R(p, 1, 8, 14, 1, '#e8b878'); });
  ic('farm_milk', ING.milk); ic('farm_flour', ING.flour); ic('farm_apple', ING.apple); ic('farm_egg', ING.egg);
  ic('farm_flower', p => { L(p, 8, 9, 8, 15, '#4a8a3a'); leaf(p, 9, 12); for (let a = 0; a < 6; a++) E(p, 8 + Math.cos(a) * 3.4, 6 + Math.sin(a) * 3.4, 2, 2, '#f2708a'); E(p, 8, 6, 2, 2, '#f6d03a'); });
  ic('farm_cookbook', p => { R(p, 2, 2, 12, 12, '#a8382e'); R(p, 3, 3, 10, 10, '#cc5442'); R(p, 2, 2, 2, 12, '#7a2620'); R(p, 3, 14, 11, 1, '#f0e8d0'); E(p, 9, 6, 2.6, 1.8, '#fff'); R(p, 7, 7, 4, 3, '#fff'); });
  ic('farm_board', p => { R(p, 3, 9, 2, 7, '#6a4420'); R(p, 11, 9, 2, 7, '#6a4420'); R(p, 1, 2, 14, 9, '#a8743e'); R(p, 2, 3, 6, 6, '#fff4d8'); R(p, 9, 4, 5, 5, '#ffe08a'); R(p, 3, 5, 4, 1, '#8a7a6a'); R(p, 3, 7, 3, 1, '#8a7a6a'); p.set(5, 3, '#d8423a'); p.set(11, 4, '#4f86c6'); });
  ic('farm_ticket', p => { Q(p, [[1, 6], [12, 2], [15, 9], [4, 13]], '#e8483a'); Q(p, [[2, 7], [12, 3], [14, 8], [5, 12]], '#f6d04a'); L(p, 5, 6, 7, 11, '#c8801a'); R(p, 8, 6, 3, 3, '#e8483a'); });
  ic('farm_sprout', p => { E(p, 8, 14, 6.5, 2.4, '#6a4428'); L(p, 8, 13, 8, 6, '#4a9a3a'); Q(p, [[8, 8], [2, 6], [3, 3], [7, 4]], '#6abe4a'); Q(p, [[8, 7], [14, 5], [13, 1], [9, 3]], '#8ad860'); });
  ic('farm_cow', p => { R(p, 4, 3, 8, 8, '#f8f4ec'); R(p, 4, 3, 3, 5, '#3a3034'); R(p, 1, 4, 3, 2, '#3a3034'); R(p, 12, 4, 3, 2, '#f8f4ec'); R(p, 3, 1, 1, 3, '#d8c8a0'); R(p, 12, 1, 1, 3, '#d8c8a0'); R(p, 3, 10, 10, 5, '#f2a8a8'); R(p, 5, 12, 1, 2, '#a85a5a'); R(p, 10, 12, 1, 2, '#a85a5a'); p.set(6, 6, '#fff'); p.set(10, 6, '#1a1426'); });
  ic('farm_mole', p => { E(p, 8, 13, 7, 2.8, '#6a4428'); E(p, 8, 8, 4.8, 5.6, '#5a4a52'); E(p, 8, 10, 3, 2.4, '#d8b8a8'); R(p, 7, 8, 2, 2, '#f2808a'); p.set(6, 6, '#fff'); p.set(10, 6, '#fff'); R(p, 1, 12, 14, 3, '#8a5a34'); R(p, 3, 11, 2, 2, '#f0b8a8'); R(p, 11, 11, 2, 2, '#f0b8a8'); });
  ic('farm_tractor', p => { R(p, 6, 6, 9, 4, '#c8362c'); R(p, 2, 1, 6, 2, '#a02a22'); R(p, 3, 3, 1, 4, '#a02a22'); R(p, 7, 3, 1, 4, '#a02a22'); R(p, 2, 6, 6, 4, '#e0503e'); R(p, 12, 2, 1, 4, '#4a4a54'); E(p, 5, 11, 4, 4, '#2a2a34'); E(p, 5, 11, 1.8, 1.8, '#f2c23a'); E(p, 13, 13, 2.2, 2.2, '#2a2a34'); p.set(13, 13, '#f2c23a'); });
  ic('farm_lake', p => { R(p, 0, 7, 16, 8, '#3a9ab8'); R(p, 0, 7, 16, 1, '#a8e8f0'); R(p, 2, 10, 5, 1, '#8adae8'); R(p, 9, 12, 5, 1, '#8adae8'); L(p, 12, 9, 12, 1, '#5a8a3a'); L(p, 14, 9, 14, 3, '#5a8a3a'); R(p, 11, 1, 2, 4, '#7a4a22'); R(p, 14, 3, 1, 3, '#7a4a22'); R(p, 0, 5, 8, 2, '#a8743e'); R(p, 1, 7, 1, 4, '#6a4420'); R(p, 6, 7, 1, 4, '#6a4420'); });
  ic('farm_tins', p => { for (const [x, y] of [[2, 10], [6, 10], [10, 10], [4, 5], [8, 5], [6, 0]]) { R(p, x, y, 4, 5, '#c8d0d8'); R(p, x, y + 1, 4, 3, y === 5 ? '#4f86c6' : '#d8483a'); R(p, x, y, 1, 5, '#eef2f6'); } });

  /* ---------- dekor (32×32) ---------- */
  const D = {
    farm_wreath(p) { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = 11 + ihash(i, 1, 2) * 3 - 1; R(p, 16 + Math.cos(a) * r - 1, 15 + Math.sin(a) * r - 1, 3, 3, ['#d8a03a', '#f2c65a', '#b87a24'][i % 3]); } for (const [x, y, c] of [[7, 22, '#d8462e'], [11, 26, '#f2902a'], [21, 26, '#d8462e'], [25, 21, '#6a9a4a']]) E(p, x, y, 2.6, 2.6, c); Q(p, [[16, 25], [9, 21], [10, 29]], '#b83a34'); Q(p, [[16, 25], [23, 21], [22, 29]], '#d85448'); R(p, 14, 23, 4, 4, '#f0e0b8'); },
    farm_scarecrow(p) { R(p, 15, 12, 2, 19, '#7a4a22'); R(p, 4, 14, 24, 2, '#8a5a2a'); Q(p, [[8, 13], [24, 13], [22, 25], [10, 25]], '#c84a3a'); for (let y = 14; y < 25; y += 3) R(p, 10, y, 13, 1, '#8e2f2b'); R(p, 2, 13, 4, 4, '#f2c65a'); R(p, 26, 13, 4, 4, '#f2c65a'); E(p, 16, 8, 4.6, 4.4, '#e8cf9a'); p.set(14, 8, '#3a2a22'); p.set(18, 8, '#3a2a22'); R(p, 14, 10, 5, 1, '#8a4a2a'); R(p, 9, 4, 14, 2, '#c89a3a'); R(p, 12, 1, 8, 4, '#e0b850'); },
    farm_jams(p) { for (const [x, c, h] of [[2, '#c8303e', 13], [12, '#e8901e', 16], [22, '#7a3a8a', 13]]) { R(p, x, 31 - h, 8, h, c); R(p, x + 1, 32 - h, 2, h - 2, light(c, .4)); R(p, x, 28 - h, 8, 3, '#e8d8b0'); R(p, x, 30 - h, 8, 1, '#c84a3a'); R(p, x + 1, 23, 6, 4, '#fff4d8'); } },
    farm_rooster(p) { E(p, 15, 19, 8, 7, '#b86a2a'); E(p, 14, 18, 6, 5, '#e0963e'); Q(p, [[21, 16], [28, 5], [30, 14], [24, 22]], '#2e6a5a'); Q(p, [[22, 16], [26, 9], [27, 16]], '#4a9a7a'); E(p, 9, 10, 4, 5, '#e0963e'); R(p, 6, 3, 7, 3, '#d8302a'); R(p, 7, 2, 1, 2, '#d8302a'); R(p, 10, 1, 1, 3, '#d8302a'); R(p, 3, 10, 3, 2, '#f2c230'); R(p, 5, 13, 2, 3, '#d8302a'); p.set(8, 9, '#1a1426'); R(p, 12, 26, 2, 4, '#d8a020'); R(p, 17, 26, 2, 4, '#d8a020'); R(p, 8, 30, 15, 2, '#7a4a22'); },
    farm_fruitbowl(p) { E(p, 9, 16, 5, 5, '#d23a34'); E(p, 22, 16, 5, 5, '#6aae4a'); E(p, 16, 13, 5, 5, '#f2902a'); Q(p, [[12, 13], [20, 7], [25, 9], [17, 15]], '#f6d83a'); R(p, 7, 13, 2, 2, '#ff9a88'); Q(p, [[2, 19], [30, 19], [24, 30], [8, 30]], '#4f86a6'); R(p, 2, 19, 28, 2, '#8ac0d8'); for (let x = 7; x < 26; x += 5) R(p, x, 24, 2, 2, '#f0f4f0'); R(p, 9, 30, 14, 2, '#36627e'); },
    farm_pitcher(p) { Q(p, [[9, 10], [21, 10], [24, 20], [22, 31], [8, 31], [6, 20]], '#e8e2d2'); R(p, 8, 14, 3, 14, '#ffffff'); R(p, 8, 19, 15, 3, '#4f86c6'); R(p, 24, 13, 4, 2, '#e8e2d2'); R(p, 27, 14, 2, 9, '#e8e2d2'); R(p, 23, 22, 5, 2, '#e8e2d2'); L(p, 12, 10, 8, 2, '#4a8a3a'); L(p, 15, 10, 16, 1, '#4a8a3a'); L(p, 18, 10, 23, 3, '#4a8a3a'); for (const [x, y] of [[8, 3], [16, 2], [23, 4]]) { E(p, x, y, 3, 2.4, '#ffffff'); p.set(x, y, '#f2c230'); } },
    farm_curtainbell(p) { R(p, 15, 0, 1, 9, '#8a5a2a'); Q(p, [[11, 9], [20, 9], [23, 22], [8, 22]], '#d8a030'); Q(p, [[12, 10], [15, 10], [13, 21], [10, 21]], '#ffe08a'); R(p, 7, 21, 18, 3, '#b87a1a'); E(p, 16, 26, 2.4, 2.4, '#7a4a22'); R(p, 10, 6, 11, 3, '#c83a3a'); },
    farm_recipeboard(p) { R(p, 1, 3, 30, 26, '#8a5a2a'); R(p, 3, 5, 26, 22, '#2e4a42'); R(p, 6, 8, 14, 1, '#e8f0e8'); for (let y = 12; y < 24; y += 3) { R(p, 6, y, 2, 1, '#f2c230'); R(p, 10, y, 8 + (y * 5) % 6, 1, '#c8d8d0'); } E(p, 23, 20, 4, 3, '#e8f0e8'); E(p, 23, 20, 2.6, 1.8, '#d8683a'); },
    farm_sunflower(p) { L(p, 16, 22, 16, 10, '#4a8a3a'); L(p, 17, 22, 17, 10, '#3a7230'); Q(p, [[16, 18], [7, 14], [9, 19]], '#5aa04a'); Q(p, [[17, 19], [26, 15], [24, 20]], '#5aa04a'); for (let i = 0; i < 12; i++) E(p, 16 + Math.cos(i * .524) * 6.5, 8 + Math.sin(i * .524) * 6, 2.4, 2.4, i % 2 ? '#f6c81e' : '#e8a41a'); E(p, 16, 8, 4, 3.8, '#6a3a1a'); E(p, 15, 7, 2, 1.6, '#8a5428'); Q(p, [[9, 22], [23, 22], [21, 32], [11, 32]], '#c8643a'); R(p, 8, 21, 16, 3, '#e08454'); },
    farm_lavender(p) { for (let i = 0; i < 7; i++) { const x = 7 + i * 3; L(p, 16, 23, x, 8, '#6a9a5a'); for (let j = 0; j < 4; j++) R(p, x - 1 + j % 2, 3 + j * 2 + i % 2 * 2, 2, 2, j % 2 ? '#a888e0' : '#8060c0'); } R(p, 8, 21, 17, 11, '#e0d4c0'); R(p, 8, 21, 17, 2, '#fff6e4'); R(p, 8, 26, 17, 2, '#8060c0'); },
    farm_tulips(p) { for (const [x, c] of [[8, '#e8485a'], [13, '#f6c83a'], [18, '#f28ab0'], [23, '#e8485a']]) { L(p, 16, 20, x, 8, '#4a8a3a'); Q(p, [[x - 3, 3], [x, 5], [x + 3, 3], [x + 2, 9], [x - 2, 9]], c); R(p, x - 2, 5, 1, 3, light(c, .4)); } Q(p, [[10, 17], [22, 17], [24, 27], [20, 32], [12, 32], [8, 27]], '#5aa0b8'); R(p, 11, 19, 2, 11, '#a8dce8'); },
    farm_cactus(p) { R(p, 13, 5, 7, 17, '#4a9a5a'); R(p, 14, 5, 2, 17, '#7ac47a'); R(p, 6, 11, 4, 6, '#4a9a5a'); R(p, 8, 15, 6, 3, '#4a9a5a'); R(p, 23, 8, 4, 6, '#4a9a5a'); R(p, 19, 12, 6, 3, '#4a9a5a'); for (let y = 7; y < 21; y += 3) { p.set(17, y, '#f8f8e0'); p.set(15, y + 1, '#f8f8e0'); } E(p, 16, 4, 3, 2, '#f2708a'); Q(p, [[9, 22], [24, 22], [21, 32], [12, 32]], '#e0a04a'); R(p, 8, 21, 17, 3, '#f6c87a'); R(p, 11, 27, 11, 1, '#c84a3a'); },
    farm_dryflowers(p) { for (let i = 0; i < 9; i++) { const x = 4 + i * 3; L(p, 16, 9, x, 24, '#8a7a4a'); E(p, x, 25 + (i * 3) % 4, 2.2, 2.6, ['#d88a9a', '#e8c06a', '#a890c8', '#e8e0c8'][i % 4]); } R(p, 12, 9, 8, 4, '#b8483a'); R(p, 15, 0, 1, 9, '#8a5a2a'); },
    farm_pressed(p) { R(p, 1, 2, 30, 28, '#a8743e'); R(p, 3, 4, 26, 24, '#fbf4e0'); L(p, 16, 25, 16, 9, '#6a9a5a'); for (const [x, y, c] of [[16, 8, '#e88a5a'], [9, 14, '#8a70c0'], [23, 14, '#e8b83a']]) { L(p, 16, 20, x, y, '#6a9a5a'); for (let a = 0; a < 5; a++) E(p, x + Math.cos(a * 1.257) * 3, y + Math.sin(a * 1.257) * 3, 1.8, 1.8, c); p.set(x, y, '#fff'); } },
    farm_duck(p) { E(p, 17, 22, 11, 7, '#e0b01a'); E(p, 16, 21, 9.6, 5.6, '#f8d43a'); E(p, 10, 11, 6.4, 6, '#f8d43a'); R(p, 1, 11, 6, 3, '#f0803a'); R(p, 8, 9, 2, 3, '#1a1426'); p.set(8, 9, '#fff'); E(p, 20, 20, 5, 3, '#e8b820'); Q(p, [[25, 18], [31, 12], [30, 20]], '#f8d43a'); R(p, 6, 29, 22, 2, '#6ac0e0'); },
    farm_balloon(p) { E(p, 16, 11, 10, 11, '#d8423a', (x) => ['#d8423a', '#f6d84a', '#4f9ac6'][Math.floor((x - 6) / 3.4) % 3]); L(p, 9, 19, 13, 26, '#8a5a2a'); L(p, 23, 19, 19, 26, '#8a5a2a'); R(p, 12, 26, 8, 6, '#b87a3a'); R(p, 12, 26, 8, 1, '#e8b878'); R(p, 9, 5, 3, 3, '#ffd0c0'); },
    farm_tractor_model(p) { R(p, 1, 28, 30, 4, '#7a4a28'); R(p, 1, 28, 30, 1, '#b87a3a'); R(p, 13, 13, 15, 8, '#c8362c'); R(p, 13, 13, 15, 2, '#f0705a'); R(p, 4, 5, 12, 2, '#a02a22'); R(p, 5, 7, 2, 9, '#a02a22'); R(p, 14, 7, 1, 7, '#a02a22'); R(p, 4, 14, 11, 7, '#e0503e'); R(p, 23, 6, 2, 7, '#4a4a54'); E(p, 9, 21, 7, 7, '#2a2a34'); E(p, 9, 21, 3.4, 3.4, '#f2c23a'); E(p, 25, 24, 4, 4, '#2a2a34'); E(p, 25, 24, 1.8, 1.8, '#f2c23a'); },
    farm_goldwheat(p) { R(p, 1, 1, 30, 30, '#8a5a1a'); R(p, 2, 2, 28, 28, '#e8b83a'); R(p, 4, 4, 24, 24, '#5a2434'); for (const [x, d] of [[10, -1], [16, 0], [22, 1]]) { L(p, 16, 26, x, 9, '#f2c23a'); for (let i = 0; i < 5; i++) { R(p, x - 3 + (i % 2), 6 + i * 3, 3, 2, '#ffe07a'); R(p, x + 1 - (i % 2), 6 + i * 3, 3, 2, '#d89a1e'); } } R(p, 11, 21, 11, 3, '#c8d0e0'); }
  };
  for (const d of C.decor) ic('decor_' + d.id, D[d.id], 32, 32);

  /* ---------- şapkalar ---------- */
  const sil = (rows, pal) => P => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) P(x + 2, y, pal[ch]); }));
  const HAT = {
    farm_cowboy: sil(['....bb.bb....', '...bbbbbbb...', '...bbbbbbb...', 'd..rrrrrrr..d', 'dbbbbbbbbbbbd', '.dd.......dd.'], { b: '#a8693a', d: '#74431f', r: '#e8c26a' }),
    farm_strawbow: sil(['.............', '...ssssssS...', '..sSsSsSsSs..', '..ggggggggGg.', 'SsSsSsSsSsSgG', '.S........Sg.'], { s: '#f0d880', S: '#cfaa4c', g: '#3f8a5a', G: '#62b47a' }),
    farm_sunhat: sil(['.............', '...wwwwwww...', '..wwwwwwwww..', '..ppppppppy..', 'wwwwwwwwwyoyw', 'vv........y.v'], { w: '#fbf4e4', v: '#d8c8aa', p: '#f090a8', y: '#f6c81e', o: '#7a4420' }),
    farm_bluebandana: sil(['.............', '.............', '...bbbbbbb...', '..bwbbwbbwb..', '.dbbbbbbbbb..', 'd.d..........'], { b: '#3a6ab8', d: '#28488a', w: '#eef4ff' }),
    farm_cornhat: sil(['.....yYy.....', '...gyYyYyg...', '..gGyYyYyGg..', '..gGYyYyYGg..', '..GggggggggG.', '.............'], { y: '#f8d43a', Y: '#d89c1e', g: '#4a9a3a', G: '#70bc4a' })
  };
  const WIDE = { farm_cowboy: ['#a8693a', '#74431f', '#e8c26a'], farm_strawbow: ['#f0d880', '#cfaa4c', '#3f8a5a'], farm_sunhat: ['#fbf4e4', '#d8c8aa', '#f090a8'] };
  const PORT = {
    farm_bluebandana(p) { Q(p, [[8, 13], [10, 5], [20, 2], [30, 5], [32, 13]], '#3a6ab8'); R(p, 8, 11, 25, 2, '#28488a'); for (const [x, y] of [[13, 7], [20, 5], [27, 8], [17, 9], [24, 10]]) R(p, x, y, 2, 1, '#eef4ff'); Q(p, [[8, 11], [2, 9], [3, 15]], '#28488a'); },
    farm_cornhat(p) { Q(p, [[11, 12], [13, 3], [20, 0], [27, 3], [29, 12]], '#f8d43a'); for (let y = 2; y < 12; y += 2) for (let x = 13 + y % 4 / 2; x < 28; x += 3) p.set(x, y, '#c8881a'); Q(p, [[6, 13], [8, 2], [15, 13]], '#4a9a3a'); Q(p, [[34, 13], [32, 2], [25, 13]], '#70bc4a'); R(p, 7, 11, 26, 2, '#4a9a3a'); }
  };
  for (const id in WIDE) PORT[id] = p => {
    const [c, d, b] = WIDE[id]; E(p, 20, 11, 19, 3.4, d); E(p, 20, 10.4, 18.4, 2.8, c); Q(p, [[10, 10], [12, 2], [17, 1], [20, 3], [23, 1], [28, 2], [30, 10]], c); R(p, 11, 7, 19, 3, b); R(p, 13, 3, 3, 3, light(c, .35));
    if (id === 'farm_strawbow') { Q(p, [[28, 8], [36, 4], [35, 11]], '#62b47a'); Q(p, [[28, 8], [33, 15], [36, 12]], b); }
    if (id === 'farm_sunhat') { E(p, 28, 8, 4, 4, '#f6c81e'); E(p, 28, 8, 1.8, 1.8, '#7a4420'); }
  };
  { const _dh = drawHat; drawHat = function (pb, id, ox, oy) { const f = HAT[id]; return f ? f((x, y, c) => pb.set(ox + x - .5 | 0, oy + y, c)) : _dh(pb, id, ox, oy); }; }
  { const _pp = portraitPB; portraitPB = function (look) { const pb = _pp(look), f = PORT[look.hat]; if (f) { f(pb); pb.outline(null, .55); } return pb; }; }
  ic('farm_cowboy', p => HAT.farm_cowboy((x, y, c) => p.set(x - 1, y + 5, c)));

  // Tek terzi katmanı hem hareketli figüre hem de dükkân portresine uygulanır.
  const maple='#974a33', navy='#254152', ivory='#fff0c7', jade='#267564', brass='#fbc14b', pink='#dc5663';
  const badges={
    rosa:[jade,'#eb5532'],oscar:['#376586',ivory],chloe:['#873d32',ivory],bruno:['#433543',brass],
    stella:['#97412f','#9fd3c9'],iris:['#df7182',ivory],felix:[navy,brass],otto:['#876344',ivory],
    luna:['#672944',brass],martin:[jade,brass]
  };
  const jobs=new WeakMap(Object.entries(C.npcs).map(([name,n])=>[n.look.outfit,name]));
  const rosette=(p,x,y,c)=>{for(const d of [-1,1]){E(p,x+2*d,y,2,2,c);E(p,x,y+2*d,2,2,c);}E(p,x,y,1.6,1.6,brass);};
  const suits={
    farm_gingham:['#345783',ivory],farm_overalls:['#315747',brass],farm_floral:[pink,'#fff9dd'],
    farm_knitvest:['#7a402f','#ecb870'],farm_denim:['#26456d','#99c0d2'],farm_champion:['#a72d3b',brass]
  };
  const hatLines={
    farm_cowboy:['#71381f','#ffda73'],farm_strawbow:['#be7f35','#fff6bd'],farm_sunhat:['#df8667',ivory],
    farm_bluebandana:['#22477a','#a4e3eb'],farm_cornhat:['#348060','#fff3b5']
  };
  for(const k in HAT){
    const old=HAT[k],original=PORT[k],[a,b]=hatLines[k];
    HAT[k]=P=>{
      old(P);
      if(k==='farm_cornhat'){P(8,2,b);P(9,3,b);P(7,4,brass);P(4,3,a);P(11,4,a);}
      else if(k==='farm_bluebandana'){P(4,6,a);P(3,7,b);P(11,2,b);P(8,4,b);}
      else{for(let j=3;j<14;j++)P(j,5,a);P(4,4,b);P(5,4,b);P(6,1,b);P(7,1,b);P(10,3,brass);}
    };
    PORT[k]=p=>{
      original(p);
      if(k==='farm_cornhat'){
        for(let j=0;j<4;j++){R(p,16+j*2,3+j%2*2,1,3,b);L(p,10+j,5,14+j,10,j%2?a:jade);}
      }else if(k==='farm_bluebandana'){
        for(let x=12;x<31;x+=6){L(p,x,5,x+2,7,b);L(p,x+2,7,x+4,5,b);}R(p,10,10,17,1,a);
      }else{
        for(let j=4;j<=34;j+=3)R(p,j,10,2,1,j%2?b:a);
        R(p,12,5,9,1,b);
        if(k==='farm_cowboy'){R(p,15,7,10,2,a);R(p,20,6,4,4,b);R(p,21,7,2,2,jade);}
        if(k==='farm_strawbow')R(p,27,7,4,3,brass);
        if(k==='farm_sunhat')rosette(p,28,8,brass);
      }
    };
  }
  function cloth(p,l,y){
    const name=jobs.get(l.outfit),id=l.outfit,dye=badges[name]||suits[id];if(!dye)return;
    const [a,b]=dye;
    R(p,6,14+y,2,1,b);R(p,7,15+y,2,1,a);R(p,6,19,3,2,a);p.set(7,19,b);
    if(name){
      if(name==='felix'){R(p,7,6+y,6,1,navy);p.set(9,6+y,ivory);p.set(7,17,brass);}
      if(name==='luna'||name==='iris'||name==='chloe'){R(p,5,4+y,2,2,b);p.set(6,5+y,pink);p.set(5,9+y,brass);}
      if(name==='martin'||name==='bruno'){R(p,6,16,1,5,maple);R(p,7,16,1,3,'#aac0b5');}
      if(name==='otto'||name==='oscar')R(p,5,21,7,1,a);
      if(name==='stella'||name==='rosa'){R(p,6,15+y,4,1,a);R(p,6,16+y,1,2,b);}
    }else{
      R(p,5,21,7,1,a);R(p,10,21,2,1,b);
      R(p,6,17,2,1,b);
      if(id==='farm_overalls'||id==='farm_denim'){R(p,6,16,1,5,a);R(p,7,16,1,5,b);R(p,5,18,4,2,a);p.set(6,18,brass);}
      if(id==='farm_gingham'){R(p,6,15,1,6,a);R(p,5,18,6,1,a);p.set(6,18,b);}
      if(id==='farm_knitvest')for(let j=0;j<3;j++){p.set(6,15+j*2,b);p.set(7,16+j*2,b);}
      if(id==='farm_floral'){R(p,5,16,3,1,pink);R(p,6,15,1,3,pink);p.set(6,16,brass);R(p,5,20,7,1,jade);}
      if(id==='farm_champion'){L(p,5,14,11,20,a);L(p,5,15,10,20,ivory);R(p,5,16,3,3,brass);p.set(6,17,a);}
    }
  }
  function portraitTrim(p,l){
    const name=jobs.get(l.outfit),id=l.outfit,dye=badges[name]||suits[id];if(!dye)return;
    const [a,b]=dye;
    for(const d of [-1,1]){
      const x=20+d*7;L(p,x,32,20,37,a);L(p,x+d,32,20+d,38,b);
      if(name==='oscar'||name==='martin'||name==='bruno'||id==='farm_overalls'){
        R(p,x-1,32,4,8,a);R(p,x,32,1,8,b);R(p,x,35,2,2,brass);
      }
    }
    if(name==='felix'){
      for(const x of [16,25]){for(let i=0;i<30;i++)p.set(x+Math.round(Math.cos(i*.21)*4),18+Math.round(Math.sin(i*.21)*4),navy);R(p,x-2,16,2,1,ivory);}
      R(p,19,17,3,1,navy);R(p,12,35,3,5,maple);R(p,15,36,2,4,ivory);
    }
    if(name==='otto'||name==='stella'||name==='bruno'){R(p,12,32,16,2,a);Q(p,[[14,33],[26,33],[21,38]],a);R(p,20,35,2,2,b);}
    if(name==='iris'||name==='chloe'||name==='rosa'||name==='luna'){rosette(p,10,12,name==='iris'?ivory:name==='luna'?brass:pink);R(p,10,21,2,3,brass);}
    if(name==='luna'||name==='martin'||name==='stella')rosette(p,28,36,b);
    if(name==='chloe'){R(p,12,35,5,3,ivory);R(p,17,35,2,2,ivory);R(p,13,35,3,1,maple);}
    if(id==='farm_gingham'||id==='farm_denim')for(let x=9;x<32;x+=5)R(p,x,35,1,5,a);
    if(id==='farm_floral'){rosette(p,10,36,pink);rosette(p,28,35,ivory);}
    if(id==='farm_knitvest')for(let i=0;i<5;i++){L(p,9+i*4,36,11+i*4,39,b);L(p,11+i*4,39,13+i*4,36,b);}
    if(id==='farm_champion'){R(p,17,34,7,6,a);E(p,20,37,3,3,brass);p.set(19,36,ivory);}
  }
  Object.assign(Tailor,{farmCloth:cloth,farmPortrait:portraitTrim});

  // Küçük ürünler. Boya yalnızca dolu piksellerde çalışır. Palet dönüşümü ilk kullanımda saklanır.
  const deep='#283948', copper='#a44030',vanilla='#fff2d4',butter='#ffc759',herb='#39764d';
  function paint(p){
    const memo=new Map();
    for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++){
      const v=p.get(x,y);if(!v)continue;
      const k=(!p.has(x,y+1)?-2:!p.has(x+1,y)?-1:!p.has(x,y-1)?2:!p.has(x-1,y)?1:0);
      if(!k)continue;
      const id=v*8+k;let c=memo.get(id);
      if(c==null){c=U32(k<0?dark(u32hex(v),-.155*k):light(u32hex(v),.11*k));memo.set(id,c);}
      p.set(x,y,c);
    }
  }
  const ornaments={
    wreath(p){for(let j=0;j<9;j++){let x=16+11*Math.cos(j*.7),y=16+11*Math.sin(j*.7);E(p,x,y,1.5,1.5,copper);p.set(x-1,y,vanilla);}R(p,14,24,4,4,butter);},
    scarecrow(p){for(let y=14;y<24;y+=4)R(p,11,y,10,1,butter);R(p,12,17,8,8,deep);R(p,14,18,4,3,'#6294a8');R(p,12,5,8,2,copper);},
    jams(p){for(let x of [3,13,23]){R(p,x,22,6,5,vanilla);R(p,x+2,23,2,3,x===3?copper:herb);R(p,x,19,1,10,'#f8ba7a');}},
    rooster(p){for(let j=0;j<3;j++)L(p,20,18+j,27,8+4*j,j%2?deep:herb);E(p,13,19,4,3,'#e39230');R(p,10,19,5,1,vanilla);},
    fruitbowl(p){R(p,5,22,22,2,deep);for(let j=0;j<5;j++)R(p,7+j*4,24,2,2,vanilla);L(p,8,11,4,8,herb);},
    pitcher(p){for(let j=0;j<3;j++){L(p,9+j*4,23,11+j*4,25,deep);L(p,11+j*4,25,13+j*4,23,deep);}R(p,9,28,13,2,'#4a8c98');},
    curtainbell(p){Q(p,[[8,3],[22,9],[23,2],[8,9]],copper);R(p,14,4,4,4,butter);R(p,10,19,13,2,'#aa592b');},
    recipeboard(p){R(p,3,3,26,2,'#da914d');R(p,19,15,9,11,vanilla);R(p,21,17,5,1,herb);R(p,21,20,3,1,maple);R(p,22,14,2,3,copper);},
    sunflower(p){for(let i=0;i<6;i++)p.set(14+i,10+i%2,butter);L(p,15,20,7,15,herb);},
    lavender(p){for(let j=0;j<6;j++)R(p,7+j*3,6+j%3,2,2,'#e8b4e5');},
    tulips(p){for(let j=0;j<4;j++)R(p,7+5*j,7,1,3,vanilla);},
    cactus(p){E(p,17,4,4,3,pink);p.set(16,3,vanilla);for(let j=0;j<5;j++)R(p,14+j%2*3,9+j*2,2,1,'#bae389');},
    dryflowers(p){Q(p,[[9,8],[22,14],[23,7],[9,14]],jade);R(p,15,9,3,4,butter);},
    pressed(p){for(const x of [3,26])for(const y of [4,26])R(p,x,y,3,2,butter);R(p,12,23,8,2,'#dbb26a');},
    duck(p){E(p,20,21,6,4,'#ed9a24');R(p,16,19,7,2,butter);R(p,8,9,1,1,vanilla);R(p,9,16,10,2,copper);},
    balloon(p){L(p,7,14,25,14,vanilla);for(let x=8;x<26;x+=4)R(p,x,15,2,2,vanilla);R(p,13,26,7,2,deep);},
    tractor_model(p){R(p,15,14,12,2,butter);R(p,24,7,2,6,deep);for(let j=0;j<3;j++)R(p,21+j*2,17,1,3,deep);R(p,7,8,6,4,'#9ececf');},
    goldwheat(p){for(const x of [3,26])for(const y of [3,26]){R(p,x,y,3,3,'#b96a24');p.set(x+1,y+1,vanilla);}R(p,10,26,12,2,butter);R(p,15,21,3,4,copper);}
  };
  const finishIcon={
    farm_oven(p){R(p,2,3,12,1,butter);R(p,4,12,9,2,deep);R(p,7,10,3,2,butter);},
    farm_stove(p){for(let x=4;x<14;x+=3)R(p,x,6,2,1,copper);R(p,5,9,6,1,vanilla);},
    farm_fridge(p){R(p,5,9,3,4,vanilla);R(p,6,9,1,2,copper);R(p,5,3,5,1,vanilla);},
    farm_pans(p){R(p,3,4,3,1,vanilla);R(p,9,10,2,2,butter);R(p,13,13,2,2,copper);},
    farm_bus(p){R(p,2,10,12,1,vanilla);R(p,1,8,2,2,copper);R(p,12,8,3,2,butter);},
    farm_board(p){R(p,8,4,5,6,vanilla);R(p,9,5,1,1,copper);R(p,9,7,3,1,maple);},
    farm_ticket(p){R(p,6,7,4,3,butter);R(p,7,6,2,5,vanilla);},
    farm_mole(p){R(p,5,8,1,1,vanilla);R(p,10,8,1,1,vanilla);R(p,6,10,4,2,pink);},
    farm_tractor(p){for(const [x,y] of [[5,11],[12,12]]){E(p,x,y,2,2,deep);p.set(x,y,butter);}R(p,3,4,4,3,'#a8dadc');R(p,9,7,5,1,butter);},
    farm_flower(p){R(p,6,5,3,3,butter);R(p,6,5,2,1,vanilla);},
    farm_lake(p){R(p,1,11,6,1,'#9fe8ce');Q(p,[[10,6],[10,11],[14,11]],vanilla);R(p,9,12,6,1,maple);},
    farm_tins(p){for(let i of [3,7,11])R(p,i,11,1,2,vanilla);},
    farm_cow(p){R(p,6,12,4,2,copper);R(p,7,13,2,2,butter);},
    farm_basket(p){for(let j=0;j<3;j++)R(p,4+j*3,11+j%2,2,1,butter);},
    farm_sprout(p){R(p,4,12,5,1,'#f1a457');p.set(11,4,vanilla);},
    farm_town(p){R(p,4,11,8,2,copper);R(p,7,10,2,4,butter);},
    farm_coffee(p){R(p,3,13,11,1,vanilla);R(p,6,9,2,2,butter);},
    ing_milk(p){R(p,5,8,6,4,'#418097');R(p,7,9,2,2,vanilla);},
    ing_potato(p){R(p,4,7,2,1,vanilla);p.set(10,10,'#854521');},
    ing_carrot(p){R(p,7,7,3,1,'#ffcc65');R(p,6,10,2,1,'#be5224');},
    ing_onion(p){L(p,5,8,6,12,'#efad76');R(p,7,5,2,2,butter);},
    ing_tomato(p){E(p,5,7,1,1,'#ffbe7d');L(p,8,4,11,6,herb);},
    ing_honey(p){R(p,5,8,6,4,vanilla);R(p,7,9,3,2,'#c57924');},
    ing_cheese(p){E(p,7,10,1,1,'#bf6724');R(p,11,7,2,1,'#f9f3bb');},
    ing_egg(p){R(p,4,7,2,2,vanilla);R(p,9,5,2,2,vanilla);},
    ing_apple(p){R(p,4,7,2,1,'#ffbc87');R(p,10,2,3,1,herb);},
    drink_lemonade(p){E(p,10,5,3,3,'#edb331');E(p,10,5,2,2,'#fff7a7');p.set(10,5,'#c68a2a');},
    drink_muffin(p){R(p,5,5,3,1,vanilla);R(p,9,7,2,1,maple);},
    drink_cheesecake(p){R(p,6,5,5,1,vanilla);R(p,8,3,3,2,copper);}
  };
  function book(p,c,mark){
    R(p,2,2,12,13,maple);R(p,3,3,10,11,vanilla);R(p,2,1,12,12,c);R(p,3,2,1,10,light(c,.44));R(p,6,4,6,1,butter);
    if(mark===0){L(p,8,6,8,10,vanilla);R(p,6,6,2,2,vanilla);R(p,9,7,2,2,vanilla);}
    else if(mark===1){E(p,8,8,2,1.5,vanilla);R(p,11,7,1,3,vanilla);}
    else {R(p,6,8,6,2,vanilla);R(p,7,7,4,1,pink);R(p,8,6,2,1,vanilla);}
    R(p,10,12,2,3,butter);
  }
  ic('farm_cookbook',p=>book(p,copper,0));
  ['village','lake','sweet'].forEach((id,i)=>ic('farm_book_'+id,p=>book(p,[jade,navy,'#b94758'][i],i)));
  const aliasIcon={farm_milk:'ing_milk',farm_apple:'ing_apple',farm_egg:'ing_egg'};
  function polish(name,p){
    const draw=finishIcon[aliasIcon[name]||name];if(draw)draw(p);
    if(name.startsWith('decor_farm_')){
      ornaments[name.slice(11)](p);
      if(/tulips|cactus|sunflower|lavender/.test(name)){R(p,10,24,12,2,'#f5ba71');R(p,12,28,8,1,vanilla);}
    }
    if(name.startsWith('dish_')){
      if(/fish|perch|trout|carp/.test(name))for(let i=0;i<3;i++)L(p,6+i*2,7,5+i*2,9,'#985031');
      if(/soup|stew|compote|rice_pudding|menemen|yogurt/.test(name)){R(p,5,11,6,1,vanilla);R(p,5,2,1,3,'#e0ad81');R(p,9,1,1,3,'#eed1af');}
      if(/pie|bake/.test(name))for(let j=0;j<3;j++)L(p,5+3*j,6,3+3*j,8,'#fff1ad');
      if(/menemen|omelette|pizza|pilaf|pasta|potato|eggplant/.test(name)){R(p,6,7,2,1,herb);R(p,9,8,1,1,copper);}
    }
    paint(p);
  }
  for(const key of Object.keys(ICONS))if(/^(farm_|ing_|drink_|dish_|decor_farm_)/.test(key)){
    const sprite=ICONS[key],base=sprite.fn;sprite.fn=p=>{base(p);polish(key,p);};
  }

  /* ---------- göl balıkları ---------- */
  const FISH_SPEC = {
    lake_perch: { L: 33, D: .33, mx: .4, nose: .62, ped: .26, tail: 'emarg', tailH: 1.05, dorsal: [[.27, .5, .36, 'spiny'], [.55, .76, .24, 'round']], anal: [[.64, .78, .2, 'round', '#e8602a']], pelvic: { u: .36, w: .08, h: .24, c: '#e8602a' }, back: '#3e5a34', side: '#a8b04a', belly: '#f4eecb', fin: '#d8783a', tailEdge: '#c8481e', eye: { u: .12, v: .3, big: 1.2 }, ring: '#f2c23a', pat: [{ t: 'vbars', n: 6, u0: .22, u1: .86, w: 2, c: '#3a5030', v0: -1, v1: .35 }] },
    lake_trout: { L: 42, D: .23, mx: .38, nose: .72, ped: .32, tail: 'trunc', tailH: 1.05, dorsal: [[.42, .6, .28, 'round'], [.84, .89, .14, 'low']], anal: [[.68, .8, .2, 'round']], back: '#5a6a48', side: '#c8b48a', belly: '#f8f0da', fin: '#a88a5a', eye: { u: .1, v: .28 }, ring: '#e8c86a', pat: [{ t: 'lat', c: '#e8808a', v: .02, curve: .05, u0: .2, u1: .95 }, { t: 'lat', c: '#f0a0a0', v: .14, curve: .05, u0: .22, u1: .9 }, { t: 'dots', c: '#3a3428', d: .13, v0: -.9, v1: .2, u0: .14, u1: .95, seed: 4 }] },
    lake_carp: { L: 46, D: .34, mx: .38, nose: .62, ped: .3, topR: .55, hump: .08, humpU: .3, tail: 'fork', tailH: 1.1, barbels: true, dorsal: [[.36, .76, .24, 'low']], anal: [[.7, .8, .2, 'tri']], back: '#5e4a26', side: '#b8893c', belly: '#f0dca0', fin: '#9a6a30', tailEdge: '#7a4a22', eye: { u: .11, v: .22 }, ring: '#f2d06a', pat: [{ t: 'scutes', fn: () => -.05, c: '#e0b560', c2: '#a87a34', u0: .26, u1: .92 }, { t: 'dots', c: '#8a6428', d: .16, v0: -.8, v1: .5, u0: .26, u1: .92, seed: 7 }] },
    lake_pike: { L: 58, D: .16, mx: .5, nose: 1, n0: .4, ped: .4, tail: 'fork', tailH: 1.35, dorsal: [[.74, .88, .55, 'round']], anal: [[.76, .88, .5, 'round']], back: '#34502e', side: '#7e9a4e', belly: '#f2f0d0', fin: '#a8843a', tailEdge: '#8a4a22', mouthLen: .16, eye: { u: .13, v: .3 }, ring: '#f2d23a', pat: [{ t: 'dots', c: '#dce8a0', d: .2, v0: -.6, v1: .6, u0: .2, u1: .95, seed: 9 }] },
    lake_wels: { L: 64, D: .22, mx: .2, nose: .45, n0: .5, ped: .28, tail: 'round', tailH: .95, barbels: true, dorsal: [[.26, .31, .26, 'round']], anal: [[.46, .92, .22, 'low']], back: '#2e3036', side: '#5e6058', belly: '#d8d2ba', fin: '#46443e', eye: { u: .06, v: .1, big: .8 }, ring: '#c8b06a', mouthLen: .1, pat: [{ t: 'mottle', c: '#3c3e3c', scale: 3, th: .58, v0: -1, v1: .5, u0: .1, u1: .95, seed: 3 }] },
    lake_goldcarp: { L: 46, D: .34, mx: .38, nose: .62, ped: .3, topR: .55, tail: 'fork', tailH: 1.35, barbels: true, dorsal: [[.34, .78, .32, 'round']], anal: [[.68, .82, .26, 'round']], back: '#d8801a', side: '#ffc83a', belly: '#fff6c8', fin: '#ffa53a', tailEdge: '#fff0a0', eye: { u: .11, v: .22, big: 1.2 }, ring: '#ffffff', pat: [{ t: 'scutes', fn: () => -.05, c: '#fff2a0', c2: '#ffdc6a', u0: .26, u1: .92 }, { t: 'dots', c: '#fff8d0', d: .14, v0: -.8, v1: .6, u0: .24, u1: .92, seed: 5 }, { t: 'blotch', u: .4, v: -.5, ru: 4, rv: 3, c: '#f2602a' }] }
  };
  // Türler özgün balık üreticisinde kalır. Yalnızca görsel ölçüler.
  function species(name,shape,patterns){
    const art=FISH_SPEC['lake_'+name];Object.assign(art,shape);art.pat.push(...patterns);
  }
  species('perch',{L:42,D:.36,mx:.36,hump:.13,humpU:.31,back:'#224b49',side:'#97ad55',tailTip:'#ffc056',dorsal:[[.22,.50,.41,'spiny'],[.54,.77,.27,'round']],pect:{u:.26,v:.27,len:.16,h:.24}},[
    {t:'dotsrow',n:8,u0:.22,u1:.81,v:.32,r:.7,c:'#f4dc72'}]);
  species('trout',{L:53,D:.236,side:'#a1b5a5',back:'#295a5f',fin:'#cb7356',tailEdge:'#593f49',tailH:1.23,tl:.18},[
    {t:'dots',c:'#d95240',d:.105,v0:-.46,v1:.49,u0:.22,u1:.84,seed:16}]);
  species('carp',{L:51,D:.39,hump:.135,humpU:.36,tailH:1.18,fin:'#aa5635',side:'#c59752',back:'#66462a',mouthLen:.09,pect:{u:.24,v:.32,len:.18,h:.23}},[
    {t:'scutes',fn:()=>.32,c:'#f2c679',c2:'#a16b3b',u0:.27,u1:.79}]);
  species('pike',{L:70,D:.17,n0:.28,nose:1.28,mx:.51,tl:.165,back:'#1d5247',side:'#659257',tailEdge:'#bd713d',lowerLobe:1.12,pect:{u:.28,v:.31,len:.115,h:.22}},[
    {t:'dotsrow',n:12,u0:.27,u1:.9,v:.35,r:.9,c:'#f4ce70'}]);
  species('wels',{L:73,D:.235,mx:.18,nose:.38,n0:.52,tl:.14,ped:.32,chinBarbel:true,back:'#23344a',side:'#52605d',belly:'#dbc19f',fin:'#524252',eye:{u:.07,v:.2,big:1},tailH:.88},[
    {t:'dots',c:'#92a38a',d:.18,v0:-.68,v1:.52,u0:.2,u1:.95,seed:11}]);
  species('goldcarp',{L:57,D:.34,tl:.27,hump:.15,humpU:.35,tail:'dfork',lowerLobe:1.12,tailC:'#f58636',tailTip:'#fff2b6',fin:'#ff8539',ring:'#ffe9a4',dorsal:[[.29,.69,.41,'round']]},[
    {t:'blotch',u:.69,v:.05,ru:3,rv:3,c:'#eb6626'},{t:'scutes',fn:()=>.31,c:'#fffabe',c2:'#e58a30',u0:.28,u1:.88}]);

  for (const k in FISH_SPEC) { FISH_SPEC[k].winterDetail = true; FISH_ART[k] = FISH_SPEC[k]; }
})();
