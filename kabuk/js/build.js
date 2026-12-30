// Ganimet üretimi, ızgara kuralları ve sırttaki düzenin savaş gücüne çevrilmesi.
import { ITEMS, RARITY, LEVEL_MUL, MAX_LEVEL, TRAITS, TRAIT_LV, AFFIXES, LEGENDS, SHELLS, hasCell, recipeOf, STOPS, ROUTES, ROUTE_ELITE } from './data.js';

export function rng32(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.pick = a => a[Math.floor(f() * a.length)];
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  return f;
}
let uid = 1;
export const bumpUid = n => { uid = Math.max(uid, n + 1); };
export const defOf = it => ITEMS[it.id];
const dmgKinds = ['pierce', 'thrust', 'bolt', 'slam', 'bomb', 'chain', 'steam', 'all', 'beam', 'dice'];
export const doesDmg = d => !!d.fx && d.fx.some(f => dmgKinds.includes(f.k));

/* ---------- ganimet ---------- */
export function rollRarity(rnd, stop, luck = 0, min = 0) {
  const L = 0.07 * stop + luck, base = [60, 25, 9, 2.6, 0.7];
  const w = base.map((b, i) => (i < min ? 0 : b * Math.pow(1 + L, i)));
  let x = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((x -= w[i]) <= 0) return i;
  return 4;
}
export function rollAffixes(rnd, def, n, have = []) {
  const out = [...have], keys = Object.keys(AFFIXES);
  let guard = 0;
  while (out.length < n && guard++ < 60) {
    const k = rnd.pick(keys), a = AFFIXES[k];
    if (out.some(o => o.a === k) || (a.need === 'dmg' && !doesDmg(def)) || (a.need === 'cd' && !def.cd)) continue;
    out.push({ a: k, v: rnd.int(a.r[0], a.r[1]) });
  }
  return out;
}
export function makeItem(rnd, id, rar = 0, lvl = 1) {
  const def = ITEMS[id], it = { uid: uid++, id, lvl, rar, aff: rollAffixes(rnd, def, RARITY[rar].aff) };
  if (rar === 4) it.leg = rollLegend(rnd, def);
  return it;
}
function rollLegend(rnd, def) {
  return rnd.pick(Object.keys(LEGENDS).filter(k => { const n = LEGENDS[k].need; return !n || (n === 'dmg' ? doesDmg(def) : def.cd); }));
}
export function rollItem(rnd, { stop = 1, luck = 0, min = 0, trait = null } = {}) {
  const tMax = stop < 3 ? 1.35 : stop < 5 ? 2 : 3;
  const pool = Object.values(ITEMS).filter(d => !d.fuse && d.t <= Math.ceil(tMax) && (!trait || d.tr.includes(trait)));
  const w = pool.map(d => (d.t === 1 ? 10 : d.t === 2 ? (stop < 3 ? 3 : 9) : 5));
  let x = rnd() * w.reduce((a, b) => a + b, 0), def = pool[0];
  for (let i = 0; i < pool.length; i++) if ((x -= w[i]) <= 0) { def = pool[i]; break; }
  return makeItem(rnd, def.id, rollRarity(rnd, stop, luck, min));
}
export function itemName(it) {
  const d = defOf(it);
  if (it.leg) return LEGENDS[it.leg].n + ' ' + d.n;
  return (it.aff[0] ? AFFIXES[it.aff[0].a].n + ' ' : '') + d.n;
}
export const sellValue = it => Math.round([1, 2, 4, 8, 16][it.rar] * (1 + 0.8 * (it.lvl - 1)) + (defOf(it).fuse ? 5 : 0) + (defOf(it).t - 1));
export const polishCost = it => [6, 12, 24, 48][it.rar];
export function polish(rnd, it) {
  it.rar++; it.aff = rollAffixes(rnd, defOf(it), RARITY[it.rar].aff, it.aff);
  if (it.rar === 4) it.leg = rollLegend(rnd, defOf(it));
}
export function combineKind(a, b) {
  if (!a || !b || a.uid === b.uid) return null;
  if (a.id === b.id && a.lvl === b.lvl && a.lvl < MAX_LEVEL) return 'merge';
  return recipeOf(a.id, b.id) ? 'fuse' : null;
}
export function combine(rnd, a, b) {
  const hi = a.rar >= b.rar ? a : b, lo = hi === a ? b : a, kind = combineKind(a, b);
  const id = kind === 'fuse' ? recipeOf(a.id, b.id).to : a.id, def = ITEMS[id];
  const it = { uid: uid++, id, lvl: kind === 'fuse' ? Math.max(a.lvl, b.lvl) : a.lvl + 1, rar: Math.max(hi.rar, kind === 'fuse' ? 2 : 0), aff: [] };
  const ok = x => { const n = AFFIXES[x.a].need; return !n || (n === 'dmg' ? doesDmg(def) : def.cd); };
  for (const x of [...hi.aff, ...lo.aff]) if (ok(x) && it.aff.length < RARITY[it.rar].aff) { const same = it.aff.find(y => y.a === x.a); if (same) same.v = Math.max(same.v, x.v); else it.aff.push({ ...x }); }
  it.aff = rollAffixes(rnd, def, RARITY[it.rar].aff, it.aff);
  if (it.rar === 4) it.leg = hi.leg || rollLegend(rnd, def);
  return it;
}

