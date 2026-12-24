# Denge raporu

Bu dosyayı `node tools/balance.mjs` üretir. Sayılar oyunun kendi motorundan gelir: otomatik oyuncu yalnızca oyuncunun yapabildiği işlemleri kullanır (savaş, düğüm öğrenme, ekipman, yükseltme, tüccar, görev). İnsan oyuncularla ölçüm yapılmadı.

- Çalışma: 4 yapı × 3 tohum × 4 Edition = 48 Edition
- Son bossa ulaşıp kazanan: **48/48**
- Süreler savaş saatidir (1x). Menüde geçen süre yoktur; otomatik oyuncu Çalışma Seferi kullanmaz. Kampı bir oyuncu gibi elle kurar: canı dövüş arasında %30’un, boss öncesinde %90’ın altındaysa.

## Edition süreleri (saat, tohum ortalaması; parantezde en kısa–en uzun)

| Yapı | I | II | III | IV | Toplam |
|---|---|---|---|---|---|
| Warblade (kılıç) | 11.6 (11.3–11.8) | 11.0 (10.1–12.0) | 11.0 (10.4–11.5) | 10.9 (10.4–11.6) | 44.5 |
| Spellbow (yay) | 11.9 (11.7–12.1) | 12.7 (12.3–13.5) | 12.4 (12.2–12.5) | 12.6 (12.0–13.1) | 49.6 |
| Arcanist (asa) | 14.0 (13.9–14.4) | 14.0 (13.8–14.3) | 13.1 (12.4–13.9) | 14.4 (14.1–14.8) | 55.5 |
| Hibrit (asa + kılıç ağacı) | 16.6 (16.3–17.1) | 15.3 (14.3–17.2) | 15.8 (14.8–17.0) | 15.8 (15.1–17.1) | 63.5 |

GDD hedefi ilk kampanya için 15–25 saat. Otomatik oyuncu yay, asa ve özellikle kılıç yapısında bunun altında kalır; her puanı ve altını gecikmeden harcadığı için insan oyuncunun daha uzun sürmesi beklenir (ölçülmedi).

## İlk 30 dakika, 5 saat ve kampanya sonu (Edition I)

| Yapı | Tohum | 0,5 sa | 5 sa | Bitiş |
|---|---|---|---|---|
| Warblade (kılıç) | 1 | Sv. 7, güç 95, son temizlenen r01_f | Sv. 32, güç 467, son temizlenen r04_f | Sv. 70, 11.8 sa |
| Warblade (kılıç) | 2 | Sv. 6, güç 73, son temizlenen r01_c | Sv. 29, güç 382, son temizlenen r04_e | Sv. 70, 11.8 sa |
| Warblade (kılıç) | 3 | Sv. 6, güç 74, son temizlenen r01_c | Sv. 32, güç 432, son temizlenen r04_f | Sv. 69, 11.3 sa |
| Spellbow (yay) | 1 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 23, güç 228, son temizlenen r03_e | Sv. 67, 11.8 sa |
| Spellbow (yay) | 2 | Sv. 6, güç 64, son temizlenen r01_c | Sv. 25, güç 257, son temizlenen r03_f | Sv. 69, 12.1 sa |
| Spellbow (yay) | 3 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 24, güç 228, son temizlenen r03_e | Sv. 68, 11.7 sa |
| Arcanist (asa) | 1 | Sv. 6, güç 61, son temizlenen r01_c | Sv. 27, güç 249, son temizlenen r04_b | Sv. 70, 13.9 sa |
| Arcanist (asa) | 2 | Sv. 6, güç 63, son temizlenen r01_c | Sv. 30, güç 280, son temizlenen r04_d | Sv. 71, 13.9 sa |
| Arcanist (asa) | 3 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 27, güç 234, son temizlenen r04_a | Sv. 69, 14.4 sa |
| Hibrit (asa + kılıç ağacı) | 1 | Sv. 6, güç 61, son temizlenen r01_c | Sv. 24, güç 212, son temizlenen r03_e | Sv. 72, 17.1 sa |
| Hibrit (asa + kılıç ağacı) | 2 | Sv. 6, güç 63, son temizlenen r01_c | Sv. 24, güç 207, son temizlenen r03_e | Sv. 74, 16.3 sa |
| Hibrit (asa + kılıç ağacı) | 3 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 25, güç 220, son temizlenen r03_e | Sv. 72, 16.3 sa |

