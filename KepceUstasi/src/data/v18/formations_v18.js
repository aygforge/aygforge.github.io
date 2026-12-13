// V1.8-C Taktik düşman formasyonları (veri odaklı). Mevcut koordinat sistemi korunur (x 0..1 sağdan sola yürüyüş,
// y 0..1); yeni grid / motor yok. Bir formasyon, dalganın MEVCUT düşman listesini hatlara ve yuvalara yerleştirir:
//   hat (line)  : front / mid / back  → x = sahnenin spawnXMin'i + LINE_X[line] (bir hat = bir standart adım)
//   katman      : ground / air (uçanlar yalnız görsel yükseklik; mantıksal konum aynıdır)
//   rol (role)  : tank / support / ranged / flyer / charger / runner / basic (düşman verisinden türetilir)
// Kontrollü varyasyon: seeded ayna (y ↔ 1−y), aynı roldeki düşmanların yuva değişimi ve küçük titreşim. Taktik kimlik
// (kim önde, kim arkada, kim kenarda) değişmez. Yuvalar arası en az 0.1 x veya 0.2 y → sprite / can barı çakışmaz.
import { ENEMIES } from '../content.js';

export const FORMATION_VERSION = 1;
// hat x ofsetleri (sahnenin spawnXMin'ine göre); FIELD.step = 0.1 → hatlar arası bir adım
export const LINE_X = { front: 0, mid: 0.1, back: 0.2 };
export const X_MAX = 0.9; // telefon ekranında sağ kenarda kalır (FIELD.knockbackMaxX 0.93 altında)
export const Y_MIN = 0.2;
export const Y_MAX = 0.8;
export const JITTER = { x: 0.012, y: 0.025 };
// aynı anda hazırlık / saldırı durumunda olabilecek özel saldırgan (menzilli / uçan / hücumcu) sayısı: kaçınılmaz
// eşzamanlı hasar yok — fazlası sırasını bekler (EnemyBehaviors)
export const MAX_CONCURRENT_SPECIAL = 2;

// ---- rol: düşman verisinden (id listesi yok; yeni düşman otomatik sınıflanır)
export function roleOf(type) {
  const d = ENEMIES[type];
  if (!d) return 'basic';
  if (d.attack?.kind === 'ranged') return 'ranged';
  if (d.attack?.kind === 'flying') return 'flyer';
  if (d.attack?.kind === 'charger') return 'charger';
  if ((d.shield || 0) > 0 || (d.shell || 0) > 0 || d.move === 'odd') return 'tank';
  if (d.guardPulse || d.stepPulse || d.healPulse) return 'support';
  const mv = d.move;
  if (mv === 'pepper' || (Array.isArray(mv) && Math.max(...mv) >= 2) || (d.speed || 1) >= 2) return 'runner';
  return 'basic';
}
export const isSpecialRole = (r) => r === 'ranged' || r === 'flyer' || r === 'charger';

