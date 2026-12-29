// Seven complete catalogues compiled from one compact table: key|tr|en|de|fr|es|pt-BR|it
import { UI_ROWS } from './table_ui.js';
import { CONTENT_ROWS } from './table_content.js';
import { SKILL_ROWS } from './table_skills.js';
export const LOCALES = [['tr', 'Türkçe'], ['en', 'English'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['pt-BR', 'Português (BR)'], ['it', 'Italiano']];
export const CATALOG = Object.fromEntries(LOCALES.map(([l]) => [l, {}])), ISSUES = [];
for (const rows of [UI_ROWS, CONTENT_ROWS, SKILL_ROWS]) for (const line of rows.split('\n')) { const l = line.trim(); if (!l || l.startsWith('#')) continue; const c = l.split('|'); if (c.length !== 8 || c.some(x => !x)) ISSUES.push(l); if (CATALOG.en[c[0]] !== undefined) ISSUES.push('duplicate ' + c[0]); LOCALES.forEach(([k], i) => { if (c[i + 1]) CATALOG[k][c[0]] = c[i + 1].replace(/ ([%:?!])/g, '\u00a0$1'); }); }
const state = { loc: 'en', nf: new Intl.NumberFormat('en'), missing: new Set(), pseudo: false };
export function setLocale(l) { state.loc = CATALOG[l] ? l : 'en'; state.nf = new Intl.NumberFormat(state.loc, { maximumFractionDigits: 1 }); }
export const locale = () => state.loc, missing = () => [...state.missing], setPseudo = v => { state.pseudo = v; };
export const num = v => state.nf.format(v);
export const raw = k => { const v = CATALOG[state.loc][k] ?? CATALOG.en[k]; if (v === undefined) { state.missing.add(k); return k; } return state.pseudo ? '[' + v + ' ~'.repeat(Math.ceil(v.length * .15)) + ']' : v; };
export const t = (k, p) => { let s = raw(k); if (p) s = s.replace(/\{(\w+)\}/g, (m, n) => p[n] === undefined ? m : typeof p[n] === 'number' ? num(p[n]) : p[n]); return s; };
export const guessLocale = l => { const q = (l || 'en').toLowerCase(); return (LOCALES.find(([k]) => k.toLowerCase() === q) || LOCALES.find(([k]) => k.slice(0, 2) === q.slice(0, 2)) || ['en'])[0]; };
