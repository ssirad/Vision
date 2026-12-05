// Builds the HeroUI interface into ../assets/vision-ui.js and ../assets/vision-ui.css,
// which index.html loads. Run: cd ui && npm install && npm run build
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: '../assets',
    emptyOutDir: false,
    cssCodeSplit: false,
    rollupOptions: {
      input: 'src/main.jsx',
      output: {
        entryFileNames: 'vision-ui.js',
        assetFileNames: 'vision-ui[extname]',
        codeSplitting: false,
      },
    },
  },
});
