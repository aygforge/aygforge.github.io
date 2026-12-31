# Kaynak gerçekler

## Hangi belge geçerli
1. Sahibinin son yazılı isteği
2. `Orbforge_GDD_v1.0` (kurallar, içerik sayıları, hedefler)
3. Ana geliştirme promptu (sıra, geçitler, teslimler)
4. `docs/DECISIONS.md` (gerekçeli sayı ve ayrıntı sapmaları)
5. Kod. Sayıların tek kaynağı `src/core/config.js` ve `src/data/*`'dır; ekran metinleri sayıları oradan okur.

İçerik sayıları hiçbir yerde elle yazılmaz: `src/data/registry.js` tablolardan sayar, `validate()` kimlik, başvuru, metin ve sayı hatalarını listeler. Oyun, varlık görüntüleyici, manifest ve testler aynı kayıttan beslenir.

## Koşu durumları
```
PREP ──atış──> (küre çözülür) ──> PREP
PREP ──savaşı başlat──> BATTLE ──> WAVE_RESULT
WAVE_RESULT ──> UPGRADE_CHOICE ──> CHAPTER_CHOICE ──> PREP (sonraki dalga)
WAVE_RESULT / UPGRADE_CHOICE / CHAPTER_CHOICE ──> RUN_RESULT
RUN_RESULT ──(zaferden sonra, istenirse)──> CHAPTER_CHOICE (sonsuz)
```
| Durum | İzin verilen işlemler |
|---|---|
| PREP | Harcama, satış, birleştirme, diziliş, modül, element, nişan, atış |
| Küre çözülürken | Yalnız duraklat ve atla |
| BATTLE | Yalnız duraklat, hız, bilgi |
| WAVE_RESULT | Rapor, ilerle. Ödül bir kez verilir |
| UPGRADE_CHOICE / CHAPTER_CHOICE | Tek seçim; seçim kimliği ikinci kez kullanılamaz |
| RUN_RESULT | Sonuç, aynı kodla dene, yeni koşu |

Kurallar `src/sim/run.js` içindedir ve ekrandan bağımsız olarak reddeder. Arayüz yalnızca çağırır.

## Zaman
Fizik 1/120 sn, savaş 1/60 sn sabit adımla ilerler. Ekran karesi sadece kaç adım koşulacağını söyler; üst sınır vardır, sekme gizlenince süre birikmez. 1×, 2×, 3× aynı sonucu verir.

## Rastgelelik
`src/core/rng.js` her koşu tohumundan ayrı akışlar üretir ve durumlarını kayda yazar. Görsel akış oyun akışlarını etkilemez.

## Kayıt
| Kayıt | İçerik | Ne zaman |
|---|---|---|
| Profil | keşif, kilit, XP, başarım, rekor, ayar | her olaydan sonra |
| Koşu | dalga, para, birlikler, modüller, güçler, akış durumları | yalnız güvenli durumlarda |

Yazma sırası: önce yedekler kaydırılır, sonra ana kopya. Okumada sağlama toplamı tutmayan kopya atlanır ve oyuncuya söylenir. İçe aktarma tür, aralık, sürüm, boyut (1 MB) ve tehlikeli anahtar denetiminden geçer.

## Test planı
| Katman | Araç | Kapsam |
|---|---|---|
| Veri | `tests/unit/data.mjs` | T001, T042 |
| Fizik ve ekonomi | `physics.mjs`, `economy.mjs` | T002–T016, 60 modül × 3 kademe, 12 küre, 8 ocak |
| Savaş | `combat*.mjs` | T017–T027, 48 birlik, 96 düşman, savaş güçleri |
| Koşu ve kayıt | `runs.mjs`, `save.mjs` | T026–T041, T050 |
| Gerçek sayfa | `tests/browser/*.mjs` | T034, T036, T038, T039, T041–T050 |
| Denge | `tools/balance-report.mjs` | GDD §16 hedefleri |
| Ulaşılabilirlik | `tools/scenarios.mjs` | 30 sınavın her biri 30 kez oynanır |

Sonuçların tek kaynağı `deliverables/Orbforge_QA_REPORT.md` dosyasıdır; `tools/qa-report.mjs` testleri koşup o dosyayı yazar.
