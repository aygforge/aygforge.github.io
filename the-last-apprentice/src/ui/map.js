// World map: regions, node graph, node sheet with targets and danger.
import { h, t, ic, canvasOf, n0, pct, btn, bar, kv, tag, sect } from './dom.js';
import { app, modal, refresh, roman, live, setText, act, EL_IC, confirm, gapCls } from './shell.js';
import { GAP } from '../data/balance.js';
import { REGIONS, NODES, NODE } from '../data/world.js';
import { ENEMY, editionOf } from '../data/enemies.js';
import { derive, nodeOpen, nodeCleared, powerScore } from '../sim/stats.js';
import { needFor, pityChance, seeEnemy } from '../sim/progress.js';
import { setTarget } from '../sim/state.js';
import { sceneThumb, foeFrame } from '../render/cache.js';
import { danger, nodeFoes, gapFacts } from './calc.js';
import { begin, nextNode } from './home.js';
const foePics = new Map();
export function foePic(id, dark) { const k = id + (dark ? 'd' : ''); let c = foePics.get(k); if (!c) { const boss = ENEMY[id].kind !== 'normal', f = foeFrame(id, 'idle', 0, { boss }), w = boss ? 132 : 76, H = boss ? 112 : 66; c = document.createElement('canvas'); c.width = w; c.height = H; const x = c.getContext('2d'); x.drawImage(f.im, Math.round(w / 2 - f.gx), H - 3 - f.gy); if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0d0918'; x.fillRect(0, 0, w, H); } foePics.set(k, c); } return c; }
export const foeCard = (S, id, s) => canvasOf(foePic(id, !(S.res[id] && S.res[id].s)), s || 1, 'foe-pt');
const regionOpen = (S, r) => nodeOpen(S, 'r0' + r + '_a');
const curRegion = (S) => { if (app.memo.region) return app.memo.region; const R = S.run; if (R) return NODE[R.node].r; const n = nextNode(S); return n ? n.r : 8; };
function nodeCard(S, n, D) {
  const open = nodeOpen(S, n.id), done = nodeCleared(S, n.id), k = S.nodes[n.id] ? S.nodes[n.id].k : 0, nd = needFor(S, n.id), here = S.run && S.run.node === n.id && S.run.kind !== 'chal', dg = open ? danger(S, n.id, D) : null;
  return h('button.node.k-' + n.kind, { cls: (open ? '' : 'locked ') + (done ? 'done ' : '') + (here ? 'here' : ''), onclick: () => openNode(n.id), 'data-k': 'n-' + n.id, 'aria-label': t('node.' + n.id) + '. ' + (open ? (done ? t('map.cleared') : t('map.open')) : t('map.locked')) },
    h('div.th', open ? canvasOf(sceneThumb(n.id, 160, 64), 1, 'cover') : h('div.fog', ic('u:lock', 1))), h('div.nb', h('div.row', ic(n.kind === 'normal' ? 'u:normal' : n.kind === 'mini' ? 'u:mini' : 'u:boss', 0.75), h('b', open ? t('node.' + n.id) : '???'), h('em.elv.' + gapCls(S.lv - n.lv), t('u.lv') + ' ' + n.lv)), open ? (n.kind === 'normal' && !done ? live(bar('gold', Math.min(1, k / nd), k + '/' + nd), (e) => { const q = S.nodes[n.id] ? S.nodes[n.id].k : 0; e.firstChild.style.setProperty('--v', Math.min(1, q / nd)); setText(e.lastChild, Math.min(q, nd) + '/' + nd); }) : h('div.row.sm', done ? tag('✓ ' + t('map.cleared'), 'ok') : tag(t('u.' + (n.kind === 'mini' ? 'mini' : 'boss')), 'bossk'), dg ? tag(t('dg.' + dg.k), 'dg' + dg.k) : null)) : h('span.sm', t('map.locked')), here ? tag(t('map.here'), 'gold') : null));
}
export const map = {
  sig: (S) => [curRegion(S), S.lv, S.ed, S.run ? S.run.node + S.run.kind + S.run.target : '-', Object.keys(S.nodes).map(k => k + S.nodes[k].c).join(''), Object.keys(S.pages).length, S.eq.main, S.eq.body].join(),
  build: (S) => {
    const r = curRegion(S), D = derive(S), N = NODES.filter(n => n.r === r), g = (s) => nodeCard(S, N.find(n => n.s === s), D), pf = 'page_r0' + r + '_f', pc = 'page_r0' + r + '_c', done = N.filter(n => nodeCleared(S, n.id)).length;
    return [h('div.regions', { 'data-scroll': 'reg', role: 'tablist' }, REGIONS.map(R => h('button.regb', { cls: 'r' + R.n + (regionOpen(S, R.n) ? '' : ' locked'), role: 'tab', 'aria-selected': String(R.n === r), onclick: () => { app.memo.region = R.n; refresh(true); }, 'data-k': 'reg-' + R.n }, h('b', roman(R.n)), h('span', regionOpen(S, R.n) ? t('region.r' + R.n) : '???')))),
      h('section.sect.rhead', h('div.row', h('div.grow', h('h3', roman(r) + ' · ' + (regionOpen(S, r) ? t('region.r' + r) : '???')), h('p.sm', t('map.lv', { a: REGIONS[r - 1].lv[0], b: REGIONS[r - 1].lv[1] }) + ' · ' + done + '/6')), h('div.row', h('span.pg', { cls: S.pages[pf] ? '' : 'miss', title: t('page.' + pf.slice(5)) }, ic('u:page', 1)), h('span.pg', { cls: S.pages[pc] ? '' : 'miss', title: t('page.' + pc.slice(5)) }, ic('u:pageC', 1))))),
      regionOpen(S, r) ? h('div.graph', h('div.gr1', g('a')), h('div.gl.v'), h('div.gr2', g('b'), g('c')), h('div.gl.y'), h('div.gr1', g('d')), h('div.gl.v'), h('div.gr1', g('e')), h('div.gl.v'), h('div.gr1', g('f'))) : h('div.empty', ic('u:lock', 2), h('p', t('map.regLocked', { x: t('enemy.' + nodeFoes(S, 'r0' + (r - 1) + '_f')[0]) })))];
  },
  after: (nav) => { const e = app.el.body.querySelector('.regb[aria-selected="true"]'); if (e && nav) e.scrollIntoView({ block: 'nearest', inline: 'center' }); },
};
export function openNode(id) {
  const S = app.S, n = NODE[id]; let target = S.run && S.run.node === id && S.run.kind === 'farm' ? S.run.target : null;
  modal({ title: nodeOpen(S, id) ? t('node.' + id) : t('map.locked'), build: () => {
    const open = nodeOpen(S, id), done = nodeCleared(S, id); if (!open) return [h('p', t('map.needs')), h('ul', n.pre.filter(p => !nodeCleared(S, p)).map(p => h('li', nodeOpen(S, p) ? t('node.' + p) : '???')))];
    const D = derive(S), foes = nodeFoes(S, id), dg = danger(S, id, D), k = S.nodes[id] ? S.nodes[id].k : 0, nd = needFor(S, id), boss = n.kind !== 'normal', pid = 'r0' + n.r + (n.kind === 'mini' ? '_f' : '_c');
    return [canvasOf(sceneThumb(id, 320, 110), 1, 'cover hero-img'), h('p.lore', t('node.' + id + '.d')), h('div.row.wrap', tag(t('dg.' + dg.k), 'dg' + dg.k), tag(t('map.reclv', { n: n.lv })), n.kind === 'normal' ? tag(t('map.safelv', { n: n.lv + GAP.safe }), S.lv >= n.lv + GAP.safe ? 'ok' : '') : null, n.kind === 'normal' ? tag(done ? t('map.cleared') + ' · ' + n0(k) : t('map.kills', { n: k, m: nd }), done ? 'ok' : '') : done ? tag(t('map.cleared'), 'ok') : null), gapNote(S, n),
      boss ? h('div', foes.map(e => bossBlock(S, e, D)), h('div.note', done ? t('map.rematch') : t('map.pageReward', { x: t('page.' + pid) }))) : h('div', h('p.sm', t('map.pick')), h('div.foes', h('button.foeb', { 'aria-pressed': String(!target), onclick: () => { target = null; app.modals[app.modals.length - 1].rebuild(); }, 'data-k': 'f-any' }, h('span.anyf', '✱'), h('div.grow', h('b', t('study.any')), h('span.sm', t('map.anyd')))), foes.map((e, i) => foeRow(S, e, D, n.spawn[i][1], target === e, () => { target = target === e ? null : e; app.modals[app.modals.length - 1].rebuild(); }))))];
  }, foot: (m) => { if (!nodeOpen(S, id)) return []; const here = S.run && S.run.node === id && S.run.kind === 'farm' && S.run.phase !== 'stop'; const fire = () => { let r; if (here) r = act(() => setTarget(S, target)); else r = begin(S, id, { target }); if (r.ok) m.close(true); }, bossOn = S.run && S.run.kind !== 'farm' && S.run.phase === 'fight'; return [btn(t(here ? 'map.setTarget' : n.kind === 'normal' ? 'map.start' : nodeCleared(S, id) ? 'map.again' : 'map.boss'), () => (bossOn ? confirm(t('leave.boss.t'), t('leave.boss.d'), t('leave.go'), fire) : fire()), { cls: 'gold', 'data-k': 'start' })]; } });
}
const sg = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + pct(Math.abs(x));
function gapNote(S, n) { const G = gapFacts(S, n.lv); return h('div.note', { cls: G.g < -1 ? 'warn' : G.g >= GAP.safe ? 'good' : '' }, h('b', t(G.g < -1 ? 'gap.low' : G.g >= GAP.safe ? 'gap.high' : 'gap.even')), h('p.sm', t('gap.d', { o: sg(G.out), i: sg(G.inn), x: sg(G.xp) }))); }
const elRow = (e) => h('div.row.wrap', e.weak.map(w => h('span.tag.up', ic(EL_IC[w], 1), t('u.weak') + ': ' + t('el.' + w))), e.res.map(w => h('span.tag.dn', ic(EL_IC[w], 1), t('u.resist') + ': ' + t('el.' + w))));
function foeRow(S, id, D, w, on, fn) { const e = ENEMY[id], r = S.res[id] || { n: 0 }, seen = r.s; return h('button.foeb', { 'aria-pressed': String(on), onclick: fn, 'data-k': 'f-' + id }, foeCard(S, id, 0.75), h('div.grow', h('b', seen ? t('enemy.' + id) : '???'), h('span.sm', pct(w) + ' · ' + t('best.res') + ' ' + Math.floor(r.n / 100) + '/100' + (S.coll.gear[e.target] ? ' · ' + t('gear.' + e.target) : '')), seen ? h('div.row', e.weak.map(x => h('span.wk', ic(EL_IC[x], 1), '+')), e.res.map(x => h('span.wk.rs', ic(EL_IC[x], 1), '−'))) : null)); }
export function bossBlock(S, id, D) { const e = ENEMY[id], seen = S.res[id] && S.res[id].s; return h('div.bossb', foeCard(S, id, 1), h('div.grow', h('b.big', seen ? t('enemy.' + id) : '???'), seen ? h('p', t('enemy.' + id + '.d')) : h('p', t('map.unknown')), elRow(e), h('div.row.wrap', (e.cycle || []).map(c => tag(t('sp.' + c.t)))))); }
