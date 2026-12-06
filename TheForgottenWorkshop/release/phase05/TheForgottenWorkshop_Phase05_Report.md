# The Forgotten Workshop — Phase 05 Development Report

**Phase 05 — Workshop, Crafting, Salvage UX & Game Feel Upgrade** · build v0.5.0 · content p05.1 · 2026-12-06
**Durum / Status:** COMPLETE — all automated gates green

## 1. Özet

Phase 05, v0.4.0'ın üzerine kuruldu; proje sıfırdan yazılmadı. Phase 01–04'te gelen her şey korunuyor:
- 3D koridor ve seed üretimi; tek GameController, tek EffectResolver, tek RewardAuthority ve tek RNG ağacı.
- Düşman Parça Sistemi bütünüyle yerinde:
  - Gövde HP'si ile parça dayanıklılığı birbirinden bağımsız; Dismantle Resistance duruyor.
  - Gövde ve parça hedeflemesi elle yapılıyor.
  - Parça durumları Active/Broken/Removed, koşulları Exposed/Loose/Secured.
  - Hasar türleri Cut/Impact/Mechanical/Neutral; zayıflıklar geçerli.
  - Parçaya bağlı davranış ve son duruma göre salvage çalışıyor.
- Gövde hasarı ile parça hasarı otomatik birleşmiyor; HP eşiğiyle parça kırılması yok.
- Storage Halls'un 16 encounter'ı, Toy Captain ve iki fazlı Grand Toy Keeper aynen duruyor.

Workshop artık oynanabilir bir ekonomi:
- **Salvage → materyal → Blueprint/Recipe → ürün/modül → ekipman ve kart gücü → bir sonraki savaş** döngüsü kapanıyor.
- Yeni ekipman, savaşa merkezî pipeline üzerinden giriyor; paralel bir combat resolver yok.

Standalone dosya 1209 KiB.

Test özeti: unit/integration 180/180 passed (exit 0) · tarayıcı 79/79 scenarios, 731/731 checks · generator 120 seeds, 0 failed.

## 2. Çalışma paketleri

| Paket | Kapsam | Durum |
|---|---|---|
| A — Salvage onboarding | 3 adımlı koç; yalnız gerçekleşen olaylarla ilerler; atlanabilir; profilde saklanır; Yardım'dan tekrar açılır | Oynanabilir, tarayıcıda test edildi |
| B — Hedefleme, akıllı önizleme, oyun hissi | 3D hedef durumları, gövde/parça önizlemesi, hasar türü efektleri ve tepkiler | Oynanabilir; 3 viewport'ta test edildi |
| C — Dolaşım | Basılı tutarak yürüme koruması, hız profilleri, fiziksel dönüş, oda ışığı kimliği | Oynanabilir |
| D–I — Workshop | 8 sekme: craft, upgrade, modules, dismantle, inventory, repair, convert, cards. Ekipman ve modüller, materyal seçimi, kart yükseltme, Bound Card, recipe takibi | Oynanabilir |
| J — Kaynağa göre ödül ekranı | Standart / kırık / sökülmüş / Precision Salvage grupları; takip edilen ve üretilebilir özet; ilerleme şeridi | Oynanabilir |
| K — Gizli seed ve asset metadata | Normal arayüzde seed yok. 226 kayıtlı asset manifesti | Tamam |
| L — Denge | 25 Workshop'lu bot koşusu + 25 kontrol koşusu; Phase 04 ile karşılaştırma | Tamam; risk raporlandı (§9) |

## 3. Değişen ve yeni modüller

- **Yeni:**
  - `src/workshop/workshopData.js`, `workshopService.js`, `materialAlloc.js`, `equipmentRules.js`
  - `src/ui/workshopView.js`, `smartPreviewView.js`, `salvageTutorial.js`
  - `src/combat/smartPreview.js`, `src/dungeon/walkGuard.js`, `src/core/visibility.js`
  - `assets/assetManifest.js`, `assets/generators/workshopIcons.js`
  - `data/workshop/*.json` (blueprints, recipes, products, modules, planned, rules), `data/cards/crafted.json`
  - `data/loc/workshop.{tr,en}.json`
