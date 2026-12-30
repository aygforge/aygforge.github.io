// Oyunun bütün içeriği burada: eşyalar, kabuklar, düşmanlar, duraklar.
// Bu dosyada görsel ya da tarayıcı kodu yok; denge testi Node'da aynı veriyi kullanır.

export const RARITY = [
  { n: 'Sıradan', c: '#8b9aa6', mul: 1, aff: 0 },
  { n: 'Sağlam', c: '#3fa35c', mul: 1.18, aff: 1 },
  { n: 'Nadir', c: '#2b84dc', mul: 1.38, aff: 2 },
  { n: 'Destansı', c: '#a24fe0', mul: 1.62, aff: 3 },
  { n: 'Efsanevi', c: '#f28c16', mul: 1.95, aff: 3 },
];
export const LEVEL_MUL = [0, 1, 1.75, 3];
export const MAX_LEVEL = 3;

export const TRAITS = {
  avci: { n: 'Avcı', c: '#d8452f', d: ['Avcı eşyalarına +%15 kritik', 'Avcı eşyalarına +%30 kritik, kritik ×3 vurur'] },
  barut: { n: 'Barut', c: '#dd7d1e', d: ['Patlamalar %25 geniş, +%15 hasar', 'Patlamalar %35 ihtimalle ikinci kez patlar'] },
  zehir: { n: 'Zehir', c: '#5d9a34', d: ['Zehir %40 güçlü', 'Zehirli ölen düşman zehrini etrafa bulaştırır'] },
  firtina: { n: 'Fırtına', c: '#1f86cf', d: ['Yıldırım +1 düşmana sıçrar', '+2 sıçrama, %20 sersemletme'] },
  buhar: { n: 'Buhar', c: '#bb5a3c', d: ['Yanık %40 güçlü', 'Yanan düşman her şeyden +%25 hasar alır'] },
  muzik: { n: 'Müzik', c: '#ab4398', d: ['Bütün eşyalar %8 hızlı', 'Bütün eşyalar %20 hızlı'] },
  mercan: { n: 'Mercan', c: '#df5a74', d: ['+30 can', '+80 can, saniyede %1,5 yenilenme'] },
  define: { n: 'Define', c: '#b98a12', d: ['Savaş sonunda +1 ganimet', '+2 ganimet, nadir şansı artar'] },
};
export const TRAIT_LV = [2, 4];

