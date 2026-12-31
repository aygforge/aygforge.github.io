// Simge ve tanıtım görseli: simge doğrudan üreticiden, görsel ise oyunun kendi çizim motorundan alınır.
import { appIcon } from '../src/art/appicon.js';
import { writePNG } from './png.mjs';
import { ROOT } from './build.mjs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
writePNG(resolve(ROOT, 'dist/RoadsideRestaurant_Icon.png'), appIcon().scale(8)); console.log('simge 1024x1024');
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('file://' + resolve(ROOT, 'build/dev.html')); await p.waitForTimeout(500);
const url = await p.evaluate(() => __rr.keyArt()); await b.close();
const { writeFileSync } = await import('node:fs'); writeFileSync(resolve(ROOT, 'dist/RoadsideRestaurant_KeyArt.png'), Buffer.from(url.split(',')[1], 'base64')); console.log('tanıtım görseli 1280x720');
