// Hikâye diyaloğu, yatış, gün özeti, itibar kutlaması, bölüm ve final ekranları.
import { h, pic, btn, tag, note, t } from '../dom.js';
import { pct } from '../../i18n/index.js';
import { REGULARS, STORY_REWARD, RECIPES, FURNITURE, UPGRADES, CHAPTERS, STAFF, MAP_RANK, ITEMS } from '../../content/data.js';
import { pendingStory, chapterReady, chainsDone } from '../../domain/progress.js';
import { sleepCheck } from '../../domain/day.js';
import { reliefAvailable } from '../../domain/economy.js';
import { cropReady } from '../../domain/state.js';
import { ledger, weekChart } from './book.js';
import { fmtClock, seasonOf } from '../../core/util.js';

export const story = (app, id) => ({
  id: 'story', cls: 'story', wide: true, icon: 'ui:talk', title: () => t('regular.' + id), state: { ch: pendingStory(app.game.S, id), pick: null },
  body(m) {
    const k = `story.${id}.${m.state.ch}`, p = m.state.pick; if (!m.state.ch) return note(t('story.none'));
    return h('div', { class: 'talk' }, pic(`portrait:${id}:${p === null ? 0 : 1}`, 192, 'face'), h('div', { class: 'grow' }, h('span', { class: 'muted' }, t('story.part', m.state.ch)), h('p', { class: 'say' }, p === null ? t(k + '.t') : t(k + (p ? '.rb' : '.ra'))), p !== null ? h('p', { class: 'me' }, '— ' + t(k + (p ? '.b' : '.a'))) : null, p !== null && m.state.gold ? tag(t('story.gift', STORY_REWARD), 'gold', 'ui:gold') : null));
  },
  foot(m) {
    const k = `story.${id}.${m.state.ch}`; if (!m.state.ch) return [];
    if (m.state.pick !== null) return [btn(t('story.end'), { icon: 'ui:hearts', tone: 'green', key: 'end', on: () => m.close() })];
    const go = (n) => { const r = app.cmd('readStory', { id, choice: n }); if (r.ok) { m.state.pick = n; m.state.gold = r.gold; m.refresh(); } };
    return [btn(t(k + '.a'), { key: 'a', cls: 'choice', on: () => go(0) }), btn(t(k + '.b'), { key: 'b', cls: 'choice', on: () => go(1) })];
  },
});

export const sleep = (app) => ({
  id: 'sleep', icon: 'ui:sleep', title: () => t('sleep.title'),
  body() {
    const S = app.game.S, e = sleepCheck(S), tips = [];
    if (!S.orders.some((o) => o.status === 'pending')) tips.push(['ui:mail', t('sleep.noOrder')]);
    const dry = S.garden.cells.filter((c) => c.c && !c.w && !cropReady(c)).length; if (dry && S.weather !== 'rain') tips.push(['ui:water', t('sleep.dry', dry)]);
    if (S.quests.some((q) => q.done)) tips.push(['ui:quests', t('sleep.quest')]); if (chapterReady(S)) tips.push(['ui:chapter', t('sleep.chapter')]);
    if (S.paid === 0 || S.today.customers === 0) tips.push(['ui:customers', t('sleep.noGuests')]);
    return [h('p', { class: 'lead' }, e ? t(e) : t('sleep.ask', S.day, fmtClock(S.clock))), tips.length ? h('ul', { class: 'list' }, tips.map(([i, x]) => h('li', {}, pic(i, 28), h('span', { class: 'grow' }, x)))) : note(t('sleep.allGood'), 'good', 'ui:check')];
  },
  foot: (m) => [btn(t('ui.cancel'), { key: 'no', on: () => m.close() }), btn(t('sleep.go'), { icon: 'ui:sleep', tone: 'green', disabled: !!sleepCheck(app.game.S), key: 'yes', on: () => app.goSleep() })],
});

export const report = (app, r) => ({
  id: 'report', icon: 'ui:s_' + seasonOf(r.day), wide: true, title: () => t('rep.title', r.day), 
  body() {
    const S = app.game.S, f = S.festival, e = S.event, crate = Object.keys(S.crate).length + Object.keys(S.crateFurn).length;
    return h('div', { class: 'two' }, h('div', {}, ledger(r), h('div', { class: 'stats' }, h('div', { class: 'stat' }, pic('ui:customers', 28), h('div', {}, h('b', {}, String(r.customers)), h('span', { class: 'muted' }, t('rep.guests')))), h('div', { class: 'stat' }, pic('ui:menu', 28), h('div', {}, h('b', {}, String(r.portions)), h('span', { class: 'muted' }, t('rep.portions')))), h('div', { class: 'stat' }, pic('ui:tip', 28), h('div', {}, h('b', {}, r.tips + ' G'), h('span', { class: 'muted' }, t('led.tips')))), h('div', { class: 'stat' }, pic('ui:hearts', 28), h('div', {}, h('b', {}, r.sat ? pct(r.sat) : '—'), h('span', { class: 'muted' }, t('rep.sat'))))), r.top.length ? h('div', { class: 'row wrap' }, h('span', { class: 'muted' }, t('rep.top')), r.top.map(([id, n]) => tag(`${t('recipe.' + id)} ×${n}`, '', 'dish:' + id))) : null, weekChart(S.reports)),
      h('div', { class: 'side' }, h('h3', {}, t('rep.newDay', S.day)), h('ul', { class: 'list' }, h('li', {}, pic('ui:w_' + S.weather, 32), h('div', { class: 'grow' }, h('b', {}, t('weather.' + S.weather)), h('span', { class: 'muted' }, t('weather.' + S.weather + '.d')))), crate ? h('li', {}, pic('ui:crate', 32), h('span', { class: 'grow' }, t('rep.crate'))) : null, f ? h('li', { class: 'gold' }, pic('ui:cup_' + f.id, 36), h('div', { class: 'grow' }, h('b', {}, t('fest.' + f.id)), h('span', { class: 'muted' }, t('fest.' + f.id + '.d')))) : null, e ? h('li', {}, pic('ui:event_' + e.id, 32), h('div', { class: 'grow' }, h('b', {}, t('event.' + e.id)), h('span', { class: 'muted' }, t('event.' + e.id + '.d')))) : null, S.today.unlocked.map((u) => h('li', { class: 'gold' }, pic('ui:hammer', 32), h('b', { class: 'grow' }, t('rep.built', t('upg.' + u))))), S.offers.length ? h('li', {}, pic('ui:quests', 32), h('span', { class: 'grow' }, t('rep.offers', S.offers.length))) : null, reliefAvailable(S) ? h('li', {}, pic('ui:basket', 32), h('span', { class: 'grow' }, t('relief.text')), btn(t('relief.take'), { tone: 'green', key: 'rel', on: () => app.cmd('relief', {}, () => app.modals.top.refresh()) })) : null)));
  },
  foot: (m) => [btn(t('rep.start'), { icon: 'ui:w_sunny', tone: 'green', key: 'go', on: () => m.close() })],
});

