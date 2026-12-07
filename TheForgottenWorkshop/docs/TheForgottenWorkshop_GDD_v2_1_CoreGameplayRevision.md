# THE FORGOTTEN WORKSHOP
## Master GDD v2.1 — Core Gameplay Revision (Phase 06.1)

**Bu belge GDD v2.0'ın üzerine yazılan bir revizyondur.** v2.0'ın burada adı geçmeyen bölümleri geçerliliğini korur. Bu belgedeki bir karar v2.0'daki bir kuralla çeliştiğinde **v2.1 kazanır**. Çelişen eski kurallar §18'de tek tek **İPTAL** olarak listelenmiştir.

* Uygulandığı sürüm: build **v0.6.1**, save schema **7**, içerik `p06.1`.
* Phase 06 anlık görüntüsü: git tag `phase06-v0.6.0`, `release/phase06/`.

---

## 0. Neden revizyon?

Phase 06'da bir hamlede düşünülmesi gereken çok fazla şey vardı: parça hedefleme, 18 materyal varyantı, slotlu çanta, 8 Workshop sekmesi ve modüller. Telefon ekranında bunların hepsi aynı anda yer istiyordu. Sonuç olarak kararlar yavaşlıyor, savaşlar uzuyordu: boss ortalama 33 tur, normal savaşlar ise 8 tur.

v2.1 derinliği korur, sürtünmeyi kaldırır:

* Kararlar **düşman** seviyesinde verilir, parça seviyesinde değil.
* Ekonomi altı sayaçtan oluşur.
* Workshop üç işlemden oluşur.
* Ekipman üç kategoriye ayrılır.

---

## 1. Karar 1 — Tek düşman hedefi

* Kartlar yalnız şu hedefleri alır: `enemy`, `self`, `all_enemies`, `none`.
* `part` ve `enemy_or_part` hedefleri kaldırıldı. 210 kartın hiçbiri artık parça hedeflemiyor.
* Sürükle-bırak bir düşmana yapışır (snap). Dokun-kart → dokun-düşman alternatifi de çalışır.
* Kart seçili değilken bir düşmana dokunmak bilgi penceresini açar ("detay isteğe bağlı"); asla saldırı yapmaz.
* Smart Preview, hedef düşmanın HP / Block kaybını gösterir. Ayrıca mekanizma durum değişimini, kurtarma (salvage) artışını ve Carve Mark değişimini gösterir. Gösterilen değer, commit sonucuna birebir eşittir.
* Etkisiz bir oyun (`no_effect`) oynanamaz. Enerji harcanmaz.

## 2. Karar 2 — Altı materyal, kalite yok

* Altı materyal var: Cloth, Stuffing, Wood, Metal, Mechanism, Ornament.
* **Damaged / Intact / Pristine kalitesi yoktur.**
* `decoration` yalnız migration için Ornament'in diğer adıdır.

## 3. Karar 3 — Sınırsız materyal havuzu

* Run havuzu altı negatif olmayan sayaçtan oluşur.
* Slot, stack limiti, kapasite, taşma ve "pending loot" yoktur.
* Ödül her zaman sığar, bu yüzden bundle'lar artık "sığmazsa bekler" mantığına ihtiyaç duymaz.

## 4. Karar 4 — Workshop: Craft / Upgrade / Recycle

Workshop'ta yalnızca üç sekme vardır.

| İşlem | Kural |
|---|---|
| **Craft** | Maliyet, karakter ve Blueprint doğrulanır; işlem atomiktir ve `txId` ile çift dokunmaya karşı güvenlidir. Dolu bir kategoriye üretmek önce karşılaştırma, sonra **Değiştir / İptal** onayı ister. Eski eşya geri dönüştürülür. |
| **Upgrade** | Equipment Level 1→2→3. 1→2 adımında bir **dal** (branch) seçilir. Level 3 dal etkisini ikiye katlar. Kart upgrade'i de bu sekmededir. |
| **Recycle** | Onay ister. Yatırılan materyalin floor(%50)'sini her türden geri verir. Geri dönüş her zaman maliyetten kesin olarak azdır, yani döngü yoktur. Savaşta Workshop işlemi yapılamaz. |

## 5. Karar 5 — Smart Salvage

Parça HP'si (dayanıklılık) yoktur. Her düşmanın **mekanizmaları** vardır:

* normal düşman: 1
* elite: 2
* boss: 4
* support: 0

Mekanizmalar belirli hamlelere bağlıdır. Durumları şunlardır:

* `active`
* `disrupted`: N düşman hamlesi boyunca bağlı hamle zayıflar.
* `disabled`: bağlı hamle kapanır veya değişir.
* boss için ek olarak `guarded`.

Kartlar şu üç şeyden birini veya birkaçını yapar:

1. Hasar verir.
2. Mekanizmayı bozar.
3. **Salvage** biriktirir. Salvage, zaferde sınırlı bir bonus loot satırına dönüşür.

