# Kararlar ve GDD'den sapmalar

Bağlayıcı belge `Orbforge_GDD_v1.0`, yürütme sırası ana prompttur. On iki değişmez karar (Orb Drop, üçlü çağırma, klasik birleştirme, yatay savunma, 30 dalga, modüler pano, yalnız Altın ve Arkana, kalıcı güç yok, 8 element × 6 sınıf + 8 tepkime, özgün üretim, kesin içerik sayıları, sahte ödeme ve reklam yok) **değişmedi**. Aşağıdakiler sayı ve ayrıntı kararlarıdır. Bütün sayılar `src/core/config.js` ve `src/data` içindedir.

## Çağırma ve pano
| Konu | GDD | Oyunda | Neden |
|---|---|---|---|
| Peg / duvar sekmesi | 0,74 / 0,55 | 0,66 / 0,50 | 0,74 ile atışların belirgin bölümü 5 saniyeyi aşıyordu; şimdi ölçülen oran denge raporunda |
| Peg yerleşimi | tasarımcıya bırakılmış | `tools/tune-boards.mjs` ile ölçülerek ayarlandı | Altı kapının her birine nişanla ulaşılabilsin |
| Bölünme alt sınırı | yok | 9 enerjinin altındaki küre bölünmez | Her parça en az bir birlik getirdiği için sınırsız bölünme bedava birlik üretirdi |
| Bölünme nesli | en çok 2 nesil | yalnız doğan küre bir nesil ilerler; bir atışta en çok 12 küre | Önceki yorumda en çok 4 küre çıkıyordu; 6 kürelik sınav ve 5–12 kürelik başarımlar imkânsızdı |
| M31, M32, M36 üçüncü kademe | atışta +1 | atışta 4 kez | 12 küre başarımı uzman bir düzenekle ulaşılabilir olsun |
| Çarpma sınırı | 70, sonra bitir | 70'ten sonra küre kapıya yönlendirilir | Enerji kaybolmasın, sonuç görünür olsun |
| Başlangıç enerjisi | 8 | bölüme göre +0 / +6 / +12, açılan her yuva +1 | Geç dalgalarda 2★–3★ çağırma GDD'deki yıldız hedefine ulaşsın |
| Özel küreler | 90–180 Altın, çoğu 8 enerji | 65–100 Altın, 10–16 enerji | Ölçümde hiçbiri Normal küreye göre alınmaya değmiyordu |
| M14 Karşı Ağırlık | ağır kürede +4 | diğer kürelerde de +1 | Ağır küre alınmadığında yuva tamamen boşa gitmesin |
| M60 Aşırı Yük | sınıra yaklaşınca | 12 / 10 / 8 çarpmadan sonra | 70 sınırına normal atışta hiç yaklaşılmıyordu |
| Kademe yuvarlaması | ×1 / 1,3 / 1,6 | aynı çarpan, en yakın tam sayıya (+0,2 paylı) | Her kademe gerçekten artış versin; T3 ayrıca sınıra +1 |

## Ekonomi
| Konu | GDD | Oyunda | Neden |
|---|---|---|---|
| Temiz dalga Arkanası | her ikinci dalga +2 | tek dalgalarda 1, çift dalgalarda 2 | Boş geçen dalga kalmasın, bütçe %50 arttı |
| Kaybedilen normal dalga | belirtilmemiş | Altının yarısı, koşu sürer | Ani koşu sonu yerine toparlanma şansı |
| Eğitim küresi | ek kaynak yok | ikinci küre başlangıç altınından ödenir | Eğitim oyuncuya bedava kaynak vermiyor |
| Günlük ve ustalık | – | sınavın hedefine uygun başlangıç takımı ve payı | Her sınav deneme oyuncusuyla 30'ar kez ölçüldü, hepsi geçilebiliyor (QA raporu) |
| "Boss'u yen" sınavları | S05, S15, S30 | bölümün boss'unu yenmek yeterli, ara dalga kaybı sınavı bozmaz | Metin ile denetleyici aynı şeyi söylesin |

