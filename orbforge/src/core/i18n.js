// Text: one compact template per language, expanded once. Numbers inside descriptions always come from the data tables.
import { ELEMENTS, ROLES, REACTIONS, ROLE_SYN, EL_STEPS, ROLE_STEPS } from '../data/elements.js';
import { DIFFICULTIES } from '../data/modes.js';
import { MODS, MOD_BY_ID, FAMILIES } from '../data/mods.js';
import { PASSIVE_BY_ID, PASSIVE_FAMILIES } from '../data/passives.js';
import { UNIT_BY_KEY } from '../data/units.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { TR } from '../data/locale/tr.js';
import { EN } from '../data/locale/en.js';
import { DE } from '../data/locale/de.js';
import { FR } from '../data/locale/fr.js';
import { ES } from '../data/locale/es.js';
import { PT } from '../data/locale/pt.js';
export const LANGS = [
  { id: 'tr', name: 'Türkçe', tag: 'tr-TR' }, { id: 'en', name: 'English', tag: 'en-US' }, { id: 'de', name: 'Deutsch', tag: 'de-DE' },
  { id: 'fr', name: 'Français', tag: 'fr-FR' }, { id: 'es', name: 'Español', tag: 'es-ES' }, { id: 'pt', name: 'Português (Brasil)', tag: 'pt-BR' }
];
const SRC = { tr: TR, en: EN, de: DE, fr: FR, es: ES, pt: PT };
export const STATUSES = ['burn', 'chill', 'shock', 'poison', 'fracture', 'wet', 'curse', 'lightmark', 'steam', 'decay', 'eclipse'];
const GRID = {
  el: ELEMENTS, elp: ELEMENTS, role: ROLES, skn: ROLES, diff: DIFFICULTIES, r: REACTIONS, st: STATUSES, title: ['1', '2', '3', '4', '5', '6', '7', '8'],
  arch: ['fodder', 'brute', 'ranged', 'runner', 'caster', 'support'], fam: FAMILIES, pfam: PASSIVE_FAMILIES, doc: ['balanced', 'tank', 'ranged'], wk: ['normal', 'elite', 'boss'], m: MODS.map(m => m.id)
};
for (const r of ROLES) GRID['u.' + r] = ELEMENTS;
export function expand(src) {
  const d = {}; let sec = '', pair = false;
  for (const raw of src.split('\n')) {
    const l = raw.trim(); if (!l) continue;
    if (l[0] === '@') { pair = l[1] === '@'; sec = l.slice(pair ? 2 : 1); continue; }
    const i = l.indexOf(' '), k = l.slice(0, i), v = l.slice(i + 1);
    if (k[0] === '#') { const key = k.slice(1), ids = GRID[key]; if (!ids) throw new Error('unknown grid ' + key); v.split(' / ').forEach((x, n) => { d[key + '.' + (ids[n] || '?' + n) + (key === 'm' ? '.n' : '')] = x.trim(); }); continue; }
    if (pair) { const c = v.indexOf(' | '); d[sec + '.' + k + '.n'] = v.slice(0, c); d[sec + '.' + k + '.d'] = v.slice(c + 3); } else d[sec + '.' + k] = v;
  }
  for (const r of ROLES) for (const e of ELEMENTS) d['sk.' + r + '.' + e] = d['skn.' + r].replace('{e}', d['elp.' + e]);
  for (const m of MODS) d['m.' + m.id + '.d'] = d['mt.' + m.fx];
  for (const k of Object.keys(d)) if (k.startsWith('b.') && k.endsWith('.d')) d[k.slice(0, -1) + 'i'] = d[k];
  return d;
}
const DICT = {}; const dict = id => DICT[id] || (DICT[id] = expand(SRC[id]));
let cur = 'tr', nfmt = null, nfmt1 = null;
export const allKeys = id => Object.keys(dict(id));
export const rawText = (id, k) => dict(id)[k];
export const lang = () => cur;
export function setLang(id) {
  cur = SRC[id] ? id : 'en'; const tag = LANGS.find(l => l.id === cur).tag;
  try { nfmt = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }); nfmt1 = new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }); } catch (e) { nfmt = nfmt1 = null; }
  return cur;
}
export function detectLang(list) { for (const l of list || []) { const k = String(l).slice(0, 2).toLowerCase(); if (SRC[k]) return k; } return 'en'; }
export function num(v, dec = 0) { const f = dec ? nfmt1 : nfmt; return f ? f.format(v) : String(dec ? Math.round(v * 10) / 10 : Math.round(v)); }
export function pct(v) { try { return new Intl.NumberFormat(LANGS.find(l => l.id === cur).tag, { style: 'percent', maximumFractionDigits: 0 }).format(v); } catch (e) { return Math.round(v * 100) + '%'; } }
export function minutes(v) { try { return new Intl.NumberFormat(LANGS.find(l => l.id === cur).tag, { style: 'unit', unit: 'minute', maximumFractionDigits: 0 }).format(v); } catch (e) { return Math.round(v) + ' min'; } }
export function seconds(v) { try { return new Intl.NumberFormat(LANGS.find(l => l.id === cur).tag, { style: 'unit', unit: 'second', maximumFractionDigits: 0 }).format(v); } catch (e) { return Math.round(v) + ' s'; } }
export const hasKey = (k, id = cur) => k in dict(id);
const fill = (s, p) => p ? s.replace(/\{(\w+)\}/g, (m, k) => p[k] === undefined ? m : typeof p[k] === 'number' ? num(p[k], p[k] % 1 ? 1 : 0) : p[k]) : s;
export function t(k, p) { const s = dict(cur)[k]; return fill(s === undefined ? (dict('en')[k] === undefined ? k : dict('en')[k]) : s, p); }
export const ui = (k, p) => t('ui.' + k, p);
// ---------- composed texts ----------
export const unitName = key => t('u.' + key.replace(':', '.'));
export const elName = e => t('el.' + e);
export const roleName = r => t('role.' + r);
export const skillName = key => t('sk.' + key.replace(':', '.'));
export function skillText(key, star = 1) { const u = UNIT_BY_KEY[key], out = [t('skd.' + u.role), t('tw.' + u.skillIds[1])]; if (star >= 3) out.push(t('sk3.' + u.role)); if (star >= 5) out.push(t('sk5.' + u.role)); return out; }
export const modName = id => t('m.' + id + '.n');
const NUMERIC = /\{v\}|\{share\}/;
export function modText(id, tier = 1) {
  const m = MOD_BY_ID[id], p = m.params, v = m.tiers[tier - 1], raw = t('m.' + id + '.d');
  let s = fill(raw, { v, el: p.el ? elName(p.el).toLocaleLowerCase(LANGS.find(l => l.id === cur).tag) : '', min: m.fx === 'overload' ? p.min - (tier - 1) * 2 : p.min, role: p.role ? roleName(p.role) : '', share: p.share ? Math.round((p.share + (m.fx === 'mirror' ? 0 : (tier - 1) * 0.05)) * 100) : 0 });
  if (cur === 'de' && p.el) s = s.split(elName(p.el).toLocaleLowerCase('de-DE')).join(elName(p.el));
  if (m.fx === 'mirror' && tier > 1) s += ' ' + ui('plusE', { n: tier - 1 }) + '.';
  return s;
}
export function modLimit(id, tier = 1) { // short line: how often it works, and its push strength when the text has no number
  const m = MOD_BY_ID[id], up = tier === 3 ? 1 : 0, L = [];
  if (!NUMERIC.test(rawText('en', 'm.' + id + '.d')) && m.v > 1) L.push(ui('power', { n: m.tiers[tier - 1] }));
  if (m.cap) L.push(ui('perOrb', { n: m.cap + up })); if (m.capCast) L.push(ui('perCast', { n: m.capCast + (m.cap ? 0 : up) })); if (m.capWave) L.push(ui('perWave', { n: m.capWave })); return L.join(' · ');
}
export const orbName = id => t('orb.' + id + '.n');
export const orbText = id => t('orb.' + id + '.d');
export const pasName = id => t('p.' + id + '.n');
export const pasText = id => t('p.' + id + '.d', { v: PASSIVE_BY_ID[id].v });
export const enemyName = id => t('e.' + id);
export function enemyText(id) {
  const d = ENEMY_BY_ID[id], tag = LANGS.find(l => l.id === cur).tag; if (d.tier === 'boss') return d.skills.map(s => t('sa.' + s.k));
  if (d.tier === 'elite') return [t('sa.' + d.ability.k)]; const m = d.mod, st = Array.isArray(m.st) ? m.st[0] : m.st;
  const e = m.el ? elName(m.el) : ''; return [t('ab.' + m.k, { st: st ? (cur === 'de' ? t('st.' + st) : t('st.' + st).toLocaleLowerCase(tag)) : '', el: cur === 'de' ? e + '' : e.toLocaleLowerCase(tag) })];
}
export const synText = a => a.t === 'el' ? t('esyn.' + a.id + '.' + EL_STEPS.indexOf(a.step)) : t('rsyn.' + a.id, { v: ROLE_SYN[a.id].v[ROLE_STEPS.indexOf(a.step)] });
export const achText = a => t('ach.' + a.stat, { n: a.n });
export const unlockText = k => t('unl.' + k);