Mekanizma seçimi deterministiktir: kart ailesi → mevcut niyete bağlı olan → öncelik → kararlı id.

**Boss koruması:**

* Devre dışı bırakma 2. fazdan itibaren mümkündür.
* Aynı anda en çok 2 mekanizma devre dışı olabilir.
* Bozulma bitince 1 hamlelik `guarded` penceresi açılır.
* Boss her zaman bir fallback saldırısına sahiptir.

## 6. Karar 6 — Hibrit crafting

Workshop üç tür çıktı üretir:

* **Ekipman**: kalıcı, kategori slotunda durur.
* **Bound Card**: ekipmana bağlı karttır. Ekipman değişir veya geri dönüşürse kart desteden bir kez çıkar.
* **Tek kullanımlık mekanizma**: Belt eşyası.

## 7. Karar 7 — Üç ekipman kategorisi

* Kategoriler: **Main Tool**, **Protection**, **Mechanism**. Her birinden bir tane takılır.
* 30 eski modül artık eşya değildir:
  * 22'si ekipman yükseltme **dallarına** dönüştü.
  * 8'i bir temel etkiye veya başka bir dala birleştirildi.
  * Eski kayıtlardaki modül örnekleri yarı değerle materyale çevrilir.

## 8. Karar 8 — Yönlendirmeli prosedürel zindan

Seed'li üreteç ve döngü / dal / çıkmaz kuralları korunur. Üzerine bir yönlendirme kontrolü eklendi:

* İlk savaş `early` kademededir.
* Açılış bölgesinde `late` savaş bulunmaz.
* Workshop'a en çok 1 savaşla ulaşılır, mesafe oranı ≤ 0,45'tir.
* Savaş kademesi mesafeyle artar.

## 9. Karar 9 — Üç zanaatkâr korunur

| Zanaatkâr | Kaynak | 06.1 kimliği |
|---|---|---|
| Tailor | Thread | Stitch Doll yardımcı. Yardımcı ve iyileştirme boss savaşını uzatmamalıdır. Bu yüzden Doll'un tur sonu hasarı 3'ten 4'e çıktı. |
| Clockmaker | Wind-Up 0/6 | Program Queue hedefi bir **EnemyInstance UID**'dir. Hedef ölürse fallback devreye girer, o da yoksa `target_gone` ile fizzle olur. Ana Mekanizma Jam/Repair yapar. **06.1:** pasif tur başı kurma sınırda durur ve kilitlenmez; yalnız aktif aşırı kurma kilitler. |
| Carver | Sharpness | Keen vuruşlar, **düşman seviyesinde** Carve Mark ve hassas salvage. Keen hasarı = taban + Sharpness + 2 × Mark. Mark'lar kartla tüketilir; vuruş sonrası 1 Sharpness köreltir. |

## 10. Karar 10 — Düşman ganimeti

Zaferde **bir kez** şunlar verilir:

* taban materyal
* sınırlı salvage bonusu
* elite / boss satırı
* düşmanın Blueprint'i

Blueprint kuralları:

* Yalnız kendi zanaatkârının (veya ortak) Blueprint'leri düşer.
* Aynı Blueprint tekrar düşmez.
* Bilinen bir Blueprint yerine veri dosyasında tanımlı alternatif materyal verilir.

Yenilgide hiçbir şey verilmez.

## 11. Karar 11 — Üç kart yaşam döngüsü

1. **Deste**: normal kartlar.
2. **Bound**: ekipmanla gelir, ekipmanla gider.
3. **Mechanism Belt** (3 slot):
   * Belt eşyası Enerji ister (her birinin maliyeti en az 1).
   * Çekme destesine **girmez**.
   * Kullanınca run boyunca tükenir.
   * Belt doluyken yeni eşya için **Değiştir / İptal** seçeneği sunulur.

## 12. Karar 12 — Tarifler

* Temel tarifler başlangıçta açıktır: her sahip için 5, toplam 20.
* İleri tarifler keşifle açılır (40): ilk Workshop ziyareti, sandık, elite ve düşman Blueprint'leri.

## 13. Karar 13 — Tempo hedefleri (bot turu; insan süresi değildir)

| Savaş | Tur |
|---|---|
| Kolay | 2–4 |
| Standart | 3–6 |
| Çoklu | 4–8 |
| Zor normal | 5–9 |
| Elite | 7–12 |
| Boss | 10–18 |

* Toplu HP kesintisi yapılmaz.
* Her HP veya davranış değişikliği gerekçe ve eski/yeni değer ile kaydedilir (Balance Report).
* Boss çok fazlıdır.
* 65–90 dakikalık run hedefi **DOĞRULANMADI**: insan playtest yapılmadı.

## 14. Karar 14 — Run süresi

