# Denge raporu

Bu dosyayı `node tools/balance.mjs` üretir. Sayılar oyunun kendi motorundan gelir: otomatik oyuncu yalnızca oyuncunun yapabildiği işlemleri kullanır (savaş, düğüm öğrenme, ekipman, yükseltme, tüccar, görev). İnsan oyuncularla ölçüm yapılmadı.

- Çalışma: 4 yapı × 3 tohum × 4 Edition = 48 Edition
- Son bossa ulaşıp kazanan: **48/48**
- Süreler savaş saatidir (1x). Menüde geçen süre yoktur; otomatik oyuncu Çalışma Seferi kullanmaz. Kampı bir oyuncu gibi elle kurar: canı dövüş arasında %30’un, boss öncesinde %90’ın altındaysa.

## Edition süreleri (saat, tohum ortalaması; parantezde en kısa–en uzun)

| Yapı | I | II | III | IV | Toplam |
|---|---|---|---|---|---|
| Warblade (kılıç) | 13.6 (13.6–13.7) | 13.3 (12.9–14.1) | 12.9 (12.3–13.6) | 13.0 (12.7–13.2) | 52.9 |
| Spellbow (yay) | 12.4 (12.0–12.7) | 13.0 (12.0–13.8) | 12.6 (12.5–12.7) | 13.8 (13.4–14.4) | 51.9 |
| Arcanist (asa) | 15.5 (15.0–15.8) | 14.2 (13.3–15.4) | 14.0 (13.1–14.4) | 13.9 (12.9–14.4) | 57.5 |
| Hibrit (asa + kılıç ağacı) | 16.8 (15.9–17.8) | 16.4 (14.9–17.4) | 16.2 (15.0–17.9) | 16.3 (15.9–16.8) | 65.7 |

GDD hedefi ilk kampanya için 15–25 saat. Otomatik oyuncu yay, asa ve özellikle kılıç yapısında bunun altında kalır; her puanı ve altını gecikmeden harcadığı için insan oyuncunun daha uzun sürmesi beklenir (ölçülmedi).

## İlk 30 dakika, 5 saat ve kampanya sonu (Edition I)

| Yapı | Tohum | 0,5 sa | 5 sa | Bitiş |
|---|---|---|---|---|
| Warblade (kılıç) | 1 | Sv. 7, güç 93, son temizlenen r01_e | Sv. 29, güç 356, son temizlenen r04_e | Sv. 71, 13.6 sa |
| Warblade (kılıç) | 2 | Sv. 6, güç 74, son temizlenen r01_c | Sv. 27, güç 340, son temizlenen r04_c | Sv. 70, 13.7 sa |
| Warblade (kılıç) | 3 | Sv. 6, güç 74, son temizlenen r01_c | Sv. 27, güç 319, son temizlenen r04_c | Sv. 71, 13.6 sa |
| Spellbow (yay) | 1 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 25, güç 264, son temizlenen r03_f | Sv. 69, 12.5 sa |
| Spellbow (yay) | 2 | Sv. 6, güç 64, son temizlenen r01_c | Sv. 21, güç 212, son temizlenen r03_d | Sv. 70, 12.7 sa |
| Spellbow (yay) | 3 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 23, güç 208, son temizlenen r03_d | Sv. 66, 12.0 sa |
| Arcanist (asa) | 1 | Sv. 6, güç 61, son temizlenen r01_c | Sv. 26, güç 215, son temizlenen r03_f | Sv. 73, 15.0 sa |
| Arcanist (asa) | 2 | Sv. 6, güç 64, son temizlenen r01_c | Sv. 27, güç 253, son temizlenen r04_b | Sv. 72, 15.8 sa |
| Arcanist (asa) | 3 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 26, güç 233, son temizlenen r04_a | Sv. 72, 15.8 sa |
| Hibrit (asa + kılıç ağacı) | 1 | Sv. 6, güç 61, son temizlenen r01_c | Sv. 24, güç 206, son temizlenen r03_e | Sv. 72, 16.6 sa |
| Hibrit (asa + kılıç ağacı) | 2 | Sv. 6, güç 64, son temizlenen r01_c | Sv. 26, güç 261, son temizlenen r04_a | Sv. 73, 15.9 sa |
| Hibrit (asa + kılıç ağacı) | 3 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 23, güç 193, son temizlenen r03_e | Sv. 74, 17.8 sa |

