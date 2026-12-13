// Alpha 0.4A stage-data adaptörü: data/alpha04_campaign_20.json -> motorun "chapter" biçimi.
// Motor (RunController, EnemyDirector, CombatResolver) değişmeden 6 dalga + final + 6 yetenek seçimi oynar.
// - Normal düşman canı = round(JSON enemyHpAlpha03[type] * level.hpScale)
// - Final karşılaşması: useExistingAlpha03Behavior ise mevcut boss tipi (giant_tomato / potato_king; çağırma,
//   savunma, hızlanma korunur), değilse mevcut sprite'ı kullanan, özel davranışı olmayan sentetik "final" düşman.
// - Alpha 0.1–0.3 chapter'ları (CHAPTERS) eski kayıtlar ve yarım koşular için aynen kalır.
import campaign from './alpha04/alpha04_campaign_20.json' with { type: 'json' };
import economy from './alpha04/alpha04_progression_economy.json' with { type: 'json' };
import dungeons from './alpha04/alpha04_dungeons.json' with { type: 'json' };
import identity from './alpha04/alpha04c_level_identity_20.json' with { type: 'json' };
import omelet from './alpha05/alpha05a_level_21_30.json' with { type: 'json' };
import { CHAPTERS, ENEMIES } from './content.js';
import { buildV1Stages } from './v1/v1Adapter.js';
import { V17_ENEMIES, ATTACK_CLASS } from './v17_enemies.js';
import { buildBossKitchen, buildTowerBlock } from '../systems/V1Modes.js';
import { buildModeChapter } from './modeStages.js';
import { EVENT_STAGES } from '../events/EventManager.js';
import { LM_EN } from '../lang.js';
import { patchEN } from './langPatch.js';
patchEN(campaign, 'alpha04/alpha04_campaign_20.json');
patchEN(economy, 'alpha04/alpha04_progression_economy.json');
patchEN(dungeons, 'alpha04/alpha04_dungeons.json');
patchEN(identity, 'alpha04/alpha04c_level_identity_20.json');
patchEN(omelet, 'alpha05/alpha05a_level_21_30.json');

export const CAMPAIGN = campaign;
export const ECONOMY04 = economy;
export const IDENTITY = identity;
export const OMELET = omelet; // Alpha 0.5A: L21–30 Mantarlı Omlet
const ALL_LEVELS = [...identity.levels, ...omelet.levels];
export const stageId = (n) => `L${n}`;
const RUN_COST = 5; // Alpha 0.5A.1: all run entries 5 energy (same value as EnergyService.RUN_ENERGY_COST)

const BASE_CHAPTER = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
// Alpha 0.5A: engine base for chapter 3 (only used by stages L21–30; not a legacy playable chapter)
const OMELET_BASE = {
  id: 'omelet', index: 3, name: omelet.chapters[0].name, customer: (LM_EN ? "Breakfast Regular" : 'Kahvaltı müdavimi'), tags: ['mushroom', 'onion', 'egg'],
  bigOilRate: 0.08, balance: { bossX: 0.7 },
};
const STAGE_BASE = { ...BASE_CHAPTER, omelet: OMELET_BASE };
const DISH = { menemen: 'dish_menemen', fries: 'dish_fries', omelet: 'dish_omelet' };

