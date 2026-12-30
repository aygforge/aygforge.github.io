import content from './content.js';
import narrative from './narrative.js';
import ui from './ui.js';

export const STRINGS = Object.freeze({ ...content, ...narrative, ...ui });
export const LANGS = Object.freeze(['en', 'tr']);
let lang = 'en'; let idx = 0;
export function setLang(l) { lang = l; idx = LANGS.indexOf(l); }
export const getLang = () => lang;
export function t(key, params) {
  const s = STRINGS[key]?.[idx];
  if (s === undefined) { console.error(`Missing text: ${key}`); return ''; }
  return params ? s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? '')) : s;
}
const UNITS = { en: [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']], tr: [[1e12, ' tr'], [1e9, ' mr'], [1e6, ' mn'], [1e3, ' bin']] };
const LOCALE = { en: 'en-US', tr: 'tr-TR' };
export const full = (n) => new Intl.NumberFormat(LOCALE[lang]).format(n);
/** Exact below 10,000; three significant digits with a unit above. */
export function num(n) {
  if (Math.abs(n) < 10000) return full(n);
  for (const [size, unit] of UNITS[lang]) if (Math.abs(n) >= size) { const v = n / size; const d = v >= 100 ? 0 : v >= 10 ? 1 : 2; return `${new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: d }).format(Math.floor(v * 10 ** d) / 10 ** d)}${unit}`; }
  return full(n);
}
export const signed = (n, f = full) => (n > 0 ? `+${f(n)}` : n < 0 ? `−${f(-n)}` : '0');
