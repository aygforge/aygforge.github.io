// V1.8 yetenek kataloğu: 16 yetenek, her biri 3 normal seviye + 1 özel (Special). İki kart birleştirme yok.
// V1.8-A: 4 pilot (Saldırı Gücü, Geniş Kepçe, Can Artışı, Çifte Güç). V1.8-B: kalan 12 yetenek de tam uygulanır
// ve teklif havuzundadır (16/16 active). Etkiler: CombatResolver (atış/sekme/parça/kritik/infaz/geri püskürtme),
// EnemyDirector (kızgın zemin, dikenli önlük), SkillsV18 (can çalma, geri dönüşüm, yıldız gücü).
// Seviye değerleri kümülatif DEĞİLDİR: yeni seviye eskisinin yerine geçer.
import { LM_EN } from '../../lang.js';

const T = (tr, en) => (LM_EN ? en : tr);
const pct = (v) => `%${Math.round(v * 100)}`;
const pctEn = (v) => `${Math.round(v * 100)}%`;
// Turkish case suffix after a percentage, by how the number is read ("%30'u", "%25'i", "%50'si", "%100'ü").
// kind 'acc' = belirtme (-ı/-i/-u/-ü, -yı after a vowel), 'poss' = iyelik (-ı/-sı …), 'gen' = ilgi (-ın/-nın …).
const LAST = (n) => (n % 10 ? n % 10 : n % 100 ? n % 100 : 100);
const VOWEL = { 1: 'i', 2: 'i', 3: 'ü', 4: 'ü', 5: 'i', 6: 'ı', 7: 'i', 8: 'i', 9: 'u', 10: 'u', 20: 'i', 30: 'u', 40: 'ı', 50: 'i', 60: 'ı', 70: 'i', 80: 'i', 90: 'ı', 100: 'ü' };
const ENDS_VOWEL = new Set([2, 6, 7, 20, 50]); // iki, altı, yedi, yirmi, elli
function trSuffix(n, kind) {
  const k = LAST(Math.round(n));
  const v = VOWEL[k] || 'i';
  const ev = ENDS_VOWEL.has(k);
  if (kind === 'gen') return `'${ev ? 'n' : ''}${v}n`;
  if (kind === 'acc') return `'${ev ? 'y' : ''}${v}`;
  return `'${ev ? 's' : ''}${v}`; // poss
}
const pctS = (v, kind = 'poss') => `${pct(v)}${trSuffix(Math.round(v * 100), kind)}`;

export const AB18_TIERS = [1, 2, 3, 'special'];

