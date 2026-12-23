# DeliveRogue – Görsel QA raporu

İncelenen sürüm: `dist/DeliveRogue_PremiumVisualOverhaul_Standalone.html` (970 KB). Karşılaştırma tabanı: `DeliveRogue_Phase13a_Standalone.html` (6,9 MB).

**Test ortamı:** Linux üzerinde ekransız Chromium, GPU yok, görüntü yazılımla çiziliyor. Dokunma, reklam ve satın alma simüle edildi. Bu rapordaki hiçbir sonuç gerçek telefon testi değildir.

## 1. Özet

| Konu | Sonuç |
|---|---|
| Otomatik testler | Bütün gruplar geçti |
| Oyun mantığı | `src/core` ve `src/data` içindeki 918 fonksiyonun hepsi yapı olarak orijinalle aynı |
| Oynanış karşılaştırması | 120 bölümde 240 koşu, 423.030 adım, 0 fark |
| Boss karşılaştırması | 10 boss, 3'er evre, baştan yenilgiye kadar, 0 fark |
| Raster görsel, harici font, uzak adres, emoji | Yok (iki HTML'de ve bütün kaynaklarda tarandı) |
| Yapılamayan testler | Gerçek Android/iOS, gerçek reklam, gerçek satın alma (bölüm 9) |

## 2. Yenilenen asset sayısı

Her asset'in modülü ve kullanım yeri `PROCEDURAL_ASSET_MANIFEST.md` dosyasındadır. Toplam 792 ayrık görsel konu:

| Grup | Adet |
|---|---|
| Kostüm | 6 |
| Normal düşman | 70 |
| Elit düşman | 20 |
| Boss evresi (10 boss × 3) | 30 |
| Mobilya ve ekipman | 150 |
| Duvar dekoru | 40 |
| Dış alan objesi | 30 |
| Zemin dokusu | 30 |
| Müşteri | 60 |
| Tezgâh, teslim alma, araba, kapı, buhar çıkışı, amblem, vitrin | 70 |
| Yetenek ikonu | 60 |
| Evrim ikonu | 20 |
| Ekipman ikonu | 8 |
| Paket görünümü (12 tür × 4 hasar durumu) | 48 |
| Başarım ve kupa | 80 |
| Arayüz simgesi | 70 |

`tests/art.mjs` listelenen grupların görsellerini çizdirip boş olmadıklarını ve grup içinde birbirinden farklı olduklarını denetler. Tezgâh, araba ve kapı gibi restoran istasyonlarında her restorandan bir görünüm karşılaştırılır.

## 3. Tamamlanan animasyonlar

| Konu | Durumlar |
|---|---|
| Kurye | 14 durum, 4 yön, 6 kostüm: bekleme, kalkış, sürüş, hızlı sürüş, fren, sola ve sağa dönüş, kayma, hasar, paket alma, iyileşme, başarı, kritik, yenilgi |
| Normal ve elit düşman | 11 durum: bekleme, yürüme, fark etme, hazırlık, saldırı, toparlanma, hasar, sersemleme, ölüm, özel, dönüş |
| Boss | Bekleme, yürüme, dönüş, giriş, hasar, evre dönüşümü, sersemleme, yenilgi, zafer; ayrıca her saldırı için uyarı, vuruş ve toparlanma |
| Ortam | Makineler, teslim alma, can, kontrol noktası, müşteri, servis arabası, arena kapısı, buhar, ızgara |

Asset viewer testinde 1.392 kurye, 2.790 düşman ve 3.582 boss karesi hatasız çizildi.

## 4. Kapsama tabloları

✓: görsel üretiliyor ve `tests/art.mjs` veya `tests/viewer.mjs` içinde hatasız çiziliyor.

<!-- coverage:start -->

### Düşman kapsama tablosu

| Restoran | Kod | Düşman | Sınıf | AI | idle | walk | alert | windup | attack | recover | hit | stun | death | special | return |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| COF | BB | Bean Bandit | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| COF | LI | Latte Imp | Normal | imp | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| COF | SS | Sugar Sprite | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| COF | BG | Barista Goblin | Normal | bruiser | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| COF | DC | Drip Cultist | Normal | caster | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| COF | MM | Mug Mimic | Normal | mimic | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| COF | CD | Cream Drifter | Normal | tank | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| COF | GK | Grinder Knight | Elit | knight | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| COF | SJ | Steam Jugger | Elit | jugger | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | FRY | Fry Thief | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | CHR | Cheese Raider | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | SOD | Soda Sprayer | Normal | ranged | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | PCK | Pickle Roller | Normal | roller | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | TRY | Tray Troll | Normal | trapper | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | MAY | Mayo Blop | Normal | caster | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | NUG | Nugget Ninja | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | SES | Sesame Bruiser | Elit | knight | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BRG | DFJ | Deep Fry Juggernaut | Elit | jugger | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | GIN | Ginger Ninja | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | TMP | Tempura Roach | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | CHP | Chopstick Bandit | Normal | ranged | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | WAS | Wasabi Wisp | Normal | imp | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | SOY | Soy Sauce Slime | Normal | trapper | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | MIS | Miso Monk | Normal | caster | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | SRG | Sushi Roll Golem | Normal | tank | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | KAT | Katana Chef | Elit | knight | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SUS | EEL | Eel Assassin | Elit | assassin | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | SUM | Sumac Sneak | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | PIT | Pita Pirate | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | AYR | Ayran Slosher | Normal | ranged | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | LAV | Lava Lahmacun Imp | Normal | imp | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | ONY | Onion Djinn | Normal | trapper | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | YOG | Yogurt Splash | Normal | ranged | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | GRL | Garlic Vampire | Normal | mimic | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | UST | Usta Ocakbasi | Elit | knight | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DON | SPC | Spice Enforcer | Elit | assassin | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | JLY | Jelly Jester | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | CGR | Candy Gremlin | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | MAC | Macaron Bomber | Normal | imp | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | DNT | Donut Roller | Normal | roller | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | CHD | Chocolate Dripper | Normal | trapper | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | CUP | Cupcake Crab | Normal | bruiser | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | SGC | Sugarcube Golem | Normal | tank | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | PDU | Pastry Duelist | Elit | knight | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DES | CCR | Caramel Crusher | Elit | jugger | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | PEP | Pepperoni Piranha | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | BAS | Basilisk Leaf | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | SLC | Slice Shruken | Normal | ranged | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | DGH | Dough Dodger | Normal | mimic | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | OLV | Olive Gremlin | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | CHS | Cheese Stretch | Normal | bruiser | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | ANC | Anchovy Assassin | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | PZK | Pizzacutter Knight | Elit | knight | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| PIZ | OVB | Oven Brute | Elit | jugger | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | AVO | Avocado Bandit | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | SSP | Seed Swarm Pixie | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | CEL | Celery Stabber | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | SMO | Smoothie Slime | Normal | imp | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | KAL | Kale Crusader | Normal | bruiser | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | BET | Beet Berserker | Normal | bruiser | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | TOF | Tofu Totem | Normal | tank | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | SLK | Salad Knight | Elit | jugger | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VEG | KOM | Kombucha Warlock | Elit | caster | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | ELS | Eel Sprinter | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | SHV | Shrimp Shiv | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | KLP | Kelp Creeper | Normal | imp | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | SQD | Squid Trickster | Normal | trapper | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | CRB | Crab Crusher | Normal | bruiser | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | PUF | Puffer Punk | Normal | tank | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | SNL | ShellShield Snail | Normal | tank | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | HRP | Harpoon Captain | Elit | knight | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| FSH | SHK | Shark Apron Enforcer | Elit | jugger | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | CRN | Corn Cadet | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | POT | Potato Pirate | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | SNP | Sauce Sniper | Normal | ranged | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | BTR | Butter Bomber | Normal | imp | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | PSG | Pickle Sergeant | Normal | bruiser | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | OPR | Olive Operative | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | CHC | Cheddar Corporal | Normal | tank | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | MSH | Mash Major | Elit | jugger | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| KUM | TOP | Topping Tactician | Elit | caster | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | TRT | Tortilla Thief | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | CAC | Cactus Critter | Normal | swarm | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | SKT | Salsa Skater | Normal | roller | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | GUA | Guac Goo | Normal | trapper | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | BEN | Bean Brawler | Normal | bruiser | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | JAL | Jalapeno Jabber | Normal | runner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | QSO | Queso Drifter | Normal | tank | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | LUC | Chili Luchador | Elit | knight | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| TAC | FAJ | Fajita Phantom | Elit | assassin | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

### Boss evre kapsama tablosu

| Boss | Evre | Çizim | Giriş/dönüşüm | Hasar | Yenilgi | Portre | Bu evrede kullanılan saldırılar | Tüm saldırı pozları |
|---|---|---|---|---|---|---|---|---|
| Latte Art Dragon | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | breath, steam, rain | 5/5 |
| Latte Art Dragon | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | breath, rain, steam, summon | 5/5 |
| Latte Art Dragon | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | sweep, steam3, rain, breath, steam | 5/5 |
| MegaBoyBurger Titan | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | slam, barrage, grease | 5/5 |
| MegaBoyBurger Titan | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | slam, barrage, charge, summon, grease | 5/5 |
| MegaBoyBurger Titan | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | charge, slam, barrage, grease3, summon | 5/5 |
| Asabi Oni Roll | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | wave, roll, wasabi | 5/5 |
| Asabi Oni Roll | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | wave2, spin, summon, roll, wasabi | 5/5 |
| Asabi Oni Roll | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | wave3, spin, roll, wasabi3, wave2 | 5/5 |
| Doner Tornado Titan | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | tornado, oil, spice | 5/5 |
| Doner Tornado Titan | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | tornado, oil, spin, summon, spice | 5/5 |
| Doner Tornado Titan | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | tornado, spin, spice, oil, oil3, summon | 5/5 |
| Gateau Queen | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | bomb, caramel | 4/4 |
| Gateau Queen | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | bomb2, caramel, guard, twirl | 4/4 |
| Gateau Queen | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | bomb3, caramel, bomb2, guard, twirl, caramel3 | 4/4 |
| Stardough Volcano | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | erupt, flame, disc | 5/5 |
| Stardough Volcano | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | erupt2, disc, flame, summon, blast | 5/5 |
| Stardough Volcano | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | erupt3, blast, erupt2, disc, erupt, flame | 5/5 |
| Greenhouse Hydra | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | vine, seed, root | 5/5 |
| Greenhouse Hydra | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | vine2, seed, root, summon, heads | 5/5 |
| Greenhouse Hydra | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | vine, heads, seed, vine2, root3 | 5/5 |
| Leviathan Fish Fryer | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | tidal, tentacle, boil | 4/4 |
| Leviathan Fish Fryer | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | tidal2, tentacle, boil, summon, tentacle2 | 4/4 |
| Leviathan Fish Fryer | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | tidal, tentacle, tidal3, boil | 4/4 |
| Kumpir General Iron Spud | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | artillery, charge, reinforce | 4/4 |
| Kumpir General Iron Spud | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | artillery, stomp, charge, reinforce, artillery2 | 4/4 |
| Kumpir General Iron Spud | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | charge, artillery, charge2, stomp, reinforce | 4/4 |
| Tornado Overlord | 1 | ✓ | giriş ✓ | ✓ | ✓ | ✓ | tornado, jalapeno, inferno | 5/5 |
| Tornado Overlord | 2 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | inferno2, tornado, jalapeno, flare, summon | 5/5 |
| Tornado Overlord | 3 | ✓ | dönüşüm ✓ | ✓ | ✓ | ✓ | tornado, inferno, jalapeno, flare, inferno3 | 5/5 |

### Ortam kapsama tablosu

| Restoran | Bölümler | Zemin | Duvar | Mobilya | Animasyonlu | Duvar dekoru | Dış alan | Arena | Kapı | Araba | Teslim alma | Müşteri | Vitrin |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Coffee District | 1–12 | 3 | ✓ | 15 | 3 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| MegaBoyBurger | 13–24 | 3 | ✓ | 15 | 4 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| Asabi Sushi | 25–36 | 3 | ✓ | 15 | 2 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| Dönerse Senindir | 37–48 | 3 | ✓ | 15 | 5 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| Çok Şeker Patisserie | 49–60 | 3 | ✓ | 15 | 2 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| Ekşimaya | 61–72 | 3 | ✓ | 15 | 3 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| Fazla Yeşil | 73–84 | 3 | ✓ | 15 | 1 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| Dümen Restoran | 85–96 | 3 | ✓ | 15 | 3 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| Kumpir Komutanlığı | 97–108 | 3 | ✓ | 15 | 4 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |
| Taco Tornado | 109–120 | 3 | ✓ | 15 | 4 | 4 | 3 | ✓ | ✓ | ✓ | ✓ | 6 | ✓ |

<!-- coverage:end -->

### Arayüz kapsama tablosu

`tests/ui.mjs` 58 ekranı 6 boyutta açar: 360×640, 360×780, 360×840, 390×844, 412×915, 430×932. Her birinde ekrandan taşma, düğmeye sığmayan yazı, küçük dokunma alanı, emoji ve eksik görsel aranır.

| Ekran | 6 boyutta denetlendi | Sonuç |
|---|---|---|
| Ana menü | ✓ | Sorun yok |
| Garaj, kostümler, kupa vitrini | ✓ | Sorun yok |
| Ayarlar | ✓ | Sorun yok |
| Merkez: kariyer, günlük, haftalık, etkinlik, teslimat panosu, kilometre taşları, kurye kitabı, kupalar | ✓ | Sorun yok |
| Kurye kitabı: bölge, düşman, yükseltme, yetenek, evrim, paket, kostüm | ✓ | Sorun yok |
| Teslimat hazırlığı ve modlar: kampanya, sonsuz, zamana karşı, günlük, boss rush, kâbus | ✓ | Sorun yok |
| Bölüm girişi, yetenek seçimi, oyun içi HUD, duraklatma, sonuç (6 bölümde) | ✓ | Sorun yok |
| Revive penceresi, evrim kartı | 360×640 ve 390×844'te gözle | Sorun yok |

## 5. Kalite soruları

Gözle inceleme gerçek oyun ölçeğindeki ekran görüntüleriyle yapıldı (önce/sonra paketi, 90 sahne).

### Karakter

| Soru | Cevap | Dayanak |
|---|---|---|
| Bütün yönler doğru mu? | Evet | 24 kostüm-yön görünümü farklı; gözle incelendi |
| Motosiklet ve kurye uyumlu mu? | Evet | İkisi tek pozdan çizilir |
| Tekerlekler dönüyor mu? | Evet | 8 karelik sürüş döngüsü |
| Atış pozu mermiyle eş zamanlı mı? | Evet | Poz, oyunun atış anına bağlıdır; gözle incelendi |
| Altı kostümün bütün animasyonları var mı? | Evet | Viewer testi, 1.392 kare |
| Paket hasarı doğru mu? | Evet | 4 hasar görünümü, motosiklette ve HUD'da |
| Karakter çevreden ayrışıyor mu? | Evet | Koyu kontur ve zemin gölgesi; 10 restoranda gözle incelendi |

### Düşman

| Soru | Cevap | Dayanak |
|---|---|---|
| 100 düşman yenilendi mi? | Evet | 70 normal, 20 elit, 10 boss |
| Ayırt edilebiliyorlar mı? | Evet | 90 düşman ve 30 boss evresi birbirinden farklı |
| Yüzler okunuyor mu? | Evet | Oyun ölçeğinde gözle incelendi |
| Gereksiz aksesuar var mı? | Hayır | Aksesuarlar role bağlı tutuldu |
| Saldırı durumlarının animasyonu var mı? | Evet | Hazırlık pozunun beklemeden farklı olduğu test edildi |
| Hasar tepkisi ve ölüm çalışıyor mu? | Evet | 90 düşman kendi yapay zekâsı ve ölümüyle canlı çalıştırıldı |
| Portreler oyunla uyumlu mu? | Evet | Portre aynı çizim fonksiyonundan üretilir |
| Eski WebP atlasları kaldırıldı mı? | Evet | Kaynakta ve çıktıda raster görsel yok |

### Boss

| Soru | Cevap | Dayanak |
|---|---|---|
| 10 boss ve 30 evre var mı? | Evet | 30 farklı evre görünümü ve portresi |
| Evre geçişi eşiklerle eş zamanlı mı? | Evet | Görsel, oyunun evre değerini okur; 10 dövüş üç evreyle oynandı |
| Saldırılar doğru animasyonla eşleşiyor mu? | Evet | 141 saldırı-evre çiftinin kendi pozu var |
| Uyarı alanı hasar alanıyla uyumlu mu? | Evet | 111 çift, 168.708 nokta: boyanan alan dışında hasar yok |
| Can çubuğu doğru mu? | Evet | Evre eşikleri işaretli; gözle incelendi |
| Boss Rush doğru görselleri kullanıyor mu? | Evet | Aynı boss çizimi; mod testi geçti |

### Ortam

| Soru | Cevap | Dayanak |
|---|---|---|
| 10 restoran benzersiz mi? | Evet | 30 zemin ve 150 mobilya birbirinden farklı |
| Bütün bölümler yeni assetleri kullanıyor mu? | Evet | Tek çizim yolu var; eski yedek yol yok. 120 bölümün hepsi oynatıldı |
| Objeler çarpışma alanlarıyla uyumlu mu? | Evet | Mobilya, oyunun engel karosuna çizilir. Yalnızca gözle incelendi, sayısal ölçüm yapılmadı |
| Duvar ve zemin birleşiminde hata var mı? | Görülmedi | 10 restoranın 30 karesinde gözle incelendi |
| Tehlikeler okunuyor mu? | Evet | Gözle incelendi |
| Atmosfer oynanışı engelliyor mu? | Hayır | Uyarılar zeminin üstünde çizilir; düşük grafikte ışık efektleri kapanır |

### Arayüz

| Soru | Cevap | Dayanak |
|---|---|---|
| Metin taşıyor mu, panel ekran dışında mı? | Hayır | 6 boyut × 58 ekran |
| Düğmeler çakışıyor mu? | Görülmedi | Gözle incelendi; otomatik çakışma testi yok |
| Küçük ekranda okunuyor mu? | Evet | 360×640 gözle incelendi |
| Dokunma alanları doğru mu? | Evet | En küçük düğme sınırı 28×24 mantıksal piksel; joystick ve ateş simüle dokunuşla denendi |
| Görsel dil tutarlı mı, kilitli durum anlaşılır mı? | Evet | Ortak panel ve düğme üreticisi; gözle incelendi |
| Türkçe karakterler doğru mu? | Evet | Yazı tipi oyundaki bütün metinleri kapsıyor |

## 6. Performans

390×844 ekran, piksel oranı 3, GPU yok. İlk üç satır botla sürülen 13 saniyelik koşular, sonuncusu boss arenasında 9 saniyelik dövüştür.

| Sahne | Orijinal | Yeni |
|---|---|---|
| Bölüm 41 | 60 FPS, p99 17,7 ms | 60 FPS, p99 18,6 ms |
| Bölüm 120, yol | 60 FPS, p99 18,4 ms | 60 FPS, p99 20,5 ms |
| Bölüm 60, işlemci 4 kat yavaş | 58 FPS, p99 32,9 ms | 47 FPS, p99 48,1 ms |
| Bölüm 120, boss dövüşü | 60 FPS, p99 21,3 ms | 47 FPS, p99 33,8 ms |
| Boss dövüşünde JavaScript belleği | 26 MB | 60 MB |

- Yeni sürüm bu ağır sahnelerde orijinalden yavaş. Oyun alanı daha yüksek çözünürlükte çiziliyor (1080 piksel genişlik, orijinalde 780).
- Bölüm 60'ın düşük grafik profilinde kare süresinin yaklaşık %90'ı görüntü kopyalamaydı. Telefonda bu işi GPU yapar, ancak gerçek kazanç ölçülmedi.
- Harita ilerlerken görülen 50–120 ms'lik takılmalar giderildi; 32 saniyelik koşularda en uzun kare 31 ms oldu.
- Ortalama 38 FPS'in altına düşerse oyun, orijinaldeki gibi düşük grafiğe geçer.

Uygulanan yöntemler: kare ve harita parçası önbelleği, boyut sınırı ve eski kareleri atma, ekran dışını çizmeme, Web Worker'da ön hazırlık, 150 efekt sınırı (düşük grafikte 48), efekt katmanlarında yalnızca kullanılan bandı basma.

## 7. Regresyon testleri

| Senaryo | Sonuç | Test |
|---|---|---|
| Yeni oyun, eski kaydı yeni sürümde ve yeni kaydı eski sürümde açma | Geçti | `parity-meta` |
| Bozuk kayıt kurtarma, iki eski kayıt biçiminden geçiş | Geçti | `parity-meta` |
| 120 bölümün verisi ve haritası | Geçti | `parity-meta`, `parity` |
| 10 boss ve 30 evre | Geçti | `parity-boss` |
| Kampanya, sonsuz, zamana karşı, günlük, boss rush, kâbus | Geçti; ödül bir kez veriliyor | `modes` |
| Yetenek seçimi | Geçti | `parity`, `modes`, `ui` |
| Evrim | Kural kodu orijinalle aynı; kartı gözle incelendi | `core-diff` |
| Ekipman geliştirme, kostüm satın alma ve seçme | Geçti | `parity-meta` |
| Başarılı ve başarısız teslimat | Geçti | `ui`, `flows` |
| Revive: reklam tamamlandı, iptal edildi, hata verdi | Geçti; yalnızca tamamlanan reklam canlandırıyor | `flows` (sahte reklam) |
| Reklam ödülleri ve mağaza: iptal, hata, bekleyen, başarılı | Geçti; orijinalle aynı bakiye | `parity-meta` (sahte mağaza) |
| Duraklatma, devam, arka plana alma | Geçti | `flows` |
| Düşük grafik, azaltılmış hareket | Geçti | `flows` |
| Sağ ve sol el kontrolleri | Geçti | `flows` |
| Çevrimdışı çalışma | Geçti; ağ isteği yok | `flows` |

Ekonomi testi 296 çağrı içerir ve ödüller ikişer kez istenir. İki sürüm aynı yanıtları, bakiyeleri ve son kaydı verdi.

## 8. Bilinen sınırlamalar

- GPU'suz ağır sahnelerde yeni sürüm orijinalden yavaştır (bölüm 6).
- Süpürme tipi boss saldırısı hasarı 0,4 saniyede bir verir. Işının geçtiği son dilim boyalı görünüp hasar vermeyebilir. Bu orijinal mekaniktir, değiştirilmedi.
- Uyarı alanı ölçümü takip eden ve disk atan saldırıları kapsamaz; onlar hareketli nesnedir.
- Boss dövüşünde görünüm, boss HUD'un altında kalmasın diye hafifçe kayar. Oyun kamerası ve hesaplar etkilenmez.
- Oynanış karşılaştırması bölüm başına iki adet 30 saniyelik bot koşusudur. Bölümlerin çoğu bu sürede bitmez; bölümün sonuna kadar karşılaştırma yalnızca boss bölümlerinde yapıldı.

## 9. Test edilemeyen durumlar

| Durum | Neden |
|---|---|
| Gerçek Android ve iOS cihaz, WebView, Safari | Bu ortamda cihaz yok; yalnızca Chromium kullanıldı |
| Telefon GPU'sunda FPS, ısınma, pil | Cihaz gerekir |
| Gerçek reklam SDK'sı | Sahte reklam yanıtlarıyla denendi |
| Gerçek uygulama içi satın alma ve geri yükleme | Sahte mağaza yanıtlarıyla denendi |
| Titreşim ve gerçek çoklu dokunma | Cihaz gerekir |

Yayından önce en az bir orta seviye Android telefonda ve bir iPhone'da boss dövüşü, reklam ve satın alma denenmelidir.

## 10. Kabul listesi

- [x] Ana menü tamamen yenilendi.
- [x] Bütün menüler ve alt ekranlar yenilendi.
- [x] Mobil HUD ve kontroller yenilendi.
- [x] Ana karakter tamamen yeniden tasarlandı.
- [x] Altı kostüm yenilendi.
- [x] Bütün kurye animasyonları yenilendi.
- [x] 70 normal düşman yenilendi.
- [x] 20 elit düşman yenilendi.
- [x] 10 boss yenilendi.
- [x] 30 boss phase görseli tamamlandı.
- [x] Boss saldırı animasyonlarının tamamı yenilendi.
- [x] Düşman hit reaction ve ölüm animasyonları tamamlandı.
- [x] On restoran benzersiz bir görsel kimlik kazandı.
- [x] 120 bölümün tamamı yeni grafikleri kullanıyor.
- [x] Bütün ortam objeleri yenilendi.
- [x] Bütün boss arenaları yenilendi.
- [x] 60 yetenek ikonu yenilendi.
- [x] 20 evolution ikonu yenilendi.
- [x] 12 paket türü yenilendi.
- [x] 8 ekipman ikonu yenilendi.
- [x] Başarım ve kupa görselleri yenilendi.
- [x] Oyun modlarının arayüzleri yenilendi.
- [x] Mevcut reklam ve mağaza sistemleri korundu (kod aynı; gerçek SDK ile denenmedi).
- [x] Save ve migration sistemleri korundu.
- [ ] Mobil performans optimizasyonu tamamlandı: yöntemler uygulandı, gerçek telefonda doğrulanmadı.
- [x] Harici ve eski raster asset bağımlılıkları kaldırıldı.
- [x] Bütün yeni görsellerin üretim kodları kaynak pakette mevcut.
- [x] İnteraktif Asset Viewer tamamlandı.
- [x] Standalone HTML açılıyor ve oynanabiliyor (Chromium).
- [x] Visual QA ve regression testleri gerçekleştirildi (cihaz testleri hariç).
