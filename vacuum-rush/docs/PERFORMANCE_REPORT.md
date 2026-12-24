# Performans raporu

**Ortam:** Bulut sunucusu, Intel Xeon 2,30 GHz, 4 çekirdek, ekran kartsız Chromium, 390×844, 2x piksel yoğunluğu. **Hiçbir fiziksel telefonda ölçülmedi.** "4 kat yavaş" satırları tarayıcının işlemci kısma özelliğidir, belirli bir telefonu temsil etmez.

| Durum | Eşya | Kare/sn | Kare P50 / P95 (ms) | İş P50 / P95 / en çok (ms) | Bölüme giriş | Bellek |
|---|---:|---:|---|---|---:|---:|
| Bölüm 200, yüksek | 386 | 59,9 | 16,7 / 16,7 | 4,0 / 7,2 / 21,0 | 238 ms | 40,1 MB |
| Bölüm 200, düşük | 386 | 60,0 | 16,7 / 16,8 | 3,6 / 6,6 / 10,8 | 189 ms | 37,8 MB |
| Bölüm 200, yüksek, 4 kat yavaş | 386 | 21,9 | 50,0 / 66,7 | 23,0 / 42,8 / 109,0 | 1052 ms | 31,6 MB |
| Bölüm 200, düşük, 4 kat yavaş | 386 | 34,4 | 33,3 / 50,0 | 18,3 / 38,3 / 83,4 | 817 ms | 33,5 MB |
| Bölüm 1, yüksek | 30 | 60,0 | 16,7 / 16,7 | 2,6 / 6,7 / 10,1 | 135 ms | 19,6 MB |

Her satır, bölüm açıldıktan 1,5 saniye sonra başlayan 8 saniyelik oynanıştır. Bellek yalnız JavaScript yığınıdır, görsel tamponlar dahil değildir.

- **Soğuk açılış:** dosyadan ilk ekrana 296-378 ms (5 deneme).
- **En büyük oda:** 386 eşya. Belgedeki üst sınır 390.
- **Art arda 40 bölüm:** olay dinleyicisi 43'te, bellek 9,5 MB'ta sabit. Çizim önbelleği 956'dan 981'e çıktı, üst sınırı 1.400.
- **Kayıt boyutu:** yarısı temizlenmiş bölüm 200 ile 3,5 KB (temiz zemin haritası hariç).

## 1.1 görsel efektlerinin bedeli
Yeni efektler, bölüm 200'de kare başına çizim süresini yaklaşık 0,5 ms artırıyor (2,3'ten 2,8 ms'ye). 4 kat yavaş işlemcide iki sürüm art arda ikişer kez ölçüldü:

| Ayar | 1.0 (kare/sn) | 1.1 (kare/sn) |
|---|---|---|
| Yüksek | 22,1 ve 26,9 | 23,5 ve 22,9 |
| Düşük | 39,1 ve 38,0 | 33,0 ve 41,3 |

Ölçümler koşudan koşuya birkaç kare oynuyor. 1.0 raporundaki 29,3 değeri de bu oynamanın üst ucuydu.

## Yapılan iyileştirme
1.1: kare hızı düştüğünde gölge izi, seri izi, rüzgâr çizgileri ve parça sayısı kendiliğinden azalıyor.

1.0: Zemin ve toz tek katmana indirildi, görünmeyen arka plan atlandı. 4 kat yavaş işlemcide yüksek ayar 25,4'ten 29,3'e, düşük ayar 20,8'den 38,8 kare/sn'ye çıktı. Düşük ayar simülasyonu değiştirmiyor; aynı komutlarla iki ayarın sonucu birebir aynı.

## Sınır
Yavaş işlemcide yüksek ayar 22-27 kare/sn, P95 67 ms. Eski telefonlarda "Düşük" önerilir. Oyun seçili ayarı değiştirmiyor, yalnız süs efektlerini azaltıyor.

Yeniden üretmek için: `node tests/perf.cjs`. Ham veri: `docs/data/perf.json`.
