// Central TR/EN catalog. UI text is never baked into art.
import en from '../../data/loc/en.json';
import tr from '../../data/loc/tr.json';

export const CATALOGS = { en, tr };
let current = 'en';
const listeners = new Set();

export function detectLanguage(nav = globalThis.navigator) {
  const l = (nav?.language || 'en').toLowerCase();
  return l.startsWith('tr') ? 'tr' : 'en';
}
export function setLanguage(lang) {
  const next = lang === 'auto' ? detectLanguage() : lang;
  if (!CATALOGS[next]) throw new Error('Unknown language ' + lang);
  current = next;
  if (typeof document !== 'undefined') document.documentElement.lang = next;
  for (const fn of listeners) fn(next);
}
export function getLanguage() { return current; }
export function onLanguageChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** t('key', {n: 3}) — {param} interpolation; missing keys are visible, never silent. */
export function t(key, params = null) {
  let s = CATALOGS[current][key] ?? CATALOGS.en[key];
  if (s === undefined) return `⟦${key}⟧`;
  if (params) s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
  return s;
}
export function hasKey(key, lang) { return CATALOGS[lang] && Object.prototype.hasOwnProperty.call(CATALOGS[lang], key); }
