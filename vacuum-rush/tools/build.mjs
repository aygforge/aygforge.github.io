// Zero-dependency bundler: every ES module becomes a scoped factory inside one inline script.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function bundle(entry) {
  const ids = new Map(), exported = new Map(), out = [];
  const visit = (file, stack = []) => {
    if (ids.has(file)) return ids.get(file); if (stack.includes(file)) throw new Error('Import cycle: ' + [...stack, file].map((f) => path.basename(f)).join(' > '));
    let s = fs.readFileSync(file, 'utf8'); const head = [], names = [];
    s = s.replace(/^import\s+([\s\S]*?)\s+from\s+'([^']+)';?[^\S\n]*(\/\/.*)?$/gm, (_, what, from) => { const id = visit(path.resolve(path.dirname(file), from), [...stack, file]); what = what.trim(); if (what[0] === '{') for (const n of what.replace(/[{}]/g, '').split(',').map((x) => x.trim().split(/\s/)[0]).filter(Boolean)) if (!exported.get(id).includes(n)) throw new Error(`${path.basename(file)}: '${n}' is not exported by ${from}`); head.push(what[0] === '{' ? `const ${what.replace(/\bas\b/g, ':')} = ${id};` : what[0] === '*' ? `const ${what.replace(/^\*\s+as\s+/, '')} = ${id};` : `const ${what} = ${id}.default;`); return ''; });
    s = s.replace(/^export\s+default\s+/gm, () => { names.push('default: $d'); return 'const $d = '; }).replace(/^export\s+(async\s+)?(const|let|class|function\*?)\s+([A-Za-z_$][\w$]*)/gm, (_, a, k, n) => { names.push(n); return `${a || ''}${k} ${n}`; }).replace(/^export\s*\{([^}]*)\};?/gm, (_, l) => { l.split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => names.push(x)); return ''; });
    if (/^\s*(import|export)\s/m.test(s)) throw new Error('Unhandled module syntax in ' + file);
    const id = '$' + ids.size; ids.set(file, id); exported.set(id, names); out.push(`// ${path.relative(ROOT, file)}\nconst ${id} = (() => {\n${head.join('\n')}\n${s.trim()}\nreturn { ${names.join(', ')} };\n})();`); return id;
  };
  visit(path.join(ROOT, entry)); const js = `(() => {\n'use strict';\n${out.join('\n')}\n})();`; new vm.Script(js, { filename: entry }); return js; // vm.Script only parses: a broken bundle stops the build
}
const page = (title, js, css) => `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:">
<meta name="theme-color" content="#2f9fb0"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<title>${title}</title><style>${css}</style></head>
<body><div id="app"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>
`;
export function build(outDir = path.join(ROOT, 'dist')) {
  fs.mkdirSync(outDir, { recursive: true }); const css = fs.readFileSync(path.join(ROOT, 'src/ui/style.css'), 'utf8');
  const w = (n, s) => { fs.writeFileSync(path.join(outDir, n), s); console.log(n, (s.length / 1024).toFixed(0) + ' KB'); };
  w('VacuumRush_Standalone.html', page('Vacuum Rush', bundle('src/main.js'), css));
  if (fs.existsSync(path.join(ROOT, 'src/viewer.js'))) w('VacuumRush_AssetViewer.html', page('Vacuum Rush Asset Viewer', bundle('src/viewer.js'), css));
  fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'build/dev.html'), page('Vacuum Rush (test build)', bundle('src/dev.js'), css));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) build();
