/* EconomyConfig — every tunable number lives here. */
(function (G) {
  'use strict';
  const CS = G.CS;
  CS.Config = {
    start: { coin: 40, crystal: 2, items: [['ww_c01', 1], ['ww_c02', 1], ['ww_c03', 1]] },
    /* V2: crystals are pulls. Free crystals each morning only while the balance is under the cap. */
    crystals: { daily: 2, cap: 10, adPerDay: 3, goldPassDaily: 2, interstitialEvery: 3 },

    shopLevels: [
      { lv: 1, cost: 0,   cust: [5, 6], tol: 0,  restore: { cap: 0,    n: 0 }, orders: 1, special: 0.10, inspect: 1 },
      { lv: 2, cost: 200, cust: [5, 6], tol: 4,  restore: { cap: 0.80, n: 1 }, orders: 1, special: 0.12, inspect: 2 },
      { lv: 3, cost: 400, cust: [6, 7], tol: 8,  restore: { cap: 0.90, n: 2 }, orders: 2, special: 0.15, inspect: 3 },
      { lv: 4, cost: 700, cust: [6, 7], tol: 12, restore: { cap: 0.95, n: 2 }, orders: 2, special: 0.18, inspect: 3 },
      { lv: 5, cost: 1000, cust: [7, 8], tol: 16, restore: { cap: 0.95, n: 3 }, orders: 3, special: 0.22, inspect: 3 },
      { lv: 6, cost: 1400, cust: [7, 8], tol: 20, restore: { cap: 1.00, n: 3 }, orders: 3, special: 0.25, inspect: 3 },
    ],
    /* claw: green zone bonus, slip multiplier (yellow grabs on Rare+), chance of a bonus Common on a clean grab */
    clawLevels: [
      { lv: 1, cost: 0,   green: 0,  slip: 1.00, extra: 0,    motor: 0 },
      { lv: 2, cost: 180, green: 2,  slip: 0.85, extra: 0.05, motor: 0.05 },
      { lv: 3, cost: 380, green: 4,  slip: 0.70, extra: 0.08, motor: 0.10 },
      { lv: 4, cost: 650, green: 6,  slip: 0.55, extra: 0.12, motor: 0.15 },
      { lv: 5, cost: 950, green: 8,  slip: 0.40, extra: 0.16, motor: 0.20 },
      { lv: 6, cost: 1300, green: 10, slip: 0.25, extra: 0.20, motor: 0.25 },
    ],
    /* slip: chance that a YELLOW grab on this rarity slips away entirely (before the claw's multiplier) */
    slip: { C: 0, U: 0.08, R: 0.25, A: 0.40, E: 0.40 },
    /* V2 rift types are a free difficulty choice: no timer, every pull costs 1 crystal */
    rifts: {
      stable:   { count: [6, 7], greenAdd: 6,  gauge: 0.85, base: ['U'],           mix: [0.80, 0.18, 0.02], art: 0.02, egg: 0.01, mods: [0, 1], paradox: 0.03 },
      standard: { count: [7, 8], greenAdd: 0,  gauge: 1.00, base: ['U'],           mix: [0.62, 0.30, 0.08], art: 0.06, egg: 0.02, mods: [0, 1], paradox: 0.10 },
      unstable: { count: [7, 8], greenAdd: -6, gauge: 1.20, base: ['U', 'R'],      mix: [0.50, 0.40, 0.10], art: 0.12, egg: 0.04, mods: [1, 2], paradox: 0.22 },
    },
    pullCost: 1,
    modChance: { stable: 0.45, standard: 0.55 },
    unstableUnlock: { claw: 2, normalRifts: 5 },
    riftEventAfter: [1, 3],
    /* sync bands: green / yellow / red, % of bar */
    bands: { C: [40, 40, 20], U: [32, 40, 28], R: [24, 36, 40], A: [14, 30, 56], E: [10, 26, 64] },
    greenMax: 65, redMin: 8,
    yellowCond: [0.85, 0.70, 0.55],
    /* indicator sweep: full bar traversals per second, before multipliers */
    sweepBase: 0.62, sweepInstab: [0, 0.10, 0.22],
    clawExtend: 0.55, clawRetract: [0.55, 0.75, 1.0], failRecover: 1.2,

    eras: [
      { id: 'ww',     shop: 1, claw: 1, disc: 0,  cost: 0 },
      { id: 'rome',   shop: 2, claw: 1, disc: 8,  cost: 180 },
      { id: 'viking', shop: 3, claw: 2, disc: 10, cost: 500 },
      { id: 'egypt',  shop: 4, claw: 3, disc: 12, cost: 850 },
      { id: 'japan',  shop: 5, claw: 4, disc: 14, cost: 1300 },
      { id: 'future', shop: 6, claw: 5, disc: 16, cost: 1900 },
    ],
    /* V2 sellers: customers who bring items. Hidden truth: real condition, replicas (fake) and goods of doubtful origin (hot). */
    sell: {
      chance: 0.5, lowInv: 4, lowInvChance: 0.62, highInv: 24, highInvChance: 0.38,
      rarity: { C: 0.56, U: 0.31, R: 0.11, A: 0.015, E: 0.005 }, rarityA: 3, rarityE: 4,
      cond: [0.38, 1], overstate: [0.05, 0.3],
      fake: 0.10, fakeRare: 0.12, fakeVal: 0.15, hot: 0.09, hotMystery: 0.25, hotAsk: [0.45, 0.6],
      repHonesty: 0.5, confiscate: 0.2,
      ask: { collector: [1.05, 1.3], historian: [0.95, 1.15], haggler: [1.0, 1.25], wealthy: [1.1, 1.35], techie: [1.0, 1.2], mystery: [0.85, 1.2], hasty: [0.8, 1.0], nostalgic: [0.9, 1.1] },
      floor: { collector: [0.62, 0.8], historian: [0.6, 0.78], haggler: [0.55, 0.72], wealthy: [0.72, 0.88], techie: [0.6, 0.78], mystery: [0.5, 0.8], hasty: [0.48, 0.66], nostalgic: [0.6, 0.8] },
      lowball: 0.6, lowerFactor: 0.45, reportRep: 1, knowingHotRep: -1, confiscateRep: -2, inspectMinPatience: 2,
    },
    clearance: { ratio: 0.30, perDay: 5 },
    restoreFactor: 0.65,

    neg: {
      tolMin: 0.78, tolMax: 1.45, repTol: 0.08, trustTolStep: 0.02, trustTolMax: 0.08,
      interestMatch: 0.08, interestRarity: 0.05, raiseFactor: 0.5,
      greedyRatio: 1.3, walletShop: 0.15, walletRep: 400, finalRatio: 0.97, fairBand: 1.0, overpriceBand: 1.2,
    },
    rep: { fair: 1, fairEvery: 8, angry: -1, order: 1, story: 1, storyFinal: 3, rivalWin: 2, max: 100 },
    market: { min: 0.70, max: 1.30, eventMin: -0.30, eventMax: 0.30, rivalMaxNeg: 0.10 },
    orders: { daysEasy: 3, daysMid: 5, daysHard: 7, bonus: [0.15, 0.40], newChance: 0.6 },
    milestones: {
      era: [8, 16, 24, 32, 40], eraCoin: [10, 15, 25, 40, 75], eraCr: [0, 1, 1, 1, 2],
      art: [3, 6, 12, 18], artCoin: [25, 50, 90, 160], artCr: [1, 1, 2, 2],
      egg: [5, 10, 20, 30], eggCoin: [20, 40, 80, 160], eggCr: [0, 1, 1, 2],
      events: [10, 25, 40, 60], eventCoin: [20, 40, 70, 140], eventCr: [0, 1, 1, 2],
    },
    repTitles: [0, 20, 40, 60, 80, 100],
    rival: { week: 7, winCoin: 50, winCrystal: 1 },
    newsMarketEventChance: 0.30,
    specialCooldownDays: 2,
    storyCoinMul: 0.2, storyItemMul: 0.85,
  };

  CS.Config.riftColor = { stable: '#4aa8ff', standard: '#b07cff', unstable: '#ff7a3a' };
})(typeof window !== 'undefined' ? window : globalThis);
