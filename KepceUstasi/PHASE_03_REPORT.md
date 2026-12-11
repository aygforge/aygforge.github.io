# Ladle Master V1.5 — Phase 03 Raporu (Günlük geri dönüş sistemleri)

Tarih: 11 Aralık 2026 · Temel: Phase 02 (commit `58616c4`, `LadleMaster_V1.5_Phase02_Source.zip` sha256 `34758ed5…0ee3f`) · Durum: **manuel test için hazır, Phase 04 başlamadı.**

## 1. Yapılanlar

| Alan | Dosya | Değişiklik |
|---|---|---|
| Ortak sayaç altyapısı | `src/systems/Counters.js` (yeni) | `track(save, metric, n, now)`: ömür boyu sayaç + UTC gün / UTC hafta (Pazartesi 00:00) dönem sayaçları. Sayaçlar yalnız artar; kaydedilemeyen satın almanın geri alınması yalnız kendi eklediğini geri alır |
| Savaş olayları | `src/systems/Daily.js → trackRun`, `Progression.js` | Hikâye/zindan/Boss Mutfağı/Kule sonuçları tek yerden sayılır: savaş, zafer, düşman, final düşmanı, yağ toplama/atış, kart, maks. yetenek, dalga, 3 yıldız, hasarsız zafer, kazanılan bahşiş, kritik. Kendi isteğiyle bırakılan yenilgi sayılmaz |
| Gelişim olayları | `MainUpgrades.js`, `Progression.js`, `Equipment.js` | Ana geliştirme, uzmanlık, ekipman güçlendirme, nadirlik yükseltme sayılır |
| Bahşiş Kumbarası | `Daily.js` | Menemen L3 sonrası açılır; en ileri chapter'ın taban bahşişine göre saatte 0,13×T bahşiş + (0,25+0,05·(bölüm−1)) malzeme; 12 saat tavan, çevrimdışı çalışır. Ücretsiz TOPLA **veya** PatrolDouble ile ×2 (tek ödül). Hızlı Servis: QuickPatrol ile 120 dk gelir, UTC günde 2, kumbarayı boşaltmaz, enerji yok |
| 28 günlük hediye | `Daily.js` | Menemen L1 sonrası. UTC günde bir; gün kaçırmak sıfırlamaz. 7/14/21/28 büyük gün; 28. gün özel kozmetik (döngü 1 Viking şapkası, 2 Altın kepçe, 3 Cadı kazanı, 4 Büyücü kıyafeti, sonra tekrar). Sahip olunan kozmetik → fiyatın %50'si bahşiş. ×2 (DailyGiftDouble) bahşiş/malzeme/enerjiyi katlar, kozmetiği katlamaz |
| Görevler | `Daily.js` | Menemen L2 sonrası. 40 günlük / 30 haftalık şablon, 6 / 8 aktif. Seçim dönem anahtarı + kayıt tohumuyla deterministik (yeniden başlatmada aynı liste). Görev başına 20 puan + ölçekli bahşiş |
| Aktivite ödülleri | `Daily.js` | Günlük 30/60/90/120, haftalık 40/80/120/160. Puan 20'şer arttığı için günlük 30 ve 90 eşikleri ilk kez 40 ve 100'de alınabilir (tasarım korunuyor) |
| Dönem sonu | `Daily.js → rollQuests` | Tamamlanmış ama alınmamış görevler ve hak edilmiş aktivite ödülleri sonraki girişte bir kez teslim edilir, menüde tek bildirim. Tamamlanmamış görevler sıfırlanır |
| 100 başarım | `Daily.js`, `daily_p03.json` | Savaş/zafer 20 · bölüm 15 · şef gelişimi 15 · ekipman 10 · yetenek 15 · alternatif modlar 20 · sadakat 5. Ortak sayaçlardan veya kayıttaki doğrulanabilir durumdan (yıldız, bölüm, seviyeler, nadirlik, kule katı) okunur |
| Ekranlar | `src/scenes/DailyMenus.js` (yeni), `HomeMenu.js`, `MenuScene.js` | SAVAŞ sekmesinde hızlı erişim 3+3: sol HEDİYE / ÖDÜLLER / GÖREVLER, sağ KUMBARA / MODLAR / GARDIROP. Kumbara (canlı dolum çubuğu), 28 günlük takvim, Görevler (Günlük / Haftalık / Başarımlar sekmeleri, kategori filtresi, sayfalama). Kilitliyken açıklama ekranı. Nokta yalnız gerçekten alınabilir ödülde |
| Reklam yerleşimleri | `monetization.config.js`, `AdService.js`, `GameAdsPlugin.java` | `LadleMaster_Rewarded_PatrolDouble`, `…_QuickPatrol`, `…_DailyGiftDouble` → `testOnlyUnits`. **Production ID yok**: native köprü bu türlerde yalnız Google demo ödüllü birimini kullanır, production-ads derlemesinde "unavailable" döner. Tarayıcıda butonlar kapalı |
| Kayıt | `SaveService.js` | dataVersion 10, `save.p03` (aşağıda), idempotent `migrateToP03` |
| Eski V1 görevleri | `V1Modes.js` | 3+3 sabit V1 görevi kaldırıldı (yerini yeni havuzlar aldı). `save.quests` dokunulmadan bırakıldı, artık okunmuyor |
| Test hook'u | `boot.js`, `widgets.js` | Yalnız test derlemesinde `__KEPCE__.ads` (smoke'ta MOCK reklam köprüsü takmak için); buton `isEnabled()` |