65–90 dk hedeftir. Bot tur sayıları insan süresi değildir. İnsan playtest'i: **NOT RUN**.

## 15. Karar 15 — Boss geçişi

Grand Toy Keeper yenilince şunlar olur:

* boss materyali
* benzersiz boss Blueprint'i
* 3 karttan 1 kart veya Skip
* **eksik HP'nin %30'u** kadar iyileşme (floor, en az 1, bir kez)
* kısa Workshop hazırlığı
* kayıt

Bu bir **tam oyun zaferi değildir**. **Assembly Floor açılmaz**: `storage_halls_complete`, `next: assembly_floor`, `auto_transition: false`.

## 16. Karar 16 — Mobil arayüz

* Temel bilgiler her zaman görünür: HP, Enerji, el, End Turn, niyet, Belt.
* Ayrıntılar isteğe bağlı açılır: düşman bilgi penceresi, materyal paneli, yardım.
* Eski HUD (Satchel, parça listesi, pending loot) yoktur.
* Her kontrol en az 48 CSS px'tir.
* Hedef görünümler: 640×360, 844×390, 880×360.
* Seed normal profilde gizlidir (yalnız `?qa=1`).

**Öğretici:**

* Savaş öğreticisi kısadır (4 adım), atlanabilir, tekrar oynatılabilir ve sürümlüdür (v2).
* Workshop tanıtımı ilk ziyarette bir kez gösterilir (v1) ve Yardım menüsünden tekrar açılır.
* Codex'te parça ve kalite metni yoktur.

## 17. Save (schema 7)

| Eski veri | Göç kuralı |
|---|---|
| Kaliteli materyaller | Değer korunarak havuza aktarılır: Damaged ×1, Intact ×2, Pristine ×3. Kayıp veya çoğalma yoktur. |
| Ekipman | Kategoriye eşlenir. |
| Modüller | Dala dönüşür ya da yarı değerle iade edilir. |
| Consumable | Belt'e aktarılır; taşanlar iade edilir. |
| Kart ID'leri, upgrade'ler, Bound Card'lar | Korunur. |
| Süren savaş | Mekanizmalara eşlenir; salvage yalnız kırılmış veya sökülmüş parçalardan sayılır. |

* Oyuncuya bir kez **göç bildirimi** gösterilir. Kayıt asla sessizce silinmez.
* Eski kayıt karşılıksız materyal, ekipman veya kart kazandırmaz.

---

## 18. İPTAL EDİLEN v2.0 kuralları

| v2.0 bölümü | İptal edilen kural | Yerine |
|---|---|---|
| §7 Combat | "body veya part tap", "büyük part selector", enemy HUD'da "part durumları" | §1 tek hedef, mekanizma çipleri ve bilgi penceresi |
| §8 Salvage | Parça durability, dismantle resistance, Active/Broken/Removed, exposed/loose/secured, ×1.25 part weakness, Damaged/Intact/Pristine kaynakları ve "Kırma / Sökme" tablosu | §5 Smart Salvage (mekanizma + salvage) |
| §9 Carver | "expose, secure, precision dismantle, pristine", "parça kontrolü" | §9 düşman seviyesinde Carve Mark ve Keen |
| §10 Workshop | 8 işlem (Modules, Dismantle, Inventory, Repair, Convert ayrı sekmeler), "kalite ve kapasite doğrulanır", "30 modül" eşya olarak | §4 üç işlem, §7 dallar |
| §11 Materyal | 18 varyant, stack limiti 20, 8→24 slotlu çanta, 3 aktif modül slotu, pending ödül / kapasite engeli, "yer yoksa HP düşmez" kuralı | §2 ve §3 altı sayaç; ödül her zaman sığar |
| §13 Boss | "Hedeflenebilir parça" sütunu, "zorunlu parça kırma yok", "Removed parça etkisi"; Grand Toy Keeper HP 220 | §5 mekanizmalar; Keeper HP **200** (Balance Report) |
| §14 Ödül | "part loot", "ödül kapasite engeli varsa pending state" | §10 tek seferlik ödül satırları |
| §17 UI | Combat "büyük part selector", Workshop "8 işlem sekmesi", Inventory "type/quality filtre, stack/kapasite, module" | §16 |
| Ek A — Grand Toy Keeper "Parçalar" | Parça durability/resistance değerleri | Aynı adlı 4 **mekanizma** (Sorting Claw, Collection Drawer, Bell Collar, Making Core). Bağlantılar korunur; değerler `data/enemies/storage_halls.json` içindedir. |
| Ek A — Bell summon cycle | cooldown 3 | cooldown **4**; Bell Collar bozulunca 5 (Balance Report) |

## 19. Kapsam dışı (06.1)

Bu fazda şunlar eklenmedi: yeni biome, 4. karakter, yeni kart / materyal / modül, meta sistem ve final ChatGPT asset'leri.
