// Rewards, loot, research, quests, achievements. Called by the engine; shared by live and offline play.
import { MU, TPS, xpToNext, masteryToNext, MAX_LEVEL, DROPS, BAG, sellPrice, CAPS, gapXp } from '../data/balance.js';
import { ENEMY, NORMALS, MINIS, MAINS, editionOf, enemyAt } from '../data/enemies.js';
import { GEARS, GEAR_TYPES, IMPRINTS } from '../data/gear.js';
import { NODE } from '../data/world.js';
import { BRANCHES, TREE } from '../data/skills.js';
import { QUEST, QUEST_REWARD, ACHIEVEMENTS, MEMORY } from '../data/meta.js';
import { rngNext, rngInt, rngWeighted } from './rng.js';
import { derive, bagSize, styleOf } from './stats.js';

export const needFor = (S, nodeId) => { const n = NODE[nodeId]; return n.kind === 'normal' ? Math.ceil(n.need * editionOf(S.ed).need) : 1; };
export function resOf(S, id) { return S.res[id] || (S.res[id] = { n: 0, k: 0, s: 0 }); }
export function seeEnemy(S, id) { const r = resOf(S, id); if (!r.s) r.s = 1; if (ENEMY[id].form) resOf(S, ENEMY[id].base).s = 1; }

export function gainXp(S, amount, ev) {
  if (amount <= 0) return; S.stat.xp += amount;
  if (S.lv >= MAX_LEVEL) return; S.xp += amount; let up = 0;
  const D0 = derive(S);
  while (S.lv < MAX_LEVEL && S.xp >= xpToNext(S.lv)) { S.xp -= xpToNext(S.lv); S.lv++; up++; }
  if (S.lv >= MAX_LEVEL) S.xp = 0;
  if (up) { const D = derive(S), v = S.vit; v.hp = Math.min(D.hp * MU, Math.round(v.hp / D0.hp * D.hp)); v.mp = Math.min(D.mp * MU, Math.round(v.mp / D0.mp * D.mp)); v.st = Math.min(D.st * MU, Math.round(v.st / D0.st * D.st)); if (ev) ev.push({ k: 'level', lv: S.lv, up }); }
}
export function gainGold(S, n) { S.gold += n; S.stat.gold += Math.max(0, n); }
export function addStack(S, id, n) { S.items[id] = Math.min(BAG.stack, (S.items[id] || 0) + n); }
export function gainMat(S, id, n) { addStack(S, id, n); S.stat.mats += n; for (const q of active(S)) if ((q.t === 'mat' || q.t === 'matup' || q.t === 'namesink') && q.mat === id) S.quests[q.id].n += n; }

export function onAction(S, style, pts, ev) {
  const m = S.mast[style], D = S.run.D, bonus = ((D.P.masteryPct || 0)) / 100;
  if (m.lv >= 50) return; m.xp += Math.round(pts * (1 + bonus) * 100); // hundredths
  let up = false;
  while (m.lv < 50 && m.xp >= masteryToNext(m.lv) * 100) { m.xp -= masteryToNext(m.lv) * 100; m.lv++; up = true; }
  if (up) { S.mastMax[style] = Math.max(S.mastMax[style], m.lv); if (ev) ev.push({ k: 'mastery', m: style, lv: m.lv }); if (m.lv === 20 || m.lv === 50) checkAch(S, ev); }
}

