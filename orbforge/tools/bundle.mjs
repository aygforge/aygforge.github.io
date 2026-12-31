// Tiny ES-module bundler (no dependencies): resolves relative imports, orders modules, wraps each in a scope and emits one classic script.
import fs from 'node:fs'; import path from 'node:path';
export function bundle(entry) {
  const mods = new Map(), order = [], stack = [];
  const visit = f => {
    if (mods.has(f)) { if (mods.get(f).open) throw new Error('import cycle: ' + [...stack, f].map(x => path.basename(x)).join(' -> ')); return mods.get(f); }
    const m = { id: '_m' + mods.size, file: f, open: true, exp: [] }; mods.set(f, m); stack.push(f); let s = fs.readFileSync(f, 'utf8');
    s = s.replace(/^import\s+(?:\{([^}]*)\}|\*\s+as\s+(\w+))\s+from\s+'([^']+)';?[ \t]*$/gm, (_, names, star, src) => { const d = visit(path.resolve(path.dirname(f), src)); if (star) return `const ${star} = ${d.id};`; const list = names.split(',').map(x => x.trim()).filter(Boolean).map(x => { const [a, b] = x.split(/\s+as\s+/); if (!d.exp.some(e => e[1] === a)) throw new Error(`${path.basename(f)}: '${a}' is not exported by ${path.basename(d.file)}`); return b ? a + ': ' + b : a; }); return `const { ${list.join(', ')} } = ${d.id};`; });
    { const bad = s.match(/^import\s(?:.*\sfrom\s+)?['"].*$|^import\s.*\sfrom\s+['"].*$/m); if (bad) throw new Error('unsupported import in ' + f + ': ' + bad[0]); }
    s = s.replace(/^export\s+(const|let|function|class|async function)\s+([\w$]+)/gm, (_, k, n) => { m.exp.push([n, n]); return `${k} ${n}`; });
    s = s.replace(/^export\s+\{([^}]*)\};?/gm, (_, l) => { for (const x of l.split(',').map(y => y.trim()).filter(Boolean)) { const [a, b] = x.split(/\s+as\s+/); m.exp.push([a, b || a]); } return ''; });
    m.code = s; m.open = false; stack.pop(); order.push(m); return m;
  };
  visit(path.resolve(entry));
  return { code: "'use strict';\n" + order.map(m => `// ${path.basename(m.file)}\nconst ${m.id} = (() => {\n${m.code}\nreturn { ${m.exp.map(([a, b]) => (a === b ? a : `${b}: ${a}`)).join(', ')} };\n})();`).join('\n'), files: order.map(m => m.file) };
}
