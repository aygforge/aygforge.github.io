# DeliveRogue – Prosedürel Asset Manifestosu

Bu dosya `node tools/docs.mjs` ile doğrudan kaynak modüllerden üretilir. Oyundaki ve asset viewer'daki her görsel aşağıdaki JavaScript/CSS kodlarından çalışma anında çizilir. Projede görsel dosya, Base64 raster, harici font, CDN adresi veya ikon paketi yoktur; `tests/static.mjs` bunu her derlemede denetler.

Kare sayıları durum başınadır. Her asset satırında harici bağımlılık ayrıca belirtilmiştir.

## Ortak çekirdek

| Modül | Görev |
|---|---|
| src/art/engine.js | `Pix` çizim çekirdeği (elips, kutu, çokgen, uzuv, eğri, piksel matrisi), malzeme tabanlı ışıklandırma, palet rampaları, tek piksellik kontur, `SpriteCache`, `spriteURL` |
| src/art/anim.js | Düşman pozları, zamanlama eğrileri, ölüm stilleri, yüz parçaları |
| src/render/forge.js | Aynı paketi Web Worker'da çalıştırıp kareleri önceden üretir; ana iş parçacığı ile aynı kod |
| src/ui/skin.js | Panel, buton, bant ve çerçeveleri CSS değişkenlerine bağlar |
| src/render/* | Dünya, aktör, efekt ve HUD çizimi |

## 1. Kurye ve kostümler

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| SKIN_DEFAULT | src/art/courier.js:12 · courierFrame() | Koşu, ana menü, garaj, mağaza, sonuç ekranı | 4 yön × 14 durum (87 kare/yön) × 4 atış pozu × 5 paket görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SKIN_COFFEE | src/art/courier.js:13 · courierFrame() | Koşu, ana menü, garaj, mağaza, sonuç ekranı | 4 yön × 14 durum (87 kare/yön) × 4 atış pozu × 5 paket görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SKIN_FARMER | src/art/courier.js:14 · courierFrame() | Koşu, ana menü, garaj, mağaza, sonuç ekranı | 4 yön × 14 durum (87 kare/yön) × 4 atış pozu × 5 paket görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SKIN_HAZARDOUS | src/art/courier.js:15 · courierFrame() | Koşu, ana menü, garaj, mağaza, sonuç ekranı | 4 yön × 14 durum (87 kare/yön) × 4 atış pozu × 5 paket görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SKIN_MONSTERTR | src/art/courier.js:16 · courierFrame() | Koşu, ana menü, garaj, mağaza, sonuç ekranı | 4 yön × 14 durum (87 kare/yön) × 4 atış pozu × 5 paket görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SKIN_NEON | src/art/courier.js:17 · courierFrame() | Koşu, ana menü, garaj, mağaza, sonuç ekranı | 4 yön × 14 durum (87 kare/yön) × 4 atış pozu × 5 paket görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |

Durumlar: idle 6, start 4, ride 8, fast 8, brake 4, turnL 6, turnR 6, skid 6, hurt 3, pickup 6, heal 6, success 8, critical 8, defeat 8.

## 2. Normal düşmanlar (70)

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| BB · Bean Bandit | src/art/enemies/cof.js:4 · enemyFrame("BB") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| LI · Latte Imp | src/art/enemies/cof.js:94 · enemyFrame("LI") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SS · Sugar Sprite | src/art/enemies/cof.js:117 · enemyFrame("SS") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BG · Barista Goblin | src/art/enemies/cof.js:134 · enemyFrame("BG") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DC · Drip Cultist | src/art/enemies/cof.js:156 · enemyFrame("DC") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| MM · Mug Mimic | src/art/enemies/cof.js:176 · enemyFrame("MM") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CD · Cream Drifter | src/art/enemies/cof.js:32 · enemyFrame("CD") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FRY · Fry Thief | src/art/enemies/brg.js:4 · enemyFrame("FRY") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CHR · Cheese Raider | src/art/enemies/brg.js:21 · enemyFrame("CHR") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SOD · Soda Sprayer | src/art/enemies/brg.js:34 · enemyFrame("SOD") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PCK · Pickle Roller | src/art/enemies/brg.js:52 · enemyFrame("PCK") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TRY · Tray Troll | src/art/enemies/brg.js:67 · enemyFrame("TRY") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| MAY · Mayo Blop | src/art/enemies/brg.js:82 · enemyFrame("MAY") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| NUG · Nugget Ninja | src/art/enemies/brg.js:94 · enemyFrame("NUG") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GIN · Ginger Ninja | src/art/enemies/sus.js:4 · enemyFrame("GIN") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TMP · Tempura Roach | src/art/enemies/sus.js:17 · enemyFrame("TMP") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CHP · Chopstick Bandit | src/art/enemies/sus.js:26 · enemyFrame("CHP") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| WAS · Wasabi Wisp | src/art/enemies/sus.js:41 · enemyFrame("WAS") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SOY · Soy Sauce Slime | src/art/enemies/sus.js:51 · enemyFrame("SOY") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| MIS · Miso Monk | src/art/enemies/sus.js:62 · enemyFrame("MIS") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SRG · Sushi Roll Golem | src/art/enemies/sus.js:72 · enemyFrame("SRG") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUM · Sumac Sneak | src/art/enemies/don.js:4 · enemyFrame("SUM") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIT · Pita Pirate | src/art/enemies/don.js:17 · enemyFrame("PIT") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| AYR · Ayran Slosher | src/art/enemies/don.js:27 · enemyFrame("AYR") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| LAV · Lava Lahmacun Imp | src/art/enemies/don.js:37 · enemyFrame("LAV") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| ONY · Onion Djinn | src/art/enemies/don.js:47 · enemyFrame("ONY") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| YOG · Yogurt Splash | src/art/enemies/don.js:58 · enemyFrame("YOG") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GRL · Garlic Vampire | src/art/enemies/don.js:68 · enemyFrame("GRL") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| JLY · Jelly Jester | src/art/enemies/des.js:6 · enemyFrame("JLY") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CGR · Candy Gremlin | src/art/enemies/des.js:16 · enemyFrame("CGR") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| MAC · Macaron Bomber | src/art/enemies/des.js:24 · enemyFrame("MAC") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DNT · Donut Roller | src/art/enemies/des.js:35 · enemyFrame("DNT") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CHD · Chocolate Dripper | src/art/enemies/des.js:44 · enemyFrame("CHD") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CUP · Cupcake Crab | src/art/enemies/des.js:54 · enemyFrame("CUP") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SGC · Sugarcube Golem | src/art/enemies/des.js:65 · enemyFrame("SGC") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PEP · Pepperoni Piranha | src/art/enemies/piz.js:4 · enemyFrame("PEP") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BAS · Basilisk Leaf | src/art/enemies/piz.js:13 · enemyFrame("BAS") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SLC · Slice Shruken | src/art/enemies/piz.js:20 · enemyFrame("SLC") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DGH · Dough Dodger | src/art/enemies/piz.js:30 · enemyFrame("DGH") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| OLV · Olive Gremlin | src/art/enemies/piz.js:39 · enemyFrame("OLV") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CHS · Cheese Stretch | src/art/enemies/piz.js:47 · enemyFrame("CHS") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| ANC · Anchovy Assassin | src/art/enemies/piz.js:56 · enemyFrame("ANC") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| AVO · Avocado Bandit | src/art/enemies/veg.js:4 · enemyFrame("AVO") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SSP · Seed Swarm Pixie | src/art/enemies/veg.js:14 · enemyFrame("SSP") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CEL · Celery Stabber | src/art/enemies/veg.js:23 · enemyFrame("CEL") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SMO · Smoothie Slime | src/art/enemies/veg.js:32 · enemyFrame("SMO") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KAL · Kale Crusader | src/art/enemies/veg.js:41 · enemyFrame("KAL") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BET · Beet Berserker | src/art/enemies/veg.js:53 · enemyFrame("BET") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TOF · Tofu Totem | src/art/enemies/veg.js:63 · enemyFrame("TOF") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| ELS · Eel Sprinter | src/art/enemies/fsh.js:4 · enemyFrame("ELS") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SHV · Shrimp Shiv | src/art/enemies/fsh.js:12 · enemyFrame("SHV") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KLP · Kelp Creeper | src/art/enemies/fsh.js:21 · enemyFrame("KLP") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SQD · Squid Trickster | src/art/enemies/fsh.js:30 · enemyFrame("SQD") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CRB · Crab Crusher | src/art/enemies/fsh.js:39 · enemyFrame("CRB") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PUF · Puffer Punk | src/art/enemies/fsh.js:49 · enemyFrame("PUF") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SNL · ShellShield Snail | src/art/enemies/fsh.js:57 · enemyFrame("SNL") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CRN · Corn Cadet | src/art/enemies/kum.js:4 · enemyFrame("CRN") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| POT · Potato Pirate | src/art/enemies/kum.js:13 · enemyFrame("POT") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SNP · Sauce Sniper | src/art/enemies/kum.js:21 · enemyFrame("SNP") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BTR · Butter Bomber | src/art/enemies/kum.js:30 · enemyFrame("BTR") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PSG · Pickle Sergeant | src/art/enemies/kum.js:39 · enemyFrame("PSG") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| OPR · Olive Operative | src/art/enemies/kum.js:48 · enemyFrame("OPR") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CHC · Cheddar Corporal | src/art/enemies/kum.js:56 · enemyFrame("CHC") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TRT · Tortilla Thief | src/art/enemies/tac.js:4 · enemyFrame("TRT") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CAC · Cactus Critter | src/art/enemies/tac.js:12 · enemyFrame("CAC") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SKT · Salsa Skater | src/art/enemies/tac.js:19 · enemyFrame("SKT") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GUA · Guac Goo | src/art/enemies/tac.js:27 · enemyFrame("GUA") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BEN · Bean Brawler | src/art/enemies/tac.js:35 · enemyFrame("BEN") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| JAL · Jalapeno Jabber | src/art/enemies/tac.js:43 · enemyFrame("JAL") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| QSO · Queso Drifter | src/art/enemies/tac.js:51 · enemyFrame("QSO") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |

Durumlar: idle 6, walk 8, alert 4, windup 5, attack 6, recover 4, hit 3, stun 6, death 8, special 6, return 8.

## 3. Elit düşmanlar (20)

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| GK · Grinder Knight | src/art/enemies/cof.js:60 · enemyFrame("GK") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SJ · Steam Jugger | src/art/enemies/cof.js:196 · enemyFrame("SJ") | Coffee District; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SES · Sesame Bruiser | src/art/enemies/brg.js:109 · enemyFrame("SES") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DFJ · Deep Fry Juggernaut | src/art/enemies/brg.js:125 · enemyFrame("DFJ") | MegaBoyBurger; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KAT · Katana Chef | src/art/enemies/sus.js:84 · enemyFrame("KAT") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| EEL · Eel Assassin | src/art/enemies/sus.js:99 · enemyFrame("EEL") | Asabi Sushi; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| UST · Usta Ocakbasi | src/art/enemies/don.js:80 · enemyFrame("UST") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SPC · Spice Enforcer | src/art/enemies/don.js:92 · enemyFrame("SPC") | Dönerse Senindir; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PDU · Pastry Duelist | src/art/enemies/des.js:74 · enemyFrame("PDU") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CCR · Caramel Crusher | src/art/enemies/des.js:86 · enemyFrame("CCR") | Çok Şeker Patisserie; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PZK · Pizzacutter Knight | src/art/enemies/piz.js:64 · enemyFrame("PZK") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| OVB · Oven Brute | src/art/enemies/piz.js:74 · enemyFrame("OVB") | Ekşimaya; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SLK · Salad Knight | src/art/enemies/veg.js:74 · enemyFrame("SLK") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KOM · Kombucha Warlock | src/art/enemies/veg.js:84 · enemyFrame("KOM") | Fazla Yeşil; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| HRP · Harpoon Captain | src/art/enemies/fsh.js:66 · enemyFrame("HRP") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SHK · Shark Apron Enforcer | src/art/enemies/fsh.js:76 · enemyFrame("SHK") | Dümen Restoran; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| MSH · Mash Major | src/art/enemies/kum.js:65 · enemyFrame("MSH") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TOP · Topping Tactician | src/art/enemies/kum.js:76 · enemyFrame("TOP") | Kumpir Komutanlığı; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| LUC · Chili Luchador | src/art/enemies/tac.js:59 · enemyFrame("LUC") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FAJ · Fajita Phantom | src/art/enemies/tac.js:69 · enemyFrame("FAJ") | Taco Tornado; koşu, kurye kitabı, bölüm kartı | 11 durum, 64 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |

## 4. Bosslar (10) ve evreler (30)

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| LD · Latte Art Dragon · Evre 1 | src/art/bosses/cof.js · bossFrame("LD", 0) | Coffee District boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| LD · Latte Art Dragon · Evre 2 | src/art/bosses/cof.js · bossFrame("LD", 1) | Coffee District boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| LD · Latte Art Dragon · Evre 3 | src/art/bosses/cof.js · bossFrame("LD", 2) | Coffee District boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BMT · MegaBoyBurger Titan · Evre 1 | src/art/bosses/brg.js · bossFrame("BMT", 0) | MegaBoyBurger boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BMT · MegaBoyBurger Titan · Evre 2 | src/art/bosses/brg.js · bossFrame("BMT", 1) | MegaBoyBurger boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BMT · MegaBoyBurger Titan · Evre 3 | src/art/bosses/brg.js · bossFrame("BMT", 2) | MegaBoyBurger boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| AOR · Asabi Oni Roll · Evre 1 | src/art/bosses/sus.js · bossFrame("AOR", 0) | Asabi Sushi boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| AOR · Asabi Oni Roll · Evre 2 | src/art/bosses/sus.js · bossFrame("AOR", 1) | Asabi Sushi boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| AOR · Asabi Oni Roll · Evre 3 | src/art/bosses/sus.js · bossFrame("AOR", 2) | Asabi Sushi boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DTT · Doner Tornado Titan · Evre 1 | src/art/bosses/don.js · bossFrame("DTT", 0) | Dönerse Senindir boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DTT · Doner Tornado Titan · Evre 2 | src/art/bosses/don.js · bossFrame("DTT", 1) | Dönerse Senindir boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DTT · Doner Tornado Titan · Evre 3 | src/art/bosses/don.js · bossFrame("DTT", 2) | Dönerse Senindir boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GQN · Gateau Queen · Evre 1 | src/art/bosses/des.js · bossFrame("GQN", 0) | Çok Şeker Patisserie boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GQN · Gateau Queen · Evre 2 | src/art/bosses/des.js · bossFrame("GQN", 1) | Çok Şeker Patisserie boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GQN · Gateau Queen · Evre 3 | src/art/bosses/des.js · bossFrame("GQN", 2) | Çok Şeker Patisserie boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SDV · Stardough Volcano · Evre 1 | src/art/bosses/piz.js · bossFrame("SDV", 0) | Ekşimaya boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SDV · Stardough Volcano · Evre 2 | src/art/bosses/piz.js · bossFrame("SDV", 1) | Ekşimaya boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SDV · Stardough Volcano · Evre 3 | src/art/bosses/piz.js · bossFrame("SDV", 2) | Ekşimaya boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GHH · Greenhouse Hydra · Evre 1 | src/art/bosses/veg.js · bossFrame("GHH", 0) | Fazla Yeşil boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GHH · Greenhouse Hydra · Evre 2 | src/art/bosses/veg.js · bossFrame("GHH", 1) | Fazla Yeşil boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| GHH · Greenhouse Hydra · Evre 3 | src/art/bosses/veg.js · bossFrame("GHH", 2) | Fazla Yeşil boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| LFF · Leviathan Fish Fryer · Evre 1 | src/art/bosses/fsh.js · bossFrame("LFF", 0) | Dümen Restoran boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| LFF · Leviathan Fish Fryer · Evre 2 | src/art/bosses/fsh.js · bossFrame("LFF", 1) | Dümen Restoran boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| LFF · Leviathan Fish Fryer · Evre 3 | src/art/bosses/fsh.js · bossFrame("LFF", 2) | Dümen Restoran boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KGI · Kumpir General Iron Spud · Evre 1 | src/art/bosses/kum.js · bossFrame("KGI", 0) | Kumpir Komutanlığı boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KGI · Kumpir General Iron Spud · Evre 2 | src/art/bosses/kum.js · bossFrame("KGI", 1) | Kumpir Komutanlığı boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KGI · Kumpir General Iron Spud · Evre 3 | src/art/bosses/kum.js · bossFrame("KGI", 2) | Kumpir Komutanlığı boss bölümü, Boss Rush, portreler | 9 durum + 4 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TOV · Tornado Overlord · Evre 1 | src/art/bosses/tac.js · bossFrame("TOV", 0) | Taco Tornado boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TOV · Tornado Overlord · Evre 2 | src/art/bosses/tac.js · bossFrame("TOV", 1) | Taco Tornado boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TOV · Tornado Overlord · Evre 3 | src/art/bosses/tac.js · bossFrame("TOV", 2) | Taco Tornado boss bölümü, Boss Rush, portreler | 9 durum + 5 saldırı (uyarı 6, aktif 6, toparlanma 4) | SpriteCache `cache` (LRU, offscreen canvas) | Yok |

Durumlar: idle 8, walk 8, turn 3, intro 12, warn 6, act 6, rec 4, hit 3, shift 12, stagger 4, defeat 16, victory 8.

## 5. Restoran ortamları

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| COF_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Coffee District | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| COF_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Coffee District | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| COF_RUG, COF_OUTSIDE, COF_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Coffee District | Statik | Harita parçası tuvali | Yok |
| COF_ARENA | src/art/env/chunk.js · ARENAS | Coffee District boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| COF_item_1 | src/art/env/props_a.js · KITS.COF.item[0] | Coffee District · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_item_2 | src/art/env/props_a.js · KITS.COF.item[1] | Coffee District · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_item_3 | src/art/env/props_a.js · KITS.COF.item[2] | Coffee District · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_m1_1 | src/art/env/props_a.js · KITS.COF.m1[0] | Coffee District · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_m1_2 | src/art/env/props_a.js · KITS.COF.m1[1] | Coffee District · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_m1_3 | src/art/env/props_a.js · KITS.COF.m1[2] | Coffee District · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_m1_4 | src/art/env/props_a.js · KITS.COF.m1[3] | Coffee District · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_m2_1 | src/art/env/props_a.js · KITS.COF.m2[0] | Coffee District · Büyük makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_table_1 | src/art/env/props_a.js · KITS.COF.table[0] | Coffee District · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_table_2 | src/art/env/props_a.js · KITS.COF.table[1] | Coffee District · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_box_1 | src/art/env/props_a.js · KITS.COF.box[0] | Coffee District · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_box_2 | src/art/env/props_a.js · KITS.COF.box[1] | Coffee District · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_box_3 | src/art/env/props_a.js · KITS.COF.box[2] | Coffee District · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_plant_1 | src/art/env/props_a.js · KITS.COF.plant[0] | Coffee District · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_plant_2 | src/art/env/props_a.js · KITS.COF.plant[1] | Coffee District · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_DECO_1 | src/art/env/decor.js · DECO.COF[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_DECO_2 | src/art/env/decor.js · DECO.COF[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_DECO_3 | src/art/env/decor.js · DECO.COF[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_DECO_4 | src/art/env/decor.js · DECO.COF[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_YARD_1 | src/art/env/decor.js · YARD.COF[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_YARD_2 | src/art/env/decor.js · YARD.COF[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_YARD_3 | src/art/env/decor.js · YARD.COF[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| COF_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| BRG_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | MegaBoyBurger | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| BRG_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | MegaBoyBurger | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| BRG_RUG, BRG_OUTSIDE, BRG_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | MegaBoyBurger | Statik | Harita parçası tuvali | Yok |
| BRG_ARENA | src/art/env/chunk.js · ARENAS | MegaBoyBurger boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| BRG_item_1 | src/art/env/props_a.js · KITS.BRG.item[0] | MegaBoyBurger · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_item_2 | src/art/env/props_a.js · KITS.BRG.item[1] | MegaBoyBurger · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_item_3 | src/art/env/props_a.js · KITS.BRG.item[2] | MegaBoyBurger · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_m1_1 | src/art/env/props_a.js · KITS.BRG.m1[0] | MegaBoyBurger · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_m1_2 | src/art/env/props_a.js · KITS.BRG.m1[1] | MegaBoyBurger · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_m1_3 | src/art/env/props_a.js · KITS.BRG.m1[2] | MegaBoyBurger · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_m1_4 | src/art/env/props_a.js · KITS.BRG.m1[3] | MegaBoyBurger · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_m2_1 | src/art/env/props_a.js · KITS.BRG.m2[0] | MegaBoyBurger · Büyük makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_table_1 | src/art/env/props_a.js · KITS.BRG.table[0] | MegaBoyBurger · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_table_2 | src/art/env/props_a.js · KITS.BRG.table[1] | MegaBoyBurger · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_box_1 | src/art/env/props_a.js · KITS.BRG.box[0] | MegaBoyBurger · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_box_2 | src/art/env/props_a.js · KITS.BRG.box[1] | MegaBoyBurger · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_box_3 | src/art/env/props_a.js · KITS.BRG.box[2] | MegaBoyBurger · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_plant_1 | src/art/env/props_a.js · KITS.BRG.plant[0] | MegaBoyBurger · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_plant_2 | src/art/env/props_a.js · KITS.BRG.plant[1] | MegaBoyBurger · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_DECO_1 | src/art/env/decor.js · DECO.BRG[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_DECO_2 | src/art/env/decor.js · DECO.BRG[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_DECO_3 | src/art/env/decor.js · DECO.BRG[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_DECO_4 | src/art/env/decor.js · DECO.BRG[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_YARD_1 | src/art/env/decor.js · YARD.BRG[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_YARD_2 | src/art/env/decor.js · YARD.BRG[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_YARD_3 | src/art/env/decor.js · YARD.BRG[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| BRG_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| SUS_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Asabi Sushi | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| SUS_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Asabi Sushi | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| SUS_RUG, SUS_OUTSIDE, SUS_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Asabi Sushi | Statik | Harita parçası tuvali | Yok |
| SUS_ARENA | src/art/env/chunk.js · ARENAS | Asabi Sushi boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| SUS_item_1 | src/art/env/props_a.js · KITS.SUS.item[0] | Asabi Sushi · Tezgâh üstü | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_item_2 | src/art/env/props_a.js · KITS.SUS.item[1] | Asabi Sushi · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_item_3 | src/art/env/props_a.js · KITS.SUS.item[2] | Asabi Sushi · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_m1_1 | src/art/env/props_a.js · KITS.SUS.m1[0] | Asabi Sushi · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_m1_2 | src/art/env/props_a.js · KITS.SUS.m1[1] | Asabi Sushi · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_m1_3 | src/art/env/props_a.js · KITS.SUS.m1[2] | Asabi Sushi · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_m1_4 | src/art/env/props_a.js · KITS.SUS.m1[3] | Asabi Sushi · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_m2_1 | src/art/env/props_a.js · KITS.SUS.m2[0] | Asabi Sushi · Büyük makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_table_1 | src/art/env/props_a.js · KITS.SUS.table[0] | Asabi Sushi · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_table_2 | src/art/env/props_a.js · KITS.SUS.table[1] | Asabi Sushi · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_box_1 | src/art/env/props_a.js · KITS.SUS.box[0] | Asabi Sushi · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_box_2 | src/art/env/props_a.js · KITS.SUS.box[1] | Asabi Sushi · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_box_3 | src/art/env/props_a.js · KITS.SUS.box[2] | Asabi Sushi · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_plant_1 | src/art/env/props_a.js · KITS.SUS.plant[0] | Asabi Sushi · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_plant_2 | src/art/env/props_a.js · KITS.SUS.plant[1] | Asabi Sushi · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_DECO_1 | src/art/env/decor.js · DECO.SUS[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_DECO_2 | src/art/env/decor.js · DECO.SUS[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_DECO_3 | src/art/env/decor.js · DECO.SUS[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_DECO_4 | src/art/env/decor.js · DECO.SUS[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_YARD_1 | src/art/env/decor.js · YARD.SUS[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_YARD_2 | src/art/env/decor.js · YARD.SUS[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_YARD_3 | src/art/env/decor.js · YARD.SUS[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| SUS_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| DON_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Dönerse Senindir | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| DON_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Dönerse Senindir | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| DON_RUG, DON_OUTSIDE, DON_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Dönerse Senindir | Statik | Harita parçası tuvali | Yok |
| DON_ARENA | src/art/env/chunk.js · ARENAS | Dönerse Senindir boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| DON_item_1 | src/art/env/props_a.js · KITS.DON.item[0] | Dönerse Senindir · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_item_2 | src/art/env/props_a.js · KITS.DON.item[1] | Dönerse Senindir · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_item_3 | src/art/env/props_a.js · KITS.DON.item[2] | Dönerse Senindir · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_m1_1 | src/art/env/props_a.js · KITS.DON.m1[0] | Dönerse Senindir · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_m1_2 | src/art/env/props_a.js · KITS.DON.m1[1] | Dönerse Senindir · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_m1_3 | src/art/env/props_a.js · KITS.DON.m1[2] | Dönerse Senindir · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_m1_4 | src/art/env/props_a.js · KITS.DON.m1[3] | Dönerse Senindir · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_m2_1 | src/art/env/props_a.js · KITS.DON.m2[0] | Dönerse Senindir · Büyük makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_table_1 | src/art/env/props_a.js · KITS.DON.table[0] | Dönerse Senindir · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_table_2 | src/art/env/props_a.js · KITS.DON.table[1] | Dönerse Senindir · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_box_1 | src/art/env/props_a.js · KITS.DON.box[0] | Dönerse Senindir · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_box_2 | src/art/env/props_a.js · KITS.DON.box[1] | Dönerse Senindir · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_box_3 | src/art/env/props_a.js · KITS.DON.box[2] | Dönerse Senindir · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_plant_1 | src/art/env/props_a.js · KITS.DON.plant[0] | Dönerse Senindir · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_plant_2 | src/art/env/props_a.js · KITS.DON.plant[1] | Dönerse Senindir · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_DECO_1 | src/art/env/decor.js · DECO.DON[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_DECO_2 | src/art/env/decor.js · DECO.DON[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_DECO_3 | src/art/env/decor.js · DECO.DON[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_DECO_4 | src/art/env/decor.js · DECO.DON[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_YARD_1 | src/art/env/decor.js · YARD.DON[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_YARD_2 | src/art/env/decor.js · YARD.DON[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_YARD_3 | src/art/env/decor.js · YARD.DON[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DON_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| DES_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Çok Şeker Patisserie | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| DES_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Çok Şeker Patisserie | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| DES_RUG, DES_OUTSIDE, DES_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Çok Şeker Patisserie | Statik | Harita parçası tuvali | Yok |
| DES_ARENA | src/art/env/chunk.js · ARENAS | Çok Şeker Patisserie boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| DES_item_1 | src/art/env/props_a.js · KITS.DES.item[0] | Çok Şeker Patisserie · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_item_2 | src/art/env/props_a.js · KITS.DES.item[1] | Çok Şeker Patisserie · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_item_3 | src/art/env/props_a.js · KITS.DES.item[2] | Çok Şeker Patisserie · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_m1_1 | src/art/env/props_a.js · KITS.DES.m1[0] | Çok Şeker Patisserie · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_m1_2 | src/art/env/props_a.js · KITS.DES.m1[1] | Çok Şeker Patisserie · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_m1_3 | src/art/env/props_a.js · KITS.DES.m1[2] | Çok Şeker Patisserie · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_m1_4 | src/art/env/props_a.js · KITS.DES.m1[3] | Çok Şeker Patisserie · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_m2_1 | src/art/env/props_a.js · KITS.DES.m2[0] | Çok Şeker Patisserie · Büyük makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_table_1 | src/art/env/props_a.js · KITS.DES.table[0] | Çok Şeker Patisserie · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_table_2 | src/art/env/props_a.js · KITS.DES.table[1] | Çok Şeker Patisserie · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_box_1 | src/art/env/props_a.js · KITS.DES.box[0] | Çok Şeker Patisserie · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_box_2 | src/art/env/props_a.js · KITS.DES.box[1] | Çok Şeker Patisserie · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_box_3 | src/art/env/props_a.js · KITS.DES.box[2] | Çok Şeker Patisserie · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_plant_1 | src/art/env/props_a.js · KITS.DES.plant[0] | Çok Şeker Patisserie · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_plant_2 | src/art/env/props_a.js · KITS.DES.plant[1] | Çok Şeker Patisserie · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_DECO_1 | src/art/env/decor.js · DECO.DES[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_DECO_2 | src/art/env/decor.js · DECO.DES[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_DECO_3 | src/art/env/decor.js · DECO.DES[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_DECO_4 | src/art/env/decor.js · DECO.DES[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_YARD_1 | src/art/env/decor.js · YARD.DES[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_YARD_2 | src/art/env/decor.js · YARD.DES[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_YARD_3 | src/art/env/decor.js · YARD.DES[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| DES_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| PIZ_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Ekşimaya | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| PIZ_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Ekşimaya | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| PIZ_RUG, PIZ_OUTSIDE, PIZ_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Ekşimaya | Statik | Harita parçası tuvali | Yok |
| PIZ_ARENA | src/art/env/chunk.js · ARENAS | Ekşimaya boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| PIZ_item_1 | src/art/env/props_b.js · KITS.PIZ.item[0] | Ekşimaya · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_item_2 | src/art/env/props_b.js · KITS.PIZ.item[1] | Ekşimaya · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_item_3 | src/art/env/props_b.js · KITS.PIZ.item[2] | Ekşimaya · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_m1_1 | src/art/env/props_b.js · KITS.PIZ.m1[0] | Ekşimaya · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_m1_2 | src/art/env/props_b.js · KITS.PIZ.m1[1] | Ekşimaya · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_m1_3 | src/art/env/props_b.js · KITS.PIZ.m1[2] | Ekşimaya · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_m1_4 | src/art/env/props_b.js · KITS.PIZ.m1[3] | Ekşimaya · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_m2_1 | src/art/env/props_b.js · KITS.PIZ.m2[0] | Ekşimaya · Büyük makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_table_1 | src/art/env/props_b.js · KITS.PIZ.table[0] | Ekşimaya · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_table_2 | src/art/env/props_b.js · KITS.PIZ.table[1] | Ekşimaya · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_box_1 | src/art/env/props_b.js · KITS.PIZ.box[0] | Ekşimaya · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_box_2 | src/art/env/props_b.js · KITS.PIZ.box[1] | Ekşimaya · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_box_3 | src/art/env/props_b.js · KITS.PIZ.box[2] | Ekşimaya · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_plant_1 | src/art/env/props_b.js · KITS.PIZ.plant[0] | Ekşimaya · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_plant_2 | src/art/env/props_b.js · KITS.PIZ.plant[1] | Ekşimaya · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_DECO_1 | src/art/env/decor.js · DECO.PIZ[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_DECO_2 | src/art/env/decor.js · DECO.PIZ[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_DECO_3 | src/art/env/decor.js · DECO.PIZ[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_DECO_4 | src/art/env/decor.js · DECO.PIZ[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_YARD_1 | src/art/env/decor.js · YARD.PIZ[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_YARD_2 | src/art/env/decor.js · YARD.PIZ[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_YARD_3 | src/art/env/decor.js · YARD.PIZ[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| PIZ_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| VEG_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Fazla Yeşil | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| VEG_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Fazla Yeşil | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| VEG_RUG, VEG_OUTSIDE, VEG_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Fazla Yeşil | Statik | Harita parçası tuvali | Yok |
| VEG_ARENA | src/art/env/chunk.js · ARENAS | Fazla Yeşil boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| VEG_item_1 | src/art/env/props_b.js · KITS.VEG.item[0] | Fazla Yeşil · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_item_2 | src/art/env/props_b.js · KITS.VEG.item[1] | Fazla Yeşil · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_item_3 | src/art/env/props_b.js · KITS.VEG.item[2] | Fazla Yeşil · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_m1_1 | src/art/env/props_b.js · KITS.VEG.m1[0] | Fazla Yeşil · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_m1_2 | src/art/env/props_b.js · KITS.VEG.m1[1] | Fazla Yeşil · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_m1_3 | src/art/env/props_b.js · KITS.VEG.m1[2] | Fazla Yeşil · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_m1_4 | src/art/env/props_b.js · KITS.VEG.m1[3] | Fazla Yeşil · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_m2_1 | src/art/env/props_b.js · KITS.VEG.m2[0] | Fazla Yeşil · Büyük makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_table_1 | src/art/env/props_b.js · KITS.VEG.table[0] | Fazla Yeşil · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_table_2 | src/art/env/props_b.js · KITS.VEG.table[1] | Fazla Yeşil · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_box_1 | src/art/env/props_b.js · KITS.VEG.box[0] | Fazla Yeşil · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_box_2 | src/art/env/props_b.js · KITS.VEG.box[1] | Fazla Yeşil · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_box_3 | src/art/env/props_b.js · KITS.VEG.box[2] | Fazla Yeşil · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_plant_1 | src/art/env/props_b.js · KITS.VEG.plant[0] | Fazla Yeşil · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_plant_2 | src/art/env/props_b.js · KITS.VEG.plant[1] | Fazla Yeşil · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_DECO_1 | src/art/env/decor.js · DECO.VEG[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_DECO_2 | src/art/env/decor.js · DECO.VEG[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_DECO_3 | src/art/env/decor.js · DECO.VEG[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_DECO_4 | src/art/env/decor.js · DECO.VEG[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_YARD_1 | src/art/env/decor.js · YARD.VEG[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_YARD_2 | src/art/env/decor.js · YARD.VEG[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_YARD_3 | src/art/env/decor.js · YARD.VEG[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VEG_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| FSH_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Dümen Restoran | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| FSH_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Dümen Restoran | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| FSH_RUG, FSH_OUTSIDE, FSH_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Dümen Restoran | Statik | Harita parçası tuvali | Yok |
| FSH_ARENA | src/art/env/chunk.js · ARENAS | Dümen Restoran boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| FSH_item_1 | src/art/env/props_b.js · KITS.FSH.item[0] | Dümen Restoran · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_item_2 | src/art/env/props_b.js · KITS.FSH.item[1] | Dümen Restoran · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_item_3 | src/art/env/props_b.js · KITS.FSH.item[2] | Dümen Restoran · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_m1_1 | src/art/env/props_b.js · KITS.FSH.m1[0] | Dümen Restoran · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_m1_2 | src/art/env/props_b.js · KITS.FSH.m1[1] | Dümen Restoran · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_m1_3 | src/art/env/props_b.js · KITS.FSH.m1[2] | Dümen Restoran · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_m1_4 | src/art/env/props_b.js · KITS.FSH.m1[3] | Dümen Restoran · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_m2_1 | src/art/env/props_b.js · KITS.FSH.m2[0] | Dümen Restoran · Büyük makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_table_1 | src/art/env/props_b.js · KITS.FSH.table[0] | Dümen Restoran · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_table_2 | src/art/env/props_b.js · KITS.FSH.table[1] | Dümen Restoran · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_box_1 | src/art/env/props_b.js · KITS.FSH.box[0] | Dümen Restoran · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_box_2 | src/art/env/props_b.js · KITS.FSH.box[1] | Dümen Restoran · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_box_3 | src/art/env/props_b.js · KITS.FSH.box[2] | Dümen Restoran · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_plant_1 | src/art/env/props_b.js · KITS.FSH.plant[0] | Dümen Restoran · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_plant_2 | src/art/env/props_b.js · KITS.FSH.plant[1] | Dümen Restoran · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_DECO_1 | src/art/env/decor.js · DECO.FSH[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_DECO_2 | src/art/env/decor.js · DECO.FSH[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_DECO_3 | src/art/env/decor.js · DECO.FSH[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_DECO_4 | src/art/env/decor.js · DECO.FSH[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_YARD_1 | src/art/env/decor.js · YARD.FSH[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_YARD_2 | src/art/env/decor.js · YARD.FSH[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_YARD_3 | src/art/env/decor.js · YARD.FSH[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| FSH_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| KUM_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Kumpir Komutanlığı | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| KUM_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Kumpir Komutanlığı | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| KUM_RUG, KUM_OUTSIDE, KUM_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Kumpir Komutanlığı | Statik | Harita parçası tuvali | Yok |
| KUM_ARENA | src/art/env/chunk.js · ARENAS | Kumpir Komutanlığı boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| KUM_item_1 | src/art/env/props_b.js · KITS.KUM.item[0] | Kumpir Komutanlığı · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_item_2 | src/art/env/props_b.js · KITS.KUM.item[1] | Kumpir Komutanlığı · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_item_3 | src/art/env/props_b.js · KITS.KUM.item[2] | Kumpir Komutanlığı · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_m1_1 | src/art/env/props_b.js · KITS.KUM.m1[0] | Kumpir Komutanlığı · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_m1_2 | src/art/env/props_b.js · KITS.KUM.m1[1] | Kumpir Komutanlığı · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_m1_3 | src/art/env/props_b.js · KITS.KUM.m1[2] | Kumpir Komutanlığı · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_m1_4 | src/art/env/props_b.js · KITS.KUM.m1[3] | Kumpir Komutanlığı · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_m2_1 | src/art/env/props_b.js · KITS.KUM.m2[0] | Kumpir Komutanlığı · Büyük makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_table_1 | src/art/env/props_b.js · KITS.KUM.table[0] | Kumpir Komutanlığı · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_table_2 | src/art/env/props_b.js · KITS.KUM.table[1] | Kumpir Komutanlığı · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_box_1 | src/art/env/props_b.js · KITS.KUM.box[0] | Kumpir Komutanlığı · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_box_2 | src/art/env/props_b.js · KITS.KUM.box[1] | Kumpir Komutanlığı · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_box_3 | src/art/env/props_b.js · KITS.KUM.box[2] | Kumpir Komutanlığı · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_plant_1 | src/art/env/props_b.js · KITS.KUM.plant[0] | Kumpir Komutanlığı · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_plant_2 | src/art/env/props_b.js · KITS.KUM.plant[1] | Kumpir Komutanlığı · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_DECO_1 | src/art/env/decor.js · DECO.KUM[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_DECO_2 | src/art/env/decor.js · DECO.KUM[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_DECO_3 | src/art/env/decor.js · DECO.KUM[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_DECO_4 | src/art/env/decor.js · DECO.KUM[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_YARD_1 | src/art/env/decor.js · YARD.KUM[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_YARD_2 | src/art/env/decor.js · YARD.KUM[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_YARD_3 | src/art/env/decor.js · YARD.KUM[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| KUM_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| TAC_FLOOR_0..2 | src/art/env/ground.js · FLOORS / floorBlock() | Taco Tornado | Statik, tohumlu doku | 288 px blok önbelleği | Yok |
| TAC_WALL | src/art/env/ground.js · CAPS, FACES; chunk.js · buildChunk() | Taco Tornado | Statik; komşu karolara göre köşe/kenar | Harita parçası (chunk) tuvali | Yok |
| TAC_RUG, TAC_OUTSIDE, TAC_SPILL | src/art/env/ground.js · RUGS, OUTSIDE; chunk.js · SPILLS | Taco Tornado | Statik | Harita parçası tuvali | Yok |
| TAC_ARENA | src/art/env/chunk.js · ARENAS | Taco Tornado boss arenası | Statik zemin amblemi, animasyonlu kapı | Harita parçası tuvali | Yok |
| TAC_item_1 | src/art/env/props_b.js · KITS.TAC.item[0] | Taco Tornado · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_item_2 | src/art/env/props_b.js · KITS.TAC.item[1] | Taco Tornado · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_item_3 | src/art/env/props_b.js · KITS.TAC.item[2] | Taco Tornado · Tezgâh üstü | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_m1_1 | src/art/env/props_b.js · KITS.TAC.m1[0] | Taco Tornado · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_m1_2 | src/art/env/props_b.js · KITS.TAC.m1[1] | Taco Tornado · Makine | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_m1_3 | src/art/env/props_b.js · KITS.TAC.m1[2] | Taco Tornado · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_m1_4 | src/art/env/props_b.js · KITS.TAC.m1[3] | Taco Tornado · Makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_m2_1 | src/art/env/props_b.js · KITS.TAC.m2[0] | Taco Tornado · Büyük makine | 4 kare döngü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_table_1 | src/art/env/props_b.js · KITS.TAC.table[0] | Taco Tornado · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_table_2 | src/art/env/props_b.js · KITS.TAC.table[1] | Taco Tornado · Masa | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_box_1 | src/art/env/props_b.js · KITS.TAC.box[0] | Taco Tornado · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_box_2 | src/art/env/props_b.js · KITS.TAC.box[1] | Taco Tornado · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_box_3 | src/art/env/props_b.js · KITS.TAC.box[2] | Taco Tornado · Koli | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_plant_1 | src/art/env/props_b.js · KITS.TAC.plant[0] | Taco Tornado · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_plant_2 | src/art/env/props_b.js · KITS.TAC.plant[1] | Taco Tornado · Bitki | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_DECO_1 | src/art/env/decor.js · DECO.TAC[0] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_DECO_2 | src/art/env/decor.js · DECO.TAC[1] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_DECO_3 | src/art/env/decor.js · DECO.TAC[2] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_DECO_4 | src/art/env/decor.js · DECO.TAC[3] | Duvar dekoru | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_YARD_1 | src/art/env/decor.js · YARD.TAC[0] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_YARD_2 | src/art/env/decor.js · YARD.TAC[1] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_YARD_3 | src/art/env/decor.js · YARD.TAC[2] | Dış alan | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_COUNTER | src/art/env/props.js · counter() | Tezgâh (1–15 karo) | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_PICKUP | src/art/env/stations.js · pickupStation() | Teslim alma | 4 kare + alındı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_CUSTOMER_1..6 | src/art/env/stations.js · customer() | Teslimat noktası | Bekleme ve mutlu, 4'er kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_CART | src/art/env/stations.js · cart() | Servis arabası tehlikesi | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_GATE | src/art/env/stations.js · gate() | Arena kapısı | 7 açılma konumu, kilitliyken 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_VENT | src/art/env/decor.js · vent() | Buhar jeti çıkışı | Statik + buhar efekti | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_EMBLEM | src/art/env/stations.js · emblem() | Tabela, HUD, harita, menüler | Statik | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TAC_SHOPFRONT | src/art/scenes.js · shopfront() | Ana menü sokağı | Statik + ışık | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| HEAL_STATION | src/art/env/stations.js · healStation() | Tüm restoranlar | 4 kare + kullanıldı görünümü | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| CHECKPOINT | src/art/env/stations.js · checkpoint() | Tüm restoranlar | 4'er kare, bekliyor ve etkin | SpriteCache `cache` (LRU, offscreen canvas) | Yok |

## 6. Yetenek ikonları (60)

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| double_order | src/art/icons/skills.js:5 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| rapid_payment | src/art/icons/skills.js:5 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| piercing_card | src/art/icons/skills.js:6 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| ricochet | src/art/icons/skills.js:6 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| critical_receipt | src/art/icons/skills.js:7 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| diagonal_delivery | src/art/icons/skills.js:7 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| electric_card | src/art/icons/skills.js:8 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| frozen_payment | src/art/icons/skills.js:8 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| burning_receipt | src/art/icons/skills.js:9 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| toxic_payment | src/art/icons/skills.js:9 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| reinforced_helmet | src/art/icons/skills.js:10 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| emergency_shield | src/art/icons/skills.js:10 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cashback | src/art/icons/skills.js:11 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| protective_packaging | src/art/icons/skills.js:11 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| heat_resistant_bag | src/art/icons/skills.js:11 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| express_courier | src/art/icons/skills.js:12 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| emergency_brake | src/art/icons/skills.js:12 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| last_minute | src/art/icons/skills.js:13 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| shortcut_expert | src/art/icons/skills.js:13 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| perfect_balance | src/art/icons/skills.js:14 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| power_transaction | src/art/icons/skills.js:15 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| extended_signal | src/art/icons/skills.js:15 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| overcharged_pos | src/art/icons/skills.js:16 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| triple_transaction | src/art/icons/skills.js:16 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| precision_payment | src/art/icons/skills.js:17 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| heavy_receipt | src/art/icons/skills.js:17 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| explosive_card | src/art/icons/skills.js:17 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| execution_receipt | src/art/icons/skills.js:18 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| elite_collector | src/art/icons/skills.js:18 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| boss_invoice | src/art/icons/skills.js:18 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| point_blank | src/art/icons/skills.js:19 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| long_distance_payment | src/art/icons/skills.js:19 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| static_charge | src/art/icons/skills.js:20 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| thunder_strike | src/art/icons/skills.js:20 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| frostbite | src/art/icons/skills.js:21 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| ice_shatter | src/art/icons/skills.js:21 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| flame_burst | src/art/icons/skills.js:22 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| heatwave | src/art/icons/skills.js:22 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| venom_spread | src/art/icons/skills.js:23 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| corrosion | src/art/icons/skills.js:23 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| heavy_armor | src/art/icons/skills.js:24 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| first_aid_kit | src/art/icons/skills.js:24 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| shock_absorber | src/art/icons/skills.js:25 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| insulated_box | src/art/icons/skills.js:25 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cooling_system | src/art/icons/skills.js:25 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| last_stand | src/art/icons/skills.js:26 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| package_repair | src/art/icons/skills.js:26 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| turbo_delivery | src/art/icons/skills.js:27 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| quick_recovery | src/art/icons/skills.js:27 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| smooth_rider | src/art/icons/skills.js:28 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| light_footprint | src/art/icons/skills.js:28 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| time_extension | src/art/icons/skills.js:29 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| checkpoint_boost | src/art/icons/skills.js:29 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| final_sprint | src/art/icons/skills.js:29 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| golden_receipt | src/art/icons/skills.js:30 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| lucky_customer | src/art/icons/skills.js:30 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| fast_learner | src/art/icons/skills.js:30 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| bonus_contract | src/art/icons/skills.js:31 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| elite_bounty | src/art/icons/skills.js:31 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| second_choice | src/art/icons/skills.js:31 · skillIcon() | Yetenek seçimi, HUD, kurye kitabı | Statik; kategori zemini ve nadirlik çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |

## 7. Evrim ikonları (20)

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| payment_storm | src/art/icons/skills.js:34 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| infinity_receipt | src/art/icons/skills.js:34 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| perfect_transaction | src/art/icons/skills.js:34 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| card_barrage | src/art/icons/skills.js:35 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| atomic_payment | src/art/icons/skills.js:35 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| titan_breaker | src/art/icons/skills.js:35 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| chain_reaction | src/art/icons/skills.js:36 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| thunder_network | src/art/icons/skills.js:36 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| absolute_zero | src/art/icons/skills.js:36 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| glacial_impact | src/art/icons/skills.js:36 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| inferno_receipt | src/art/icons/skills.js:37 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| wildfire | src/art/icons/skills.js:37 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| pandemic_payment | src/art/icons/skills.js:37 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| acid_transaction | src/art/icons/skills.js:37 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| iron_courier | src/art/icons/skills.js:38 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| guardian_protocol | src/art/icons/skills.js:38 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| fortress_package | src/art/icons/skills.js:38 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| thermal_master | src/art/icons/skills.js:38 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| unstoppable_courier | src/art/icons/skills.js:38 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| golden_route | src/art/icons/skills.js:38 · skillIcon(id, "evo") | Evrim kartı, HUD, kurye kitabı | Statik; evrim çerçevesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |

## 8. Ekipman (8) ve paketler (12)

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| motor | src/art/icons/gear.js:4 · garageIcon() | Garaj, hazırlık ekranı | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| helmet | src/art/icons/gear.js:5 · garageIcon() | Garaj, hazırlık ekranı | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| jacket | src/art/icons/gear.js:6 · garageIcon() | Garaj, hazırlık ekranı | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| pos | src/art/icons/gear.js:7 · garageIcon() | Garaj, hazırlık ekranı | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| bag | src/art/icons/gear.js:8 · garageIcon() | Garaj, hazırlık ekranı | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| tires | src/art/icons/gear.js:9 · garageIcon() | Garaj, hazırlık ekranı | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| brakes | src/art/icons/gear.js:10 · garageIcon() | Garaj, hazırlık ekranı | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| battery | src/art/icons/gear.js:11 · garageIcon() | Garaj, hazırlık ekranı | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| STANDARD_ORDER | src/art/icons/gear.js:20 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| HEAVY_PACKAGE | src/art/icons/gear.js:21 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| FRAGILE_ORDER | src/art/icons/gear.js:22 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| XL_ORDER | src/art/icons/gear.js:23 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| LIGHTWEIGHT_ORDER | src/art/icons/gear.js:24 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| REINFORCED_ORDER | src/art/icons/gear.js:25 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| PREMIUM_ORDER | src/art/icons/gear.js:26 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| VIP_ORDER | src/art/icons/gear.js:27 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| HOT_ORDER | src/art/icons/gear.js:28 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| FROZEN_ORDER | src/art/icons/gear.js:29 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| FIZZY_ORDER | src/art/icons/gear.js:30 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| MYSTERY_ORDER | src/art/icons/gear.js:31 · pkgIcon() | HUD, hazırlık, sonuç, kurye kitabı | 4 hasar seviyesi | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |

## 9. Başarım, kupa ve arayüz simgeleri

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| first | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| d5 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| d10 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| star3 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| coffee | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| stars18 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| crown36 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| map50 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| city250 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| intact | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| elite1 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| kill100 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| kill500 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| kill2000 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| elite25 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| elite100 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| flawless | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| shadow | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| army | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| steam25 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| g_first | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| g_10 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| g_50 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| g_part | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| g_full | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| skin1 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| skins6 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| rich | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| evo1 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| evo5 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| evo10 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| evo20 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| sk20 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| sk40 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| sk60 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| picks200 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| allDistricts | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| endless10 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| endless50 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| time | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| rush | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nightmare | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| perfect720 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| grandmaster | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| clutch | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| lastHeart | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| naked | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| stubborn | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| pacifist | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| book216 | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_COF | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_COF | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_COF | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_BRG | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_BRG | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_BRG | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_SUS | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_SUS | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_SUS | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_DON | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_DON | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_DON | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_DES | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_DES | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_DES | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_PIZ | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_PIZ | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_PIZ | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_VEG | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_VEG | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_VEG | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_FSH | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_FSH | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_FSH | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_KUM | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_KUM | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_KUM | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gm_TAC | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| nm_TAC | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cup_TAC | src/art/icons/ui.js · AWARDS / uiIcon() | Kupa odası, kilometre taşları | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| home | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| garage | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| runprep | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| metahub | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| settings | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| coin | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| star | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| star_off | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| skull | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| box | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| clock | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| trophy | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| lock | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| check | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| xp | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| arrow | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| back | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| up | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| down | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| play | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| pause | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| retry | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| plus | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cross | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| close | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| book | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| clipboard | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| calendar | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| event | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| shield | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| heart | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| bolt | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| speed | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| card | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| steam | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| spill | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| grate | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| cart | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| flag | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| pin | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gift | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| door | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| sound | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| gamepad | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| monitor | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| globe | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| save | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| store | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| crown | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| tip | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| medal | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| evo | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| warn | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| spark | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| ad | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| supporter | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| mod | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| attack | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| fire | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| snow | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| toxic | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| elite | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| target | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| info | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| mode_campaign | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| mode_endless | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| mode_timeattack | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| mode_daily | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| mode_bossrush | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| mode_nightmare | src/art/icons/ui.js · UI_ICONS / uiIcon() | Menüler ve HUD | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |

## 10. Savaş ve ortam efektleri

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| VFX_CARD (23) | src/art/vfx.js · cardSprite() | Ödeme kartı mermileri, evrim kartları | 16 dönüş açısı | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_HIT (7) | src/art/vfx.js · hitSprite() | İsabet, kritik, element | 6 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_ERUPT: steam, grease, oil, wasabi, caramel, lava, boil, root, oven, spore, mash, cream, spice, water, choco, berry | src/art/vfx.js · eruptSprite() | Boss alan saldırıları, buhar, ızgara | 8 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_FIRE: fire, oil, spice, blue, toxic, sand | src/art/vfx.js · flameSprite() | Alevler | 8 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_FALL: bean, patty, macaron, chili, seed, potato, jalapeno | src/art/vfx.js · fallSprite() | Yağmur saldırıları | 8 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_WAVE: nori, tidal, fire | src/art/vfx.js · waveSprite() | Dalga saldırıları | 8 kare × 4 varyant | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_RING: katana, skewer, ribbon, flare | src/art/vfx.js · ringBlade() | Halka saldırıları | 16 açı | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_TORNADO: meat, fire | src/art/vfx.js · tornadoSprite() | Takip hortumu | 8 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_COLUMN: vine, tentacle | src/art/vfx.js · columnSprite() | Asma ve dokunaç | 4 varyant + uç | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_DOME: shield, boss, guard, ice | src/art/vfx.js · domeSprite() | Kalkanlar | 12 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_PUDDLE: latte, wasabi, lava, grease, soy, tear, macaron, choco, caramel, smoothie, spore, kelp, ink, butter, guac, boil, mash, oil, oven | src/art/vfx.js · puddleSprite(), blobSprite() | Birikintiler, atılan sıvılar | 4 kare | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| VFX_BLAST, PUFF, PORTAL, ORB, DISC, LOCK, BADGE, ARROW, ICE, CHIP, HEART, STAR | src/art/vfx.js | Patlama, toz, çağırma, mermi, hedef, uyarı | Türe göre 1–8 kare; ok 24 yön | SpriteCache `cache` (LRU, offscreen canvas) | Yok |
| TELEGRAPH | src/render/tele.js · circle, sector, ring, rect, column, lane, capsule | Düşman ve boss uyarı alanları | Uyarı, aktif, toparlanma | Doğrudan çizim (1x zemin katmanı) | Yok |
| PARTİKÜLLER | src/render/fxlist.js | Tüm anlık efektler | Prosedürel; ayrı görsel RNG | Havuz (150, düşük grafikte 48) | Yok |

## 11. Arayüz, yazı tipi, logo ve sahneler

| Asset ID | Üretim modülü / fonksiyonu | Kullanıldığı yer | Animasyon durumları | Cache | Harici bağımlılık |
|---|---|---|---|---|---|
| UI_PLATE: navy, night, steel, gold, orange, teal, violet, red, green, wood, paper, slot, glass, dark, common, rare, epic, legend, evo, off | src/art/uikit.js · plate(), bands(), texture() | Paneller, kartlar, butonlar | Normal, basılı, kapalı | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| UI_GAUGE | src/art/uikit.js · gaugeBase(), hudkit.js · hpBar() | Can, paket, XP, boss çubuğu | Dolum ve gecikmeli iz | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| UI_CONTROLS | src/art/controls.js · joyBase, joyKnob, fireButton, medallion, phaseGem, lcd, edgeFrame | Joystick, ateş, HUD | Boş, basılı, kilitli | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| FONT "DR Pixel" | src/art/font.js · glyph(), compile(), loadFont() (148 karakter) | Bütün yazılar | İki kalınlık | Bellekte derlenen FontFace; dosya yok | Yok |
| LOGO | src/art/logo.js · gameLogo(), forgeLogo() | Açılış, ana menü | Statik | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| SAHNELER | src/art/scenes.js · sky, skyline, street, lamp, backdropArt, modeBanner | Ana menü, garaj, merkez, mağaza, sonuç, oyun modları | Paralaks, ışık, sürüş | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| PORTRELER | src/art/portraits.js · headshot(), creature(), riderShot() | Kurye kitabı, boss çubuğu, bölüm girişi | Boss başına 3 evre | SpriteCache `uiCache` (LRU, offscreen canvas) + `spriteURL` (data URL) | Yok |
| MİNİ HARİTA | src/ui/minimap.js | Teslimat planı | Statik | Canvas | Yok |

## Özet

| Grup | Adet |
|---|---|
| Kostüm | 6 |
| Normal düşman | 70 |
| Elit düşman | 20 |
| Boss evresi | 30 |
| Mobilya ve ekipman | 150 |
| Duvar dekoru | 40 |
| Dış alan objesi | 30 |
| Zemin dokusu | 30 |
| Müşteri | 60 |
| Tezgâh, teslim alma, araba, kapı, buhar çıkışı, amblem, vitrin | 70 |
| Yetenek ikonu | 60 |
| Evrim ikonu | 20 |
| Ekipman ikonu | 8 |
| Paket görünümü (12 tür × 4) | 48 |
| Başarım ve kupa | 80 |
| Arayüz simgesi | 70 |

Sayılan ayrık görsel konu: **792**. Animasyon kareleri, efektler ve arayüz çerçeveleri bu toplama dahil değildir.
