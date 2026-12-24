# Kayıt raporu

## Yapı
- Anahtar: `vacuum_rush_save_v1`. Zarf: sürüm, sıra numarası, zaman, sağlama toplamı, veri.
- Profil ile yarım kalan bölüm **aynı zarfta** yazılır. Bu yüzden coin, yıldız, koleksiyon ve kilit açılışı ya birlikte kaydolur ya hiç.
- Birincil kopya IndexedDB, yedekler localStorage içinde sırayla kullanılan A ve B yuvaları.
- Açılışta tüm kopyalar okunur, sağlaması tutan en yeni kopya seçilir.

## Ne zaman kaydedilir
Bölüm sırasında 20 saniyede bir; sonuçta, alımda, kuşanmada, duraklatmada, %80 ve %90 geçişlerinde, arka plana alınınca ve sayfa kapanırken.

## Denenen durumlar
| Durum | Sonuç | Test |
|---|---|---|
| Bölüm ortasında yenileme | Kalan eşyalar, bekleyen coin ve cüzdan aynı | `e2e flow` |
| Sonuç ekranında yenileme, art arda dokunma | Ödül bir kez | `e2e flow` |
| 40 hızlı satın alma | Yalnız gerçek alımlar ücretlendirildi, coin eksiye inmedi | `e2e flow` |
| En yeni yuva kesik | Önceki kopyaya döndü | `npm test` |
| İki yerel kopya da bozuk | IndexedDB kopyasından döndü | `e2e flow` |
| Depolama dolu | Hata bildirildi, son sağlam kopya korundu | `npm test` |
| Daha yeni sürümün kaydı | Reddedildi, üstüne yazılmadı | `npm test` |
| İkinci sekme | İlk sekme kaydı bıraktı ve uyardı | `e2e flow` |
| Saati geri alma | Günlük ödül ikinci kez verilmedi | `npm test` |
| İlerlemeyi silme | İki ayrı onay istiyor | `e2e flow` |

## Sınırlar
- Kayıt yalnız o tarayıcıda durur. Dışa aktarma ve bulut, istek gereği yok.
- Tarayıcı verileri silinirse ilerleme gider.
- Gizli sekmede ve bazı tarayıcılarda `file://` ile açınca kalıcılık tarayıcıya bağlıdır. Yalnız Chromium'da denendi.
- Sağlama toplamı bozulmayı yakalar, kaydı bilerek değiştirmeye karşı koruma değildir.
