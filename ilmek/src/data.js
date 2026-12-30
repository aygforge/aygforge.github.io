// İLMEK / data.js: motifler, düşmanlar, ganimet, parçalar, çeyiz
const TYPES = ['kurt', 'koc', 'goz', 'akrep', 'kus', 'eli', 'ejder'];
const TMUL = [0, 1, 3.3, 11, 38, 130];
const ROMA = ['', 'I', 'II', 'III', 'Usta', 'Kadim'];
const U = {
  kurt: { n: 'Kurt', pl: 'Kurtlar', c: '#5b8be0', role: 1, hp: 56, atk: 8.8, cd: 0.52, range: 9, spd: 58, crit: 0.12, d: 'Sürüye dalar, hızlı ısırır.',
    A: { n: 'Alfa Kurt', d: 'Her leş bütün kurtları hızlandırır, sürü durmaz.' }, B: { n: 'Gölge Kurt', d: 'Dört vuruşta bir en iri düşmanın arkasına ışınlanır, dört kat vurur.' } },
  koc: { n: 'Koç', pl: 'Koçlar', c: '#d99a4a', role: 0, hp: 130, atk: 10, cd: 0.95, range: 10, spd: 36, armor: 2, crit: 0.05, d: 'Önde durur, sürünün içinden tos geçer.',
    A: { n: 'Tos Koçu', d: 'İki kat sık toslar, durduğu yerde yeri sarsar.' }, B: { n: 'Kale Koçu', d: 'Yakındakiler %35 az hasar alır, kendine vuranı deler.' } },
  goz: { n: 'Göz', pl: 'Gözler', c: '#8cc4ec', role: 3, hp: 34, atk: 9.8, cd: 1.35, range: 130, spd: 26, crit: 0.08, d: 'Işını dizilen herkesi deler.',
    A: { n: 'Güneş Gözü', d: 'Üç ışın birden, yelpaze gibi.' }, B: { n: 'Kem Göz', d: 'Baktığı düşman ölünce patlar.' } },
  akrep: { n: 'Akrep', pl: 'Akrepler', c: '#ef8440', role: 1, hp: 66, atk: 5.2, cd: 0.9, range: 17, spd: 40, crit: 0.05, armor: 1, d: 'Sokar, etrafı zehirler, zehir üst üste biner.',
    A: { n: 'Kara Akrep', d: 'Zehirli ölen, yerinde zehir bulutu bırakır.' }, B: { n: 'Kızıl Kıskaç', d: 'Canı beşte birin altına inen düşmanı ikiye böler.' } },
  kus: { n: 'Kuş', pl: 'Kuşlar', c: '#46c7b8', role: 3, hp: 32, atk: 4.9, cd: 0.8, range: 95, spd: 40, fly: 1, crit: 0.1, d: 'Uçar, tüy yağdırır.',
    A: { n: 'Turna', d: 'İki kat tüy, bir düşman daha deler.' }, B: { n: 'Şahin', d: 'Pike yapar, konduğu yeri dağıtır.' } },
  eli: { n: 'Elibelinde', pl: 'Elibelindeler', c: '#e0565b', role: 2, hp: 60, atk: 6, cd: 2.0, range: 38, spd: 30, crit: 0, d: 'Nabız gibi atar: dostu onarır, düşmanı yakar.',
    A: { n: 'Ana', d: 'Çevresinde ölen dostu dalga başına bir kez kaldırır.' }, B: { n: 'Bereket', d: 'Nabzı iki kat vurur, yanında ölen fazladan ip bırakır.' } },
  ejder: { n: 'Ejder', pl: 'Ejderler', c: '#6fc07a', role: 2, hp: 100, atk: 5, cd: 2.5, range: 48, spd: 32, armor: 1, crit: 0.05, d: 'Alev püskürtür, önündeki sürüyü eritir.',
    A: { n: 'Alev Ejderi', d: 'Nefesi yere yapışır, kilim yanmaya devam eder.' }, B: { n: 'Evren', d: 'Nefesi çepeçevre döner.' } },
};
const SPECIAL = { yildiz: { n: 'Yıldız', d: 'Her motifin yerine geçer.' }, sandik: { n: 'Sandık', d: 'Sırası savaşçı değil, ganimet çıkını getirir.' } };

