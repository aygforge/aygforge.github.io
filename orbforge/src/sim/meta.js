// Profile: unlocks, achievements, discoveries, records. Horizontal progression only - nothing here feeds unit stats.
import { CFG, SCHEMA } from '../core/config.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { MODS } from '../data/mods.js';
import { ORBS } from '../data/orbs.js';
import { FORGES } from '../data/forges.js';
import { BIOMES } from '../data/biomes.js';
import { UNITS } from '../data/units.js';
import { SCENARIOS, DIFFICULTIES } from '../data/modes.js';
import { NORMALS } from '../data/enemies.js';
import { goalState } from './run.js';

export function newProfile() {
  return { v: SCHEMA, xp: 0, created: 0, tutorialDone: false, stats: { bestWave: 0, runsDone: 0, runsPlayed: 0, merges: 0, maxOrbsCast: 0, maxCrys: 0, orbsTotal: 0, returns: 0, elites: 0, chain: 0, synEl: {}, synKinds: [], forgeWins: [], wins: {}, bosses: {}, tier3: [], kills: 0, casts: 0, spentG: 0, time: 0, dailyDays: 0, runStar4: 0, runStar5: 0 },
    units: {}, enemies: {}, mods: {}, passives: {}, orbs: {}, ach: {}, unlocks: {}, scenarios: {}, daily: {}, records: {}, claimed: {}, newUnlocks: [], settings: defaultSettings() };
}
export function defaultSettings() { return { lang: null, sfx: 0.8, music: 0.5, mute: false, motion: 'system', shake: true, flash: true, dmgNums: true, contrast: false, autoMerge: 'off', quality: 'auto', speed: 1, keys: { cast: 'Space', battle: 'Enter', pause: 'Escape', left: 'ArrowLeft', right: 'ArrowRight', s1: 'Digit1', s2: 'Digit2', s3: 'Digit3', shop: 'KeyS', merge: 'KeyM' }, tips: {} }; }
export const levelOf = xp => { let l = 1, need = CFG.xp.levelBase, left = xp; while (left >= need && l < 999) { left -= need; l++; need = CFG.xp.levelBase + CFG.xp.levelStep * (l - 1); } return { level: l, into: left, need }; };
export const titleOf = level => level >= 40 ? 8 : level >= 30 ? 7 : level >= 22 ? 6 : level >= 16 ? 5 : level >= 11 ? 4 : level >= 7 ? 3 : level >= 4 ? 2 : 1;
const K = o => Object.keys(o).length, starKinds = (p, s) => Object.values(p.units).filter(v => v >= s).length;
export function statValue(p, stat) {
  const s = p.stats; switch (stat) {
    case 'unitsFound': return K(p.units); case 'bossKinds': return K(s.bosses); case 'tier3Kinds': return s.tier3.length; case 'star2Made': return starKinds(p, 2) ? 1 : 0; case 'star3Made': return starKinds(p, 3) ? 1 : 0; case 'star4Made': return starKinds(p, 4) ? 1 : 0; case 'star5Made': return starKinds(p, 5) ? 1 : 0;
    case 'star4Kinds': return starKinds(p, 4); case 'star5Kinds': return starKinds(p, 5); case 'forgeWins': return s.forgeWins.length; case 'forgesOpen': return FORGES.filter(f => !f.unlock || p.unlocks[f.id]).length; case 'mastery': return K(p.scenarios);
    default: if (stat.startsWith('win_')) return s.wins[stat.slice(4)] || 0; return s[stat] || 0;
  }
}
// ---------- unlock predicates (data keys used by orbs, mods, forges, biomes, modes) ----------
export const UNLOCKS = {
  chain6: p => p.stats.maxCrys >= 6, elite2: p => p.stats.elites >= 2, boss1: p => K(p.stats.bosses) >= 1, boss3: p => K(p.stats.bosses) >= 3, boss5: p => K(p.stats.bosses) >= 5, star3: p => starKinds(p, 3) >= 1, star4: p => starKinds(p, 4) >= 1,
  units10: p => K(p.units) >= 10, units20: p => K(p.units) >= 20, voltSyn: p => !!p.stats.synEl.volt, merge10: p => p.stats.merges >= 10, wave3: p => p.stats.bestWave >= 3, wave6: p => p.stats.bestWave >= 6, wave10: p => p.stats.bestWave >= 10, wave15: p => p.stats.bestWave >= 15, wave20: p => p.stats.bestWave >= 20,
  bossAsh: p => p.stats.bosses.B03 || p.stats.bosses.B04, orbs6: p => p.stats.maxOrbsCast >= 6 || p.stats.runsPlayed >= 15, returns20: p => p.stats.returns >= 20 || p.stats.bosses.B09 || p.stats.bosses.B10, merge20: p => p.stats.merges >= 20 && (p.stats.bosses.B01 || p.stats.bosses.B02),
  bossFrost: p => p.stats.bosses.B05 || p.stats.bosses.B06, syn5run10: p => p.stats.synKinds.length >= 5 && p.stats.runsPlayed >= 10, forge3win: p => p.stats.forgeWins.length >= 3, win1: p => p.stats.runsDone >= 1,
  biomeAsh: p => K(p.stats.bosses) >= 1 || p.stats.runsPlayed >= 3, biomeStorm: p => K(p.stats.bosses) >= 2 || p.stats.runsPlayed >= 5, biomeVoid: p => p.stats.bestWave >= 21 || p.stats.runsPlayed >= 8
};
export const isOpen = (p, item) => !item.unlock || !!p.unlocks[item.id || item];
export function scenarioOpen(p, i) { return i < 5 || K(p.scenarios) >= Math.floor(i / 5) * 3 || p.stats.bestWave >= Math.floor(i / 5) * 6 + 4; }
export function difficultyOpen(p, d) { const i = DIFFICULTIES.indexOf(d); return i <= 1 || (p.stats.wins[DIFFICULTIES[i - 1]] || 0) > 0; }
export function poolOf(p) { return { orbs: ORBS.filter(o => isOpen(p, o)).map(o => o.id), mods: MODS.filter(m => isOpen(p, m)).map(m => m.id), biomes: BIOMES.filter(b => isOpen(p, b)).map(b => b.id) }; }
export function sweep(p, now = 0) { // idempotent: every flag flips once
  const got = { unlocks: [], ach: [] };
  for (const list of [ORBS, MODS, FORGES, BIOMES]) for (const it of list) if (it.unlock && !p.unlocks[it.id] && UNLOCKS[it.unlock](p)) { p.unlocks[it.id] = now || 1; got.unlocks.push(it.id); }
  if (!p.unlocks.endless && UNLOCKS.win1(p)) { p.unlocks.endless = now || 1; got.unlocks.push('endless'); }
  for (const a of ACHIEVEMENTS) if (!p.ach[a.id] && statValue(p, a.stat) >= a.n) { p.ach[a.id] = now || 1; got.ach.push(a.id); }
  if (got.unlocks.length) p.newUnlocks = [...p.newUnlocks, ...got.unlocks].slice(-60);
  return got;
}
// Consume simulation events. Sandbox never writes. eventId makes run results idempotent across reloads.
export function applyEvents(p, run, events, now = 0) {
  if (run.sandbox) return { unlocks: [], ach: [] }; const s = p.stats; let done = { unlocks: [], ach: [] }, xp = 0;
  const once = k => { const id = run.id + ':' + k; if (p.claimed[id]) return false; p.claimed[id] = 1; return true; };
  for (const e of events) switch (e.type) {
    case 'unit': p.units[e.key] = Math.max(p.units[e.key] || 0, e.star); break;
    case 'merge': s.merges++; p.units[e.key] = Math.max(p.units[e.key] || 0, e.star); if (e.star >= 4) s.runStar4 = Math.max(s.runStar4, run.stats.made[4] || 0); if (e.star >= 5) s.runStar5 = Math.max(s.runStar5, run.stats.made[5] || 0); break;
    case 'cast': s.casts++; s.orbsTotal += e.n; s.maxOrbsCast = Math.max(s.maxOrbsCast, e.n); s.returns += e.returns; s.maxCrys = Math.max(s.maxCrys || 0, e.crys || 0); p.orbs[e.orb] = (p.orbs[e.orb] || 0) + 1; break;
    case 'module': p.mods[e.id] = Math.max(p.mods[e.id] || 0, e.tier); if (e.tier >= 3 && !s.tier3.includes(e.id)) s.tier3.push(e.id); break;
    case 'passive': p.passives[e.id] = (p.passives[e.id] || 0) + 1; break;
    case 'battle': for (const k of e.syn) { const [t, id] = k.split(':'); if (t === 'el') s.synEl[id] = 1; const q = t + ':' + id; if (!s.synKinds.includes(q)) s.synKinds.push(q); } break;
    case 'wave': if (!once('w' + e.w)) break; for (const id in e.killed) p.enemies[id] = (p.enemies[id] || 0) + e.killed[id]; s.kills += Object.values(e.killed).reduce((a, b) => a + b, 0); s.elites += e.elites || 0; if (e.boss) s.bosses[e.boss] = (s.bosses[e.boss] || 0) + 1; if (e.win && !run.scenario) s.bestWave = Math.max(s.bestWave, e.w); break;
    case 'end': {
      if (!once('end' + (run.endless ? 'E' : ''))) break; const w = Math.max(0, e.wave), first = once('endxp'); s.time += Math.round(run.stats.time);
      if (first) { s.runsPlayed++; xp += CFG.xp.wave * w; }
      if (run.mode === 'mastery') { const g = goalState(run); if (e.win && g.done) { if (!p.scenarios[run.scenario]) xp += CFG.xp.scenario; p.scenarios[run.scenario] = p.scenarios[run.scenario] || now || 1; } }
      else {
        const rec = p.records[run.mode + (run.mode === 'campaign' ? ':' + run.difficulty : '')]; const key = run.mode + (run.mode === 'campaign' ? ':' + run.difficulty : ''); if (!rec || w > rec.wave) p.records[key] = { wave: w, forge: run.forge, core: run.core, seed: run.seed };
        if (e.win && !run.endless && !run.demo && run.wave >= 30) { s.runsDone++; s.wins[run.difficulty] = (s.wins[run.difficulty] || 0) + 1; if (!s.forgeWins.includes(run.forge)) s.forgeWins.push(run.forge); xp += CFG.xp.win; }
        if (run.mode === 'daily') { const d = p.daily[run.day] || (p.daily[run.day] = { best: 0, tries: 0 }); if (d.tries === 0) { xp += CFG.xp.daily; s.dailyDays++; } d.tries++; d.best = Math.max(d.best, w); }
      }
      break;
    }
  }
  p.xp += xp; const g = sweep(p, now); done.unlocks.push(...g.unlocks); done.ach.push(...g.ach); done.xp = xp;
  const ks = Object.keys(p.claimed); if (ks.length > 900) for (const k of ks.slice(0, ks.length - 600)) delete p.claimed[k];
  return done;
}
export function dailyKey(date) { return date.toISOString().slice(0, 10); } // UTC day
export function validateProfile(d) { // strict shape check for imports
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('type'); const base = newProfile(); const num = (v, max = 1e9) => { if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > max) throw new Error('range'); return Math.floor(v); };
  const out = { ...base, xp: num(d.xp || 0), created: num(d.created || 0, 1e14), tutorialDone: !!d.tutorialDone }; const keep = (src, ok, max) => { const o = {}; if (src && typeof src === 'object') for (const k of Object.keys(src).slice(0, 2000)) if (ok(k)) o[k] = num(src[k], max); return o; };
  const uk = new Set(UNITS.map(u => u.key)), ids = a => { const s = new Set(a.map(x => x.id)); return k => s.has(k); };
  out.units = keep(d.units, k => uk.has(k), 5); out.enemies = keep(d.enemies, k => /^(N|EL|B)\d\d$/.test(k)); out.mods = keep(d.mods, ids(MODS), 3); out.passives = keep(d.passives, k => /^P\d{3}$/.test(k)); out.orbs = keep(d.orbs, ids(ORBS)); out.ach = keep(d.ach, ids(ACHIEVEMENTS), 1e14); out.scenarios = keep(d.scenarios, ids(SCENARIOS), 1e14);
  out.unlocks = keep(d.unlocks, k => k === 'endless' || [ORBS, MODS, FORGES, BIOMES].some(l => l.some(x => x.id === k)), 1e14); out.claimed = keep(d.claimed, k => /^R[\w-]+:[\w]+$/.test(k), 1);
  const s = d.stats || {}; for (const k in base.stats) { const b = base.stats[k], v = s[k]; if (v === undefined) continue; if (typeof b === 'number') out.stats[k] = num(v); else if (Array.isArray(b)) { if (!Array.isArray(v)) throw new Error('type'); out.stats[k] = v.filter(x => typeof x === 'string' && x.length < 24).slice(0, 200); } else out.stats[k] = keep(v, x => x.length < 24, 1e9); } if (s.maxCrys) out.stats.maxCrys = num(s.maxCrys, 999);
  if (d.daily && typeof d.daily === 'object') for (const k of Object.keys(d.daily).slice(-400)) if (/^\d{4}-\d\d-\d\d$/.test(k)) out.daily[k] = { best: num(d.daily[k].best || 0, 9999), tries: num(d.daily[k].tries || 0, 9999) };
  if (d.records && typeof d.records === 'object') for (const k of Object.keys(d.records).slice(0, 40)) if (/^[a-z]+(:[a-z]+)?$/.test(k)) out.records[k] = { wave: num(d.records[k].wave || 0, 99999), forge: String(d.records[k].forge || 'F01').slice(0, 4), core: num(d.records[k].core || 0, 999), seed: num(d.records[k].seed || 1, 4294967296) };
  const ds = defaultSettings(), st = d.settings || {}; for (const k in ds) if (k !== 'keys' && k !== 'tips' && (ds[k] === null || typeof st[k] === typeof ds[k])) { if (st[k] !== undefined && (typeof st[k] !== 'string' || st[k].length < 12)) out.settings[k] = st[k]; } if (st.keys) for (const k in ds.keys) if (typeof st.keys[k] === 'string' && st.keys[k].length < 20) out.settings.keys[k] = st.keys[k]; if (st.tips && typeof st.tips === 'object') for (const k of Object.keys(st.tips).slice(0, 50)) out.settings.tips[k] = !!st.tips[k];
  return out;
}
export const NORMAL_COUNT = NORMALS.length;
