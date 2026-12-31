# ORBFORGE: Aetherfall – Denge raporu

Ölçüm: 2026-12-31 10:14 UTC · sürüm 1.0.0 · Node v22.24.0 · 4 çekirdek · her satır 40 tohum · toplam 1320 koşu, 104411 küre sonucu · süre 638 sn.
Komut: `node tools/balance-report.mjs 40`

**Bu sayılar insan oyuncu verisi değildir.** Koşuları `src/sim/bot.js` içindeki kurallı deneme oyuncusu oynar. Oyuncuyla aynı fizik, savaş ve ekonomi kodunu, aynı eylemleri kullanır: nişanı ön izleme tahmininden seçer, birleştirir, dizilişi kurar, modül alır. Yetenekli bir insandan daha zayıf, ilk kez oynayan birinden daha düzenlidir. 40 tohumda bir oranın belirsizliği yaklaşık ±8 puandır.

## Zorluklar (tek element odağı, Kadim Ocak)
| | Bitirme | 10. dalgayı geçen | 20. dalgayı geçen | Çekirdek (10/20/30) | Kaybedilen dalga | Normal dalga | Boss | İlk birleştirme ≤ 4. dalga | İlk kez görülen yıldız (dalga, koşu) |
|---|---|---|---|---|---|---|---|---|---|
| Kolay | %88 | %100 | %95 | 100 / 101 / 96 | %1 | 28 sn | 35.3 sn | %100 | 3★ d9 (40) 4★ d21 (39) 5★ d28 (1) |
| Normal | %68 | %95 | %93 | 99 / 100 / 75 | %4 | 29.4 sn | 40.7 sn | %100 | 3★ d9 (38) 4★ d21 (36) 5★ d28 (1) |
| Zor | %30 | %73 | %63 | 93 / 89 / 70 | %7 | 29.6 sn | 42.6 sn | %100 | 3★ d8 (31) 4★ d20 (23) 5★ d30 (1) |
| Kâbus | %23 | %55 | %45 | 88 / 79 / 73 | %7 | 30 sn | 49.7 sn | %100 | 3★ d8 (30) 4★ d19 (16) 5★ – |
| Tufan | %0 | %33 | %20 | 81 / 69 / 76 | %11 | 28.5 sn | 47.4 sn | %100 | 3★ d8 (26) 4★ d18 (9) 5★ – |

Normal'de biten koşuların toplam savaş süresi ortalama 15.4 dakika (1× hızda, hazırlık süresi hariç). Normal'de koşunun bittiği dalgalar: 10. dalga 2, 20. dalga 1, 24. dalga 2, 29. dalga 1, 30. dalga 7.

## Üç oyun tarzı (Normal)
| | Bitirme | 10. dalgayı geçen | 20. dalgayı geçen | Çekirdek (10/20/30) | Kaybedilen dalga | Normal dalga | Boss | İlk birleştirme ≤ 4. dalga | İlk kez görülen yıldız (dalga, koşu) |
|---|---|---|---|---|---|---|---|---|---|
| Tek element | %68 | %95 | %93 | 99 / 100 / 75 | %4 | 29.4 sn | 40.7 sn | %100 | 3★ d9 (38) 4★ d21 (36) 5★ d28 (1) |
| Reaksiyon ikilisi | %70 | %98 | %90 | 100 / 102 / 90 | %4 | 27.8 sn | 36.6 sn | %98 | 3★ d13 (39) 4★ d26 (32) 5★ – |
| Karışık | %48 | %95 | %80 | 99 / 93 / 76 | %5 | 28.3 sn | 38.6 sn | %88 | 3★ d14 (38) 4★ d27 (21) 5★ – |
| Tek element, yalnız başlangıç içeriği | %45 | %93 | %93 | 100 / 102 / 73 | %6 | 30.1 sn | 36.9 sn | %100 | 3★ d9 (37) 4★ d22 (36) 5★ – |

Son satır, hiçbir kilit açılmamış yeni profilin içerik havuzuyla oynanmıştır.

## Yeni profil dezavantajlı mı
Kilitler sayısal güç vermez, küre, modül ve bölge çeşidi açar. Çeşidin kendisi avantaj olabilir; bu yüzden başka hiçbir satırda kullanılmamış 200 tohumun her biri iki havuzla da oynandı.

