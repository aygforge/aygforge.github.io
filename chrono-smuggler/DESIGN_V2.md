# Chrono Smuggler — V2 Tasarım Kararları

Durum: 1.0.0 test edildi ve oyuncu geri bildirimi geldi. Bu belge V2 için alınan kararları, önerilen
ama henüz onaylanmamış noktaları ve uygulama planını içerir. Kod henüz değiştirilmedi.

## 1. Neden V2?

| Geri bildirim | Kök neden (1.0.0'da) |
|---|---|
| Coin çok hızlı toplanıyor, oyun çabuk kırılıyor | Gelir yalnızca satıştan ve yarık ganimetinden geliyor, yarık bedava stok üretiyor (10 nesne/gece) |
| Yarık süreleri çok uzun, tüm nesneler alınabiliyor | 40–50 sn sayaç, 9–12 nesne, hepsi alınabilir |
| Hedef tarz Dealer's Life gibi, bazen satmak isteyenler olsun | Müşteriler yalnızca alıcı, tek yönlü ekonomi |
| Yarık = kristal başına 1 çekme | Şu an kristal "yarık açma" bedeli (1–6 kristal) |
| Günde 2 ücretsiz kristal | Şu an günde 1 (2. günden itibaren) |
| Reklam ile gelir | Hiç monetizasyon yok |

## 2. ONAYLANAN kararlar (kullanıcı cevaplarıyla)

### Çekirdek döngü
- Yarıkta **zaman sayacı yok**. **1 kristal = 1 çekme.** Çağ başına sabit 1 kristal (çağa göre çoklu maliyet yok).
- Bir yarıkta **6–8 nesne** görünür. Oyuncu hepsini alamaz, hangisine kristal harcayacağını seçer.
- Sync mini-oyunu (yeşil / sarı / kırmızı bölge) kalır.
- **Her gün 2 ücretsiz kristal** verilir (1. gün dahil).
- Pençe (claw) yükseltmeleri: **yeşil bölge genişler, nadir nesnede kaçma ihtimali azalır, ekstra ganimet şansı.** Süre bonusu kalkar.
- Gündüz ekonomisi artık **ana ekonomi**. Yarık stok için bonus kaynaktır, tek başına yetmez.

### Dealer's Life tarzı al-sat
- Günde **5–6 müşteri** (dükkân seviyesiyle 8'e kadar), yaklaşık **yarısı alıcı, yarısı satıcı.**
- **Satıcı müşteri:** eşya getirir, fiyat ister. Biz düşük teklif verir, karşılıklı pazarlık yaparız. Kâr, al-sat marjından gelir.
- **Gizli değer:** eşyanın gerçek durumu tek bakışta anlaşılmaz. Sahte, hasarlı veya nadir olabilir. Yanlış alım zarar ettirir.
- **Hırsız ve şüpheli müşteriler:** bazı satıcıların malı çalıntıdır. Risk ve ödül dengesi oluşur, itibarı etkiler.

### Süre ve tempo
- **Kısa oturum, uzun ilerleme:** bir gün 3–5 dakika. Toplam ilerleme 20–30 saat.
- Günlük 2 ücretsiz kristal, geri dönme alışkanlığı yaratır.

### Monetizasyon
- Platform: **Android / iOS** (HTML5 oyun Capacitor gibi bir sarmalayıcıyla mobil uygulama olur). AdMob + mağaza satın alması.
- Reklam noktaları:
  - **Ödüllü reklam: +1 kristal** (günde en fazla 3).
  - **Geçiş reklamı: gün sonunda, her 3 günde bir.**
- Kristal ekonomisi ("Dengeli"):
  - Günde 2 ücretsiz + reklamla en fazla 3 = **günde en fazla 5 çekme** (satın alma hariç).
  - **Coin ile kristal bozdurma kalkar.**
  - Satın alma: **"Reklamları kaldır"** (tek seferlik), **kristal paketleri**, **"Gold Pass"** (günde +2 kristal).

## 3. ÖNERİLEN ama henüz onaylanmayan noktalar

Bunlar Opus oturumunda ilk işlerden biri olarak sorulup netleştirilmeli.

1. **Kristal tavanı:** biriken kristal sınırsız mı, yoksa tavan (örn. 10) mı olsun? Tavan, "biriktirip tek seferde açma" davranışını sınırlar.
2. **Yarık tipleri (Stable / Standard / Unstable):** kristal maliyeti kalktığı için ne anlama gelsin? Öneri: bedelsiz zorluk seçimi. Unstable daha nadir nesne ve daha dar yeşil bölge verir.
3. **Yarık başına çekme sayısı:** oyuncu bir gecede istediği kadar kristal harcayabilir mi, yoksa gece başına üst sınır var mı?
4. **Kristal bittiğinde:** yarık kapalı kalır, oyuncu günü atlar mı, yoksa ödüllü reklam teklifi mi çıkar? (Öneri: reklam teklifi, atlamak da serbest.)
5. **Reklamları kaldır satın alımı** geçiş reklamını kaldırır. Ödüllü reklam seçeneği kalmalı mı? (Öneri: kalır, ama oyuncuya kristal vermek için istek üzerine.)
6. **Gold Pass** bir abonelik mi, tek seferlik mi? Mağaza kuralları ve geri ödeme politikası bunu etkiler.
7. **Hedef yaş / derecelendirme:** reklamlı çocuk içeriği (COPPA, Designed for Families) kısıtlar. Hedef yaş grubu belirlenmeli.
8. **Hırsız / kara borsa teması:** mağaza içerik derecelendirmesini etkileyebilir. "Çalıntı mal" yerine hafif bir dil (örn. "kaynağı şüpheli") kullanılabilir.

## 4. Tempo ve ekonomi hedefleri (öneri, simülasyonla doğrulanacak)

Gün 3–5 dakika olduğu için ilk brief'teki hedefler artık gerçekçi:

| Kilometre taşı | Hedef süre | Yaklaşık gün |
|---|---|---|
| İlk yükseltme | birkaç gün | 3–4 |
| Antik Roma araştırması | 20–35 dk | 5–9 |
| Uzak Gelecek araştırması | 5–8 saat | 75–120 |
| Tüm içerik / koleksiyon / rakip hedefleri | 20–30 saat | ~300+ |

- Toplam yükseltme + araştırma maliyeti 6.550 coin. 100 günde Gelecek'e ulaşmak için ortalama net kâr **~65 coin/gün** olmalı. Gün 1'de ~25, geç oyunda ~100–150.
- 1.0.0'da müşteri cüzdanları ve eşya değerleri zaten kısılmıştı. V2'de asıl fren, **kâr marjının daralması** (alım fiyatı, sahte riski, çalıntı riski) ve **yarık stokunun azalması** (günde 2–5 çekme) olmalı.
- Doğrulama: `tools/sim.js` botu al-sat ve çekme modeline uyarlanacak. Bot, ortalama bir oyuncu için yukarıdaki tabloyu üretmeli.

## 5. Teknik etkiler (mevcut koda göre)

| Alan | Değişiklik |
|---|---|
| `systems/shop.js` | Müşteri tipi `buyer` / `seller`. Satıcı akışı: eşya sunar, biz teklif veririz, karşılıklı pazarlık. Gizli değer alanları (`trueVal`, `fake`, `damaged`, `hot`). İnceleme aracı (büyüteç) mekaniği. |
| `systems/rift.js` | Sayaç kaldırılır, yarık "oturumu" nesne havuzu üretir. Her çekme 1 kristal harcar. `Rift.press` kristal düşer, sonuç hâlâ basış anında belirlenir. Nesne sayısı 6–8. |
| `systems/world.js` | Günlük kristal 2. Hırsızlık / itibar etkisi. Haber ve emir sistemi satıcı akışına uyarlanır. |
| `core/config.js` | `crystalExchange` kalkar. `rifts.*.time` kalkar, `clawLevels` yeniden tanımlanır (yeşil, kaçma azaltma, ekstra ganimet). Kristal maliyetleri sabit 1. |
| `ui/ui.js`, `screens.js` | Satıcı müşteri paneli, inceleme arayüzü, kristal harcayan yarık HUD'u, "kristal bitti → reklam izle" akışı. Servis ekranından kristal bozdurma kalkar. |
| `main.js` | Claw kontrolcüsünde sayaç yerine çekme sayısı. `riftUpdate` sayaç mantığı sadeleşir. |
| Yeni: `src/js/monet/` | `CS.Ads` ve `CS.IAP` soyut arayüzleri. Web / test için sahte (stub) uygulama, mobil için Capacitor eklentisi. |
| `tests/` | Kristal düşüşü, günlük 2 kristal, satıcı akışı, gizli değer, reklam tavanı (günde 3) ve geçiş reklamı zamanlaması testleri. |

### Monetizasyon mimarisi
- `CS.Ads.rewarded(placement) → Promise<{rewarded:boolean}>` ve `CS.Ads.interstitial()`. Oyun mantığı yalnızca bu arayüzü bilir.
- Ödül yalnızca reklam başarıyla bittiğinde verilir ve `Game.act` içinde atomik işlenir. Günlük reklam sayacı kayıt dosyasında tutulur.
- Geçiş reklamı yalnızca gün sonu ekranında, yarık sırasında veya pazarlık sırasında asla gösterilmez.
- Tüm satın alma ve reklam durumu (reklamsız, Gold Pass bitişi) kayıtta ve mağaza makbuzu doğrulamasıyla tutulur. İstemci tarafı yalnızca önbellektir.
- Uyum: Avrupa için onay penceresi (Google UMP), iOS için ATT, veri güvenliği formu, yaş derecelendirmesi. Bunlar mağaza yayınından önce yapılacak işler.

## 6. Uygulama sırası (öneri)

1. **Kararları netleştir:** bölüm 3'teki açık noktalar (kısa konuşma).
2. **Yarık yeniden yapımı:** sayaçsız, kristal başına çekme, günlük 2 kristal. Testler ve e2e güncellenir.
3. **Al-sat döngüsü:** satıcı müşteriler, pazarlık, gizli değer, inceleme, hırsız. Hikâyeli müşteriler ve Basil buna uyarlanır.
4. **Ekonomi ayarı:** simülasyon botu yeni modele uyarlanır, bölüm 4'teki hedefler tutturulur.
5. **Monetizasyon katmanı:** `CS.Ads` / `CS.IAP` arayüzü ve sahte uygulama, UI akışları (kristal bitti, günlük reklam sınırı, mağaza).
6. **Mobil paketleme:** Capacitor, AdMob, mağaza satın alması, onay pencereleri. (Bu adım yerel derleme ortamı ve geliştirici hesapları gerektirir.)
7. **QA ve belgeler:** README, CHANGELOG, QA_REPORT güncellenir, ekran görüntüleri yenilenir.

## 7. Bilinen riskler

- **Zorunlu geçiş reklamı** ve dengeli olmayan kristal kıtlığı, mağaza puanını düşürür. Geçiş reklamı yalnızca gün sonunda ve seyrek olmalı.
- Gold Pass ve kristal paketleri, **"para verene avantaj"** algısı yaratabilir. Yarık yalnızca bonus kaynak olduğu için bu risk düşük, ama takip edilmeli.
- Bu ortamda gerçek reklam SDK'sı, mağaza satın alması ve cihaz testi **yapılamaz**. Mobil paketleme ve reklam testi geliştiricinin kendi makinesinde veya cihazında gerekir.
