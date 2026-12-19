'use strict';
/* =====================================================================
   AygForge Winter Fest 2027 — Yılbaşı Fenerleri 2027 · ETKİNLİK YAPILANDIRMASI
   Etkinliğin bütün tarihleri, olasılıkları, ekonomi değerleri, görev havuzu ve ödülleri YALNIZCA bu dosyadan yönetilir.
   Oyun mantığı: src/events/winter_fest_2027.js · Sahne: winter_fest_2027.scenes.js · Arayüz: winter_fest_2027.ui.js
   Görseller (placeholder): winter_fest_2027.assets.js · Görünen metinler: locale_data.js içindeki "wf27.*" anahtarları (6 dil).

   Tarihler Türkiye saatiyle (UTC+03:00, yaz saati yok) yazılır. Günlük sıfırlama da Türkiye saatiyle 00.00'dır.
   ÜRETİM VC13: enabled:true; yayın tarihinden itibaren oynanabilir.
   Geliştirme: tarih beklemeden açmak için ?wfdebug=1 adresi, debug APK'daki Ayarlar › Etkinlik (geliştirici) bölümü ya da
   konsoldan WinterFest.debug.enable() — ayrıntı: CozFis_WinterFest2027_Report.md
   ===================================================================== */
window.WINTER_FEST_2027_CONFIG = {
  eventId: 'winter_fest_2027',
  campaign: 'aygforge_winter_fest_2027',
  enabled: true,
  startAt: '2026-12-16T00:00:00+03:00',
  endAt: '2027-01-08T00:00:00+03:00',          // son etkinlik günü 7 Ocak 2027; 8 Ocak 00.00'da biter
  shopCloseAt: '2027-01-15T00:00:00+03:00',     // mağaza ve alınmamış ödüller bu tarihe kadar açık (alınmamış ödüller sonra da korunur)
  dailyResetUtcOffsetMinutes: 180,              // Türkiye saati 00.00
  schemaVersion: 1,
  collectionYear: 2027,
  clockGuard: { toleranceMs: 5 * 60 * 1000 },   // cihaz saati bu kadar geri alınırsa en son görülen zaman kullanılır

  /* ---------- Yılbaşı Kasabası (ayrı bölge) ---------- */
  eventTown: {
    id: 'winter_town_2027', width: 1400, ground: 300,
    /* etkileşim noktaları: x merkez (mantıksal piksel), r yakınlık yarıçapı. Görseller değişse de bu değerler aynı kalır. */
    points: [
      { id: 'winter_return_gate', x: 70, r: 40, action: 'return', icon: 'wf27_gate' },
      { id: 'winter_quest_board', x: 250, r: 36, action: 'quests', icon: 'wf27_board' },
      { id: 'winter_shop_2027', x: 420, r: 40, action: 'shop', icon: 'wf27_shop' },
      { id: 'winter_square', x: 640, r: 70, action: 'tree', icon: 'wf27_tree' },
      { id: 'winter_tournament_board', x: 850, r: 36, action: 'tournament', icon: 'wf27_trophy' },
      { id: 'winter_lost_gift_office', x: 1020, r: 40, action: 'gifts', icon: 'wf27_gift' },
      { id: 'winter_snowflake_bay', x: 1290, r: 60, action: 'bay', icon: 'wf27_bay' }
    ],
    /* normal kasabadaki ulaşım noktası (yalnız etkinlik açıkken görünür) */
    berth: { id: 'winter_ship', x: 2559 }
  },

  /* ---------- Kar Tanesi Koyu: üç av noktası ---------- */
  fishingRegion: { id: 'winter_snowflake_bay' },
  fishingLocations: [
    { id: 'wf27_frozen_pier', nameKey: 'wf27.spot.frozen_pier', difficulty: 'easy', cast_band: 'near', base_bite_chance: 0.9,
      weights: { winter_snowflake_fish: 40, winter_candy_cane_fish: 35, winter_ice_crystal_fish: 12, winter_lantern_fish: 9, winter_aurora_fish: 3, winter_dragon_fish: 1 } },
    { id: 'wf27_lantern_shore', nameKey: 'wf27.spot.lantern_shore', difficulty: 'medium', cast_band: 'mid', base_bite_chance: 0.88,
      weights: { winter_snowflake_fish: 18, winter_candy_cane_fish: 20, winter_ice_crystal_fish: 24, winter_lantern_fish: 24, winter_aurora_fish: 10, winter_dragon_fish: 4 } },
    { id: 'wf27_north_star_waters', nameKey: 'wf27.spot.north_star', difficulty: 'hard', cast_band: 'far', base_bite_chance: 0.85, secret: true,
      weights: { winter_snowflake_fish: 10, winter_candy_cane_fish: 10, winter_ice_crystal_fish: 20, winter_lantern_fish: 20, winter_aurora_fish: 26, winter_dragon_fish: 14 } }
  ],

  /* ---------- Etkinlik balıkları ----------
     power: mevcut olta kuralı (balık gücü ≤ olta gücü + 1) → en fazla 2: başlangıç oltasıyla da hepsi yakalanabilir (güç 2 daha zor).
     base_price mevcut ekonomiyle uyumlu (normal türler 12–480). points: turnuva taban puanı · ornaments: ağaç süs puanı · snowflakes. */
  eventFish: [
    { id: 'winter_snowflake_fish', rarity: 'common', power: 1, base_price: 30, length_cm: [10, 20], weight_kg: [0.05, 0.25], fight: 'quick', band: 'near', points: 20, ornaments: 1, snowflakes: 1, asset: 'fish:winter_snowflake_fish' },
    { id: 'winter_candy_cane_fish', rarity: 'common', power: 1, base_price: 36, length_cm: [14, 26], weight_kg: [0.1, 0.4], fight: 'quick', band: 'near', points: 24, ornaments: 1, snowflakes: 1, asset: 'fish:winter_candy_cane_fish' },
    { id: 'winter_ice_crystal_fish', rarity: 'rare', power: 2, base_price: 70, length_cm: [20, 38], weight_kg: [0.3, 1.2], fight: 'dart', band: 'mid', points: 45, ornaments: 2, snowflakes: 2, asset: 'fish:winter_ice_crystal_fish' },
    { id: 'winter_lantern_fish', rarity: 'rare', power: 2, base_price: 85, length_cm: [22, 42], weight_kg: [0.4, 1.6], fight: 'jumper', band: 'mid', points: 50, ornaments: 2, snowflakes: 2, asset: 'fish:winter_lantern_fish' },
    { id: 'winter_aurora_fish', rarity: 'epic', power: 2, base_price: 150, length_cm: [35, 60], weight_kg: [1.5, 4], fight: 'zigzag', band: 'far', points: 90, ornaments: 4, snowflakes: 4, asset: 'fish:winter_aurora_fish' },
    { id: 'winter_dragon_fish', rarity: 'legendary', power: 2, base_price: 260, length_cm: [60, 110], weight_kg: [4, 12], fight: 'diver', band: 'far', points: 200, ornaments: 8, snowflakes: 8, asset: 'fish:winter_dragon_fish' }
  ],
  /* ekonomi korumaları: oyun içi gün uyuyarak hızlandırılabildiği için gerçek (TR) gün başına tavanlar */
  economy: { fishingSnowflakesDailyCap: 30 },
  /* ---------- Günlük tempo (v0.5.8 denge) ----------
     Oyun içi gün uyuyarak hızlandırılabildiği için ilerleme GERÇEK güne (TR 00.00) bağlanır.
     Her kaynak için günlük sınır = perDay. Geride kalan oyuncu (geç başlayan / gün kaçıran) bir günde en fazla carryDays × perDay
     kazanarak yetişebilir; ama hiçbir zaman "etkinlik günü × perDay" toplamını aşamaz.
     Hedef: düzenli oynayan oyuncu ağacı ~15., turnuvayı ve hediyeleri ~17. günde bitirir (etkinlik 23 gün). */
  pacing: {
    carryDays: 2,
    aheadRate: 0.5,             // takvimin önüne geçmiş oyuncu (ör. eski sürümde hızlı ilerlemiş) yine günlük sınırın yarısı kadar kazanır
    tree: { perDay: 7 },        // ağaç süs puanı (balık + hediye teslimi + görev, hepsi birlikte) → 100 / 7 ≈ 15 gün
    tourney: { perDay: 300 },   // turnuva puanı → 5000 / 300 ≈ 17 gün
    gifts: { perDay: 6 }        // yakalanan kayıp hediye → 100 / 6 ≈ 17 gün
  },
  /* puan çarpanı: boy (0..1) ile en fazla +%50; güç 2 balık +%10 (zorluk) */
  scoring: { sizeBonusMax: 0.5, powerBonus: { 1: 0, 2: 0.1 } },

  /* ---------- Gizli balık (Noel Baba Balığı) ---------- */
  secretFish: { id: 'winter_secret_santa_fish', rarity: 'secret', power: 1, base_price: 300, length_cm: [30, 46], weight_kg: [0.8, 2], fight: 'quick', band: 'far',
    points: 300, ornaments: 5, snowflakes: 10, chance: 0.004, pityAfterBites: 260, spots: ['wf27_north_star_waters'], asset: 'fish:winter_secret_santa_fish' },

  /* ---------- Kayıp hediyeler (özel etkinlik) ---------- */
  specialEvent: {
    id: 'winter_lost_gifts_2027', officeId: 'winter_lost_gift_office', giftItemId: 'winter_lost_gift', goal: 100,
    catchChance: 0.25,                // vuruşta balık yerine hediye çıkma olasılığı
    ornamentsPerDelivered: 1,         // teslim edilen her hediye ağaca +1 süs puanı
    finalReward: 'winter_2027_golden_gift_decoration'
  },

  /* ---------- Para birimi ---------- */
  currencies: [{ id: 'winter_snowflake_2027', nameKey: 'wf27.cur.snowflake', icon: 'wf27_snowflake', purchasable: false }],

  /* ---------- Büyük Yılbaşı Ağacı ---------- */
  treeProgression: {
    id: 'winter_christmas_tree', goal: 100,
    stages: [{ at: 0, asset: 'wf27_tree_s0' }, { at: 25, asset: 'wf27_tree_s1' }, { at: 50, asset: 'wf27_tree_s2' }, { at: 75, asset: 'wf27_tree_s3' }, { at: 100, asset: 'wf27_tree_s4' }],
    /* süs puanı kaynakları: balık (eventFish[].ornaments), teslim edilen hediye, tamamlanan günlük görev */
    sources: { fish: true, giftDelivered: 1, questCompleted: 1 },
    finalReward: 'winter_2027_tree_memento'
  },

  /* ---------- Turnuva (kişisel milestone) ---------- */
  tournament: {
    id: 'winter_tournament_2027', goal: 5000,
    milestones: [
      { at: 100, reward: { snowflakes: 30 } },
      { at: 200, reward: { cash: 150 } },
      { at: 350, reward: { bait: { shrimp: 5 } } },
      { at: 500, reward: { cosmetic: 'wf27_snowflake_beanie' } },
      { at: 700, reward: { snowflakes: 40 } },
      { at: 900, reward: { cash: 250 } },
      { at: 1100, reward: { cosmetic: 'wf27_snow_globe' } },
      { at: 1300, reward: { snowflakes: 50 } },
      { at: 1550, reward: { bait: { lure: 4 } } },
      { at: 1800, reward: { cosmetic: 'wf27_ice_blue_sweater' } },
      { at: 2050, reward: { snowflakes: 60 } },
      { at: 2300, reward: { cash: 400 } },
      { at: 2550, reward: { cosmetic: 'wf27_ice_lantern_figurine' } },
      { at: 2850, reward: { snowflakes: 70 } },
      { at: 3150, reward: { cosmetic: 'wf27_aurora_boat_paint' } },
      { at: 3500, reward: { cash: 600 } },
      { at: 3850, reward: { snowflakes: 80 } },
      { at: 4200, reward: { collection: 'wf27_winter_album' } },
      { at: 4600, reward: { snowflakes: 100 } },
      { at: 5000, reward: { cosmetic: 'winter_2027_tournament_trophy' } }
    ]
  },

  /* ---------- Günlük görevler ---------- */
  dailyQuests: {
    perDay: 5,
    makeup: { maxBank: 3, maxTotal: 8 },   // kaçırılan her gün için 1 telafi görevi; aynı anda en fazla 3, etkinlik boyunca en fazla 8
    /* tür: catch_any · catch_rarity · catch_species · visit_spots · catch_at_spot · earn_points · earn_snowflakes_fishing ·
            catch_gifts · deliver_gifts · earn_ornaments · catch_weight · catch_big · claim_milestone */
    pool: [
      { id: 'q01', type: 'catch_any', n: 6, reward: 6 },
      { id: 'q02', type: 'catch_any', n: 10, reward: 9 },
      { id: 'q03', type: 'catch_any', n: 15, reward: 12 },
      { id: 'q04', type: 'catch_rarity', rarity: 'rare', n: 2, reward: 8 },
      { id: 'q05', type: 'catch_rarity', rarity: 'rare', n: 4, reward: 11 },
      { id: 'q06', type: 'catch_rarity', rarity: 'epic', n: 1, reward: 10 },
      { id: 'q07', type: 'catch_rarity', rarity: 'common', n: 6, reward: 6 },
      { id: 'q08', type: 'catch_species', fish: 'winter_snowflake_fish', n: 3, reward: 6 },
      { id: 'q09', type: 'catch_species', fish: 'winter_candy_cane_fish', n: 3, reward: 6 },
      { id: 'q10', type: 'catch_species', fish: 'winter_ice_crystal_fish', n: 2, reward: 8 },
      { id: 'q11', type: 'catch_species', fish: 'winter_lantern_fish', n: 2, reward: 8 },
      { id: 'q12', type: 'catch_species', fish: 'winter_aurora_fish', n: 1, reward: 11 },
      { id: 'q13', type: 'visit_spots', n: 2, reward: 5 },
      { id: 'q14', type: 'visit_spots', n: 3, reward: 8 },
      { id: 'q15', type: 'catch_at_spot', spot: 'wf27_frozen_pier', n: 5, reward: 6 },
      { id: 'q16', type: 'catch_at_spot', spot: 'wf27_lantern_shore', n: 4, reward: 8 },
      { id: 'q17', type: 'catch_at_spot', spot: 'wf27_north_star_waters', n: 3, reward: 9 },
      { id: 'q18', type: 'earn_points', n: 100, reward: 7 },
      { id: 'q19', type: 'earn_points', n: 180, reward: 10 },
      { id: 'q20', type: 'earn_points', n: 250, reward: 14 },
      { id: 'q21', type: 'earn_snowflakes_fishing', n: 10, reward: 6 },
      { id: 'q22', type: 'earn_snowflakes_fishing', n: 20, reward: 10 },
      { id: 'q23', type: 'catch_gifts', n: 2, reward: 6 },
      { id: 'q24', type: 'catch_gifts', n: 4, reward: 9 },
      { id: 'q25', type: 'deliver_gifts', n: 3, reward: 7 },
      { id: 'q26', type: 'deliver_gifts', n: 6, reward: 10 },
      { id: 'q27', type: 'earn_ornaments', n: 4, reward: 7 },
      { id: 'q28', type: 'catch_weight', kg: 1, n: 2, reward: 8 },
      { id: 'q29', type: 'catch_big', n: 1, reward: 9 },
      { id: 'q30', type: 'claim_milestone', n: 1, reward: 8 }
    ]
  },

  /* ---------- Yılbaşı Mağazası (kar tanesiyle; gerçek para YOK) ---------- */
  shopItems: [
    { id: 'wf27_santa_hat', category: 'hat', rarity: 'rare', price: 150 },
    { id: 'wf27_reindeer_antlers', category: 'hat', rarity: 'rare', price: 150 },
    { id: 'wf27_red_winter_coat', category: 'outfit', rarity: 'epic', price: 220 },
    { id: 'wf27_holiday_scarf', category: 'accessory', rarity: 'common', price: 120 },
    { id: 'wf27_candy_cane_rod', category: 'rod_skin', rarity: 'epic', price: 200 },
    { id: 'wf27_holiday_boat', category: 'boat_skin', rarity: 'epic', price: 260 },
    { id: 'wf27_wall_wreath', category: 'decor', slot: 'wall', rarity: 'common', price: 120 },
    { id: 'wf27_snowman', category: 'decor', slot: 'table', rarity: 'rare', price: 160 },
    { id: 'wf27_holiday_lantern', category: 'decor', slot: 'window', rarity: 'rare', price: 140 },
    { id: 'wf27_winter_rug', category: 'decor', slot: 'floor', rarity: 'common', price: 130 }
  ],

  /* ---------- Ödül tanımları (mağazada SATILMAYAN etkinlik ödülleri dahil tüm kozmetikler) ----------
     Kimlikler 2027'ye özeldir; gelecekteki etkinliklerde yeniden kullanılmaz. */
  rewards: {
    wf27_snowflake_beanie: { category: 'hat', rarity: 'rare', source: 'tournament' },
    wf27_ice_blue_sweater: { category: 'outfit', rarity: 'rare', source: 'tournament' },
    wf27_snow_globe: { category: 'decor', slot: 'shelf', rarity: 'rare', source: 'tournament' },
    wf27_ice_lantern_figurine: { category: 'decor', slot: 'shelf', rarity: 'epic', source: 'tournament' },
    wf27_aurora_boat_paint: { category: 'boat_skin', rarity: 'epic', source: 'tournament' },
    wf27_winter_album: { category: 'collection', rarity: 'epic', source: 'tournament' },
    winter_2027_tournament_trophy: { category: 'decor', slot: 'shelf', rarity: 'legendary', source: 'tournament' },
    winter_2027_tree_memento: { category: 'decor', slot: 'table', rarity: 'legendary', source: 'tree' },
    winter_2027_golden_gift_decoration: { category: 'decor', slot: 'floor', rarity: 'legendary', source: 'lost_gifts' }
  },

  /* ---------- Placeholder görsel kayıt defteri (ayrıntı: winter_fest_2027.assets.js ve assets/events/winter_fest_2027/asset_manifest.json) ---------- */
  assetRegistry: 'WF27_ASSETS'
};
