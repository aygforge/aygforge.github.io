// V1.8-C hedefli denge örneği (büyük kariyer simülasyonu değil). Kullanım: node tests/sim/v18c-builds.mjs [out.json]
// A) Duvar karşılaştırması: aynı kayıt / tohumlar, formasyon katmanı KAPALI (V1.8-B yerleşimi + boss HP) ve AÇIK.
// B) 6 build × 3 senaryo (sürü / korunan arka hat / tek boss). Yetenekler savaş başında VERİLİR (test) ya da yıldızla
//    KAZANILIR (pickPolicy = build listesi); iki grup ayrı raporlanır. Seviyeye uygun kayıt (saveFor), oyuncu 'average'.
import { writeFileSync } from 'node:fs';
import { simulateRun } from './simlib.mjs';
import { defaultSave } from '../../src/systems/SaveService.js';
import { stageByLevel } from '../../src/data/stages.js';

const SEEDS = [1, 2, 3];
export function saveFor(level) {
  const e = Math.ceil(level / 10);
  const s = defaultSave(Date.UTC(2027, 0, 4));
  s.tutorialDone = true;
  const m = Math.round(10 * e); // ortalama oyuncu: önceki episode sonu (V1.7 örneğiyle aynı)
  Object.assign(s.mainUpgrades, { damage: m, health: m, armor: m });
  for (const k of Object.keys(s.upgrades)) s.upgrades[k] = Math.min(6, 1 + Math.floor(e / 2));
  for (const slot of Object.keys(s.equipLevels)) {
    s.equipLevels[slot] = Math.min(20, Math.round(1.5 * e));
    s.equipment[slot] = e <= 3 ? 'common' : e <= 6 ? 'uncommon' : e <= 9 ? 'rare' : 'epic';
  }
  return s;
}
function withStage(level, patch, fn) {
  const st = stageByLevel(level);
  const keep = { formations: st.formations, finalFormation: st.finalFormation, finalEscorts: st.finalEscorts, bossHp: st.balance.bossHp };
  patch(st);
  try {
    return fn(st);
  } finally {
    Object.assign(st, { formations: keep.formations, finalFormation: keep.finalFormation, finalEscorts: keep.finalEscorts });
    st.balance.bossHp = keep.bossHp;
  }
}
const off = (st) => {
  st.formations = null;
  st.finalFormation = null;
  st.finalEscorts = null;
  if (st.preReinforceBossHp != null) st.balance.bossHp = st.preReinforceBossHp;
};
function measure(st, opts) {
  const a = { win: 0, turns: 0, bossTurns: 0, hpLost: 0, yellow: 0, red: 0, bought: 0, specials: 0, extraAmmo: 0, capped: 0, n: 0 };
  for (const sd of SEEDS) {
    const r = simulateRun({ chapterId: st.id, seed: sd * 31 + st.level, save: saveFor(st.level), policy: 'average', pickPolicy: 'focus', ...opts });
    const run = r.run;
    a.n++;
    if (r.result?.victory) a.win++;
    a.turns += run.turn;
    a.bossTurns += run.stats.bossStartTurn != null ? run.turn - run.stats.bossStartTurn : 0;
    a.hpLost += run.stats.hpLost || 0;
    a.yellow += run.stats.yellowEarned;
    a.red += run.stats.redEarned;
    a.bought += run.purchases.length;
    a.specials += run.purchases.filter((p) => p.tier === 'special').length;
    a.extraAmmo += (run.stats.recycled || 0) + (run.stats.copies || 0);
    a.capped += run.stats.cappedEvents || 0;
  }
  const f = (v) => +(v / a.n).toFixed(1);
  return { win: `${a.win}/${a.n}`, turns: f(a.turns), bossTurns: f(a.bossTurns), hpLost: f(a.hpLost), yellow: f(a.yellow), red: f(a.red), bought: f(a.bought), specials: f(a.specials), extraAmmo: f(a.extraAmmo), capped: a.capped };
}