// Alpha 0.4C: levels come from the level-identity JSON (names, 3–6 waves, own recipes, 1–2 final enemies,
// spawn style, big-oil multiplier). Rewards/energy/unlocks/SG keep the 0.4A values carried in the same file.
// Chapter bosses (L10 / L20) keep the existing boss type and AI.
function finalTypes(L) {
  const f = L.finalEncounter;
  if (f.keepAlpha04BBossBehavior || f.originalData?.useExistingAlpha03Behavior) {
    const o = f.originalData;
    return { types: [o.baseEnemyId], names: [o.displayName], bossHp: o.hp, bossShield: o.shield ?? null };
  }
  if (f.type === 'chapter_boss' && f.enemies[0]?.useNewChapterBossBehavior) {
    const o = f.enemies[0]; // Alpha 0.5A Koca Mantar: own type + AI (EnemyDirector), HP/shield from the JSON
    return { types: [o.baseEnemyId], names: [o.displayName], bossHp: o.hp, bossShield: o.shield ?? null };
  }
  const omeletCh = L.chapterId === 'omelet';
  const types = f.enemies.map((e, i) => {
    const type = `final_L${L.level}_${i + 1}`;
    const base = ENEMIES[e.baseEnemyId];
    ENEMIES[type] = {
      id: type,
      name: e.displayName,
      hp: e.hp,
      shield: e.shield || 0,
      move: e.move || base.move, // the elite moves like its base vegetable (still only once per turn, leftwards)
      // 0.4C finals are not ingredients; 0.5A finals count once for their ingredient (chapter ingredientAliases)
      recipe: omeletCh ? omelet.chapters[0].ingredientAliases[e.baseEnemyId] || null : null,
      shell: e.shellHP ?? base.shell ?? 0, // onion finals: own shell (not scaled)
      crackSpeed: !!base.crackSpeed,
      guardPulse: !!base.guardPulse, // a guard-based final still shields the other final
      halfHpShield: e.uniqueRule === 'eliteHalfHpShieldOnce' ? { gain: e.shieldGrantedAtHalfHp ?? 2, cap: e.shieldCap ?? 4 } : null,
      speed: base.speed,
      boss: true, // completion authority: ALL finals must be defeated (CombatResolver victory gate)
      contactDamage: e.contactDamage ?? base.contactDamage ?? 1,
      retreatX: e.retreatX ?? 0.62,
      sprite: e.spriteReuse || base.sprite || e.baseEnemyId,
      elite: true,
      miniBoss: !!e.isMiniBoss,
      tint: f.enemies.length > 1 ? [0xffd0a0, 0xa0d8ff][i] : e.isMiniBoss ? 0xffc0c0 : 0xffe9a0, // small visual cue only
    };
    return type;
  });
  // synthetic finals carry their own HP/shield -> no stage-level boss override
  return { types, names: f.enemies.map((e) => e.displayName), bossHp: null, bossShield: null };
}

function buildStage(L) {
  const base = STAGE_BASE[L.chapterId];
  const eb = L.enemyBalance;
  const id = L.stageIdentity || {};
  const hp = Object.fromEntries(Object.entries(eb.alpha03BaseHpById || eb.baseHpById).map(([t, v]) => [t, Math.max(1, Math.round(v * eb.hpScale))]));
  const fin = finalTypes(L);
  return {
    id: stageId(L.level),
    isStage: true,
    level: L.level,
    index: base.index, // engine-level chapter index (legacy unlock logic is not used for stages)
    chapterId: L.chapterId,
    withinChapter: L.withinChapter,
    stageType: L.stageType,
    name: L.name,
    identity: { format: id.format, spawnStyle: id.spawnStyle || 'normal', label: id.onScreenRuleLabel || '', subtitle: id.displaySubtitle || L.name },
    customer: base.customer,
    tags: base.tags,
    recipe: { ...L.recipe },
    boss: fin.types[0],
    finals: fin.types,
    finalName: fin.names.join(' + '),
    baseTip: L.rewards.baseTips,
    firstClearBonus: L.rewards.firstClearTips,
    starMultipliers: L.rewards.starMultipliers,
    firstClearEnergyRefund: L.rewards.firstClearEnergyRefund ? RUN_COST : 0, // full entry cost back (L1–L3)
    unlocksOnFirstClear: L.unlocksOnFirstClear || [],
    recommendedChefPower: L.recommendedChefPower,
    powerWall: L.powerWall,
    energyCost: RUN_COST,
    // pot_bonus: only the big-oil roll chance changes (RunController still caps it at 18 %)
    bigOilRate: +(base.bigOilRate * (id.bigOilRateMultiplier || 1)).toFixed(4),
    dish: DISH[L.chapterId],
    skillWaves: L.skillPicksAfterWaves || L.waves.map((_, i) => i + 1),
    balance: {
      hp,
      move: base.balance?.move, // Alpha 0.3 behaviour kept (quick salt in fries)
      bossHp: fin.bossHp,
      bossShield: fin.bossShield,
      spawnXMin: eb.spawnXRange[0],
      spawnXMax: eb.spawnXRange[1],
      bossX: base.balance?.bossX ?? 0.7,
    },
    waves: L.waves.map((w) => ({ ...w })),
  };
}

// V1.0: L1–L30 from the 0.4C/0.5A files (unchanged) + L31–L120 from the V1 compact content
const V1_UNLOCKS = { 35: ['epic_crafting', 'kazan_tower'], 70: ['legendary_crafting'], 120: ['game_complete'] };
export const STAGES = [...ALL_LEVELS.map(buildStage), ...buildV1Stages()];
for (const s of STAGES) if (V1_UNLOCKS[s.level]) s.unlocksOnFirstClear = [...s.unlocksOnFirstClear, ...V1_UNLOCKS[s.level]];
for (const l of [10, 20, 30]) STAGES[l - 1].powerWall = l === 20 ? 'hardwall' : 'softwall';
export const LEVEL_COUNT = STAGES.length; // 120

