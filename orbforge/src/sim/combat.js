// Horizontal lane defense. Fixed 60 Hz simulation, own RNG stream, no drawing. B.ev is a bounded visual event queue.
import { CFG } from '../core/config.js';
import { Rng } from '../core/rng.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { UNIT_BY_KEY } from '../data/units.js';
import { ROLE, EL, REACTIONS, REACT_PAIR, ELEMENTS } from '../data/elements.js';
import { statsFor, teamContext, isFrontSlot } from './synergy.js';
import { scaling, chapterOf } from './waves.js';

const K = CFG.battle, DT = K.dt, LY = K.laneY;
// 10 anchors: three front, three back, two mid, two rear
export const SLOT_POS = [[300, 0], [300, 1], [300, 2], [196, 0], [196, 1], [196, 2], [250, 0.5], [250, 1.5], [142, 0.5], [142, 1.5]].map(([x, l]) => ({ x, lane: Math.round(l - 0.01), y: l % 1 ? (LY[Math.floor(l)] + LY[Math.ceil(l)]) / 2 : LY[l] }));
const ADV = { guard: 110, warrior: 230, archer: 60, mage: 50, assassin: 560, support: 40 };

export function createBattle(o) {
  // o: { units, passives agg, plan, w, diff, core, coreMax, seed, doctrine, tags, quiet, reactMemory }
  const flat = 1 + K.hpSlope * (o.w - 1);
  const team = teamContext(o.units, o.agg, flat);
  const B = {
    t: 0, tick: 0, rng: new Rng(o.seed), agg: o.agg, syn: team.syn, sb: k => team.syn.bonus[k] || 0, team, w: o.w, diff: o.diff, chapter: chapterOf(o.w), kind: o.plan.kind, plan: o.plan, flat,
    ents: [], shots: [], zones: [], teles: [], queue: o.plan.list.slice(), nextId: 1, core: { hp: o.core, max: o.coreMax, shield: 0, start: o.core }, doctrine: o.doctrine || 'balanced',
    result: null, ev: [], quiet: !!o.quiet, stats: {}, reactions: {}, reactFirst: false, leaks: 0, leakLanes: new Set(), kills: 0, killed: {}, counters: { cleanses: 1 * (team.syn.bonus.waveCleanse || 0), supportCleanse: o.agg('supportCleanse'), curses: 0, supportHeals: 0 },
    pulses: {}, summons: 0, bossT: null, bossDead: false, eliteKilled: 0, wipeT: 0, scale: { n: scaling(o.w, o.diff, 'normal'), e: scaling(o.w, o.diff, 'elite'), b: scaling(o.w, o.diff, 'boss') }, pressure: 1, bossTouch: false, tags: o.tags || {}, fast: o.fast || 0
  };
  for (const u of o.units) {
    const s = statsFor(u, team), p = SLOT_POS[u.slot], d = UNIT_BY_KEY[u.key];
    const e = base(B, 'a', p.x - 30, p.y, p.lane);
    Object.assign(e, { iid: u.iid, key: u.key, role: d.role, el: d.element, star: u.star, slot: u.slot, homeX: p.x, homeY: p.y, front: isFrontSlot(u.slot), hp: s.hp, maxHp: s.hp, atk: s.atk, iv: s.interval, armor: s.armor, speed: s.speed, range: s.range, crit: s.crit, dmgMul: s.dmg, haste: s.haste, cdr: s.cdr, healMul: s.heal, leech: s.leech, radius: s.radius, first: s.first, sk: s.skill, skills: d.skillIds, status: d.status, maxX: Math.min(840, p.x + ADV[d.role]), cdSkill: ROLE[d.role].cd * (0.35 + 0.1 * (u.slot % 3)), cdUlt: 9 + (u.slot % 4), shield: s.shield * flat, tag: u.temp && u.temp.wave === o.w ? u.temp.tag : null });
    if (e.tag) e.dmgMul = Math.min(K.dmgCap, e.dmgMul + 0.06);
    B.stats[u.iid] = { key: u.key, star: u.star, dealt: 0, taken: 0, heal: 0, kills: 0, react: 0, up: 0 };
  }
  const al = B.ents.filter(e => e.side === 'a');
  if (o.agg('weakShield') && al.length) al.slice().sort((a, b) => a.hp - b.hp || a.id - b.id)[0].shield += o.agg('weakShield') * flat;
  if (o.agg('lowCoreShield') && o.core < o.coreMax / 2) B.core.shield = o.agg('lowCoreShield');
  return B;
}
function base(B, side, x, y, lane) {
  const e = { id: B.nextId++, side, x, y, px: x, py: y, lane, hp: 1, maxHp: 1, atk: 1, iv: 1, armor: 0, speed: 40, range: 40, crit: 0, dmgMul: 0, haste: 0, cdr: 0, healMul: 0, leech: 0, first: 0, shield: 0, barrier: 0, barrierT: 0, cd: 0.2, act: null, target: null, dead: false, hidden: 0, anim: 'idle', animT: 0, walk: 0, flash: 0, st: {}, reactT: 0, budget: { n: 0, t: 0 }, hits: 0, missAcc: 0, cc: 1, hitOnce: {}, stun: 0, zeal: 0, over: 0, hard: 0, regen: 0, regenT: 0, aura: 0, face: side === 'a' ? 1 : -1, guardT: 0, r: 16, push: 0 };
  B.ents.push(e); return e;
}
function ev(B, e) { if (!B.quiet && B.ev.length < 500) B.ev.push(e); }
const alive = e => !e.dead;
const foes = (B, side) => B.ents.filter(e => !e.dead && e.side !== side && !e.hidden && e.x < 868);
const pals = (B, side) => B.ents.filter(e => !e.dead && e.side === side);

function spawn(B, q) {
  const d = ENEMY_BY_ID[q.id], A = d.tier === 'boss' ? CFG.bossBase : CFG.arch[d.arch], s = d.tier === 'boss' ? B.scale.b : d.tier === 'elite' ? B.scale.e : B.scale.n;
  const e = base(B, 'e', q.x || K.spawnX, q.y || LY[q.lane], q.lane);
  Object.assign(e, { def: d, eid: d.id, el: d.el, tier: d.tier, arch: d.arch, hp: A.hp * s.hp, atk: A.atk * s.atk, iv: A.iv, armor: A.armor + (B.w > 10 ? Math.floor(B.w / 6) : 0), speed: A.speed * (0.94 + 0.12 * B.rng.next()), range: A.range, coreDmg: A.core * CFG.difficulty[B.diff].atk * (d.tier === 'elite' ? 2 : 1), cost: A.cost * (d.tier === 'elite' ? 3 : 1), mod: d.mod || null, cc: d.tier === 'boss' ? K.bossCC : d.tier === 'elite' ? 0.6 : 1, flank: !!q.flank || (d.mod && d.mod.k === 'flank'), r: d.tier === 'boss' ? 44 : d.tier === 'elite' ? 24 : 16, mt: 1 + B.rng.next() * 2, status: null, summoned: !!q.summoned });
  if (B.fast) e.speed *= 1 + B.fast;
  if (d.mod) {
    const m = d.mod;
    if (m.k === 'plated') e.armor += m.v; if (m.k === 'quick') e.haste = m.v; if (m.k === 'spawnShield') e.shield = e.hp * m.v; if (m.k === 'hitShield') e.block = m.n;
    if (m.k === 'evade') e.evade = m.n; if (m.k === 'heavy') { e.iv *= m.slow; e.atk *= m.mul; } if (m.k === 'phase') e.phases = m.n; if (m.k === 'bigBolt') e.atk *= m.mul;
    if (m.k === 'slick') e.slick = true;
  }
  if (e.flank) { const top = q.lane <= 1 ? 0 : 2; e.lane = top; e.homeY = top === 0 ? LY[0] - 34 : LY[2] + 34; } else e.homeY = e.y;
  if (d.tier === 'elite') { e.skillList = [d.ability]; e.skillCd = [d.ability.cd * 0.6]; }
  if (d.tier === 'boss') { e.phase = 1; e.skillList = d.p1; e.skillCd = d.p1.map((k, i) => k.cd * (0.45 + 0.35 * i)); B.bossT = B.t; e.homeY = e.y = LY[1]; }
  e.maxHp = e.hp; if (d.tier !== 'normal') ev(B, { k: 'arrive', id: d.id, tier: d.tier });
  return e;
}

