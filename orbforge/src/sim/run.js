// Run state machine: PREP -> ORB_RESOLVE -> PREP -> BATTLE -> WAVE_RESULT -> {UPGRADE_CHOICE, CHAPTER_CHOICE, PREP, RUN_RESULT}
// Every public action checks the phase, validates first and only then mutates. run is plain JSON (keys starting with _ are transient).
import { CFG, SCHEMA } from '../core/config.js';
import { makeStreams, withStream, hashStr, Rng } from '../core/rng.js';
import { ELEMENTS, ROLES, ROLE } from '../data/elements.js';
import { UNITS } from '../data/units.js';
import { ORBS, ORB_BY_ID, CHAOS_ROLLS } from '../data/orbs.js';
import { MODS, MOD_BY_ID } from '../data/mods.js';
import { PASSIVES, PASSIVE_BY_ID } from '../data/passives.js';
import { FORGE_BY_ID } from '../data/forges.js';
import { BIOMES, BIOME_BY_ID } from '../data/biomes.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { SCENARIO_BY_ID } from '../data/modes.js';
import { startCast, stepCast, runCast, launchXs, buildBoard } from './physics.js';
import { agg, addUnit, field, reserve, inbox, fieldCap, reserveCap, openSlots, moveUnit, mergeUnits, mergeGroups, sellPrice, drainInbox, refreshFlags } from './inventory.js';
import { computeSynergy } from './synergy.js';
import { planWave, waveKind, chapterOf, pickBoss } from './waves.js';
import { createBattle } from './combat.js';

const fail = err => ({ ok: false, err });
const emit = (run, type, d) => { (run._ev = run._ev || []).push({ type, ...d }); };
export const takeEvents = run => { const e = run._ev || []; run._ev = []; return e; };
const freshStats = () => ({ casts: 0, orbs: 0, merges: 0, maxOrbsCast: 0, maxStar: 1, maxMergeStar: 0, returns: 0, energyMax: 0, orbUse: {}, reactions: {}, leaks: 0, heals: 0, curses: 0, elSyn: 0, synOf: {}, roleSyn: 0, roleCount: {}, elems: 0, families: 0, tier3: [], bossTime: 999, spent: 0, goldIn: 0, arkIn: 0, arkOut: 0, kills: 0, bosses: [], elites: 0, wavesWon: 0, cleanBossLanes: 0, bossField: null, made: {}, dmg: 0, bestUnit: null, time: 0, flawless: 0, firstMerge: 0 });

