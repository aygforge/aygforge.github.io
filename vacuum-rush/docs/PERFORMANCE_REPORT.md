# Performans raporu

**Ortam:** Bulut sunucusu, Intel Xeon 2,30 GHz, 4 çekirdek, ekran kartsız Chromium, 390×844, 2x piksel yoğunluğu. **Hiçbir fiziksel telefonda ölçülmedi.** "4 kat yavaş" satırları tarayıcının işlemci kısma özelliğidir, belirli bir telefonu temsil etmez.

| Durum | Eşya | Kare/sn | Kare P50 / P95 (ms) | İş P50 / P95 / en çok (ms) | Bölüme giriş | Bellek |
|---|---:|---:|---|---|---:|---:|
| Bölüm 200, yüksek | 386 | 60,0 | 16,7 / 16,7 | 3,3 / 7,4 / 12,3 | 270 ms | 35,6 MB |
| Bölüm 200, düşük | 386 | 59,9 | 16,7 / 16,7 | 3,3 / 6,7 / 29,6 | 203 ms | 35,6 MB |
| Bölüm 200, yüksek, 4 kat yavaş | 386 | 29,3 | 33,3 / 50,1 | 16,1 / 30,6 / 90,5 | 803 ms | 33,5 MB |
| Bölüm 200, düşük, 4 kat yavaş | 386 | 38,8 | 16,7 / 50,1 | 14,9 / 42,4 / 82,4 | 779 ms | 33,5 MB |
| Bölüm 1, yüksek | 30 | 60,0 | 16,7 / 16,7 | 1,5 / 3,9 / 8,9 | 88 ms | 15,4 MB |

Her satır, bölüm açıldıktan 1,5 saniye sonra başlayan 8 saniyelik oynanıştır. Bellek yalnız JavaScript yığınıdır, görsel tamponlar dahil değildir.

- **Soğuk açılış:** dosyadan ilk ekrana 335-373 ms (5 deneme).
- **En büyük oda:** 386 eşya. Belgedeki üst sınır 390.
- **Art arda 40 bölüm:** olay dinleyicisi 36'da, bellek 9,5 MB'ta sabit. Çizim önbelleği 990'dan 1.039'a çıktı, üst sınırı 1.400.
- **Kayıt boyutu:** yarısı temizlenmiş bölüm 200 ile 3,5 KB (temiz zemin haritası hariç).

## Yapılan iyileştirme
Zemin ve toz tek katmana indirildi, görünmeyen arka plan atlandı. 4 kat yavaş işlemcide yüksek ayar 25,4'ten 29,3'e, düşük ayar 20,8'den 38,8 kare/sn'ye çıktı. Düşük ayar simülasyonu değiştirmiyor; aynı komutlarla iki ayarın sonucu birebir aynı.

## Sınır
Yavaş işlemcide yüksek ayar 30 karenin hemen altında ve P95 50 ms. Eski telefonlarda "Düşük" önerilir. Oyun ayarı kendiliğinden değiştirmiyor.

Yeniden üretmek için: `node tests/perf.cjs`. Ham veri: `docs/data/perf.json`.
