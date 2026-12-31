// İtibar, hedef motoru (görev/olay/festival), hikâyeler, başarılar, bölümler.
import { RANKS, EVENTS, FESTIVALS, QUESTS, CHAPTERS, ACHIEVEMENTS, REGULARS, RECIPES, FURNITURE, SEASON_DECOR, STORY_REWARD, ITEMS } from '../content/data.js';
import { addTo, minuteOf, seasonOf } from '../core/util.js';
import { canMake, hasStation } from './state.js';
import { activeSeats, tableSeats } from './service.js';
import { money, gainFurn } from './economy.js';

export function ambienceParts(S) {
  const kinds = new Set(S.furn.filter((f) => FURNITURE[f.fid] && FURNITURE[f.fid].kind === 'decor').map((f) => f.fid));
  const season = SEASON_DECOR[seasonOf(S.day)].every((d) => kinds.has(d));
  return { base: 20, decor: Math.min(45, kinds.size * 3), kinds: kinds.size, hearth: kinds.has('hearth') && S.hearthOn ? 15 : 0, veranda: S.exp >= 3 ? 10 : 0, season: season ? 10 : 0 };
}
export function ambience(S) { const p = ambienceParts(S); return Math.min(100, p.base + p.decor + p.hearth + p.veranda + p.season); }
export const eventDef = (S) => (S.event ? EVENTS[S.event.id] : null);

// ---- Ortak hedef motoru ----
export const flatGoal = (goal) => goal.flatMap((g) => (g.any ? g.any : [g]));
export const newProg = (goal) => flatGoal(goal).map(() => ({ n: 0, set: [] }));
export function goalDone(goal, prog) {
  let i = 0;
  return goal.every((g) => { if (g.any) { const r = g.any.some((c, k) => prog[i + k].n >= c.n); i += g.any.length; return r; } return prog[i++].n >= g.n; });
}
const matchLine = (c, l) => {
  const r = RECIPES[l.recipeId];
  if (c.role && !c.role.includes(r.role)) return false;
  if (c.tag && !c.tag.some((t) => r.tags.includes(t))) return false;
  if (c.special && !l.special) return false;
  if (c.after && l.min < c.after) return false;
  return true;
};
function applyFact(goal, prog, f) {
  flatGoal(goal).forEach((c, i) => {
    const p = prog[i];
    const uniq = (v) => { if (!p.set.includes(v)) { p.set.push(v); p.n = p.set.length; } };
    if (f.k === 'sale') {
      if (c.t === 'customers') { if ((!c.profile || c.profile.includes(f.profile)) && (!c.after || f.min >= c.after) && (!c.ambience || f.amb >= c.ambience)) p.n++; }
      else if (c.t === 'portions') p.n += f.lines.filter((l) => matchLine(c, l)).length;
      else if (c.t === 'distinct') f.lines.filter((l) => matchLine(c, l)).forEach((l) => uniq(l.recipeId));
      else if (c.t === 'quick') { if (f.quick) p.n++; } else if (c.t === 'regulars') { if (f.regular) p.n++; } else if (c.t === 'tables') uniq(f.table);
      else if (c.t === 'dayCustomers') { if (p.n >= c.n) return; if (p.day !== f.day) { p.day = f.day; p.n = 0; } p.n++; }
    } else if (f.k === 'batch' && c.t === 'batches') { if ((!c.station || c.station === f.station) && (!c.wood || f.wood >= c.wood)) p.n++; }
    else if (f.k === 'order' && c.t === 'orders') uniq(f.day);
    else if (f.k === 'wood' && c.t === 'wood') p.n += f.qty;
    else if (f.k === 'decor' && c.t === 'decor') { if (f.fresh || c.anyPlaced) p.n++; }
    else if ((f.k === 'harvest' || f.k === 'veg') && c.t === 'harvest') p.n += f.qty;
  });
}
export function fact(G, f) {
  const S = G.S;
  if (S.event && !S.event.done) { applyFact(EVENTS[S.event.id].goal, S.event.prog, f); if (goalDone(EVENTS[S.event.id].goal, S.event.prog)) { S.event.done = true; money(G, 'festivals', EVENTS[S.event.id].gold); G.emit('eventDone', { id: S.event.id, gold: EVENTS[S.event.id].gold }); } }
  if (S.festival && !S.festival.done) {
    const d = FESTIVALS[S.festival.id]; applyFact(d.goal, S.festival.prog, f);
    if (goalDone(d.goal, S.festival.prog)) { S.festival.done = true; const first = !S.cups[S.festival.id]; S.cups[S.festival.id] = (S.cups[S.festival.id] || 0) + 1; money(G, 'festivals', d.gold); G.emit('festDone', { id: S.festival.id, gold: d.gold, first }); }
  }
  for (const q of S.quests) if (!q.done) { applyFact(QUESTS[q.id].goal, q.prog, f); if (goalDone(QUESTS[q.id].goal, q.prog)) { q.done = true; G.emit('questReady', { id: q.id }); } }
  checkBadges(G);
}