## Savaş
| Konu | GDD | Oyunda | Neden |
|---|---|---|---|
| Üşüme | düşmanı %15 yavaşlatır | düşmanı %25, birliklerimizi %15 | Buz odağı 40 tohumda %35 bitiriyordu |
| Buz 4 bağı | donma sayacı +%15 | artan pay bir sonraki donmaya taşınır | Tam sayı yuvarlamasında etkisizdi |
| Tepkime hasarı | tablodaki çarpanlar | tablonun ×1,8'i ve yıldız başına +%50 | Reaksiyon ve karışık diziliş geri kalıyordu |
| Suikastçı atlayışı | – | iner inmez 3 saniye kaçınma | 1★ suikastçı atladığı an ölüyordu |
| Kalkan ve düz iyileştirme | sabit sayı | dalgayla birlikte büyür | 8–12 puanlık kalkan geç dalgada görünmezdi |
| Bahçe Prizması'nın kalkanı | – | canının %3'ü, ikinci evrede %3,5'i | Kalkan, ilk boss'u bazı dizilişlere kapatıyordu |
| Şok ve ıslak | – | tek başına etkisiz, yalnız tepkime kurar | GDD §8 böyle; ipuçlarında yazıyor |
| Yakın dövüş menzili | sabit hat | hat boşalınca ileri "itme", menzilli düşmanda yavaş yaklaşma | Son düşmanı kimse vuramadan 90 saniye beklenmesin |
| Koşucular ve kanattan saldırı | Hard+ ek kanat | koşucular ön hattı geçer; 8. dalgadan sonra %20 kanat (Zor ve üstü %40) | Arka hattın korunması gerçek karar olsun |
| Dalga büyüklüğü | – | en çok 34 düşman, aynı anda 25 | Ekran okunurluğu ve kare süresi |
| Takım yenilir veya süre biterse | çekirdek kaybı | kalan tehdit ×1,4 çekirdek hasarı; boss sağ kalırsa koşu biter | Tek ve açık kayıp kuralı |

## Güçler
P042 ve P047 dalgada bir, P083–P085 bölümde bir çalışır. P048 ve P049 koşul bir kez sağlanınca kalıcıdır; P049 **sahadaki** altı elementi sayar. P098 ek çağırmanın yerine değil yanına +6 Altın verir. Demo sonunda ve son zaferde artık kullanılamayacak güç sorulmaz.

## Akış ve ekran
- **Güvenli kayıt sınırı.** Atış veya savaş sırasında kapatılırsa aynı dalganın hazırlığına dönülür. Küre ne kaybolur ne ikilenir; sonuç aynı tohumla aynıdır.
- **Dışa aktarılan dosya yalnız profildir.** Yarım koşu içermez; dosya kopyalayarak koşu çoğaltmayı anlamsız kılar.
- **Bölge seçimi.** Açılmış biyom azsa üç seçenek aynı bölgeyi farklı anlaşma ve boss'la sunabilir.
- **Savaş görünümü.** Hazırlıkta pano solda, arena sağdadır; savaşta arena bütün genişliğe açılır. Yedek şeridi arenanın altındadır.
- **Kamera derinliği.** Savaşta arka plan katmanları iki hattın buluştuğu yere göre en çok 30 piksel kayar; hareket azaltma açıkken durur.
- **Demo.** Sefer, Kadim Ocak, ilk 10 dalga, bütün kilitli içerik görünür. Sonuç ve keşifler profilde kalır.
- **İçerik hakkı.** Standalone dosya etiketli QA yapısıdır. Mağaza yapısı adaptör yoksa demoda kalır; fiyat, ürün kimliği ve sahte başarı yoktur.
- **Hareket azaltma** varsayılan olarak sistem ayarını izler.

## Görsel tarz
- **Piksel sanat.** GDD 13 "vektör benzeri çizim" ister. Sahibinin isteğiyle 1.1.0'da bütün görseller piksel sanata çevrildi. GDD'nin öbür görsel şartları sürüyor: özgün ve çalışırken üretilen çizim, sol üst ışık, sekiz element tonu, şekliyle ayrılan birlik ve düşman, ikinci evrede görünür boss değişimi.
- **Tek ızgara.** Sahnede ve panoda bir çizim pikseli iki dünya birimidir. Arayüzde 1rem sekiz pikseldir. Büyütme, ekranın izin verdiği yerde tam sayıdır.
- **Kodla çizim.** Şekiller kodda tanımlıdır; bir çizici onları palete ve ızgaraya oturtur, dış hattı ve desenli gölgeyi ekler. Dış görsel, yazı tipi veya üretim hizmeti kullanılmadı.
- **Yazı tipi.** Harfler kodda piksel olarak durur, açılışta gerçek bir yazı tipi dosyasına çevrilip belleğe yüklenir. Böylece seçim, satır kırma ve ekran okuyucu normal metin gibi çalışır.
- **Vuruş parlaması.** Yalnız düşman, yalnız yaklaşık üç kare düz beyaz olur; birlikler sadece aydınlanır. "Vuruş parlaması" ayarı kapatılınca ikisinin yerine hafif bir aydınlanma gelir.

## Teknik
- Çerçeve ve paket yoktur. Derleyici, test koşucusu ve ZIP yazıcı depodaki küçük dosyalardır.
- Simülasyon ekran kodundan bağımsızdır; Node ile tarayıcı aynı tohumda aynı koşuyu verir ve bu test edilir.
- Rastgelelik altı ayrı akıştan gelir (pano, mağaza, dalga, güç, savaş, görsel). Görsel akış sonucu etkileyemez.
- Kayıt şeması 1, sağlama toplamı ve iki yedek vardır. Sağlama toplamı bozulmayı yakalar, hileyi önleme iddiası yoktur.