Değişmeyenler: savaş/kepçe fiziği, zorluk, enerji kuralları, bahşiş/ilk zafer/chapter/milestone ödülleri, mevcut AdMob production ID'leri, 120 sn interstitial aralığı, 180 sn ödüllü sonrası koruma, reklam kapısı, satın almalar, 24 temel kozmetik, gardırop, Yılbaşı Mutfağı (etkinlik görevleri ayrı kaldı), TR/EN. Yeni asset üretilmedi (mevcut ikonlar ve kozmetik görselleri).

## 2. Kurallar ve güvenlik

- **Önce kayıt, sonra ödeme:** her claim kimliği/durumu ödeme yapılmadan önce yazılır; ikinci dokunuş veya tekrar gelen reklam callback'i "claimed/empty" bulur.
- **Reklam:** ödül yalnız `consumeAdReward` doğrulamasından sonra (status `rewarded`, `verified`, benzersiz `rewardId`). Başarısız/iptal reklam `reason: 'ad'` döner ve **hiçbir şey tüketmez**: kumbara dolu kalır, hediye ücretsiz alınabilir, Hızlı Servis hakkı düşmez.
- **Zaman:** dönemler UTC (`YYYY-MM-DD`, hafta = Pazartesi). Saat geri alınırsa kumbara birikmez (son yerleşimden sonraki gerçek süre beklenir), hediye yeniden açılmaz, görev dönemi geri dönmez. İleri alınan saat tamamen önlenemez; kumbara 12 saat, Hızlı Servis günde 2, hediye günde 1 ile sınırlı.
- **Chapter oranı:** kumbara her savaş sonucundan önce eski oranla yerleşir, sonra yeni orana geçer — eski birikim eski oranla korunur.
- **Kilit farkındalığı:** görev ancak oyuncu şu an yapabiliyorsa seçilir: L-eşiği, zindan (L7), Boss Mutfağı (L25), Kule (L35), kumbara (L3), maks. olmamış geliştirme/ekipman, açılmış nadirlik kapısı. Tarif Mücadelesi görevleri (Phase 04/05) hiç seçilmez. Reklam/satın alma isteyen görev yok.
- **Migration:** yalnız kanıtlanabilir sayaçlar taşınır (`stats.runs` → savaş, `stats.wins` → zafer). Düşman, kart, zindan vb. geçmişi bilinmeyen sayaçlar 0'dan başlar; durum başarımları (bölüm, yıldız, seviye, nadirlik, kule) eski kayıttan doğrudan okunur. Kumbara geçmişe dönük ödeme yapmaz, hediye döngüsü 1. günden başlar.