## Seviye farkı ve dövüş başına can kaybı

Aynı kahraman, saat başı, açık olan her çalışma durağında; iksir ve kamp olmadan, dolu canla başlayan 12 dövüşün ortalaması. Değer azami HP’nin yüzdesidir, parantezde dövüş süresi.

| Durağa göre seviyen | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| 3+ altında | %35 (11.3 sn) | %19 (8.8 sn) | %45 (11.6 sn) | %52 (16.2 sn) |
| 2 altı – 1 üstü | %24 (8.6 sn) | %14 (8.5 sn) | %23 (9.0 sn) | %30 (11.0 sn) |
| 2–3 üstü | %17 (6.8 sn) | %8 (6.5 sn) | %17 (7.0 sn) | %20 (8.9 sn) |
| 4–5 üstü | %11 (5.8 sn) | %7 (6.1 sn) | %11 (6.4 sn) | %13 (7.1 sn) |
| 6–7 üstü (rahat sefer) | %9 (5.8 sn) | %4 (5.5 sn) | %8 (5.5 sn) | %9 (6.4 sn) |
| 8–11 üstü | %4 (4.7 sn) | %2 (4.2 sn) | %4 (4.3 sn) | %5 (5.2 sn) |
| 12+ üstü | %2 (3.7 sn) | %1 (3.1 sn) | %2 (3.8 sn) | %2 (4.2 sn) |

## 20 saat eşdeğeri

Çoğu yapı 20. saatte Edition II içindedir:

| Yapı | Tohum | 20. saatteki yer |
|---|---|---|
| Warblade (kılıç) | 1 | Edition II, Sv. 46, r06_b temiz |
| Warblade (kılıç) | 2 | Edition II, Sv. 52, r07_c temiz |
| Warblade (kılıç) | 3 | Edition II, Sv. 56, r07_e temiz |
| Spellbow (yay) | 1 | Edition II, Sv. 38, r05_e temiz |
| Spellbow (yay) | 2 | Edition II, Sv. 39, r05_e temiz |
| Spellbow (yay) | 3 | Edition II, Sv. 39, r05_e temiz |
| Arcanist (asa) | 1 | Edition II, Sv. 35, r05_a temiz |
| Arcanist (asa) | 2 | Edition II, Sv. 38, r05_c temiz |
| Arcanist (asa) | 3 | Edition II, Sv. 29, r04_c temiz |
| Hibrit (asa + kılıç ağacı) | 1 | Edition II, Sv. 16, r02_e temiz |
| Hibrit (asa + kılıç ağacı) | 2 | Edition II, Sv. 19, r03_b temiz |
| Hibrit (asa + kılıç ağacı) | 3 | Edition II, Sv. 21, r03_d temiz |

## Boss denemeleri, Edition I (ortalama deneme / geldiği saat)

| Boss | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| r01_e (mini) | 1.0 / 0.5 | 2.3 / 0.9 | 1.3 / 0.6 | 2.3 / 0.9 |
| r01_f (bölüm) | 1.7 / 0.7 | 1.3 / 1.1 | 3.0 / 1.2 | 2.7 / 1.4 |
| r02_e (mini) | 2.3 / 1.9 | 2.3 / 2.5 | 2.3 / 2.3 | 2.7 / 2.8 |
| r02_f (bölüm) | 1.3 / 2.0 | 5.3 / 3.7 | 2.7 / 2.8 | 2.7 / 3.3 |
| r03_e (mini) | 2.0 / 3.0 | 1.3 / 4.6 | 2.7 / 4.1 | 2.7 / 4.7 |
| r03_f (bölüm) | 2.0 / 3.3 | 3.0 / 5.2 | 2.0 / 4.4 | 3.7 / 5.4 |
| r04_e (mini) | 1.3 / 4.6 | 2.0 / 6.3 | 2.7 / 5.7 | 1.3 / 6.4 |
| r04_f (bölüm) | 2.7 / 5.0 | 2.0 / 6.6 | 1.7 / 5.9 | 3.3 / 7.0 |
| r05_e (mini) | 3.0 / 6.6 | 1.0 / 7.5 | 2.0 / 7.2 | 2.0 / 8.3 |
| r05_f (bölüm) | 3.0 / 7.2 | 1.3 / 7.6 | 1.7 / 7.4 | 2.7 / 8.7 |
| r06_e (mini) | 1.0 / 8.1 | 2.3 / 9.0 | 4.0 / 9.5 | 3.0 / 10.6 |
| r06_f (bölüm) | 2.0 / 8.4 | 1.7 / 9.2 | 1.7 / 9.7 | 3.3 / 11.3 |
| r07_e (mini) | 1.0 / 9.4 | 2.3 / 10.5 | 1.0 / 11.1 | 2.0 / 13.0 |
| r07_f (bölüm) | 2.3 / 9.8 | 1.0 / 10.5 | 4.7 / 12.1 | 3.3 / 13.7 |
| r08_e (mini) | 2.0 / 11.1 | 1.0 / 11.5 | 1.7 / 13.5 | 3.3 / 15.9 |
| r08_f (bölüm) | 2.7 / 11.6 | 2.3 / 11.9 | 2.7 / 14.0 | 3.3 / 16.6 |

