// V1.8-D release lock: the PRODUCTION web bundle (what Capacitor packs into the AAB) must not expose debug / test
// tools to players. Static scan of dist-release + the same bundle in a browser with every known debug URL switch.
// Usage: npx vite build --outDir dist-release && node tests/e2e/release-lock-smoke.mjs
// No real ads or purchases are touched (the browser has no native plugin).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = join(ROOT, 'dist-release');
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };
if (!existsSync(DIR)) {
  console.log('NOT RUN release lock (dist-release missing)');
  process.exit(1);
}

// 1) static scan of the shipped JS
const js = readdirSync(join(DIR, 'assets')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(DIR, 'assets', f), 'utf8')).join('\n');
const banned = {
  'Asset Preview scene': /AssetPreviewScene|ASSET PREVIEW/,
  'event debug panel': /DEBUG · EVENTS/,
  'debug save key': /kepceUstasi\.save\.v1\.debug/,
};
for (const [name, re] of Object.entries(banned)) report(!re.test(js), `bundle has no ${name}`);
// Google demo ad ids may exist only as the web config's documented test entry; the native release decides the unit
// (BuildConfig.PRODUCTION_ADS) — checked below on the Android sources.
const plugin = readFileSync(join(ROOT, 'android/app/src/main/java/com/aygforge/kepceustasi/GameAdsPlugin.java'), 'utf8');
report(/if \(BuildConfig\.PRODUCTION_ADS && !BuildConfig\.DEBUG\) return production;/.test(plugin), 'native release with -PproductionAds=true serves only production ad units');
const gradle = readFileSync(join(ROOT, 'android/app/build.gradle'), 'utf8');
report(/release \{[^}]*PRODUCTION_ADS", \(project\.findProperty\("productionAds"\) == "true"/.test(gradle), 'PRODUCTION_ADS comes only from -PproductionAds=true');
const manifest = readFileSync(join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
report(/ca-app-pub-4335865220444326~1287852195/.test(manifest) && !/3940256099942544/.test(manifest), 'manifest AdMob app id is the production id');

// 2) the release bundle in a browser with every debug switch
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--outDir', 'dist-release', '--port', '4196', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
for (const q of ['?dev=1', '?test=1&seed=1', '?debug=1', '?dev=1&event=winter_fest_2027', '?assetPreview=1&dev', '?god=1&coins=999999']) {
  const p = await b.newPage({ viewport: { width: 360, height: 640 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`http://localhost:4196/${q}`);
  await p.waitForTimeout(3500);
  const st = await p.evaluate(() => {
    const raw = localStorage.getItem('kepceUstasi.save.v1');
    const save = raw ? JSON.parse(raw) : null;
    return {
      hooks: typeof window.__KEPCE__,
      debugKey: Object.keys(localStorage).filter((k) => k.includes('.debug')).length,
      tips: save?.tips ?? null,
      gems: save?.gems ?? null,
      canvas: !!document.querySelector('canvas'),
    };
  });
  report(st.canvas && st.hooks === 'undefined' && st.debugKey === 0, `${q}: game runs, no test hooks / debug save (${JSON.stringify(st)})`);
  report(!st.tips || st.tips < 999999, `${q}: no currency granted by URL`);
  report(errs.length === 0, `${q}: no page errors${errs.length ? ': ' + errs[0] : ''}`);
  await p.close();
}
await b.close();
srv.kill();
console.log(fails ? `FAILED ${fails}` : 'Release lock: ALL PASS');
process.exit(fails ? 1 : 0);
