// Dependency-free bundler: wraps each ES module in a function, inlines everything into one offline HTML file.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export function bundle(entry) {
  const mods = new Map(), order = [];
  const visit = (file, stack = []) => {
    if (stack.includes(file)) throw new Error('import cycle: ' + [...stack, file].map((f) => relative(root, f)).join(' -> ')); if (mods.has(file)) return;
    let src = readFileSync(file, 'utf8'); const deps = [], names = new Set(); mods.set(file, null);
    const id = (spec) => { const f = resolve(dirname(file), spec); deps.push(f); return `__m[${JSON.stringify(relative(root, f))}]`; };
    src = src.replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?/gm, (_, n, s) => `const {${n.replace(/\s+as\s+/g, ': ')}} = ${id(s)};`).replace(/^import\s*\*\s*as\s+(\w+)\s*from\s*'([^']+)';?/gm, (_, n, s) => `const ${n} = ${id(s)};`);
    src = src.replace(/^export\s*\{([^}]*)\};?/gm, (_, n) => { n.split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => names.add(x)); return ''; }).replace(/^export\s+(async\s+function|function|class|const|let)\s+(\w+)/gm, (_, k, n) => { names.add(n); return `${k} ${n}`; });
    if (/^\s*(import|export)\s/m.test(src)) throw new Error('unsupported module syntax in ' + relative(root, file));
    for (const d of deps) visit(d, [...stack, file]);
    order.push(`__m[${JSON.stringify(relative(root, file))}] = (() => {\n${src}\nreturn { ${[...names].join(', ')} };\n})();`);
  };
  visit(resolve(root, entry)); return `'use strict';\nconst __m = {};\n${order.join('\n')}`;
}
export function build({ dev = false, entry = 'src/ui/main.js', out = 'dist/AbyssFrontier_Standalone.html' } = {}) {
  const js = bundle(entry).replace(/<\/script/g, '<\\/script'), css = readFileSync(resolve(root, 'src/ui/style.css'), 'utf8'), ver = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version;
  const html = readFileSync(resolve(root, 'src/index.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => (dev ? 'globalThis.__AF_DEV__=1;' : '') + js).replaceAll('__VERSION__', ver);
  if (!dev && /(https?:)?\/\/[a-z0-9.-]+\.(com|net|org|io)|data:image|@import/i.test(html.replace(/\/\/[^\n]*/g, ''))) throw new Error('external reference found in bundle');
  const f = resolve(root, out); mkdirSync(dirname(f), { recursive: true }); if (!dev && existsSync(f)) copyFileSync(f, f.replace('.html', '.prev.html')); writeFileSync(f, html); return { file: f, bytes: html.length };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const r = build(); new Function(readFileSync(r.file, 'utf8').match(/<script>([\s\S]*)<\/script>/)[1]); console.log(`built ${relative(root, r.file)} (${(r.bytes / 1024).toFixed(0)} KB)`); }
