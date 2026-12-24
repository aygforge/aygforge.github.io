// Deterministic 20 Hz combat state machine. Everything it needs lives in the save object S,
// so a reload resumes the same fight and the offline runner uses exactly this code.
// Quiet spans are skipped event-to-event; all regen is integer milli-units so a skip of n ticks equals n single ticks.
import { TPS, MU, STYLES, MOVE, FLOW, STATUS, CAPS, REGION_BASE, TYPE_MUL, BOSS_MUL, TUNE, CAMP, QUIVER, BAG, EARLY, early, gapOut, gapIn } from '../data/balance.js';
import { ENEMY, MUTATIONS, MUTATION_IDS, ELITE, editionOf, CHALLENGES, CHAL_DIFF, enemyAt } from '../data/enemies.js';
import { SKILL } from '../data/skills.js';
import { NODE, BOON } from '../data/world.js';
import { CONSUMABLE, ARROWS, HP_POTS, MP_POTS } from '../data/gear.js';
import { rngNext, rngInt, rngWeighted } from './rng.js';
import { derive, researchBonus, skillUsable } from './stats.js';
import { onWin, onLose, onAction, seeEnemy } from './progress.js';

export const secs = (s) => Math.round(s * TPS);
const minI = (a, b) => (a < b ? a : b);
const isPhys = (el) => el === 'phys';

export function enemyStats(S, id, o) { // o: {mut, elite, chal, diff, node, lv}
  const e = ENEMY[id], ed = editionOf(S.ed);
  const chal = o.chal ? CHALLENGES.find(c => c.id === o.chal) : null;
  const B = REGION_BASE[chal ? 8 : e.r], tr = Object.assign({}, e.tr, chal ? chal.tr : null);
  let hp = B.hp * ed.hp, atk = B.atk * ed.atk, xp = B.xp, gold = B.gold, int;
  if (e.kind === 'normal') {
    const k = e.i - 1; hp *= TUNE.n.hp[e.r]; atk *= TUNE.n.atk[e.r]; hp *= TYPE_MUL.hp[k]; atk *= TYPE_MUL.dmg[k]; int = TYPE_MUL.int[k]; xp *= TYPE_MUL.xp[k]; gold *= TYPE_MUL.xp[k];
  } else { const m = BOSS_MUL[e.kind]; hp *= m.hp; atk *= m.atk; xp *= m.xp; gold *= m.xp; int = m.int; const u = Math.pow(TUNE[e.kind === 'mini' ? 'e' : 'f'][chal ? 8 : e.r], TUNE.edition[ed.n]); hp *= u; atk *= Math.pow(u, TUNE.atkPow); }
  if (e.kind === 'normal' && !chal) { const lv = o.lv || (o.node && NODE[o.node].lv) || 9; hp *= early(EARLY.hp, lv); atk *= early(EARLY.atk, lv); }
  if (chal) { const d = CHAL_DIFF[o.diff || 0]; hp *= chal.hp * d.hp; atk *= chal.atk * d.atk; }
  if (o.elite) { hp *= ELITE.hp; atk *= ELITE.atk; xp *= ELITE.xp; gold *= ELITE.gold; }
  const mu = o.mut ? MUTATIONS[o.mut] : {};
  int *= (tr.intMul || 1) * (1 - (mu.charge || 0)); atk *= tr.dmgMul || 1;
  if (mu.gold) gold *= 1 + mu.gold;
  return { hp: Math.round(hp), atk: Math.round(atk * 10) / 10, def: Math.round(B.def * (tr.defMul || 1)), res: Math.round(B.res * (tr.resMul || 1)), int, xp: Math.round(xp), gold: Math.round(gold), tr, r: chal ? 8 : e.r };
}

// Level of whatever stands at this place; the gap to the hero scales damage both ways and the XP it is worth.
export const enemyLv = (o) => (o.chal ? NODE.r08_f.lv + 3 * (o.diff || 0) : NODE[o.node].lv);
export function rollEncounter(S, R) {
  const n = NODE[R.node], ed = editionOf(S.ed);
  if (R.kind === 'chal') { const c = CHALLENGES.find(x => x.id === R.chal); return { id: c.e, chal: R.chal, diff: R.diff, mut: null, elite: false }; }
  if (n.kind !== 'normal') {
    const id = n.id === 'r08_f' ? ed.boss : R.boss;
    const mut = n.id === 'r08_f' && ed.bossMut ? MUTATION_IDS[rngInt(S.rng, 'e', MUTATION_IDS.length)] : null;
    return { id, mut, elite: false };
  }
  const id = enemyAt(n.r, n.spawn[rngWeighted(S.rng, 'e', n.spawn.map(x => x[1]))][0]).id; // only the shares of the stop decide who comes
  const elite = n.s === 'd' && ed.elite > 0 && rngNext(S.rng, 'e') < ed.elite;
  const mut = ed.mut > 0 && rngNext(S.rng, 'e') < ed.mut ? MUTATION_IDS[rngInt(S.rng, 'e', MUTATION_IDS.length)] : null;
  return { id, mut, elite };
}

function startFight(S, R, ev) {
  const o = R.next || rollEncounter(S, R); R.next = null;
  const st = enemyStats(S, o.id, { ...o, lv: enemyLv({ chal: o.chal, diff: o.diff, node: S.run.node }) }), e = ENEMY[o.id], t = S.tick, boss = e.kind !== 'normal';
  R.D = derive(S); st.lv = enemyLv({ chal: o.chal, diff: o.diff, node: R.node });
  const hpM = st.hp * MU, mu = o.mut ? MUTATIONS[o.mut] : {};
  R.f = {
    t0: t, id: o.id, o, boss, st, rb: researchBonus(S, o.id),
    h: { act: null, x: 0, cds: [0, 0, 0], ward: 0, wardT: 0, sts: {}, melee: 0, shot: 0, spell: 0, hits: 0, flowT: 0, evT: 0, evV: 0, unT: 0, dodged: 0, retT: 0, back: 0, iceT: 0, everT: t, clean: 0, unbroken: 0, silT: 0 },
    e: { act: null, hp: hpM, max: hpM, x: MOVE.start * MU, ward: 0, wardT: 0, sts: {}, phase: 0, spT: t + secs(boss ? 4 : 3), cyc: 0, n: 0, guardT: 0, guardV: 0, vulnT: 0, refT: 0, refV: 0, stagT: 0, last: null, res: null, charge: 0, copy: null, pulT: st.tr.pulse ? t + secs(st.tr.pulse.every) : 0 },
    q: [], dealt: 0, taken: 0, lastHit: null, shockKill: false,
  };
  const E = R.f.e;
  if (mu.ward) { E.ward = Math.round(hpM * mu.ward); E.wardT = 1e12; }
  if (st.tr.wardPhase) { E.ward = Math.round(hpM * st.tr.wardPhase); E.wardT = 1e12; }
  if (st.tr.shift) E.res = st.tr.shift[0];
  R.phase = 'fight';
  seeEnemy(S, o.id);
  if (ev) ev.push({ k: 'start', id: o.id, mut: o.mut, elite: o.elite });
}

