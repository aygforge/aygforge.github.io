import { defineConfig } from 'vite';
// Relative base so the production build runs from file:// inside Electron as well as from any static host.
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 700 }, server: { port: 5173, strictPort: true } });