// V1.5 Phase 01: fixed wave-shaped difficulty (economy_v15.json -> difficulty). Episodes 2–12 scale enemy HP of
// normal enemies and finals per position inside the 10-level episode (half amplitude). Phase 01.1: Menemen (L1–L10)
// has its own table: per-type HP, final/boss HP + shield + contact damage, spawn distance and L10 boss phases.
// Never reads player power. base* fields keep the V1.4.9 values for the alternative modes (Boss Kitchen).
import ECO15 from './v15/economy_v15.json' with { type: 'json' };
import * as FORM from './v18/formations_v18.js';
import { V18 } from './v18/balance_v18.js';
const MENEMEN = ECO15.difficulty.menemen;
export const menemenTuning = (level) => (level >= 1 && level <= 10 ? MENEMEN[level] : null);
export function difficultyMult(level) {
  const t = menemenTuning(level);
  if (t) return t.mult;
  const d = ECO15.difficulty;
  const w = ((level - 1) % 10) + 1;
  const e = Math.ceil(level / 10); // V1.5 Phase 07: fixed per-episode HP step (central calibration, never player power)
  return +((1 + (d.withinChapterHpMult[w] - 1) * d.otherAmplitude) * (d.episodeHpMult?.[e] ?? 1)).toFixed(4);
}
// V1.5 Phase 07: finals / chapter bosses take a softer share of the episode step (episodeHpMult ^ finalHpExp) so a
// boss wall is a power check, not a long HP sponge decided by luck.
export function finalDifficultyMult(level) {
  const t = menemenTuning(level);
  if (t) return t.final?.hpMult ?? t.mult;
  const d = ECO15.difficulty;
  const w = ((level - 1) % 10) + 1;
  const e = Math.ceil(level / 10);
  const ep = (d.episodeHpMult?.[e] ?? 1) ** (d.finalHpExp ?? 1) * (d.episodeFinalMult?.[e] ?? 1);
  return +((1 + (d.withinChapterHpMult[w] - 1) * d.otherAmplitude) * ep).toFixed(4);
}
const scale = (v, m) => Math.max(1, Math.round(v * m));
for (const s of STAGES) {
  const m = difficultyMult(s.level);
  const t = menemenTuning(s.level) || {};
  const f = t.final || {};
  const fm = finalDifficultyMult(s.level);
  const w = ((s.level - 1) % 10) + 1;
  s.difficulty = { mult: m, wall: ECO15.difficulty.wallLevels.includes(w) };
  s.baseHp = { ...s.balance.hp };
  s.baseBossHp = s.balance.bossHp; // V1.4.9 values: alternative modes (Boss Kitchen) keep their current balance
  s.baseBossShield = s.balance.bossShield;
  for (const k of Object.keys(s.balance.hp)) s.balance.hp[k] = scale(s.balance.hp[k], t.hp?.[k] ?? m);
  if (s.balance.bossHp != null) {
    s.balance.bossHp = scale(s.balance.bossHp, fm);
    if (f.shield != null) s.balance.bossShield = f.shield;
    if (t.bossPhases) s.balance.bossPhases = t.bossPhases.map((p) => ({ ...p }));
  } else {
    for (const tp of s.finals || []) {
      if (!/^final_L\d+_/.test(tp)) continue;
      const e = ENEMIES[tp];
      e.hp = scale(e.hp, fm);
      if (f.shield != null) e.shield = f.shield;
      if (f.contactDamage != null) e.contactDamage = f.contactDamage;
      if (f.halfHpShield) e.halfHpShield = { ...f.halfHpShield }; // existing Elite Hat rule (L25): once at <= 50 % HP
    }
  }
  if (t.spawnX) [s.balance.spawnXMin, s.balance.spawnXMax] = t.spawnX;
  if (t.bossX != null) s.balance.bossX = t.bossX;
  if (t.waves) s.waves = t.waves.map((wv) => ({ ...wv })); // Menemen composition change (recipe stays reachable)
  const dmg = s.level > 10 ? ECO15.difficulty.episodeDmgMult?.[Math.ceil(s.level / 10)] : null; // V1.5 Phase 07
  if (dmg > 1) s.rules = { dmgMult: dmg }; // enemy contact damage ×dmg (fraction carried exactly, EnemyDirector.damageChef)
  s.baseRecommendedChefPower = s.recommendedChefPower; // V1.5 Phase 07: advisory value follows the calibrated curve
  const rp = s.level > 10 ? ECO15.difficulty.episodeRecPowerMult?.[Math.ceil(s.level / 10)] : null;
  if (rp) s.recommendedChefPower = Math.round(s.recommendedChefPower * rp);
  if (s.difficulty.wall) {
    s.baseTip = Math.round(s.baseTip * ECO15.difficulty.wallTipMult);
    s.firstClearBonus = Math.round(s.firstClearBonus * ECO15.difficulty.wallTipMult);
  }
}

