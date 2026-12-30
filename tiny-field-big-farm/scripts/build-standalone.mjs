// Bundles each page into ONE offline HTML file: inline script, styles and fonts, plus a strict CSP.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sha = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
async function bundle(page, out) {
  const result = await build({ root, configFile: false, logLevel: 'error', base: './', build: { write: false, assetsInlineLimit: 1e9, cssCodeSplit: false, modulePreload: false, target: 'es2022', rollupOptions: { input: join(root, page), output: { format: 'iife' } } } });
  const files = [result].flat().flatMap((r) => r.output);
  const scripts = files.filter((f) => f.type === 'chunk'), css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => f.source).join('\n');
  const rest = files.filter((f) => f.type === 'asset' && !/\.(css|html)$/.test(f.fileName));
  if (scripts.length !== 1 || rest.length) throw new Error(`Unexpected bundle parts: ${files.map((f) => f.fileName)}`);
  const js = scripts[0].code.trim().replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  let html = files.find((f) => f.fileName.endsWith('.html')).source;
  html = html.replace(/\s*<script[^>]*src=[^>]*><\/script>/g, '').replace(/\s*<link[^>]*rel="?stylesheet[^>]*>/g, '');
  const csp = `default-src 'none'; script-src ${sha(js)}; style-src ${sha(css)}; font-src data:; img-src data: blob:; base-uri 'none'; form-action 'none'`;
  html = html.replace(/<meta charset="?utf-8"?>/i, (m) => `${m}\n<meta http-equiv="Content-Security-Policy" content="${csp}">`).replace('</head>', () => `<style>${css}</style>\n</head>`).replace('</body>', () => `<script>${js}</script>\n</body>`);
  if (/(src|href)="(\.|\/|https?:)/.test(html.replace(js, ''))) throw new Error('An external reference survived');
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html); console.log(`${out}  ${(html.length / 1024).toFixed(0)} KB`);
}
await bundle('index.html', join(root, 'dist/TinyFieldBigFarm_Standalone.html'));
await bundle('asset-viewer.html', join(root, 'dist/TinyFieldBigFarm_AssetViewer.html'));
