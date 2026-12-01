# The Forgotten Workshop — Phase 02 Development Report

**Phase 02 — Tactical Combat Engine** · build v0.2.0 · content p02.1 · 2026-12-01
**Durum / Status:** COMPLETE — all automated gates green

## 1. Özet

Phase 01'in gerçek 3D keşif motoru korunarak üzerine production seviyesinde sıra tabanlı kart savaşı eklendi.
Savaş odalarındaki oyuncaklar artık dünyada duruyor: koridordan kapının ardında görünüyorlar. Oyuncu odaya
adım attığında kamera kapıdan fiziksel olarak içeri yürür, diz çökerek savaş pozisyonuna oturur, düşmanlar
sıraya girer, keşif kontrolleri kaybolur, combat HUD açılır ve kartlar dağıtılır. Zaferden sonra ödül seçilir,
HUD kapanır, Terzi ayağa kalkıp aynı karonun ortasına yürür ve aynı koridorda keşif sürer. Ayrı arka plan,
fade veya sahte zoom yoktur. Standalone dosya 797 KiB.

Test özeti: unit/integration 69/69 passed (exit 0) · tarayıcı 43/43 scenarios, 209/209 checks · generator 120 seeds, 0 failed.

## 2. Teslim edilen sistemler

| Alan | Uygulama |
|---|---|
| Kart verisi | `data/cards/tailor.json` (18 Terzi kartı: 4 starter + 14 ödül havuzu), `data/cards/special.json` (Tangle durum, Moth-Eaten lanet). CardDef ↔ CardInstance ayrımı, upgrade yamaları, maliyet modifikatörleri (`costMod`/`tempCostMod`). |
| Kart metni | Tüm kart/intent metinleri efekt parametrelerinden TR/EN olarak türetilir (`src/cards/cardText.js`); veri değişirse metin otomatik değişir. |
| EffectResolver | Tek merkezi yorumlayıcı: damage (tek/çoklu/tüm/öndeki/rastgele/Thread ölçekli), block, gainThread, spendThread, draw, gainEnergy, heal, loseHp, applyStatus, summon, repairHelper, helperAct, addCard, if. Kartlar, düşman hamleleri, yardımcı ve lanet aynı kodu kullanır. |
| Statüler | Yıpranmış/Frayed (+%50 alınan saldırı), Gevşek/Slack (−%25 verilen), Gergin/Taut (+1/vuruş), Kıymık/Splinters (diken). Süreliler sahibinin turu sonunda azalır. |
| Tur döngüsü | Oyuncu turu: Block temizlenir, 3 enerji, 5 kart (el sınırı 10, fazlası çekme destesinde kalır). Tur sonu: lanetler, uçucular tüketilir, el atılır, yardımcı saldırır, statüler azalır. Düşman turu: slot sırasına göre anlık sıra, ölen atlanır, her aksiyon sonrası ölüm kontrolü, sonra yeni intent. |
| Intent | Gösterilen hasar gerçek hasardır: Taut/Slack/Frayed ve sırada önceki düşmanların oyuncuya uygulayacağı statüler hesaba katılır (40 seed testli). |
| Terzi | İplik (savaş başı 1, en fazla 5) üretimi/harcaması, Kesme saldırıları, Yama savunması, Dikiş Bebeği yardımcısı (bloğu geçen saldırının yarısını üstlenir, tur sonunda 3 Kesme, onarım ve emir kartları). |
| Düşmanlar | Yamalı Tavşan 32 (ağırlıklı AI, Kabarma ile Gergin), Tahta Nöbetçi 38 (döngü AI, Kıymık 1, Yıpratma), Teneke Fare 24 (çoklu vuruş, Düğüm kartı ekler, Gevşetme). Her biri özgün sprite, ayrı UID, gölge, idle, lunge, isabet flaşı, yenilgi animasyonu. |
| Encounter | 7 şablon: erken tekli/ikili, orta ikili, geç üçlü. Her savaş odasına (seed, x, y, tier) ile deterministik bağlanır. |
| Ödül | Seeded kanonik 3 kart teklifi, seç veya geç, exact-once ledger, oda tamamlanır; yeniden yükleme teklifi yeniden zarlamaz. |
| Sunum | Kart dağıtma/oynama/atma animasyonları, hasar sayıları, Block emilimi, Kesme izi, el geri tepmesi, ekran sarsıntısı, acı vinyeti, tur bannerları, zafer/yenilgi, savaş müziği ve 25 yeni SFX kimliği. Reduced motion, reduced flashes ve 1×/1.5×/2× sonuçları değiştirmez (tarayıcıda karşılaştırmalı test). |
| Kayıt | Şema 2; migration 1→2 gerçek Phase 01 dışa aktarımıyla test edildi. Aktif savaş, tur/faz, enerji/Block/İplik, kart UID'leri ve tüm desteler, düşman durumu/intent, statüler, RNG akışları, bekleyen ödül, ledger ve giriş pozu kaydedilir. Savaş komutları atomik commit edilir; animasyon ortasında kapanma tekrar hasar/aksiyon üretmez. |

