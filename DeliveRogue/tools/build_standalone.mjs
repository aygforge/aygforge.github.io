// tools/build_standalone.mjs — one self-contained HTML for quick device tests (no server needed):
// inlines the built JS + CSS of dist/ and embeds the enemy atlases as data URLs (window.__DR_ART__).
// Usage: npm run build && node tools/build_standalone.mjs [out.html]
import fs from 'node:fs'; import path from 'node:path';
const dist = path.resolve('dist'), out = path.resolve(process.argv[2] || 'dist-standalone/DeliveRogue.html');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const js = html.match(/<script type="module"[^>]*src="\.\/([^"]+)"><\/script>/), css = html.match(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)">/);
if (!js || !css) throw new Error('unexpected dist/index.html layout');
const art = {};
for (const sub of ['enemies', 'courier']) { const dir = path.join(dist, 'art', sub);
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).sort()) art[`art/${sub}/` + f] = 'data:image/webp;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64'); }
const code = fs.readFileSync(path.join(dist, js[1]), 'utf8').replace(/<\/script/gi, '<\\/script');
const style = fs.readFileSync(path.join(dist, css[1]), 'utf8');
html = html.replace(css[0], () => `<style>${style}</style>`)
  .replace(js[0], () => `<script>window.__DR_ART__=${JSON.stringify(art)};</script>\n<script type="module">${code}</script>`);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html);
console.log(`${out}  ${(fs.statSync(out).size / 1048576).toFixed(1)} MB, ${Object.keys(art).length} art atlases embedded`);
