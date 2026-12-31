// Ayarlar, duraklatma, kayıt yuvaları, içe/dışa aktarma, emeği geçenler.
import { h, pic, btn, tag, note, t } from '../dom.js';
import { confirmBox } from '../modal.js';
import { SLOTS, BUILD, IMPORT_LIMIT, decode } from '../../platform/store.js';
import { toggle } from './build.js';
import { chips } from './stock.js';
import { seasonOf, dayOfSeason } from '../../core/util.js';
import { getLang, pct } from '../../i18n/index.js';

const when = (ms) => { try { return new Date(ms).toLocaleString(getLang() === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };
export const settings = (app, from) => ({
  id: 'settings', icon: 'ui:settings', title: () => t('set.title'), wide: true, after: from ? () => app.open(from) : null,
  body(m) {
    const s = app.settings, S = app.game && app.game.S, set = (k, v) => { app.setSetting(k, v); m.refresh(); };
    const opt = (label, list, k) => h('div', { class: 'opt' }, h('span', {}, label), chips(list, s[k], (v) => set(k, v)));
    const vol = (k) => h('label', { class: 'opt' }, h('span', {}, t('set.' + k)), h('input', { type: 'range', min: 0, max: 100, step: 5, value: s[k], data: { key: 'v' + k }, 'aria-label': t('set.' + k), oninput: (e) => { app.setSetting(k, +e.target.value); e.target.nextSibling.textContent = e.target.value; } }), h('b', { class: 'vol' }, String(s[k])));
    return h('div', { class: 'two even' }, h('div', {}, opt(t('set.lang'), [['tr', 'Türkçe'], ['en', 'English']], 'lang'), h('h3', {}, t('set.sound')), vol('master'), vol('fx'), vol('amb'), vol('music'), toggle(t('set.mute'), s.mute, (v) => set('mute', v), 'mute')),
      h('div', {}, S ? h('div', { class: 'opt' }, h('span', {}, t('set.pace')), chips([['calm', t('set.calm')], ['normal', t('set.normal')]], S.pace, (v) => app.cmd('setOption', { pace: v }, () => m.refresh()))) : null, S ? toggle(t('set.autoCatch'), S.autoCatch, (v) => app.cmd('setOption', { autoCatch: v }, () => m.refresh()), 'ac') : null, S && S.rank >= 4 ? h('div', { class: 'opt' }, h('span', {}, t('set.price')), chips([-10, -5, 0, 5, 10].map((v) => [v, v ? pct(v, true) : '0']), S.priceAdj, (v) => app.cmd('setOption', { priceAdj: v }, () => m.refresh()))) : null,
        opt(t('set.joystick'), [['float', t('set.jFloat')], ['fixed', t('set.jFixed')], ['off', t('set.jOff')]], 'joystick'), toggle(t('set.clickMove'), s.clickMove, (v) => set('clickMove', v), 'cm'), opt(t('set.scale'), [0.9, 1, 1.15, 1.3].map((v) => [v, pct(Math.round(v * 100))]), 'uiScale'), opt(t('set.quality'), [['high', t('set.high')], ['low', t('set.low')]], 'quality'), toggle(t('set.reduced'), s.reduced, (v) => set('reduced', v), 'rm')));
  },
});
export const pause = (app) => ({
  id: 'pause', icon: 'ui:pause', cls: 'small', title: () => t('pause.title'),
  body(m) {
    const B = (k, ic, on, tone) => btn(t(k), { icon: ic, tone, cls: 'wide', key: k, on });
    return h('div', { class: 'col' }, B('pause.resume', 'ui:play', () => m.close(), 'green'), B('pause.save', 'ui:save', () => { const r = app.saveNow(true); m.close(); if (r && app.store.persistent) app.toast(t('save.done'), 'ui:check', 'good'); }), B('pause.settings', 'ui:settings', () => app.open('settings', 'pause')), B('pause.help', 'ui:info', () => app.open('help', 'pause')), app.game.S.tut.done ? null : B('pause.skipTut', 'ui:right', () => app.cmd('skipTutorial', {}, () => m.close())), app.game.S.flags.final ? B('pause.finale', 'ui:chapter', () => app.open('finale')) : null, B('pause.quit', 'ui:exit', () => confirmBox(app, { title: t('pause.quit'), text: t('pause.quitText'), yes: t('pause.quit'), back: () => app.open('pause'), on: () => app.toTitle() })));
  },
});
export const help = (app, from) => ({
  id: 'help', icon: 'ui:info', title: () => t('help.title'), wide: true, after: from ? () => app.open(from) : null,
  body: () => h('div', { class: 'two even' }, h('div', {}, h('h3', {}, t('help.controls')), h('dl', { class: 'facts keys' }, ['move', 'act', 'second', 'tray', 'bag', 'map', 'book', 'rotate', 'back', 'touch'].flatMap((k) => [h('dt', {}, t('help.k.' + k)), h('dd', {}, t('help.' + k))]))), h('div', {}, h('h3', {}, t('help.loop')), h('ol', { class: 'steps' }, [1, 2, 3, 4, 5, 6, 7].map((n) => h('li', {}, t('help.s' + n)))))),
});
export const credits = (app) => ({ id: 'credits', icon: 'ui:info', title: () => t('cred.title'), body: () => [h('p', { class: 'lead' }, t('cred.by')), h('p', {}, t('cred.art')), h('p', {}, t('cred.tech')), h('p', { class: 'muted' }, t('cred.build', BUILD))] });

export const slots = (app, mode) => ({
  id: 'slots', icon: 'ui:save', wide: true, title: () => t(mode === 'new' ? 'slots.new' : 'slots.title'),
  body(m) {
    const msg = m.state.msg;
    return [app.store.persistent ? null : note(t('save.memory'), 'bad', 'ui:warn'), msg ? note(msg[0], msg[1], msg[1] === 'bad' ? 'ui:warn' : 'ui:check') : null, m.state.import ? importBox(app, m) : null, h('div', { class: 'cards slots' }, SLOTS.map((n) => card(app, m, n, mode)))];
  },
});
function card(app, m, n, mode) {
  const l = app.store.load(n), head = (x) => h('div', { class: 'row' }, h('b', { class: 'grow' }, t('slots.n', n)), x), imp = btn(t('slots.import'), { icon: 'ui:importf', key: 'i' + n, on: () => { m.state.import = n; m.state.msg = null; m.refresh(); } });
  const ask = (o) => confirmBox(app, { ...o, back: () => app.open('slots', mode) }), say = (txt, tone) => { m.state.msg = [txt, tone]; m.refresh(); };
  if (l.status === 'empty') return h('div', { class: 'card slotc empty' }, head(tag(t('slots.empty'))), h('div', { class: 'thumb' }, pic('rest:0', [180, 92], 'sil')), h('div', { class: 'row wrap' }, btn(t('slots.start'), { icon: 'ui:play', tone: 'green', key: 'n' + n, on: () => app.open('newgame', n) }), imp));
  const del = btn(t('slots.delete'), { icon: 'ui:trash', key: 'd' + n, on: () => ask({ title: t('slots.delete'), text: t('slots.deleteText', n), yes: t('slots.delete'), tone: 'red', on: () => { app.store.erase(n); app.open('slots', mode); } }) });
  if (l.status === 'broken') return h('div', { class: 'card slotc' }, head(tag(t('slots.broken'), 'bad', 'ui:warn')), h('p', { class: 'small' }, t(l.err || 'save.corrupt')), h('p', { class: 'small' }, t('slots.brokenHint')), h('div', { class: 'row wrap' }, btn(t('slots.export'), { icon: 'ui:exportf', key: 'e' + n, on: () => app.exportSlot(n) }), imp, del));
  const S = l.state, r = l.rec;
  return h('div', { class: 'card slotc' }, head(l.recovered ? tag(t('slots.recovered'), 'gold', 'ui:restore') : null), h('div', { class: 'thumb' }, pic('rest:' + S.exp, [180, 92])), h('b', {}, r.name || t('slots.default')), h('div', { class: 'row wrap' }, tag(t('hud.day', S.day)), tag(t('season.' + seasonOf(S.day)) + ' ' + dayOfSeason(S.day), '', 'ui:s_' + seasonOf(S.day)), tag(S.gold + ' G', '', 'ui:gold'), tag('R' + S.rank, '', 'ui:rep')), h('span', { class: 'muted' }, t('slots.saved', when(r.savedAt))),
    h('div', { class: 'row wrap' }, mode === 'new' ? btn(t('slots.overwrite'), { icon: 'ui:plus', key: 'o' + n, on: () => ask({ title: t('slots.overwrite'), text: t('slots.overwriteText', n), yes: t('slots.overwrite'), tone: 'red', on: () => app.open('newgame', n) }) }) : btn(t('slots.load'), { icon: 'ui:play', tone: 'green', key: 'l' + n, on: () => app.loadSlot(n) }), btn(t('slots.rename'), { icon: 'ui:edit', key: 'r' + n, on: () => app.open('rename', n) }), btn(t('slots.export'), { icon: 'ui:exportf', key: 'e' + n, on: () => { app.exportSlot(n); say(t('slots.exported', n), 'good'); } }), imp, l.backup ? btn(t('slots.restore'), { icon: 'ui:restore', key: 'b' + n, on: () => ask({ title: t('slots.restore'), text: t('slots.restoreText', when(l.backup.savedAt)), yes: t('slots.restore'), on: () => { const b = app.store.loadBackup(n); if (b) app.store.save(n, b.state, b.rec.name, { force: true }); app.open('slots', mode); } }) }) : null, del));
}
function importBox(app, m) {
  const n = m.state.import, done = (txt) => { const d = decode(txt); if (!d.ok) { m.state.msg = [t(d.err), 'bad']; m.refresh(); return; } const put = () => { const r = app.store.save(n, d.state, d.rec.name, { force: true }); app.open('slots'); app.modals.top.state.msg = r.ok ? [t('slots.imported', n), 'good'] : [t(r.err), 'bad']; app.modals.top.refresh(); }; if (app.store.load(n).status === 'empty') put(); else confirmBox(app, { title: t('slots.import'), text: t('slots.overwriteText', n), yes: t('slots.import'), tone: 'red', back: () => app.open('slots'), on: put }); };
  const ta = h('textarea', { rows: 3, placeholder: t('slots.paste'), 'aria-label': t('slots.paste'), data: { key: 'ta' } });
  return h('div', { class: 'card importbox' }, h('b', {}, t('slots.importTo', n)), h('div', { class: 'row wrap' }, h('label', { class: 'btn filebtn' }, pic('ui:importf', 22), h('span', {}, t('slots.file')), h('input', { type: 'file', accept: '.json,.txt,application/json', data: { key: 'file' }, onchange: (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > IMPORT_LIMIT) { m.state.msg = [t('save.tooBig'), 'bad']; m.refresh(); return; } f.text().then(done, () => { m.state.msg = [t('save.corrupt'), 'bad']; m.refresh(); }); } })), btn(t('ui.cancel'), { key: 'ic', on: () => { m.state.import = null; m.refresh(); } })), ta, btn(t('slots.pasteGo'), { icon: 'ui:check', tone: 'green', key: 'pg', on: () => done(ta.value.trim()) }));
}
export const rename = (app, n) => ({ id: 'rename', icon: 'ui:edit', cls: 'small', title: () => t('slots.rename'), after: () => app.open('slots'), state: { v: (app.store.load(n).rec || {}).name || '' }, body: (m) => nameField(m), foot: (m) => [btn(t('ui.ok'), { tone: 'green', icon: 'ui:check', key: 'ok', on: () => { const l = app.store.load(n); if (l.status === 'ok') app.store.save(n, l.state, m.state.v.trim(), { force: true }); m.close(); } })] });
const nameField = (m) => h('label', { class: 'opt' }, h('span', {}, t('slots.name')), h('input', { type: 'text', maxlength: 24, value: m.state.v, 'data-focus': '', placeholder: t('slots.default'), data: { key: 'nm' }, oninput: (e) => { m.state.v = e.target.value; } }));
export const newgame = (app, n) => ({
  id: 'newgame', icon: 'ui:play', title: () => t('new.title', n), cls: 'small', state: { v: '', pace: 'normal' },
  body: (m) => [h('p', { class: 'lead' }, t('new.text')), nameField(m), h('div', { class: 'opt' }, h('span', {}, t('set.pace')), chips([['calm', t('set.calm')], ['normal', t('set.normal')]], m.state.pace, (v) => { m.state.pace = v; m.refresh(); })), h('p', { class: 'muted' }, t('set.paceHint'))],
  foot: (m) => [btn(t('ui.back'), { key: 'bk', on: () => app.open('slots', 'new') }), btn(t('new.go'), { icon: 'ui:play', tone: 'green', key: 'go', on: () => app.newGame(n, m.state.v.trim(), m.state.pace) })],
});
