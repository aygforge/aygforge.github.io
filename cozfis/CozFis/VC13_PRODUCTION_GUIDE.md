# CozFis v0.5.1 / VC13 — Üretim hazırlığı
**AygForge · 16 Aralık 2026**

Bu kaynak, yüklenen VC12 AAB içindeki oyun dosyalarıyla byte düzeyinde eşleşen Coast VC12 kaynak projesi esas alınarak hazırlanmıştır (Capacitor tarafından otomatik üretilen boş cordova dosyaları hariç). Paket kimliği **com.aygforge.cozfis** korunur. Sürüm **0.5.1 / versionCode 13** olarak artırılmıştır. Astra parti gemisi revizyonunu bu kaynak üzerinde yapmalıdır. Önceki VC12 kaynak üzerinden başlamamalıdır.

## 1. İkon ve etkinlik
- Kullanıcı tarafından verilen 512 × 512 WebP kaynak, Android launcher için mdpi–xxxhdpi PNG varyantlarına dönüştürülmüştür. Android 8+ adaptive ikonun foreground katmanında güvenli alana göre küçültme ve kenar uzatma uygulanmıştır.
- Mağaza ikonu: `store/GooglePlay/GooglePlay_Ikon_512.png` (orijinal tasarımın kayıpsız PNG dönüşümü).
- `src/events/winter_fest_2027.config.js`: enabled=true; 16.12.2026 00:00 (TSİ) itibarıyla etkin.
- Ödül kazanma 08.01.2027 00:00'da, mağaza 15.01.2027 00:00'da kapanır. Günlük sıfırlama Türkiye saati 00:00.
- Etkinlikteki tüm balık, görev, hediye, mağaza, kayıt, puan ve ulaşım kodu aynen korunmuştur. Lokanta yanındaki mevcut tabela yerinde; Astra 3. maddeyi bu noktadan devralır. Sınırlama: etkinlik yerel cihaz saatiyle çalışır, sunucu zamanı yoktur.
- Bu tarihler 16 Aralık 2026–7 Ocak 2027 arasında yayımlanması planlanan sürüm içindir. Farklı bir yayın tarihine kayarsa config yeniden kontrol edilmeli.

## 2. Monetizasyon
| Format | Kural |
| --- | --- |
| Ödüllü reklam | Normal kasaba/ev içinde Menü → İsteğe bağlı bonuslar. Oyuncu kendi seçer. Enerji ≤75 ise tamamlanan reklam +25 enerji. En çok 2 / gerçek gün. |
| Geçiş reklamı | Yalnızca gün sonu ekranındaki yeni güne geç eyleminde, her 3 tamamlanan oyun gününden birinde uygunluk kontrolü. İlk 10 dakika reklam yok; geçişler arası en az 8 dakika; son tam ekran reklamdan 90 saniye; en fazla 3 / gerçek gün. |
| Banner, açılış reklamı | Yok. |
| Reklam yok / internet yok | Oyun çalışır. Geçiş reklamı yüklenmemişse geçişi engellemez. Ödüllü reklam tamamlanırsa ödül verilir; erken kapatma ve no-fill ödül vermez. |
| Gizlilik | Google UMP; canlı modda UMP reklam isteğine izin vermeden reklam yüklenmez. Gerekli durumlarda Ayarlar'da reklam gizliliği tercihi. |

Her gerçek günün tavanları Android SharedPreferences'ta tutulur. Saat geri alınması tavanı sıfırlamaz; saati ileri alma tamamen önlenemez. Native ödül makbuzu benzersizdir, oyun kaydına yazılır ve doğrulanan yerel kayıt sonrası silinir. Tamamen çevrimdışı oyunda sunucu taraflı SSV yoktur; bu enerji ödülü için uygun bir yerel korumadır. Play Billing ve reklamsız/kozmetik satın alma paketleri bu teslimatta entegre edilmemiştir; ayrıca tasarım ve Play Console ürün kurulumu gerekir.

## 3. AdMob hesabı kurulumu
1. https://admob.google.com/ > Uygulamalar > Uygulama ekle > Android.
2. CozFis'in Google Play paketini **com.aygforge.cozfis** seç. Henüz mağazada görünmüyorsa mağazada listelenmeyen uygulama olarak ekle ve yayınlandığında eşleştir.
3. Uygulama ayarlarından **AdMob uygulama kimliği** (`ca-app-pub-…~…`) al.
4. Reklam birimleri > Reklam birimi ekle > **Ödüllü**: ad `cozfis_rewarded_energy`, ödül miktarı 25, öğe adı Energy. Oluştur ve `ca-app-pub-…/…` kimliğini al.
5. Bir reklam birimi daha > **Geçiş**: ad `cozfis_interstitial_day_end`. Kimliği al. Ek banner/açılış birimi gerekmez.
6. AdMob > Gizlilik ve mesajlaşma: geçerli bölgeler için gerekli gizlilik/izin mesajlarını yapılandır ve yayımla. UMP SDK buna göre çalışır.
7. `android/admob.properties.example` dosyasını aynı klasörde `admob.properties` adıyla kopyala; şu değerleri gir:

```properties
releaseMode=live
appId=CA_APP_PUB_UYGULAMA_ID
rewardedId=ODULLU_REKLAM_ID
interstitialId=GECIS_REKLAM_ID
```

