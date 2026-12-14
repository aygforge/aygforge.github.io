# CozFis — Winter Fest 2027 (Yılbaşı Fenerleri) · Faz 01 Raporu

**Sürüm:** 0.5.0 (versionCode 10) · temel: kullanıcının yüklediği v0.4.7 (VC9) AAB  
**Durum:** Kodlandı ve entegre edildi. Üretim ayarı `enabled: false`; etkinlik kapalı olarak gönderilir.

---

## 1. Mimari ve dosyalar

Motor, mimari, mevcut kasaba görünümü, mevsim sistemi, normal balıkçılık ve ekonomi, mevcut balık, görev, NPC ve mağazalar **değiştirilmedi**. Etkinlik ayrı dosyalarda durur ve mevcut sistemlere yalnızca sarmalayıcılarla (wrapper) bağlanır. Etkinlik kapalıyken bu sarmalayıcılar hiçbir şey yapmaz.

| Dosya | Görev |
|---|---|
| `src/events/seasonal_event_manager.js` | Genel `SeasonalEvents` altyapısı. İleride gelecek etkinlikler de bunu kullanır. Durumlar: tarih ve durum (`disabled / upcoming / active / ended / closed`), TR saatiyle gün anahtarı, saat geri alma koruması, kayıt şeması ve göçler, olay geçmişi, debug zorlaması |
| `src/events/winter_fest_2027.config.js` | Bütün sayılar tek yerde: tarihler, noktalar, balıklar, şanslar, ödüller, görev havuzu, mağaza |
| `src/events/winter_fest_2027.assets.js` | `WF27_ASSETS` kayıt defteri. 57 prosedürel placeholder varlık içerir |
| `src/events/winter_fest_2027.js` | `WinterFest` mantığı: para birimi, kozmetik, ağaç, balık ve puan, hediyeler, turnuva, görevler, mağaza |
| `src/events/winter_fest_2027.scenes.js` | `WinterTown` ve `WinterBay` sahneleri, kasaba kapısı, mevcut olta mini oyununa bağlantı |
| `src/events/winter_fest_2027.ui.js` | `WF27UI`: merkez ekran ve 7 panel, gardırop eklentisi, debug paneli |
| `css/events.css` | Etkinlik panellerinin stilleri |
| `assets/events/winter_fest_2027/asset_manifest.json` | Varlık manifesti. `node tools/events/wf27-manifest.js` ile yeniden üretilir |
| `tools/i18n/wf27_build.py` → `wf27_keys.json` | 163 yeni çeviri anahtarı, 6 dilde |
| `tests/winter-fest.js` | 21 maddelik etkinlik testi (`run-all.sh` içinde) |

**Oyun içi akış**
- Limandaki kasabanın sağ ucunda (x≈2130) bir tabela ve kapı var. Etkinlik süresince alt çubukta bir **Winter Fest** düğmesi de görünür.
- Kapı ayrı bir **Yılbaşı Kasabası**na (`winter_town_2027`) açılır. Kasabada 7 nokta vardır: dönüş, görev panosu, mağaza, meydan ve ağaç, turnuva panosu, kayıp hediye bürosu, koy.
- Mevcut kasabaya kar eklenmedi.
- Koy (`winter_snowflake_bay`) 3 noktadan oluşur: Donmuş İskele, Fener Kıyısı ve Kuzey Yıldızı Suları (gizli balık noktası).
- Atışta mevcut olta mini oyunu (`mode: 'event'`) ve normal enerji kullanılır.
- Etkinlik noktaları normal nokta başarımlarına sayılmaz. Etkinlik balıkları ansiklopedi ve istatistiklere girmez.

## 2. Nasıl açılır?

**Üretimde açmak:** `src/events/winter_fest_2027.config.js` içinde şunları yapın:
- `enabled: true` yapın.
- Tarihleri kontrol edin:
  - `startAt` 2026-12-24 00:00 TR
  - `endAt` 2027-01-08 00:00 TR
  - `shopCloseAt` 2027-01-15 00:00 TR. Bu tarihe kadar mağaza ve alınmamış ödüller açık kalır.
- Sonra `npm run android:aab` ile yeni bir AAB üretin. versionCode'u artırmayı unutmayın.

