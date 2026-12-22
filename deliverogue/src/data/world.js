import { CHAPTERS } from "./chapters.js";

export const EPISODES = ["COF", "BRG", "SUS", "DON", "DES", "PIZ", "VEG", "FSH", "KUM", "TAC"];
export const EP_SLUG = { COF: "coffee", BRG: "burger", SUS: "sushi", DON: "doner", DES: "dessert", PIZ: "pizza", VEG: "veg", FSH: "fish", KUM: "kumpir", TAC: "taco" };
const ls = (e) => EPISODES.indexOf(e);
export const Ja = (e) => ls(e) * 12 + 1;
export const Zs = (e, a) => EPISODES.slice(0, Math.max(0, ls(a))).every((s) => !!(e.bossClears && e.bossClears[s]));
export const Qt = (e) => {
    for (const a of EPISODES) if (!(e.bossClears && e.bossClears[a])) return Ja(a) + 11;
    return CHAPTERS.length;
  };
export const Si = (e) => 40 + 15 * e.local + 30 * ls(e.ep);
export const Nr = [4, 5, 6, 8];
export const BOSSES = {
    COF_B_LatteArtDragon: {
      id: "COF_B_LatteArtDragon",
      episode: "COF",
      hp: 1400,
      half: 24,
      w: 84,
      h: 78,
      phases: [1, 0.7, 0.3],
      icon: "ep_COF",
      helper: { short: "SS", cap: 4, perSummon: 2 },
      attacks: {
        breath: { type: "cone", warn: 0.9, active: 0.5, recover: 0.8, range: 250, half: 0.42, dmg: 14, pkg: 8 },
        sweep: { type: "sweep", warn: 0.8, active: 1.6, recover: 0.9, range: 250, half: 0.32, dmg: 12, pkg: 6, arc: 1.2, tick: 0.4 },
        steam: { type: "circles", warn: 1, active: 0.35, recover: 0.7, r: 26, dmg: 12, pkg: 8, steam: !0 },
        rain: { type: "rain", warn: 1.2, active: 0.2, recover: 0.6, r: 16, dmg: 10, pkg: 0, col: "#7a4a28" },
        summon: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
      },
      pools: [
        ["breath", "steam", "rain"],
        ["breath+rain", "steam", "summon", "rain"],
        ["sweep", "steam3", "rain", "breath+steam"],
      ],
      counts: { steam: [3, 4, 5], rain: [6, 8, 10] },
      cadence: [1, 0.85, 0.7],
    },
    BRG_B_MegaboyburgerTitan: {
      id: "BRG_B_MegaboyburgerTitan",
      episode: "BRG",
      hp: 1500,
      time: 95,
      half: 26,
      w: 88,
      h: 82,
      phases: [1, 0.7, 0.3],
      icon: "ep_BRG",
      helper: { short: "CHR", cap: 4, perSummon: 2 },
      attacks: {
        slam: { type: "slam", warn: 1, active: 0.3, recover: 0.9, r: 92, dmg: 15, pkg: 10 },
        barrage: { type: "rain", warn: 1.1, active: 0.2, recover: 0.6, r: 18, dmg: 11, pkg: 4, col: "#b5532a" },
        grease: { type: "circles", warn: 0.9, active: 0.3, recover: 0.6, r: 24, dmg: 8, pkg: 6, pud: { r: 26, dur: 5, col: "#e0b060" } },
        charge: { type: "dash", warn: 0.9, active: 0.55, recover: 0.9, r: 40, dmg: 16, pkg: 10 },
        summon: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
      },
      pools: [
        ["slam", "barrage", "grease"],
        ["slam+barrage", "charge", "summon", "grease"],
        ["charge+slam", "barrage", "grease3", "summon"],
      ],
      counts: { barrage: [6, 8, 11], grease: [2, 3, 4] },
      cadence: [1, 0.85, 0.7],
    },
    SUS_B_AsabiOniRoll: {
      id: "SUS_B_AsabiOniRoll",
      episode: "SUS",
      hp: 1450,
      time: 100,
      half: 24,
      w: 82,
      h: 80,
      phases: [1, 0.7, 0.3],
      icon: "ep_SUS",
      helper: { short: "TMP", cap: 4, perSummon: 2, hpMul: 0.5 },
      attacks: {
        wave: { type: "wave", warn: 1, active: 0.3, recover: 0.6, h: 26, gap: 70, dmg: 12, pkg: 8 },
        roll: { type: "dash", warn: 0.8, active: 0.5, recover: 0.8, r: 38, dmg: 14, pkg: 8 },
        spin: { type: "ring", warn: 0.8, active: 1.6, recover: 0.8, r0: 60, r1: 120, dmg: 9, pkg: 5, tick: 0.4 },
        wasabi: { type: "circles", warn: 0.9, active: 0.3, recover: 0.6, r: 24, dmg: 9, pkg: 5, pud: { r: 24, dur: 4, col: "#8ccf4d", dot: 2 } },
        summon: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
      },
      pools: [
        ["wave", "roll", "wasabi"],
        ["wave2", "spin", "summon", "roll+wasabi"],
        ["wave3", "spin+roll", "wasabi3", "roll+wave2"],
      ],
      counts: { wave: [2, 2, 3], wasabi: [2, 3, 4] },
      cadence: [1, 0.85, 0.72],
    },
    DON_B_DonerTornadoTitan: {
      id: "DON_B_DonerTornadoTitan",
      episode: "DON",
      hp: 1550,
      time: 110,
      half: 26,
      w: 86,
      h: 88,
      phases: [1, 0.7, 0.3],
      icon: "ep_DON",
      helper: { short: "PIT", cap: 5, perSummon: 2 },
      attacks: {
        tornado: { type: "chase", warn: 0.8, active: 3, recover: 0.8, r: 30, speed: 70, dmg: 8, pkg: 5, tick: 0.5 },
        oil: { type: "circles", warn: 0.9, active: 0.3, recover: 0.6, r: 26, dmg: 8, pkg: 6, pud: { r: 28, dur: 6, col: "#e0b060" } },
        spice: {
          type: "rain",
          warn: 1.1,
          active: 0.2,
          recover: 0.6,
          r: 22,
          dmg: 7,
          pkg: 3,
          col: "#c0392b",
          pud: { r: 22, dur: 3, col: "rgba(214,80,40,.85)", dot: 3 },
        },
        spin: { type: "ring", warn: 0.8, active: 1.8, recover: 0.8, r0: 50, r1: 115, dmg: 10, pkg: 6, tick: 0.4 },
        summon: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
      },
      pools: [
        ["tornado", "oil", "spice"],
        ["tornado+oil", "spin", "summon", "spice"],
        ["tornado+spin", "spice+oil", "oil3", "summon"],
      ],
      counts: { oil: [2, 3, 4], spice: [5, 7, 9] },
      cadence: [1, 0.85, 0.7],
    },
    DES_B_GateauQueen: {
      id: "DES_B_GateauQueen",
      episode: "DES",
      hp: 1600,
      time: 114,
      half: 25,
      w: 84,
      h: 90,
      phases: [1, 0.7, 0.3],
      icon: "ep_DES",
      helper: { short: "CGR", cap: 5, perSummon: 2, hpMul: 0.6 },
      attacks: {
        bomb: { type: "rain", warn: 1.1, active: 0.2, recover: 0.6, r: 22, dmg: 11, pkg: 5, col: "#ff8fbf" },
        caramel: { type: "circles", warn: 0.9, active: 0.3, recover: 0.6, r: 26, dmg: 8, pkg: 4, pud: { r: 30, dur: 6, col: "rgba(200,138,58,.9)" } },
        guard: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
        twirl: { type: "ring", warn: 0.85, active: 1.4, recover: 0.8, r0: 55, r1: 112, dmg: 10, pkg: 6, tick: 0.4 },
      },
      pools: [
        ["bomb", "caramel", "bomb+caramel"],
        ["bomb2", "caramel", "guard", "twirl"],
        ["bomb3", "caramel+bomb2", "guard+twirl", "caramel3"],
      ],
      counts: { bomb: [7, 9, 12], caramel: [2, 3, 4] },
      cadence: [1, 0.85, 0.72],
    },
    PIZ_B_StardoughVolcano: {
      id: "PIZ_B_StardoughVolcano",
      episode: "PIZ",
      hp: 1650,
      time: 118,
      half: 27,
      w: 90,
      h: 86,
      phases: [1, 0.7, 0.3],
      icon: "ep_PIZ",
      helper: { short: "OLV", cap: 4, perSummon: 2, hpMul: 0.6 },
      attacks: {
        erupt: {
          type: "circles",
          warn: 0.95,
          active: 0.3,
          recover: 0.6,
          r: 28,
          dmg: 11,
          pkg: 6,
          col: "#f2c14e",
          pud: { r: 26, dur: 3.5, col: "rgba(255,140,50,.85)", dot: 3 },
        },
        flame: { type: "sweep", warn: 0.85, active: 1.5, recover: 0.9, range: 240, half: 0.3, dmg: 11, pkg: 7, arc: 1.1, tick: 0.4 },
        disc: { type: "disc", warn: 0.85, active: 2.6, recover: 0.7, r: 13, speed: 190, bounces: 3, spread: 0.55, dmg: 12, pkg: 6 },
        blast: { type: "slam", warn: 1, active: 0.3, recover: 0.9, r: 96, dmg: 14, pkg: 9 },
        summon: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
      },
      pools: [
        ["erupt", "flame", "disc"],
        ["erupt2", "disc+flame", "summon", "blast"],
        ["erupt3", "blast+erupt2", "disc+erupt", "flame+disc"],
      ],
      counts: { erupt: [3, 4, 5], disc: [2, 3, 4] },
      cadence: [1, 0.85, 0.7],
    },
    VEG_B_GreenhouseHydra: {
      id: "VEG_B_GreenhouseHydra",
      episode: "VEG",
      hp: 1700,
      time: 122,
      half: 27,
      w: 92,
      h: 90,
      phases: [1, 0.7, 0.3],
      icon: "ep_VEG",
      helper: { short: "SSP", cap: 4, perSummon: 2, hpMul: 0.5 },
      attacks: {
        vine: { type: "lines", warn: 1, active: 0.3, recover: 0.6, w: 30, dmg: 12, pkg: 6, col: "#5fbf4a" },
        seed: {
          type: "rain",
          warn: 1.1,
          active: 0.2,
          recover: 0.6,
          r: 20,
          dmg: 7,
          pkg: 3,
          col: "#9bd34a",
          pud: { r: 22, dur: 3.5, col: "rgba(150,200,60,.85)", dot: 2 },
        },
        root: {
          type: "circles",
          warn: 0.9,
          active: 0.3,
          recover: 0.7,
          r: 24,
          dmg: 9,
          pkg: 4,
          col: "#8a5a2a",
          pud: { r: 30, dur: 5, col: "rgba(110,80,40,.9)" },
        },
        heads: { type: "cone", warn: 0.9, active: 0.5, recover: 0.8, range: 230, half: 0.4, dmg: 12, pkg: 7 },
        summon: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
      },
      pools: [
        ["vine", "seed", "root"],
        ["vine2", "seed+root", "summon", "heads"],
        ["vine+heads", "seed+vine2", "root3", "heads+vine+seed"],
      ],
      counts: { vine: [2, 3, 4], seed: [5, 7, 9], root: [2, 3, 3] },
      cadence: [1, 0.85, 0.7],
    },
    FSH_B_LeviathanFishFryer: {
      id: "FSH_B_LeviathanFishFryer",
      episode: "FSH",
      hp: 1750,
      time: 126,
      half: 28,
      w: 92,
      h: 88,
      phases: [1, 0.7, 0.3],
      icon: "ep_FSH",
      helper: { short: "ELS", cap: 4, perSummon: 2, hpMul: 0.5 },
      attacks: {
        tidal: { type: "wave", warn: 1, active: 0.3, recover: 0.6, h: 26, gap: 72, dmg: 12, pkg: 8 },
        tentacle: { type: "lines", warn: 0.95, active: 0.3, recover: 0.6, w: 28, dmg: 13, pkg: 7, col: "#c0507a" },
        boil: {
          type: "circles",
          warn: 0.9,
          active: 0.3,
          recover: 0.7,
          r: 24,
          dmg: 9,
          pkg: 5,
          col: "#7fd0f0",
          pud: { r: 28, dur: 4, col: "rgba(150,220,250,.85)", dot: 2 },
        },
        summon: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
      },
      pools: [
        ["tidal", "tentacle", "boil"],
        ["tidal2", "tentacle+boil", "summon", "tentacle2"],
        ["tidal+tentacle", "tidal3", "boil+tidal", "tentacle+boil+tidal"],
      ],
      counts: { tidal: [2, 2, 3], tentacle: [2, 3, 4], boil: [2, 3, 4] },
      cadence: [1, 0.85, 0.7],
    },
    KUM_B_KumpirGeneralIronSpud: {
      id: "KUM_B_KumpirGeneralIronSpud",
      episode: "KUM",
      hp: 1800,
      time: 130,
      half: 28,
      w: 90,
      h: 90,
      phases: [1, 0.7, 0.3],
      icon: "ep_KUM",
      armor: [0.9, 0.9, 1.25],
      helper: { short: "CRN", cap: 5, perSummon: 2, hpMul: 0.5 },
      attacks: {
        artillery: {
          type: "rain",
          warn: 1.1,
          active: 0.2,
          recover: 0.6,
          r: 22,
          dmg: 9,
          pkg: 5,
          col: "#c9a05a",
          pud: { r: 24, dur: 3.5, col: "rgba(240,200,90,.85)" },
        },
        charge: { type: "dash", warn: 0.85, active: 0.5, recover: 0.85, r: 42, dmg: 16, pkg: 10 },
        reinforce: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
        stomp: { type: "slam", warn: 1, active: 0.3, recover: 0.9, r: 90, dmg: 13, pkg: 8 },
      },
      pools: [
        ["artillery", "charge", "reinforce"],
        ["artillery+stomp", "charge", "reinforce", "artillery2"],
        ["charge+artillery", "charge2", "stomp+charge", "artillery+reinforce"],
      ],
      counts: { artillery: [5, 7, 9] },
      cadence: [1, 0.85, 0.62],
    },
    TAC_B_TornadoOverlord: {
      id: "TAC_B_TornadoOverlord",
      episode: "TAC",
      hp: 1900,
      time: 135,
      half: 29,
      w: 94,
      h: 94,
      phases: [1, 0.7, 0.3],
      icon: "ep_TAC",
      helper: { short: "JAL", cap: 4, perSummon: 2, hpMul: 0.5 },
      attacks: {
        tornado: { type: "chase", warn: 0.8, active: 3, recover: 0.8, r: 32, speed: 75, dmg: 8, pkg: 5, tick: 0.5 },
        jalapeno: {
          type: "rain",
          warn: 1.05,
          active: 0.2,
          recover: 0.6,
          r: 20,
          dmg: 8,
          pkg: 4,
          col: "#4aa83a",
          pud: { r: 22, dur: 3.5, col: "rgba(220,80,40,.85)", dot: 2 },
        },
        inferno: { type: "wave", warn: 1, active: 0.3, recover: 0.6, h: 28, gap: 72, dmg: 13, pkg: 8 },
        flare: { type: "ring", warn: 0.85, active: 1.5, recover: 0.8, r0: 55, r1: 118, dmg: 10, pkg: 6, tick: 0.4 },
        summon: { type: "summon", warn: 0.8, active: 0.1, recover: 0.6 },
      },
      pools: [
        ["tornado", "jalapeno", "inferno"],
        ["inferno2", "tornado+jalapeno", "flare", "summon"],
        ["tornado+inferno", "jalapeno+flare", "inferno3", "tornado+jalapeno+inferno"],
      ],
      counts: { jalapeno: [5, 7, 9], inferno: [2, 2, 3] },
      cadence: [1, 0.85, 0.68],
    },
  };
