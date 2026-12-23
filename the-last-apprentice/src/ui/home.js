// Hub, Study Expedition, offline report, run results.
import { h, t, ic, canvasOf, n0, n1, pct, dur, btn, bar, kv, tag, sect } from './dom.js';
import { app, go, modal, act, toast, refresh, live, setText, roman, claimable, confirm } from './shell.js';
import { MU, TPS, xpToNext, MAX_LEVEL } from '../data/balance.js';
import { NODE, NODES } from '../data/world.js';
import { ENEMY, CHALLENGES } from '../data/enemies.js';
import { MAIN_QUESTS, TUTORIALS } from '../data/meta.js';
import { GEARS } from '../data/gear.js';
import { derive, powerScore, offlineCapH, nodeOpen, nodeCleared } from '../sim/stats.js';
import { questProgress, needFor } from '../sim/progress.js';
import { spFree, startRun, studyOpen, setTarget, chalOpen } from '../sim/state.js';
import { heroFrame } from '../render/cache.js';
import { HX, HY } from '../render/hero.js';
import { lookOf } from '../render/stage.js';
import { danger, nodeFoes } from './calc.js';
export function heroCrop(look, w, H, dy, s, cls) { const f = heroFrame(look, 'idle', 0.1), c = document.createElement('canvas'); c.width = w; c.height = H; c.getContext('2d').drawImage(f.im, Math.round(w / 2 - HX - 3), Math.round(H - HY + dy)); return canvasOf(c, s, cls || 'hero-pt'); }
export const heroPortrait = (S, full) => (full ? heroCrop(lookOf(S), 84, 78, -4, 1.5) : heroCrop(lookOf(S), 52, 46, 22, 2));
export function nextNode(S) { for (const n of NODES) if (nodeOpen(S, n.id) && !nodeCleared(S, n.id)) return n; return null; }
export function tutStep(S) { return TUTORIALS.find(k => !S.tut['_' + k]) || null; }
export const tutDone = { map: (S) => !!S.tut.map, fight: (S) => S.stat.kills >= 1, equip: (S) => !!S.tut.equip, skill: (S) => Object.keys(S.tree).length > 0, page: (S) => !!S.coll.pages.page_r01_f && !S.newPages.length, study: (S) => !!S.tut.study };
export function tutCheck(S) { let k, ch = false; while ((k = tutStep(S)) && tutDone[k](S)) { S.tut['_' + k] = 1; ch = true; } return ch; }
const TUTGO = { map: () => go('map'), fight: () => go('map'), equip: () => go('gear', 'items'), skill: () => go('grim', 'tree'), page: () => go(app.S.newPages.length ? 'grim' : 'map', app.S.newPages.length ? 'pages' : undefined), study: () => { if (studyOpen(app.S)) studyPanel(); else go('map'); } };
export function begin(S, id, o) { const r = act(() => { const q = startRun(S, id, o); if (q.ok) S.tut.fight = 1; return q; }, 'equip'); if (r.ok) { app.stage.clear(); app.syncScene(); go('map'); } return r; }

