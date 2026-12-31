# Kararlar

GDD v2.0 tek tasarım kaynağıdır. Aşağıda GDD'nin açık bıraktığı ya da uygulamada yorum isteyen yerler var. Hiçbiri içerik sayısını azaltmaz.

## Servis
- **Hızlı servis** siparişten sonra 60 sn içinde, **geç servis** 90 sn üstünde sayılır. Bahşiş 90 sn'ye kadar verilir. Geç kalmak müşteriyi kızdırıp kaçırmaz.
- Kuyruğun ilk üç kişisi içeride, gerisi avluda bekler. Kapanışta henüz oturmamış olanlar kibarca döner; oturanların servisi tamamlanır.
- Oyunun ilk müşterisi her zaman Ada Fenerci'dir; öğretici böylece her kayıtta aynı işler.
- Vera'nın sevdiği yemek "tatlı ya da herhangi bir ana yemek" olarak yorumlandı.
- Bar yuvaları dolup kilitlenmesin diye bir yuvadaki yemek komşuya bağışlanabilir (gelir yok).

## Mutfak
- En kısa pişirme süresi 4 sn. Pişirme paneli odunu gerektiği kadar kendiliğinden ekler.
- Biten parti ocakta geceleyebilir. Elde parti varken ya da ocak yanarken uyunmaz.
- Atölyede süren üretim gece tamamlanır.
- Aşçı Teo, barda yer yoksa partiyi boş ocağa geri koyar. Ocak da doluysa elinde tutar; bu durum günü bitirmeyi engellemez.

## Yatırım ve mobilya
- Genişletme ve bahçe yatırımı ertesi sabah; bar, tepsi ve olta geliştirmesi hemen biter.
- Her istasyondan, tezgâhtan ve raftan en çok bir tane kurulur. Masa başına bir, barda iki uçta birer yüzey dekoru.
- Veranda yapılınca +10 ambiyans kalıcıdır.
- Düzenleme ve yerleştirme sırasında zaman durur. Müşteri oturtma kipinde zaman akar.

## Ekonomi
- Kasaba, liman ve marangoz tezgâhları postadan %15 pahalı ve anında teslimdir; ürün başına günlük sınır 10.
- Günlük olay ve festival ödülü tamamlanınca kendiliğinden, pano görevi ve ana bölüm ödülü elle alınır.
- Bot fiyatları değiştirmeden GDD ilerleme aralıklarına yakın kaldı; fiyat ayarı yapılmadı (bkz. `BALANCE_REPORT.md`).

## Kayıt ve oturum
- Yüklemeden sonra oyuncunun yarım kalan yürüyüşü ve basılı tuşu geri gelmez; başka her şey kaldığı yerden sürer.
- Aynı yuva iki sekmede açılırsa ikincisi uyarılır. Devralınırsa ilk sekme kayda dokunmadan ana menüye döner.
- Kalıcı depolama kapalıysa oyun bellekte sürer, bunu söyler ve dışa aktarmayı önerir; "Kaydedildi" demez.

## Arayüz
- Restoran defteri (görev, yatırım, çalışan, tarif) her yerden açılır. Posta siparişi için posta kutusuna gitmek gerekir.
- Hazır müdavim öyküsü bildirimle duyurulur, sonradan Koleksiyon → Müdavimler'den de okunur.
- Dikey telefonda döndürme ekranı çıkar ve oyun durur. Ayarlar ve ana menü oradan açılır.

## Görüntü
- Temizlik ayrı bir canlandırma değildir; tabaklar kısa bir parıltıyla kalkar.
- İç mekânın çevresi karartılmış avlu zeminidir.

## Test
- GDD geliş aralıklarında (R5'te 8–16 sn) 24 koltuğun aynı anda dolması seyrektir. 24 koltuk yük testi bu yüzden geliş aralığını 1,5 sn'ye, tarayıcı performans testi 0,6 sn'ye indirir. Bu ayar yalnız testlerdedir.
