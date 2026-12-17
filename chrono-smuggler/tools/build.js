#!/usr/bin/env node
/* Builds dist/ChronoSmuggler_Standalone.html (one offline file, all JS + CSS inlined)
   and dist/ChronoSmuggler_Source.zip. Usage: node tools/build.js [--no-zip] */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { ALL } = require('./manifest.js');
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'src'), DIST = path.join(ROOT, 'dist');
fs.mkdirSync(DIST, { recursive: true });

let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(SRC, 'css/style.css'), 'utf8');

// sanity: dev loader lists exactly the manifest, in order
const listed = [...html.matchAll(/<script src="js\/([^"]+)"><\/script>/g)].map((m) => m[1]);
if (listed.join() !== ALL.join()) {
  console.error('index.html script list differs from tools/manifest.js\n index: ' + listed.join() + '\n manifest: ' + ALL.join());
  process.exit(1);
}

const js = ALL.map((f) => `/* ==== ${f} ==== */\n` + fs.readFileSync(path.join(SRC, 'js', f), 'utf8')).join('\n;\n')
  .replace(/<\/script/gi, '<\\/script');
html = html.replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${css}\n</style>`);
html = html.replace(/<!--SCRIPTS-->[\s\S]*<!--\/SCRIPTS-->/, () => `<script>\n${js}\n</script>`);
if (/src="js\//.test(html) || /href="css\//.test(html)) { console.error('external reference left in build'); process.exit(1); }

const out = path.join(DIST, 'ChronoSmuggler_Standalone.html');
fs.writeFileSync(out, html);
// GitHub Pages entry point: /chrono-smuggler/ serves the same standalone file
fs.writeFileSync(path.join(ROOT, 'index.html'), html);
console.log('wrote', path.relative(ROOT, out), (html.length / 1024).toFixed(0) + ' KB');

if (!process.argv.includes('--no-zip')) {
  const zip = path.join(DIST, 'ChronoSmuggler_Source.zip');
  try { fs.unlinkSync(zip); } catch (e) { /* none yet */ }
  const parts = ['src', 'tools', 'tests', 'README.md', 'CHANGELOG.md', 'QA_REPORT.md', 'package.json'].filter((p) => fs.existsSync(path.join(ROOT, p)));
  execFileSync('zip', ['-qr', '-X', zip, ...parts, '-x', '*.DS_Store'], { cwd: ROOT });
  console.log('wrote', path.relative(ROOT, zip), (fs.statSync(zip).size / 1024).toFixed(0) + ' KB');
}