// ---------- items
export function makeItem(S, base, q, im, rank) { return { u: ++S.uidn, b: base, q, k: rank || 0, im: im || null, lk: 0, nw: 1 }; }
export function rollImprint(S, base, q, o) {
  const chance = DROPS.imprintChance[q], r = rngNext(S.rng, 'l'), pick = rngNext(S.rng, 'l'), g = GEARS[base];
  if (o && o.elite && S.ed >= 3 && g.slot === 'main' && q >= 2) { const f = rngNext(S.rng, 'l'); if (f < 0.25) return 'forbidden'; }
  if (r >= chance) return null;
  const pool = IMPRINTS.filter(i => i.on.includes(g.type) && i.tier <= g.T);
  return pool.length ? pool[Math.floor(pick * pool.length)].id : null;
}
export function rollRarity(S, min) {
  const w = DROPS.rarity.map((x, i) => (i >= (min || 0) ? x : 0)); return rngWeighted(S.rng, 'l', w);
}
export function dropGear(S, base, o, ev) { const q = rollRarity(S, o && o.min); return addItem(S, makeItem(S, base, q, rollImprint(S, base, q, o)), ev); }
export function addItem(S, it, ev) {
  const g = S.coll.gear, first = !g[it.b], old = g[it.b];
  g[it.b] = { q: Math.max(old ? old.q : 0, it.q), k: Math.max(old ? old.k : 0, it.k), n: (old ? old.n : 0) + 1 };
  if (it.im && !S.coll.imp[it.im]) { S.coll.imp[it.im] = 1; }
  for (const q of active(S)) { const s = S.quests[q.id]; if (q.t === 'gear3' && it.b.startsWith('r06_') && !(s.set || (s.set = [])).includes(it.b)) { s.set.push(it.b); s.n = s.set.length; } if (q.t === 'epic' && it.b.startsWith('r07_') && it.q >= 3) s.n = 1; }
  S.stat.gear++; let where = 'bag';
  const R = S.run, canSell = S.pol.sell >= it.q + 1 && it.q <= 1 && !first;
  if (canSell) { autoSell(S, it); where = 'sold'; }
  else if (S.bag.length < bagSize(S)) S.bag.push(it);
  else if (S.inbox.length < BAG.inbox) { S.inbox.push(it); where = 'inbox'; }
  else { S.pending.push(it); where = 'pending'; if (R && R.kind === 'farm') R.stop = 'bag'; }
  if (ev) ev.push({ k: 'gear', it, first, where });
  if (first || it.im || it.q === 4) checkAch(S, ev);
  if (R && R.rep) { R.rep.gear.push({ b: it.b, q: it.q, im: it.im, w: where }); }
  return it;
}
function autoSell(S, it) { const p = sellPrice(GEARS[it.b].T, it.q, it.k); gainGold(S, p); S.stat.sold++; if (S.run && S.run.rep) { S.run.rep.sold++; S.run.rep.soldGold += p; } }
export function flushPending(S) {
  while (S.pending.length && S.bag.length < bagSize(S)) S.bag.push(S.pending.shift());
  while (S.pending.length && S.inbox.length < BAG.inbox) S.inbox.push(S.pending.shift());
}
export function pityChance(S, id, D) {
  const n = S.pity[id] || 0; let c = DROPS.target; for (const [k, v] of DROPS.pitySteps) if (n >= k) { c = v; break; }
  if (c < 1 && D && D.P.targetDrop) c = Math.min(CAPS.hunterDrop / 100, c + D.P.targetDrop / 100);
  return c;
}

