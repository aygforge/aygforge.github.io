# The Last Apprentice — geliştirme durumu (oturumlar arası devam noktası)
Durum: DEVAM EDİYOR
Dal: claude/hopeful-feynman-13hv82 (main'e dokunma; deploy yok)

Mimari: src/data (veri) → src/sim (deterministik motor, DOM'suz) → src/render (prosedürel sanat) → src/ui, src/audio, src/platform. tools/build.mjs tek HTML üretir.

- [x] P0 veri şemaları + motor + ilerleme + offline (src/data, src/sim)
- [ ] Denge botu (tools/sim-campaign.mjs) ve ayar
- [ ] Yerelleştirme TR/EN (src/locale)
- [ ] Çizim araç seti, kahraman, 58 düşman formu, 48 arka plan, ikonlar (src/render)
- [ ] UI ekranları, kayıt, ses
- [ ] Testler, manifest, animasyon görüntüleyici, raporlar, ekran görüntüleri, paketler