// ---- 12 aile. slots: [hat, y, tercih edilen roller] — sıralı; yerleştirme önce tercih eden yuvaya, sonra boş yuvaya.
// `order`: hangi rol önce yerleşir (koruyucu önce). `fits(c)`: dalga bileşimi uygun mu. cls: normal | final.
const ALL = ['tank', 'support', 'ranged', 'flyer', 'charger', 'runner', 'basic'];
export const FAMILIES = [
  {
    id: 'basic_line', tr: 'Temel Hat', en: 'Basic Line', cls: 'normal',
    note: 'tek ön hat, kalan orta hatta',
    slots: [['front', 0.5, ALL], ['front', 0.3, ALL], ['front', 0.7, ALL], ['mid', 0.4, ALL], ['mid', 0.6, ALL], ['mid', 0.2, ALL], ['mid', 0.8, ALL], ['back', 0.5, ALL]],
    order: ALL,
    fits: () => true,
  },
  {
    id: 'double_front', tr: 'Çift Ön Hat', en: 'Double Front', cls: 'normal',
    note: 'iki dolu ön hat; dayanıklılar en önde',
    slots: [['front', 0.4, ['tank', 'basic']], ['front', 0.6, ['tank', 'basic']], ['front', 0.2, ['tank', 'basic']], ['front', 0.8, ['tank', 'basic']], ['mid', 0.5, ALL], ['mid', 0.3, ALL], ['mid', 0.7, ALL], ['back', 0.5, ALL]],
    order: ['tank', 'basic', 'support', 'runner', 'charger', 'ranged', 'flyer'],
    fits: (c) => c.n >= 3,
  },
  {
    id: 'shielded_backline', tr: 'Kalkanlı Arka Hat', en: 'Shielded Backline', cls: 'normal',
    note: 'kalkan/kabuklular önde, menzilli/destek arkada korunur',
    slots: [['front', 0.5, ['tank']], ['front', 0.3, ['tank', 'basic']], ['front', 0.7, ['tank', 'basic']], ['back', 0.4, ['ranged', 'support', 'flyer']], ['back', 0.6, ['ranged', 'support', 'flyer']], ['back', 0.2, ['ranged', 'support']], ['mid', 0.5, ALL], ['back', 0.8, ALL]],
    order: ['tank', 'ranged', 'support', 'flyer', 'basic', 'runner', 'charger'],
    fits: (c) => c.tank >= 1 && c.ranged + c.support + c.flyer >= 1,
  },
  {
    id: 'swarm', tr: 'Sürü', en: 'Swarm', cls: 'normal',
    note: 'sıkı küme (patlama / alan hasarı yarıçapında)',
    slots: [['mid', 0.5, ALL], ['mid', 0.3, ALL], ['mid', 0.7, ALL], ['front', 0.4, ALL], ['front', 0.6, ALL], ['back', 0.4, ALL], ['back', 0.6, ALL], ['front', 0.2, ALL]],
    order: ['basic', 'runner', 'support', 'tank', 'charger', 'ranged', 'flyer'],
    fits: (c) => c.n >= 4 && c.tank <= 1,
  },
  {
    id: 'spread_swarm', tr: 'Dağınık Sürü', en: 'Spread Swarm', cls: 'normal',
    note: 'köşelere dağılmış hafif düşmanlar (tek patlama azını vurur)',
    slots: [['front', 0.2, ALL], ['back', 0.8, ALL], ['mid', 0.5, ALL], ['front', 0.8, ALL], ['back', 0.2, ALL], ['front', 0.5, ALL], ['back', 0.5, ALL], ['mid', 0.2, ALL]],
    order: ['runner', 'basic', 'support', 'tank', 'charger', 'ranged', 'flyer'],
    fits: (c) => c.n >= 4,
  },
  {
    id: 'air_assault', tr: 'Hava Saldırısı', en: 'Air Assault', cls: 'normal',
    note: 'uçanlar arka/orta yüksekte, kara perdesi önde',
    slots: [['back', 0.3, ['flyer']], ['back', 0.7, ['flyer']], ['mid', 0.5, ['flyer', 'ranged']], ['front', 0.4, ['tank', 'basic', 'support']], ['front', 0.6, ['tank', 'basic', 'support']], ['front', 0.2, ALL], ['front', 0.8, ALL], ['mid', 0.2, ALL]],
    order: ['flyer', 'tank', 'basic', 'support', 'runner', 'charger', 'ranged'],
    fits: (c) => c.flyer >= 1,
  },
  {
    id: 'mixed_air_ground', tr: 'Karma Hava-Kara', en: 'Mixed Air Ground', cls: 'normal',
    note: 'kara önde, uçan ortada, menzilli/destek arkada',
    slots: [['front', 0.3, ['tank', 'basic', 'runner']], ['front', 0.7, ['tank', 'basic', 'runner']], ['mid', 0.5, ['flyer']], ['back', 0.3, ['ranged', 'support', 'flyer']], ['back', 0.7, ['ranged', 'support', 'flyer']], ['front', 0.5, ALL], ['mid', 0.2, ALL], ['mid', 0.8, ALL]],
    order: ['flyer', 'ranged', 'tank', 'basic', 'runner', 'support', 'charger'],
    fits: (c) => c.flyer >= 1 && c.n - c.flyer >= 2,
  },
  {
    id: 'charge_pressure', tr: 'Hücum Baskısı', en: 'Charge Pressure', cls: 'normal',
    note: 'hücumcu / hızlılar önde, dayanıklılar arkadan takip',
    slots: [['front', 0.5, ['charger', 'runner']], ['front', 0.3, ['charger', 'runner']], ['front', 0.7, ['charger', 'runner', 'basic']], ['mid', 0.4, ['tank', 'basic']], ['mid', 0.6, ['tank', 'basic']], ['back', 0.5, ALL], ['back', 0.3, ALL], ['back', 0.7, ALL]],
    order: ['charger', 'runner', 'tank', 'basic', 'support', 'ranged', 'flyer'],
    fits: (c) => c.charger >= 1 || c.runner >= 2,
  },
  {
    id: 'crossfire', tr: 'Çapraz Ateş', en: 'Crossfire', cls: 'normal',
    note: 'menzilliler arka kenarlarda (üst/alt), yakın dövüşçüler ortada',
    slots: [['back', 0.2, ['ranged']], ['back', 0.8, ['ranged']], ['front', 0.5, ['tank', 'basic', 'runner']], ['mid', 0.4, ALL], ['mid', 0.6, ALL], ['front', 0.3, ALL], ['front', 0.7, ALL], ['back', 0.5, ALL]],
    order: ['ranged', 'tank', 'basic', 'runner', 'support', 'charger', 'flyer'],
    fits: (c) => c.ranged >= 1,
  },
  {
    id: 'elite_guard', tr: 'Elit Muhafız', en: 'Elite Guard', cls: 'final',
    note: 'bir elit önde muhafız, diğerleri arkada kademeli',
    // final dalgası: x = bossX + dx (hat yerine), y
    finals: [[-0.06, 0.5], [0.06, 0.28], [0.06, 0.72]],
    fits: (c) => c.finals >= 2,
  },
  {
    id: 'boss_duel', tr: 'Boss Düellosu', en: 'Boss Duel', cls: 'final',
    note: 'tek boss / elit, yardımcısız (faz çağrıları kendi verisinden)',
    finals: [[0, 0.5]],
    fits: (c) => c.finals === 1,
  },
  {
    id: 'boss_reinforcements', tr: 'Boss Takviyesi', en: 'Boss Reinforcements', cls: 'final',
    note: 'boss arkada, takviye eskort önünde (sert duvar: yalnız HP değil)',
    finals: [[0.05, 0.5]],
    escorts: [[-0.1, 0.28], [-0.1, 0.72], [-0.2, 0.5]],
    fits: (c) => c.finals === 1,
  },
];
export const FAMILY_BY_ID = Object.fromEntries(FAMILIES.map((f) => [f.id, f]));
export const FAMILY_IDS = FAMILIES.map((f) => f.id);
export const familyName = (id, en) => (FAMILY_BY_ID[id] ? (en ? FAMILY_BY_ID[id].en : FAMILY_BY_ID[id].tr) : '');

