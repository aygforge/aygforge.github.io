# Değişiklik listesi

## Premium Visual Overhaul

Temel alınan sürüm: `DeliveRogue_Phase13a_Standalone.html`. Oyun mekanikleri, dengeler, kayıt anahtarları ve ödüller değişmedi.

### Görsel motor
- Bütün WebP atlasları ve görsel yedek sistemi kaldırıldı. Dosya boyutu 6,9 MB'tan yaklaşık 1 MB'a indi.
- Görseller çalışma anında çizen piksel çekirdeği eklendi: malzeme, ışık, kontur ve palet kodda tanımlı.
- Oyun alanı tam sayı katıyla büyütülür; pikseller bulanıklaşmaz.
- Çizilen kareler önbelleğe alınır. Yaklaşan düşman ve boss kareleri ayrı bir iş parçacığında hazırlanır.
- Görsel rastgelelik oyunun rastgelelik akışından ayrıldı.

### Kurye
- Kurye ve motosiklet yeniden tasarlandı: 4 yön, 14 durum, atış pozları, dönen tekerlek.
- Altı kostüm yenilendi. Taşınan paket ve hasarı motosiklette görünür.

### Düşmanlar ve bosslar
- 70 normal ve 20 elit düşman yeniden çizildi; her birinde 11 animasyon durumu var.
- 10 boss ve 30 evre yeniden çizildi. Her saldırının kendi hazırlık, vuruş ve toparlanma pozu var.
- Boss girişi, evre dönüşümü, sersemleme ve yenilgi animasyonları eklendi.
- Uyarı alanları yeniden çizildi ve gerçek hasar alanlarıyla karşılaştırılarak doğrulandı.

### Ortamlar
- 10 restoran için ayrı zemin, duvar, mobilya, dekor, müşteri, kapı, servis arabası, vitrin ve boss arenası.
- Buhar, ızgara, dökülme, teslim alma, can ve kontrol noktası görselleri yenilendi.

### Arayüz
- Ana menü canlı bir sokak sahnesine dönüştü; bütün ekranlar aynı piksel arayüz diliyle yenilendi.
- Joystick, ateş düğmesi, HUD, boss çubuğu ve paket göstergesi yenilendi.
- 60 yetenek, 20 evrim, 8 ekipman, 12 paket, 80 başarım ve kupa, 70 arayüz simgesi çizildi. Emoji kullanımı kaldırıldı.
- Türkçe karakterleri içeren piksel yazı tipi kodla üretilir.

### Görsel amaçlı kamera davranışı
- Boss dövüşünde görünüm, boss HUD'un altında kalmayacak kadar kayar. Oyunun kendi kamerası ve hesapları etkilenmez.

### Performans
- Harita parçaları kare başına birkaç milisaniyelik dilimlerle hazırlanır; ilerlerken görülen 50–120 ms'lik takılmalar giderildi.
- Efekt katmanlarının yalnızca kullanılan bölümü temizlenir ve basılır; düşük grafik modunda boyanan alan yarıdan fazla azaldı.

### Araçlar ve testler
- Asset viewer eklendi: kare kare inceleme ve gerçek oyun motoruyla canlı sahne.
- Orijinal sürümle adım adım karşılaştırma dahil 11 test grubu eklendi.
- Asset manifestosu ve kapsama tabloları koddan üretilir.
