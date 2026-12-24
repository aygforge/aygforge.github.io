# Denge raporu

Bu dosyayı `node tools/balance.mjs` üretir. Sayılar oyunun kendi motorundan gelir: otomatik oyuncu yalnızca oyuncunun yapabildiği işlemleri kullanır (savaş, düğüm öğrenme, ekipman, yükseltme, tüccar, görev). İnsan oyuncularla ölçüm yapılmadı.

- Çalışma: 4 yapı × 3 tohum × 4 Edition = 48 Edition
- Son bossa ulaşıp kazanan: **48/48**
- Süreler savaş saatidir (1x). Menüde geçen süre yoktur; Çalışma Seferi ile geçen süre de aynı saatten sayılır.

## Edition süreleri (saat, tohum ortalaması; parantezde en kısa–en uzun)

| Yapı | I | II | III | IV | Toplam |
|---|---|---|---|---|---|
| Warblade (kılıç) | 11.4 (10.6–12.2) | 12.5 (12.0–13.0) | 11.3 (10.9–11.9) | 11.6 (11.3–11.9) | 46.8 |
| Spellbow (yay) | 13.0 (12.7–13.3) | 13.8 (13.4–14.1) | 13.8 (13.2–14.1) | 14.7 (14.2–15.6) | 55.2 |
| Arcanist (asa) | 14.1 (13.8–14.6) | 14.3 (14.1–14.7) | 14.1 (13.6–14.8) | 14.3 (13.6–14.6) | 56.7 |
| Hibrit (asa + kılıç ağacı) | 16.4 (15.3–17.6) | 17.4 (17.2–17.6) | 17.0 (16.5–17.5) | 16.3 (16.2–16.4) | 67.1 |

GDD hedefi ilk kampanya için 15–25 saat. Otomatik oyuncu yay, asa ve özellikle kılıç yapısında bunun altında kalır; her puanı ve altını gecikmeden harcadığı için insan oyuncunun daha uzun sürmesi beklenir (ölçülmedi).

## İlk 30 dakika, 5 saat ve kampanya sonu (Edition I)

| Yapı | Tohum | 0,5 sa | 5 sa | Bitiş |
|---|---|---|---|---|
| Warblade (kılıç) | 1 | Sv. 7, güç 96, son temizlenen r01_e | Sv. 32, güç 443, son temizlenen r05_a | Sv. 70, 11.4 sa |
| Warblade (kılıç) | 2 | Sv. 6, güç 73, son temizlenen r01_c | Sv. 29, güç 375, son temizlenen r04_e | Sv. 71, 12.2 sa |
| Warblade (kılıç) | 3 | Sv. 6, güç 74, son temizlenen r01_c | Sv. 29, güç 371, son temizlenen r04_e | Sv. 68, 10.6 sa |
| Spellbow (yay) | 1 | Sv. 6, güç 63, son temizlenen r01_c | Sv. 23, güç 221, son temizlenen r03_e | Sv. 68, 12.7 sa |
| Spellbow (yay) | 2 | Sv. 6, güç 67, son temizlenen r01_c | Sv. 22, güç 202, son temizlenen r03_d | Sv. 70, 12.9 sa |
| Spellbow (yay) | 3 | Sv. 6, güç 67, son temizlenen r01_c | Sv. 21, güç 190, son temizlenen r03_b | Sv. 70, 13.3 sa |
| Arcanist (asa) | 1 | Sv. 6, güç 61, son temizlenen r01_c | Sv. 28, güç 261, son temizlenen r04_b | Sv. 73, 13.8 sa |
| Arcanist (asa) | 2 | Sv. 6, güç 63, son temizlenen r01_c | Sv. 28, güç 248, son temizlenen r04_c | Sv. 70, 14.6 sa |
| Arcanist (asa) | 3 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 28, güç 283, son temizlenen r04_c | Sv. 69, 13.8 sa |
| Hibrit (asa + kılıç ağacı) | 1 | Sv. 6, güç 61, son temizlenen r01_c | Sv. 24, güç 207, son temizlenen r03_e | Sv. 72, 15.3 sa |
| Hibrit (asa + kılıç ağacı) | 2 | Sv. 6, güç 63, son temizlenen r01_c | Sv. 23, güç 192, son temizlenen r03_e | Sv. 75, 17.6 sa |
| Hibrit (asa + kılıç ağacı) | 3 | Sv. 6, güç 65, son temizlenen r01_c | Sv. 25, güç 219, son temizlenen r03_e | Sv. 74, 16.4 sa |

