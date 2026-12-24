// The town screen: name plates over the people in the scene, their shops and talks, and the panel that lists it all.
import { h, t, ic, canvasOf, n0, pct, btn, bar, tag, sect, dur } from './dom.js';
import { app, go, modal, act, toast, refresh, live, setText, roman, claimable, confirm, leave, stockNew } from './shell.js';
import { TPS, MU, GAP, MEAL, SHOP, QUIVER, UPGRADE, xpToNext, MAX_LEVEL, innRoom, innMeal } from '../data/balance.js';
import { NODES } from '../data/world.js';
import { NPCS, NPC } from '../data/town.js';
import { MAIN_QUESTS, TUTORIALS } from '../data/meta.js';
import { GEARS, CONSUMABLES, CONSUMABLE, ARROWS, SLOTS } from '../data/gear.js';
import { derive, powerScore, itemScore, equipped, nodeOpen, nodeCleared } from '../sim/stats.js';
import { questProgress, needFor } from '../sim/progress.js';
import { spFree, spTotal, studyOpen, inTown, shopRegion, shopFine, gearPrice, buyItem, buyGear, buyPed, buyBack, peddler, rentRoom, eatMeal, respecPrice, stockVer, setQuiver } from '../sim/state.js';
import { arrowsLeft } from '../sim/engine.js';
import { npcFrame } from '../render/cache.js';
import { danger, nodeFoes } from './calc.js';
import { heroPortrait, nextNode, tutStep, TUTGO, letters, reportPanel, studyPanel, begin, safeFarm } from './home.js';
import { itemName, openItem } from './gear.js';
export const npcHere = (S, n) => !n.after || nodeCleared(S, n.after);
export function npcPic(id, s) { const f = npcFrame(id, 0.1), c = document.createElement('canvas'); c.width = 48; c.height = 44; c.getContext('2d').drawImage(f.im, 24 - f.gx, 54 - f.gy); return canvasOf(c, s || 1.5, 'npc-pt'); }
const news = (S, id) => (id === 'mayor' ? claimable(S) > 0 : id === 'sage' ? spFree(S) > 0 : stockNew(S, id));