export const CONFIG = {
    version: "cof-04.1",
    routeVariants: !0,
    variantFromChapter: 4,
    bossArenaTime: 90,
    starRewardCoins: { 12: 500, 24: 1250, 36: 2500 },
    masteryCoins: 40,
    meta: { modeXp: { timeAttack: 30, daily: 60, endless: 25, bossRush: 40 } },
    modes: {
      nightmare: { hp: 1.6, dmg: 1.4, speed: 1.15, hazard: 1.35, reward: 2 },
      endless: {
        bossEvery: 5,
        curve: [
          [1, 1, 1],
          [5, 1.3, 1.2],
          [10, 1.7, 1.45],
          [20, 2.5, 1.95],
          [30, 3.3, 2.45],
        ],
        heal: 0.15,
        coins: 150,
        deliveryCoins: 60,
        deliveryCoinsGrowth: 0.08,
        score: { delivery: 100, kill: 5, boss: 500, timeLeft: 2 },
      },
      timeAttack: { grades: [0.75, 0.9, 1.05, 1.3], coins: [250, 150, 100, 50] },
      daily: { coins: 300, maxMods: 2, cohort: "global" },
      bossRush: {
        tiers: { mini: { n: 3, ep: 3, coins: 1500 }, adv: { n: 5, ep: 5, coins: 3e3 }, grand: { n: 10, ep: 10, coins: 7500 } },
        heal: 0.25,
        stepCoins: 120,
        startTiles: 4,
      },
    },
    bossFirstClearCoins: { COF: 400, BRG: 500, SUS: 600, DON: 700, DES: 800, PIZ: 900, VEG: 1e3, FSH: 1100, KUM: 1200, TAC: 1500 },
    floorHaz: {
      sticky: { speed: 0.55 },
      hot: { dps: 3, warms: !0 },
      mud: { speed: 0.72, acc: 6 },
      ice: { slide: 0.6, chill: 8 },
      butter: { slide: 0.85, boost: 1.18 },
      salsa: { speed: 0.8, dps: 2 },
    },
    midDropXpShare: 0.15,
    hot: { failAt: 0.25, decayOverTimer: 1.35, steamWarm: 6 },
    frozen: { failAt: 0.2, decayOverTimer: 1.35, heatMelt: 14, steamMelt: 12 },
    fizzy: { impact: 22, knock: 12, turn: 7, calmAfter: 1.5, calmRate: 7, turnCd: 0.45 },
  };