**Test ve debug (üretim AAB'sinde kapalıdır):**
- Tarayıcıda `index.html?wfdebug=1` açın, sonra Ayarlar → Winter Fest debug.
- Konsoldan da kullanılabilir: `WinterFest.debug.enable()`, `.end()`, `.close()`, `.clear()`, `.days(n)` (saati n gün kaydırır).
- Debug paneliyle durum zorlanabilir, gün atlanabilir, para ya da puan eklenebilir ve etkinlik verisi sıfırlanabilir.
- Debug durumu yalnızca `localStorage`'da (`cozfis_event_debug`) tutulur. Kayda yazılmaz.

## 3. Ekonomi (gerçek para yok)

**Etkinlik balıkları:** 6 balık + 1 gizli balık. Tabloda puanlar taban puandır. Boyut bonusu en fazla +%50, güç bonusu +%10'dur.

| Balık | Puan | Kar tanesi / süs | Satış (altın) |
|---|---|---|---|
| Kar Tanesi | 20 | 1 | 30 |
| Şeker Kamış | 24 | 1 | 36 |
| Buz Kristali | 45 | 2 | 70 |
| Fener | 50 | 2 | 85 |
| Kutup Işığı | 90 | 4 | 150 |
| Ejder | 200 | 8 | 260 |
| **Noel Baba (gizli)** | 300 | — | satılmaz |

**Şanslar ve sınırlar**
- **Noel Baba balığı:** yalnızca Kuzey Yıldızı'nda çıkar. Şansı %0,4'tür ve 260 vuruşta acıma (pity) garantisi vardır. Keşfedilmeden önce gizlidir. Tamamlanma şartına dahil değildir.
- **Kayıp hediye:** her vuruşta %25 şans vardır (ayarlanabilir). Hediyeler balık değildir ve puan vermez. Büroya 100 hediye teslim edilince **Altın Hediye** dekoru verilir (bir kez).
- **Kar tanesi para birimi** (`winter_snowflake_2027`): balıkçılıktan günde en fazla 60 kazanılır (TR gününe göre). Görev ve turnuva ödülleri bu sınıra dahil değildir.

**Ağaç**
- 100 süste dolar ve 5 aşaması vardır: 0, 25, 50, 75, 100.
- Süs kaynakları: balıklar, teslim edilen her hediye (+1), tamamlanan her görev (+2).
- 100'de hatıra ödülü bir kez verilir.

**Turnuva**
- 20 hedef vardır; final hedefi 5000 puandır. Toplam 1400 altın, kar tanesi, yem, kozmetikler ve bir albüm verir.
- Final ödülü **2027 Turnuva Kupası** ev dekorudur.
- Bu ödüller mağazada satılmaz.
- Balık satmak turnuva puanını düşürmez.

**Günlük görevler**
- Her gün 30 görevlik havuzdan 5 görev seçilir. Seçim çeşitlidir ve deterministiktir.
- Görevler TR saatiyle 00.00'da yenilenir.
- Kaçırılan günler için telafi: aynı anda en fazla 3, toplamda en fazla 8.

**Mağaza** (yalnızca kar tanesi; altın harcanmaz)

| Ürün | Fiyat (kar tanesi) |
|---|---|
| Noel Baba şapkası | 150 |
| Ren geyiği boynuzu | 150 |
| Kırmızı kışlık mont | 220 |
| Atkı | 120 |
| Şeker kamış olta görünümü | 200 |
| Bayram teknesi | 260 |
| Çelenk | 120 |
| Kardan adam | 160 |
| Fener | 140 |
| Kış halısı | 130 |
| **Toplam** | **1650** |

**Kozmetiklerin yeri**
- Kozmetikler mevcut sistemlere eklendi: gardırop (şapka, kıyafet), ev dekoru (yeni bir **zemin** yuvası ile), tekne renkleri.
- Gardıropta bir "Aksesuar" bölümü var: atkı ve olta görünümü.
- Kazanılmamış etkinlik kozmetikleri listelerde görünmez.

**Hedef tempo:** Günde ~45–60 dakika oynayan bir oyuncu 15 günde 5000 puana ve mağazanın tamamına ulaşabilir.

## 4. Kayıt şeması

Etkinlik verisi `S.events.winter_fest_2027` altında durur (schemaVersion 1). Alanlar:
- `clock`
- `snowflakes`, `snowflakesEarned`
- `econ` (günlük sınır)
- `collection`, `santaFound`, `pity`
- `gifts`, `tree`, `tourney`, `quests`
- `purchases`, `earned`
- `history` (son 80 olay)

**Eski kayıtlar ve onarım**
- Etkinliksiz eski kayıtlar sorunsuz yüklenir; şema ilk erişimde eklenir.
- Bozuk ya da eksik alanlar yerinde onarılır.
- Kazanılan kozmetikler kaynak, etkinlik, yıl ve gün bilgisiyle kaydedilir.

**Çift ödül önleme**
- Tüm ödüller, bir kez verildiğini işaretleyen bir kontrolden ve mevcut `Tx.run` işlem/geri alma mekanizmasından geçer.
- Böylece aynı ödül iki kez alınamaz.

**Etkinlik bitince**
- Etkinlik sahnesindeki oyuncu limana güvenle döner. Etkinlik sahnesi kayda yazılmaz.
- Kapı kapanır; yeni puan, kar tanesi ya da hediye kazanılmaz.
- Kazanılan her şey kalıcıdır.

## 5. Bilinen sınır: saat manipülasyonu

- **Geri alma korunuyor:** cihaz saati geri alınırsa etkinlik saati en son görülen zamanda kalır. Görevler yeniden üretilmez ve olay sayılır (`clock.rollbacks`).
- **İleri alma tam olarak engellenemez:** oyun çevrimdışı çalışır ve sunucu saati doğrulaması yoktur. Saati ileri alan bir oyuncu günlük görevleri ve telafi bankasını erken açabilir. Bunun etkisi şu sınırlarla azaltıldı:
  - telafi bankası en fazla 3 ve toplam 8 görevdir;
  - balıkçılıktan kar tanesi kazancında günlük sınır vardır;
  - etkinlik bitiş tarihi geçince kazanım durur.
- Tam koruma ancak sunucu tarafında zaman doğrulamasıyla mümkündür. Bu fazın kapsamı dışındadır.

## 6. Placeholder varlıklar

- Tüm görseller kodla çizilen **prosedürel placeholder**lardır. Dış grafik kütüphanesi ya da görüntü üretimi kullanılmadı.
- `asset_manifest.json` 57 varlığı listeler. Her varlık için şu alanlar vardır: assetId, kategori, kullanıldığı ekranlar, kaynak dosya, prosedürel çizim fonksiyonu, piksel boyutu ve `status: placeholder`.
- Kategoriler: simge, balık, ağaç aşaması, bina, arka plan, dekor, şapka, tekne.
- Nihai çizimler aynı assetId ile `WF27_ASSETS` kaydına bağlanabilir. Etkileşim alanları ve kimlikler görsel değişince değişmez.
- `npm run export-assets` çalıştırılmadı.

## 7. Test sonuçları (bu ortamda, headless Chromium)

**`bash tests/run-all.sh`: tümü geçti (çıkış 0).**

| Paket | Sonuç |
|---|---|
| dağıtım derlemesi | geçti |
| piksel doğrulama | geçti |
| ekran atlas ↔ prosedürel | geçti |
| QA × 6 dil | geçti |
| kayıt uyumluluğu | geçti |
| duman | geçti |
| Android kabuğu | geçti |
| Faz 4 akışı | geçti |
| titreşim ve konum etiketi | geçti |
| arka plan dönüşü | geçti |
| pencere ✕ ve klavye | geçti |
| kayıttan devam | geçti |
| **Winter Fest 2027 (21 madde)** | geçti |
| performans | geçti |

**Winter Fest testinin kapsadıkları:**
- üretimde kapalı olması ve normal içeriğin aynı kalması (70 tür, 21 nokta)
- kapı ve 7 kasaba noktası
- koyda gerçek atış
- 6 balık, satış, hediye oranı (~%25), gizli balık ve acıma
- hediye bürosu, ağaç aşamaları, turnuvanın 20 hedefi
- günlük görevler ve telafi
- mağazanın 10 ürünü ve tekrar satın alma engeli
- kozmetiklerin görünür ve gizli olması
- kayıt, eski kayıt ve onarım
- saat geri alma, etkinlik bitişi, TR tarihleri
- 6 dilde eksiksiz çeviri
- sayfa hatası olmaması

**Test sırasında bulunan ve düzeltilen hata:** ana menüden Ayarlar açılınca, oyun verisi yokken kozmetik filtresi çöküyordu. Koruma eklendi.

**AAB doğrulaması**
- `jarsigner -verify` → `jar verified`.
- Sertifika SHA-256 `3C:66:C7:9F…AE:B7`; önceki sürümlerle aynı yükleme anahtarı.
- Paket adı `com.aygforge.cozfis`, sürüm 0.5.0 / VC10.
- AAB içindeki yapılandırma `enabled: false`.

## 8. Test edilmeyenler / dikkat

- **Gerçek cihazda test edilmedi.** Testler masaüstü Chromium'da mobil öykünmeyle yapıldı. Emülatör ya da simülasyon sonucu gerçek cihaz testi değildir. Yayından önce en az bir Android cihazda debug modunda şunlar denenmeli: kapı, koy, mağaza, gardırop ve etkinlik sonu.
- Ekonomi dengesi simülasyonla ayarlandı. Gerçek oyuncu süreleriyle doğrulanmadı.
- AdMob, reklam, uygulama içi satın alma ve Google Play yayın işlemleri yapılmadı (kapsam dışı).
