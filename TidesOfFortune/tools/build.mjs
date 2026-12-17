// Derleme: dist/TidesOfFortune.html (tek dosya) + dist/web/ (statik hosting, itch.io, Capacitor).
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { translateSource, findTexts, addForced } from './i18n-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const web = path.join(dist, 'web');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(web, 'assets/fonts'), { recursive: true });
fs.mkdirSync(path.join(web, 'assets/icons'), { recursive: true });

await import('./make-icons.mjs');

// İki dil paketi: Türkçe kaynak olduğu gibi; İngilizce paket derlemede metinler i18n/en.json ile değiştirilerek üretilir.
const i18nDir = path.join(root, 'i18n');
const EN = JSON.parse(fs.readFileSync(path.join(i18nDir, 'en.json'), 'utf8'));
const manual = fs.existsSync(path.join(i18nDir, 'manual.tsv')) ? fs.readFileSync(path.join(i18nDir, 'manual.tsv'), 'utf8').split('\n').filter((l) => l.includes('\t') && !l.startsWith('#')).map((l) => l.split('\t')[0]) : [];
addForced(manual.map((k) => k.replace(/^[^:]*::/, '')));
// Dosyaya özel çeviriler: anahtar "src/yol/dosya.js::Türkçe" (aynı kelimenin farklı yerde farklı anlamı için)
const OVERRIDES = {};
for (const [k, v] of Object.entries(EN)) {
  const i = k.indexOf('::');
  if (i > 0 && k.startsWith('src/')) (OVERRIDES[k.slice(0, i)] ||= {})[k.slice(i + 2)] = v;
}

/** Seçenek etiketleri (label: '…'): İngilizce → Türkçe geri eşleme; etiket sınıflandırmaları dilden bağımsız kalsın */
function labelReverseMap() {
  const rev = {}, clash = [];
  const walk = (d) => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) { walk(p); continue; }
      if (!p.endsWith('.js')) continue;
      for (const t of findTexts(fs.readFileSync(p, 'utf8'))) {
        if (t.kind !== 's') continue;
        const par = t.parent;
        if (!(par && par.type === 'Property' && !par.computed && (par.key.name === 'label' || par.key.value === 'label'))) continue;
        const en = EN[t.key];
        if (en == null || en === t.key) continue;
        if (rev[en] != null && rev[en] !== t.key) clash.push(`"${en}" ← "${rev[en]}" | "${t.key}"`);
        else rev[en] = t.key;
      }
    }
  };
  walk(path.join(root, 'src'));
  return { rev, clash };
}

function i18nPlugin(lang, report) {
  const { rev, clash } = labelReverseMap();
  report.clash = clash;
  report.labels = Object.keys(rev).length;
  return {
    name: 'tof-i18n',
    setup(b) {
      b.onLoad({ filter: /[\\/]src[\\/].*\.js$/ }, (args) => {
        const src = fs.readFileSync(args.path, 'utf8');
        if (/[\\/]src[\\/]i18n[\\/]lang\.js$/.test(args.path)) {
          return {
            loader: 'js',
            contents: `export const LANG = ${JSON.stringify(lang)};\nexport const LOCALE = 'en-US';\nconst REV = ${JSON.stringify(rev)};\n`
              + `export function srcLabel(s) { return (s && REV[s]) || s || ''; }\n`
              + src.slice(src.indexOf('/** Kayıtlı dil tercihi')),
          };
        }
        const rel = path.relative(root, args.path).split(path.sep).join('/');
        const { code, missing } = translateSource(src, OVERRIDES[rel] ? { ...EN, ...OVERRIDES[rel] } : EN);
        for (const k of missing) report.missing.push(`${path.relative(root, args.path)}: ${k}`);
        return { loader: 'js', contents: code };
      });
    },
  };
}

async function bundle(lang) {
  const report = { missing: [], clash: [], labels: 0 };
  const res = await build({
    entryPoints: [path.join(root, 'src/main.js')], bundle: true, format: 'iife', minify: true, target: ['chrome80', 'safari13', 'firefox80'], write: false, legalComments: 'none',
    plugins: lang === 'tr' ? [] : [i18nPlugin(lang, report)],
  });
  if (report.missing.length) {
    console.error(`[i18n] ${lang}: çevirisi olmayan ${report.missing.length} metin (i18n/manual.tsv ya da work dosyalarına ekleyin):\n  ` + report.missing.slice(0, 30).join('\n  '));
    process.exit(1);
  }
  if (report.clash.length) console.warn(`[i18n] ${lang}: aynı İngilizceye düşen etiketler (geri eşlemede ilki kullanılır):\n  ` + report.clash.join('\n  '));
  if (lang !== 'tr') console.log(`[i18n] ${lang}: tüm metinler çevrildi; ${report.labels} etiket geri eşlemesi`);
  return res.outputFiles[0].text;
}

const js = await bundle('tr');
const jsEn = await bundle('en');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// dist/web
for (const f of fs.readdirSync(path.join(root, 'assets/fonts'))) fs.copyFileSync(path.join(root, 'assets/fonts', f), path.join(web, 'assets/fonts', f));
for (const f of fs.readdirSync(path.join(root, 'assets/icons'))) fs.copyFileSync(path.join(root, 'assets/icons', f), path.join(web, 'assets/icons', f));
fs.writeFileSync(path.join(web, 'game.js'), js);
fs.writeFileSync(path.join(web, 'game.en.js'), jsEn);
fs.writeFileSync(path.join(web, 'style.css'), css);
fs.copyFileSync(path.join(root, 'manifest.webmanifest'), path.join(web, 'manifest.webmanifest'));
fs.copyFileSync(path.join(root, 'sw.js'), path.join(web, 'sw.js'));
const DEV_LINE = '<script>window.__TOF_DEV__ = true;</script>';
if (!html.includes(DEV_LINE)) throw new Error('index.html: geliştirme satırı bulunamadı');
fs.writeFileSync(path.join(web, 'index.html'), html.replace(DEV_LINE, ''));

// tek dosya: fontlar base64, ikon data URI, CSS ve JS satır içi
const inlineCss = css.replace(/url\('assets\/fonts\/([^']+)'\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'assets/fonts', f)).toString('base64')})`);
const icon = `data:image/png;base64,${fs.readFileSync(path.join(root, 'assets/icons/icon-192.png')).toString('base64')}`;
let single = html
  .replace('<link rel="manifest" href="manifest.webmanifest">', '')
  .replace(/href="assets\/icons\/icon-192.png"/g, `href="${icon}"`)
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${inlineCss}\n</style>`)
  .replace(DEV_LINE, () => '<script>window.__TOF_SINGLE_FILE__=true;</script>\n'
    + `<script type="text/plain" id="tof-js-tr">\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>\n`
    + `<script type="text/plain" id="tof-js-en">\n${jsEn.replace(/<\/script/gi, '<\\/script')}\n</script>`);
fs.writeFileSync(path.join(dist, 'TidesOfFortune.html'), single);
const kb = (p) => (fs.statSync(p).size / 1024).toFixed(0) + ' KB';
console.log('dist/TidesOfFortune.html', kb(path.join(dist, 'TidesOfFortune.html')));
console.log('dist/web/game.js', kb(path.join(web, 'game.js')));
console.log('dist/web/game.en.js', kb(path.join(web, 'game.en.js')));