const out = { walls: {}, builds: {} };
const part = process.argv[3] || 'all';
if (part === 'all' || part === 'walls') {
  // normal / yumuşak duvar (bölüm içi 5) / sert duvar (bölüm sonu) — erken, orta, geç
  for (const l of [12, 15, 20, 52, 55, 60, 92, 95, 100]) {
    const st = stageByLevel(l);
    const kind = st.powerWall === 'hardwall' ? 'hard' : st.difficulty.wall ? 'soft' : 'normal';
    out.walls[`L${l}`] = { kind, before: withStage(l, off, (s) => measure(s, {})), after: measure(st, {}) };
    console.log(`L${l} ${kind}`, JSON.stringify(out.walls[`L${l}`]));
  }
}
const BUILDS = {
  ricochet: { give: { bounce: 3, attack_damage: 2, split_shot: 2 }, earn: ['bounce', 'attack_damage', 'split_shot'] },
  critical: { give: { crit_chance: 3, crit_damage: 2, multishot: 2 }, earn: ['crit_chance', 'crit_damage', 'multishot'] },
  frost: { give: { bounce: 'special', frostbite: 2, knockback: 2 }, earn: ['bounce', 'frostbite', 'knockback'] },
  ammo: { give: { recycling: 3, claw_size: 2, multishot: 2 }, earn: ['recycling', 'claw_size', 'multishot'] },
  survival: { give: { health_boost: 3, lifesteal: 2, spiked_armor: 2 }, earn: ['health_boost', 'lifesteal', 'spiked_armor'] },
  star: { give: { star_power: 3, claw_size: 2, attack_damage: 2 }, earn: ['star_power', 'claw_size', 'attack_damage'] },
};
// senaryolar: L52 normal dalgaları zorla aile; tek boss = L55 (mini boss, Boss Düellosu)
const SCEN = { swarm: [52, 'swarm'], backline: [52, 'shielded_backline'], boss: [55, null] };
if (part === 'all' || part === 'builds') {
  for (const [b, cfg] of Object.entries(BUILDS)) {
    out.builds[b] = {};
    for (const [sc, [lv, fam]] of Object.entries(SCEN)) {
      const force = (st) => {
        if (fam) st.formations = st.formations.map(() => fam);
      };
      const given = withStage(lv, force, (st) => measure(st, { give: cfg.give, pickPolicy: [...cfg.earn, 'focus'] }));
      const earned = withStage(lv, force, (st) => measure(st, { pickPolicy: [...cfg.earn, 'focus'] }));
      out.builds[b][sc] = { given, earned };
      console.log(b, sc, 'given', JSON.stringify(given), '| earned', JSON.stringify(earned));
    }
  }
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 2));

// C) Sert duvar ilerlemesi (AC17 / §9): duvarda kaybeden ortalama oyuncu önceki levelleri tekrar oynayıp kazandığı
//    coin ile kalıcı gelişim alır; aynı tohumlarla duvar tekrar denenir. Coin = önceki 3 levelin galibiyet ödülü.
if (part === 'all' || part === 'progress') {
  const { mainCost, buyMain } = await import('../../src/systems/MainUpgrades.js');
  const { computeStageReward } = await import('../../src/systems/Progression.js');
  out.progress = {};
  for (const wall of [20, 40, 60]) {
    const st = stageByLevel(wall);
    const base = saveFor(wall);
    const res = (save) => {
      let w = 0;
      for (const sd of SEEDS) if (simulateRun({ chapterId: st.id, seed: sd * 31 + wall, save, policy: 'average', pickPolicy: 'focus' }).result?.victory) w++;
      return `${w}/${SEEDS.length}`;
    };
    const row = { before: res(base) };
    // N tekrar: wall-3..wall-1 levellerini 3 yıldızla tekrar (ilk geçiş bonusu yok)
    for (const replays of [6, 15]) {
      const s = structuredClone(base);
      let coins = 0;
      for (let k = 0; k < replays; k++) coins += computeStageReward(stageByLevel(wall - 1 - (k % 3)), { victory: true, stars: 3, firstClear: false }).total;
      s.tips = (s.tips || 0) + coins;
      let bought = 0;
      for (let guard = 0; guard < 2000; guard++) {
        const id = ['damage', 'health', 'armor'][guard % 3];
        if (s.tips < mainCost(s, id)) break;
        if (buyMain(s, id)?.ok === false) break;
        bought++;
      }
      row[`replay${replays}`] = { coins, levelsBought: bought, win: res(s) };
    }
    out.progress[`L${wall}`] = row;
    console.log(`L${wall} progress`, JSON.stringify(row));
  }
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 2));
