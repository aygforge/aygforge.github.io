// data/goals.js — Phase 09 Campaign & Mastery: chapter-specific star goals (stars 2 + 3) and mastery goals (2 per
// chapter, unlocked after 3 stars) for all 120 Normal chapters. Master prompt §12.
//
// Stars: bit 0 = success, bit 1 = star goal A, bit 2 = star goal B. Bits persist (bitmask), so stars 2 and 3 can be earned
// in different successful runs and never drop. Coffee keeps its legacy goals (package ≥ 70 %, time ≤ fast) so the first
// 3-star condition of old saves is unchanged; later districts get chapter-type goals (NEW DESIGN numbers below).
// Mastery: 2 goals picked from the master-prompt templates by chapter content (package rule, route, elites, hazards, boss).
// A goal is only assigned when the chapter can satisfy it (no hot goal without a Hot package, no shortcut goal without
// a split route, no elite goal without guaranteed elites, boss goals only on finals, Pacifist never on a boss chapter).
import { CHAPTERS } from './chapters.js';
import { BOSSES } from './bosses.js';
import { CONFIG } from './config.js';
import { DISTRICTS } from './districts.js';

const has = (ch, k) => ch.mastery.find(m => m.k === k);
const split = ch => ch.layout.some(([s]) => s.startsWith('SPLIT'));
const elites = ch => (has(ch, 'elite') || {}).n || 0;
const hazards = ch => !!has(ch, 'noSteam') || ch.type === 'HAZARD_CORRIDOR';
// districts whose floor hazard burns (PIZ hot floor, TAC salsa): routes may force a crossing, so no zero-damage goals there
const burnFloor = ch => { const D = DISTRICTS[ch.ep], m = D && D.theme && D.theme.spillMode; return !!(m && CONFIG.floorHaz[m] && CONFIG.floorHaz[m].dps); };

/** Goal templates: id -> { text(g, ch), check(g, stats, ch) }. Stats come from the settled run (DistrictRuntimeCore). */
export const GOAL_DEFS = {
  pkg:       { text: g => `Paket en az %${g.p} sağlam`, check: (g, s) => s.pkgPct >= g.p / 100 },
  fast:      { text: (g, ch) => `${Math.round(ch.timer * g.f)} sn içinde teslim et`, check: (g, s, ch) => s.time <= Math.round(ch.timer * g.f) },
  hp:        { text: g => `Kurye canı en az %${g.p}`, check: (g, s) => s.hp >= s.maxHp * g.p / 100 },
  impacts:   { text: g => g.n ? `En fazla ${g.n} sert çarpma` : 'Hiç sert çarpma yaşama', check: (g, s) => s.impacts <= g.n },
  hazard:    { text: g => `En fazla ${g.n} buhar / ızgara isabeti`, check: (g, s) => s.steamHits <= g.n }, // hazard machines (timed, avoidable); floor terrain is not counted
  elite:     { text: g => g.n > 1 ? `${g.n} elit düşman yen` : 'Elit düşmanı yen', check: (g, s) => s.eliteKills >= g.n },
  shortcut:  { text: () => 'Riskli kısa yolu kullan', check: (g, s) => !!s.risky },
  bossTime:  { text: (g, ch, B) => `Boss'u ${g.t} sn içinde yen`, check: (g, s) => !!s.bossKill && s.bossTime <= g.t },
  // mastery templates (master prompt §12 names)
  perfect:   { name: 'Perfect Delivery', text: () => 'Paketi %100 sağlam teslim et', check: (g, s) => s.pkgDmg <= 0 && s.pkgPct >= 0.999 },
  untouch:   { name: 'Untouchable', text: () => 'Hiç hasar almadan teslim et', check: (g, s) => s.playerDmg <= 0 },
  speed:     { name: 'Speed Demon', text: (g, ch) => `${Math.round(ch.timer * g.f)} sn içinde teslim et`, check: (g, s, ch) => s.time <= Math.round(ch.timer * g.f) },
  pacifist:  { name: 'Pacifist', text: g => `En fazla ${g.n} düşman yenerek teslim et`, check: (g, s) => s.kills <= g.n },
  eliteHunt: { name: 'Elite Hunter', text: g => `Bölümdeki ${g.n} elit düşmanın hepsini yen`, check: (g, s) => s.eliteKills >= g.n },
  hazMaster: { name: 'Hazard Master', text: () => 'Hiç buhar / ızgara isabeti alma', check: (g, s) => s.steamHits === 0 },
  combat:    { name: 'Combat Master', text: g => `${g.n} düşman yen`, check: (g, s) => s.kills >= g.n },
  shortcut2: { name: 'Shortcut Specialist', text: () => 'Riskli kısa yoldan teslim et', check: (g, s) => !!s.risky },
  hotFresh:  { name: 'Hot & Fresh', text: () => 'Sıcak paketi %60+ sıcaklıkta teslim et', check: (g, s) => s.temp >= 0.6 },
  iceCold:   { name: 'Ice Cold', text: () => 'Dondurulmuş paketi %45+ soğuk teslim et', check: (g, s) => s.cold >= 0.45 },
  smooth:    { name: 'Smooth Ride', text: () => 'Hiç sert çarpma yaşama', check: (g, s) => s.impacts === 0 },
  bossSlay:  { name: 'Boss Slayer', text: g => `Boss'u ${g.t} sn içinde yen`, check: (g, s) => !!s.bossKill && s.bossTime <= g.t },
  bossUnt:   { name: 'Boss Untouchable', text: () => 'Boss savaşında hiç hasar alma', check: (g, s) => !!s.bossKill && s.bossDmg <= 0 },
  fullHp:    { name: 'Full Health', text: () => 'Teslimatta kurye canı tam', check: (g, s) => s.hp >= s.maxHp - 0.01 },
  multi:     { name: 'Multi Delivery Master', text: () => 'Tüm teslimatları paket %80+ ile tamamla', check: (g, s) => s.drops >= s.dropsTotal && s.dropsTotal >= 2 && s.pkgPct >= 0.8 },
};