## Seviye farkı ve dövüş başına can kaybı

Aynı kahraman, saat başı, açık olan her çalışma durağında; iksir ve kamp olmadan, dolu canla başlayan 12 dövüşün ortalaması. Değer azami HP’nin yüzdesidir, parantezde dövüş süresi.

| Durağa göre seviyen | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| 3+ altında | %35 (10.4 sn) | %23 (10.9 sn) | %49 (15.2 sn) | %52 (17.0 sn) |
| 2 altı – 1 üstü | %24 (8.9 sn) | %14 (8.3 sn) | %28 (10.2 sn) | %33 (12.4 sn) |
| 2–3 üstü | %16 (6.9 sn) | %9 (6.7 sn) | %19 (8.5 sn) | %21 (9.3 sn) |
| 4–5 üstü | %13 (6.4 sn) | %7 (6.9 sn) | %14 (7.3 sn) | %15 (7.6 sn) |
| 6–7 üstü (rahat sefer) | %8 (5.2 sn) | %4 (5.1 sn) | %8 (5.6 sn) | %10 (6.4 sn) |
| 8–11 üstü | %4 (4.6 sn) | %2 (4.4 sn) | %6 (5.5 sn) | %6 (6.0 sn) |
| 12+ üstü | %2 (3.7 sn) | %1 (3.0 sn) | %2 (4.3 sn) | %2 (4.4 sn) |

## 20 saat eşdeğeri

Çoğu yapı 20. saatte Edition II içindedir:

| Yapı | Tohum | 20. saatteki yer |
|---|---|---|
| Warblade (kılıç) | 1 | Edition II, Sv. 34, r05_b temiz |
| Warblade (kılıç) | 2 | Edition II, Sv. 36, r05_b temiz |
| Warblade (kılıç) | 3 | Edition II, Sv. 36, r05_c temiz |
| Spellbow (yay) | 1 | Edition II, Sv. 36, r05_c temiz |
| Spellbow (yay) | 2 | Edition II, Sv. 30, r04_e temiz |
| Spellbow (yay) | 3 | Edition II, Sv. 40, r05_e temiz |
| Arcanist (asa) | 1 | Edition II, Sv. 28, r04_b temiz |
| Arcanist (asa) | 2 | Edition II, Sv. 23, r03_f temiz |
| Arcanist (asa) | 3 | Edition II, Sv. 26, r03_f temiz |
| Hibrit (asa + kılıç ağacı) | 1 | Edition II, Sv. 19, r03_a temiz |
| Hibrit (asa + kılıç ağacı) | 2 | Edition II, Sv. 22, r03_d temiz |
| Hibrit (asa + kılıç ağacı) | 3 | Edition II, Sv. 13, r02_c temiz |

## Boss denemeleri, Edition I (ortalama deneme / geldiği saat)

