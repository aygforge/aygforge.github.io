# The Forgotten Workshop — Phase 01 Development Report

**Phase 01 — 3D Dungeon Foundation** · build v0.1.0 · content p01.1 · 2026-12-01
**Durum / Status:** COMPLETE — all automated gates green

## 1. Özet

Kart savaşı olmadan bile gerçek bir first-person dungeon crawler gibi hissettiren, telefonda yatay ekranda
dokunarak oynanabilen keşif motoru tamamlandı. Kamera gerçek dünya koordinatlarında (karo = 4 m) hareket eder,
ileri/geri adımlar yumuşak hızlanma–sabit–yavaşlama ile interpolate edilir, dönüşler tam 90° yaw animasyonudur.
Yakındaki direkler, raflar, sandıklar ve kesme oyuncaklar yandan hızla geçer; uzaktaki kapılar ve rozetler perspektifle
büyür. Fork'larda dönüp aynı koridordan geri gelinebilir; dünya kalıcıdır (aynı seed + koordinat → aynı oda/dekor).
Oyun, ağ bağlantısı gerektirmeyen tek bir HTML dosyasında (689 KiB) çalışır.

Test özeti: unit/integration 48/48 passed (exit 0) · tarayıcı 27/27 scenarios, 116/116 checks · generator 120 seeds, 0 failed.

## 2. Teslim edilen modüller (neden böyle)

| Alan | Uygulama | Gerekçe |
|---|---|---|
| Domain otoritesi | `GameController` komut hattı validate → compute → commit → events; `RunState` düz JSON | UI/animasyon sonucu değiştiremez; reload ortasında commit edilmiş karodan devam |
| RNG | sfc32, serileştirilebilir durum, `deriveSeed` ile ayrık akışlar (topology/binding/gameplay/art/audio) | keşif sırası ve sunum RNG'si oyun sonucunu etkilemez; `Math.random` yasak (testli) |
| Generator | ana yol (yukarı eğilimli self-avoiding walk + backtracking) → dallar → loop'lar (graph mesafesi ≥ 4 veya köprü karo) → B1 kota bağlama → doğrulama; deterministik retry; başarısızlıkta `GenerationError` | GDD §5.1; sessiz fallback yok |
| Binding | oda varyantı ve dekor yalnız `(seed, biome, x, y)` | "aynı tile state ve dekor korunur" |
| 3D dünya | modüler zemin/duvar/tavan, köşe direkleri, kiriş, süpürgelik/korniş, vertex AO, kapı eşikleri (plank, painted, curtain, arch, gate), fiziksel rota rozetleri, 18 dekor tipi; 3×3 chunk × materyal merge | mobil draw-call bütçesi + chunk frustum culling |
| Kamera | gerçek pozisyon/yaw tween; head bob, sway, FOV kick, bump nudge yalnız offset; reduced motion kapatır | GDD §5.2 |
| Işık | hemisphere (soğuk gölge) + oyuncu feneri (sıcak) + 2–4 point light havuzu en yakın duvar fenerlerine fade ile atanır | az dinamik ışık, sabit shader varyantı |
| Sanat | 9 seamless yüzey, 30 sprite'lık prop/rozet atlası, kalıcı Tailor elleri (makas + iplik makarası, yüksük, iğnelik) — hepsi `assets/generators` içindeki prosedürel Canvas kodu | özgün, dış asset yok, kontur/ışık dili tutarlı |
| HUD | sol D-pad (basılı tut = yürü), sağ Etkileşim/Heybe, minimap + tam harita (ışınlanma yok), duraklat, solak aynalama, safe-area, ≥48 px hedefler | landscape iki başparmak |
| Ayarlar | TR/EN/Otomatik, ses (master/müzik/sfx/ortam/mute), kalite, yazı ölçeği, FPS, reduced motion/flashes, titreşim, animasyon 1/1.5/2×, tam ekran + yatay kilit | GDD §17; Apply/Cancel |
| Ses | Web Audio master/music/ambience/sfx/spatial bus, ilk dokunuşta unlock, crossfade, arka planda suspend; 2 özgün procedural müzik (menü piyano, Storage Halls müzik kutusu), ambiyans, 11 SFX id / 21 varyant, Bekçi kapısından mekânsal çan | erken phase'de bağlama uygun gerçek ses, değiştirilebilir banka |
| Kayıt | IndexedDB → localStorage → bellek probu; A/B slot, monoton revizyon, checksum, read-back; bozuk yeni slotta önceki geçerli; ikisi bozuksa veri silinmeden kurtarma ekranı; migration 0→1; export/import (onaylı) | GDD §20 |
| Yaşam döngüsü | arka planda render/ses durur, kayıt flush; WebGL context kaybı/geri yükleme; WebGL yoksa açıklayıcı ekran; dikey ekranda döndürme istemi | mobil kesintiler |
| Build | Vite web build + özel standalone packer (inline CSS + klasik IIFE, modül import/fetch/CDN yok) | `file://` uyumluluğu |
| QA | `?qa=1` salt-okunur probe + test kancaları, `?debug=1` debug paneli (seed/graph/FPS/draw call/slot bozma/context kaybı) | debug profili gerçek profile sızmaz |

