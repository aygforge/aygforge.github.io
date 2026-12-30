// Tüm oyun verisi: malzemeler, tarifler, hurdalar, makineler, yükseltmeler, görevler
export const ITEMS = {
  wood: { n: 'Odun Kırığı', v: 2, t: 0 }, metal: { n: 'Metal Kırığı', v: 3, t: 0 }, plastic: { n: 'Plastik Kırığı', v: 2, t: 0 }, glass: { n: 'Cam Kırığı', v: 3, t: 0 }, rubber: { n: 'Kauçuk', v: 4, t: 0 }, fabric: { n: 'Kumaş Lifi', v: 4, t: 0 }, copper: { n: 'Bakır Tel', v: 7, t: 0 }, ewaste: { n: 'Elektronik Kırığı', v: 9, t: 0 }, gold: { n: 'Altın', v: 80, t: 0 },
  sunta: { n: 'Sunta Levha', v: 10, t: 1 }, levha: { n: 'Çelik Levha', v: 15, t: 1 }, kalip: { n: 'Plastik Kasa', v: 10, t: 1 }, camp: { n: 'Cam Panel', v: 15, t: 1 }, teker: { n: 'Teker', v: 13, t: 1 }, kumas: { n: 'Kumaş Topu', v: 18, t: 1 }, vida: { n: 'Vida', v: 5, t: 1 }, kablo: { n: 'Kablo', v: 5, t: 1 }, disli: { n: 'Dişli', v: 38, t: 1 }, devre: { n: 'Devre Kartı', v: 44, t: 1 }, motor: { n: 'Motor', v: 100, t: 1 },
  kusevi: { n: 'Kuş Evi', v: 52, t: 2 }, fener: { n: 'Fener', v: 56, t: 2 }, tabure: { n: 'Tabure', v: 84, t: 2 }, kaykay: { n: 'Kaykay', v: 150, t: 2 }, radyo: { n: 'Radyo', v: 125, t: 2 }, berjer: { n: 'Berjer', v: 175, t: 2 }, vantilator: { n: 'Vantilatör', v: 235, t: 2 }, bisiklet: { n: 'Bisiklet', v: 290, t: 2 }, atari: { n: 'Mini Atari', v: 390, t: 2 }, drone: { n: 'Drone', v: 1050, t: 2 }, robot: { n: 'Robot Köpek', v: 1500, t: 2 }, eoto: { n: 'Elektrikli Oto', v: 2300, t: 2 },
};
export const RAW = Object.keys(ITEMS).filter(k => ITEMS[k].t === 0);
// m: makine, s: süre (sn), i: girdiler, q: çıktı adedi, u: açılma koşulu (parçalayıcı seviyesi)
export const RECIPES = {
  sunta: { m: 'pres', s: 2, i: { wood: 3 }, q: 1, u: 1 }, kalip: { m: 'pres', s: 2, i: { plastic: 3 }, q: 1, u: 1 }, teker: { m: 'pres', s: 2.4, i: { rubber: 2 }, q: 1, u: 2 }, kumas: { m: 'pres', s: 2.4, i: { fabric: 3 }, q: 1, u: 3 },
  levha: { m: 'firin', s: 2.4, i: { metal: 3 }, q: 1, u: 1 }, camp: { m: 'firin', s: 2.4, i: { glass: 3 }, q: 1, u: 2 },
  vida: { m: 'torna', s: 2, i: { levha: 1 }, q: 4, u: 1 }, kablo: { m: 'torna', s: 1.6, i: { copper: 1 }, q: 2, u: 2 }, disli: { m: 'torna', s: 3, i: { levha: 2 }, q: 1, u: 2 },
  kusevi: { m: 'montaj', s: 3, i: { sunta: 2, vida: 2 }, q: 1, u: 1 }, tabure: { m: 'montaj', s: 4, i: { sunta: 3, vida: 4 }, q: 1, u: 1 }, fener: { m: 'montaj', s: 3, i: { camp: 1, kalip: 1, kablo: 1 }, q: 1, u: 2 }, kaykay: { m: 'montaj', s: 4, i: { sunta: 2, teker: 4, vida: 4 }, q: 1, u: 2 },
  devre: { m: 'montaj', s: 4, i: { ewaste: 2, kablo: 2 }, q: 1, u: 2 }, radyo: { m: 'montaj', s: 4, i: { devre: 1, kalip: 2, vida: 4 }, q: 1, u: 2 }, motor: { m: 'montaj', s: 5, i: { disli: 1, kablo: 4, levha: 1 }, q: 1, u: 3 }, berjer: { m: 'montaj', s: 5, i: { sunta: 2, kumas: 3, vida: 4 }, q: 1, u: 3 }, vantilator: { m: 'montaj', s: 5, i: { motor: 1, kalip: 2, kablo: 2 }, q: 1, u: 3 }, bisiklet: { m: 'montaj', s: 6, i: { levha: 4, disli: 2, teker: 2 }, q: 1, u: 3 }, atari: { m: 'montaj', s: 7, i: { devre: 3, camp: 2, sunta: 3 }, q: 1, u: 4 },
  drone: { m: 'fabrikator', s: 9, i: { motor: 4, devre: 2, kalip: 2 }, q: 1, u: 4 }, robot: { m: 'fabrikator', s: 12, i: { motor: 4, devre: 4, levha: 6, camp: 2 }, q: 1, u: 5 }, eoto: { m: 'fabrikator', s: 16, i: { motor: 6, levha: 12, teker: 4, camp: 4, kumas: 4 }, q: 1, u: 5 },
};
// c: fiyat, lv: gereken parçalayıcı seviyesi, y: ganimet, snd: gövde sesi, pop: çizgi roman sesi
export const SCRAPS = {
  palet: { n: 'Palet', c: 8, lv: 1, y: { wood: 9 }, pop: ['ÇATIR!', 'KITIR!', 'ÇATIRT!'], d: 'Usta işi değil ama iş görür.' },
  mono: { n: 'Plastik Sandalye', c: 10, lv: 1, y: { plastic: 11 }, pop: ['ÇITIR!', 'ÇAT!'], d: 'Her balkonun demirbaşı.' },
  kova: { n: 'Boya Kovası', c: 14, lv: 1, y: { metal: 9 }, pop: ['ŞLAP!', 'GACIR!'], d: 'İçinde biraz nar kırmızısı kalmış.' },
  ordek: { n: 'Dev Ördek', c: 26, lv: 2, y: { plastic: 18, rubber: 5 }, pop: ['VAK!', 'VİYK!', 'CIYK!'], d: 'Bakma öyle, işimiz bu.' },
  lastik: { n: 'Araba Lastiği', c: 30, lv: 2, y: { rubber: 14, metal: 3 }, pop: ['BOİNG!', 'FIŞŞŞ!'], d: 'Kışlıkmış. Öyle diyor.' },
  pencere: { n: 'Pencere', c: 32, lv: 2, y: { glass: 14, wood: 9 }, pop: ['ŞANGIR!', 'ŞIKIR!'], d: 'Manzarası yok, sesi güzel.' },
  gitar: { n: 'Gitar', c: 38, lv: 2, y: { wood: 14, copper: 7 }, pop: ['DOİNG!', 'ÇATIR!', 'DIMBIR!'], d: 'Akdeniz akşamları burada bitti.' },
  klavye: { n: 'Klavye', c: 48, lv: 2, y: { plastic: 14, ewaste: 7 }, pop: ['TAK TAK!', 'QWERTY!', 'ESC!'], d: 'F klavye değil, üzülme.' },
  bisiklet: { n: 'Bisiklet', c: 75, lv: 3, y: { metal: 27, rubber: 12, copper: 3 }, pop: ['ZIRRR!', 'KRRÇ!'], d: 'Zili hâlâ çalışıyor.' },
  varil: { n: 'Yağ Varili', c: 80, lv: 3, y: { metal: 45, rubber: 5 }, pop: ['BOOM!', 'GÜMM!'], d: 'Üstünde ateş işareti var, neyse.' },
  koltuk: { n: 'Çiçekli Koltuk', c: 95, lv: 3, y: { fabric: 30, wood: 24 }, pop: ['CART!', 'PUFF!'], d: 'Minder altında hep bozukluk olur.' },
  tv: { n: 'Tüplü Televizyon', c: 130, lv: 3, y: { glass: 18, plastic: 16, copper: 11, ewaste: 11 }, pop: ['ŞANGIR!', 'BZZZT!', 'KRRŞ!'], d: 'Yayın akışı sona erdi.' },
  camasir: { n: 'Çamaşır Makinesi', c: 190, lv: 4, y: { metal: 58, copper: 15, fabric: 8, ewaste: 6 }, pop: ['GÜM!', 'ŞLAP!', 'GACIR!'], d: 'Kayıp çoraplar buradaymış.' },
  buzdolabi: { n: 'Buzdolabı', c: 240, lv: 4, y: { metal: 66, plastic: 26, copper: 18, glass: 10 }, pop: ['KRANÇ!', 'TISSS!', 'GÜM!'], d: 'İçi boş değil. Üzgünüm karpuz.' },
  atari: { n: 'Atari Makinesi', c: 320, lv: 4, y: { wood: 32, glass: 14, ewaste: 42, copper: 14 }, pop: ['GAME OVER!', 'PİUV!', 'BZZT!'], d: 'Son jeton senin.' },
  otomat: { n: 'İçecek Otomatı', c: 380, lv: 4, y: { metal: 84, glass: 32, copper: 22, ewaste: 18 }, pop: ['FIŞŞŞ!', 'KRANK!', 'PSSST!'], d: 'Para üstü vermezdi zaten.' },
  piyano: { n: 'Piyano', c: 520, lv: 5, y: { wood: 120, copper: 78, metal: 44 }, pop: ['DAN DUN!', 'DIIIN!', 'PLONK!'], d: 'Son konserini veriyor.' },
  kasa: { n: 'Çelik Kasa', c: 900, lv: 5, y: { metal: 130, gold: 14 }, pop: ['KLANK!', 'ŞANGIR!', 'ÇIN ÇIN!'], d: 'Şifresini kimse bilmiyor. Dişliler biliyor.' },
  araba: { n: 'Emektar Araba', c: 1500, lv: 5, y: { metal: 320, rubber: 60, glass: 60, copper: 92, fabric: 40, ewaste: 30 }, pop: ['DÜÜÜT!', 'KRAAŞ!', 'GACIR!'], d: 'Muayenesi geçmedi.' },
  jet: { n: 'Jet Motoru', c: 4200, lv: 6, y: { metal: 700, copper: 300, ewaste: 120, gold: 22 }, pop: ['VUUUU!', 'KRAAŞ!', 'BOOM!'], d: 'Kemerlerinizi bağlayın.' },
  uydu: { n: 'Uydu', c: 7000, lv: 6, y: { ewaste: 520, glass: 200, gold: 60, metal: 200 }, pop: ['BİP BİP!', 'ŞANGIR!', 'BZZT!'], d: 'Yörüngeden düştü, sahibi aramadı.' },
  ufo: { n: 'UFO', c: 15000, lv: 6, y: { gold: 170, ewaste: 520, copper: 420, metal: 420 }, pop: ['VIUUUV!', 'ŞLAP!', 'ZORT!'], d: 'Barış için gelmişlerdi.' },
};
export const SCRAP_IDS = Object.keys(SCRAPS);
for (const k of SCRAP_IDS) { const s = SCRAPS[k]; s.id = k; s.hard = 1 + 0.38 * (s.lv - 1); s.rot = k === 'klavye' ? [0.8, 0, 0] : k === 'lastik' ? [0.1, 0.4, 0] : [0, 0, 0]; }

