# Değişiklik günlüğü

## 1.1.0 – 31 Aralık 2026
Bütün görsel tarz piksel sanata çevrildi. Kurallar, denge, içerik ve kayıtlar 1.0.1 ile aynıdır.

**Yeni görünüm**
- Tek palet (100 renk), tek ışık yönü (sol üst), koyu dış hat ve desenli gölge geçişi. Her öğe aynı piksel ızgarasında durur; yarım veya eğik piksel yoktur.
- 48 birlik × 5 yıldız, 60 normal düşman, 24 elit ve 12 boss yeniden çizildi. Hareketler sınırlı sayıda anahtar kareyle oynar.
- Altı bölgenin arka planı ve zemini, sekiz ocağın panosu, küreler, 60 modül, 100 güç, element ve sınıf simgeleri, çerçeveler, düğmeler, logo ve uygulama simgesi yeniden çizildi.
- Altı dilin bütün harflerini kapsayan kendi piksel yazı tipimiz, normal ve kalın.
- Işın, mermi, patlama, tehlike alanı ve durum etkileri piksel olarak yeniden yazıldı.
- Varlık görüntüleyici aynı çizimleri tam sayı büyütmeyle gösterir.

**Okunurluk için düzeltilenler**
- Dış hattı birbirinin aynısı olan yedi düşman artık şekliyle ayrılıyor (ör. Rüzgâr Kabuk'un tüyleri, Çatlak Heykel'in kırık sırtı).
- Altı boss'un ikinci evresi yalnız renk değiştiriyordu; artık dış hattı da değişiyor (alev, diken, ek maskeler, ışık tüyleri).
- Hazırlık ekranında bağ etiketleri artık çekirdeğin üstünü kapatmıyor.
- 2★ birlik 1★'dan omuzluğu ve sorgucuyla, suikastçının sekiz hançeri şekliyle ayrılıyor.

## 1.0.1 – 31 Aralık 2026
- Dokunmatik cihazlarda tam ekran düğmesi: ana menüde, oyunun üst çubuğunda ve "cihazını çevir" ekranında. Destekleyen telefonlarda ekranı yataya da kilitler. İzin vermeyen tarayıcılarda bunu açıklayan bir ileti çıkar.

## 1.0.0 – 31 Aralık 2026
İlk tam sürüm.

**Oyun**
- Sabit adımlı küre fiziği, altı kapı, sekiz element yükü, nişan ön izlemesi ve kapı olasılıkları.
- Üçlü birleştirme (1★–5★), saha, yedek ve gelen kutusu, sürükle-bırak, otomatik birleştirme seçenekleri.
- Üç hatlı yatay savaş, sekiz tepkime, element ve sınıf bağları, sızıntı ve zaman aşımı kuralları.
- 30 dalgalık sefer, bölge seçimi, sonsuz mod, günlük koşu, 30 ustalık sınavı, deneme alanı, beş zorluk.
- 48 birlik × 5 yıldız, 12 küre, 60 modül × 3 kademe, 100 güç, 8 ocak, 6 biyom, 96 düşman, 100 başarım.
- Altı dil, klavye, fare, dokunma ve gamepad, erişilebilirlik ayarları.
- Özgün, çalışırken üretilen çizim, ses ve müzik.

**Denge ayarları (ölçüme göre)**
| Değer | Önce | Sonra | Neden |
|---|---|---|---|
| Özel kürelerin fiyatı ve enerjisi | çoğu 8 enerji, 90–180 Altın | 10–16 enerji, 65–100 Altın | Normal küre her zaman daha kârlıydı |
| M60 aşırı yük eşiği | 34 çarpma | 12 / 10 / 8 | Hiç tetiklenmiyordu |
| Buz 4 bağı | etkisiz | artan üşüme taşınır | Tam sayı yuvarlaması bonusu yutuyordu |
| Üşümenin düşmana etkisi | %15 yavaşlatma | %25 | Buz odağı Normal'de %35 bitiriyordu |
| Suikastçının atlayışı | korumasız | 3 sn kaçınma | 1★ suikastçı atlar atlamaz ölüyordu |
| Tepkime hasarı | ×1 | ×1,8, yıldız başına +%50 | Reaksiyon ve karışık dizilişler geri kalıyordu |
| Düşman artışı, dalga başına | can +%12, saldırı +%7,5, sonradan hızlanan eğri | can +%15, saldırı +%12, daha düz eğri | Erken dalgalar boş, geç dalgalar duvar gibiydi |
| Boss canı ve saldırısı | ×7 ve ×1,6 | ×4,8 ve ×1,2 | Boss'lar süre sınırına takılıyordu |
| Bölüm boss'u çarpanı (10 / 20 / 30) | ×0,6 / ×1 / ×1,2 | ×0,65 / ×0,84 / ×1,1 | 20. dalga karışık dizilişleri gereğinden sert kesiyordu |

**Ulaşılabilirlik ölçümünde bulunup düzeltilenler**
- Bir atıştan en çok 4 küre çıkabiliyordu; "tek atıştan 6 küre" sınavı ve altı başarım imkânsızdı.
- "Boss'u yen" yazan üç sınav, metinde olmadığı hâlde bütün dalgaların kazanılmasını istiyordu.
- Ağır Küre sınavında istenen küre mağazada hiç çıkmayabiliyordu; artık hep satılıyor.
- Dört sınıf bağı, 4★ birleştirme ve 50 enerji sınavları kısa sürede fiilen geçilemiyordu; başlangıç payları ayarlandı.

**Tarayıcı testlerinde bulunup düzeltilenler**
- Almanca, Fransızca, İspanyolca ve Portekizcede kart adlarının kırpılması.
- Güç ayrıntı penceresinde ezik çizilen simge.
- Telefonda 44 pikselden küçük dokunma alanları.
- Çentikli telefonlarda düşman ön izlemesinin çentik bölgesine girmesi.
- Demo sonunda ve son zaferde artık işe yaramayan güç seçimi sorulması.
- Uzun oturumda yavaş bellek artışı: çizim yolu önbelleği sınırsız büyüyordu.
- Savaşta üç katmanlı arka plan derinliği (paralaks) hiç hareket etmiyordu; artık kamera iki hattın buluştuğu yere kayıyor.
- Kalabalık savaşta kare süresi: ekran kartsız ölçümde ortalama 24 ms'den yaklaşık 17 ms'ye indi (görünmeyen ve boş alanlar artık çizilmiyor).
- Savaş altındaki hasar kutusunda dört haneli sayıların taşması; dalga raporunda iki kez geçen "Toplam" başlığı; tek başarım için çoğul yazan bildirim.
- Atıştan hemen sonra savaş başlatılınca yedeğe uçan birlik simgesinin savaşın üstünde kalması.
- Dışa aktarma, dosya indirmenin engellendiği yerlerde "indirildi" diyordu; şimdi metni kopyalama ve yapıştırma da var.
