// Study Expedition, offline report, run results.
import { arrowsLeft } from '../sim/engine.js';
import { h, t, ic, canvasOf, n0, n1, pct, dur, btn, bar, kv, tag, sect } from './dom.js';
import { app, go, modal, act, toast, refresh, roman } from './shell.js';
import { MU, TPS, GAP, STYLES, QUIVER } from '../data/balance.js';
import { NODE, NODES } from '../data/world.js';
import { ENEMY } from '../data/enemies.js';
import { TUTORIALS } from '../data/meta.js';
import { GEARS } from '../data/gear.js';
import { derive, offlineCapH, nodeOpen, nodeCleared } from '../sim/stats.js';
import { spFree, startRun, studyOpen } from '../sim/state.js';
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
export const TUTGO = { map: () => go('map'), fight: () => go('map'), equip: () => go('gear', 'items'), skill: () => go('grim', 'tree'), page: () => go(app.S.newPages.length ? 'grim' : 'map', app.S.newPages.length ? 'pages' : undefined), study: () => { if (studyOpen(app.S)) studyPanel(); else go('map'); } };
export function begin(S, id, o) { const r = act(() => { const q = startRun(S, id, o); if (q.ok) S.tut.fight = 1; return q; }, 'equip'); if (r.ok) { app.stage.clear(); app.syncScene(); go('map'); } return r; }

export function letters() { const S = app.S, n = Math.min(5, S.ed); modal({ title: t('hub.b.letter'), cls: 'paper', build: () => { const o = []; for (let i = n; i >= 1; i--) o.push(h('blockquote', h('p', t('edrin.' + i)))); for (let r = 8; r >= 1; r--) if (S.coll.pages['page_r0' + r + '_c']) o.push(h('section.lore', h('h3', t('region.r' + r)), h('p', t('story.open.r' + r)), h('p', t('story.end.r' + r)))); else if (S.nodes['r0' + r + '_a']) o.push(h('section.lore', h('h3', t('region.r' + r)), h('p', t('story.open.r' + r)))); return o; } }); }

// ---------- Study Expedition
export const safeFarm = (S) => NODES.filter(n => n.kind === 'normal' && nodeOpen(S, n.id) && S.lv >= n.lv + GAP.safe).pop() || null;
export function studyPanel(pick) {
  const S = app.S, R0 = S.run && S.run.kind === 'farm' ? S.run : null, farms = () => NODES.filter(n => n.kind === 'normal' && nodeOpen(S, n.id)); let node = R0 ? R0.node : pick || (safeFarm(S) || farms()[0] || {}).id; S.tut.study = 1;
  const D0 = derive(S), perH = Math.round(3600 * 0.55 / (STYLES.bow.charge * D0.charge / (1 + D0.haste / 100)) * (1 - Math.min(60, D0.P.arrowSave || 0) / 100) * (1 - QUIVER.back / 100) / 50) * 50; // rough: about half of the time is spent shooting
  const sel = (label, val, opts, fn, k) => h('label.fld', h('span', label), h('select', { onchange: (e) => fn(e.target.value), 'data-k': k }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l)))), P = S.pol, save = () => { app.commit(); m.rebuild(); };
  const m = modal({ title: t('study.t'), build: () => { const cap = offlineCapH(S), dg = danger(S, node), lastBad = S.run && S.run.node === node && S.run.loss >= 2; return [h('p', t('study.d', { h: cap })),
    sel(t('study.node'), node, farms().map(n => [n.id, t('region.r' + n.r) + ' · ' + t('node.' + n.id)]).reverse(), v => { node = v; m.rebuild(); }, 's1'), h('div.row', tag(t('dg.' + dg.k), 'dg' + dg.k), lastBad ? tag(t('study.risk'), 'dg3') : null, tag(t('map.reclv', { n: NODE[node].lv }))), S.lv >= NODE[node].lv + GAP.safe ? h('div.note.good', t('study.safe')) : h('div.note.warn', t('study.unsafe', { n: NODE[node].lv + GAP.safe, x: safeFarm(S) ? t('node.' + safeFarm(S).id) : '—' })),
    D0.style === 'bow' ? h('div.note', { cls: arrowsLeft(S) < perH ? 'warn' : '' }, t('study.arrows', { n: n0(arrowsLeft(S)), h: n0(perH) })) : null,
    sel(t('study.mode'), P.mode, ['xp', 'gold', 'research', 'loot'].map(x => [x, t('study.m.' + x)]), v => { P.mode = v; save(); }, 's3'), h('p.sm', t('study.modeNote')),
    sel(t('pol.thr'), P.thr, [25, 35, 50].map(x => [x, pct(x)]), v => { P.thr = +v; save(); }, 's4'), sel(t('pol.rest'), P.rest, [0, 20, 30, 50, 70].map(x => [x, x ? pct(x) : t('pol.norest')]), v => { P.rest = +v; save(); }, 's8'), sel(t('pol.sell'), P.sell, [[0, t('pol.sell0')], [1, t('pol.sell1')], [2, t('pol.sell2')]], v => { P.sell = +v; save(); }, 's5'), sel(t('study.fallback'), P.fallback || '', [['', t('study.nofb')], ...farms().map(n => [n.id, t('node.' + n.id)])], v => { P.fallback = v || null; save(); }, 's6'), sel(t('pol.reserve'), P.reserve, [0, 100, 500, 2000, 10000].map(x => [x, n0(x)]), v => { P.reserve = +v; save(); }, 's7'), h('div.note', t('study.rules'))]; },
    foot: () => [btn(t('u.close'), () => m.close()), btn(t(R0 && R0.node === node ? 'study.apply' : 'study.go'), () => { let r; if (S.run && S.run.kind === 'farm' && S.run.node === node && S.run.phase !== 'stop') { S.run.exp = true; S.run.paused = false; r = act(() => ({ ok: true })); } else r = begin(S, node, { exp: true }); if (r.ok) { m.close(); toast(t('study.on', { h: offlineCapH(S) }), 'big', 'u:study'); } }, { cls: 'gold', 'data-k': 'sgo' })] });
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