export const MK = [
  { n: 'Dişli Mk1', lv: 1 },
  { n: 'Dişli Mk2', lv: 2, c: 250, i: { levha: 8, vida: 12 } },
  { n: 'Dişli Mk3', lv: 3, c: 2200, i: { levha: 24, disli: 10 } },
  { n: 'Dişli Mk4', lv: 4, c: 15000, i: { disli: 30, motor: 12 } },
  { n: 'Dişli Mk5', lv: 5, c: 90000, i: { motor: 40, devre: 40 } },
  { n: 'Dişli Mk6', lv: 6, c: 500000, i: { motor: 100, devre: 100, drone: 20 } },
];
// yükseltmeler: base maliyet, artış, en yüksek seviye
export const UPG = {
  dis: { n: 'Diş Keskinliği', d: 'Isırık gücü +%12', b: 40, g: 1.55, m: 20 }, devir: { n: 'Motor Devri', d: 'Dönüş hızı +%6', b: 60, g: 1.6, m: 12 }, baski: { n: 'Hidrolik Baskı', d: 'Hurdayı dişlilere iter', b: 90, g: 1.7, m: 10 },
  verim: { n: 'Verim', d: 'Her hurdadan +%5 parça', b: 120, g: 1.62, m: 20 }, kombo: { n: 'Kombo Ustası', d: 'Kombo daha geç söner', b: 100, g: 1.7, m: 10 }, sogutma: { n: 'Soğutma', d: 'GAZ daha geç ısıtır', b: 80, g: 1.6, m: 10 }, sans: { n: 'Hazine Burnu', d: 'Hurdadan altın çıkma şansı', b: 300, g: 1.8, m: 10 },
  tezgah: { n: 'Hızlı Eller', d: 'Tezgâhta üretim +%15 hız', b: 70, g: 1.7, m: 8 }, depo: { n: 'Depo Rafı', d: 'Depo kapasitesi +%40', b: 100, g: 1.7, m: 16 }, pazarlik: { n: 'Pazarlık', d: 'Satış fiyatı +%3', b: 250, g: 1.75, m: 10 },
};
// araştırmalar (tek seferlik). r: önkoşul
export const RES = {
  vinc: { n: 'Otomatik Vinç', d: 'Seçtiğin hurdayı hazneye kendi atar. Sen izle.', c: 400, i: { levha: 8, disli: 3 }, lv: 2 },
  fabrika: { n: 'Fabrika Arsası', d: 'Yandaki arsa artık senin. Bantlar, makineler, otomasyon!', c: 600, i: { levha: 10, vida: 16, disli: 4 }, lv: 2 },
  montaj: { n: 'Montaj Hattı', d: 'Birden çok parçayı birleştiren Montaj makinesi.', c: 1500, i: { disli: 6, vida: 20 }, r: 'fabrika' },
  lojistik: { n: 'Akıllı Lojistik', d: 'Süzgeç ve Ayırıcı. Karışık bantları ayıkla.', c: 900, i: { levha: 10, kablo: 8 }, r: 'fabrika' },
  enerji: { n: 'Yeşil Enerji', d: 'Güneş paneli. Yakıt istemez.', c: 6000, i: { camp: 14, devre: 8 }, r: 'fabrika' },
  bant2: { n: 'Hızlı Bant', d: 'Tüm bantlar 1,6 kat hızlanır.', c: 4000, i: { teker: 20, disli: 10 }, r: 'fabrika' },
  yag: { n: 'Makine Yağı', d: 'Tüm fabrika makineleri +%30 hız.', c: 12000, i: { motor: 6 }, r: 'montaj' },
  cift: { n: 'Çift Vinç', d: 'Otomatik vinç aynı anda iki hurda atar.', c: 9000, i: { motor: 8 }, r: 'vinc' },
  fabrikator: { n: 'Fabrikatör', d: 'Drone, robot köpek, elektrikli oto. Büyük oyun.', c: 45000, i: { motor: 30, devre: 30 }, r: 'montaj', lv: 4 },
  ruzgar: { n: 'Rüzgâr Türbini', d: 'Koca kanatlar, koca watt.', c: 40000, i: { motor: 10, levha: 40 }, r: 'enerji' },
  bant3: { n: 'Turbo Bant', d: 'Tüm bantlar 2,6 kat hızlanır.', c: 120000, i: { motor: 20, teker: 40 }, r: 'bant2' },
  yag2: { n: 'Nano Yağ', d: 'Tüm fabrika makineleri +%50 hız.', c: 350000, i: { drone: 15, gold: 100 }, r: 'yag' },
};
export const RESORDER = Object.keys(RES);
// fabrika yapıları. w,h karo; kw tüketim; u araştırma
export const BLD = {
  band: { n: 'Taşıma Bandı', d: 'Sürükleyerek döşe. Makineden makineye çek.', w: 1, h: 1, c: 2, i: {} },
  rampa: { n: 'Hurda Rampası', d: 'Seçtiğin hurdayı parayla alıp banda verir.', w: 2, h: 2, c: 180, i: { levha: 4 }, kw: 2 },
  oparc: { n: 'Oto Parçalayıcı', d: 'Banttan gelen hurdayı parçalar.', w: 2, h: 2, c: 350, i: { levha: 6, disli: 3 }, kw: 15 },
  depogir: { n: 'Depo Girişi', d: 'Gelen her şeyi depona atar.', w: 1, h: 1, c: 40, i: { levha: 1 } },
  depocik: { n: 'Depo Çıkışı', d: 'Depondan seçtiğin parçayı banda verir.', w: 1, h: 1, c: 40, i: { levha: 1 } },
  firin: { n: 'Fırın', d: 'Metal ve camı eritir.', w: 2, h: 2, c: 200, i: { levha: 4 }, kw: 10 },
  pres: { n: 'Pres', d: 'Odun, plastik, kauçuk ve kumaşı sıkıştırır.', w: 2, h: 2, c: 180, i: { levha: 3, vida: 6 }, kw: 8 },
  torna: { n: 'Torna', d: 'Vida, kablo ve dişli açar.', w: 2, h: 2, c: 260, i: { levha: 5, disli: 1 }, kw: 8 },
  montaj: { n: 'Montaj', d: 'Birden çok parçayı ürüne çevirir.', w: 2, h: 2, c: 600, i: { levha: 8, disli: 4 }, kw: 18, u: 'montaj' },
  satis: { n: 'Satış Rampası', d: 'Gelen her şeyi %10 primle satar.', w: 2, h: 2, c: 250, i: { sunta: 6, vida: 8 }, kw: 2 },
  jen: { n: 'Talaş Jeneratörü', d: 'Odun kırığı yakar, 60 kW üretir.', w: 2, h: 2, c: 240, i: { levha: 6, vida: 8 }, gen: 60 },
  ayirici: { n: 'Ayırıcı', d: 'Gelen parçayı çıkışlara sırayla dağıtır.', w: 1, h: 1, c: 30, i: { vida: 4 }, u: 'lojistik' },
  suzgec: { n: 'Süzgeç', d: 'Seçilen parça yana sapar, kalanı düz gider.', w: 1, h: 1, c: 60, i: { kablo: 2, vida: 2 }, u: 'lojistik' },
  gunes: { n: 'Güneş Paneli', d: 'Bedava 25 kW.', w: 2, h: 2, c: 1200, i: { camp: 6, devre: 2 }, gen: 25, u: 'enerji' },
  fabrikator: { n: 'Fabrikatör', d: 'En karmaşık ürünleri tek başına üretir.', w: 3, h: 3, c: 9000, i: { motor: 8, devre: 8, levha: 20 }, kw: 55, u: 'fabrikator' },
  ruzgar: { n: 'Rüzgâr Türbini', d: '160 kW. Sesi de güzel.', w: 2, h: 2, c: 9000, i: { motor: 6, levha: 24 }, gen: 160, u: 'ruzgar' },
  kopru: { n: 'Köprü', d: 'Bant, engelin altından geçer (otomatik).', w: 1, h: 1, c: 15, i: {}, hid: 1 },
};
export const GRID = 30, CH = 10, BASEKW = 40;
export const CHUNK_COST = [800, 2000, 4500, 9000, 18000, 36000, 70000, 140000];
// ANKA projesi: hurdadan doğan dev kuş
export const ANKA = [
  { n: 'Pençeler', d: 'Yere sağlam bassın.', i: { levha: 60, vida: 120, kusevi: 10 }, b: 'Tüm satışlar +%10', c: 4000 },
  { n: 'Gövde', d: 'Dişliden yürek, çelikten göğüs.', i: { disli: 100, levha: 250, tabure: 40, motor: 15 }, b: 'Verim +%15', c: 25000 },
  { n: 'Kanatlar', d: 'Bisikletten kanat olur mu? Olur.', i: { bisiklet: 50, kumas: 200, vantilator: 60 }, b: 'Fabrika +%20 hız', c: 120000 },
  { n: 'Kuyruk', d: 'Bin bir renk, bin bir kablo.', i: { atari: 60, radyo: 150, fener: 200, berjer: 80 }, b: 'Tüm satışlar +%25', c: 400000 },
  { n: 'Baş ve Kalp', d: 'Gözleri açılsın artık.', i: { robot: 50, drone: 80, eoto: 30, gold: 600 }, b: 'ANKA uçar', c: 2000000 },
];
export const CUSTOMERS = [['Naciye Teyze', 'Torunlara hediye, ucuz olsun.'], ['Kaptan Hızır', 'Gemi yarın kalkıyor, acele et!'], ['Berber Kemal', 'Dükkâna iki parça lazım.'], ['Profesör Mualla', 'Deney için. Soru sorma.'], ['Muhtar', 'Köy meydanına koyacağız.'], ['DJ Sercan', 'Düğün var abi, sağlam olsun.'], ['Emekli Orhan', 'Bahçede dursun, bakarım.'], ['Zeynep', 'Okul projem için!'], ['Lokantacı Hasan', 'Yemek benden.'], ['Gizemli Şapkalı', '...parası peşin.'], ['Astronot Leyla', 'Yukarıda yedek parça yok.'], ['Müze Müdürü', 'Sergiye koyacağız.']];

