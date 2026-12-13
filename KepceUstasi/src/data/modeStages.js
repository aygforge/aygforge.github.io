// V1.5 Phase 05 — parametric mode stages. Every Recipe Challenge (180), dungeon difficulty (6), Boss Kitchen fight
// and Cauldron Tower floor (100) is generated here from the existing campaign stages + modes_p05.json; nothing is
// stored per stage. The id encodes the whole encounter, so a saved run snapshot restores exactly the same battle:
//   C_<family>:<episode>:<difficulty 0-2>   Recipe Challenge
//   DG_<dungeonId>:<difficulty 0-2>         dungeon (Golden Kitchen / Ingredient Depot)
//   BK_<campaign boss level>                Boss Kitchen (one beaten chapter boss)
//   TF_<floor 1-100>                        Cauldron Tower floor
// The engine (RunController / EnemyDirector / CombatResolver / PotPhysics) and the 60-card ability runtime are
// shared; a stage only adds `rules` (start HP, heal limit, contact damage multiplier, extra shields, ladle capacity).
import DATA from './v15/modes_p05.json' with { type: 'json' };
import { ENEMIES, CHAPTERS } from './content.js';
import { LM_EN } from '../lang.js';

export const MODES = DATA;
export const CH = DATA.challenges;
export const DG = DATA.dungeons;
export const BK = DATA.bossKitchen;
export const TW = DATA.tower;
export const EPISODES = 12;
const T = (tr, en) => (LM_EN ? en : tr);
export const famById = (id) => CH.families.find((f) => f.id === id) || null;
export const diffName = (list, d) => T(list[d].tr, list[d].en);
export const episodeName = (ep, stageByLevel) =>
  stageByLevel(ep * 10)?.chapterName || CHAPTERS.find((c) => c.index === ep)?.name || `${T('Bölüm', 'Episode')} ${ep}`;

const scale = (v, m) => Math.max(1, Math.round(v * m));
const clone = (o) => JSON.parse(JSON.stringify(o));
const finalsOf = (s) => s.finals || [s.boss];

// copy of a campaign stage with every enemy HP multiplied (normal types, per-type finals, chapter boss)
function fromStage(stage, hpMult, extra) {
  const bal = clone(stage.balance || {});
  for (const k of Object.keys(bal.hp || {})) bal.hp[k] = scale(bal.hp[k], hpMult);
  bal.bossHpByType = {};
  for (const t of finalsOf(stage)) {
    const base = stage.balance?.bossHp ?? ENEMIES[t]?.hp ?? 1;
    bal.bossHpByType[t] = scale(base, hpMult);
  }
  if (bal.bossHp != null) bal.bossHp = scale(bal.bossHp, hpMult);
  const ch = {
    index: stage.index, chapterId: stage.chapterId, tags: stage.tags, recipe: {}, boss: stage.boss, finals: [...finalsOf(stage)],
    finalName: stage.finalName, bigOilRate: stage.bigOilRate, dish: stage.dish, theme: stage.theme, srcLevel: stage.level,
    identity: stage.identity?.spawnStyle ? { spawnStyle: stage.identity.spawnStyle } : null,
    // V1.7: special enemies stay in story mode only (alternative modes use the V1.6 composition)
    balance: bal, waves: clone(stage.legacyWaves || stage.waves), skillWaves: [...(stage.skillWaves || [1, 2, 3, 4])],
    isMode: true, unlocksOnFirstClear: [], starMultipliers: { 1: 1, 2: 1, 3: 1 },
    ...(stage.rules ? { rules: Object.fromEntries(Object.entries(stage.rules).filter(([k]) => k !== 'wallDmg')) } : {}), // V1.5 Phase 07: episode contact-damage step (V1.8-D story wall pressure stays in story)
    ...extra,
  };
  return ch;
}
const keepLast = (ch, n) => {
  if (ch.waves.length > n) ch.waves = ch.waves.slice(-n);
  ch.skillWaves = ch.skillWaves.filter((w) => w <= ch.waves.length);
  if (!ch.skillWaves.length) ch.skillWaves = ch.waves.map((_, i) => i + 1);
  return ch;
};
function crowd(waves, mult, maxPer) {
  return waves.map((w) => {
    const out = {};
    for (const [t, n] of Object.entries(w)) out[t] = Math.ceil(n * mult);
    let total = Object.values(out).reduce((a, b) => a + b, 0);
    const order = Object.keys(out).sort((a, b) => out[b] - out[a]);
    for (let i = 0; total > maxPer && i < 50; i++) {
      const t = order[i % order.length];
      if (out[t] > 1) {
        out[t]--;
        total--;
      }
    }
    return out;
  });
}

