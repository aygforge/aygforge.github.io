# Ladle Master V1.5 — Phase 05 Raporu (Alternatif oyun modları)

Tarih: 12 Aralık 2026 · Temel: Phase 04 (commit `1e1d3c4`, `LadleMaster_V1.5_Phase04_Source.zip` sha256 `11de7906…fa14`) · Durum: **manuel test için hazır, Phase 06 başlamadı.**

## 1. Yapılanlar

| Alan | Dosya | Değişiklik |
|---|---|---|
| Mod yapılandırması | `src/data/v15/modes_p05.json` (yeni) | Mücadele aileleri/zorlukları/yıldız ödülleri, zindan zorlukları ve girişleri, Boss Mutfağı, kule ve iki özel set tek tabloda (aday değerler) |
| Parametrik aşamalar | `src/data/modeStages.js` (yeni), `stages.js → findChapter` | 180 mücadele, 6 zindan zorluğu, 12 Boss Mutfağı savaşı ve 100 kule katı **kayıt tutulmadan** mevcut kampanya aşamalarından üretilir. Aşama kimliği savaşı tümüyle tanımlar (`C_<aile>:<bölüm>:<zorluk>`, `DG_<zindan>:<zorluk>`, `BK_<boss level>`, `TF_<kat>`), bu yüzden kayıttan devam aynı savaşı açar |
| Ortak motor kuralları | `RunController.js`, `EnemyDirector.js`, `Abilities.js` | Aşama yalnızca `rules` ekler: başlangıç canı oranı, iyileşme limiti çarpanı, temas hasarı çarpanı (kesir **deterministik** taşınır: ×1,15 → 20 vuruşta tam 23), normal düşmana ek kalkan, kepçe kapasitesi farkı. 60 kartlık yetenek sistemi, revive, kart seçimi ve sonuç akışı bütün modlarda aynı kod |
| Tarif Mücadeleleri | `src/systems/Modes.js` (yeni) | 5 aile × 12 bölüm × 3 zorluk = **180 aşama**. L10'dan sonra açılır; her bölümün mücadeleleri o bölüm bitince (L10·n) açılır; Normal → Zor → Usta sırayla. 5 enerji, tekrar serbest. İlk zafer **1 yıldız + ilk zafer bonusu (tek sefer)**, tekrar zaferi ayrı ödül. Yenilgide öldürme bahşişi korunur, bırakılan savaş ödülsüz. Zorluk: düşman canı ×1,25/1,75/2,50, hasar ×1,15/1,50/2,00, bahşiş ×1,2/1,5/2,0 |
| Mücadele aileleri | `modes_p05.json` | **Son Nefes**: bölümün 7. aşaması, yarım canla başla, iyileşme limiti yarıya. **Sert Kabuk**: 5. aşama, normal düşmanlara +1/+2/+2 kalkan. **Kızgın Mutfak**: 6. aşama, dalgalar ×1,34/1,5/1,67 kalabalık (dalga başına en çok 7), can ×0,8. **Kısıtlı Kepçe**: 8. aşama, kapasite −1/−2/−2 (en az 2). **Şefin Sınavı**: bölüm boss'u, son 3 dalga + boss |
| Yıldız ödülleri | `Modes.claimStarMilestone` | 5, 10, 15, 20, 30, 50, 75, 100, 125, 150, 180 yıldız: bahşiş/malzeme/enerji/mühür; 30'da Şövalye Şef kıyafeti, 180'de **Mücadele Ustası Seti** (Astronot Şef + Plazma Kepçesi). Elle alınır, her biri bir kez |
| Zindanlar | `Modes.js`, `modeStages.js` | Altın Mutfak (L5, önceden L7) ve Malzeme Deposu (L15): **Normal/Zor/Usta** (can ×1/1,5/2,2, ödül ×1/1,6/2,4), sırayla açılır. **Her zindan günde 2 ücretsiz + 1 reklamlı giriş, enerji yok.** Her zaferde tam ödül, zorluk başına ilk zafer bonusu bir kez; yenilgide tamamlanan dalgalara göre ödülün bir kısmı korunur |
| Boss Mutfağı | `Modes.js`, `modeStages.js` | L10'da açılır (önceden L25). Her UTC gün **yalnızca yenilmiş** bölüm bosslarından en çok 3 seçenek (günlük deterministik; havuz küçükse olanlar). **Toplam günde 3 ücretsiz + 1 reklamlı giriş, enerji yok.** Savaş: o bölümün son 4 dalgası + boss (kampanya dengesiyle). Ödül: bahşiş + malzeme + 1 mühür; boss başına ilk zafer bonusu (bahşiş + 1 mühür) bir kez |
| Kazan Kulesi | `Modes.js`, `modeStages.js` | L20'de açılır (önceden L35). **100 kat, 1 kat = 1 savaş, 5 enerji, sıralı, sıfırlanma yok.** Kat f = bölüm ⌈f/10⌉'un (f−1)%10+1. aşaması: son 3 dalga + final, can %10 + kat başına %3. **Her 5. kat güç duvarı, her 10. kat bölüm boss'u.** Her katın ilk zaferi bir kez ödül verir; tekrar 20 bahşiş. 20 kat ödülü (her 5 katta malzeme, her 10 katta mühür; 25 Samuray Şef, 50 Volkan Kazanı, 75 Şimşek Atışı, 100 **Kule Efendisi Seti**: Robo Şef + Geleceğin Mutfağı). 101. kat yok, ileride genişletilebilir |
| Giriş hakkı güvenliği | `Modes.spendEntry/confirmEntry/settlePendingEntry` | Giriş savaş başlatılırken harcanır (runId başına bir kez). Savaş sahnesine hiç ulaşmayan başlatma, enerjide olduğu gibi menüde **bir kez iade** edilir. Revive ek giriş istemez |
| Reklam | `monetization.config.js`, `GameAdsPlugin.java` | Yeni **DungeonEntry** ve **BossEntry** yerleşimleri `testOnlyUnits`: production ID yok, native köprü yalnız Google demo ödüllü birimini kullanır, production-ads derlemesinde "unavailable". Giriş yalnız doğrulanmış ödülden sonra; reklam ancak ücretsiz girişler bitince izlenebilir; başarısız/iptal/doğrulanmamış/tekrarlanan reklam **hiçbir hak vermez ve kullanmaz**. Tarayıcıda buton kapalı |
| Ortak interstitial | `GameScene.js` | Mod sonuçları paylaşılan sayaca dokunmaz; GameScene her biten savaşı (her modda) aynı şekilde sayar. Interstitial yine yalnız sonuç ekranı çıkışında, 120 sn aralık ve diğer kurallar değişmedi |
| Başlatma | `StageLauncher.launchMode` | Menü ve sonuç ekranının TEKRAR / SONRAKİ butonları aynı kuralı kullanır. SONRAKİ: mücadelede bir üst zorluk, kulede sonraki kat, zindanda bir üst zorluk |
| Ekranlar | `src/scenes/ModeMenus.js` (yeni), `HomeMenu.js`, `MenuScene.js`, `GameScene.js` | Ana ekrandaki **MODLAR** butonu yeni Modlar merkezini açar (açık mod yoksa gri; bildirim noktası yalnız alınabilir yıldız/kat ödülünde). Tarif Mücadeleleri (◀ ▶ bölüm, 5 aile × 3 zorluk, yıldızlar), Yıldız Ödülleri, Zindanlar (zorluklar + giriş + reklam girişi), Boss Mutfağı (bugünün 3 seçeneği), Kazan Kulesi (sıradaki kat, tekrar, 20 kat ödülü sayfalı). Savaş başında mod kuralı kısa bilgi olarak gösterilir; sonuç ekranında yıldız/ilk zafer/korunan kaynak satırları. Eski tek zindan ekranı kaldırıldı |
| Görevler/başarımlar | `Daily.js`, `daily_p03.json` | `challenges` kapısı açıldı (L10). Mücadele savaşları `challengeRuns`/`challengeWins` sayar. Mod görevlerinin seviye eşikleri yeni açılışlara göre (zindan L5, Boss Mutfağı L10, kule L20, kule 6 zafer L25). Kule görevi kule bitince seçilmez. Başarım "modlar" kategorisi yine 20: zindan 1/5/10/50/100, Boss Mutfağı 1/5/10/50, kule katı 5…100, kule zaferi 10/50, **yeni** mücadele yıldızı 10/50/180. Toplam 100 başarım |
| Kayıt | `SaveService.js` | dataVersion **12**, `save.p05`, idempotent `migrateToP05` (aşağıda) |

