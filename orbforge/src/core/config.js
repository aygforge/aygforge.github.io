// Single source for tuning numbers. Changes against the GDD baseline are listed in docs/DECISIONS.md.
export const VERSION = '1.1.0';
export const SCHEMA = 1;
export const CFG = {
  board: {
    w: 280, h: 420, dt: 1 / 120, maxTicksPerFrame: 8, gravity: 900, restPeg: 0.66, restWall: 0.5,
    drag: 0.08, vmax: 1000, portalY: 392, divTop: 376, launchY: 16, pegR: 5, crystalR: 9, modR: 10, sensorR: 15,
    maxActive: 12, maxCollisions: 70, maxGen: 2, maxReturns: 2, maxTime: 6, stuckTime: 4,
    slowSpeed: 4, slowTime: 0.4, hitCooldown: 0.2, maxHitsPerPeg: 2, jitter: 9, previewTime: 0.5,
    rescueSpeed: 420, minSplitE: 9
  },
  energy: { start: 8, chapter: [0, 6, 12], perLevel: 1, crystalE: 2, crystalEl: 3, two: 18, star2: 32, star2plus: 50, star3: 76 },
  tierMul: [1, 1.3, 1.6],
  star: { hp: [1, 1.75, 3.05, 5.15, 8.5], atk: [1, 1.75, 3.05, 5.15, 8.5], armor: [0, 3, 7, 12, 18], skill: [1, 1.35, 1.8, 2.4, 3.2] },
  sell: [20, 55, 150, 410, 1050],
  market: { u1: 75, u2: 190 },
  eco: {
    gold: 160, arkana: 12, waveBase: 30, waveSlope: 2.5, eliteG: 30, eliteA: 8, bossG: 65, bossA: 18,
    evenA: 2, everyA: 1, clean: 8, refresh: 12, refreshMax: 2, paidCapCh1: 6, paidCap: 8,
    modPrice: { c: 12, r: 18, s: 26 }, modUp: [10, 18], modSell: 0.5, slotA: [18, 22, 28, 34, 42],
    fieldG: [120, 200], reserveG: [65, 90, 125, 170], fieldBase: 6, fieldPaidMax: 8, fieldMax: 10, reserveBase: 8,
    failShare: 0.5
  },
  battle: {
    w: 870, h: 566, dt: 1 / 60, laneY: [236, 330, 424], coreX: 70, spawnX: 850, limit: 90, pressureFrom: 50, pressure: 0.08,
    maxActive: 25, maxSummon: 6, maxShots: 100, dmgCap: 1.0, hasteCap: 0.7, drCap: 0.65, critCap: 0.5, critMul: 1.5,
    hpSlope: 0.15, atkSlope: 0.12, hpQuad: 0.0008, atkQuad: 0.0008, bossCh: [0.65, 0.84, 1.1], eliteHp: 2, eliteAtk: 1.3, bossHp: 4.8, bossAtk: 1.2, endHp: 0.10, endAtk: 0.045,
    reactCd: 2.5, chillSlow: 0.25, freezeT: 0.8, reactMul: 1.8, reactStar: 0.5, reactPerSrc: 4, bossCC: 0.3
  },
  waves: { threatBase: 5, threatSlope: 3, countBase: 4, countSlope: 0.9, maxCount: 34 },
  bossBase: { hp: 330, atk: 15, armor: 10, speed: 34, range: 70, iv: 1.7, cost: 10, core: 9 },
  breach: 1.4,
  core: { max: 100, chapterRepair: 12, bossRepair: 15 },
  arch: {
    fodder: { hp: 60, atk: 7, armor: 0, speed: 52, range: 40, iv: 1.2, cost: 1, core: 2 },
    brute: { hp: 130, atk: 11, armor: 8, speed: 40, range: 44, iv: 1.6, cost: 2, core: 4 },
    ranged: { hp: 55, atk: 9, armor: 0, speed: 48, range: 230, iv: 1.5, cost: 2, core: 3 },
    runner: { hp: 45, atk: 8, armor: 0, speed: 90, range: 38, iv: 0.9, cost: 2, core: 2 },
    caster: { hp: 75, atk: 10, armor: 2, speed: 42, range: 210, iv: 2.0, cost: 3, core: 3 },
    support: { hp: 70, atk: 5, armor: 2, speed: 44, range: 190, iv: 1.8, cost: 3, core: 1 }
  },
  role: {
    guard: { hp: 220, atk: 15, iv: 1.2, armor: 15, speed: 45, range: 36 },
    warrior: { hp: 160, atk: 26, iv: 1.0, armor: 7, speed: 68, range: 42 },
    archer: { hp: 90, atk: 21, iv: 0.9, armor: 2, speed: 40, range: 240 },
    mage: { hp: 95, atk: 32, iv: 1.55, armor: 2, speed: 35, range: 215 },
    assassin: { hp: 105, atk: 24, iv: 0.75, armor: 3, speed: 85, range: 42 },
    support: { hp: 110, atk: 11, iv: 1.3, armor: 4, speed: 42, range: 200 }
  },
  passiveWaves: [2, 4, 6, 8, 12, 14, 16, 18, 22, 24, 26, 28],
  difficulty: {
    easy: { hp: 0.82, atk: 0.84, threat: 1 },
    normal: { hp: 1, atk: 1, threat: 1 },
    hard: { hp: 1.17, atk: 1.12, threat: 1.08, flank: 1, bossCd: 0.9 },
    nightmare: { hp: 1.34, atk: 1.23, threat: 1.15, flank: 1, bossCd: 0.9 },
    cataclysm: { hp: 1.5, atk: 1.33, threat: 1.2, flank: 1, bossCd: 0.9 }
  },
  xp: { wave: 5, win: 100, scenario: 25, daily: 20, levelBase: 100, levelStep: 40 }
};