// ---------- time control
export function advance(S, n, ev) {
  const R = S.run; if (!R) { idleRegen(S, n); return n; }
  if (R.paused) return n;
  const end = S.tick + n;
  while (S.tick < end) {
    if (R.phase === 'stop' || R.phase === 'done') { idleRegen(S, end - S.tick); S.tick = end; break; } // back in town
    const nx = Math.max(S.tick + 1, nextDue(S, R)), d = minI(nx, end) - S.tick;
    regen(S, R, d); S.tick += d; S.stat.ticks += d;
    if (S.tick >= nx) process(S, R, ev);
  }
  return n;
}
export function idleRegen(S, n) {
  const D = derive(S), v = S.vit;
  v.hp = minI(D.hp * MU, v.hp + D.tHp * n); v.mp = minI(D.mp * MU, v.mp + D.tMp * n); v.st = minI(D.st * MU, v.st + D.tSt * n);
}
function regen(S, R, n) {
  const D = R.D, v = S.vit;
  if (R.phase === 'fight') { v.hp = minI(D.hp * MU, v.hp + D.rHp * n); v.mp = minI(D.mp * MU, v.mp + D.rMp * n); v.st = minI(D.st * MU, v.st + D.rSt * n); }
  else if (R.phase === 'camp') { S.stat.camp = (S.stat.camp || 0) + n; v.hp = minI(D.hp * MU, v.hp + D.cHp * n); v.mp = minI(D.mp * MU, v.mp + D.cMp * n); v.st = minI(D.st * MU, v.st + D.cSt * n); }
  else if (R.phase !== 'dead') { v.mp = minI(D.mp * MU, v.mp + D.wMp * n); v.st = minI(D.st * MU, v.st + D.wSt * n); }
}
function nextDue(S, R) {
  if (R.phase !== 'fight') return R.until;
  const f = R.f, H = f.h, E = f.e, t = S.tick; let m = 1e15;
  if (!H.act || !E.act || H.back > t) return t + 1;
  for (const a of [H.act, E.act]) m = minI(m, a.k < a.hits.length ? a.hits[a.k] : a.end);
  for (const p of f.q) m = minI(m, p.at);
  for (const o of [H.sts, E.sts]) for (const k in o) if (o[k].next) m = minI(m, o[k].next);
  if (E.pulT) m = minI(m, E.pulT);
  const v = S.vit, D = R.D;
  if (S.potT > t && potionWant(S, R)) m = minI(m, S.potT);
  if (D.P.everlight && H.everT > t && v.hp < 0.6 * D.hp * MU) m = minI(m, H.everT);
  return m;
}

function process(S, R, ev) {
  const t = S.tick;
  switch (R.phase) {
    case 'walk': startFight(S, R, ev); return;
    case 'camp': endCamp(S, R, ev); return;
    case 'win':
      if (R.kind !== 'farm') { R.phase = 'done'; return; }
      if (R.stop) { R.phase = 'stop'; return; }
      beginWalk(S, R, ev); return;
    case 'dead': {
      const D = R.D = derive(S); S.vit = { hp: Math.round(D.hp * MU * CAMP.wake), mp: Math.round(D.mp * MU * 0.5), st: D.st * MU }; R.hurt = 1;
      if (R.kind !== 'farm') { R.phase = 'done'; return; }
      if (R.loss >= FLOW.maxLoss) { R.stop = 'losses'; R.phase = 'stop'; return; }
      if (S.pol.fallback && S.pol.fallback !== R.node && S.nodes[S.pol.fallback]) { R.node = S.pol.fallback; R.target = null; }
      beginWalk(S, R, ev); return;
    }
    case 'fight': fight(S, R, ev);
  }
}
export function beginWalk(S, R, ev) {
  R.D = derive(S); R.f = null; R.phase = 'walk';
  const D = R.D, v = S.vit, hp = v.hp * 100 / (D.hp * MU), mp = v.mp * 100 / (D.mp * MU);
  const hurt = R.hurt; R.hurt = 0; if (hurt && R.off) return restAlone(S, R, CAMP.afterLoss);
  if (R.wins + R.losses > 0 || R.kind === 'farm') { const id = S.pol.hp && S.tick >= S.potT && hp < S.pol.thr && pickPotion(S, HP_POTS); if (id) { drink(S, R, id, ev); return beginWalk(S, R, ev); } }
  if (R.off && (hp < CAMP.rest || (D.style !== 'staff' && v.st * 100 < CAMP.tired * D.st * MU) || (D.style === 'staff' && mp < CAMP.lowMp && !(S.pol.mp && pickPotion(S, MP_POTS))))) return restAlone(S, R, CAMP.goal);
  walkOn(S, R, ev);
}
function walkOn(S, R, ev) {
  R.phase = 'walk'; R.until = S.tick + secs(FLOW.walk); if (!R.next) R.next = rollEncounter(S, R);
  if (ev) ev.push({ k: 'walk' });
}
// Nobody is there to press the button on an expedition, so only then does the apprentice rest unasked. While the game is open, camps are the player's call.
function restAlone(S, R, goal) { startCamp(S, R, goal, null); R.alone = 1; }
// A camp is a stop on the road: slow, free healing. goal = HP percent at which the hero gets up by themself.
export function startCamp(S, R, goal, ev) {
  const D = R.D = derive(S), v = S.vit, need = (to, have, rate) => Math.max(0, Math.ceil((to - have) / rate));
  R.f = null; R.alone = 0; R.phase = 'camp'; R.campT = S.tick;
  R.until = S.tick + Math.max(secs(CAMP.min), need(D.hp * MU * goal / 100, v.hp, D.cHp), need(D.mp * MU * minI(goal, D.style === 'staff' ? goal : CAMP.mpGoal) / 100, v.mp, D.cMp), need(D.st * MU * CAMP.mpGoal / 100, v.st, D.cSt));
  if (ev) ev.push({ k: 'camp' });
}
export function endCamp(S, R, ev) { R.alone = 0; R.D = derive(S); if (ev) ev.push({ k: 'campend' }); walkOn(S, R, ev); }

