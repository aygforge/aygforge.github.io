// Everything around the game: title, save slots, opening, endings, credits, settings, help.
import { h, t, ic, n0, dur, btn, kv, tag, sect, setLang, lang, canvasOf } from './dom.js';
import { app, modal, confirm, toast, go, roman, refresh, hud, buildShell, log } from './shell.js';
import { STYLE_IDS, TPS, VERSION } from '../data/balance.js';
import { NODE, REGIONS } from '../data/world.js';
import { TUTORIALS } from '../data/meta.js';
import { bookCanvas } from './grim.js';
import { heroCrop } from './home.js';
import { drawEmblem } from '../render/book.js';
import { toCanvas, sceneOf } from '../render/cache.js';
import { SCENE_W, SCENE_H } from '../render/scenes.js';
import { canFullscreen, toggleFullscreen } from '../platform/bridge.js';
import { store, SLOT_COUNT } from '../platform/save.js';
import { unlockAudio, sfx, playMusic, setVolumes, playAmbience } from '../audio/audio.js';
let screen = null;
const mount = (e) => { if (screen) screen.remove(); screen = e; if (e) document.getElementById('root').append(e); };
export const frontOpen = () => !!screen;
export function closeFront() { mount(null); }
const langBtn = (after) => h('div.langs', { role: 'group', 'aria-label': t('set.lang') }, ['tr', 'en'].map(l => h('button.btn', { 'aria-pressed': String(lang() === l), cls: lang() === l ? 'gold' : '', lang: l, onclick: () => { setLang(l); app.set.lang = l; app.saveSet(); after(); }, 'data-k': 'l-' + l }, l === 'tr' ? 'Türkçe' : 'English')));
const fullBtn = () => btn(t('set.full'), async () => { if (!(await toggleFullscreen())) toast(t('set.nofull')); }, { 'data-k': 'full' });
function backdrop(id) { const s = sceneOf(id), c = document.createElement('canvas'); c.width = 400; c.height = SCENE_H; c.className = 'bg ic'; c.setAttribute('aria-hidden', 'true'); const x = c.getContext('2d'); x.fillStyle = '#120e20'; x.fillRect(0, 0, 400, SCENE_H); for (const l of s.layers) x.drawImage(l.im || l.c || l, 0, 0); return c; }

export function title() {
  playMusic('title'); playAmbience('hub'); const L = app.slotsInfo || [], last = L[app.set.last] && L[app.set.last].S ? app.set.last : L.findIndex(x => x.S);
  const slot = (i) => { const x = L[i] || {}, S = x.S; return h('div.slotc', { cls: S ? '' : 'free' }, h('button.slotm', { onclick: () => { unlockAudio(); S ? app.load(i) : x.broken ? toast(t('slot.broken'), 'bad') : opening(i); }, 'data-k': 'slot' + i, 'aria-label': t('slot.n', { n: i + 1 }) + ': ' + (S ? S.name : t('slot.empty')) }, h('em', i + 1), S ? h('div.grow', h('b', S.name), h('p.sm', t('u.lv') + ' ' + S.lv + ' · ' + t('u.edition') + ' ' + roman(S.ed) + ' · ' + t('style.' + S.path)), h('p.sm', t('region.r' + Math.max(1, ...Object.keys(S.nodes).map(k => NODE[k].r))) + ' · ' + dur(S.stat.ticks / TPS)), x.src === 'backup' ? h('p.sm.dn', t('slot.backup')) : null) : h('div.grow', h('b', t(x.broken ? 'slot.brokenT' : 'slot.empty')), h('p.sm', t(x.broken ? 'slot.broken' : x.old ? 'slot.old' : 'slot.new')))), S || x.broken ? h('button.btn.sq.del', { onclick: () => del(i, S), 'aria-label': t('slot.del') + ' ' + (i + 1), 'data-k': 'del' + i }, h('span.gl.trash')) : null); };
  mount(h('div.front.title', backdrop('hub'), h('div.veil'), h('div.ftc', h('div.tl', h('div.studio', 'AygForge Studios'), bookCanvas(1.75), h('h1', 'The Last Apprentice'), h('p.tag2', t('title.sub'))), h('div.tl', last >= 0 ? btn(t('title.go'), () => { unlockAudio(); app.load(last); }, { cls: 'gold huge', 'data-k': 'go' }, null) : btn(t('title.new'), () => { unlockAudio(); opening(0); }, { cls: 'gold huge', 'data-k': 'go' }), h('div.slotsf', Array.from({ length: SLOT_COUNT }, (_, i) => slot(i))), h('div.row.center', langBtn(() => { title(); }), btn(t('hub.b.settings'), settings, { 'data-k': 'set' }), btn(t('hub.b.help'), help, { 'data-k': 'help' }), canFullscreen() && matchMedia('(pointer:coarse)').matches ? fullBtn() : null), h('p.ver', 'v' + VERSION + ' · ' + t('title.offline'))))));
}
function del(i, S) { confirm(t('slot.del'), t('slot.del1', { x: S ? S.name : String(i + 1) }), t('slot.delGo'), () => confirm(t('slot.del2T'), t('slot.del2'), t('slot.delYes'), async () => { await app.erase(i); title(); toast(t('slot.gone')); }, 'red'), 'red'); }