// fx: tetiklenince olanlar · aura: komşulara etki · pas: sürekli etki
// w,h ızgaradaki yer · kg ağırlık · t kademe (1 erken, 3 geç)
export const ITEMS = {
  zipkin: { n: 'Paslı Zıpkın', w: 2, h: 1, kg: 2, t: 1, tr: ['avci'], cd: 1.7, fx: [{ k: 'pierce', d: 9 }], q: 'Balıkçı ağladı, sen güldün.' },
  kilic: { n: 'Kılıç Balığı Burnu', w: 3, h: 1, kg: 3, t: 2, tr: ['avci'], cd: 2.3, fx: [{ k: 'thrust', d: 21, n: 2 }], q: 'Sahibi hâlâ arıyor.' },
  olta: { n: 'Galata Oltası', w: 1, h: 2, kg: 1, t: 1, tr: ['avci', 'define'], cd: 2.1, fx: [{ k: 'bolt', d: 11, t: 'far', vis: 'hook' }], pas: { killPearl: 0.3 }, q: 'Köprüden düştü, balık tutmaya devam ediyor.' },
  capa: { n: 'Vapur Çapası', w: 2, h: 2, kg: 9, t: 2, tr: ['avci'], cd: 4, fx: [{ k: 'slam', d: 36, r: 1.8, stun: 0.6 }], q: 'Dengeyi kaydırmanın en ağır yolu.' },
  simit: { n: 'Bayat Simit', w: 1, h: 1, kg: 1, t: 1, tr: ['avci'], cd: 1.8, fx: [{ k: 'bolt', d: 5, n: 2, t: 'near', vis: 'simit' }], q: 'Üç günlük. Artık silah sayılır.' },
  cakar: { n: 'Çakaralmaz', w: 1, h: 1, kg: 1, t: 1, tr: ['barut'], cd: 1.5, fx: [{ k: 'bolt', d: 8, t: 'near', vis: 'ball' }], q: 'Bazen çakar, bazen alır.' },
  top: { n: 'Kadırga Topu', w: 2, h: 1, kg: 5, t: 2, tr: ['barut'], cd: 3, fx: [{ k: 'bomb', d: 21, r: 1.8, vis: 'cannon' }], q: 'Dört asırdır doluydu.' },
  fici: { n: 'Barut Fıçısı', w: 1, h: 1, kg: 3, t: 1, tr: ['barut'], cd: 5.5, fx: [{ k: 'bomb', d: 20, r: 2.1, vis: 'keg' }], aura: { dmg: 0.15 }, q: 'Yanında sigara içilmez.' },
  havai: { n: 'Havai Fişek', w: 1, h: 2, kg: 1, t: 2, tr: ['barut', 'muzik'], cd: 3.4, fx: [{ k: 'bolt', d: 8, n: 4, t: 'rand', vis: 'rocket' }], q: 'Birinin düğününden kalma.' },
  kestane: { n: 'Kestane Sapanı', w: 1, h: 1, kg: 1, t: 1, tr: ['zehir'], cd: 1.9, fx: [{ k: 'bolt', d: 4, poison: 4, t: 'near', vis: 'urchin' }], q: 'Deniz kestanesi. Kebap olanı değil.' },
  murekkep: { n: 'Mürekkep Hokkası', w: 1, h: 1, kg: 1, t: 2, tr: ['zehir'], cd: 4, fx: [{ k: 'all', d: 1, poison: 4 }], q: 'Hattatın son sözü.' },
  midye: { n: 'Şüpheli Midye Dolma', w: 1, h: 1, kg: 1, t: 1, tr: ['zehir', 'mercan'], cd: 3, fx: [{ k: 'heal', v: 4 }, { k: 'bolt', d: 2, poison: 5, t: 'near', vis: 'mussel' }], q: 'Limon sıkınca geçer.' },
  vatoz: { n: 'Vatoz Kuyruğu', w: 2, h: 1, kg: 1, t: 2, tr: ['zehir', 'avci'], cd: 1.3, fx: [{ k: 'thrust', d: 7, n: 1, poison: 3 }], q: 'Sallıyorsa mutlu değildir.' },
  kavanoz: { n: 'Denizanası Kavanozu', w: 1, h: 1, kg: 1, t: 1, tr: ['firtina'], cd: 2.3, fx: [{ k: 'chain', d: 6, n: 3 }], q: 'Kapağını açma.' },
  bobin: { n: 'Yılanbalığı Bobini', w: 2, h: 2, kg: 4, t: 3, tr: ['firtina'], cd: 3, fx: [{ k: 'chain', d: 17, n: 5 }], q: 'Tesla görse kıskanırdı.' },
  ampul: { n: 'Vapur Ampulü', w: 1, h: 1, kg: 0, t: 1, tr: ['firtina'], aura: { crit: 0.14 }, q: 'Suyun altında yanıyor. Sorma.' },
  telgraf: { n: 'Telgraf', w: 2, h: 1, kg: 2, t: 2, tr: ['firtina', 'muzik'], cd: 0.9, fx: [{ k: 'chain', d: 4, n: 2 }], q: 'İMDAT STOP YENGEÇ GELİYOR STOP' },
  caydanlik: { n: 'Çaydanlık', w: 1, h: 1, kg: 1, t: 1, tr: ['buhar'], cd: 2, fx: [{ k: 'steam', d: 4, burn: 4, n: 2 }], q: 'Demini aldı.' },
  cezve: { n: 'Bakır Cezve', w: 1, h: 1, kg: 1, t: 1, tr: ['buhar'], aura: { spd: 0.12 }, q: 'Kırk yıl hatırı, yüzde on iki hızı var.' },
  kazan: { n: 'Vapur Kazanı', w: 2, h: 2, kg: 6, t: 3, tr: ['buhar'], cd: 3.8, fx: [{ k: 'steam', d: 15, burn: 12, n: 5 }], aura: { spd: 0.08 }, q: '1914 yapımı, hâlâ kaynıyor.' },
  nargile: { n: 'Nargile', w: 1, h: 2, kg: 2, t: 2, tr: ['buhar', 'zehir'], cd: 3.2, fx: [{ k: 'steam', d: 3, burn: 5, poison: 5, n: 3 }], q: 'Elmalı.' },
  gramofon: { n: 'Gramofon', w: 1, h: 2, kg: 3, t: 2, tr: ['muzik'], cd: 3.6, fx: [{ k: 'haste', v: 0.7 }], q: 'Taş plak, ıslak ama çalıyor.' },
  can: { n: 'Vapur Çanı', w: 1, h: 1, kg: 2, t: 1, tr: ['muzik'], cd: 4.6, fx: [{ k: 'all', d: 4, stun: 0.6 }], q: 'Kalkıyoooor!' },
  saz: { n: 'Bağlama', w: 2, h: 1, kg: 1, t: 1, tr: ['muzik'], cd: 2.4, fx: [{ k: 'bolt', d: 6, t: 'rand', vis: 'note' }, { k: 'ramp', v: 0.03 }], q: 'Çaldıkça coşturur.' },
  darbuka: { n: 'Darbuka', w: 1, h: 1, kg: 1, t: 2, tr: ['muzik'], aura: { echo: 0.16 }, q: 'Düm tek, düm düm tek.' },
  mercan: { n: 'Mercan Dalı', w: 1, h: 2, kg: 2, t: 1, tr: ['mercan'], cd: 2.8, fx: [{ k: 'heal', v: 7 }], pas: { hp: 10 }, q: 'Yavaş büyür, kin tutmaz.' },
  sunger: { n: 'Deniz Süngeri', w: 1, h: 1, kg: 1, t: 1, tr: ['mercan'], pas: { hp: 26 }, q: 'Her şeyi içine atar.' },
  baga: { n: 'Kaplumbağa Bağası', w: 2, h: 2, kg: 6, t: 2, tr: ['mercan'], cd: 5, fx: [{ k: 'armor', v: 10 }], pas: { armor: 45 }, q: 'Emekli kaplumbağadan, az kullanılmış.' },
  istiridye: { n: 'Dev İstiridye', w: 2, h: 1, kg: 4, t: 2, tr: ['mercan', 'define'], cd: 4.5, fx: [{ k: 'armor', v: 11 }], pas: { endPearl: 2 }, q: 'İncisini zor verir.' },
  nazar: { n: 'Nazar Boncuğu', w: 1, h: 1, kg: 0, t: 3, tr: ['define'], pas: { save: 1, hp: 8 }, q: 'Çatlarsa seni korumuştur.' },
  zar: { n: 'Tavla Zarı', w: 1, h: 1, kg: 0, t: 2, tr: ['define'], cd: 2.8, fx: [{ k: 'dice', d: 2.2 }], q: 'Düşeş gelirse kaç.' },
  kese: { n: 'Sikke Kesesi', w: 1, h: 1, kg: 5, t: 1, tr: ['define'], pas: { killPearl: 0.22, hp: 10 }, q: 'Ağır ama tatlı ağır.' },
  kafatasi: { n: 'Altın Kafatası', w: 1, h: 1, kg: 3, t: 2, tr: ['define'], pas: { loot: 1 }, aura: { crit: 0.08 }, q: 'Kaptan, gemisini hiç terk etmedi.' },
  pusula: { n: 'Pirî Pusula', w: 1, h: 1, kg: 0, t: 1, tr: ['define'], pas: { bal: 0.6 }, aura: { spd: 0.07 }, q: 'Kuzeyi değil, dengeyi gösterir.' },
  ayna: { n: 'El Aynası', w: 1, h: 1, kg: 1, t: 3, tr: ['define'], pas: { mirror: 0.55 }, q: 'Sağındakinin taklidini yapar.' },
  dumen: { n: 'Gemi Dümeni', w: 2, h: 2, kg: 4, t: 3, tr: ['avci', 'muzik'], cd: 2.6, fx: [{ k: 'spin' }], q: 'Döner, dolaşır, birine vurur.' },
  // Kaynaşma sonucu doğanlar (rastgele düşmez)
  semaver: { n: 'Öfkeli Semaver', fuse: 1, w: 2, h: 2, kg: 6, t: 4, tr: ['buhar', 'barut'], cd: 2.4, fx: [{ k: 'bomb', d: 27, r: 2.1, burn: 9, vis: 'steamball' }], q: 'Çay hazır. Kaçın.' },
  uclu: { n: 'Zehirli Üç Dişli', fuse: 1, w: 2, h: 1, kg: 2, t: 4, tr: ['avci', 'zehir'], cd: 1.5, fx: [{ k: 'pierce', d: 16, poison: 5 }], q: 'Poseidon bunu bulursa bozuşuruz.' },
  plak: { n: 'Yıldırım Plak', fuse: 1, w: 1, h: 2, kg: 3, t: 4, tr: ['firtina', 'muzik'], cd: 2.7, fx: [{ k: 'chain', d: 15, n: 4 }, { k: 'haste', v: 0.5 }], q: 'Cızırtısı biraz fazla.' },
  kiyamet: { n: 'Kıyamet Çanı', fuse: 1, w: 1, h: 2, kg: 5, t: 4, tr: ['barut', 'muzik'], cd: 4.4, fx: [{ k: 'all', d: 24, stun: 0.7 }], q: 'Son vapur.' },
  mercek: { n: 'Fener Merceği', fuse: 1, w: 1, h: 1, kg: 1, t: 4, tr: ['firtina', 'define'], cd: 2.8, fx: [{ k: 'beam', d: 34 }], aura: { crit: 0.14 }, q: 'Ahırkapı fenerinden ödünç.' },
  kahvalti: { n: 'Boğaz Kahvaltısı', fuse: 1, w: 2, h: 1, kg: 1, t: 4, tr: ['mercan', 'buhar'], cd: 3, fx: [{ k: 'heal', v: 13 }, { k: 'ramp', v: 0.05 }], pas: { hp: 25 }, q: 'Serpme değil, dökme.' },
  cay: { n: 'İnce Belli', w: 1, h: 1, kg: 0, t: 1, tr: ['buhar', 'mercan'], cd: 3, fx: [{ k: 'heal', v: 5 }], aura: { spd: 0.05 }, q: 'Tavşan kanı.' },
};
for (const k in ITEMS) ITEMS[k].id = k;