// ---------- fight
const has = (o, k, t) => !!o.sts[k] && o.sts[k].until > t;
function applyStatus(S, R, side, st, dmg, stacks, ev) { // side: who receives it
  const f = R.f, t = S.tick, D = R.D, c = STATUS[st], T = side === 'e' ? f.e : f.h;
  let dur = c.dur;
  if (side === 'h') {
    if (st === 'poison') dur *= 1 - ((D.P.poisonDur || 0)) / 100;
    if (st === 'curse') { if (D.P.cleanse && !f.h.clean) { f.h.clean = 1; if (ev) ev.push({ k: 'cleanse' }); return; } dur *= 1 - (D.P.curseDur || 0) / 100; }
    if (st === 'slow' && S.pages.page_r04_f) dur *= 1 - BOON.thaw;
  } else {
    if (c.dot && f.boss) dur *= STATUS.bossDot;
    if (st === 'slow') dur += D.P.slowDur || 0;
  }
  const until = t + secs(dur), cur = T.sts[st];
  if (c.dot) {
    const cap = c.cap + (st === 'poison' && side === 'e' ? D.P.poisonCap || 0 : 0);
    let pct = c.pct;
    if (side === 'e') pct *= 1 + ((st === 'burn' && D.P.burnPct) || (st === 'poison' && D.P.poisonPct) || 0) / 100;
    else if (st === 'burn') pct *= 1 - (D.P.burnTaken || 0) / 100;
    const v = Math.max(1, Math.round(dmg * MU * pct));
    const live = cur && cur.until > t;
    T.sts[st] = { n: minI(cap, (live ? cur.n : 0) + stacks), v: live ? Math.max(cur.v, v) : v, until, next: live ? cur.next : t + TPS };
  } else T.sts[st] = { n: c.hits || 1, until };
  if (ev) ev.push({ k: 'status', side, st, n: T.sts[st].n });
  if (side === 'e' && st === 'slow' && D.P.iceShell && t >= f.h.iceT) { f.h.iceT = t + secs(8); giveWard(S, R, D.P.iceShell, ev); }
}
function dots(S, R, side, ev) {
  const f = R.f, t = S.tick, T = side === 'e' ? f.e : f.h;
  for (const st of ['bleed', 'burn', 'poison']) {
    const s = T.sts[st]; if (!s) continue;
    if (t >= s.next && s.next <= s.until) {
      const d = s.v * s.n;
      if (side === 'e') { hurtEnemy(f, d); f.lastSt = st; } else { S.vit.hp -= heroWard(S, R, d); f.lastHit = { st, d: Math.round(d / MU) }; f.taken += d; lethalGuard(S, R, ev); }
      if (ev) ev.push({ k: 'dot', side, st, d: Math.max(1, Math.round(d / MU)) });
      s.next += TPS;
    }
    if (s.until < s.next || s.until <= t) delete T.sts[st];
  }
}
function hurtEnemy(f, d) { const E = f.e; if (E.ward > 0) { const a = minI(E.ward, d); E.ward -= a; d -= a; } d = Math.round(d); E.hp -= d; f.dealt += d; }
function heroWard(S, R, d) { const H = R.f.h; if (H.ward > 0 && H.wardT > S.tick) { const a = minI(H.ward, d); H.ward -= a; return d - a; } H.ward = 0; return d; }
export function giveWard(S, R, pct, ev) {
  const D = R.D, H = R.f.h, w = Math.round(D.hp * MU * pct / 100 * (1 + (D.P.wardPct || 0) / 100));
  H.ward = Math.max(H.wardT > S.tick ? H.ward : 0, w); H.wardT = S.tick + secs(FLOW.wardDur);
  if (ev) ev.push({ k: 'ward', side: 'h', d: Math.round(w / MU) });
}
function healHero(S, R, milli, ev, src) {
  const D = R.D, v = S.vit; if (milli <= 0) return;
  if (D.P.grace && v.hp < 0.3 * D.hp * MU) milli *= 1 + D.P.grace / 100;
  milli = Math.round(milli); const b = v.hp; v.hp = minI(D.hp * MU, v.hp + milli);
  const got = Math.round((v.hp - b) / MU); if (ev && got > 0) ev.push({ k: 'heal', side: 'h', d: got, src });
}
function lethalGuard(S, R, ev) {
  if (S.vit.hp > 0) return;
  if (R.D.P.unbroken && !R.f.h.unbroken) { R.f.h.unbroken = 1; S.vit.hp = MU; if (ev) ev.push({ k: 'unbroken' }); }
}

