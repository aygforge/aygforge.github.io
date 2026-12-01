# THE FORGOTTEN WORKSHOP
## Complete Mobile HTML5 Edition — Master Game Design Document v2.0

**Stüdyo:** Ayg Forge  
**Tarih:** 1 Aralık 2026  
**Durum:** 18/18 tasarım kararı onaylandı; aşamalı tam oyun üretim spesifikasyonu  
**Hedef:** Android öncelikli, yatay ekran, çevrimdışı HTML5; ileride PC  
**Motor:** Three.js / WebGL + JavaScript ES Modules + HTML/CSS/Canvas  
**Tür:** First-person dungeon crawler × roguelite deckbuilder × salvage/crafting RPG  
**Sanat:** Dark Whimsical Illustrated; gerçek 3D ortam + 2D billboard düşmanlar

> Bu belge önceki Godot Master GDD v1.0'ın mobil HTML5 için yeniden tasarlanmış halidir. Godot kaynak kodu aktarılmayacak; mekanikler yeniden uygulanacaktır. Onaylı 18 karar ve bu belgedeki mobil uyarlamalar eski platform ve vertical slice kısıtlarının yerine geçer. Ek A, eski GDD'den korunacak ayrıntılı Storage Halls ve savaş kontratlarını içerir. Ek B'deki uygulama varsayımları geliştiriciye yön verir; kesinleşmemiş içerik istatistikleri dengeleme hedefidir, tarihsel olarak onaylanmış veri değildir.

## 1. Vizyon ve tasarım sütunları

Terk edilmiş bir oyuncak atölyesi canlı bir üretim labirentine dönüşmüştür. Oyuncu bir zanaatkâr seçer, fiziksel koridorları keşfeder, oyuncaklarla kart savaşı yapar, gövdelerini yener veya parçalarını stratejik biçimde kırıp söker, materyallerle yeni aletler ve kart kombinasyonları üretir. Dört biome'un sonunda atölyenin kalbindeki Making Machine ile yüzleşir.

- **Gerçek dünya:** Cook the Dungeon benzeri perspektifli ilerleme; soyut node haritası, statik koridor fotoğrafı ve yapay zoom yasaktır.
- **Taktik kart savaşı:** Slay the Spire benzeri enerji, draw/discard, görünür intent, karakter kaynakları; referansların görsel/içerik kopyası değil özgün tasarım.
- **Salvage ve üretim:** Gövde hasarı, kırma ve sökme ayrı seçeneklerdir. Üretim ekonomisi savaş tercihlerini etkiler.
- **Mobil ergonomi:** İki elle yatay kullanım, okunabilir kartlar, büyük dokunma hedefleri, kesintiye dayanıklı save. PC klavyesi zorunlu değildir.
- **Kaliteyi sade üretimle sağla:** Sabit eller ve az sayıda güçlü animasyon; asıl yatırım gerçek perspektif, tutarlı sanat, anlaşılır etkileşim ve feedback.
- **Tek otorite:** Gameplay state sunumdan bağımsızdır; animasyon, ses ve UI sonucu değiştirmez.

## 2. Onaylı karar kaydı

| # | Karar (hepsi C) | Kapsam |
|---|---|---|
| 1 | Hybrid 2.5D Three.js — Mobile First | Android, landscape, gerçek 3D geometri, touch |
| 2 | Dark Whimsical Illustrated | Opus üretimi özgün katmanlı görseller, atlaslar |
| 3 | Hybrid Procedural Dungeon | Seed, grid, loop, geri dönüş, fog |
| 4 | Advanced Tactical Deckbuilder | 3 enerji, 5 draw, 10 el sınırı, hedefler |
| 5 | Advanced Tactical Salvage | Kırma/sökme/kalite ve görünür parça durumları |
| 6 | Three Unique Artisans | 3 karakter, 210 kart |
| 7 | Complete Modular Workshop | 60 blueprint, 60 ürün, 30 modül, 8 işlem |
| 8 | Upgradeable Inventory & Quality Economy | 18 materyal varyantı, 8–24 slot |
| 9 | Complete Four Biome Campaign | 4 biome, 68 düşman/support, 84 encounter, 36 event |
| 10 | Multi-Phase Modular Boss Encounters | 4 boss, hedeflenebilir parçalar |
| 11 | Complete Continuous Roguelite Expedition | Tek run boyunca dört biome, kesintiye dayanıklı |
| 12 | Complete Workshop Meta Progression | Lv30 atölye, 3×25 mastery, unlock'lar |
| 13 | Complete Roguelite Endgame | 5 mod, 20 ascension, 30 trial |
| 14 | Scene-Specific Immersive Mobile UI | TR/EN, landscape responsive, erişilebilirlik |
| 15 | Dynamic Immersive Audio System | 20 müzik, ≥100 SFX varyantı, ambience/spatial |
| 16 | Fully Modular Architecture + Advanced Persistent Save | ES modules, A/B save, offline standalone, QA |
| 17 | Free Demo + One-Time Full Game Unlock | Reklamsız, tek ödeme; geliştirme sürümü açık |
| 18 | Progressive Full Game Development | 13 phase, her phase kanıtlı teslimat |

## 3. Tam oyun kapsamı ve içerik muhasebesi

| İçerik | Hedef |
|---|---:|
| Oynanabilir zanaatkâr | 3 |
| Özgün temel kart | 210 |
| Biome | 4 |
| Normal düşman / elite / boss / support | 40 / 8 / 4 / 16 |
| Tüm düşman ve support tanımları | 68 |
| Normal encounter şablonu | 84 |
| Authored event (Cache/Safe/Workshop hariç) | 36 |
| Dekor asseti | 100 (25/biome) |
| Blueprint / ürün / modül | 60 / 60 / 30 |
| Materyal türü × kalite | 6 × 3 = 18 |
| Workshop Level | 30 |
| Character Mastery | 25/karakter, 75 toplam |
| Alternatif dahil başlangıç loadout | 9 toplam |
| Kalıcı Workshop geliştirmesi | 24 |
| Başarım / milestone | 60 / 50 |
| Endgame | 5 mod |
| Ascension / Artisan Trials | 20 seviye/karakter / 30 trial |
| Müzik / SFX | 20 / en az 100 varyant |
| Diller | Türkçe, İngilizce |

Sayım kuralları: upgrade varyantı, renk değişimi, çeviri veya kopya stat satırı özgün kart/düşman olarak sayılmaz. Blueprint ve product birbiriyle ilişkili 60 ayrı eşleşmedir; 30 modül ayrı içeriktir. Support'lar normal düşman sayısına girmez. Encounter şablonu farklı aktör kompozisyonu veya gerçek davranış farkı içermelidir. Tüm içerik oynanabilir runtime verisine bağlanır; yalnızca JSON içinde bulunması tamamlandığı anlamına gelmez.

## 4. Core loop, oturum ve run progression

Hub → New Expedition → karakter/loadout seçimi → seed oluştur → fiziksel keşif → savaş veya oda etkileşimi → salvage/ödül → Workshop üretimi → rota seçimi → elite/boss → sonraki biome → final boss → sonuç → kalıcı ilerleme → yeni expedition/endgame.

Oyuncu aynı karakter, HP, deste, ekipman, kaynaklar ve run envanteriyle dört biome boyunca ilerler. Her biome boss ödülü çözülür, completion ledger tek sefer commit edilir, sonraki biome geçişi oyuncu tarafından onaylanır. Biome geçişinde eksik HP'nin %30'u iyileşir (yuvarlama uygulama varsayımı: aşağı, max HP clamp); yeni topology ve görsel paket yüklenir. Önceki biome'a geri dönüş MVP/tam oyun için zorunlu değildir; aynı biome içinde geri dönüş korunur. Making Room sonunda yeni biome yoktur.