// ---- Episode formasyon matrisi (kademeli tanıtım). intro: ailenin ilk görüldüğü level. soft: duvar levellerinde
// tercih edilen baskı aileleri. extraSpecial: bu episode'un kendi özel varyantından dalga başına izin verilen en fazla
// adet (V1.7'nin "dalga başına tek özel" kuralı geç episode'larda gevşer; eşzamanlı saldırı sınırı yine geçerli).
// escorts: sert duvar boss takviyesi eskort sayısı; bossHpMult: takviye karşılığı boss HP çarpanı.
export const EPISODES = {
  1: { intro: { basic_line: 1, double_front: 4, spread_swarm: 4, swarm: 7 }, soft: ['double_front', 'swarm'], maxSpecial: 1 },
  2: { intro: { basic_line: 11, double_front: 11, swarm: 11, shielded_backline: 12, crossfire: 14, spread_swarm: 16 }, soft: ['shielded_backline', 'crossfire', 'double_front'], maxSpecial: 1, escorts: 2, bossHpMult: 0.88 },
  3: { intro: { basic_line: 21, double_front: 21, swarm: 21, shielded_backline: 21, spread_swarm: 21, air_assault: 24, mixed_air_ground: 26 }, soft: ['shielded_backline', 'mixed_air_ground', 'double_front'], maxSpecial: 1 },
  4: { intro: { basic_line: 31, double_front: 31, swarm: 31, shielded_backline: 31, spread_swarm: 31 }, soft: ['shielded_backline', 'double_front', 'spread_swarm'], maxSpecial: 1, escorts: 2, bossHpMult: 0.88 },
  5: { intro: { basic_line: 41, double_front: 41, swarm: 41, shielded_backline: 41, spread_swarm: 41, charge_pressure: 44 }, soft: ['shielded_backline', 'charge_pressure', 'double_front'], maxSpecial: 1 },
  6: { intro: { basic_line: 51, double_front: 51, swarm: 51, shielded_backline: 51, spread_swarm: 51, charge_pressure: 51, crossfire: 54 }, soft: ['crossfire', 'shielded_backline', 'charge_pressure'], maxSpecial: 2, escorts: 2, bossHpMult: 0.88 },
  7: { intro: { basic_line: 61, double_front: 61, swarm: 61, shielded_backline: 61, spread_swarm: 61, charge_pressure: 64 }, soft: ['charge_pressure', 'shielded_backline', 'double_front'], maxSpecial: 2 },
  8: { intro: { basic_line: 71, double_front: 71, swarm: 71, shielded_backline: 71, spread_swarm: 71 }, soft: ['shielded_backline', 'double_front', 'spread_swarm'], maxSpecial: 2, escorts: 3, bossHpMult: 0.85 },
  9: { intro: { basic_line: 81, double_front: 81, swarm: 81, shielded_backline: 81, spread_swarm: 81, charge_pressure: 81, air_assault: 84, mixed_air_ground: 86 }, soft: ['mixed_air_ground', 'shielded_backline', 'air_assault'], maxSpecial: 2 },
  10: { intro: { basic_line: 91, double_front: 91, swarm: 91, shielded_backline: 91, spread_swarm: 91, charge_pressure: 91, crossfire: 94 }, soft: ['crossfire', 'shielded_backline', 'charge_pressure'], maxSpecial: 3, escorts: 3, bossHpMult: 0.85 },
  11: { intro: { basic_line: 101, double_front: 101, swarm: 101, shielded_backline: 101, spread_swarm: 101, charge_pressure: 101 }, soft: ['shielded_backline', 'double_front', 'charge_pressure'], maxSpecial: 3 },
  12: { intro: { basic_line: 111, double_front: 111, swarm: 111, shielded_backline: 111, spread_swarm: 111, charge_pressure: 111, air_assault: 114, mixed_air_ground: 115 }, soft: ['mixed_air_ground', 'air_assault', 'shielded_backline'], maxSpecial: 3, escorts: 3, bossHpMult: 0.85 },
};
// özel-rol isteyen aileler önce denenir (bileşim uyuyorsa taktik kimlik o dalgaya verilir)
const SPECIAL_FIRST = ['air_assault', 'mixed_air_ground', 'crossfire', 'charge_pressure'];