export const RECIPES = [
  { a: 'caydanlik', b: 'top', to: 'semaver' },
  { a: 'zipkin', b: 'kestane', to: 'uclu' },
  { a: 'kavanoz', b: 'gramofon', to: 'plak' },
  { a: 'fici', b: 'can', to: 'kiyamet' },
  { a: 'ampul', b: 'ayna', to: 'mercek' },
  { a: 'simit', b: 'cay', to: 'kahvalti' },
];
export const recipeOf = (x, y) => RECIPES.find(r => (r.a === x && r.b === y) || (r.a === y && r.b === x));

export const AFFIXES = {
  keskin: { n: 'Keskin', d: v => `+%${v} hasar`, r: [12, 30], need: 'dmg' },
  cevik: { n: 'Çevik', d: v => `+%${v} hız`, r: [8, 20], need: 'cd' },
  ugurlu: { n: 'Uğurlu', d: v => `+%${v} kritik şansı`, r: [8, 20], need: 'dmg' },
  susuz: { n: 'Susuz', d: v => `Verdiği hasarın %${v} kadarı can olur`, r: [5, 13], need: 'dmg' },
  yankili: { n: 'Yankılı', d: v => `%${v} ihtimalle iki kez tetiklenir`, r: [8, 20], need: 'cd' },
  zehirli: { n: 'Zehirli', d: v => `Vuruşa +${v} zehir`, r: [1, 3], need: 'dmg' },
  kizgin: { n: 'Kızgın', d: v => `Vuruşa +${v} yanık`, r: [2, 5], need: 'dmg' },
  yosunlu: { n: 'Yosunlu', d: v => `+${v} can`, r: [10, 28] },
  nasirli: { n: 'Nasırlı', d: v => `Savaşa +${v} zırhla başlar`, r: [8, 22] },
  acgozlu: { n: 'Açgözlü', d: v => `+%${v} ganimet şansı`, r: [10, 25] },
};
// Efsanevilerin eski sahipleri: her biri kural değiştirir
export const LEGENDS = {
  barbaros: { n: 'Barbaros’un', d: 'Her öldürme bütün hasarını bu savaş boyunca %6 artırır', need: 'dmg' },
  piri: { n: 'Pirî Reis’in', d: 'Kritikleri ×4 vurur, +%20 kritik şansı', need: 'dmg' },
  turgut: { n: 'Turgut Reis’in', d: 'Her 3. tetiklenişte iki kez daha tetiklenir', need: 'cd' },
  evliya: { n: 'Evliya’nın', d: 'Tetiklenince rastgele bir komşusu da tetiklenir', need: 'cd' },
  katip: { n: 'Kâtip Çelebi’nin', d: 'Ailelerine 2 eşya sayılır, +40 can' },
};

