# Ek A (canonical) ve Ek B (varsayım) kaydı — Phase 01 itibarıyla

Kaynak: `docs/The_Forgotten_Workshop_Master_GDD_v2.0.md`. Bu dosya, GDD'den koda taşınacak kuralların
izlenebilir kaydıdır; her satırın hangi phase'te uygulanacağı belirtilmiştir. Phase 01'de yalnızca
keşif/dünya/kayıt ile ilgili kısımlar uygulanmıştır.

## Ek A — korunan canonical kurallar (değiştirilmeyecek)

| Kural | Değer | Phase | Phase 01 durumu |
|---|---|---|---|
| Storage Halls normal düşmanlar | Patched Rabbit 32, Wooden Sentry 38, Tin Mouse 24, Button-Eyed Doll 34, Block Caterpillar 42, Wind-up Duck 36, Plush Bear 52, Toy Box Mimic 44 | 04 | kayıtlı; combat odaları early/mid/late tier ile bağlanmış |
| Storage Halls encounter | 16 normal encounter, early/mid/late | 04 | generator tier'ları üretir |
| Toy Captain (elite) | HP 86, Block 8, support limit 2; parçalar Command Drum / Tin Sword / Rank Badge; Command 12 direct + immediate ally action; Summon Tin Recruit | 04 | `elite` oda kotası 1 |
| Tin Recruit | HP 14, Atk 4, her 2. normal turda Captain'a 3 Block, support_only, non-primary, loot yok | 04 | — |
| Lost Tinling / Blockling / Plush | 12 HP 3×2 + 1 part repair / 18 HP 5 Block / 16 HP atk 5 + ilk defeat 3 Block; support-only, loot yok | 04 | — |
| Grand Toy Keeper | HP 220, Block 15, Phase 2 ≤%50, Collection 0/6, support cap 2 | 04 | Boss odası tek girişli, kapısı `sealed` (opensInPhase 4) |
| Keeper parçaları | Sorting Claw 12/10 Impact; Collection Drawer 14/12 Mechanical; Bell Collar 8/11 Impact; Making Core 16/14 Mechanical + broken/removed etkileri | 04 | — |
| Bell summon | Tinling → Blockling → Plush, yaşayan duplicate skip, max 2 | 04 | — |
| Öncelikler | P1: summon > drawer (her 2. tur) > claw; P2: Execute > Prepare > Reassemble cd3 > Absorb cd2 > multi-hit | 04 | — |
| Absorb / Reassemble | Blockling → Plush → Tinling intercept; en düşük HP oranlı aktif parçaya 3 repair + Collection 1 | 04 | — |
| Boss loot & reward | parça loot tablosu; 3 kart teklifi + mechanism 2, wood 1, ornament 1; blueprint yok | 03/04 | — |
| Completion | `storage_halls_complete`, next `assembly_floor`, `auto_transition=false` | 04 | Phase 01 hedefi ayrı: `p01_reach_keeper_gate` (run zaferi değil) |
| Material Cache | Cloth/Stuffing/Wood/Metal 2× (w3), Mechanism/Ornament 1× (w1), toplam ağırlık 14, partial insert yok | 03/04 | `cache` kotası 3 |
| Safe Room | floor(MaxHP×0.20) min 1, clamp, full HP'de kullanılamaz/harcanmaz | 04 | `safe` kotası 2 |
| Event'ler | Jammed Drawer, Soft Nest, Faded Music Box (değerleriyle) + 3 yeni | 04 | `event` kotası 2 |
| Workshop | revisitable shell (Phase 04), gerçek crafting Phase 05 | 04/05 | `workshop` kotası 2 |
| Generic contracts U1–U5 | tek resolver/scheduler | 02+ | GameController komut hattı genişletilecek |
| `decoration` alias | → `Ornament` | 03 | save migration 0→1 alias'ı uyguluyor (testli) |

## Ek B — uygulama varsayımları (Phase 01'de alınan kararlar dahil)

