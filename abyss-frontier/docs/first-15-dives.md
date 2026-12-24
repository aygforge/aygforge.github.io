# İlk 15 kontrollü dalış

`node tests/run.mjs` üretir. Oyuncu bot'tur (tohum 1); insan oyuncu ölçümü değildir. "Coin sonra" ilgili dalışın satışından ve görev ödülünden sonrasıdır; bölge değişiminde aradaki fark yeni gemi bedelidir.

| # | Bölge | Coin önce | Hazırlık gideri | Yükseltme gideri (sıra) | Başlangıç yakıtı | Derinlik | Maden | Petrol | Satış | Görev | Coin sonra | Kalan yakıt | HP | Süre |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | reef | 240 | 52 | 0 | %26 | 30 m | 12 | 0 | 216 | 0 | 404 | 6.8 L | %100 | 28 sn |
| 2 | reef | 404 | 39 | 200 (drill2) | %26 | 160 m | 24 | 11 | 1248 | 70 (R01, R02, R03) | 1483 | 61.6 L | %30 | 154 sn |
| 3 | reef | 1483 | 129 | 1000 (speed2, drill3, hull2, tank2) | %100 | 110 m | 17 | 4 | 1148 | 60 (R05, R07) | 1587 | 81.2 L | %27 | 97 sn |
| 4 | reef | 1587 | 120 | 1400 (drill4, hull3, tank3) | %100 | 115 m | 30 | 6 | 1454 | 60 (R08, R10) | 1611 | 109.3 L | %43 | 139 sn |
| 5 | reef | 1611 | 40 | 800 (drill5) | %91 | 150 m | 30 | 0 | 1585 | 35 (R12) | 2391 | 43.6 L | %46 | 96 sn |
| 6 | reef | 2391 | 83 | 1800 (tank4, drill6) | %51 | 220 m | 30 | 7 | 1396 | 35 (R09) | 1939 | 107 L | %56 | 136 sn |
| 7 | reef | 1939 | 24 | 1625 (drill7) | %82 | 195 m | 30 | 1 | 1733 | 0 | 2023 | 49.8 L | %56 | 105 sn |
| 8 | reef | 2023 | 24 | 0 | %38 | 140 m | 25 | 1 | 1570 | 0 | 3569 | 8.7 L | %58 | 80 sn |
| 9 | reef | 3569 | 73 | 2250 (drill8) | %26 | 135 m | 30 | 4 | 1743 | 35 (R11) | 3024 | 38.4 L | %61 | 91 sn |
| 10 | reef | 3024 | 184 | 0 | %100 | 120 m | 28 | 2 | 1208 | 35 (R13) | 4083 | 100.7 L | %19 | 104 sn |
| 11 | reef | 4083 | 129 | 3000 (drill9) | %100 | 200 m | 30 | 3 | 1816 | 40 (R15) | 2810 | 115.4 L | %65 | 99 sn |
| 12 | reef | 2810 | 43 | 0 | %100 | 110 m | 30 | 2 | 1198 | 0 | 3965 | 111.8 L | %69 | 67 sn |
| 13 | reef | 3965 | 45 | 0 | %100 | 125 m | 30 | 2 | 1060 | 0 | 4980 | 115.5 L | %71 | 62 sn |
| 14 | reef | 4980 | 35 | 4000 (drill10) | %100 | 95 m | 30 | 1 | 788 | 0 | 1773 | 113.1 L | %72 | 46 sn |
| 15 | reef | 1773 | 38 | 0 | %100 | 100 m | 30 | 2 | 1312 | 0 | 3047 | 111.5 L | %70 | 67 sn |

## 12 tohumluk bot kampanyası (bölge başına ortalama)

| Bölge | Dalış | Dalış süresi (dk) | Başarısız dalış | Hurdalık |
|---|---|---|---|---|
| Sığ Resifler | 15.3 | 23.6 | 0.0 | 0.0 |
| Taş Koridorları | 12.1 | 26.1 | 0.0 | 0.0 |
| Zehirli Çukurlar | 10.9 | 27.9 | 0.0 | 0.0 |
| Lav Fayları | 12.6 | 34.2 | 0.1 | 0.0 |
| Antik Derinlik | 12.1 | 36.4 | 0.0 | 0.0 |