// ---------- plates over the scene
export function mountTown() {
  const st = app.stage, box = app.el.plates, S = app.S; box.replaceChildren(); st.npcs = NPCS.filter(n => npcHere(S, n)); st.chapters = Object.keys(S.pages).filter(p => p.endsWith('_c')).length; if (npcHere(S, NPC.peddler)) peddler(S);
  const L = st.npcs.map(n => { const e = h('button.plate', { onclick: () => visit(n.id), 'data-k': 'pl-' + n.id, 'aria-label': t('npc.' + n.id) + ', ' + t('npc.' + n.id + '.r') }, h('span.pn', h('b', t('npc.' + n.id + '.r')), h('em.badge', '!'))); box.append(e); return [n, e]; });
  st.onTown = () => { const u = st.unit(), y = Math.round(st.groundCss()), W = app.el.canvas.clientWidth, now = news; box.style.setProperty('--ph', Math.round(54 * u) + 'px'); for (const [n, e] of L) { const X = Math.round(st.toScreen(n.x)), off = X < 20 || X > W - 20, w = off ? 0 : (e.__w = e.__w || (e.offsetWidth ? Math.ceil(e.offsetWidth / 2) + 2 : 0)), x = Math.min(W - w, Math.max(w, X)), k = off ? 'x' : x + ',' + y; if (e.__p !== k) { e.__p = k; e.hidden = off; if (!off) e.style.transform = 'translate(-50%,-100%) translate(' + x + 'px,' + y + 'px)'; } const b = now(app.S, n.id); if (e.__n !== b) { e.__n = b; e.__w = 0; e.classList.toggle('news', b); } } };
}
// Walk over, then talk. From the road the way leads back first.
export function visit(id, o) {
  const S = app.S; if (!inTown(S) && id !== 'scout') { confirm(t('town.backT'), t('town.backD'), t('town.back'), () => leave(() => visit(id, o))); return; }
  if (S.run && S.run.phase === 'stop') { leave(() => visit(id, o)); return; } if (!npcHere(S, NPC[id])) { toast(t('town.notyet', { x: t('region.r1') })); return; }
  const open = () => { if (app.S === S && !app.modals.length && (inTown(S) || id === 'scout')) npcPanel(id, o); }; if (S.run) open(); else app.stage.walkTo(NPC[id].x - 36, open);
}
const mood = (S) => (S.fin ? 3 : shopRegion(S) >= 5 ? 2 : shopRegion(S) >= 2 ? 1 : 0);
export function npcPanel(id, o) {
  const S = app.S, n = NPC[id], V = { T: shopRegion(S), q: 0, tab: (o && o.tab) || (id === 'smith' && derive(S).style === 'bow' && arrowsLeft(S) <= QUIVER.low * 2 ? 'arrows' : 'gear') }, fresh = stockNew(S, id); S.tut.town = 1; if (n.gear && fresh && S.seenShop[id] % 2 === 0 && shopFine(S, V.T) && S.seenShop[id] === stockVer(S) - 1) V.q = 1;
  const seen = S.seenShop[id]; if (['alch', 'smith', 'tailor'].includes(id)) S.seenShop[id] = stockVer(S); if (id === 'peddler') peddler(S).nw = 0; const m0 = mood(S); let m = null; V.re = () => m.rebuild();
  m = modal({ title: t('npc.' + id), cls: 'npc', onclose: () => refresh(true), build: () => [h('div.talk', h('div.npcp', npcPic(id, 2)), h('div.grow', h('p.sm', t('npc.' + id + '.r')), h('p.say', '“' + t('npc.' + id + '.' + m0) + '”'))), ...BODY[id](S, V, n, { fresh, seen, close: () => m.close(true) })] });
}
const purse = (S) => live(h('div.row.purse'), (e) => { const s = n0(S.gold); if (e.__g !== s) { e.__g = s; e.replaceChildren(ic('u:gold', 0.75), h('b', s)); } });
const scoreOf = (S) => { const P0 = powerScore(derive(S)); return (it) => itemScore(S, it, P0); };
const delta = (d) => h('span', { cls: d > 0 ? 'up' : 'dn' }, t('u.power') + ' ' + (d > 0 ? '▲ +' : d < 0 ? '▼ −' : '= ') + n0(Math.abs(d)));
function gearStall(S, V, n, o) {
  const r = shopRegion(S), T = V.T, fine = shopFine(S, T), q = fine ? V.q : 0, sc = scoreOf(S), worn = SLOTS.map(s => equipped(S)[s]).filter(i => i && n.gear.includes(GEARS[i.b].type)), back = S.sold.map((s, i) => [s, i]).filter(x => n.gear.includes(GEARS[x[0].it.b].type));
  const top = n.id === 'smith' ? h('div.filters.tabs2', [['gear', 'shop.gear'], ['arrows', 'u.arrows']].map(([k, l]) => h('button.chipb', { 'aria-pressed': String(V.tab === k), onclick: () => { V.tab = k; V.re(); }, 'data-k': 'tab-' + k }, t(l), k === 'arrows' ? h('em.cntb', ' ' + n0(arrowsLeft(S))) : null))) : null;
  if (V.tab === 'arrows' && n.id === 'smith') return [purse(S), top, arrowStall(S, o)];
  return [purse(S), top, sect(t('shop.gear'), h('div.filters', { 'data-scroll': 'st' }, NODES.filter(x => x.s === 'a' && x.r <= r).map(x => h('button.chipb', { 'aria-pressed': String(x.r === T), onclick: () => { V.T = x.r; V.re(); }, 'data-k': 't-' + x.r }, roman(x.r) + ' · ' + t('region.r' + x.r), o.fresh && x.r === r ? h('em.badge.in', t('town.new')) : null))),
    h('div.filters', h('button.chipb', { 'aria-pressed': String(q === 0), onclick: () => { V.q = 0; V.re(); }, 'data-k': 'q0' }, t('q.0')), h('button.chipb', { 'aria-pressed': String(q === 1), disabled: !fine, onclick: () => { V.q = 1; V.re(); }, 'data-k': 'q1' }, t('q.1'))), fine ? null : h('p.sm', t('shop.fine', { x: t('node.r0' + T + '_e') })),
    h('div.list', n.gear.map(ty => { const b = 'r0' + T + '_' + ty, p = gearPrice(T, q), d = sc({ u: 0, b, q, k: 0, im: null }); return h('div.li', h('span.gi.q' + q, ic('g:' + b, 1)), h('div.grow', h('b', { cls: 'tq' + q }, t('gear.' + b)), h('p.sm', t('type.' + ty) + ' · ' + t('gear.reclv', { n: GEARS[b].lv }) + ' · ', delta(d))), btn(n0(p), () => act((ev) => buyGear(S, b, ev, q), 'coin'), { cls: d > 0 && S.gold >= p ? 'gold' : '', disabled: S.gold < p, 'data-k': 'g-' + b })); })),
    r < 8 ? h('p.sm.next', ic('u:lock', 0.75), t('shop.next', { x: t('enemy.' + bossName(S, r)) })) : null),
  worn.length ? sect(t('town.upg'), h('p.sm', t('gear.upgd', { p: pct(UPGRADE.per * 100) })), h('div.list', worn.map(i => h('div.li', h('span.gi.q' + i.q, ic('g:' + i.b, 1)), h('div.grow', h('b', { cls: 'tq' + i.q }, itemName(i)), h('p.sm', t('q.' + i.q) + (i.k >= UPGRADE.max ? ' · ' + t('u.max') : ''))), btn(t('gear.upgrade'), () => openItem(i.u), { 'data-k': 'up-' + i.u }))))) : null,
  back.length ? sect(t('shop.back'), h('div.list', back.map(([s, i]) => h('div.li', h('span.gi.q' + s.it.q, ic('g:' + s.it.b, 1)), h('div.grow', h('b', { cls: 'tq' + s.it.q }, itemName(s.it)), h('p.sm', t('q.' + s.it.q))), btn(n0(s.p * 2), () => act(() => buyBack(S, i), 'coin'), { disabled: S.gold < s.p * 2, 'data-k': 'bb' + i }))))) : null];
}
// Goods sold by the piece. Arrows come in bundles, so their buttons show how many arrows you get.
function goods(S, c, was, packs, room) {
  const r = shopRegion(S), buy = (k) => h('button.btn.buy', { disabled: S.gold < c.price * k || k > (room === undefined ? 999 : room), onclick: () => act(() => buyItem(S, c.id, k), 'coin'), 'data-k': 'b-' + c.id + k }, '×' + n0((c.pack || 1) * k), h('small', n0(c.price * k)));
  return c.r <= r ? h('div.li.cons', ic('c:' + c.id, 1), h('div.grow', h('b', t('item.' + c.id), was && c.r > was ? h('em.badge.in', t('town.new')) : null), h('p.sm', t('item.' + c.id + '.d') + ' · ' + t('shop.have', { n: n0(S.items[c.id] || 0) }))), h('div.buys', packs.map(buy))) : h('div.li.dim', ic('u:lock', 1), h('div.grow', h('b', t('item.' + c.id)), h('p.sm', t('shop.lock', { x: t('region.r' + (c.r - 1)) }))));
}
const wasRegion = (o) => (o.seen == null ? 0 : Math.floor(o.seen / 2));
const arrowStall = (S, o) => sect(t('u.arrows'), h('p.sm', t('qv.shop', { p: pct(QUIVER.back), c: n0(QUIVER.cap) })), derive(S).style === 'bow' ? null : h('div.note', t('qv.nobow')), quiverBar(S), h('div.list', ARROWS.map(id => { const room = Math.max(0, Math.floor((QUIVER.cap - arrowsLeft(S)) / CONSUMABLE[id].pack)); return goods(S, CONSUMABLE[id], wasRegion(o), room > 5 ? [1, 5, room] : [1, 5], room); })));
const quiverBar = (S) => bar('gold', Math.min(1, arrowsLeft(S) / QUIVER.cap), t('qv.t') + ' ' + n0(arrowsLeft(S)) + '/' + n0(QUIVER.cap));
// The quiver: which arrow goes on the string.
app.quiver = () => {
  const S = app.S, row = (id) => { const on = S.quiver === id, c = CONSUMABLE[id], n = c ? S.items[id] || 0 : arrowsLeft(S); return h('button.foeb.qrow', { 'aria-pressed': String(on), cls: n ? '' : 'dim', onclick: () => { act(() => setQuiver(S, id), 'equip'); m.rebuild(); }, 'data-k': 'qv-' + id }, ic(c ? 'c:' + id : 'u:check', 1), h('div.grow', h('b', c ? t('item.' + id) : t('qv.auto')), h('span.sm', c ? t('item.' + id + '.d') : t('qv.auto.d'))), h('b.cnt', '×' + n0(n))); };
  const m = modal({ title: t('qv.t'), build: () => [h('p', t('qv.d')), quiverBar(S), arrowsLeft(S) <= QUIVER.low ? h('div.note.warn', t(arrowsLeft(S) ? 'qv.low' : 'qv.none', { n: arrowsLeft(S) })) : null, h('div.foes', ['auto', ...ARROWS.filter(id => CONSUMABLE[id].r <= shopRegion(S) || S.items[id] > 0)].map(row))],
    foot: () => [btn(t('u.close'), () => m.close()), btn(t('qv.buy'), () => { m.close(true); go('hub'); visit('smith', { tab: 'arrows' }); }, { cls: 'gold', 'data-k': 'qv-buy' })] });
};
const bossName = (S, r) => nodeFoes(S, 'r0' + r + '_f')[0];
const BODY = {
  alch: (S, V, n, o) => [purse(S), h('div.list', CONSUMABLES.filter(c => c.kind !== 'arrow').map(c => goods(S, c, wasRegion(o), [1, 5, 20])))],
  smith: gearStall, tailor: gearStall,
  peddler: (S) => { const P = peddler(S), sc = scoreOf(S); return [purse(S), h('p.sm', t('ped.d')), h('div.list', P.list.map((it, i) => { if (!it) return h('div.li.dim', h('span.gi', '—'), h('div.grow', h('b', t('ped.sold')))); const p = gearPrice(GEARS[it.b].T, it.q), d = sc(it); return h('div.li', h('span.gi.q' + it.q, ic('g:' + it.b, 1)), h('div.grow', h('b', { cls: 'tq' + it.q }, itemName(it)), h('p.sm', t('q.' + it.q) + ' · ' + t('type.' + GEARS[it.b].type) + ' · ', delta(d)), it.im ? h('p.sm.impt', ic('im:' + it.im, 0.75), t('imp.' + it.im) + ': ' + t('imp.' + it.im + '.d')) : null), btn(n0(p), () => { const buy = () => act((ev) => buyPed(S, i, ev), 'coin'); if (it.q >= 2) confirm(t('ped.t'), t('ped.sure', { x: itemName(it), q: t('q.' + it.q), p: n0(p) }), t('ped.buy'), buy); else buy(); }, { cls: d > 0 && S.gold >= p ? 'gold' : '', disabled: S.gold < p, 'data-k': 'pd' + i })); })), live(h('p.sm'), (e) => setText(e, t('ped.left', { x: dur(Math.max(0, P.t - S.tick) / TPS) })))]; },
  inn: (S, V, n, o) => { const D = derive(S), full = S.vit.hp >= D.hp * MU && S.vit.mp >= D.mp * MU, room = innRoom(S.lv), meal = innMeal(S.lv); return [purse(S), live(bar('ok', 0, ''), (e) => { const v = S.vit.hp / (D.hp * MU); e.firstChild.style.setProperty('--v', Math.min(1, v)); if (!e.lastChild || e.lastChild === e.firstChild) e.append(h('b')); setText(e.lastChild, 'HP ' + n0(Math.floor(S.vit.hp / MU)) + '/' + n0(D.hp)); }), h('p.sm', t('inn.d')), h('div.list',
    h('div.li', ic('u:rest', 1), h('div.grow', h('b', t('inn.room')), h('p.sm', full ? t('inn.full') : t('inn.room.d'))), btn(n0(room), () => act(() => rentRoom(S), 'heal'), { cls: full ? '' : 'gold', disabled: full || S.gold < room, 'data-k': 'room' })),
    h('div.li', ic('u:meal', 1), h('div.grow', h('b', t('inn.meal')), h('p.sm', t('inn.meal.d', { p: MEAL.fx.hpPct, m: MEAL.dur / 60 })), S.mealT > S.tick ? live(h('p.sm.up'), e => setText(e, t('sup.left', { x: dur(Math.max(0, S.mealT - S.tick) / TPS) }))) : null), btn(n0(meal), () => act(() => eatMeal(S), 'potion'), { disabled: S.gold < meal, 'data-k': 'meal' })),
    h('div.li', ic('u:page', 1), h('div.grow', h('b', t('hub.b.letter')), h('p.sm', t('inn.letters'))), btn(t('inn.read'), () => letters(), { 'data-k': 'letters' })))]; },
  sage: (S, V, n, o) => { const f = spFree(S), c = respecPrice(S), to = (s) => () => { o.close(); go('grim', s); }; return [h('div.note', t('grim.sp', { n: f, m: spTotal(S) })), h('div.list', h('div.li', ic('u:sp', 1), h('div.grow', h('b', t('sub.tree')), h('p.sm', t('sage.tree'))), btn(t('tut.go'), to('tree'), { cls: f > 0 ? 'gold' : '', 'data-k': 's-tree' })), h('div.li', ic('u:skill', 1), h('div.grow', h('b', t('sub.skills')), h('p.sm', t('sage.skills'))), btn(t('tut.go'), to('skills'), { 'data-k': 's-skills' })), h('div.li', ic('u:mastery', 1), h('div.grow', h('b', t('sub.mast')), h('p.sm', t('sage.mast'))), btn(t('tut.go'), to('mast'), { 'data-k': 's-mast' }))), h('p.sm', t('sage.respec', { c: c ? n0(c) : t('grim.free') }))]; },
  mayor: (S, V, n, o) => { const q = MAIN_QUESTS.find(q => !(S.quests[q.id] && S.quests[q.id].c)), k = claimable(S), to = (s) => () => { o.close(); go('jour', s); }, p = q && questProgress(S, q); return [q ? h('div.quest', { cls: p.done ? 'ready' : '' }, h('b', t('quest.' + q.id)), h('p', t('quest.' + q.id + '.d')), bar('gold', p.n / p.of, p.n + '/' + p.of)) : null, h('div.list', h('div.li', ic('u:quests', 1), h('div.grow', h('b', t('sub.quests')), h('p.sm', k ? t('q.toClaim', { n: k }) : t('mayor.none'))), btn(t('tut.go'), to('quests'), { cls: k ? 'gold' : '', 'data-k': 'm-q' })), S.ed >= 4 ? h('div.li', ic('u:challenge', 1), h('div.grow', h('b', t('hub.b.chal')), h('p.sm', t('chal.locked2'))), btn(t('tut.go'), to('edition'), { 'data-k': 'm-ch' })) : null)]; },
  scout: (S, V, n, o) => { const s = safeFarm(S), farms = NODES.filter(x => x.kind === 'normal' && nodeOpen(S, x.id)).slice(-8).reverse(); return [h('p', t('scout.d', { n: GAP.safe })), h('div.list', farms.map(x => { const ok = S.lv >= x.lv + GAP.safe, dg = danger(S, x.id); return h('div.li', ic('u:normal', 0.75), h('div.grow', h('b', t('node.' + x.id)), h('p.sm', t('map.reclv', { n: x.lv }) + ' · ' + t('map.safelv', { n: x.lv + GAP.safe }))), tag(t(ok ? 'scout.safe' : 'dg.' + dg.k), ok ? 'dg0' : 'dg' + dg.k)); })), studyOpen(S) ? h('div.row.end', btn(t('study.t'), () => { o.close(); studyPanel(s && s.id); }, { cls: 'gold', 'data-k': 'sc-go' })) : h('div.note', t('study.locked'))]; },
};