export function compCounts(comp, finals = 0) {
  const c = { n: 0, finals, tank: 0, support: 0, ranged: 0, flyer: 0, charger: 0, runner: 0, basic: 0 };
  for (const [t, k] of Object.entries(comp || {})) {
    c.n += k;
    c[roleOf(t)] += k;
  }
  return c;
}
const hash = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 9973;

// Bir dalga için aile seçimi (deterministik, level + dalga). wall: zorluk duvarı leveli (baskı aileleri önce).
export function chooseFamily(level, waveIdx, comp, wall, spawnStyle = 'normal') {
  const ep = Math.ceil(level / 10);
  const cfg = EPISODES[ep];
  const c = compCounts(comp);
  // level kimliği 'staggered' (kademeli derinlik): Dağınık Sürü üç hatta yayar (yoksa Temel Hat)
  if (spawnStyle === 'staggered' && !SPECIAL_FIRST.some((id) => cfg.intro[id] <= level && FAMILY_BY_ID[id].fits(c))) return FAMILY_BY_ID.spread_swarm.fits(c) && cfg.intro.spread_swarm <= level ? 'spread_swarm' : 'basic_line';
  const open = Object.entries(cfg.intro).filter(([, lv]) => level >= lv).map(([id]) => id).filter((id) => FAMILY_BY_ID[id].fits(c));
  const h = hash(level, waveIdx + 1);
  // Hücum Baskısı yalnız gerçek hücumcu varken öncelikli; sadece hızlılarla genel havuzda kalır
  const spec = SPECIAL_FIRST.filter((id) => open.includes(id) && (id !== 'charge_pressure' || c.charger >= 1));
  if (spec.length) {
    // menzilli → Çapraz Ateş; uçan → Hava / Karma; hücumcu → Hücum Baskısı. Aynı level içinde dönüşümlü.
    return spec[h % spec.length];
  }
  if (wall) {
    const soft = cfg.soft.filter((id) => open.includes(id));
    if (soft.length) return soft[h % soft.length];
  }
  // ilk dalga tanıdık kalır (Temel Hat), sonraki dalgalar açık genel aileler arasında döner
  if (waveIdx === 0 && !wall) return 'basic_line';
  const gen = open.filter((id) => !SPECIAL_FIRST.includes(id) || id === 'charge_pressure');
  return gen[h % gen.length] || 'basic_line';
}

