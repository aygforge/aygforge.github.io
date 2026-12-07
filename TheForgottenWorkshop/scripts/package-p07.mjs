// npm run package:p07 — assembles release/phase07/ from the CURRENT build and test outputs.
// The three reports are hand-written from the measured outputs and are NOT overwritten here; this
// script only copies the standalone and zips the source + visual evidence.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const P = 'Phase07';
const REL = path.join(root, 'release/phase07');
fs.mkdirSync(REL, { recursive: true });
const need = (f) => { if (!fs.existsSync(path.join(root, f))) { console.error(`missing ${f} — run the release pipeline first`); process.exit(2); } };
need('dist/TheForgottenWorkshop_Standalone.html');
need('tests/browser/output_p07/results.json');

// 1) standalone
fs.copyFileSync(path.join(root, 'dist/TheForgottenWorkshop_Standalone.html'), path.join(REL, `TheForgottenWorkshop_${P}_Standalone.html`));

// 2) visual evidence: screenshots + browser results + measured data (balance, probes, generator, tables)
const ev = path.join(root, 'tests/output/p07_evidence');
fs.rmSync(ev, { recursive: true, force: true });
fs.mkdirSync(path.join(ev, 'screens'), { recursive: true });
for (const f of fs.readdirSync(path.join(root, 'tests/browser/output_p07/screens'))) fs.copyFileSync(path.join(root, 'tests/browser/output_p07/screens', f), path.join(ev, 'screens', f));
fs.copyFileSync(path.join(root, 'tests/browser/output_p07/results.json'), path.join(ev, 'browser_results.json'));
for (const f of ['p07_balance_matrix.json', 'p07_balance_targeted.json', 'p07_fullrun_budget.json', 'p07_probe_assembly_floor_boss.json', 'p07_probe_assembly_floor_elite.json', 'p07_probe_storage_halls_boss.json', 'p07_encounter_probe.json']) {
  const src = path.join(root, 'tests/output', f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(ev, f));
}
const evZip = path.join(REL, `TheForgottenWorkshop_${P}_VisualEvidence.zip`);
fs.rmSync(evZip, { force: true });
execSync(`cd "${ev}" && zip -qr "${evZip}" .`);

// 3) source (no node_modules, dist, release archives, test outputs)
const srcZip = path.join(REL, `TheForgottenWorkshop_${P}_Source.zip`);
fs.rmSync(srcZip, { force: true });
const include = ['index.html', 'package.json', 'package-lock.json', '.npmrc', '.gitignore', 'vite.config.js', 'vitest.config.js', 'README.md', 'src', 'assets', 'data', 'tests/unit', 'tests/integration', 'tests/fixtures', 'tests/sim', 'scripts', 'docs', 'tools'].filter((f) => fs.existsSync(path.join(root, f)));
execSync(`cd "${root}" && zip -qr "${srcZip}" ${include.join(' ')} -x '*/node_modules/*' '*.DS_Store'`);
for (const f of fs.readdirSync(REL)) console.log(`${f.padEnd(70)} ${(fs.statSync(path.join(REL, f)).size / 1024).toFixed(0)} KiB`);