export const SHELLS = {
  konserve: { n: 'Konserve Kutusu', mask: ['xxx', 'xxx', 'xxx'], sc: 1, d: 'Hafif ve gürültülü. Bütün eşyalar %8 hızlı.', pas: { spd: 0.08 }, hp: 90 },
  semaverk: { n: 'Koca Semaver', mask: ['.xxx', 'xxxx', 'xxxx'], sc: 0.94, d: '6 saniyede bir kaynar, yakındakileri haşlar. Buhar ailesine +1.', pas: { boil: 6, tr: 'buhar' }, hp: 120 },
  dalgic: { n: 'Dalgıç Başlığı', mask: ['.xx.', 'xxxx', 'xxxx', '.xx.'], sc: 0.9, d: 'Savaşa 50 zırhla girersin. Mercan ailesine +1.', pas: { armor: 50, tr: 'mercan' }, hp: 135 },
  sandik: { n: 'Hazine Sandığı', mask: ['xxxx', 'xxxx', 'xxxx'], sc: 0.94, d: 'Her savaş +1 ganimet, nadir şansı artar.', pas: { loot: 1, luck: 0.35 }, hp: 110 },
  baca: { n: 'Vapur Bacası', mask: ['xxxx', 'xxxx', 'xxxx', 'xxxx', 'xxxx'], sc: 0.8, d: '8 saniyede bir düdük öter: düşman sersemler, bütün eşyalar 1 sn ilerler.', pas: { horn: 8 }, hp: 170 },
  radyo: { n: 'Lambalı Radyo', mask: ['xxxxx', 'xxxxx', 'xxxxx', 'xxxxx'], sc: 0.82, d: '2,5 saniyede bir rastgele eşya bedavadan tetiklenir. Müzik ailesine +1.', pas: { free: 2.5, tr: 'muzik' }, hp: 165 },
  kadirga: { n: 'Kadırga Kıçı', mask: ['.xxxxx', '.xxxxx', 'xxxxxx', '.xxxx.'], sc: 0.8, d: 'Savaşa 90 zırhla girersin, bütün hasar +%10. Barut ailesine +1.', pas: { armor: 90, dmg: 0.1, tr: 'barut' }, hp: 175 },
};
for (const k in SHELLS) { const s = SHELLS[k]; s.id = k; s.W = s.mask[0].length; s.H = s.mask.length; s.cells = s.mask.join('').split('x').length - 1; }
export const hasCell = (s, c, r) => c >= 0 && r >= 0 && c < s.W && r < s.H && s.mask[s.H - 1 - r][c] === 'x';

