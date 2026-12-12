// V1.8-A merkezi denge tablosu (Core Systems & Star Economy).
// Mermi hasarları, patlama alanı, tencere dağılımı, yıldız sınırları, can paketi oranı, yetenek fiyatları ve
// kart seçim zamanlaması TEK yerden okunur. Değerler V1.8-A başlangıç hedefleridir; V1.8-B/C/D'de ayarlanacak.
export const V18 = {
  version: 'v18a',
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
  },
  // ---- hasar hassasiyeti ve güvenlik sınırları
  precision: { decimals: 2 }, // iç temsil: yüzdelik tam sayı (centi) aritmetiği
  limits: {
    shotDamageMax: 9999, // sayısal güvenlik sınırı (NaN/sonsuz koruması); V1.8-B 10x execute'u engellemez
    secondaryPerTurn: 60, // tur başına ikincil hasar olayı (patlama / alan)
    healPerBattle: 999, // can paketi/yetenek iyileşmesi savaş sınırı (pratikte maksimum can sınırlar)
    modeHealBase: 12, // Son Nefes (rules.healMult) sınırı = floor(12 × healMult), V1.5 ile aynı
  },
};
