'use strict';
/* =====================================================================
   Başak Kasabası (çiftlik kasabası) — VERİ
   Kasaba noktaları, malzemeler, tarifler, mağaza ürünleri, göl balıkları, mini oyunlar ve ekonomi sınırları.
   Adlar locale_data içindeki farm.* anahtarlarından gelir (tools/i18n/vc24-texts.js).
   ===================================================================== */
const FARM_CFG = {
  width: 4560, ground: 300, roadX: 24,

  /* kasaba noktaları: kind → rehberdeki grup, r → yaklaşma yarıçapı */
  points: [
    { id: 'road', x: 80, r: 46, icon: 'farm_bus', kind: 'nature' },
    { id: 'greengrocer', x: 320, r: 58, icon: 'farm_basket', kind: 'shop', npc: 'rosa' },
    { id: 'dairy', x: 580, r: 58, icon: 'farm_milk', kind: 'shop', npc: 'oscar' },
    { id: 'cafe', x: 850, r: 58, icon: 'farm_coffee', kind: 'shop', npc: 'chloe' },
    { id: 'home', x: 1120, r: 58, icon: 'farm_stove', kind: 'shop', npc: 'bruno' },
    { id: 'wear', x: 1380, r: 58, icon: 'farm_cowboy', kind: 'shop', npc: 'stella' },
    { id: 'flowers', x: 1620, r: 52, icon: 'farm_flower', kind: 'shop', npc: 'iris' },
    { id: 'books', x: 1850, r: 52, icon: 'farm_cookbook', kind: 'shop', npc: 'felix' },
    { id: 'mill', x: 2100, r: 58, icon: 'farm_flour', kind: 'shop', npc: 'otto' },
    { id: 'board', x: 2330, r: 48, icon: 'farm_board', kind: 'nature' },
    { id: 'fair', x: 2590, r: 62, icon: 'farm_ticket', kind: 'game', npc: 'luna' },
    { id: 'garden', x: 2860, r: 66, icon: 'farm_sprout', kind: 'nature', npc: 'martin' },
    { id: 'orchard', x: 3120, r: 60, icon: 'farm_apple', kind: 'game', game: 'apple' },
    { id: 'barn', x: 3400, r: 60, icon: 'farm_cow', kind: 'game', game: 'milk' },
    { id: 'coop', x: 3650, r: 54, icon: 'farm_egg', kind: 'game', game: 'eggs' },
    { id: 'field', x: 3880, r: 56, icon: 'farm_mole', kind: 'game', game: 'mole' },
    { id: 'tractor', x: 4130, r: 56, icon: 'farm_tractor', kind: 'game', game: 'tractor' },
    { id: 'lake', x: 4420, r: 70, icon: 'farm_lake', kind: 'nature' }
  ],

  /* esnaf görünümleri (adlar özel ad: her dilde aynı) */
  npcs: {
    rosa: { name: 'Clara', look: { skin: 2, hair: 5, hairColor: 0, body: 1, outfit: { shirt: '#d8643a', shirt2: '#b04a2a', pants: '#4a5a3a', shoes: '#4a3428', pat: 'apron', apron: '#6a9a4a' }, hat: 'farm_strawbow' } },
    oscar: { name: 'Oscar', look: { skin: 0, hair: 0, hairColor: 4, body: 1, outfit: { shirt: '#f4f0e4', shirt2: '#c8d4e0', pants: '#3a5a8a', shoes: '#3a2a22', pat: 'overalls', apron: '#3a5a8a' }, hat: 'flat', mustache: true } },
    chloe: { name: 'Chloe', look: { skin: 1, hair: 4, hairColor: 3, body: 0, outfit: { shirt: '#f0eadc', shirt2: '#d8cfb8', pants: '#5a3a2a', shoes: '#3a2a22', pat: 'apron', apron: '#8a5a3a' }, hat: 'none' } },
    bruno: { name: 'Bruno', look: { skin: 3, hair: 1, hairColor: 0, body: 1, outfit: { shirt: '#c84a3a', shirt2: '#8e2f2b', pants: '#3a3a4a', shoes: '#2a2226', pat: 'plaid' }, hat: 'none', beard: true } },
    stella: { name: 'Stella', look: { skin: 4, hair: 7, hairColor: 0, body: 0, outfit: { shirt: '#e8b83a', shirt2: '#c8642a', pants: '#3a4a6a', shoes: '#8a4a2a', pat: 'flower' }, hat: 'farm_cowboy' } },
    iris: { name: 'Iris', look: { skin: 0, hair: 3, hairColor: 3, body: 0, outfit: { shirt: '#8ac07a', shirt2: '#5a9a5a', pants: '#6a4a7a', shoes: '#4a3428', pat: 'apron', apron: '#f2b8c8' }, hat: 'cicek_taci' } },
    felix: { name: 'Felix', look: { skin: 2, hair: 2, hairColor: 2, body: 0, outfit: { shirt: '#5a7a9a', shirt2: '#3a5a7a', pants: '#4a3a2a', shoes: '#2a2226', pat: 'vest' }, hat: 'none', glasses: true } },
    otto: { name: 'Marcel', look: { skin: 1, hair: 0, hairColor: 6, body: 1, outfit: { shirt: '#e8e0d0', shirt2: '#c8bca0', pants: '#6a5a4a', shoes: '#4a3a2a', pat: 'apron', apron: '#f4f0e8' }, hat: 'flat', beard: true, beardColor: '#e8e8e8' } },
    luna: { name: 'Luna', look: { skin: 3, hair: 6, hairColor: 1, body: 0, outfit: { shirt: '#c83a5a', shirt2: '#f2d030', pants: '#3a2a5a', shoes: '#2a1a2a', pat: 'stripes' }, hat: 'none' } },
    martin: { name: 'Martin', look: { skin: 2, hair: 0, hairColor: 2, body: 0, outfit: { shirt: '#8aa86a', shirt2: '#6a884a', pants: '#4a5a7a', shoes: '#5a3a22', pat: 'overalls', apron: '#4a5a7a' }, hat: 'hasir' } }
  },

  /* malzemeler: alış fiyatı ve satıldığı yer */
  ingredients: {
    tomato: { price: 6, shop: 'greengrocer' }, potato: { price: 5, shop: 'greengrocer' }, onion: { price: 4, shop: 'greengrocer' }, pepper: { price: 6, shop: 'greengrocer' },
    carrot: { price: 5, shop: 'greengrocer' }, eggplant: { price: 8, shop: 'greengrocer' }, spinach: { price: 6, shop: 'greengrocer' }, garlic: { price: 4, shop: 'greengrocer' },
    mushroom: { price: 9, shop: 'greengrocer' }, lemon: { price: 5, shop: 'greengrocer' }, apple: { price: 6, shop: 'greengrocer' }, strawberry: { price: 9, shop: 'greengrocer' },
    pumpkin: { price: 11, shop: 'greengrocer' }, corn: { price: 6, shop: 'greengrocer' },
    milk: { price: 8, shop: 'dairy' }, egg: { price: 5, shop: 'dairy' }, cheese: { price: 14, shop: 'dairy' }, butter: { price: 10, shop: 'dairy' }, yogurt: { price: 8, shop: 'dairy' }, honey: { price: 16, shop: 'dairy' },
    flour: { price: 6, shop: 'mill' }, rice: { price: 7, shop: 'mill' }, pasta: { price: 8, shop: 'mill' }, sugar: { price: 6, shop: 'mill' }, oil: { price: 9, shop: 'mill' }, spice: { price: 5, shop: 'mill' }, chocolate: { price: 13, shop: 'mill' }
  },
  sellRate: 0.5, dealRate: 0.6, pantry: [40, 120],

  /* yemekler: tool ocak/fırın, e = temel enerji, book = tarif kitabı (yoksa baştan bilinir).
     '@fish' = çantadaki ya da sandıktaki en ucuz balık; diğer balıklar göl balığıdır */
  recipes: [
    { id: 'menemen', tool: 'stove', e: 18, need: { egg: 2, tomato: 2, pepper: 1 } },
    { id: 'tomato_soup', tool: 'stove', e: 16, need: { tomato: 3, onion: 1, flour: 1 } },
    { id: 'fries', tool: 'stove', e: 14, need: { potato: 3, oil: 1 } },
    { id: 'omelette', tool: 'stove', e: 17, need: { egg: 2, spinach: 1, cheese: 1 } },
    { id: 'pilaf', tool: 'stove', e: 15, need: { rice: 2, butter: 1 } },
    { id: 'compote', tool: 'stove', e: 13, need: { apple: 3, sugar: 1 } },
    { id: 'baked_potato', tool: 'oven', e: 20, need: { potato: 2, butter: 1, cheese: 1 } },
    { id: 'baked_fish', tool: 'oven', e: 22, need: { '@fish': 1, lemon: 1, oil: 1 } },

    { id: 'yogurt_eggplant', tool: 'stove', e: 21, book: 'village', need: { yogurt: 2, eggplant: 1, garlic: 1, oil: 1 } },
    { id: 'stuffed_pepper', tool: 'stove', e: 25, book: 'village', need: { pepper: 3, rice: 1, tomato: 1, onion: 1 } },
    { id: 'pumpkin_soup', tool: 'stove', e: 24, book: 'village', need: { pumpkin: 1, milk: 1, onion: 1, spice: 1 } },
    { id: 'imam', tool: 'oven', e: 27, book: 'village', need: { eggplant: 2, tomato: 1, onion: 1, garlic: 1, oil: 1 } },
    { id: 'mushroom_pasta', tool: 'stove', e: 28, book: 'village', need: { pasta: 1, mushroom: 2, milk: 1, garlic: 1 } },
    { id: 'spinach_pie', tool: 'oven', e: 30, book: 'village', need: { flour: 2, spinach: 2, cheese: 1, egg: 1 } },
    { id: 'pizza', tool: 'oven', e: 32, book: 'village', need: { flour: 2, tomato: 1, cheese: 2, mushroom: 1, pepper: 1 } },

    { id: 'perch_pan', tool: 'stove', e: 26, book: 'lake', need: { lake_perch: 1, flour: 1, lemon: 1, oil: 1 } },
    { id: 'fish_soup', tool: 'stove', e: 29, book: 'lake', need: { '@fish': 2, carrot: 1, potato: 1, onion: 1, lemon: 1 } },
    { id: 'trout_butter', tool: 'oven', e: 31, book: 'lake', need: { lake_trout: 1, butter: 1, lemon: 1, spice: 1 } },
    { id: 'carp_bake', tool: 'oven', e: 34, book: 'lake', need: { lake_carp: 1, potato: 2, onion: 1, tomato: 1 } },
    { id: 'pike_cakes', tool: 'stove', e: 37, book: 'lake', need: { lake_pike: 1, egg: 1, flour: 1, spice: 1 } },
    { id: 'wels_stew', tool: 'oven', e: 42, book: 'lake', need: { lake_wels: 1, tomato: 2, pepper: 1, garlic: 1, spice: 1 } },

    { id: 'pancakes', tool: 'stove', e: 23, book: 'sweet', need: { flour: 1, egg: 1, milk: 1, honey: 1 } },
    { id: 'rice_pudding', tool: 'oven', e: 25, book: 'sweet', need: { milk: 2, rice: 1, sugar: 1 } },
    { id: 'corn_bread', tool: 'oven', e: 27, book: 'sweet', need: { corn: 2, egg: 1, milk: 1, honey: 1 } },
    { id: 'apple_pie', tool: 'oven', e: 29, book: 'sweet', need: { apple: 3, flour: 1, butter: 1, sugar: 1 } },
    { id: 'strawberry_cake', tool: 'oven', e: 32, book: 'sweet', need: { strawberry: 3, flour: 1, egg: 2, milk: 1, sugar: 1 } },
    { id: 'souffle', tool: 'oven', e: 35, book: 'sweet', need: { chocolate: 2, egg: 2, butter: 1, sugar: 1 } }
  ],
  books: [{ id: 'village', price: 450 }, { id: 'lake', price: 700 }, { id: 'sweet', price: 900 }],
  cooking: { perDay: 2, starBonus: 0.1, dailyBonus: 5, firstTickets: 3 },   // en çok %20 yıldız payı + günün yemeği

  /* mutfak: evdeki mutfağa kendiliğinden kurulur */
  kitchen: [{ id: 'stove', price: 480 }, { id: 'oven', price: 850 }, { id: 'fridge', price: 700 }, { id: 'pans', price: 380 }],

  cafe: { perDay: 2, menu: [{ id: 'tea', e: 5, price: 10 }, { id: 'coffee', e: 6, price: 14 }, { id: 'lemonade', e: 6, price: 14 }, { id: 'hotchoc', e: 8, price: 22 }, { id: 'muffin', e: 9, price: 26 }, { id: 'cheesecake', e: 11, price: 36 }] },

  /* dekor: slot mevcut ev yuvaları; tickets → panayır ödülü */
  decor: [
    { id: 'farm_wreath', slot: 'wall', price: 320, shop: 'home' }, { id: 'farm_scarecrow', slot: 'wall', price: 420, shop: 'home' },
    { id: 'farm_jams', slot: 'shelf', price: 280, shop: 'home' }, { id: 'farm_rooster', slot: 'shelf', price: 460, shop: 'home' },
    { id: 'farm_fruitbowl', slot: 'table', price: 240, shop: 'home' }, { id: 'farm_pitcher', slot: 'table', price: 300, shop: 'home' },
    { id: 'farm_curtainbell', slot: 'window', price: 260, shop: 'home' }, { id: 'farm_recipeboard', slot: 'board', price: 260, shop: 'home' },
    { id: 'farm_sunflower', slot: 'window', price: 220, shop: 'flowers' }, { id: 'farm_lavender', slot: 'window', price: 200, shop: 'flowers' }, { id: 'farm_tulips', slot: 'table', price: 180, shop: 'flowers' },
    { id: 'farm_cactus', slot: 'shelf', price: 170, shop: 'flowers' }, { id: 'farm_dryflowers', slot: 'wall', price: 240, shop: 'flowers' }, { id: 'farm_pressed', slot: 'board', price: 210, shop: 'flowers' },
    { id: 'farm_duck', slot: 'shelf', tickets: 45 }, { id: 'farm_balloon', slot: 'window', tickets: 60 }, { id: 'farm_tractor_model', slot: 'table', tickets: 90 }, { id: 'farm_goldwheat', slot: 'wall', tickets: 160 }
  ],
  outfits: [
    { id: 'farm_gingham', price: 540, shirt: '#e8f0f4', shirt2: '#4a7ab8', pants: '#6a4a32', shoes: '#4a2e1e', pat: 'plaid' },
    { id: 'farm_overalls', price: 720, shirt: '#e8b04a', shirt2: '#c8842a', pants: '#4a6a4a', shoes: '#5a3a22', pat: 'overalls', apron: '#4a6a4a' },
    { id: 'farm_floral', price: 680, shirt: '#f2c8d0', shirt2: '#d84a6a', pants: '#7a9a6a', shoes: '#8a5a3a', pat: 'flower' },
    { id: 'farm_knitvest', price: 620, shirt: '#f0e8d4', shirt2: '#8a5a3a', pants: '#5a6a4a', shoes: '#3a2a22', pat: 'vest' },
    { id: 'farm_denim', price: 850, shirt: '#5a82b4', shirt2: '#3a5a8a', pants: '#d8c49a', shoes: '#7a4a2a', pat: 'buttons' },
    { id: 'farm_champion', tickets: 220, shirt: '#f2c230', shirt2: '#c8342a', pants: '#7a2a3a', shoes: '#3a2222', pat: 'nordic' }
  ],
  hats: [
    { id: 'farm_cowboy', price: 420 }, { id: 'farm_strawbow', price: 300 }, { id: 'farm_sunhat', price: 380 }, { id: 'farm_bluebandana', price: 220 }, { id: 'farm_cornhat', tickets: 130 }
  ],

  /* bahçe: büyüme gerçek saatle (sulanınca %25 kısalır) */
  garden: { plots: 4, maxPlots: 6, plotPrice: 400, water: 0.25,
    crops: [{ id: 'carrot', seed: 8, hours: 1, n: 3 }, { id: 'tomato', seed: 12, hours: 2, n: 4 }, { id: 'potato', seed: 11, hours: 3, n: 4 }, { id: 'corn', seed: 16, hours: 4, n: 5 }, { id: 'strawberry', seed: 26, hours: 6, n: 6 }, { id: 'pumpkin', seed: 34, hours: 8, n: 6 }] },

  /* mini oyunlar: puan basamakları → 1/2/3 yıldız; günde ilk 3 oyun ödüllü */
  games: {
    rewarded: 3, coins: [0, 8, 14, 22], tickets: [0, 1, 2, 4],
    list: {
      apple: { sec: 40, tiers: [120, 240, 360], gift: ['apple', 'apple'] },
      milk: { sec: 30, tiers: [120, 240, 360], gift: ['milk', 'butter'] },
      eggs: { sec: 60, tiers: [80, 130, 170], gift: ['egg', 'egg'] },
      mole: { sec: 35, tiers: [100, 200, 300], gift: ['carrot', 'potato'] },
      tractor: { sec: 40, tiers: [120, 220, 320], gift: ['flour', 'corn'] },
      tins: { sec: 35, tiers: [90, 170, 250], gift: null }
    }
  },

  /* göl */
  lake: {
    spots: [
      { id: 'lake_reeds', cast_band: 'near', bite: 0.86, weights: { lake_perch: 40, lake_carp: 28, lake_trout: 18, lake_pike: 9, lake_wels: 4, lake_goldcarp: 1 } },
      { id: 'lake_jetty', cast_band: 'mid', bite: 0.84, weights: { lake_perch: 22, lake_trout: 32, lake_carp: 24, lake_pike: 14, lake_wels: 6, lake_goldcarp: 2 } },
      { id: 'lake_deep', cast_band: 'far', bite: 0.8, weights: { lake_perch: 10, lake_trout: 20, lake_carp: 22, lake_pike: 26, lake_wels: 18, lake_goldcarp: 4 } }
    ],
    fish: [
      { id: 'lake_perch', power: 1, base_price: 18, band: 'near', length_cm: [14, 38], weight_kg: [0.06, 1.1], fight: 'dart' },
      { id: 'lake_trout', power: 2, base_price: 38, band: 'mid', length_cm: [22, 62], weight_kg: [0.2, 3.4], fight: 'jumper' },
      { id: 'lake_carp', power: 2, base_price: 46, band: 'mid', length_cm: [30, 88], weight_kg: [0.8, 14], fight: 'steady' },
      { id: 'lake_pike', power: 3, base_price: 92, band: 'far', length_cm: [42, 118], weight_kg: [0.9, 13], fight: 'zigzag' },
      { id: 'lake_wels', power: 4, base_price: 165, band: 'far', length_cm: [70, 210], weight_kg: [4, 78], fight: 'diver' },
      { id: 'lake_goldcarp', power: 3, base_price: 240, band: 'far', length_cm: [35, 80], weight_kg: [1.2, 11], fight: 'steady' }
    ]
  },
  order: { mark: 1.7, tickets: 3 }
};
window.FARM_CFG = FARM_CFG;