const FOE = {
  guve: { n: 'Güve', hp: 28, dmg: 4, spd: 18, r: 3.4, c: '#d8ccb0', spr: 'guve', fly: 1 },
  tirtil: { n: 'Tırtıl', hp: 60, dmg: 6, spd: 10, r: 3.6, c: '#fffaf0', spr: 'tirtil' },
  bocek: { n: 'Kınkanat', hp: 125, dmg: 10, spd: 12, r: 5, armor: 3, c: '#9a7fb8', spr: 'bocek' },
  igneci: { n: 'İğneci', hp: 64, dmg: 9, spd: 14, r: 4.4, shoot: 48, c: '#e2788e', spr: 'igneci' },
  cekirge: { n: 'Çekirge', hp: 54, dmg: 7, spd: 0, r: 4.6, hop: 30, c: '#4a8f55', spr: 'cekirge' },
  fare: { n: 'Hırsız Fare', hp: 240, dmg: 0, spd: 30, r: 6, c: '#b3a894', spr: 'fare', loot: 1 },
  makas: { n: 'Makas', hp: 620, dmg: 26, spd: 12, r: 8, armor: 2, c: '#fffaf0', spr: 'makas', leak: 3 },
  kor: { n: 'Kör Makas', t: 'Ne gördüyse kesti', hp: 27000, dmg: 46, spd: 16, r: 17, armor: 3, c: '#c02a2f', spr: 'kor', boss: 1 },
  ana: { n: 'Ana Güve', t: 'Kilimi yiyen', hp: 4500000, dmg: 34, spd: 12, r: 21, armor: 3, c: '#b3a894', spr: 'ana', boss: 1, fly: 1 },
};