| Biome | Süre hedefi | Normal savaş | Elite | Workshop | Safe | Cache | Event | Boss |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Storage Halls | 15–25 dk | 6–8 | 1 | 2 | 2 | 3 | 2 | 1 |
| Assembly Floor | 20–30 dk | 7–9 | 1–2 | 2 | 2 | 3 | 3 | 1 |
| Prototype Wing | 25–35 dk | 8–10 | 1–2 | 2 | 2 | 4 | 3 | 1 |
| Making Room | 25–40 dk | 9–11 | 2 | 2 | 2 | 4 | 4 | 1 |

Tam expedition hedefi 85–130 dakika; gerçek süre testlerle ölçülür. Sayılar oluşturulan karşılaşmaları ifade eder; rota tercihi bazılarını atlamaya izin verir. Boss zorunludur. Run'ın her an güvenli checkpoint'ten devam edilebilmesi mobil oturumlar için kritiktir. Aktif combat, açık reward, crafting ve oda kararları kaybolmaz. Bir run bitmeden yeni run başlatılırsa açık onayla abandon yapılır.

Run sonu sıfırlananlar: kartlar/upgrade'leri, ekipman/modüller, materyal, envanter genişletmeleri, geçici kaynaklar. Kalıcı: Inspiration, mastery XP, blueprint keşif/araştırmaları, codex, Workshop gelişimi, achievement/milestone ve mode ilerlemesi. Defeat'te tamamlanmış içerikten kazanılan meta ilerleme korunabilir; kaybedilen savaş ganimeti verilmez. Restart temiz run/seed üretir; abandon completion üretmez. Run sonucu ve meta ödülleri exact-once işlenir.

## 5. Dungeon generation ve traversal

### 5.1 Seed ve topology

Seeded square grid; çift yönlü kenarlar varsayılan, gerektiğinde açıkça işaretli one-way edge. Bağlantılı ana rota, yan dallar, loop, dead end ve boss erişimi. Generator önce yapısal graph, sonra içerik binding, sonra görsel varyant üretir. Coord/room ID ve content binding sabittir. Keşif sırası tile içeriğini, cache loot'unu veya dekoru değiştirmez. Gameplay RNG, topology/room seed derivation ve presentation RNG ayrı akışlardır. Debug seed yeniden oynatılabilir.

Validation: giriş ve boss ulaşılabilir; her gerekli oda erişilebilir; çakışan coordinate yok; door/edge birbirini karşılar; kapalı geçitler path açmaz; one-way bağlantı oyuncuyu çıkışsız bırakmaz; quota ve encounter tier'ları karşılanır. Generation hatasında sınırlı deterministik retry; sessiz fallback veya boş dungeon yok. Harita fog-of-war ile açılır, facing ve current tile gösterilir; tamamlanan oda işaretlenir. Minimap etkileşimi teleport değildir.

### 5.2 Fiziksel hareket

Sol D-pad: ileri bir tile, geri bir tile (geçerli edge), sola/sağa animasyonlu 90° dönüş. Strafing, analog serbest kamera, joystick tabanlı free roam yok. Sağda Interact ve Inventory; rota kapıları ve uygun dünya objeleri dokunulabilir. Solak modunda kontrol yerleşimi aynalanır. Input transition/overlay/combat sırasında kilitlenir; hareket komutları birden çok kez çalışmaz. Kamera hızlanma → sabit hız → yavaşlama; gerçek pozisyon ve yaw interpolate edilir. Head bob, sway, hafif FOV response, foreground occlusion, doğal parallax; reduced motion bunları azaltır ama hareket gerçek kalır. Fork'ta fiziksel dönüş ve yön seçimi; koridor duvarından geçiş veya fotoğraf crossfade yasak.

### 5.3 Persistent dünya ve render

Her tile'ın zemin/duvar/tavan mesh'i, açık kapıları ve prop anchor'ları vardır. Kesişimler komşu edge'lere göre geometri oluşturur. Near/far clipping, fog, doğru depth ve occlusion; yakın/uzak obje farklı hızda hareket eder. Prop, decal ve billboard world-space konumda; statik HUD'la karıştırılmaz. Aynı room/context combat, event ve reward süresince korunur. Düşman uzaktan görünür, kamera combat anchor'a yaklaşır; savaş bitince aynı coord/facing ve görünüm geri gelir. World chunks/mesh pooling performansa yardımcı olabilir, ancak semantic world state değişmez. Oda tipine uygun kapı, diegetic badge ve locked/selected feedback tek içerik kaynağından gelir.

## 6. Sanat yönetimi ve asset standardı

Dark Whimsical Illustrated: kumaş, dolgu, ahşap ve boyalı metal; sıcak amber ışık/soğuk gölge; kalın tutarlı konturlar, masalsı ve tehditkâr oyuncaklar; ağır steampunk, fotogerçekçilik, body horror, yoğun görsel gürültü ve düz geometrik placeholder görünümü yok. Her biome kendi palet/shape/texture/prop setine sahip, ortak UI ve çizim dili korunur.

| Asset | Üretim |
|---|---|
| Duvar, zemin, tavan | Seamless procedural Canvas texture, çizilmiş yüzeyler |
| Kapı ve büyük dekor | Basit 3D mesh + stilize texture |
| Küçük objeler | Alpha cutout/billboard + world anchor, doğru depth |
| Düşman | Katmanlı SVG/Canvas sprite, body ve ayrı part maskeleri, shadow, portrait |
| Eller | Her karakter için tek yüksek detaylı first-person kompozisyon, tool layer opsiyonel |
| Kart | Özgün okunabilir illüstrasyon, type/rarity/cost icon sistemi |
| Materyal/ürün/modül | Atlas içinde tanımlı ayrı icon'lar, kalite farkı renk + sembol/yazı |
| UI | Ortama özgü illüstrasyon, HTML/CSS, metin asset'e gömülmez |
| FX | Tween, hit flash, particle, recoil, break/remove, heal, reward |

Opus kendi özgün assetlerini üretir; internetten kopya veya remote asset zorunluluğu yok. Kaynak SVG/Canvas generator, atlas manifest (id, rect, pivot, mask, version) ve çıktı assetleri ayrı tutulur. Asset değiştirmek gameplay kodunu değiştirmemeli. Enemy idle bob, lunge, hit, defeat fade/shrink, shadow squash; broken görsel hasar, removed gerçekten görünümden çıkar. El walk/pickup/inspect pose seti zorunlu değil; sabit el travel bob/sway, turn response ve kısa recoil yeterli.

## 7. Combat sistemi

Combat sıra tabanlıdır. Başlangıç 3 enerji, 5 draw, el limiti 10, 10 kartlık starter deck. Block sonraki player turn başında temizlenir. Normal encounter 1–3 primary enemy; her actor benzersiz UID taşır. Draw/Discard/Exhaust pile; Attack, Skill, Power, Common Craft, Blueprint-linked, Status, Curse, Temporary/Special. Kart tek kullanımlık, exhaust, retain veya benzeri lifecycle özellikleri veriyle tanımlanabilir; her özellik merkezi resolver'da uygulanır.

