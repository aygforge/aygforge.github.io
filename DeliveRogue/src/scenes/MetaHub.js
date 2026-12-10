// scenes/MetaHub.js — logistics operations centre (layout authority: reference/ui/88175.png + 88173.png).
// Phase 11 Complete MetaHub: Courier Career + profile, Daily (3/day) and Weekly (5/week) tasks, weekly Special Event,
// Delivery Board (12 contracts × 5 tiers + the 8 starter tasks), 60 milestones by category, Courier Book (216 entries)
// and the Trophy Room (36). Every number shown is read from real save state / telemetry (systems/Meta.js).
import { Save } from '../core/SaveManager.js';
import { Audio } from '../core/AudioManager.js';
import { Art } from '../core/Art.js';
import { T } from '../core/i18n.js';
import { View } from '../core/state.js';
import { esc, fmtTime1 } from '../core/util.js';
import { CHAPTERS, EPISODE_ORDER, epOpen } from '../data/chapters.js';
import { DISTRICTS } from '../data/districts.js';
import { ENEMY_DB, ENEMY_ORDER } from '../data/enemies.js';
import { QUESTS } from '../data/quests.js';
import { MILESTONES, BOOK_PARTS, DAILY_TEMPLATES, WEEKLY_TEMPLATES } from '../data/meta.js';
import { SKILLS, EVOLUTIONS, SKILL_BY_ID } from '../data/skills.js';
import { GARAGE_ORDER } from '../data/garage.js';
import { COSMETICS } from '../data/cosmetics.js';
import { PACKAGE_IDS } from '../data/packages.js';
import { Progression } from '../systems/Progression.js';
import { Meta } from '../systems/Meta.js';
import { Ads } from '../systems/Monetization.js';
import { AD_PLACEMENTS, SINKS } from '../data/economy.js';
import { icon } from '../ui/icons.js';
import { backdrop } from '../ui/SceneArt.js';
import { bar, btn, fmtNum, stars } from '../ui/UITheme.js';
import { App } from '../ui/App.js';

const MS_CATS = ['delivery', 'combat', 'boss', 'garage', 'skill', 'endgame', 'hidden'];
const BOOK_TABS = Object.keys(BOOK_PARTS);
function msState(s, m) { return s.milestones.claimed[m.id] ? 'claimed' : s.milestones.unlocked[m.id] ? 'ready' : 'locked'; }
/** Task text from its telemetry metric. */
export function metricText(m, n) {
  const [a, b, c] = m.split(':');
  if (a === 'del' && b === 'pkg') return T('tm_pkg', n, T('pkg_' + c));
  if (a === 'del' && b === 'mode') return T('tm_mode', n, T('mode_' + c));
  if (a === 'del' && b === 'ep') return T('tm_ep', n, DISTRICTS[c] ? DISTRICTS[c].name : c);
  return T('tm_' + m, fmtNum(n));
}
/** Pending reward label: the task / set bonus / event tier it came from. */
function pendingLabel(p) {
  const [kind, id] = (p.t || '').split(':'), tpl = (kind === 'daily' ? DAILY_TEMPLATES : kind === 'weekly' ? WEEKLY_TEMPLATES : []).find(x => x.id === id);
  if (tpl) return `${T(kind === 'daily' ? 'dailyTasks' : 'weeklyTasks')}: ${metricText(tpl.m, tpl.n)}`;
  if (id === 'set') return `${T(kind === 'daily' ? 'dailyTasks' : 'weeklyTasks')}: ${T('setBonus')}`;
  if (kind === 'event') return `${T('ev_' + id)}: ${T('eventTier', +p.k.split(':').pop() + 1)}`;
  return esc(p.k);
}
const coinTag = v => `${icon('coin')}${fmtNum(v)}`;
const chips = (list, cur, act) => `<div class="rp-chips mh-tabs">${list.map(([id, label]) => `<button class="rp-chip ${id === cur ? 'on' : ''}" data-a="${act}" data-v="${id}">${label}</button>`).join('')}</div>`;

