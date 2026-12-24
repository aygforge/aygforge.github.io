// Makes the two zip deliverables in dist/. Needs the system `zip` program.   node tools/pack.mjs
import { execFileSync as x } from 'child_process'; import { rmSync, statSync, readdirSync } from 'fs'; const root = new URL('..', import.meta.url).pathname, d = root + 'dist/';
for (const f of ['FrontierRail_Source.zip', 'FrontierRail_VisualPreviews.zip']) rmSync(d + f, { force: true });
const files = x('git', ['ls-files', '--cached', '--others', '--exclude-standard', '.'], { cwd: root, encoding: 'utf8' }).split('\n').filter(f => f && !f.startsWith('dist/'));
x('zip', ['-q', '-X', d + 'FrontierRail_Source.zip', ...files], { cwd: root }); x('zip', ['-q', '-X', '-r', d + 'FrontierRail_VisualPreviews.zip', '.'], { cwd: d + 'previews' });
for (const f of readdirSync(d)) if (/^Frontier/.test(f)) console.log(f, (statSync(d + f).size / 1024).toFixed(0) + ' KB'); console.log(files.length + ' source files');