export const rankup = (app, rank) => ({
  id: 'rankup', icon: 'ui:rep', title: () => t('rank.title', rank), cls: 'cele',
  body() {
    const rec = Object.values(RECIPES).filter((r) => r.unlock.rank === rank && !r.unlock.minPaid), it = Object.values(ITEMS).filter((i) => i.unlockRank === rank && i.category !== 'seed'), fu = Object.values(FURNITURE).filter((f) => f.unlockRank === rank && !f.rewardOnly), up = Object.values(UPGRADES).filter((u) => u.unlockRank === rank), st = Object.values(STAFF).filter((s) => s.rank === rank), mp = Object.keys(MAP_RANK).filter((k) => MAP_RANK[k] === rank), sec = (k, l) => (l.length ? h('div', { class: 'unl' }, h('b', {}, t(k)), h('div', { class: 'mini' }, l)) : null);
    return [h('p', { class: 'lead' }, t(`rank.${rank}`)), sec('rank.maps', mp.map((x) => tag(t('map.' + x), 'gold', 'ui:map'))), sec('rank.recipes', rec.map((r) => pic('dish:' + r.id, 36, '', t('recipe.' + r.id)))), sec('rank.items', it.map((i) => pic('item:' + i.id, 30, '', t('item.' + i.id)))), sec('rank.furn', fu.map((f) => pic('furn:' + f.id, 36, '', t('furn.' + f.id)))), sec('rank.up', up.map((u) => tag(t('upg.' + u.id), '', 'ui:upg_' + u.kind))), sec('rank.staff', st.map((s) => tag(t('staff.' + s.id), '', 'ui:staff')))];
  },
  foot: (m) => [btn(t('rank.ok'), { icon: 'ui:sparkle', tone: 'gold', key: 'ok', on: () => m.close() })],
});
export const chapter = (app, d) => ({
  id: 'chapter', icon: 'ui:chapter', cls: 'cele small', title: () => t('chap.done'),
  body: () => h('div', { class: 'big' }, pic('ui:badge_' + d.id, 96), h('h3', {}, t(d.id + '.n')), h('p', { class: 'lead' }, t(d.id + '.end')), tag(t('goal.prize', d.gold), 'gold', 'ui:gold')),
  foot: (m) => [btn(t('chap.next'), { icon: 'ui:check', tone: 'gold', key: 'ok', on: () => m.close() })],
});
export const finale = (app) => ({
  id: 'finale', wide: true, cls: 'tall finale', icon: 'furn:golden_lantern', title: () => t('fin.title'),
  body() {
    const S = app.game.S, st = (i, v, k) => h('div', { class: 'stat' }, pic(i, 28), h('div', {}, h('b', {}, String(v)), h('span', { class: 'muted' }, t(k))));
    return [h('div', { class: 'finview' }, app.snapshot()), h('p', { class: 'lead' }, t('fin.text')), h('div', { class: 'stats' }, st('ui:clock', S.flags.final || S.day, 'fin.days'), st('ui:customers', S.paid, 'fin.guests'), st('ui:menu', S.stats.portions, 'fin.portions'), st('ui:gold', S.revenue, 'fin.revenue'), st('ui:recipes', Object.keys(S.stats.cooked).length + '/48', 'fin.recipes'), st('ui:hearts', chainsDone(S) + '/10', 'fin.chains'), st('ui:chapter', Object.keys(S.badges).length + '/36', 'fin.badges')), h('div', { class: 'row wrap thanks' }, Object.keys(REGULARS).map((r) => pic('portrait:' + r + ':1', 64, S.regulars[r].last ? '' : 'sil', t('regular.' + r)))), h('p', {}, t('fin.lantern')), h('p', { class: 'muted' }, t('fin.credits'))];
  },
  foot: (m) => [btn(t('fin.sandbox'), { icon: 'ui:play', tone: 'gold', key: 'ok', on: () => m.close() })],
});
export { CHAPTERS };