/* ---------- ızgara ---------- */
export function cellMap(run, skip) {
  const m = {};
  for (const it of run.placed) { if (it === skip) continue; const d = defOf(it); for (let x = 0; x < d.w; x++) for (let y = 0; y < d.h; y++) m[(it.c + x) + ',' + (it.r + y)] = it; }
  return m;
}
export function fits(shell, def, c, r) {
  for (let x = 0; x < def.w; x++) for (let y = 0; y < def.h; y++) if (!hasCell(shell, c + x, r + y)) return false;
  return true;
}
export function blockers(run, def, c, r, skip) {
  const m = cellMap(run, skip), s = new Set();
  for (let x = 0; x < def.w; x++) for (let y = 0; y < def.h; y++) { const o = m[(c + x) + ',' + (r + y)]; if (o) s.add(o); }
  return [...s];
}
export function findSpot(run, def, skip) {
  const sh = SHELLS[run.shell];
  for (let r = 0; r < sh.H; r++) for (let c = sh.W - 1; c >= 0; c--) if (fits(sh, def, c, r) && !blockers(run, def, c, r, skip).length) return { c, r };
  return null;
}
export function neighborsOf(run, it) {
  const d = defOf(it), m = cellMap(run), s = new Set();
  const look = (c, r) => { const o = m[c + ',' + r]; if (o && o !== it) s.add(o); };
  for (let x = 0; x < d.w; x++) { look(it.c + x, it.r - 1); look(it.c + x, it.r + d.h); }
  for (let y = 0; y < d.h; y++) { look(it.c - 1, it.r + y); look(it.c + d.w, it.r + y); }
  return [...s];
}