export function newRun(o) {
  const seed = o.seed >>> 0 || 1, sc = o.scenario ? SCENARIO_BY_ID[o.scenario] : null, f = FORGE_BY_ID[o.forge || 'F01'];
  const run = {
    v: SCHEMA, id: 'R' + seed.toString(36) + '-' + (o.stamp || 0).toString(36), seed, mode: o.mode || 'campaign', scenario: sc ? sc.id : null, rules: sc ? { ...sc.rules } : {}, difficulty: o.difficulty || 'normal', forge: f.id,
    affinity: (sc && sc.rules.aff) || o.affinity || 'fire', focusRole: o.focusRole || 'warrior', doctrine: 'balanced', rng: makeStreams(seed), phase: 'PREP', biome: sc ? sc.biome : (o.biome || 'garden'), wave: sc ? sc.waves[0] : 1, lastWave: sc ? sc.waves[1] : 30, endless: o.mode === 'endless' || o.mode === 'sandbox',
    core: CFG.core.max, gold: CFG.eco.gold, arkana: CFG.eco.arkana, units: [], nextUid: 1, freeToken: true, orbInv: [], nextOid: 1, paidCasts: 0, affUsed: false, mods: new Array(8).fill(null), bag: [], slotsOpen: 3, fieldPaid: 0, reservePaid: 0, passives: {}, shop: null, pending: null, stats: freshStats(), waveUse: {}, bank: 0,
    artisanReady: false, artisanCh: 0, bonusE: 0, seq: 0, flags: {}, chMods: {}, castThisWave: 0, waveSpent: 0, mergedWave: false, soldWave: false, chFirst: {}, lastResult: null, tutorial: !!o.tutorial, tutCasts: 0, pool: o.pool || {}, act: { biomes: [] }, demo: !!o.demo, castNo: 0, sandbox: o.mode === 'sandbox'
  };
  f.start.forEach((id, i) => { run.mods[i] = { id, tier: 1 }; });
  const dmgRole = ['guard', 'support'].includes(run.focusRole) ? 'warrior' : run.focusRole;
  const g = addUnit(run, 'guard:' + run.affinity, 1), d = addUnit(run, dmgRole + ':' + run.affinity, 1), s = addUnit(run, 'support:' + run.affinity, 1);
  moveUnit(run, g.iid, 'field', 1); moveUnit(run, d.iid, 'field', ROLE[dmgRole].front ? 0 : 3); moveUnit(run, s.iid, 'field', 4);
  if (sc) {
    if (sc.waves[0] > 1) { run.gold += 170; run.arkana += 22; for (const k of ['guard', dmgRole]) { const u = run.units.find(q => q.key === k + ':' + run.affinity); u.star = 2; } const m = addUnit(run, 'mage:' + BIOME_BY_ID[run.biome].els[0], 1); const a = addUnit(run, 'archer:' + BIOME_BY_ID[run.biome].els[1], 1); run.fieldPaid = 0; if (!run.rules.maxField || run.rules.maxField > 4) { moveUnit(run, a.iid, 'field', 3 === d.slot ? 5 : 3); } moveUnit(run, m.iid, 'field', 5); }
    const g = sc.goal.t, give = (...ids) => ids.forEach(([id, tier], i) => { run.mods[i] = { id, tier }; }), orb = id => run.orbInv.push({ oid: 'o' + run.nextOid++, orb: id });
    if (g === 'spendMax') run.gold = 100;
    if (g === 'orbUse') { orb(sc.goal.orb); orb(sc.goal.orb); }
    if (g === 'orbsCast') { give(['M31', 3], ['M36', 3], ['M32', 3]); orb('ORB03'); orb('ORB03'); run.arkana += 14; }
    if (g === 'returns') give(['M33', 1], ['M34', 1]);
    if (g === 'energy') { give(['M11', 1], ['M17', 1], ['M01', 1]); run.arkana += 34; }
    if (g === 'tier3') run.arkana += 22;
    if (g === 'mergeStar') { run.gold += 340; d.star = 3; addUnit(run, d.key, 2); addUnit(run, d.key, 2); }
    if (g === 'roleSyn') run.fieldPaid = 2;
    if (run.rules.maxField) { run.gold += 220; run.arkana += 20; }
    if (['reaction', 'elems', 'mixBoss', 'elSyn', 'synOf', 'roleSyn', 'roleCount'].includes(g)) run.gold += 90;
  }
  if (run.tutorial) { run.orbInv.push({ oid: 'o' + run.nextOid++, orb: 'ORB01', paid: ORB_BY_ID.ORB01.price }); run.gold -= ORB_BY_ID.ORB01.price; } // the lesson orb is part of the normal start value, so skipping gains or loses nothing
  if (run.sandbox) { run.gold = 9999; run.arkana = 999; run.slotsOpen = 8; run.fieldPaid = 2; }
  run.boss = pickBoss(run.seed, run.biome, chapterOf(run.wave));
  rollShop(run, true); return run;
}
export const coreMax = run => CFG.core.max + agg(run)('coreMax');
export function currentPlan(run) {
  if (run.sandbox && run.sbFoe) return foePlan(run, run.sbFoe);
  return planWave({ seed: run.seed, w: run.wave, biome: run.biome, diff: run.difficulty, tutorial: run.tutorial && run.mode === 'campaign', bossId: run.boss, fast: run.chMods.fast > 0 });
}
function foePlan(run, id) { // sandbox only: one chosen enemy type
  const d = ENEMY_BY_ID[id], kind = d.tier, n = kind === 'normal' ? 9 : 1, list = []; for (let i = 0; i < n; i++) list.push({ id, lane: n === 1 ? 1 : i % 3, t: 1.5 + i * 1.6 });
  return { w: run.wave, biome: run.biome, kind, budget: 0, list, boss: kind === 'boss' ? id : null, elites: kind === 'elite' ? [id] : [] };
}
export function sandboxSet(run, o) { // {wave, biome, foe, passive, heal}; never touches the profile
  if (!run.sandbox || !prep(run)) return fail('phase'); if (o.wave) run.wave = Math.max(1, Math.min(150, o.wave | 0)); if (o.biome && BIOME_BY_ID[o.biome]) run.biome = o.biome; if (o.foe !== undefined) run.sbFoe = o.foe && ENEMY_BY_ID[o.foe] ? o.foe : null;
  if (o.passive && PASSIVE_BY_ID[o.passive]) { const p = PASSIVE_BY_ID[o.passive], c = run.passives[p.id] || 0; run.passives[p.id] = c >= p.max ? 0 : c + 1; if (!run.passives[p.id]) delete run.passives[p.id]; refreshFlags(run); }
  run.boss = pickBoss(run.seed, run.biome, chapterOf(run.wave)); run.core = coreMax(run); return { ok: true };
}
// ---------- prices ----------
export function orbPrice(run, id) {
  const a = agg(run); let p = ORB_BY_ID[id].price; if (id === 'ORB01') p -= a('orbPrice'); if (!run.boughtOrb && p >= 10) p -= a('firstOrbOff'); return Math.max(5, p);
}
export const paidCap = run => run.sandbox ? 99 : chapterOf(run.wave) === 1 ? CFG.eco.paidCapCh1 : CFG.eco.paidCap;
export function modPrice(run, id) { const a = agg(run); return Math.max(4, MOD_BY_ID[id].price - (run.chFirst.mod ? 0 : a('firstModOff'))); }
export function upPrice(run, tier) { return Math.max(4, CFG.eco.modUp[tier - 1] - (run.chFirst.up ? 0 : agg(run)('firstUpOff'))); }
export function slotPrice(run) { const i = run.slotsOpen - 3; return i >= 5 ? null : Math.max(4, CFG.eco.slotA[i] - (run.chFirst.slot ? 0 : agg(run)('firstSlotOff'))); }
export const modSell = (run, m) => { let v = MOD_BY_ID[m.id].price; for (let t = 1; t < m.tier; t++) v += CFG.eco.modUp[t - 1]; return Math.floor(v * (CFG.eco.modSell + agg(run)('modSellPct') / 100)); };
export const fieldPrice = run => run.fieldPaid >= 2 ? null : CFG.eco.fieldG[run.fieldPaid];
export const reservePrice = run => run.reservePaid >= 4 ? null : CFG.eco.reserveG[run.reservePaid];
function pay(run, g, a) { if (run.sandbox) return true; if (run.gold < g || run.arkana < a) return false; run.gold -= g; run.arkana -= a; run.stats.spent += g; run.waveSpent += g; run.stats.arkOut += a; return true; }
function gain(run, g, a = 0) { run.gold += Math.round(g); run.arkana += Math.round(a); run.stats.goldIn += Math.round(g); run.stats.arkIn += Math.round(a); }
const prep = run => run.phase === 'PREP';
// ---------- shop ----------
export function rollShop(run, fresh, role = null) {
  withStream(run, 'shop', r => {
    const orbs = ORBS.filter(o => o.id !== 'ORB01' && (run.sandbox || !run.pool.orbs || run.pool.orbs.includes(o.id)));
    const mods = MODS.filter(m => (run.sandbox || !run.pool.mods || run.pool.mods.includes(m.id)) && !ownedMods(run).some(q => q.id === m.id && q.tier >= 3));
    const ch = chapterOf(run.wave), s = run.shop || {}, want = run.scenario ? SCENARIO_BY_ID[run.scenario].goal.orb : null;
    const role0 = role || s.role || null;
    const unitOffers = []; const push = (key, star) => { if (!unitOffers.some(o => o.key === key)) unitOffers.push({ id: 's' + (run.seq++), key, star, price: star === 2 ? CFG.market.u2 : CFG.market.u1, sold: false }); };
    const roles = role0 ? [role0] : r.shuffle(ROLES), owned = [...new Set(run.units.filter(u => u.star < 3 && (!role0 || u.key.startsWith(role0))).map(u => u.key))];
    push(roles[0] + ':' + run.affinity, ch >= 2 && r.chance(0.35) ? 2 : 1);
    if (owned.length) push(r.pick(owned), ch >= 2 && r.chance(0.35) ? 2 : 1);
    let g = 0; while (unitOffers.length < 3 && g++ < 40) push(roles[g % roles.length] + ':' + r.pick(ELEMENTS), ch >= 2 && r.chance(0.35) ? 2 : 1);
    run.shop = {
      orbs: ['ORB01', ...r.shuffle(orbs).sort((x, y) => (y.id === want) - (x.id === want)).slice(0, 3).map(o => o.id)], // a scenario always sells the orb it asks for
      chaos: r.pick(CHAOS_ROLLS), units: unitOffers, mods: r.shuffle(mods).slice(0, 3).map(m => ({ id: 's' + (run.seq++), mod: m.id, sold: false })),
      refresh: fresh ? 0 : s.refresh, free: fresh ? agg(run)('freeRefresh') : s.free, role: role0
    };
  });
}
export function refreshShop(run, role) {
  if (!prep(run)) return fail('phase'); const s = run.shop;
  if (role !== undefined && role !== s.role) { // role filter is part of the refresh budget so it cannot be spun for free
    s.role = role;
  }
  if (s.free > 0) s.free--; else { if (s.refresh >= CFG.eco.refreshMax && !run.sandbox) return fail('limit'); if (!pay(run, CFG.eco.refresh, 0)) return fail('gold'); s.refresh++; }
  rollShop(run, false, s.role); emit(run, 'refresh'); return { ok: true };
}
export function setRoleFilter(run, role) { // once per wave free: re-rolls only the unit offers inside the chosen role
  if (!prep(run)) return fail('phase'); if (run.roleFilterUsed && !run.sandbox) return fail('limit');
  run.roleFilterUsed = true; const keep = { orbs: run.shop.orbs, mods: run.shop.mods, chaos: run.shop.chaos }; run.shop.role = role; rollShop(run, false, role); Object.assign(run.shop, keep); return { ok: true };
}
export function buyOrb(run, id) {
  if (!prep(run)) return fail('phase'); if (!run.shop.orbs.includes(id)) return fail('gone');
  if (run.paidCasts + run.orbInv.length >= paidCap(run)) return fail('orbCap'); const p = orbPrice(run, id); if (!pay(run, p, 0)) return fail('gold');
  run.boughtOrb = true; const it = { oid: 'o' + run.nextOid++, orb: id, paid: p }; if (id === 'ORB08') it.chaos = run.shop.chaos; run.orbInv.push(it); emit(run, 'buyOrb', { orb: id }); return { ok: true, item: it };
}
export function buyUnit(run, offerId) {
  if (!prep(run)) return fail('phase'); const o = run.shop.units.find(q => q.id === offerId); if (!o || o.sold) return fail('gone');
  if (inbox(run).length) return fail('inbox'); if (!pay(run, o.price, 0)) return fail('gold'); o.sold = true; const u = addUnit(run, o.key, o.star); emit(run, 'unit', { key: o.key, star: o.star, src: 'market' }); return { ok: true, unit: u };
}
export const ownedMods = run => [...run.mods.filter(Boolean), ...run.bag];
export function buyModule(run, offerId) {
  if (!prep(run)) return fail('phase'); const o = run.shop.mods.find(q => q.id === offerId); if (!o || o.sold) return fail('gone');
  const have = ownedMods(run).find(m => m.id === o.mod); if (have && have.tier >= 3) return fail('max'); if (!have && run.bag.length >= 6) return fail('bag');
  if (!pay(run, 0, modPrice(run, o.mod))) return fail('arkana'); run.chFirst.mod = true; o.sold = true;
  if (have) { have.tier++; tierUp(run, have); return { ok: true, up: have }; }
  const slot = run.mods.findIndex((m, i) => !m && i < run.slotsOpen), m = { id: o.mod, tier: 1, fresh: true };
  if (slot >= 0) run.mods[slot] = m; else run.bag.push(m); emit(run, 'module', { id: m.id, tier: 1 }); return { ok: true, slot };
}
function tierUp(run, m) { emit(run, 'module', { id: m.id, tier: m.tier }); if (m.tier === 3 && !run.stats.tier3.includes(m.id)) run.stats.tier3.push(m.id); }
export function upgradeModule(run, where, idx) {
  if (!prep(run)) return fail('phase'); const m = where === 'slot' ? run.mods[idx] : run.bag[idx]; if (!m) return fail('gone'); if (m.tier >= 3) return fail('max');
  if (!pay(run, 0, upPrice(run, m.tier))) return fail('arkana'); run.chFirst.up = true; m.tier++; tierUp(run, m); return { ok: true, tier: m.tier };
}
export function sellModule(run, where, idx) {
  if (!prep(run)) return fail('phase'); const m = where === 'slot' ? run.mods[idx] : run.bag[idx]; if (!m) return fail('gone');
  const v = modSell(run, m); if (where === 'slot') run.mods[idx] = null; else run.bag.splice(idx, 1); run.arkana += v; return { ok: true, v };
}
export function placeModule(run, from, to) { // from/to: {w:'slot'|'bag', i}; swapping is free between casts
  if (!prep(run)) return fail('phase'); const get = p => p.w === 'slot' ? run.mods[p.i] : run.bag[p.i]; const a = get(from); if (!a) return fail('gone');
  if (to.w === 'slot') { if (to.i < 0 || to.i >= run.slotsOpen) return fail('locked'); const b = run.mods[to.i]; a.fresh = true; if (from.w === 'slot') { run.mods[from.i] = b; run.mods[to.i] = a; } else { run.bag.splice(from.i, 1); if (b) run.bag.push(b); run.mods[to.i] = a; } return { ok: true }; }
  if (from.w === 'slot') { if (run.bag.length >= 6) return fail('bag'); run.mods[from.i] = null; run.bag.push(a); return { ok: true }; }
  return fail('loc');
}
export function openModuleSlot(run) { if (!prep(run)) return fail('phase'); const p = slotPrice(run); if (p === null) return fail('max'); if (!pay(run, 0, p)) return fail('arkana'); run.chFirst.slot = true; run.slotsOpen++; const i = run.slotsOpen - 1; if (run.bag.length) run.mods[i] = Object.assign(run.bag.shift(), { fresh: true }); emit(run, 'slot'); return { ok: true, slot: i }; }
export function buyField(run) { if (!prep(run)) return fail('phase'); const p = fieldPrice(run); if (p === null) return fail('max'); if (!pay(run, p, 0)) return fail('gold'); run.fieldPaid++; return { ok: true }; }
export function buyReserve(run) { if (!prep(run)) return fail('phase'); const p = reservePrice(run); if (p === null) return fail('max'); if (!pay(run, p, 0)) return fail('gold'); run.reservePaid++; drainInbox(run); return { ok: true }; }
export function setAffinity(run, el) { if (!prep(run)) return fail('phase'); if (el === run.affinity) return { ok: true }; if (run.affUsed && !run.sandbox) return fail('affUsed'); if (run.rules.aff) return fail('rule'); run.affinity = el; run.affUsed = true; return { ok: true }; }
export function setFocus(run, role) { if (!prep(run)) return fail('phase'); run.focusRole = role; return { ok: true }; }
export function setDoctrine(run, d) { if (!prep(run)) return fail('phase'); run.doctrine = d; return { ok: true }; }
// ---------- units ----------
export function actMove(run, iid, loc, slot) { return prep(run) ? moveUnit(run, iid, loc, slot) : fail('phase'); }
export function actSell(run, iid) {
  if (!prep(run)) return fail('phase'); const u = run.units.find(q => q.iid === iid); if (!u) return fail('gone'); if (run.units.length <= 1) return fail('last');
  let v = sellPrice(run, u); if (!run.soldWave) v += agg(run)('firstSell'); run.soldWave = true; run.units = run.units.filter(q => q.iid !== iid); gain(run, v); drainInbox(run); emit(run, 'sell', { v }); return { ok: true, v };
}
export function actMerge(run, ids, target) {
  if (!prep(run)) return fail('phase'); const m = mergeUnits(run, ids, target); if (!m.ok) return m; const a = agg(run), st = run.stats, s = m.unit.star;
  st.merges++; if (!st.firstMerge) st.firstMerge = run.wave; st.maxMergeStar = Math.max(st.maxMergeStar, s); st.maxStar = Math.max(st.maxStar, s); st.made[s] = (st.made[s] || 0) + 1; const got = { g: 0, a: 0, core: 0 };
  if (!run.mergedWave) { run.mergedWave = true; got.g += a('mergeGold'); }
  if (s === 3 && !run.flags.m3) { run.flags.m3 = true; got.a += a('merge3A'); } if (s === 4 && !run.flags.m4) { run.flags.m4 = true; got.g += a('merge4G'); } if (s === 5 && !run.flags.m5 && a('merge5Core')) { run.flags.m5 = true; got.core = a('merge5Core'); run.core = Math.min(coreMax(run), run.core + got.core); }
  if (got.g || got.a) gain(run, got.g, got.a); refreshFlags(run); emit(run, 'merge', { key: m.unit.key, star: s }); return { ok: true, unit: m.unit, got };
}
export function autoMerge(run, scope) { const out = []; let g; while ((g = mergeGroups(run, scope)).length && out.length < 60) { const L = g[0].slice().sort((a, b) => (a.loc === 'field' ? 0 : a.loc === 'reserve' ? 1 : 2) - (b.loc === 'field' ? 0 : b.loc === 'reserve' ? 1 : 2)).slice(0, 3).map(u => u.iid); const r = actMerge(run, L, L[0]); if (!r.ok) break; out.push(r.unit); } return out; }
// ---------- casting ----------
export function castEnv(run, item) {
  const a = agg(run), cnt = {}; for (const r of ROLES) cnt[r] = 0; for (const u of run.units) cnt[u.key.split(':')[0]] += Math.pow(3, u.star - 1);
  const least = ROLES.slice().sort((x, y) => cnt[x] - cnt[y])[0];
  return { forge: run.forge, mods: run.mods, slotsOpen: run.slotsOpen, affinity: run.affinity, focusRole: run.focusRole, biomeEls: BIOME_BY_ID[run.biome].els, agg: a, owned: new Set(run.units.filter(u => u.star < 5).map(u => u.key)), leastRole: least, firstOfWave: run.castThisWave === 0, firstPortal: run.castThisWave === 0, freeNormal: item === 'free', bank: run.bank, waveUse: run.waveUse, allow3: chapterOf(run.wave) >= 2 && !run.used3, artisanReady: run.artisanReady, bonusE: run.castThisWave === 0 ? run.bonusE : 0, levelE: CFG.energy.chapter[Math.min(3, chapterOf(run.wave)) - 1] + (run.slotsOpen - 3) * CFG.energy.perLevel + (run.rules.E || 0) };
}
export function castable(run, item) {
  if (!prep(run)) return fail('phase'); if (inbox(run).length) return fail('inbox');
  if (item === 'free') return run.freeToken || run.sandbox ? { ok: true, orb: 'ORB01' } : fail('noFree');
  const it = run.orbInv.find(o => o.oid === item); if (!it) return fail('gone'); if (run.paidCasts >= paidCap(run)) return fail('orbCap'); return { ok: true, orb: it.orb, chaos: it.chaos };
}
export function beginCast(run, item, aim) {
  const c = castable(run, item); if (!c.ok) return c; const env = castEnv(run, item), n = launchXs(env).length; aim = Math.max(0, Math.min(n - 1, aim | 0));
  let seed = hashStr(run.rng.board + ':' + run.castNo), board = buildBoard(env);
  if (run.tutorial && run.mode === 'campaign' && run.tutCasts < 2) { // tutorial: real physics, but a seed whose outcome completes the first trio
    const key = tutorialKey(run); for (let i = 0; i < 900; i++) { const s = (seed + i * 2654435761) >>> 0, t = runCast(env, c.orb, aim, s, { board }); if (t.results.length && t.results.every(r => r.role + ':' + r.el === key) && t.results[0].E < 18) { seed = s; break; } }
  }
  const cast = startCast(env, c.orb, aim, seed, { board, chaos: c.chaos }); cast.item = item; cast.aim = aim; cast.castId = run.castNo; run._cast = cast; run.phase = 'ORB_RESOLVE'; return { ok: true, cast };
}
export const tutorialKey = run => { const d = run.units.find(u => !['guard', 'support'].includes(u.key.split(':')[0])); return d ? d.key : 'warrior:' + run.affinity; };
export function commitCast(run, cast) {
  if (run.phase !== 'ORB_RESOLVE' || !cast.done || cast.castId !== run.castNo) return fail('phase');
  if (cast.item === 'free') run.freeToken = false; else { const i = run.orbInv.findIndex(o => o.oid === cast.item); if (i < 0) return fail('gone'); run.orbInv.splice(i, 1); run.paidCasts++; }
  withStream(run, 'board', r => r.next()); run.castNo++; run.castThisWave++; run._cast = null; run.phase = 'PREP'; if (run.tutorial) run.tutCasts++;
  const st = run.stats, out = []; st.casts++; st.orbs += cast.results.length; st.maxOrbsCast = Math.max(st.maxOrbsCast, cast.results.length); st.returns += cast.returns; st.orbUse[cast.orbDef.id] = (st.orbUse[cast.orbDef.id] || 0) + 1; run.waveUse = cast.waveUse;
  let raw = 0;
  for (const r of cast.results) { st.energyMax = Math.max(st.energyMax, r.E); const key = r.role + ':' + r.el; for (const u of r.units) for (let i = 0; i < u.n; i++) { const q = addUnit(run, key, u.star, r.tag ? { tag: r.tag, wave: run.wave } : null); out.push(q); raw += Math.pow(3, u.star - 1); emit(run, 'unit', { key, star: u.star, src: 'cast' }); if (u.star === 3) run.used3 = true; st.maxStar = Math.max(st.maxStar, u.star); st.made[u.star] = (st.made[u.star] || 0) + 1; } }
  if (cast.gold || cast.arkana) gain(run, cast.gold, cast.arkana); if (cast.artisanUsed) run.artisanReady = false;
  run.bank = cast.bankOut; if (cast.env.bonusE) run.bonusE = 0; for (const m of run.mods) if (m) delete m.fresh;
  emit(run, 'cast', { orb: cast.orbDef.id, n: cast.results.length, col: cast.collisions, crys: cast.crystalHits, returns: cast.returns }); return { ok: true, units: out, raw };
}
export function castInstant(run, item, aim) { const b = beginCast(run, item, aim); if (!b.ok) return b; const c = b.cast; c.quiet = true; let g = 0; while (!c.done && g++ < 2000) stepCast(c); return { ...commitCast(run, c), cast: c }; }
// ---------- battle ----------
export function canBattle(run) { if (!prep(run)) return fail('phase'); if (inbox(run).length) return fail('inbox'); if (!field(run).length) return fail('noUnits'); if (field(run).length > fieldCap(run)) return fail('fieldFull'); return { ok: true }; }
export function beginBattle(run, quiet) {
  const c = canBattle(run); if (!c.ok) return c; const F = field(run), syn = computeSynergy(F), st = run.stats;
  st.elSyn = Math.max(st.elSyn, syn.active.filter(a => a.t === 'el').length); for (const e of ELEMENTS) st.synOf[e] = Math.max(st.synOf[e] || 0, syn.el[e]); st.roleSyn = Math.max(st.roleSyn, syn.active.filter(a => a.t === 'role').length);
  for (const r of ROLES) st.roleCount[r] = Math.max(st.roleCount[r] || 0, F.filter(u => u.key.startsWith(r)).length); st.elems = Math.max(st.elems, ELEMENTS.filter(e => syn.el[e]).length); st.families = Math.max(st.families, new Set(run.mods.filter(Boolean).map(m => MOD_BY_ID[m.id].fam)).size);
  const plan = currentPlan(run), kind = plan.kind; if (kind === 'boss') st.bossField = F.map(u => u.key);
  emit(run, 'battle', { syn: syn.active.map(a => a.t + ':' + a.id + ':' + a.step) });
  const B = createBattle({ units: F, agg: agg(run), plan, w: run.wave, diff: run.difficulty, core: run.core, coreMax: coreMax(run), seed: hashStr(run.seed + ':combat:' + run.wave), doctrine: run.doctrine, quiet, fast: run.chMods.fast > 0 ? 0.2 : 0 });
  if (run.chMods.tough > 0) for (const k of ['n', 'e', 'b']) B.scale[k].hp *= 1.08;
  run.phase = 'BATTLE'; run._battle = B; return { ok: true, battle: B };
}
export function waveReward(run, B) {
  const a = agg(run), w = run.wave, kind = B.plan.kind, win = B.result.win, lines = []; const add = (k, g, ar = 0) => { if (g || ar) lines.push({ k, g: Math.round(g), a: Math.round(ar) }); };
  add('base', (CFG.eco.waveBase + Math.floor(w * CFG.eco.waveSlope)) * (win ? 1 : CFG.eco.failShare)); add('P002', a('goldWave'));
  if (win) {
    add('even', 0, CFG.eco.everyA + (w % 2 === 0 ? CFG.eco.evenA - 1 : 0));
    if (kind === 'elite') { add('elite', CFG.eco.eliteG, CFG.eco.eliteA); add('P003', a('eliteGold')); add('P081', 0, a('eliteArkana')); if (!run.flags.elite1) add('P096', a('firstEliteG')); }
    if (kind === 'boss') { add('boss', CFG.eco.bossG, CFG.eco.bossA); add('P004', a('bossGold')); add('P082', 0, a('bossArkana')); }
    if (B.core.hp >= B.core.start) { add('clean', CFG.eco.clean); add('P006', a('cleanGold')); }
  }
  if (run.paidCasts <= 1) add('P007', a('thriftGold')); if (run.gold >= 100) add('P009', a('interest'));
  return lines;
}
export function finishBattle(run, B) {
  if (run.phase !== 'BATTLE' || !B.result || B.claimed) return fail('phase'); B.claimed = true;
  const w = run.wave, st = run.stats, win = B.result.win, kind = B.plan.kind, a = agg(run), lines = waveReward(run, B); let g = 0, ar = 0; for (const l of lines) { g += l.g; ar += l.a; } gain(run, g, ar);
  const before = run.core; run.core = B.core.hp; st.leaks += B.leaks; st.kills += B.kills; st.heals += B.counters.supportHeals; st.curses += B.counters.curses; st.time += B.t; for (const r in B.reactions) st.reactions[r] = (st.reactions[r] || 0) + B.reactions[r];
  if (win) { st.wavesWon++; if (B.core.hp >= B.core.start) st.flawless++; } if (B.eliteKilled) { st.elites += B.eliteKilled; run.flags.elite1 = true; run.artisanReady = run.artisanCh !== chapterOf(w); if (run.artisanReady) run.artisanCh = chapterOf(w); }
  if (B.bossDead) { st.bosses.push(B.plan.boss); st.bossTime = Math.min(st.bossTime, B.bossTime); st.cleanBossLanes = Math.max(st.cleanBossLanes, 3 - B.leakLanes.size); }
  for (const id in B.stats) { const s = B.stats[id]; st.dmg += s.dealt; if (!st.bestUnit || s.dealt > st.bestUnit.dealt) st.bestUnit = { key: s.key, star: s.star, dealt: Math.round(s.dealt) }; }
  if (Object.keys(B.reactions).length >= 3) run.bonusE = a('threeReact');
  if (run.chMods.fast > 0) run.chMods.fast--; if (run.chMods.tough > 0) run.chMods.tough--;
  const lost = run.core <= 0 || B.result.why === 'boss';
  let heal = 0; if (!lost) { if (kind === 'boss' && win) heal += CFG.core.bossRepair; if (a('star3Core') && run.units.some(u => u.star >= 3)) heal += a('star3Core'); run.core = Math.min(coreMax(run), run.core + heal); }
  run.lastResult = { w, win, why: B.result.why, kind, lines, g, a: ar, core0: before, core1: B.core.hp, heal, t: B.t, breach: B.breach || 0, leaks: B.leaks, kills: B.kills, stats: Object.entries(B.stats).map(([iid, s]) => ({ iid, ...s, dealt: Math.round(s.dealt), taken: Math.round(s.taken), heal: Math.round(s.heal), up: Math.round(s.up) })), reactions: { ...B.reactions }, bossTime: B.bossTime || 0, boss: B.plan.boss, lost };
  run._battle = null; run.phase = 'WAVE_RESULT'; emit(run, 'wave', { w, win, kind, killed: { ...B.killed }, boss: B.bossDead ? B.plan.boss : null, elites: B.eliteKilled, lost, core: run.core }); return { ok: true, result: run.lastResult };
}
export function advance(run) { // leave WAVE_RESULT
  if (run.phase !== 'WAVE_RESULT') return fail('phase'); const r = run.lastResult;
  if (run.sandbox) { run.wave--; nextWave(run); run.core = coreMax(run); return { ok: true }; }
  if (r.lost) return endRun(run, false);
  const over = (run.demo && run.wave >= 10) || (run.wave >= run.lastWave && !run.endless), need = !over && (CFG.passiveWaves.includes(run.wave) || r.kind !== 'normal'); // no gift right before the end
  if (need && run.wave < 90) { const ch = offerPassives(run); if (ch.length) { run.pending = { kind: 'passive', ids: ch, id: 'pc' + run.seq++ }; run.phase = 'UPGRADE_CHOICE'; return { ok: true }; } }
  return afterChoice(run);
}
function afterChoice(run) {
  if (run.demo && run.wave >= 10) return endRun(run, true, 'demo');
  if (run.wave >= run.lastWave && !run.endless) return endRun(run, true);
  if (run.wave % 10 === 0) { run.pending = { kind: 'chapter', opts: offerChapters(run), id: 'cc' + run.seq++ }; run.phase = 'CHAPTER_CHOICE'; return { ok: true }; }
  return nextWave(run);
}
export function offerPassives(run) {
  const F = field(run), roles = new Set(F.map(u => u.key.split(':')[0])), els = new Set(run.units.map(u => u.key.split(':')[1])), RW = { guardHp: 'guard', guardShield: 'guard', warriorAtk: 'warrior', warriorFirst: 'warrior', archerRange: 'archer', archerCrit: 'archer', mageCdr: 'mage', mageRadius: 'mage', assassinHaste: 'assassin', supportHeal: 'support', supportCleanse: 'support' }, EW = { burnDmg: 'fire', chillSlow: 'ice', chain: 'volt', poisonDmg: 'nature', earthArmor: 'earth', waterFirst: 'water', lightShield: 'light', shadowLeech: 'shadow' };
  const list = PASSIVES.filter(p => (run.passives[p.id] || 0) < p.max && !(p.fx === 'merge5Core' && run.flags.m5) && !(p.fx === 'merge4G' && run.flags.m4) && !(p.fx === 'merge3A' && run.flags.m3) && !(p.fx === 'firstEliteG' && run.flags.elite1));
  const wt = p => { let w = 1; if (RW[p.fx]) w = roles.has(RW[p.fx]) ? 1.8 : 0.15; if (EW[p.fx]) w = els.has(EW[p.fx]) ? 1.6 : 0.1; if (p.fx.startsWith('crys_')) w = p.fx === 'crys_' + run.affinity ? 1.8 : 0.25; if (p.fx === 'ghostPlus' || p.fx === 'magnetPct' || p.fx === 'heavyDrag') w = 0.35; return w; };
  return withStream(run, 'upgrade', r => { const out = [], pool = list.slice(); while (out.length < 3 && pool.length) { const p = r.weighted(pool.filter(q => !out.some(o => PASSIVE_BY_ID[o].fam === q.fam)).length ? pool.filter(q => !out.some(o => PASSIVE_BY_ID[o].fam === q.fam)) : pool, wt); out.push(p.id); pool.splice(pool.indexOf(p), 1); } return out; });
}
export function choosePassive(run, id, pendingId) {
  if (run.phase !== 'UPGRADE_CHOICE' || !run.pending || run.pending.kind !== 'passive') return fail('phase'); if (pendingId && run.pending.id !== pendingId) return fail('gone'); if (!run.pending.ids.includes(id)) return fail('gone');
  const max0 = coreMax(run); run.passives[id] = (run.passives[id] || 0) + 1; run.pending = null; if (coreMax(run) > max0) run.core += coreMax(run) - max0; refreshFlags(run); emit(run, 'passive', { id }); return afterChoice(run);
}
export const PACTS = { calm: {}, rush: { a: 20, fast: 2 }, repair: { core: 12 }, bounty: { g: 70, tough: 3 }, forge: { a: 8, g: 25 } };
const BOSSES_OF = b => BIOMES.find(x => x.id === b).bosses;
export function offerChapters(run) {
  const ch = chapterOf(run.wave) + 1, act = ch <= 3 ? ch : 0; const open = b => run.sandbox || !run.pool.biomes || run.pool.biomes.includes(b.id);
  return withStream(run, 'upgrade', r => {
    let bs = BIOMES.filter(b => (act ? b.act === act : b.id !== run.biome) && open(b)); if (!bs.length) bs = BIOMES.filter(b => b.act === (act || 3) && !b.unlock); if (!act) bs = r.shuffle(bs).slice(0, 3);
    const pacts = r.shuffle(['rush', 'repair', 'bounty', 'forge']), out = []; for (let i = 0; i < 3; i++) { const b = bs[i % bs.length], p = i === 0 && bs.length > 1 ? pacts[0] : pacts[i]; const first = pickBoss(run.seed, b.id, ch), again = out.filter(o => o.biome === b.id).length % 2; out.push({ biome: b.id, pact: p, boss: again ? BOSSES_OF(b.id).find(x => x !== first) || first : first }); } return out; // a repeated biome shows its other boss
  });
}
export function chooseChapter(run, i, pendingId) {
  if (run.phase !== 'CHAPTER_CHOICE' || !run.pending || run.pending.kind !== 'chapter') return fail('phase'); if (pendingId && run.pending.id !== pendingId) return fail('gone'); const o = run.pending.opts[i]; if (!o) return fail('gone');
  const p = PACTS[o.pact]; run.biome = o.biome; run.boss = o.boss; run.pending = null; run.chFirst = {}; gain(run, p.g || 0, p.a || 0); run.chMods = { fast: p.fast || 0, tough: p.tough || 0 };
  run.core = Math.min(coreMax(run), run.core + CFG.core.chapterRepair + agg(run)('chapterRepair') + (p.core || 0)); emit(run, 'biome', { id: o.biome }); return nextWave(run);
}
function nextWave(run) {
  run.wave++; run.phase = 'PREP'; run.freeToken = true; run.paidCasts = 0; run.castThisWave = 0; run.affUsed = false; run.waveUse = {}; run.waveSpent = 0; run.mergedWave = false; run.soldWave = false; run.boughtOrb = false; run.used3 = false; run.roleFilterUsed = false; if (run.shop) run.shop.role = null;
  for (const u of run.units) if (u.temp && u.temp.wave < run.wave) u.temp = null; rollShop(run, true); emit(run, 'prep', { w: run.wave }); return { ok: true };
}
export function endRun(run, win, why) { run.phase = 'RUN_RESULT'; run.outcome = { win, why: why || (win ? 'win' : run.lastResult ? run.lastResult.why : 'quit'), wave: win ? run.wave : run.lastResult && run.lastResult.w === run.wave && run.lastResult.win ? run.wave : run.wave - 1, goal: run.scenario ? goalState(run) : null }; run.pending = null; emit(run, 'end', { win, wave: run.outcome.wave }); return { ok: true, ended: true }; }
export function continueEndless(run) { if (run.phase !== 'RUN_RESULT' || !run.outcome || !run.outcome.win || run.scenario || run.demo || run.outcome.why === 'demo') return fail('phase'); run.endless = true; run.outcome = null; run.pending = { kind: 'chapter', opts: offerChapters(run), id: 'cc' + run.seq++ }; run.phase = 'CHAPTER_CHOICE'; return { ok: true }; }
// ---------- mastery validators: derived from statistics recorded by the simulation ----------
export function goalState(run) {
  const g = SCENARIO_BY_ID[run.scenario].goal, s = run.stats; let v = 0, n = g.n || 1;
  switch (g.t) {
    case 'win': v = s.wavesWon >= run.lastWave - SCENARIO_BY_ID[run.scenario].waves[0] + 1 ? 1 : 0; n = 1; break;
    case 'boss': v = s.bosses.length; break; case 'merges': v = s.merges; break; case 'elSyn': v = s.elSyn; break; case 'noLeak': v = s.leaks === 0 ? 1 : 0; n = 1; break; case 'synOf': v = s.synOf[g.el] || 0; break;
    case 'orbUse': v = s.orbUse[g.orb] || 0; break; case 'reaction': v = s.reactions[g.r] || 0; break; case 'tier3': v = s.tier3.length; break; case 'bossTime': v = s.bossTime <= g.n ? 1 : 0; n = 1; break;
    case 'heals': v = s.heals; break; case 'coreMin': v = run.core; break; case 'orbsCast': v = s.maxOrbsCast; break; case 'roleCount': v = s.roleCount[g.role] || 0; break; case 'families': v = s.families; break;
    case 'cleanLanes': v = s.cleanBossLanes; break; case 'returns': v = s.returns; break; case 'curses': v = s.curses; break; case 'spendMax': v = s.spent <= g.n ? 1 : 0; n = 1; break;
    case 'mixBoss': { const c = e => (s.bossField || []).filter(k => k.endsWith(':' + e)).length; v = c(g.a[0]) >= g.a[1] && c(g.b[0]) >= g.b[1] && s.bosses.length ? 1 : 0; n = 1; break; }
    case 'roleSyn': v = s.roleSyn; break; case 'elems': v = s.elems; break; case 'mergeStar': v = s.maxMergeStar; break; case 'energy': v = s.energyMax; break;
  }
  return { v: Math.min(v, Math.max(n, v)), n, done: v >= n };
}
export { field, reserve, inbox, fieldCap, reserveCap, openSlots, mergeGroups, sellPrice, agg, UNITS, Rng };
