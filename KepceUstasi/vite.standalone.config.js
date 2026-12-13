// Single-file standalone browser build (tools/make-standalone.mjs): one JS chunk, CSS + fonts inlined.
// Release flavour (same flags as `npm run build`); the offline service worker is not used in a single file.
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist-standalone',
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 4000,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
