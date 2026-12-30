import { en } from './en.js';
import { tr } from './tr.js';

export const LANGUAGES = Object.freeze({ en, tr });
export const LANGUAGE_NAMES = Object.freeze({ en: 'English', tr: 'Türkçe' });
let lang = 'en';
export const getLanguage = () => lang;
export function setLanguage(l) { lang = Object.hasOwn(LANGUAGES, l) ? l : 'en'; }
export function detectLanguage(list = []) { return list.some((l) => String(l).toLowerCase().startsWith('tr')) ? 'tr' : 'en'; }

export function t(key, vars) {
  const s = LANGUAGES[lang][key] ?? en[key];
  if (s === undefined) throw new Error(`Missing text: ${key}`);
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k])) : s;
}

const sep = () => (lang === 'tr' ? { group: '.', dec: ',' } : { group: ',', dec: '.' });
export function fullNumber(n) { return String(Math.trunc(n)).replace(/\B(?=(\d{3})+$)/g, sep().group); }
export function decimal(n, digits = 1) { return n.toFixed(digits).replace('.', sep().dec); }

/** Compact, deterministic and always rounded DOWN, so a shown balance never promises more than is there. */
export function shortNumber(n) {
  if (n < 10000) return fullNumber(n);
  const units = [[1e12, 'num.t'], [1e9, 'num.b'], [1e6, 'num.m'], [1e3, 'num.k']];
  const [size, unit] = units.find(([s]) => n >= s);
  const digits = n / size >= 100 ? 0 : n / size >= 10 ? 1 : 2;
  const whole = Math.floor((n * 10 ** digits) / size) / 10 ** digits;
  const text = String(Number(whole.toFixed(digits))).replace('.', sep().dec);
  return lang === 'tr' ? `${text} ${t(unit)}` : `${text}${t(unit)}`;
}
