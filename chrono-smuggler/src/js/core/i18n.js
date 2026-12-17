/* Localization: every visible string goes through CS.t(key, params). */
(function (G) {
  'use strict';
  const CS = G.CS;
  const tables = { en: {}, tr: {} };
  const missing = new Set();
  CS.i18n = {
    lang: 'tr',
    tables,
    missing,
    add(lang, obj, prefix) {
      const t = tables[lang] || (tables[lang] = {});
      for (const k in obj) {
        const key = prefix ? prefix + '.' + k : k;
        const v = obj[k];
        if (v && typeof v === 'object' && !Array.isArray(v)) this.add(lang, v, key);
        else t[key] = v;
      }
    },
    /* register pairs: { key: [en, tr] } */
    pairs(obj, prefix) {
      for (const k in obj) {
        const key = prefix ? prefix + '.' + k : k;
        tables.en[key] = obj[k][0];
        tables.tr[key] = obj[k][1];
      }
    },
    has(key, lang) { return (tables[lang || this.lang] || {})[key] !== undefined; },
    setLang(l) { if (tables[l]) this.lang = l; },
  };
  CS.t = function (key, p) {
    let s = tables[CS.i18n.lang][key];
    if (s === undefined) { missing.add(CS.i18n.lang + ':' + key); s = tables.en[key]; }
    if (s === undefined) return key;
    if (Array.isArray(s)) s = s[0];
    if (p) s = s.replace(/\{(\w+)\}/g, (m, n) => (p[n] !== undefined ? p[n] : m));
    return s;
  };
  /* pick a line from an array-valued key deterministically */
  CS.tl = function (key, idx, p) {
    let arr = tables[CS.i18n.lang][key];
    if (arr === undefined) { missing.add(CS.i18n.lang + ':' + key); arr = tables.en[key]; }
    if (arr === undefined) return key;
    if (!Array.isArray(arr)) arr = [arr];
    let s = arr[Math.abs(idx | 0) % arr.length];
    if (p) s = s.replace(/\{(\w+)\}/g, (m, n) => (p[n] !== undefined ? p[n] : m));
    return s;
  };
  CS.tlen = (key) => { const a = tables.en[key]; return Array.isArray(a) ? a.length : (a ? 1 : 0); };
})(typeof window !== 'undefined' ? window : globalThis);