// mv: hareket tarzı · rng menzil · at saldırı aralığı
export const FOES = {
  hamsi: { n: 'Hamsi', hp: 13, dmg: 2, at: 1.1, spd: 4.2, r: 0.35, mv: 'swarm', rng: 0.7 },
  medus: { n: 'Denizanası', hp: 38, dmg: 7, at: 2.1, spd: 1.1, r: 0.75, mv: 'float', rng: 4, zap: 1 },
  balon: { n: 'Balon Balığı', hp: 44, dmg: 6, at: 1.7, spd: 1.5, r: 0.7, mv: 'swim', rng: 1.1, pop: 16 },
  kestane: { n: 'Deniz Kestanesi', hp: 52, dmg: 9, at: 1.8, spd: 1.5, r: 0.65, mv: 'roll', rng: 0.8, arm: 3 },
  muren: { n: 'Müren', hp: 95, dmg: 17, at: 2.5, spd: 0, r: 0.8, mv: 'lunge', rng: 6 },
  kilicb: { n: 'Kılıç Balığı', hp: 70, dmg: 20, at: 2.6, spd: 11, r: 0.75, mv: 'charge', rng: 1.2 },
  haydut: { n: 'Haydut Yengeç', hp: 190, dmg: 9, at: 1.25, spd: 1.2, r: 1.5, mv: 'crab', rng: 6.2, arm: 2, elite: 1 },
  baron: { n: 'Paslı Baron', hp: 1250, dmg: 14, at: 1.15, spd: 1, r: 1.9, mv: 'crab', rng: 6.2, arm: 2, boss: 1 },
  fener: { n: 'Kandilli Canavarı', hp: 8800, dmg: 86, at: 3, spd: 0.9, r: 2.6, mv: 'angler', rng: 3, boss: 1 },
  yavru: { n: 'Fener Yavrusu', hp: 30, dmg: 6, at: 1.4, spd: 3.4, r: 0.4, mv: 'swarm', rng: 0.7 },
};
for (const k in FOES) FOES[k].id = k;