/* ---------- düzen → savaş gücü ---------- */
export const powerMul = it => LEVEL_MUL[it.lvl] * RARITY[it.rar].mul;
export function computeBuild(run) {
  const sh = SHELLS[run.shell], P = sh.pas, placed = run.placed;
  const tr = {}; for (const k in TRAITS) tr[k] = 0;
  for (const it of placed) for (const t of defOf(it).tr) tr[t] += it.leg === 'katip' ? 2 : 1;
  if (P.tr) tr[P.tr]++;
  const lv = {}; for (const k in tr) lv[k] = tr[k] >= TRAIT_LV[1] ? 2 : tr[k] >= TRAIT_LV[0] ? 1 : 0;
  // Ağırlık merkezi: sağ (ön) = hücum, sol (arka) = siper
  let kg = 3, mx = 0, balMul = 1;
  for (const it of placed) { const d = defOf(it); kg += d.kg; mx += d.kg * (it.c + d.w / 2 - sh.W / 2) / (sh.W / 2); if (d.pas?.bal) balMul += d.pas.bal * Math.min(2, powerMul(it)); }
  const lean = Math.max(-1, Math.min(1, mx / kg));
  const stance = lean > 0.2 ? 'hucum' : lean < -0.2 ? 'siper' : 'denge', amt = Math.min(1, (Math.abs(lean) - 0.2) / 0.45 + 0.35);
  const st = { atkSpd: stance === 'hucum' ? 0.24 * amt * balMul : 0, guard: stance === 'siper' ? Math.min(0.6, 0.3 * amt * balMul) : 0, crit: stance === 'denge' ? 0.12 * balMul : 0 };
  const lvl = (run.stop || 1) - 1;
  let hp = sh.hp + lvl * 9 + (lv.mercan === 2 ? 80 : lv.mercan === 1 ? 30 : 0), armor = P.armor || 0;
  const g = { spd: (P.spd || 0) + (lv.muzik === 2 ? 0.2 : lv.muzik === 1 ? 0.08 : 0) + st.atkSpd, dmg: P.dmg || 0, loot: (P.loot || 0) + (lv.define === 2 ? 2 : lv.define === 1 ? 1 : 0), luck: (P.luck || 0) + (lv.define === 2 ? 0.3 : 0), lootPct: 0, killPearl: 0, endPearl: 0, save: 0 };
  const items = placed.map(it => ({ it, def: defOf(it), pw: powerMul(it), dmg: 1 + g.dmg, spd: 1 + g.spd, crit: 0.05 + st.crit, critX: 2, echo: 0, leech: 0, poison: 0, burn: 0, near: [], mirror: null }));
  const by = new Map(items.map(x => [x.it, x]));
  for (const x of items) {
    const d = x.def, p = Math.sqrt(x.pw);
    for (const o of neighborsOf(run, x.it)) { const y = by.get(o); x.near.push(y); if (d.aura) { y.dmg += (d.aura.dmg || 0) * p; y.spd += (d.aura.spd || 0) * p; y.crit += (d.aura.crit || 0) * p; y.echo += (d.aura.echo || 0) * p; } }
    for (const a of x.it.aff) {
      if (a.a === 'keskin') x.dmg += a.v / 100; else if (a.a === 'cevik') x.spd += a.v / 100; else if (a.a === 'ugurlu') x.crit += a.v / 100; else if (a.a === 'susuz') x.leech += a.v / 100;
      else if (a.a === 'yankili') x.echo += a.v / 100; else if (a.a === 'zehirli') x.poison += a.v; else if (a.a === 'kizgin') x.burn += a.v; else if (a.a === 'yosunlu') hp += a.v; else if (a.a === 'nasirli') armor += a.v; else if (a.a === 'acgozlu') g.lootPct += a.v / 100;
    }
    const q = d.pas || {};
    hp += (q.hp || 0) * x.pw; armor += (q.armor || 0) * x.pw; g.loot += q.loot || 0; g.endPearl += Math.round((q.endPearl || 0) * p); if (q.killPearl) g.killPearl += q.killPearl * p; if (q.save) g.save += 1;
    if (x.it.leg === 'katip') hp += 40;
    if (x.it.leg === 'piri') { x.crit += 0.2; x.critX = 4; }
    if (d.tr.includes('avci') && lv.avci) { x.crit += lv.avci === 2 ? 0.3 : 0.15; if (lv.avci === 2) x.critX = Math.max(3, x.critX); }
    if (d.tr.includes('barut') && lv.barut) x.dmg += 0.15;
  }
  const m = cellMap(run);
  for (const x of items) if (x.def.pas?.mirror) { const o = m[(x.it.c + 1) + ',' + x.it.r]; if (o && by.get(o).def.cd && !by.get(o).def.pas?.mirror) x.mirror = by.get(o); }
  hp = Math.round(hp); armor = Math.round(armor);
  return { shell: sh, items, tr, lv, lean, stance, st, kg: kg - 3, hp, armor, g, power: 0 };
}

