// Bundles each page into ONE offline HTML file: inline script, styles and fonts. No CSP tag: viewers and previews
// that add their own code to the page would be blocked by it. The page makes no requests; the browser tests assert that.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
async function bundle(page, out) {
  const result = await build({ root, configFile: false, logLevel: 'error', base: './', build: { write: false, assetsInlineLimit: 1e9, cssCodeSplit: false, modulePreload: false, target: ['chrome88', 'firefox98', 'safari15.4'], rollupOptions: { input: join(root, page), output: { format: 'iife' } } } });
  const files = [result].flat().flatMap((r) => r.output);
  const scripts = files.filter((f) => f.type === 'chunk'), css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => f.source).join('\n');
  const rest = files.filter((f) => f.type === 'asset' && !/\.(css|html)$/.test(f.fileName));
  if (scripts.length !== 1 || rest.length) throw new Error(`Unexpected bundle parts: ${files.map((f) => f.fileName)}`);
  const js = scripts[0].code.trim().replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  let html = files.find((f) => f.fileName.endsWith('.html')).source;
  html = html.replace(/\s*<script[^>]*src=[^>]*><\/script>/g, '').replace(/\s*<link[^>]*rel="?stylesheet[^>]*>/g, '');
  html = html.replace('</head>', () => `<style>${css}</style>\n</head>`).replace('</body>', () => `<script>${js}</script>\n</body>`);
  if (/(src|href)="(\.|\/|https?:)/.test(html.replace(js, ''))) throw new Error('An external reference survived');
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html); console.log(`${out}  ${(html.length / 1024).toFixed(0)} KB`);
}
await bundle('index.html', join(root, 'dist/TinyFieldBigFarm_Standalone.html'));
await bundle('asset-viewer.html', join(root, 'dist/TinyFieldBigFarm_AssetViewer.html'));
