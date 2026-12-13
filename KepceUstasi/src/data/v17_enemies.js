// V1.7 — Enemy Diversity & Combat Expansion: 8 new enemy variants with 3 attack classes.
// New ids only: the base enemies (salt, mushroom, olive, chili, carrot, sesame, sauce, royal_noodle) stay untouched and
// no special trait of the base enemy is copied (move 'one', contact 1, no shield / shell / pulse).
// attack.kind:
//   ranged  — stops at stopX, aims one turn, fires a projectile next turn (no contact), rests one turn, aims again
//   flying  — flies above the ground (visual height only), stops at stopX, warns one turn, dives next turn, returns,
//             rests one turn, warns again
//   charger — walks normally; within chargeSteps of the chef it prepares one turn, then charges up to chargeSteps
//             steps (once per life) and continues with the normal contact loop
// hpPct: share of the base enemy's stage-scaled HP (stages.js writes the exact value into stage.balance.hp).
import { ENEMIES } from './content.js';
import { LM_EN } from '../lang.js';
import './v1/v1Adapter.js'; // base enemies of chapter 4–12 must be registered first

const T = (tr, en) => (LM_EN ? en : tr);
export const ATTACK_CLASS = {
  ranged: { stopX: 0.5, damage: 1, hpPct: 0.8 },
  flying: { stopX: 0.4, damage: 1, hpPct: 0.9 },
  charger: { chargeSteps: 3, damage: 1, hpPct: 1 },
};

// id, TR, EN, class, base enemy, first story level, projectile (ranged only)
export const V17_ENEMIES = [
  { id: 'salt_sniper', tr: 'Tuz Nişancısı', en: 'Salt Sniper', kind: 'ranged', base: 'salt', level: 14, projectile: 'salt' },
  { id: 'flying_mushroom', tr: 'Kanatlı Mantar', en: 'Winged Mushroom', kind: 'flying', base: 'mushroom', level: 24 },
  { id: 'charging_olive', tr: 'Hücumcu Zeytin', en: 'Charging Olive', kind: 'charger', base: 'olive', level: 44 },
  { id: 'chili_artillery', tr: 'Acı Biber Topçusu', en: 'Chili Artillery', kind: 'ranged', base: 'chili', level: 54, projectile: 'pepper_seed' },
  { id: 'charging_carrot', tr: 'Hücumcu Havuç', en: 'Charging Carrot', kind: 'charger', base: 'carrot', level: 64 },
  { id: 'flying_sesame', tr: 'Uçan Susam', en: 'Flying Sesame', kind: 'flying', base: 'sesame', level: 84 },
  { id: 'sauce_bomber', tr: 'Sos Bombacısı', en: 'Sauce Bomber', kind: 'ranged', base: 'sauce', level: 94, projectile: 'sauce_ball' },
  { id: 'royal_flying_noodle', tr: 'Kraliyet Uçan Noodle', en: 'Royal Flying Noodle', kind: 'flying', base: 'royal_noodle', level: 114 },
  // V1.8-D: Episode 4, 8 and 11 had no special variant. Two behaviours each, introduced on early normal levels
  // (x2 / x4) and concentrated on the walls that follow; same V1.7 behaviour engine, same 1:1 replacement rule.
  { id: 'garlic_slinger', tr: 'Sapanlı Sarımsak', en: 'Garlic Slinger', kind: 'ranged', base: 'garlic', level: 32, projectile: 'garlic_clove', v18d: true },
  { id: 'charging_broccoli', tr: 'Hücumcu Brokoli', en: 'Charging Broccoli', kind: 'charger', base: 'broccoli', level: 34, v18d: true },
  { id: 'flying_tomato', tr: 'Kanatlı Domates', en: 'Winged Tomato', kind: 'flying', base: 'glazed_tomato', level: 72, v18d: true },
  { id: 'charging_potato', tr: 'Koçbaşı Patates', en: 'Ram Potato', kind: 'charger', base: 'armored_potato', level: 74, v18d: true },
  { id: 'flying_rice', tr: 'Uçan Pilav Topu', en: 'Flying Rice Ball', kind: 'flying', base: 'rice', level: 102, v18d: true },
  { id: 'spice_dart', tr: 'Baharat Okçusu', en: 'Spice Darter', kind: 'ranged', base: 'spice', level: 104, projectile: 'spice_dart', v18d: true },
];
export const V18D_ENEMY_IDS = V17_ENEMIES.filter((v) => v.v18d).map((v) => v.id);
export const V17_IDS = V17_ENEMIES.map((v) => v.id);
export const isV17Enemy = (type) => V17_IDS.includes(type);

for (const v of V17_ENEMIES) {
  const base = ENEMIES[v.base];
  if (!base) throw new Error(`V1.7: base enemy missing: ${v.base}`);
  const cls = ATTACK_CLASS[v.kind];
  ENEMIES[v.id] = {
    id: v.id,
    name: T(v.tr, v.en),
    nameTr: v.tr,
    nameEn: v.en,
    hp: Math.max(1, Math.round(base.hp * cls.hpPct)), // unscaled reference; stages write the scaled value
    shield: 0,
    shell: 0,
    move: 'one',
    recipe: base.recipe, // royal_flying_noodle -> 'noodle' (the existing recipe key)
    speed: 1,
    contactDamage: 1,
    chapter: base.chapter,
    baseType: v.base,
    v17: true,
    attack: { kind: v.kind, ...cls, ...(v.projectile ? { projectile: v.projectile } : {}) },
  };
}
