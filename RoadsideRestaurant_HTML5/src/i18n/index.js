// Yerelleştirme: TR ve EN aynı satırdan okunur; eksik çeviri yapısal olarak mümkün değildir.
import content from './content.js';
import stories from './stories.js';
import ui from './ui.js';

const D = { tr: Object.create(null), en: Object.create(null) };
export const dupes = [];
for (const src of [content, stories, ui]) for (const line of src.split('\n')) {
  if (!line.trim()) continue;
  const [k, a, b, ...rest] = line.split('|');
  if (rest.length || b === undefined || k in D.tr) dupes.push(k);
  D.tr[k] = a; D.en[k] = b;
}
let lang = 'tr';
export const missing = new Set();
export const setLang = (l) => { lang = l === 'en' ? 'en' : 'tr'; };
export const getLang = () => lang;
export const hasKey = (k) => k in D.tr || /^item\.[a-z_]+_seed$/.test(k);
export const keys = () => Object.keys(D.tr);
export const raw = (l, k) => D[l][k];
export function t(k, ...a) {
  let s = D[lang][k];
  if (s === undefined) {
    const m = /^item\.([a-z_]+)_seed$/.exec(k);
    if (m) return t('word.seed', t('item.' + m[1]));
    missing.add(k); return '';
  }
  for (let i = 0; i < a.length; i++) s = s.split('{' + i + '}').join(String(a[i]));
  return s;
}
export const upper = (s) => s.toLocaleUpperCase(lang === 'tr' ? 'tr-TR' : 'en-US');

export const pct = (n, sign = false) => { const a = Math.abs(n), p = n < 0 ? '−' : sign && n > 0 ? '+' : ''; return lang === 'tr' ? `${p}%${a}` : `${p}${a}%`; };