function heroHit(S, R, p, ev) {
  const f = R.f, H = f.h, E = f.e, D = R.D, P = D.P, t = S.tick, e = ENEMY[f.id], tr = f.st.tr, rs = S.rng;
  const sk = p.sk ? SKILL[p.sk] : null;
  if (tr.evade && rngNext(rs, 'c') * 100 < tr.evade) { H.hits = 0; if (ev) ev.push({ k: 'miss', side: 'e' }); return; }
  let add = D.dmg + f.rb;
  const spell = p.spell, melee = D.style === 'blade' && !spell, bow = D.style === 'bow' && !spell;
  const hpPct = S.vit.hp / (D.hp * MU), slowed = has(E, 'slow', t), shocked = has(E, 'shock', t), burning = has(E, 'burn', t), cursed = has(E, 'curse', t);
  if (melee) { if (P.third && p.nth % 3 === 0) add += P.third; if (P.oath && hpPct > 0.75) add += P.oath; if (P.meleeCurse && cursed) add += P.meleeCurse; }
  if (bow) { if (P.fourth && p.nth % 4 === 0) add += P.fourth; if (P.bowVsSlow && slowed) add += P.bowVsSlow; }
  if (spell) { add += P.spellPct || 0; if (P.vsShockSpell && shocked) add += P.vsShockSpell; if (sk && sk.summon) add += P.summonPct || 0; }
  if (P.vsBurn && burning) add += P.vsBurn;
  if (P.vsShock && shocked) add += P.vsShock;
  if (P.twoElem && burning + slowed + shocked + has(E, 'poison', t) >= 2) add += P.twoElem;
  if (f.boss && P.bossDmg) add += P.bossDmg;
  if (P.unboundDmg && f.id === 'r08_archivist_unbound') add += P.unboundDmg;
  if (f.o.elite && P.eliteDmg) add += P.eliteDmg;
  const hWard = H.ward > 0 && H.wardT > t, eWard = E.ward > 0;
  if (sk && sk.vsWard && (hWard || eWard)) add += sk.vsWard;
  if (has(H, 'curse', t)) add -= STATUS.curse.pct * 100;
  const el = p.el, w = e.weak.includes(el), r = (E.res ? E.res === el : e.res.includes(el));
  const cls = isPhys(el) ? 'phys' : 'mag';
  let def = cls === 'phys' ? f.st.def : f.st.res;
  if (bow && P.pierce) def *= 1 - P.pierce / 100;
  if (p.am && cls === 'phys' && CONSUMABLE[p.am].pierce) def *= 1 - CONSUMABLE[p.am].pierce / 100;
  let crit = false; const cc = minI(CAPS.crit, D.crit + (slowed ? P.critSlow || 0 : 0));
  if (rngNext(rs, 'c') * 100 < cc) crit = true;
  let base = D.base * gapOut(D.L - f.st.lv); const am = p.am ? CONSUMABLE[p.am] : null; if (am && am.vs && e.tags.some(x => am.vs.includes(x))) base *= 1 + am.bonus / 100;
  let d = base * p.m * Math.max(0.1, 1 + add / 100) * (crit ? D.critDmg : 1) * (w ? 1.25 : r ? 0.75 : 1) * Math.max(1 - CAPS.mitigation, 100 / (100 + def));
  if (tr.adapt) { if (E.last === cls) d *= 1 - tr.adapt; E.last = cls; }
  if (shocked) { d *= 1 + STATUS.shock.pct; if (--E.sts.shock.n <= 0) delete E.sts.shock; }
  if (E.guardT > t) d *= 1 - E.guardV;
  if (E.vulnT > t) d *= 1 + (tr.guardBreak || 0);
  let blocked = false; if (tr.block && cls === 'phys' && rngNext(rs, 'c') * 100 < tr.block) { d *= 0.5; blocked = true; }
  d *= 0.95 + rngNext(rs, 'c') * 0.1;
  d = Math.max(1, Math.round(d));
  let left = d * MU, wardHit = 0;
  if (eWard) {
    const k = 1 + (P.vsWard && D.style === 'blade' ? P.vsWard : 0) / 100, a = minI(E.ward, Math.round(left * k)); E.ward -= a; wardHit = a; left -= Math.round(a / k);
    if (E.ward <= 0) { E.ward = 0; if (ev) ev.push({ k: 'wardbreak' }); if (tr.guardBreak) { E.vulnT = t + secs(3); stagger(S, R, ev); } }
  }
  E.hp -= left; f.dealt += d * MU; f.lastEl = el; f.lastSt = null; H.hits++;
  if (ev) ev.push({ k: 'hit', side: 'e', d, crit, el, sk: p.sk, weak: w, res: r, blocked, echo: p.echo, ward: wardHit > 0 && left <= 0 });
  if (p.mx) { onAction(S, D.style, p.mx, ev); p.mx = 0; }
  const leech = (P.leech || 0) + (sk && sk.leech ? sk.leech : 0); if (leech) healHero(S, R, d * MU * leech / 100, ev, 'leech');
  if (E.act && E.act.sp && E.act.sp.t === 'heal') { E.act.taken = (E.act.taken || 0) + d * MU; if (E.act.taken >= 0.05 * E.max) breakCast(S, R, ev); }
  if (E.refT > t) { const rf = Math.round(d * MU * E.refV); S.vit.hp -= heroWard(S, R, rf); f.lastHit = { sp: 'reflect', d: Math.round(rf / MU) }; f.taken += rf; if (ev) ev.push({ k: 'hit', side: 'h', d: Math.round(rf / MU), el: 'arcane', reflect: true }); lethalGuard(S, R, ev); }
  if (E.hp <= 0) return;
  if (!p.echo) {
    if (sk && sk.hit) for (const [st, n] of sk.hit) applyStatus(S, R, 'e', st, d, n, ev);
    for (const st of ['burn', 'slow', 'poison', 'shock', 'curse']) { let ch = D.procs[st] + (st === 'slow' && bow ? P.pin || 0 : 0); if (ch > 0 && rngNext(rs, 'c') * 100 < ch) applyStatus(S, R, 'e', st, d, 1, ev); }
    if (am && am.hit && rngNext(rs, 'c') * 100 < am.hit[1]) applyStatus(S, R, 'e', am.hit[0], d, 1, ev);
    if (melee && P.meleeBleed && rngNext(rs, 'c') * 100 < P.meleeBleed) applyStatus(S, R, 'e', 'bleed', d, 1, ev);
  }
  if (E.act && E.act.cast && !E.act.delayed) {
    let dl = 0; if (sk && sk.delay) dl = sk.delay; if (crit && bow && P.critDelay) dl = Math.max(dl, P.critDelay);
    if (crit && P.silence && t >= H.silT && dl === 0) { dl = P.silence; H.silT = t + secs(5); }
    if (dl) delayCast(S, R, dl, ev);
  }
  if (P.flow && H.hits % 10 === 0) { H.flowT = t + secs(6); if (ev) ev.push({ k: 'buff', st: 'flow' }); }
  phaseCheck(S, R, ev);
}
function delayCast(S, R, dl, ev) {
  const E = R.f.e, a = E.act; if (a.sp.t === 'heal') { breakCast(S, R, ev); return; }
  a.delayed = 1; for (let i = a.k; i < a.hits.length; i++) a.hits[i] += secs(dl); a.end += secs(dl);
  if (ev) ev.push({ k: 'delay' });
}
function breakCast(S, R, ev) { const E = R.f.e; E.act = { k: 0, hits: [], t0: S.tick, end: S.tick + secs(0.6), idle: 1 }; if (ev) ev.push({ k: 'interrupt' }); }
function stagger(S, R, ev) {
  const f = R.f, E = f.e, t = S.tick; if (t < E.stagT) return; E.stagT = t + secs(STATUS.staggerImmune);
  const d = secs(f.boss ? STATUS.bossStagger : STATUS.stun); if (E.act) { for (let i = E.act.k; i < E.act.hits.length; i++) E.act.hits[i] += d; E.act.end += d; }
  if (ev) ev.push({ k: 'stagger' });
}
function phaseCheck(S, R, ev) {
  const f = R.f, E = f.e; if (!f.boss) return; const p = E.hp / E.max, ph = p <= 0.30 ? 2 : p <= 0.65 ? 1 : 0;
  while (E.phase < ph) {
    E.phase++; const tr = f.st.tr; if (ev) ev.push({ k: 'phase', n: E.phase });
    if (E.phase === 1 && tr.ward65) { E.ward = Math.round(E.max * tr.ward65); E.wardT = 1e12; }
    if (tr.wardPhase) E.ward = Math.round(E.max * tr.wardPhase);
    if (E.phase === 2 && tr.curse30) applyStatus(S, R, 'h', 'curse', 0, 1, ev);
    if (tr.shift) E.res = tr.shift[E.phase];
  }
}