Turn: player start → block cleanup/resource/draw → kart seç ve doğrula → cost öde ve effect queue resolve → lethal check → end turn → enemy action queue → yeni intent planla → next player turn. Kart hedefleri legal değilse enerji tüketilmez; animasyon süresince double-tap tekrar oynatmaz. Draw boşsa discard deterministik shuffle ile draw'a taşınır; hand cap taşması için açık ve testli kural (Ek B). Defeated actor artık hedef değildir, intent/queue temizlenir. Son required primary ölünce victory tam bir kez oluşur, support'lar canonical cleanup ile çözülür. Player lethal aynı cycle'da defeat üretir. UI animasyonu domain commit'ten sonra oynar; skip/hız ayarı sonucu değiştirmez.

Player HUD: HP/max, Block, energy/max, character resource, consumable, draw/discard/exhaust counters, turn banner. Enemy HUD: isim, HP, Block, intent türü/hasar/multi-hit, status ve part durumları. Intent'te gerçek hasar ve bilinçli gizli intent istisnası belirtilir; raw ID yok. Action feedback: actor, action, beklenen/gerçek hasar, Block absorbe, HP kaybı. Targeting: tap kart → büyük preview ve legal hedefler → body veya part tap; alternatif drag-drop. Büyük part listesi küçük hitbox'ları tamamlar. Dual/triple staging sol/sağ veya sol/orta/sağ; support slotları primary'leri örtmez.

Generic effect/scheduler kontratları Ek A. Yeni kart veya enemy mekanikleri isim bazlı özel branch yerine reusable opcode/condition/selector ile eklenir. Yeni mekanik gerekiyorsa tek merkezi resolver genişletilir.

## 8. Salvage: düşman parça sistemi

Her part ayrı durability, dismantle resistance, weak damage type, state, exposed, loose_stacks, secured, ability modifier ve loot tablosu taşır. Body HP ayrı. Active, Broken, Removed terminal state'leri açık; part hasarı gövde defeat'i değildir. Cut/Impact/Mechanical/Neutral. Eşleşen weakness için part damage floor(base × 1.25); body damage veya dismantle ilerlemesine otomatik uygulanmaz.

| Yaklaşım | Sonuç | Kaynak |
|---|---|---|
| Gövde öldürme | En hızlı yol, yetenekler sona erer | Temel encounter loot |
| Kırma | Parçanın yeteneği zayıflar veya değişir | Damaged |
| Sökme | Parça etkisi devre dışı | Intact; koşullu Pristine |

Part loot savaş zaferinde bir kez verilir; yenilgide yok. Broken/Removed görsel state domain'den türetilir. Pristine, Carver'ın hassas sökme ve diğer açık özel koşullarıyla elde edilir. Support'larda bağımsız loot yok. Düşman yeteneğini devre dışı bırakan parça durumu intent'in yeniden doğrulanmasını gerektirir. Gövde odaklı kazanma her zaman geçerli stratejidir; parçaları sökmek zorunlu değildir. Ek A'da Grand Toy Keeper'ın canonical parça değerleri yer alır.

## 9. Üç zanaatkâr ve 210 kart

| Karakter | Kaynak | Kimlik | Başlangıç tarzı |
|---|---|---|---|
| Tailor / Terzi | Thread | İplik, dikiş, yardımcılar, damage sharing, repair/command | Dengeli savunma ve Cut |
| Clockmaker / Saat Ustası | Wind-Up | Program Queue, delay/early trigger, Main Mechanism, jam/repair | Zamanlama, Mechanical kombo |
| Carver / Oyma Ustası | Sharpness | Carve Mark, expose, secure, precision dismantle, pristine | Hassas salvage, parça kontrolü |

Her karakter özel kaynak kurallarına, başlangıç aleti/pasifine, 10 kartlık başlangıç destesine, 3 toplam loadout seçeneğine, ayrı portrait/ellerine ve özgün kart havuzuna sahiptir. İlk loadout hemen erişilebilir; diğerleri meta unlock ile açılır. Karakterlerin ilk run'da kazanabilir olması gerekir. Eski GDD, tüm starter kart ID/değerlerini içermediği için yeni dengeli veriler üretilecektir.

| Kart grubu | Adet |
|---|---:|
| Tailor | 50 |
| Clockmaker | 50 |
| Carver | 50 |
| Common | 20 |
| Crafted / Blueprint-linked | 30 |
| Status / Curse / Special | 10 |
| **Toplam** | **210** |

Kart veri kontratı: id, owner/pool, type, rarity, cost, target selector, effect list, lifecycle flags, upgrade spec, unlock, art id, TR/EN name/description; CardInstance ayrı uid, upgrades ve geçici cost modifiers. Üç kart ödül teklifi mevcut karakter/pool/unlock'a göre deterministik seçilir; oyuncu 1 seçer veya skip. Crafted kartlar ürün ilişkisine göre gelir; Status/Curse/Special normal reward havuzuna kendiliğinden girmez. Aynı kart upgrade'i sayıya dahil değildir. Oyuncuya gösterilen metin gerçek effect değerleriyle uyumlu olmalı. 210 kartın her biri erişilebilir veya belirli effect ile üretilebilir olmalı.

## 10. Workshop ve crafting

Run içi Workshop revisitable; oda exhausted olmaz. Kişisel kalıcı Hub ile ayrı context'tir. Blueprint → Recipe → Product → opsiyonel Bound Card. Blueprint discovery kalıcı kaydedilir; research unlock sonraki run havuzuna eklenir. Run içinde bulunan kullanılabilir blueprint ile o run'da üretim yapılabilir (uygulama varsayımı). Crafting zorunlu mini-game içermez.

| İşlem | Davranış |
|---|---|
| Craft | Blueprint, materyal, kalite ve kapasite doğrulanır; atomik üretim |
| Upgrade | Ürün seviyesini/etkisini tanımlı sınırda artırır |
| Modules | Uyumlu modül tak/çıkar, slot ve unique kuralını kontrol eder |
| Dismantle | Kullanılmayan ürünün tanımlı salvage çıktısını geri verir |
| Inventory | Materyal, ekipman, modül, consumable, pending reward yönetimi |
| Repair | Hasarlı ürünün tanımlı durability/işlevini onarır |
| Convert | 3 Damaged→1 Intact; 3 Intact→1 Pristine (aynı tür) |
| Card Upgrade | Uygun kart instance'ını tarif ve upgrade sınırına göre geliştirir |

60 blueprint/60 ürün: her karakter 15, ortak 15. 30 modül. Örnek ürünler (isim/etki taslak): Clockwork Scissors (Cut), Guardian Doll (helper), Automatic Winder (Wind-Up), Temporal Spring (delay), Precision Chisel (dismantle), Master Carving Kit (quality), Reinforced Apron (block), Salvager's Toolkit (salvage). Ürün ve bound card ilişkileri açık; ekipman çıkarma/yok etme durumunda bound card lifecycle tanımlı ve testli. Modül uyumluluk/unique/stack kısıtları ve ürün upgrade/repair sınırları data-driven. Üretim veya dismantle ile sınırsız kaynak döngüsü oluşturulmaz. Atomic işlem: maliyet, hedef slot, çıktı bundle ve uygunluk doğrulanmadan hiçbir state değişmez. Preview gerçek sonucunu gösterir.

## 11. Materyal ve envanter ekonomisi