export const da = {
    COF: {
      code: "COF",
      ep: 1,
      name: "Coffee District",
      icon: "ep_COF",
      boss: "COF_B_LatteArtDragon",
      bossCoins: 400,
      theme: { hue: null, floor: null, jet: "255,255,255", grate: "255,255,255", zone: "255,245,235", spill: "96,52,18" },
      hazards: { jet: "haz_COF_jet", grate: "haz_COF_grate", spill: "haz_COF_spill", cart: "haz_COF_cart" },
    },
    BRG: {
      code: "BRG",
      ep: 2,
      name: "MegaBoyBurger",
      icon: "ep_BRG",
      boss: "BRG_B_MegaboyburgerTitan",
      bossCoins: 500,
      theme: { hue: "#d8402a", hueAlpha: 0.55, floor: "checker", jet: "255,205,110", grate: "255,170,70", zone: "255,200,90", spill: "214,160,60" },
      hazards: { jet: "haz_BRG_jet", grate: "haz_BRG_grate", spill: "haz_BRG_spill", cart: "haz_BRG_cart" },
    },
    SUS: {
      code: "SUS",
      ep: 3,
      name: "Asabi Sushi",
      icon: "ep_SUS",
      boss: "SUS_B_AsabiOniRoll",
      bossCoins: 600,
      theme: { hue: "#2f8f7a", hueAlpha: 0.6, floor: "tatami", jet: "190,245,200", grate: "150,230,255", zone: "160,230,140", spill: "120,190,230" },
      hazards: { jet: "haz_SUS_jet", grate: "haz_SUS_grate", spill: "haz_SUS_spill", cart: "haz_SUS_cart" },
    },
    DON: {
      code: "DON",
      ep: 4,
      name: "Dönerse Senindir",
      icon: "ep_DON",
      boss: "DON_B_DonerTornadoTitan",
      bossCoins: 700,
      theme: { hue: "#c8661e", hueAlpha: 0.5, floor: "mosaic", jet: "255,150,70", grate: "255,110,50", zone: "255,170,80", spill: "200,140,40" },
      hazards: { jet: "haz_DON_jet", grate: "haz_DON_grate", spill: "haz_DON_spill", cart: "haz_DON_cart" },
    },
    DES: {
      code: "DES",
      ep: 5,
      name: "Çok Şeker Patisserie",
      icon: "ep_DES",
      boss: "DES_B_GateauQueen",
      bossCoins: 800,
      theme: {
        hue: "#e06aa8",
        hueAlpha: 0.5,
        floor: "candy",
        spillMode: "sticky",
        jet: "255,220,240",
        grate: "255,170,210",
        zone: "255,200,230",
        spill: "176,98,40",
      },
      hazards: { jet: "haz_DES_jet", grate: "haz_DES_grate", spill: "haz_DES_spill", cart: "haz_DES_cart" },
    },
    PIZ: {
      code: "PIZ",
      ep: 6,
      name: "Ekşimaya",
      icon: "ep_PIZ",
      boss: "PIZ_B_StardoughVolcano",
      bossCoins: 900,
      theme: {
        hue: "#b8461c",
        hueAlpha: 0.5,
        floor: "brick",
        spillMode: "hot",
        jet: "255,170,80",
        grate: "255,120,40",
        zone: "255,150,60",
        spill: "240,190,70",
      },
      hazards: { jet: "haz_PIZ_jet", grate: "haz_PIZ_grate", spill: "haz_PIZ_spill", cart: "haz_PIZ_cart" },
    },
    VEG: {
      code: "VEG",
      ep: 7,
      name: "Fazla Yeşil",
      icon: "ep_VEG",
      boss: "VEG_B_GreenhouseHydra",
      bossCoins: 1e3,
      theme: {
        hue: "#4f9a3a",
        hueAlpha: 0.55,
        floor: "planks",
        spillMode: "mud",
        jet: "200,240,255",
        grate: "170,230,150",
        zone: "190,240,140",
        spill: "110,80,40",
      },
      hazards: { jet: "haz_VEG_jet", grate: "haz_VEG_grate", spill: "haz_VEG_spill", cart: "haz_VEG_cart" },
    },
    FSH: {
      code: "FSH",
      ep: 8,
      name: "Dümen Restoran",
      icon: "ep_FSH",
      boss: "FSH_B_LeviathanFishFryer",
      bossCoins: 1100,
      theme: {
        hue: "#2a7fb8",
        hueAlpha: 0.55,
        floor: "deck",
        spillMode: "ice",
        jet: "200,240,255",
        grate: "160,220,255",
        zone: "190,235,255",
        spill: "200,235,250",
      },
      hazards: { jet: "haz_FSH_jet", grate: "haz_FSH_grate", spill: "haz_FSH_spill", cart: "haz_FSH_cart" },
    },
    KUM: {
      code: "KUM",
      ep: 9,
      name: "Kumpir Komutanlığı",
      icon: "ep_KUM",
      boss: "KUM_B_KumpirGeneralIronSpud",
      bossCoins: 1200,
      theme: {
        hue: "#7a8a3a",
        hueAlpha: 0.5,
        floor: "camo",
        spillMode: "butter",
        jet: "240,230,200",
        grate: "255,200,90",
        zone: "245,225,170",
        spill: "255,214,110",
      },
      hazards: { jet: "haz_KUM_jet", grate: "haz_KUM_grate", spill: "haz_KUM_spill", cart: "haz_KUM_cart" },
    },
    TAC: {
      code: "TAC",
      ep: 10,
      name: "Taco Tornado",
      icon: "ep_TAC",
      boss: "TAC_B_TornadoOverlord",
      bossCoins: 1500,
      theme: {
        hue: "#d8742a",
        hueAlpha: 0.5,
        floor: "talavera",
        spillMode: "salsa",
        jet: "255,190,120",
        grate: "255,120,60",
        zone: "255,160,90",
        spill: "200,50,30",
      },
      hazards: { jet: "haz_TAC_jet", grate: "haz_TAC_grate", spill: "haz_TAC_spill", cart: "haz_TAC_cart" },
    },
  };
