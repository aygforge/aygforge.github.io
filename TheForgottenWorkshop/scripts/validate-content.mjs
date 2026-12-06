// npm run validate:content — runs the shared content audit through Vite's SSR loader (JSON imports).
import path from 'node:path';
import { withViteNode } from './lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
await withViteNode(root, async (load) => {
  const { validateContent } = await load('/src/core/contentValidator.js');
  const r = validateContent();
  console.log('Content counts:', JSON.stringify(r.counts));
  console.log('Card accounting:', JSON.stringify({ ...r.cardAccounting, sources: undefined }));
  for (const w of r.warnings) console.log('WARN', w);
  for (const e of r.errors) console.error('ERROR', e);
  console.log(r.ok ? `validate:content OK (${r.errors.length} errors, ${r.warnings.length} warnings)` : `validate:content FAILED (${r.errors.length} errors)`);
  process.exitCode = r.ok ? 0 : 1;
});
