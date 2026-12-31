// Shared building blocks for panels: stars, prices, unit and module cards, stat blocks.
import { h, icon, glyphI, uiPx } from './dom.js';
import { stageThumb } from '../render/scene.js';
import { boardThumb } from '../render/board.js';
import { ui, t, num, unitName, elName, roleName, skillName, skillText, modName, modText, modLimit, synText } from '../core/i18n.js';
import { EL, ROLE, EL_STEPS, ROLE_STEPS, ELEMENTS, ROLES } from '../data/elements.js';
import { statsFor, teamContext, computeSynergy } from '../sim/synergy.js';
import { MOD_BY_ID, FAMILY_C } from '../data/mods.js';
import { agg, field } from '../sim/run.js';
import { starColor } from '../render/battle.js';
export const stars = (n, size = 0.85) => h('span', { class: 'stars', role: 'img', 'aria-label': ui('starN', { n }) }, Array.from({ length: n }, () => glyphI('star', size, starColor(n))));
export const price = (g, a) => h('span', { class: 'price' }, g !== null && g !== undefined ? [icon('gold', 'g', 1.25), num(g)] : null, a !== null && a !== undefined ? [icon('arkana', 'a', 1.25), num(a)] : null);
export function btn(label, on, o = {}) { // o: cls, k, off (reason key), icon, price
  const b = h('button', { class: 'btn ' + (o.cls || ''), 'data-k': o.k, 'aria-disabled': o.off ? 'true' : undefined, 'aria-label': o.aria, 'aria-pressed': o.on === undefined ? undefined : String(!!o.on), title: o.tip, style: o.style, onclick: on, autofocus: o.auto }, o.icon ? (o.icon instanceof Node ? o.icon : glyphI(o.icon, o.is || 1.5, /go|gd/.test(o.cls || '') || o.on ? '#2A1712' : '#F5FBFA')) : null, label ? h('span', null, label) : null, o.price || null); return b;
}
export function unitCard(u, o = {}) {
  const [role, el] = u.key.split(':'); return h('button', { class: `unit tapc ${o.on ? 'on' : ''} ${o.tri ? 'tri' : ''} ${o.inb ? 'inb' : ''} ${o.fresh ? 'new' : ''}`, 'data-iid': u.iid, 'data-k': 'u' + u.iid, 'aria-label': `${unitName(u.key)}, ${ui('starN', { n: u.star })}, ${roleName(role)}, ${elName(el)}`, 'aria-pressed': String(!!o.on), title: `${unitName(u.key)} · ${roleName(role)} · ${elName(el)}`, onclick: o.click },
    icon('unit', u.key, o.size || 3.6, u.star), h('span', { class: 'el' }, icon('el', el, 1.35)), h('span', { class: 'rl' }, icon('role', role, 1.35)), stars(u.star, 0.8));
}
export function runTeam(run) { return teamContext(field(run), agg(run), 1); }
export function unitStatsBlock(run, u) {
  const s = statsFor(u, runTeam(run)), dps = s.atk / s.interval * (1 + s.dmg) * (1 + s.crit * 0.5), r = (k, v) => [h('span', { class: 'dim' }, ui(k)), h('b', null, v)];
  return h('div', { class: 'stat' }, r('hp', num(s.hp)), r('atk', num(s.atk)), r('rate', ui('perSec', { n: num(1 / s.interval, 1) })), r('dps', num(dps)), r('armor', num(s.armor)), r('range', num(s.range)));
}
export function unitInfo(run, u, wide, bare) { // bare: the card's title already says the name
  const [role, el] = u.key.split(':'), name = unitName(u.key);
  return h('div', { class: 'col', style: 'gap:.5rem' }, h('div', { class: 'row', style: 'gap:.75rem;align-items:flex-start' }, h('div', { class: 'well', style: 'line-height:0' }, icon('unit', u.key, wide ? 6.6 : bare ? 4.6 : 5.2, u.star)), h('div', { class: 'col grow', style: 'gap:.25rem' }, bare ? null : h('h3', null, name), stars(u.star, 1.15), h('div', { class: 'row wrap', style: 'gap:.375rem' }, h('span', { class: 'chip' }, icon('role', role, 1.3), roleName(role)), h('span', { class: 'chip', style: { '--bc': EL[el].c } }, icon('el', el, 1.3), elName(el))))),
    run ? unitStatsBlock(run, u) : null, h('div', { class: 'col', style: 'gap:.25rem' }, h('div', { class: 'row b gold' }, glyphI('star', 1, '#F2C96B'), skillName(u.key), h('span', { class: 'dim sm' }, ui('cooldown', { n: ROLE[role].cd }))), skillText(u.key, u.star).map(x => h('p', { class: 'sm' }, x))));
}
export function modHead(id, tier) { const m = MOD_BY_ID[id]; return h('div', { class: 'row', style: 'gap:.625rem;align-items:flex-start' }, h('div', { class: 'well', style: 'line-height:0' }, icon('mod', id, 3.2, tier)), h('div', { class: 'grow' }, h('div', { class: 'nm b' }, modName(id)), h('div', { class: 'sm', style: { color: FAMILY_C[m.fam] } }, t('fam.' + m.fam) + ' · ' + ui('modTier', { n: tier })))); }
export function modBody(id, tier) { const lim = modLimit(id, tier); return [h('p', { class: 'tx sm' }, modText(id, tier)), lim ? h('p', { class: 'sm dim' }, lim) : null]; }
export function bondRows(units) { // every element and role present, with progress to its next step
  const s = computeSynergy(units), out = [];
  for (const [ty, ids, steps, cnt] of [['el', ELEMENTS, EL_STEPS, s.el], ['role', ROLES, ROLE_STEPS, s.role]]) for (const id of ids) { const n = cnt[id] || 0; if (!n) continue; const act = s.active.filter(a => a.t === ty && a.id === id), next = steps.find(x => x > n); out.push({ t: ty, id, n, next, act, max: steps[steps.length - 1] }); }
  return out.sort((a, b) => b.act.length - a.act.length || b.n - a.n);
}
export const bondIcon = b => icon(b.t === 'el' ? 'el' : 'role', b.id, 1.6);
export const bondName = b => b.t === 'el' ? elName(b.id) : roleName(b.id);
export const biomePic = (b, w, hh) => h('div', { style: { height: uiPx(hh), background: `url(${stageThumb(b, w, hh).toDataURL()}) center/${uiPx(w)} ${uiPx(hh)}`, imageRendering: 'pixelated' } }); // a strip of the real stage
export const forgePic = (id, w) => { const s = boardThumb(id, Math.round(w * 8)), c = h('canvas', { width: s.width, height: s.height, style: { width: uiPx(s.width), height: uiPx(s.height), display: 'block', flex: 'none' } }); c.getContext('2d').drawImage(s, 0, 0); return c; };
export { synText };
