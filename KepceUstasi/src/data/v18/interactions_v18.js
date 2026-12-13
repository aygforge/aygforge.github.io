// V1.8-B merkezi etkileşim tablosu (DamageContext.sourceType → hangi yetenekleri tetikleyebilir).
// Tek kaynak: CombatResolver bu tabloyu okur, testler bu tabloyu doğrular.
//  multishot : ek atış üretebilir mi
//  bounce    : en fazla kaç sekme üretebilir (0 = hiç; null = yeteneğin kendi seviyesi)
//  split     : en fazla kaç parça üretebilir (0 = hiç; null = yeteneğin kendi seviyesi)
//  knockback : geri itme uygular mı (yalnız gerçek Normal Yağ ana atışı)
//  natural   : merminin doğal etkisi (patlama / donma) çalışır mı
//  splash    : Saldırı Gücü Özel alan sıçraması tetiklenir mi
//  crit      : kritik / infaz zarı atılır mı (türev hasarlar kök atışın hesaplanmış hasarından türetilir)
export const SOURCE = {
  SHOT: 'shot', // gerçek mermi atışı (tencereden yakalanan topçuk)
  BONUS: 'bonus', // kalıcı bonus mermi (tava ustalığı, ekipman, güvence) — hiçbir şey tetiklemez
  MULTISHOT: 'multishot', // Çoklu Atış ek atışı
  BOUNCE: 'bounce', // Sekme
  SPLIT: 'split', // Bölünme parçası
  BOMB: 'bomb', // Patlayıcı Yağ alan hasarı
  SPLASH: 'attack_damage', // Saldırı Gücü Özel alan sıçraması
  FROSTBURST: 'frostbite', // Buz Isırığı Özel patlaması
  LAVA: 'lava', // Yer Lav hareket hasarı
  REFLECT: 'reflect', // Dikenli Zırh yansıtması
  SPIKE: 'spike', // Dikenli Zırh Özel diken fırlatma
};

export const INTERACTIONS = {
  shot: { multishot: true, bounce: null, split: null, knockback: true, natural: true, splash: true, crit: true },
  bonus: { multishot: false, bounce: 0, split: 0, knockback: false, natural: false, splash: false, crit: false },
  multishot: { multishot: false, bounce: 1, split: 2, knockback: false, natural: false, splash: false, crit: false },
  bounce: { multishot: false, bounce: 0, split: 0, knockback: false, natural: true, splash: false, crit: false },
  split: { multishot: false, bounce: 0, split: 0, knockback: false, natural: false, splash: false, crit: false },
  bomb: { multishot: false, bounce: 0, split: 0, knockback: false, natural: false, splash: false, crit: false },
  attack_damage: { multishot: false, bounce: 0, split: 0, knockback: false, natural: false, splash: false, crit: false },
  frostbite: { multishot: false, bounce: 0, split: 0, knockback: false, natural: false, splash: false, crit: false },
  lava: { multishot: false, bounce: 0, split: 0, knockback: false, natural: false, splash: false, crit: false },
  reflect: { multishot: false, bounce: 0, split: 0, knockback: false, natural: false, splash: false, crit: false },
  spike: { multishot: false, bounce: 0, split: 0, knockback: false, natural: false, splash: false, crit: false },
};

// procMask bitleri (DamageContext.procMask): bir kök atışın zaten tetiklediği etkiler
export const PROC = { MULTISHOT: 1, BOUNCE: 2, SPLIT: 4, KNOCKBACK: 8, NATURAL: 16, SPLASH: 32, FROSTBURST: 64 };

// Bir kaynağın bir yeteneği tetikleyip tetikleyemeyeceği ve üst sınırı (null → seviye değeri).
export function allowance(sourceType, kind, levelValue) {
  const row = INTERACTIONS[sourceType];
  if (!row) return 0;
  const v = row[kind];
  if (v === true) return levelValue ?? true;
  if (v === false || v === 0) return 0;
  if (v == null) return levelValue ?? 0;
  return Math.min(v, levelValue ?? v);
}

// V1.8-C mühimmat kökeni tablosu. Geri Dönüşüm ve Çifte Güç ile gelen mermiler GERÇEK mühimmattır (kök atış:
// sourceType 'shot'): Çoklu Atış / Sekme / Bölünme / Geri İtme / doğal etki (Buz donma, Patlayıcı alan) aynen
// çalışır. Türev saldırılar (sekme, parça, ek atış, alan) mühimmat değildir. Yalnız tencereden YAKALANAN mermi
// kopyalanabilir: kopya ve geri dönüşüm mermisi asla tekrar kopyalanmaz.
export const AMMO_ORIGIN = {
  caught: { source: SOURCE.SHOT, copyable: true },
  recycled: { source: SOURCE.SHOT, copyable: false },
  copy: { source: SOURCE.SHOT, copyable: false },
  bonus: { source: SOURCE.BONUS, copyable: false },
};
export function ammoOrigin(a) {
  if (a.isBonus) return 'bonus';
  if (a.copy) return 'copy';
  if (a.recycled) return 'recycled';
  return 'caught';
}