function enemyHit(S, R, p, ev) {
  const f = R.f, H = f.h, E = f.e, D = R.D, P = D.P, t = S.tick, tr = f.st.tr, rs = S.rng;
  if (!p.ranged && H.x + (ENEMY[f.id].rng + 0.8) * MU < E.x) { if (ev) ev.push({ k: 'miss', side: 'h', far: 1 }); return; }
  const ev0 = minI(CAPS.evade, D.evade + (H.evT > t ? H.evV : 0) + (H.unT > t ? P.untouch : 0));
  if (ev0 > 0 && rngNext(rs, 'c') * 100 < ev0) { if (P.untouch && !H.dodged) { H.dodged = 1; H.unT = t + secs(3); } if (ev) ev.push({ k: 'miss', side: 'h' }); return; }
  const phys = isPhys(p.el); let blocked = false, raw = f.st.atk * p.m;
  if (has(E, 'curse', t)) raw *= 1 - STATUS.curse.pct;
  if (phys && D.block > 0 && rngNext(rs, 'c') * 100 < D.block) {
    blocked = true;
    if (P.thorns) { const th = Math.round(minI(raw * P.thorns / 100, D.pow) * MU); E.hp -= th; f.dealt += th; if (ev) ev.push({ k: 'hit', side: 'e', d: Math.max(1, Math.round(th / MU)), el: 'phys', thorns: 1 }); }
  }
  let def = phys ? D.def : D.res; if (phys && P.lastStand && S.vit.hp < 0.25 * D.hp * MU) def *= 1 + P.lastStand / 100;
  let crit = false; if (tr.crit && rngNext(rs, 'c') * 100 < tr.crit) crit = true;
  let d = raw * gapIn(D.L - f.st.lv) * (crit ? 1.5 : 1) * (blocked ? 0.5 : 1) * Math.max(1 - CAPS.mitigation, 100 / (100 + def));
  if (has(H, 'shock', t)) { d *= 1 + STATUS.shock.pct * (S.pages.page_r05_f ? 1 - BOON.ground : 1); if (--H.sts.shock.n <= 0) delete H.sts.shock; }
  d *= 0.95 + rngNext(rs, 'c') * 0.1; d = Math.max(1, Math.round(d)); let m = d * MU;
  if (P.manaWard) { let a = Math.floor(m * P.manaWard / 100); a = minI(a, S.vit.mp * 2); a -= a % 2; S.vit.mp -= a / 2; m -= a; }
  m = heroWard(S, R, m); S.vit.hp -= m; f.taken += d * MU; f.lastHit = { sp: p.sp || 'basic', el: p.el, d };
  if (ev) ev.push({ k: 'hit', side: 'h', d, crit, el: p.el, blocked, sp: p.sp, ward: m <= 0 });
  lethalGuard(S, R, ev);
  const ls = (f.o.mut && MUTATIONS[f.o.mut].lifesteal) || 0; if (ls) { E.hp = minI(E.max, E.hp + Math.round(d * MU * ls)); if (ev) ev.push({ k: 'heal', side: 'e', d: Math.round(d * ls) }); }
  if (tr.manaDrain) { const a = minI(S.vit.mp, minI(tr.manaDrain * MU, Math.round(D.mp * MU * 0.08))); S.vit.mp -= a; if (ev && a) ev.push({ k: 'drain', d: Math.round(a / MU) }); }
  if (S.vit.hp <= 0) return;
  const list = p.hit || []; for (const h of list) if (h.ch >= 1 || rngNext(rs, 'c') < h.ch) applyStatus(S, R, 'h', h.st, d, h.n, ev);
  const mh = f.o.mut && MUTATIONS[f.o.mut].hit; if (mh) for (const h of mh) if (rngNext(rs, 'c') < h.ch) applyStatus(S, R, 'h', h.st, d, h.n, ev);
}

