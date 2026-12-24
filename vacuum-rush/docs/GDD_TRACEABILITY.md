# GDD izlenebilirlik tablosu

"Test" sütunu, maddeyi doğrulayan komutu verir. "Gözle" yazanlar ekran görüntüsünden incelendi, otomatik testi yoktur.

| GDD | Gereklilik | Durum | Nerede | Test |
|---|---|---|---|---|
| §2, §8 | 20 dünya, 400 benzersiz kimlik, TR/EN ad | Tamam | `content/worlds.js`, `content/objects.js` | `npm test` |
| §2 | 10 makine, 20 kaplama, 3 × 200 geliştirme | Tamam | `content/vacuums.js`, `content/economy.js` | `npm test` |
| §3 | İlk öğretici ve ilk sonuçta isteğe bağlı Güç önerisi | Tamam | `app.js`, `ui/screens.js` | `e2e flow`, gözle |
| İstek | Sağda joystick, varsayılan kontrol | Tamam | `game/input.js` | `e2e flow`, `e2e release` |
| §4 | Göreli sürükleme, ikinci parmak, iptal, WASD, parmağı izleme (ayardan seçilir) | Tamam | `game/input.js` | `e2e flow`, `e2e release` |
| §4 | Bekleme → çekim → dönme → giriş, bir kez sayma | Tamam | `game/sim.js` | `npm test` |
| §4 | Mobilyadan geçmeme, emişin engelle kesilmesi | Tamam | `game/sim.js` | `npm test` |
| §4 | Malzemeye göre parçacık, coin uçuşu ve toplamı, seri rengi, kırıntılar, parlatma halkası | Tamam | `game/view.js` | Gözle |
| §5.1 | %80, %90, %100 sınırları; en iyi yıldız düşmez | Tamam | `meta/profile.js` | `npm test` |
| §5.2 | 200 sabit yerleşim, adet ve ağırlık oranları, altın kotası | Tamam | `content/levels.js` | `npm test` |
| §5.2 | Her eşya temel menzilden erişilebilir | Tamam, 200/200 | `content/levels.js` | `npm test`, `npm run sweep` |
| §5.3 | Dünya ve bölüm kilitleri, şampiyon ekranı | Tamam | `ui/screens.js` | `npm test`, `e2e flow` |
| §6 | Maliyet ve stat formülleri, ödüller, %65 tekrar | Tamam | `content/economy.js`, `meta/profile.js` | `npm test` |
| §6.1, §6.2 | Makine ve kaplama kilitleri | Tamam | `meta/profile.js` | `npm test` |
| §7 | Günlük oda, sonsuz mod, koleksiyon | Tamam | `content/levels.js`, `meta/profile.js` | `npm test`, `e2e flow` |
| §9 | Yalnız kodla çizilmiş sanat | Tamam | `art/` | Kaynak taraması `npm test` içinde |
| §10 | Tüm ekranlar, 8 ekran boyutu, iki dil | Tamam | `ui/` | `e2e ui0..ui3` |
| §11 | Reklam ve satın alma yok, ödül arayüzü gizli | Tamam | `meta/profile.js` | `npm test` |
| §12.1 | A/B kayıt, sağlama, bozuk kayıttan dönüş, sekme çakışması | Tamam | `save/store.js` | `npm test`, `e2e flow` |
| §12.2 | 386 eşya ile performans | Tamam, sınırlar raporda | `game/view.js` | `tests/perf.cjs` |

## GDD'den bilinçli sapmalar
1. **Çekim ivmesi 220 yerine 520, üst sınır 1500 yerine 2600.** Belgedeki değerle hareket ağır kalıyordu. Belge merkezi ayara izin veriyor.
2. **Dünya kütle çarpanına küçük bir kare terim eklendi** (`0,022 × (w−1)²`). Dünya 20'de çarpan 5,56 yerine 13,5. Neden: `BALANCE_REPORT.md`.
3. **İlk 5 bölümde 6-12 yerine 19-32 satın alma yapılabiliyor.** Belgedeki maliyet ve ödül formülleri birebir uygulandığında çıkan sonuç bu. Formülleri değiştirmedim.
4. **%100 kutlaması 0,6 yerine 1,9 saniye sürüyor** (azaltılmış harekette 0,7), başı ağır çekim. Temiz zeminin görünmesi için.
5. **W20_O02 Türkçe adı "Star sticker" yerine "Yıldız çıkartması".** Listede İngilizce kalmıştı.
6. **Zeminde ince bir toz katmanı var.** Üstünde küçük kırıntılar da var. Yalnız görsel, yüzdeyi etkilemez ve süpürge geçtikçe silinir. Eşyaların gidişi her zaman ayrıca görünür; %100'de köşelerde kalan toz kısa bir parlatmayla silinir.
7. **Ses yok.** Belgede sessiz sürüm kabul ediliyor. Ayarlarda ses düğmesi de gösterilmiyor.
8. **Joystick varsayılan kontrol.** Belge ekranda joystick istemiyordu; 1.1'de oyun sahibinin isteğiyle eklendi. Kaydırma ayardan seçilebiliyor.
9. **Parçacık üst sınırı orta ayarda 90 yerine 160, yüksekte 160 yerine 320.** Daha güçlü görsel isteği için. Düşük ayar belgedeki gibi 30. Kırıntılar bu sınıra dahil değil; kare hızı düşerse efektler kendiliğinden azalıyor.

## Benzerlik notu
200 bölümün plan metni benzersiz. Mobilya koordinatları karşılaştırıldığında 197 farklı yerleşim var; aynı koordinatları kullanan birkaç bölüm farklı dünyalarda, farklı mobilya, eşya ve dağılımla kuruluyor.
