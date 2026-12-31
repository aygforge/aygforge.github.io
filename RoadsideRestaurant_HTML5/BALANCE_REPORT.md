# Denge Raporu

20 tohum × 7 oyun tarzı × 100 gün, toplam 140 koşu. Bot oyunun kendi komutlarını kullanır: yürür, pişirir, taşır, hesap alır. Ham veri: `docs/balance_data.json`.

**Bu bir oyuncu testi değildir. Gerçek dış oyuncu testi yapılmadı.** Bot duraksamaz ve yolu hep bilir. İnsana en yakın tarz `casual`dır: 3 saniye geç tepki verir, 10.00–19.00 arası açar, pano görevi almaz.

## Sonuç

- 140 koşunun hepsi 100 güne ulaştı. Para ve stok kuralları hiçbirinde bozulmadı.
- Her tarz finale ulaşıyor. Tarım, balık ve çalışan zorunlu değil.
- Sıfıra düşen oyuncu toparlanıyor: `broke` koşularının 20'si de destek sepetini bir kez kullandı ve R5'e yaklaşık iki gün gecikmeyle vardı.
- İlerleme GDD hedefinin hızlı ucunda, yer yer önünde. Aşağıdaki karşılaştırmaya bakın.
- Finalden sonra para birikiyor ve harcanacak yer azalıyor. En belirgin açık konu bu.

## GDD hedefleriyle karşılaştırma

| Hedef | `casual` | `buyOnly` | `earlyClose` | Değerlendirme |
|---|---:|---:|---:|---|
| İlk genişletme: 2–5. gün | en geç 3 | en geç 3 | en geç 3 | hedefte |
| 70 ödeme: 7–14. gün | 6 | 5 | 11 | `casual` bir gün erken |
| 420 ödeme: 25–55. gün | 27 | 18 | 48 | `casual` ve `earlyClose` hedefte, duraksamayan bot erken |

İlk genişletme günü, onu şart koşan 2. bölümün tamamlanma gününden okundu.

## Koşular

<!-- strat -->
| Oyun tarzı | Açıklama | Biten koşu | Kural bozulması | Destek sepeti |
|---|---:|---:|---:|---:|
| buyOnly | yalnız posta siparişi, çalışan yok | 20/20 | 0 | 0 |
| farmGather | bahçe, odun, toplama, balık; çalışan yok | 20/20 | 0 | 0 |
| staff | dört çalışanla | 20/20 | 0 | 0 |
| earlyClose | her gün 14.00’te kapatır | 20/20 | 0 | 0 |
| casual | ağır elli oyuncu: 3 sn tepki, 10.00–19.00 açık, ilan almaz | 20/20 | 0 | 0 |
| collector | her sistemi kullanan koleksiyoncu; içerik kapsamı için | 20/20 | 0 | 0 |
| broke | 2. gün kasa ve kiler sıfırlanır; destek sepetiyle toparlanma | 20/20 | 0 | 20 |
<!-- /strat -->

## Dereceye ulaşma günü

Ortanca, parantez içinde en erken ve en geç koşu.

<!-- rank -->
| Oyun tarzı | R1 | R2 | R3 | R4 | R5 | Final (5. bölüm) |
|---|---:|---:|---:|---:|---:|---:|
| buyOnly | 1 (1–1) | 5 (5–5) | 8 (7–8) | 13 (12–13) | 18 (18–19) | 20 |
| farmGather | 1 (1–1) | 5 (5–5) | 8 (8–8) | 15 (14–16) | 23 (22–24) | 23 |
| staff | 1 (1–1) | 5 (5–5) | 8 (7–8) | 12 (11–13) | 17 (16–18) | 18 |
| earlyClose | 2 (2–2) | 11 (10–11) | 19 (18–20) | 32 (30–34) | 48 (45–50) | 48 |
| casual | 2 (1–2) | 6 (6–7) | 12 (11–12) | 19 (17–20) | 27 (25–27) | 27 |
| collector | 1 (1–1) | 5 (5–5) | 8 (8–9) | 14 (14–15) | 21 (21–22) | 21 |
| broke | 1 (1–1) | 6 (6–7) | 9 (9–10) | 14 (13–15) | 20 (19–21) | 20 |
<!-- /rank -->

## Kasa (G)

%10 / ortanca / %90.

<!-- gold -->
| Oyun tarzı | 7. gün | 14. gün | 30. gün | 56. gün | 100. gün | En düşük kasa |
|---|---:|---:|---:|---:|---:|---:|
| buyOnly | 3 / 133 / 235 | 192 / 481 / 671 | 7885 / 8371 / 8522 | 20410 / 21096 / 21815 | 41503 / 42028 / 43456 | 0 |
| farmGather | 53 / 125 / 200 | 796 / 967 / 1250 | 4867 / 5380 / 5709 | 14630 / 15479 / 15938 | 31691 / 32229 / 33108 | 0 |
| staff | 18 / 90 / 148 | 37 / 263 / 473 | 8359 / 8656 / 9098 | 22027 / 22816 / 23334 | 45200 / 45974 / 47107 | 0 |
| earlyClose | 161 / 206 / 233 | 148 / 331 / 416 | 1357 / 1849 / 2057 | 5122 / 5537 / 6085 | 14171 / 14787 / 15329 | 37 |
| casual | 6 / 41 / 100 | 26 / 58 / 144 | 1332 / 1953 / 2401 | 10050 / 10710 / 11490 | 24616 / 25489 / 25883 | 0 |
| collector | 46 / 98 / 171 | 84 / 166 / 864 | 4511 / 4852 / 5210 | 14681 / 15377 / 16271 | 32502 / 33168 / 34267 | 1 |
| broke | 53 / 96 / 163 | 23 / 181 / 1163 | 6983 / 7343 / 7802 | 19399 / 20096 / 21239 | 40520 / 41350 / 42944 | 1 |
<!-- /gold -->