/* Tahmini güç: hem oyuncuya gösterilen sayı hem de "Otomatik diz"in ölçütü */
export function scoreBuild(b) {
  let dps = 3, sus = 0;
  const psn = b.lv.zehir ? 1.4 : 1, brn = b.lv.buhar ? 1.4 : 1;
  const val = x => {
    let d = 0, s = 0; const m = x.pw * x.dmg * (1 + Math.min(1, x.crit) * (x.critX - 1));
    const st = (f, n) => ((f.poison || 0) * x.pw + x.poison) * 4 * psn * n + ((f.burn || 0) * x.pw + x.burn) * 2.2 * brn * n;
    for (const f of x.def.fx || []) {
      if (f.k === 'pierce') d += f.d * m * 1.5 + st(f, 1.5); else if (f.k === 'thrust') d += f.d * m * (1 + 0.5 * (f.n - 1)) + st(f, f.n);
      else if (f.k === 'bolt') d += (f.d * m + st(f, 1)) * (f.n || 1); else if (f.k === 'slam' || f.k === 'bomb') d += (f.d * m + st(f, 1)) * 1.7 * (b.lv.barut === 2 && f.k === 'bomb' ? 1.35 : 1);
      else if (f.k === 'chain') { const n = f.n + [0, 1, 3][b.lv.firtina]; d += (f.d * m + st(f, 1)) * (1 + 0.55 * (n - 1)); } else if (f.k === 'steam') d += (f.d * m + st(f, 1)) * (1 + 0.55 * (f.n - 1));
      else if (f.k === 'all') d += (f.d * m + st(f, 1)) * 2.4; else if (f.k === 'beam') d += f.d * m * 1.8; else if (f.k === 'dice') d += f.d * 7 * m * 1.3;
      else if (f.k === 'heal' || f.k === 'armor') s += f.v * x.pw; else if (f.k === 'ramp') d += 6; else if (f.k === 'haste') d += x.near.length * 5 * f.v * x.pw; else if (f.k === 'spin') d += x.near.length ? 26 * x.pw : 0;
    }
    return [d, s];
  };
  for (const x of b.items) {
    if (x.def.cd) { const [d, s] = val(x), rate = x.spd * (1 + x.echo) / x.def.cd * (x.it.leg === 'turgut' ? 1.67 : 1); dps += d * rate; sus += (s + d * x.leech * 0.6) * rate; if (x.it.leg === 'evliya') dps += 8; }
    if (x.mirror) { const [d, s] = val(x.mirror), r = x.def.pas.mirror * Math.sqrt(x.pw) * x.mirror.spd / x.mirror.def.cd; dps += d * r; sus += s * r; }
  }
  const ehp = (b.hp + b.armor + sus * 14 + b.g.save * 45) / (1 - b.st.guard);
  return { dps, ehp, power: Math.round(Math.sqrt(dps * ehp) * 1.6) };
}