## Boss denemeleri, Edition IV (ortalama deneme / geldiği saat)

| Boss | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| r01_e (mini) | 1.0 / 0.6 | 1.3 / 0.8 | 1.0 / 0.6 | 1.0 / 0.6 |
| r01_f (bölüm) | 1.3 / 0.7 | 1.7 / 1.0 | 1.7 / 0.8 | 3.0 / 1.1 |
| r02_e (mini) | 2.3 / 1.7 | 1.3 / 3.0 | 3.0 / 3.0 | 4.0 / 3.3 |
| r02_f (bölüm) | 2.3 / 2.0 | 5.3 / 4.1 | 2.7 / 3.5 | 3.7 / 4.0 |
| r03_e (mini) | 2.3 / 3.2 | 2.3 / 5.4 | 2.3 / 4.6 | 2.0 / 4.9 |
| r03_f (bölüm) | 2.0 / 3.5 | 2.3 / 5.8 | 3.3 / 5.3 | 3.3 / 5.5 |
| r04_e (mini) | 1.0 / 4.4 | 2.0 / 7.0 | 2.7 / 6.5 | 1.0 / 6.3 |
| r04_f (bölüm) | 3.0 / 4.9 | 2.7 / 7.4 | 2.0 / 6.8 | 4.3 / 7.2 |
| r05_e (mini) | 2.7 / 6.2 | 2.0 / 8.4 | 2.7 / 8.0 | 2.0 / 8.1 |
| r05_f (bölüm) | 1.7 / 6.4 | 3.0 / 8.9 | 2.3 / 8.4 | 3.7 / 8.8 |
| r06_e (mini) | 1.0 / 7.3 | 1.0 / 9.5 | 1.7 / 9.3 | 2.0 / 9.8 |
| r06_f (bölüm) | 4.3 / 8.2 | 2.3 / 9.8 | 4.0 / 10.1 | 3.7 / 10.6 |
| r07_e (mini) | 1.0 / 8.8 | 1.0 / 10.5 | 1.7 / 11.0 | 1.7 / 11.9 |
| r07_f (bölüm) | 3.0 / 9.4 | 2.7 / 10.9 | 4.0 / 11.8 | 5.7 / 13.2 |
| r08_e (mini) | 2.0 / 10.3 | 1.7 / 11.7 | 2.7 / 13.1 | 4.0 / 14.8 |
| r08_f (bölüm) | 3.3 / 10.9 | 4.3 / 12.6 | 5.7 / 14.4 | 4.7 / 15.8 |

## Kaynaklar ve koleksiyon (tohum ortalaması)

| Yapı | Galibiyet I | Yenilgi I | Toplam altın (4 Ed.) | İçilen iksir | Farklı ekipman /88 | İz /24 | Başarım /40 | Kalan toz |
|---|---|---|---|---|---|---|---|---|
| Warblade (kılıç) | 2.528 | 30 | 888.764 | 1.833 | 87.7 | 21.3 | 26.3 | 42.0 |
| Spellbow (yay) | 2.697 | 31 | 899.813 | 1.791 | 88.0 | 20.3 | 27.3 | 42.0 |
| Arcanist (asa) | 2.816 | 27 | 978.796 | 3.915 | 88.0 | 21.3 | 27.0 | 42.0 |
| Hibrit (asa + kılıç ağacı) | 3.168 | 41 | 1.052.734 | 4.518 | 88.0 | 21.3 | 27.0 | 42.0 |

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
