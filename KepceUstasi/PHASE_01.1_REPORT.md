# Ladle Master V1.5 — Phase 01.1 Raporu (Menemen zorluk ve oyun hissi)

Tarih: 11 Aralık 2026 · Temel: Phase 01 (commit `b7be526`) · Durum: **manuel oynanış testine hazır, Phase 02 başlamadı.**

## Sorun ve neden

Manuel test (ilk yenilgi L8, 14 savaş, L1–7 geliştirmesiz rahat) ve Phase 01 bot örneği aynı sonucu verdi. Kodda bulunan nedenler:

- **L3:** düşmanların çoğu yumurta (2–3 can). Yalnız HP çarpanı (×1,4) bunu neredeyse hiç zorlaştırmıyordu.
- **L5:** mini boss ayrıca bir tehdit oluşturmuyordu (kalkan yok, temas hasarı 1).
- **L8:** "rush near" bölümü. Hızlı biberler şefe yakın doğuyor (x 0,53–0,59) ve tam ×1,6 HP alıyordu; ani sıçramanın kaynağı buydu.
- **L10:** boss'un tehdidi yalnız HP'den geliyordu (67 can, 4 kalkan); iyi yetenek kombinasyonuyla hızla eriyordu.

## Değişiklikler (yalnız Menemen L1–L10)

Merkezi tablo: `src/data/v15/economy_v15.json → difficulty.menemen`. Bölüm 2–12 Phase 01 eğrisinde kaldı (Phase 07).

| Ch | Önce (Phase 01) | Sonra (Phase 01.1) |
|---|---|---|
| 1 | ×1,0 | aynı |
| 2 | ×1,05 | aynı |
| 3 | ×1,4 (yumurta 3, domates 8, biber 6) · final 25 can, temas 1 · doğuş 0,66–0,72 · dalgalar 3/3/3/4 düşman | ×1,5 · **yumurta 5** (×2,5), domates 9, biber 6 · **final 36 can, temas 2** · **doğuş 0,60–0,66** · **dalgalar 3/4/5/6** (2. dalga +1 biber, 3. +2 domates, 4. +1 biber +1 yumurta; tarif aynı) |
| 4 | ×1,1 | **×1,0** (rahatlama) |
| 5 | ×1,55 · mini boss 43 can, kalkan 0, temas 1 | ×1,35 · **mini boss 45 can, kalkan 6, temas 2, %50 canda bir kez +4 kalkan** (mevcut L25 "Elit Şapka" kuralı) · **daha yakın başlar (0,60)** |
| 6 | ×1,2 | ×1,15 |
| 7 | ×1,25 | ×1,35 (kontrollü artış) |
| 8 | ×1,6 (biber 8, domates 11) · final 42 · doğuş 0,53–0,59 | ×1,5 · **biber 7** (×1,35) · final 39 · **doğuş 0,55–0,61** (rush kimliği korunuyor) |
| 9 | ×1,3 | **×1,1** (geliştirmenin karşılığı) |
| 10 | ×1,6 normal · boss 67 can, kalkan 4 | ×1,4 normal · **boss 105 can, kalkan 6** · ek fazlar: %50'de +8 kalkan, %40'ta 2 domates çağırır, %30'da öfke (hızlanır, temas +1). Mevcut %60 çağırma ve koruma ritmi korunuyor |

- Yeni mekanik yok; kullanılanlar oyunda zaten var: V1 boss faz türleri (shield/summon/enrage) ve "Elit Şapka" kuralı.
- Bunları yalnız L10 hikâye boss'una bağlamak için `EnemyDirector`'a küçük bir veri kancası eklendi.
- Ortak `giant_tomato` tanımı değişmedi. Boss Mutfağı L10 değerleri V1.4.9 ile aynı (42 can, 4 kalkan, faz yok; test ediliyor).
- Bahşiş, ilk tamamlama, enerji, geliştirme formülleri, kayıt, reklam ve fizik değişmedi.

## Hedefli bot testleri

Her satır 6 seed, "average" (orta isabet) politikası, ilk sunulan kartı alan bot. Değerler: kazanma / kalan ortalama can. **Bot sonucu insan oynanışına kanıt değildir.**

