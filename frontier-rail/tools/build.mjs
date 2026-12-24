// Builds dist/FrontierRail_Standalone.html and dist/FrontierRail_AssetViewer.html. No network access, no external files.
import { build } from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'; import { fileURLToPath } from 'url'; import { dirname, join } from 'path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), rd = f => readFileSync(join(root, f), 'utf8'); mkdirSync(join(root, 'dist'), { recursive: true });
async function pack(entry, html, css, out, test = false) {
  const r = await build({ entryPoints: [join(root, entry)], bundle: true, format: 'iife', write: false, charset: 'utf8', minify: !test, define: { __TEST__: String(test) }, target: ['es2020', 'safari14', 'chrome90', 'firefox90'], logLevel: 'warning' }), c = await build({ entryPoints: [join(root, css)], minify: true, write: false, charset: 'utf8', logLevel: 'warning' });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'), page = rd(html).replace('/*STYLE*/', () => c.outputFiles[0].text.trim()).replace('/*SCRIPT*/', () => js); writeFileSync(join(root, 'dist', out), page); console.log(out, (page.length / 1024).toFixed(0) + ' KB');
}
if (process.argv.includes('--test')) { await pack('src/main.js', 'index.html', 'src/ui/style.css', 'test.html', true); process.exit(0); } // same code plus handles for the UI tests
await pack('src/main.js', 'index.html', 'src/ui/style.css', 'FrontierRail_Standalone.html');
if (existsSync(join(root, 'tools/viewer/viewer.js'))) await pack('tools/viewer/viewer.js', 'tools/viewer/viewer.html', 'tools/viewer/viewer.css', 'FrontierRail_AssetViewer.html');
