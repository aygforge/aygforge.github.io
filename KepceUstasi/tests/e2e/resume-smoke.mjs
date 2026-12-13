// V1.2.1 regresyon: duraklat → KAYDET VE ÇIK → menüden DEVAM ET sonrası oyun ilerlemeli (salvolar onaylanır, tur artar).
// Hata: sahne saati duraklatılmış kalıyordu -> ilk salvo "VOLLEY"da donuyordu. Kullanım: npm run build && node tests/e2e/resume-smoke.mjs
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { v18Auto } from './v18-auto.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const srv = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4186', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 412, height: 915 } });
await v18Auto(p);
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('http://localhost:4186/?dev=1');
await p.waitForFunction(() => window.__KEPCE__?.menu);
await p.evaluate(() => window.__KEPCE__.menu.playLevel(1));
await p.waitForFunction(() => window.__KEPCE__?.controller);
const st = () => p.evaluate(() => { const c = window.__KEPCE__.controller; return { phase: c.phase, turn: c.run.turn, shots: c.run.stats.shots }; });
const play = async (n) => {
  for (let i = 0; i < n; i++) {
    const s = await st();
    if (s.phase === 'SWING_WAIT') await p.mouse.click(206, 700);
    if (s.phase === 'SKILL_CHOICE') await p.evaluate(() => { const c = window.__KEPCE__.controller; window.__v18pick(); });
    await p.waitForTimeout(400);
  }
};
await play(20);
await p.evaluate(() => window.__KEPCE__.scene.togglePause());
await p.waitForTimeout(300);
await p.evaluate(() => window.__KEPCE__.scene.saveAndQuit());
await p.waitForTimeout(1200);
await p.evaluate(() => window.__KEPCE__.menu.startRun({ snapshot: window.__KEPCE__.app.save.activeRun }));
await p.waitForTimeout(1200);
const a = await st();
await play(20);
const z = await st();
const ok = z.turn > a.turn && z.shots > a.shots && errs.length === 0; // a volley was acked and a new turn started
console.log(`${ok ? 'PASS' : 'FAIL'} resume after save & exit: turn ${a.turn} -> ${z.turn}, shots ${a.shots} -> ${z.shots}, phase ${z.phase}${errs.length ? ' errors: ' + errs[0] : ''}`);
await b.close();
srv.kill();
process.exit(ok ? 0 : 1);
