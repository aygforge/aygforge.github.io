// Starts the real Electron shell, plays a step, closes it, starts it again and checks the save and the sandbox.
// Linux without a display: xvfb-run -a node scripts/electron-smoke.mjs      Optional: path to a packaged executable.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url)); const require = createRequire(`${root}/`); const { _electron } = require('playwright');
const dir = mkdtempSync(join(tmpdir(), 'r13-electron-')); const packaged = process.argv[2]; const args = [...(packaged ? [] : [root]), ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])]; // root cannot use the Chromium OS sandbox
const start = async () => { const app = await _electron.launch({ executablePath: packaged ?? require('electron'), args, env: { ...process.env, REACTOR13_USER_DATA: dir, XDG_CONFIG_HOME: dir } }); const page = await app.firstWindow(); const problems = []; page.on('pageerror', (e) => problems.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); }); await page.waitForSelector('body.ready'); return { app, page, problems }; };
let { app, page, problems } = await start(); const file = join(await app.evaluate(({ app: a }) => a.getPath('userData')), 'reactor13-save.json'); assert.ok(file.startsWith(dir));
await page.click('[data-act=newCareer]'); await page.click('[data-act=start]'); await page.click('[data-act=scan]'); await page.waitForSelector('.card[data-gate]'); await page.waitForTimeout(300);
const labels = () => page.$$eval('.card', (c) => c.map((x) => x.getAttribute('aria-label'))); const before = await labels(); assert.ok(existsSync(file)); assert.equal(JSON.parse(readFileSync(file, 'utf8')).run.phase, 'SELECT'); console.log('ok     save file written by the main process');
assert.deepEqual(await page.evaluate(() => [typeof window.require, typeof window.process, typeof window.module, Object.keys(window.reactorDesktop).join()]), ['undefined', 'undefined', 'undefined', 'load,save,quit']); console.log('ok     page has no Node access, only load, save, quit');
assert.equal(await page.evaluate(() => window.reactorDesktop.save('{"path":"../../x"}')), false); console.log('ok     invalid save text refused in the main process');
const prefs = await app.evaluate(({ BrowserWindow }) => { const p = BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences(); return [p.nodeIntegration, p.contextIsolation, p.sandbox, p.webSecurity]; }); assert.deepEqual(prefs, [false, true, true, true]); console.log('ok     nodeIntegration off, contextIsolation on, sandbox on');
const url = page.url(); await page.evaluate(() => { window.location.href = 'https://example.com/'; }); await page.waitForTimeout(400); assert.equal(page.url(), url); assert.equal(await page.evaluate(() => window.open('https://example.com/')), null); console.log('ok     navigation and new windows blocked'); problems.length = 0;
await app.close(); ({ app, page, problems } = await start()); await page.click('[data-act=continue]'); await page.waitForSelector('.card[data-gate]'); assert.deepEqual(await labels(), before); console.log('ok     restart resumes the same three routes');
await page.keyboard.press('Escape'); await page.click('[data-act=leave]'); await page.click('.nav [data-screen=title]'); const closed = app.waitForEvent('close'); await page.click('[data-act=quit]').catch((e) => { if (!/has been closed/.test(e.message)) throw e; }); await closed; // the app can exit before the click is acknowledged
 console.log('ok     Quit closes the application'); assert.deepEqual(problems, []); console.log('7 checks passed');
