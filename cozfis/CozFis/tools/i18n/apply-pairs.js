#!/usr/bin/env node
/* tools/i18n/apply-pairs.js <pairs.json> [--data] — dil başına sıralı [eski, yeni] metin değişimlerini uygular ve sayar.
   --data: Türkçe çiftleri oyun verisine (src/data/game_data.js) de uygular. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), LOC = path.join(ROOT, 'src/localization/locale_data.js'), DATA = path.join(ROOT, 'src/data/game_data.js');
const P = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const src = fs.readFileSync(LOC, 'utf8'); const head = src.slice(0, src.indexOf('window.LOCALE_DATA='));
const L = JSON.parse(src.slice(src.indexOf('window.LOCALE_DATA=') + 19).replace(/;\s*$/, ''));
const rep = {};
for (const lang of Object.keys(L)) { rep[lang] = {}; for (const [a, b] of P[lang] || []) { let n = 0; for (const k of Object.keys(L[lang])) { const parts = L[lang][k].split(a); if (parts.length > 1) { n += parts.length - 1; L[lang][k] = parts.join(b); } } rep[lang][a] = n; } }
fs.writeFileSync(LOC, head + 'window.LOCALE_DATA=' + JSON.stringify(L) + ';\n');
if (process.argv.includes('--data')) { let d = fs.readFileSync(DATA, 'utf8'); rep.game_data = {}; for (const [a, b] of P.tr) { const n = d.split(a).length - 1; d = d.split(a).join(b); rep.game_data[a] = n; } fs.writeFileSync(DATA, d); }
console.log(JSON.stringify(rep));