## 3. Değerler (aday; final denge Phase 07)

`T` = en ileri geçilmiş chapter'ın taban bahşişi (L1 60 · L10 88 · L60 424 · L120 2802).

**Kumbara 12 saat ↔ ana geliştirme maliyeti** (beklenen ortalama stat seviyesinde, birim testinde ölçüldü):

| Chapter | 12 saat bahşiş | ≈ ana geliştirme |
|---|---|---|
| L3 | 109 | 1,68 |
| L10 | 137 | 1,37 |
| L30 | 238 | 1,05 |
| L60 | 661 | 1,04 |
| L90 | 1698 | 1,31 |
| L120 | 4371 | 1,84 |

12 saat malzeme: bölüm 1'de 3, bölüm 12'de ~9. Hızlı Servis (120 dk): L10'da 22, L120'de 728 bahşiş.

**28 günlük hediye** (tam döngü): L1'de 1170 bahşiş + 66 malzeme + 80 enerji + kozmetik; L60'ta 8268 + 150 + 80; L120'de 54 639 + 249 + 80. Gün 7: 2T + 6 malzeme + 10 enerji; gün 28: 3T + 12 malzeme + 10 enerji + kozmetik. Malzeme bölümle ×(1+0,25·(bölüm−1)).

**Görev/aktivite:** günlük görev 0,25T, haftalık 0,6T. Günlük sandıklar 0,5T+2 m / 0,8T+5 e / 1T+4 m / 1,5T+10 e; haftalık 2T+5 m / 3T+10 e / 3T+10 m / 5T+12 m+10 e.

**Başarımlar:** seri kademesine göre 100·1,7^(k−1) bahşiş (en çok 6000) + (2+2(k−1)) malzeme; 100 başarım toplamı 90 164 bahşiş + 724 malzeme.

## 4. Kayıt şeması (dataVersion 10)

`save.p03 = { seed, life, cnt: {d, w}, jar, gift, q: {daily, weekly}, ach, carry, at, newInstall }`

| Alan | Anlam |
|---|---|
| `seed` | görev seçim tohumu (kurulumda bir kez) |
| `life.{metric}` | ömür boyu sayaç |
| `cnt.d[gün].{metric}`, `cnt.w[hafta].{metric}` | dönem sayaçları (son 3 dönem tutulur) |
| `jar: {since, accMs, tips, parts, rateLevel, quickDay, quickUsed, claims}` | kumbara (biriken kesirli miktarlar, dolum ms, son yerleşim) |
| `gift: {next, cycle, lastDay}` | sıradaki gün (0–27), döngü, son alınan UTC gün |
| `q.daily / q.weekly: {key, list[{id, metric, target}], claimed, acts, points, closed}` | aktif dönem |
| `ach: string[]` | alınmış başarımlar (`ach_<seri>_<hedef>`) |
| `carry` | dönem sonunda teslim edilmiş, henüz gösterilmemiş özetler |

## 5. Testler (bu ortamda gerçekten çalıştırılanlar)

