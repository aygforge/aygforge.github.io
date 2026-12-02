import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));
const manifest = JSON.parse(readFileSync(new URL('./data/content_manifest.json', import.meta.url)));

export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  const define = {
    __BUILD_INFO__: JSON.stringify({
      version: pkg.version,
      phase: manifest.phase,
      contentVersion: manifest.contentVersion,
      schemaVersion: manifest.schemaVersion,
      mode: standalone ? 'standalone' : 'web',
      builtAt: new Date().toISOString(),
    }),
  };
  if (standalone) {
    // File-safe single bundle: classic IIFE, everything inlined, no module imports at runtime.
    return {
      base: './',
      define,
      build: {
        outDir: 'dist/standalone-tmp',
        emptyOutDir: true,
        assetsInlineLimit: 100000000,
        cssCodeSplit: false,
        sourcemap: false,
        minify: 'esbuild',
        chunkSizeWarningLimit: 1200,
        lib: { entry: 'src/main.js', formats: ['iife'], name: 'TheForgottenWorkshop', fileName: () => 'tfw.iife.js' },
        rollupOptions: { output: { inlineDynamicImports: true, assetFileNames: 'tfw.[ext]' } },
      },
    };
  }
  return {
    base: './',
    define,
    server: { host: true, watch: { ignored: ['**/dist/**', '**/release/**', '**/tests/browser/output/**', '**/tests/output/**'] } },
    // Dev-server dependency discovery only needs the real app entries; never crawl dist/ or release/
    // standalone builds (each inlines the whole bundle) or generated test output.
    optimizeDeps: { entries: ['index.html', 'tools/art-preview.html'] },
    build: { outDir: 'dist/web', emptyOutDir: true, assetsInlineLimit: 100000000, sourcemap: false, chunkSizeWarningLimit: 1200 },
  };
});
