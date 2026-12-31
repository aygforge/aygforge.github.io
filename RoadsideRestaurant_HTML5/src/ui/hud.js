// Oyun içi gösterge: değişmeyen düğüm yeniden kurulmaz; metin yalnız değişince yazılır.
import { h, pic, src, t } from './dom.js';
import { RANKS, CHAPTERS, REGULARS } from '../content/data.js';
import { fmtClock, seasonOf, dayOfSeason, CLOSE_TICK, minuteOf } from '../core/util.js';
import { reqState, chapterReady } from '../domain/progress.js';
import { slotsUsed, bagSlots } from '../domain/state.js';
import { TUT } from '../domain/game.js';
import { NAMES } from '../domain/service.js';

export const custName = (c) => (c.regular ? t('regular.' + c.regular) : NAMES[c.name]);
const set = (e, v) => { if (e._v !== v) { e._v = v; e.textContent = v; } };
const img = (e, id) => { if (e._s !== id) { e._s = id; e.src = src(id); } };
export class Hud {
  constructor(root, app) {
    this.app = app; this.root = root; const B = (cls, ic, key, on, lbl) => { const b = h('button', { type: 'button', class: 'btn hb ' + cls, data: { key }, onclick: on, 'aria-label': lbl }, pic(ic, 28)); b.lbl = lbl; return b; };
    this.day = h('b', {}); this.clock = h('b', {}); this.gold = h('b', {}); this.rank = h('b', {}); this.rp = h('i', {}); this.season = pic('ui:s_spring', 26); this.weather = pic('ui:w_sunny', 26); this.state = h('span', { class: 'shop' });
    this.top = h('div', { class: 'topbar' },
      h('div', { class: 'chip' }, this.season, this.day), h('div', { class: 'chip', id: 'hud-clock' }, this.weather, this.clock, this.state),
      h('div', { class: 'chip', id: 'hud-gold' }, pic('ui:gold', 24), this.gold), h('div', { class: 'chip rep', id: 'hud-rep' }, pic('ui:rep', 24), this.rank, h('span', { class: 'rbar' }, this.rp)));
    this.bMap = B('', 'ui:map', 'map', () => app.open('book', 'map'), t('hud.map')); this.bBook = B('', 'ui:quests', 'book', () => app.open('book'), t('hud.book')); this.bPause = B('', 'ui:pause', 'pause', () => app.open('pause'), t('hud.pause'));
    this.dot = h('i', { class: 'dot' }); this.bBook.append(this.dot);
    this.menu = h('div', { class: 'topbtns' }, this.bMap, this.bBook, this.bPause);
    this.guideT = h('span', {}); this.guideN = h('b', {}); this.guide = h('button', { type: 'button', class: 'guide', data: { key: 'guide' }, onclick: () => app.guideTap() }, this.guideN, this.guideT);
    this.orders = h('div', { class: 'orders' }); this.toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
    this.bag = B('quick', 'ui:bag', 'bag', () => app.open('bag'), t('hud.bag')); this.bagN = h('em', {}); this.bag.append(this.bagN);
    this.tray = h('button', { type: 'button', class: 'btn hb quick traybtn', data: { key: 'tray' }, 'aria-label': t('hud.tray'), onclick: () => app.open('bar') });
    this.quick = h('div', { class: 'quick-row' }, this.tray, this.bag);
    const tapBtn = (b, fn) => { b.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); fn(); }); b.addEventListener('click', (e) => { if (e.detail === 0) fn(); }); return b; }; // ikinci parmakta click üretilmediği için pointerdown
    this.actI = pic('ui:action', 34); this.actL = h('span', {}); this.act = h('button', { type: 'button', class: 'btn act', data: { key: 'act' } }, this.actI, this.actL, h('kbd', {}, 'E')); tapBtn(this.act, () => app.key('action'));
    this.secI = pic('ui:info', 26); this.secL = h('span', {}); this.sec = h('button', { type: 'button', class: 'btn sec', data: { key: 'sec' } }, this.secI, this.secL, h('kbd', {}, 'F')); tapBtn(this.sec, () => app.key('second'));
    this.acts = h('div', { class: 'acts' }, this.sec, this.act);
    this.modeBar = h('div', { class: 'modebar' });
    root.append(this.top, this.menu, this.guide, this.toasts, this.orders, this.quick, this.acts, this.modeBar);
    this.okey = '?'; this.tkey = '?'; this.list = [];
  }
  relabel() { for (const [b, k] of [[this.bMap, 'hud.map'], [this.bBook, 'hud.book'], [this.bPause, 'hud.pause'], [this.bag, 'hud.bag'], [this.tray, 'hud.tray']]) b.setAttribute('aria-label', t(k)); this.okey = this.tkey = '?'; this.gk = ''; this.update(); }
  toast(text, icon = 'ui:info', tone = '', act = null) {
    const same = this.list.find((q) => q.text === text); if (same) { same.at = performance.now(); return; }
    const e = h(act ? 'button' : 'div', { class: 'toast ' + tone, type: act ? 'button' : null, onclick: act ? () => { this.drop(q); act(); } : null }, pic(icon, 26), h('span', {}, text)); const q = { e, text, at: performance.now(), dur: act ? 9000 : 2600 + text.length * 28 }; this.toasts.append(e); this.list.push(q); while (this.list.length > 3) this.drop(this.list[0]);
  }
  drop(q) { const i = this.list.indexOf(q); if (i >= 0) this.list.splice(i, 1); q.e.remove(); }
  clearToasts() { for (const q of [...this.list]) this.drop(q); }
  goal() {
    const S = this.app.game.S;
    if (!S.tut.done) { const i = Math.min(S.tut.step, TUT.length - 1), st = TUT[i]; let k = 'tut.' + st; if (st === 'take' && !S.furn.some((f) => f.job && f.job.done)) k = 'tut.wait'; if (st === 'seat' && !S.customers.some((c) => c.state === 'WAIT_ENTRANCE')) k = 'tut.guest'; if (st === 'tray' && !S.customers.some((c) => c.order)) k = 'tut.sit'; if (st === 'pay' && !S.customers.some((c) => c.state === 'BILL_READY')) k = 'tut.eat'; return [`${i + 1}/${TUT.length}`, t(k)]; }
    if (S.chapter >= 5) return null;
    if (chapterReady(S)) return ['★', t('goal.claim', t(`ch${S.chapter + 1}.n`))];
    const r = CHAPTERS[S.chapter].reqs.find((q) => !reqState(S, q).ok), s = reqState(S, r); return [String(S.chapter + 1), t('req.' + r) + (s.need > 1 ? ` (${s.have}/${s.need})` : '')];
  }
  update() {
    const a = this.app, S = a.game.S, sea = seasonOf(S.day), clean = a.mode || a.modals.open;
    set(this.day, t('hud.day', S.day)); img(this.season, 'ui:s_' + sea); this.season.title = t('season.' + sea) + ' ' + dayOfSeason(S.day); set(this.clock, fmtClock(S.clock)); this.clock.classList.toggle('late', S.clock >= CLOSE_TICK || (S.open && minuteOf(S.clock) >= 1260)); img(this.weather, 'ui:w_' + S.weather);
    set(this.state, S.open ? t('hud.open') : t('hud.closed')); this.state.className = 'shop ' + (S.open ? 'on' : 'off'); set(this.gold, String(S.gold));
    const lo = RANKS[S.rank].paid, hi = S.rank < 5 ? RANKS[S.rank + 1].paid : lo; set(this.rank, 'R' + S.rank); const k = S.rank < 5 ? (S.paid - lo) / (hi - lo) : 1; this.rp.style.width = Math.round(k * 100) + '%'; this.rp.parentElement.title = S.rank < 5 ? t('hud.rep', S.paid, hi) : t('hud.repMax', S.paid);
    this.dot.hidden = !a.bookDot(); set(this.bagN, `${slotsUsed(S.player.bag)}/${bagSlots(S)}`);
    const g = this.goal(), gk = g ? g.join('|') : ''; if (gk !== this.gk) { this.gk = gk; this.guide.hidden = !g; if (g) { this.guideN.textContent = g[0]; this.guideT.textContent = g[1]; this.guide.classList.toggle('tut', !S.tut.done); this.guide.classList.toggle('gold', g[0] === '★'); } }
    // Tepsi / kap
    const P = S.player, tk = P.batch ? 'b' + P.batch.recipeId + P.batch.qty : P.tray.map((q) => q.recipeId).join(',');
    if (tk !== this.tkey) { this.tkey = tk; this.tray.replaceChildren(...(P.batch ? [pic('dish:' + P.batch.recipeId, 28), h('em', {}, '×' + P.batch.qty)] : P.tray.length ? [...P.tray.map((q) => pic('dish:' + q.recipeId, P.tray.length > 2 ? 20 : 26)), h('em', {}, `${P.tray.length}/${S.trayCap}`)] : [pic('ui:tray', 28), h('em', {}, `0/${S.trayCap}`)])); this.tray.classList.toggle('full', !!tk); }
    // Siparişler
    const l = S.customers.filter((c) => ['WAIT_FOOD', 'ORDER_RESERVED', 'BILL_READY', 'WAIT_MENU'].includes(c.state)).sort((p, q) => (p.state === 'BILL_READY' ? 1 : 0) - (q.state === 'BILL_READY' ? 1 : 0) || (p.order ? p.order.at : 0) - (q.order ? q.order.at : 0)), wait = S.customers.filter((c) => c.state === 'WAIT_ENTRANCE');
    const ok = wait.length + '/' + l.map((c) => c.id + c.state + (c.order ? c.order.lines.map((q) => q.status[0] + (q.lock || '')).join('') : '') + (c.order && c.state === 'WAIT_FOOD' ? Math.min(9, Math.floor((S.tick - c.order.at) / 200)) : '')).join(';');
    if (ok !== this.okey) {
      this.okey = ok; const max = 3, rows = [];
      if (wait.length) rows.push(h('button', { type: 'button', class: 'ord wait', data: { key: 'ord-wait' }, onclick: () => a.goTarget(wait[0].id) }, pic('ui:seat', 24), h('span', {}, t('hud.waiting', wait.length))));
      for (const c of l.slice(0, max)) { const bill = c.state === 'BILL_READY', el = c.order ? (S.tick - c.order.at) / 1800 : 0; rows.push(h('button', { type: 'button', class: 'ord ' + (bill ? 'bill' : c.state === 'WAIT_MENU' ? 'nomenu' : el > 1 ? 'late' : ''), data: { key: 'ord-' + c.id }, onclick: () => a.orderTap(c.id) }, bill ? pic('ui:pay', 24) : c.state === 'WAIT_MENU' ? pic('ui:menu', 24) : c.order.lines.map((q) => h('span', { class: 'ol ' + (q.status === 'TRAY' ? 'tr' : q.status === 'SERVED' ? 'sv' : '') }, pic('dish:' + q.recipeId, 24))), h('span', {}, custName(c).split(' ')[0]), bill || !c.order ? null : h('i', { class: 'pt', style: { width: Math.round(Math.min(1, el) * 100) + '%' } }))); }
      if (l.length > max) rows.push(h('div', { class: 'ord more' }, t('hud.more', l.length - max)));
      this.orders.replaceChildren(...rows);
    }
    // Eylemler
    const tg = clean ? null : a.target, p = tg && tg.acts[0], s = tg && tg.acts[1];
    this.act.classList.toggle('off', !p); if (p) { set(this.actL, p.label); img(this.actI, p.icon); } else { set(this.actL, ''); img(this.actI, 'ui:action'); } this.act.setAttribute('aria-label', p ? p.label : t('hud.action'));
    this.sec.hidden = !s; if (s) { set(this.secL, s.label); img(this.secI, s.icon); }
    const now = performance.now(); for (const q of [...this.list]) if (now - q.at > q.dur) this.drop(q);
  }
  mode(items) { this.modeBar.replaceChildren(...(items || [])); this.root.classList.toggle('inmode', !!items); }
}
export { REGULARS };
