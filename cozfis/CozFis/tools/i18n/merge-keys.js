#!/usr/bin/env node
/* tools/i18n/merge-keys.js <keys.json> — yeni anahtarları 6 dile ekler/günceller (mevcut çevirilere dokunmaz).
   Her anahtar 6 dilde de bulunmalı; {n} parametreleri ve HTML etiket sayıları diller arasında aynı olmalı. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), LOC = path.join(ROOT, 'src/localization/locale_data.js');
const add = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const src = fs.readFileSync(LOC, 'utf8'); const head = src.slice(0, src.indexOf('window.LOCALE_DATA='));
const L = JSON.parse(src.slice(src.indexOf('window.LOCALE_DATA=') + 19).replace(/;\s*$/, ''));
const sig = s => JSON.stringify([(s.match(/\{\d+\}/g) || []).sort(), (s.match(/<\/?[a-z]+/g) || []).sort()]);
for (const [k, tr] of Object.entries(add)) {
  for (const lang of Object.keys(L)) { if (!tr[lang]) throw new Error(`${k}: ${lang} eksik`); if (sig(tr[lang]) !== sig(tr.tr)) throw new Error(`${k}: ${lang} parametre/etiket uyumsuz`); }
  for (const lang of Object.keys(L)) L[lang][k] = tr[lang];
}
fs.writeFileSync(LOC, head + 'window.LOCALE_DATA=' + JSON.stringify(L) + ';\n');
console.log('eklendi:', Object.keys(add).length, 'anahtar ×', Object.keys(L).length, 'dil →', Object.keys(L).map(l => l + ':' + Object.keys(L[l]).length).join(' '));