// ---------- damage, shields, healing ----------
export function hurt(B, src, tgt, raw, o = {}) {
  if (tgt.dead || tgt.hidden) return 0;
  if (src && src.st && src.st.steam && !o.dot && !o.react) { src.missAcc += src.tier === 'boss' ? 0.06 : 0.12; if (src.missAcc >= 1) { src.missAcc -= 1; ev(B, { k: 'miss', x: tgt.x, y: tgt.y - 50 }); return 0; } }
  if (tgt.evade > 0 && !o.dot) { tgt.evade--; ev(B, { k: 'miss', x: tgt.x, y: tgt.y - 50 }); return 0; }
  if (tgt.block > 0 && !o.dot) { tgt.block--; ev(B, { k: 'block', x: tgt.x, y: tgt.y - 40 }); return 0; }
  let mul = 1, crit = false;
  if (src && !o.dot && !o.react) {
    mul += src.dmgMul || 0;
    if (src.zeal > 0) mul += 0.1;
    if (src.first && !src.hitOnce['t' + tgt.id]) { if (src.role === 'warrior' ? !src.hitOnce.any : true) mul += src.first / 100; }
    src.hitOnce['t' + tgt.id] = 1; src.hitOnce.any = 1;
    if (src.lastStand) mul += B.agg('lastStand') / 100;
    if (src.rage) mul += src.rage;
    if (src.crit && B.rng.next() < src.crit) { crit = true; mul *= K.critMul; }
  }
  let armor = tgt.armor + (tgt.hard > 0 ? 10 : 0);
  if (tgt.st.fracture) armor -= 5; if (tgt.st.decay) armor -= 5; if (tgt.dropT > 0) armor -= 18;
  if (tgt.mod && tgt.mod.k === 'frontArmor' && src && src.x < tgt.x && !o.dot) armor += tgt.mod.v;
  if (o.pen) armor *= 1 - Math.min(0.5, o.pen);
  armor = Math.max(0, armor);
  let d = raw * mul * (o.dot ? 1 : 100 / (100 + armor));
  if (tgt.st.curse) d *= 1 + (8 + (tgt.side === 'e' ? B.sb('curseAmp') : 0)) / 100;
  if (tgt.st.eclipse) d *= 1.1;
  if (tgt.mod && tgt.mod.k === 'resist' && o.el === tgt.mod.el) d *= tgt.mod.v;
  if (tgt.mod && tgt.mod.k === 'mist' && o.shot) d *= 1 - tgt.mod.v;
  if (tgt.rotEl && o.el) d *= tgt.rotEl === o.el ? 0.5 : 1.08;
  let dr = tgt.guardT > 0 ? 0.25 : 0; if (tgt.toggleOn) dr += tgt.toggleV;
  if (tgt.side === 'a' && src) { if (src.tier === 'boss') dr += B.agg('bossDr') / 100; if (src.tier === 'elite' && B.agg('eliteFirst') && !src.hitOnce.pf) { src.hitOnce.pf = 1; dr += B.agg('eliteFirst') / 100; } }
  d *= 1 - Math.min(K.drCap, dr); d = Math.max(1, d);
  const full = d;
  if (tgt.barrier > 0) { const a = Math.min(tgt.barrier, d); tgt.barrier -= a; d -= a; }
  if (d > 0 && tgt.shield > 0) { const a = Math.min(tgt.shield, d); tgt.shield -= a; d -= a; }
  d = Math.min(d, tgt.hp); tgt.hp -= d; tgt.flash = 1;
  const S = src && src.iid ? B.stats[src.iid] : null; if (S) S.dealt += full; if (tgt.iid && B.stats[tgt.iid]) B.stats[tgt.iid].taken += full;
  if (src && src.leech && !o.dot && !o.react && d > 0) healUp(B, src, src, d * src.leech, true);
  ev(B, { k: 'hit', x: tgt.x, y: tgt.y - 34 - (tgt.r > 30 ? 50 : 0), n: Math.round(full), crit, el: o.el, side: tgt.side, dot: !!o.dot, id: tgt.id, sk: !!o.skill });
  if (B.kind === 'boss' && !B.bossTouch && B.agg('bossTouch') && (tgt.tier === 'boss' || (src && src.tier === 'boss'))) { B.bossTouch = true; for (const a of pals(B, 'a')) a.shield += B.agg('bossTouch') * B.flat; }
  if (tgt.hp <= 0.01) kill(B, src, tgt);
  return full;
}
function healUp(B, src, tgt, n, quiet) {
  if (tgt.dead || n <= 0) return 0;
  if (tgt.silent > 0) n *= 0.5;
  const h = Math.min(n, tgt.maxHp - tgt.hp); if (h <= 0) return 0; tgt.hp += h; // no overheal
  if (src && src.iid && B.stats[src.iid]) B.stats[src.iid].heal += h;
  if (!quiet) ev(B, { k: 'heal', x: tgt.x, y: tgt.y - 50, n: Math.round(h), id: tgt.id });
  return h;
}
function addBarrier(B, tgt, n, t) { tgt.barrier = Math.max(tgt.barrier, n); tgt.barrierT = Math.max(tgt.barrierT, t); ev(B, { k: 'shield', x: tgt.x, y: tgt.y, id: tgt.id }); }
function addShield(B, tgt, n) { tgt.shield = Math.min(tgt.maxHp * 0.6, tgt.shield + n); ev(B, { k: 'shield', x: tgt.x, y: tgt.y, id: tgt.id }); }
function kill(B, src, t) {
  if (t.dead) return;
  if (t.phases > 0 && t.mod && t.mod.k === 'phase') { t.phases--; if (t.phases > 0) { t.hp = t.maxHp * 0.35; t.hidden = t.mod.dur; ev(B, { k: 'phaseout', x: t.x, y: t.y, id: t.id }); return; } }
  t.dead = true; t.hp = 0; t.deadT = 0; ev(B, { k: 'die', id: t.id, x: t.x, y: t.y, side: t.side });
  if (t.side === 'e') {
    B.kills++; B.killed[t.eid] = (B.killed[t.eid] || 0) + 1;
    if (src && src.iid && B.stats[src.iid]) B.stats[src.iid].kills++;
    if (t.tier === 'elite') B.eliteKilled++;
    if (t.tier === 'boss') { B.bossDead = true; B.bossTime = B.t - B.bossT; for (const e of B.ents) if (e.side === 'e' && !e.dead && (e.summoned || e.wall)) { e.hp = 0; kill(B, null, e); } }
    if (t.mod) {
      if (t.mod.k === 'deathZone') B.zones.push({ x: t.x, y: t.y, r: t.mod.r, t: 3.5, tick: 0.5, side: 'e', el: 'nature', dmg: t.atk * 0.45, st: 'poison', src: t });
      if (t.mod.k === 'deathBurst') tele(B, t, { shape: 'circle', x: t.x, y: t.y, r: t.mod.r, dur: 0.6, el: t.el, fire: () => area(B, t, t.x, t.y, t.mod.r, t.atk * t.mod.mul, { el: 'ice', st: 'chill' }) });
    }
    for (const e of B.ents) if (!e.dead && e.side === 'e' && e.mod && e.mod.k === 'rage' && Math.abs(e.x - t.x) < 200) e.rage = Math.min(e.mod.v * e.mod.max, (e.rage || 0) + e.mod.v);
  } else {
    const al = pals(B, 'a').filter(e => !e.summon);
    if (t.front && B.agg('frontDeath')) for (const a of al) a.shield += B.agg('frontDeath') * B.flat;
    if (al.length === 1) al[0].lastStand = true;
  }
}
// ---------- statuses and reactions ----------
const DUR = { burn: 3, chill: 3, shock: 2, poison: 4, fracture: 3, wet: 3, curse: 3, lightmark: 2, steam: 2, decay: 3, eclipse: 2 };
export function applyStatus(B, src, t, st, stacks = 1) {
  if (t.dead || t.wall || !st) return;
  if (t.slick && st === 'chill') return;
  let dur = DUR[st]; const mine = src.side === 'a';
  if (st === 'burn' && mine) dur += B.sb('burnDur'); if (st === 'poison' && mine) dur += B.sb('poisonDur');
  const s = t.st[st] || (t.st[st] = { t: 0, n: 0, tick: 1, atk: 0, src });
  s.t = Math.max(s.t, dur); s.atk = Math.max(s.atk, src.atk * (1 + (src.dmgMul || 0))); s.src = src;
  if (st === 'burn' || st === 'poison') s.n = Math.min(2, s.n + stacks); else if (st === 'chill') s.n = Math.min(5, s.n + stacks * (mine ? 1 + B.sb('freezeMeter') / 100 : 1)); else s.n = 1;
  if (st === 'curse' && mine) B.counters.curses++;
  if (st === 'chill' && s.n >= 3) { s.n = Math.min(2, s.n - 3); /* the remainder carries over, so the ice bond really shortens the count */ freeze(B, t, t.tier === 'boss' ? 0.25 : K.freezeT * Math.max(0.5, t.cc)); }
  if (mine && t.side === 'e') react(B, src, t, st);
}
function freeze(B, t, d) { t.stun = Math.max(t.stun, d); t.frozen = Math.max(t.frozen || 0, d); t.act = null; ev(B, { k: 'freeze', id: t.id, x: t.x, y: t.y }); }
function has(t, st) { return t.st[st] && t.st[st].t > 0 || (st === 'chill' && t.frozen > 0); }
function react(B, src, t, st) {
  if (t.reactT > 0 || src.budget.n >= K.reactPerSrc) return;
  for (const r of REACTIONS) {
    const p = REACT_PAIR[r]; if (p[0] !== st && p[1] !== st) continue;
    const other = p[0] === st ? p[1] : p[0]; if (!has(t, other)) continue;
    t.reactT = K.reactCd * (1 - B.agg('reactCd') / 100); src.budget.n++;
    for (const q of p) if (t.st[q]) { t.st[q].t *= 0.35; if (q === 'chill') t.st[q].n = 0; }
    B.reactions[r] = (B.reactions[r] || 0) + 1; if (src.iid && B.stats[src.iid]) B.stats[src.iid].react++;
    let f = 1; if (!B.reactFirst) { B.reactFirst = true; f += B.agg('firstReact') / 100; }
    const A = src.atk * (1 + (src.dmgMul || 0)) * f * K.reactMul * (1 + K.reactStar * ((src.star || 1) - 1)), near = n => foes(B, 'a').filter(e => e !== t && Math.hypot(e.x - t.x, (e.y - t.y) * 1.2) < 130).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y) || a.id - b.id).slice(0, n);
    ev(B, { k: 'react', r, x: t.x, y: t.y - 60, id: t.id });
    const O = { react: true };
    switch (r) {
      case 'conduct': hurt(B, src, t, A * 0.75, { ...O, el: 'volt' }); for (const e of near(2 + B.sb('chain') + B.agg('chain'))) { ev(B, { k: 'arc', x1: t.x, y1: t.y - 40, x2: e.x, y2: e.y - 40, el: 'volt' }); hurt(B, src, e, A * 0.75, { ...O, el: 'volt' }); } break;
      case 'shatter': t.frozen = 0; hurt(B, src, t, A * 0.9, { ...O, el: 'ice' }); break;
      case 'wildfire': for (const e of [t, ...near(2)]) { hurt(B, src, e, A * 0.45, { ...O, el: 'fire' }); if (!e.dead) { const s = e.st.burn || (e.st.burn = { t: 0, n: 1, tick: 1, atk: src.atk, src }); s.t = Math.max(s.t, 1.5); s.n = Math.max(1, s.n); } } break;
      case 'deepfreeze': freeze(B, t, t.tier === 'boss' ? 0.25 : 1 * Math.max(0.5, t.cc)); break;
      case 'sunburst': ev(B, { k: 'boom', x: t.x, y: t.y, r: 70, el: 'light' }); for (const e of [t, ...near(3)]) hurt(B, src, e, A * 0.65, { ...O, el: 'light' }); break;
      case 'decay': hurt(B, src, t, A * 0.6, { ...O, el: 'shadow' }); if (!t.dead) t.st.decay = { t: 3, n: 1, tick: 1, atk: 0, src }; break;
      case 'steam': t.st.steam = { t: t.tier === 'boss' ? 1 : 2, n: 1, tick: 1, atk: 0, src }; break;
      case 'eclipse': t.st.eclipse = { t: 2, n: 1, tick: 1, atk: 0, src }; break;
    }
    return;
  }
}
function tickStatus(B, e) {
  for (const k in e.st) {
    const s = e.st[k]; if (s.t <= 0) { delete e.st[k]; continue; }
    s.t -= DT;
    if (k === 'burn' || k === 'poison') { s.tick -= DT; if (s.tick <= 0) { s.tick += 1; const pas = s.src.side === 'a' ? 1 + B.agg(k === 'burn' ? 'burnDmg' : 'poisonDmg') / 100 : 1; hurt(B, s.src, e, s.atk * (k === 'burn' ? 0.2 : 0.12) * s.n * pas, { dot: true, el: k === 'burn' ? 'fire' : 'nature' }); if (e.dead) return; } }
  }
}
function slowOf(B, e) {
  let s = 0; if (e.st.chill) s = Math.max(s, (e.side === 'e' ? K.chillSlow + (B.sb('chillSlow') + B.agg('chillSlow')) / 100 : 0.15)); if (e.slowT > 0) s = Math.max(s, e.slowV || 0.2);
  return e.tier === 'boss' ? s * 0.5 : s;
}
// ---------- area helpers ----------
function inArea(B, side, x, y, r) { return B.ents.filter(e => !e.dead && e.side === side && !e.hidden && Math.hypot(e.x - x, (e.y - y) * 1.15) < r + e.r * 0.4); }
function area(B, src, x, y, r, dmg, o) {
  const hitSide = src.side === 'a' ? 'e' : 'a'; ev(B, { k: 'boom', x, y, r, el: o.el });
  const L = inArea(B, hitSide, x, y, r); for (const e of L) { hurt(B, src, e, dmg, o); if (o.st) applySt(B, src, e, o.st, o.stk); if (o.push) shove(B, e, o.push); } return L.length;
}
function shove(B, e, v) { const d = e.side === 'a' ? -1 : 1; e.kx = d * v * (e.tier === 'boss' ? 0.1 : e.tier === 'elite' ? 0.4 : 1) * (e.role === 'guard' ? 0.5 : 1); }
function applySt(B, src, e, st, stk = 1) { if (st === 'stun') stunIt(B, e, 0.5); else if (st === 'snare') { e.snare = 1.4; ev(B, { k: 'snare', id: e.id }); } else if (st === 'steam') { e.st.steam = { t: 2, n: 1, tick: 1, atk: 0, src }; } else applyStatus(B, src, e, st, stk); }
function stunIt(B, e, d) { e.stun = Math.max(e.stun, d * e.cc); e.act = null; }
function tele(B, src, o) { B.teles.push({ t: 0, src, side: src.side, ...o }); }
function chainHit(B, src, first, n, dmg, el, st) {
  let cur = first, seen = new Set(), px = src.x, py = src.y - 40; const side = first.side;
  for (let i = 0; i < n && cur; i++) {
    seen.add(cur.id); ev(B, { k: 'arc', x1: px, y1: py, x2: cur.x, y2: cur.y - 36, el }); hurt(B, src, cur, dmg * Math.pow(0.85, i), { el, skill: true }); if (st) applySt(B, src, cur, st);
    px = cur.x; py = cur.y - 36; const c = cur; cur = B.ents.filter(e => !e.dead && !e.hidden && e.side === side && !seen.has(e.id) && Math.hypot(e.x - c.x, e.y - c.y) < 170).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y) || a.id - b.id)[0];
  }
}
function shoot(B, src, tgt, dmg, o) {
  if (B.shots.length >= K.maxShots) { hurt(B, src, tgt, dmg, o); return; }
  B.shots.push({ id: B.nextId++, src, side: src.side, x: src.x + src.face * 18, y: src.y - (o.h || 38), px: src.x, py: src.y - 38, tgt, dmg, sp: o.sp || 430, o, life: 3, hit: new Set() });
}
// ---------- allied skills (role shape x element twist x star tier) ----------
function lowest(B, side, not) { return pals(B, side).filter(e => e !== not && !e.hidden && !e.summon && e.hp < e.maxHp - 0.5).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id)[0]; }
function twistHit(B, e, t, dmg) { // offensive twist on every target hit by a skill
  const k = e.skills[1];
  switch (k) {
    case 'burn2': applyStatus(B, e, t, 'burn', e.star >= 3 ? 2 : 1); break;
    case 'chill': applyStatus(B, e, t, 'chill', e.star >= 3 ? 2 : 1); break;
    case 'chain': applyStatus(B, e, t, 'shock'); break;
    case 'poison': applyStatus(B, e, t, 'poison', e.star >= 3 ? 2 : 1); break;
    case 'fracture': applyStatus(B, e, t, 'fracture'); break;
    case 'tide': applyStatus(B, e, t, 'wet'); break;
    case 'barrier': applyStatus(B, e, t, 'lightmark'); break;
    case 'drain': applyStatus(B, e, t, 'curse'); healUp(B, e, e, dmg * 0.18); break;
  }
}
function twistCast(B, e, first) { // once per skill
  const k = e.skills[1], n = B.sb('chain') + B.agg('chain');
  if (k === 'chain' && first) { const c = foes(B, 'a').filter(q => q !== first && Math.hypot(q.x - first.x, q.y - first.y) < 150).slice(0, Math.min(4, 1 + n)); for (const q of c) { ev(B, { k: 'arc', x1: first.x, y1: first.y - 40, x2: q.x, y2: q.y - 40, el: 'volt' }); hurt(B, e, q, e.atk * 0.4 * e.sk, { el: 'volt', skill: true }); applyStatus(B, e, q, 'shock'); } }
  if (k === 'tide') { const a = lowest(B, 'a'); if (a) { let h = e.atk * 0.5 * e.sk; if (!B.waterFirst && B.agg('waterFirst')) { B.waterFirst = true; h += B.agg('waterFirst') * B.flat; } healUp(B, e, a, h); } }
  if (k === 'barrier') { const a = lowest(B, 'a') || e; addBarrier(B, a, 8 * B.flat * e.sk * (1 + B.agg('lightShield') / 100), 4); }
  if (k === 'burn2' && e.star >= 4 && first) B.zones.push({ x: first.x, y: first.y, r: 40, t: 2.5, tick: 0.5, side: 'a', el: 'fire', dmg: e.atk * 0.25, st: 'burn', src: e });
}
function cast(B, e) {
  const t = e.act.tgt, S = e.star, A = e.atk;
  switch (e.skills[0]) {
    case 'bulwark': {
      const n = e.maxHp * 0.07 * e.sk; addShield(B, e, n);
      for (const q of inArea(B, 'e', e.x, e.y, 130 + S * 6)) { if (q.tier !== 'boss') { q.taunt = e; q.tauntT = 2.5; } twistHit(B, e, q, A * 0.4); hurt(B, e, q, A * 0.6 * e.sk, { el: e.el, skill: true }); }
      if (S >= 3) for (const a of pals(B, 'a')) if (a !== e && Math.hypot(a.x - e.x, a.y - e.y) < 150) addShield(B, a, n * 0.4);
      twistCast(B, e, t); break;
    }
    case 'cleave': {
      const L = foes(B, 'a').filter(q => Math.abs(q.x - e.x) < 78 + q.r && Math.abs(q.y - e.y) < 70).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y) || a.id - b.id).slice(0, S >= 3 ? 3 : 2);
      ev(B, { k: 'slash', x: e.x + 36, y: e.y - 34, el: e.el, big: S >= 3 }); const d = A * 1.6 * (e.sk / Math.max(1, e.star * 0.32 + 0.68)) ;
      for (const q of L) { const h = hurt(B, e, q, d, { el: e.el, skill: true }); if (!q.dead) twistHit(B, e, q, h); } twistCast(B, e, L[0]); break;
    }
    case 'aimshot': if (t && !t.dead) { shoot(B, e, t, A * 1.9, { el: e.el, skill: true, sp: 560, pierce: S >= 3 ? 2 : 0, big: true, twist: true }); twistCast(B, e, t); } break;
    case 'burst': if (t && !t.dead) { const x = t.x, y = t.y, r = (56 + S * 4) * e.radius; const L = inArea(B, 'e', x, y, r); ev(B, { k: 'boom', x, y, r, el: e.el }); for (const q of L) { const h = hurt(B, e, q, A * 1.35, { el: e.el, skill: true }); if (!q.dead) twistHit(B, e, q, h); } twistCast(B, e, t); if (S >= 3) e.echo = { t: 0.45, x, y, r: r * 0.8 }; } break;
    case 'leap': if (t && !t.dead) { ev(B, { k: 'blink', x: e.x, y: e.y, x2: t.x, y2: t.y, el: e.el }); e.x = Math.min(845, t.x + (t.x > 800 ? -30 : 26 + t.r * 0.5)); e.y = t.y; e.evade = 3; e.face = t.x > e.x ? 1 : -1; const h = hurt(B, e, t, A * 2.1, { el: e.el, skill: true, pen: 0.3 }); if (!t.dead) twistHit(B, e, t, h); twistCast(B, e, t); e.target = t.dead ? null : t; } break;
    case 'mend': {
      const a = t && !t.dead ? t : lowest(B, 'a', e) || e; const n = (14 * B.flat * 0.6 + A * 1.5) * e.sk / 1.2 * (1 + e.healMul); B.counters.supportHeals++;
      healUp(B, e, a, n); ev(B, { k: 'beam', x1: e.x + 10, y1: e.y - 48, x2: a.x, y2: a.y - 36, el: e.el }); supportTwist(B, e, a, n);
      if (S >= 3 || B.counters.supportCleanse > 0) { const bad = pals(B, 'a').find(q => Object.keys(q.st).length); if (bad) { bad.st = {}; ev(B, { k: 'cleanse', x: bad.x, y: bad.y - 40 }); if (S < 3) B.counters.supportCleanse--; } } break;
    }
  }
}
function supportTwist(B, e, a, n) {
  switch (e.skills[1]) {
    case 'zeal': a.zeal = 4; break;
    case 'frostveil': addBarrier(B, a, n * 0.35, 4); for (const q of inArea(B, 'e', a.x, a.y, 90)) applyStatus(B, e, q, 'chill'); break;
    case 'overclock': a.over = 4; break;
    case 'regrowth': a.regen = n * 0.2; a.regenT = 3; break;
    case 'harden': a.hard = 4; break;
    case 'twinheal': { const b = lowest(B, 'a', a); let h = n * 0.5; if (!B.waterFirst && B.agg('waterFirst')) { B.waterFirst = true; h += B.agg('waterFirst') * B.flat; } if (b) { healUp(B, e, b, h); ev(B, { k: 'beam', x1: a.x, y1: a.y - 36, x2: b.x, y2: b.y - 36, el: 'water' }); } break; }
    case 'halo': addBarrier(B, a, (8 * B.flat + n * 0.25) * (1 + B.agg('lightShield') / 100), 4); break;
    case 'siphon': { const q = foes(B, 'a').filter(q => q.x < 640).sort((x, y) => x.x - y.x || x.id - y.id)[0]; if (q) { const h = hurt(B, e, q, e.atk * 1.4, { el: 'shadow', skill: true }); applyStatus(B, e, q, 'curse'); healUp(B, e, a, h * 0.4); } break; }
  }
}
function ultimate(B, e) { // five-star master attack
  const A = e.atk; ev(B, { k: 'ult', id: e.id, x: e.x, y: e.y, el: e.el });
  switch (e.role) {
    case 'guard': for (const a of pals(B, 'a')) if (Math.hypot(a.x - e.x, a.y - e.y) < 220) { a.guardT = 3; addShield(B, a, e.maxHp * 0.05); } return 16;
    case 'warrior': for (const q of foes(B, 'a')) if (q.x > e.x - 20 && q.x < e.x + 190 && Math.abs(q.y - e.y) < 60) { hurt(B, e, q, A * 1.5, { el: e.el, skill: true }); if (!q.dead) twistHit(B, e, q, A); } ev(B, { k: 'wave', x: e.x, y: e.y, w: 190, el: e.el }); return 13;
    case 'archer': { const L = foes(B, 'a').sort((a, b) => a.x - b.x || a.id - b.id).slice(0, 5); for (let i = 0; i < 5; i++) if (L.length) shoot(B, e, L[i % L.length], A * 0.95, { el: e.el, skill: true, sp: 600, twist: true, h: 60 }); return 12; }
    case 'mage': { const L = foes(B, 'a').filter(q => q.x < 780); if (!L.length) return 1; let best = L[0], bn = -1; for (const q of L) { const n = L.filter(z => Math.hypot(z.x - q.x, z.y - q.y) < 105).length; if (n > bn) { bn = n; best = q; } } ev(B, { k: 'boom', x: best.x, y: best.y, r: 110, el: e.el, big: true }); for (const q of inArea(B, 'e', best.x, best.y, 110 * e.radius)) { hurt(B, e, q, A * 2.3, { el: e.el, skill: true }); if (!q.dead) twistHit(B, e, q, A); } return 14; }
    case 'assassin': { const t = e.target && !e.target.dead ? e.target : foes(B, 'a')[0]; if (!t) return 1; for (let i = 0; i < 3 && !t.dead; i++) hurt(B, e, t, A * 1.1, { el: e.el, skill: true, pen: 0.4 }); ev(B, { k: 'slash', x: t.x, y: t.y - 34, el: e.el, big: true }); ev(B, { k: 'blink', x: e.x, y: e.y, x2: e.homeX + 40, y2: e.homeY, el: e.el }); e.x = e.homeX + 40; e.y = e.homeY; return 12; }
    case 'support': for (const a of pals(B, 'a')) { addBarrier(B, a, (12 * B.flat + A * 1.2) * (1 + e.healMul), 5); healUp(B, e, a, A * 0.8); } return 15;
  }
  return 12;
}
// ---------- elite and boss skills: every hostile area is telegraphed before it lands ----------
const TT = 1.15;
function aliveAllies(B) { return pals(B, 'a').filter(e => !e.hidden); }
function useSkill(B, e, s) {
  const A = e.atk * (s.mul || 1), al = aliveAllies(B), T = e.tier === 'boss' ? TT : 0.95; if (!al.length && !['shield', 'summon', 'rotate', 'medics', 'toggle', 'allyShield'].includes(s.k)) return false;
  const near = al.slice().sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y) || a.id - b.id);
  const note = () => ev(B, { k: 'skill', id: e.id, s: s.k, tier: e.tier, eid: e.eid });
  switch (s.k) {
    case 'shield': e.shield = Math.max(e.shield, e.maxHp * s.v); ev(B, { k: 'shield', x: e.x, y: e.y, id: e.id }); break;
    case 'allyShield': for (const q of pals(B, 'e')) if (Math.hypot(q.x - e.x, q.y - e.y) < 200) q.shield = Math.max(q.shield, q.maxHp * s.v); ev(B, { k: 'boom', x: e.x, y: e.y, r: 100, el: 'light', soft: true }); break;
    case 'zone': { const t = near[Math.floor(B.rng.next() * Math.min(3, near.length))], x = t.x, y = t.y; tele(B, e, { shape: 'circle', x, y, r: s.r, dur: T, el: s.el, fire: () => B.zones.push({ x, y, r: s.r, t: s.dur, tick: 0.3, side: 'e', el: s.el, dmg: e.atk * 0.35, st: s.st, src: e }) }); break; }
    case 'slam': { const t = near[0]; if (Math.abs(t.x - e.x) > 230 && e.tier !== 'boss') return false; const x = t.x, y = t.y; tele(B, e, { shape: 'circle', x, y, r: s.r, dur: T + 0.15, el: e.el, fire: () => { ev(B, { k: 'shake', v: 6 }); area(B, e, x, y, s.r, A, { el: e.el, skill: true }); } }); break; }
    case 'cone': { const t = near[0]; if (Math.abs(t.x - e.x) > s.range + 20) return false; const y = e.y, x = e.x; tele(B, e, { shape: 'cone', x, y, range: s.range, dur: T, el: s.st === 'burn' ? 'fire' : 'ice', fire: () => { ev(B, { k: 'breath', x, y, range: s.range, el: s.st === 'burn' ? 'fire' : 'ice' }); for (const a of aliveAllies(B)) { const dx = x - a.x; if (dx > -10 && dx < s.range && Math.abs(a.y - y) < 26 + dx * 0.42) { hurt(B, e, a, A, { el: e.el, skill: true }); applySt(B, e, a, s.st); } } } }); break; }
    case 'lane': { // lanes with the most allies are preferred, so spreading out is a real answer
      const cnt = [0, 1, 2].map(l => ({ l, n: al.filter(a => Math.abs(a.y - LY[l]) < 40).length })).sort((a, b) => b.n - a.n || a.l - b.l).slice(0, s.lanes).map(o => o.l);
      tele(B, e, { shape: 'lane', lanes: cnt, dur: T + 0.25, el: s.el, fire: () => { ev(B, { k: 'lanehit', lanes: cnt, el: s.el }); for (const a of aliveAllies(B)) if (cnt.some(l => Math.abs(a.y - LY[l]) < 40)) { hurt(B, e, a, A, { el: s.el, skill: true }); applySt(B, e, a, s.st || EL[s.el].status); } } }); break; }
    case 'push': { const x = e.x, y = e.y; if (Math.abs(near[0].x - x) > 190) return false; tele(B, e, { shape: 'cone', x, y, range: 180, dur: T, el: e.el, fire: () => { ev(B, { k: 'breath', x, y, range: 180, el: e.el }); for (const a of aliveAllies(B)) if (x - a.x > -20 && x - a.x < 180) { hurt(B, e, a, A, { el: e.el, skill: true }); shove(B, a, s.v); } } }); break; }
    case 'charge': { const l = e.lane, y = e.y; tele(B, e, { shape: 'lane', lanes: [near[0].lane], dur: T, el: e.el, fire: () => { const tl = near[0].lane; e.dash = { x: Math.max(150, near[0].x - 60), y: LY[tl], mul: A, hit: new Set() }; } }); break; }
    case 'summon': case 'medics': { const n = B.ents.filter(q => q.summoned && !q.dead && q.by === e.id).length; if (n >= s.cap) return false; for (let i = 0; i < s.n; i++) { if (B.ents.filter(q => q.side === 'e' && !q.dead).length >= K.maxActive) break; const q = spawn(B, { id: s.id, lane: i % 2 ? 2 : 0, x: Math.min(848, e.x + 20), summoned: true }); q.by = e.id; q.hp = q.maxHp *= 0.7; ev(B, { k: 'summon', x: q.x, y: q.y, el: e.el }); } break; }
    case 'chain': chainHit(B, e, near[Math.floor(B.rng.next() * Math.min(3, near.length))], s.n, A, 'volt', 'shock'); break;
    case 'snipe': { const t = al.slice().sort((a, b) => a.hp - b.hp || a.id - b.id)[0]; tele(B, e, { shape: 'mark', tgt: t, dur: T, el: e.el, fire: () => { if (!t.dead) shoot(B, e, t, A, { el: e.el, skill: true, sp: 620, big: true }); } }); break; }
    case 'execute': { const t = al.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id)[0]; tele(B, e, { shape: 'mark', tgt: t, dur: T + 0.2, el: 'shadow', fire: () => { if (!t.dead) { ev(B, { k: 'slash', x: t.x, y: t.y - 34, el: 'shadow', big: true }); hurt(B, e, t, A, { el: 'shadow', skill: true, pen: 0.3 }); } } }); break; }
    case 'curse': for (const a of near.slice(0, s.n)) { applyStatus(B, e, a, 'curse'); ev(B, { k: 'beam', x1: e.x, y1: e.y - 60, x2: a.x, y2: a.y - 36, el: 'shadow' }); hurt(B, e, a, A * 0.35, { el: 'shadow', skill: true }); } break;
    case 'phase': e.hidden = s.dur; e.x = Math.min(800, e.x + 60); ev(B, { k: 'phaseout', x: e.x, y: e.y, id: e.id }); break;
    case 'toggle': e.toggleOn = !e.toggleOn; e.toggleV = s.v; break;
    case 'aura': for (const a of al) if (Math.hypot(a.x - e.x, a.y - e.y) < s.r) { a.slowT = 1.2; a.slowV = s.v; } return true;
    case 'wall': { if (B.ents.some(q => q.wall && !q.dead)) return false; const w = base(B, 'e', Math.max(330, e.x - 70), e.y, e.lane); Object.assign(w, { wall: true, eid: e.eid, tier: 'normal', arch: 'brute', el: 'ice', hp: e.maxHp * s.hp, maxHp: e.maxHp * s.hp, armor: 5, speed: 0, range: 0, cost: 0, coreDmg: 0, r: 30, cc: 1, homeY: e.y, atk: 0, by: e.id }); ev(B, { k: 'summon', x: w.x, y: w.y, el: 'ice' }); break; }
    case 'prism': { e.pf = (e.pf || 0) + 1; const el = e.pf % 2 ? 'fire' : 'ice', t = near[0], x = t.x, y = t.y; tele(B, e, { shape: 'circle', x, y, r: 60, dur: T, el, fire: () => area(B, e, x, y, 60, A, { el, st: EL[el].status, skill: true }) }); break; }
    case 'silence': for (const a of al) if (a.role === 'support' || a.role === 'mage') { a.silent = s.dur; ev(B, { k: 'beam', x1: e.x, y1: e.y - 40, x2: a.x, y2: a.y - 36, el: 'shadow' }); } break;
    case 'volley': for (let i = 0; i < s.n; i++) { const t = near[Math.floor(B.rng.next() * near.length)]; shoot(B, e, t, A, { el: e.el, skill: true, sp: 330 + i * 30, h: 90, st: s.st }); } break;
    case 'pulse': tele(B, e, { shape: 'circle', x: e.x, y: e.y, r: 330, dur: T + 0.3, el: s.el, fire: () => { ev(B, { k: 'boom', x: e.x, y: e.y, r: 330, el: s.el, big: true }); for (const a of aliveAllies(B)) if (Math.hypot(a.x - e.x, a.y - e.y) < 330) { hurt(B, e, a, A, { el: s.el, skill: true }); applySt(B, e, a, s.st); } } }); break;
    case 'rotate': { const i = ELEMENTS.indexOf(e.rotEl || 'shadow'); e.rotEl = ELEMENTS[(i + 1 + Math.floor(B.rng.next() * 3)) % 8]; ev(B, { k: 'boom', x: e.x, y: e.y, r: 70, el: e.rotEl, soft: true }); break; }
    case 'armordrop': e.dropT = s.dur; ev(B, { k: 'drop', id: e.id, x: e.x, y: e.y }); break;
    default: return false;
  }
  note(); return true;
}
// ---------- normal enemy behaviours ----------
function modTick(B, e) {
  const m = e.mod; if (!m) return; e.mt -= DT;
  switch (m.k) {
    case 'pack': e.boost = B.ents.filter(q => !q.dead && q.side === 'e' && q.arch === 'fodder').length >= 3 ? m.v : 0; break;
    case 'taunt': if (e.mt <= 0) { e.mt = 1; for (const a of pals(B, 'a')) if (a.role !== 'assassin' && a.range < 100 && Math.hypot(a.x - e.x, a.y - e.y) < m.r) a.target = e; } break;
    case 'sprint': if (e.mt <= 0) { e.mt = m.every; e.boostT = m.dur; e.boostV = m.v; } break;
    case 'lowHpSprint': if (e.hp < e.maxHp / 2) { e.boost = m.v; e.haste = 0.3; } break;
    case 'tailwind': if (e.mt <= 0) { e.mt = 0.5; for (const q of pals(B, 'e')) if (Math.hypot(q.x - e.x, q.y - e.y) < m.r) { q.windT = 0.7; q.windV = m.v; } } break;
    case 'heal': case 'repair': if (e.mt <= 0) { const t = pals(B, 'e').filter(q => q !== e && !q.wall && q.hp < q.maxHp * 0.95 && Math.hypot(q.x - e.x, q.y - e.y) < 210).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id)[0]; if (t) { e.mt = m.every; const n = t.maxHp * m.v * (t.tier === 'boss' ? 0.2 : t.tier === 'elite' ? 0.5 : 1); healUp(B, e, t, n); if (m.k === 'repair') t.shield = Math.max(t.shield, n * 0.5); ev(B, { k: 'beam', x1: e.x, y1: e.y - 40, x2: t.x, y2: t.y - 36, el: e.el }); } else e.mt = 0.5; } break;
    case 'buff': if (e.mt <= 0) { e.mt = m.every; for (const q of pals(B, 'e')) if (Math.hypot(q.x - e.x, q.y - e.y) < 180) q.over = 3; ev(B, { k: 'boom', x: e.x, y: e.y, r: 60, el: 'volt', soft: true }); } break;
    case 'cleanse': if (e.mt <= 0) { const t = pals(B, 'e').find(q => Object.keys(q.st).length && Math.hypot(q.x - e.x, q.y - e.y) < 220); if (t) { e.mt = m.every; t.st = {}; t.frozen = 0; ev(B, { k: 'cleanse', x: t.x, y: t.y - 40 }); } else e.mt = 0.5; } break;
    case 'shieldSelf': if (e.mt <= 0) { e.mt = m.every; e.shield = Math.max(e.shield, e.maxHp * m.v); ev(B, { k: 'shield', x: e.x, y: e.y, id: e.id }); } break;
    case 'slowAura': case 'curseAura': if (e.mt <= 0) { e.mt = 0.8; for (const a of pals(B, 'a')) if (Math.hypot(a.x - e.x, a.y - e.y) < m.r) { if (m.k === 'slowAura') { a.slowT = 1; a.slowV = m.v; } else applyStatus(B, e, a, 'curse'); } } break;
    case 'zone': if (e.mt <= 0) { const t = pals(B, 'a').filter(a => !a.hidden && Math.hypot(a.x - e.x, a.y - e.y) < 250)[0]; if (t) { e.mt = m.every; const x = t.x, y = t.y; tele(B, e, { shape: 'circle', x, y, r: m.r, dur: 0.9, el: m.el, fire: () => B.zones.push({ x, y, r: m.r, t: 3, tick: 0.3, side: 'e', el: m.el, dmg: e.atk * 0.35, st: m.st, src: e }) }); } } break;
    case 'strike': if (e.mt <= 0) { const t = pals(B, 'a').filter(a => !a.hidden && Math.hypot(a.x - e.x, a.y - e.y) < 280)[0]; if (t) { e.mt = m.every; const x = t.x, y = t.y; tele(B, e, { shape: 'circle', x, y, r: m.r, dur: 1, el: 'volt', fire: () => area(B, e, x, y, m.r, e.atk * 1.3, { el: 'volt', st: 'shock' }) }); } } break;
    case 'twoLane': if (e.mt <= 0 && e.x < 760) { e.mt = m.every; const ls = e.lane === 0 ? [0, 1] : e.lane === 2 ? [1, 2] : [0, 2]; tele(B, e, { shape: 'lane', lanes: ls, dur: 1.1, el: e.el, fire: () => { ev(B, { k: 'lanehit', lanes: ls, el: e.el }); for (const a of aliveAllies(B)) if (ls.some(l => Math.abs(a.y - LY[l]) < 40)) hurt(B, e, a, e.atk * 0.8, { el: e.el, skill: true }); } }); } break;
    case 'charge': if (e.mt <= 0) { const t = pals(B, 'a').filter(a => a.x < e.x && Math.abs(a.y - e.y) < 50).sort((a, b) => b.x - a.x)[0]; if (t && e.x - t.x < 330) { e.mt = m.every; const l = e.lane; tele(B, e, { shape: 'lane', lanes: [l], dur: 0.8, el: e.el, fire: () => { e.dash = { x: Math.max(150, t.x - 40), y: e.y, mul: e.atk * 1.4, hit: new Set() }; } }); } } break;
    case 'dash': if (e.mt <= 0) { e.mt = m.every; if (!e.target) { ev(B, { k: 'blink', x: e.x, y: e.y, x2: e.x - m.v, y2: e.y, el: e.el }); e.x = Math.max(120, e.x - m.v); } } break;
  }
}
function enemyHit(B, e, t) { // landing a basic attack
  const m = e.mod; e.hits++; const every = m && m.every;
  if (m) switch (m.k) {
    case 'statusHit': applyStatus(B, e, t, m.st); break;
    case 'snare': if (e.hits % every === 0 && t.side === 'a') { t.snare = m.dur; ev(B, { k: 'snare', id: t.id }); } break;
    case 'knockback': if (e.hits % every === 0) shove(B, t, m.v); break;
    case 'stun': if (e.hits % every === 0) stunIt(B, t, m.dur); break;
    case 'twoStatus': applyStatus(B, e, t, m.st[e.hits % 2]); break;
    case 'slowHit': t.slowT = 1.5; t.slowV = m.v; break;
    case 'prismShot': applyStatus(B, e, t, EL[ELEMENTS[e.hits % 8]].status); break;
    case 'chain': { const q = pals(B, 'a').find(a => a !== t && !a.hidden && Math.hypot(a.x - t.x, a.y - t.y) < 130); if (q) { ev(B, { k: 'arc', x1: t.x, y1: t.y - 36, x2: q.x, y2: q.y - 36, el: 'volt' }); hurt(B, e, q, e.atk * 0.5, { el: 'volt' }); } break; }
  }
}
function strike(B, e, t) { // basic attack connects or launches
  if (!t || t.dead) return;
  const el = e.el, m = e.mod;
  if (t.core) { coreHit(B, e); return; }
  if (e.side === 'a') {
    e.hits++;
    if (e.range > 100) shoot(B, e, t, e.atk, { el, sp: e.role === 'mage' ? 340 : 470, basic: true, st: e.hits % 3 === 0 });
    else { hurt(B, e, t, e.atk, { el }); if (e.hits % 3 === 0 && !t.dead) applyStatus(B, e, t, e.status); }
  } else if (e.range > 100) {
    if (m && m.k === 'area') { const x = t.x, y = t.y; tele(B, e, { shape: 'circle', x, y, r: m.r, dur: 0.8, el, fire: () => area(B, e, x, y, m.r, e.atk, { el, st: null }) }); e.hits++; return; }
    if (m && m.k === 'cone') { ev(B, { k: 'breath', x: e.x, y: e.y, range: m.range, el }); for (const a of aliveAllies(B)) { const dx = e.x - a.x; if (dx > -10 && dx < e.range && Math.abs(a.y - e.y) < 22 + dx * 0.3) { hurt(B, e, a, e.atk * 0.8, { el }); applyStatus(B, e, a, m.st); } } return; }
    shoot(B, e, t, e.atk, { el, sp: m && m.k === 'bigBolt' ? 210 : 320, basic: true, big: m && m.k === 'bigBolt' });
    if (m && m.k === 'doubleShot' && (e.hits + 1) % m.every === 0) shoot(B, e, t, e.atk * 0.8, { el, sp: 270, basic: true });
  } else {
    if (m && m.k === 'aoeHeavy') { area(B, e, t.x, t.y, m.r, e.atk, { el }); e.hits++; } else { hurt(B, e, t, e.atk * B.pressure, { el }); if (!t.dead) enemyHit(B, e, t); }
    if (e.tier === 'boss') { ev(B, { k: 'shake', v: 3 }); for (const a of inArea(B, 'a', t.x, t.y, 60)) if (a !== t) hurt(B, e, a, e.atk * 0.5, { el }); }
  }
}
function coreHit(B, e) {
  let n = e.coreDmg * B.pressure; if (!B.leaks && B.agg('firstLeak')) n *= 1 - B.agg('firstLeak') / 100;
  if (B.core.shield > 0) { const a = Math.min(B.core.shield, n); B.core.shield -= a; n -= a; }
  n = Math.max(0, Math.round(n)); B.leaks++; B.leakLanes.add(e.lane); B.core.hp = Math.max(0, B.core.hp - n); ev(B, { k: 'core', n, y: e.y });
}
const CORE = { core: true, dead: false, x: K.coreX, y: LY[1], r: 34, side: 'a' };
// ---------- targeting ----------
function think(B, e) {
  if (e.side === 'a') {
    const F = foes(B, 'a').filter(q => q.x - q.r * 0.6 <= e.maxX + e.push + e.range || q.x < 260);
    if (e.role === 'support') { e.ally = lowest(B, 'a', e) || null; e.target = F.filter(q => dist(q, e) <= e.range + 20).sort((a, b) => a.x - b.x || a.id - b.id)[0] || null; return; }
    if (e.target && (e.target.dead || e.target.hidden)) e.target = null;
    let best = null, bs = 1e9; const doc = B.doctrine;
    for (const q of F) {
      let s;
      if (e.role === 'assassin') { const pr = q.wall ? 300 : ({ caster: -190, support: -230, ranged: -170 }[q.arch] || 0) + (q.tier === 'boss' ? -20 : 0); s = dist(q, e) * 0.55 + pr + (e.star >= 3 ? (q.hp / q.maxHp) * 90 : 0); }
      else if (e.range > 100) s = q.x + Math.abs(q.y - e.y) * (e.role === 'archer' ? 0.7 : 0.4) + (q.wall ? 120 : 0) + (dist(q, e) > e.range + 40 ? 200 : 0);
      else s = dist(q, e) + Math.abs(q.y - e.y) * 0.9 - (q.x < 220 ? 160 : 0) + (q.wall ? 40 : 0);
      if (doc === 'tank' && q.armor >= 8) s -= 80; if (doc === 'ranged' && q.range > 100) s -= 90;
      if (q === e.target) s -= 25;
      if (s < bs) { bs = s; best = q; }
    }
    e.target = best; return;
  }
  // hostile
  if (e.wall) return;
  if (e.taunt && (e.taunt.dead || e.tauntT <= 0)) e.taunt = null;
  if (e.taunt) { e.target = e.taunt; return; }
  const A = pals(B, 'a').filter(a => !a.hidden); let best = null, bs = 1e9;
  for (const a of A) {
    const d = dist(a, e), dx = e.x - a.x; let s = d + Math.abs(a.y - e.y) * 0.8;
    if (e.range > 100) { if (d > e.range + 16) continue; }
    else if (e.flank) { if (a.front && d > 46) continue; if (d > 170) continue; s -= a.front ? 0 : 60; }
    else { const run = e.arch === 'runner', reach = a.role === 'guard' ? (run ? 95 : 135) : run ? 44 : 105; if (dx < -34 || d > reach || Math.abs(a.y - e.y) > (a.role === 'guard' ? 110 : 62)) continue; if (a.role === 'guard') s -= 40; }
    if (s < bs) { bs = s; best = a; }
  }
  if (e.tier === 'boss' && !best) for (const a of A) { const d = dist(a, e); if (d < 170 && d < bs) { bs = d; best = a; } }
  e.target = best;
  if (!best && e.x - K.coreX < (e.range > 100 ? 150 : 40) + CORE.r) e.target = CORE;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// ---------- main step ----------
export function stepBattle(B) {
  if (B.result) return;
  B.t += DT; B.tick++;
  while (B.queue.length && B.queue[0].t <= B.t) { if (B.ents.filter(e => e.side === 'e' && !e.dead).length >= K.maxActive) break; spawn(B, B.queue.shift()); }
  B.pressure = B.t > K.pressureFrom ? 1 + K.pressure * Math.floor((B.t - K.pressureFrom) / 10 + 1) : 1;
  teamPulses(B);
  for (const e of B.ents) {
    e.px = e.x; e.py = e.y; e.animT += DT; if (e.flash > 0) e.flash = Math.max(0, e.flash - DT * 6);
    if (e.dead) { e.deadT += DT; continue; }
    stepEnt(B, e);
  }
  separate(B); stepShots(B); stepZones(B); stepTeles(B);
  if (B.tick % 120 === 0) B.ents = B.ents.filter(e => !e.dead || e.deadT < 1.2);
  finish(B);
}
function finish(B) {
  const en = B.ents.some(e => e.side === 'e' && !e.dead && !e.wall), al = B.ents.some(e => e.side === 'a' && !e.dead && !e.summon);
  if (B.core.hp <= 0) { B.result = { win: false, why: 'core' }; return; }
  if (!en && !B.queue.length) { B.result = { win: true, why: 'clear' }; return; }
  if (!al) B.wipeT += DT;
  if (B.t >= K.limit || B.wipeT > 1.4) {
    // whatever is left breaks through at once: same visible rule for every wave kind
    let threat = 0; for (const e of B.ents) if (e.side === 'e' && !e.dead) threat += e.cost || 0; for (const q of B.queue) { const d = ENEMY_BY_ID[q.id]; threat += d.tier === 'boss' ? CFG.bossBase.cost : CFG.arch[d.arch].cost * (d.tier === 'elite' ? 3 : 1); }
    const n = Math.round(threat * CFG.breach * CFG.difficulty[B.diff].atk); B.core.hp = Math.max(0, B.core.hp - n); B.leaks++; B.breach = n; ev(B, { k: 'core', n, y: LY[1] });
    const bossLeft = B.kind === 'boss' && !B.bossDead;
    B.result = { win: false, why: B.core.hp <= 0 ? 'core' : bossLeft ? 'boss' : B.t >= K.limit ? 'timeout' : 'wipe' };
  }
}
function stepEnt(B, e) {
  if (e.side === 'a' && B.stats[e.iid]) B.stats[e.iid].up += DT;
  tickStatus(B, e); if (e.dead) return;
  for (const k of ['zeal', 'over', 'hard', 'guardT', 'slowT', 'boostT', 'windT', 'snare', 'tauntT', 'reactT', 'silent', 'dropT', 'frozen']) if (e[k] > 0) e[k] -= DT;
  if (e.barrierT > 0) { e.barrierT -= DT; if (e.barrierT <= 0) e.barrier = 0; }
  if (e.regenT > 0) { e.regenT -= DT; healUp(B, e, e, e.regen * DT, true); }
  e.budget.t += DT; if (e.budget.t >= 1) { e.budget.t = 0; e.budget.n = 0; }
  if (e.hidden > 0) { e.hidden -= DT; if (e.hidden <= 0) { e.hidden = 0; ev(B, { k: 'phasein', x: e.x, y: e.y, id: e.id }); } return; }
  if (e.kx) { const s = Math.sign(e.kx) * Math.min(Math.abs(e.kx), 260 * DT); e.x = Math.max(110, Math.min(850, e.x + s)); e.kx -= s; if (Math.abs(e.kx) < 0.5) e.kx = 0; }
  if (e.life !== undefined) { e.life -= DT; if (e.life <= 0) { kill(B, null, e); return; } }
  if (e.stun > 0) { e.stun -= DT; e.anim = 'stun'; return; }
  if (e.wall) return;
  if (e.tier === 'boss' && e.phase === 1 && e.hp <= e.maxHp / 2) { e.phase = 2; e.skillList = e.def.p2; e.skillCd = e.def.p2.map((k, i) => 1.6 + i * 2.2); e.hidden = 0.9; e.st = {}; e.act = null; ev(B, { k: 'phase2', id: e.id, x: e.x, y: e.y }); return; }
  if (e.dash) { const d = e.dash, vx = 520 * DT; e.anim = 'run'; e.x -= Math.min(vx, Math.max(0, e.x - d.x)); e.y += Math.max(-200 * DT, Math.min(200 * DT, d.y - e.y)); for (const a of aliveAllies(B)) if (!d.hit.has(a.id) && Math.abs(a.x - e.x) < 34 && Math.abs(a.y - e.y) < 40) { d.hit.add(a.id); hurt(B, e, a, d.mul, { el: e.el, skill: true }); shove(B, a, 26); } if (e.x <= d.x + 1) { e.dash = null; e.x = Math.max(150, e.x); } return; }
  if (e.mod) modTick(B, e);
  if (e.echo) { e.echo.t -= DT; if (e.echo.t <= 0) { const q = e.echo; e.echo = null; area(B, e, q.x, q.y, q.r, e.atk * 0.5, { el: e.el, skill: true }); } }
  const slow = slowOf(B, e), haste = Math.min(K.hasteCap, e.haste + (e.over > 0 ? 0.2 : 0));
  // skills of elites / bosses
  if (e.skillList && e.x < 820) { const cm = (CFG.difficulty[B.diff].bossCd || 1); for (let i = 0; i < e.skillList.length; i++) { e.skillCd[i] -= DT; if (e.skillCd[i] <= 0 && !e.act && !B.teles.some(t => t.src === e)) { if (useSkill(B, e, e.skillList[i])) { e.skillCd[i] = e.skillList[i].cd * cm; e.act = { k: 'skill', t: 0, dur: 0.8, hit: 9 }; } else e.skillCd[i] = 0.7; } } }
  if (e.side === 'a') {
    e.cdSkill -= DT * (e.silent > 0 ? 0 : 1) / (1 - e.cdr); if (e.star >= 5) e.cdUlt -= DT;
    if (e.star >= 5 && e.cdUlt <= 0 && !e.act && foes(B, 'a').some(q => q.x < e.maxX + e.range + 60)) { e.cdUlt = ultimate(B, e); e.act = { k: 'skill', t: 0, dur: 0.8, hit: 9 }; }
  }
  if ((B.tick + e.id) % 6 === 0 || !e.target && (B.tick + e.id) % 3 === 0) think(B, e);
  if (e.act) {
    const a = e.act; a.t += DT * (a.k === 'atk' ? 1 + haste : 1); e.anim = a.k;
    if (!a.done && a.t >= a.hit) { a.done = true; if (a.k === 'atk') strike(B, e, a.tgt); else if (a.k === 'skill') cast(B, e); }
    if (a.t >= a.dur) e.act = null;
    if (a.k === 'skill' || a.t < a.hit) return;
  }
  const t = e.target; e.cd -= DT * (1 + haste) * (1 - slow);
  // allied skills
  if (e.side === 'a' && e.cdSkill <= 0 && !e.act) {
    let ok = false, tg = t;
    if (e.role === 'support') { tg = e.ally; ok = !!tg && tg.hp < tg.maxHp * 0.92; }
    else if (e.role === 'guard') ok = foes(B, 'a').some(q => dist(q, e) < 125);
    else if (e.role === 'warrior') ok = t && Math.abs(t.x - e.x) < 70 + t.r && Math.abs(t.y - e.y) < 60;
    else if (e.role === 'assassin') ok = t && t.x < e.maxX + e.push + 40;
    else ok = t && dist(t, e) <= e.range + 24;
    if (ok) { e.cdSkill = ROLE[e.role].cd; e.act = { k: 'skill', t: 0, dur: 0.62, hit: 0.26, tgt: tg }; ev(B, { k: 'cast', id: e.id, el: e.el, role: e.role }); return; }
  }
  if (t && !t.dead) {
    const dx = t.x - e.x, ad = Math.abs(dx), dy = Math.abs(t.y - e.y), melee = e.range < 100;
    const reach = e.range + (t.r || 16) * (melee ? 0.8 : 0.5), inR = melee ? ad <= reach && dy < 30 + (t.core ? 200 : 0) + (t.r > 30 ? 40 : 0) : Math.hypot(dx, dy) <= reach + (t.core ? 60 : 0);
    if (inR) {
      if (ad > 4) e.face = dx > 0 ? 1 : -1; e.anim = e.act ? e.anim : 'idle';
      if (e.cd <= 0 && !e.act) { const dur = Math.min(0.5, e.iv * 0.7); e.act = { k: 'atk', t: 0, dur, hit: dur * 0.45, tgt: t }; e.cd = e.iv; }
      if (!melee && e.side === 'e' && !t.core && !e.act && ad > 150) move(B, e, t.x, e.homeY, Math.max(slow, 0.65)); // ranged foes creep in while reloading
      return;
    }
    move(B, e, t.core ? t.x : t.x - Math.sign(dx || 1) * reach * 0.86, t.core ? e.homeY : melee ? t.y : e.homeY, slow); return;
  }
  if (e.side === 'a' && B.t > 6 && B.ents.some(q => q.side === 'e' && !q.dead && !q.hidden && q.x < 780)) e.push = Math.min(420, e.push + 60 * DT);
  if (e.side === 'a') { if (Math.abs(e.x - e.homeX) > 3 || Math.abs(e.y - e.homeY) > 3) move(B, e, e.homeX, e.homeY, slow); else { e.anim = 'idle'; e.face = 1; } }
  else move(B, e, K.coreX, e.homeY, slow);
}
function move(B, e, tx, ty, slow) {
  if (e.snare > 0) { e.anim = 'idle'; return; }
  if (e.side === 'a') tx = Math.max(112, Math.min(e.maxX + e.push, tx));
  const sp = e.speed * (1 - slow) * (1 + (e.boost || 0) + (e.boostT > 0 ? e.boostV : 0) + (e.windT > 0 ? e.windV : 0)) * (e.tier === 'boss' && e.x > 640 ? 1.6 : 1) * DT;
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 0.5) { e.anim = 'idle'; return; }
  const k = Math.min(1, sp / d); const mx = dx * k; e.x += mx; e.y += Math.max(-sp, Math.min(sp, dy * k * 1.6)); e.y = Math.max(LY[0] - 40, Math.min(LY[2] + 40, e.y));
  if (Math.abs(mx) > 0.02) e.face = mx > 0 ? 1 : -1; e.anim = 'walk'; e.walk += Math.abs(sp);
}
function separate(B) {
  const L = B.ents.filter(e => !e.dead && !e.hidden && !e.wall && !e.dash);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (a.side !== b.side) continue; const dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * 0.85;
    if (Math.abs(dx) < m && Math.abs(dy) < 20) { const p = (m - Math.abs(dx)) * 0.06 * (dx === 0 ? (a.id & 1 ? 1 : -1) : Math.sign(dx)); if (a.tier !== 'boss') a.x -= p; if (b.tier !== 'boss') b.x += p; const q = (dy === 0 ? (a.id & 1 ? 0.12 : -0.12) : Math.sign(dy) * 0.12); if (a.side === 'e') { a.y -= q; b.y += q; } }
  }
}
function stepShots(B) {
  for (const s of B.shots) {
    s.px = s.x; s.py = s.y; s.life -= DT;
    if (s.tgt && (s.tgt.dead || s.tgt.hidden)) { const c = B.ents.filter(e => !e.dead && !e.hidden && e.side !== s.side && !s.hit.has(e.id) && Math.hypot(e.x - s.x, e.y - 34 - s.y) < 130).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y) || a.id - b.id)[0]; s.tgt = c || null; if (!c) s.life = 0; }
    if (s.life <= 0 || !s.tgt) { s.life = 0; continue; }
    const ty = s.tgt.y - (s.tgt.r > 30 ? 60 : 32), dx = s.tgt.x - s.x, dy = ty - s.y, d = Math.hypot(dx, dy), v = s.o.sp * DT; s.a = Math.atan2(dy, dx);
    if (d <= v + 8) {
      const t = s.tgt; s.hit.add(t.id); s.x = t.x; s.y = ty; 
      if (t.core) coreHit(B, s.src);
      else {
        const h = hurt(B, s.src, t, s.dmg * (s.side === 'e' ? B.pressure : 1), { el: s.o.el, skill: s.o.skill, shot: true });
        if (!t.dead && h > 0) { if (s.o.twist) twistHit(B, s.src, t, h); else if (s.side === 'a' ? s.o.st === true : false) applyStatus(B, s.src, t, s.src.status); if (s.side === 'e') { if (s.o.basic) enemyHit(B, s.src, t); if (typeof s.o.st === 'string') applySt(B, s.src, t, s.o.st); } }
        if (s.o.pierce > 0) { s.o = { ...s.o, pierce: s.o.pierce - 1 }; s.dmg *= 0.75; const n = B.ents.filter(e => !e.dead && !e.hidden && e.side !== s.side && !s.hit.has(e.id) && (e.x - t.x) * s.src.face > -10 && Math.abs(e.y - t.y) < 60 && Math.abs(e.x - t.x) < 200).sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x) || a.id - b.id)[0]; if (n) { s.tgt = n; continue; } }
      }
      s.life = 0;
    } else { s.x += dx / d * v; s.y += dy / d * v; }
  }
  B.shots = B.shots.filter(s => s.life > 0);
}
function stepZones(B) {
  for (const z of B.zones) { z.t -= DT; z.tick -= DT; if (z.tick <= 0) { z.tick += 0.7; for (const e of inArea(B, z.side === 'e' ? 'a' : 'e', z.x, z.y, z.r)) { hurt(B, z.src, e, z.dmg, { el: z.el, dot: true }); if (z.st && !e.dead) applySt(B, z.src, e, z.st, 0.6); } } }
  B.zones = B.zones.filter(z => z.t > 0);
}
function stepTeles(B) {
  const done = []; for (const t of B.teles) { t.t += DT; if (t.src.dead && t.shape !== 'circle') { t.t = 99; t.cancel = true; } if (t.t >= t.dur) done.push(t); }
  if (done.length) { B.teles = B.teles.filter(t => t.t < t.dur); for (const t of done) if (!t.cancel) t.fire(); }
}
function teamPulses(B) { // six-piece element bonuses
  const P = B.syn.bonus, A = () => pals(B, 'a').filter(e => !e.summon);
  for (const k of ['pulseFire', 'pulseIce', 'pulseVolt', 'pulseNature', 'pulseEarth', 'pulseWater', 'pulseLight', 'pulseShadow']) {
    if (!P[k]) continue; B.pulses[k] = (B.pulses[k] === undefined ? P[k] * 0.5 : B.pulses[k]) - DT; if (B.pulses[k] > 0) continue;
    const F = foes(B, 'a').filter(e => e.x < 760).sort((a, b) => a.x - b.x || a.id - b.id), al = A(); if (!al.length || (!F.length && k !== 'pulseNature')) { B.pulses[k] = 0.5; continue; }
    const s = al.slice().sort((a, b) => b.atk - a.atk || a.id - b.id)[0], t = F[0]; B.pulses[k] = P[k]; ev(B, { k: 'pulse', id: k });
    if (k === 'pulseFire') area(B, s, t.x, t.y, 80, s.atk * 1.4, { el: 'fire', st: 'burn', skill: true });
    if (k === 'pulseIce') for (const e of F) { e.slowT = 2; e.slowV = 0.35; applyStatus(B, s, e, 'chill'); }
    if (k === 'pulseVolt') chainHit(B, s, t, 5, s.atk * 0.9, 'volt', 'shock');
    if (k === 'pulseNature' && B.ents.filter(e => e.summon && !e.dead).length < K.maxSummon) { const e = base(B, 'a', 340, LY[1], 1); Object.assign(e, { summon: true, role: 'guard', el: 'nature', key: 'guard:nature', star: 1, hp: s.maxHp * 0.6, maxHp: s.maxHp * 0.6, atk: s.atk * 0.4, iv: 1.2, armor: 10, speed: 45, range: 40, homeX: 340, homeY: LY[1], maxX: 460, skills: ['none', 'poison'], status: 'poison', cdSkill: 99, cdUlt: 99, life: 14, sk: 1 }); }
    if (k === 'pulseEarth') { const f = al.find(e => e.front) || al[0]; area(B, f, f.x + 20, f.y, 95, s.atk * 1.1, { el: 'earth', st: 'fracture', push: 24, skill: true }); }
    if (k === 'pulseWater') for (const a of al) healUp(B, s, a, a.maxHp * 0.08);
    if (k === 'pulseLight') for (const a of al) addBarrier(B, a, 15 * B.flat, 5);
    if (k === 'pulseShadow') for (const e of F.slice(0, 3)) { hurt(B, s, e, s.atk * 1.1, { el: 'shadow', skill: true }); if (!e.dead) applyStatus(B, s, e, 'curse'); ev(B, { k: 'boom', x: e.x, y: e.y, r: 34, el: 'shadow' }); }
  }
  if (B.counters.cleanses > 0) { const b = pals(B, 'a').find(e => Object.keys(e.st).length >= 1 && e.hp < e.maxHp * 0.6); if (b) { b.st = {}; B.counters.cleanses--; ev(B, { k: 'cleanse', x: b.x, y: b.y - 40 }); } }
}
export function runBattle(o) { const B = createBattle({ ...o, quiet: true }); let g = 0; while (!B.result && g++ < 60 * 100) stepBattle(B); return B; }