| | Bitirme | Yalnız bu havuzla kazanılan tohum |
|---|---|---|
| Bütün içerik açık | %62 | 54 |
| Yeni profil | %53 | 36 |

Fark 9 puan, %95 belirsizlik ±9. Fark belirsizliğin sınırları içinde: küçük bir dezavantaj olabilir de olmayabilir de; bu ölçüm onu ne kanıtlar ne dışlar. Yukarıdaki satırların 40 tohumu yerine bu 200 tohum, Normal bitirme oranının daha güvenilir tahminidir.

## Sekiz ocak (Normal, ocağın kendi elementiyle)
| | Bitirme | 10. dalgayı geçen | 20. dalgayı geçen | Çekirdek (10/20/30) | Kaybedilen dalga | Normal dalga | Boss | İlk birleştirme ≤ 4. dalga | İlk kez görülen yıldız (dalga, koşu) |
|---|---|---|---|---|---|---|---|---|---|
| Kadim Ocak | %68 | %95 | %93 | 99 / 100 / 75 | %4 | 29.4 sn | 40.7 sn | %100 | 3★ d9 (38) 4★ d21 (36) 5★ d28 (1) |
| Magma Ocağı | %57 | %93 | %88 | 99 / 100 / 86 | %5 | 25.8 sn | 36 sn | %100 | 3★ d10 (37) 4★ d22 (36) 5★ – |
| Fırtına Ocağı | %70 | %98 | %88 | 100 / 100 / 90 | %2 | 26.3 sn | 37.2 sn | %100 | 3★ d10 (39) 4★ d21 (34) 5★ – |
| Hiçlik Ocağı | %48 | %100 | %85 | 101 / 97 / 69 | %6 | 27.5 sn | 34.7 sn | %100 | 3★ d9 (40) 4★ d18 (39) 5★ d29 (5) |
| Yaşam Ocağı | %70 | %100 | %93 | 101 / 101 / 88 | %3 | 27.5 sn | 36.4 sn | %100 | 3★ d5 (40) 4★ d18 (39) 5★ – |
| Kristal Ocağı | %73 | %98 | %95 | 100 / 102 / 80 | %3 | 28.2 sn | 39.9 sn | %100 | 3★ d7 (40) 4★ d16 (39) 5★ d29 (14) |
| Güneş Ocağı | %65 | %100 | %100 | 101 / 102 / 78 | %3 | 30.1 sn | 43 sn | %100 | 3★ d8 (40) 4★ d18 (39) 5★ d30 (5) |
| Kaos Ocağı | %40 | %100 | %88 | 99 / 99 / 72 | %6 | 29 sn | 42 sn | %100 | 3★ d10 (40) 4★ d22 (34) 5★ – |

## Element odağı (Normal, tek element tarzı, her biri 40 tohum)
| | Bitirme | 10. dalgayı geçen | 20. dalgayı geçen | Çekirdek (10/20/30) | Kaybedilen dalga | Normal dalga | Boss | İlk birleştirme ≤ 4. dalga | İlk kez görülen yıldız (dalga, koşu) |
|---|---|---|---|---|---|---|---|---|---|
| Ateş | %83 | %95 | %95 | 99 / 102 / 95 | %2 | 27.2 sn | 35.4 sn | %100 | 3★ d9 (38) 4★ d21 (38) 5★ – |
| Buz | %55 | %93 | %88 | 99 / 101 / 80 | %4 | 30.4 sn | 43.5 sn | %100 | 3★ d9 (37) 4★ d21 (36) 5★ d28 (1) |
| Şimşek | %73 | %95 | %95 | 99 / 101 / 89 | %3 | 27.4 sn | 38.2 sn | %100 | 3★ d10 (38) 4★ d22 (37) 5★ d30 (1) |
| Doğa | %63 | %95 | %88 | 99 / 101 / 79 | %4 | 28.9 sn | 41 sn | %100 | 3★ d8 (39) 4★ d20 (37) 5★ – |
| Toprak | %50 | %93 | %88 | 98 / 101 / 70 | %6 | 30.2 sn | 42 sn | %100 | 3★ d9 (38) 4★ d21 (35) 5★ d26 (1) |
| Su | %53 | %98 | %88 | 99 / 99 / 75 | %5 | 30.6 sn | 41.2 sn | %100 | 3★ d9 (39) 4★ d22 (37) 5★ – |
| Işık | %70 | %100 | %98 | 100 / 100 / 82 | %3 | 30.1 sn | 42.2 sn | %100 | 3★ d9 (40) 4★ d22 (39) 5★ – |
| Gölge | %63 | %98 | %95 | 99 / 100 / 80 | %4 | 29.3 sn | 38.5 sn | %100 | 3★ d9 (39) 4★ d22 (37) 5★ d30 (2) |