// V1.7 Enemy Diversity: story stages only (common layer for L1–30 and L31–120, after the V1.5 balance pass).
// From its first level to the end of that restaurant (episode), a new variant replaces ONE base enemy of a wave
// one-for-one: total enemy count, wave count, finals and recipe requirements stay identical. First encounter: one
// wave; then one more wave every two levels; never more than one new special enemy in a wave. HP = the base enemy's
// scaled HP at that level × class share (ranged 80 %, flying 90 %, charger 100 %), min 1. legacyWaves keeps the V1.6
// composition for half battles stored before V1.7 and for every alternative mode (modeStages uses it).
export const V17_SCHEDULE = [];
for (const v of V17_ENEMIES.filter((x) => !x.v18d)) {
  const end = Math.ceil(v.level / 10) * 10;
  for (let lv = v.level; lv <= end; lv++) {
    const s = STAGES[lv - 1];
    if (lv <= 10 || !s) continue;
    const eligible = s.waves.map((w, i) => ((w[v.base] || 0) > 0 ? i : -1)).filter((i) => i >= 0);
    if (!eligible.length) continue; // no base enemy in this level: nothing to replace
    const want = 1 + Math.floor((lv - v.level) / 2);
    // prefer waves after the first (the first wave of a level stays familiar), then wave 1 as a last resort
    const picks = [...eligible].sort((a, b) => (a === 0) - (b === 0) || a - b).filter((i) => !V17_SPECIAL_IN(s.waves[i])).slice(0, want);
    if (!picks.length) continue;
    s.legacyWaves ||= s.waves.map((w) => ({ ...w }));
    for (const i of picks) {
      const w = s.waves[i];
      w[v.base] -= 1;
      if (w[v.base] <= 0) delete w[v.base];
      w[v.id] = 1;
    }
    const baseHp = s.balance.hp[v.base];
    s.balance.hp[v.id] = Math.max(1, Math.round(baseHp * ATTACK_CLASS[ENEMIES[v.id].attack.kind].hpPct));
    if (s.baseHp) s.baseHp[v.id] = Math.max(1, Math.round((s.baseHp[v.base] ?? baseHp) * ATTACK_CLASS[ENEMIES[v.id].attack.kind].hpPct));
    V17_SCHEDULE.push({ level: lv, type: v.id, base: v.base, waves: picks.map((i) => i + 1), hp: s.balance.hp[v.id] });
  }
}
// V1.8-D: the episode 4 / 8 / 11 pairs use the same rule (1:1, one special per wave, first wave preferred last,
// one more wave every two levels) but share the waves in turn, so the second behaviour is not crowded out by the
// first one on the walls.
{
  const pairs = {};
  for (const v of V17_ENEMIES.filter((x) => x.v18d)) (pairs[Math.ceil(v.level / 10)] ||= []).push(v);
  for (const [ep, vs] of Object.entries(pairs)) {
    for (let lv = Math.min(...vs.map((v) => v.level)); lv <= ep * 10; lv++) {
      const s = STAGES[lv - 1];
      const order = [...s.waves.keys()].sort((a, b) => (a === 0) - (b === 0) || a - b);
      const left = new Map(vs.filter((v) => lv >= v.level).map((v) => [v, 1 + Math.floor((lv - v.level) / 2)]));
      const used = new Map();
      let progress = true;
      while (progress) {
        progress = false;
        for (const [v, n] of left) {
          if (n <= 0) continue;
          const i = order.find((k) => (s.waves[k][v.base] || 0) > 0 && !V17_SPECIAL_IN(s.waves[k]));
          if (i == null) { left.set(v, 0); continue; }
          s.legacyWaves ||= s.waves.map((w) => ({ ...w }));
          const w = s.waves[i];
          w[v.base] -= 1;
          if (w[v.base] <= 0) delete w[v.base];
          w[v.id] = 1;
          left.set(v, n - 1);
          (used.get(v) || used.set(v, []).get(v)).push(i + 1);
          progress = true;
        }
      }
      for (const [v, waves] of used) {
        const baseHp = s.balance.hp[v.base];
        s.balance.hp[v.id] = Math.max(1, Math.round(baseHp * ATTACK_CLASS[ENEMIES[v.id].attack.kind].hpPct));
        if (s.baseHp) s.baseHp[v.id] = Math.max(1, Math.round((s.baseHp[v.base] ?? baseHp) * ATTACK_CLASS[ENEMIES[v.id].attack.kind].hpPct));
        V17_SCHEDULE.push({ level: lv, type: v.id, base: v.base, waves: waves.sort((a, b) => a - b), hp: s.balance.hp[v.id] });
      }
    }
  }
}
function V17_SPECIAL_IN(w) {
  return Object.keys(w).some((t) => ENEMIES[t]?.attack);
}

