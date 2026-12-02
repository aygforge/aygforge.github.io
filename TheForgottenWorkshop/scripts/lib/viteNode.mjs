// Shared Node-side module loader for scripts (content audit, seed finder, fixtures).
//
// Root cause of the Phase 03 "vite:dep-scan … The server is being restarted or closed. Request is
// outdated" errors: these scripts start a Vite DEV server only to call ssrLoadModule(). A dev server
// kicks off dependency discovery in the background, crawling every *.html under the root — including
// dist/ and release/ standalone builds (≈900 KiB of inlined bundle each). The scripts finished their
// work and called server.close() while that scan was still resolving imports, so esbuild's in-flight
// requests were rejected as "outdated". SSR module loading never needs the browser dep optimizer, so
// discovery is switched off here, the file watcher and HMR are disabled, and close() always runs in
// finally — the server lifecycle now matches what the scripts actually use.
import { createServer } from 'vite';

export async function withViteNode(root, fn) {
  const server = await createServer({
    root,
    configFile: false, // build/define settings are irrelevant for SSR loading
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, entries: [], include: [] },
  });
  try {
    return await fn((id) => server.ssrLoadModule(id));
  } finally {
    await server.close();
  }
}