export const themeOf = (e) => da[e] || da.COF;
const Js = (e, a) => e.mastery.find((s) => s.k === a);
const Or = (e) => e.layout.some(([a]) => a.startsWith("SPLIT"));
const Lr = (e) => (Js(e, "elite") || {}).n || 0;
const wr = (e) => !!Js(e, "noSteam") || e.type === "HAZARD_CORRIDOR";
const _s = (e) => {
    const a = da[e.ep],
      s = a && a.theme && a.theme.spillMode;
    return !!(s && CONFIG.floorHaz[s] && CONFIG.floorHaz[s].dps);
  };
const ns = {
    pkg: { text: (e) => `Paket en az %${e.p} sağlam`, check: (e, a) => a.pkgPct >= e.p / 100 },
    fast: { text: (e, a) => `${Math.round(a.timer * e.f)} sn içinde teslim et`, check: (e, a, s) => a.time <= Math.round(s.timer * e.f) },
    hp: { text: (e) => `Kurye canı en az %${e.p}`, check: (e, a) => a.hp >= (a.maxHp * e.p) / 100 },
    impacts: { text: (e) => (e.n ? `En fazla ${e.n} sert çarpma` : "Hiç sert çarpma yaşama"), check: (e, a) => a.impacts <= e.n },
    hazard: { text: (e) => `En fazla ${e.n} buhar / ızgara isabeti`, check: (e, a) => a.steamHits <= e.n },
    elite: { text: (e) => (e.n > 1 ? `${e.n} elit düşman yen` : "Elit düşmanı yen"), check: (e, a) => a.eliteKills >= e.n },
    shortcut: { text: () => "Riskli kısa yolu kullan", check: (e, a) => !!a.risky },
    bossTime: { text: (e, a, s) => `Boss'u ${e.t} sn içinde yen`, check: (e, a) => !!a.bossKill && a.bossTime <= e.t },
    perfect: { name: "Perfect Delivery", text: () => "Paketi %100 sağlam teslim et", check: (e, a) => a.pkgDmg <= 0 && a.pkgPct >= 0.999 },
    untouch: { name: "Untouchable", text: () => "Hiç hasar almadan teslim et", check: (e, a) => a.playerDmg <= 0 },
    speed: { name: "Speed Demon", text: (e, a) => `${Math.round(a.timer * e.f)} sn içinde teslim et`, check: (e, a, s) => a.time <= Math.round(s.timer * e.f) },
    pacifist: { name: "Pacifist", text: (e) => `En fazla ${e.n} düşman yenerek teslim et`, check: (e, a) => a.kills <= e.n },
    eliteHunt: { name: "Elite Hunter", text: (e) => `Bölümdeki ${e.n} elit düşmanın hepsini yen`, check: (e, a) => a.eliteKills >= e.n },
    hazMaster: { name: "Hazard Master", text: () => "Hiç buhar / ızgara isabeti alma", check: (e, a) => a.steamHits === 0 },
    combat: { name: "Combat Master", text: (e) => `${e.n} düşman yen`, check: (e, a) => a.kills >= e.n },
    shortcut2: { name: "Shortcut Specialist", text: () => "Riskli kısa yoldan teslim et", check: (e, a) => !!a.risky },
    hotFresh: { name: "Hot & Fresh", text: () => "Sıcak paketi %60+ sıcaklıkta teslim et", check: (e, a) => a.temp >= 0.6 },
    iceCold: { name: "Ice Cold", text: () => "Dondurulmuş paketi %45+ soğuk teslim et", check: (e, a) => a.cold >= 0.45 },
    smooth: { name: "Smooth Ride", text: () => "Hiç sert çarpma yaşama", check: (e, a) => a.impacts === 0 },
    bossSlay: { name: "Boss Slayer", text: (e) => `Boss'u ${e.t} sn içinde yen`, check: (e, a) => !!a.bossKill && a.bossTime <= e.t },
    bossUnt: { name: "Boss Untouchable", text: () => "Boss savaşında hiç hasar alma", check: (e, a) => !!a.bossKill && a.bossDmg <= 0 },
    fullHp: { name: "Full Health", text: () => "Teslimatta kurye canı tam", check: (e, a) => a.hp >= a.maxHp - 0.01 },
    multi: {
      name: "Multi Delivery Master",
      text: () => "Tüm teslimatları paket %80+ ile tamamla",
      check: (e, a) => a.drops >= a.dropsTotal && a.dropsTotal >= 2 && a.pkgPct >= 0.8,
    },
  };
