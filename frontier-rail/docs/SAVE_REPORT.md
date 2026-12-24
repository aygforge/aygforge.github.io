# Kayıt raporu

- Birincil depo IndexedDB, yedek depo localStorage. Anahtar: `frontier_rail_save_v1`.
- Üç kariyer yuvası; ayarlar, başarılar ve madalyalar ayrı profilde tutulur.
- Her yuvada A ve B kopyası vardır. Yeni kayıt boş kopyaya yazılır, geri okunup sağlaması doğrulandıktan sonra işaretçi ona geçer.
- Açılışta sağlama, kimlik bağları, ray ve peron işgali, yük manifestoları, bekleyen sayıları, defter ve sonlu sayı denetimi yapılır.
- Otomatik kayıt: oyunda her 60 gerçek saniye, büyük işlemlerden sonra ve sayfa gizlenirken veya kapanırken. Elle kayıt ve "Kaydet ve çık" doğrulanmış saati gösterir.
- Kapanış anında ayrıca eşzamanlı bir günlük yazılır; açılışta daha yeniyse o kullanılır.

| Durum | Davranış | Kanıt |
|---|---|---|
| Yol ortasında kayıt, sonra 10 gün | Birebir aynı durum özeti | motor testi, iki depoda |
| En yeni kopya bozuk | Önceki açılır, oyuncuya söylenir | motor testi |
| İki kopya da bozuk | Açılmaz, veri silinmez | motor testi |
| Daha yeni sürümün kaydı | Salt okunur, üzerine yazılmaz | motor testi |
| Eski biçim (sürüm 0) | Kopya üzerinde dönüştürülür, özgün korunur | `tests/fixtures/save_v0.json` |
| Depo dolu | Kalıcı uyarı ve yeniden deneme | motor ve tarayıcı testi |
| Depolama kapalı | Uyarı kalır, hiçbir zaman kaydedildi denmez | motor ve tarayıcı testi |
| IndexedDB engelli | localStorage'a geçer | tarayıcı testi |
| Sekmenin ani kapanması | Kapanış günlüğü kullanılır | motor ve tarayıcı testi |
| Kabul edilmiş sözleşme | Teminat korunur, ödül bir kez ödenir | motor testi |

Sınırlar: işletim sistemi uygulamayı aniden öldürürse son kayıttan sonraki dakikalar kaybolabilir. Tarayıcı verisi silinirse kayıtlar da silinir. Dışa veya içe aktarma, tasarım gereği yoktur. iOS Safari'nin `file://` altındaki depolama davranışı denenmedi.