// ---------- victory
export function onWin(S, R, ev) {
  const f = R.f, e = ENEMY[f.id], D = R.D, n = NODE[R.node], ed = editionOf(S.ed), rs = S.rng, elite = f.o.elite, chal = R.kind === 'chal';
  const rep = R.rep; S.stat.kills++; if (rep) rep.wins++;
  const rec = S.nodes[n.id] || (S.nodes[n.id] = { k: 0, c: 0 }), rematch = e.kind !== 'normal' && rec.c;
  let xpMul = 1 + ed.xp + (D.P.xpPct || 0) / 100 + (S.xpT > S.tick ? 0.10 : 0);
  if (rematch && e.kind === 'mini') xpMul += (D.P.miniXp || 0) / 100;
  let goldMul = 1 + (D.P.goldPct || 0) / 100; if (rematch && D.P.bossGold) goldMul += D.P.bossGold / 100;
  if (elite && D.P.eliteLoot) goldMul += D.P.eliteLoot / 100;
  const repeat = rematch && !chal ? 0.35 : 1; // repeat boss kills give reduced base XP/gold so bosses are not the only farm
  const xp = Math.max(1, Math.round(f.st.xp * xpMul * repeat * (chal ? 1 : gapXp(S.lv - f.st.lv)))), gold = Math.round(f.st.gold * goldMul * repeat);
  gainXp(S, xp, ev); gainGold(S, gold);
  if (rep) { rep.xp += xp; rep.gold += gold; }
  if (ev) ev.push({ k: 'reward', xp, gold });
  // research (kept across Revisions)
  const add = Math.round(100 * (1 + (D.P.researchPct || 0) / 100)); let mile = false;
  for (const id of e.form ? [e.id, e.base] : [e.id]) { const r = resOf(S, id), b = r.n; r.n += add; r.k++; const marks = e.kind === 'normal' ? [1000, 2500, 5000, 10000] : [100, 300, 500, 1000]; for (const m of marks) if (b < m && r.n >= m) { mile = true; if (ev) ev.push({ k: 'research', id, m: m / 100 }); } }
  S.kills[e.id] = (S.kills[e.id] || 0) + 1; if (rep) rep.kills[e.id] = (rep.kills[e.id] || 0) + 1;
  // loot: fixed roll order
  const mat = 'mat_' + MATS[e.r - 1];
  if (e.kind === 'normal') {
    if (rngNext(rs, 'l') < DROPS.material * (elite && D.P.eliteLoot ? 1.1 : 1)) { gainMat(S, mat, 1); if (rep) rep.mats[mat] = (rep.mats[mat] || 0) + 1; if (ev) ev.push({ k: 'mat', id: mat, n: 1 }); }
    const pr = rngNext(rs, 'l'), pt = rngNext(rs, 'l');
    if (pr < DROPS.potion) { const id = (pt < 0.5 ? 'potion_hp_' : 'potion_mp_') + (e.r >= 5 ? 'm' : 's'); addStack(S, id, 1); if (rep) rep.mats[id] = (rep.mats[id] || 0) + 1; if (ev) ev.push({ k: 'mat', id, n: 1 }); }
    const tc = pityChance(S, e.id, D), tr = rngNext(rs, 'l'); let gotTarget = false;
    if (tr < tc) { S.pity[e.id] = 0; gotTarget = true; dropGear(S, e.target, { elite }, ev); } else S.pity[e.id] = (S.pity[e.id] || 0) + 1;
    const gc = DROPS.gear + (elite ? DROPS.eliteGear + (D.P.eliteLoot ? 0.012 : 0) : 0), gr = rngNext(rs, 'l'), gk = rngInt(rs, 'l', GEAR_TYPES.length);
    if (gr < gc) { const b = 'r0' + e.r + '_' + GEAR_TYPES[gk]; dropGear(S, b, { elite }, ev); if (b === e.target && !gotTarget) S.pity[e.id] = 0; }
  } else if (chal) onChallenge(S, R, ev);
  else {
    const mn = 1 + rngInt(rs, 'l', 3); gainMat(S, mat, mn); if (ev) ev.push({ k: 'mat', id: mat, n: mn });
    if (!rec.c) dropGear(S, e.drops[rngInt(rs, 'l', 3)] || BOSSDROP(e), { min: 2 }, ev);
    else {
      const key = e.form ? e.base : e.id, p = (S.pity[key] || 0) + 1, r = rngNext(rs, 'l'), which = rngInt(rs, 'l', 3);
      if (p >= DROPS.bossPity) { S.pity[key] = 0; dropGear(S, BOSSDROP(e, which), { min: 2 }, ev); for (const q of active(S)) if (q.t === 'epic' && e.r === 7) S.quests[q.id].n = 1; }
      else { S.pity[key] = p; if (r < DROPS.bossGear) dropGear(S, BOSSDROP(e, which), { min: 1 }, ev); }
    }
  }
  if (!chal) {
    rec.k++;
    if (!rec.c && rec.k >= needFor(S, n.id)) { rec.c = 1; if (ev) ev.push({ k: 'clear', node: n.id }); if (n.kind !== 'normal') bossFirst(S, R, n, e, ev); }
  }
  // quests
  const style = D.style;
  for (const q of active(S)) {
    const s = S.quests[q.id];
    if (q.t === 'kill' && q.e === e.id) s.n++;
    else if (q.t === 'styles') { if (!(s.set || (s.set = [])).includes(style)) { s.set.push(style); s.n = s.set.length; } }
    else if (q.t === 'rematch' && q.e === e.id && rematch) s.n = 2;
    else if (q.t === 'shockboss' && e.kind !== 'normal' && f.shockKill) s.n = 1;
    else if (q.t === 'namesink' && q.e === e.id && rematch) s.b = 1;
  }
  if (mile || e.kind !== 'normal') checkAch(S, ev);
}
const MATS = ['road_herbs', 'ash_essence', 'bog_resin', 'frost_shard', 'storm_coil', 'echo_dust', 'mirror_splinter', 'archive_ink'];
const BOSSDROP = (e, i) => (e.form ? ENEMY[e.base] : e).drops[i || 0];

