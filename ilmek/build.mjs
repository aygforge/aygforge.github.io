// node build.mjs → index.html (tek dosya, dışarıdan hiçbir şey yüklemez)
import { readFileSync as rd, writeFileSync } from 'fs'; const at = f => new URL(f, import.meta.url), src = f => rd(at('src/' + f), 'utf8'), b64 = f => rd(at('fonts/' + f + '.woff2')).toString('base64');
const face = (fam, w, f) => ['l', 'x'].map(k => `@font-face{font-family:${fam};font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${b64(f + '-' + k)}) format("woff2");unicode-range:${k === 'l' ? 'U+0000-00FF,U+0131,U+2000-206F' : 'U+0100-0130,U+0132-024F'}}`).join('');
const fonts = face('Handjet', 620, 'hj620') + face('Handjet', 860, 'hj860') + face("'Alegreya Sans'", 500, 'aleg500') + face("'Alegreya Sans'", 800, 'aleg800');
const js = ['art', 'data', 'loom', 'sim', 'gl', 'audio', 'fx', 'view', 'ui', 'main'].map(f => src(f + '.js')).join('\n');
const out = src('index.tpl.html').replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => src('style.css')).replace('/*JS*/', () => js); writeFileSync(at('index.html'), out); console.log('index.html', (out.length / 1024).toFixed(0) + ' KB');
