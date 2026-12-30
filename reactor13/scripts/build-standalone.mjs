// Bundles the game into one offline HTML file: classic script, inlined CSS, embedded fonts, strict CSP.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
export async function bundle(entry) {
  const r = await build({ entryPoints: [entry], absWorkingDir: root, bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', write: false, outdir: 'out', loader: { '.woff2': 'dataurl' }, legalComments: 'none' });
  const pick = (ext) => r.outputFiles.find((f) => f.path.endsWith(ext))?.text ?? '';
  return { js: pick('.js').replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--'), css: pick('.css').replaceAll('</style', '<\\/style') };
}
export function page({ js, css, title, body, bodyAttrs = '' }) {
  const hash = createHash('sha256').update(js).digest('base64');
  const csp = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`;
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n<title>${title}</title>\n<link rel="icon" href="data:,">\n<style>${css}</style>\n</head>\n<body${bodyAttrs}>\n${body}\n<script>${js}</script>\n</body>\n</html>\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const src = readFileSync(`${root}/index.html`, 'utf8'); const body = src.slice(src.indexOf('<body>') + 6, src.indexOf('<script type="module"')).trim();
  const game = page({ ...(await bundle('src/main.js')), title: 'REACTOR 13', body });
  mkdirSync(`${root}/release`, { recursive: true });
  writeFileSync(`${root}/release/Reactor13_Standalone.html`, game); writeFileSync(`${root}/electron/game.html`, game);
  const viewer = page({ ...(await bundle('src/viewer.js')), title: 'REACTOR 13 Asset Viewer', body: '<div id="app"></div>' });
  writeFileSync(`${root}/release/Reactor13_AssetViewer.html`, viewer);
  for (const [n, s] of [['Reactor13_Standalone.html', game], ['Reactor13_AssetViewer.html', viewer]]) console.log(`${n}: ${(Buffer.byteLength(s) / 1024).toFixed(0)} KB`);
}