| Test | Sonuç |
|---|---|
| `npm test` (birim + entegrasyon, 183 test; 12'si yeni `v15phase03.test.mjs`) | **PASS 183/183** |
| `tests/e2e/v15-phase03-smoke.mjs` (test derlemesi, TR/EN, 360×640 + 412×915) | **PASS** (ayrıntı aşağıda) |
| Önceki fazların smoke'ları, standalone, temiz ZIP | **PASS** (§5.1) |
| Gerçek cihaz, gerçek AdMob reklamı, gerçek satın alma | **NOT RUN** |

Phase 03 birim testleri: veri sayıları (40/30, 100 başarım kategori dağılımı, 28 gün, büyük günler); kumbara 12 saat cap, ücretsiz/×2 tek claim, başarısız reklam sonrası koruma, tekrar `rewardId` reddi; chapter oran değişimi ve geri alınan saat; Hızlı Servis 2/gün, kumbarayı tüketmez, enerji yok; hediye günde bir, kaçırılan gün korunur, ×2 kozmetiği katlamaz, 28. gün kozmetik ve sahip olunca bahşiş; görev kilidi (L2), 6/8, kilitli mod/Phase 04 görevi seçilmez, imkânsız geliştirme görevi seçilmez, yeniden başlatmada aynı liste; claim bir kez, aktivite 30 → 40 puanda; UTC gün / Pazartesi reset, saat geri alınınca dönem geri dönmez; dönem sonu teslimi bir kez; savaş olayları → sayaçlar, kaydedilemeyen satın almanın sayacı geri alınır; başarım migration'ı (yalnız kanıtlanabilir sayaçlar), tekrar claim koruması; Phase 02 kaydının v10'a yüklenmesi ve yeniden başlatma sonrası hediye/kumbara; denge tablosu.

Browser smoke (her dil/boyut): dataVersion 10; HEDİYE/KUMBARA girişleri; kilitli kumbara açıklaması; hediye gerçek butonla bir kez, ×2 butonu tarayıcıda kapalı; 13 saat çevrimdışı → 12 saat; kumbara bir kez toplanır, ikinci kez yok; **MOCK** reklam köprüsü (test hook'u, gerçek reklam istenmedi): başarısız reklamda hiçbir şey kaybolmaz, doğrulanmış mock ödülde tek ×2, Hızlı Servis 2/gün kumbarayı boşaltmaz; 6/8 görev ve Phase 04 görevi yok; 2 görev claim + 30 sandığı; başarım claim; eski dönemin alınmamış görevi yeniden açılışta bir kez teslim, ikinci açılışta tekrar yok; sayfa hatası yok. Ekran görüntüleri: `tests/e2e/screenshots/v15p03/`.

> Mock reklam sonuçları yalnız oyun içi kuralları doğrular; gerçek AdMob doğrulaması sayılmaz.

### 5.1 Diğer smoke ve paket kontrolleri

| Kontrol | Sonuç |
|---|---|
| `v15-phase03-smoke` (3 dil/boyut × 21 kontrol) | **PASS** (ALL PASS) |
| `v15-phase02-smoke` | **PASS 33/33** |
| `v15-phase01-smoke` | **PASS 15/15** |
| `recovery-smoke` (release derlemesi `dist-release`) | **PASS 13/13** |
| `resume-smoke`, `first-run-smoke` | **PASS** |
| `v1-ui-smoke` | **PASS 3/3** (Görevler ekranı yeni sistemle açılıyor) |
| `winterfest-smoke` (eventdebug derlemesi) | **PASS** (`ok: true`, hata yok) |
| Standalone `file://` TR / EN | **PASS** (canvas var, sayfa hatası yok) |
| Temiz ZIP çıkarma → `npm ci` / `npm test` (183) / `vite build` | **PASS** |

## 6. Bilinen sınırlamalar / açık noktalar

1. Değerler adaydır; kumbara/hediye/görev/başarım ekonomisi Phase 07'de bütün halinde dengelenecek. Başarım ödülleri ilerlemeye göre ölçeklenmiyor (sabit kademe).
2. Kumbara ikonu olarak mevcut mutfak tenceresi, hediye için yıldız ikonu kullanıldı (yeni asset yok).
3. Hızlı Servis malzemesi erken bölümlerde 0'a yuvarlanıyor (saatte 0,25).
4. İleri alınmış cihaz saati sınırlar dahilinde ödül verebilir (plan gereği tamamen önlenmiyor).
5. Yeni reklam yerleşimlerinin production ID'leri Phase 06'da eklenecek; o zamana kadar production-ads derlemesinde bu butonlar "unavailable" kalır.
6. Gerçek cihaz/AdMob/IAP testleri yapılmadı.

## 7. Teslim

- `release/LadleMaster_V1.5_Phase03_Source.zip`, `release/LadleMaster_V1.5_Phase03_Standalone.html`, `release/LadleMaster_V1.5_Phase03.sha256`
- `PHASE_03_REPORT.md`, `CHANGELOG.md`, `NEXT_PHASE.md`
- AAB üretilmedi; mağazaya yükleme yapılmadı.
