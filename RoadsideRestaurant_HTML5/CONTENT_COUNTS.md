# İçerik Sayıları

`node tools/report.mjs` ile veri dosyasından (`src/content/data.js`) üretilir. Beklenen değerler GDD v2.0 hedefleridir; `tests/unit/content.test.mjs` aynı sayıları ve satır satır GDD tablolarını sınar.

| İçerik | GDD hedefi | Oyunda | Durum | Not |
|---|---:|---:|---|---|
| Tarif | 48 | 48 | tam | hearth 8, main 8, dough 8, coast 8, drink 8, sweet 8 |
| Tarım ürünü | 15 | 15 | tam | 4 evre × 15 = 60 bitki görseli |
| Balık türü | 8 | 8 | tam | ırmak ve liman |
| Temel malzeme | 37 | 37 | tam |  |
| Tohum | 15 | 15 | tam |  |
| Mobilya ve dekor | 36 | 36 | tam | 12 işlevsel, 24 dekor |
| Müşteri profili | 12 | 12 | tam |  |
| Müdavim | 10 | 10 | tam |  |
| Müdavim öykü bölümü | 30 | 30 | tam | her müdavim 3 bölüm |
| Çalışan | 4 | 4 | tam |  |
| Pano görevi | 24 | 24 | tam |  |
| Günlük olay | 16 | 16 | tam |  |
| Festival | 8 | 8 | tam | mevsim başına 2 |
| Başarı | 36 | 36 | tam |  |
| Harita | 6 | 6 | tam | 5 restoran büyüklüğü |
| İtibar derecesi | 6 | 6 | tam |  |
| Ana bölüm | 5 | 5 | tam | son bölüm finali açar |

## Oyunda gerçekten ulaşılan içerik

140 simülasyon koşusunda (oyun komutlarıyla oynayan bot) görülen kapsam:

| İçerik | Ulaşılan |
|---|---:|
| Satılan tarif | 48 / 48 |
| Hasat edilen ürün | 15 / 15 |
| Tutulan balık türü | 8 / 8 |
| Tamamlanan pano görevi türü | 24 / 24 |
| Tamamlanan olay türü | 16 / 16 |
| Festival kupası | 8 / 8 |
| Müdavim öykü bölümü | 30 / 30 |
| Başarı | 36 / 36 |

## Görsel kapsamı

| Ölçü | Değer |
|---|---:|
| İçeriğin istediği görsel | 418 |
| Kayıtlı görsel | 657 |
| Eksik | 0 |
| Boş | 0 |
| Birebir aynı piksel | 0 |

Kategoriler: item 37, seed 15, crop 60, fish 8, dish 48, plate 49, batch 48, furniture 36, station 1, indoor 8, nature 14, outdoor 38, building 16, character 27, portrait 14, ui 100, event 16, cup 8, quest 24, ach 36, badge 5, frame 12, logo 2, fx 17, terrain 18.

## Sapma

İçerik sayılarında sapma yok. Davranış yorumları `docs/DECISIONS.md` dosyasındadır.