| Konu | Karar | Gerekçe |
|---|---|---|
| Tailor başlangıç HP | 72 (domain değeri, HUD gerçek değeri gösterir) | Ek B: starter değerleri yeni üretilecek; Phase 02'de combat dengesiyle doğrulanacak |
| Tile ölçüsü | 4 m kare, duvar 3.2 m, göz 1.55 m, kapı 2.0×2.4 m | okunabilir koridor + kapı eşiği; mobil FOV ile dengeli |
| FOV | ~96° yatay hedef, dikey 50–72° clamp | 16:9–22:9 arası aynı his |
| Hareket süresi | ileri 0.44 s, geri 0.50 s, dönüş 0.34 s (animSpeed ile bölünür) | hızlı ama okunur; domain anında commit |
| Basılı tutma | sadece ileri/geri zincirlenir (zincirde ease-in kaldırılır) | dönüşlerin tekrarlanması yön kaybettiriyor |
| Çoklu dokunma | animasyon sırasında hareket komutları tüketilir ve yok sayılır (buffer yok) | "hareket komutları birden çok kez çalışmaz" |
| Fog | mevcut karo + açık komşular + bakılan yönde 4 karo görüş hattı | minimap okunabilirliği |
| Boss kapısı | Phase 01'de `sealed`; etkileşim keşif hedefini exact-once kaydeder | Phase 04'e kadar sahte boss sonucu yok |
| Oda içerikleri | combat/cache/safe/event/elite/workshop odaları fiziksel ve keşfedilebilir; içerik "Phase 0X ile gelecek" olarak açıkça kilitli | sahte sonuç yasağı |
| Biome generator B1 | 9×9 grid, ana yol 13–17, toplam 40–50 karo, 2–3 loop (graph mesafesi ≥4), ≥3 dead end, quota GDD tablosu | 15–25 dk hedef süre için yeterli alan |
| Kayıt sıklığı | her domain commit (varış, dönüş, etkileşim, ayar, yeni run); coalesced ve seri | Phase 1'den itibaren checkpoint kuralı |
| Dil | ilk açılışta cihaz dili (tr* → TR, aksi EN) | |
| Kalite profilleri | Low 512 yüzey/1024 atlas/%75/30 fps; Medium 1024/2048/%85/60; High 1024/2048/%100/60 | atlas 36 sprite taşıdığı için atlas boyutu yüzey hedefinden büyük tutuldu |
| Auto kalite | Medium ile başlar; 240 kare sonra ortalama >26 ms ise render ölçeği 0.7'ye iner | ölçüm tabanlı |
| Dekor | Phase 01: 18 Storage Halls dekor tipi (hedef 25 Phase 04) | prompt: "25-decor nihai B1 hedefini Phase 4'te tamamla" |
| npm | `.npmrc` `legacy-peer-deps=true` | npm 10.9 arborist peer-set hatası (`edgesOut` null) — sürümler yine de sabit |

## Phase 02 kararları (Ek B somutlaştırması)

| Konu | Karar |
|---|---|
| Thread | Savaş başı 1, üst sınır 5, savaş bitince sıfırlanır; kartlar `threadCost` veya `spendThread` ile harcar |
| Starter deste | Kırpma×4 (1E, 6 Kesme), Yama×4 (1E, 5 Blok), Teyel Dikişi (1E, 5 Kesme + 1 İplik), Dikiş Bebeği (1E + 1 İplik) |
| Dikiş Bebeği | 8 Can, en fazla 1; bloğu geçen saldırı hasarının %50'sini (aşağı yuvarla, Canı kadar) üstlenir; tur sonunda öndeki düşmana 3 Kesme; yeniden çağrılırsa tam onarılır |
| Block | Oyuncu Bloğu oyuncu turu başında, düşman Bloğu düşman turu başında temizlenir |
| Hasar sırası | taban + Gergin → ×0.75 Gevşek (aşağı) → ×1.5 Yıpranmış (aşağı) → Blok → yardımcı payı → Can → Kıymık dikeni (saldırı sayılmaz) |
| El sınırı | 10; çekilemeyen kart çekme destesinde kalır (Ek B) |
| Intent | Gösterilen hasar, düşmanın aksiyon anındaki gerçek hasarıdır (sıradaki önceki düşmanların oyuncuya uygulayacağı statüler dahil) |
| Düşman bloğu | Düşmanın kendi turu başında temizlenir; böylece savunma hamlesi oyuncunun sonraki turunda etkili olur |
| Ödül | Seçilebilir 3 farklı kart; ağırlık yaygın 3, nadir 1; seed + oda kimliğinden türetilir; Status/Curse havuza girmez |
| Yenilgi | Can 0 aynı çözüm döngüsünde yenilgi; ödül yok, oda temizlenmez, run `defeated`, Devam Et sunulmaz |
| Savaş kamerası | Kapıdan 0.4 m içeride, göz 0.95 m (diz çökmüş), −0.12 rad eğim; düşman hattı oda merkezinin 1.6 m ötesinde |

## Phase 03 kararları (Ek B somutlaştırması)

