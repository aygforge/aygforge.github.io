# Denge raporu

Bu dosyayı `node tools/balance.mjs` üretir. Sayılar oyunun kendi motorundan gelir: otomatik oyuncu yalnızca oyuncunun yapabildiği işlemleri kullanır (savaş, düğüm öğrenme, ekipman, yükseltme, tüccar, görev). İnsan oyuncularla ölçüm yapılmadı.

- Çalışma: 4 yapı × 3 tohum × 4 Edition = 48 Edition
- Son bossa ulaşıp kazanan: **48/48**
- Süreler savaş saatidir (1x). Menüde geçen süre yoktur; Çalışma Seferi ile geçen süre de aynı saatten sayılır.

## Edition süreleri (saat, tohum ortalaması; parantezde en kısa–en uzun)

| Yapı | I | II | III | IV | Toplam |
|---|---|---|---|---|---|
| Warblade (kılıç) | 16.6 (14.0–19.0) | 14.4 (13.3–15.8) | 13.4 (12.6–14.7) | 14.2 (12.4–16.1) | 58.6 |
| Spellbow (yay) | 11.3 (11.0–11.8) | 12.3 (11.9–12.8) | 11.7 (10.1–12.8) | 12.0 (11.6–12.4) | 47.3 |
| Arcanist (asa) | 14.2 (13.7–14.8) | 15.2 (14.2–15.9) | 11.5 (10.7–12.5) | 12.6 (12.2–13.3) | 53.5 |
| Hibrit (asa + kılıç ağacı) | 18.5 (17.6–20.0) | 18.7 (17.5–20.0) | 18.1 (16.2–21.0) | 19.1 (17.6–20.1) | 74.4 |

GDD hedefi ilk kampanya için 15–25 saat. Yay ve asa yapılarında otomatik oyuncu bunun biraz altında kalır; her puanı ve altını gecikmeden harcadığı için insan oyuncunun daha uzun sürmesi beklenir (ölçülmedi).

## İlk 30 dakika, 5 saat ve kampanya sonu (Edition I)

| Yapı | Tohum | 0,5 sa | 5 sa | Bitiş |
|---|---|---|---|---|
| Warblade (kılıç) | 1 | Sv. 11, güç 115, son temizlenen r02_b | Sv. 35, güç 471, son temizlenen r05_d | Sv. 72, 19.0 sa |
| Warblade (kılıç) | 2 | Sv. 10, güç 102, son temizlenen r01_e | Sv. 39, güç 502, son temizlenen r05_e | Sv. 66, 14.0 sa |
| Warblade (kılıç) | 3 | Sv. 10, güç 98, son temizlenen r01_e | Sv. 38, güç 523, son temizlenen r05_e | Sv. 70, 16.8 sa |
| Spellbow (yay) | 1 | Sv. 10, güç 94, son temizlenen r01_e | Sv. 39, güç 462, son temizlenen r06_a | Sv. 61, 11.0 sa |
| Spellbow (yay) | 2 | Sv. 9, güç 81, son temizlenen r01_e | Sv. 37, güç 397, son temizlenen r05_d | Sv. 62, 11.8 sa |
| Spellbow (yay) | 3 | Sv. 9, güç 79, son temizlenen r01_e | Sv. 37, güç 411, son temizlenen r05_e | Sv. 59, 11.0 sa |
| Arcanist (asa) | 1 | Sv. 10, güç 82, son temizlenen r01_e | Sv. 39, güç 455, son temizlenen r06_d | Sv. 67, 14.2 sa |
| Arcanist (asa) | 2 | Sv. 10, güç 89, son temizlenen r01_e | Sv. 39, güç 386, son temizlenen r05_e | Sv. 65, 13.7 sa |
| Arcanist (asa) | 3 | Sv. 10, güç 83, son temizlenen r01_e | Sv. 38, güç 402, son temizlenen r06_d | Sv. 67, 14.8 sa |
| Hibrit (asa + kılıç ağacı) | 1 | Sv. 10, güç 79, son temizlenen r01_e | Sv. 35, güç 380, son temizlenen r05_e | Sv. 69, 20.0 sa |
| Hibrit (asa + kılıç ağacı) | 2 | Sv. 10, güç 89, son temizlenen r01_e | Sv. 37, güç 364, son temizlenen r05_e | Sv. 68, 17.6 sa |
| Hibrit (asa + kılıç ağacı) | 3 | Sv. 10, güç 82, son temizlenen r01_e | Sv. 37, güç 409, son temizlenen r05_e | Sv. 68, 18.0 sa |

## 20 saat eşdeğeri

Çoğu yapı 20. saatte Edition II içindedir:

| Yapı | Tohum | 20. saatteki yer |
|---|---|---|
| Warblade (kılıç) | 1 | Edition II, Sv. 12, r02_d temiz |
| Warblade (kılıç) | 2 | Edition II, Sv. 44, r06_e temiz |
| Warblade (kılıç) | 3 | Edition II, Sv. 33, r05_d temiz |
| Spellbow (yay) | 1 | Edition II, Sv. 49, r07_e temiz |
| Spellbow (yay) | 2 | Edition II, Sv. 52, r07_e temiz |
| Spellbow (yay) | 3 | Edition II, Sv. 53, r08_e temiz |
| Arcanist (asa) | 1 | Edition II, Sv. 39, r06_d temiz |
| Arcanist (asa) | 2 | Edition II, Sv. 40, r06_d temiz |
| Arcanist (asa) | 3 | Edition II, Sv. 41, r06_d temiz |
| Hibrit (asa + kılıç ağacı) | 1 | Edition I, Sv. 63, r08_e temiz |
| Hibrit (asa + kılıç ağacı) | 2 | Edition II, Sv. 24, r03_e temiz |
| Hibrit (asa + kılıç ağacı) | 3 | Edition II, Sv. 24, r03_f temiz |

## Boss denemeleri, Edition I (ortalama deneme / geldiği saat)

| Boss | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| r01_e (mini) | 1.7 / 0.3 | 2.0 / 0.5 | 2.0 / 0.4 | 2.0 / 0.4 |
| r01_f (bölüm) | 2.0 / 0.6 | 2.7 / 0.9 | 3.0 / 0.9 | 3.0 / 1.0 |
| r02_e (mini) | 2.0 / 1.0 | 2.7 / 1.5 | 2.0 / 1.4 | 2.0 / 1.4 |
| r02_f (bölüm) | 1.3 / 1.1 | 2.7 / 2.0 | 2.0 / 1.6 | 1.3 / 1.5 |
| r03_e (mini) | 2.3 / 1.7 | 3.0 / 2.7 | 1.7 / 2.0 | 4.0 / 2.5 |
| r03_f (bölüm) | 2.3 / 2.0 | 1.7 / 2.9 | 2.3 / 2.4 | 1.3 / 2.6 |
| r04_e (mini) | 2.0 / 2.5 | 2.7 / 3.5 | 2.7 / 3.0 | 1.7 / 2.9 |
| r04_f (bölüm) | 4.3 / 3.4 | 4.0 / 4.3 | 3.3 / 3.6 | 3.0 / 3.5 |
| r05_e (mini) | 6.3 / 5.0 | 2.7 / 4.9 | 3.7 / 4.6 | 4.0 / 4.6 |
| r05_f (bölüm) | 3.3 / 5.7 | 4.3 / 5.8 | 2.3 / 5.0 | 3.0 / 5.2 |
| r06_e (mini) | 3.0 / 6.4 | 4.0 / 6.8 | 7.7 / 7.0 | 9.7 / 7.7 |
| r06_f (bölüm) | 9.3 / 8.9 | 2.7 / 7.3 | 5.3 / 8.2 | 12.3 / 11.1 |
| r07_e (mini) | 1.0 / 9.1 | 3.7 / 8.3 | 2.7 / 8.9 | 1.0 / 11.4 |
| r07_f (bölüm) | 4.0 / 10.0 | 3.3 / 8.9 | 4.3 / 9.8 | 5.7 / 12.8 |
| r08_e (mini) | 8.3 / 12.3 | 4.0 / 9.9 | 6.0 / 11.4 | 6.3 / 14.6 |
| r08_f (bölüm) | 16.3 / 16.6 | 6.0 / 11.3 | 11.0 / 14.2 | 14.7 / 18.5 |

## Boss denemeleri, Edition IV (ortalama deneme / geldiği saat)