Değişmeyenler: kampanya savaşları, kepçe/savaş fiziği ve kontrol hissi, enerji kuralları, kampanya ödülleri, mevcut AdMob production ID'leri, 120 sn interstitial aralığı, 180 sn ödüllü sonrası koruma, reklam kapısı, satın almalar, 24 temel kozmetik, gardırop, Yılbaşı Mutfağı, TR/EN. **Yeni asset üretilmedi.**

## 2. Kayıt ve eski haklar (migrateToP05)

| Eski kayıt | Yeni durum |
|---|---|
| `dungeonDaily.cleared[zindan]` | O zindanın **Normal** zorluğu geçilmiş sayılır (Zor açık) |
| `tower.best` (eski 5 katlık bloklar) | Aynı kat sayısı en yüksek kat; bu katların ilk zafer ödülü eski blok ödülleriyle ödenmiş sayılır (`p05.tw.paidUpTo`). Yeni 5 katlık **kat ödülleri** ulaşılmış katlar için bir kez alınabilir (Phase 02'deki chapter ödülü yaklaşımı) |
| `bossKitchen` (haftalık), `bossSeals` | Dokunulmaz; mühürler korunur. Boss başına ilk zafer bonusu eski kayıtta bilinmediği için yeni başlar |
| Mod kilitleri | Yeni açılış seviyeleri eskilerden düşük → **hiçbir mod tekrar kilitlenmez** |
| Eski savaş kayıtları (`D_boss_kitchen:…`, `T_tower:…`) | Hâlâ çözülür ve eski ödül yoluyla bir kez sonuçlanır |

`p05`: `ch {stars, plays, ms}`, `dg {day, used, ad, bank, cleared}`, `bk {day, picks, used, ad, bank, firstWins, wins}`, `tw {paidUpTo, claimed}`, `pendingEntry`, `migrated`.

## 3. Kabul kriterleri

| Kriter | Sonuç | Kanıt |
|---|---|---|
| Tüm 180 aşama config doğrulaması | **PASS** | `v15phase05` test 1: 180 benzersiz kimlik, her biri geçerli düşman/final/kart dalgası, aile kuralları, zorluk sıralaması (can, hasar, bahşiş N<Z<U); zindan 6, Boss Mutfağı 12, kule 1–100; geçersiz kimlikler (`TF_0`, `TF_101`, 13. bölüm…) yok |
| Örnek 3 zorluk oynanışı | **PASS** | test 3: Sert Kabuk Bölüm 1 Normal/Zor/Usta + zindan + Boss Mutfağı + kule 1/5/10, gerçek RunController + fizik, her biri bir kez sonuçlandı (aşağıda çıktı); tarayıcıda Son Nefes savaşı |
| Yıldız tek grant | **PASS** | test 4 + smoke |
| Replay | **PASS** | test 4 (tekrar ödülü ayrı, yıldız yok) + smoke (sonuç ekranından TEKRAR, 5 enerji) |
| Giriş limitleri ve reklam fail | **PASS** | test 5–6 + smoke (MOCK köprü) |
| Boss havuzu yalnız yenilmiş boss | **PASS** | test 6 + smoke |
| Kule 1/5/10/100 sınırları | **PASS** | test 7 (1 açık, 2 kilitli, 5 güç duvarı, 10 boss, 100 son, 101 yok; ilk ödül tek sefer; 20 kat ödülü; 25/50/75 kozmetik, 100 set) |
| Önceki mod hakları korunur | **PASS** | test 8 (eski v11 kayıt) |
| Gerçek savaşlarda ortak interstitial sayacı değişmez | **PASS** | test 9 (mod sonucu sayaca dokunmaz) + smoke (mod savaşı sayacı her savaş gibi +1) |
| Görevlerin yeni modlarla bağlantısı | **PASS** | test 4/5/6/7/9 (`challengeRuns/Wins`, zindan, boss, kule sayaçları; kapılar) |
| Gerçek cihaz / gerçek reklam | **NOT RUN** | Yeni yerleşimler yalnız test/demo; gerçek reklam tetiklenmedi |

## 4. Gerçek test çıktısı

```
npm test                            → tests 204 · pass 204 · fail 0
node --test v15phase05.test.mjs     → tests 9 · pass 9 · fail 0
# battles [C_tough_shell:1:0 zafer 5 kart · C_tough_shell:1:1 zafer 5 kart · C_tough_shell:1:2 zafer 5 kart ·
           DG_gold_kitchen:0 zafer 4 kart · BK_10 zafer 4 kart · TF_1 / TF_5 / TF_10 zafer 3 kart]  (L20 seviyesinde güçlendirilmiş kayıt, "iyi" bot)
v15-phase05-smoke (TR 360x640, EN 360x640, TR 412x915) → ALL PASS
```

Regresyon smoke sonuçları için §7.

Örnek değerler (aday): Son Nefes B1 Normal 86 bahşiş (+43 ilk), Usta 144 (+72); Şefin Sınavı B12 Usta 5604 (+2802). Boss Mutfağı L10 132 bahşiş + 5 malzeme + 1 mühür (ilk: +44, +1 mühür); L120 4203 + 16 + 1. Altın Mutfak 240/384/576 bahşiş; Malzeme Deposu 18/29/43 malzeme. Kule kat 1 48 bahşiş + 2 malzeme, kat 100 840 + 12.

## 5. Açık kalanlar / plan sapmaları

1. **Özel setler mevcut kozmetiklerden** oluşturuldu (yeni asset yok): Mücadele Ustası Seti ve Kule Efendisi Seti parçaları mağazada da satılıyor. Sahip olunan parça → fiyatın %50'si bahşiş. Özel görsel set istenirse ayrı asset işi gerekir.
2. **Kart seçimi sayıları plan hedefinin altında kalabilir**: Boss Mutfağı 4, kule 3, mücadeleler 3–6 seçim (plan: boss 6–10, kule 4–8, mücadele 5–8). Savaşı yapay uzatmamak için dalga sayısı kısa tutuldu; Phase 07'de dengelenebilir.
3. Kule 100 katı bölüm 1–10'u kullanır; bölüm 11–12 kulede yok. Kule ödülleri geç katlarda kampanyaya göre düşük (aday).
4. Eski haftalık Boss Mutfağı (3 tam ödül/hafta) ve eski enerjili zindan "günde 2 tam ödül" kuralı, plandaki günlük giriş sistemiyle değiştirildi. Malzeme Deposu açılışı L15'te kaldı.
5. Tarif Mücadeleleri için ayrı ana ekran kısayolu yok; Modlar merkezinden açılıyor (ana ekranda 3+3 kısayol düzeni korundu).
6. Değerler adaydır; final denge Phase 07. Gerçek cihaz, gerçek reklam ve performans testi yapılmadı.

## 6. Kısa manuel test önerileri

1. L10 öncesi kayıtla Modlar: kilitli satırlar ve açılış seviyeleri; L20 sonrası dördü açık.
2. Tarif Mücadeleleri → Bölüm 1 Son Nefes Normal: yarım canla başla; kazan → ★ ve SONRAKİ: Zor. Tekrar oyna: yıldız artmaz.
3. Zindan: iki ücretsiz giriş sonrası GİR kapanır; Android test derlemesinde +1 GİRİŞ (demo reklam) bir kez.
4. Boss Mutfağı: yalnız yendiğin bosslar; savaşı bırak → giriş harcanır.
5. Kule: 1. kat → SONRAKİ 2. kat; 5. kat ödülünü al.
6. Eski bir kayıtla: eski kule katı ve zindan geçişleri korunmalı.

## 7. Regresyon ve teslim

| Kontrol | Sonuç |
|---|---|
| `npm test` (tüm birim testleri) | **PASS** 204/204 |
| `v15-phase05-smoke` (test derlemesi, mock reklam köprüsü) | **PASS** |
| `v15-phase04-smoke` / `v15-phase03-smoke` / `v15-phase02-smoke` / `v15-phase01-smoke` | **PASS** 34/0 · 64/0 · 33/0 · 15/0 |
| `resume-smoke`, `first-run-smoke`, `v1-ui-smoke` | **PASS** |
| `recovery-smoke` (release derlemesi) | **PASS** 13/0 (release derlemesinde `?dev=1` hook yok) |
| `winterfest-smoke` (eventdebug derlemesi) | **PASS** `ok: true`, hata yok |
| Standalone `file://` TR/EN | **PASS** canvas var, konsol hatası yok |
| Source ZIP temiz açma (`npm ci`, `npm test`, `npx vite build`) | **PASS** ci 0 · tests 204/204 · build 0 |
| Gerçek cihaz, gerçek AdMob/IAP | **NOT RUN** |

Ekran görüntüleri: `tests/e2e/screenshots/v15p05/` (TR/EN 360×640, TR 412×915: Modlar, mücadeleler, yıldız ödülleri, zindan, Boss Mutfağı, kule, savaş ve sonuç).

## 8. Teslim dosyaları

- `release/LadleMaster_V1.5_Phase05_Source.zip` — kaynak, testler, dokümanlar, ekran görüntüleri (568 dosya; node_modules, build çıktısı, keystore, `local.properties`, şifre yok)
- `release/LadleMaster_V1.5_Phase05_Standalone.html` — tek dosya tarayıcı sürümü (test hook'u yok)
- `release/LadleMaster_V1.5_Phase05.sha256` — iki dosyanın SHA-256 değeri
- AAB üretilmedi (plan gereği). Önceki fazların ZIP'leri değiştirilmedi.