export const hub = {
  sig: (S) => [S.lv, S.name, S.run ? S.run.node + S.run.phase.length + S.run.paused : '-', Object.keys(S.nodes).length, nextNode(S) && nextNode(S).id, claimable(S), tutStep(S), S.fin, S.ed, S.eq.main, S.eq.body, S.eq.head, S.eq.off, !!S.report, spFree(S)].join(),
  build: (S) => {
    const D = derive(S), R = S.run, nx = nextNode(S), q = MAIN_QUESTS.find(q => !(S.quests[q.id] && S.quests[q.id].c)), out = [], tut = tutStep(S);
    out.push(h('section.sect.idcard', h('div.pt', heroPortrait(S)), h('div.idt', h('b.big', S.name), h('div.row', tag(t('u.edition') + ' ' + roman(S.ed), 'gold'), tag(t('style.' + D.style))), live(h('div.sm'), (e) => setText(e, t('u.power') + ' ' + n0(powerScore(derive(S))))), live(h('div.bar.xp', h('i'), h('b')), (e) => { const need = xpToNext(S.lv), m = S.lv >= MAX_LEVEL; e.firstChild.style.setProperty('--v', m ? 1 : S.xp / need); setText(e.lastChild, t('u.lv') + ' ' + S.lv + (m ? ' · ' + t('u.max') : ' · ' + n0(S.xp) + '/' + n0(need) + ' XP')); }))));
    if (tut) out.push(h('section.sect.tut', h('div.row', ic(['u:map', 'u:fight', 'u:bag', 'u:skill', 'u:page', 'u:study'][TUTORIALS.indexOf(tut)], 1), h('div.grow', h('b', t('tut.head') + ' ' + (TUTORIALS.indexOf(tut) + 1) + '/6 · ' + t('tut.' + tut)), h('p', t('tut.' + tut + '.d')))), h('div.row.end', btn(t('tut.go'), TUTGO[tut], { cls: 'gold', 'data-k': 'tut' }))));
    if (S.report) out.push(h('section.sect.hot', h('b', t('rep.ready')), h('div.row.end', btn(t('rep.open'), () => reportPanel(), { cls: 'gold', 'data-k': 'rep' }))));
    if (R) out.push(h('section.sect', h('h3', t('hub.now')), h('div.row', h('div.grow', h('b', R.kind === 'chal' ? t('chal.' + R.chal) : t('node.' + R.node)), h('p.sm', R.kind === 'farm' ? t('hub.farm', { w: n0(R.wins), l: R.losses }) : t('hub.bossrun'))), btn(t('hub.watch'), () => go('map'), { 'data-k': 'watch' }))));
    if (S.fin) out.push(h('section.sect.hot', h('h3', t('rev.gate')), h('p', t(S.ed >= 4 ? 'hub.fin4' : 'hub.fin')), h('div.row.end', btn(t('sub.edition'), () => go('jour', 'edition'), { cls: 'gold', 'data-k': 'fin' }))));
    if (nx) { const k = S.nodes[nx.id] ? S.nodes[nx.id].k : 0, nd = needFor(S, nx.id), dg = danger(S, nx.id, D); out.push(h('section.sect', h('h3', t('hub.next')), h('div.row', ic(nx.kind === 'normal' ? 'u:normal' : nx.kind === 'mini' ? 'u:mini' : 'u:boss', 1), h('div.grow', h('b', t('node.' + nx.id)), h('p.sm', t('region.r' + nx.r) + ' · ' + (nx.kind === 'normal' ? t('map.kills', { n: k, m: nd }) : t('u.' + (nx.kind === 'mini' ? 'mini' : 'boss'))))), tag(t('dg.' + dg.k), 'dg' + dg.k)), h('div.row.end', btn(t('map.details'), () => { app.memo.region = nx.r; go('map'); app.openNode(nx.id); }, { 'data-k': 'nxd' }), R && R.node === nx.id ? null : btn(t(nx.kind === 'normal' ? 'map.start' : 'map.boss'), () => begin(S, nx.id), { cls: 'gold', 'data-k': 'nxs' })))); }
    if (q) { const p = questProgress(S, q); out.push(h('section.sect', h('h3', t('hub.story')), h('b', t('quest.' + q.id)), h('p', t('quest.' + q.id + '.d')), bar('gold', p.n / p.of, p.n + '/' + p.of), claimable(S) ? h('div.row.end', btn(t('q.toClaim', { n: claimable(S) }), () => go('jour', 'quests'), { cls: 'gold', 'data-k': 'qc' })) : null)); }
    const b = (k, i, fn, off, hot) => h('button.tile', { onclick: fn, 'data-k': 'hb-' + k, cls: (off ? 'off ' : '') + (hot ? 'hot' : '') }, ic(i, 1.5), h('span', t('hub.b.' + k)));
    out.push(h('section.tiles', b('study', 'u:study', () => (studyOpen(S) ? studyPanel() : toast(t('study.locked'))), !studyOpen(S)), b('shop', 'u:shop', () => go('gear', 'shop')), b('letter', 'u:page', letters), b('chal', 'u:challenge', () => (S.ed >= 4 ? go('jour', 'edition') : toast(t('chal.locked'))), S.ed < 4), b('help', 'u:help', app.help), b('settings', 'u:settings', app.settings)));
    return out;
  },
};
export function letters() { const S = app.S, n = Math.min(5, S.ed); modal({ title: t('hub.b.letter'), cls: 'paper', build: () => { const o = []; for (let i = n; i >= 1; i--) o.push(h('blockquote', h('p', t('edrin.' + i)))); for (let r = 8; r >= 1; r--) if (S.coll.pages['page_r0' + r + '_c']) o.push(h('section.lore', h('h3', t('region.r' + r)), h('p', t('story.open.r' + r)), h('p', t('story.end.r' + r)))); else if (S.nodes['r0' + r + '_a']) o.push(h('section.lore', h('h3', t('region.r' + r)), h('p', t('story.open.r' + r)))); return o; } }); }