- **Değişen:**
  - `src/core/commands.js`: `CMD.WORKSHOP` ve `CMD.USE_CONSUMABLE` eklendi.
  - `combatService.js` / `effectResolver.js`: ekipman modifikatörleri merkezî pipeline'a bağlandı.
  - `rewardAuthority.js`: ödüller kaynağa göre gruplanıyor; Blueprint keşfi eklendi.
  - `runState.js`, `save/migrations.js`: schema 5.
  - `save/profile.js`: tutorial ve codex kayıtları.
  - `ui/combatHud.js`, `cardGesture.js`: hedef durumları; bırakma önizlenen hedefi işliyor.
  - `rendering/renderBridge.js`: adım profilleri, dönüş pivotu ve oda ışığı.
  - `rendering/actorStage.js`: siluet ve parça maskeleri, tür tepkileri.
  - `ui/hud.js`: yürüme duruş ipucu, takip edilen recipe, ilerleme şeridi.
  - `ui/inventoryView.js`: Ekipman sekmesi.
  - `ui/roomViews.js`: ödül grupları.
  - `audio/bank.js`: Workshop ses aileleri.
  - `contentValidator.js`: Workshop referansları ve oda ambiyansı denetleniyor.

## 4. Sayılar

| Öğe | Phase 05 | Tam oyun hedefi |
|---|---|---|
| Blueprint / Recipe / Ürün | 30 / 30 / 30 (23 ekipman, 7 sarf; 15 Terzi, 15 ortak) | 60 |
| Modül | 16 (planlı 14) | 30 |
| Bound Card (üretilmiş kart) | 6 | 30 crafted |
| Workshop slotları | ekipman 3 · modül 3 · sarf 3 · raf 6 | — |
| Çanta genişletme | 12 → 16 → 20 → 24 | — |
| Dönüştürme | 3 Damaged → 1 Intact, 3 Intact → 1 Pristine | — |
| Asset manifest kaydı | 226 (tamamı prosedürel yer tutucu) | Phase 12 nihai sanat |

**Kart ve Bound Card hesabı** (`validate:content` çıktısı, QA raporu §2):
- 43 temel tanım: 34 toplanabilir Terzi kartı, 6 crafted/Bound Card, 2 durum/lanet ve 1 token.
- Ödül havuzunda 29 kart var: 18 common, 10 uncommon, 1 rare.
- 40 yükseltme varyantı var.
- Bound Card nasıl çalışır:
  - Ürün kuşanılıyken desteye girer, çıkarıldığında ayrılır; aynı kart iki kez eklenmez.
  - Yükseltmesi ürünün üzerinde saklanır.
  - Bütünlük denetimi, kuşanılmış ürünü olmayan bir Bound Card'ı hata sayar.
- Kart yükseltmenin materyal türü kart tipine göre belirlenir: saldırı → metal, beceri → kumaş, güç → süs.

## 5. Oyun hissi ve hedefleme (B)

- **Hedef durumları:** Sürükleme sırasında yalnız doğrulanmış hedefler yanar.
  - Gövde siluet kenarıyla, parça yalnızca kendi katman maskesiyle gösterilir.
  - Hedef durumu eligible, hover, selected, invalid veya committed olur.
- **Akıllı önizleme:** Önizleme, kartı derin bir kopya üzerinde gerçek resolver'dan geçirir; durumu değiştirmez ve RNG kullanmaz.
  - Gövde için: HP önce→sonra, Block emilimi, öldürücü vuruş, Quick Kill.
  - Parça için: dayanıklılık ve söküm ilerlemesi, kırılma/sökülme sonucu.
  - Parça kırılır ya da sökülürse düşman davranışında neyin değişeceğini veriden gösterir (hamle kapanır, hasar düşer, bekleme süresi değişir).
  - Ganimet, Pristine kuralı ve takip edilen recipe satırı da önizlemede yer alır.