// ---- Ödeme sonrası sayaçlar ----
export function onPaid(G, c, { quick, fav, amb, sat }) {
  const S = G.S, st = S.stats, T = S.today;
  S.paid++; T.customers++; st.customers++;
  T.satSum += sat; T.satN++; st.satSum += sat; st.satN++;
  if (quick) st.quick++;
  const seat = S.furn.find((f) => f.uid === c.seat);
  const table = seat ? tableOf(S, seat) : '';
  for (const l of c.order.lines) {
    addTo(st.served, l.recipeId, 1); addTo(T.served, l.recipeId, 1); st.sold[l.recipeId] = 1; st.portions++; T.portions++;
    if (S.rank >= 3) st.r3Portions++;
  }
  if (c.regular) {
    const r = S.regulars[c.regular]; r.visits++; r.rel += 1 + (fav ? 1 : 0);
    const ch = pendingStory(S, c.regular); if (ch) G.emit('storyReady', { id: c.regular, ch });
  }
  while (S.rank < 5 && S.paid >= RANKS[S.rank + 1].paid) { S.rank++; S.layoutRev++; T.unlocked.push('rank' + S.rank); G.emit('rankUp', { rank: S.rank }); }
  for (const r of Object.values(RECIPES)) if (r.unlock.minPaid === S.paid && S.paid > 0) { T.unlocked.push(r.id); G.emit('recipeUnlock', { id: r.id }); }
  fact(G, { k: 'sale', profile: c.profile, regular: c.regular, lines: c.order.lines, min: minuteOf(S.clock), amb, quick, table, day: S.day });
}
function tableOf(S, chair) { for (const t of S.furn) if (FURNITURE[t.fid] && FURNITURE[t.fid].kind === 'table') { for (const [ax, ay] of tableSeats(t)) if (t.x + ax === chair.x && t.y + ay === chair.y) return t.uid; } return ''; }
export function pendingStory(S, id) { const r = S.regulars[id], ch = r.seen + 1; return ch <= 3 && r.rel >= REGULARS[id].storyAt[ch - 1] ? ch : 0; }
export const chainsDone = (S) => Object.values(S.regulars).filter((r) => r.seen >= 3).length;

// ---- Başarılar ----
export function metric(S, m) {
  const n = (o) => Object.keys(o).length;
  switch (m) {
    case 'paid': return S.paid; case 'cookedKinds': return n(S.stats.cooked); case 'decorKinds': return n(S.stats.decor);
    case 'seats': return Math.max(S.stats.maxSeats || 0, activeSeats(S).length); case 'watered': return S.stats.watered; case 'harvested': return S.stats.harvestTotal;
    case 'harvestKinds': return n(S.stats.harvested); case 'caught': return S.stats.caughtTotal; case 'caughtKinds': return n(S.stats.caught);
    case 'stories': return Object.values(S.regulars).reduce((s, r) => s + r.seen, 0); case 'chains': return chainsDone(S); case 'festivals': return n(S.cups);
    case 'orders': return S.stats.orderCount; case 'shifts': return S.stats.shifts; case 'reports': return S.stats.reports; case 'questKinds': return n(S.questKinds); case 'final': return S.flags.final ? 1 : 0;
  }
  return 0;
}
export function checkBadges(G) {
  const S = G.S; S.stats.maxSeats = Math.max(S.stats.maxSeats || 0, activeSeats(S).length);
  for (const a of Object.values(ACHIEVEMENTS)) if (!S.badges[a.id] && metric(S, a.metric) >= a.threshold) { S.badges[a.id] = S.day; G.emit('badge', { id: a.id }); }
}

