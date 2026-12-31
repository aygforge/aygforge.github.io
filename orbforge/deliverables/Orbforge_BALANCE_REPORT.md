# ORBFORGE: Aetherfall – Denge raporu

Ölçüm: 2026-12-31 08:39 UTC · sürüm 1.0.0 · Node v22.24.0 · 4 çekirdek · her satır 4 tohum · toplam 60 koşu, 4048 küre sonucu · süre 57 sn.
Komut: `node tools/balance-report.mjs 4`

**Bu sayılar insan oyuncu verisi değildir.** Koşuları `src/sim/bot.js` içindeki kurallı deneme oyuncusu oynar. Oyuncuyla aynı fizik, savaş ve ekonomi kodunu, aynı eylemleri kullanır: nişanı ön izleme tahmininden seçer, birleştirir, dizilişi kurar, modül alır. Yetenekli bir insandan daha zayıf, ilk kez oynayan birinden daha düzenlidir. 4 tohumda bir oranın belirsizliği yaklaşık ±25 puandır.

## Zorluklar (tek element odağı, Kadim Ocak)
| | Bitirme | 10. dalgayı geçen | 20. dalgayı geçen | Çekirdek (10/20/30) | Kaybedilen dalga | Normal dalga | Patron | İlk birleştirme ≤ 4. dalga | İlk kez görülen yıldız (dalga, koşu) |
|---|---|---|---|---|---|---|---|---|---|
| Kolay | %100 | %100 | %100 | 100 / 103 / 91 | %1 | 28.7 sn | 41.1 sn | %100 | 3★ d11 (4) 4★ d24 (4) 5★ – |
| Normal | %75 | %100 | %75 | 100 / 102 / 87 | %4 | 29.3 sn | 48.5 sn | %100 | 3★ d11 (4) 4★ d22 (3) 5★ – |
| Zor | %25 | %75 | %50 | 93 / 95 / 100 | %6 | 29.4 sn | 42.2 sn | %100 | 3★ d9 (3) 4★ d24 (2) 5★ – |
| Kâbus | %0 | %50 | %0 | 85 / 55 / 0 | %7 | 28.5 sn | 46.2 sn | %100 | 3★ d9 (3) 4★ – 5★ – |
| Tufan | %0 | %25 | %0 | 77 / 76 / 0 | %8 | 26.1 sn | 37.9 sn | %100 | 3★ d9 (2) 4★ – 5★ – |

Normal'de biten koşuların toplam savaş süresi ortalama 15.5 dakika (1× hızda, hazırlık süresi hariç). Normal'de koşunun bittiği dalgalar: 24. dalga 1.

## Üç oyun tarzı (Normal)
| | Bitirme | 10. dalgayı geçen | 20. dalgayı geçen | Çekirdek (10/20/30) | Kaybedilen dalga | Normal dalga | Patron | İlk birleştirme ≤ 4. dalga | İlk kez görülen yıldız (dalga, koşu) |
|---|---|---|---|---|---|---|---|---|---|
| Tek element | %75 | %100 | %75 | 100 / 102 / 87 | %4 | 29.3 sn | 48.5 sn | %100 | 3★ d11 (4) 4★ d22 (3) 5★ – |
| Reaksiyon ikilisi | %75 | %100 | %75 | 100 / 102 / 87 | %4 | 29.3 sn | 48.5 sn | %100 | 3★ d11 (4) 4★ d22 (3) 5★ – |
| Karışık | %75 | %100 | %75 | 100 / 102 / 87 | %4 | 29.2 sn | 46.6 sn | %100 | 3★ d11 (4) 4★ d22 (3) 5★ – |
| Tek element, yalnız başlangıç içeriği | %50 | %75 | %75 | 96 / 100 / 36 | %8 | 28.3 sn | 39.5 sn | %100 | 3★ d8 (3) 4★ d23 (3) 5★ – |

Son satır, hiçbir kilit açılmamış yeni profilin içerik havuzuyla oynanmıştır. Kilitler güç değil çeşit açtığı için fark küçük olmalıdır.

