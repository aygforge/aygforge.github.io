# Çeviri (i18n)

Oyunun kaynağı Türkçedir. İngilizce sürüm derlemede üretilir: `tools/build.mjs`, `src/**/*.js` içindeki
oyuncuya görünen her metni (düz dizgi ve şablon dizgi) `i18n/en.json` karşılığıyla değiştirip ikinci bir paket
(`game.en.js`) yazar. Oyun mantığı ve kayıt biçimi iki dilde aynıdır.

- **Dil seçimi:** İlk açılışta `index.html` içindeki yükleyici dil sorar ve seçimi `localStorage` `tof.lang`
  anahtarına yazar. Sonraki açılışlarda doğrudan o dilin paketi yüklenir. Ayarlar → "Dil / Language" dili
  değiştirip oyunu yeniden yükler. `?lang=tr|en` adres parametresi seçimi atlar (testler bunu kullanır).
- **Tek dosya sürüm** (`dist/TidesOfFortune.html`) iki paketi de içinde taşır; web/Android sürümü
  `game.js` (Türkçe) ve `game.en.js` (İngilizce) dosyalarını kullanır.
- **Etiket sınıflandırmaları:** Seçenek etiketine bakarak animasyon ya da bonus seçen kod
  (`kit.js`, `scenes.js`, `EventSystem.js`) `srcLabel()` ile etiketin Türkçe kaynağını kullanır; böylece
  İngilizce sürümde de aynı sonucu verir.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `source.json` | Araçla çıkarılan kaynak metinler (`id`, anahtar, tür, dosyalar) |
| `work/NNN.tr.tsv` | Çevrilecek metinler (`id<TAB>Türkçe`) |
| `work/NNN.en.tsv` | Çeviriler (`id<TAB>English`; `=` metni aynen bırakır) |
| `manual.tsv` | Araç kuralına uymayan ya da sonradan eklenen metinler (`Türkçe<TAB>English`) |
| `en.json` | Derlemenin kullandığı sözlük (`node tools/i18n-compile.mjs` üretir) |
| `GLOSSARY.md` | Terim ve ad karşılıkları |

## Yeni metin eklerken

1. Metni koda Türkçe yazın.
2. `npm run build` çevirisi olmayan metni listeler ve durur.
3. Karşılığını `i18n/manual.tsv` dosyasına ekleyin, `node tools/i18n-compile.mjs` çalıştırın, yeniden derleyin.
4. Şablonlarda `${…}` ifadeleri anahtarda `{0}`, `{1}` olarak görünür; çeviride aynı yer tutucular kalmalıdır.

**Aynı kelime farklı yerde farklı anlamdaysa:** anahtarı dosya yoluyla yazın: `src/data/crew.js::Savaş<TAB>Combat`. Bu çeviri yalnızca o dosyada geçerli olur, diğer yerlerde genel çeviri (`Savaş` → Fight) kullanılır.

`node tools/i18nscan.cjs` İngilizce sürümü arayüzden oynatıp ekrana gelen metinlerde Türkçe kalıntı arar.