Altı tür: Cloth (Kumaş), Stuffing (Dolgu), Wood (Ahşap), Metal, Mechanism, Ornament (Süsleme). Damaged / Intact / Pristine olmak üzere 18 varyant; eski belgede geçen decoration, Ornament için migration alias'ıdır, ayrı yedinci materyal değildir. Stack limiti 20; type+quality bazında ayrı stack. Run materyal çantası 8→12→16→20→24 slot (kalıcı değil, run içi). 3 aktif ekipman, 3 aktif modül, 3 tüketilebilir eşya slotu materyal çantasından ayrı. Inventory overflow sessiz silinmez, otomatik stash yok.

Atomic bundle: mevcut stack kapasitesi ve gerekli yeni slot sayısı hesaplanır; tüm bundle sığarsa commit; aksi halde hiçbir mutation yok, ödül canonical pending kalır. Oyuncu envanter düzenleyebilir, açıkça onaylanan discard/skip veya revisitle tekrar deneyebilir. HP loss + item ödülü event'lerinde tek transaction; yer yoksa HP düşmez. Nonlethal cost en az 1 HP bırakır. Conversion/repair/upgrade de aynı transaction altyapısını kullanır. Ganimet ve meta currency birbirinden ayrıdır. Fiyat/miktar tabloları içerik üretim aşamalarında testle dengelenir.

## 12. Biome ve encounter kataloğu

| İçerik | Storage Halls | Assembly Floor | Prototype Wing | Making Room | Toplam |
|---|---:|---:|---:|---:|---:|
| Normal | 8 | 10 | 10 | 12 | 40 |
| Normal encounter | 16 | 20 | 24 | 24 | 84 |
| Elite | 1 | 2 | 2 | 3 | 8 |
| Boss | 1 | 1 | 1 | 1 | 4 |
| Authored event | 6 | 8 | 10 | 12 | 36 |
| Support | 4 | 4 | 4 | 4 | 16 |
| Dekor asset | 25 | 25 | 25 | 25 | 100 |

**I — Storage Halls:** sıcak amber, ahşap/kumaş, pelüş, raflar ve oyuncak kasaları. 8 canonical normal: Patched Rabbit (32 HP), Wooden Sentry (38), Tin Mouse (24), Button-Eyed Doll (34), Block Caterpillar (42), Wind-up Duck (36), Plush Bear (52), Toy Box Mimic (44). Toy Captain elite, Tin Recruit + Lost Tinling/Blockling/Plush support'ları, Grand Toy Keeper. Jammed Drawer, Soft Nest, Faded Music Box korunur; 3 yeni event eklenir. Eski 16 encounter'ın bileşim listesi dosyada bulunmadığı için GDD kurallarıyla yeniden yazılır. Early/mid/late encounter tier'ları, 1–3 primary ve distinct staging.

**II — Assembly Floor:** konveyör, montaj masası, kurma mekanizması, pres, buhar, taşıma kasası. Mechanical weakness, programlama/onarım, support sinerjisi. 10 normal, 20 encounter, 2 elite, 4 support, 8 event, 25 dekor. Boss: The Assembly Foreman.

**III — Prototype Wing:** cam muhafaza, porselen, deneysel oyuncaklar, test ışıkları, soğuk palet. Kart manipülasyonu, exposed/secured parçalar, bilinçli intent gizleme ve alternatif weakness. 10 normal, 24 encounter, 2 elite, 4 support, 10 event, 25 dekor. Boss: The Porcelain Architect.

**IV — Making Room:** dev üretim salonu, final koridoru, ana üretim kapısı, makineler, sıcak metal/derin gölgeler. Önceki mekaniklerin sinerjisi, karmaşık support ve parça etkileri. 12 normal, 24 encounter, 3 elite, 4 support, 12 event, 25 dekor. Boss: The Making Machine.

İçerik üretim şartı: her normal düşmanın kendine özgü intent pattern, görsel silhouette, hedeflenebilir part seti, loot ve davranış kimliği; elite normal düşmanın yalnızca HP çarpanı değildir. Boss, elite ve support context kuralları ayrıdır. Yeni içerik adları, exact HP/attack/part/loot tabloları, encounter bileşimleri, event dalları ve tarifler ilgili Phase'te author edilip QA ile doğrulanır; bu doküman bunların önceden var olduğunu iddia etmez. Normal encounter 1–3 primary; ek support sayısı okunabilir staging cap'lerine tabi. Geçerli karşılaşma kombinasyonları generator tarafından doğrulanır.

## 13. Boss sistemi

| Boss | HP (başlangıç hedefi) | Faz | Hedeflenebilir parça | İmza mekanik |
|---|---:|---:|---:|---|
| Grand Toy Keeper | 220 | 2 | 4 | Collection, bell summon, Perfect Order |
| The Assembly Foreman | 340 | 3 | 5 | Production Queue, support üretimi, parça replacement |
| The Porcelain Architect | 460 | 3 | 6 | Kart manipülasyonu, gizli intent, değişken weakness |
| The Making Machine | 650 | 4 | 8 | Dinamik üretim, capped support, Final Core |

Grand Toy Keeper normal mod canonical değer ve öncelikleri Ek A'dadır. Diğer HP/faz sayıları onaylı hedeflerdir; HP değerleri dengeleme ile değişebilir, ancak boss kimlikleri, faz ve part kapsamı korunur. Phase threshold, resource generation/cap, intent schedule, support cap, ability/part bağlantısı, loot ve faz geçiş koşulları her boss için data-driven olarak belirlenir. Faz geçişi aynı domain cycle'da tek sefer; HP threshold'unu çok hızlı geçmek deadlock veya duplicate summon oluşturmamalı. Boss body kill geçerli; zorunlu parça kırma şartı yok. Removed parça etkisi artık kullanılamaz; alternatif intent fallback gerekir. Replacement mekanikleri, canonical removed terminal state ile çelişmeyecek biçimde yeni part instance veya açık tanımlı replacement state kullanır. Normal Grand Toy Keeper'da support cap 2; diğer boss'larda da mobil okunabilirliği koruyan açık cap zorunlu (başlangıç önerisi 2). Boss ödülü, support cleanup, part loot ve completion tek sefer çözülür; sonraki biome ekranı reward tamamlanmadan açılmaz.

## 14. Non-combat, reward ve sonuç

Material Cache, Safe Room, Event ve Workshop oda tipleri; combat/elite/boss ile birlikte yedi temel oda tipi. Her oda world badge/door/interaction kaynağını paylaşır. Cache weighted reward, Safe Room max HP %20 floor min1, full HP'de kullanılamaz ve tüketilmez; Storage Halls event kontratları Ek A. Event seçimi authored metin, açık maliyet ve sonuç preview; aynı tile canonical resolution, yeniden girişte tekrarlanmaz. Workshop revisitable. Material cache/reward pending kaldığında aynı seed loot yeniden hesaplanmaz. Yeni event'ler alternatif seçim, risk/ödül ve farklı build seçenekleri sunar; UI seçimleri gerçek domain effect'lerine bağlanır.

Combat victory → input lock → part loot + encounter reward ledger → 3 karttan 1 veya skip → materyal/blueprint ödül çözümü → tile completed → persistent world. Ödül kapasite engeli varsa açık pending state; oyuncuya düzenleme ve geçerli skip seçenekleri. Bir ödül iki kez alınamaz. Defeat'te tile cleared olmaz, combat loot/completion yok; Run Failed modal, restart ve hub. Biome completion: reward çözümü, flag, summary, sonraki biome onayı (son biome tam run sonucu). Storage Halls flag `storage_halls_complete`, next `assembly_floor`, `auto_transition=false` korunur. Phase 4'te tek biome demo sonucu; Phase 7+ açılmış biome geçişleri; demo lisansı Storage Halls ile sınırlı.