- **Önizleme = sonuç:** 844×390 ve 880×360'ta önizleme ile işlenen hedef farklı çıkıyordu; bu hata bulundu ve düzeltildi. Kök neden iki parçalıydı:
  - Gövde üzerinde beklerken açılan parça listesi, ekran kenarına sıkışınca hedeflenen gövdenin üstüne yerleşiyordu.
  - Bırakma anında hedef yeniden hesaplanıyordu.

  Düzeltmeden sonra:
  - Parmak yerinde bırakıldığında, önizlemede gösterilen hedef işlenir.
  - Parça listesi, hedeflenen düşmanın siluetini kapatacak bir yere hiçbir zaman yerleştirilmez.
  - Bunu doğrulayan bir unit test eklendi.
- **Hasar türü geri bildirimi:**
  - Cut: kesik/makas izi.
  - Impact: geri itilme.
  - Mechanical: titreşim.
  - Block emilimi, parçaya özgü vuruş ve kırılma kırıntıları.
  - Tepkiyi yalnızca vurulan düşman verir. Yalnız parçaya vuruş gövde HP'sini değiştirmez.

## 6. Dolaşım (C)

- **Basılı tutarak yürüme**, aşağıdakilerden birine gelince bir sonraki adımdan *önce* durur. Ekranda nedenini söyleyen bir ipucu çıkar.
  - çatal
  - kullanılabilir bir oda
  - önde çözülmemiş bir savaş
  - mühürlü kapı
  - koridor dönemeci (sola/sağa)
  - çıkmaz
  - modal pencere
  - parmağın kaldırılması
- Çatallarda her çıkış için rota ipucu gösterilir. İpucu yalnız görülmüş veya ziyaret edilmiş bilgiyi kullanır; görülmemiş odaları açık etmez.
- **Hız profili:** ilk adım hızlanır, ara adımlar sabit hızla akar, duruştan önceki adım yavaşlar. Parmak kalkınca adım yumuşakça tamamlanır.
- **Fiziksel dönüş:** pivot ve hafif bir kamera eğilmesi eklendi.
- **Oda kimliği:** her oda türünün ışık rengi, yoğunluğu ve sis karışımı veri olarak tanımlı (`room_kinds.json` → `ambience`) ve validator tarafından denetleniyor.

## 7. Gizli seed (K)

- Normal "Yeni Sefer" penceresinde seed alanı yok; seed yalnızca içeride üretilip kayıtta saklanıyor.
- Duraklat menüsünde ve görünen arayüzde seed metni geçmiyor; bu tarayıcıda doğrulandı.
- Seed yalnızca `?qa=1` QA/debug profilinde görünüyor.

## 8. Kayıt göçü (schema 4 → 5)

**Politika: hiçbir şey bedava verilmez.**
- Koşuya boş bir Workshop durumu eklenir. Bu durum yalnızca karakterin başlangıç Blueprint'lerini içerir; her yeni koşu da aynı setle başlar.
- Ürün, modül, sarf malzemesi ya da materyal eklenmez.
- Max HP'ye açık bir taban değer yazılır; HP değişmez.
- Aktif bir savaş varsa boş bir ekipman snapshot'ı alır.
- Profile boş tutorial ve codex kayıtları eklenir.

Phase 04'te boss savaşının ortasında alınmış gerçek bir export (`tests/fixtures/save_phase04_boss_export.json`) tarayıcıda içe aktarıldı:
- schema 5'e taşındı ve savaş kaldığı yerden sürdü;
- bedava ekipman, materyal ya da tamamlanmış Blueprint gelmedi.

## 9. Denge ve Phase 04 karşılaştırması (L)

Her stratejiyle 5 koşu yapıldı, yani 25 koşu. Botlar yalnız GameController komutlarını kullandı ve gerçek Workshop işlemlerini kendi salvage'larıyla yaptı. Debug HP, bedava materyal, sınırsız enerji ya da sahte ekipman yok.

| Strateji | Tamamlama | Elite zaferi | Boss'a ulaşma | Boss zaferi |
|---|---|---|---|---|
| body_rush | 100% | 100% | 100% | 100% |
| defensive | 100% | 100% | 100% | 100% |
| selective_part_break | 80% | 100% | 80% | 100% |
| selective_dismantle | 60% | 100% | 60% | 100% |
| adaptive_hybrid | 80% | 100% | 80% | 100% |