function xr(e, a) {
  if (e.ep === "COF")
    return [
      { k: "pkg", p: 70 },
      { k: "fast", f: 0.75 },
    ];
  switch (e.type) {
    case "RUSH_DELIVERY":
      return [
        { k: "fast", f: 0.75 },
        { k: "hp", p: 50 },
      ];
    case "FRAGILE_RUN":
      return [
        { k: "pkg", p: 70 },
        { k: "impacts", n: 1 },
      ];
    case "HAZARD_CORRIDOR":
      return [
        { k: "hazard", n: 2 },
        { k: "pkg", p: 70 },
      ];
    case "FINAL_RUSH":
      return [
        { k: "pkg", p: 70 },
        { k: "bossTime", t: Math.round(a * 0.85) },
      ];
    default:
      return [
        { k: "pkg", p: 70 },
        { k: "fast", f: 0.75 },
      ];
  }
}
function gr(e, a) {
  const s = [],
    i = (d) => {
      s.length < 2 && !s.some((m) => m.k === d.k) && s.push(d);
    },
    o = Lr(e);
  if (e.boss) return (i({ k: "bossSlay", t: Math.round(a * 0.65) }), i({ k: "bossUnt" }), s);
  switch ((e.pkg === "HOT_ORDER" && i({ k: "hotFresh" }), e.pkg === "FROZEN_ORDER" && i({ k: "iceCold" }), e.type)) {
    case "MULTI_DROP_ROUTE":
      i({ k: "multi" });
      break;
    case "FRAGILE_RUN":
      (i({ k: "smooth" }), i({ k: "perfect" }));
      break;
    case "HAZARD_CORRIDOR":
      i({ k: "hazMaster" });
      break;
    case "RUSH_DELIVERY":
      (i({ k: "speed", f: 0.6 }), _s(e) || i({ k: "fullHp" }));
      break;
  }
  return (
    o && i({ k: "eliteHunt", n: o }),
    Or(e) && i({ k: "shortcut2" }),
    wr(e) && i({ k: "hazMaster" }),
    e.local <= 3 && i({ k: "pacifist", n: Math.max(2, Math.round(e.enemies * 0.25)) }),
    _s(e) || i({ k: "untouch" }),
    i({ k: "combat", n: Math.round(e.enemies * 0.6) }),
    s
  );
}
function Br(e) {
  for (const a of CHAPTERS) {
    const s = a.boss ? e(a.boss) : 0;
    ((a.starGoals = xr(a, s)), (a.masteryGoals = gr(a, s)));
  }
}
Br((e) => (BOSSES[e] && BOSSES[e].time) || CONFIG.bossArenaTime);
export const Xt = [12, 24, 36];
export const wa = (e, a) => `${e.id}:${a.k}`;
export const Ct = (e, a) => ns[a.k].text(a, e);
export const ei = (e, a, s) => !!ns[a.k].check(a, s, e);
export const yt = (e) => (e & 1) + ((e >> 1) & 1) + ((e >> 2) & 1);
export const os = (e, a) => 1 | (ei(e, e.starGoals[0], a) ? 2 : 0) | (ei(e, e.starGoals[1], a) ? 4 : 0);
export function pt(e, a) {
  const s = a.n - 1;
  return e.completed[s] ? (e.stars[s] < 3 ? 1 : a.masteryGoals.every((i) => e.mastery2[wa(a, i)]) ? 3 : 2) : 0;
}
export function Qs(e, a) {
  const s = +a.slice(a.lastIndexOf("_") + 1),
    i = e.mastery[s];
  if (!i) return null;
  for (const o of e.masteryGoals)
    if (
      (i.k === "fullHp" && o.k === "untouch") ||
      (i.k === "noImpact" && o.k === "smooth") ||
      (i.k === "noSteam" && o.k === "hazMaster") ||
      (i.k === "risky" && o.k === "shortcut2") ||
      (i.k === "elite" && o.k === "eliteHunt" && i.n >= o.n) ||
      (i.k === "kills" && o.k === "combat" && i.n >= o.n) ||
      (i.k === "fast" && o.k === "speed" && i.f <= o.f)
    )
      return o;
  return null;
}
export const Hr = Object.freeze(
    Object.defineProperty(
      {
        __proto__: null,
        GOAL_DEFS: ns,
        STAR_TIERS: Xt,
        chapterState: pt,
        goalId: wa,
        goalOk: ei,
        goalText: Ct,
        legacyMatch: Qs,
        popcount: yt,
        runStarMask: os,
      },
      Symbol.toStringTag,
      { value: "Module" },
    ),
  );