## Başlangıç elementine göre (üç tarz birlikte)
| Element | Koşu | Bitirme | 20. dalgayı geçen |
|---|---|---|---|
| Ateş | 15 | %40 | %93 |
| Buz | 15 | %40 | %73 |
| Şimşek | 15 | %80 | %100 |
| Doğa | 15 | %93 | %100 |
| Toprak | 15 | %80 | %87 |
| Su | 15 | %60 | %80 |
| Işık | 15 | %40 | %93 |
| Gölge | 15 | %60 | %73 |

## Sınıf payları (sahadaki birlikler, üç tarz birlikte)
| Sınıf | Sahadaki pay | Hasar payı | İyileştirme payı | Alınan hasar payı |
|---|---|---|---|---|
| Muhafız | %24 | %19 | %6 | %50 |
| Savaşçı | %17 | %19 | %6 | %29 |
| Nişancı | %12 | %18 | %2 | %3 |
| Büyücü | %28 | %38 | %10 | %8 |
| Suikastçı | %4 | %6 | %2 | %8 |
| Destekçi | %15 | %1 | %74 | %2 |

## Element payları (Karışık tarz)
| Element | Sahadaki pay | Hasar payı | İyileştirme payı | Alınan hasar payı |
|---|---|---|---|---|
| Ateş | %13 | %15 | %9 | %17 |
| Buz | %11 | %12 | %3 | %13 |
| Şimşek | %12 | %13 | %9 | %9 |
| Doğa | %13 | %13 | %5 | %14 |
| Toprak | %13 | %12 | %15 | %13 |
| Su | %14 | %14 | %33 | %13 |
| Işık | %12 | %10 | %12 | %12 |
| Gölge | %12 | %12 | %14 | %11 |

## Boss’lar (kazanılan savaşlarda yenme süresi)
| Boss | Savaş | Ortalama |
|---|---|---|
| Köklerin Hükümdarı | 617 | 31.5 sn |
| Bahçe Prizması | 593 | 34.5 sn |
| Buz Ejderi | 371 | 37.7 sn |
| Kırağı Kraliçesi | 536 | 38.5 sn |
| Gök Çanı | 105 | 35.4 sn |
| Yel Değirmeni | 118 | 33.0 sn |
| Maskeli Dövücü | 177 | 45.8 sn |
| Boşluk Yutucusu | 335 | 58.4 sn |
| Aether Çekirdeği | 108 | 46.1 sn |
| Son Sentineli | 126 | 46.7 sn |

## Atışlar
104411 küre sonucunun %99'i 5 simülasyon saniyesi içinde bitti (en uzun 5.74 sn, ortalama 2.30 sn). Küre başına ortalama enerji bölüm 1/2/3: 13.5 / 23.1 / 32.4. Eşikler: 2 birim 18, 2★ 32, 2★ ve iki 1★ 50, 3★ 76.

## Hedeflerle karşılaştırma
| Ölçüt (GDD §16) | Hedef | Ölçülen | Durum |
|---|---|---|---|
| 5 sn içinde biten atış | ≥ %95 | %99 | tutuyor |
| İlk birleştirme 4. dalgaya kadar | ≥ %80 | %100 | tutuyor |
| Kolay'da 10. dalgaya ulaşma | ≥ %60 | %100 | tutuyor |
| Normal'de bitirme | %45–75 | %68 | tutuyor |
| Üç tarzın bitirme aralığı | %45–75 | %68 / %70 / %48 | tutuyor |
| 3★ bölüm 1–2 içinde (medyan) | ≤ 20. dalga | 9. dalga | tutuyor |
| 4★ bölüm 2–3 içinde (medyan) | 11–30. dalga | 21. dalga | tutuyor |
| Sekiz ocak | baskın veya oynanamaz ocak yok | %68 %57 %70 %48 %70 %73 %65 %40 | tutuyor |