Tamamlama oranları: Workshop'lu · aynı seed'lerde Workshop'suz kontrol · Phase 04 100-seed referansı:

| Strateji | Workshop'lu | Kontrol (Workshop'suz) | Phase 04 referansı |
|---|---|---|---|
| body_rush | 100% | 20% | 53% |
| defensive | 100% | 40% | 59% |
| selective_part_break | 80% | 20% | 39% |
| selective_dismantle | 60% | 0% | 31% |
| adaptive_hybrid | 80% | 40% | 35% |


**Yorum:**
- Workshop, botlar için büyük bir güç sıçraması.
- Tanılama amaçlı ablasyon koşularında araç setinin herhangi bir yarısını kapatmak sonuçların çoğunu hâlâ çeviriyor; hepsini kapatmak kontrol sonucunu veriyor. Bu ek koşular raporda açıkça belirtildi.
- Uygulanan ayar yalnızca veri tarafında:
  - Kart yükseltme maliyetleri +1 Damaged.
  - Padded Vest max HP 6/10/14 → 4/7/10.
  - Apron max HP 4/8/8 → 3/5/6.
- Kanonik değerlere ve parça mekaniklerine dokunulmadı.
- Kalan güç seviyesi bilinen bir risk olarak bırakıldı. Ayrıntılar Balance Report'ta.

Performans: 48.05 ms avg / 39 draw calls / 7788 triangles (SwiftShader software GL, not a phone).

## 10. Telefonla hızlı test (Android Chrome, yatay)

1. `TheForgottenWorkshop_Phase05_Standalone.html` dosyasını telefona kopyalayıp Chrome'da açın. Dosya çevrimdışı çalışır.
2. **Yeni Sefer** penceresinde seed alanı görünmemeli. İlk normal savaşta salvage koçu çıkmalı; "Atla" ile kapanmalı, sonra Duraklat → Yardım'dan yeniden açılmalı.
3. Bir saldırı kartını gövdeye sürükleyip parmağı kaldırmadan bekleyin:
   - siluet yanmalı;
   - önizleme HP önce→sonra göstermeli;
   - bırakınca vuruş önizlemedekiyle aynı olmalı.

   Aynısını bir parçaya sürükleyerek deneyin: yalnız o parçanın maskesi yanmalı; önizleme dayanıklılığı ve kırılınca ne değişeceğini göstermeli.
4. İleri tuşunu basılı tutun. Yürüyüş çatalda, odada ve önde savaş olan yerde durmalı ve ekranda nedenini yazmalı.
5. Workshop odasına girin:
   - Craft sekmesinde Tailor's Shears'ı üretip kuşanın.
   - Upgrade sekmesinde önce/sonra karşılaştırmasını görün.
   - Cards sekmesinde bir kartı yükseltin.
   - Convert sekmesinde 3 Damaged → 1 Intact dönüştürün.

   Çanta → Ekipman sekmesinde eşyalar görünmeli.
6. Plank Shield üretin. Savaşta kemer slotundan kullanınca +10 Block gelmeli.
7. Savaş sonundaki ödül ekranında standart / kırık / sökülmüş grupları ayrı görünmeli.
8. Duraklat → Dışa Aktar ile kaydı alın, sonra İçe Aktar ile geri yükleyin.

Fiziksel cihaz testi bu ortamda **NOT RUN**.

## 11. Bilinen sınırlar

Tam liste QA raporu §11'de. Öne çıkanlar:
- **NOT RUN:** fiziksel Android, gerçek ses dinleme ve insan playtest'i.
- **Denge riski:** Workshop gücü yüksek (§9).
- **Nihai sanat:** Phase 12'de gelecek; şu an tüm ürün ve ikonlar prosedürel yer tutucu.
- **QA araçları:** Workshop arayüz testleri materyalleri yalnız QA'ya açık `qaFillInventory` ile veriyor; botlar bunu kullanmıyor.
- **İçerik hedefleri:** Blueprint 30/60, modül 16/30, crafted kart 6/30.

## 12. Sonraki phase

Phase 06'ya kendiliğinden geçilmedi. Yeni spesifikasyon bekleniyor.
