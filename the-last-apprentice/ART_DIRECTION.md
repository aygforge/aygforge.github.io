# Sanat yönetimi

## Fikir

Dünya, içindeki kitap yüzünden bozulmuş bir masal gibi görünür: yumuşak ışıklı, kümeli piksel sanatı; koyu mor-lacivert arayüz; altın rengi yalnızca seçim ve ödül için. Kahraman her sahnede kırmızı atkısından tanınır.

## Kaynak beyanı

Oyundaki her görsel ve ses, bu projedeki kodun çalışırken ürettiği özgün çıktıdır.

- Yapay zekâ görsel üretimi, hazır sprite, ikon paketi, stok görsel, dış font ya da ses dosyası **yoktur**.
- HTML içinde gömülü PNG, JPG, WebP, SVG ya da ses verisi **yoktur**. İkon ve portrelerin hepsi açılıştan sonra tuvale çizilir.
- Arayüz metni cihazın sistem yazı tipidir; hasar sayıları kodla çizilmiş piksel rakamlardır.
- `Screenshots.zip` ve video, bitmiş oyunun tarayıcıdaki gerçek görüntüsüdür.

## Çizim yöntemi

1. **Piksel çizici** (`render/pix.js`): elips, çokgen, kemik ve çizgi gibi şekiller doğrudan küçük bir piksel tamponuna yazılır. Her piksel sol üstten gelen ışığa göre aydınlatılır ve rengi kaydırılmış kısa bir tona yuvarlanır. Büyütülmüş vektör değil, gerçek çözünürlükte pikseldir.
2. **Kahraman** (`render/hero.js`, `arms.js`, `body.js`): tek iskelet, ters kinematikli kol ve bacaklar. Zırh, başlık, bot, silah ve kalkan katman olarak giyilir; 88 ekipman parçası üstünde görünür. Silahın elde ve çantada çizimi aynıdır.
3. **Yaratıklar** (`render/foes1-3.js`, `people.js`, `rigs.js`): 58 formun her biri ayrı çizimdir. Bosslar evre değiştirdikçe çatlar, ışır ya da duruş değiştirir. Mutasyonlar renk ve parıltıyla ayrılır.
   İnsanlar ortak bir anatomiyi paylaşır (`body.js`): yüz ve ifade, el, bot ve adım döngüsü. Yere basan ayak zeminle aynı hızda geri gider, havadaki ayak öne savrulur; adım, zamana değil alınan yola bağlıdır.
4. **Sahneler** (`render/scenes.js`, `props.js`): 48 durak ve kasaba. Taramalı gökyüzü, dört paralaks katman ve bölgeye özgü nesnelerden kurulur; 512×190 piksel, yanlara dikişsiz.
   **Kasaba** (`render/town.js`): 1.240 piksellik tek sokak. Her kişinin kendi binası, tabelası ve tezgâhı vardır; sekiz kişi ayrı çizimdir ve durduğu yerde canlanır. Geri kazanılan her bölüm sokağa bir flama ekler.
5. **Efektler** (`render/fx.js`): tam piksel dikdörtgenlerle çizilir. Vuruş efekti, motorun hasarı verdiği adıma bağlıdır.
6. **Ses** (`audio/audio.js`): osilatör ve gürültüyle sentezlenir. Her bölgenin kendi motifi ve ortam sesi vardır. İlk dokunuştan önce ses açılmaz.

## Palet

Arayüz: zemin `#120e20`, paneller `#1d1730` `#272040` `#332a54`, metin `#efe6d4`, altın `#e8b64c`, kâğıt `#efe0bb`.

| Nadirlik | Yaygın | Sıra dışı | Nadir | Destansı | Efsanevi |
|---|---|---|---|---|---|
| Renk | `#b8b2c4` | `#7fd88f` | `#7fb4f0` | `#c48af5` | `#ffb84a` |

| Bölge | Renk dili |
|---|---|
| Eski Yol | Yosun yeşili, huş beyazı, toprak yolu |
| Kül Tarlaları | Kiremit, is, kor turuncusu |
| Boğulmuş Bataklık | Donuk yeşil, çamur, zehir sarısı |
| Ayaz Ormanı | Gece mavisi, kar beyazı |
| Fırtına Sırtı | Çelik mavisi, pirinç, şimşek sarısı |
| Boş Manastır | Leylak, mum ışığı, soluk taş |
| Cam Hisar | Buz mavisi, kristal pembesi, altın |
| Kayıp Arşiv | Koyu mor, kitap sırtları, mürekkep |

Renk tek başına bilgi taşımaz: zayıflık `+`, direnç `−`, eşya farkı ok ve sayı, düğüm durumu yazı ile de gösterilir.

## Performans ve önbellek

- Kareler ilk gerektiğinde çizilir ve bayt sınırlı bir önbellekte tutulur (düşük 24 MB, orta 48 MB, yüksek 96 MB). Sınır aşılınca en uzun süredir kullanılmayan kare atılır. Açılışta düşmanlar belleğe yüklenmez.
- Aynı anda yalnızca birkaç sahne bellekte kalır.
- Sahne düşük çözünürlükte çizilir ve tam sayı katıyla büyütülür; pikseller bozulmaz.
- Kalite ayarı parçacık sayısını, ışığı ve çözünürlük sınırını değiştirir. Çizim, motoru yalnızca okur; kalite savaş sonucunu etkilemez.
- "Azaltılmış hareket" sarsıntıyı, parlamaları ve geçişleri kısar.
