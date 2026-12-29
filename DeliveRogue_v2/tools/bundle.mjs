// Minimal deterministic ES-module bundler: one function scope per module, no dependencies, no eval.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export function bundle(entry) {
  const mods = new Map(), order = [], stack = [], req = new Map(), want = (f, l) => { const s = req.get(f) || new Set(); l.forEach(x => s.add(x)); req.set(f, s); };
  const visit = f => {
    if (mods.has(f)) { if (stack.includes(f)) throw new Error('circular import: ' + [...stack, f].map(x => path.relative(root, x)).join(' -> ')); return; } mods.set(f, null); stack.push(f);
    let s = fs.readFileSync(f, 'utf8'); const deps = [], out = new Map(), id = p => path.relative(root, p).replace(/\\/g, '/'), res = p => { const q = path.resolve(path.dirname(f), p); deps.push(q); return id(q); };
    const names = l => l.split(',').map(x => x.trim()).filter(Boolean).map(x => x.split(/\s+as\s+/));
    s = s.replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?/gm, (_, l, p) => { want(path.resolve(path.dirname(f), p), names(l).map(x => x[0])); return `const { ${names(l).map(([a, b]) => b ? a + ': ' + b : a).join(', ')} } = $r(${JSON.stringify(res(p))});`; }).replace(/^import\s*\*\s*as\s+(\w+)\s+from\s*'([^']+)';?/gm, (_, n, p) => { const q = path.resolve(path.dirname(f), p); want(q, [...new Set([...s.matchAll(new RegExp('\\b' + n + '\\.(\\w+)', 'g'))].map(x => x[1]))]); return `const ${n} = $r(${JSON.stringify(res(p))});`; }).replace(/^import\s*'([^']+)';?/gm, (_, p) => `$r(${JSON.stringify(res(p))});`);
    s = s.replace(/^export\s*\{([^}]*)\}\s*from\s*'([^']+)';?/gm, (_, l, p) => { want(path.resolve(path.dirname(f), p), names(l).map(x => x[0])); const m = res(p), v = '$q' + deps.length; for (const [a, b] of names(l)) out.set(b || a, v + '.' + a); return `const ${v} = $r(${JSON.stringify(m)});`; });
    s = s.replace(/^export\s*\{([^}]*)\};?/gm, (_, l) => { for (const [a, b] of names(l)) out.set(b || a, a); return ''; });
    s = s.replace(/^export\s+(const|let|class|function\*?|async function)\s+(\w+)/gm, (_, k, n) => { if (k === 'let') throw new Error('export let in ' + f); out.set(n, n); return k + ' ' + n; });
    if (/^(import|export)\b/m.test(s)) throw new Error('unhandled module syntax in ' + f + ': ' + s.match(/^(import|export)\b.*/m)[0].slice(0, 120));
    for (const d of deps) visit(d); stack.pop(); mods.set(f, { id: id(f), s: s.trim(), out }); order.push(f);
  };
  visit(path.resolve(root, entry));
  // exported names are the names other modules actually ask for (covers `export const a = 1, b = 2`)
  const emit = f => { const m = mods.get(f), l = [...(req.get(f) || [])].sort(); for (const n of l) if (!m.out.has(n) && !new RegExp('[,\\s]' + n.replace('$', '\\$') + '\\s*=').test(m.s)) throw new Error(m.id + ' does not export ' + n); return `$d(${JSON.stringify(m.id)}, ($x, $r) => {\n${m.s}\nObject.assign($x, { ${l.map(n => { const q = m.out.get(n) || n; return q === n ? n : n + ': ' + q; }).join(', ')} });\n});`; };
  const code = `"use strict";\n(() => {\nconst $m = {}, $f = {}, $d = (k, f) => { $f[k] = f; }, $r = k => { if (!$m[k]) { $m[k] = {}; $f[k]($m[k], $r); } return $m[k]; };\n${order.map(emit).join('\n')}\n$r(${JSON.stringify(entry)});\n})();`;
  return { code, files: order.map(f => path.relative(root, f)) };
}
export const sha = s => crypto.createHash('sha256').update(s).digest('base64');
export function page({ title, css, body, code, lang = 'en', theme = '#1d1626' }) {
  const safe = code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  return `<!DOCTYPE html>\n<html lang="${lang}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">\n<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${sha(safe)}'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">\n<meta name="theme-color" content="${theme}">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<title>${title}</title>\n<link rel="icon" href="data:,">\n<style>\n${css}\n</style>\n</head>\n<body>\n${body}\n<script>${safe}</script>\n</body>\n</html>\n`;
}
export { root };
