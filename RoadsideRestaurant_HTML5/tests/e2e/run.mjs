// node tests/e2e/run.mjs [ad süzgeci]  — üç tarayıcı sekmesi paralel. Sonuç: tests/e2e/out/results.json
import { writeFileSync, readFileSync, existsSync } from 'node:fs'; import { resolve } from 'node:path'; import * as K from './kit.mjs'; import { TESTS } from './specs.mjs';
const pat = process.argv[2] ? new RegExp(process.argv[2]) : null, file = resolve(K.OUT, 'results.json'), list = TESTS.filter((t) => !pat || pat.test(t.name)), res = [];
const fx = K.fixtures(), browser = await K.chromium.launch(), srv = await K.serve(); let bad = 0; const queue = [...list].sort((a, b) => (b.slow || 0) - (a.slow || 0)), t00 = Date.now();
async function lane() {
  for (;;) {
    const t = queue.find((q) => !q.alone); if (!t) return; queue.splice(queue.indexOf(t), 1); await one(t);
  }
}
async function one(t) {
  const t0 = Date.now(), pages = [], open = async (o = {}) => { const p = await K.open(browser, o); pages.push(p); return p; }; let err = null, note = null;
  try { note = await t.run({ ...K, open, browser, fx, srv }); for (const p of pages) if (p.errs.length && !t.allowErrors) throw new Error('konsol hatası: ' + p.errs[0]); } catch (e) { err = String(e.stack || e).slice(0, 900); try { await K.shot(pages[pages.length - 1], 'HATA_' + t.name); } catch { /* sayfa yok */ } }
  for (const p of pages) await p.context().close().catch(() => {}); res.push({ name: t.name, title: t.title, ok: !err, ms: Date.now() - t0, note: note || undefined, err: err || undefined }); if (err) bad++;
  console.log(`${err ? 'HATA' : 'GEÇTİ'} ${t.name} ${((Date.now() - t0) / 1000).toFixed(1)}s${note ? ' — ' + (typeof note === 'string' ? note : JSON.stringify(note)) : ''}${err ? '\n   ' + err.split('\n').slice(0, 3).join('\n   ') : ''}`);
}
await Promise.all([lane(), lane(), lane()]); for (const t of queue.filter((q) => q.alone)) await one(t);
await browser.close(); srv.close(); const old = pat && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [], all = [...old.filter((o) => !res.some((r) => r.name === o.name)), ...res]; writeFileSync(file, JSON.stringify(all, null, 1)); console.log(`${res.length - bad}/${res.length} geçti, ${((Date.now() - t00) / 1000).toFixed(0)}s`); process.exitCode = bad ? 1 : 0;
