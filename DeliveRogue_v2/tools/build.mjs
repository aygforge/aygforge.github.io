// node tools/build.mjs [--dev]  ->  dist/DeliveRogue_Standalone.html, dist/DeliveRogue_AssetViewer.html (and dist/DeliveRogue_Dev.html)
import fs from 'node:fs'; import path from 'node:path'; import { bundle, page, root } from './bundle.mjs';
const css = f => fs.readFileSync(path.join(root, f), 'utf8'), out = path.join(root, 'dist'); fs.mkdirSync(out, { recursive: true });
const body = '<div id="safe"></div><canvas id="cv"></canvas><div id="ui"></div><noscript>DeliveRogue needs JavaScript.</noscript>';
const put = (name, html, files) => { fs.writeFileSync(path.join(out, name), html); console.log(name, (html.length / 1024).toFixed(0) + ' KB', files + ' modules'); };
const make = (name, entry, o) => { const b = bundle(entry); put(name, page({ ...o, code: b.code }), b.files.length); return b; };
const game = make('DeliveRogue_Standalone.html', 'src/main.js', { title: 'DeliveRogue', css: css('src/ui/style.css'), body });
for (const bad of ['devStub', 'tools/bot', '__DR', 'main.dev']) if (game.files.some(f => f.includes(bad)) || game.code.includes(bad)) throw new Error('development code in production bundle: ' + bad);
if (/\beval\s*\(|new Function|https?:\/\/|fetch\s*\(|XMLHttpRequest|WebSocket|importScripts/.test(game.code)) throw new Error('forbidden network/eval token in bundle: ' + game.code.match(/\beval\s*\(|new Function|https?:\/\/|fetch\s*\(|XMLHttpRequest|WebSocket|importScripts/)[0]);
if (fs.existsSync(path.join(root, 'src/viewer/main.js'))) make('DeliveRogue_AssetViewer.html', 'src/viewer/main.js', { title: 'DeliveRogue Asset Viewer', css: css('src/viewer/viewer.css'), body: '<div id="app"></div>' });
if (process.argv.includes('--dev')) make('DeliveRogue_Dev.html', 'src/main.dev.js', { title: 'DeliveRogue DEV', css: css('src/ui/style.css'), body });