const RAR = [{ n: 'Sıradan', c: '#cda066' }, { n: 'Nadir', c: '#5f9bea' }, { n: 'Destansı', c: '#c46fae' }, { n: 'Efsane', c: '#f2b632' }, { n: 'Kadim', c: '#ff6b52' }];
// Boncuklar: üst üste biner. s: açıklama (k = adet)
const P100 = x => Math.round(x * 100);
const REL = {
  puskul: { r: 0, n: 'Kırmızı Püskül', s: k => `Herkes +%${8 * k} hasar` },
  astar: { r: 0, n: 'Yün Astar', s: k => `Herkes +%${12 * k} can` },
  kil: { r: 0, n: 'Keçi Kılı', s: k => `Herkes +%${7 * k} saldırı hızı` },
  igne: { r: 0, n: 'Kör İğne', s: k => `+%${5 * k} kritik şansı` },
  mum: { r: 0, n: 'Balmumu', s: k => `+${2 * k} zırh` },
  makara: { r: 0, n: 'Boş Makara', s: k => `Leşlerden +%${12 * k} ip` },
  cay: { r: 0, n: 'Adaçayı', s: k => `Herkes saniyede %${(1.2 * k).toFixed(1)} onarılır` },
  saman: { r: 0, n: 'Başak', s: k => `Savaşta her dokuma orduyu %${10 * k} onarır` },
  boncuk: { r: 1, n: 'Mavi Boncuk', s: k => `Vuruşlar %${8 * k} şansla 3 düşmana seker` },
  cingirak: { r: 1, n: 'Çıngırak', s: k => `Her ${Math.max(3, 13 - k * 2)}. vuruş halka patlatır` },
  kor: { r: 1, n: 'Kor Taşı', s: k => `Leşler %${10 * k} şansla patlar, zincirlenir` },
  zehir: { r: 1, n: 'Zehirli Boya', s: k => `Her vuruş zehirler (hasarın %${25 * k}’i)` },
  uc: { r: 1, n: 'Makas Ucu', s: k => `+%${40 * k} kritik hasarı` },
  dis: { r: 1, n: 'Kurt Dişi', s: k => `Savaşın ilk 8 saniyesi +%${40 * k} hız` },
  mendil: { r: 1, n: 'Düğümlü Mendil', s: k => `Savaşa %${20 * k} kalkanla girilir` },
  kapan: { r: 1, n: 'Fare Kapanı', s: k => `Hırsız fareler sıklaşır, +${k} çıkın düşürür` },
  altin: { r: 1, n: 'Çil Altın', s: k => `Dalga sonu ipin %${10 * k}’i kadar faiz (en çok ${20 * k})` },
  nal: { r: 1, n: 'At Nalı', s: k => `Çıkınlar daha iyi çıkar (+%${25 * k})` },
  kirkayak: { r: 2, n: 'Kırkayak', s: k => `4 ve üstü sıralar +${k} savaşçı daha verir` },
  kirkit: { r: 2, n: 'Çifte Kirkit', s: k => `Savaşta kirkit vuruşu +%${100 * k} güçlü` },
  kok: { r: 2, n: 'Kan Kökü', s: k => `Verilen hasarın %${5 * k}’i can olur` },
  tarak: { r: 2, n: 'Fırtına Tarağı', s: k => `Kritikler %${22 * k} şansla 4 yıldırım çağırır` },
  can: { r: 2, n: 'Can İpi', s: k => `Dalgada ilk ${2 * k} ölen dost yarım canla kalkar` },
  anka: { r: 3, n: 'Zümrüdüanka Tüyü', s: k => `Ölen dost patlar, sonra küllerinden kalkar (dalga başına ${3 * k})` },
  sahmeran: { r: 3, n: 'Şahmeran Mührü', s: k => `Zehir ${1 + k} kat, ölünce komşulara sıçrar` },
  hizir: { r: 3, n: 'Hızır’ın Mekiği', s: k => `Savaşta her çekiliş ${1 + k} sıra dokur` },
  dokuz: { r: 3, n: 'Dokuz Düğüm', s: () => 'Birleşmeye üç yerine iki eş yeter', max: 1 },
};
// Tezgâh parçaları: kuralı değiştirir, üçünden biri seçilir
const CORE = {
  c_genis: { n: 'Altıncı Çözgü', d: 'Tezgâh altı sütun olur. Her çekiliş bir motif fazla.' },
  c_gobek: { n: 'Göbek Deseni', d: 'Aynı motiften 2’ye 2 kare de savaşçı çağırır.' },
  c_capraz: { n: 'Çapraz Dokuma', d: 'Çapraz sıralar iki kat savaşçı verir.' },
  c_ayna: { n: 'Ayna Tezgâh', d: 'Sıranın sağ yanı sol yanının aynası gelir.' },
  c_mekik: { n: 'Uzun Mekik', d: 'Dalga başına +2 kaydırma hakkı.' },
  c_yildiz: { n: 'Yıldız Tozu', d: 'Sepete 1 yıldız motifi eklenir.' },
  c_ig: { n: 'Aç İğ', d: 'Savaşta çekiliş için %40 az leş gerekir.' },
  c_kazan: { n: 'Kök Boya Kazanı', d: 'Sepetteki en az motif çıkar, en çok olan 2 artar.' },
  c_kan: { n: 'Kan Düğümü', d: 'Çekiliş yarı fiyat, ama en çok çözgün 4 azalır.' },
  c_zincir: { n: 'Zincirleme', d: 'Sıra yapan her motif %10 şansla yıldıza döner.' },
  c_sandik: { n: 'Çeyiz Damgası', d: 'Sepete 2 sandık eklenir, sandık sıraları bir üst renk verir.' },
  c_ucleme: { n: 'Üçleme', d: 'Dalganın her üçüncü çekilişinde yan yana üç eş gelir.' },
};
const KILIM = {
  yoruk: { n: 'Yörük Kilimi', d: 'Sürü ile set. Kurtlar %15 hızlı.', b: { kurt: 7, koc: 6, goz: 5, akrep: 4, sandik: 3, yildiz: 1 }, army: ['kurt', 'kurt', 'koc'], perk: 'kurt' },
  usak: { n: 'Uşak Kilimi', d: 'Işın ile zehir. Dalga başına +1 kaydırma.', b: { goz: 7, akrep: 6, koc: 5, kus: 4, sandik: 3, yildiz: 1 }, army: ['akrep', 'goz', 'koc'], perk: 'shift' },
  mardin: { n: 'Mardin Kilimi', d: 'Kanat ile nabız. Sepette iki yıldız.', b: { kus: 7, akrep: 6, eli: 5, kurt: 4, sandik: 3, yildiz: 2 }, army: ['kus', 'kus', 'eli', 'akrep'], perk: '', lock: 6 },
};
// Atölye: kalıcı ustalık
const SHOP = {
  ip: { n: 'Dolu Yumak', max: 5, c: 12, d: k => `Koşuya +${15 * k} iple başla`, i: 'ip' },
  cozgu: { n: 'Kalın Çözgü', max: 5, c: 14, d: k => `+${2 * k} çözgü teli`, i: 'mendil' },
  boya: { n: 'Koyu Boya', max: 10, c: 10, d: k => `Ordu +%${6 * k} hasar`, i: 'puskul' },
  yun: { n: 'Sık Dokuma', max: 10, c: 10, d: k => `Ordu +%${6 * k} can`, i: 'astar' },
  mekik: { n: 'Cilalı Mekik', max: 2, c: 45, d: k => `Dalga başına +${k} kaydırma`, i: 'c_mekik' },
  kismet: { n: 'Kısmet', max: 5, c: 18, d: k => `Çıkınlar +%${12 * k} daha iyi`, i: 'nal' },
  yildiz: { n: 'Çoban Yıldızı', max: 2, c: 60, d: k => `Sepete +${k} yıldız`, i: 'c_yildiz' },
  bedava: { n: 'Nine Eli', max: 3, c: 30, d: k => `Koşu başında ${k} bedava çekiliş`, i: 'kirkit' },
};
// Çeyiz: rastgele nitelikli kalıcı donanım
const SLOTS = { mekik: { n: 'Mekik', i: 'g_mekik' }, kirkit: { n: 'Kirkit', i: 'g_kirkit' }, tarak: { n: 'Tarak', i: 'g_tarak' }, ig: { n: 'İğ', i: 'g_ig' } };
const AFF = {
  dmg: { v: [4, 8], t: v => `+%${v} hasar` }, hp: { v: [5, 10], t: v => `+%${v} can` }, as: { v: [3, 6], t: v => `+%${v} saldırı hızı` }, crit: { v: [2, 4], t: v => `+%${v} kritik şansı` },
  ip: { v: [5, 10], t: v => `+%${v} ip` }, luck: { v: [6, 12], t: v => `+%${v} kısmet` }, start: { v: [8, 16], t: v => `Başlangıçta +${v} ip` }, warp: { v: [1, 2], t: v => `+${v} çözgü teli` },
  live: { v: [4, 8], t: v => `Savaşta çekiliş %${v} erken dolar` }, boss: { v: [8, 16], t: v => `Patronlara +%${v} hasar` }, kirkit: { v: [15, 30], t: v => `Kirkit vuruşu +%${v}` },
  type: { v: [10, 18], t: (v, x) => `${U[x].pl} +%${v} hasar` }, shift: { v: [1, 1], rare: 1, t: v => `Dalga başına +${v} kaydırma` }, free: { v: [1, 1], rare: 1, t: v => `Koşu başında +${v} bedava çekiliş` },
};
const GNAME = { pre: ['Köy', 'Yörük', 'Usta', 'Saray', 'Kadim'], suf: ['', 'Sabrın', 'Kuzgunun', 'Selçuklu', 'Karacaoğlan’ın', 'Yedi Bacının', 'Şahmeran’ın', 'Boz Atlının', 'Gelinin', 'Dokuz Dağın'] };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