Summary: karakter, seed, biome/mode, normal/elite/boss completion, noncombat çözümü, kazanılan materyaller, kırılan/sökülen parçalar, playtime, kart/ürün keşifleri, Inspiration/Mastery kazanımı, unlock/achievement. Başarı/başarısızlık ayrı outcome. Run içi ve kalıcı ödül transaction/ledger ile ayrılır.

## 15. Meta progression: kişisel Workshop Hub

Hub dekoru atölye seviyesiyle gelişir. Menüden Continue, New Expedition, Workshop/Research, karakter loadout, Codex, Trials/Endgame ve Settings. Run dışı hub ile run içi crafting odası farklı context ve save scope kullanır.

- Inspiration: kalıcı para, run outcome ve geçerli tamamlanmış milestone/ilerleme ile kazanılır; research ve atölye geliştirmelerinde kullanılır. Harcama atomik; negatif bakiye yok.
- Workshop Level 1–30: 1–5 Apprentice, 6–10 Artisan, 11–15 Craftsman, 16–20 Master, 21–25 Grandmaster, 26–30 Legendary Maker. Örnek milestone: Lv5 alternatif araç, Lv10 araştırma, Lv15 modüller, Lv20 master blueprint, Lv25 alternatif starter, Lv30 Legendary Workshop. Kesin unlock eşikleri içerik tablolarında belirlenir.
- Character Mastery 1–25 her karakter (75 seviye); ayrı XP/progression, alternatif build, kart, başlangıç ekipmanı ve kozmetik. Toplam 9 loadout. Oyuncu ilk run'da da kazanabilir; kalıcı stat çarpanlarıyla denge bozulmaz.
- 24 kalıcı Workshop upgrade, 60 blueprint araştırması, 60 achievement, 50 milestone. Her biri gerçek effect/condition ve ödüle bağlanır, tekrar talep engellenir.
- Discovery Codex: düşman/part, kart, ürün/modül, materyal, event ve keşif durumu. Bilinmeyen içerik spoiler kontrollü. Profile stats: run geçmişi, karakter/mode başarıları, best/total değerleri.

XP eğrileri, Inspiration reward formülü, maliyet ve unlock mapping yeni üretim verileridir; Phase 10'da erişilebilirlik/ekonomi testleriyle belirlenir. Run sonucu bir kez meta kazanımı yapar; save import veya tekrar summary açma normal işlemde duplikasyon yaratmamalı.

## 16. Endgame ve tekrar oynanabilirlik

İlk campaign victory sonrası beş mod açılır. Ana expedition ve özel modlar ayrı ModeConfig kullanır; aynı combat/dungeon/workshop authority'lerini reuse eder.

| Mod | Kapsam ve akış |
|---|---|
| Ascension | 20 birikimli seviye/karakter; kazanılan en yüksek level ve seçilebilir açılmış level ayrı saklanır |
| Endless Workshop | Döngüsel dört biome, yeni deterministik topology, artan zorluk; yenilgiye kadar, checkpoint ve best record |
| Boss Rush | Dört ana boss ardışık; aralarda sınırlı onarım ve kart seçimi; ayrı ödül/record |
| Daily Expedition | Cihaz tarihi tabanlı seed, sabit karakter/modifier, offline local record; global leaderboard yok |
| Artisan Trials | 30 authored mücadele, 10/karakter, belirlenmiş başlangıç/kurallar ve win condition |

Ascension örnek birikimli eşikler (başlangıç tasarım hedefi): A1 elite HP +%10; A3 normal attack artışı; A5 bazı materyal ödülleri azalır; A7 boss starting Block; A9 Safe Room heal azalır; A11 encounter modifier; A13 dismantle resistance; A15 starter Curse; A17 gelişmiş boss intent; A19 crafting maliyeti; A20 Making Machine özel final fazı. Kalan seviyeler ve exact modifier değerleri Phase 11'de author edilir; toplam 20 anlamlı rule tanımı, duplicate stacking yok. A20 özel faz normal mod 4 faz şartının üzerine ek zorluk olarak uygulanır. Daily seed cihaz tarihine bağlı olduğundan güvenilir rekabet/anti-cheat garantisi yoktur. Global skor ve ağ servisleri kapsam dışı. Modların unlock, reward, tekrar ve fail davranışı açık veri kontratında tanımlanır.

## 17. Scene-specific mobile UI/UX

Landscape 16:9–22:9 responsive, referans 1920×1080; fiziksel telefon çözünürlüğü değildir. Safe-area insets, browser bar/dynamic viewport, notch, fullscreen fallback, orientation prompt. Touch target en az 48 CSS px; kartlar küçülürken seçilebilir alanlar korunur (scroll/fan/preview). Klavye/fare zorunlu değil; sonradan input adapter. Scroll gereken panel kendi touch alanına sahip, canvas yanlışlıkla input almaz. UI metin asset'e gömülmez, tüm TR/EN metinleri merkezi catalog.

| Ekran | Tasarım ve davranış |
|---|---|
| Splash/Main Hub | Atölye arka planı, Continue, New Expedition, Workshop, Codex, Trials, Settings |
| Character Select | 3 portrait, mekanik özeti, mastery/loadout, deck preview, mode/seed |
| Exploration | Üst HP/resource/biome, minimap ve pause, sol D-pad, sağ interact/inventory; merkez açık |
| Combat | Aynı dünya, okunabilir actor staging, alt kart hand, energy/turn, büyük part selector; movement gizli |
| Workshop | Ortada ürün, solda blueprint/recipe, sağda materyal/etki; 8 işlem sekmesi |
| Inventory/Deck | Type/quality filtre, stack/kapasite, equipment/module/consumable; kart zoom ve açıklama |
| Event/Reward | Dünya üzerinde modal, seçenekler/sonuç, pending/skip/confirm, dokunmatik üç kart seçimi |
| Pause/Settings | Resume, save/export/import, abandon onayı; ayar Apply/Cancel |
| Summary/Defeat | Sonuç, kazanılanlar, ilerleme, restart/return; geçerli sonraki biome |
| Meta/Codex/Endgame | Hub temasıyla uyumlu progression, kayıtlar, mode lock/şartlar |

Input priority: blocking modal > reward > combat > pause/run menu > exploration (pause açılma komutu aktif context tarafından güvenli yönetilir). Tek touch tek action; stale handlers temizlenir; hiçbir modal arkasına input sızdırmaz. Selected card/target/disabled nedeni açık; cancel her zaman erişilebilir. Tutorial ilk keşif, ilk kart savaşı, ilk part, loot ve Workshop'u bağlamsal anlatır (uygulama detayı). Ayarlar: TR/EN, master/music/SFX/ambience volume/mute, text scale, reduced flashes, reduced motion, screen shake, animation speed 1/1.5/2×, left-handed mode, grafik profili; ayar değişiklikleri gameplay/RNG'yi etkilemez. Renk tek bilgi kanalı değildir.

## 18. Dynamic Immersive Audio

Web Audio API, özgün procedural ses/müzik bankası. Music, ambience, SFX ve spatial katmanları; ayrı gain bus, master, mute, fade/crossfade. Biome keşif → yaklaşma gerilimi → combat → reward → exploration. Boss phase cue, ducking; müzik tekrarları rahatsız edici click veya ani ses sıçraması oluşturmaz. Audio asset ID'leri ileride Suno/başka özgün dosyalarla değiştirilebilir. İlk kullanıcı gesture'ında AudioContext unlock; background/suspend ve resume yönetimi. Ses açılmaması gameplay'i kilitlemez.