export const cs = [
    { id: "campaign", unlockEp: 0, implemented: !0 },
    { id: "endless", unlockEp: 3, implemented: !0 },
    { id: "timeAttack", unlockEp: 1, implemented: !0 },
    { id: "daily", unlockEp: 1, implemented: !0 },
    { id: "bossRush", unlockEp: 3, implemented: !0 },
    { id: "nightmare", unlockEp: 10, implemented: !0 },
  ];
export const bi = Object.freeze({
    ehp: 1,
    edmg: 1,
    espd: 1,
    haz: 1,
    eliteHp: 1,
    bossHp: 1,
    timer: 1,
    php: 1,
    pdmg: 1,
    pspd: 1,
    interval: 1,
    range: 1,
    crit: 0,
    pkgHp: 1,
    pkgDmg: 1,
    cart: 1,
    steamIdle: 1,
    slip: 1,
    extra: 0,
    reward: 1,
    killMul: 1,
    fastBonus: 0,
    cleanBonus: 0,
    freeSkill: null,
  });
const Ir = ["crit", "extra", "fastBonus", "cleanBonus"];
export const ds = [
    { id: "doubleTrouble", eff: { extra: 0.5, reward: 1.25 } },
    { id: "expressDay", eff: { timer: 0.85, reward: 1.2 } },
    { id: "glassCourier", eff: { php: 0.6, pdmg: 1.3 } },
    { id: "elementalChaos", eff: { freeSkill: "elem", haz: 1.15 } },
    { id: "luckyDelivery", eff: { crit: 0.1, reward: 1.1 } },
    { id: "slipperyRoads", eff: { slip: 1.6 } },
    { id: "rapidPayment", eff: { fastBonus: 0.3 } },
    { id: "perfectOrder", eff: { pkgHp: 0.6, reward: 1.3 } },
    { id: "heavyTraffic", eff: { cart: 1.6, ehp: 1.1 } },
    { id: "shieldedElites", eff: { eliteHp: 1.5, reward: 1.1 } },
    { id: "steamAlert", eff: { steamIdle: 0.6, haz: 1.2 } },
    { id: "tightCorners", eff: { range: 0.8 } },
    { id: "fragileCargo", eff: { pkgDmg: 1.5 } },
    { id: "highVoltage", eff: { interval: 0.85, edmg: 1.15 } },
    { id: "frostRoute", eff: { pspd: 0.9, espd: 0.85 } },
    { id: "longHaul", eff: { timer: 1.25, ehp: 1.15 } },
    { id: "swiftEnemies", eff: { espd: 1.25 } },
    { id: "slowSteady", eff: { pspd: 0.85, pdmg: 1.2 } },
    { id: "bonusBounty", eff: { killMul: 2 } },
    { id: "cleanRoute", eff: { cleanBonus: 0.5 } },
  ];
