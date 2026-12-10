// data/config.js — central runtime config (versioned so seed + config version => identical content).
export const CONFIG = {
  version: 'cof-04.1',
  routeVariants: true,          // A/B/C combat-segment variants (C4+). Debug harnesses may switch off for baselines.
  variantFromChapter: 4,        // C1–C3 tutorial chapters always use the canonical layout
  bossArenaTime: 90,            // seconds (separate boss timer; delivery timer pauses inside the arena)
  starRewardCoins: { 12: 500, 24: 1250, 36: 2500 }, // Phase 09: per-episode star rewards, claim once (master prompt §12 suggestion)
  masteryCoins: 40,
  // Phase 10 endgame tunables (NEW DESIGN where the master prompt gives no number; see CHANGELOG 0.11.0)
  // Phase 11 (NEW DESIGN): courier XP for a successful endgame-mode delivery (campaign / Nightmare use their own XP rules)
  meta: { modeXp: { timeAttack: 30, daily: 60, endless: 25, bossRush: 40 } },
  modes: {
    nightmare: { hp: 1.60, dmg: 1.40, speed: 1.15, hazard: 1.35, reward: 2 },             // master prompt §13
    endless: { bossEvery: 5, curve: [[1, 1, 1], [5, 1.3, 1.2], [10, 1.7, 1.45], [20, 2.5, 1.95], [30, 3.3, 2.45]], // [delivery, hp×, dmg×] §13
      heal: 0.15, coins: 150, deliveryCoins: 60, deliveryCoinsGrowth: 0.08, score: { delivery: 100, kill: 5, boss: 500, timeLeft: 2 } },
    timeAttack: { grades: [0.75, 0.9, 1.05, 1.3], coins: [250, 150, 100, 50] },           // P/G/S/B × chapter fast target; one-time coins
    daily: { coins: 300, maxMods: 2, cohort: 'global' },
    bossRush: { tiers: { mini: { n: 3, ep: 3, coins: 1500 }, adv: { n: 5, ep: 5, coins: 3000 }, grand: { n: 10, ep: 10, coins: 7500 } }, heal: 0.25, stepCoins: 120, startTiles: 4 },
  },  // Phase 09: per mastery goal (unchanged legacy MASTERY_REWARD)
  bossFirstClearCoins: { COF: 400, BRG: 500, SUS: 600, DON: 700, DES: 800, PIZ: 900, VEG: 1000, FSH: 1100, KUM: 1200, TAC: 1500 }, // Phase 06–08: master-prompt E2–E10 boss rewards
  // Phase 07 restaurant floor hazards (district `theme.spillMode` on SPILL tiles; 'slick' = Coffee behaviour). New design values.
  floorHaz: {
    sticky: { speed: 0.55 },             // DES caramel: no sliding, heavy slow
    hot:    { dps: 3, warms: true },     // PIZ oven floor: burns the courier; warms Hot / melts Frozen like steam
    mud:    { speed: 0.72, acc: 6 },     // VEG compost mud: slow + loose (half-slide) steering
    // Phase 08 (new design): FSH crushed ice / KUM melted butter / TAC salsa
    ice:    { slide: 0.6, chill: 8 },    // longer slide than Coffee spills; re-chills Frozen / cools Hot (% per s)
    butter: { slide: 0.85, boost: 1.18 },// slick AND faster: speed boost with poor steering
    salsa:  { speed: 0.8, dps: 2 },      // spicy salsa: slows and burns
  },
  midDropXpShare: 0.15,         // share of the route XP budget paid for intermediate drops (once each)
  hot: { failAt: 0.25, decayOverTimer: 1.35, steamWarm: 6 },      // temp 100→25 % over timer×1.35
  frozen: { failAt: 0.20, decayOverTimer: 1.35, heatMelt: 14, steamMelt: 12 },
  fizzy: { impact: 22, knock: 12, turn: 7, calmAfter: 1.5, calmRate: 7, turnCd: 0.45 },
};