| Müzik | Adet |
|---|---:|
| Menu / Character Select | 1 + 1 |
| 4 biome exploration / combat / boss | 4 + 4 + 4 |
| Workshop / Safe / Victory / Defeat | 1 + 1 + 1 + 1 |
| Endgame | 2 |
| **Toplam** | **20** |

En az 100 SFX varyantı: UI, forward/turn/door, draw/play/discard/exhaust, Cut/Impact/Mechanical/Neutral, block/heal/status, part break/remove, loot, reward, crafting, summon, boss giriş/faz/defeat, ambiance cues. Storage müzik kutusu/piyano/ahşap; Assembly mekanik ritim/metal; Prototype cam/çello/yankı; Making derin mekanik ve dramatik ritim. Spatial ses world coordinate, mesafe ve kamera yönünden türetilir; pan/attenuation. Procedural müzik yalnızca sayı doldurmak için aynı loop'un pitch varyantı olamaz. Kalite kontrolü gerçek dinleme ve runtime audit ile yapılır; yapılamayan dinleme/cihaz testi açık raporlanır.

## 19. Teknik mimari ve performans

JavaScript ES Modules, Vite dev/build, Three.js WebGL, HTML/CSS/Canvas UI, JSON/data registries. Modüler kaynak + özel offline standalone packer; tüm gerekli runtime, Three.js ve assetler gömülür. Production HTML `file://` ile de mümkün olduğunca çalışır; dış CDN, fetch ile local JSON, import map, service worker veya ağ zorunluluğu yok. Build-time asset embedding ve classic inline bundle/IIFE veya eşdeğer file-safe paket. Kaynak modülleri korunur. HTTP üzerinde itch demo opsiyonel; dosya açma sınırlamalarında kullanıcıya dürüst yönlendirme. PlatformAdapter Android lifecycle/storage/billing/fullscreen gibi yetenekleri soyutlar; browser build native plugin gerektirmez.

| Authority / servis | Sorumluluk |
|---|---|
| App/SceneFlow, InputRouter | Navigation, context, input lock |
| RunState, ModeConfig | Aktif expedition domain ve mode |
| ContentDB, Localization | Sabit ID, veri şeması, TR/EN |
| DungeonGridService | Seed/topology/edge/room binding |
| PersistentRunScene/RenderBridge | Kamera, mesh, UI ve world presentation |
| CombatState/CombatService | Actor, card, effect, intent scheduler, lifecycle |
| Salvage/Inventory/Workshop | Part state, transaction, recipe/product |
| RewardAuthority | Exact-once reward ve completion ledger |
| ProgressionService | Meta, mastery, unlock, achievements |
| SaveManager/PlatformAdapter | A/B, migration, recovery, export/import, lifecycle |
| AudioManager/AssetRegistry | Ses/asset bankaları ve kaynak yönetimi |

Tek authority, tek effect resolver/scheduler/condition language; presentation RNG ayrı, gameplay state değişiklikleri merkezi komut/transaction. Content ID sabit, schema versioned, debug fixture production fallback değil. Runtime actor UID ve card instance UID content ID'den farklı. Render kaynakları dispose/pool edilir; material/texture reuse, instancing/atlas, culling, sınırlı dinamik ışık, gereksiz per-frame allocation yok. WebGL context loss/recovery veya açıklayıcı unsupported ekran. Arka planda render/audio durdur, resume'ta state doğrula.

| Grafik profili | Low | Medium | High |
|---|---|---|---|
| Texture hedefi | 512 px | 1024 px | 2048 px |
| Render scale | %75 | %85 | %100 |
| Dinamik gölge | Kapalı | Sınırlı | Açık (budget) |
| Partikül | Az | Orta | Yoğun |
| FPS hedefi | 30 | 60 | 60 |

Bunlar profil başlangıç hedefleridir, atlas boyutunun mutlak sınırı veya cihazda ölçülmüş FPS değildir. DPR clamp, otomatik/manuel kalite seçimi ve frame-time ölçümü; hedefte tutamayan cihazda kalite düşürme. Oyun mantığı FPS'ten bağımsız. Ölçülen cihaz, tarayıcı, resolution, FPS/frame-time, draw calls, memory ve yöntem raporlanır; emülasyon fiziksel telefon benchmark'ı değildir.

## 20. Advanced persistent save

IndexedDB ana backend, localStorage fallback; Android native backend ileride. Backend probe başarısızsa kullanıcıya uyarı, session çalışabilir ve save export sunulur; kayıt başarı mesajı gerçek write/validation sonrası. Browser file origin farklılıkları nedeniyle Export/Import ilk Phase'ten beri bulunur; sonraki HTML dosyasında otomatik taşıma garanti değildir. İki yuva A/B, monoton revision, schema/content version, checksum, payload; yeni slot yaz ve doğrula, eski geçerliyi koru. Load en yeni doğrulanmış revision, corruption'da eski slot; ikisi bozuksa açıklayıcı kurtarma/import/new profile seçimi. Migration ardışık, testli, destructive reset sessiz yapılmaz. Export insan tarafından taşınabilir JSON, import şema/invariant kontrolü ve açık replace onayı; invalid import mevcut save'i bozmaz.

Payload: meta profile, unlock, Workshop Level, mastery, stats, achievement/milestone ledgers, settings; active mode/seed/topology/room binding, player coordinate/facing/fog, completed/pending rooms, player HP/resources, deck/card instances, equipment/modules/consumables, inventory, combat actor/part/intent/action queue, draw/discard/exhaust, turn/phase, RNG states, pending reward/crafting context, completion flags/ledgers. Presentation animasyon state zorunlu değil; en son committed domain state'ten yeniden render edilir. Save timing: her güvenli gameplay commit, turn/action, traversal arrival, event, crafting/reward, biome/mode completion; pause/background best effort flush. Yarım kalan transaction ya tamamen vardır ya yoktur; ani kill en son doğrulanmış checkpoint'ten döner. Double reward veya duplicate attack yok. Browser storage silinmesi/uninstall durumuna karşı garanti verilemez; export hatırlatması.

## 21. Monetizasyon ve platform

Free Demo + One-Time Full Game Unlock. Demo: Tailor, Storage Halls, 8 normal, Toy Captain, Grand Toy Keeper, temel crafting, sınırsız tekrar; full: üç karakter, dört biome, 210 kart ve tüm içerik/meta/endgame. Demo erişim matrisi (hangi recipe/meta açılır) Phase 13'te kesinleştirilir; full satın almadan oyuncu ödeme duvarında state kaybetmez. Development standalone tamamen açık; sahte ödeme veya gerçek IAP zorunlu değil. Reklam, abonelik, enerji/bekleme, P2W yok. Android fiyat hedefi $5.99, değerlendirme $4.99–7.99; piyasa doğrulaması yapılmadı, bölgesel fiyatlandırma/yayın şartları release'te ayrıca kontrol edilir.

Android Capacitor, landscape, native save/lifecycle, APK test, AAB release, tek seferlik non-consumable full unlock ve restore purchase. Billing gerçek store test ortamında doğrulanana kadar stub entitlement yalnızca dev'de. Offline oyun için son doğrulanmış entitlement, restore/error/pending flow; güvenlik politikasını Phase 13 belirler. İmzalama/Play hesabı/ürün ID ve credentials geliştirici tarafından sağlanmadıkça signed production AAB ve gerçek satın alma doğrulaması garanti değil. Sonra itch.io browser demo, duruma göre PC input ve Electron/Steam; bunlar 13 Phase mobil teslimatını geciktirmez.

