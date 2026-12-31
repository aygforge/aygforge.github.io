// [fx key, value, max stack, params]. fx keys are read through agg(run, key) in the simulation.
const FAM = ['economy', 'energy', 'physics', 'element', 'merge', 'roleWar', 'elemWar', 'defense', 'arcana', 'hybrid'];
const R = [
  // 001-010 economy
  ['orbPrice',5,2],['goldWave',8,2],['eliteGold',15,1],['bossGold',20,1],['sellPct',10,1],['cleanGold',10,1],['thriftGold',8,1],['freeRefresh',1,1],['interest',5,1],['firstOrbOff',10,1],
  // 011-020 energy
  ['launchE',2,2],['fastPegE',2,1],['slowPegE',2,1],['highE',3,1],['threeCrystalE',3,1],['firstPortalE',4,1],['lowPortalE',4,1],['firstOrbE',5,1],['heavyE',4,1],['returnE',2,1],
  // 021-030 physics
  ['jitterCut',50,1],['snapPlus',2,1],['firstRest',22,1],['heavyDrag',50,1],['ghostPlus',1,1],['magnetPct',20,1],['firstModPush',10,1],['earlyRescue',1,1],['splitE',2,1],['returnFlat',1,1],
  // 031-040 element production
  ['crys_fire',2,1],['crys_ice',2,1],['crys_volt',2,1],['crys_nature',2,1],['crys_earth',2,1],['crys_water',2,1],['crys_light',2,1],['crys_shadow',2,1],['twinRes',3,1],['affStart',2,1],
  // 041-050 merge / reserve
  ['reserveCap',1,2],['mergeGold',8,1],['merge3A',3,1],['merge4G',10,1],['merge5Core',10,1],['beaconE',2,1],['firstSell',4,1],['roles3Field',1,1],['els6Reserve',1,1],['star2Hp',5,1],
  // 051-060 role war
  ['guardHp',15,1],['guardShield',10,1],['warriorAtk',10,1],['warriorFirst',20,1],['archerRange',20,1],['archerCrit',8,1],['mageCdr',8,1],['mageRadius',10,1],['assassinHaste',15,1],['supportHeal',12,1],
  // 061-070 element war
  ['burnDmg',10,1],['chillSlow',5,1],['chain',1,1],['poisonDmg',10,1],['earthArmor',5,1],['waterFirst',10,1],['lightShield',12,1],['shadowLeech',5,1],['reactCd',10,1],['firstReact',15,1],
  // 071-080 defense
  ['coreMax',12,2],['chapterRepair',8,1],['frontShield',8,1],['firstLeak',40,1],['lowCoreShield',8,1],['bossDr',8,1],['eliteFirst',10,1],['supportCleanse',1,1],['frontDeath',5,1],['lastStand',10,1],
  // 081-090 arcana / module
  ['eliteArkana',2,1],['bossArkana',4,1],['firstModOff',3,1],['firstUpOff',2,1],['firstSlotOff',4,1],['modSellPct',10,1],['threeFam',3,1],['emptySlotE',2,1],['t3First',2,1],['swapE',1,1],
  // 091-100 hybrid
  ['star3Core',4,1],['roles4Atk',4,1],['els4Hp',4,1],['noDupMove',5,1],['formShield',6,1],['firstEliteG',5,1],['bossTouch',4,1],['e50Gold',6,1],['weakShield',8,1],['threeReact',6,1]
];
export const PASSIVE_FAMILIES = FAM;
export const PASSIVE_C = { economy: '#E6B450', energy: '#39D5D1', physics: '#A9B7C6', element: '#E07FB0', merge: '#9FE07F', roleWar: '#D98B5F', elemWar: '#FF7A3C', defense: '#7FA8C9', arcana: '#9B72E8', hybrid: '#FFE9A6' };
export const PASSIVES = R.map(([fx, v, max], i) => {
  const id = 'P' + String(i + 1).padStart(3, '0');
  return Object.freeze({ id, fam: FAM[Math.floor(i / 10)], fx, v, max, assetId: 'passive/' + id, nameKey: 'p.' + id + '.n', descKey: 'p.' + id + '.d' });
});
export const PASSIVE_BY_ID = Object.fromEntries(PASSIVES.map(p => [p.id, p]));
export const PASSIVE_FX = PASSIVES.map(p => p.fx);
