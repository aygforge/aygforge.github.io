// npm run validate:content — runs the shared content audit through Vite's SSR loader (JSON imports).
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { validateContent } = await server.ssrLoadModule('/src/core/contentValidator.js');
  const r = validateContent();
  console.log('Content counts:', JSON.stringify(r.counts));
  for (const w of r.warnings) console.log('WARN', w);
  for (const e of r.errors) console.error('ERROR', e);
  console.log(r.ok ? `validate:content OK (${r.errors.length} errors, ${r.warnings.length} warnings)` : `validate:content FAILED (${r.errors.length} errors)`);
  process.exitCode = r.ok ? 0 : 1;
} finally {
  await server.close();
}
