// Builds ONE self-contained HTML file (game code + every public asset as base64) for browser testing without a
// server: node tools/make-standalone.mjs [out.html]. Asset requests (XHR / fetch / <img>) for ./assets/... are served
// from the embedded table through blob URLs. Release build flags: no ?dev hooks, no ads, no purchases (web).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const out = process.argv[2] || join(ROOT, 'release/LadleMaster_Standalone.html');
execFileSync(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '-c', 'vite.standalone.config.js'], { cwd: ROOT, stdio: 'inherit' });
const DIST = join(ROOT, 'dist-standalone');
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const files = {};
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else {
      const rel = relative(DIST, p).split('\\').join('/');
      const ext = extname(f).toLowerCase();
      if (!MIME[ext] || rel === 'manifest.webmanifest') continue;
      files[rel] = [MIME[ext], readFileSync(p).toString('base64')];
    }
  }
};
walk(join(DIST, 'assets'));
let html = readFileSync(join(DIST, 'index.html'), 'utf8');
const jsRef = html.match(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/);
const cssRef = html.match(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/);
if (!jsRef) throw new Error('module script not found');
const js = readFileSync(join(DIST, jsRef[1]), 'utf8').replace(/<\/script/gi, '<\\/script');
const css = cssRef ? readFileSync(join(DIST, cssRef[1]), 'utf8') : '';
delete files[jsRef[1]];
if (cssRef) delete files[cssRef[1]];
const shim = `(() => {
  const F = ${JSON.stringify(files)};
  const base = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  const cache = {};
  const key = (u) => {
    try {
      const h = new URL(String(u), document.baseURI).href.replace(/[?#].*$/, '');
      return h.startsWith(base) ? decodeURIComponent(h.slice(base.length)) : null;
    } catch { return null; }
  };
  const blob = (u) => {
    const k = key(u);
    if (!k || !F[k]) return null;
    if (!cache[k]) {
      const b = atob(F[k][1]);
      const a = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      cache[k] = URL.createObjectURL(new Blob([a], { type: F[k][0] }));
    }
    return cache[k];
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u, ...r) { return open.call(this, m, blob(u) || u, ...r); };
  const f = window.fetch;
  window.fetch = (u, o) => f(typeof u === 'string' || u instanceof URL ? blob(u) || u : u, o);
  const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, blob(v) || v); } });
  const am = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  Object.defineProperty(HTMLMediaElement.prototype, 'src', { configurable: true, get() { return am.get.call(this); }, set(v) { am.set.call(this, blob(v) || v); } });
})();`;
html = html
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/<link rel="icon"[^>]*>/, '')
  .replace(jsRef[0], () => `<script>${shim}</script>\n    <script type="module">${js}</script>`)
  .replace(cssRef ? cssRef[0] : '\u0000', () => `<style>${css}</style>`); // function replacers: no $-patterns
// Browser preview label only. Keep the original Android and save version identifiers.
if (process.argv.includes('--pilot')) {
  html = html.replace(/<title>[^<]*<\/title>/, '<title>Kepçe Ustası — V1.6 UI Pilot</title>');
  html = html.replace(/<\/body>(?=\s*<\/html>\s*$)/, `<script type="module">document.title = document.title.split(' — ')[0] + ' — V1.6 UI Pilot';</script></body>`);
}
writeFileSync(out, html);
console.log(`standalone: ${out} (${(html.length / 1048576).toFixed(1)} MB, ${Object.keys(files).length} embedded assets)`);
