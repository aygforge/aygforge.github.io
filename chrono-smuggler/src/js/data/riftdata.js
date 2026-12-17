/* 17 rift modifiers and 8 in-rift special events (separate data records). */
(function (G) {
  'use strict';
  const CS = G.CS;
  /* kind: good / hard / risk. fx fields are bounded in CS.Rift.applyMods */
  CS.Mods = [
    { id: 'harmony', kind: 'good', fx: { sweepMul: 0.85 }, x: 'storm', n: ['Temporal Harmony', 'Zamansal Uyum'], d: ['Sync indicator moves 15% slower.', 'Senkron göstergesi %15 daha yavaş.'] },
    { id: 'extended', kind: 'good', fx: { timeAdd: 8 }, x: 'compression', n: ['Extended Window', 'Uzatılmış Pencere'], d: ['+8 seconds of rift time.', 'Yarık süresi +8 saniye.'] },
    { id: 'gentle', kind: 'good', fx: { yellowBonus: 0.08 }, x: 'fragile', n: ['Gentle Extraction', 'Nazik Çıkarım'], d: ['Yellow grabs keep +8% condition.', 'Sarı yakalamalar +%8 kondisyon korur.'] },
    { id: 'echo', kind: 'good', fx: { extraU: 1 }, n: ['Treasure Echo', 'Hazine Yankısı'], d: ['One Common is replaced by an Uncommon.', 'Bir Common yerine Uncommon gelir.'] },
    { id: 'light', kind: 'good', fx: { retractMul: 0.7 }, x: 'gravity', n: ['Lightweight Field', 'Hafif Alan'], d: ['Claw retracts 30% faster.', 'Pençe %30 daha hızlı geri çekilir.'] },
    { id: 'resonance', kind: 'good', fx: { crystalEnd: 1 }, x: 'interference', n: ['Crystal Resonance', 'Kristal Rezonansı'], d: ['+1 crystal if you grab 3+ items.', '3+ eşya yakalarsan +1 kristal.'] },
    { id: 'storm', kind: 'hard', fx: { sweepMul: 1.2 }, x: 'harmony', n: ['Temporal Storm', 'Zaman Fırtınası'], d: ['Sync indicator moves 20% faster.', 'Senkron göstergesi %20 daha hızlı.'] },
    { id: 'compression', kind: 'hard', fx: { timeAdd: -8 }, x: 'extended', n: ['Time Compression', 'Zaman Sıkışması'], d: ['-8 seconds of rift time.', 'Yarık süresi -8 saniye.'] },
    { id: 'gravity', kind: 'hard', fx: { retractMul: 1.35 }, x: 'light', n: ['Gravity Surge', 'Yerçekimi Dalgası'], d: ['Claw retracts 35% slower.', 'Pençe %35 daha yavaş geri çekilir.'] },
    { id: 'fragile', kind: 'hard', fx: { yellowBonus: -0.08 }, x: 'gentle', n: ['Fragile Timeline', 'Kırılgan Zaman Çizgisi'], d: ['Yellow grabs lose 8% more condition.', 'Sarı yakalamalar %8 fazla kondisyon kaybeder.'] },
    { id: 'interference', kind: 'hard', fx: { greenAdd: -4 }, x: 'resonance', n: ['Energy Interference', 'Enerji Paraziti'], d: ['Green zone 4 points narrower.', 'Yeşil alan 4 puan dar.'] },
    { id: 'instability', kind: 'hard', fx: { moveMul: 1.3 }, n: ['Rift Instability', 'Yarık Dengesizliği'], d: ['Objects drift 30% faster.', 'Nesneler %30 daha hızlı sürüklenir.'] },
    { id: 'overload', kind: 'risk', fx: { artMul: 2, sweepMul: 1.1 }, n: ['Artifact Overload', 'Eser Yüklemesi'], d: ['Double Artifact chance, indicator +10% speed.', 'Artifact şansı iki kat, gösterge +%10 hızlı.'] },
    { id: 'golden', kind: 'risk', fx: { valueBonus: 0.15, greenAdd: -3 }, n: ['Golden Timeline', 'Altın Zaman Çizgisi'], d: ['+15% coin bonus on loot value, green -3.', 'Ganimet değerine +%15 coin bonusu, yeşil -3.'] },
    { id: 'forbidden', kind: 'risk', fx: { extraR: 1, timeAdd: -5 }, n: ['Forbidden Passage', 'Yasak Geçit'], d: ['One Common becomes a Rare, -5 seconds.', 'Bir Common, Rare olur; -5 saniye.'] },
    { id: 'blackmarket', kind: 'risk', fx: { valueBonus: 0.25, paradoxAdd: 0.10 }, n: ['Temporal Black Market', 'Zamansal Karaborsa'], d: ['+25% coin bonus, higher paradox chance.', '+%25 coin bonusu, daha yüksek paradoks şansı.'] },
    { id: 'chronoparadox', kind: 'risk', fx: { paradoxAdd: 0.25, eggMul: 3 }, n: ['Chrono Paradox', 'Krono Paradoks'], d: ['Triple Easter Egg chance, big paradox chance.', 'Easter Egg şansı üç kat, yüksek paradoks şansı.'] },
  ];
  CS.RiftEvents = [
    { id: 'relic', n: ['Hidden Relic', 'Gizli Kalıntı'], d: ['A Rare relic surfaces!', 'Nadir bir kalıntı belirdi!'] },
    { id: 'freeze', n: ['Time Freeze', 'Zaman Donması'], d: ['Objects freeze for 5 seconds.', 'Nesneler 5 saniye donuyor.'] },
    { id: 'fragment', n: ['Crystal Fragment', 'Kristal Parçası'], d: ['A crystal fragment drifts in. Grab it!', 'Bir kristal parçası süzülüyor. Yakala!'] },
    { id: 'echo', n: ['Temporal Echo', 'Zamansal Yankı'], d: ['An object echoes into a twin.', 'Bir nesne ikizine yankılandı.'] },
    { id: 'reverse', n: ['Reverse Gravity', 'Ters Yerçekimi'], d: ['Everything floats upward for 6 seconds.', 'Her şey 6 saniye yukarı süzülüyor.'] },
    { id: 'police', n: ['Time Police Signal', 'Zaman Polisi Sinyali'], d: ['Sirens! Indicator +25% speed for 6 seconds.', 'Siren! Gösterge 6 saniye +%25 hızlı.'] },
    { id: 'glitch', n: ['Glitched Object', 'Bozuk Nesne'], d: ['A glitching object is worth +30% bonus coins.', 'Bozulan nesne +%30 bonus coin değerinde.'] },
    { id: 'goldenop', n: ['Golden Opportunity', 'Altın Fırsat'], d: ['Your next green grab pays a 50% bonus.', 'Bir sonraki yeşil yakalaman %50 bonus verir.'] },
  ];
  const en = {}, tr = {};
  CS.Mods.forEach((m) => { en['mod.' + m.id] = m.n[0]; tr['mod.' + m.id] = m.n[1]; en['mod.' + m.id + '.d'] = m.d[0]; tr['mod.' + m.id + '.d'] = m.d[1]; });
  CS.RiftEvents.forEach((m) => { en['rev.' + m.id] = m.n[0]; tr['rev.' + m.id] = m.n[1]; en['rev.' + m.id + '.d'] = m.d[0]; tr['rev.' + m.id + '.d'] = m.d[1]; });
  CS.i18n.add('en', en); CS.i18n.add('tr', tr);
})(typeof window !== 'undefined' ? window : globalThis);