/* Otomatik diz: rastgele denemelerden en güçlüsünü seçer */
export function autoArrange(run, tries = 160, seed = 7) {
  const rnd = rng32(seed), all = [...run.placed, ...run.bag], sh = SHELLS[run.shell];
  const size = it => defOf(it).w * defOf(it).h;
  const base = it => powerMul(it) * (defOf(it).t * 0.35 + 1) / Math.pow(size(it), 0.35);
  let best = null;
  const consider = placed => { const b = computeBuild({ ...run, placed }), s = scoreBuild(b).power; if (!best || s > best.s) best = { s, placed: placed.map(p => ({ it: p, c: p.c, r: p.r })) }; };
  const orig = new Map(all.map(i => [i, [i.c, i.r]]));
  if (run.placed.length) consider(run.placed);
  for (let k = 0; k < tries; k++) {
    const order = all.map(it => [base(it) * (0.45 + rnd() * 1.1), it]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const placed = [], occ = {};
    for (const it of order) {
      const d = defOf(it), spots = [];
      for (let r = 0; r < sh.H; r++) for (let c = 0; c < sh.W; c++) {
        if (!fits(sh, d, c, r)) continue; let ok = true;
        for (let x = 0; x < d.w && ok; x++) for (let y = 0; y < d.h; y++) if (occ[(c + x) + ',' + (r + y)]) { ok = false; break; }
        if (ok) spots.push([c, r]);
      }
      if (!spots.length) continue;
      const [c, r] = rnd() < 0.5 ? spots[0] : rnd.pick(spots); it.c = c; it.r = r; placed.push(it);
      for (let x = 0; x < d.w; x++) for (let y = 0; y < d.h; y++) occ[(c + x) + ',' + (r + y)] = 1;
    }
    consider(placed);
  }
  for (const [i, [c, r]] of orig) { i.c = c; i.r = r; }
  if (!best) return run;
  const set = new Set(best.placed.map(p => p.it));
  for (const p of best.placed) { p.it.c = p.c; p.it.r = p.r; }
  run.placed = best.placed.map(p => p.it); run.bag = all.filter(i => !set.has(i));
  for (const i of run.bag) { delete i.c; delete i.r; }
  return run;
}

/* ---------- koşu ---------- */
export function newRun(seed) {
  const rnd = rng32(seed), run = { v: 1, seed, stop: 1, hearts: 3, pearls: 6, shell: 'konserve', placed: [], bag: [], net: 0, kills: 0, looted: 0, time: 0, fuses: 0, best: {}, phase: 'prep' };
  run.bag.push(makeItem(rnd, 'zipkin', 1), makeItem(rnd, 'caydanlik', 0), makeItem(rnd, 'sunger', 0), makeItem(rnd, 'simit', 0));
  return run;
}
export function routesFor(run) {
  const S = STOPS[run.stop - 1], rnd = rng32(run.seed * 31 + run.stop * 977), z = run.stop <= 5 ? 1 : 2;
  if (S.boss) return [{ boss: S.boss, n: S.boss === 'baron' ? 'Paslı Baron' : 'Kandilli Canavarı', d: S.boss === 'baron' ? 'Hattın haracını o toplar.' : 'Işığa sakın bakma.', f: S.boss === 'baron' ? [['baron', 1], ['hamsi', 4]] : [['fener', 1], ['yavru', 3]], rw: { k: 'boss' } }];
  if (run.stop === 1) return [{ ...ROUTES[0], n: 'İlk Dalış', d: 'Birkaç meraklı hamsi.', f: [['hamsi', 9]], rw: { k: 'bol' } }];
  const pool = ROUTES.filter(r => r.z === z || (z === 2 && r.z === 1 && rnd() < 0.35)), out = [];
  const tkeys = Object.keys(TRAITS), rws = [{ k: 'bol' }, { k: 'kalite' }, { k: 'inci' }, { k: 'aile', t: rnd.pick(tkeys) }, { k: 'aile', t: rnd.pick(tkeys) }];
  if (run.hearts < 3) rws.push({ k: 'kalp' });
  while (out.length < (run.stop === 2 ? 2 : 3) && pool.length) {
    const r = pool.splice(Math.floor(rnd() * pool.length), 1)[0], w = rws.splice(Math.floor(rnd() * rws.length), 1)[0];
    out.push({ ...r, rw: w });
  }
  if (run.stop >= 3 && (run.stop % 2 === 1 || rnd() < 0.4)) out[out.length - 1] = { ...ROUTE_ELITE, rw: { k: 'haydut' } };
  return out;
}
export const REWARD_TEXT = {
  bol: () => 'Bol ganimet: +2 eşya', kalite: () => 'Kaliteli: 1 eşya en az Nadir', inci: () => '+9 inci', aile: r => `2 ${TRAITS[r.t].n} eşyası`, kalp: () => '+1 can simidi',
  haydut: () => 'Rakibin eşyalarından 1 tanesi senin', boss: () => 'Efsanevi eşya ve yeni kabuk',
};
export function rollLoot(run, build, route, drops, won) {
  const rnd = rng32(run.seed * 7 + run.stop * 131 + run.hearts * 17), s = run.stop, o = { stop: s, luck: build.g.luck }, out = [];
  if (!won) { for (let i = 0; i < 2; i++) out.push(rollItem(rnd, { ...o, luck: 0.3 })); return { items: out, pearls: 4, heart: 0 }; }
  let n = 3 + build.g.loot + drops; if (rnd() < build.g.lootPct) n++;
  let pearls = 4 + Math.floor(s / 2), heart = 0; const k = route.rw.k;
  if (k === 'bol') n += 2; if (k === 'kalite') out.push(rollItem(rnd, { ...o, min: 2 })); if (k === 'inci') pearls += 9;
  if (k === 'aile') for (let i = 0; i < 2; i++) out.push(rollItem(rnd, { ...o, trait: route.rw.t })); if (k === 'kalp') heart = 1;
  if (k === 'boss') { out.push(rollItem(rnd, { ...o, min: 4 }), rollItem(rnd, { ...o, min: 3 })); pearls += 12; }
  while (n-- > 0) out.push(rollItem(rnd, o));
  return { items: out.sort((a, b) => a.rar - b.rar), pearls, heart };
}
export function eliteLoadout(run) {
  const rnd = rng32(run.seed * 13 + run.stop * 71), out = [], ids = new Set();
  while (out.length < 3) { const it = rollItem(rnd, { stop: run.stop + 1, luck: 0.8, min: 1 }); if (!ids.has(it.id)) { ids.add(it.id); out.push(it); } }
  return out;
}
export const BAG_MAX = 12;
export const itemRank = it => powerMul(it) * (1 + defOf(it).t * 0.2) + (it.keep ? 100 : 0);
export function overflow(run) { return run.bag.length <= BAG_MAX ? [] : [...run.bag].sort((a, b) => itemRank(a) - itemRank(b)).slice(0, run.bag.length - BAG_MAX); }