// Vapur hattı: demo 10 iskele. Kandilli açıkları gerçekten Boğaz'ın en derin yeri (yaklaşık 110 m).
export const STOPS = [
  { n: 'Eminönü Altı', m: 8 },
  { n: 'Karaköy Dibi', m: 15 },
  { n: 'Sarayburnu Akıntısı', m: 24, shell: ['semaverk', 'dalgic', 'sandik'] },
  { n: 'Üsküdar Kuytusu', m: 32 },
  { n: 'Kız Kulesi Eteği', m: 40, boss: 'baron', shell: ['baca', 'radyo', 'kadirga'] },
  { n: 'Beşiktaş Batığı', m: 52 },
  { n: 'Ortaköy Karanlığı', m: 64 },
  { n: 'Arnavutköy Akıntısı', m: 78 },
  { n: 'Bebek Çukuru', m: 94 },
  { n: 'Kandilli Derini', m: 110, boss: 'fener' },
];

// Akıntı kartları: [düşman, adet] listesi
export const ROUTES = [
  { z: 1, n: 'Hamsi Akını', d: 'Kalabalık ama cılız. Alan hasarı sever.', f: [['hamsi', 10]] },
  { z: 1, n: 'Denizanası Bahçesi', d: 'Uzaktan çarpar, yavaş gelir.', f: [['medus', 3], ['hamsi', 3]] },
  { z: 1, n: 'Balon Şenliği', d: 'Ölünce patlar, yanındakini de götürür.', f: [['balon', 3], ['hamsi', 4]] },
  { z: 1, n: 'Kestane Tarlası', d: 'Dikenli ve zırhlı. Küçük vuruşlar sekmez.', f: [['kestane', 3], ['hamsi', 2]] },
  { z: 2, n: 'Müren İni', d: 'Kayadan fırlar, sert ısırır.', f: [['muren', 3], ['hamsi', 4]] },
  { z: 2, n: 'Kılıç Alayı', d: 'Boydan boya dalar geçer.', f: [['kilicb', 4], ['balon', 1]] },
  { z: 2, n: 'Çarpılma Tehlikesi', d: 'Denizanaları sürüyle.', f: [['medus', 5], ['yavru', 3]] },
  { z: 2, n: 'Dipteki Pusu', d: 'Müren, kestane ve bir sürü yavru.', f: [['muren', 2], ['kestane', 2], ['yavru', 4]] },
  { z: 2, n: 'Patlamalı Akıntı', d: 'Balon balıkları omuz omuza.', f: [['balon', 5], ['kilicb', 1]] },
];
export const ROUTE_ELITE = { n: 'Haydut Yengeç', d: 'Sırtı dolu bir rakip. Yenersen eşyasını sen seçersin.', elite: 1, f: [['haydut', 1], ['hamsi', 3]] };