// ---------------------------------------------------------------- Recipe Challenges
export const challengeId = (fam, ep, d) => `C_${fam}:${ep}:${d}`;
export function buildChallenge(famId, ep, d, stageByLevel) {
  const fam = famById(famId);
  const diff = CH.difficulties[d];
  if (!fam || !diff || !(ep >= 1 && ep <= EPISODES)) return null;
  const stage = stageByLevel((ep - 1) * 10 + fam.chapter);
  if (!stage) return null;
  const r = fam.rules;
  const pick = (v) => (Array.isArray(v) ? v[d] : v);
  const ch = fromStage(stage, diff.hp * (r.crowdHp ?? 1), {
    id: challengeId(famId, ep, d), modeKind: 'challenge', family: famId, episode: ep, difficulty: d,
    name: `${T(fam.tr, fam.en)} · ${diffName(CH.difficulties, d)}`,
    baseTip: Math.round(stage.baseTip * diff.tips), firstClearBonus: Math.round(stage.firstClearBonus * diff.tips), energyCost: CH.energyCost,
    modeIntro: `${T('Tarif Mücadelesi', 'Recipe Challenge')} · ${episodeName(ep, stageByLevel)}\n${T(fam.ruleTr, fam.ruleEn)}`,
    rules: {
      dmgMult: +(diff.dmg * (stage.rules?.dmgMult ?? 1)).toFixed(4), // challenge ×episode step
      ...(r.startHpFrac ? { startHpFrac: r.startHpFrac } : {}),
      ...(r.healMult ? { healMult: r.healMult } : {}),
      ...(r.shieldAdd ? { shieldAdd: pick(r.shieldAdd) } : {}),
      ...(r.capDelta ? { capDelta: pick(r.capDelta), capMin: r.capMin ?? 2 } : {}),
    },
  });
  if (r.crowd) ch.waves = crowd(ch.waves, pick(r.crowd), r.maxPerWave || 7);
  if (r.keepWaves) keepLast(ch, r.keepWaves);
  return ch;
}
export const ALL_CHALLENGE_IDS = (() => {
  const ids = [];
  for (let ep = 1; ep <= EPISODES; ep++) for (const f of CH.families) for (let d = 0; d < CH.difficulties.length; d++) ids.push(challengeId(f.id, ep, d));
  return ids;
})();

// ---------------------------------------------------------------- dungeons (3 difficulties of the 2 existing dungeons)
export const dungeonStageId = (id, d) => `DG_${id}:${d}`;
export function buildDungeonStage(id, d, dungeonById) {
  const base = dungeonById(id);
  const diff = DG.difficulties[d];
  if (!base || !diff) return null;
  const ch = clone({ ...base, reward: undefined });
  ch.reward = base.reward;
  for (const k of Object.keys(ch.balance.hp || {})) ch.balance.hp[k] = scale(ch.balance.hp[k], diff.hp);
  if (ch.balance.bossHp != null) ch.balance.bossHp = scale(ch.balance.bossHp, diff.hp);
  ch.finals = [...(base.finals || [base.boss])];
  ch.balance.bossHpByType = Object.fromEntries(ch.finals.map((t) => [t, ch.balance.bossHp ?? scale(ENEMIES[t]?.hp ?? 1, diff.hp)]));
  return {
    ...ch, id: dungeonStageId(id, d), isDungeon: false, isMode: true, modeKind: 'dungeon', dungeonId: id, difficulty: d,
    name: `${base.name} · ${diffName(DG.difficulties, d)}`, energyCost: 0, unlockedAfterLevel: DG.unlock[id] ?? base.unlockedAfterLevel,
    modeIntro: `${base.name} · ${diffName(DG.difficulties, d)}`,
  };
}

