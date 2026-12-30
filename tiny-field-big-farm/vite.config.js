import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { outDir: 'dist/web', emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: { input: ['index.html', 'asset-viewer.html'] } },
  server: { port: 5199, strictPort: true, host: '127.0.0.1' },
});