function bossFirst(S, R, n, e, ev) {
  const pid = 'page_r0' + n.r + (n.kind === 'mini' ? '_f' : '_c');
  if (!S.pages[pid]) { S.pages[pid] = 1; if (!S.coll.pages[pid]) S.coll.pages[pid] = S.ed; S.newPages.push(pid); if (ev) ev.push({ k: 'page', id: pid }); }
  if (n.kind === 'main') {
    S.bossSp++; if (ev) ev.push({ k: 'sp' });
    if (n.r === 1 && S.ed >= 2) S.nodes.r02_a = Object.assign({ k: 0 }, S.nodes.r02_a, { c: 1 }); // remembered road
    if (n.r === 8) { S.fin = 1; S.edDone[Math.min(4, S.ed) - 1] = S.edDone[Math.min(4, S.ed) - 1] || Date.now(); if (S.ed >= 4 && !S.dustEd[3]) { S.dustEd[3] = 1; S.dust += 40; } if (ev) ev.push({ k: 'final', ed: S.ed }); }
  }
}
function onChallenge(S, R, ev) {
  const f = R.f, c = S.chal[R.chal] || (S.chal[R.chal] = { wins: 0, d: [null, null, null] }), time = Math.round((S.tick - f.t0) / TPS * 10) / 10, first = !c.d[R.diff];
  c.wins++; const b = c.d[R.diff];
  if (first) c.d[R.diff] = { t: time, st: R.D.style, n: 1 }; else { b.n++; if (time < b.t) { b.t = time; b.st = R.D.style; } }
  let dust = 0; const g = S.chalEd[R.chal];
  if (!g) { S.chalEd[R.chal] = 1; dust = 4; } else { S.chalRep++; if (S.chalRep >= 5) { S.chalRep = 0; dust = 1; } }
  S.dust += dust; const e = ENEMY[f.id];
  if (first && R.diff > 0) { const it = dropGear(S, 'r08_' + ['blade', 'body', 'ring', 'staff', 'bow', 'charm'][rngInt(S.rng, 'l', 6)], { min: 3 }, ev); R.bestGear = it.b; const cc = c.d[R.diff]; cc.g = it.b; cc.gq = it.q; }
  else if (rngNext(S.rng, 'l') < 0.35) dropGear(S, 'r08_' + GEAR_TYPES[rngInt(S.rng, 'l', 11)], { min: 2 }, ev);
  gainMat(S, 'mat_archive_ink', 2);
  if (ev) ev.push({ k: 'chal', dust, time, first, e: e.id });
}
export function onLose(S, R, ev) { S.stat.deaths++; if (R.rep) R.rep.losses++; }