// görevler: k istatistik anahtarı, n hedef, r ödül
export const QUESTS = [
  { t: 'Hoş geldin evlat! Ben Rıfat Usta. Alttan bir palet tutup hazneye bırak, dişliler acıktı.', g: 'Palet parçala', k: 'sh_palet', n: 1, r: 20, go: 'shred' },
  { t: 'Duydun mu o sesi? Müzik bu, müzik! Birkaç hurda daha at.', g: 'Hurda parçala', k: 'shred', n: 4, r: 25, go: 'shred' },
  { t: 'Parçalar depoda birikiyor. Pazara git, biraz sat, cebin para görsün.', g: 'Pazarda satış yap', k: 'sales', n: 1, r: 20, go: 'market' },
  { t: 'Boya kovası metal verir. Metal demek levha demek. Levha demek... her şey demek.', g: 'Boya Kovası parçala', k: 'sh_kova', n: 2, r: 20, go: 'shred' },
  { t: 'Tezgâha geç. Metal kırığından Çelik Levha dök. Düğmeye basılı tut, elin alışsın.', g: 'Çelik Levha üret', k: 'cr_levha', n: 2, r: 25, go: 'craft' },
  { t: 'Levhadan Vida, odundan Sunta. İkisinden de Kuş Evi! Kuşlar da insan sonuçta.', g: 'Kuş Evi üret', k: 'cr_kusevi', n: 1, r: 50, go: 'craft' },
  { t: 'Kapıda müşteri var. Siparişler pazardan çok daha iyi öder.', g: 'Sipariş teslim et', k: 'orders', n: 1, r: 60, go: 'market' },
  { t: 'Sağ alttaki GAZ koluna yüklen! Durmadan besle, kombo dolunca ÇILGIN MOD açılır.', g: 'Çılgın Mod’a gir', k: 'frenzy', n: 1, r: 60, go: 'shred' },
  { t: 'Dişliler körelmiş. Ar-Ge’den birkaç yükseltme al.', g: 'Yükseltme al', k: 'upg', n: 3, r: 60, go: 'lab' },
  { t: 'Bu makineye Mk2 dişli takarsak ördekten gitara her şeyi yer. Levha ve vida hazırla.', g: 'Dişli Mk2’ye geç', k: 'mk', n: 2, r: 100, go: 'lab' },
  { t: 'Şu gitarı bir at bakalım. Son solosu olsun.', g: 'Gitar parçala', k: 'sh_gitar', n: 1, r: 80, go: 'shred' },
  { t: 'Dişli yapmayı öğren. İki levhadan bir dişli çıkar. Makinelerin kalbi budur.', g: 'Dişli üret', k: 'cr_disli', n: 4, r: 120, go: 'craft' },
  { t: 'Yandaki arsayı kapatıyorum, bütün parayı saçtım! Sen de malzemeyi getir: fabrika kuruyoruz.', g: 'Fabrika Arsası araştır', k: 're_fabrika', n: 1, r: 150, go: 'lab' },
  { t: 'Rampa, parçalayıcı, depo girişi: hazır koydum. Bant seç, parmağını birinden ötekine sürükle. Gerisi akar.', g: 'Hurda hattını çalıştır', k: 'autoShred', n: 3, r: 150, go: 'factory' },
  { t: 'Gördün mü? Biz çay içerken makine çalışıyor. Şimdi Depo Çıkışı koy, Fırın’a bağla, levhayı otomatik dök.', g: 'Fabrikada levha üret', k: 'au_levha', n: 5, r: 200, go: 'factory' },
  { t: 'Vinci tak, hazne kendi kendine dolsun. Sen seyret, çok rahatlatıyor.', g: 'Otomatik Vinç araştır', k: 're_vinc', n: 1, r: 200, go: 'lab' },
  { t: 'Elektrik sınırına yaklaşıyoruz. Talaş Jeneratörü kur, odunla besle.', g: 'Talaş Jeneratörü kur', k: 'b_jen', n: 1, r: 250, go: 'factory' },
  { t: 'Mk3 zamanı. Varil var, televizyon var... özellikle varil. Dikkatli at.', g: 'Dişli Mk3’e geç', k: 'mk', n: 3, r: 400, go: 'lab' },
  { t: 'At şu varili. Ben biraz geride durayım.', g: 'Yağ Varili parçala', k: 'sh_varil', n: 1, r: 200, go: 'shred' },
  { t: 'Montaj hattı gelsin. Artık ürünü de makine yapsın.', g: 'Montaj Hattı araştır', k: 're_montaj', n: 1, r: 300, go: 'lab' },
  { t: 'Bir Satış Rampası kur, ürünler doğrudan kamyona. %10 da prim var.', g: 'Fabrikadan sat', k: 'autoSold', n: 1000, r: 500, go: 'factory' },
  { t: 'Sana bir sır vereyim. Yıllardır bir hayalim var: ANKA. Hurdadan doğan dev bir kuş. Pençelerinden başlayalım.', g: 'ANKA: Pençeler', k: 'anka', n: 1, r: 1000, go: 'anka' },
  { t: 'Motor yapabiliyor musun? Dişli, kablo, levha. Asıl oyun şimdi başlıyor.', g: 'Motor üret', k: 'cr_motor', n: 6, r: 800, go: 'craft' },
  { t: 'Mk4! Beyaz eşya, atari, otomat. Mahallenin bütün hurdası bizden sorulur.', g: 'Dişli Mk4’e geç', k: 'mk', n: 4, r: 2500, go: 'lab' },
  { t: 'Çorap kaybeden varsa çamaşır makinesine baksın.', g: 'Çamaşır Makinesi parçala', k: 'sh_camasir', n: 3, r: 1200, go: 'shred' },
  { t: 'ANKA’nın gövdesi. Yüreği dişliden olacak, bizim gibi.', g: 'ANKA: Gövde', k: 'anka', n: 2, r: 4000, go: 'anka' },
  { t: 'Fabrikan bir günde benim ömrümde gördüğümden çok iş yapıyor. Göster bakalım.', g: 'Fabrikada parça üret', k: 'auto', n: 2000, r: 5000, go: 'factory' },
  { t: 'Kanatlar! Bisikletten, kumaştan, vantilatörden. Uçmaz deme.', g: 'ANKA: Kanatlar', k: 'anka', n: 3, r: 12000, go: 'anka' },
  { t: 'Mk5. Piyano. Konser salonundan aradılar, “emin misiniz” dediler. Eminiz.', g: 'Dişli Mk5’e geç', k: 'mk', n: 5, r: 15000, go: 'lab' },
  { t: 'Son konser. Sessiz ol ve dinle.', g: 'Piyano parçala', k: 'sh_piyano', n: 1, r: 5000, go: 'shred' },
  { t: 'Kuyruk kaldı. Işıl ışıl olsun, uzaydan görünsün.', g: 'ANKA: Kuyruk', k: 'anka', n: 4, r: 40000, go: 'anka' },
  { t: 'Mk6. Jet motoru, uydu... bir de geçen gece tarlaya bir şey düştü.', g: 'Dişli Mk6’ya geç', k: 'mk', n: 6, r: 60000, go: 'lab' },
  { t: 'Kimseye söyleme.', g: 'UFO parçala', k: 'sh_ufo', n: 1, r: 40000, go: 'shred' },
  { t: 'Baş ve kalp. Evlat... gözlerim doldu. Hadi uyandıralım onu.', g: 'ANKA: Baş ve Kalp', k: 'anka', n: 5, r: 1000000, go: 'anka' },
];
