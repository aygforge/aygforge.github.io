// Equipment (Alpha 0.4B) — 4 yuva × Common/Uncommon/Rare, garantili (rastgelesiz) crafting.
// Sayılar data/alpha04_progression_economy.json -> equipment'tan; metin etkileri buradaki EFFECTS ile koda bağlanır.
// Etkiler gerçek mekaniğe bağlıdır ve yeteneklerle/kalıcı upgrade'lerle ayrı ayrı (çarpım/ayrı sayaç) yığılır:
//  weapon: her N. GERÇEK normal atış +1 (kendi sayacı)   ladle: fiziksel ağız +%3 / +%6 (gerçek çarpıştırıcı)
//  apron : maks can +1 / +2                               pan  : her N. tekil öldürme -> sonraki salvoya 1 bonus yağ (proc etmez)
import { ECONOMY04 } from '../data/stages.js';
import { LM_EN } from '../lang.js';
import { track } from './Counters.js';

export const EQUIP = ECONOMY04.equipment;
// V1.0: Epic (after L35) and Legendary (after L70) on top of the unchanged Common/Uncommon/Rare.
export const RARITIES = [...EQUIP.raritiesAlpha04, 'epic', 'legendary'];
// V1.5 Phase 04: 5 qualities (ids unchanged): Normal / Sıra Dışı / Nadir / Epik / Efsanevi
export const RARITY_LABEL = LM_EN
  ? { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' }
  : { common: 'Normal', uncommon: 'Sıra Dışı', rare: 'Nadir', epic: 'Epik', legendary: 'Efsanevi' };
export const RARITY_COLOR = { common: '#fff4dc', uncommon: '#8be07a', rare: '#7fb0ff', epic: '#d08bff', legendary: '#ffb35a' };
export const V1_CRAFT = {
  epic: { parts: 140, seals: 2, tips: 900, gateLevel: 60 },
  legendary: { parts: 280, seals: 6, tips: 4000, gateLevel: 90 },
};
// V1.5 Phase 04 quality gates (plan §3.10: episode 1 / 2–3 / 4–6 / 7–9 / 10–12; an owned quality is never taken away)
export const QUALITY_GATE = { uncommon: 10, rare: 30, epic: 60, legendary: 90 };
// SG item power (UI guide only). Epic/Legendary and enhancement levels are real effects (below).
export const V1_POWER = {
  epic: { weapon: 55, ladle: 45, apron: 50, pan: 45 },
  legendary: { weapon: 130, ladle: 105, apron: 115, pan: 105 },
  perEnhance: { weapon: 21, ladle: 14, apron: 14, pan: 11 }, // V1.5 Phase 04: per level of the 20-level scale (old ×1.5)
};
export const ENHANCE_MAX = 20; // V1.5 Phase 04 (was 30): every new level = 1.5 old levels, 100 % success
export const OLD_ENHANCE_MAX = 30;
export const MASTERY_STEPS = [5, 10, 15, 20];
export const SLOT_LABEL = Object.fromEntries(EQUIP.items.map((i) => [i.slot, i.name]));
export const EFFECTS = {
  weapon: { common: null, uncommon: { every: 6, bonus: 1 }, rare: { every: 4, bonus: 1 }, epic: { every: 4, bonus: 1, base: 1 }, legendary: { every: 4, bonus: 1, base: 2 } },
  ladle: { common: 0, uncommon: 0.03, rare: 0.06, epic: 0.09, legendary: 0.12 },
  apron: { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 },
  pan: { common: null, uncommon: 7, rare: 5, epic: 4, legendary: 3 },
};
export const EFFECT_TEXT = {
  weapon: { common: (LM_EN ? "Base" : 'Temel'), uncommon: (LM_EN ? "Every 6th real normal shot +1 damage" : 'Her 6. gerçek normal atış +1 hasar'), rare: (LM_EN ? "Every 4th real normal shot +1 damage" : 'Her 4. gerçek normal atış +1 hasar') },
  ladle: { common: (LM_EN ? "Base" : 'Temel'), uncommon: (LM_EN ? "Ladle mouth +3% (physical)" : 'Kepçe ağzı +%3 (fiziksel)'), rare: (LM_EN ? "Ladle mouth +6% (physical)" : 'Kepçe ağzı +%6 (fiziksel)') },
  apron: { common: (LM_EN ? "Base" : 'Temel'), uncommon: (LM_EN ? "Max HP +1" : 'Maks can +1'), rare: (LM_EN ? "Max HP +2" : 'Maks can +2') },
  pan: { common: (LM_EN ? "Base" : 'Temel'), uncommon: (LM_EN ? "Every 7th kill: +1 bonus oil next volley" : 'Her 7. öldürme: sonraki salvoya +1 bonus yağ'), rare: (LM_EN ? "Every 5th kill: +1 bonus oil next volley" : 'Her 5. öldürme: sonraki salvoya +1 bonus yağ') },
};
Object.assign(EFFECT_TEXT.weapon, { epic: (LM_EN ? "Normal oil base damage +1 · every 4th shot +1" : 'Normal yağ taban hasarı +1 · her 4. atış +1'), legendary: (LM_EN ? "Normal oil base damage +2 · every 4th shot +1" : 'Normal yağ taban hasarı +2 · her 4. atış +1') });
Object.assign(EFFECT_TEXT.ladle, { epic: (LM_EN ? "Ladle mouth +9% (physical)" : 'Kepçe ağzı +%9 (fiziksel)'), legendary: (LM_EN ? "Ladle mouth +12% (physical)" : 'Kepçe ağzı +%12 (fiziksel)') });
Object.assign(EFFECT_TEXT.apron, { epic: (LM_EN ? "Max HP +3" : 'Maks can +3'), legendary: (LM_EN ? "Max HP +4" : 'Maks can +4') });
Object.assign(EFFECT_TEXT.pan, { epic: (LM_EN ? "Every 4th kill: +1 bonus oil" : 'Her 4. öldürme: +1 bonus yağ'), legendary: (LM_EN ? "Every 3rd kill: +1 bonus oil" : 'Her 3. öldürme: +1 bonus yağ') });
export const ENHANCE_TEXT = {
  weapon: (l) => (LM_EN ? `+${weaponLevelDamage(l)} normal oil damage` : `+${weaponLevelDamage(l)} normal yağ hasarı`),
  ladle: (l) => (LM_EN ? `+${ladleLevelCap(l)} ladle capacity (max 15)` : `+${ladleLevelCap(l)} kepçe kapasitesi (en çok 15)`),
  apron: (l) => (LM_EN ? `+${apronLevelHp(l)} max HP` : `+${apronLevelHp(l)} maks can`),
  pan: (l) => (LM_EN ? `Bonus interval -${panLevelCut(l)} kills (min 2)` : `bonus sıklığı -${panLevelCut(l)} öldürme (en az 2)`),
};
// level effects on the 20-level scale (= the old 30-level effects at 1.5× the level; nothing is lost)
export const weaponLevelDamage = (l) => Math.floor((l * 3) / 10);
export const ladleLevelCap = (l) => Math.floor((l * 3) / 20);
export const apronLevelHp = (l) => Math.floor((l * 3) / 20);
export const panLevelCut = (l) => Math.floor(l / 10);

// Mastery tiers at levels 5 / 10 / 15 / 20: small bonus → special effect → strengthened → max.
export const masteryTier = (l) => MASTERY_STEPS.filter((x) => l >= x).length;
export const MASTERY = {
  weapon: [null, { crit: 0.03 }, { crit: 0.06 }, { crit: 0.09 }, { crit: 0.12, critDmg: 1 }],
  ladle: [null, { full: 1, every: 2, bonus: 1 }, { full: 1, every: 1, bonus: 1 }, { full: 0.9, every: 1, bonus: 1 }, { full: 0.9, every: 1, bonus: 2 }],
  apron: [null, { startShield: 1, cap: 0 }, { startShield: 1, cap: 1 }, { startShield: 2, cap: 1 }, { startShield: 2, cap: 2 }],
  pan: [null, { every: 10, dmg: 1 }, { every: 8, dmg: 1 }, { every: 6, dmg: 1 }, { every: 6, dmg: 2 }],
};
const P = (x) => (LM_EN ? `${Math.round(x * 100)}%` : `%${Math.round(x * 100)}`);
export const MASTERY_TEXT = {
  weapon: (m) => (LM_EN ? `Crit +${P(m.crit)}${m.critDmg ? `, crits +${m.critDmg} dmg` : ''}` : `Kritik +${P(m.crit)}${m.critDmg ? `, kritik +${m.critDmg} hasar` : ''}`),
  ladle: (m) => (LM_EN ? `${m.full >= 1 ? 'Full' : `${P(m.full)} full`} ladle: +${m.bonus} oil${m.every > 1 ? ' (1 in 2)' : ''}` : `${m.full >= 1 ? 'Tam' : `${P(m.full)} dolu`} kepçe: +${m.bonus} yağ${m.every > 1 ? ' (2 seferde 1)' : ''}`),
  apron: (m) => (LM_EN ? `Start shield +${m.startShield}${m.cap ? `, wave shield ${m.cap}` : ''}` : `Başlangıç kalkanı +${m.startShield}${m.cap ? `, dalga kalkanı ${m.cap}` : ''}`),
  pan: (m) => (LM_EN ? `Every ${m.every} kills: ${m.dmg} area dmg` : `Her ${m.every} öldürme: ${m.dmg} alan hasarı`),
};
export const masteryOf = (levels, slot) => MASTERY[slot][masteryTier(lv(levels, slot))];

export const defaultEquipment = () => Object.fromEntries(EQUIP.slots.map((s) => [s, 'common']));
const r = (equip, slot) => (equip && RARITIES.includes(equip[slot]) ? equip[slot] : 'common');
const lv = (levels, slot) => Math.max(0, Math.min(ENHANCE_MAX, levels?.[slot] || 0));
export const weaponEffect = (equip) => EFFECTS.weapon[r(equip, 'weapon')];
// real normal-oil base damage bonus: rarity (Epic +1 / Legendary +2) + level bonus
export const weaponBaseBonus = (equip, levels) => (EFFECTS.weapon[r(equip, 'weapon')]?.base || 0) + weaponLevelDamage(lv(levels, 'weapon'));
export const ladleWidthBonus = (equip) => EFFECTS.ladle[r(equip, 'ladle')];
export const ladleCapacityBonus = (levels) => ladleLevelCap(lv(levels, 'ladle'));
export const apronHpBonus = (equip, levels) => EFFECTS.apron[r(equip, 'apron')] + apronLevelHp(lv(levels, 'apron'));
// every Nth unique kill -> 1 non-proc bonus oil; levels only shorten an EXISTING interval (min 2)
export const panEvery = (equip, levels) => {
  const base = EFFECTS.pan[r(equip, 'pan')];
  return base ? Math.max(2, base - panLevelCut(lv(levels, 'pan'))) : null;
};
export const defaultEquipLevels = () => Object.fromEntries(EQUIP.slots.map((s) => [s, 0]));

// Old (≤ V1.5 Phase 03) enhancement: 0–30, tips round(45*1.16^l) + parts ceil((l+1)/3)*5.
export const oldEnhanceCost = (level) => ({ tips: Math.round(45 * 1.16 ** level), parts: Math.ceil((level + 1) / 3) * 5 });
export function oldCumCost(level) {
  const c = { tips: 0, parts: 0 };
  for (let l = 0; l < Math.min(OLD_ENHANCE_MAX, level); l++) {
    const x = oldEnhanceCost(l);
    c.tips += x.tips;
    c.parts += x.parts;
  }
  return c;
}
const oldEq = (l) => Math.round(l * 1.5); // old level equivalent of a new level
// New level L -> L+1 costs exactly the old levels it replaces, so the total invested for any level is unchanged.
export function enhanceCost(level) {
  const a = oldCumCost(oldEq(level));
  const b = oldCumCost(oldEq(level + 1));
  return { tips: b.tips - a.tips, parts: b.parts - a.parts };
}
export const cumCost = (level) => oldCumCost(oldEq(level));

// Lossless migration of old 0–30 levels to 0–20: new level = the highest level whose total cost fits the old
// total; the remainder is refunded (tips + parts). Idempotent via save.p04.equipMigrated.
export function migrateEquipLevels(save) {
  save.p04 ||= {};
  if (save.p04.equipMigrated) return null;
  save.equipLevels ||= defaultEquipLevels();
  const report = { from: {}, to: {}, refund: { tips: 0, parts: 0 } };
  for (const slot of EQUIP.slots) {
    const old = Math.max(0, Math.min(OLD_ENHANCE_MAX, Math.floor(save.equipLevels[slot] || 0)));
    let nl = 0;
    while (nl < ENHANCE_MAX && oldEq(nl + 1) <= old) nl++;
    const spent = oldCumCost(old);
    const kept = cumCost(nl);
    report.from[slot] = old;
    report.to[slot] = nl;
    report.refund.tips += spent.tips - kept.tips;
    report.refund.parts += spent.parts - kept.parts;
    save.equipLevels[slot] = nl;
  }
  save.tips = (save.tips || 0) + report.refund.tips;
  save.currencyParts = (save.currencyParts || 0) + report.refund.parts;
  save.p04.equipMigrated = true;
  const changed = EQUIP.slots.some((x) => report.from[x] !== report.to[x]) || report.refund.tips || report.refund.parts;
  save.p04.equipReport = changed ? report : null;
  return report;
}

// Enhancement 0–20 per slot, 100 % success. Atomic.
export function enhanceInfo(save, slot) {
  const level = lv(save.equipLevels, slot);
  const tier = masteryTier(level);
  const nextMastery = MASTERY_STEPS.find((x) => x > level) || null;
  if (level >= ENHANCE_MAX) return { slot, level, max: true, tier, nextMastery };
  const cost = enhanceCost(level);
  return { slot, level, cost, tier, nextMastery, affordable: save.tips >= cost.tips && save.currencyParts >= cost.parts };
}
export function enhance(save, slot) {
  if (!EQUIP.slots.includes(slot)) return { ok: false, reason: 'slot' };
  save.equipLevels ||= defaultEquipLevels();
  const info = enhanceInfo(save, slot);
  if (info.max) return { ok: false, reason: 'max' };
  if (!info.affordable) return { ok: false, reason: 'funds' };
  save.tips -= info.cost.tips;
  save.currencyParts -= info.cost.parts;
  save.equipLevels[slot] = info.level + 1;
  track(save, 'enhance', 1);
  if (MASTERY_STEPS.includes(info.level + 1)) track(save, 'mastery', 1);
  return { ok: true, level: info.level + 1, cost: info.cost, mastery: MASTERY_STEPS.includes(info.level + 1) ? masteryTier(info.level + 1) : 0 };
}

// Craft gate (V1.5 Phase 04): QUALITY_GATE. Costs unchanged; a quality change keeps the slot's level (never lost).
export function craftInfo(save, slot) {
  const cur = r(save.equipment, slot);
  const idx = RARITIES.indexOf(cur);
  if (idx >= RARITIES.length - 1) return { slot, cur, next: null };
  const next = RARITIES[idx + 1];
  const c = EQUIP.crafting;
  const v1 = V1_CRAFT[next];
  const cost = v1 ? { parts: v1.parts, tips: v1.tips, seals: v1.seals } : next === 'uncommon' ? c.commonToUncommon : c.uncommonToRare;
  const gateLevel = QUALITY_GATE[next];
  const unlocked = !!save.stageProgress?.levels?.[gateLevel]?.cleared;
  const affordable = save.currencyParts >= cost.parts && save.tips >= cost.tips && (save.bossSeals || 0) >= (cost.seals || 0);
  return { slot, cur, next, cost, gateLevel, unlocked, affordable };
}

// Atomic: check -> subtract parts & tips -> rarity up. Caller persists once.
export function craft(save, slot) {
  if (!EQUIP.slots.includes(slot)) return { ok: false, reason: 'slot' };
  const info = craftInfo(save, slot);
  if (!info.next) return { ok: false, reason: 'max' };
  if (!info.unlocked) return { ok: false, reason: 'locked' };
  if (!info.affordable) return { ok: false, reason: 'funds' };
  save.currencyParts -= info.cost.parts;
  save.tips -= info.cost.tips;
  if (info.cost.seals) save.bossSeals -= info.cost.seals;
  save.equipment[slot] = info.next;
  track(save, 'craft', 1);
  return { ok: true, rarity: info.next, cost: info.cost };
}

// V1.5 Phase 04 material bag: ONLY the existing production materials and their counts (unlimited; no capacity,
// no selling, no new rarity catalog). Equipment / cosmetics stay on their own screens.
export function bagItems(save) {
  return [
    {
      id: 'parts', icon: 'ic_parts', count: Math.max(0, save.currencyParts || 0),
      name: LM_EN ? 'Gear Parts' : 'Ekipman Parçası',
      from: LM_EN ? 'From: level clears, Materials Depot, chapter / quest rewards.' : 'Kaynak: level zaferleri, Malzeme Deposu, bölüm / görev ödülleri.',
      use: LM_EN ? 'Used for: equipment quality and level upgrades.' : 'Kullanım: ekipman kalite ve seviye yükseltme.',
    },
    {
      id: 'seals', icon: 'ic_seal', count: Math.max(0, save.bossSeals || 0),
      name: LM_EN ? 'Boss Seal' : 'Boss Mührü',
      from: LM_EN ? 'From: Boss Kitchen wins and boss rewards.' : 'Kaynak: Boss Mutfağı zaferleri ve boss ödülleri.',
      use: LM_EN ? 'Used for: Epic and Legendary quality.' : 'Kullanım: Epik ve Efsanevi kalite.',
    },
  ];
}