// ---------- panel under (or beside) the scene
export const hub = {
  sig: (S) => [S.lv, S.name, S.run ? S.run.node + S.run.phase.length + S.run.paused : '-', Object.keys(S.nodes).length, nextNode(S) && nextNode(S).id, claimable(S), tutStep(S), S.fin, S.ed, S.eq.main, S.eq.body, S.eq.head, S.eq.off, !!S.report, spFree(S), stockVer(S), NPCS.map(n => +news(S, n.id)).join('')].join(),
  build: (S) => {
    const D = derive(S), R = S.run, nx = nextNode(S), q = MAIN_QUESTS.find(q => !(S.quests[q.id] && S.quests[q.id].c)), out = [], tut = tutStep(S);
    out.push(h('section.sect.idcard', h('div.pt', heroPortrait(S)), h('div.idt', h('b.big', S.name), h('div.row', tag(t('u.edition') + ' ' + roman(S.ed), 'gold'), tag(t('style.' + D.style))), live(h('div.sm'), (e) => setText(e, t('u.power') + ' ' + n0(powerScore(derive(S))))), live(h('div.bar.xp', h('i'), h('b')), (e) => { const need = xpToNext(S.lv), m = S.lv >= MAX_LEVEL; e.firstChild.style.setProperty('--v', m ? 1 : S.xp / need); setText(e.lastChild, t('u.lv') + ' ' + S.lv + (m ? ' · ' + t('u.max') : ' · ' + n0(S.xp) + '/' + n0(need) + ' XP')); }))));
    if (tut) out.push(h('section.sect.tut', h('div.row', ic(['u:map', 'u:fight', 'u:bag', 'u:skill', 'u:page', 'u:study'][TUTORIALS.indexOf(tut)], 1), h('div.grow', h('b', t('tut.head') + ' ' + (TUTORIALS.indexOf(tut) + 1) + '/6 · ' + t('tut.' + tut)), h('p', t('tut.' + tut + '.d')))), h('div.row.end', btn(t('tut.go'), TUTGO[tut], { cls: 'gold', 'data-k': 'tut' }))));
    if (S.report) out.push(h('section.sect.hot', h('b', t('rep.ready')), h('div.row.end', btn(t('rep.open'), () => reportPanel(), { cls: 'gold', 'data-k': 'rep' }))));
    if (R) out.push(h('section.sect.hot', h('h3', t('hub.now')), h('div.row', h('div.grow', h('b', R.kind === 'chal' ? t('chal.' + R.chal) : t('node.' + R.node)), h('p.sm', R.kind === 'farm' ? t('hub.farm', { w: n0(R.wins), l: R.losses }) : t('hub.bossrun')))), h('p.sm', t('town.away')), h('div.row.end', btn(t('hub.watch'), () => go('map'), { 'data-k': 'watch' }), btn(t('town.back'), () => leave(), { cls: 'gold', 'data-k': 'back' }))));
    if (S.fin) out.push(h('section.sect.hot', h('h3', t('rev.gate')), h('p', t(S.ed >= 4 ? 'hub.fin4' : 'hub.fin')), h('div.row.end', btn(t('sub.edition'), () => go('jour', 'edition'), { cls: 'gold', 'data-k': 'fin' }))));
    out.push(sect(t('town.people'), h('div.folk', NPCS.map(n => { const here = npcHere(S, n), nw = here && news(S, n.id); return h('button.fk', { cls: here ? '' : 'off', onclick: () => visit(n.id), 'data-k': 'fk-' + n.id }, h('span.fkp', here ? npcPic(n.id, 1) : ic('u:lock', 1)), h('span.grow', h('b', t('npc.' + n.id + '.r')), h('small', here ? t('npc.' + n.id + '.w') : t('town.notyet', { x: t('region.r1') }))), nw ? h('em.badge.in', ['alch', 'smith', 'tailor', 'peddler'].includes(n.id) ? t('town.new') : '!') : null); }))));
    if (nx) { const k = S.nodes[nx.id] ? S.nodes[nx.id].k : 0, nd = needFor(S, nx.id), dg = danger(S, nx.id, D); out.push(h('section.sect', h('h3', t('hub.next')), h('div.row', ic(nx.kind === 'normal' ? 'u:normal' : nx.kind === 'mini' ? 'u:mini' : 'u:boss', 1), h('div.grow', h('b', t('node.' + nx.id)), h('p.sm', t('region.r' + nx.r) + ' · ' + t('map.reclv', { n: nx.lv }) + ' · ' + (nx.kind === 'normal' ? t('map.kills', { n: k, m: nd }) : t('u.' + (nx.kind === 'mini' ? 'mini' : 'boss'))))), tag(t('dg.' + dg.k), 'dg' + dg.k)), h('div.row.end', btn(t('map.details'), () => { app.memo.region = nx.r; go('map'); app.openNode(nx.id); }, { 'data-k': 'nxd' }), R && R.node === nx.id ? null : btn(t(nx.kind === 'normal' ? 'map.start' : 'map.boss'), () => begin(S, nx.id), { cls: 'gold', 'data-k': 'nxs' })))); }
    if (q) { const p = questProgress(S, q); out.push(h('section.sect', h('h3', t('hub.story')), h('b', t('quest.' + q.id)), h('p', t('quest.' + q.id + '.d')), bar('gold', p.n / p.of, p.n + '/' + p.of), claimable(S) ? h('div.row.end', btn(t('q.toClaim', { n: claimable(S) }), () => go('jour', 'quests'), { cls: 'gold', 'data-k': 'qc' })) : null)); }
    const b = (k, i, fn, off) => h('button.tile', { onclick: fn, 'data-k': 'hb-' + k, cls: off ? 'off' : '' }, ic(i, 1.5), h('span', t('hub.b.' + k)));
    out.push(h('section.tiles', b('study', 'u:study', () => (studyOpen(S) ? studyPanel() : toast(t('study.locked'))), !studyOpen(S)), b('letter', 'u:page', letters), b('chal', 'u:challenge', () => (S.ed >= 4 ? go('jour', 'edition') : toast(t('chal.locked'))), S.ed < 4), b('gear', 'u:bag', () => go('gear', 'items')), b('help', 'u:help', app.help), b('settings', 'u:settings', app.settings)));
    return out;
  },
};