| Konu | Karar |
|---|---|
| El | Kart oynanınca el doldurulmaz; tur başında 5 (+/− sonraki tur modifikatörü, en az 0) çekilir; el sınırı 10, çekilemeyen kart çekme destesinde kalır; ele eklenmek istenen kart el doluysa ıskartaya gider (asla kaybolmaz) |
| Innate | Açılış elinde garanti: innate kartlar deste sırasıyla çekme destesinin üstüne konur; açılış çekişi `min(10, max(5, innate sayısı))` |
| Retain / Ethereal | Tur sonu önceliği Ethereal > Retain > ıskarta. Retain kart elde kalır ve normal çekiş yine yapılır |
| Temporary | Savaşa özgü kopya; `run.deck`'e girmez; oynanınca tükenir |
| Maliyet modifikatörü | `tempCostMod` her tur başında sıfırlanır; `costMod` kalıcıdır; maliyet 0'ın altına inmez |
| Hedef sınıfları | enemy (gövde), part (parça), enemy_or_part, self, all_enemies, random_enemy, none; self/hedefsiz kartlar oyun bölgesine bırakılır |
| Parça hasarı | taban + Gergin → ×0.75 Gevşek → zayıflık ×1.25 (aşağı, yalnız parça hasarına) → Açıkta ×1.5 (aşağı, tüketilir). Kırık parça 0 alır. Gövde Canı ve parça dayanıklılığı ayrıdır |
| Söküm | ilerleme += miktar + Gevşek; Açıkta ×1.5; Sabitlenmiş bir denemeyi tamamen boşa çıkarır; kırık parça sökülebilir; söküm terminaldir |
| Loot | Gövde öldürme: düşman tablosu; kırık parça: Damaged; sökülmüş parça: Intact; Pristine yalnızca Açıkta iken sökülen ve hiç kırılmamış parça. Loot parçanın SON durumundan bir kez hesaplanır (çift loot yok) |
| Savaş ganimeti | Yalnızca zaferde ledger'a yazılır; yenilgide hiç loot yok. Önce materyal ekranı (Hepsini al / Sonraya bırak), sonra kart ödülü. Alınmayan materyaller bekleyen loot olur, karo tamamlanması ayrıdır |
| Envanter | 8 slot (12/16/20/24 ileride), yığın 20, önce mevcut yığınlar, sonra en düşük boş slot; paket tamamen sığmazsa hiçbir şey eklenmez; atma onaylı; depo yok |
| Material Cache | GDD tablosu (ağırlık 3/3/3/3/1/1 = 14, 1 çekiliş), kalite Intact (GDD kaliteyi belirtmiyor — varsayım), seed + oda kimliğinden ilk açılışta bağlanır, yeniden zarlanmaz; doluysa sandık açık/bekler halde kalır, ancak başarılı alımdan sonra tükenir |
| Kayıt | Şema 3; 2→3 migrasyonu envanter/bekleyen loot/sandıkları ekler, aktif Phase 02 savaşına tam dayanıklılıkta parçalar, `nextTurn`, kart RNG akışı ekler ve bekleyen kart ödülünü "materyal yok" kaydına çevirir. Sürükleme durumu asla kaydedilmez |

## Phase 04 kararları (Ek B somutlaştırması)

| Konu | Karar |
|---|---|
| Canonical değerler | Ek A §16–19 / §33 değerleri (5 yeni düşman HP'si, Toy Captain, Tin Recruit, Grand Toy Keeper, 4 parça, 3 destek, Collection, faz eşiği, Perfect Order, Reassemble, Support Absorb, Safe Room %20, boss ödülü) aynen uygulandı ve unit testlerle sabitlendi; hiçbiri denge için değiştirilmedi |
| Kapı kuralı | Keeper's Gate yalnızca Toy Captain (elite) yenilince açılır. Phase 01'deki "kapıya ulaş" hedefi artık sadece keşif kaydıdır, asla zafer sayılmaz. Biyom tamamlanması = Keeper'ın yenilmesi + boss ödülünün işlenmesi |
| Terzi Canı | 72 → 80 (GDD canonical bir Terzi Canı vermiyor; tam biyom simülasyonunda 72 ile hiçbir strateji boss'a ulaşamadı) |
| Yazarlık değerleri | GDD'nin sayı vermediği düşman hamle hasarları ve bekleme süreleri simülasyonla ayarlandı; liste Balance Report §5'te |
| Destek aktörleri | support_only; loot, kart ödülü ve tamamlanma sayımı yok; zaferde sahneden çekilir; ilk turlarında plan yapmaz (justSummoned) |
| Command | Captain'in 12 hasarından sonra yaşayan müttefikler hemen hareket eder: tur/cooldown/sayaç tüketmez, niyet yeniden doğrulanır, iç içe Command yok, oyuncu ölürse durur |
| Faz geçişi | ≤%50'de tam bir kez; kayıt/yükleme yeniden tetiklemez (aktör üzerinde saklanır) |
| Cache / olay kalitesi | GDD kaliteyi belirtmediği için Material Cache ve olay ödülleri Intact (olaylardaki tek tük Damaged satırlar veri dosyasında açık) |
| Olaylar | Kanonik 3 olay (Jammed Drawer, Soft Nest, Faded Music Box) + 3 özgün olay. Bağlama: seed'e göre tüm olay odaları için tekrarsız çekiliş. Seçim atomik ve tek sefer; Çanta doluysa hiçbir şey uygulanmaz, seçim beklemede kalır |
| Safe Room | İyileşme max(1, floor(MaxHP×0.20)), eksik Can ile sınırlı; tam Canda buton kapalı ve oda tüketilmez; tek kullanım |
| Kayıt | Şema 4; 3→4 migrasyonu: topoloji korunur, eski kapı hedefi zafer sayılmaz, aktif savaş aktörlerine nötr genel alanlar (kaynak/bekleme/bayrak/faz) eklenir |