## 3. Phase 01 tamamlanma ölçütü

Keşif hedefi **"Bekçinin Kapısını bul"**: rota üzerindeki mühürlü dövme demir kapıya ulaşıp etkileşmek hedefi
run ledger'ına **bir kez** yazar ve bir özet gösterir. Bu bir run zaferi veya boss ödülü değildir; Grand Toy Keeper
savaşı Phase 04 ile gelir. Combat/elite/cache/event/safe/workshop odaları fiziksel olarak vardır, kapıları ve rozetleri
görünür, içeri girilip incelenebilir — içerikleri açıkça "Phase 0X ile gelecek" olarak kilitlidir. Sahte savaş sonucu yoktur.

## 4. Telefonla hızlı test (3–6 adım)

1. `TheForgottenWorkshop_Phase01_Standalone.html` dosyasını telefona indir, Chrome ile aç (internet kapalı olabilir), telefonu yan çevir.
2. **New Expedition / Yeni Keşif** → seed'i boş bırak veya `AYG-P01` yaz → başla.
3. Sol ↑'a dokun ve **basılı tut**: koridorda yürü; yandaki direk/rafların hızla geçtiğini, uzaktaki kapının büyüdüğünü gözle. ↶/↷ ile 90° dön.
4. Bir çatalda (minimapte T/+ kavşak) bir dala gir, geri dön (↷↷ sonra ↑ veya ↓ ile geri adım) — aynı koridora ve aynı dekora döndüğünü kontrol et.
5. Sağ üst minimap'e dokun (tam harita, ışınlanma yok). ‖ → Ayarlar: Türkçe + Solak düzeni dene. Uygulamayı kapatıp yeniden aç → **Keşfe Devam Et** aynı yerden başlar.
6. Kırmızı taçlı rozetli demir kapıyı bul, ona dön ve **Kapı** düğmesine bas → Phase 01 hedefi tamamlandı.

## 5. Performans

Headless Chromium + SwiftShader (yazılım WebGL, CPU): 72.22 ms avg / 32 draw calls / 6602 triangles (SwiftShader software GL, not a phone). Bu bir telefon ölçümü değildir.
Mobil bütçe önlemleri: chunk merge (tüm biome ~60–100 draw call, görünür ~30–50), DPR clamp + render scale,
Low profilde 30 fps sınırı, gölge yok, sabit ışık sayısı, tek atlas, geometri/texture dispose, arka planda render durur.
**Fiziksel Android FPS / ısınma / bellek ölçümü: NOT RUN** (bu ortamda cihaz/emülatör yok).

## 6. Bilinen sorunlar ve sınırlar

- Fiziksel cihaz testi yapılmadı; dokunma davranışı Chromium touch emülasyonu (CDP touch events) ile doğrulandı.
- Ses yalnızca API/unlock durumu olarak doğrulandı; gerçek dinleme testi NOT RUN.
- `file://` ile açılan dosyalarda tarayıcı kaydı dosya konumuna bağlı olabilir; farklı HTML sürümleri arasında otomatik taşınmaz → Duraklat → Kaydı Dışa Aktar / İçe Aktar.
- Storage Halls dekoru 18/25 (kalan 7 tip Phase 04 kapsamında).
- Çok geniş açıda (22:9) yakın köşe direkleri ekran kenarında büyük görünebilir — bilinçli perspektif; Phase 12 polish'te ince ayar.

## 7. Sonraki phase

**PHASE 02 — Tactical Combat Engine:** Tailor starter 10 kart, 3 enerji/5 draw/10 el sınırı, effect resolver,
intent, Block, tek/çift/üçlü düşman yerleşimi, koridordan savaşa gerçek yaklaşım, dokunmatik kart hedefleme.
Hazır kancalar: `combat` input katmanı, `RunState.combat/deck/rngStates.gameplay`, combat odalarının tier bağlaması.
