// Bundles the ES modules into single HTML files: no dependencies, no network, strict CSP by hash.
// Each module becomes one function scope that returns its exports, so names never collide and nothing is eval'd.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMP = /^[ \t]*import\s+(?:\{([^}]*)\}\s+from\s+)?'([^']+)';?[ \t]*/gm;
const names = (s) => s.split(',').map(x => x.trim()).filter(Boolean).map(x => { const [a, b] = x.split(/\s+as\s+/); return [a, b || a]; });
// Names of the further declarators in `export const a = ..., b = ...;`
function more(s, i) {
  const out = []; let d = 0;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === "'" || c === '"' || c === '`') { for (i++; i < s.length && s[i] !== c; i++) if (s[i] === '\\') i++; continue; }
    if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (!d && c === ';') break;
    else if (!d && c === ',') { const m = /^,\s*([\w$]+)\s*=(?!=)/.exec(s.slice(i, i + 80)); if (m) out.push(m[1]); }
  }
  return out;
}
export function bundle(entry) {
  const order = [], state = new Map(), info = new Map(), need = [];
  (function visit(f, from) {
    if (state.get(f) === 2) return; if (state.get(f) === 1) throw new Error('import cycle: ' + from + ' -> ' + f); state.set(f, 1);
    let src = fs.readFileSync(f, 'utf8'); const deps = [], ex = new Map();
    if (/\bimport\s*\(|\bimport\.meta|^await |\beval\s*\(|new Function/m.test(src)) throw new Error('unsupported construct in ' + f);
    src = src.replace(IMP, (m, n, p) => { const d = path.join(path.dirname(f), p); deps.push(d); if (n) need.push(...names(n).map(([a]) => [f, d, a])); return n ? 'const { ' + names(n).map(([a, b]) => (a === b ? a : a + ': ' + b)).join(', ') + ' } = ' + '\u0001' + d + '\u0001;' : ''; });
    if (/\bexport\s+(let|default)/.test(src)) throw new Error('export let/default in ' + f);
    src = src.replace(/\bexport\s+\{([^}]*)\}\s*(?:from\s*'([^']+)')?;?/g, (m, n, p) => { if (p) { const d = path.join(path.dirname(f), p); deps.push(d); const q = names(n); for (const [a, b] of q) ex.set(b, '\u0001' + d + '\u0001.' + a); return ''; } for (const [a, b] of names(n)) ex.set(b, a); return ''; });
    src = src.replace(/\bexport\s+(async\s+)?(const|function|class)\s+([\w$]+)/g, (m, a, k, n, at, all) => { ex.set(n, n); if (k === 'const') for (const x of more(all, at + m.length)) ex.set(x, x); return (a || '') + k + ' ' + n; });
    if (/^\s*(import|export)\b|\bimport\s*\{[^}]*\}\s*from\b/m.test(src)) throw new Error('unhandled import/export in ' + f);
    for (const d of deps) visit(d, f); state.set(f, 2); order.push(f); info.set(f, { src, ex });
  })(path.join(root, entry), 'entry');
  for (const [f, d, a] of need) if (!info.get(d).ex.has(a)) throw new Error(path.relative(root, f) + ' imports ' + a + ', which ' + path.relative(root, d) + ' does not export');
  const id = new Map(order.map((f, i) => [f, 'M' + i])), ref = (s) => s.replace(/\u0001([^\u0001]+)\u0001/g, (m, f) => id.get(f)); let js = '"use strict";\n';
  for (const f of order) { const { src, ex } = info.get(f); js += '// ' + path.relative(root, f) + '\nconst ' + id.get(f) + ' = (() => {\n' + ref(src).replace(/\/\*dev\*\/[\s\S]*?\/\*end\*\//g, '').trim() + '\nreturn { ' + [...ex].map(([k, v]) => (k === v ? k : k + ': ' + ref(v))).join(', ') + ' };\n})();\n'; }
  if (/<\/script/i.test(js)) throw new Error('closing script tag inside bundle'); return { js, modules: order.length };
}
const sha = (s) => "'sha256-" + crypto.createHash('sha256').update(s, 'utf8').digest('base64') + "'";
export function page(html, entry) {
  const { js, modules } = bundle(entry); let src = fs.readFileSync(path.join(root, html), 'utf8'), css = '';
  src = src.replace(/<link rel="stylesheet" href="([^"]+)">\n?/g, (m, p) => { css += fs.readFileSync(path.join(root, p), 'utf8'); return ''; }); css = '\n' + css;
  const script = '\n' + js, csp = "default-src 'none'; script-src " + sha(script) + '; style-src ' + sha(css) + "; img-src data: blob:; base-uri 'none'; form-action 'none'";
  src = src.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">').replace('</head>', () => '<style>' + css + '</style>\n</head>').replace(/<script type="module" src="[^"]+"><\/script>/, () => '<script>' + script + '</script>');
  if (/(src|href)="(?!data:)/.test(src.replace(/<script>[\s\S]*<\/script>/, ''))) throw new Error('external reference left in ' + html); return { html: src, modules };
}
export const OUT = [['index.html', 'src/main.js', 'TheLastApprentice_Full_v1.0_Standalone.html'], ['viewer.html', 'src/viewer.js', 'TheLastApprentice_AnimationViewer.html']];
if (process.argv[1] === fileURLToPath(import.meta.url)) { const dir = path.join(root, process.argv[2] || 'dist'); fs.mkdirSync(dir, { recursive: true }); for (const [h, e, o] of OUT) { const r = page(h, e); fs.writeFileSync(path.join(dir, o), r.html); console.log(o, (Buffer.byteLength(r.html) / 1024).toFixed(1) + ' KB', r.modules + ' modules', crypto.createHash('sha256').update(r.html).digest('hex').slice(0, 16)); } }
