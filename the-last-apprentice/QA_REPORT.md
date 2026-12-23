# Test raporu — 1.0.0

Sonuçlar üç türdür: **geçti**, **kaldı**, **henüz test edilmedi**. Emülasyonla yapılan hiçbir ölçüm gerçek cihaz sonucu olarak yazılmadı.

## Özet

| Grup | Sonuç |
|---|---|
| Veri, kural, çevrimdışı ve kayıt testleri (Node) | 73 geçti, 0 kaldı |
| Tarayıcı akışları, bitmiş dosya üzerinde `file://` ile | 21 geçti, 0 kaldı |
| Yerleşim: 9 ekran boyutu × 2 dil | 18 geçti, 0 kaldı |
| Animasyon görüntüleyici | 5 geçti, 0 kaldı |
| Kampanya: 4 yapı × 3 tohum × 4 Edition | 48/48 bitti |
| Kaynak ZIP'ten yeniden derleme | Bayt bayt aynı |
| Açık P0 ya da P1 hata | Yok |

**Ortam:** @ENV@

## Henüz test edilmedi

- Gerçek telefon ve tablet: dokunma, çentik boşlukları, ısınma, pil, kare hızı
- Firefox, Safari, Edge ve iOS WebKit
- İnsan oyuncuyla kampanya. Süreler ve zorluk otomatik oyuncudan gelir
- Bir Edition'ın tarayıcıda baştan sona kesintisiz oynanması. Kampanyalar aynı motorla Node'da koştu; tarayıcıda ilk dakikalar ve dört Edition'ın finali hazırlanmış kayıtlarla denendi
- Sesin kulakla değerlendirilmesi. Sesin çalıştığı ve ilk dokunuştan önce sustuğu otomatik denetlendi, tınısı dinlenmedi
- Ekran okuyucu ile kullanım
- Mağaza paketi, Steam, Play, App Store, imzalama (bu sürümün kapsamı dışında)

## Tarayıcı akışları

| Senaryo | Sonuç |
|---|---|
| İlk dakikalar: giriş, isim, harita, ilk dövüşler, ilk eşya | Geçti |
| Boss zaferi, Grimoire sayfası, sıradaki bölgenin açılması | Geçti |
| Edition I, II ve III finali, yeni baskıya geçiş, ilk galibiyet (3 test) | Geçti |
| Edition IV finali: üç form, son sahne, jenerik, sınavların açılması | Geçti |
| Zafer ekranında sayfa yenileme | Geçti |
| Sekiz saatlik sefer: rapor bir kez, ödül bir kez | Geçti |
| Çevrimdışı hesap sürerken sayfa yenileme | Geçti |
| Boss sırasında sayfayı kapatma | Geçti |
| Ekipman: giy, kilitle, yükselt, sat, geri al | Geçti |
| Ödül düğmelerine çift tıklama | Geçti |
| Bilgi ağacı ve beceriler: öğren, yerleştir, sıfırla | Geçti |
| Üç yuva ayrı kalır, silme iki onay ister | Geçti |
| Bozuk kayıt yedekten kurtarılır | Geçti |
| İkinci sekme devralır, ilk sekme yazmayı bırakır | Geçti |
| Kilit zamanlaması: 8 hızlı yenileme uyarı vermez, 4 hızlı ikinci sekme hep uyarılır | Geçti |
| Dil ve ayarlar kalıcıdır | Geçti |
| Başarısız açılış yeniden denenir | Geçti |
| Klavye: sekmeler, pencereler, odağın geri dönmesi | Geçti |
| Ses yalnızca ilk dokunuştan sonra başlar | Geçti |

Kayıt, sekme, yenileme, sefer, ekipman ve Edition akışları ayrıca birkaç kez, aynı anda çalışan başka testlerin yükü altında yinelendi. İlk yinelemelerde arada bir kalan testler iki gerçek zamanlama hatasını ortaya çıkardı (sekme kilidi ve hızlı yenileme); ikisi de düzeltildi, sonraki yinelemelerde hiçbir test kalmadı.

Her senaryoda konsol hatası, dış ağ isteği ve CSP ihlali ayrıca izlendi: **hiçbiri görülmedi.**

## Yerleşim

360×640, 390×844, 412×915, 430×932, 844×390, 768×1024, 1280×720, 1920×1080 ve 2560×1440; hepsi Türkçe ve İngilizce. Her boyutta bütün sekmeler ve başlıca pencereler gezildi. Aranan sorunlar: taşan metin, yatay kayma, 44 pikselden küçük düğme, üst üste binen savaş düğmeleri, düşük kontrast. Sorun bulunmadı.

## Kural testleri

- **Veri:** içerik sayıları, benzersiz kimlikler, 48 durağın erişilebilirliği, imkânsız ön koşul olmaması, iki dilde eksiksiz metin, her kimliğin çizimi.
- **Kurallar:** hasar ve üst sınırlar, kaynak bitince yedek saldırı, etkilerin birikmesi ve bitmesi, aynı anda ölüm, görev ve ustalık, yükseltme, 100. dövüş güvencesi, 10. boss galibiyeti güvencesi, dolu çanta, puan sıfırlama, sayfa kilitleri, baskıda silinen ve kalanlar.
- **Çevrimdışı:** aynı tohumla açık oyunla birebir aynı sonuç; 0 sn, 1 dk, 1 sa, 8 sa, 24 sa, 48 sa; geri alınmış saat; yarıda iptal; aynı sürenin iki kez alınamaması; üst üste 3 yenilgi; biten iksir ve oklar.
- **Kayıt:** yuvaların ayrılığı, bozuk ana kayıt, değiştirilmiş değer, IndexedDB'siz çalışma, sekme kilidi.

Eski bir kayıt biçimi olmadığı için dönüştürme testi yoktur.

## Animasyon görüntüleyici

@VIEW@ Aranan sorunlar: boş kare, kare dışına taşma, kopuk silah ya da ekipman bağlantısı. Yaratıkların "yenilme" animasyonunda son iki karenin boş kalması normal sayılır, çünkü beden tümüyle dağılır. Bu sınır Kor Hayaleti için bir kareden iki kareye çıkarıldı.

## Performans

Ekran kartı olmayan bir sunucuda, yazılımla çizilerek ölçüldü. Gerçek cihazlarda sonuç farklı olabilir.

@PERF@

**Uzun koşu:** @SMOKE@

## Bilinen sorunlar

| Önem | Sorun |
|---|---|
| P2 | Gizli pencerede `file://` ile açılan oyun kaydı kaybedebilir. Tarayıcının davranışıdır; normal pencerede kayıt korunur. |
| P2 | Yay (11,3 sa) ve asa (14,2 sa) yapıları otomatik oyuncuyla 15–25 saatlik hedefin altında bitiyor. İnsan oyuncuda daha uzun sürmesi beklenir, ölçülmedi. |
| P2 | Final bossu geç oyunda ortalama 6–21 deneme istiyor. Kilitlenme yok; oyuncu araya ekipman ve seviye çalışması koyuyor. |
| P3 | Yeni bir durak ya da düşman ilk çizildiğinde tek bir kare 100–170 ms sürebiliyor. |

P0: oyun açılmaz ya da kayıt kaybolur. P1: ilerleme durur. P2: rahatsız eder, oyun sürer. P3: küçük kusur.
