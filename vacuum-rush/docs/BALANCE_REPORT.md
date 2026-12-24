# Denge raporu

Süreler, oyunun gerçek fiziğini kullanan yazılım sürücüsünün oynama süresidir. **İnsan oyuncu ölçümü değildir.** Gerçek oyuncu genelde daha yavaş olur. Ham veri: `docs/data/balance.json`, `sweep-normal.json`, `sweep-zero.json`.

## 200 bölüm, reklamsız kampanyalar
Coin yalnız bölümlerden kazanılıyor, hiçbir bölüm tekrarlanmıyor.

| Harcama | Sürücü | Hedef | Toplam süre | İlk 5 bölümde alım | Yıldız | Eşya / altın | Takılma |
|---|---|---:|---:|---:|---:|---:|---:|
| Dengeli | Verimli | %100 | 4,88 sa | 32 | 600 | 400 / 20 | 0 |
| Dengeli | Ortalama | %90 | 4,67 sa | 29 | 400 | 400 / 20 | 0 |
| Önce Güç | Verimli | %100 | 4,48 sa | 21 | 600 | 400 / 20 | 0 |
| Önce Menzil | Verimli | %100 | 5,36 sa | 19 | 600 | 400 / 20 | 0 |
| Önce Hız | Verimli | %100 | 5,44 sa | 19 | 600 | 400 / 20 | 0 |
| Hiç alım yok | Verimli | %90 | 15,21 sa | 0 | 400 | 400 / 20 | 0 |

Beş harcamalı kampanyanın süresi belgedeki 4-9 saat hedefinin içinde.

## Dengeli kampanya, dünya dünya (saniye, %100)

| Dünya | 1. bölüm | Ortanca (Mega hariç) | P90 (Mega hariç) | Mega | Güç/Menzil/Hız | Cüzdan |
|---:|---:|---:|---:|---:|---|---:|
| 1 | 31 | 94 | 185 | 242 | 23/22/22 | 53 |
| 5 | 20 | 65 | 148 | 219 | 52/52/52 | 31 |
| 10 | 18 | 63 | 143 | 223 | 79/78/78 | 426 |
| 15 | 19 | 56 | 135 | 203 | 101/101/100 | 581 |
| 20 | 13 | 55 | 135 | 189 | 123/122/122 | 450 |

Bölüm türüne göre (200 bölümün tümü):

| Tür | Hedef | Ortanca | P90 | En az / en çok |
|---|---|---:|---:|---|
| Normal | 30-90, sonra 60-120 sn | 71 | 142 | 13 / 185 |
| Altın | 40-100 sn | 64 | 75 | 55 / 88 |
| Mega | 2-4 dk | 213 | 228 | 183 / 242 |

**Hedef dışı kalanlar:** Dünya 2'den sonra her dünyanın 1. bölümü 13-24 saniyede bitiyor (30-39 eşyalık karşılama odaları). Dünya 1'in 4. ve 6-9. bölümleri 90 saniyeyi aşıyor (94-185 sn). İkisi de oyunu durdurmuyor.

Dünya 10'da stat başına yaklaşık 78, dünya 20'de yaklaşık 122 çıkıyor. İkisi de belgedeki aralıkta (65-110 ve 100-170).

## Sıfır geliştirme sınavı
İlk süpürge, hiç geliştirme yok, her bölüm %100'e kadar.

- 200/200 bölüm bitti, 30.263 eşyanın 30.263'ü toplandı.
- Ortanca 350 sn, P90 941 sn. En uzunu bölüm 200: 1.662 sn; %90'a 1.478 sn'de ulaşıyor.
- Sonuç: sert bir duvar yok ama geç bölümler geliştirmesiz çok yavaş.

## Yapılan ayarlar
| Ayar | Önce | Sonra | Neden |
|---|---|---|---|
| Çekim ivmesi | 220 | 520 | Küçük eşyalar ağıza canlı gelsin |
| Kütle çarpanı | doğrusal | küçük kare terim eklendi | Dünya 20 ortancası 37 saniyeydi, 55'e çıktı; toplam süre 4,01'den 4,88 saate çıktı |

Yeniden üretmek için: `npm run balance`, `npm run sweep`, `node tests/sweep.mjs zero`.