| Boss | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| r01_e (mini) | 1.3 / 0.6 | 2.0 / 0.9 | 1.3 / 0.7 | 1.7 / 0.8 |
| r01_f (bölüm) | 2.0 / 0.9 | 1.7 / 1.1 | 2.7 / 1.1 | 3.3 / 1.4 |
| r02_e (mini) | 1.3 / 1.8 | 1.3 / 2.3 | 2.7 / 2.5 | 2.0 / 2.7 |
| r02_f (bölüm) | 3.0 / 2.3 | 5.3 / 3.5 | 1.7 / 2.7 | 2.3 / 3.0 |
| r03_e (mini) | 1.7 / 3.4 | 3.0 / 4.9 | 2.7 / 4.2 | 3.0 / 4.6 |
| r03_f (bölüm) | 2.3 / 3.8 | 1.7 / 5.1 | 3.0 / 4.7 | 3.0 / 5.2 |
| r04_e (mini) | 1.7 / 5.2 | 2.0 / 6.4 | 1.7 / 5.9 | 1.0 / 6.1 |
| r04_f (bölüm) | 3.7 / 6.0 | 2.7 / 6.8 | 3.0 / 6.5 | 3.0 / 6.6 |
| r05_e (mini) | 3.0 / 7.6 | 1.0 / 7.6 | 2.7 / 7.9 | 1.3 / 7.8 |
| r05_f (bölüm) | 2.0 / 7.9 | 1.3 / 7.7 | 1.3 / 8.1 | 4.7 / 8.8 |
| r06_e (mini) | 1.0 / 9.1 | 1.7 / 9.0 | 4.0 / 10.2 | 1.7 / 10.2 |
| r06_f (bölüm) | 3.0 / 9.7 | 2.3 / 9.4 | 3.0 / 10.8 | 5.0 / 11.4 |
| r07_e (mini) | 1.0 / 10.9 | 1.7 / 10.6 | 2.7 / 12.5 | 2.0 / 13.2 |
| r07_f (bölüm) | 2.7 / 11.4 | 2.0 / 10.9 | 2.3 / 12.9 | 2.7 / 13.7 |
| r08_e (mini) | 3.0 / 13.2 | 1.0 / 11.9 | 2.3 / 14.6 | 4.0 / 16.1 |
| r08_f (bölüm) | 2.3 / 13.6 | 2.7 / 12.4 | 4.3 / 15.5 | 3.3 / 16.8 |

## Boss denemeleri, Edition IV (ortalama deneme / geldiği saat)

| Boss | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| r01_e (mini) | 1.0 / 0.6 | 1.0 / 0.7 | 1.0 / 0.6 | 1.0 / 0.6 |
| r01_f (bölüm) | 1.3 / 0.7 | 2.3 / 1.0 | 2.0 / 0.9 | 3.3 / 1.1 |
| r02_e (mini) | 1.3 / 1.8 | 1.3 / 2.9 | 3.0 / 2.6 | 3.7 / 3.1 |
| r02_f (bölüm) | 3.3 / 2.4 | 7.3 / 4.4 | 2.7 / 3.1 | 4.3 / 3.9 |
| r03_e (mini) | 2.3 / 3.5 | 2.0 / 5.3 | 2.3 / 4.2 | 4.0 / 5.2 |
| r03_f (bölüm) | 2.3 / 3.9 | 3.0 / 5.7 | 3.0 / 4.8 | 2.3 / 5.5 |
| r04_e (mini) | 1.0 / 4.8 | 1.3 / 6.8 | 1.0 / 5.5 | 1.0 / 6.4 |
| r04_f (bölüm) | 5.3 / 5.9 | 3.0 / 7.4 | 5.3 / 6.7 | 4.7 / 7.4 |
| r05_e (mini) | 2.7 / 7.0 | 2.3 / 8.4 | 1.3 / 7.3 | 2.0 / 8.4 |
| r05_f (bölüm) | 2.0 / 7.3 | 3.3 / 9.1 | 4.0 / 8.2 | 4.0 / 9.2 |
| r06_e (mini) | 1.0 / 8.1 | 1.0 / 9.6 | 1.7 / 9.1 | 3.3 / 10.6 |
| r06_f (bölüm) | 4.0 / 9.0 | 2.7 / 10.1 | 2.0 / 9.4 | 2.3 / 11.0 |
| r07_e (mini) | 1.3 / 9.9 | 1.3 / 10.8 | 1.7 / 10.4 | 1.7 / 12.3 |
| r07_f (bölüm) | 4.3 / 10.8 | 2.7 / 11.3 | 5.7 / 11.7 | 6.0 / 13.6 |
| r08_e (mini) | 2.7 / 12.0 | 1.7 / 12.1 | 2.3 / 12.8 | 2.0 / 14.7 |
| r08_f (bölüm) | 4.7 / 13.0 | 7.3 / 13.8 | 5.0 / 13.9 | 6.7 / 16.3 |