## 3. Dokunmatik savaş kontrolleri

* Karta dokun: kart elde büyür, metni görünür, geçerli düşmanlar parlar, sağ sütunda ipucu + Oyna/Vazgeç.
* Düşmana dokun: kart oynanır. Hedefsiz kart: ikinci dokunuş veya **Oyna**. Alternatif: kartı yukarı sürükle (hedefli kartı düşmanın üstüne bırak).
* Oynanamayan kart: neden açıkça yazılır (Yetersiz Enerji/İplik, Dikiş Bebeği gerekli, Oynanamaz), durum değişmez.
* Tüm hedefler ≥48 CSS px; 10 kartlık elde her kartın görünen şeridi 4 yatay ekran boyutunda ≥48 px (testte hesaplandı). Solak modunda eylem sütunu aynalanır; TR/EN; yazı ölçeği korunur.
* Desteler (Çekme/Iskarta/Tüketilen) dokunarak görüntülenir; çekme sırası gizlidir.

## 4. Telefonla hızlı test

1. `TheForgottenWorkshop_Phase02_Standalone.html` dosyasını Chrome'da aç, yan çevir, **Yeni Keşif** → seed `P02-75`.
2. İleri yürü: kırmızı çapraz kılıç rozetli kapının ardında Tahta Nöbetçi'yi göreceksin. Odaya gir: kamera içeri yürür ve diz çöker.
3. **Kırpma** kartına dokun → parlayan düşmana dokun. **Yama** kartına iki kez dokun. **Turu Bitir**.
4. Kazandığında 3 karttan birini seç (veya Geç). Aynı koridorda yürümeye devam et; Heybe'de destenin 11 kart olduğunu gör.
5. Savaş ortasında uygulamayı kapat/yeniden aç → **Keşfe Devam Et** aynı tur, aynı el ve aynı düşman canlarıyla devam eder.
6. Seed `P02-0` (ikili) ve `P02-3` (üçlü, girişin hemen önünde) savaşlarını dene.

## 5. Denge

Otomatik açgözlü bot, sadece başlangıç destesi ve tam canla (her encounter için 60 seed) — QA raporunda tablo.
Erken savaşlar hafif, orta ikililer anlamlı can kaybettirir, geç üçlüler ciddi tehdit (bot kazanma oranı %90+ ama
canın çoğunu harcatır). İnsan oyun testi yapılmadı; değerler Phase 04 tam Storage Halls dengesinde yeniden ayarlanacak.

## 6. Performans

92.63 ms avg / 36 draw calls / 7608 triangles (SwiftShader software GL, not a phone). Fiziksel Android ölçümü: **NOT RUN**.

## 7. Bilinen sınırlar

- Fiziksel cihaz ve gerçek ses dinleme testi NOT RUN.
- 16 Storage Halls encounter'ından 7'si; parçalar/salvage, materyaller ve envanter Phase 03; Toy Captain ve Grand Toy Keeper Phase 04.
- Kart yükseltme (Card Upgrade) verisi hazır ama oyun içi yükseltme işlemi Phase 05 Workshop'ta açılır.
- Elde kart metni küçük ekranlarda gizlenir (isim+görsel+maliyet görünür); seçince büyüyen kartta tam metin gösterilir.

## 8. Sonraki phase

**PHASE 03 — Salvage & Inventory:** düşman parçaları (active/broken/removed), dört hasar türü ve zayıflık, kalite
loot, 8 slotlu atomik envanter, bekleyen loot. Hazır kancalar: `damage` olayında `dmgType`, EnemyDef `parts/loot`
alanları, RewardAuthority ledger deseni, CombatState içinde actor durumları.
