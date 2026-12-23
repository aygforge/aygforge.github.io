# Değişiklik günlüğü

## 1.0.0

İlk tam sürüm. Tek HTML dosyası, Türkçe ve İngilizce, çevrimdışı.

### İçerik

- 8 bölge, 48 durak, kulübe
- 40 normal düşman, 8 mini boss, 8 bölüm bossu, son bossun 2 ek formu
- Üç savaş biçimi (kılıç, yay, asa), 24 etkin beceri, 90 düğümlü bilgi ağacı, silah ustalığı
- 88 ekipman, 24 iz, 12 sarf malzemesi, 8 malzeme, 16 Grimoire sayfası
- 8 ana ve 24 yan görev, 40 başarım, yaratık araştırması
- Dört Edition, 12 düğümlü Hafıza Dizini, 8 mutasyon, 3 sınav, tek gerçek son
- Çalışma Seferi: oyun kapalıyken aynı motorla ilerleme ve ayrıntılı rapor
- Üç kayıt yuvası, yedekten kurtarma, sekme kilidi

### GDD'nin açık bıraktığı yerlerde verilen kararlar

İçerik sayıları azaltılmadı. Aşağıdakiler metnin birden fazla okunabildiği ya da sayı vermediği yerlerdir.

| Konu | Karar |
|---|---|
| Bilgi ağacındaki köprü düğümler | İki koşul birlikte aranır |
| Arşiv Tozu ne zaman verilir | I, II ve III'te yeni baskı onaylanınca; IV'te Bağsız Archivist ilk kez yenilince |
| Tekrar yenilen boss | XP ve altının %35'ini verir; ekipman güvencesi 10. galibiyettedir |
| İyileşme büyüsünün bozulması | Tek vuruş en az azami HP'nin %5'i ise bozulur |
| Kalkanlı hedefe ek hasar becerisi (W08) | İki taraftan birinde koruma varsa çalışır |
| Ustalık XP'si | O an takılı ana silahın dalına gider |
| Savaşırken ekipman değiştirme | Bir sonraki dövüşte geçerli olur; boss dövüşünde kilitlidir |
| Bossa giriş | HP en az %90'a dolmadan dövüş başlamaz |
| Yasak iz | Edition III'ten sonra elit düşmandan düşen Nadir ve üstü silahta %25 |
| Sınavların gücü | 8. bölge tabanına göre ölçeklenir |
| Çalışma Seferi | Açık ve duraklatılmamış bir durak ister; Çalışma açılmadan işlemez |
| Boss sırasında kapatma | Dövüş kaldığı yerde durur, kapalıyken ilerlemez |
| Bir dakikadan kısa aralar | Hesaplanır ama rapor açılmaz |
| Seviye sınırı | 80 |
| Çırağın adı | En çok 16 karakter; `<` ve `>` silinir |

### GDD sayılarından sapmalar

GDD tabloları koda olduğu gibi yazıldı, üzerlerine ayar çarpanları kondu. Hepsi ve nedenleri `BALANCE_REPORT.md` içindedir: düşman HP ve saldırısı ileri bölgelerde biraz artar, boss HP çarpanları bölgeye göre ayarlanır, XP eğrisi 5. seviyeden sonra dikleşir.

### Son testlerde bulunup düzeltilenler

- Derleyici, tek satırda birden fazla değer dışa aktaran modüllerin yalnızca ilkini alıyordu; derlenmiş dosyada kahraman çizimi çöküyordu. Derleme artık eksik dışa aktarımı hata sayar.
- Kayıt denetimi 75. seviyenin üstünü bozuk kayıt sayacaktı; sınır oyunla aynı oldu.
- Son boss zaferinde sayfa yenilenirse kapanış sahnesi ve kazanılan sayfa tanıtımı atlanıyordu.
- İkinci sekme durumunda iki uyarı üst üste açılabiliyordu.
- Telefonda uzun bossların başı can kartının ve konuşma balonunun arkasında kalıyordu; kart kısaldı, bildirimler savaş alanının dışına alındı.
- Bildirimler açık pencerenin düğmesini örtebiliyordu; artık üstte çıkar.
- Küçük ekranda iksir sayaçları üst üste biniyordu; Edrin'in Notları'nda açık renkli yazı okunmuyordu.
- Sefer raporu aynı eşyayı tek tek listeliyordu; artık gruplar.
- Açılışa gerçek ilerleme çubuğu ve hata olursa "Tekrar dene" eklendi.
- İkinci sekme ilkinden hemen sonra açılırsa iki sekme aynı kaydı açabiliyordu. Kilit artık IndexedDB'de tutulur ve her kayıt yazımı kilidi aynı işlemde denetler.
- Ayar değiştirip ya da oynayıp hemen sayfayı yenileyen oyuncu son birkaç saniyeyi kaybedebiliyordu. Sayfa kapanırken son durum ve ayarlar IndexedDB'ye de yazılır.
- Alt sekmeler, filtreler ve en küçük telefonlardaki savaş düğmeleri 40–42 pikseldi; artık her düğme en az 44 piksel.