## Sekiz ocak (Normal, ocağın kendi elementiyle)
| | Bitirme | 10. dalgayı geçen | 20. dalgayı geçen | Çekirdek (10/20/30) | Kaybedilen dalga | Normal dalga | Patron | İlk birleştirme ≤ 4. dalga | İlk kez görülen yıldız (dalga, koşu) |
|---|---|---|---|---|---|---|---|---|---|
| Kadim Ocak | %75 | %100 | %75 | 100 / 102 / 87 | %4 | 29.3 sn | 48.5 sn | %100 | 3★ d11 (4) 4★ d22 (3) 5★ – |
| Magma Ocağı | %50 | %100 | %100 | 100 / 100 / 90 | %4 | 26.1 sn | 43.5 sn | %100 | 3★ d10 (4) 4★ d25 (4) 5★ – |
| Fırtına Ocağı | %100 | %100 | %100 | 100 / 103 / 90 | %2 | 26.5 sn | 42.5 sn | %100 | 3★ d10 (4) 4★ d24 (4) 5★ – |
| Hiçlik Ocağı | %50 | %100 | %75 | 100 / 95 / 66 | %6 | 28.8 sn | 37.8 sn | %100 | 3★ d12 (4) 4★ d19 (4) 5★ – |
| Yaşam Ocağı | %25 | %100 | %50 | 100 / 94 / 112 | %4 | 25.5 sn | 33.6 sn | %100 | 3★ d8 (4) 4★ d20 (3) 5★ – |
| Kristal Ocağı | %50 | %100 | %75 | 100 / 99 / 106 | %3 | 27.2 sn | 42.4 sn | %100 | 3★ d7 (4) 4★ d18 (4) 5★ – |
| Güneş Ocağı | %50 | %100 | %100 | 100 / 100 / 82 | %3 | 29.7 sn | 44.8 sn | %100 | 3★ d8 (4) 4★ d18 (4) 5★ – |
| Kaos Ocağı | %50 | %100 | %75 | 100 / 99 / 98 | %4 | 28.2 sn | 51.1 sn | %100 | 3★ d12 (4) 4★ d22 (4) 5★ – |

## Başlangıç elementine göre (üç tarz birlikte)
| Element | Koşu | Bitirme | 20. dalgayı geçen |
|---|---|---|---|
| Ateş | 0 | %NaN | %NaN |
| Buz | 3 | %0 | %0 |
| Şimşek | 3 | %100 | %100 |
| Doğa | 3 | %100 | %100 |
| Toprak | 3 | %100 | %100 |
| Su | 0 | %NaN | %NaN |
| Işık | 0 | %NaN | %NaN |
| Gölge | 0 | %NaN | %NaN |

## Sınıf payları (sahadaki birlikler, üç tarz birlikte)
| Sınıf | Sahadaki pay | Hasar payı | İyileştirme payı | Alınan hasar payı |
|---|---|---|---|---|
| Muhafız | %25 | %17 | %5 | %46 |
| Savaşçı | %18 | %21 | %6 | %32 |
| Nişancı | %14 | %24 | %0 | %3 |
| Büyücü | %23 | %30 | %1 | %6 |
| Suikastçı | %5 | %8 | %1 | %11 |
| Destekçi | %15 | %0 | %87 | %2 |

## Element payları (Karışık tarz)
| Element | Sahadaki pay | Hasar payı | İyileştirme payı | Alınan hasar payı |
|---|---|---|---|---|
| Ateş | %0 | %0 | %0 | %0 |
| Buz | %20 | %15 | %17 | %17 |
| Şimşek | %27 | %28 | %13 | %18 |
| Doğa | %29 | %30 | %38 | %34 |
| Toprak | %24 | %27 | %30 | %31 |
| Su | %0 | %0 | %0 | %0 |
| Işık | %0 | %0 | %2 | %0 |
| Gölge | %0 | %0 | %0 | %0 |

## Patronlar (kazanılan savaşlarda yenme süresi)
| Patron | Savaş | Ortalama |
|---|---|---|
| Köklerin Hükümdarı | 39 | 30.8 sn |
| Bahçe Prizması | 14 | 37.7 sn |
| Buz Ejderi | 23 | 36.1 sn |
| Kırağı Kraliçesi | 10 | 49.3 sn |
| Gök Çanı | 8 | 42.9 sn |
| Boşluk Yutucusu | 26 | 62.4 sn |
| Aether Çekirdeği | 2 | 58.4 sn |
| Son Sentineli | 3 | 65.0 sn |

## Atışlar
4048 küre sonucunun %99'i 5 simülasyon saniyesi içinde bitti (en uzun 5.74 sn, ortalama 2.52 sn). Küre başına ortalama enerji bölüm 1/2/3: 13.8 / 23.6 / 32.2. Eşikler: 2 birim 18, 2★ 32, 2★ ve iki 1★ 50, 3★ 76.

## Hedeflerle karşılaştırma
| Ölçüt (GDD §16) | Hedef | Ölçülen | Durum |
|---|---|---|---|
| 5 sn içinde biten atış | ≥ %95 | %99 | tutuyor |
| İlk birleştirme 4. dalgaya kadar | ≥ %80 | %100 | tutuyor |
| Kolay'da 10. dalgaya ulaşma | ≥ %60 | %100 | tutuyor |
| Normal'de bitirme | %45–75 | %75 | tutuyor |
| Üç tarzın bitirme aralığı | %45–75 | %75 / %75 / %75 | tutuyor |
| 3★ bölüm 1–2 içinde (medyan) | ≤ 20. dalga | 11. dalga | tutuyor |
| 4★ bölüm 2–3 içinde (medyan) | 11–30. dalga | 22. dalga | tutuyor |
| Sekiz ocak | baskın veya oynanamaz ocak yok | %75 %50 %100 %50 %25 %50 %50 %50 | **tutmuyor** |