// V1.8-C Taktik formasyonlar (story stages). 1) Geç episode'larda (EPISODES[ep].maxSpecial > 1) zaten özel varyant
// içeren dalgada aynı tabandan bir varyant daha (1:1, tarif anahtarı aynı → tarif / toplam düşman / dalga sayısı
// değişmez), ilk görülmeden en az 2 level sonra. 2) Her dalgaya bir formasyon ailesi + final ailesi. 3) Sert duvar
// (powerWall 'hardwall') boss'u Boss Takviyesi ile gelir: eskortlar son normal dalganın sıradan türlerinden; buna
// karşılık boss HP × bossHpMult (duvar yalnız büyük HP değil, baskı + hedef seçimi).
export const V18C_EXTRA_SPECIALS = [];
// V1.8-D: wall kind of a story level ('hard' = powerWall hardwall, 'soft' = the other wall levels), L11+ only
export const wallKind = (s) => (s.level <= 10 ? null : s.powerWall === 'hardwall' ? 'hard' : s.difficulty?.wall ? 'soft' : null);
// pressure applies from V18.walls.minLevel (Ep2 is already the first real wall for casual players)
const wallCfg = (s) => (wallKind(s) && s.level >= V18.walls.minLevel ? V18.walls[wallKind(s)] : null);
export const maxSpecialFor = (s) => {
  const base = FORM.EPISODES[Math.ceil(s.level / 10)].maxSpecial;
  const w = wallCfg(s);
  return w ? Math.max(base, Math.min(base + w.extraSpecial, V18.walls.specialCap)) : base;
};
for (const v of V17_ENEMIES) {
  const ep = Math.ceil(v.level / 10);
  for (let lv = v.level + 2; lv <= ep * 10; lv++) {
    const s = STAGES[lv - 1];
    const max = maxSpecialFor(s);
    if (max <= 1) continue;
    s.waves.forEach((w, i) => {
      if (!w[v.id] || !(w[v.base] > 0)) return;
      const allowed = Math.min(max, 1 + Math.floor((lv - v.level) / 3));
      while (w[v.id] < allowed && w[v.base] > 0) {
        s.legacyWaves ||= s.waves.map((x) => ({ ...x }));
        w[v.base] -= 1;
        if (w[v.base] <= 0) delete w[v.base];
        w[v.id] += 1;
        V18C_EXTRA_SPECIALS.push({ level: lv, wave: i + 1, type: v.id });
      }
    });
  }
}
for (const s of STAGES) {
  const wall = !!s.difficulty?.wall;
  s.formations = s.waves.map((w, i) => FORM.chooseFamily(s.level, i, w, wall, s.identity?.spawnStyle));
  s.finalFormation = FORM.chooseFinalFamily(s);
  if (s.finalFormation === 'boss_reinforcements') {
    const cfg = FORM.EPISODES[Math.ceil(s.level / 10)];
    const last = s.waves[s.waves.length - 1];
    const plain = Object.keys(last).filter((t) => !FORM.isSpecialRole(FORM.roleOf(t)));
    s.finalEscorts = Array.from({ length: cfg.escorts }, (_, i) => plain[i % plain.length]);
    for (const t of s.finalEscorts) if (s.balance.hp[t] == null) throw new Error(`V1.8-C escort without HP: L${s.level} ${t}`);
    if (s.balance.bossHp != null) {
      s.preReinforceBossHp = s.balance.bossHp;
      s.balance.bossHp = Math.max(1, Math.round(s.balance.bossHp * cfg.bossHpMult));
    }
  }
}

