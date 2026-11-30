#!/usr/bin/env node
/* tools/i18n/rename-characters.js — Faz 4: karakter adlarını uluslararası adlarla değiştirir (6 dil + oyun verisi).
   Yalnızca ad kelimeleri değişir; cümleler, ekonomi ve kimlikler (npc id: efe, bora…) aynı kalır.
   Türkçe ekler yeni adın ünlü uyumuna göre elle eşlendi (Efe'nin → Leo'nun, Bora'yı → Hugo'yu …);
   Almanca iyelik (Efes → Leos), İngilizce 's aynen korunur. "Bahar Balık Şenliği" (mevsim) ve "Deniz" (deniz) adı değildir.
   Kullanım: node tools/i18n/rename-characters.js [--dry]                                                       */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const LOC = path.join(ROOT, 'src/localization/locale_data.js'), DATA = path.join(ROOT, 'src/data/game_data.js');
const dry = process.argv.includes('--dry');

/* eski → yeni (oyundaki rol) */
const NAMES = {
  Efe: 'Leo', Zeynep: 'Mia', Nihat: 'Victor', Bora: 'Hugo', Selin: 'Nora', Kerem: 'Tim', Hasan: 'Oscar', Halil: 'Otto',
  Mert: 'Noah', Elif: 'Emma', Ali: 'Nico', Fatma: 'Rosa', 'Selçuk': 'Marco', 'Rıza': 'Paul'
};
/* Türkçe ekli biçimler (yalnız oyunda geçenler; uzun olan önce) */
const TR_SUFFIX = {
  "Efe'nin": "Leo'nun", "Efe'ye": "Leo'ya", "Zeynep'in": "Mia'nın", "Nihat'ın": "Victor'un",
  "Bora'nın": "Hugo'nun", "Bora'ya": "Hugo'ya", "Bora'dan": "Hugo'dan", "Bora'yı": "Hugo'yu",
  "Selin'in": "Nora'nın", "Kerem'in": "Tim'in", "Kerem'e": "Tim'e", "Hasan'a": "Oscar'a",
  "Mert'in": "Noah'ın", "Elif'in": "Emma'nın", "Elif'e": "Emma'ya"
};
/* Almanca iyelik -s */
const DE_GEN = { Efes: 'Leos', Zeyneps: 'Mias', Nihats: 'Victors', Boras: 'Hugos', Bahars: 'Lilys', Selins: 'Noras', Kerems: 'Tims', Halils: 'Ottos', Merts: 'Noahs', Elifs: 'Emmas', Fatmas: 'Rosas' };
/* "Bahar" yalnız lokanta adında kişidir; mevsim anlamındaki kullanımlar korunur */
const BAHAR = { tr: [['Bahar Lokantası', 'Lily Lokantası']], en: [["Bahar's", "Lily's"]], de: [] };
/* filodaki ikinci Selin ("Balıkçı Selin") ayrı bir kişidir → Lena */
const SPECIAL_KEYS = { 'sys3.balikci_selin': [['Selin', 'Lena']] };

const L_ = '\\p{L}';
const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* Türkçede kesme işaretli bilinmeyen bir ek varsa ad değiştirilmez (yanlış ünlü uyumu olmasın) — kontrol listede yakalanır */
const wordRe = (w, lang) => new RegExp(`(?<![${L_}])${esc(w)}(?![${L_}${lang === 'tr' ? "'’" : ''}])`, 'gu');
const looseRe = w => new RegExp(`(?<![${L_}])${esc(w)}(?![${L_}])`, 'u');
function apply(text, lang, key) {
  let t = text, n = 0;
  const rep = (from, to, re) => { t = t.replace(re || wordRe(from, lang), () => { n++; return to; }); };
  if (key && SPECIAL_KEYS[key]) for (const [a, b] of SPECIAL_KEYS[key]) rep(a, b);
  if (lang === 'tr') for (const [a, b] of Object.entries(TR_SUFFIX)) rep(a, b, new RegExp(`(?<![${L_}])${a}(?![${L_}])`, 'gu'));
  if (lang === 'de') for (const [a, b] of Object.entries(DE_GEN)) rep(a, b);
  const bah = lang === 'tr' ? BAHAR.tr : lang === 'en' ? BAHAR.en : lang === 'de' ? [] : [['Bahar', 'Lily']];
  for (const [a, b] of bah) rep(a, b, lang === 'tr' ? new RegExp(a, 'g') : null);
  if (lang === 'de') rep('Bahar', 'Lily');
  for (const [a, b] of Object.entries(NAMES)) rep(a, b);
  return { t, n };
}

const src = fs.readFileSync(LOC, 'utf8'); const head = src.slice(0, src.indexOf('window.LOCALE_DATA='));
const L = JSON.parse(src.slice(src.indexOf('window.LOCALE_DATA=') + 19).replace(/;\s*$/, ''));
const report = {};
for (const lang of Object.keys(L)) { let n = 0, keys = 0; for (const k of Object.keys(L[lang])) { const r = apply(L[lang][k], lang, k); if (r.n) { L[lang][k] = r.t; n += r.n; keys++; } } report[lang] = { replacements: n, keys }; }
// oyun verisi (Türkçe kaynak; çalışma anında dil anahtarlarına bağlıdır ama kaynakta da tutarlı olsun)
let data = fs.readFileSync(DATA, 'utf8'); const dr = apply(data, 'tr'); report.game_data = { replacements: dr.n };
// kontrol: eski adlar (kişi anlamında) kaldı mı?
const left = {};
for (const lang of Object.keys(L)) for (const k of Object.keys(L[lang])) for (const old of [...Object.keys(NAMES), 'Bahar Lokantası', "Bahar's"]) { const re = old.includes(' ') || old.includes("'") ? new RegExp(old) : looseRe(old); if (re.test(L[lang][k]) && !(old === 'Ali' && /Alı/.test(L[lang][k]))) (left[lang] = left[lang] || []).push(k + ':' + old); }
console.log(JSON.stringify({ report, leftovers: left }, null, 1));
if (!dry) { fs.writeFileSync(LOC, head + 'window.LOCALE_DATA=' + JSON.stringify(L) + ';\n'); fs.writeFileSync(DATA, dr.t); console.log('yazıldı'); }