## Günlük müşteri ve memnuniyet

Ortanca.

<!-- cust -->
| Oyun tarzı | 1–7. gün | 8–14. gün | 15–30. gün | 31–56. gün | 57–100. gün | Memnuniyet (tüm günler) |
|---|---:|---:|---:|---:|---:|---:|
| buyOnly | 18 | 25 | 31 | 32 | 32 | 92 |
| farmGather | 17 | 18 | 20 | 22 | 22 | 92 |
| staff | 18 | 27 | 37 | 37 | 37 | 93 |
| earlyClose | 7 | 8 | 9 | 11 | 12 | 92 |
| casual | 12 | 15 | 20 | 24 | 25 | 92 |
| collector | 17 | 20 | 24 | 25 | 26 | 93 |
| broke | 16 | 24 | 31 | 32 | 32 | 92 |
<!-- /cust -->

## Hizmet süresi (saniye)

Gelişten oturmaya / oturmadan yemeğin gelmesine kadar geçen ortalama süre.

<!-- serve -->
| Oyun tarzı | R0 oturma / servis | R1 | R2 | R3 | R4 | R5 |
|---|---:|---:|---:|---:|---:|---:|
| buyOnly | 2,0 / 6,4 | 3,2 / 6,7 | 3,5 / 6,7 | 5,8 / 7,9 | 6,1 / 8,9 | 5,7 / 9,0 |
| farmGather | 2,0 / 6,4 | 3,0 / 6,7 | 3,9 / 6,8 | 5,9 / 8,2 | 5,9 / 8,7 | 5,7 / 9,1 |
| staff | 2,0 / 6,4 | 3,2 / 6,7 | 2,3 / 6,5 | 2,0 / 7,1 | 1,8 / 7,7 | 1,4 / 8,0 |
| earlyClose | 2,3 / 6,4 | 2,1 / 6,6 | 3,3 / 6,7 | 3,8 / 7,2 | 5,0 / 8,3 | 4,8 / 8,6 |
| casual | 3,4 / 9,7 | 6,2 / 10,7 | 3,6 / 11,7 | 2,1 / 8,1 | 2,1 / 9,6 | 1,5 / 7,9 |
| collector | 2,0 / 6,4 | 2,9 / 6,7 | 2,7 / 6,5 | 1,6 / 6,8 | 1,5 / 7,6 | 1,5 / 7,9 |
| broke | 2,0 / 6,4 | 2,7 / 6,6 | 4,1 / 6,8 | 5,5 / 7,9 | 6,0 / 8,8 | 5,6 / 8,9 |
<!-- /serve -->

## Kayıplar

20 koşunun toplamı. Yemek bozulmaz; tek stok kaybı bar yuvası açmak için bağışlanan porsiyondur.

<!-- loss -->
| Oyun tarzı | Ödeyen müşteri | Kapanışta oturamadan dönen | Menü bekleyen | Özürle uğurlanan | Bara konan porsiyon | Satılan | Bağışlanan |
|---|---:|---:|---:|---:|---:|---:|---:|
| buyOnly | 60752 | 824 | 0 | 0 | 72384 | 71584 | 621 |
| farmGather | 42777 | 861 | 0 | 0 | 52696 | 51019 | 1491 |
| staff | 71143 | 248 | 0 | 0 | 96640 | 90059 | 6179 |
| earlyClose | 21507 | 1365 | 0 | 0 | 29660 | 27606 | 1788 |
| casual | 41113 | 300 | 0 | 0 | 57408 | 53585 | 3446 |
| collector | 48957 | 273 | 0 | 0 | 83370 | 62032 | 20780 |
| broke | 59953 | 774 | 0 | 0 | 71824 | 70960 | 684 |
<!-- /loss -->

## Darboğaz

- **Çalışansız oyunda karşılama.** R3'ten sonra oturma beklemesi 2 saniyeden 6 saniyeye çıkıyor, çünkü tek kişi hem karşılıyor hem taşıyor. Mina işe alınınca 2 saniyenin altına iniyor.
- **Mutfak darboğaz değil.** Hiçbir koşuda müşteri menüde yemek olmadığı için beklemedi.
- **Tarım zaman alıyor.** `farmGather` günde 22, `buyOnly` 32 müşteri ağırlıyor ve R5'e 5 gün geç varıyor. Tarım koleksiyon ve görev için değerli, hızlı para yolu değil.

## Kendiliğinden gelir

Oyuncu sipariş vermeden yalnız kapıyı açıp uyursa çalışanlar kilerdekini satıyor (ilk gün +146 G). Stok bitince gelir duruyor, sonraki 11 günde her gün 42 G ücret gidiyor. Test: `tests/scenario/idle.test.mjs`.

## Yapılan ayarlar

Fiyat, süre ve eşikler GDD'deki gibi bırakıldı. Simülasyonun ortaya çıkardığı iki hata düzeltildi:

1. İlk turda 120 koşunun 21'i takıldı: hedef karenin kenarında duran oyuncu işi yapamıyordu.
2. Aşçı, bar dolunca partiyi elinden bırakmıyor ve gün bitmiyordu.

## Öneri

Önce gerçek oyuncularla ilk 10 günü ve finale ulaşma süresini ölçmek, fiyatlara ondan sonra dokunmak. Final sonrası için yeni bir harcama yeri eklemek.