## Seviye farkı ve dövüş başına can kaybı

Aynı kahraman, saat başı, açık olan her çalışma durağında; iksir ve kamp olmadan, dolu canla başlayan 12 dövüşün ortalaması. Değer azami HP’nin yüzdesidir, parantezde dövüş süresi.

| Durağa göre seviyen | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| 3+ altında | %43 (11.3 sn) | %23 (10.8 sn) | %43 (11.8 sn) | %57 (17.6 sn) |
| 2 altı – 1 üstü | %23 (8.6 sn) | %18 (8.7 sn) | %28 (10.0 sn) | %31 (11.1 sn) |
| 2–3 üstü | %18 (7.3 sn) | %10 (7.6 sn) | %19 (8.2 sn) | %19 (8.6 sn) |
| 4–5 üstü | %12 (6.2 sn) | %8 (6.1 sn) | %11 (6.4 sn) | %13 (7.0 sn) |
| 6–7 üstü (rahat sefer) | %8 (5.1 sn) | %4 (5.3 sn) | %8 (5.3 sn) | %9 (6.2 sn) |
| 8–11 üstü | %4 (4.7 sn) | %2 (4.1 sn) | %5 (5.0 sn) | %5 (5.3 sn) |
| 12+ üstü | %2 (3.7 sn) | %1 (3.0 sn) | %2 (3.7 sn) | %2 (4.1 sn) |

## 20 saat eşdeğeri

Çoğu yapı 20. saatte Edition II içindedir:

| Yapı | Tohum | 20. saatteki yer |
|---|---|---|
| Warblade (kılıç) | 1 | Edition II, Sv. 46, r06_c temiz |
| Warblade (kılıç) | 2 | Edition II, Sv. 44, r06_b temiz |
| Warblade (kılıç) | 3 | Edition II, Sv. 51, r06_f temiz |
| Spellbow (yay) | 1 | Edition II, Sv. 30, r04_d temiz |
| Spellbow (yay) | 2 | Edition II, Sv. 29, r04_d temiz |
| Spellbow (yay) | 3 | Edition II, Sv. 30, r04_c temiz |
| Arcanist (asa) | 1 | Edition II, Sv. 30, r04_e temiz |
| Arcanist (asa) | 2 | Edition II, Sv. 30, r04_d temiz |
| Arcanist (asa) | 3 | Edition II, Sv. 33, r04_e temiz |
| Hibrit (asa + kılıç ağacı) | 1 | Edition II, Sv. 22, r03_d temiz |
| Hibrit (asa + kılıç ağacı) | 2 | Edition II, Sv. 14, r02_d temiz |
| Hibrit (asa + kılıç ağacı) | 3 | Edition II, Sv. 18, r02_e temiz |

## Boss denemeleri, Edition I (ortalama deneme / geldiği saat)

| Boss | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| r01_e (mini) | 1.0 / 0.5 | 2.7 / 1.2 | 1.7 / 0.7 | 1.7 / 0.7 |
| r01_f (bölüm) | 2.0 / 0.8 | 2.3 / 1.6 | 2.0 / 1.0 | 3.0 / 1.3 |
| r02_e (mini) | 1.7 / 1.7 | 4.3 / 3.4 | 3.3 / 2.4 | 3.3 / 2.8 |
| r02_f (bölüm) | 1.7 / 1.9 | 3.7 / 4.1 | 2.0 / 2.7 | 3.0 / 3.4 |
| r03_e (mini) | 2.0 / 3.0 | 2.3 / 5.4 | 2.3 / 3.9 | 2.7 / 4.7 |
| r03_f (bölüm) | 2.3 / 3.3 | 2.7 / 5.8 | 2.7 / 4.4 | 3.0 / 5.2 |
| r04_e (mini) | 1.3 / 4.5 | 2.0 / 7.0 | 2.0 / 5.5 | 1.7 / 6.3 |
| r04_f (bölüm) | 2.7 / 5.0 | 2.7 / 7.5 | 2.3 / 5.9 | 2.7 / 6.7 |
| r05_e (mini) | 3.0 / 6.5 | 1.3 / 8.3 | 2.3 / 7.3 | 2.7 / 8.2 |
| r05_f (bölüm) | 1.7 / 6.7 | 1.0 / 8.3 | 2.3 / 7.7 | 3.0 / 8.8 |
| r06_e (mini) | 1.0 / 7.7 | 1.3 / 9.5 | 3.7 / 9.6 | 2.0 / 10.2 |
| r06_f (bölüm) | 2.0 / 8.0 | 2.3 / 9.9 | 2.7 / 10.1 | 2.3 / 10.7 |
| r07_e (mini) | 1.0 / 9.1 | 2.0 / 11.2 | 2.3 / 11.7 | 4.0 / 13.0 |
| r07_f (bölüm) | 2.3 / 9.5 | 2.0 / 11.5 | 3.0 / 12.3 | 3.0 / 13.7 |
| r08_e (mini) | 2.7 / 11.0 | 1.0 / 12.5 | 1.3 / 13.6 | 2.0 / 15.3 |
| r08_f (bölüm) | 2.3 / 11.4 | 2.7 / 13.0 | 2.7 / 14.1 | 5.0 / 16.4 |