| Test | Ana gelişim H/C/S | Önce | Sonra |
|---|---|---|---|
| L3 geliştirmesiz | 0/0/0 | 6/6 · 4,5 | **3/6 · 1,5** |
| L3 erken geliştirme | 2/3/0 (268 bahşiş) | 6/6 · 6,0 | 5/6 · 2,5 |
| L3 yalnız L1–L2 bahşişi | 3/1/0 · 0/3/1 (~215) | — | 4/6 · 1,7 · 3/6 · 2,0 |
| L4 rahatlama | 2/3/0 | 6/6 · 5,7 | 6/6 · 6,3 |
| L5 geliştirmesiz | 0/0/0 | 6/6 · 3,7 | **4/6 · 1,7** |
| L5 erken geliştirme | 3/3/1 | 5/6 · 3,2 | 6/6 · 4,2 |
| L6 / L7 | 4/3/2 · 5/4/2 | 6/6 · 4,2 · 6/6 · 5,7 | 6/6 · 4,2 · 6/6 · 5,7 |
| L8 geliştirmesiz | 0/0/0 | 0/6 · 0 | 1/6 · 0,7 |
| L8 orta geliştirme | 10/6/4 | 3/6 · 0,8 | **5/6 · 4,0** |
| L9 | 10/6/4 | 6/6 · 6,3 | 6/6 · 7,0 |
| L10 zayıf geliştirme | 6/6/3 | 4/6 · 2,8 | **1/6 · 0,7** |
| L10 normal kartlar | 10/6/4 | 5/6 · 4,5 | 6/6 · 2,8 |
| L10 hasar kombinasyonu | 10/6/4 "dmg" | 6/6 · 5,5 | **3/6 · 2,5** |
| L10 kontrol kombinasyonu | 10/6/4 "control" | 5/6 · 3,3 | 4/6 · 4,0 |
| L10 dayanıklılık kombinasyonu | 10/6/4 "sustain" | 6/6 · 5,3 | 5/6 · 4,7 |

**Yorum:**

- L3 ve L5 artık geliştirmesiz botun yaklaşık yarısını durduruyor; erken geliştirmeyle geçiliyorlar.
- L8 hâlâ duvar ama orta geliştirmeyle çözülüyor (sıçrama yumuşadı).
- L10 en uzun (35–42 tur) ve en tehditkâr savaş. Saf hasar kombinasyonuyla hızlı öldürmek artık güvenli değil.
- Geliştirmesiz kazanmak hiçbir bölümde imkânsız değil (L8 1/6, L10 geliştirmesiz 0/6 ama iyi beceriyle mümkün).

**L3 öncesi bahşiş:** L1 + L2 ilk tamamlamalar ~200–220 bahşiş getirir.

- Bu, 4 seviyeye yeter (örn. Hasar 3 + Can 1, ya da Can 3 = +1 maks. can).
- Belirgin kazanç ~270 bahşişte geliyor; bir L1 tekrarı (~70) ya da yenilen L3 denemesinin öldürme bahşişi (~20–35) bunu karşılıyor.
- Bahşiş ödülleri talimat gereği değiştirilmedi.

## Testler

| Kontrol | Sonuç |
|---|---|
| `npm test` | **165/165 PASS** (yeni: Phase 01.1 Menemen testi: tarif ulaşılabilirliği, mini boss kuralları, L8 doğuşu, L10 fazları yalnız hikâyede, Boss Mutfağı değişmedi, faz bir kez tetiklenir) |
| Browser smoke (`build:test`) | v15-phase01 15/15, recovery (reklam kapısı 120/180 sn, no-ads, kozmetik, ses) 13/13, resume, first-run, v1-ui 3/3, winterfest — hepsi PASS |
| Standalone HTML | `file://` TR/EN açıldı, sayfa hatası yok |
| Kaynak ZIP | çıkarılıp `npm ci && npm test && npm run build` PASS |
| İnsan oyun hissi | **NOT RUN** — manuel teste bırakıldı |
| Gerçek Android / AdMob | **NOT RUN** |

## Açık riskler

1. Bot sonuçları 6 seed ile gürültülü. Asıl karar manuel testte.
2. L10 boss'unda yeni faz etiketleri ("+8 kalkan", "hızlandı") V1 boss metinlerini kullanıyor; tarayıcıda savaş sahnesi içinde görsel olarak ayrıca kontrol edilmedi (aynı olay yolu L30+ boss'larında kullanılıyor).
3. Bölüm 2–12 bilinçli olarak Phase 01 eğrisinde. Menemen'den sonra zorluk algısı değişebilir (Phase 07).

## Kısa manuel test

1. Yeni kayıt, L1 → L2 → L3 **geliştirmesiz**: L3 zorlamalı (dalgalar kalabalık, final 2 hasar vurur).
2. 200–270 bahşişle Hasar/Can al, L3 → L4: L4'te rahatlama hissi.
3. L5 mini boss: kalkan + yarı canda ek kalkan, belirgin mücadele.
4. L6–L7 hafif artış, L8 duvar ama önceki kadar ani değil, L9 rahat.
5. L10: en uzun ve tehditkâr savaş; kalkan, çağırma ve öfke fazları görülmeli.
6. Boss Mutfağı (açıksa) L10 boss'u eskisi gibi olmalı.