// ---------- opening
function opening(i) {
  let style = 'blade', name = '', step = 0; const go2 = () => {
    if (step < 3) { mount(h('div.front.cine', backdrop('hub'), h('div.veil.deep'), h('div.ftc', bookCanvas(1.5), h('p.cinetext', { key: step }, t('intro.' + (step + 1))), h('div.row.center', step ? null : btn(t('u.back'), title), btn(t('u.skip'), () => { step = 3; go2(); }, { 'data-k': 'skip' }), btn(t('u.continue'), () => { sfx('page'); step++; go2(); }, { cls: 'gold', 'data-k': 'next' }))))); focusGold(); return; }
    const inp = h('input', { type: 'text', maxlength: '16', value: name, placeholder: t('intro.nameph'), 'aria-label': t('intro.name'), autocomplete: 'off', spellcheck: 'false', oninput: (e) => { name = e.target.value; } });
    const lk = (s) => ({ style: s, main: 1, off: null, head: 0, body: 1, legs: 1, boots: 1, charm: 0, ring: 0 });
    mount(h('div.front.pick', backdrop('hub'), h('div.veil.deep'), h('div.ftc', h('h2', t('intro.pick')), h('div.styles', STYLE_IDS.map(s => h('button.stylec', { 'aria-pressed': String(s === style), onclick: () => { style = s; name = inp.value; sfx('equip'); go2(); }, 'data-k': 'st-' + s }, heroCrop(lk(s), 84, 76, -4, 1.5), h('b', t('style.' + s)), h('span.sm', t('style.' + s + '.d')), h('span.row.center', ic('s:' + { blade: 'W01', bow: 'S01', staff: 'A01' }[s], 1), h('small', t('skill.' + { blade: 'W01', bow: 'S01', staff: 'A01' }[s])))))), h('p.sm', t('intro.pick2')), h('label.fld.namef', h('span', t('intro.name')), inp), h('div.row.center', btn(t('u.back'), title), btn(t('intro.start'), () => { const nm = inp.value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16) || t('intro.defname'); app.create(i, nm, style); }, { cls: 'gold huge', 'data-k': 'begin' })))));
    const f = screen.querySelector('[data-k="st-' + style + '"]'); if (f) f.focus();
  }; go2();
}
const focusGold = () => { const g = screen && screen.querySelector('.btn.gold'); if (g) g.focus({ preventScroll: true }); };
// ---------- endings
export function cine(lines, scene, done) { let i = 0; const go2 = () => { if (i >= lines.length) { mount(null); done(); return; } mount(h('div.front.cine', backdrop(scene), h('div.veil.deep'), h('div.ftc', bookCanvas(1.5), h('p.cinetext', lines[i]), h('div.row.center', btn(t('u.continue'), () => { sfx('page'); i++; go2(); }, { cls: 'gold', 'data-k': 'next' }))))); focusGold(); }; go2(); }
export function ending(S) { const real = S.ed >= 4; playMusic('end'); const back = () => { app.memo.finSeen = 0; app.syncScene(); refresh(true); hud(true); }; if (real) cine([1, 2, 3, 4, 5].map(k => t('end.' + k)), 'hub', () => { S.story.end = 1; app.commit(); credits(() => { go('jour', 'edition'); back(); }); }); else cine([1, 2, 3].map(k => t('close.' + k)), 'r08_f', () => { go('jour', 'edition'); back(); }); }
export function credits(done) { const S = app.S; mount(h('div.front.cine.credits', backdrop('hub'), h('div.veil.deep'), h('div.ftc', canvasOf(toCanvas(drawEmblem()), 2), h('h1', 'The Last Apprentice'), h('h2', 'AygForge Studios'), [1, 2, 3].map(k => h('p', t('credits.' + k))), S && S.fin ? h('div.grid2', kv(t('u.edition'), roman(S.ed)), kv(t('u.level'), S.lv), kv(t('stats.time'), dur(S.stat.ticks / TPS)), kv(t('best.kills'), n0(S.stat.kills)), kv(t('sub.ach'), Object.keys(S.ach).length + '/40'), kv(t('sub.coll'), Object.keys(S.coll.gear).length + '/88')) : null, h('p.tag2', t('credits.end')), btn(t('u.continue'), () => { mount(null); done(); }, { cls: 'gold', 'data-k': 'next' })))); focusGold(); }

