// Offline standalone packer: one HTML file, inline CSS + classic (non-module) IIFE script.
// No ES module imports, no fetch of local files, no CDN -> works from file:// and HTTP.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const tmp = path.join(root, 'dist/standalone-tmp');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const threeVersion = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/three/package.json'), 'utf8')).version;
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/content_manifest.json'), 'utf8'));

const files = fs.readdirSync(tmp);
const jsFile = files.find((f) => f.endsWith('.js'));
const cssFile = files.find((f) => f.endsWith('.css'));
if (!jsFile) throw new Error('standalone JS bundle missing');
let js = fs.readFileSync(path.join(tmp, jsFile), 'utf8');
const css = cssFile ? fs.readFileSync(path.join(tmp, cssFile), 'utf8') : '';
if (/\bimport\s*\(|^\s*import\s+[\w{*]/m.test(js)) throw new Error('standalone bundle still contains ES module imports');
js = js.replace(/<\/script/gi, '<\\/script');

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replace(/\s*<script type="module"[^>]*><\/script>/, '');
const banner = `<!--\n  The Forgotten Workshop — Phase ${String(manifest.phase).padStart(2, '0')} standalone build v${pkg.version} (content ${manifest.contentVersion})\n  (c) Ayg Forge. All game art, audio and code generated procedurally for this project.\n  Bundles three.js r${threeVersion.split('.')[1]} (${threeVersion}) — MIT License, Copyright (c) 2010-${new Date().getUTCFullYear()} three.js authors.\n  Built ${new Date().toISOString()}. Works offline from file:// or any static HTTP host.\n-->\n`;
html = html.replace('<head>', () => `<head>\n${banner}<style>\n${css}\n</style>`);
html = html.replace('</body>', () => `<script>\n${js}\n</script>\n</body>`);
if (!html.includes(js.slice(-2000))) throw new Error('bundle not embedded verbatim');
for (const bad of [/<script[^>]+src=/i, /<link[^>]+href=["']https?:/i, /<script type="module"/i]) {
  if (bad.test(html)) throw new Error('standalone contains external/module reference: ' + bad);
}
const out = path.join(root, 'dist/TheForgottenWorkshop_Standalone.html');
fs.writeFileSync(out, html);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`standalone written: ${path.relative(root, out)} (${(html.length / 1024).toFixed(0)} KiB)`);