/** Trophy Room (36): shared by the MetaHub and the Garage trophy door. */
export function trophyRoom(s) {
  const all = Meta.trophies(s), name = t => t.cat === 'endgame' ? T('tr_' + t.id) : T(t.cat === 'champion' ? 'tr_champ' : t.cat === 'grandmaster' ? 'tr_gm' : 'tr_nm', DISTRICTS[t.ep].name);
  return ['champion', 'grandmaster', 'nightmare', 'endgame'].map(cat => `<div class="p-sec">${T('tc_' + cat)} ${all.filter(t => t.cat === cat && t.ok).length}/${all.filter(t => t.cat === cat).length}</div><div class="tro-grid">` +
    all.filter(t => t.cat === cat).map(t => `<div class="tro-cup ${t.ok ? 'got' : ''}"><span>${t.ok ? (t.ep ? DISTRICTS[t.ep].icon : icon('trophy')) : icon('lock')}</span><small>${name(t)}</small>${t.badge ? `<i class="tro-badge">${T('tr_badge')}</i>` : ''}</div>`).join('') + '</div>').join('');
}

export const MetaHub = {
  id: 'MetaHub', hub: true, navIndex: 3, canvas: null,
  enter(ctx, params = {}) {
    ctx.view = params.view || 'main'; ctx.msCat = 'delivery'; ctx.bkTab = 'district';
    Meta.tick(); // roll daily / weekly / event periods, evaluate milestones (real state)
    ctx.root.style.backgroundImage = `url(${backdrop('ops', View.h)})`;
    this.render(ctx);
    ctx.on(ctx.root, 'click', e => this.onClick(e, ctx));
  },
  render(ctx) {
    const sc = ctx.root.querySelector('.p-scroll'), st = sc ? sc.scrollTop : 0;
    const V = { main: this.main, career: this.career, daily: this.period, weekly: this.period, event: this.event, board: this.board, milestones: this.milestones, book: this.book, trophies: this.trophies };
    ctx.root.innerHTML = (V[ctx.view] || this.main).call(this, ctx);
    const s2 = ctx.root.querySelector('.p-scroll'); if (s2 && ctx.keepScroll) s2.scrollTop = st; ctx.keepScroll = false;
  },
  main() {
    const s = Save.data, got = MILESTONES.filter(m => s.milestones.unlocked[m.id]).length, ready = MILESTONES.filter(m => msState(s, m) === 'ready').length;
    const c = Meta.career(s), bk = Meta.book(s), ev = Meta.event(s), tro = Meta.trophies(s).filter(t => t.ok).length;
    const ct = Meta.contracts(s), ctReady = ct.filter(x => x.ready).length + QUESTS.filter(q => Progression.questDone(s, q) && !s.quests.claimed[q.id]).length + s.meta.pending.length;
    const side = (kind, ic) => {
      const l = Meta.tasks(kind, s), si = Meta.setInfo(kind, s), r = l.filter(t => t.done && !t.claimed).length + (si.ready ? 1 : 0);
      return `<button class="mh-side ${kind} p-card ${r ? 'p-gold' : 'p-navy'}" data-a="view" data-v="${kind}"><div class="mh-side-h">${T(kind === 'daily' ? 'dailyTasks' : 'weeklyTasks')}</div>
        <div class="mh-side-ic">${icon(ic)}</div><div class="mh-side-n">${T('tasksDone', l.filter(t => t.claimed).length, l.length)}</div>${bar(l.length ? l.filter(t => t.done).length / l.length : 0, 'cyan')}
        ${r ? `<b class="mh-ready">${T('claimableN', r)}</b>` : ''}</button>`;
    };
    const evNext = ev && ev.claimed < 3 ? ev.t[ev.claimed] : ev ? ev.t[2] : 1;
    return `<div class="mh hub">
      <div class="mh-top">
        <button class="mh-book p-card p-blue" data-a="view" data-v="book"><span class="mh-term">${icon('book')}</span><b>${T('courierBook')}</b><small>${T('bookTotal', bk.have, bk.total)}</small></button>
        <button class="mh-event p-card p-violet ${ev && ev.ready ? 'ready' : ''}" data-a="view" data-v="event"><b>${ev ? T('ev_' + ev.id) : T('specialEvents')}</b><span class="mh-ev-ic">${icon('event')}</span>
          ${ev ? `<small>${T('eventBonus', Math.round(ev.bonus * 100))}</small>${bar(Math.min(1, ev.v / evNext), 'gold')}` : ''}</button>
      </div>
      <div class="mh-career">
        <button class="mh-rank p-card p-navy" data-a="view" data-v="career"><span class="mh-lv">${c.level}</span><span class="mh-rk"><b>${T('rank_' + c.rankIdx)}</b>${bar(c.need ? c.xp / c.need : 1, 'gold')}<small>${c.need ? `${fmtNum(c.xp)}/${fmtNum(c.need)} XP` : T('careerMax')}</small></span></button>
        <button class="mh-tro p-card p-wood" data-a="view" data-v="trophies"><span>${icon('trophy')}</span><small>${T('trophyN', tro)}</small></button>
      </div>
      <div class="mh-station" data-a="view" data-v="milestones" role="button" aria-label="${T('milestones')}">
        <div class="mh-plate">${T('deliveryMilestones')}</div>
        <div class="mh-holo"><div class="mh-beam"></div><div class="mh-cube">${icon('box')}</div></div>
        <div class="mh-base"><div class="mh-pct">${T('msProgress', got, MILESTONES.length)}</div>${bar(got / MILESTONES.length, 'cyan')}
          ${ready ? btn(`${T('collect')} <small>(${ready})</small>`, 'data-a="collect"', 'gold', 'mh-collect') : btn(T('details'), 'data-a="view" data-v="milestones"', 'blue', 'mh-collect')}</div>
      </div>
      <div class="mh-bottom">
        ${side('daily', 'clipboard')}
        <div class="mh-board p-card p-wood"><div class="mh-clip"></div><div class="mh-board-h">${T('board')}</div>
          <div class="mh-board-map">${icon('box')}${icon('pin')}${icon('box')}</div>
          <div class="mh-board-s">${T('contractsDone', ct.reduce((a, x) => a + x.tier, 0))}${ctReady ? ` · <b>${T('claimableN', ctReady)}</b>` : ''}</div>
          ${btn(T('openBoard'), 'data-a="view" data-v="board"', ctReady ? 'gold' : 'blue', 'sm')}</div>
        ${side('weekly', 'calendar')}
      </div></div>`;
  },
  head(title) { return `<div class="p-subhead">${btn(icon('back'), `data-a="close" aria-label="${T('back')}"`, 'steel', 'icon')}<h1 class="p-title sm">${title}</h1></div>`; },
  career() {
    const s = Save.data, c = Meta.career(s), te = k => fmtNum((s.tele && s.tele[k]) || 0), tot = Meta.book(s);
    const md = s.meta;
    const rows = [['st_del', te('del')], ['st_run', te('run')], ['st_fail', te('fail')], ['st_kill', te('kill')], ['st_elite', te('elite')], ['st_boss', te('boss')],
      ['st_stars', fmtNum(Object.values(s.stars).reduce((a, b) => a + b, 0) + s.nm.stars.reduce((a, b) => a + b, 0)) + '/720'], ['st_mastery', fmtNum(Object.keys(s.mastery2).length + Object.keys(s.nm.mastery2).length) + '/480'],
      ['st_evo', Object.keys(md.codex.evo).length + '/20'], ['st_coins', te('coinsRun')], ['st_runMax', fmtNum(md.runMax.kills) + ' ' + T('st_kill')], ['st_book', tot.have + '/' + tot.total]];
    const ranks = [1, 10, 20, 35, 50, 75, 100].map((from, i) => `<div class="cr-rk ${c.level >= from ? 'on' : ''}"><b>${T('rank_' + i)}</b><small>${T('careerLvl', from, 100)}</small></div>`).join('');
    return `<div class="mh sub">${this.head(T('careerT'))}
      <div class="cr-top p-card p-navy"><img alt="" src="${Art.url(Art.courierPortrait(s.cosmetics.selected))}"><div><b>${T('rank_' + c.rankIdx)}</b><span>${T('careerLvl', c.level, c.max)}</span>
        ${bar(c.need ? c.xp / c.need : 1, 'gold')}<small>${c.need ? `${fmtNum(c.xp)}/${fmtNum(c.need)} XP` : T('careerMax')}${c.nextRank ? ' · ' + T('careerNext', T('rank_' + (c.rankIdx + 1)), c.nextAt) : ''}</small></div></div>
      <div class="p-scroll cr"><div class="p-note">${T('careerNote')}</div><div class="cr-ranks">${ranks}</div>
        <div class="p-sec">${T('profileStats')}</div><div class="cr-stats">${rows.map(([k, v]) => `<div class="cr-st p-card p-navy"><small>${T(k)}</small><b>${v}</b></div>`).join('')}</div></div></div>`;
  },
  period(ctx) {
    const s = Save.data, kind = ctx.view, l = Meta.tasks(kind, s), si = Meta.setInfo(kind, s);
    const list = l.map(t => `<div class="bd-q p-card ${t.claimed ? 'p-steel' : t.done ? 'p-gold' : 'p-navy'}"><div class="bd-t">${icon(kind === 'daily' ? 'clipboard' : 'calendar')}<b>${metricText(t.m, t.n)}</b></div>
      <div class="bd-r">${bar(t.v / t.n, t.done ? 'gold' : 'cyan')}<span>${fmtNum(t.v)}/${fmtNum(t.n)}</span>
      ${t.claimed ? `<span class="ms-done">${T('claimed')}</span>` : btn(`${t.done ? T('claim') : T('inProgress')} ${coinTag(t.r)} <small>+${t.xp}XP</small>`, `data-a="claimt" data-k="${kind}" data-id="${t.id}" ${t.done ? '' : 'disabled'}`, t.done ? 'gold' : 'steel', 'sm')}</div>
      ${kind === 'daily' && !t.done && !t.claimed && Meta.refreshLeft(s) ? `<div class="bd-x">${btn(`↻ ${T('refreshTask')} ${coinTag(SINKS.dailyRefresh.cost)}`, `data-a="refresh" data-id="${t.id}" ${s.coins >= SINKS.dailyRefresh.cost ? '' : 'disabled'}`, 'steel', 'xs')}</div>` : ''}</div>`).join('') || `<div class="p-note">${T('noTasks')}</div>`;
    const setRow = `<div class="bd-q p-card ${si.claimed ? 'p-steel' : si.ready ? 'p-gold' : 'p-navy'}"><div class="bd-t">${icon('gift')}<b>${T('setBonus')}</b></div><div class="bd-r">${bar(si.of ? si.n / si.of : 0, 'gold')}<span>${T('setBonusN', si.n, si.of)}</span>
      ${si.claimed ? `<span class="ms-done">${T('claimed')}</span>` : btn(`${T('claim')} ${coinTag(si.bonus)}`, `data-a="claimset" data-k="${kind}" ${si.ready ? '' : 'disabled'}`, si.ready ? 'gold' : 'steel', 'sm')}</div></div>`;
    return `<div class="mh sub">${this.head(T(kind === 'daily' ? 'dailyTasks' : 'weeklyTasks'))}<div class="p-note">${T('resetIn', T(kind === 'daily' ? 'resetDaily' : 'resetWeekly'))}</div>
      <div class="bd-list p-scroll">${kind === 'daily' && Ads.giftLeft() ? `<div class="bd-q p-card p-violet"><div class="bd-t">${icon('gift')}<b>${T('ad_giftT')}</b></div><div class="bd-r"><span></span><span></span>${btn(`▶ ${T('ad_watch')} ${coinTag(AD_PLACEMENTS.daily_gift.coins)}`, 'data-a="adgift"', 'teal', 'sm')}</div></div>` : ''}${list}${setRow}${this.pendingList(s)}</div></div>`;
  },
  pendingList(s) {
    if (!s.meta.pending.length) return '';
    return `<div class="p-sec">${T('pendingT')}</div><div class="p-note">${T('pendingNote')}</div>` + s.meta.pending.map(p => `<div class="bd-q p-card p-gold"><div class="bd-t">${icon('gift')}<b>${pendingLabel(p)}</b><small class="pd-k">${esc(p.k.split(':')[1] || '')}</small></div>
      <div class="bd-r"><span></span><span>${p.xp ? '+' + p.xp + 'XP' : ''}</span>${btn(`${T('claim')} ${coinTag(p.r)}`, `data-a="claimp" data-id="${esc(p.k)}"`, 'gold', 'sm')}</div></div>`).join('');
  },
  event() {
    const s = Save.data, e = Meta.event(s);
    if (!e) return `<div class="mh sub">${this.head(T('specialEvents'))}<div class="p-note">${T('noTasks')}</div></div>`;
    const tiers = e.t.map((t, i) => { const st = i < e.claimed ? 'claimed' : i === e.claimed && e.v >= t ? 'ready' : 'locked';
      return `<div class="ms-node ${st}">${i ? '<i class="ms-link"></i>' : ''}<div class="ms-ic">${st === 'claimed' ? icon('check') : st === 'ready' ? icon('gift') : icon('lock')}</div>
        <div class="ms-tx"><b>${T('eventTier', i + 1)}</b><small>${metricText(e.m, t)} · ${fmtNum(Math.min(e.v, t))}/${fmtNum(t)}</small></div>
        <div class="ms-rw">${st === 'ready' ? btn(`${T('claim')} ${coinTag(e.r[i])}`, 'data-a="claimev"', 'gold', 'sm') : st === 'claimed' ? `<span class="ms-done">${T('claimed')}</span>` : `<span class="ms-rv">${coinTag(e.r[i])}</span>`}</div></div>`; }).join('');
    return `<div class="mh sub">${this.head(T('ev_' + e.id))}
      <div class="ev-top p-card p-violet"><span class="mh-ev-ic">${icon('event')}</span><div><b>${T('eventT')}</b><small>${T('evd_' + e.id)} · ${T('eventBonus', Math.round(e.bonus * 100))}</small><small>${T('eventEnds', e.key)}</small></div></div>
      <div class="ms-list p-scroll"><div class="p-note">${T('eventNote')}</div>${tiers}</div></div>`;
  },
  board() {
    const s = Save.data, cs = Meta.contracts(s);
    const con = cs.map(c => { const lastT = c.t[Math.min(4, c.tier)], v = Math.min(c.v, c.tier >= 5 ? c.t[4] : lastT);
      return `<div class="bd-q p-card ${c.tier >= 5 ? 'p-steel' : c.ready ? 'p-gold' : 'p-navy'}"><div class="bd-t">${icon('clipboard')}<b>${T('ct_' + c.id)}</b><span class="ct-dots">${[0, 1, 2, 3, 4].map(i => `<i class="${i < c.tier ? 'on' : ''}"></i>`).join('')}</span></div>
        <div class="bd-r">${bar(v / lastT, c.ready ? 'gold' : 'cyan')}<span>${fmtNum(v)}/${fmtNum(lastT)} <small>${T('ctd_' + c.id)}</small></span>
        ${c.tier >= 5 ? `<span class="ms-done">${T('claimed')}</span>` : btn(`${c.ready ? T('claim') : T('contractTier', c.tier + 1)} ${coinTag(c.r[c.tier])}`, `data-a="claimc" data-id="${c.id}" ${c.ready ? '' : 'disabled'}`, c.ready ? 'gold' : 'steel', 'sm')}</div></div>`; }).join('');
    const starter = QUESTS.map(q => {
      const v = Math.min(q.target, s.stats[q.stat] || 0), done = v >= q.target, cl = !!s.quests.claimed[q.id];
      return `<div class="bd-q p-card ${cl ? 'p-steel' : done ? 'p-gold' : 'p-navy'}"><div class="bd-t">${icon('clipboard')}<b>${q.text}</b></div>
        <div class="bd-r">${bar(v / q.target, done ? 'gold' : 'cyan')}<span>${v}/${q.target}</span>
        ${cl ? `<span class="ms-done">${T('claimed')}</span>` : btn(`${done ? T('claim') : T('inProgress')} ${icon('coin')}${q.reward}`, `data-a="claimq" data-id="${q.id}" ${done ? '' : 'disabled'}`, done ? 'gold' : 'steel', 'sm')}</div></div>`;
    }).join('');
    return `<div class="mh sub">${this.head(T('board'))}<div class="p-note">${T('contractsDone', cs.reduce((a, x) => a + x.tier, 0))}</div>
      <div class="bd-list p-scroll">${this.pendingList(s)}<div class="p-sec">${T('contractsT')}</div>${con}<div class="p-sec">${T('starterT')}</div>${starter}</div></div>`;
  },
  milestones(ctx) {
    const s = Save.data, cat = ctx.msCat, list = MILESTONES.filter(m => m.cat === cat);
    const tabs = chips(MS_CATS.map(c => { const l = MILESTONES.filter(m => m.cat === c), r = l.filter(m => msState(s, m) === 'ready').length;
      return [c, `${T('mc_' + c)} ${l.filter(m => s.milestones.unlocked[m.id]).length}/${l.length}${r ? ' •' : ''}`]; }), cat, 'mscat');
    const nodes = list.map((m, i) => {
      const st = msState(s, m), hid = m.hidden && st === 'locked';
      return `<div class="ms-node ${st}">${i ? '<i class="ms-link"></i>' : ''}
        <div class="ms-ic">${st === 'claimed' ? icon('check') : st === 'ready' ? `<span class="ms-em">${m.icon}</span>` : icon('lock')}</div>
        <div class="ms-tx"><b>${hid ? '???' : m.name}</b><small>${hid ? T('hiddenMs') : m.text}</small></div>
        <div class="ms-rw">${st === 'ready' ? btn(`${T('claim')} ${coinTag(m.reward)}`, `data-a="claimm" data-id="${m.id}"`, 'gold', 'sm') : st === 'claimed' ? `<span class="ms-done">${T('claimed')}</span>` : `<span class="ms-rv">${coinTag(m.reward)}</span>`}</div></div>`;
    }).join('');
    return `<div class="mh sub">${this.head(T('milestoneRewards'))}${tabs}<div class="ms-list p-scroll">${nodes}</div></div>`;
  },
  book(ctx) {
    const s = Save.data, b = Meta.book(s), tab = ctx.bkTab, cx = s.meta.codex, has = new Set(b.parts[tab]);
    const tabs = chips(BOOK_TABS.map(k => [k, `${T('bk_' + k)} ${b.counts[k][0]}/${b.counts[k][1]}`]), tab, 'bktab');
    const card = (ok, img, name, sub, extra = '') => `<div class="bk-e p-card ${ok ? 'p-navy' : 'p-steel hid'}">${img}<div><b>${ok ? name : '???'}</b><small>${ok ? sub : T('bk_unknown')}</small>${ok ? extra : ''}</div></div>`;
    let body = '';
    if (tab === 'district') body = EPISODE_ORDER.map(ep => {
      const D = DISTRICTS[ep], open = epOpen(s, ep);
      const chs = open ? CHAPTERS.filter(c => c.ep === ep).map(c => { const i = c.n - 1; return `<div class="bk-ch"><span>${c.local}. ${esc(c.name)}</span>${stars(s.stars[i], 3, 'xs')}<small>${s.bestTime[i] ? fmtTime1(s.bestTime[i]) : '—'}</small></div>`; }).join('') : `<small>${icon('lock')} ${T('districtLocked', D.name, DISTRICTS[EPISODE_ORDER[EPISODE_ORDER.indexOf(ep) - 1]].name)}</small>`;
      return `<div class="bk-d p-card ${has.has(ep) ? 'p-navy' : 'p-steel'}"><b>${D.icon} ${D.name}</b>${ep === 'COF' ? `<small>${T('coffeeInfo')}</small>` : ''}${chs}</div>`;
    }).join('');
    else if (tab === 'monster') body = ENEMY_ORDER.map(id => {
      const d = ENEMY_DB[id], e = s.book[id], bb = cx.bossBest[id];
      return card(e.seen, `<img alt="" src="${Art.url(Art.portrait(d.short))}">`, `${d.name}${d.role === 'Elite' ? ` <span class="bk-elite">${T('elite')}</span>` : ''}`, `${T('role')}: ${d.role} · ${T('archetype')}: ${d.arch}`,
        `<p>${d.desc}</p><small>${T('encounters')}: ${e.enc} · ${T('defeats')}: ${e.def}${bb ? ` · ${T('bk_bossBest')}: ${fmtTime1(bb)}` : ''}</small>`);
    }).join('');
    else if (tab === 'upgrade') body = GARAGE_ORDER.map(id => card(has.has(id), `<span class="bk-ic">${icon('garage')}</span>`, T('eq_' + id), T('eqd_' + id), `<small>${T('bk_level', s.garage[id])}</small>`)).join('');
    else if (tab === 'skill') body = SKILLS.map(k => card(has.has(k.id), `<span class="bk-ic">${icon('card')}</span>`, esc(k.name), esc(k.desc || ''))).join('');
    else if (tab === 'evo') body = EVOLUTIONS.map(k => card(has.has(k.id), `<span class="bk-ic">${icon('bolt')}</span>`, esc(k.name), `${esc(SKILL_BY_ID[k.a] ? SKILL_BY_ID[k.a].name : k.a)} + ${esc(SKILL_BY_ID[k.b] ? SKILL_BY_ID[k.b].name : k.b)}`, `<p>${esc(k.desc)}</p>`)
      .replace(`<small>${T('bk_unknown')}</small>`, `<small>${T('bk_unknown')} · ${T('bk_evoHint', esc(SKILL_BY_ID[k.a] ? SKILL_BY_ID[k.a].name : k.a))}</small>`)).join('');
    else if (tab === 'package') body = PACKAGE_IDS.map(id => card(has.has(id), `<span class="bk-ic">${icon('box')}</span>`, T('pkg_' + id), T('bk_delivered'), `<small>${fmtNum((s.tele && s.tele['del:pkg:' + id]) || 0)}×</small>`)).join('');
    else if (tab === 'skin') body = COSMETICS.map(c => card(has.has(c.id), `<img alt="" src="${Art.url(Art.courierPortrait(c.id))}">`, esc(c.name), T('bk_owned'))).join('');
    return `<div class="mh sub bkv">${this.head(T('courierBook'))}<div class="p-note">${T('bookTotal', b.have, b.total)}</div>${tabs}<div class="p-scroll bk">${body}</div></div>`;
  },
  trophies() {
    const s = Save.data, n = Meta.trophies(s).filter(t => t.ok).length;
    return `<div class="mh sub">${this.head(T('trophyRoom'))}<div class="p-note">${T('trophyN', n)} · ${T('trophyNote')}</div><div class="p-scroll tro-room">${trophyRoom(s)}</div></div>`;
  },
  onClick(e, ctx) {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    Audio.init(); const a = b.dataset.a, paid = ok => { if (ok) { Audio.play('coin'); ctx.keepScroll = true; this.render(ctx); App.refreshChrome(); } };
    if (a === 'view') { Audio.play('click'); ctx.view = b.dataset.v; this.render(ctx); }
    else if (a === 'close') { Audio.play('click'); ctx.view = 'main'; this.render(ctx); }
    else if (a === 'mscat') { Audio.play('click'); ctx.msCat = b.dataset.v; this.render(ctx); }
    else if (a === 'bktab') { Audio.play('click'); ctx.bkTab = b.dataset.v; this.render(ctx); }
    else if (a === 'collect') {
      let n = 0, coins = 0; MILESTONES.forEach(m => { if (msState(Save.data, m) === 'ready' && Progression.claimMilestone(m.id)) { n++; coins += m.reward; } });
      if (n) { Audio.play('coin'); App.toast(T('collected', n, fmtNum(coins))); this.render(ctx); App.refreshChrome(); }
    } else if (a === 'claimm') paid(Progression.claimMilestone(b.dataset.id));
    else if (a === 'claimq') paid(Progression.claimQuest(b.dataset.id));
    else if (a === 'claimt') paid(Meta.claimTask(b.dataset.k, b.dataset.id));
    else if (a === 'claimset') paid(Meta.claimSet(b.dataset.k));
    else if (a === 'claimp') paid(Meta.claimPending(b.dataset.id));
    else if (a === 'claimc') paid(Meta.claimContract(b.dataset.id));
    else if (a === 'claimev') paid(Meta.claimEvent());
    else if (a === 'refresh') { if (Meta.refreshTask(b.dataset.id)) { Audio.play('click'); ctx.keepScroll = true; this.render(ctx); App.refreshChrome(); } }
    else if (a === 'adgift') { b.disabled = true; Ads.dailyGift().then(r => { if (r.ok) { Audio.play('coin'); App.toast(T('ad_got', fmtNum(AD_PLACEMENTS.daily_gift.coins))); } else App.toast(T('ad_failed')); ctx.keepScroll = true; this.render(ctx); App.refreshChrome(); }); }
  },
  back(ctx) { if (ctx.view !== 'main') { ctx.view = 'main'; this.render(ctx); return true; } return false; },
  refresh(ctx) { Meta.tick(); ctx.keepScroll = true; this.render(ctx); },
  exit() {},
};
