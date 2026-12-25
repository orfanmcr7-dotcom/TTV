import { defineConfig } from 'vite';
// One classic script and relative paths, so the build opens from any folder, any host, or a double-click.
export default defineConfig({
  base: './',
  build: { cssCodeSplit: false, modulePreload: false, assetsInlineLimit: 0, chunkSizeWarningLimit: 900, rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } } },
  plugins: [{ name: 'classic-script', enforce: 'post', transformIndexHtml: (h) => h.replace(/<script type="module" crossorigin/g, '<script defer').replace(/ crossorigin/g, '') }],
});
