import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

// Baustand für die Diagnoseanzeige: Datum und Uhrzeit des Builds (UTC) und Kurzkennung des Commits
function baustand() {
  const zeit = new Date().toISOString().slice(0, 16).replace('T', ' ');
  let commit = '';
  try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* ohne Git */ }
  return `${zeit} UTC${commit ? ` · ${commit}` : ''}`;
}

// Basispfad für GitHub Pages: https://<konto>.github.io/Mittelalterspiel/
export default defineConfig({
  base: '/Mittelalterspiel/',
  define: { __BAUSTAND__: JSON.stringify(baustand()) },
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 },
});