// ---------------------------------------------------------------- Boss Kitchen (one beaten chapter boss)
export const BOSS_LEVELS = Array.from({ length: EPISODES }, (_, i) => (i + 1) * 10);
export const bossStageId = (level) => `BK_${level}`;
export function buildBossStage(level, stageByLevel) {
  if (!BOSS_LEVELS.includes(level)) return null;
  const stage = stageByLevel(level);
  if (!stage) return null;
  const ep = level / 10;
  const ch = keepLast(fromStage(stage, 1, {
    id: bossStageId(level), modeKind: 'boss', bossLevel: level, episode: ep, name: `${T('Boss Mutfağı', 'Boss Kitchen')} · ${stage.finalName}`,
    baseTip: Math.round(stage.baseTip * BK.tipsXBase), firstClearBonus: Math.round(stage.firstClearBonus * BK.firstWin.tipsXFirstClear), energyCost: 0,
    modeIntro: `${T('Boss Mutfağı', 'Boss Kitchen')} · ${stage.finalName}`,
  }), BK.keepWaves);
  return ch;
}

// ---------------------------------------------------------------- Cauldron Tower (100 floors, 1 floor = 1 battle)
// floor f uses episode ((f-1)/10)+1, chapter ((f-1)%10)+1 of the campaign: every 5th floor is that episode's
// mini boss / power wall stage, every 10th floor its chapter boss. The last 3 waves + the final, HP +3 % per floor
// inside the episode block, +10 % tower bonus.
export const towerStageId = (f) => `TF_${f}`;
export function buildTowerFloor(f, stageByLevel) {
  if (!(Number.isInteger(f) && f >= 1 && f <= TW.floors)) return null;
  const ep = Math.floor((f - 1) / 10) + 1;
  const w = ((f - 1) % 10) + 1;
  const stage = stageByLevel((ep - 1) * 10 + w);
  if (!stage) return null;
  const ch = keepLast(fromStage(stage, 1.1 * (1 + TW.hpGrowthPerFloor * (w - 1)), {
    id: towerStageId(f), modeKind: 'tower', floor: f, episode: ep, name: `${T('Kazan Kulesi', 'Cauldron Tower')} · ${T('Kat', 'Floor')} ${f}`,
    baseTip: 0, firstClearBonus: 0, energyCost: TW.energyCost,
    modeIntro: `${T('Kazan Kulesi', 'Cauldron Tower')} · ${T('Kat', 'Floor')} ${f}${f % 10 === 0 ? T(' · BOSS', ' · BOSS') : f % 5 === 0 ? T(' · güç duvarı', ' · power wall') : ''}`,
  }), 3);
  ch.towerKind = f % 10 === 0 ? 'boss' : f % 5 === 0 ? 'wall' : 'normal';
  return ch;
}

// ---------------------------------------------------------------- id -> chapter (used by stages.findChapter)
export function buildModeChapter(id, { stageByLevel, dungeonById }) {
  let m;
  if ((m = /^C_([a-z_]+):(\d+):(\d)$/.exec(id))) return buildChallenge(m[1], Number(m[2]), Number(m[3]), stageByLevel);
  if ((m = /^DG_([a-z_]+):(\d)$/.exec(id))) return buildDungeonStage(m[1], Number(m[2]), dungeonById);
  if ((m = /^BK_(\d+)$/.exec(id))) return buildBossStage(Number(m[1]), stageByLevel);
  if ((m = /^TF_(\d+)$/.exec(id))) return buildTowerFloor(Number(m[1]), stageByLevel);
  return null;
}
