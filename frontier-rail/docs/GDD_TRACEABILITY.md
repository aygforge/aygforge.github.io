# GDD izlenebilirliği

Durum yalnız çalıştırılmış teste, ölçüme veya gözle görülmüş ekrana dayanır. Sayısal sapmalar BALANCE_REPORT içindedir.

| Gereksinim | Durum | Kanıt veya eksik |
|---|---|---|
| §1-2 İçerik sözleşmesi: 6 bölge, 36 şehir, 24 tesis, 18 tren, 16 yük, 8 vagon, 24 araştırma, 40 başarı, 16 olay, 12 sözleşme, 12 senaryo | Tam | world: kayıt sayıları |
| §3 Sabit dakikalık saat, 0/1/2/4x, aynı sonuç | Tam | travel: üç hızda aynı özet. ¼x eklendi |
| §3.1 İlk 20 dakika ve öğretici | Tam | tutorial; dokunmatik ilk oyun testi yalnız 1-6. adımları tarayıcıda yürütür, 12 adımın tamamı motorda geçer |
| §4 Ortak dünya, tohumlu arazi, bölge kapıları | Tam | world: 6 bölge × 3 tohum, 7 koridor |
| §5.1 Ray önizleme, 3 seçenek, ara nokta, makas, cep, yükseltme | Tam | graph; önizleme 11_ray_insaati_onizleme.png |
| §5.2 Blok ayırma, 2-8 tren, kilitlenmesiz | Tam | traffic 12/12, 7 gün |
| §5.2 Hat bekleme bilgisi ve trafik katmanı | Tam | elle görüldü |
| §6 12 istasyon, 3 depo, aktarma | Tam | pax, freight; varlık görüntüleyici |
| §7 Yolcu talebi, karayolu alternatifi, fiyat, son varışta ödeme | Tam | pax 7/7 |
| §8 Yük stoku, kg korunumu, bozulma, yükleme kuralları | Tam | freight 21/21, cargo16 16/16 |
| §9 Filo, vagon düzeni, servis, satış, izleme | Tam | finance, graph; 22 ve 23 numaralı görüntüler |
| §10 Defter, krediler, iflas, 7/30/90 gün | Tam | finance 13/13 |
| §10.1 Yolcu-km ve ton-km başına maliyet göstergesi | Yok | Veri tutuluyor, ekranda gösterilmiyor |
| §10.3 Geri ödeme tahmini | Kısmi | Hat açarken yalnız tren bedeli için; ray ve istasyon dahil değil |
| §10.4 Şehir büyümesi ve gerekçesi | Tam | growth, growthQ |
| §11 Rakipler, erişim anlaşması, sözleşme | Tam | ai 5/5 |
| §12 Lisans, araştırma, sözleşme | Tam | progress, career, freight |
| §13 Olaylar ve mevsim | Tam | progress; hava görünümü elle görüldü |
| §14 12 senaryo, madalya, yeniden deneme, serbest oyun | Tam | scnGold 36/36, scnBronze 12/12, scnFail 13/13 |
| §15 40 başarı | Tam | progress: her biri kendi sayacından |
| §15 Şirket ağının ekran görüntüsünü paylaşma | Yok | GDD isteğe bağlı diyor |
| §16 Kodla çizilmiş görseller | Tam | AssetViewer; dosyada görsel yok |
| §16.1 Tekerlek kareleri, salınım, forklift | Yok | Kapı, vinç, sinyal, duman ve yolcu canlandırması var |
| §17 9 ekran boyutu, 44 px, TR/EN, dikey uyarı | Tam | layout 18/18, gate |
| §17 Ekran okuyucu, gerçek telefon | Denenmedi | - |
| §18.1-2 Durum ve kayıt | Tam | save 15/15, tarayıcı kayıt testleri |
| §18.3 100+ tren, 365 gün | Tam | stress: 174 tren |
| §18.3 300 istasyon, 1.800 kenar, 10.000 grup, 5.000 parti | Denenmedi | En büyük deneme 60 düğüm, 126 kenar |
| §18.3 Orta cihazda 60, düşük cihazda kararlı 30 kare/sn | Kanıtlanmadı | Bilgisayarda 60. 4 kat yavaş öykünmede en yavaş %5 kare 50-67 ms |
| §18.3 Hız yetişmezse gerçek hızı gösterme | Yok | Adım sayısı sınırlı; geri kalırsa oyun yavaşlar ama gösterge yok |
| §18.3 30 dakikalık gerçek zamanlı bellek | Kısmi | 80 oyun günü hızlandırılmış ölçüm |
| §19 TR/EN tüm metin | Tam | text 4/4, 992 metin çifti |
| §19 Reklam, satın alma, sunucu, izleme yok | Tam | release testi: dış istek yok |
| §20.1 QA matrisi | Büyük ölçüde | Denenmeyenler QA_REPORT içinde |
| §21 Teslim dosyaları | Tam | dist ve docs |

"Elle görüldü": çalışan oyundan alınan ekran görüntüsü incelendi, otomatik test yoktur.