// V1.8-D duvar baskısı: saldırı değeri (rules.wallDmg; modeStages bunu modlara taşımaz)
for (const s of STAGES) {
  const k = wallKind(s);
  if (!k) continue;
  s.wallKind = k;
  const d = V18.walls.dmgExempt.includes(s.level) ? 1 : wallCfg(s)?.dmg || 1;
  if (d > 1) s.rules = { ...(s.rules || {}), wallDmg: d };
}

// ---------------------------------------------------------------- Alpha 0.4B dungeons (same engine)
// 4 normal waves + final, a skill pick after each normal wave, no recipe/star requirement. Enemy HP = Alpha03 base
// (JSON enemyHpAlpha03 of the matching chapter), spawn range = that chapter's Alpha03 balance.
const DUNGEON_BASE = { gold_kitchen: 'menemen', materials_depot: 'fries' };
function buildDungeon(d) {
  const def = economy.dungeons.definitions.find((x) => x.id === d.id);
  const chapterId = DUNGEON_BASE[d.id];
  const base = BASE_CHAPTER[chapterId];
  const hpBase = campaign.chapters.find((c) => c.id === chapterId).enemyHpAlpha03;
  const f = d.finalEncounter;
  const type = `final_${d.id}`;
  ENEMIES[type] = {
    id: type, name: f.displayName, hp: f.hp, shield: f.shield || 0, move: f.move || 'one', recipe: null,
    speed: 1, boss: true, contactDamage: f.contactDamage ?? 1, retreatX: f.retreatX ?? 0.62, sprite: f.spriteReuse, elite: true,
  };
  return {
    id: `D_${d.id}`,
    isDungeon: true,
    dungeonId: d.id,
    name: def.name,
    index: base.index,
    chapterId,
    tags: base.tags,
    recipe: {},
    boss: type,
    finalName: f.displayName,
    baseTip: 0,
    bigOilRate: base.bigOilRate,
    dish: chapterId === 'menemen' ? 'dish_menemen' : 'dish_fries',
    energyCost: RUN_COST,
    unlockedAfterLevel: def.unlockedAfterLevel,
    reward: def,
    skillWaves: d.skillPicksAfterWaves,
    balance: { hp: { ...hpBase }, move: base.balance?.move, bossHp: f.hp, bossShield: f.shield ?? 0, spawnXMin: base.balance.spawnXMin, spawnXMax: base.balance.spawnXMax, bossX: base.balance?.bossX ?? 0.7 },
    waves: d.waves.map((w) => ({ ...w })),
  };
}
export const DUNGEONS = dungeons.encounters.map(buildDungeon);
export const dungeonById = (id) => DUNGEONS.find((d) => d.dungeonId === id) || null;
const BY_ID = Object.fromEntries([...STAGES, ...DUNGEONS].map((s) => [s.id, s]));

export function stageByLevel(n) {
  return STAGES[n - 1] || null;
}

// Single lookup used by the engine: campaign stage id ("L7") or legacy chapter id ("menemen").
// V1.0 modes encode their content in the id so a snapshot restores the same encounter:
// "D_boss_kitchen:10,20,30" (3 chapter-boss levels) and "T_tower:<block>".
const DYN = new Map();
export function findChapter(id) {
  if (BY_ID[id] || BASE_CHAPTER[id]) return BY_ID[id] || BASE_CHAPTER[id];
  if (EVENT_STAGES.has(id)) return EVENT_STAGES.get(id); // seasonal event levels ("E_<eventId>:<n>")
  if (typeof id !== 'string') return null;
  if (DYN.has(id)) return DYN.get(id);
  let ch = null;
  const bk = /^D_boss_kitchen:(\d+),(\d+),(\d+)$/.exec(id);
  const tw = /^T_tower:(\d+)$/.exec(id);
  if (bk) {
    const lv = bk.slice(1, 4).map(Number);
    if (lv.every((l) => l % 10 === 0 && l >= 10 && l <= LEVEL_COUNT)) ch = buildBossKitchen(lv, stageByLevel);
  } else if (tw) ch = buildTowerBlock(Number(tw[1]));
  else ch = buildModeChapter(id, { stageByLevel, dungeonById }); // V1.5 Phase 05 parametric mode stages
  if (ch) DYN.set(id, ch);
  return ch;
}