export function chooseFinalFamily(stage) {
  const n = (stage.finals || [stage.boss]).length;
  if (n >= 2) return 'elite_guard';
  const ep = Math.ceil(stage.level / 10);
  if (stage.powerWall === 'hardwall' && EPISODES[ep].escorts) return 'boss_reinforcements';
  return 'boss_duel';
}

// Bir dalgayı yerleştirir: [{type, x, y, line, role, slot}] (seeded varyasyon `rng`: range(a,b) / next()).
// base: sahnenin spawnXMin'i. Aynı rolden düşmanlar yuvalarını seeded karıştırır; ayna y ↔ 1−y.
export function placeWave(familyId, types, base, rng) {
  const f = FAMILY_BY_ID[familyId] || FAMILY_BY_ID.basic_line;
  const mirror = rng.next() < 0.5;
  const pool = types.map((t, i) => ({ t, i, role: roleOf(t), r: rng.next() }));
  const rank = (role) => {
    const k = f.order.indexOf(role);
    return k < 0 ? 99 : k;
  };
  pool.sort((a, b) => rank(a.role) - rank(b.role) || a.r - b.r || a.i - b.i);
  const free = f.slots.map((s, k) => ({ line: s[0], y: s[1], roles: s[2], k, used: false }));
  const out = [];
  for (const p of pool) {
    let s = free.find((q) => !q.used && q.roles.includes(p.role));
    if (!s) s = free.find((q) => !q.used);
    if (!s) {
      // 8'den fazla (sahada aktif sınır zaten 8): orta hatta yedek yuva
      s = { line: 'mid', y: 0.5, k: free.length + out.length, used: false };
    }
    s.used = true;
    const y0 = mirror ? 1 - s.y : s.y;
    const x = Math.min(X_MAX, base + LINE_X[s.line] + (rng.next() - 0.5) * 2 * JITTER.x);
    const y = Math.max(Y_MIN, Math.min(Y_MAX, y0 + (rng.next() - 0.5) * 2 * JITTER.y));
    out.push({ type: p.t, x: +x.toFixed(4), y: +y.toFixed(4), line: s.line, role: p.role, slot: s.k });
  }
  return out;
}

// Final dalgası: finaller (+ eskortlar). bossX: sahnenin boss x'i.
export function placeFinal(familyId, finals, escorts, bossX, rng) {
  const f = FAMILY_BY_ID[familyId] || FAMILY_BY_ID.boss_duel;
  const mirror = rng.next() < 0.5;
  const fy = (y) => (mirror ? 1 - y : y);
  const out = [];
  finals.forEach((t, i) => {
    const s = f.finals[Math.min(i, f.finals.length - 1)];
    out.push({ type: t, x: +Math.min(X_MAX, bossX + s[0]).toFixed(4), y: fy(s[1]), line: s[0] < 0 ? 'front' : s[0] > 0 ? 'back' : 'mid', role: 'boss', final: true });
  });
  (escorts || []).forEach((t, i) => {
    const s = (f.escorts || [])[i % Math.max(1, (f.escorts || []).length)] || [-0.1, 0.5];
    out.push({ type: t, x: +Math.max(0.35, bossX + s[0]).toFixed(4), y: fy(s[1]), line: 'front', role: roleOf(t), escort: true });
  });
  return out;
}