const RAW = [
  {
    id: 'attack_damage', tr: 'Saldırı Gücü', en: 'Attack Damage', active: true, color: 0xff7a3a,
    levels: [0.15, 0.25, 0.5],
    special: { aoeRatio: 0.25 },
    desc: (v) => T(`Bütün saldırı hasarı +${pct(v)}.`, `All attack damage +${pctEn(v)}.`),
    specialDesc: (s) => T(`Her mermi isabeti yakındaki düşmanlara ana hasarın ${pctS(s.aoeRatio)} kadar alan hasarı verir.`, `Every ammo hit deals ${pctEn(s.aoeRatio)} of its damage to nearby enemies.`),
  },
  {
    id: 'bounce', tr: 'Sekmeli Atış', en: 'Bounce', active: true, color: 0x7fd0ff,
    levels: [{ n: 1, ratio: 0.3 }, { n: 2, ratio: 0.3 }, { n: 2, ratio: 0.5 }],
    special: { allAmmo: true },
    desc: (v) => T(`Normal yağ isabetten sonra ${v.n} kez başka düşmana seker; her sekme ana hasarın ${pctS(v.ratio)}.`, `Normal oil bounces ${v.n === 1 ? 'once' : `${v.n} times`} to other enemies after a hit; each bounce deals ${pctEn(v.ratio)} of the hit.`),
    specialDesc: () => T('Büyük, Patlayıcı ve Buzlu Yağ dahil bütün mermiler seker (patlama ve donma sekmede de çalışır).', 'All ammo bounces, including Large, Explosive and Frost Oil (explosions and freezing work on bounces too).'),
  },
  {
    id: 'claw_size', tr: 'Geniş Kepçe', en: 'Claw Size', active: true, color: 0x9ad06a,
    levels: [0.07, 0.1, 0.15],
    special: { convertChance: 0.15 },
    desc: (v) => T(`Kepçe gerçek toplama alanı +${pct(v)} genişler.`, `Ladle's real collection area +${pctEn(v)} wider.`),
    specialDesc: (s) => T(`Yakalanan normal yağların ${pctS(s.convertChance)} Patlayıcı ya da Buzlu Yağ'a dönüşür.`, `${pctEn(s.convertChance)} of caught normal oils turn into Explosive or Frost Oil.`),
  },
  {
    id: 'crit_chance', tr: 'Kritik Şansı', en: 'Crit Chance', active: true, color: 0xffd84a,
    levels: [0.05, 0.07, 0.1],
    special: { executeChance: 0.1, executeMult: 10 },
    desc: (v) => T(`Kritik vuruş şansı +${pct(v)}.`, `Critical hit chance +${pctEn(v)}.`),
    specialDesc: (s) => T(`Büyük Yağ ${pct(s.executeChance)} ihtimalle İNFAZ yapar: ${s.executeMult}x gerçek hasar (bosslara da).`, `Large Oil has a ${pctEn(s.executeChance)} chance to EXECUTE: ${s.executeMult}x real damage (bosses too).`),
  },
  {
    id: 'crit_damage', tr: 'Kritik Hasarı', en: 'Crit Damage', active: true, color: 0xff4a4a,
    levels: [0.2, 0.3, 0.5],
    special: { firstHitCrit: true },
    desc: (v) => T(`Kritik hasarı +${pct(v)} (2x → ${(2 * (1 + v)).toFixed(1)}x).`, `Critical damage +${pctEn(v)} (2x → ${(2 * (1 + v)).toFixed(1)}x).`),
    specialDesc: () => T('Şef yeni bir ana hedefe geçince ilk doğrudan atışı garantili kritik olur.', "The chef's first direct shot at each new main target is a guaranteed critical."),
  },
  {
    id: 'floor_is_lava', tr: 'Kızgın Zemin', en: 'Floor is Lava', active: true, color: 0xff5a1f,
    levels: [0.5, 0.75, 1.0],
    special: { knockMult: 2 },
    desc: (v) => T(`Yaralı kara düşmanları yürüdükleri her adım için temel saldırının ${pctS(v)} kadar hasar alır.`, `Wounded ground enemies take ${pctEn(v)} of your base attack for every step they move.`),
    specialDesc: (s) => T(`Geri püskürtme kuvveti +${pct(s.knockMult - 1)}.`, `Knockback force +${pctEn(s.knockMult - 1)}.`),
  },
  {
    id: 'frostbite', tr: 'Buz Kırıcı', en: 'Frostbite', active: true, color: 0x8fe8ff,
    levels: [0.35, 0.5, 0.8],
    special: { aoeRatio: 0.5 },
    desc: (v) => T(`Donmuş düşmanlara verilen hasar +${pct(v)}.`, `Damage to frozen enemies +${pctEn(v)}.`),
    specialDesc: (s) => T(`Zaten donmuş düşmana çarpan Buzlu Yağ patlar: çevreye isabetin ${pctS(s.aoeRatio)}.`, `Frost Oil hitting an already frozen enemy shatters: ${pctEn(s.aoeRatio)} of the hit to nearby enemies.`),
  },
  {
    id: 'health_boost', tr: 'Can Artışı', en: 'Health Boost', active: true, color: 0x5fd36a,
    levels: [0.2, 0.5, 1.0],
    special: { hpBelow: 0.5, dmgMult: 2 },
    desc: (v) => T(`Şefin maksimum canı +${pct(v)} (yalnız eklenen can doldurulur).`, `Chef max HP +${pctEn(v)} (only the added HP is filled).`),
    specialDesc: (s) => T(`Şefin canı ${pctS(s.hpBelow, 'gen')} altındayken saldırı hasarı ${s.dmgMult}x.`, `Attack damage x${s.dmgMult} while chef HP is below ${pctEn(s.hpBelow)}.`),
  },
  {
    id: 'knockback', tr: 'Geri Püskürtme', en: 'Knockback', active: true, color: 0xc9a27a,
    levels: [0.1, 0.15, 0.3],
    special: { freeze: true },
    desc: (v) => T(`Normal yağ düşmanları ${pct(v)} kuvvetle geri iter (ağır düşmanlar ve bosslar direnir).`, `Normal oil pushes enemies back with ${pctEn(v)} force (heavy enemies and bosses resist).`),
    specialDesc: () => T('Gerçekten geri itilen düşman bir eylem boyunca donar.', 'An enemy that is really pushed back freezes for one action.'),
  },
  {
    id: 'lifesteal', tr: 'Can Çalma', en: 'Lifesteal', active: true, color: 0xd04a6a,
    levels: [0.03, 0.05, 0.1],
    special: { reviveHpPct: 0.25 },
    desc: (v) => T(`Öldürülen her düşman maksimum canın ${pctS(v, 'acc')} yeniler.`, `Every enemy killed heals ${pctEn(v)} of max HP.`),
    specialDesc: (s) => T(`Savaş başına bir kez ölümden döner (${pct(s.reviveHpPct)} canla).`, `Once per battle, return from death (with ${pctEn(s.reviveHpPct)} HP).`),
  },
  {
    id: 'multishot', tr: 'Çoklu Atış', en: 'Multishot', active: true, color: 0xffb35a,
    levels: [{ n: 1, ratio: 0.3 }, { n: 2, ratio: 0.3 }, { n: 2, ratio: 0.5 }],
    special: { bigBonus: 0.3 },
    desc: (v) => T(`Her normal yağ atışı ${v.n} ek atış daha yapar; her biri ana hasarın ${pctS(v.ratio)}.`, `Every normal oil shot fires ${v.n} extra shot${v.n > 1 ? 's' : ''}; each deals ${pctEn(v.ratio)} of the shot.`),
    specialDesc: (s) => T(`Ek atışlar büyük düşmanlara ve bosslara +${pct(s.bigBonus)} hasar verir.`, `Extra shots deal +${pctEn(s.bigBonus)} damage to big enemies and bosses.`),
  },
  {
    id: 'power_duo', tr: 'Çifte Güç', en: 'Power Duo', active: true, color: 0xb36aff,
    levels: [{ dmg: 0.1, hp: 0.15 }, { dmg: 0.15, hp: 0.3 }, { dmg: 0.25, hp: 0.5 }],
    special: { copies: 1 },
    desc: (v) => T(`Saldırı hasarı +${pct(v.dmg)} ve maksimum can +${pct(v.hp)}.`, `Attack damage +${pctEn(v.dmg)} and max HP +${pctEn(v.hp)}.`),
    specialDesc: () => T('Yakalanan Büyük, Patlayıcı ve Buzlu Yağ birer kopya daha kazanır (kopyalar kopyalanmaz).', 'Caught Large, Explosive and Frost Oil each get one extra copy (copies never copy).'),
  },
  {
    id: 'recycling', tr: 'Geri Dönüşüm', en: 'Recycling', active: true, color: 0x6ad0a0,
    levels: [1, 2, 3],
    special: { bigOil: 1 },
    desc: (v) => T(`Öldürülen her düşman ${v} Normal Yağ kazandırır (sonraki atışta kullanılır).`, `Every enemy killed gives ${v} Normal Oil (fired on your next turn).`),
    specialDesc: () => T('Büyük düşmanlar ve bosslar ayrıca 1 Büyük Yağ verir.', 'Big enemies and bosses also give 1 Large Oil.'),
  },
  {
    id: 'spiked_armor', tr: 'Dikenli Önlük', en: 'Spiked Armor', active: true, color: 0xa0a0b0,
    levels: [1.25, 2.5, 3.0],
    special: { spikeRatio: 1.5, maxTargets: 3 },
    desc: (v) => T(`Saldıran düşmana alınan can hasarının ${pctS(v)} yansır (yakın, menzilli, uçan, hücum, boss).`, `Reflects ${pctEn(v)} of HP damage taken to the attacker (melee, ranged, flying, charge, boss).`),
    specialDesc: (s) => T(`Hasar alınca yakındaki ${s.maxTargets} düşmana alınan hasarın ${pctS(s.spikeRatio)} kadar diken fırlatır.`, `When hit, throws spikes at up to ${s.maxTargets} nearby enemies for ${pctEn(s.spikeRatio)} of the damage taken.`),
  },
  {
    id: 'split_shot', tr: 'Parçalı Atış', en: 'Split Shot', active: true, color: 0xffe07a,
    levels: [{ n: 2, ratio: 0.1 }, { n: 4, ratio: 0.1 }, { n: 6, ratio: 0.1 }],
    special: { homing: true },
    desc: (v) => T(`Normal yağ isabette ${v.n} parçaya bölünür; parçalar farklı yönlere saçılır, her biri ${pct(v.ratio)} hasar.`, `Normal oil splits into ${v.n} shards on hit; they scatter in different directions, ${pctEn(v.ratio)} damage each.`),
    specialDesc: () => T('Parçalar şefin ana hedefini takip eder (hedef ölürse yenisine döner).', "Shards home in on the chef's main target (and re-target if it dies)."),
  },
  {
    id: 'star_power', tr: 'Yıldız Gücü', en: 'Star Power', active: true, color: 0xffcf3a,
    levels: [0.05, 0.07, 0.1],
    special: { perStar: 0.3 },
    desc: (v) => T(`Harcanmamış her sarı/kırmızı yıldız başına bütün saldırı hasarı +${pct(v)}.`, `All attack damage +${pctEn(v)} for every unspent yellow/red star.`),
    specialDesc: (s) => T(`Yıldız başına +${pct(s.perStar)} saldırı hasarı.`, `+${pctEn(s.perStar)} attack damage per star.`),
  },
];

export const AB18 = RAW.map((a) => ({
  ...a,
  name: T(a.tr, a.en),
  icon: `ab18_${a.id}`,
  maxLevel: 3,
}));
export const AB18_BY_ID = Object.fromEntries(AB18.map((a) => [a.id, a]));
export const AB18_IDS = AB18.map((a) => a.id);
export const AB18_ACTIVE = AB18.filter((a) => a.active).map((a) => a.id);

// Kart metni (seviye ya da özel)
export function tierText(id, tier) {
  const a = AB18_BY_ID[id];
  if (!a?.active) return '';
  return tier === 'special' ? a.specialDesc(a.special) : a.desc(a.levels[tier - 1]);
}