// ---- Ana hedef kitabı ----
export function reqState(S, r) {
  const sold = Object.keys(S.stats.sold), seats = activeSeats(S).length, coast = sold.filter((id) => RECIPES[id].tags.includes('coast')).length, warm = sold.filter((id) => RECIPES[id].weather === 'warm').length;
  const P = (have, need) => ({ have: Math.min(have, need), need, ok: have >= need });
  switch (r) {
    case 'firstPay': return P(S.paid, 1); case 'firstOrder': return P(S.flags.firstOrder ? 1 : 0, 1); case 'secondDay': return P(S.stats.orderCount, 1);
    case 'rank1': return P(S.rank, 1); case 'rank2': return P(S.rank, 2); case 'rank3': return P(S.rank, 3); case 'rank5': return P(S.rank, 5);
    case 'exp1': return P(S.exp, 1); case 'exp4': return P(S.exp, 4);
    case 'sold4': return P(sold.length, 4); case 'sold10': return P(sold.length, 10); case 'sold24': return P(sold.length, 24);
    case 'seats8': return P(seats, 8); case 'seats12': return P(seats, 12); case 'seats16': return P(seats, 16);
    case 'coast50': return P(S.stats.r3Portions, 50); case 'coastOrWarm': return coast >= 1 ? P(1, 1) : P(warm, 3); case 'chains3': return P(chainsDone(S), 3);
  }
  return P(0, 1);
}
export const chapterReady = (S) => S.chapter < 5 && CHAPTERS[S.chapter].reqs.every((r) => reqState(S, r).ok);

export function questEligible(S, id) {
  const q = QUESTS[id];
  if (S.rank < q.rank || S.quests.some((x) => x.id === id)) return false;
  if (q.needStation && !hasStation(S, q.needStation)) return false;
  if (q.needRole && !Object.values(RECIPES).some((r) => r.role === q.needRole && canMake(S, r.id))) return false;
  if (q.needTables && S.furn.filter((f) => FURNITURE[f.fid] && FURNITURE[f.fid].kind === 'table').length < q.needTables) return false;
  return true;
}
export const commands = {
  acceptQuest(G, { id }) {
    const S = G.S; if (!S.offers.includes(id)) return G.err('err.invalid');
    if (S.quests.length >= 3) return G.err('err.questFull');
    S.offers.splice(S.offers.indexOf(id), 1);
    S.quests.push({ id, occ: `q${S.day}_${id}_${S.nextId++}`, day: S.day, left: 7, prog: newProg(QUESTS[id].goal), done: false });
    G.emit('questTaken', { id }); return G.ok();
  },
  dropQuest(G, { id }) { const S = G.S, i = S.quests.findIndex((q) => q.id === id); if (i < 0) return G.err('err.invalid'); S.quests.splice(i, 1); return G.ok(); },
  claimQuest(G, { id }) {
    const S = G.S, i = S.quests.findIndex((q) => q.id === id && q.done); if (i < 0) return G.err('err.invalid');
    S.quests.splice(i, 1); S.questKinds[id] = (S.questKinds[id] || 0) + 1; money(G, 'quests', QUESTS[id].gold); checkBadges(G);
    G.emit('questDone', { id, gold: QUESTS[id].gold }); return G.ok({ gold: QUESTS[id].gold });
  },
  claimChapter(G) {
    const S = G.S; if (!chapterReady(S)) return G.err('err.invalid');
    const ch = CHAPTERS[S.chapter]; S.chapter++; money(G, 'chapters', ch.gold);
    if (S.chapter === 5) { S.flags.final = S.day; gainFurn(S, 'golden_lantern', 1); }
    checkBadges(G); G.emit('chapterDone', { id: ch.id, gold: ch.gold, final: S.chapter === 5 }); return G.ok({ id: ch.id, gold: ch.gold });
  },
  readStory(G, { id, choice = 0 }) {
    const S = G.S; if (!REGULARS[id]) return G.err('err.invalid');
    const ch = pendingStory(S, id); if (!ch) return G.err('err.invalid');
    S.regulars[id].seen = ch; S.stories[id + ch] = { choice: choice ? 1 : 0, day: S.day };
    let gold = 0; if (ch === 3 && !S.regulars[id].reward) { S.regulars[id].reward = 1; gold = STORY_REWARD; money(G, 'quests', gold); }
    checkBadges(G); G.emit('storyDone', { id, ch, gold }); return G.ok({ ch, gold });
  },
};
export { ITEMS };
