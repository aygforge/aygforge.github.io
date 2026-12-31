# ORBFORGE: Aetherfall

Küre bırak, üç eş birliği birleştir, çekirdeği yatay üç hatta savun. Otuz dalga, üç bölge, üç boss.

Bütün görseller piksel sanattır ve oyun açıkken kendi kodumuzla çizilir; dış görsel ya da yazı tipi yoktur.

Oyun tek bir HTML dosyasıdır. İnternet, kurulum, hesap ve eklenti gerekmez.

## Başlatma
1. `Orbforge_Standalone.html` dosyasını indirin.
2. Çift tıklayın ya da bir tarayıcıya sürükleyin.
3. **Yeni Koşu**'ya basın. İlk koşu kısa bir eğitimle açılır, istediğiniz an geçebilirsiniz.

Telefonda ekranı yatay tutun. Dokunmatik cihazlarda ana menüdeki ve üst çubuktaki **tam ekran** düğmesi tarayıcı çubuklarını gizler.

`Orbforge_AssetViewer.html` oyundaki bütün görselleri ve sesleri aynı çizim koduyla gösterir. Sınıf, element, yıldız, biyom, kademe, evre ve hareket süzgeçleri vardır. "Hepsini çiz ve denetle" düğmesi her kimliği çizip boş ya da hatalı olanı listeler.

> Bu dosya **tam içerikli QA ön izlemesidir** ve ekranda öyle işaretlidir. Mağaza yapısı ayrıdır ve doğrulanmış satın alma olmadan yalnız demoyu açar.

## Nasıl oynanır
| Adım | Ne olur |
|---|---|
| Küreyi bırak | Küre panoda sekip bir kapıya iner. **Kapı** birliğin sınıfını, **çarptığı kristaller** elementini, **topladığı enerji** yıldızını ve sayısını belirler. |
| Birleştir | Sınıfı, elementi ve yıldızı aynı üç birlik, bir üst yıldızlı tek birlik olur. En fazla 5 yıldız. |
| Diz | Önde muhafız ve savaşçı, arkada nişancı, büyücü ve destekçi. Birliğe, sonra yere dokunun ya da sürükleyin. |
| Savaş | Birlikler kendiliğinden dövüşür. Hızı 1×, 2× veya 3× yapabilirsiniz. Sonuç hızdan etkilenmez. |
| Geliştir | **Altın** küre ve birlik alır. **Arkana** pano modülü alır, yuva açar, modül yükseltir. |

Her dalgada bir küre ücretsizdir. Hazırlıkta süre sınırı yoktur.

## Kontroller
| İşlem | Klavye | Gamepad | Fare / dokunma |
|---|---|---|---|
| Nişan | ← → veya A D | Sol çubuk | Panoya dokun, kaydır |
| Küreyi bırak / atışı geç | Boşluk | A veya X | Küreyi Bırak |
| Savaşı başlat | Enter | RT | Savaşı Başlat |
| Birleştir | M | LT | Birleştir |
| Mağaza | S | Y | Mağaza |
| Hız | 1 2 3 | LB RB | 1× 2× 3× |
| Duraklat / geri | Esc | Start, B | Duraklat |
| Menüde gezinme | Tab, ok tuşları | Yön tuşları | – |

Klavye tuşları Ayarlar'dan değiştirilebilir.

## Ayarlar
Efekt ve müzik sesi, sessiz, azaltılmış hareket (sistem / açık / kapalı), sarsıntı, parlama, hasar sayıları, yüksek karşıtlık, otomatik birleştirme (kapalı / yalnız yedek / hepsi), görüntü kalitesi, altı dil (Türkçe, İngilizce, Almanca, Fransızca, İspanyolca, Brezilya Portekizcesi), tuşlar, kayıt dışa ve içe aktarma, eğitimi yineleme, sıfırlama.

Kayıt yalnızca bu tarayıcıda tutulur. Tarayıcı verisini silerseniz kayıt da silinir; önce **Dışa Aktar** ile dosyaya alın ya da metni kopyalayın. Dışa aktarılan dosya profildir, yarım kalan koşuyu içermez.

## Desteklenen tarayıcılar
Chromium 159 ile denendi (`file://`, ağ kapalı). Kod ES2020, Canvas 2D ve Web Audio kullanır; güncel Chrome, Edge, Firefox ve Safari'de çalışması beklenir ama **Firefox ve Safari'de denenmedi**. Gerçek telefon ve tablette de denenmedi, dokunmatik ekranlar tarayıcı benzetimiyle sınandı.

## Kaynaktan derleme
Node.js 22 veya üstü yeter; bağımlılık yoktur.

```
node tools/build.mjs                    # tek dosyalık oyun + varlık görüntüleyici
node tools/build.mjs --channel store    # mağaza yapısı: platform-templates/www/index.html
node tests/run.mjs                      # kural, fizik, savaş, ekonomi, kayıt testleri
node tests/run.mjs physics --json x.json   # tek dosya, sonucu JSON olarak yaz
node tests/browser.mjs                  # gerçek sayfada testler (Playwright + Chromium gerekir)
node tools/balance-report.mjs 40        # denge ölçümü, her satır 40 tohum
node tools/scenarios.mjs 30              # 30 ustalık sınavı geçilebiliyor mu
node tools/qa-report.mjs                # testleri koşar ve QA raporunu yazar
node tools/package.mjs                  # bütün teslim dosyalarını üretir
```

`index.html` geliştirme sayfasıdır ve yerel bir web sunucusu ister. Oyun için ona gerek yoktur.

| Klasör | İçerik |
|---|---|
| `src/data` | Birlik, küre, modül, güç, ocak, biyom, düşman, mod, başarım tabloları ve altı dil dosyası |
| `src/sim` | Fizik, koşu ve ekonomi, savaş, sinerji, ilerleme, deneme oyuncusu. Ekran kodu içermez |
| `src/render`, `src/audio` | Piksel çizici, palet, yazı tipi, bütün çizimler ve sesler; çalışırken üretilir |
| `src/ui`, `src/platform` | Ekranlar, giriş, kayıt, içerik hakkı |
| `tests`, `tools` | Testler ve araçlar |
| `docs` | Kaynak gerçekler, kararlar, uygulama matrisi |

## Mobil ve masaüstü paketleri
`platform-templates/` içinde Capacitor ve Electron iskeletleri ile adımları vardır. **İmzalı paket yoktur.** Uygulama kimliği, imza, mağaza ürünü, fiyat, makbuz doğrulaması, gizlilik metni, yaş derecelendirmesi ve isim/marka denetimi sahibinin sağlaması gereken işlerdir.