// ---------- hero decisions
export function skillCost(D, sk) {
  const c = Object.assign({}, sk.cost);
  if (c.mp) { if (sk.id === 'A01' && D.P.blastMp) c.mp = Math.max(1, c.mp - D.P.blastMp); c.mp = Math.max(1, Math.round(c.mp * D.mpK * (1 - (D.P.mpCost || 0) / 100) * 10) / 10); }
  return c;
}
export function skillCd(D, sk, slot) { let c = sk.cd; if (sk.kind === 'heal') c *= 1 - (D.P.healCd || 0) / 100; if (slot === 0) c *= 1 - (D.P.slot1Cd || 0) / 100; return c; }
export function chargeTicks(S, R) {
  const D = R.D, H = R.f.h, t = S.tick;
  const haste = minI(CAPS.haste, D.haste + (H.flowT > t ? D.P.flow : 0) + (S.momT > t && D.P.momentum ? D.P.momentum : 0));
  let c = STYLES[D.style].charge * D.charge / (1 + haste / 100);
  if (has(H, 'slow', t)) c /= 1 - STATUS.slow.pct;
  if (R.f.o.mut === 'hollow') c *= 1.1;
  return Math.max(8, secs(c));
}
// ---------- arrows
export const arrowsLeft = (S) => ARROWS.reduce((a, id) => a + (S.items[id] || 0), 0);
// How much a plain shot with this arrow is worth against a foe, relative to its base damage. Also used by the estimates.
export function arrowWorth(id, e, st, res) {
  const c = CONSUMABLE[id], el = c.el || 'phys', r = res ? res === el : e.res.includes(el);
  return (c.el ? QUIVER.elem : 1) * (c.vs && e.tags.some(x => c.vs.includes(x)) ? 1 + c.bonus / 100 : 1) * (e.weak.includes(el) ? 1.25 : r ? 0.75 : 1) * Math.max(1 - CAPS.mitigation, 100 / (100 + (c.el ? st.res : st.def * (1 - (c.pierce || 0) / 100))));
}
// The player's choice first, then steel, then the cheapest. Left on automatic, a special arrow goes out only where it clearly beats steel.
export function pickArrow(S, e, st, n, res) {
  const has1 = (id) => (S.items[id] || 0) >= n, q = S.quiver;
  if (q && q !== 'auto' && has1(q)) return q;
  if (!q || q === 'auto') { let best = null, w = 0; for (const id of ARROWS) if (has1(id)) { const x = arrowWorth(id, e, st, res) / (id === 'arrow_steel' ? 1 : QUIVER.edge); if (x > w) { w = x; best = id; } } if (best && (w > arrowWorth('arrow_steel', e, st, res) || !has1('arrow_steel'))) return best; }
  if (has1('arrow_steel')) return 'arrow_steel'; let c = null; for (const id of ARROWS) if (has1(id) && (!c || CONSUMABLE[id].price < CONSUMABLE[c].price)) c = id; return c;
}
function takeArrows(S, R, n, ev) { // returns the arrow used or null; the fractional saver keeps consumption deterministic
  const D = R.D, f = R.f, id = pickArrow(S, ENEMY[f.id], f.st, n, f.e.res);
  if (id) {
    S.arF = (S.arF || 0) + Math.round(n * (100 - minI(60, D.P.arrowSave || 0))); const use = Math.floor(S.arF / 100); S.arF -= use * 100;
    S.items[id] -= use; S.stat.arrows += use; if (use) { const u = f.used || (f.used = {}); u[id] = (u[id] || 0) + use; }
  }
  const left = arrowsLeft(S), lvl = left === 0 ? 2 : left <= QUIVER.low ? 1 : 0;
  if (lvl > (R.qw || 0) && ev) ev.push({ k: 'arrows', n: left }); R.qw = lvl; return id;
}
export const spectralMp = (D) => Math.round(D.P.spectral * D.mpK); // grows with level like spell costs
function findArrows(S, f, ev) { // some arrows can be pulled out again after a win
  for (const id in f.used || {}) { S.arR = (S.arR || 0) + f.used[id] * QUIVER.back; const n = Math.floor(S.arR / 100); S.arR -= n * 100; if (n) { S.items[id] = minI(BAG.stack, (S.items[id] || 0) + n); if (ev) ev.push({ k: 'arrback', id, n }); } }
}
function payMp(S, R, mp, free) {
  if (free) return true; const c = Math.round(mp * MU), v = S.vit;
  if (v.mp >= c) { v.mp -= c; return true; }
  if (R.D.P.bloodPrice) { const hp = c * 2; if (v.hp - hp >= 0.2 * R.D.hp * MU) { v.hp -= hp; return true; } }
  return false;
}
const canMp = (S, R, mp, free) => free || S.vit.mp >= mp * MU || (R.D.P.bloodPrice && S.vit.hp - mp * 2 * MU >= 0.2 * R.D.hp * MU);
function heroChoose(S, R, ev) {
  const f = R.f, H = f.h, E = f.e, D = R.D, P = D.P, t = S.tick, st = STYLES[D.style], v = S.vit;
  const T = chargeTicks(S, R), wind = Math.round(T * 0.6), rec = Math.max(2, Math.round((T - wind) * (1 - (P.recovery || 0) / 100)));
  const slots = R.slots;
  for (let i = 0; i < slots; i++) {
    const id = S.bar[i]; if (!id || H.cds[i] > t || !skillUsable(S, id, D.style)) continue;
    const sk = SKILL[id];
    if (sk.kind === 'heal' && v.hp >= 0.7 * D.hp * MU) continue;
    if ((sk.ward || 0) >= 20 && H.ward > 0 && H.wardT > t) continue;
    const c = skillCost(D, sk), isSpell = !!sk.cost.mp, free = isSpell && P.fifthFree && (H.spell + 1) % 5 === 0;
    if (c.st && v.st < c.st * MU) continue;
    if (c.mp && !canMp(S, R, c.mp, free)) continue;
    let ammo = null, extraMp = 0;
    if (c.ar) { const have = !!pickArrow(S, ENEMY[f.id], f.st, c.ar, E.res); if (!have) { if (P.spectral && v.mp >= c.ar * spectralMp(D) * MU) extraMp = c.ar * spectralMp(D); else continue; } }
    if (c.st) v.st -= c.st * MU; if (c.mp) payMp(S, R, c.mp, free);
    if (c.ar) { if (extraMp) { v.mp -= extraMp * MU; ammo = 'spectral'; } else ammo = takeArrows(S, R, c.ar, ev); }
    H.cds[i] = t + wind + secs(skillCd(D, sk, i)); if (isSpell) H.spell++;
    const n = sk.shots || 1, hits = []; for (let k = 0; k < n; k++) hits.push(t + wind + k * 3);
    H.act = { kind: 'skill', sk: id, t0: t, hits, k: 0, end: hits[n - 1] + rec, ammo, w: wind, spell: isSpell };
    E.copy = tr0(f).mimic && sk.m ? { m: minI(1.7, sk.m * tr0(f).mimic), el: sk.el } : E.copy;
    if (ev) ev.push({ k: 'cast', side: 'h', sk: id, dur: wind }); return;
  }
  let m = 1, ammo = null, spell = false, tired = false;
  if (D.style === 'blade') { if (v.st >= st.cost.st * MU) v.st -= st.cost.st * MU; else { m = st.tired; tired = true; } }
  else if (D.style === 'bow') {
    const stOk = v.st >= st.cost.st * MU; if (stOk) v.st -= st.cost.st * MU;
    ammo = takeArrows(S, R, 1, ev); if (!ammo && P.spectral && v.mp >= spectralMp(D) * MU) { v.mp -= spectralMp(D) * MU; ammo = 'spectral'; }
    if (!ammo || !stOk) { m = st.tired; tired = true; }
  } else {
    spell = true; H.spell++; const free = P.fifthFree && H.spell % 5 === 0, c = st.cost.mp * D.mpK * (1 - (P.mpCost || 0) / 100);
    if (!payMp(S, R, c, free)) { m = st.tired; tired = true; }
  }
  H.act = { kind: 'basic', t0: t, hits: [t + wind], k: 0, end: t + wind + rec, ammo, w: wind, m, spell, tired };
  if (ev) ev.push({ k: 'swing', side: 'h', style: D.style, dur: wind, tired });
}
const tr0 = (f) => f.st.tr;
function heroRelease(S, R, ev) {
  const f = R.f, H = f.h, E = f.e, D = R.D, a = H.act, t = S.tick, i = a.k++;
  const sk = a.sk ? SKILL[a.sk] : null, dist = E.x - H.x;
  if (sk && i === 0) {
    if (sk.heal) { healHero(S, R, D.hp * MU * sk.heal / 100 * (1 + (D.P.healPct || 0) / 100), ev, 'skill'); onAction(S, D.style, 2, ev); }
    if (sk.ward) giveWard(S, R, sk.ward, ev);
    if (sk.evade) { H.evT = t + secs(sk.evadeDur); H.evV = sk.evade; if (ev) ev.push({ k: 'buff', st: 'evade' }); }
    if (!sk.m && sk.kind === 'ward') { onAction(S, D.style, 2, ev); if (sk.hit) for (const [st, n] of sk.hit) applyStatus(S, R, 'e', st, 0, n, ev); }
  }
  if (sk && !sk.m) { if (ev) ev.push({ k: 'release', side: 'h', sk: a.sk }); return; }
  const n = sk ? (sk.shots || 1) : 1, melee = D.style === 'blade' && !a.spell;
  if (i === 0) { if (melee) H.melee++; else if (D.style === 'bow') H.shot++; }
  const am = a.ammo ? CONSUMABLE[a.ammo] : null, own = sk && sk.el !== 'w';
  const p = { who: 'h', sk: a.sk || null, m: (sk ? sk.m / n : a.m) * (am && am.el && !own ? QUIVER.elem : a.ammo === 'spectral' ? QUIVER.spectral : 1), el: own ? sk.el : a.spell ? 'arcane' : (am && am.el) || STYLES[D.style].el, spell: !!a.spell, nth: melee ? H.melee : H.shot, am: am ? a.ammo : null, mx: i === 0 ? (sk && sk.cd >= 8 ? 2 : 1) : 0 };
  if (sk && sk.summon) {
    for (let k = 0; k < sk.summon; k++) f.q.push(Object.assign({}, p, { at: t + 8 + Math.round(k * secs(sk.over) / sk.summon), m: sk.m / sk.summon, mx: k ? 0 : p.mx }));
    if (ev) ev.push({ k: 'release', side: 'h', sk: a.sk, el: p.el, summon: sk.summon }); return;
  }
  const tv = melee ? 0 : Math.max(1, Math.ceil(dist / ((D.style === 'bow' && !a.spell ? MOVE.arrow : MOVE.bolt) * MU / TPS)));
  if (ev) ev.push({ k: 'release', side: 'h', sk: a.sk, el: p.el, tv, style: D.style, spell: p.spell, ammo: a.ammo });
  if (!tv) heroHit(S, R, p, ev); else { p.at = t + tv; f.q.push(p); }
  if (p.spell && !p.echo && D.echo > 0 && rngNext(S.rng, 'c') * 100 < D.echo) { f.q.push(Object.assign({}, p, { at: t + tv + 5, echo: 1, mx: 0 })); if (ev) ev.push({ k: 'echo' }); }
}