Şablondaki açıklayıcı örneklerin yerine gerçek kimlikleri eksiksiz gir. **Release varsayılan OFF**; gerçek kimlikler olmadan canlı reklam geliri oluşmaz. Live modda yanlış/demo ID verilirse Gradle build durur. Debug APK her zaman resmi Google test reklam birimlerini kullanır. Bu kimlikler reklam konfigürasyonudur, imza parolası değildir. Keystore/parolaları hiçbir kaynak ZIP'ine ekleme.

## 4. Windows / Astra sonra son build
Bu klasörü Astra'ya ver ve önce 3. maddeyi tamamlat. Event config tarihlerini, AdMob köprüsünü ve yeni launcher ikonlarını değiştirmemesini belirt.

JDK 21, Android SDK platform 36, Android build tools ve Node/npm kurulu PC'de:
```powershell
npm ci
npm run test:production
npm run android:apk
```
Debug paketi `dist/CozFis_Debug.apk`; uygulama kimliği `com.aygforge.cozfis.debug`. Gerçek cihazda test reklamını tamamla, erken kapat, internet kapalı oyna, aynı butona hızlı bas, dil değiştir, gizlilik formunu ve gün sonu geçişini kontrol et. Canlı reklam testinde kendi reklamlarına tıklama; AdMob test cihazı kullan. Debug testte interstitial için en az 10 dakika bekle, 3 tamamlanan oyun gününde Wake eylemini kullan.

Release için gerçek ID'leri yerleştir, **Google Play'in mevcut upload anahtarını** (yeni rastgele anahtar değil) kullan. `android/keystore.properties` için mevcut proje README_Android.md adımlarını takip et. Ardından:
```powershell
npm run android:aab
```
Çıktı `dist/CozFis_Release.aab`. Son VC12 ile aynı sertifika, paket adı, versionCode=13 kontrol edilmeden Play Console'a yükleme. Sürüm 13 zaten kullanılmışsa bir sonraki boş kodu kullan.

## 5. Yayından önce Play Console ve web
- Mağaza ikonunu ayrı olarak yeni 512 PNG ile değiştir; AAB launcher ikonunu güncellemek Play Store listeleme ikonunu otomatik değiştirmez.
- Play Console > Uygulama içeriği > Reklamlar: reklam içeriyor.
- Veri güvenliği beyanını yeni SDK'nın gerçek davranışına göre güncelle. AdMob SDK; IP adresi (yaklaşık konum), etkileşimler, tanılama verileri ve cihaz/reklam kimlikleri gibi veri türlerini reklam, ölçüm ve kötüye kullanım önleme amaçlı işleyebilir. Bu nedenle eski “hiçbir üçüncü taraf veri toplamaz / internet kullanmaz” metni artık geçerli değildir.
- Reklam kimliği beyanı/manifest birleşimini ve hedef kitleyi kontrol et. Çocuklara yönelik bir uygulama olarak tanımlanıyorsa, aile ve çocuk reklamları ayarları ayrıca doğrulanmalı; şu an bu konuya ilişkin bir kullanıcı kararı yoktur.
- Gizlilik politikası: AdMob, UMP, veri işleme amaçları ve kullanıcı tercihleri belirtilmeli. Google'ın ilgili politikası: https://policies.google.com/technologies/ads
- AdMob'un sağladığı **kişiye özel** app-ads.txt satırını https://aygforge.com/app-ads.txt adresinde yayımla. Play Store geliştirici web sitesi doğru alan adı olmalı. Publisher ID uydurma.
- Google Play'e yeni reklamlı sürümü göndermeden önce bir dahili test ile gerçek SDK ve imza doğrulaması yap.

## 6. QA durumu
- Web build başarıyla tamamlandı; statik offline kontrolünde 51 dosya, 42 atlas sayfası, 0 problem.
- 23 Node VM mantık testi başarılı: etkinlik başlama/bitiş/mağaza, mevcut gate, 6 balık/3 nokta/100 hediye, webde reklam yok, ödül tamamlanma/iptal/çift makbuz/geri kazanım, privacy action, doğal geçiş ve 6 dil.
- 15 launcher PNG (5 legacy/5 round/5 adaptive foreground), mağaza PNG çözünürlüğü ve XML biçimi doğrulandı.
- **Sınırlama:** Bu çalışma alanında Android SDK, gerçek Android cihaz/emülatör ve çalışır Chromium binary bulunmadığı için yerel Android derlemesi, sertifika imzası ve canlı cihaz gösterimi tamamlanamadı. Browser testi kaynakta eklenmiştir; çalıştırılması PC'de gereklidir. Teslimat imzalı AAB değil, düzenlenmiş kaynak ve HTML önizlemesidir. HTML önizleme reklam göstermez.

### Resmî teknik belgeler
- https://developers.google.com/admob/android/quick-start
- https://developers.google.com/admob/android/privacy
- https://developers.google.com/admob/android/rewarded
- https://developers.google.com/admob/android/interstitial
- https://developers.google.com/admob/android/test-ads
- https://developers.google.com/admob/android/privacy/play-data-disclosure
- https://support.google.com/admob/answer/9363762
