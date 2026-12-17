/* EconomyConfig — every tunable number lives here. */
(function (G) {
  'use strict';
  const CS = G.CS;
  CS.Config = {
    start: { coin: 50, crystal: 3, items: [['ww_c01', 1], ['ww_c02', 1], ['ww_c03', 1]] },
    dailyFreeCrystalFromDay: 2,

    shopLevels: [
      { lv: 1, cost: 0,   cust: [4, 5],  tol: 0,  restore: { cap: 0,    n: 0 }, orders: 1, special: 0.10 },
      { lv: 2, cost: 100, cust: [5, 6],  tol: 5,  restore: { cap: 0.80, n: 1 }, orders: 1, special: 0.12 },
      { lv: 3, cost: 200, cust: [6, 7],  tol: 10, restore: { cap: 0.90, n: 2 }, orders: 2, special: 0.15 },
      { lv: 4, cost: 300, cust: [7, 8],  tol: 15, restore: { cap: 0.95, n: 3 }, orders: 2, special: 0.18 },
      { lv: 5, cost: 400, cust: [8, 9],  tol: 20, restore: { cap: 0.95, n: 3 }, orders: 3, special: 0.22 },
      { lv: 6, cost: 500, cust: [9, 10], tol: 25, restore: { cap: 1.00, n: 4 }, orders: 3, special: 0.25 },
    ],
    clawLevels: [
      { lv: 1, cost: 0,   time: 0,  green: 0,  motor: 0 },
      { lv: 2, cost: 120, time: 3,  green: 2,  motor: 0.05 },
      { lv: 3, cost: 240, time: 6,  green: 4,  motor: 0.10 },
      { lv: 4, cost: 360, time: 9,  green: 6,  motor: 0.15 },
      { lv: 5, cost: 480, time: 12, green: 8,  motor: 0.20 },
      { lv: 6, cost: 600, time: 15, green: 10, motor: 0.25 },
    ],
    rifts: {
      stable:    { time: 50, costMul: 1, gauge: 0.80, count: [9, 10],  art: 0.08, egg: 0.01, mods: [0, 1], paradox: 0.05 },
      standard:  { time: 45, costMul: 1, gauge: 1.00, count: [10, 12], art: 0.20, egg: 0.02, mods: [0, 1], paradox: 0.12 },
      unstable:  { time: 40, costMul: 2, gauge: 1.25, count: [11, 12], art: 0.45, egg: 0.04, mods: [1, 2], paradox: 0.25 },
      emergency: { time: 30, costMul: 0, gauge: 0.80, count: [6, 6],   art: 0,    egg: 0,    mods: [0, 0], paradox: 0 },
    },
    modChance: { stable: 0.45, standard: 0.55 },
    unstableUnlock: { claw: 3, normalRifts: 10 },
    /* sync bands: green / yellow / red, % of bar */
    bands: { C: [40, 40, 20], U: [32, 40, 28], R: [24, 36, 40], A: [14, 30, 56], E: [10, 26, 64] },
    greenMax: 65, redMin: 8,
    yellowCond: [0.85, 0.70, 0.55],
    /* indicator sweep: full bar traversals per second, before multipliers */
    sweepBase: 0.62, sweepInstab: [0, 0.10, 0.22],
    clawExtend: 0.55, clawRetract: [0.55, 0.75, 1.0], failRecover: 2.2,

    eras: [
      { id: 'ww',     shop: 1, claw: 1, disc: 0,  cost: 0,    cr: [1, 2] },
      { id: 'rome',   shop: 2, claw: 2, disc: 8,  cost: 100,  cr: [1, 2] },
      { id: 'viking', shop: 3, claw: 3, disc: 10, cost: 250,  cr: [2, 4] },
      { id: 'egypt',  shop: 4, claw: 4, disc: 12, cost: 500,  cr: [2, 4] },
      { id: 'japan',  shop: 5, claw: 5, disc: 14, cost: 900,  cr: [3, 6] },
      { id: 'future', shop: 6, claw: 6, disc: 16, cost: 1500, cr: [3, 6] },
    ],
    crystalExchange: { base: 25, step: 5 },
    clearance: { ratio: 0.30, perDay: 5 },
    restoreFactor: 0.65,

    neg: {
      tolMin: 0.78, tolMax: 1.45, repTol: 0.08, trustTolStep: 0.02, trustTolMax: 0.08,
      interestMatch: 0.08, interestRarity: 0.05, raiseFactor: 0.5,
      greedyRatio: 1.3, walletShop: 0.25, walletRep: 250, finalRatio: 0.97, fairBand: 1.0, overpriceBand: 1.2,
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
    storyCoinMul: 0.3,
  };

  CS.Config.riftColor = { stable: '#4aa8ff', standard: '#b07cff', unstable: '#ff7a3a', emergency: '#7fd3a8' };
})(typeof window !== 'undefined' ? window : globalThis);
