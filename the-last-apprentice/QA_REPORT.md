# Test raporu — 1.4.0

Sonuçlar üç türdür: **geçti**, **kaldı**, **henüz test edilmedi**. Emülasyonla yapılan hiçbir ölçüm gerçek cihaz sonucu olarak yazılmadı.

## Özet

| Grup | Sonuç |
|---|---|
| Veri, kural, çevrimdışı ve kayıt testleri (Node) | 108 geçti, 0 kaldı |
| Tarayıcı akışları, bitmiş dosya üzerinde `file://` ile | 26 geçti, 0 kaldı |
| Yerleşim: 15 ekran boyutu × 2 dil | 30 geçti, 0 kaldı |
| Animasyon görüntüleyici | 5 geçti, 0 kaldı |
| Kampanya: 4 yapı × 3 tohum × 4 Edition | 48/48 bitti |
| Kaynak ZIP'ten yeniden derleme | Bayt bayt aynı |
| Açık P0 ya da P1 hata | Yok |

**Ortam:** Chromium 159.0.8154.112 (Playwright), Linux, Intel Xeon 2.60 GHz 4 çekirdek, ekran kartı yok. Node 22.24.

## Henüz test edilmedi

- Gerçek Android telefonda tam ekran, oyun internet adresinden açılmışken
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
| Kasaba: birine yürü, iksir ve ekipman al, "Yeni" işareti, han odası | Geçti |
| Oklar: ustadan al, sadakta seç, dövüşte sayı azalır | Geçti |
| Yol: elle kamp, elle iksir, alışveriş için kasabaya dönüş | Geçti |
| Eski sürüm kaydı açılmaz; yuvasında başlatılan yeni oyun kalıcıdır | Geçti |
| Üç yuva ayrı kalır, silme iki onay ister | Geçti |
| Bozuk kayıt yedekten kurtarılır | Geçti |
| İkinci sekme devralır, ilk sekme yazmayı bırakır | Geçti |
| Kilit zamanlaması: 8 hızlı yenileme uyarı vermez, 4 hızlı ikinci sekme hep uyarılır | Geçti |
| Dil ve ayarlar kalıcıdır | Geçti |
| Tam ekran: Android dosya görüntüleyicide düğme yok; yarım kalan geçiş geri alınır (taklit edilerek) | Geçti |
| Başarısız açılış yeniden denenir | Geçti |
| Klavye: sekmeler, pencereler, odağın geri dönmesi | Geçti |
| Ses yalnızca ilk dokunuştan sonra başlar | Geçti |

Kayıt, sekme, yenileme, sefer, ekipman ve Edition akışları ayrıca birkaç kez, aynı anda çalışan başka testlerin yükü altında yinelendi. İlk yinelemelerde arada bir kalan testler iki gerçek zamanlama hatasını ortaya çıkardı (sekme kilidi ve hızlı yenileme); ikisi de düzeltildi, sonraki yinelemelerde hiçbir test kalmadı.

Her senaryoda konsol hatası, dış ağ isteği ve CSP ihlali ayrıca izlendi: **hiçbiri görülmedi.**

## Yerleşim

Dikey: 360×640, 390×844, 412×915, 430×932, 768×1024. Yatay telefon: 568×256, 640×280, 757×292, 844×390, 915×300, 915×412. Diğer: 700×600, 1280×720, 1920×1080, 2560×1440. Hepsi Türkçe ve İngilizce. Her boyutta bütün sekmeler ve başlıca pencereler gezildi. Aranan sorunlar: taşan metin, yatay kayma, 44 pikselden küçük düğme, üst üste binen savaş düğmeleri, düşük kontrast. Sorun bulunmadı.

1.0.0'da yatay telefon için yalnızca 844×390 denenmişti. Tarayıcı çubukları açıkken kalan daha küçük alan (757×290) denenmediği için yatay oyun gerçek bir telefonda bozuk çıktı; 1.0.1'de düzeltildi ve beş küçük yatay boyut eklendi. Düzeltme aynı boyutta emülasyonla doğrulandı, aynı telefonda **henüz test edilmedi**.

## Kural testleri

