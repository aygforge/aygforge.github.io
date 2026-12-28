'use strict';
/* v0.9.2 (VC28): rehberin balık hali içindeki adımı. Kullanım: node tools/i18n/vc28-texts.js (yinelenebilir) */
const fs = require('fs'), path = require('path'), F = path.resolve(__dirname, '../../src/localization/locale_data.js');
const src = fs.readFileSync(F, 'utf8'), i = src.indexOf('window.LOCALE_DATA='), j = src.indexOf('{', i), k = src.lastIndexOf('}');
const data = JSON.parse(src.slice(j, k + 1));
const T = { 'v5.tut.sell_room': { tr: 'Balığını satmak için alttaki yeşil <b>{0}</b> düğmesine dokun.', en: 'Tap the green <b>{0}</b> button below to sell your fish.', es: 'Toca el botón verde <b>{0}</b> de abajo para vender tu pez.', de: 'Tippe unten auf den grünen Knopf <b>{0}</b>, um deinen Fisch zu verkaufen.', fr: 'Touche le bouton vert <b>{0}</b> en bas pour vendre ton poisson.', 'pt-BR': 'Toque no botão verde <b>{0}</b> abaixo para vender seu peixe.' } };
for (const key in T) for (const l in T[key]) { if (!data[l]) throw new Error('dil yok: ' + l); data[l][key] = T[key][l]; }
const out = src.slice(0, j) + JSON.stringify(data) + src.slice(k + 1);
if (out !== src) fs.writeFileSync(F, out); console.log('metin:', Object.keys(T).length, 'dil:', Object.keys(data).length);