// ---------- enemy decisions
function enemyChoose(S, R, ev) {
  const f = R.f, E = f.e, H = f.h, e = ENEMY[f.id], tr = f.st.tr, t = S.tick;
  const rage = f.boss ? (e.rage[E.phase] || 0) + (E.phase === 2 ? tr.rage30 || 0 : 0) : 0;
  let slow = has(E, 'slow', t) ? 1 / (1 - STATUS.slow.pct * (f.boss ? STATUS.bossSlow : 1)) : 1;
  const T = Math.max(8, secs(f.st.int / (1 + rage) * slow)), dist = E.x - H.x; E.n++;
  let sp = null;
  if (t >= E.spT) {
    if (e.sp) { sp = e.sp; if (sp.t === 'heal' && E.hp > 0.75 * E.max) sp = null; else E.spT = t + secs(sp.cd); }
    else if (e.cycle) { sp = e.cycle[E.cyc % e.cycle.length]; E.cyc++; if (sp.t === 'heal' && E.hp > 0.9 * E.max) { sp = e.cycle[E.cyc % e.cycle.length]; E.cyc++; } E.spT = t + secs(e.gap[E.phase]); }
  }
  if (sp) {
    const c = Math.max(6, secs(sp.cast * slow)), n = sp.t === 'multi' ? sp.n : 1, hits = []; for (let k = 0; k < n; k++) hits.push(t + c + k * 5);
    E.act = { kind: 'sp', sp, cast: 1, t0: t, hits, k: 0, end: hits[n - 1] + secs(0.6), w: c };
    if (ev) ev.push({ k: 'telegraph', sp: sp.t, dur: c }); return;
  }
  const w = Math.round(T * 0.55); let m = 1, el = e.el, hit = e.hit, tag = null;
  if (tr.heat && E.n % 3 === 0) { m = 1 + tr.heat; hit = [{ st: 'burn', ch: 1, n: 1 }]; tag = 'heat'; }
  if (tr.charge) { E.charge++; if (E.charge > tr.charge) { E.charge = 0; m = tr.discharge; hit = [{ st: 'shock', ch: 1, n: 1 }]; tag = 'discharge'; } }
  if (tr.mimic && E.copy) { m = E.copy.m; el = E.copy.el; E.copy = null; tag = 'mimic'; }
  E.act = { kind: 'atk', t0: t, hits: [t + w], k: 0, end: t + T, m, el, hit, w, tag };
  if (ev) ev.push({ k: 'swing', side: 'e', dur: w, tag });
}
function enemyRelease(S, R, ev) {
  const f = R.f, E = f.e, H = f.h, e = ENEMY[f.id], tr = f.st.tr, a = E.act, t = S.tick; a.k++;
  const ranged = e.rng >= 2, dist = E.x - H.x, tv = ranged ? Math.max(1, Math.ceil(dist / (MOVE.bolt * MU / TPS))) : 0;
  const send = (p) => { p.who = 'e'; if (p.tv) { p.at = t + p.tv; f.q.push(p); } else enemyHit(S, R, p, ev); };
  if (a.kind === 'atk') { if (ev) ev.push({ k: 'release', side: 'e', el: a.el, tv }); send({ m: a.m, el: a.el, hit: a.hit, ranged, tv, sp: a.tag }); return; }
  const sp = a.sp; if (ev) ev.push({ k: 'release', side: 'e', el: e.el, tv, sp: sp.t });
  switch (sp.t) {
    case 'heavy': case 'multi': send({ m: sp.m, el: e.el, hit: sp.hit || e.hit, ranged, tv, sp: sp.t }); if (tr.echo && sp.t === 'heavy') f.q.push({ who: 'e', at: t + tv + 14, m: sp.m * tr.echo, el: e.el, hit: [], ranged: true, sp: 'echo' }); break;
    case 'leap': E.x = Math.max(H.x + MOVE.min * MU, minI(E.x, H.x + MU)); send({ m: sp.m, el: e.el, hit: sp.hit || e.hit, ranged: false, tv: 0, sp: 'leap' }); break;
    case 'nova': send({ m: sp.m, el: e.el === 'phys' ? 'arcane' : e.el, hit: sp.hit || [], ranged: true, tv: 0, sp: 'nova' }); break;
    case 'silence': send({ m: sp.m, el: e.el, hit: [], ranged: true, tv, sp: 'silence' }); for (let i = 0; i < 3; i++) H.cds[i] = Math.max(H.cds[i], t) + secs(sp.delay); break;
    case 'guard': E.guardT = t + secs(sp.dur); E.guardV = sp.dr; break;
    case 'reflect': E.refT = t + secs(sp.dur); E.refV = sp.pct; break;
    case 'ward': E.ward = Math.max(E.ward, Math.round(E.max * sp.pct)); if (ev) ev.push({ k: 'ward', side: 'e', d: Math.round(E.ward / MU) }); break;
    case 'heal': { const h = Math.round(E.max * sp.pct); E.hp = minI(E.max, E.hp + h); if (ev) ev.push({ k: 'heal', side: 'e', d: Math.round(h / MU) }); break; }
  }
}