## Kaynaklar ve koleksiyon (tohum ortalaması)

| Yapı | Galibiyet I | Yenilgi I | Toplam altın (4 Ed.) | İçilen iksir | Farklı ekipman /88 | İz /24 | Başarım /40 | Kalan toz |
|---|---|---|---|---|---|---|---|---|
| Warblade (kılıç) | 2.553 | 28 | 926.193 | 1.759 | 88.0 | 22.3 | 27.0 | 42.0 |
| Spellbow (yay) | 2.632 | 32 | 938.541 | 1.704 | 88.0 | 21.0 | 27.0 | 42.0 |
| Arcanist (asa) | 2.980 | 45 | 1.042.956 | 4.004 | 88.0 | 21.3 | 27.0 | 42.0 |
| Hibrit (asa + kılıç ağacı) | 3.069 | 40 | 1.074.333 | 4.700 | 88.0 | 21.7 | 27.0 | 42.0 |

## GDD tablosuna göre ayar

GDD 7.1 taban tablosu ve boss çarpanları olduğu gibi durur. Üstüne `src/data/balance.js` içindeki `TUNE` çarpanları gelir (dizinin sırası bölge numarası):

- Normal düşman HP: `[2.45,1.9,2,1.9,1.7,1.5,1.3,1.1]`
- Normal düşman ATK: `[1.7,1,0.9,0.95,0.7,0.75,0.62,0.57]`
- Mini boss: `[2.9,1.85,1.65,2.3,1.75,1.6,2.5,1.8]`
- Bölüm bossu: `[2.05,1.3,1.5,1.35,1.45,1.6,1.35,1.4]`
- Edition’a göre ayarın üssü: `[1,0.8,0.65,0.5]` (GDD’nin Edition çarpanları değişmedi, yalnızca bizim ayarımız ileri Edition’larda yumuşar)
- İlk duraklar (seviye 1–6): HP `[0.55,0.65,0.78,0.85,0.92,0.97]`, ATK `[0.46,0.6,0.72,0.82,0.92,0.97]`. Seviye 1 kahraman I. bölgenin tam gücüne dayanamadığı için rampa var.
- XP çarpanı (seviye, çarpan): `[[1,1],[4,1.5],[8,1.9],[12,2],[20,2],[30,2],[40,2],[50,2],[60,2.05],[70,2.3],[80,3]]`
- Seviye farkı (seviye başına): verilen hasar ±%3, alınan hasar ∓%5; 3 seviyeden sonra XP %10 azalır, en az %12
- Can yenilenmesi (saniyede azami HP’nin yüzdesi): yürürken 0, kampta 3, kasabada 5

1.1.0 değişikliği: 1.0.2’de dövüşler arasında can kendiliğinden doluyordu ve düşmanlar kahramanın çok gerisinde kalıyordu. Artık denk bölgede her dövüş belirgin can götürür, iksir ya da kamp gerekir; durağın 6 seviye üstünde sefer rahattır.

## Bilinen eğilimler

- Hibrit yapı en yavaş olandır: iki silah ağacına puan böldüğü için son bossa daha çok hazırlık gerekir, ama her ölçümde bitirir.
- Geç oyunda en uzun duraklama 8. bölgenin son bossudur; oyuncu burada ekipman yükseltir ya da önceki duraklarda güçlenir.
- Bölüm sayfaları ilk galibiyette kesindir; hiçbir ölçümde şansa bağlı kilitlenme oluşmadı.
- Hiçbir boss baştan garantili değildir: ortalama deneme sayısı çoğu bossta 1’in üstündedir.