// ---------- settings
export function settings() {
  const O = app.set, m = modal({ title: t('hub.b.settings'), titleOf: () => t('hub.b.settings'), build: () => {
    const rng = (k) => h('label.fld', h('span', t('set.' + k)), h('input', { type: 'range', min: '0', max: '100', step: '5', value: O[k], oninput: (e) => { O[k] = +e.target.value; e.target.nextSibling.textContent = O[k]; unlockAudio(); setVolumes(O); app.saveSet(); }, onchange: () => sfx('coin'), 'data-k': 'v-' + k }), h('b', O[k])), chk = (k, fn) => h('label.chk', h('input', { type: 'checkbox', checked: O[k], onchange: (e) => { O[k] = e.target.checked; app.saveSet(); app.applySet(); if (fn) fn(); }, 'data-k': 'o-' + k }), h('span', t('set.' + k)));
    return [sect(t('set.lang'), langBtn(() => { app.relang(); m.rebuild(); })), sect(t('set.audio'), rng('sfx'), rng('music'), rng('amb')), sect(t('set.video'), h('div.row.wrap', ['low', 'medium', 'high'].map(q => btn(t('set.q.' + q), () => { O.quality = q; app.saveSet(); app.applySet(); m.rebuild(); }, { cls: O.quality === q ? 'gold' : '', 'aria-pressed': String(O.quality === q), 'data-k': 'q-' + q }))), chk('reduce'), chk('numbers'), canFullscreen() ? fullBtn() : null),
      sect(t('set.save'), h('p.sm', t('set.saveD')), kv(t('set.store'), t('store.' + store.mode)), app.S ? h('p.sm', t('set.saved', { x: new Date(app.S.updated).toLocaleTimeString(lang() === 'tr' ? 'tr-TR' : 'en-GB') })) : null, app.S ? h('div.row.wrap', btn(t('set.now'), async () => { app.commit(); toast(t(await app.flush() ? 'set.ok' : 'set.fail')); m.rebuild(); }, { 'data-k': 'save' }), btn(t('set.title'), () => { m.close(true); app.toTitle(); }, { 'data-k': 'totitle' })) : null),
      app.S ? sect(t('set.danger'), btn(t('slot.del'), () => { const i = app.slot, S = app.S; confirm(t('slot.del'), t('slot.del1', { x: S.name }), t('slot.delGo'), () => confirm(t('slot.del2T'), t('slot.del2'), t('slot.delYes'), async () => { m.close(true); await app.erase(i); app.toTitle(true); toast(t('slot.gone')); }, 'red'), 'red'); }, { cls: 'red', 'data-k': 'delsave' })) : null, h('div.row.center', btn(t('credits.t'), () => { m.close(true); const back = !app.S; credits(() => (back ? title() : refresh(true))); }, { 'data-k': 'cred' })), h('p.ver', 'The Last Apprentice v1.0 · AygForge Studios')];
  }, foot: () => [btn(t('u.close'), () => m.close(), { cls: 'gold' })] });
}
// ---------- help
const TOP = ['loop', 'weapon', 'dmg', 'res', 'pages', 'tree', 'gear', 'study', 'rev'];
export function help() {
  let open = null; const m = modal({ title: t('hub.b.help'), build: () => [TOP.map(k => h('details.sect', { open: open === k }, h('summary', t('help.' + k)), t('help.' + k + '.d').split('|').map(x => h('p', x)))), h('details.sect', h('summary', t('help.icons')), h('div.list', ['bleed', 'burn', 'poison', 'slow', 'shock', 'curse', 'ward', 'evade', 'haste', 'guard', 'reflect'].map(s => h('div.li', ic('st:' + s, 1), h('div.grow', h('b', t('st.' + s)), h('p.sm', t('st.' + s + '.d'))))))), h('details.sect', h('summary', t('help.terms')), h('div.list', ['pow', 'aim', 'arc', 'def', 'res', 'ward', 'edition', 'dust'].map(s => h('p', h('b', t('term.' + s)), ' ', t('term.' + s + '.d'))))), h('details.sect', h('summary', t('help.keys')), h('p', t('help.keysD'))),
    app.S ? sect(t('tut.all'), h('div.list', TUTORIALS.map((k, i) => h('div.li', h('span.nlv', i + 1), h('div.grow', h('b', t('tut.' + k)), h('p.sm', t('tut.' + k + '.d'))), app.S.tut['_' + k] ? tag('✓', 'ok') : null))), btn(t('tut.replay'), () => { app.S.tut = { replay: 1 }; app.memo.tutAsk = 0; app.commit(); m.close(); go('hub'); toast(t('tut.replayed')); }, { 'data-k': 'replay' })) : null], foot: () => [btn(t('u.close'), () => m.close(), { cls: 'gold' })] });
}
// ---------- blocking notices
export function takeover(retake, leave) { return modal({ title: t('lock.t'), sticky: true, cls: 'small', build: () => [h('p', t('lock.d'))], foot: (m) => [btn(t('lock.leave'), () => { m.close(true); leave(); }), btn(t('lock.take'), () => { m.close(true); retake(); }, { cls: 'gold', 'data-k': 'take' })] }); }
export function working(cancel) { const f = h('i'), x = h('b'), m = modal({ title: t('off.t'), sticky: true, cls: 'small', build: () => [h('p', t('off.d')), h('div.bar.gold.big', f, x)], foot: () => [btn(t('off.cancel'), cancel, { 'data-k': 'offc' })] }); m.set = (v) => { f.style.setProperty('--v', v); x.textContent = Math.floor(v * 100) + '%'; }; m.set(0); return m; }