| Boss | Warblade (kılıç) | Spellbow (yay) | Arcanist (asa) | Hibrit (asa + kılıç ağacı) |
|---|---|---|---|---|
| r01_e (mini) | 1.3 / 0.2 | 2.0 / 0.4 | 1.7 / 0.3 | 1.7 / 0.3 |
| r01_f (bölüm) | 1.7 / 0.4 | 2.0 / 0.7 | 1.3 / 0.4 | 2.3 / 0.6 |
| r02_e (mini) | 2.7 / 0.9 | 2.7 / 1.2 | 2.3 / 0.8 | 2.7 / 1.2 |
| r02_f (bölüm) | 2.0 / 1.2 | 3.0 / 1.7 | 2.3 / 1.2 | 1.7 / 1.4 |
| r03_e (mini) | 1.7 / 1.5 | 1.7 / 2.0 | 2.7 / 1.8 | 2.3 / 1.8 |
| r03_f (bölüm) | 1.3 / 1.6 | 3.7 / 2.7 | 1.7 / 2.0 | 1.3 / 1.9 |
| r04_e (mini) | 1.7 / 1.9 | 2.0 / 3.1 | 1.7 / 2.3 | 2.0 / 2.3 |
| r04_f (bölüm) | 6.0 / 3.3 | 4.7 / 4.1 | 4.7 / 3.3 | 5.0 / 3.4 |
| r05_e (mini) | 1.7 / 3.6 | 1.3 / 4.3 | 2.3 / 3.8 | 1.3 / 3.7 |
| r05_f (bölüm) | 4.3 / 4.5 | 3.0 / 4.9 | 3.0 / 4.3 | 2.3 / 4.1 |
| r06_e (mini) | 2.3 / 5.1 | 2.3 / 5.4 | 2.3 / 4.8 | 4.7 / 5.3 |
| r06_f (bölüm) | 4.3 / 6.0 | 1.7 / 5.6 | 2.3 / 5.2 | 6.7 / 6.9 |
| r07_e (mini) | 1.0 / 6.2 | 3.0 / 6.3 | 1.7 / 5.6 | 12.7 / 8.7 |
| r07_f (bölüm) | 11.0 / 9.0 | 4.3 / 7.2 | 11.7 / 8.5 | 19.0 / 13.1 |
| r08_e (mini) | 3.3 / 9.8 | 2.7 / 7.7 | 1.7 / 8.8 | 2.0 / 13.5 |
| r08_f (bölüm) | 17.0 / 14.2 | 17.0 / 12.0 | 15.0 / 12.6 | 21.3 / 19.1 |

## Kaynaklar ve koleksiyon (tohum ortalaması)

| Yapı | Galibiyet I | Yenilgi I | Toplam altın (4 Ed.) | İçilen iksir | Farklı ekipman /88 | İz /24 | Başarım /40 | Kalan toz |
|---|---|---|---|---|---|---|---|---|
| Warblade (kılıç) | 4.133 | 54 | 1.745.879 | 2.835 | 88.0 | 22.0 | 26.3 | 42.0 |
| Spellbow (yay) | 3.422 | 36 | 1.433.552 | 1.715 | 88.0 | 23.0 | 27.0 | 42.0 |
| Arcanist (asa) | 3.913 | 46 | 1.598.685 | 2.815 | 88.0 | 22.3 | 26.3 | 42.0 |
| Hibrit (asa + kılıç ağacı) | 4.303 | 61 | 1.828.763 | 4.918 | 88.0 | 22.3 | 26.3 | 42.0 |

## GDD tablosuna göre ayar

GDD 7.1 taban tablosu ve boss çarpanları olduğu gibi durur. Üstüne `src/data/balance.js` içindeki `TUNE` çarpanları gelir (dizinin sırası bölge numarası):

- Normal düşman HP: `[1,1,1.05,1.05,1.1,1.1,1.15,1.15]`
- Normal düşman ATK: `[1,1.05,1.1,1.15,1.2,1.25,1.25,1.3]`
- Mini boss: `[2.6,1.95,1.75,2.4,2.1,2.1,2.9,2.15]`
- Bölüm bossu: `[2.8,1.3,1.6,1.55,1.9,2.1,1.55,2.02]`
- Edition’a göre ayarın üssü: `[1,0.8,0.65,0.5]` (GDD’nin Edition çarpanları değişmedi, yalnızca bizim ayarımız ileri Edition’larda yumuşar)
- XP eğrisi `XP_PACE` ile 5. seviyeden sonra hafifçe dikleşir; kampanya bu sayede hedef süreye oturur.

Bu son ölçümden önceki değişiklikler: bosslar artık en az %90 HP ile başlar; ilk bölüm bossu 25. dakikada düşüyordu, 1,75 → 2,8; 7. bölge bossu kılıç yapısında 15 denemeye çıkıyordu, 1,72 → 1,55; 8. bölge mini bossu 2,4 → 2,15 ve final bossu 2,15 → 2,02; 7. bölge mini bossu denemesiz geçiliyordu, 2,45 → 2,9.

## Bilinen eğilimler

- Hibrit yapı en yavaş olandır: iki silah ağacına puan böldüğü için son bossa daha çok hazırlık gerekir, ama her ölçümde bitirir.
- Geç oyunda en uzun duraklama 8. bölgenin son bossudur; oyuncu burada ekipman yükseltir ya da Çalışma Seferi açar.
- Bölüm sayfaları ilk galibiyette kesindir; hiçbir ölçümde şansa bağlı kilitlenme oluşmadı.
- Hiçbir boss baştan garantili değildir: ortalama deneme sayısı çoğu bossta 1’in üstündedir.
