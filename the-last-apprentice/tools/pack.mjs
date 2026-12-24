// Builds the release files in dist/ and proves that the source archive rebuilds the same game.
// `node tools/pack.mjs [shotsDir] [video.mp4]`   Needs the `zip` and `unzip` commands.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { root } from './build.mjs';
const [, , shots, video] = process.argv, dist = path.join(root, 'dist'), run = (c, a, cwd) => execFileSync(c, a, { cwd, stdio: 'pipe' }), sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const GAME = 'TheLastApprentice_Full_v1.0_Standalone.html', VIEW = 'TheLastApprentice_AnimationViewer.html', SRC = path.join(dist, 'TheLastApprentice_Source_v1.0.zip');
// Which of the caught moments of a fight goes into the archive.
const PICK = { '03_r1_savas_kilic': 1, '04_r2_boss_kilic': 3, '05_r4_buz_yay': 2, '06_r7_arena_asa': 1, '07_r8_arena_edition4': 1, '08_r5_yay_masaustu': 1, '09_r6_yatay': 3, '21_r1_telefon_yatay_tarayici': 3 };
run('node', ['tools/build.mjs'], root);
fs.rmSync(SRC, { force: true }); run('zip', ['-qrX', SRC, 'src', 'tests', 'tools', 'index.html', 'viewer.html', 'package.json', ...fs.readdirSync(root).filter(f => f.endsWith('.md') && f !== 'PROGRESS.md')], root);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tla-pack-')); run('unzip', ['-q', SRC, '-d', tmp], root); run('node', ['tools/build.mjs'], tmp);
for (const f of [GAME, VIEW]) { const a = sha(path.join(dist, f)), b = sha(path.join(tmp, 'dist', f)); if (a !== b) { console.error('MISMATCH ' + f); process.exit(1); } console.log('same after rebuild  ' + f + '  sha256 ' + a); }
if (shots) { const d = path.join(tmp, 'Screenshots'); fs.mkdirSync(d); let n = 0; for (const f of fs.readdirSync(shots).sort()) { const m = f.match(/^(.*?)(?:_(\d))?\.png$/); if (!m || (+m[2] || 0) !== (PICK[m[1]] || 0)) continue; fs.copyFileSync(path.join(shots, f), path.join(d, m[1] + '.png')); n++; } const z = path.join(dist, 'Screenshots.zip'); fs.rmSync(z, { force: true }); run('zip', ['-qrX', z, 'Screenshots'], tmp); console.log(n + ' screenshots'); }
if (video) fs.copyFileSync(video, path.join(dist, 'TheLastApprentice_Gameplay.mp4'));
fs.rmSync(tmp, { recursive: true });
for (const f of fs.readdirSync(dist)) console.log((fs.statSync(path.join(dist, f)).size / 1024).toFixed(0).padStart(7) + ' KB  ' + f);