// ---------- quests
export function active(S) { const o = []; for (const id in S.quests) { const s = S.quests[id]; if (s.a && !s.c && !QUEST[id].main) o.push(QUEST[id]); } return o; }
export function questOpen(S, q) { return S.nodes['r0' + q.r + '_a'] !== undefined ? true : q.r === 1 || !!(S.nodes['r0' + (q.r - 1) + '_f'] && S.nodes['r0' + (q.r - 1) + '_f'].c); }
export function questProgress(S, q) { // {n, of, done}
  const s = S.quests[q.id] || {};
  if (q.main) { const n = q.steps.filter(id => S.nodes[id] && S.nodes[id].c).length; return { n, of: 3, done: n >= 3 }; }
  if (q.t === 'research') { const n = Math.min(q.n, Math.floor((S.res[q.e] ? S.res[q.e].n : 0) / 100)); return { n, of: q.n, done: n >= q.n }; }
  if (q.t === 'matup') { const n = Math.min(q.n, s.n || 0), up = s.up || 0; return { n: n + up, of: q.n + 1, done: n >= q.n && up >= 1 }; }
  if (q.t === 'namesink') { const n = Math.min(q.n, s.n || 0), b = s.b || 0; return { n: n + b, of: q.n + 1, done: n >= q.n && b >= 1 }; }
  if (q.t === 'rematch') return { n: s.n === 2 ? 1 : 0, of: 1, done: s.n === 2 };
  const n = Math.min(q.n, s.n || 0); return { n, of: q.n, done: n >= q.n };
}
export const questReward = (S, q) => {
  const e = enemyAt(q.r, 3), T = q.main ? QUEST_REWARD.main : q.k === 3 ? QUEST_REWARD.third : QUEST_REWARD.norm, B = REG[q.r - 1];
  return { xp: B[0] * T.xp, gold: B[1] * T.gold, mat: T.mat ? { id: 'mat_' + MATS[e.r - 1], n: T.mat } : null, gear: q.id === 'main_r01' };
};
const REG = [[12, 6], [27, 13], [50, 24], [83, 38], [120, 57], [170, 80], [230, 110], [310, 145]];
export function claimQuest(S, id, ev) {
  const q = QUEST[id], s = S.quests[id] || (q.main ? (S.quests[id] = { a: 1, n: 0, c: 0 }) : null);
  if (!s || s.c || !questProgress(S, q).done) return false;
  s.c = 1; S.qlog[id] = S.ed; const w = questReward(S, q); gainGold(S, w.gold); if (w.xp) gainXp(S, w.xp, ev);
  if (w.mat) addStack(S, w.mat.id, w.mat.n);
  if (w.gear) { const b = 'r01_' + styleOf(S); addItem(S, makeItem(S, b, 2, rollImprint(S, b, 4)), ev); }
  return w;
}
export function questUpgraded(S, rank) { for (const q of active(S)) if (q.t === 'matup' && rank >= q.rank) S.quests[q.id].up = 1; }

// ---------- achievements
export function achProgress(S, a) {
  const res = (id, n) => !!S.res[id] && S.res[id].n >= n;
  switch (a.t) {
    case 'boss': return [S.coll.pages['page_r0' + a.r + '_c'] ? 1 : 0, 1];
    case 'res100': return [Math.min(a.n, NORMALS.filter(e => res(e.id, 10000)).length), a.n];
    case 'minis10': return [MINIS.filter(e => res(e.id, 1000)).length, 8];
    case 'mains10': return [MAINS.filter(e => res(e.id, 1000)).length, 8];
    case 'mastery': return [Math.min(a.n, S.mastMax[a.m]), a.n];
    case 'branch': return [Math.max(0, ...BRANCHES.map(b => TREE.filter(n => n.b === b && S.tree[n.id]).length)), 10];
    case 'branches': return [BRANCHES.filter(b => S.tree[b + '1']).length, 9];
    case 'gear': return [Math.min(a.n, Object.keys(S.coll.gear).length), a.n];
    case 'imprint': return [Math.min(a.n, Object.keys(S.coll.imp).length), a.n];
    case 'legendary': return [Object.values(S.coll.gear).some(g => g.q === 4) ? 1 : 0, 1];
    case 'plus5': return [Object.values(S.coll.gear).some(g => g.k >= 5) ? 1 : 0, 1];
    case 'edition': return [S.edDone[a.ed - 1] ? 1 : 0, 1];
    case 'meta': return [MEMORY.filter(m => S.mem[m.id]).length, 12];
    case 'chal': return [Math.min(a.n, Object.values(S.chal).filter(c => c.d[a.d]).length), a.n];
    case 'all': return [NORMALS.filter(e => S.kills[e.id]).length + (S.kills.r08_archivist_unbound ? 1 : 0) + Object.keys(S.coll.gear).length, a.n];
  }
  return [0, 1];
}
export function checkAch(S, ev) {
  for (const a of ACHIEVEMENTS) if (!S.ach[a.id]) { const [n, of] = achProgress(S, a); if (n >= of) { S.ach[a.id] = { t: Date.now(), ed: S.ed }; if (ev) ev.push({ k: 'ach', id: a.id }); if (S.run && S.run.rep) S.run.rep.ach.push(a.id); } }
}