- **Veri:** içerik sayıları, benzersiz kimlikler, 48 durağın erişilebilirliği, imkânsız ön koşul olmaması, iki dilde eksiksiz metin, her kimliğin çizimi.
- **Kurallar:** hasar ve üst sınırlar, kaynak bitince yedek saldırı, etkilerin birikmesi ve bitmesi, aynı anda ölüm, görev ve ustalık, yükseltme, 100. dövüş güvencesi, 10. boss galibiyeti güvencesi, dolu çanta, puan sıfırlama, sayfa kilitleri, baskıda silinen ve kalanlar.
- **Çevrimdışı:** aynı tohumla açık oyunla birebir aynı sonuç; 0 sn, 1 dk, 1 sa, 8 sa, 24 sa, 48 sa; geri alınmış saat; yarıda iptal; aynı sürenin iki kez alınamaması; üst üste 3 yenilgi; biten iksir ve oklar.
- **Yürüyüş:** yere basan ayak zeminle aynı hızda geri gider, havadaki ayak öne savrulur, iki ayak yarım tur farkla çalışır.
- **Kayıt:** yuvaların ayrılığı, bozuk ana kayıt, değiştirilmiş değer, IndexedDB'siz çalışma, sekme kilidi.
- **1.4.0:** tayf oklarının tükenmesi, sadak sınırı, ST ve MP yenilenmesi, eski kayıtların açılmaması ve temizlenmesi.
- **1.3.0:** oyun açıkken hiçbir durumda kendiliğinden kamp kurulmaması, seferin yavaş ilerlemesi ve az kazandırması. Uzun koşu ve kare hızı bu sürümde yinelenmedi; tablodaki kare hızları 1.2.0 ölçümüdür.
- **1.2.0:** ok harcama ve geri toplama, sadak seçimi, her ok türünün etkisi, uyarılar, satış ve bölge kilidi, 1.1.1 kaydının dönüştürülmesi. Uzun koşu bu sürümde yinelenmedi.
- **1.1.0:** yolda ve duraklatınca can dolmaması, kamp, han, gezgin tüccar, dükkân malları, seviye farkı, düğüm kademeleri, 1.0.2 kaydının dönüştürülmesi (hem üretilmiş eski biçimli bir kayıtla, hem de gerçek 1.0.2 dosyasında oynanıp yeni sürümde açılan bir kayıtla denendi).

## Animasyon görüntüleyici

Bütün kahraman biçimleri ve ekipman kademeleri (1.536 kare), 58 yaratık formu bütün evreleriyle (7.134 kare), 48 durak ile kasaba, bütün ikonlar ve Grimoire çizildi. Otomatik aranan sorunlar: çizim hatası, boş kare, kare kenarında kesilme. Silah ve ekipmanın gövdeye bağlantısı otomatik değil, örnek karelerde gözle incelendi. Yaratıkların "yenilme" animasyonunda son iki karenin boş kalması normal sayılır, çünkü beden tümüyle dağılır. Bu sınır Kor Hayaleti için bir kareden iki kareye çıkarıldı.

## Performans

Ekran kartı olmayan bir sunucuda, yazılımla çizilerek ölçüldü. Gerçek cihazlarda sonuç farklı olabilir.

| Sahne | FPS | Kare süresi medyan ms | %95 | En kötü | JS bellek MB |
|---|---|---|---|---|---|
| 390×844 @3x, R1 farm | 60 | 16.7 | 16.7 | 17 | 9.4 |
| 390×844 @3x, R8 son boss | 60 | 16.7 | 16.7 | 17 | 6.7 |
| 1920×1080, R5 boss | 60 | 16.7 | 16.8 | 17 | 7.1 |
| 390×844 @3x, R8 son boss, işlemci 4× yavaş | 54 | 16.7 | 33.3 | 67 | 7.8 |

Soğuk açılış: 187 ms; işlemci 4× yavaşken 863 ms
24 saatlik sefer hesabı: 1084 ms (11.6 sa, 4084 savaş); işlemci 4× yavaşken 4035 ms (11.6 sa, 4084 savaş)

**Uzun koşu (1.1.0):** 10,2 dakika, 2x hızda, 14 durak, 36.630 ölçülen kare. Hata yok. Kare süresinin medyanı en çok 16,7 ms, %95'i en çok 16,8 ms, en kötü kare 233 ms. JS belleği en çok 11 MB, sprite önbelleği en çok 94 MB.

**Uzun koşu (1.0.1, eski sürüm):** 10,2 dakika, 2x hızda, 14 durak, 36.634 kare. Hata yok. Kare süresinin medyanı en çok 16,7 ms, %95'i en çok 16,8 ms, en kötü kare 217 ms. JS belleği 11 MB civarında sabit kaldı. Sprite önbelleği en çok 96 MB oldu.

**Uzun koşu (1.0.0, yeniden yapılmadı):** 31,4 dakika, 2x hızda, 43 durak arasında geçişle, 112.472 kare. Hata yok. Kare süresinin medyanı 16,7 ms, her örnekte %95'i en çok 16,8 ms, en kötü kare 183 ms. JS belleği 11–14 MB arasında kaldı. Sprite önbelleği 96 MB sınırına ulaşınca orada durdu ve 3.481 eski kareyi attı.

## Bilinen sorunlar

| Önem | Sorun |
|---|---|
| P2 | Gizli pencerede `file://` ile açılan oyun kaydı kaybedebilir. Tarayıcının davranışıdır; normal pencerede kayıt korunur. |
| P2 | Otomatik oyuncu ilk kampanyayı kılıçla 11,4, yayla 13,0, asayla 14,1, hibritle 16,4 saatte bitiriyor; hedef 15–25 saatti. İnsan oyuncuda daha uzun sürmesi beklenir, ölçülmedi. |
| P2 | Final bossu ortalama 6,3 denemeye kadar çıkıyor. Kilitlenme yok; oyuncu araya ekipman ve seviye çalışması koyuyor. |
| P2 | Yeni zorluk insan oyuncuyla ölçülmedi. Bütün denge sayıları otomatik oyuncudan gelir. |
| P3 | Yeni bir durak ya da düşman ilk çizildiğinde tek bir kare 100–240 ms sürebiliyor. |

P0: oyun açılmaz ya da kayıt kaybolur. P1: ilerleme durur. P2: rahatsız eder, oyun sürer. P3: küçük kusur.