/** Star goals A / B by chapter type (Coffee: legacy pkg 70 % + fast 75 %). */
function starGoals(ch, bossTimer) {
  if (ch.ep === 'COF') return [{ k: 'pkg', p: 70 }, { k: 'fast', f: 0.75 }];
  switch (ch.type) {
    case 'RUSH_DELIVERY': return [{ k: 'fast', f: 0.75 }, { k: 'hp', p: 50 }];
    case 'FRAGILE_RUN': return [{ k: 'pkg', p: 70 }, { k: 'impacts', n: 1 }];
    case 'HAZARD_CORRIDOR': return [{ k: 'hazard', n: 2 }, { k: 'pkg', p: 70 }];
    case 'FINAL_RUSH': return [{ k: 'pkg', p: 70 }, { k: 'bossTime', t: Math.round(bossTimer * 0.85) }];
    default: return [{ k: 'pkg', p: 70 }, { k: 'fast', f: 0.75 }];
  }
}

/** Two mastery goals per chapter from the templates, only those the chapter content supports. */
function masteryGoals(ch, bossTimer) {
  const out = [], add = g => { if (out.length < 2 && !out.some(x => x.k === g.k)) out.push(g); };
  const ne = elites(ch);
  if (ch.boss) { add({ k: 'bossSlay', t: Math.round(bossTimer * 0.65) }); add({ k: 'bossUnt' }); return out; }
  if (ch.pkg === 'HOT_ORDER') add({ k: 'hotFresh' });
  if (ch.pkg === 'FROZEN_ORDER') add({ k: 'iceCold' });
  switch (ch.type) {
    case 'MULTI_DROP_ROUTE': add({ k: 'multi' }); break;
    case 'FRAGILE_RUN': add({ k: 'smooth' }); add({ k: 'perfect' }); break;
    case 'HAZARD_CORRIDOR': add({ k: 'hazMaster' }); break;
    case 'RUSH_DELIVERY': add({ k: 'speed', f: 0.6 }); if (!burnFloor(ch)) add({ k: 'fullHp' }); break;
    default: break;
  }
  if (ne) add({ k: 'eliteHunt', n: ne });
  if (split(ch)) add({ k: 'shortcut2' });
  if (hazards(ch)) add({ k: 'hazMaster' });
  if (ch.local <= 3) add({ k: 'pacifist', n: Math.max(2, Math.round(ch.enemies * 0.25)) });
  if (!burnFloor(ch)) add({ k: 'untouch' });
  add({ k: 'combat', n: Math.round(ch.enemies * 0.6) });
  return out;
}

/** Attach goals to every chapter (deterministic, at module load; boss goals sized from the boss timer). */
function attachGoals(bossTime) {
  for (const ch of CHAPTERS) {
    const bt = ch.boss ? bossTime(ch.boss) : 0;
    ch.starGoals = starGoals(ch, bt);
    ch.masteryGoals = masteryGoals(ch, bt);
  }
}
attachGoals(id => (BOSSES[id] && BOSSES[id].time) || CONFIG.bossArenaTime);
export const STAR_TIERS = [12, 24, 36]; // per-episode star reward thresholds (master prompt §12)
export const goalId = (ch, g) => `${ch.id}:${g.k}`;
export const goalText = (ch, g) => GOAL_DEFS[g.k].text(g, ch);
export const goalOk = (ch, g, stats) => !!GOAL_DEFS[g.k].check(g, stats, ch);
export const popcount = m => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
/** Star bits a successful run earns: success + each satisfied star goal. */
export const runStarMask = (ch, stats) => 1 | (goalOk(ch, ch.starGoals[0], stats) ? 2 : 0) | (goalOk(ch, ch.starGoals[1], stats) ? 4 : 0);
/** Chapter state for UI: 0 locked/new, 1 Completed, 2 Perfected (3 stars), 3 Mastered (3 stars + 2 mastery). */
export function chapterState(s, ch) {
  const i = ch.n - 1; if (!s.completed[i]) return 0; if (s.stars[i] < 3) return 1;
  return ch.masteryGoals.every(g => s.mastery2[goalId(ch, g)]) ? 3 : 2;
}

/** Legacy mastery (3 slots, keys `<id>_<k>`) -> new goals: only exact semantic matches carry over, the rest stays history. */
export function legacyMatch(ch, legacyKey) {
  const k = +legacyKey.slice(legacyKey.lastIndexOf('_') + 1), m = ch.mastery[k]; if (!m) return null;
  for (const g of ch.masteryGoals) {
    if (m.k === 'fullHp' && g.k === 'untouch') return g;
    if (m.k === 'noImpact' && g.k === 'smooth') return g;
    if (m.k === 'noSteam' && g.k === 'hazMaster') return g;
    if (m.k === 'risky' && g.k === 'shortcut2') return g;
    if (m.k === 'elite' && g.k === 'eliteHunt' && m.n >= g.n) return g;
    if (m.k === 'kills' && g.k === 'combat' && m.n >= g.n) return g;
    if (m.k === 'fast' && g.k === 'speed' && m.f <= g.f) return g;
  }
  return null;
}
