# Test Matrisi

GDD §18 maddeleri, onları sınayan testler ve durum. B = `tests/unit`, S = `tests/scenario`, T = tarayıcı (`tests/e2e/specs.mjs`), D = denge simülasyonu. Ayrıntılı sonuçlar `QA_REPORT.md` dosyasındadır.

| GDD maddesi | Test | Durum |
|---|---|---|
| İlk servis ve ödeme ilk 5 dakikada, gerçek arayüzle | T tutorial-1280x720, -844x390, -740x360 | PASS |
| 2. gün teslimatı | S 6 gün boş başlangıç; T day-cycle | PASS |
| Yanlış masa, son porsiyon yarışı, koltuk yarışı, iptal, dolu bar | B servis ve bar testleri | PASS |
| Çift tıkta tek ödeme | B servis zinciri; T no-click-through | PASS |
| Aşçı ile oyuncu aynı barda | B aşçı; S 24 koltuk yükü | PASS |
| 48 tarif gerçek istasyonda pişer ve satılır | B 48 tarif; S 48 tarif satışı | PASS |
| 36 mobilya: yerleştir, döndür, depola, geri al; geçersiz yer reddi | B mobilya testleri; T furniture | PASS |
| 24 koltuk, gerçek yol bulma, 4 çalışan | S 24 koltuk yükü; T perf | PASS |
| 15 ürün × 4 evre, yağmur, sulanmama, ağaç, 8 balık | B bahçe, ağaç, balık; T garden-forest-fish | PASS |
| 6 harita, kapılar, hızlı yolculuk | B harita; S 6 harita yürüyüşü; T maps-seasons | PASS |
| 56 → 57. gün, 8 festival, 16 olay | B mevsim; D kapsam | PASS |
| 24 görev türü, 30 öykü, 36 başarı | B müdavim ve bölüm; D kapsam | PASS |
| Servisin her anında kayıt ve yükleme | B kayıt testleri; S her sabah yeniden yükleme | PASS |
| Bozuk birincil → yedek, ikisi de bozuk, geçersiz içe aktarma | B kayıt; T save-recovery, import-export | PASS |
| Kota dolu, depolama kapalı, iki sekme | B kayıt; T quota, multi-tab | PASS |
| Yeniden yükleyerek hava, olay, balık değiştirilemez | B yeniden yükleme | PASS |
| file:// ve http, ağ kapalı | T tutorial-*, http, web-zip, static-scan | PASS |
| 10 sn beklemede ve gizli sekmede zaman durur | T pause-10s | PASS |
| Dikey ekran uyarısı | T rotate | PASS |
| Klavye, odak, geri; panel arkasına tık geçmez | T controls, no-click-through | PASS |
| TR ve EN taşma, 12 px yazı, 44 px hedef | T layout-* | PASS |
| Ses: ilk dokunuş, sessiz, gizli sekme | T audio | PASS |
| Varlık görüntüleyici %100 kapsam | T viewer; B içerik | PASS |
| R0 → R5 → final → serbest oyun | S 45 gün; T finale; D | PASS |
| 20 tohum × 30/56/100 gün denge | D | PASS |
| Oyuncu olmadan sınırsız gelir yok | S idle | PASS |
| Safari, Firefox | — | SKIPPED: tarayıcı bu ortamda yok |
| Gerçek Android ve iOS telefon | — | SKIPPED: cihaz yok |
| Müzik ve seslerin kulakla dinlenmesi | — | SKIPPED: yalnız sinyal ölçüldü |
| Dış oyuncu testi | — | SKIPPED: yapılmadı |
