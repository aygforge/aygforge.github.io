// V1.8-A merkezi denge tablosu (Core Systems & Star Economy).
// Mermi hasarları, patlama alanı, tencere dağılımı, yıldız sınırları, can paketi oranı, yetenek fiyatları ve
// kart seçim zamanlaması TEK yerden okunur. Değerler V1.8-A başlangıç hedefleridir; V1.8-B/C/D'de ayarlanacak.
export const V18 = {
  version: 'v18c',
  // ---- mermiler (tencereden kepçeyle yakalanıp ateşlenen fiziksel topçuklar)
  ammo: {
    normal: { damage: 1 },
    big: { damage: 3 },
    // Patlayıcı Yağ: ana hedefe 2.5, ana hasarın %50'si yakındaki düşmanlara (alan hasarı başka patlama tetiklemez)
    bomb: { damage: 2.5, aoeRatio: 0.5, aoeRadius: 0.22, aoeMaxTargets: 4 },
    // Buzlu Yağ: 1 hasar + hedefi bir düşman eylemi boyunca dondurur (boss direnci korunur)
    cold: { damage: 1 },
  },
  // ---- fiziksel bonus nesneleri (ateşlenmez; yakalanınca sayaca / cana işlenir)
  bonus: {
    yellow_star: { load: 1 },
    red_star: { load: 1 },
    health_pickup: { load: 1, healPct: 0.1 }, // şefin maksimum canının %10'u, maksimumu aşmaz
  },
  // ---- tencere dağılımı (yüzde ağırlık; kontrollü torba ile dağıtılır, saf rastgele değil)
  pot: {
    weights: { normal: 76, big: 8, bomb: 3, cold: 3, yellow_star: 7, red_star: 1, health_pickup: 2 },
    bagSize: 100, // her torba ağırlıkları tam olarak içerir, sonra seeded karıştırılır
    useChapterBigRate: true, // bölüm/mod büyük yağ oranına saygı (big ağırlığı = bölüm oranı, fark normal'e)
    startYellowMin: 1, // başlangıç tenceresinde en az 1 sarı yıldız
    startRedMaxIndex: 40, // ilk kırmızı yıldız torbanın ilk 40 çekilişinde (erken toplanabilir)
    caps: { yellow_star: 3, red_star: 1, health_pickup: 2 }, // tencerede aynı anda en fazla
    bonusMaxShare: 0.25, // bonus nesneler tencerenin en fazla %25'i (mermiyi boğmasın)
  },
  // ---- savaş içi yıldız fiyatları (kalıcı para birimi DEĞİL; savaş bitince sıfırlanır)
  prices: { 1: { yellow: 0, red: 0 }, 2: { yellow: 1, red: 0 }, 3: { yellow: 3, red: 0 }, special: { yellow: 0, red: 1 } },
  // ---- kart seçimi
  cards: {
    offerSize: 3,
    startPick: true, // ilk düşman dizilişi görünür olduktan sonra ücretsiz seçim
    waves: 'chapter', // dalga arası seçimler bölümün skillWaves listesinden
    freeRerolls: 1, // savaş başına 1 ücretsiz yenileme (+ ödüllü reklam yenilemesi)
    getAll: { enabled: false, price: null }, // altyapı: V1.8-A'da aktif özellik olarak sunulmaz
    // V1.8-C teklif ağırlıkları (seeded ağırlıklı çekiliş). earlyOffers: ilk N seçim "erken" (çoğunlukla yeni L1).
    earlyOffers: 1,
    weights: { newEarly: 3, newLate: 1, synergy: 1, upgrade: 6, special: 8, missStep: 2, unaffordable: 0.35 },
    // V1.8-C ek seçim: uzun dalgalarda güvenli tur geçişinde (tencere dolumu sonrası) her `every` kepçe turunda bir,
    // savaş başına en fazla `max`; yalnız oyuncunun en az 1 sarı yıldızı varken. Her turdan sonra zorunlu seçim yok.
    midWave: { every: 8, max: 2, minYellow: 1 },
  },
  // ---- hasar hassasiyeti ve güvenlik sınırları
  precision: { decimals: 2 }, // iç temsil: yüzdelik tam sayı (centi) aritmetiği
  limits: {
    shotDamageMax: 9999, // sayısal güvenlik sınırı (NaN/sonsuz koruması); V1.8-B 10x execute'u engellemez
    secondaryPerTurn: 60, // tur başına ikincil hasar olayı (patlama / alan)
    healPerBattle: 999, // can paketi/yetenek iyileşmesi savaş sınırı (pratikte maksimum can sınırlar)
    modeHealBase: 12, // Son Nefes (rules.healMult) sınırı = floor(12 × healMult), V1.5 ile aynı
    bounceQueue: 24, // kök atış türev olay TABANI; V1.8-C: gerçek sınır = sahip olunan yeteneklerin yasal üst sınırı (rootBudget)
    rootHardMax: 64, // V1.8-C: kök atış türev olay mutlak tavanı (sonsuz kuyruk koruması)
    secondaryHardMax: 400, // V1.8-C: tur başına ikincil olay mutlak tavanı (secondaryPerTurn = taban, gerçek = secondaryCap)
  },
  // ---- V1.8-B yetenek mekaniği ayarları (GEÇİCİ başlangıç değerleri; V1.8-C/D'de dengelenecek)
  combat: {
    critBaseMult: 2, // kritik çarpanı = 2 × (1 + Kritik Hasar seviyesi) (+ ekipman düz kritik bonusu)
    critChanceMax: 1, // toplam kritik şansı (ekipman + yetenek) en fazla %100
    // Sekme hedefi: kalan düşmanlar arasında puanlama (yakınlık − / arka hat + / tehdit + / menzilli-uçan +)
    bounce: { wDist: 1, wBack: 0.35, wThreat: 0.3, wRanged: 0.25 },
    // Bölünme: parçalar isabet noktasından eşit açılarla (+ seeded sapma) saçılır; koridora giren ilk düşmana çarpar
    split: { range: 0.42, corridor: 0.075, jitter: 0.35, homingRange: 2 },
    // Geri itme: yer değişimi = kuvvet × FIELD.step × stepMult; ağır/elit ×heavyMult; boss en çok her bossEvery eylemde bir
    // volleyMaxSteps: bir düşmanın bir yaylımda en fazla geri itilmesi (adım; Lav Özel ile ×2) → kalıcı kilit yok
    knockback: { stepMult: 1.5, heavyMult: 0.5, bossMult: 0.5, bossEvery: 3, interruptMin: 0.04, minMove: 0.005, volleyMaxSteps: 0.6 },
    // Kontrol direnci (Geri İtme Özel donması): normal düşman en çok her 2 eylemde bir, boss BOSS_FREEZE_EVERY kuralı
    control: { freezeEvery: 2 },
    // Buz Isırığı Özel patlaması (zincirlenmez)
    frostburst: { radius: 0.22, maxTargets: 4 },
    // Dikenli Zırh Özel: şefe yakın düşmanlar (alan, x yalnız sahada)
    spikes: { radius: 0.32 },
    // Can Çalma savaş sınırı: maksimum canın katı (999 sabiti yerine ayarlanabilir); mod iyileşme kuralı ayrıca geçerli
    lifesteal: { battleCapMaxHp: 3 },
    // Geri Dönüşüm: bekleyen geri dönüşüm mühimmatı güvenlik sınırı
    // V1.8-C: 40 → 24. Verilen L3 Geri Dönüşüm ile sınama: savaş başına 36–70 ek mermi, stok boss dalgasına taşınıp
    // tek boss'u da eritiyordu (sürü avantajı boss'a kaydı). 24 sürüde tam verimi korur, boss öncesi stoğu sınırlar.
    recycling: { cap: 24 },
  },
  // V1.8-D duvar baskısı (yalnız hikâye bölümleri, L11+; modlar etkilenmez). HP'den önce: davranış kombinasyonu
  // (dalgada +1 özel düşman izni, 1:1 değişim → toplam düşman / tarif aynı) ve saldırı değeri (düşmanın şefe verdiği
  // hasar ×dmg — Zırh / Can geliştirmesi bu duvarlarda belirgin avantaj sağlar). Ölçüm: tests/sim/v18d-walls.mjs.
  // Önce (V1.8-C, kariyer profili): yumuşak duvarlar L35–L115 %64–96 can kalarak 3/3; sert L100/L120 %85–89.
  walls: {
    minLevel: 21,
    dmgExempt: [80], // L80 zaten en sert duvar (V1.8-C %48 can); ×1.1 ile gündelik kariyerde 17 kayıp
    specialCap: 2, // +1 yalnız Ep3–5 duvarlarına (Ep6+ zaten 2–3)
    soft: { dmg: 1.15, extraSpecial: 1 },
    hard: { dmg: 1.1, extraSpecial: 1 },
  },
};