// ---------- Study Expedition
export function studyPanel() {
  const S = app.S, R0 = S.run && S.run.kind === 'farm' ? S.run : null, farms = () => NODES.filter(n => n.kind === 'normal' && nodeOpen(S, n.id)); let node = R0 ? R0.node : (farms().slice(-1)[0] || {}).id, target = R0 ? R0.target : null; S.tut.study = 1;
  const sel = (label, val, opts, fn, k) => h('label.fld', h('span', label), h('select', { onchange: (e) => fn(e.target.value), 'data-k': k }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l)))), P = S.pol, save = () => { app.commit(); m.rebuild(); };
  const m = modal({ title: t('study.t'), build: () => { const cap = offlineCapH(S), foes = nodeFoes(S, node), dg = danger(S, node), lastBad = S.run && S.run.node === node && S.run.loss >= 2; return [h('p', t('study.d', { h: cap })),
    sel(t('study.node'), node, farms().map(n => [n.id, t('region.r' + n.r) + ' · ' + t('node.' + n.id)]).reverse(), v => { node = v; target = null; m.rebuild(); }, 's1'), h('div.row', tag(t('dg.' + dg.k), 'dg' + dg.k), lastBad ? tag(t('study.risk'), 'dg3') : null), sel(t('study.target'), target || '', [['', t('study.any')], ...foes.map(e => [e, t('enemy.' + e)])], v => { target = v || null; }, 's2'),
    sel(t('study.mode'), P.mode, ['xp', 'gold', 'research', 'loot'].map(x => [x, t('study.m.' + x)]), v => { P.mode = v; save(); }, 's3'), h('p.sm', t('study.modeNote')),
    sel(t('pol.thr'), P.thr, [25, 35, 50].map(x => [x, pct(x)]), v => { P.thr = +v; save(); }, 's4'), sel(t('pol.sell'), P.sell, [[0, t('pol.sell0')], [1, t('pol.sell1')], [2, t('pol.sell2')]], v => { P.sell = +v; save(); }, 's5'), sel(t('study.fallback'), P.fallback || '', [['', t('study.nofb')], ...farms().map(n => [n.id, t('node.' + n.id)])], v => { P.fallback = v || null; save(); }, 's6'), sel(t('pol.reserve'), P.reserve, [0, 100, 500, 2000, 10000].map(x => [x, n0(x)]), v => { P.reserve = +v; save(); }, 's7'), h('div.note', t('study.rules'))]; },
    foot: () => [btn(t('u.close'), () => m.close()), btn(t(R0 && R0.node === node ? 'study.apply' : 'study.go'), () => { let r; if (S.run && S.run.kind === 'farm' && S.run.node === node && S.run.phase !== 'stop') { S.run.exp = true; S.run.paused = false; r = act(() => setTarget(S, target)); } else r = begin(S, node, { target, exp: true }); if (r.ok) { m.close(); toast(t('study.on', { h: offlineCapH(S) }), 'big', 'u:study'); } }, { cls: 'gold', 'data-k': 'sgo' })] });
}
const stacks = (g) => { const m = new Map(); for (const x of g) { const k = x.b + x.q + (x.im || ''), e = m.get(k); if (e) e.n++; else m.set(k, { ...x, n: 1 }); } return [...m.values()].sort((a, b) => b.q - a.q || (b.im ? 1 : 0) - (a.im ? 1 : 0)); };
export function reportPanel() {
  const S = app.S, r = S.report; if (!r) return; const g = r.gear.filter(x => x.w !== 'sold'), list = (o) => Object.entries(o).filter(x => x[1] > 0);
  modal({ title: t('rep.t'), sticky: true, build: () => [h('p', t('rep.time', { a: dur(r.elapsed), b: dur(r.ran), c: dur(r.cap) })), r.clock ? h('div.note', t('rep.clock.' + r.clock)) : null, r.node ? h('b', t('node.' + r.node)) : null,
    h('div.grid2', kv(t('rep.fights'), n0(r.wins + r.losses)), kv(t('rep.wl'), n0(r.wins) + ' / ' + n0(r.losses)), kv('XP', '+' + n0(r.xp)), kv(t('u.gold'), '+' + n0(r.gold)), kv(t('u.level'), r.lv0 === r.lv1 ? String(r.lv1) : r.lv0 + ' → ' + r.lv1, r.lv1 > r.lv0 ? 'up' : ''), ...['blade', 'bow', 'staff'].filter(k => r.m1[k] !== r.m0[k]).map(k => kv(t('mast.' + k), r.m0[k] + ' → ' + r.m1[k], 'up')), r.sold ? kv(t('rep.sold'), r.sold + ' (+' + n0(r.soldGold) + ')') : null),
    list(r.mats).length ? sect(t('rep.found'), h('div.chips', list(r.mats).map(([k, n]) => h('span.chip', ic('c:' + k, 1), h('b', '×' + n0(n)), h('span', t('item.' + k)))))) : null, list(r.spent).length ? sect(t('rep.spent'), h('div.chips', list(r.spent).map(([k, n]) => h('span.chip', ic('c:' + k, 1), h('b', '−' + n0(n)))))) : null,
    g.length ? sect(t('rep.gear') + ' (' + g.length + ')', h('div.chips', stacks(g).slice(0, 60).map(x => h('span.chip.q' + x.q, ic('g:' + x.b, 1), x.n > 1 ? h('b', '×' + x.n) : null, h('span', t('gear.' + x.b), x.im ? h('em', ' · ' + t('imp.' + x.im)) : null))))) : null,
    list(r.kills).length ? sect(t('rep.kills'), h('div.chips', list(r.kills).map(([k, n]) => h('span.chip', h('span', t('enemy.' + k)), h('b', '×' + n0(n)))))) : null, r.ach.length ? sect(t('sub.ach'), h('div.chips', r.ach.map(a => h('span.chip', ic('a:' + a, 1), t('ach.' + a))))) : null, h('p.note', t('rep.why.' + r.why))],
    foot: (m) => [btn(t('u.continue'), () => { S.report = null; app.commit(); m.close(); refresh(true); }, { cls: 'gold', 'data-k': 'repok' })] });
}
// ---------- boss outcome
export function resultPanel(R, loot) {
  const S = app.S, win = R.wins > 0, L = R.last, chal = R.kind === 'chal', id = win ? R.boss : L ? L.id : R.boss, eid = NODE[R.node].id === 'r08_f' && !chal ? nodeFoes(S, 'r08_f')[0] : id; if (!eid) return;
  modal({ title: t(win ? 'res.win' : 'res.lose'), cls: win ? 'win' : 'lose', sticky: true, build: () => [h('div.row', h('b.big', t('enemy.' + eid))), h('p.say', t('say.' + eid + (win ? '.post' : '.pre'))),
    win ? h('div', loot.xp ? h('div.grid2', kv('XP', '+' + n0(loot.xp)), kv(t('u.gold'), '+' + n0(loot.gold))) : null, loot.items.length ? h('div.chips', loot.items.map(x => x.k === 'gear' ? h('span.chip.q' + x.it.q, ic('g:' + x.it.b, 1), h('span', t('gear.' + x.it.b))) : h('span.chip', ic('c:' + x.id, 1), h('b', '×' + x.n)))) : null, loot.chal ? h('div.grid2', kv(t('chal.time'), n1(loot.chal.time) + ' ' + t('u.s')), kv(t('u.dust'), '+' + loot.chal.dust)) : null)
      : h('div', h('div.grid2', kv(t('res.left'), pct(L.left)), kv(t('res.time'), dur(L.time)), kv(t('res.dealt'), n0(L.dealt)), kv(t('res.taken'), n0(L.taken))), L.by ? h('p', t('res.by', { x: L.by.st ? t('st.' + L.by.st) : t('sp.' + (L.by.sp || 'basic')), d: n0(L.by.d) })) : null, sect(t('res.tips'), h('ul', tips(S, eid, L).map(x => h('li', x)))))],
    foot: (m) => { const end = (fn) => () => { m.close(true); S.run = null; app.stage.clear(); app.syncScene(); app.commit(); if (fn) fn(); else refresh(true); app.afterResult(); }; return [btn(t('res.map'), end(() => go('map'))), app.memo.farm && NODE[app.memo.farm] ? btn(t('res.farm'), end(() => begin(S, app.memo.farm))) : null, win ? (chal ? btn(t('res.again'), end(() => app.challenge(R.chal, R.diff)), { cls: 'gold' }) : btn(t('u.continue'), end(), { cls: 'gold', 'data-k': 'resok' })) : btn(t('res.again'), end(() => (chal ? app.challenge(R.chal, R.diff) : begin(S, R.node))), { cls: 'gold' })]; }, focus: '.gold' });
}
function tips(S, id, L) { const e = ENEMY[id], o = [], D = derive(S), hp = ['s', 'm', 'g'].reduce((a, k) => a + (S.items['potion_hp_' + k] || 0), 0); o.push(t('tip.weak', { x: e.weak.map(w => t('el.' + w)).join(', '), n: t('enemy.' + id) })); if (spFree(S) > 0) o.push(t('tip.sp', { n: spFree(S) })); if (hp < 5) o.push(t('tip.pots')); if (e.el !== 'phys') o.push(t('tip.res')); else if (!D.shield && D.style === 'blade') o.push(t('tip.shield')); if (e.cycle && e.cycle.some(c => c.t === 'heal')) o.push(t('tip.heal')); if (L && L.left > 35) o.push(t('tip.farm')); else o.push(t('tip.close')); return o.slice(0, 4); }
