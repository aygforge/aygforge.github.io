// Bağımlılıksız paketleyici: ES modüllerini tek IIFE'ye bağlar, CSS ve JS'i tek HTML'e gömer.
// Döngüsel import desteği: her modül fabrikadır; içe aktarılan adlar canlı erişimci (getter nesnesi) üzerinden okunmaz,
// bunun yerine tüm modüller değerlendikten sonra link() adımı `let` bağlarını tazeler.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IMPORT = /^import\s+(?:([\w$]+)\s*,?\s*)?(?:\*\s+as\s+([\w$]+)|\{([^}]*)\})?\s*from\s*'([^']+)';?[ \t]*$/gm;

export function bundle(entry, { dev = false } = {}) {
  const mods = new Map(), order = [], state = new Map();
  const load = (file) => {
    if (state.has(file)) return; state.set(file, 1);
    let code = readFileSync(file, 'utf8'); if (!dev) code = code.replace(/^[ \t]*if \([^\n]*__DEV__\)[^\n]*$/gm, ''); // geliştirici satırları teslim dosyasına hiç girmez
    const imps = [], outs = [];
    code = code.replace(IMPORT, (_, def, ns, names, from) => { imps.push({ def, ns, names: names ? names.split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const [a, b] = s.split(/\s+as\s+/); return [a, b || a]; }) : [], file: resolve(dirname(file), from) }); return ''; });
    if (/^import\s/m.test(code.replace(/`(?:\\.|[^`\\])*`/gs, ''))) throw new Error('çözülemeyen import: ' + file);
    code = code.replace(/^export\s+(async\s+function|function|class|const|let)\s+([\w$]+)/gm, (all, k, n, at) => { outs.push([n, n]); if (k === 'const' || k === 'let') for (const q of moreNames(code, at + all.length)) outs.push([q, q]); return `${k} ${n}`; });
    code = code.replace(/^export\s*\{([^}]*)\};?[ \t]*$/gm, (_, l) => { for (const s of l.split(',').map((x) => x.trim()).filter(Boolean)) { const [a, b] = s.split(/\s+as\s+/); outs.push([a, b || a]); } return ''; });
    code = code.replace(/^export\s+default\s+/gm, () => { outs.push(['__def', 'default']); return 'const __def = '; });
    if (/^export\s/m.test(code)) throw new Error('çözülemeyen export: ' + file);
    // const X = , export edilen `const {a,b} =` kalıbı kullanılmaz; build burada durur
    for (const i of imps) load(i.file);
    mods.set(file, { code, imps, outs }); order.push(file);
  };
  load(resolve(ROOT, entry));
  for (const [f, m] of mods) for (const i of m.imps) for (const [a] of i.names) if (!mods.get(i.file).outs.some(([, b]) => b === a)) throw new Error(`${relative(ROOT, f)}: ${relative(ROOT, i.file)} içinde "${a}" yok`);
  const id = new Map(order.map((f, i) => [f, '__m' + i]));
  let out = '';
  for (const f of order) out += `const ${id.get(f)}={};`;
  out += 'const __links=[];\n';
  for (const f of order) {
    const m = mods.get(f), vars = [], link = [];
    for (const i of m.imps) { const q = id.get(i.file); if (!q) throw new Error('modül yok ' + i.file); if (i.def) { vars.push(i.def); link.push(`${i.def}=${q}.default`); } if (i.ns) { vars.push(i.ns); link.push(`${i.ns}=${q}`); } for (const [a, b] of i.names) { vars.push(b); link.push(`${b}=${q}.${a}`); } }
    const src = dev ? m.code : slim(m.code);
    // İşlev bildirimleri yukarı taşındığından döngüsel ortaklara değerlendirmeden önce de sunulur.
    const fns = m.outs.filter(([a]) => new RegExp(`^(?:async\\s+)?function\\s+${a.replace('$', '\\$')}\\b`, 'm').test(m.code));
    out += `/* ${relative(ROOT, f)} */\n(()=>{${vars.length ? `let ${vars.join(',')};` : ''}const __link=()=>{${link.join(';')}};__links.push(__link);__link();\n${fns.length ? `Object.assign(${id.get(f)},{${fns.map(([a, b]) => `${b}:${a}`).join(',')}});\n` : ''}${src.trim()}\nObject.assign(${id.get(f)},{${m.outs.map(([a, b]) => `${b}:${a}`).join(',')}});})();\nfor(const l of __links)l();\n`;
  }
  return `(()=>{'use strict';const __DEV__=${dev};\n${out}})();`;
}
// `export const A = 1, B = 2;` bildiriminin sonraki adları (dize ve ayraç derinliği izlenir)
function moreNames(code, i) {
  const out = []; let d = 0;
  for (; i < code.length; i++) {
    const c = code[i];
    if (c === "'" || c === '"' || c === '`') { for (i++; code[i] !== c; i++) if (code[i] === '\\') i++; continue; }
    if (c === '/' && code[i + 1] === '/') { while (code[i] !== '\n') i++; continue; }
    if (c === '/' && /[(,=:&|!?\s]/.test(code[i - 1]) && /[^\s/*]/.test(code[i + 1])) { let k = 0; for (i++; code[i] !== '/' || k; i++) { if (code[i] === '\\') i++; else if (code[i] === '[') k = 1; else if (code[i] === ']') k = 0; } continue; }
    if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (d === 0 && c === ';') break; else if (d === 0 && c === ',') { const m = /^\s*([\w$]+)\s*=/.exec(code.slice(i + 1)); if (m) out.push(m[1]); }
  }
  return out;
}
// Güvenli küçültme: yalnız tam satır yorumları ve satır başı girintisi; şablon metinleri korunur
function slim(code) { const parts = code.split(/(`(?:\\.|[^`\\])*`)/s); return parts.map((p, i) => (i % 2 ? p : p.replace(/^[ \t]*\/\/.*$/gm, '').replace(/\n[ \t]+/g, '\n').replace(/\n{2,}/g, '\n'))).join(''); }
export function page({ html, css, js }) {
  let h = readFileSync(resolve(ROOT, html), 'utf8'); const c = readFileSync(resolve(ROOT, css), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n');
  h = h.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${c}</style>`).replace(/<script type="module"[^>]*><\/script>/, () => `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`);
  h = h.replace('<head>', '<head>\n<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">');
  return h;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const d of ['dist', 'build']) mkdirSync(resolve(ROOT, d), { recursive: true });
  const put = (n, s, d = 'dist') => { writeFileSync(resolve(ROOT, d, n), s); console.log(n, (Buffer.byteLength(s) / 1024).toFixed(0) + ' KB'); };
  put('RoadsideRestaurant_Standalone.html', page({ html: 'index.html', css: 'styles/game.css', js: bundle('src/main.js') }));
  put('dev.html', page({ html: 'index.html', css: 'styles/game.css', js: bundle('src/main.js', { dev: true }) }), 'build'); // testlerin kullandığı geliştirici kopyası; teslim edilmez
  if (existsSync(resolve(ROOT, 'src/viewer/main.js'))) put('RoadsideRestaurant_AssetViewer.html', page({ html: 'viewer.html', css: 'styles/viewer.css', js: bundle('src/viewer/main.js') }));
}
