import { defineConfig } from 'vite';

// Basispfad für GitHub Pages: https://<konto>.github.io/Mittelalterspiel/
export default defineConfig({
  base: '/Mittelalterspiel/',
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 },
});