export const Vi = Object.fromEntries(ds.map((e) => [e.id, e]));
export const Xs = [
    ["expressDay", "longHaul"],
    ["swiftEnemies", "frostRoute"],
    ["fragileCargo", "perfectOrder"],
    ["slowSteady", "expressDay"],
    ["steamAlert", "elementalChaos"],
    ["glassCourier", "cleanRoute"],
  ];
export const er = (e, a) => e !== a && !Xs.some(([s, i]) => (s === e && i === a) || (s === a && i === e));
export function Mi(...e) {
  const a = Object.assign({}, bi);
  for (const s of e) if (s) for (const i in s) i in bi && (i === "freeSkill" ? (a[i] = s[i] || a[i]) : Ir.includes(i) ? (a[i] += s[i]) : (a[i] *= s[i]));
  return a;
}
export const ar = (e) => Mi(...e.map((a) => Vi[a] && Vi[a].eff));
export const tr = () => {
    const e = CONFIG.modes.nightmare;
    return Mi({ ehp: e.hp, edmg: e.dmg, espd: e.speed, haz: e.hazard, reward: e.reward });
  };
export function fs(e) {
  const a = CONFIG.modes.endless.curve;
  if (e <= a[0][0]) return { hp: a[0][1], dmg: a[0][2] };
  for (let i = 1; i < a.length; i++)
    if (e <= a[i][0]) {
      const [o, d, m] = a[i - 1],
        [R, v, f] = a[i],
        S = (e - o) / (R - o);
      return { hp: d + (v - d) * S, dmg: m + (f - m) * S };
    }
  const s = a[a.length - 1];
  return { hp: s[1], dmg: s[2] };
}