## Boss denemeleri, Edition IV (ortalama deneme / geldiği saat)

| Boss | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| r01_e (mini) | 1.0 / 0.4 | 2.7 / 1.0 | 1.3 / 0.5 | 1.3 / 0.5 |
| r01_f (bölüm) | 2.3 / 0.8 | 2.3 / 1.4 | 3.0 / 1.1 | 2.7 / 1.0 |
| r02_e (mini) | 3.7 / 2.4 | 7.0 / 4.2 | 5.0 / 3.2 | 3.7 / 3.1 |
| r02_f (bölüm) | 3.3 / 3.0 | 5.0 / 5.3 | 3.7 / 4.0 | 4.0 / 3.9 |
| r03_e (mini) | 1.7 / 3.7 | 2.7 / 6.3 | 1.7 / 4.7 | 4.3 / 5.4 |
| r03_f (bölüm) | 3.0 / 4.3 | 2.7 / 6.8 | 3.7 / 5.4 | 2.3 / 5.8 |
| r04_e (mini) | 1.0 / 5.0 | 3.7 / 8.5 | 2.3 / 6.5 | 1.7 / 6.7 |
| r04_f (bölüm) | 3.0 / 5.6 | 2.3 / 8.9 | 3.3 / 7.1 | 5.7 / 8.0 |
| r05_e (mini) | 2.7 / 6.6 | 2.7 / 10.0 | 2.3 / 8.1 | 2.7 / 9.0 |
| r05_f (bölüm) | 2.0 / 6.9 | 2.7 / 10.4 | 2.3 / 8.4 | 3.0 / 9.6 |
| r06_e (mini) | 1.3 / 7.8 | 1.7 / 11.1 | 2.3 / 9.5 | 2.7 / 10.8 |
| r06_f (bölüm) | 3.0 / 8.3 | 1.7 / 11.3 | 2.0 / 9.8 | 1.7 / 11.0 |
| r07_e (mini) | 1.0 / 9.0 | 1.0 / 11.9 | 1.7 / 10.8 | 3.7 / 12.7 |
| r07_f (bölüm) | 3.7 / 9.7 | 3.7 / 12.7 | 4.3 / 11.7 | 4.7 / 13.7 |
| r08_e (mini) | 2.3 / 10.7 | 1.7 / 13.5 | 2.3 / 12.8 | 2.3 / 14.9 |
| r08_f (bölüm) | 4.3 / 11.6 | 5.3 / 14.7 | 6.3 / 14.3 | 6.0 / 16.3 |

## Kaynaklar ve koleksiyon (tohum ortalaması)

| Yapı | Galibiyet I | Yenilgi I | Toplam altın (4 Ed.) | İçilen iksir | Farklı ekipman /88 | İz /24 | Başarım /40 | Kalan toz |
|---|---|---|---|---|---|---|---|---|
| Warblade (kılıç) | 2.437 | 26 | 933.901 | 1.782 | 88.0 | 20.7 | 26.7 | 42.0 |
| Spellbow (yay) | 2.765 | 42 | 899.747 | 1.981 | 88.0 | 20.7 | 27.3 | 42.0 |
| Arcanist (asa) | 2.837 | 28 | 1.017.186 | 3.768 | 88.0 | 21.3 | 27.0 | 42.0 |
| Hibrit (asa + kılıç ağacı) | 3.130 | 41 | 1.100.959 | 4.638 | 88.0 | 20.0 | 27.0 | 42.0 |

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
- Geç oyunda en uzun duraklama 8. bölgenin son bossudur; oyuncu burada ekipman yükseltir ya da Çalışma Seferi açar.
- Bölüm sayfaları ilk galibiyette kesindir; hiçbir ölçümde şansa bağlı kilitlenme oluşmadı.
- Hiçbir boss baştan garantili değildir: ortalama deneme sayısı çoğu bossta 1’in üstündedir.