// ---------- potions
export function pickPotion(S, list) { const o = S.pol.big || (S.run && S.run.f && S.run.f.boss) ? /* bosses: strongest first */ [...list].reverse() : list; for (const id of o) if (S.items[id] > 0) return id; return null; }
function potionWant(S, R) {
  const D = R.D, v = S.vit, p = S.pol, thr = p.thr + (p.steady && D.P.thrOpt ? D.P.thrOpt : 0), H = R.f.h, t = S.tick;
  if (p.hp && v.hp < D.hp * MU * thr / 100) { const id = pickPotion(S, HP_POTS); if (id) return id; }
  if (p.cure && S.items.potion_antidote > 0 && H.sts.poison && H.sts.poison.n >= 2 && H.sts.poison.until > t) return 'potion_antidote';
  if (p.ward && R.f.boss && S.items.potion_ward > 0 && v.hp > D.hp * MU * 0.75 && !(H.ward > 0 && H.wardT > t)) return 'potion_ward';
  if (p.mp && v.mp < D.mp * MU * 0.15 && (D.style === 'staff' || S.bar.some(id => id && SKILL[id].cost.mp))) { const id = pickPotion(S, MP_POTS); if (id) return id; }
  return null;
}
export function drink(S, R, id, ev) { // also called by the player's own tap
  const c = CONSUMABLE[id], D = R.D, H = R.f && R.f.h; S.items[id]--; S.potT = S.tick + secs(FLOW.potionCd); S.stat.potions++;
  const mul = 1 + (D.potency + (R.off && D.P.offPot ? D.P.offPot : 0)) / 100;
  if (ev) ev.push({ k: 'potion', id });
  if (c.hp) healHero(S, R, D.hp * MU * c.hp / 100 * mul, ev, 'potion');
  if (c.mp) S.vit.mp = minI(D.mp * MU, S.vit.mp + Math.round(D.mp * MU * c.mp / 100 * mul));
  if (c.cure && H) delete H.sts.poison;
  if (c.ward && H) giveWard(S, R, c.ward, ev);
}
function usePotions(S, R, ev) {
  const t = S.tick, D = R.D, H = R.f.h;
  if (t >= S.potT) {
    const id = potionWant(S, R);
    if (id) drink(S, R, id, ev);
  }
  if (D.P.everlight && t >= H.everT && S.vit.hp < 0.6 * D.hp * MU) { H.everT = t + secs(30); healHero(S, R, D.hp * MU * D.P.everlight / 100 * (1 + (D.P.healPct || 0) / 100), ev, 'everlight'); }
}

function fight(S, R, ev) {
  const f = R.f, H = f.h, E = f.e, D = R.D, t = S.tick, e = ENEMY[f.id];
  dots(S, R, 'e', ev); if (E.hp <= 0) return win(S, R, ev);
  phaseCheck(S, R, ev);
  dots(S, R, 'h', ev); if (S.vit.hp <= 0) return lose(S, R, ev);
  // player impacts resolve before the enemy's on the same tick
  if (H.act) while (H.act.k < H.act.hits.length && t >= H.act.hits[H.act.k]) { heroRelease(S, R, ev); if (E.hp <= 0) return win(S, R, ev); }
  flush(S, R, 'h', ev); if (E.hp <= 0) return win(S, R, ev);
  if (S.vit.hp <= 0) return lose(S, R, ev);
  if (E.act) while (E.act.k < E.act.hits.length && t >= E.act.hits[E.act.k]) { enemyRelease(S, R, ev); if (S.vit.hp <= 0) return lose(S, R, ev); }
  if (E.pulT && t >= E.pulT) {
    const p = f.st.tr.pulse; E.pulT = t + secs(p.every); const n = p.echo || 1; if (ev) ev.push({ k: 'pulse', n, st: p.st });
    for (let i = 0; i < n; i++) f.q.push({ who: 'e', at: t + 12 + i * 6, m: p.m, el: p.st || 'arcane', hit: p.st ? [{ st: p.st, ch: 1, n: 1 }] : [], ranged: true, sp: 'pulse' });
  }
  flush(S, R, 'e', ev); if (S.vit.hp <= 0) return lose(S, R, ev);
  if (E.hp <= 0) return win(S, R, ev); // thorns
  usePotions(S, R, ev);
  if (H.act && t >= H.act.end) H.act = null;
  if (E.act && t >= E.act.end) E.act = null;
  // hero movement and choice
  const sl = has(H, 'slow', t) ? 1 - STATUS.slow.pct : 1;
  if (H.back > t) { H.x = Math.max(MOVE.back * MU, H.x - Math.round(MOVE.retreat * MU / TPS * sl)); if (H.x <= MOVE.back * MU) H.back = t; }
  else if (!H.act) {
    const dist = E.x - H.x;
    if (dist > D.reach) H.x = minI(H.x + Math.round(MOVE.hero * D.move * MU / TPS * sl), E.x - MOVE.min * MU);
    else if (D.style === 'bow' && dist < 2.2 * MU && e.rng < 3 && t >= H.retT && H.x > (MOVE.back + 0.5) * MU) {
      H.back = t + secs(MOVE.retreatDur); H.retT = H.back + secs(MOVE.retreatCd * (1 - (D.P.retreatCd || 0) / 100)); if (ev) ev.push({ k: 'retreat' });
    } else heroChoose(S, R, ev);
  }
  if (!E.act) {
    const dist = E.x - H.x;
    if (dist > e.rng * MU) { const es = has(E, 'slow', t) ? 1 - STATUS.slow.pct * (f.boss ? STATUS.bossSlow : 1) : 1; E.x = Math.max(E.x - Math.round(e.spd * MU / TPS * es), H.x + MOVE.min * MU); }
    else enemyChoose(S, R, ev);
  }
  if (E.x - H.x > MOVE.max * MU) E.x = H.x + MOVE.max * MU;
}
function flush(S, R, who, ev) {
  const f = R.f, t = S.tick; if (!f.q.length) return;
  const due = f.q.filter(p => p.who === who && p.at <= t); if (!due.length) return;
  f.q = f.q.filter(p => !(p.who === who && p.at <= t));
  for (const p of due) { if (who === 'h') { if (f.e.hp <= 0) break; heroHit(S, R, p, ev); } else { if (S.vit.hp <= 0) break; enemyHit(S, R, p, ev); } }
}
function win(S, R, ev) {
  const f = R.f, D = R.D; f.e.hp = 0; f.shockKill = has(f.e, 'shock', S.tick) || f.lastEl === 'shock';
  if (S.vit.hp <= 0) S.vit.hp = MU;
  const cursed = has(f.e, 'curse', S.tick);
  if (D.P.killHeal) healHero(S, R, D.hp * MU * D.P.killHeal / 100, ev, 'kill');
  if (D.P.curseKill && cursed) { healHero(S, R, D.hp * MU * D.P.curseKill / 100, ev, 'kill'); S.vit.mp = minI(D.mp * MU, S.vit.mp + Math.round(D.mp * MU * D.P.curseKill / 100)); }
  if (D.P.momentum) S.momT = S.tick + secs(FLOW.walk + FLOW.victory + 5); // covers the walk so the 5 s apply in combat
  findArrows(S, f, ev); R.loss = 0; R.phase = 'win'; R.until = S.tick + secs(FLOW.victory); R.wins++;
  if (ev) ev.push({ k: 'kill', id: f.id });
  onWin(S, R, ev); R.D = derive(S);
}
function lose(S, R, ev) {
  const f = R.f; S.vit.hp = 0; R.loss++; R.losses++; R.phase = 'dead';
  R.until = S.tick + secs(R.D.P.fastRec ? FLOW.recoveryFast : FLOW.recovery);
  R.last = { id: f.id, by: f.lastHit, left: Math.max(0, Math.round(f.e.hp / f.e.max * 100)), dealt: Math.round(f.dealt / MU), taken: Math.round(f.taken / MU), time: Math.round((S.tick - f.t0) / TPS) };
  if (ev) ev.push({ k: 'defeat', id: f.id }); onLose(S, R, ev);
}
