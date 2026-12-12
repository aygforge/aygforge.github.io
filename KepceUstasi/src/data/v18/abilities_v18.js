// V1.8 yetenek kataloğu: 16 yetenek, her biri 3 normal seviye + 1 özel (Special). İki kart birleştirme yok.
// V1.8-A'da yalnızca 4 pilot (active: true) tam uygulanır ve teklif havuzundadır; diğer 12'si V1.8-B için veri
// modeli olarak durur, savaşta ASLA teklif edilmez ve hiçbir etki çalıştırmaz.
// Seviye değerleri kümülatif DEĞİLDİR: yeni seviye eskisinin yerine geçer.
import { LM_EN } from '../../lang.js';

const T = (tr, en) => (LM_EN ? en : tr);
const pct = (v) => `%${Math.round(v * 100)}`;
const pctEn = (v) => `${Math.round(v * 100)}%`;

export const AB18_TIERS = [1, 2, 3, 'special'];

const RAW = [
  {
    id: 'attack_damage', tr: 'Saldırı Gücü', en: 'Attack Damage', active: true, color: 0xff7a3a,
    levels: [0.15, 0.25, 0.5],
    special: { aoeRatio: 0.25 },
    desc: (v) => T(`Bütün saldırı hasarı +${pct(v)}.`, `All attack damage +${pctEn(v)}.`),
    specialDesc: (s) => T(`Her mermi isabeti yakındaki düşmanlara ana hasarın ${pct(s.aoeRatio)}'i kadar alan hasarı verir.`, `Every ammo hit deals ${pctEn(s.aoeRatio)} of its damage to nearby enemies.`),
  },
  { id: 'bounce', tr: 'Sekmeli Atış', en: 'Bounce', active: false, color: 0x7fd0ff },
  {
    id: 'claw_size', tr: 'Geniş Kepçe', en: 'Claw Size', active: true, color: 0x9ad06a,
    levels: [0.07, 0.1, 0.15],
    special: { convertChance: 0.15 },
    desc: (v) => T(`Kepçe gerçek toplama alanı +${pct(v)} genişler.`, `Ladle's real collection area +${pctEn(v)} wider.`),
    specialDesc: (s) => T(`Yakalanan normal yağların ${pct(s.convertChance)}'i Patlayıcı ya da Buzlu Yağ'a dönüşür.`, `${pctEn(s.convertChance)} of caught normal oils turn into Explosive or Frost Oil.`),
  },
  { id: 'crit_chance', tr: 'Kritik Şansı', en: 'Crit Chance', active: false, color: 0xffd84a },
  { id: 'crit_damage', tr: 'Kritik Hasarı', en: 'Crit Damage', active: false, color: 0xff4a4a },
  { id: 'floor_is_lava', tr: 'Kızgın Zemin', en: 'Floor is Lava', active: false, color: 0xff5a1f },
  { id: 'frostbite', tr: 'Buz Kırıcı', en: 'Frostbite', active: false, color: 0x8fe8ff },
  {
    id: 'health_boost', tr: 'Can Artışı', en: 'Health Boost', active: true, color: 0x5fd36a,
    levels: [0.2, 0.5, 1.0],
    special: { hpBelow: 0.5, dmgMult: 2 },
    desc: (v) => T(`Şefin maksimum canı +${pct(v)} (yalnız eklenen can doldurulur).`, `Chef max HP +${pctEn(v)} (only the added HP is filled).`),
    specialDesc: (s) => T(`Şefin canı ${pct(s.hpBelow)}'nin altındayken saldırı hasarı ${s.dmgMult}x.`, `Attack damage x${s.dmgMult} while chef HP is below ${pctEn(s.hpBelow)}.`),
  },
  { id: 'knockback', tr: 'Geri Püskürtme', en: 'Knockback', active: false, color: 0xc9a27a },
  { id: 'lifesteal', tr: 'Can Çalma', en: 'Lifesteal', active: false, color: 0xd04a6a },
  { id: 'multishot', tr: 'Çoklu Atış', en: 'Multishot', active: false, color: 0xffb35a },
  {
    id: 'power_duo', tr: 'Çifte Güç', en: 'Power Duo', active: true, color: 0xb36aff,
    levels: [{ dmg: 0.1, hp: 0.15 }, { dmg: 0.15, hp: 0.3 }, { dmg: 0.25, hp: 0.5 }],
    special: { copies: 1 },
    desc: (v) => T(`Saldırı hasarı +${pct(v.dmg)} ve maksimum can +${pct(v.hp)}.`, `Attack damage +${pctEn(v.dmg)} and max HP +${pctEn(v.hp)}.`),
    specialDesc: () => T('Yakalanan Büyük, Patlayıcı ve Buzlu Yağ birer kopya daha kazanır (kopyalar kopyalanmaz).', 'Caught Large, Explosive and Frost Oil each get one extra copy (copies never copy).'),
  },
  { id: 'recycling', tr: 'Geri Dönüşüm', en: 'Recycling', active: false, color: 0x6ad0a0 },
  { id: 'spiked_armor', tr: 'Dikenli Önlük', en: 'Spiked Armor', active: false, color: 0xa0a0b0 },
  { id: 'split_shot', tr: 'Parçalı Atış', en: 'Split Shot', active: false, color: 0xffe07a },
  { id: 'star_power', tr: 'Yıldız Gücü', en: 'Star Power', active: false, color: 0xffcf3a },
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