## 22. 13 Phase üretim planı

| Phase | Kapsam | Çıkış kriteri |
|---|---|---|
| 01 — 3D Dungeon Foundation | Three.js, real grid world, seeded graph, camera, mobile D-pad, minimap, hands, art baseline, save/QA/build | Telefon landscape gerçek keşif, loop/backtrack, save resume, offline |
| 02 — Tactical Combat Engine | Card/energy/turn/effect, actor slots, intent, HUD, Tailor starter, combat transition | Oynanabilir 1–3 primary savaş ve legal touch targeting |
| 03 — Salvage & Inventory | Part states, weakness, loot quality, 8-slot inventory, pending reward | Break/remove görsel ve domain uyumu, atomic loot |
| 04 — Storage Halls Complete | 8 normal, 16 encounters, Toy Captain, 4 support, Keeper, 6 event, cache/safe/workshop shell | Baştan sona B1, boss reward ve summary |
| 05 — Workshop & Crafting | 8 işlem, 60 blueprint/product, 30 module data; erişilebilir Tailor/common subset, inventory upgrade | Savaş→loot→craft→build döngüsü; ilerideki karakter içeriği bağlanabilir |
| 06 — Three Artisans | Clockmaker/Carver, Thread/Wind-Up/Sharpness, 210 kart, 9 loadout data, üç el/portrait | Üç karakterle B1, tüm kartların runtime contract testi |
| 07 — Assembly Floor | İkinci biome tüm içerik, Foreman, geçiş | İki biome kesintisiz expedition |
| 08 — Prototype Wing | Üçüncü biome tüm içerik, Architect | Üç biome, hidden intent/part mechanics |
| 09 — Making Room | Dördüncü biome tüm içerik, Making Machine, final | Dört biome tam campaign, summary |
| 10 — Meta Progression | Hub, Inspiration, mastery, research, upgrades, Codex, achievements, milestones | Kalıcı unlock/ödül exact-once; yeni run etkileri |
| 11 — Complete Endgame | Ascension 20, Endless, Boss Rush, Daily, 30 Trials | Tüm modlar gerçek win/fail/record ile çalışır |
| 12 — Production Polish | 20 müzik, ≥100 SFX, TR/EN, art, accessibility, balance, performance | Content audit, tüm campaign/mode QA, offline/mobile regression |
| 13 — Android Release Preparation | Capacitor, native storage, lifecycle, entitlement/demo, APK/AAB | Mevcut ortamda gerçek build/test; eksik hesap/cihaz/credential açık rapor |

Görsel, ses, localization, kayıt, test ve mobil standartları Phase 1'den itibaren uygulanır; Phase 12 yalnızca nihai kalite kontrolü ve eksik kapsam tamamlama. Phase 4 Workshop shell'dir; Phase 5'te gerçek crafting açılır. Phase 6'da tüm kartlar testli olmalı, ileriki biome veya unlock'a bağlanan içerik production şartları açılana kadar test/debug fixture ile sınanabilir; fixture production fallback değildir. Her Phase mevcut kaynak üstüne eklenir, yeniden yazılmaz. Otomatik testler başarılıysa her seferinde laptop manuel testi beklenmez; kullanıcı telefon testi yapabilir. Sonraki Phase kullanıcının talebiyle veya açıkça yetkilendirdiği yürütmede başlar; mevcut teslimatlar tamamlanmadan başarılı sayılmaz.

## 23. QA ve kabul

Her Phase: sürümlü standalone HTML, modüler source ZIP (build scripts, data, assets, lockfile, tests, docs), QA report, Phase report, gerçek runtime screenshot ve mümkünse video; exact paths. Source ZIP node_modules/secret gerektirmez, offline standalone bağımsız çalışır. Debug panel ayrı flag/profile; seed, teleport yalnız debug, enemy/card/item injection, part state, FPS/draw calls, save test. Debug state gerçek profile/achievement/entitlement'a sızmaz.

Test katmanları: unit (RNG, grid, combat math, transactions), integration (room→combat→reward→world, save/restore), deterministic seed+command replay, content schema/references/TR-EN audit, browser (landscape pointer input, touch emulation, no console errors, reload/background, network disabled, `file://` ve HTTP), screenshots. Mobil viewport örnekleri 640×360, 844×390, 960×432 CSS px; landscape safe area ve card hitboxes, modal clipping. Fiziksel cihaz testi mümkün değilse açıkça not edilir. Önceki phase regression suite her seferinde çalışır. Final audit: 210 unique card, 68 enemy/support, 84 encounter, 36 event, 100 decor, 60/60/30 craft, meta, 5 mode, 20 music/100+ SFX; exact ID counts + gerçek runtime reachability.

Başarı kriteri: sabit ellerle fiziksel koridor, doğal parallax ve dönüş, seed/topology tutarlılığı → düşman yaklaşımı → kart/part seçimi → doğru feedback → kaliteli salvage → atomic reward → gerçek Workshop üretimi → aynı dünyaya dönüş → dört biome/son boss → kalıcı gelişim → tekrar oynanabilir modlar. Telefon ekranında okunabilir, kesintiye dayanıklı, offline çalışır. Placeholder, sahte progress, sahte screenshot, test edilmemiş özelliği test edilmiş gibi raporlama kabul edilmez.

## Ek A — Korunan canonical Godot GDD kontratları

Aşağıdaki bölümler eski GDD v1.0'dan alınmıştır. Mobil v2 kararları platform, kapsam, UI, inventory genişletme, Workshop ve tam run progression bakımından önceliklidir. Buradaki Storage Halls sayısal combat/event kuralları normal zorlukta canonical başlangıç değerleridir. `decoration` → `Ornament` alias'ı uygulanır; eski vertical slice shell ve completion sınırları yalnızca ilgili Phase için geçerlidir. 


### v1.0 §15 — Storage Halls — Normal Düşmanlar

Production normal enemy seti:

| Enemy | HP | Temel kimlik |
|---|---:|---|
| Patched Rabbit | 32 | Hızlı patchwork saldırgan |
| Wooden Sentry | 38 | Defansif ahşap nöbetçi |
| Tin Mouse | 24 | Hafif metal tehdit |
| Button-Eyed Doll | 34 | Dikiş/oyuncak temalı düşman |
| Block Caterpillar | 42 | Daha dayanıklı gövde |
| Wind-up Duck | 36 | Kurmalı mekanik saldırgan |
| Plush Bear | 52 | Yüksek dayanıklılık |
| Toy Box Mimic | 44 | Sürpriz tehdit |

Storage Halls’ta **16 normal encounter** bulunur ve early/mid/late dağılımı kullanılır.


### v1.0 §16 — Storage Halls — Elite

#### Toy Captain

- HP: **86**
- Starting Block: **8**
- Support limit: **2**

Targetable parçalar:

- Command Drum
- Tin Sword
- Rank Badge

##### Özel davranış
**Command:** 12 direct damage uygular; ardından mevcut support’lara normal turn/counter tüketmeden immediate ally action yaptırır.

**Summon Tin Recruit:** support çağırır.

##### Tin Recruit
- HP: 14
- Attack: 4
- Her ikinci normal scheduled turn’de Captain’a 3 Block
- support_only
- non-primary
- bağımsız loot yok


### v1.0 §17 — Storage Halls — Boss Supports

Grand Toy Keeper için support seti:

##### Lost Tinling
- HP 12
- 3×2 attack
- aktif boss/ally part’ını 1 repair eder

##### Lost Blockling
- HP 18
- boss/ally’ye 5 Block
- doğrudan attack yok

##### Lost Plush
- HP 16
- attack 5
- ilk defeat’inde boss/ally’ye 3 Block verir

Tümü:
- support-only
- non-primary
- bağımsız reward/loot yok
- boss/scripted/summoned_support context’lerinde kullanılır


### v1.0 §18 — Grand Toy Keeper Boss

#### Genel
- HP: **220**
- Starting Block: **15**
- Phase 2: **%50 HP ve altı**
- Collection: **0 / 6**
- Support cap: **2**

#### Parçalar

##### Sorting Claw
- Durability 12
- Dismantle 10
- Weak: Impact
- Broken: Claw damage -4
- Removed: Claw disabled

##### Collection Drawer
- Durability 14
- Dismantle 12
- Weak: Mechanical
- Active: +2 Collection
- Broken: +1 Collection
- Removed: Collection generation disabled, max 6→4 ve clamp

##### Bell Collar
- Durability 8
- Dismantle 11
- Weak: Impact
- Active summon cooldown 3
- Broken cooldown 4
- Removed: summon disabled

##### Making Core
- Durability 16
- Dismantle 14
- Weak: Mechanical
- Broken: Perfect Order damage 16
- Removed: Prepare / Execute disabled, ilgili flag temizlenir

#### Bell summon cycle
Tinling → Blockling → Plush. Yaşayan duplicate varsa skip edilir. Maksimum 2 support.

#### Phase 1 önceliği
1. Bell summon uygunsa
2. Drawer her ikinci boss turn
3. Claw fallback

#### Phase 2 önceliği
1. Perfect Order Execute
2. Effective max Collection’da Prepare
3. Reassemble cooldown 3
4. Support Absorb cooldown 2
5. Multi-hit fallback

#### Support Absorb
Bir sonraki normal boss turn’e kadar tek full-instance body damage intercept sağlar. Öncelik:
Blockling → Plush → Tinling.

#### Reassemble
En düşük HP oranına sahip active part’a 3 repair + Collection 1.

#### Boss loot
- Sorting broken: 1 damaged metal
- Sorting removed: 2 intact metal + 1 mechanism
- Drawer broken: 1 damaged wood
- Drawer removed: 2 intact wood + 1 decoration
- Bell broken: 1 damaged metal
- Bell removed: 1 intact metal + 1 decoration
- Core broken: 1 damaged mechanism
- Core removed: 2 intact mechanism + 1 decoration

#### Boss reward
- mevcut karakter havuzundan 3 kart teklifi, 1 seçim
- mechanism 2
- wood 1
- decoration 1
- blueprint/unlock yok

Completion flag: `storage_halls_complete`  
Next metadata: `assembly_floor`  
`auto_transition = false`


### v1.0 §19 — Non-Combat Rooms

Storage Halls production non-combat seti:

#### 19.1 Material Cache
Weighted deterministic reward:

| Material | Miktar | Ağırlık |
|---|---:|---:|
| Cloth | 2 | 3 |
| Stuffing | 2 | 3 |
| Wood | 2 | 3 |
| Metal | 2 | 3 |
| Mechanism | 1 | 1 |
| Ornament | 1 | 1 |

Toplam ağırlık: 14. Scrap yok.

Inventory reward’un tamamını kabul edemiyorsa hiçbir şey eklenmez; reward pending kalır. Partial insertion yoktur.

#### 19.2 Safe Room
Rest:
- `floor(MaxHP × 0.20)`
- minimum 1
- MaxHP clamp
- bir successful use
- full HP’de disabled ve kullanım hakkı tüketilmez

#### 19.3 Jammed Drawer
**Pry It Open:** 6 nonlethal HP loss + 1 Mechanism  
**Leave It:** no-op valid resolution

Material reward sığmıyorsa HP loss da uygulanmaz; transaction pending kalır.

#### 19.4 Soft Nest
**Rest in the Nest:** `floor(MaxHP × 0.12)`, minimum 1  
**Salvage the Fabric:** 1 Cloth + 1 Stuffing atomic reward

#### 19.5 Faded Music Box
**Keep the Ornament:** 1 Ornament  
**Strip the Mechanism:** 1 Metal + 1 Mechanism + 4 nonlethal HP loss

#### 19.6 Workshop
Vertical slice’ta production shell’dir:
- inventory snapshot gösterir
- revisitable
- tile exhausted olmaz
- crafting / dismantle / upgrade henüz açık değildir


### v1.0 §33 — Generic Combat Contracts

Mevcut reusable combat altyapısı:

##### U1
Support/resource/lifecycle

##### U2
Stored cards, disruption, hidden intent, inventory locks, support absorb, part replacement, durability swap, boss phases, collection/order, boss reward

##### U3
CardInstance cost modifiers, draw lifecycle, play capture, timed stored release, Block bypass, part override, cumulative HP-loss/Rage, context restrictions

##### U4
Immediate ally action dispatch: deterministic ally snapshot, normal turn/counter tüketmeden action, target revalidation, recursion guards

##### U5
Dynamic summon sequence, ally-match requirements, phase requirements, scheduled-turn modulo, damaged-active-part requirements, temporary action interceptors, dynamic resource max, actor flags, resource-at-effective-max requirements


## Ek B — Uygulama varsayımları ve açık tasarım işleri

Aşağıdakiler eski GDD'nin ayrıntılandırmadığı, 18 kararın uygulanabilmesi için önerilen bağlayıcı olmayan başlangıç varsayımlarıdır. Opus bunları ilgili Phase'te tutarlı biçimde somutlaştırır ve Phase Report'ta belirtir; ana tasarım kararlarını değiştirmez.

- Hand cap nedeniyle çekilemeyen kart draw pile'da kalır; End Turn'de retain dışı kartlar discard edilir. Özel lifecycle override'ları açık veri ile.
- Başlangıç HP, starter kart değerleri, karakter resource cap/reset, rarity oranları, part dismantle formülü ve normal part listeleri eski dosyada eksik; dengeli data tasarlanıp test edilir.
- Material Cache, kalitesi belirtilmeyen canonical ödüller ve boss base reward için Intact başlangıç kalitesi önerilir. Pristine ödüller açık koşulla.
- Ekipman durability yalnızca tanımlı olaylarla düşer; Repair anlamlı fakat zorunlu sürekli vergi haline gelmez. Upgrade sınırı, bound card lifecycle, unequipped equipment storage ve dismantle dönüşleri Phase 5'te tanımlanır.
- Biome geçişinde heal floor, önceki biome'a dönüş yok; aynı biome geri dönüş korunur. Boss victory ve final meta payout ayrı ledger.
- Support cap diğer boss'larda başlangıç 2; spawn/queue/slot kuralları mobil okunabilirlik için.
- 60 araştırma ile 60 blueprint bire bir; run discovery ve kalıcı research birbirinden ayrı. Demo temel crafting kapsamı, kesin fiyat ve store compliance Phase 13.
- Ascension kalan eşikler, 30 trial, event dalları, bütün yeni biome düşmanları, exact tarifler ve 210 kartın bireysel tabloları authoring işi; bu GDD bunların tamamının hazır olduğunu iddia etmez.
- Bu GDD ile birlikte verilen Claude Opus Master Development Prompt uygulama süreci, teslimat ve QA için eşlik eden belgedir.
